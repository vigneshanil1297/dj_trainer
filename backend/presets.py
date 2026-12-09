"""Default MIDI mapping for the Roland DJ-202 (Serato mode).

Derived from real calibrations of the owner's controller, then mirrored across
decks using the controller's channel layout:

    deck controls  → channel 1 (deck 1) / 2 (deck 2)
    performance pads → channel 5 / 6
    FX unit        → channel 9 / 10
    crossfader     → channel 16

Faders and knobs list the MSB controller number of the 14-bit pair. Pad-mode
buttons share one note and are told apart by the value's high nibble (see
mapping.py). Controls whose MIDI could not be confirmed (loop in/out, shift,
sampler / sequencer pads, deck-2 pads beyond hot cues) are left out: Lesson 1
calibrates just those.
"""

from __future__ import annotations

PRESET_NAME = "Roland DJ-202 (Serato)"


def _cc(ch: int, num: int) -> dict:
    return {"midi_channel": ch, "midi_type": "control_change", "midi_number": num, "midi_value": None}


def _note(ch: int, num: int, value: int | None = None) -> dict:
    return {"midi_channel": ch, "midi_type": "note_on", "midi_number": num, "midi_value": value}


def _deck(d: int) -> dict[str, dict]:
    ch, pads, fx = d, d + 4, d + 8
    p = f"deck{d}_"
    return {
        # mixer strip
        p + "channel_fader": _cc(ch, 28),
        p + "eq_high": _cc(ch, 23),
        p + "eq_mid": _cc(ch, 24),
        p + "eq_low": _cc(ch, 25),
        p + "filter": _cc(ch, 26),
        p + "headphone_cue": _note(ch, 27),
        # transport
        p + "play": _note(ch, 0),
        p + "cue_btn": _note(ch, 1),
        p + "sync": _note(ch, 2),
        p + "sync_off": _note(ch, 3),
        p + "shift_play": _note(ch, 4),
        p + "shift_cue": _note(ch, 5),
        p + "pitch": _cc(ch, 9),
        p + "jog": _cc(ch, 6),
        # FX
        p + "fx_1": _note(fx, 0),
        p + "fx_2": _note(fx, 1),
        p + "fx_3": _note(fx, 2),
        p + "tap": _note(fx, 4),
        p + "fx_knob": _cc(fx, 1),
        # pad modes — same note, mode in value high nibble
        p + "pad_mode_hot_cue": _note(pads, 0, 0x03),
        p + "pad_mode_loop": _note(pads, 0, 0x13),
        p + "pad_mode_sequencer": _note(pads, 0, 0x20),
        p + "pad_mode_sampler": _note(pads, 0, 0x33),
        # hot cues 1–4
        **{f"{p}hot_cue_{i}": _note(pads, i) for i in range(1, 5)},
    }


DJ202_PRESET: dict[str, dict] = {
    "crossfader": _cc(16, 8),
    **_deck(1),
    **_deck(2),
    "deck3_select": _note(1, 8),
    "deck4_select": _note(2, 8),
}
