"""Challenge scoring.

A ChallengeSession evaluates a stream of resolved MIDI events against a lesson's
challenge spec. Spec features:

criteria[]          id, control, condition, weight, required
  after             criterion id that must be met first
  order_deduction   points lost if this fires while `after` is unmet
  mode              "transition" (default): control must *enter* the target zone
                    "state": met as soon as the control *is* in the zone (after
                    `after` is met) — for "keep X here" checks
  timing            {"grid": "beat"|"bar"|"phrase"|<beats>, "tolerance": beats,
                     "weight": 0..1} — the move should land on the beat grid.
                    Needs a running MIDI clock; unchecked (full credit) without.
  min_beats_after   {"criterion": id, "beats": N, "tolerance": 0..1, "weight": 0..1}
                    — at least N beats must pass between `criterion` and this one.
                    Uses the clock if running, else wall time at the last known
                    (or assumed 120) BPM.
setup[]             positions required before the timer starts (static check)
penalties[]         control, condition, deduction; optional `before` criterion
                    id — the penalty only applies while that criterion is unmet.
"""

from __future__ import annotations

import time

from .mapping import MappingIndex

GRID_BEATS = {"beat": 1, "bar": 4, "phrase": 32}  # phrase = 8 bars
DEFAULT_TIMING_TOLERANCE = 0.5   # beats
DEFAULT_TIMING_WEIGHT = 0.3      # share of a criterion's weight riding on timing
DEFAULT_PACING_TOLERANCE = 0.25  # allowed shortfall as a fraction of min beats
DEFAULT_PACING_WEIGHT = 0.5
FALLBACK_BPM = 120.0
CENTER_DWELL = 0.35  # seconds a control must rest in center to count as "stopped there"

MIN_ZONE, MAX_ZONE = 10, 117
CENTER_LO, CENTER_HI = 50, 77


def in_zone(condition: str, value: int) -> bool:
    if condition == "reaches_minimum":
        return value < MIN_ZONE
    if condition == "reaches_maximum":
        return value > MAX_ZONE
    if condition == "at_center":
        return CENTER_LO <= value <= CENTER_HI
    if condition == "pressed":
        return value > 0
    return False


def grid_offset(beats: float, grid: float) -> float:
    """Signed distance in beats to the nearest grid line (negative = early)."""
    off = beats % grid
    return off if off <= grid / 2 else off - grid


