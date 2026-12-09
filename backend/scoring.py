import time


class ChallengeSession:
    def __init__(self, challenge_spec: dict, midi_mappings: dict):
        self.spec = challenge_spec
        self.mappings = midi_mappings
        self.reverse_map = self._build_reverse_map(midi_mappings)
        self.criteria_status: dict[str, bool] = {
            c["id"]: False for c in challenge_spec.get("criteria", [])
        }
        self.control_values: dict[str, int] = {}
        self.control_history: dict[str, list[int]] = {}
        self.button_toggle_state: dict[str, bool] = {}  # True = currently on
        self.start_time = time.time()
        self.total_deduction: int = 0
        self.violations: list[dict] = []
        self.order_violations: set[str] = set()
        self._new_violations: list[dict] = []

        # Setup phase
        self._setup_criteria: list[dict] = challenge_spec.get("setup", [])
        self._setup_status: dict[str, bool] = {c["id"]: False for c in self._setup_criteria}
        self._timer_start: float | None = None  # set when setup completes

    def _build_reverse_map(self, mappings: dict) -> dict:
        reverse = {}
        for control_name, m in mappings.items():
            key = (m["midi_channel"], m["midi_type"], m["midi_number"])
            reverse[key] = control_name
        return reverse

    def resolve_control(self, event: dict) -> str | None:
        key = (event.get("channel"), event.get("message_type"), event.get("number"))
        return self.reverse_map.get(key)

    # ── Setup phase ───────────────────────────────────────────────────────────

    def seed_control_values(self, state: dict) -> list[dict]:
        """Pre-seed known control values and auto-complete any setup conditions already satisfied."""
        self.control_values.update(state)
        newly_met = []
        for criterion in self._setup_criteria:
            cid = criterion["id"]
            if self._setup_status.get(cid):
                continue
            control = criterion.get("control")
            if control in state:
                if self._evaluate_static(criterion, state[control]):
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

        newly_met = []
        for criterion in self._setup_criteria:
            cid = criterion["id"]
            if self._setup_status.get(cid):
                continue
            if criterion.get("control") != control_name:
                continue
            if self._evaluate_static(criterion, value):
                self._setup_status[cid] = True
                newly_met.append(criterion)
        return newly_met

    def is_setup_complete(self) -> bool:
        if not self._setup_criteria:
            return True
        return all(self._setup_status.get(c["id"], False) for c in self._setup_criteria)

    def mark_setup_complete(self):
        self._timer_start = time.time()

    @property
    def setup_status(self) -> dict:
        return dict(self._setup_status)

    # ── Challenge phase ───────────────────────────────────────────────────────

    def process_event(self, event: dict) -> list[dict]:
        control_name = self.resolve_control(event)
        if not control_name:
            return []

        value = event.get("value", 0)
        prev = self.control_values.get(control_name)
        self.control_values[control_name] = value
        if control_name not in self.control_history:
            self.control_history[control_name] = []
        self.control_history[control_name].append(value)

        # Track toggle state: flip on each press (value > 0), ignore releases
        if value > 0:
            self.button_toggle_state[control_name] = not self.button_toggle_state.get(control_name, False)

        # Check explicit penalty conditions
        for penalty in self.spec.get("penalties", []):
            if penalty.get("control") != control_name:
                continue
            pid = penalty["id"]
            if any(v["id"] == pid for v in self.violations):
                continue
            if self._evaluate(penalty, value, prev):
                deduction = penalty.get("deduction", 10)
                v = {
                    "id": pid,
                    "description": penalty["description"],
                    "deduction": deduction,
                    "is_violation": True,
                }
                self.violations.append(v)
                self._new_violations.append(v)
                self.total_deduction = min(100, self.total_deduction + deduction)

        # Check criteria — order violations and completion
        newly_met = []
        for criterion in self.spec.get("criteria", []):
            cid = criterion["id"]
            if self.criteria_status[cid]:
                continue
            after = criterion.get("after")
            if after and not self.criteria_status.get(after, False):
                order_deduction = criterion.get("order_deduction", 0)
                if order_deduction > 0 and criterion.get("control") == control_name:
                    if cid not in self.order_violations and self._evaluate(criterion, value, prev):
                        self.order_violations.add(cid)
                        v = {
                            "id": f"order_{cid}",
                            "description": f"Out of order: {criterion['description']}",
                            "deduction": order_deduction,
                            "is_violation": True,
                        }
                        self.violations.append(v)
                        self._new_violations.append(v)
                        self.total_deduction = min(100, self.total_deduction + order_deduction)
                continue
            if criterion.get("control") != control_name:
                continue
            if self._evaluate(criterion, value, prev):
                self.criteria_status[cid] = True
                newly_met.append(criterion)

        return newly_met

    def drain_violations(self) -> list[dict]:
        v = self._new_violations[:]
        self._new_violations.clear()
        return v

    # ── Evaluation helpers ────────────────────────────────────────────────────

    def _evaluate(self, criterion: dict, value: int, prev: int | None) -> bool:
        """Transition-based evaluation — requires prev for positional conditions."""
        condition = criterion["condition"]
        if condition == "reaches_minimum":
            return prev is not None and prev >= 10 and value < 10
        if condition == "reaches_maximum":
            return prev is not None and prev <= 117 and value > 117
        if condition == "at_center":
            return prev is not None and not (50 <= prev <= 77) and 50 <= value <= 77
        if condition == "increases":
            return prev is not None and value > prev + 20
        if condition == "decreases":
            return prev is not None and value < prev - 20
        if condition == "pressed":
            return value > 0
        if condition == "toggled_on":
            # True if this press (value > 0) left the toggle in the ON state
            return value > 0 and self.button_toggle_state.get(criterion["control"], False)
        if condition == "toggled_off":
            # True if this press (value > 0) left the toggle in the OFF state
            return value > 0 and not self.button_toggle_state.get(criterion["control"], False)
        if condition == "increases_from_minimum":
            history = self.control_history.get(criterion["control"], [])
            had_min = any(v < 10 for v in history[:-1]) if history else False
            return had_min and value > 30
        return False

    def _evaluate_static(self, criterion: dict, value: int) -> bool:
        """Static evaluation — checks if value is in target zone, no transition required."""
        condition = criterion["condition"]
        if condition == "reaches_minimum":
            return value < 10
        if condition == "reaches_maximum":
            return value > 117
        if condition == "at_center":
            return 50 <= value <= 77
        if condition == "pressed":
            return value > 0
        return False

    # ── Scoring ───────────────────────────────────────────────────────────────

    def get_score(self) -> int:
        criteria = self.spec.get("criteria", [])
        if not criteria:
            return 100
        total_weight = sum(c.get("weight", 1.0) for c in criteria)
        earned = sum(
            c.get("weight", 1.0) for c in criteria if self.criteria_status[c["id"]]
        )
        raw = int((earned / total_weight) * 100) if total_weight > 0 else 0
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

    def get_xp(self, base_xp: int) -> int:
        stars = self.get_stars()
        multipliers = {3: 1.0, 2: 0.75, 1: 0.5, 0: 0.1}
        return int(base_xp * multipliers[stars])

    def is_complete(self) -> bool:
        criteria = self.spec.get("criteria", [])
        if not criteria:
            return False
        return all(self.criteria_status[c["id"]] for c in criteria)

    def is_timed_out(self, duration: int) -> bool:
        if self._timer_start is None:
            return False
        return time.time() - self._timer_start >= duration

    def get_elapsed(self) -> float:
        start = self._timer_start or self.start_time
        return time.time() - start

    def get_feedback(self) -> list[dict]:
        feedback = [
            {
                "criterion_id": c["id"],
                "description": c["description"],
                "met": self.criteria_status[c["id"]],
                "required": c.get("required", True),
                "weight": c.get("weight", 1.0),
            }
            for c in self.spec.get("criteria", [])
        ]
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
