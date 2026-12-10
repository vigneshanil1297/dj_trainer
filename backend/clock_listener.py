import logging
import threading
import time
from collections import deque

try:
    import mido
except ImportError:  # pragma: no cover - mido is a hard dependency in practice
    mido = None

logger = logging.getLogger(__name__)

SERATO_PORT_KEYWORDS = ["serato", "iac driver"]
PPQN = 24                       # MIDI clock pulses per quarter note (beat)
PULSE_HISTORY = PPQN * 4 + 1    # 4 beats of intervals → stable BPM average


class ClockListener:
    """Follows a MIDI clock (Serato / IAC bus) and exposes tempo + beat position.

    Position convention (MIDI spec): after a Start message, the first clock pulse
    marks the downbeat of beat 1. So after N pulses the playhead sits at
    (N - 1) / 24 beats, and we interpolate between pulses using the current tempo.
    """

    def __init__(self):
        self._thread: threading.Thread | None = None
        self._sim_thread: threading.Thread | None = None
        self._stop_event = threading.Event()
        self._sim_stop = threading.Event()
        self._callback = None
        self._lock = threading.Lock()

        self._pulse_times: deque = deque(maxlen=PULSE_HISTORY)
        self._pulse_count: int = 0
        self._last_pulse_at: float | None = None
        self._is_playing: bool = False
        self._bpm: float | None = None
        self._connected_port: str | None = None

    # ── lifecycle ────────────────────────────────────────────────────────────

    def attach(self, callback):
        """Set the state callback without opening any port (simulation-only runs)."""
        self._callback = callback

    def start(self, callback):
        self._callback = callback
        self._stop_event.clear()
        if mido is None:
            logger.warning("mido unavailable — clock listener not started")
            return
        self._thread = threading.Thread(target=self._run, daemon=True, name="clock-listener")
        self._thread.start()

    def stop(self):
        self._stop_event.set()
        self.stop_simulation()

    # ── public state ─────────────────────────────────────────────────────────

    @property
    def connected(self) -> bool:
        return self._connected_port is not None

    @property
    def is_playing(self) -> bool:
        return self._is_playing

    @property
    def bpm(self) -> float | None:
        return self._bpm

    def _beat_index(self) -> int:
        return max(0, self._pulse_count - 1) // PPQN

    def get_state(self) -> dict:
        with self._lock:
            idx = self._beat_index()
            return {
                "is_playing": self._is_playing,
                "bpm": self._bpm,
                "beat": (idx % 4) + 1,
                "bar": idx // 4,
                "clock_connected": self.connected,
                "clock_port": self._connected_port,
            }

    def get_position(self, now: float | None = None) -> dict:
        """Snapshot used by scoring: fractional beats since Start, interpolated."""
        now = time.time() if now is None else now
        with self._lock:
            beats = None
            if self._is_playing and self._pulse_count > 0:
                beats = (self._pulse_count - 1) / PPQN
                if self._bpm and self._last_pulse_at is not None:
                    pulse_len = 60.0 / (self._bpm * PPQN)
                    # Never extrapolate past the next pulse — if pulses stopped, so did we.
                    beats += min(now - self._last_pulse_at, pulse_len) / (pulse_len * PPQN)
            return {
                "connected": self.connected,
                "playing": self._is_playing,
                "bpm": self._bpm,
                "beats": beats,
            }

    # ── port loop ────────────────────────────────────────────────────────────

    def _find_port(self) -> str | None:
        try:
            for name in mido.get_input_names():
                if any(kw in name.lower() for kw in SERATO_PORT_KEYWORDS):
                    return name
        except Exception:
            pass
        return None

    def _run(self):
        while not self._stop_event.is_set():
            if self._sim_thread is not None:
                time.sleep(1)
                continue
            port_name = self._find_port()
            if not port_name:
                time.sleep(3)
                continue

            logger.info("MIDI clock: connecting to %s", port_name)
            try:
                with mido.open_input(port_name) as port:
                    self._connected_port = port_name
                    self._emit()
                    while not self._stop_event.is_set():
                        for msg in port.iter_pending():
                            self._handle(msg.type)
                        time.sleep(0.001)
            except Exception as e:
                logger.warning("Clock port lost (%s): %s", port_name, e)
            finally:
                self._reset_disconnected()
            time.sleep(2)

    def _reset_disconnected(self):
        with self._lock:
            self._connected_port = None
            self._is_playing = False
            self._bpm = None
        self._emit()

    # ── message handling ─────────────────────────────────────────────────────

    def _handle(self, msg_type: str, now: float | None = None):
        now = time.time() if now is None else now
        emit = False
        with self._lock:
            if msg_type == "clock":
                self._pulse_times.append(now)
                self._pulse_count += 1
                self._last_pulse_at = now
                # Emit on each downbeat (first pulse of a beat).
                if (self._pulse_count - 1) % PPQN == 0:
                    n = len(self._pulse_times)
                    if n >= PPQN + 1:
                        # n timestamps span n-1 intervals; PPQN intervals = 1 beat.
                        span = self._pulse_times[-1] - self._pulse_times[0]
                        if span > 0:
                            beats_spanned = (n - 1) / PPQN
                            self._bpm = round(60.0 * beats_spanned / span, 1)
                    emit = True
            elif msg_type == "start":
                self._pulse_count = 0
                self._pulse_times.clear()
                self._last_pulse_at = None
                self._is_playing = True
                emit = True
            elif msg_type == "stop":
                self._is_playing = False
                self._bpm = None
                emit = True
            elif msg_type == "continue":
                self._is_playing = True
                emit = True
        if emit:
            self._emit()

    def _emit(self):
        if self._callback:
            state = self.get_state()
            state.pop("clock_port", None)
            self._callback({"type": "clock_state", **state})

    # ── simulation (dev / tests) ─────────────────────────────────────────────

    def simulate(self, bpm: float | None):
        """Drive the listener from a synthetic clock. bpm=None stops it."""
        self.stop_simulation()
        if not bpm:
            return
        self._sim_stop.clear()
        with self._lock:
            self._connected_port = f"simulated @ {bpm} BPM"
        self._handle("start")

        def run():
            interval = 60.0 / (bpm * PPQN)
            nxt = time.perf_counter()
            while not self._sim_stop.is_set():
                self._handle("clock")
                nxt += interval
                delay = nxt - time.perf_counter()
                if delay > 0:
                    time.sleep(delay)

        self._sim_thread = threading.Thread(target=run, daemon=True, name="clock-sim")
        self._sim_thread.start()

    def stop_simulation(self):
        if self._sim_thread is not None:
            self._sim_stop.set()
            self._sim_thread.join(timeout=1)
            self._sim_thread = None
            self._reset_disconnected()
