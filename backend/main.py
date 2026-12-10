import asyncio
import logging
import os
import threading
import time
from collections import defaultdict
from contextlib import asynccontextmanager

from fastapi import APIRouter, FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException
from pydantic import BaseModel

from .clock_listener import ClockListener
from .database import (
    delete_mapping,
    get_all_mappings,
    get_all_progress,
    get_progress,
    get_recent_attempts,
    get_stats,
    init_db,
    record_attempt,
    save_mapping,
    save_mappings_bulk,
)
from .lessons_data import LESSONS
from .mapping import MappingIndex
from .midi_listener import MidiListener
from .presets import DJ202_PRESET, PRESET_NAME
from .scoring import ChallengeSession

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

DEV_MODE = os.environ.get("DJ_TRAINER_DEV") == "1"
MIDI_DISABLED = os.environ.get("DJ_TRAINER_NO_MIDI") == "1"
MAPPING_WINDOW = 2.5
TICK_SECONDS = 0.2

LESSON_BY_ID = {l["id"]: l for l in LESSONS}
CALIBRATION_LESSON_ID = next(l["id"] for l in LESSONS if l["challenge"]["type"] == "calibration")


def _required_controls() -> set[str]:
    req = set()
    for lesson in LESSONS:
        ch = lesson["challenge"]
        for key in ("criteria", "setup", "penalties"):
            for c in ch.get(key, []):
                if c.get("control"):
                    req.add(c["control"])
    return req


REQUIRED_CONTROLS = _required_controls()

# ─── Global state ─────────────────────────────────────────────────────────────
# MIDI callbacks run on the listener thread; WebSocket handlers and the ticker run
# on the event loop. Everything below is guarded by `state_lock`.

midi_listener = MidiListener()
clock_listener = ClockListener()
main_loop: asyncio.AbstractEventLoop | None = None
state_lock = threading.RLock()

mapping_index = MappingIndex()
mapping_mode: str | None = None
mapping_buffer: list = []
mapping_buffer_start: float | None = None

active_challenge: ChallengeSession | None = None
active_challenge_lesson_id: int | None = None

control_state: dict[str, int] = {}     # last value per named control
toggle_state: dict[str, bool] = {}     # on/off per button since app start


class ConnectionManager:
    def __init__(self):
        self.connections: list[WebSocket] = []

    async def connect(self, ws: WebSocket):
        await ws.accept()
        self.connections.append(ws)

    def disconnect(self, ws: WebSocket):
        if ws in self.connections:
            self.connections.remove(ws)

    async def broadcast(self, data: dict):
        dead = []
        for ws in list(self.connections):
            try:
                await ws.send_json(data)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect(ws)


manager = ConnectionManager()


def emit(data: dict):
    """Broadcast from any thread."""
    loop = main_loop
    if loop is None or not loop.is_running():
        return
    try:
        running = asyncio.get_running_loop()
    except RuntimeError:
        running = None
    if running is loop:
        loop.create_task(manager.broadcast(data))
    else:
        asyncio.run_coroutine_threadsafe(manager.broadcast(data), loop)


def reload_mappings():
    with state_lock:
        mapping_index.load(get_all_mappings())


# ─── Unlock rules (single source for /lessons, /skill-tree and start_challenge) ─

def _boss_ids() -> set[int]:
    by_phase: dict[int, list[dict]] = defaultdict(list)
    for lesson in LESSONS:
        by_phase[lesson["phase"]].append(lesson)
    boss = set()
    for items in by_phase.values():
        max_order = max(l.get("order_in_phase", 0) for l in items)
        boss.update(l["id"] for l in items if l.get("order_in_phase") == max_order)
    return boss


BOSS_IDS = _boss_ids()


