import logging
import threading
import time
from collections import deque

import mido

logger = logging.getLogger(__name__)

SERATO_PORT_KEYWORDS = ["serato", "iac driver"]
PULSE_HISTORY = 96  # 4 beats → stable BPM average


class ClockListener:
    def __init__(self):
        self._thread: threading.Thread | None = None
        self._stop_event = threading.Event()
        self._callback = None

        self._pulse_times: deque = deque(maxlen=PULSE_HISTORY)
        self._pulse_count: int = 0
        self._is_playing: bool = False
        self._bpm: float | None = None
        self._connected_port: str | None = None

    def start(self, callback):
        self._callback = callback
        self._stop_event.clear()
        self._thread = threading.Thread(target=self._run, daemon=True, name="clock-listener")
        self._thread.start()

    def stop(self):
        self._stop_event.set()

    @property
    def connected(self) -> bool:
        return self._connected_port is not None

    @property
    def is_playing(self) -> bool:
        return self._is_playing

    @property
    def bpm(self) -> float | None:
        return self._bpm

    def get_state(self) -> dict:
        beat = ((self._pulse_count // 24) % 4) + 1
        return {
            "is_playing": self._is_playing,
            "bpm": self._bpm,
            "beat": beat,
            "bar": self._pulse_count // 96,
            "clock_connected": self.connected,
            "clock_port": self._connected_port,
        }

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
                            self._handle(msg)
                        time.sleep(0.001)
            except Exception as e:
                logger.warning("Clock port lost (%s): %s", port_name, e)
            finally:
                self._connected_port = None
                self._is_playing = False
                self._bpm = None
                self._emit()
            time.sleep(2)

    def _handle(self, msg):
        if msg.type == "clock":
            now = time.time()
            self._pulse_times.append(now)
            self._pulse_count += 1
            # Recalculate BPM and emit once per beat
            if len(self._pulse_times) >= 24 and self._pulse_count % 24 == 0:
                span = self._pulse_times[-1] - self._pulse_times[-24]
                if span > 0:
                    self._bpm = round(60.0 / span, 1)
                self._emit()

        elif msg.type == "start":
            self._pulse_count = 0
            self._pulse_times.clear()
            self._is_playing = True
            self._emit()

        elif msg.type == "stop":
            self._is_playing = False
            self._bpm = None
            self._emit()

        elif msg.type == "continue":
            self._is_playing = True
            self._emit()

    def _emit(self):
        if self._callback:
            beat = ((self._pulse_count // 24) % 4) + 1
            self._callback({
                "type": "clock_state",
                "is_playing": self._is_playing,
                "bpm": self._bpm,
                "beat": beat,
                "bar": self._pulse_count // 96,
                "clock_connected": self.connected,
            })
