import asyncio
import json
import logging
import os
import time
from contextlib import asynccontextmanager
from typing import Any

from fastapi import APIRouter, FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .database import (
    init_db,
    get_all_mappings,
    save_mapping,
    delete_mapping,
    get_progress,
    upsert_progress,
    add_xp,
    get_stats,
    get_all_progress,
    get_db,
)
from .lessons_data import LESSONS
from .midi_listener import MidiListener
from .clock_listener import ClockListener
from .scoring import ChallengeSession

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ─── Global state ─────────────────────────────────────────────────────────────

midi_listener = MidiListener()
clock_listener = ClockListener()
active_sessions: dict[int, "WebSocketSession"] = {}
main_loop: asyncio.AbstractEventLoop | None = None
active_challenge: ChallengeSession | None = None
active_challenge_lesson_id: int | None = None
mapping_mode: str | None = None
mapping_buffer: list = []
mapping_buffer_start: float | None = None
MAPPING_WINDOW = 2.5

# Tracks last-seen value for each named control (used to seed challenge setup)
control_state: dict[str, int] = {}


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
        for ws in self.connections:
            try:
                await ws.send_json(data)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect(ws)

    async def send(self, ws: WebSocket, data: dict):
        try:
            await ws.send_json(data)
        except Exception:
            self.disconnect(ws)


manager = ConnectionManager()


# ─── MIDI clock callback ──────────────────────────────────────────────────────

def on_clock_event(event: dict):
    if main_loop is None or not main_loop.is_running():
        return
    asyncio.run_coroutine_threadsafe(
        manager.broadcast(event),
        main_loop,
    )


# ─── MIDI controller callback ─────────────────────────────────────────────────

def _pick_best_cc(buffer: list) -> dict | None:
    """Select the CC with the widest observed value range — always the MSB in 14-bit pairs."""
    from collections import defaultdict
    groups: dict = defaultdict(list)
    for e in buffer:
        key = (e["channel"], e["message_type"], e["number"])
        groups[key].append(e["value"])
    if not groups:
        return None
    best_key = max(groups, key=lambda k: max(groups[k]) - min(groups[k]))
    channel, msg_type, number = best_key
    values = groups[best_key]
    nonzero = [v for v in values if v > 0]
    # Use first non-zero value (the press value) — stable for buttons that encode mode in velocity
    char_value = nonzero[0] if nonzero else values[0]
    return {"channel": channel, "message_type": msg_type, "number": number,
            "value": char_value}


