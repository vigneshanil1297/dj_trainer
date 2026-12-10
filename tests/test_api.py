"""End-to-end through FastAPI + WebSocket, with MIDI injected via the dev endpoint
(same thread hop as real hardware: worker thread → event loop)."""

import signal
import time

import pytest
from fastapi.testclient import TestClient

from backend import database as db
from backend import main


@pytest.fixture
def client(fresh_db):
    with main.state_lock:
        main.active_challenge = None
        main.active_challenge_lesson_id = None
        main.mapping_mode = None
        main.mapping_buffer.clear()
        main.mapping_buffer_start = None
        main.control_state.clear()
        main.toggle_state.clear()
    with db.get_db() as conn:
        conn.execute("DELETE FROM midi_mappings")  # let lifespan seed the preset
    signal.signal(signal.SIGALRM, lambda *_: (_ for _ in ()).throw(TimeoutError("test hung")))
    signal.alarm(20)
    with TestClient(main.app) as c:
        yield c
    signal.alarm(0)


def recv_until(ws, kind, limit=400):
    seen = []
    for _ in range(limit):
        msg = ws.receive_json()
        seen.append(msg["type"])
        if msg["type"] == kind:
            return msg
    raise AssertionError(f"no {kind}; saw {seen[-20:]}")


def midi(c, control, value):
    r = c.post("/api/dev/midi", json={"control_name": control, "value": value})
    assert r.status_code == 200, r.text


def sweep(c, control, start, end, step=8):
    step = step if end > start else -step
    for v in list(range(start, end, step)) + [end]:
        midi(c, control, v)


def unlock_through(lesson_id):
    for lid in range(1, lesson_id):
        db.record_attempt(lid, 100, 3, 10)


def test_preset_seeded_and_only_loop_buttons_missing(client):
    status = client.get("/api/mappings/status").json()
    assert status["missing"] == ["deck1_loop_in", "deck1_loop_out", "deck2_loop_in"]
    assert client.get("/api/mappings").json()["crossfader"]["midi_number"] == 8


def test_locked_lesson_cannot_start(client):
    with client.websocket_connect("/ws") as ws:
        ws.send_json({"type": "start_challenge", "lesson_id": 9})
        err = recv_until(ws, "challenge_error")
        assert err["error"] == "Lesson is locked"
    assert client.get("/api/lessons/9").json()["locked"] is True