def unlock_info(progress: dict) -> dict[int, dict]:
    """Bronze (1★) on every prerequisite unlocks a lesson; boss lessons need silver (2★)."""
    def stars(lid):
        return int(progress.get(lid, {}).get("stars", 0) or 0)

    out = {}
    for lesson in LESSONS:
        prereqs = lesson.get("prerequisites", []) or []
        is_boss = lesson["id"] in BOSS_IDS
        threshold = 2 if is_boss else 1
        unlocked = all(stars(p) >= threshold for p in prereqs)
        out[lesson["id"]] = {"unlocked": unlocked, "threshold": threshold, "is_boss": is_boss,
                             "stars": stars(lesson["id"])}
    return out


def _tier(stars: int) -> str:
    return {3: "gold", 2: "silver", 1: "bronze"}.get(stars, "none")


# ─── Challenge lifecycle ─────────────────────────────────────────────────────

def _duration(lesson_id: int | None) -> int:
    lesson = LESSON_BY_ID.get(lesson_id)
    return lesson["challenge"].get("duration", 60) if lesson else 60


def challenge_snapshot() -> dict | None:
    with state_lock:
        s, lid = active_challenge, active_challenge_lesson_id
        if not s:
            return None
        lesson = LESSON_BY_ID[lid]
        duration = _duration(lid)
        return {
            "lesson_id": lid,
            "title": lesson["title"],
            "phase": "active" if s.setup_started else "setup",
            "duration": duration,
            "time_left": s.time_left(duration),
            "criteria": lesson["challenge"].get("criteria", []),
            "criteria_status": dict(s.criteria_status),
            "setup_criteria": lesson["challenge"].get("setup", []),
            "setup_status": s.setup_status,
            "elapsed": round(time.time() - s._timer_start, 3) if s._timer_start else None,
            "score": s.get_score(),
            "met": {cid: {"beats": i.get("beats"),
                          "elapsed": round(i["time"] - s._timer_start, 3) if s._timer_start else None}
                    for cid, i in s.met_info.items()},
        }


def _met_payload(s: ChallengeSession, c: dict) -> dict:
    """criterion_met + where it landed, so the UI can place it on the beat grid.
    `beats` is the clock position (None without a clock); `elapsed` is seconds since
    the timer started, for an estimated position when no clock is running."""
    info = s.met_info.get(c["id"], {})
    return {
        "type": "criterion_met",
        "criterion_id": c["id"],
        "description": c["description"],
        "control": c.get("control"),
        "beats": info.get("beats"),
        "elapsed": round(info["time"] - s._timer_start, 3) if info.get("time") and s._timer_start else None,
        "bpm": s.last_bpm,
        "timing": s._timing_result(c),
        "score": s.get_score(),
    }


def _started_payload(lesson_id: int) -> dict:
    lesson = LESSON_BY_ID[lesson_id]
    return {
        "type": "challenge_started",
        "lesson_id": lesson_id,
        "title": lesson["title"],
        "duration": _duration(lesson_id),
        "criteria": lesson["challenge"].get("criteria", []),
    }


def finish_challenge(reason: str = "complete"):
    """Score and persist the active challenge exactly once, from any thread."""
    global active_challenge, active_challenge_lesson_id
    with state_lock:
        session, lesson_id = active_challenge, active_challenge_lesson_id
        active_challenge, active_challenge_lesson_id = None, None
    if session is None:
        return

    lesson = LESSON_BY_ID.get(lesson_id)
    base_xp = lesson["xp_reward"] if lesson else 100
    session.finalize()
    score = session.get_score()
    stars = session.get_stars()
    feedback = session.get_feedback()
    result = record_attempt(lesson_id, score, stars, base_xp,
                            practice_seconds=session.get_elapsed(), feedback=feedback)
    emit({
        "type": "challenge_complete",
        "lesson_id": lesson_id,
        "reason": reason,
        "score": score,
        "stars": stars,
        "feedback": feedback,
        **result,
    })


def abort_challenge():
    global active_challenge, active_challenge_lesson_id
    with state_lock:
        lid = active_challenge_lesson_id
        active_challenge, active_challenge_lesson_id = None, None
    if lid is not None:
        emit({"type": "challenge_aborted", "lesson_id": lid})


