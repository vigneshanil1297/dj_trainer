from backend.clock_listener import PPQN, ClockListener
from backend.main import _pick_best_cc
from backend.mapping import MappingIndex
from backend.presets import DJ202_PRESET


def feed_clock(cl, bpm, beats, t0=100.0):
    cl._handle("start", now=t0)
    dt = 60.0 / (bpm * PPQN)
    n = int(beats * PPQN)
    for i in range(n):
        cl._handle("clock", now=t0 + i * dt)
    return t0 + (n - 1) * dt


def test_bpm_is_exact():
    for bpm in (120.0, 128.0, 174.0):
        cl = ClockListener()
        feed_clock(cl, bpm, 8)
        assert cl.bpm == bpm, (bpm, cl.bpm)


def test_position_and_beat_counter():
    cl = ClockListener()
    last = feed_clock(cl, 120.0, 4 * 3 + 1)  # 13 beats of pulses → playhead at 12.958
    pos = cl.get_position(now=last)
    assert abs(pos["beats"] - (13 * PPQN - 1) / PPQN) < 1e-9
    st = cl.get_state()
    assert st["beat"] == 1 and st["bar"] == 3


def test_position_interpolates_between_pulses_but_not_beyond():
    cl = ClockListener()
    last = feed_clock(cl, 120.0, 2)
    pulse = 60.0 / (120 * PPQN)
    base = cl.get_position(now=last)["beats"]
    assert abs(cl.get_position(now=last + pulse / 2)["beats"] - (base + 0.5 / PPQN)) < 1e-9
    assert abs(cl.get_position(now=last + 10)["beats"] - (base + 1 / PPQN)) < 1e-9


def test_no_position_when_stopped():
    cl = ClockListener()
    feed_clock(cl, 120.0, 2)
    cl._handle("stop")
    assert cl.get_position()["beats"] is None


def test_pick_best_cc_prefers_msb_over_jittery_lsb():
    buf = [{"channel": 1, "message_type": "control_change", "number": 23, "value": v} for v in (60, 64, 70)]
    buf += [{"channel": 1, "message_type": "control_change", "number": 55, "value": v} for v in (0, 127, 3, 120)]
    best = _pick_best_cc(buf)
    assert best["number"] == 23 and best["value"] is None


def test_pick_best_cc_keeps_button_press_value():
    buf = [{"channel": 5, "message_type": "note_on", "number": 0, "value": v} for v in (19, 0, 19, 0)]
    assert _pick_best_cc(buf) == {"channel": 5, "message_type": "note_on", "number": 0, "value": 19}


def test_mapping_index_value_nibble_fallback_and_release():
    idx = MappingIndex({
        "hot": {"midi_channel": 5, "midi_type": "note_on", "midi_number": 0, "midi_value": 3},
        "loop": {"midi_channel": 5, "midi_type": "note_on", "midi_number": 0, "midi_value": 19},
        "fader": {"midi_channel": 1, "midi_type": "control_change", "midi_number": 28, "midi_value": 75},
    })
    assert idx.resolve(5, "note_on", 0, 19) == "loop"
    assert idx.resolve(5, "note_on", 0, 2) == "hot"     # same mode, other sub-state bits
    assert idx.resolve(5, "note_on", 0, 0) is None      # release: ambiguous
    assert idx.resolve(1, "control_change", 28, 3) == "fader"  # single match ignores value
    assert idx.resolve(5, "note_off", 0, 19) == "loop"


def test_preset_has_no_collisions():
    idx = MappingIndex(DJ202_PRESET)
    for name, m in DJ202_PRESET.items():
        probe = m["midi_value"] if m["midi_value"] is not None else 100
        assert idx.resolve(m["midi_channel"], m["midi_type"], m["midi_number"], probe) == name
