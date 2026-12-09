"""MIDI → control-name resolution, shared by the live event path and scoring.

Several DJ-202 controls share one (channel, type, number) and differ only in the
value they send — e.g. the four pad-mode buttons all send note 0 on the pad
channel, with the mode in the value's high nibble (0x00 HOT CUE, 0x10 LOOP,
0x20 TR-S, 0x30 SAMPLER) and sub-state flags in the low bits. Calibrations of
the same button have produced 3 vs 2, 19 vs 16, 51 vs 48, so an exact value
match is too strict: we try exact first, then fall back to the high nibble.
"""

from __future__ import annotations

from collections import defaultdict

Key = tuple[int, str, int]


def _norm_type(message_type: str | None) -> str | None:
    # A note_off is the release of the same physical button as its note_on.
    return "note_on" if message_type == "note_off" else message_type


class MappingIndex:
    def __init__(self, mappings: dict[str, dict] | None = None):
        self.mappings: dict[str, dict] = {}
        self._groups: dict[Key, list[tuple[str, int | None]]] = {}
        self.load(mappings or {})

    def load(self, mappings: dict[str, dict]) -> None:
        groups: dict[Key, list[tuple[str, int | None]]] = defaultdict(list)
        for name, m in mappings.items():
            key = (m["midi_channel"], m["midi_type"], m["midi_number"])
            groups[key].append((name, m.get("midi_value")))
        self.mappings = dict(mappings)
        self._groups = dict(groups)

    def resolve(self, channel: int | None, message_type: str | None,
                number: int | None, value: int | None) -> str | None:
        group = self._groups.get((channel, _norm_type(message_type), number))
        if not group:
            return None
        if len(group) == 1:
            return group[0][0]
        if value is None or value == 0:
            # Releases carry no mode information — can't tell which one it was.
            return None
        for name, mv in group:
            if mv is not None and mv == value:
                return name
        for name, mv in group:
            if mv is not None and (mv >> 4) == (value >> 4):
                return name
        return None

    def resolve_event(self, event: dict) -> str | None:
        return self.resolve(event.get("channel"), event.get("message_type"),
                            event.get("number"), event.get("value"))