def start_challenge(lesson_id: int) -> dict | None:
    """Returns an error payload, or None on success."""
    global active_challenge, active_challenge_lesson_id
    lesson = LESSON_BY_ID.get(lesson_id)
    if not lesson:
        return {"type": "challenge_error", "lesson_id": lesson_id, "error": "Unknown lesson"}
    if lesson["challenge"]["type"] != "technique":
        return {"type": "challenge_error", "lesson_id": lesson_id, "error": "Not a scored challenge"}
    if not unlock_info(get_all_progress())[lesson_id]["unlocked"]:
        return {"type": "challenge_error", "lesson_id": lesson_id, "error": "Lesson is locked"}

    with state_lock:
        session = ChallengeSession(lesson["challenge"], mapping_index)
        session.seed_control_values(control_state, toggle_state)
        active_challenge, active_challenge_lesson_id = session, lesson_id
        if session.is_setup_complete():
            session.mark_setup_complete()
            payload = _started_payload(lesson_id)
        else:
            payload = {
                "type": "challenge_setup",
                "lesson_id": lesson_id,
                "title": lesson["title"],
                "setup_criteria": lesson["challenge"].get("setup", []),
                "setup_status": session.setup_status,
                "duration": _duration(lesson_id),
                "criteria": lesson["challenge"].get("criteria", []),
            }
    emit(payload)
    return None


def _score_event(event: dict):
    """Feed one resolved MIDI event to the active challenge (caller holds state_lock)."""
    s, lid = active_challenge, active_challenge_lesson_id
    if s is None:
        return False
    if not s.setup_started:
        for c in s.process_setup_event(event):
            emit({"type": "setup_criterion_met", "criterion_id": c["id"], "description": c["description"]})
        if s.is_setup_complete():
            s.mark_setup_complete()
            emit(_started_payload(lid))
        return False

    for c in s.process_event(event, clock=clock_listener.get_position()):
        emit(_met_payload(s, c))
    for v in s.drain_violations():
        emit({"type": "violation", "description": v["description"], "deduction": v["deduction"],
              "control": v.get("control"), "score": s.get_score()})
    if s.is_complete():
        return "complete"
    if s.is_timed_out(_duration(lid)):
        return "timeout"
    return False


# ─── Calibration (mapping mode) ──────────────────────────────────────────────

def _pick_best_cc(buffer: list) -> dict | None:
    """Pick the control the user was moving: widest value range wins.

    14-bit faders/knobs send an MSB (CC n) and an LSB (CC n+32). The LSB jitters
    across its whole range, so it can out-range the MSB — drop any CC whose
    partner n-32 was also seen on the same channel.
    """
    groups: dict = defaultdict(list)
    for e in buffer:
        groups[(e["channel"], e["message_type"], e["number"])].append(e["value"])
    if not groups:
        return None
    for (ch, mt, num) in list(groups):
        if mt == "control_change" and num >= 32 and (ch, mt, num - 32) in groups:
            del groups[(ch, mt, num)]
    best_key = max(groups, key=lambda k: (max(groups[k]) - min(groups[k]), len(groups[k])))
    channel, msg_type, number = best_key
    values = groups[best_key]
    value = None
    if msg_type in ("note_on", "note_off"):
        # Buttons that encode a mode in velocity: keep the press value.
        nonzero = [v for v in values if v > 0]
        value = nonzero[0] if nonzero else None
        msg_type = "note_on"
    return {"channel": channel, "message_type": msg_type, "number": number, "value": value}


def _finalize_mapping_locked():
    """Caller holds state_lock."""
    global mapping_mode, mapping_buffer_start
    best = _pick_best_cc(mapping_buffer)
    ctrl = mapping_mode
    mapping_buffer.clear()
    mapping_buffer_start = None
    mapping_mode = None
    if best and ctrl:
        save_mapping(ctrl, best["channel"], best["message_type"], best["number"], best["value"])
        mapping_index.load(get_all_mappings())
        emit({"type": "mapping_detected", "control_name": ctrl, **best})
    emit({"type": "mapping_mode", "control_name": None})