class ChallengeSession:
    def __init__(self, challenge_spec: dict, midi_mappings: dict | MappingIndex):
        self.spec = challenge_spec
        self.index = midi_mappings if isinstance(midi_mappings, MappingIndex) else MappingIndex(midi_mappings)
        self.criteria: list[dict] = challenge_spec.get("criteria", [])
        self.criteria_status: dict[str, bool] = {c["id"]: False for c in self.criteria}
        self.met_info: dict[str, dict] = {}
        self.control_values: dict[str, int] = {}
        self.control_history: dict[str, list[int]] = {}
        self.button_toggle_state: dict[str, bool] = {}  # True = currently on
        self.start_time = time.time()
        self.total_deduction: int = 0
        self.violations: list[dict] = []
        self.order_violations: set[str] = set()
        self._new_violations: list[dict] = []
        self._pending_order: dict[str, float] = {}
        self._criteria_by_id = {c["id"]: c for c in self.criteria}
        self.last_bpm: float | None = None

        self._setup_criteria: list[dict] = challenge_spec.get("setup", [])
        self._setup_status: dict[str, bool] = {c["id"]: False for c in self._setup_criteria}
        self._timer_start: float | None = None  # set when setup completes

    def resolve_control(self, event: dict) -> str | None:
        return event.get("control_name") or self.index.resolve_event(event)

    # ── Setup phase ───────────────────────────────────────────────────────────

    def seed_control_values(self, state: dict, toggle_state: dict | None = None) -> list[dict]:
        """Pre-seed known control values and auto-complete setup conditions already satisfied."""
        self.control_values.update(state)
        if toggle_state:
            self.button_toggle_state.update(toggle_state)
        newly_met = []
        for criterion in self._setup_criteria:
            cid = criterion["id"]
            if self._setup_status.get(cid):
                continue
            control = criterion.get("control")
            if control in state and self._evaluate_static(criterion, state[control]):
                self._setup_status[cid] = True
                newly_met.append(criterion)
        return newly_met

    def process_setup_event(self, event: dict) -> list[dict]:
        """Evaluate setup conditions. Returns newly-met setup criteria."""
        control_name = self.resolve_control(event)
        if not control_name:
            return []
        value = event.get("value", 0)
        self.control_values[control_name] = value
        self._track_toggle(event, control_name, value)

        newly_met = []
        for criterion in self._setup_criteria:
            cid = criterion["id"]
            if self._setup_status.get(cid) or criterion.get("control") != control_name:
                continue
            if self._evaluate_static(criterion, value):
                self._setup_status[cid] = True
                newly_met.append(criterion)
        return newly_met

    def is_setup_complete(self) -> bool:
        return all(self._setup_status.get(c["id"], False) for c in self._setup_criteria)

    def mark_setup_complete(self, now: float | None = None):
        self._timer_start = time.time() if now is None else now

    @property
    def setup_started(self) -> bool:
        return self._timer_start is not None

    @property
    def setup_status(self) -> dict:
        return dict(self._setup_status)

    # ── Challenge phase ───────────────────────────────────────────────────────

    def _track_toggle(self, event: dict, control_name: str, value: int):
        if value > 0 and event.get("message_type") != "control_change":
            self.button_toggle_state[control_name] = not self.button_toggle_state.get(control_name, False)

    def process_event(self, event: dict, clock: dict | None = None, now: float | None = None) -> list[dict]:
        control_name = self.resolve_control(event)
        if not control_name:
            return []
        now = time.time() if now is None else now
        if clock and clock.get("bpm"):
            self.last_bpm = clock["bpm"]

        value = event.get("value", 0)
        prev = self.control_values.get(control_name)
        self.control_values[control_name] = value
        self.control_history.setdefault(control_name, []).append(value)
        self._track_toggle(event, control_name, value)

        for penalty in self.spec.get("penalties", []):
            if penalty.get("control") != control_name:
                continue
            before = penalty.get("before")
            if before and self.criteria_status.get(before):
                continue
            pid = penalty["id"]
            if any(v["id"] == pid for v in self.violations):
                continue
            if self._evaluate(penalty, value, prev):
                self._add_violation(pid, penalty["description"], penalty.get("deduction", 10), control_name)

        self._flush_pending(now, control_name, value)

        newly_met = []
        met_keys: set[tuple[str, str]] = set()
        # Loop until stable: meeting one criterion can satisfy a state-mode one waiting on it.
        progressed = True
        while progressed:
            progressed = False
            for criterion in self.criteria:
                cid = criterion["id"]
                if self.criteria_status[cid]:
                    continue
                after = criterion.get("after")
                if after and not self.criteria_status.get(after, False):
                    continue
                ctrl = criterion.get("control")
                if criterion.get("mode") == "state":
                    hit = ctrl in self.control_values and self._evaluate_static(criterion, self.control_values[ctrl])
                else:
                    hit = ctrl == control_name and self._evaluate(criterion, value, prev)
                if hit:
                    self.criteria_status[cid] = True
                    self.met_info[cid] = {"time": now, "beats": (clock or {}).get("beats")}
                    newly_met.append(criterion)
                    met_keys.add((ctrl, criterion["condition"]))
                    progressed = True

        # Out-of-order moves. A move that just met a criterion doesn't also count as a
        # premature attempt at a later one with the same target (e.g. two "back to center" steps).
        for criterion in self.criteria:
            cid = criterion["id"]
            after = criterion.get("after")
            if (self.criteria_status[cid] or not after or self.criteria_status.get(after, False)
                    or criterion.get("order_deduction", 0) <= 0 or criterion.get("mode") == "state"
                    or criterion.get("control") != control_name or cid in self.order_violations
                    or cid in self._pending_order
                    or (control_name, criterion["condition"]) in met_keys):
                continue
            if self._evaluate(criterion, value, prev):
                if criterion["condition"] == "at_center":
                    # Faders sweep *through* center on the way to the other end — only count
                    # it if the control actually stops there.
                    self._pending_order[cid] = now
                else:
                    self._order_violation(criterion)
        return newly_met

    def _order_violation(self, criterion: dict):
        self.order_violations.add(criterion["id"])
        self._add_violation(f"order_{criterion['id']}", f"Out of order: {criterion['description']}",
                            criterion["order_deduction"], criterion.get("control"))

    def _flush_pending(self, now: float, control_name: str | None = None, value: int | None = None,
                       final: bool = False):
        for cid, since in list(self._pending_order.items()):
            criterion = self._criteria_by_id[cid]
            ctrl = criterion["control"]
            current = value if ctrl == control_name else self.control_values.get(ctrl)
            if self.criteria_status[cid] or current is None or not in_zone("at_center", current):
                del self._pending_order[cid]          # moved on through — not a violation
            elif final or now - since >= CENTER_DWELL:
                del self._pending_order[cid]
                self._order_violation(criterion)

    def tick(self, now: float | None = None):
        """Confirm center order-violations once the dwell time has passed (call periodically)."""
        self._flush_pending(time.time() if now is None else now)

    def finalize(self, now: float | None = None):
        """Settle pending checks; call once when the challenge ends."""
        self._flush_pending(time.time() if now is None else now, final=True)

    def _add_violation(self, vid: str, description: str, deduction: int, control: str | None = None):
        v = {"id": vid, "description": description, "deduction": deduction, "is_violation": True,
             "control": control}
        self.violations.append(v)
        self._new_violations.append(v)
        self.total_deduction = min(100, self.total_deduction + deduction)

    def drain_violations(self) -> list[dict]:
        v = self._new_violations[:]
        self._new_violations.clear()
        return v

    # ── Evaluation helpers ────────────────────────────────────────────────────

    def _evaluate(self, criterion: dict, value: int, prev: int | None) -> bool:
        """Transition-based evaluation — the control must enter the zone from outside."""
        condition = criterion["condition"]
        if condition in ("reaches_minimum", "reaches_maximum", "at_center"):
            return prev is not None and not in_zone(condition, prev) and in_zone(condition, value)
        if condition == "increases":
            return prev is not None and value > prev + 20
        if condition == "decreases":
            return prev is not None and value < prev - 20
        if condition == "pressed":
            return value > 0
        if condition == "toggled_on":
            return value > 0 and self.button_toggle_state.get(criterion["control"], False)
        if condition == "toggled_off":
            return value > 0 and not self.button_toggle_state.get(criterion["control"], False)
        if condition == "increases_from_minimum":
            history = self.control_history.get(criterion["control"], [])
            return any(v < MIN_ZONE for v in history[:-1]) and value > 30
        return False

    def _evaluate_static(self, criterion: dict, value: int) -> bool:
        """Position check, no transition required."""
        return in_zone(criterion["condition"], value)

    # ── Timing / pacing ───────────────────────────────────────────────────────

    def _timing_result(self, criterion: dict) -> dict | None:
        spec = criterion.get("timing")
        if not spec or not self.criteria_status[criterion["id"]]:
            return None
        grid_name = spec.get("grid", "bar")
        grid = GRID_BEATS.get(grid_name, grid_name) if isinstance(grid_name, str) else grid_name
        tol = spec.get("tolerance", DEFAULT_TIMING_TOLERANCE)
        beats = self.met_info.get(criterion["id"], {}).get("beats")
        if beats is None:
            return {"checked": False, "grid": grid_name, "note": "Timing not checked — no MIDI clock running"}
        off = grid_offset(beats, float(grid))
        ok = abs(off) <= tol
        if abs(off) < 0.05:
            note = f"Right on the {grid_name}"
        else:
            note = f"{abs(off):.2f} beats {'early' if off < 0 else 'late'} for the {grid_name}"
        return {"checked": True, "on_grid": ok, "offset_beats": round(off, 3), "grid": grid_name, "note": note}

    def _pacing_result(self, criterion: dict) -> dict | None:
        spec = criterion.get("min_beats_after")
        cid = criterion["id"]
        if not spec or not self.criteria_status[cid]:
            return None
        ref = spec["criterion"]
        if not self.criteria_status.get(ref):
            return None
        need = spec["beats"]
        tol = spec.get("tolerance", DEFAULT_PACING_TOLERANCE)
        a, b = self.met_info.get(ref, {}), self.met_info.get(cid, {})
        if a.get("beats") is not None and b.get("beats") is not None:
            span, estimated = b["beats"] - a["beats"], False
        else:
            bpm = self.last_bpm or FALLBACK_BPM
            span, estimated = (b["time"] - a["time"]) * bpm / 60.0, True
        ok = span >= need * (1 - tol)
        note = f"{span:.0f} of {need} beats ({span / 4:.0f} of {need / 4:.0f} bars)"
        if estimated:
            note += f" — estimated at {self.last_bpm or FALLBACK_BPM:.0f} BPM"
        return {"checked": True, "ok": ok, "beats": round(span, 1), "target_beats": need,
                "estimated": estimated, "note": note}

    def _credit(self, criterion: dict) -> float:
        """Fraction of the criterion's weight earned (0..1)."""
        if not self.criteria_status[criterion["id"]]:
            return 0.0
        credit = 1.0
        t = self._timing_result(criterion)
        if t and t["checked"] and not t["on_grid"]:
            credit -= criterion["timing"].get("weight", DEFAULT_TIMING_WEIGHT)
        p = self._pacing_result(criterion)
        if p and not p["ok"]:
            credit -= criterion["min_beats_after"].get("weight", DEFAULT_PACING_WEIGHT)
        return max(0.0, credit)

    # ── Scoring ───────────────────────────────────────────────────────────────

    def get_score(self) -> int:
        if not self.criteria:
            return 100
        total_weight = sum(c.get("weight", 1.0) for c in self.criteria)
        if total_weight <= 0:
            return 0
        earned = sum(c.get("weight", 1.0) * self._credit(c) for c in self.criteria)
        raw = int(round(earned / total_weight * 100))
        return max(0, raw - self.total_deduction)

    def get_stars(self) -> int:
        score = self.get_score()
        if score >= 90:
            return 3
        if score >= 70:
            return 2
        if score >= 50:
            return 1
        return 0

    def is_complete(self) -> bool:
        return bool(self.criteria) and all(self.criteria_status.values())

    def is_timed_out(self, duration: int, now: float | None = None) -> bool:
        if self._timer_start is None:
            return False
        now = time.time() if now is None else now
        return now - self._timer_start >= duration

    def time_left(self, duration: int, now: float | None = None) -> float | None:
        if self._timer_start is None:
            return None
        now = time.time() if now is None else now
        return max(0.0, duration - (now - self._timer_start))

    def get_elapsed(self) -> float:
        start = self._timer_start or self.start_time
        return time.time() - start

    def get_feedback(self) -> list[dict]:
        feedback = []
        for c in self.criteria:
            row = {
                "criterion_id": c["id"],
                "description": c["description"],
                "met": self.criteria_status[c["id"]],
                "required": c.get("required", True),
                "weight": c.get("weight", 1.0),
                "credit": round(self._credit(c), 2),
            }
            t = self._timing_result(c)
            if t:
                row["timing"] = t
            p = self._pacing_result(c)
            if p:
                row["pacing"] = p
            feedback.append(row)
        for v in self.violations:
            feedback.append({
                "criterion_id": v["id"],
                "description": v["description"],
                "met": False,
                "required": True,
                "weight": 0,
                "is_violation": True,
                "deduction": v["deduction"],
            })
        return feedback
