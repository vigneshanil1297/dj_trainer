"""Plays the ideal run of a lesson against the scoring engine.

Controls move in realistic sweeps (several intermediate values), so passing
through a zone on the way to another one counts — like a real fader would.
"""

from backend.scoring import ChallengeSession, in_zone

START = {"crossfader": 0}  # deck 1 playing; everything else at 64 (knobs centred)
DEFAULT = 64
TARGET = {"reaches_minimum": 0, "reaches_maximum": 127, "at_center": 64}
PREP = {"reaches_minimum": 30, "reaches_maximum": 100, "at_center": 30}


class Wiggle(AssertionError):
    pass


class Runner:
    def __init__(self, lesson, clock_for=None, pause=2.0):
        self.pause = pause  # seconds between deliberate moves
        self.t = 1_000_000.0
        self.lesson = lesson
        self.spec = lesson["challenge"]
        self.values = {}
        self.touched = set()
        self.n = 0
        self.clock_for = clock_for  # fn(event_index) -> clock dict | None
        self.session = ChallengeSession(self.spec, {})
        controls = {c["control"] for k in ("criteria", "setup", "penalties") for c in self.spec.get(k, [])}
        for c in controls:
            self.values[c] = START.get(c, DEFAULT)
        self.session.seed_control_values(dict(self.values))

    def send(self, control, value, mt="control_change"):
        self.values[control] = value
        ev = {"control_name": control, "value": value, "message_type": mt}
        self.n += 1
        self.t += 0.02  # a sweep streams values ~20 ms apart
        now = self.now()
        if not self.session.setup_started:
            self.session.process_setup_event(ev)
            if self.session.is_setup_complete():
                self.session.mark_setup_complete(now)
        else:
            clock = self.clock_for(self.n) if self.clock_for else None
            self.session.process_event(ev, clock=clock, now=now)

    def now(self):
        return self.t

    def sweep(self, control, target):
        cur = self.values[control]
        step = 8 if target > cur else -8
        for v in list(range(cur + step, target, step)) + [target]:
            self.send(control, v)

    def press(self, control):
        self.send(control, 127, "note_on")
        self.send(control, 0, "note_on")

    def perform(self, crit, allow_prep):
        self.t += self.pause
        pacing = crit.get("min_beats_after")
        if pacing and pacing["criterion"] in self.session.met_info:
            # A patient DJ waits out the phrase (no clock → engine assumes 120 BPM).
            ready_at = self.session.met_info[pacing["criterion"]]["time"] + pacing["beats"] * 60 / 120
            self.t = max(self.t, ready_at)
        ctrl, cond = crit["control"], crit["condition"]
        if cond in ("pressed", "toggled_on", "toggled_off"):
            self.press(ctrl)
        else:
            already = in_zone(cond, self.values[ctrl])
            if already and crit.get("mode") != "state":
                if not allow_prep or ctrl in self.touched:
                    raise Wiggle(f"{crit['id']}: {ctrl} already in {cond} zone — needs a pointless wiggle")
                self.sweep(ctrl, PREP[cond])
            if not in_zone(cond, self.values[ctrl]):
                self.sweep(ctrl, TARGET[cond])
        self.touched.add(ctrl)

    def run(self):
        for s in self.spec.get("setup", []):
            if not in_zone(s["condition"], self.values[s["control"]]):
                self.sweep(s["control"], TARGET[s["condition"]])
            self.touched.add(s["control"])
        if not self.session.setup_started:
            self.session.mark_setup_complete(self.now())
        done = set()
        pending = list(self.spec.get("criteria", []))
        while pending:
            crit = next(c for c in pending if not c.get("after") or c["after"] in done)
            pending.remove(crit)
            if not self.session.criteria_status[crit["id"]]:
                self.perform(crit, allow_prep=True)
            done.add(crit["id"])
        self.session.finalize(self.now())
        return self.session