def set_mapping_mode(control_name: str | None):
    global mapping_mode, mapping_buffer_start
    with state_lock:
        mapping_mode = control_name
        mapping_buffer.clear()
        mapping_buffer_start = None
    emit({"type": "mapping_mode", "control_name": control_name})


def missing_required_controls() -> list[str]:
    with state_lock:
        mapped = set(mapping_index.mappings)
    return sorted(REQUIRED_CONTROLS - mapped)


def control_state_payload() -> dict:
    """Last value per named control + button toggles, so a fresh view (overlay,
    MIDI monitor) can draw current fader/knob positions before anything moves."""
    with state_lock:
        return {"type": "control_state", "values": dict(control_state), "toggles": dict(toggle_state)}


# ─── MIDI callbacks ──────────────────────────────────────────────────────────

def on_clock_event(event: dict):
    emit(event)


def on_midi_event(event: dict):
    global mapping_buffer_start
    if event.get("type") != "midi_event":
        emit(event)  # device_status etc.
        return

    finish_reason = None
    with state_lock:
        enriched = dict(event)
        name = mapping_index.resolve_event(event)
        value = event.get("value", 0)
        if name:
            enriched["control_name"] = name
            control_state[name] = value
            if value > 0 and event.get("message_type") != "control_change":
                toggle_state[name] = not toggle_state.get(name, False)

        if mapping_mode:
            now = time.time()
            if mapping_buffer_start is None:
                mapping_buffer_start = now
            mapping_buffer.append({k: event[k] for k in ("channel", "message_type", "number", "value")})
            elapsed = now - mapping_buffer_start
            emit({"type": "mapping_collecting", "control_name": mapping_mode,
                  "elapsed": round(elapsed, 2), "window": MAPPING_WINDOW})
            if elapsed >= MAPPING_WINDOW:
                _finalize_mapping_locked()
            emit(enriched)
            return

        emit(enriched)
        if name:
            finish_reason = _score_event(enriched)
    if finish_reason:
        finish_challenge(finish_reason)


async def ticker():
    """Ends timed-out challenges and closes mapping windows even when no MIDI arrives."""
    while True:
        await asyncio.sleep(TICK_SECONDS)
        try:
            timed_out = False
            with state_lock:
                if mapping_mode and mapping_buffer_start is not None \
                        and time.time() - mapping_buffer_start >= MAPPING_WINDOW:
                    _finalize_mapping_locked()
                s = active_challenge
                if s is not None and s.setup_started:
                    s.tick()
                    for v in s.drain_violations():
                        emit({"type": "violation", "description": v["description"],
                              "deduction": v["deduction"], "control": v.get("control"),
                              "score": s.get_score()})
                    if s.is_timed_out(_duration(active_challenge_lesson_id)):
                        timed_out = True
            if timed_out:
                finish_challenge("timeout")
        except Exception:  # keep ticking no matter what
            logger.exception("ticker error")


# ─── App ─────────────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    global main_loop
    main_loop = asyncio.get_running_loop()
    init_db()
    if not get_all_mappings():
        n = save_mappings_bulk(DJ202_PRESET)
        logger.info("Seeded %d default mappings (%s)", n, PRESET_NAME)
    reload_mappings()
    if not MIDI_DISABLED:
        midi_listener.add_callback(on_midi_event)
        midi_listener.start()
        clock_listener.start(on_clock_event)
    else:
        clock_listener.attach(on_clock_event)  # so /api/dev/clock still broadcasts
    tick = asyncio.create_task(ticker())
    logger.info("DJ Trainer backend started")
    yield
    tick.cancel()
    midi_listener.stop()
    clock_listener.stop()
    logger.info("DJ Trainer backend stopped")