def on_midi_event(event: dict):
    global active_challenge, active_challenge_lesson_id, mapping_mode
    global mapping_buffer, mapping_buffer_start, control_state

    if main_loop is None or not main_loop.is_running():
        return

    enriched = dict(event)

    # Resolve control name from mappings
    if event.get("type") == "midi_event":
        mappings = get_all_mappings()
        ch, mt, num, val = event.get("channel"), event.get("message_type"), event.get("number"), event.get("value")
        candidates = [(ctrl, m) for ctrl, m in mappings.items()
                      if m["midi_channel"] == ch and m["midi_type"] == mt and m["midi_number"] == num]
        if len(candidates) == 1:
            enriched["control_name"] = candidates[0][0]
        elif len(candidates) > 1:
            # Multiple controls share the same channel/type/number — disambiguate by stored midi_value
            for ctrl, m in candidates:
                if m.get("midi_value") is not None and m["midi_value"] == val:
                    enriched["control_name"] = ctrl
                    break

    # Track last-seen value for each named control
    if enriched.get("control_name"):
        control_state[enriched["control_name"]] = event.get("value", 0)

    # Mapping mode: collect for MAPPING_WINDOW seconds, then pick best CC
    if mapping_mode and event.get("type") == "midi_event":
        now = time.time()
        if mapping_buffer_start is None:
            mapping_buffer_start = now
            mapping_buffer.clear()

        mapping_buffer.append({
            "channel": event["channel"],
            "message_type": event["message_type"],
            "number": event["number"],
            "value": event["value"],
        })

        elapsed = now - mapping_buffer_start
        asyncio.run_coroutine_threadsafe(
            manager.broadcast({
                "type": "mapping_collecting",
                "control_name": mapping_mode,
                "elapsed": round(elapsed, 2),
                "window": MAPPING_WINDOW,
            }),
            main_loop,
        )

        if elapsed >= MAPPING_WINDOW:
            best = _pick_best_cc(mapping_buffer)
            mapping_buffer.clear()
            mapping_buffer_start = None
            ctrl = mapping_mode
            mapping_mode = None
            if best:
                save_mapping(ctrl, best["channel"], best["message_type"], best["number"], best["value"])
                asyncio.run_coroutine_threadsafe(
                    manager.broadcast({
                        "type": "mapping_detected",
                        "control_name": ctrl,
                        **best,
                    }),
                    main_loop,
                )
            asyncio.run_coroutine_threadsafe(
                manager.broadcast({"type": "mapping_mode", "control_name": None}),
                main_loop,
            )
        return

    # Broadcast the MIDI event to all clients
    asyncio.run_coroutine_threadsafe(
        manager.broadcast(enriched),
        main_loop,
    )

    # Challenge scoring
    if active_challenge and event.get("type") == "midi_event":

        if not active_challenge.is_setup_complete():
            # ── Setup phase: check setup conditions ───────────────────────────
            newly_setup = active_challenge.process_setup_event(event)
            for criterion in newly_setup:
                asyncio.run_coroutine_threadsafe(
                    manager.broadcast({
                        "type": "setup_criterion_met",
                        "criterion_id": criterion["id"],
                        "description": criterion["description"],
                    }),
                    main_loop,
                )

            if active_challenge.is_setup_complete():
                active_challenge.mark_setup_complete()
                lesson = next((l for l in LESSONS if l["id"] == active_challenge_lesson_id), None)
                asyncio.run_coroutine_threadsafe(
                    manager.broadcast({
                        "type": "challenge_started",
                        "lesson_id": active_challenge_lesson_id,
                        "duration": lesson["challenge"].get("duration", 60) if lesson else 60,
                        "criteria": lesson["challenge"].get("criteria", []) if lesson else [],
                    }),
                    main_loop,
                )
            return

        # ── Challenge phase: score criteria ───────────────────────────────────
        newly_met = active_challenge.process_event(event)
        for criterion in newly_met:
            asyncio.run_coroutine_threadsafe(
                manager.broadcast({
                    "type": "criterion_met",
                    "criterion_id": criterion["id"],
                    "description": criterion["description"],
                }),
                main_loop,
            )
        for violation in active_challenge.drain_violations():
            asyncio.run_coroutine_threadsafe(
                manager.broadcast({
                    "type": "violation",
                    "description": violation["description"],
                    "deduction": violation["deduction"],
                }),
                main_loop,
            )

        lesson = next((l for l in LESSONS if l["id"] == active_challenge_lesson_id), None)
        duration = lesson["challenge"].get("duration", 60) if lesson else 60

        if active_challenge.is_complete() or active_challenge.is_timed_out(duration):
            asyncio.run_coroutine_threadsafe(
                _finish_challenge(),
                main_loop,
            )


async def _finish_challenge():
    global active_challenge, active_challenge_lesson_id

    if not active_challenge:
        return

    lesson = next((l for l in LESSONS if l["id"] == active_challenge_lesson_id), None)
    base_xp = lesson["xp_reward"] if lesson else 100
    score = active_challenge.get_score()
    stars = active_challenge.get_stars()
    xp = active_challenge.get_xp(base_xp)
    feedback = active_challenge.get_feedback()

    upsert_progress(active_challenge_lesson_id, score, stars)
    stats = add_xp(xp)

    await manager.broadcast({
        "type": "challenge_complete",
        "lesson_id": active_challenge_lesson_id,
        "score": score,
        "stars": stars,
        "xp_earned": xp,
        "feedback": feedback,
        "total_xp": stats["total_xp"],
        "level": stats["level"],
    })

    active_challenge = None
    active_challenge_lesson_id = None


# ─── Lifespan ────────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    global main_loop
    main_loop = asyncio.get_event_loop()
    init_db()
    midi_listener.add_callback(on_midi_event)
    midi_listener.start()
    clock_listener.start(on_clock_event)
    logger.info("DJ Trainer backend started")
    yield
    midi_listener.stop()
    clock_listener.stop()
    logger.info("DJ Trainer backend stopped")


