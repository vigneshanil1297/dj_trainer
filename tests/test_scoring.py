from backend.mapping import MappingIndex
from backend.scoring import ChallengeSession, grid_offset


def ev(control, value, mt="control_change"):
    return {"control_name": control, "value": value, "message_type": mt}


def session(criteria, **extra):
    s = ChallengeSession({"criteria": criteria, **extra}, {})
    s.mark_setup_complete(0.0)
    return s


def crit(cid, control, condition, **kw):
    return {"id": cid, "control": control, "condition": condition, "description": cid, **kw}


def test_positional_criteria_need_a_transition():
    s = session([crit("min", "xf", "reaches_minimum")])
    s.seed_control_values({"xf": 0})
    s.process_event(ev("xf", 0), now=1)  # already there — not a move
    assert not s.criteria_status["min"]
    s.process_event(ev("xf", 60), now=2)
    s.process_event(ev("xf", 3), now=3)
    assert s.criteria_status["min"]


def test_state_mode_is_met_without_moving():
    s = session([crit("a", "xf", "reaches_maximum"),
                 crit("held", "low", "at_center", after="a", mode="state")])
    s.seed_control_values({"xf": 64, "low": 64})
    s.process_event(ev("xf", 127), now=1)
    assert s.criteria_status == {"a": True, "held": True}


def test_penalty_before_guard():
    s = session([crit("swap", "low", "reaches_minimum"), crit("right", "xf", "reaches_maximum", after="swap")],
                penalties=[{"id": "early", "control": "xf", "condition": "reaches_maximum",
                            "deduction": 20, "description": "early", "before": "swap"}])
    s.seed_control_values({"xf": 64, "low": 64})
    s.process_event(ev("low", 0), now=1)
    s.process_event(ev("xf", 127), now=2)
    assert s.violations == [] and s.get_score() == 100


def test_penalty_without_guard_still_fires():
    s = session([crit("x", "low", "reaches_minimum")],
                penalties=[{"id": "boost", "control": "low", "condition": "reaches_maximum",
                            "deduction": 30, "description": "boost"}])
    s.seed_control_values({"low": 64})
    s.process_event(ev("low", 127), now=1)
    s.process_event(ev("low", 0), now=2)
    assert s.get_score() == 70


def test_sweeping_through_center_is_not_an_order_violation():
    s = session([crit("right", "xf", "reaches_maximum"),
                 crit("center", "xf", "at_center", after="right", order_deduction=15)])
    s.seed_control_values({"xf": 0})
    t = 1.0
    for v in range(8, 128, 8):
        s.process_event(ev("xf", v), now=t)
        t += 0.02
    s.process_event(ev("xf", 64), now=t + 1)
    s.finalize(t + 2)
    assert s.violations == [] and s.get_score() == 100


def test_stopping_at_center_too_early_is_an_order_violation():
    s = session([crit("right", "xf", "reaches_maximum"),
                 crit("center", "xf", "at_center", after="right", order_deduction=15)])
    s.seed_control_values({"xf": 0})
    s.process_event(ev("xf", 64), now=1.0)
    s.tick(now=1.5)
    assert [v["id"] for v in s.drain_violations()] == ["order_center"]


def test_toggle_state_seeded_from_app_state():
    s = session([crit("off", "cue", "toggled_off")])
    s.seed_control_values({}, toggle_state={"cue": True})  # already on in Serato
    s.process_event(ev("cue", 127, "note_on"), now=1)
    assert s.criteria_status["off"]


def test_timing_on_and_off_grid():
    c = [crit("cut", "xf", "reaches_maximum", timing={"grid": "bar", "tolerance": 0.5})]
    on = session(c)
    on.seed_control_values({"xf": 0})
    on.process_event(ev("xf", 127), clock={"beats": 16.2, "bpm": 124}, now=1)
    fb = on.get_feedback()[0]["timing"]
    assert fb["on_grid"] and fb["offset_beats"] == 0.2 and on.get_score() == 100

    off = session(c)
    off.seed_control_values({"xf": 0})
    off.process_event(ev("xf", 127), clock={"beats": 17.5, "bpm": 124}, now=1)
    fb = off.get_feedback()[0]
    assert not fb["timing"]["on_grid"] and "late" in fb["timing"]["note"]
    assert off.get_score() == 70 and fb["credit"] == 0.7


def test_timing_unchecked_without_clock():
    s = session([crit("cut", "xf", "reaches_maximum", timing={"grid": "bar"})])
    s.seed_control_values({"xf": 0})
    s.process_event(ev("xf", 127), clock={"beats": None}, now=1)
    assert s.get_feedback()[0]["timing"]["checked"] is False
    assert s.get_score() == 100


def test_grid_offset_sign():
    assert grid_offset(15.75, 4) == -0.25
    assert grid_offset(16.25, 4) == 0.25


def test_pacing_with_clock_and_estimated():
    c = [crit("start", "xf", "at_center"),
         crit("end", "xf", "reaches_maximum", after="start", min_beats_after={"criterion": "start", "beats": 64})]
    rushed = session(c)
    rushed.seed_control_values({"xf": 0})
    rushed.process_event(ev("xf", 64), clock={"beats": 10.0}, now=1)
    rushed.process_event(ev("xf", 127), clock={"beats": 20.0}, now=2)
    p = rushed.get_feedback()[1]["pacing"]
    assert not p["ok"] and p["beats"] == 10 and not p["estimated"]
    assert rushed.get_score() == 75

    patient = session(c)
    patient.seed_control_values({"xf": 0})
    patient.process_event(ev("xf", 64), now=0)
    patient.process_event(ev("xf", 127), now=30)  # 30 s at assumed 120 BPM = 60 beats ≥ 48
    p = patient.get_feedback()[1]["pacing"]
    assert p["ok"] and p["estimated"]


def test_scoring_resolves_value_disambiguated_buttons():
    idx = MappingIndex({
        "hot": {"midi_channel": 5, "midi_type": "note_on", "midi_number": 0, "midi_value": 3},
        "loop": {"midi_channel": 5, "midi_type": "note_on", "midi_number": 0, "midi_value": 19},
    })
    s = ChallengeSession({"criteria": [crit("p", "loop", "pressed")]}, idx)
    s.mark_setup_complete(0)
    s.process_event({"channel": 5, "message_type": "note_on", "number": 0, "value": 16}, now=1)
    assert s.criteria_status["p"]


def test_deductions_floor_at_zero():
    s = session([crit("x", "a", "pressed")],
                penalties=[{"id": f"p{i}", "control": "b", "condition": "pressed", "deduction": 60,
                            "description": "p"} for i in range(3)])
    s.process_event(ev("b", 127, "note_on"), now=1)
    assert s.get_score() == 0 and s.get_stars() == 0