app = FastAPI(lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # local-only app bound to 127.0.0.1
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

api = APIRouter(prefix="/api")


def _progress_row(p: dict) -> dict:
    return {
        "completed": bool(p.get("completed", 0)),
        "best_score": p.get("best_score", 0),
        "stars": p.get("stars", 0),
        "attempts": p.get("attempts", 0),
    }


@api.get("/lessons")
def get_lessons():
    progress = get_all_progress()
    unlocks = unlock_info(progress)
    return [
        {**lesson, "progress": _progress_row(progress.get(lesson["id"], {})),
         "locked": not unlocks[lesson["id"]]["unlocked"]}
        for lesson in LESSONS
    ]


@api.get("/skill-tree")
def get_skill_tree():
    """Lesson DAG with mastery + unlock state. See unlock_info for the rules."""
    progress = get_all_progress()
    unlocks = unlock_info(progress)
    nodes, edges = [], []
    for lesson in LESSONS:
        u = unlocks[lesson["id"]]
        s = u["stars"]
        state = "completed" if s > 0 else ("available" if u["unlocked"] else "locked")
        prereqs = lesson.get("prerequisites", []) or []
        nodes.append({
            "id": lesson["id"],
            "title": lesson["title"],
            "subtitle": lesson.get("subtitle", ""),
            "phase": lesson["phase"],
            "phase_name": lesson.get("phase_name", ""),
            "order_in_phase": lesson.get("order_in_phase", 0),
            "xp_reward": lesson.get("xp_reward", 0),
            "estimated_minutes": lesson.get("estimated_minutes", 0),
            "challenge_type": lesson["challenge"].get("type", "technique"),
            "is_boss": u["is_boss"],
            "stars": s,
            "tier": _tier(s),
            "state": state,
            "unlock_threshold": u["threshold"],
            "prerequisites": prereqs,
        })
        edges.extend({"from": p, "to": lesson["id"]} for p in prereqs)
    return {"nodes": nodes, "edges": edges}


@api.get("/lessons/{lesson_id}")
def get_lesson(lesson_id: int):
    lesson = LESSON_BY_ID.get(lesson_id)
    if not lesson:
        raise HTTPException(status_code=404, detail="not found")
    unlocks = unlock_info(get_all_progress())
    return {**lesson, "progress": _progress_row(get_progress(lesson_id) or {}),
            "locked": not unlocks[lesson_id]["unlocked"],
            "unlock_threshold": unlocks[lesson_id]["threshold"]}


@api.get("/stats")
def get_user_stats():
    return get_stats()


@api.get("/attempts")
def get_attempts(limit: int = 20):
    limit = max(1, min(limit, 200))
    return [{**a, "title": LESSON_BY_ID.get(a["lesson_id"], {}).get("title")}
            for a in get_recent_attempts(limit)]


@api.get("/mappings")
def get_mappings():
    return get_all_mappings()


@api.get("/mappings/status")
def get_mapping_status():
    missing = missing_required_controls()
    return {"required": sorted(REQUIRED_CONTROLS), "missing": missing, "ready": not missing,
            "preset_name": PRESET_NAME}


class PresetRequest(BaseModel):
    overwrite: bool = False


@api.post("/mappings/preset")
def load_preset(body: PresetRequest | None = None):
    overwrite = bool(body and body.overwrite)
    written = save_mappings_bulk(DJ202_PRESET, overwrite=overwrite)
    reload_mappings()
    return {"written": written, "missing": missing_required_controls(), "preset_name": PRESET_NAME}


@api.delete("/mappings/{control_name}")
def remove_mapping(control_name: str):
    delete_mapping(control_name)
    reload_mappings()
    return {"ok": True}


@api.get("/challenge/active")
def get_active_challenge():
    return {"challenge": challenge_snapshot()}


@api.get("/midi/ports")
def get_ports():
    return {"ports": midi_listener.get_available_ports()}


@api.get("/midi/status")
def get_midi_status():
    return {
        "connected": midi_listener.connected,
        "device_name": midi_listener.port_name,
        "clock": clock_listener.get_state(),
    }


# ─── Dev-only: inject MIDI / clock without hardware (DJ_TRAINER_DEV=1) ────────

class DevMidi(BaseModel):
    value: int
    control_name: str | None = None
    channel: int | None = None
    message_type: str | None = None
    number: int | None = None


class DevClock(BaseModel):
    bpm: float | None = None


if DEV_MODE:
    @api.post("/dev/midi")
    def dev_midi(body: DevMidi):
        if body.control_name:
            m = mapping_index.mappings.get(body.control_name)
            if not m:
                raise HTTPException(status_code=404, detail="control not mapped")
            value = body.value
            if value > 0 and m.get("midi_value") is not None:
                value = m["midi_value"]
            ch, mt, num = m["midi_channel"], m["midi_type"], m["midi_number"]
        else:
            ch, mt, num, value = body.channel, body.message_type, body.number, body.value
        on_midi_event({"type": "midi_event", "channel": ch, "message_type": mt, "number": num,
                       "value": value, "timestamp": time.time()})
        return {"ok": True}

    @api.post("/dev/clock")
    def dev_clock(body: DevClock):
        clock_listener.simulate(body.bpm)
        return clock_listener.get_state()


# ─── WebSocket ───────────────────────────────────────────────────────────────

@app.websocket("/ws")
async def websocket_endpoint(ws: WebSocket):
    await manager.connect(ws)
    try:
        await ws.send_json({"type": "device_status", "connected": midi_listener.connected,
                            "device_name": midi_listener.port_name})
        await ws.send_json({"type": "stats", **get_stats()})
        await ws.send_json({"type": "clock_state", **clock_listener.get_state()})
        await ws.send_json({"type": "challenge_state", "challenge": challenge_snapshot()})
        await ws.send_json(control_state_payload())

        while True:
            data = await ws.receive_json()
            msg_type = data.get("type")

            if msg_type == "start_challenge":
                err = start_challenge(int(data["lesson_id"]))
                if err:
                    await ws.send_json(err)

            elif msg_type == "end_challenge":
                finish_challenge("ended")

            elif msg_type == "abort_challenge":
                abort_challenge()

            elif msg_type == "get_control_state":
                await ws.send_json(control_state_payload())

            elif msg_type == "get_active_challenge":
                await ws.send_json({"type": "challenge_state", "challenge": challenge_snapshot()})

            elif msg_type == "start_mapping":
                set_mapping_mode(data.get("control_name"))

            elif msg_type == "cancel_mapping":
                set_mapping_mode(None)

            elif msg_type == "complete_calibration":
                missing = missing_required_controls()
                if missing:
                    await ws.send_json({"type": "calibration_incomplete", "missing": missing})
                else:
                    lesson = LESSON_BY_ID[CALIBRATION_LESSON_ID]
                    result = record_attempt(CALIBRATION_LESSON_ID, 100, 3, lesson["xp_reward"])
                    emit({"type": "challenge_complete", "lesson_id": CALIBRATION_LESSON_ID,
                          "reason": "complete", "score": 100, "stars": 3, "feedback": [], **result})

            elif msg_type == "get_state":
                await ws.send_json({
                    "type": "state",
                    "device_status": {"connected": midi_listener.connected,
                                      "device_name": midi_listener.port_name},
                    "mappings": get_all_mappings(),
                    "stats": get_stats(),
                    "clock": clock_listener.get_state(),
                    "challenge": challenge_snapshot(),
                })

    except WebSocketDisconnect:
        manager.disconnect(ws)
    except Exception as e:
        logger.error("WS error: %s", e)
        manager.disconnect(ws)


app.include_router(api)

_frontend_dist = os.environ.get("FRONTEND_DIST_PATH")
class SPAStaticFiles(StaticFiles):
    """Serve index.html for unknown paths so client-side routes (/lessons/9, …)
    survive a reload instead of 404ing."""

    async def get_response(self, path, scope):
        try:
            return await super().get_response(path, scope)
        except StarletteHTTPException as exc:
            if exc.status_code != 404 or path.startswith(("api/", "ws")):
                raise
            return await super().get_response("index.html", scope)


if _frontend_dist and os.path.isdir(_frontend_dist):
    app.mount("/", SPAStaticFiles(directory=_frontend_dist, html=True), name="frontend")