app = FastAPI(lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # local-only app — Electron loads from file:// with no predictable origin
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


api = APIRouter(prefix="/api")

# ─── REST endpoints ──────────────────────────────────────────────────────────

@api.get("/lessons")
def get_lessons():
    progress = get_all_progress()
    result = []
    for lesson in LESSONS:
        p = progress.get(lesson["id"], {})
        result.append({
            **lesson,
            "progress": {
                "completed": bool(p.get("completed", 0)),
                "best_score": p.get("best_score", 0),
                "stars": p.get("stars", 0),
                "attempts": p.get("attempts", 0),
            },
            "locked": any(
                not progress.get(prereq, {}).get("completed", False)
                for prereq in lesson["prerequisites"]
            ),
        })
    return result


@api.get("/skill-tree")
def get_skill_tree():
    """
    Returns the lesson DAG as nodes + edges with mastery + unlock state.

    Mastery tiers (per node):
      - 0 stars → 'locked' (or 'available' if all prereqs met)
      - 1 star  → 'bronze'
      - 2 stars → 'silver'
      - 3 stars → 'gold'

    Unlock rule: a node is 'available' once every prerequisite has ≥1 star (bronze).
    Boss nodes (max order_in_phase per phase) require ≥2 stars (silver) on all
    phase prerequisites — same data, different label for the UI to render distinctly.
    """
    progress = get_all_progress()

    # Identify boss nodes (max order_in_phase per phase)
    by_phase: dict[int, list[dict]] = {}
    for lesson in LESSONS:
        by_phase.setdefault(lesson["phase"], []).append(lesson)
    boss_ids: set[int] = set()
    for phase, items in by_phase.items():
        max_order = max(l.get("order_in_phase", 0) for l in items)
        for l in items:
            if l.get("order_in_phase") == max_order:
                boss_ids.add(l["id"])

    def stars_for(lid: int) -> int:
        return int(progress.get(lid, {}).get("stars", 0) or 0)

    def tier_for(stars: int) -> str:
        if stars >= 3:
            return "gold"
        if stars >= 2:
            return "silver"
        if stars >= 1:
            return "bronze"
        return "none"

    nodes = []
    edges = []
    for lesson in LESSONS:
        prereqs = lesson.get("prerequisites", []) or []
        is_boss = lesson["id"] in boss_ids

        # Unlock thresholds: bronze on all prereqs (silver if boss)
        threshold = 2 if is_boss else 1
        unlocked = all(stars_for(p) >= threshold for p in prereqs) if prereqs else True

        s = stars_for(lesson["id"])
        if s > 0:
            state = "completed"
        elif unlocked:
            state = "available"
        else:
            state = "locked"

        nodes.append({
            "id": lesson["id"],
            "title": lesson["title"],
            "subtitle": lesson.get("subtitle", ""),
            "phase": lesson["phase"],
            "phase_name": lesson.get("phase_name", ""),
            "order_in_phase": lesson.get("order_in_phase", 0),
            "xp_reward": lesson.get("xp_reward", 0),
            "estimated_minutes": lesson.get("estimated_minutes", 0),
            "challenge_type": lesson.get("challenge", {}).get("type", "technique"),
            "is_boss": is_boss,
            "stars": s,
            "tier": tier_for(s),
            "state": state,
            "unlock_threshold": threshold,
            "prerequisites": prereqs,
        })
        for p in prereqs:
            edges.append({"from": p, "to": lesson["id"]})

    return {"nodes": nodes, "edges": edges}


@api.get("/lessons/{lesson_id}")
def get_lesson(lesson_id: int):
    lesson = next((l for l in LESSONS if l["id"] == lesson_id), None)
    if not lesson:
        raise HTTPException(status_code=404, detail="not found")
    p = get_progress(lesson_id) or {}
    return {
        **lesson,
        "progress": {
            "completed": bool(p.get("completed", 0)),
            "best_score": p.get("best_score", 0),
            "stars": p.get("stars", 0),
            "attempts": p.get("attempts", 0),
        },
    }


@api.get("/stats")
def get_user_stats():
    return get_stats()


@api.get("/mappings")
def get_mappings():
    return get_all_mappings()


@api.delete("/mappings/{control_name}")
def remove_mapping(control_name: str):
    delete_mapping(control_name)
    return {"ok": True}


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


# ─── WebSocket ───────────────────────────────────────────────────────────────

@app.websocket("/ws")
async def websocket_endpoint(ws: WebSocket):
    global active_challenge, active_challenge_lesson_id, mapping_mode

    await manager.connect(ws)
    try:
        # Send current state on connect
        await ws.send_json({
            "type": "device_status",
            "connected": midi_listener.connected,
            "device_name": midi_listener.port_name,
        })
        await ws.send_json({"type": "stats", **get_stats()})
        await ws.send_json({"type": "clock_state", **clock_listener.get_state()})

        while True:
            data = await ws.receive_json()
            msg_type = data.get("type")

            if msg_type == "start_challenge":
                lesson_id = data["lesson_id"]
                lesson = next((l for l in LESSONS if l["id"] == lesson_id), None)
                if lesson and lesson["challenge"].get("type") not in ("exploration",):
                    mappings = get_all_mappings()
                    active_challenge = ChallengeSession(lesson["challenge"], mappings)
                    active_challenge_lesson_id = lesson_id

                    # Seed with known control state — auto-completes setup conditions already met
                    pre_met = active_challenge.seed_control_values(control_state)

                    setup_criteria = lesson["challenge"].get("setup", [])
                    if setup_criteria and not active_challenge.is_setup_complete():
                        # Enter setup phase — timer has NOT started yet
                        await manager.broadcast({
                            "type": "challenge_setup",
                            "lesson_id": lesson_id,
                            "setup_criteria": setup_criteria,
                            "setup_status": active_challenge.setup_status,
                            "duration": lesson["challenge"].get("duration", 60),
                            "criteria": lesson["challenge"].get("criteria", []),
                        })
                    else:
                        # No setup (or all conditions already satisfied) — start immediately
                        active_challenge.mark_setup_complete()
                        await manager.broadcast({
                            "type": "challenge_started",
                            "lesson_id": lesson_id,
                            "duration": lesson["challenge"].get("duration", 60),
                            "criteria": lesson["challenge"].get("criteria", []),
                        })

            elif msg_type == "end_challenge":
                if active_challenge:
                    await _finish_challenge()

            elif msg_type == "start_mapping":
                mapping_mode = data.get("control_name")
                mapping_buffer.clear()
                mapping_buffer_start = None
                await manager.broadcast({"type": "mapping_mode", "control_name": mapping_mode})

            elif msg_type == "cancel_mapping":
                mapping_mode = None
                mapping_buffer.clear()
                mapping_buffer_start = None
                await manager.broadcast({"type": "mapping_mode", "control_name": None})

            elif msg_type == "get_state":
                await ws.send_json({
                    "type": "state",
                    "device_status": {
                        "connected": midi_listener.connected,
                        "device_name": midi_listener.port_name,
                    },
                    "mappings": get_all_mappings(),
                    "stats": get_stats(),
                    "clock": clock_listener.get_state(),
                })

            elif msg_type == "mark_explored":
                lesson_id = data.get("lesson_id")
                if lesson_id:
                    upsert_progress(lesson_id, 100, 3)
                    stats = add_xp(data.get("xp_reward", 100))
                    await manager.broadcast({
                        "type": "challenge_complete",
                        "lesson_id": lesson_id,
                        "score": 100,
                        "stars": 3,
                        "xp_earned": data.get("xp_reward", 100),
                        "feedback": [],
                        "total_xp": stats["total_xp"],
                        "level": stats["level"],
                    })

    except WebSocketDisconnect:
        manager.disconnect(ws)
    except Exception as e:
        logger.error("WS error: %s", e)
        manager.disconnect(ws)


app.include_router(api)

_frontend_dist = os.environ.get('FRONTEND_DIST_PATH')
if _frontend_dist and os.path.isdir(_frontend_dist):
    app.mount('/', StaticFiles(directory=_frontend_dist, html=True), name='frontend')