def test_calibration_completion_requires_lesson_controls(client):
    with client.websocket_connect("/ws") as ws:
        ws.send_json({"type": "complete_calibration"})
        assert recv_until(ws, "calibration_incomplete")["missing"]
        for i, name in enumerate(["deck1_loop_in", "deck1_loop_out", "deck2_loop_in"]):
            db.save_mapping(name, 1 + i // 2, "note_on", 40 + i)
        main.reload_mappings()
        ws.send_json({"type": "complete_calibration"})
        done = recv_until(ws, "challenge_complete")
        assert done["lesson_id"] == 1 and done["stars"] == 3 and done["xp_earned"] == 50
    assert client.get("/api/lessons/2").json()["locked"] is False


def test_full_challenge_scores_once_even_with_trailing_events(client):
    unlock_through(2)
    midi(client, "crossfader", 64)
    with client.websocket_connect("/ws") as ws:
        ws.send_json({"type": "start_challenge", "lesson_id": 2})
        recv_until(ws, "challenge_started")
        sweep(client, "crossfader", 64, 0)
        time.sleep(0.5)
        sweep(client, "crossfader", 0, 127, step=16)
        time.sleep(0.5)
        sweep(client, "crossfader", 127, 64)
        for v in (60, 70, 62, 66, 64):  # trailing jitter after completion
            midi(client, "crossfader", v)
        done = recv_until(ws, "challenge_complete")
        assert done["score"] == 100 and done["stars"] == 3
    time.sleep(0.3)
    assert db.get_progress(2)["attempts"] == 1
    with db.get_db() as conn:
        assert conn.execute("SELECT COUNT(*) FROM challenge_attempts WHERE lesson_id=2").fetchone()[0] == 1


def test_timer_ends_challenge_without_any_midi(client, monkeypatch):
    unlock_through(2)
    monkeypatch.setattr(main, "_duration", lambda lid: 0.6)
    with client.websocket_connect("/ws") as ws:
        ws.send_json({"type": "start_challenge", "lesson_id": 2})
        recv_until(ws, "challenge_started")
        done = recv_until(ws, "challenge_complete")
        assert done["reason"] == "timeout" and done["score"] == 0
    assert db.get_progress(2)["attempts"] == 1


def test_active_challenge_snapshot_and_abort(client):
    unlock_through(2)
    with client.websocket_connect("/ws") as ws:
        ws.send_json({"type": "start_challenge", "lesson_id": 2})
        recv_until(ws, "challenge_started")
        snap = client.get("/api/challenge/active").json()["challenge"]
        assert snap["lesson_id"] == 2 and snap["phase"] == "active" and snap["title"] == "The Crossfader"
        assert 0 < snap["time_left"] <= 45
        ws.send_json({"type": "get_active_challenge"})
        assert recv_until(ws, "challenge_state")["challenge"]["lesson_id"] == 2
        ws.send_json({"type": "abort_challenge"})
        recv_until(ws, "challenge_aborted")
    assert client.get("/api/challenge/active").json()["challenge"] is None
    assert db.get_progress(2) is None  # aborted runs are not recorded


def test_new_socket_gets_running_challenge(client):
    unlock_through(2)
    with client.websocket_connect("/ws") as ws:
        ws.send_json({"type": "start_challenge", "lesson_id": 2})
        recv_until(ws, "challenge_started")
        with client.websocket_connect("/ws") as overlay:
            state = recv_until(overlay, "challenge_state")
            assert state["challenge"]["lesson_id"] == 2


def test_mapping_closes_without_trailing_event(client):
    with client.websocket_connect("/ws") as ws:
        ws.send_json({"type": "start_mapping", "control_name": "deck1_loop_in"})
        recv_until(ws, "mapping_mode")
        for v in (127, 0):
            client.post("/api/dev/midi", json={"channel": 1, "message_type": "note_on", "number": 20, "value": v})
        got = recv_until(ws, "mapping_detected")
        assert got["control_name"] == "deck1_loop_in" and got["number"] == 20
    assert db.get_all_mappings()["deck1_loop_in"]["midi_number"] == 20


def test_cancel_resets_mapping_window(client):
    with client.websocket_connect("/ws") as ws:
        ws.send_json({"type": "start_mapping", "control_name": "deck1_loop_in"})
        recv_until(ws, "mapping_mode")
        client.post("/api/dev/midi", json={"channel": 1, "message_type": "note_on", "number": 20, "value": 127})
        ws.send_json({"type": "cancel_mapping"})
        recv_until(ws, "mapping_mode")
        assert main.mapping_buffer_start is None and main.mapping_mode is None
    assert "deck1_loop_in" not in db.get_all_mappings()


def test_setup_phase_then_timing_feedback_with_clock(client):
    unlock_through(6)
    client.post("/api/dev/clock", json={"bpm": 120})
    try:
        midi(client, "crossfader", 64)
        with client.websocket_connect("/ws") as ws:
            ws.send_json({"type": "start_challenge", "lesson_id": 6})
            assert recv_until(ws, "challenge_setup")["setup_status"] == {"setup_cf_left": False}
            sweep(client, "crossfader", 64, 0)
            recv_until(ws, "challenge_started")
            sweep(client, "crossfader", 0, 127, step=40)
            done = recv_until(ws, "challenge_complete")
            timing = done["feedback"][0]["timing"]
            assert timing["checked"] is True and isinstance(timing["offset_beats"], float)
            assert done["score"] in (70, 100)
    finally:
        client.post("/api/dev/clock", json={"bpm": None})


def test_skill_tree_and_lessons_agree_on_locks(client):
    unlock_through(7)
    tree = {n["id"]: n for n in client.get("/api/skill-tree").json()["nodes"]}
    lessons = {l["id"]: l for l in client.get("/api/lessons").json()}
    for lid, node in tree.items():
        assert (node["state"] == "locked") == (lessons[lid]["locked"] and node["stars"] == 0), lid


def test_new_socket_gets_control_positions(client):
    midi(client, "crossfader", 64)
    midi(client, "deck1_channel_fader", 120)
    with client.websocket_connect("/ws") as ws:
        snap = recv_until(ws, "control_state")
        assert snap["values"]["crossfader"] == 64 and snap["values"]["deck1_channel_fader"] == 120
        midi(client, "crossfader", 3)
        ws.send_json({"type": "get_control_state"})
        assert recv_until(ws, "control_state")["values"]["crossfader"] == 3


def test_attempts_history(client):
    db.record_attempt(2, 80, 2, 50, feedback=[{"criterion_id": "x", "met": True}])
    db.record_attempt(2, 95, 3, 50)
    rows = client.get("/api/attempts?limit=5").json()
    assert [r["score"] for r in rows] == [95, 80]
    assert rows[0]["title"] == "The Crossfader"
    assert rows[1]["feedback"][0]["criterion_id"] == "x"


def test_criterion_met_carries_grid_position(client):
    unlock_through(2)
    with client.websocket_connect("/ws") as ws:
        ws.send_json({"type": "start_challenge", "lesson_id": 2})
        recv_until(ws, "challenge_started")
        sweep(client, "crossfader", 64, 0)
        met = recv_until(ws, "criterion_met")
        assert met["control"] == "crossfader" and met["elapsed"] >= 0 and "score" in met
        assert met["beats"] is None  # no clock running in tests
        ws.send_json({"type": "get_active_challenge"})
        snap = recv_until(ws, "challenge_state")["challenge"]
        assert met["criterion_id"] in snap["met"] and snap["elapsed"] >= 0


def test_spa_fallback_serves_index_for_client_routes(tmp_path):
    (tmp_path / "index.html").write_text("<html>app</html>")
    from fastapi import FastAPI
    from fastapi.testclient import TestClient as TC
    app = FastAPI()
    app.mount("/", main.SPAStaticFiles(directory=str(tmp_path), html=True))
    c = TC(app)
    assert c.get("/lessons/9").text == "<html>app</html>"
    assert c.get("/api/nope").status_code == 404
