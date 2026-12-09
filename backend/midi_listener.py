import threading
import time
import logging

logger = logging.getLogger(__name__)

try:
    import mido
    MIDO_AVAILABLE = True
except ImportError:
    MIDO_AVAILABLE = False
    logger.warning("mido not installed — MIDI disabled")


DJ202_KEYWORDS = ["dj-202", "dj202", "roland"]


class MidiListener:
    def __init__(self):
        self.callbacks: list = []
        self.port = None
        self.port_name: str | None = None
        self._stop_event = threading.Event()
        self._thread: threading.Thread | None = None
        self._watch_thread: threading.Thread | None = None
        self.connected = False

    def add_callback(self, fn):
        self.callbacks.append(fn)

    def _dispatch(self, event: dict):
        for cb in self.callbacks:
            try:
                cb(event)
            except Exception as e:
                logger.error("Callback error: %s", e)

    def _find_dj202(self) -> str | None:
        if not MIDO_AVAILABLE:
            return None
        try:
            ports = mido.get_input_names()
        except Exception:
            return None
        for name in ports:
            if any(kw in name.lower() for kw in DJ202_KEYWORDS):
                return name
        return None

    def _listen_loop(self, port_name: str):
        try:
            with mido.open_input(port_name) as port:
                self.port_name = port_name
                self.connected = True
                self._dispatch({"type": "device_status", "connected": True, "device_name": port_name})
                logger.info("Connected to %s", port_name)
                while not self._stop_event.is_set():
                    for msg in port.iter_pending():
                        self._handle_message(msg)
                    time.sleep(0.001)
        except Exception as e:
            logger.error("MIDI listen error: %s", e)
        finally:
            self.connected = False
            self.port_name = None
            self._dispatch({"type": "device_status", "connected": False, "device_name": port_name})

    def _handle_message(self, msg):
        if msg.type == "control_change":
            self._dispatch({
                "type": "midi_event",
                "channel": msg.channel + 1,
                "message_type": "control_change",
                "number": msg.control,
                "value": msg.value,
                "timestamp": time.time(),
            })
        elif msg.type in ("note_on", "note_off"):
            self._dispatch({
                "type": "midi_event",
                "channel": msg.channel + 1,
                "message_type": msg.type,
                "number": msg.note,
                "value": msg.velocity,
                "timestamp": time.time(),
            })

    def _watch_loop(self):
        while not self._stop_event.is_set():
            if not self.connected:
                port_name = self._find_dj202()
                if port_name:
                    t = threading.Thread(target=self._listen_loop, args=(port_name,), daemon=True)
                    t.start()
                    t.join()
            time.sleep(2)

    def start(self):
        if not MIDO_AVAILABLE:
            logger.warning("mido unavailable — MIDI listener not started")
            return
        self._stop_event.clear()
        self._watch_thread = threading.Thread(target=self._watch_loop, daemon=True)
        self._watch_thread.start()
        logger.info("MIDI watcher started")

    def stop(self):
        self._stop_event.set()

    def get_available_ports(self) -> list[str]:
        if not MIDO_AVAILABLE:
            return []
        try:
            return mido.get_input_names()
        except Exception:
            return []
