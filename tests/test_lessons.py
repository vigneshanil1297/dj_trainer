"""Lesson data is code: validate structure and prove every lesson can score 100%."""

import pytest

from backend.lessons_data import LESSONS
from backend.scoring import GRID_BEATS
from tests.golden import Runner

CONDITIONS = {"reaches_minimum", "reaches_maximum", "at_center", "pressed", "toggled_on",
              "toggled_off", "increases", "decreases", "increases_from_minimum"}
TECHNIQUE = [l for l in LESSONS if l["challenge"]["type"] == "technique"]
CALIBRATION = [l for l in LESSONS if l["challenge"]["type"] == "calibration"]


def test_ids_unique_and_prereqs_valid():
    ids = [l["id"] for l in LESSONS]
    assert len(ids) == len(set(ids))
    for l in LESSONS:
        for p in l["prerequisites"]:
            assert p in ids and p != l["id"], (l["id"], p)


def test_prerequisite_graph_is_acyclic():
    by_id = {l["id"]: l for l in LESSONS}
    state = {}

    def visit(i):
        assert state.get(i) != "open", f"cycle through lesson {i}"
        if state.get(i) == "done":
            return
        state[i] = "open"
        for p in by_id[i]["prerequisites"]:
            visit(p)
        state[i] = "done"

    for i in by_id:
        visit(i)


def test_exactly_one_calibration_lesson():
    assert len(CALIBRATION) == 1


@pytest.mark.parametrize("lesson", TECHNIQUE, ids=lambda l: f"L{l['id']}")
def test_challenge_spec_is_well_formed(lesson):
    ch = lesson["challenge"]
    calib_controls = {s["control"] for s in CALIBRATION[0]["challenge"]["steps"]}
    crit = ch["criteria"]
    cids = [c["id"] for c in crit]
    assert crit and len(cids) == len(set(cids))
    assert ch.get("duration", 0) > 0
    for c in crit + ch.get("setup", []) + ch.get("penalties", []):
        assert c["condition"] in CONDITIONS, c
        assert c["control"] in calib_controls, f"{c['control']} can't be calibrated"
        assert c.get("mode", "transition") in ("transition", "state")
    for c in crit:
        if c.get("after"):
            assert c["after"] in cids and cids.index(c["after"]) != cids.index(c["id"])
        if c.get("timing"):
            g = c["timing"].get("grid", "bar")
            assert g in GRID_BEATS or isinstance(g, (int, float))
        if c.get("min_beats_after"):
            assert c["min_beats_after"]["criterion"] in cids
    for p in ch.get("penalties", []):
        if p.get("before"):
            assert p["before"] in cids
    assert abs(sum(c.get("weight", 1.0) for c in crit) - 1.0) < 0.011 or all("weight" not in c for c in crit)


@pytest.mark.parametrize("lesson", TECHNIQUE, ids=lambda l: f"L{l['id']}")
def test_golden_path_scores_100_without_clock(lesson):
    s = Runner(lesson).run()
    assert s.is_complete(), {k: v for k, v in s.criteria_status.items() if not v}
    assert s.violations == []
    assert s.get_score() == 100
    assert s.get_stars() == 3


@pytest.mark.parametrize("lesson", TECHNIQUE, ids=lambda l: f"L{l['id']}")
def test_golden_path_on_the_grid_scores_100_with_clock(lesson):
    # Every event lands on a bar line, 4 bars apart — on grid, and slow enough for pacing.
    clock = lambda n: {"connected": True, "playing": True, "bpm": 124.0, "beats": n * 16.0}
    s = Runner(lesson, clock_for=clock).run()
    assert s.get_score() == 100
    for row in s.get_feedback():
        if "timing" in row:
            assert row["timing"]["checked"] and row["timing"]["on_grid"]


def test_timed_lessons_lose_points_off_grid():
    timed = [l for l in TECHNIQUE if any(c.get("timing") for c in l["challenge"]["criteria"])]
    assert len(timed) >= 4
    clock = lambda n: {"connected": True, "playing": True, "bpm": 124.0, "beats": n * 16.0 + 2.0}
    for lesson in timed:
        s = Runner(lesson, clock_for=clock).run()
        assert s.is_complete()
        assert s.get_score() < 100, lesson["id"]
