LESSONS = [
    # ─── PHASE 1: KNOW YOUR GEAR ──────────────────────────────────────────────
    {
        "id": 1,
        "phase": 1,
        "phase_name": "Know Your Gear",
        "order_in_phase": 1,
        "title": "Controller Overview",
        "subtitle": "Meet your Roland DJ-202",
        "xp_reward": 50,
        "estimated_minutes": 5,
        "prerequisites": [],
        "theory": (
            "Your Roland DJ-202 is a two-deck DJ controller. Think of it as two CD players "
            "side by side — Deck 1 on the left, Deck 2 on the right — feeding into a mixer "
            "in the middle.\n\n"
            "**The Decks** control individual tracks: play, pause, cue points, tempo.\n\n"
            "**The Mixer** controls how those tracks blend together: channel faders, EQ "
            "knobs, the crossfader, and effects.\n\n"
            "The goal of DJing is to seamlessly move from one track to the next so the "
            "energy on the dancefloor never drops. Every control on this box exists to help "
            "you do that."
        ),
        "key_concepts": ["deck", "mixer", "channel fader", "crossfader", "EQ"],
        "instructions": [
            "Look at the left side — that's Deck 1. Right side — Deck 2.",
            "Between the decks is the mixer section.",
            "Find the long horizontal slider at the very bottom center — that's the crossfader.",
            "Find the two vertical sliders (one each side of center) — those are channel faders.",
            "Above each channel fader are three knobs stacked vertically: HI, MID, LOW (the EQ).",
        ],
        "challenge": {
            "type": "calibration",
            "description": "Move each control as prompted so the app can learn your controller layout.",
            "steps": [
                {"instruction": "Move the CROSSFADER all the way left then right", "control": "crossfader"},
                {"instruction": "Move the LEFT CHANNEL FADER all the way up then down", "control": "deck1_channel_fader"},
                {"instruction": "Move the RIGHT CHANNEL FADER all the way up then down", "control": "deck2_channel_fader"},
                {"instruction": "Turn the LOW EQ knob on the LEFT deck (bottom-most EQ knob, left side)", "control": "deck1_eq_low"},
                {"instruction": "Turn the LOW EQ knob on the RIGHT deck (bottom-most EQ knob, right side)", "control": "deck2_eq_low"},
                {"instruction": "Turn the MID EQ knob on the LEFT deck (middle EQ knob, left side)", "control": "deck1_eq_mid"},
                {"instruction": "Turn the MID EQ knob on the RIGHT deck (middle EQ knob, right side)", "control": "deck2_eq_mid"},
                {"instruction": "Turn the HI EQ knob on the LEFT deck (top EQ knob, left side)", "control": "deck1_eq_high"},
                {"instruction": "Turn the HI EQ knob on the RIGHT deck (top EQ knob, right side)", "control": "deck2_eq_high"},
                {"instruction": "Turn the FILTER knob on the LEFT deck", "control": "deck1_filter"},
                {"instruction": "Turn the FILTER knob on the RIGHT deck", "control": "deck2_filter"},
                {"instruction": "Press HOT CUE pad 1 on Deck 1 (first performance pad, left side)", "control": "deck1_hot_cue_1"},
                {"instruction": "Press HOT CUE pad 2 on Deck 1 (second performance pad, left side)", "control": "deck1_hot_cue_2"},
                {"instruction": "Press HOT CUE pad 1 on Deck 2 (first performance pad, right side)", "control": "deck2_hot_cue_1"},
                {"instruction": "Press the LOOP IN button on Deck 1", "control": "deck1_loop_in"},
                {"instruction": "Press the LOOP OUT / EXIT button on Deck 1", "control": "deck1_loop_out"},
                {"instruction": "Press the LOOP IN button on Deck 2", "control": "deck2_loop_in"},
                {"instruction": "Press the LOOP OUT / EXIT button on Deck 2", "control": "deck2_loop_out"},
                {"instruction": "Press HOT CUE pad 3 on Deck 1 (third performance pad, left side)", "control": "deck1_hot_cue_3"},
                {"instruction": "Press HOT CUE pad 4 on Deck 1 (fourth performance pad, left side)", "control": "deck1_hot_cue_4"},
                {"instruction": "Press HOT CUE pad 2 on Deck 2 (second performance pad, right side)", "control": "deck2_hot_cue_2"},
                {"instruction": "Press HOT CUE pad 3 on Deck 2 (third performance pad, right side)", "control": "deck2_hot_cue_3"},
                {"instruction": "Press HOT CUE pad 4 on Deck 2 (fourth performance pad, right side)", "control": "deck2_hot_cue_4"},
                {"instruction": "Move the PITCH FADER on Deck 1 (left side) all the way up then down", "control": "deck1_pitch"},
                {"instruction": "Move the PITCH FADER on Deck 2 (right side) all the way up then down", "control": "deck2_pitch"},
                {"instruction": "Press FX Button 1 on Deck 1 (first FX button, left channel)", "control": "deck1_fx_1"},
                {"instruction": "Press FX Button 2 on Deck 1 (second FX button, left channel)", "control": "deck1_fx_2"},
                {"instruction": "Press FX Button 3 on Deck 1 (third FX button, left channel)", "control": "deck1_fx_3"},
                {"instruction": "Press FX Button 1 on Deck 2 (first FX button, right channel)", "control": "deck2_fx_1"},
                {"instruction": "Press FX Button 2 on Deck 2 (second FX button, right channel)", "control": "deck2_fx_2"},
                {"instruction": "Press FX Button 3 on Deck 2 (third FX button, right channel)", "control": "deck2_fx_3"},
                {"instruction": "Turn the FX BEATS/LEVEL knob on Deck 1 fully left then right", "control": "deck1_fx_knob"},
                {"instruction": "Turn the FX BEATS/LEVEL knob on Deck 2 fully left then right", "control": "deck2_fx_knob"},
                {"instruction": "Spin the JOG WHEEL on Deck 1 several rotations in both directions", "control": "deck1_jog"},
                {"instruction": "Spin the JOG WHEEL on Deck 2 several rotations in both directions", "control": "deck2_jog"},
                {"instruction": "Hold the SHIFT button on Deck 1 (left side shift key)", "control": "deck1_shift"},
                {"instruction": "Hold the SHIFT button on Deck 2 (right side shift key)", "control": "deck2_shift"},

                # ── Transport buttons ──────────────────────────────────────────
                {"instruction": "Press the PLAY/PAUSE button on Deck 1", "control": "deck1_play"},
                {"instruction": "Press the PLAY/PAUSE button on Deck 2", "control": "deck2_play"},
                {"instruction": "Press the CUE button on Deck 1 (above Play/Pause, left side)", "control": "deck1_cue_btn"},
                {"instruction": "Press the CUE button on Deck 2 (above Play/Pause, right side)", "control": "deck2_cue_btn"},
                {"instruction": "Press the SYNC button on Deck 1", "control": "deck1_sync"},
                {"instruction": "Press the SYNC button on Deck 2", "control": "deck2_sync"},
                {"instruction": "Press the TAP / FX MODE button on Deck 1", "control": "deck1_tap"},
                {"instruction": "Press the TAP / FX MODE button on Deck 2", "control": "deck2_tap"},

                # ── Headphone cue ──────────────────────────────────────────────
                {"instruction": "Press the CUE button on the LEFT channel strip (below the EQ knobs) — routes Deck 1 to headphones", "control": "deck1_headphone_cue"},
                {"instruction": "Press the CUE button on the RIGHT channel strip (below the EQ knobs) — routes Deck 2 to headphones", "control": "deck2_headphone_cue"},

                # ── Deck 3 / 4 select ──────────────────────────────────────────
                {"instruction": "Press the DECK 3 button on the left side (switches left controls to Deck 3)", "control": "deck3_select"},
                {"instruction": "Press the DECK 4 button on the right side (switches right controls to Deck 4)", "control": "deck4_select"},

                # ── Pad mode buttons ───────────────────────────────────────────
                {"instruction": "Press the HOT CUE pad mode button on Deck 1 (leftmost mode button above the pads)", "control": "deck1_pad_mode_hot_cue"},
                {"instruction": "Press the LOOP pad mode button on Deck 1", "control": "deck1_pad_mode_loop"},
                {"instruction": "Press the TR-S / SEQUENCER pad mode button on Deck 1", "control": "deck1_pad_mode_sequencer"},
                {"instruction": "Press the SAMPLER pad mode button on Deck 1 (rightmost mode button)", "control": "deck1_pad_mode_sampler"},
                {"instruction": "Press the HOT CUE pad mode button on Deck 2 (leftmost mode button above the pads)", "control": "deck2_pad_mode_hot_cue"},
                {"instruction": "Press the LOOP pad mode button on Deck 2", "control": "deck2_pad_mode_loop"},
                {"instruction": "Press the TR-S / SEQUENCER pad mode button on Deck 2", "control": "deck2_pad_mode_sequencer"},
                {"instruction": "Press the SAMPLER pad mode button on Deck 2 (rightmost mode button)", "control": "deck2_pad_mode_sampler"},

                # ── Hot cues 5–8 (switch to HOT CUE mode first) ───────────────
                {"instruction": "Switch Deck 1 to HOT CUE mode (press the HOT CUE mode button), then press pad 5", "control": "deck1_hot_cue_5"},
                {"instruction": "Press HOT CUE pad 6 on Deck 1 (still in HOT CUE mode)", "control": "deck1_hot_cue_6"},
                {"instruction": "Press HOT CUE pad 7 on Deck 1", "control": "deck1_hot_cue_7"},
                {"instruction": "Press HOT CUE pad 8 on Deck 1", "control": "deck1_hot_cue_8"},
                {"instruction": "Switch Deck 2 to HOT CUE mode, then press pad 5", "control": "deck2_hot_cue_5"},
                {"instruction": "Press HOT CUE pad 6 on Deck 2", "control": "deck2_hot_cue_6"},
                {"instruction": "Press HOT CUE pad 7 on Deck 2", "control": "deck2_hot_cue_7"},
                {"instruction": "Press HOT CUE pad 8 on Deck 2", "control": "deck2_hot_cue_8"},

                # ── Loop pads (switch to LOOP mode first) ─────────────────────
                {"instruction": "Switch Deck 1 to LOOP mode (press the LOOP mode button), then press Loop pad 1 (1/8 bar)", "control": "deck1_loop_pad_1"},
                {"instruction": "Press Loop pad 2 on Deck 1 (1/4 bar)", "control": "deck1_loop_pad_2"},
                {"instruction": "Press Loop pad 3 on Deck 1 (1/2 bar)", "control": "deck1_loop_pad_3"},
                {"instruction": "Press Loop pad 4 on Deck 1 (1 bar)", "control": "deck1_loop_pad_4"},
                {"instruction": "Press Loop pad 5 on Deck 1 (2 bar)", "control": "deck1_loop_pad_5"},
                {"instruction": "Press Loop pad 6 on Deck 1 (4 bar)", "control": "deck1_loop_pad_6"},
                {"instruction": "Press Loop pad 7 on Deck 1 (8 bar)", "control": "deck1_loop_pad_7"},
                {"instruction": "Press Loop pad 8 on Deck 1 (16 bar)", "control": "deck1_loop_pad_8"},
                {"instruction": "Switch Deck 2 to LOOP mode, then press Loop pad 1", "control": "deck2_loop_pad_1"},
                {"instruction": "Press Loop pad 2 on Deck 2", "control": "deck2_loop_pad_2"},
                {"instruction": "Press Loop pad 3 on Deck 2", "control": "deck2_loop_pad_3"},
                {"instruction": "Press Loop pad 4 on Deck 2", "control": "deck2_loop_pad_4"},
                {"instruction": "Press Loop pad 5 on Deck 2", "control": "deck2_loop_pad_5"},
                {"instruction": "Press Loop pad 6 on Deck 2", "control": "deck2_loop_pad_6"},
                {"instruction": "Press Loop pad 7 on Deck 2", "control": "deck2_loop_pad_7"},
                {"instruction": "Press Loop pad 8 on Deck 2", "control": "deck2_loop_pad_8"},

                # ── Sampler pads (switch to SAMPLER mode first) ────────────────
                {"instruction": "Switch Deck 1 to SAMPLER mode (press the SAMPLER mode button), then press Sampler pad 1", "control": "deck1_sampler_1"},
                {"instruction": "Press Sampler pad 2 on Deck 1", "control": "deck1_sampler_2"},
                {"instruction": "Press Sampler pad 3 on Deck 1", "control": "deck1_sampler_3"},
                {"instruction": "Press Sampler pad 4 on Deck 1", "control": "deck1_sampler_4"},
                {"instruction": "Press Sampler pad 5 on Deck 1", "control": "deck1_sampler_5"},
                {"instruction": "Press Sampler pad 6 on Deck 1", "control": "deck1_sampler_6"},
                {"instruction": "Press Sampler pad 7 on Deck 1", "control": "deck1_sampler_7"},
                {"instruction": "Press Sampler pad 8 on Deck 1", "control": "deck1_sampler_8"},
                {"instruction": "Switch Deck 2 to SAMPLER mode, then press Sampler pad 1", "control": "deck2_sampler_1"},
                {"instruction": "Press Sampler pad 2 on Deck 2", "control": "deck2_sampler_2"},
                {"instruction": "Press Sampler pad 3 on Deck 2", "control": "deck2_sampler_3"},
                {"instruction": "Press Sampler pad 4 on Deck 2", "control": "deck2_sampler_4"},
                {"instruction": "Press Sampler pad 5 on Deck 2", "control": "deck2_sampler_5"},
                {"instruction": "Press Sampler pad 6 on Deck 2", "control": "deck2_sampler_6"},
                {"instruction": "Press Sampler pad 7 on Deck 2", "control": "deck2_sampler_7"},
                {"instruction": "Press Sampler pad 8 on Deck 2", "control": "deck2_sampler_8"},

                # ── Sequencer pads (switch to TR-S mode first) ─────────────────
                {"instruction": "Switch Deck 1 to TR-S mode (press the TR-S/SEQUENCER mode button), then press Sequencer step pad 1", "control": "deck1_seq_1"},
                {"instruction": "Press Sequencer step pad 2 on Deck 1", "control": "deck1_seq_2"},
                {"instruction": "Press Sequencer step pad 3 on Deck 1", "control": "deck1_seq_3"},
                {"instruction": "Press Sequencer step pad 4 on Deck 1", "control": "deck1_seq_4"},
                {"instruction": "Press Sequencer step pad 5 on Deck 1", "control": "deck1_seq_5"},
                {"instruction": "Press Sequencer step pad 6 on Deck 1", "control": "deck1_seq_6"},
                {"instruction": "Press Sequencer step pad 7 on Deck 1", "control": "deck1_seq_7"},
                {"instruction": "Press Sequencer step pad 8 on Deck 1", "control": "deck1_seq_8"},
                {"instruction": "Switch Deck 2 to TR-S mode, then press Sequencer step pad 1", "control": "deck2_seq_1"},
                {"instruction": "Press Sequencer step pad 2 on Deck 2", "control": "deck2_seq_2"},
                {"instruction": "Press Sequencer step pad 3 on Deck 2", "control": "deck2_seq_3"},
                {"instruction": "Press Sequencer step pad 4 on Deck 2", "control": "deck2_seq_4"},
                {"instruction": "Press Sequencer step pad 5 on Deck 2", "control": "deck2_seq_5"},
                {"instruction": "Press Sequencer step pad 6 on Deck 2", "control": "deck2_seq_6"},
                {"instruction": "Press Sequencer step pad 7 on Deck 2", "control": "deck2_seq_7"},
                {"instruction": "Press Sequencer step pad 8 on Deck 2", "control": "deck2_seq_8"},

                # ── Param buttons ──────────────────────────────────────────────
                {"instruction": "Press the PARAM ◀ button (left parameter button) on Deck 1", "control": "deck1_param_1"},
                {"instruction": "Press the PARAM ▶ button (right parameter button / Param 2) on Deck 1", "control": "deck1_param_2"},
                {"instruction": "Press the PARAM ◀ button on Deck 2", "control": "deck2_param_1"},
                {"instruction": "Press the PARAM ▶ button on Deck 2", "control": "deck2_param_2"},

                # ── Shift combos (hold SHIFT then press the second button) ──────
                {"instruction": "Hold SHIFT on Deck 1 and press SYNC — this registers as Sync Off", "control": "deck1_sync_off"},
                {"instruction": "Hold SHIFT on Deck 2 and press SYNC — Sync Off on Deck 2", "control": "deck2_sync_off"},
                {"instruction": "Hold SHIFT on Deck 1 and press the TR-S / SEQUENCER mode button — this is Pattern mode", "control": "deck1_pad_mode_pattern"},
                {"instruction": "Hold SHIFT on Deck 2 and press the TR-S / SEQUENCER mode button — Pattern mode on Deck 2", "control": "deck2_pad_mode_pattern"},
                {"instruction": "Hold SHIFT on Deck 1 and press the CUE button — this is Previous Cue / Return to start", "control": "deck1_shift_cue"},
                {"instruction": "Hold SHIFT on Deck 2 and press the CUE button — Previous Cue on Deck 2", "control": "deck2_shift_cue"},
                {"instruction": "Hold SHIFT on Deck 1 and press PLAY/PAUSE — this is the Stutter function", "control": "deck1_shift_play"},
                {"instruction": "Hold SHIFT on Deck 2 and press PLAY/PAUSE — Stutter on Deck 2", "control": "deck2_shift_play"},
            ],
            "hints": [
                "Move each control slowly and fully — the app detects any CC change",
                "For pad steps: switch to the correct pad mode BEFORE pressing the pad",
                "For Shift combos: hold Shift first, then press the second button — release both",
            ],
        },
    },

    # ─── PHASE 1 / LESSON 2 ───────────────────────────────────────────────────
    {
        "id": 2,
        "phase": 1,
        "phase_name": "Know Your Gear",
        "order_in_phase": 2,
        "title": "The Crossfader",
        "subtitle": "Your main blend control",
        "xp_reward": 75,
        "estimated_minutes": 5,
        "prerequisites": [1],
        "theory": (
            "The crossfader is the horizontal slider at the bottom of your mixer. "
            "It controls the balance between Deck 1 (left) and Deck 2 (right).\n\n"
            "- **Full left** → only Deck 1 plays through the main output\n"
            "- **Full right** → only Deck 2 plays through the main output\n"
            "- **Center** → both decks play equally\n\n"
            "A **cut mix** snaps the crossfader quickly from one side to the other. "
            "A **blend** moves it slowly. "
            "Most beginner DJs start with slow blends and graduate to clean cuts."
        ),
        "key_concepts": ["crossfader", "cut", "blend"],
        "instructions": [
            "Push the crossfader all the way to the left — Deck 1 is now solo in the output.",
            "Push it all the way to the right — Deck 2 solo.",
            "Rest it in the exact center (64/127) — both decks at equal volume.",
            "Practice moving it smoothly from left to right in about 4 seconds.",
        ],
        "challenge": {
            "type": "technique",
            "duration": 45,
            "description": "Demonstrate crossfader control: left → right → center",
            "criteria": [
                {
                    "id": "to_left",
                    "description": "Crossfader moved to full left",
                    "control": "crossfader",
                    "condition": "reaches_minimum",
                    "weight": 0.3,
                    "required": True,
                },
                {
                    "id": "to_right",
                    "description": "Crossfader moved to full right",
                    "control": "crossfader",
                    "condition": "reaches_maximum",
                    "after": "to_left",
                    "order_deduction": 15,
                    "weight": 0.4,
                    "required": True,
                },
                {
                    "id": "to_center",
                    "description": "Crossfader returned to center",
                    "control": "crossfader",
                    "condition": "at_center",
                    "after": "to_right",
                    "order_deduction": 15,
                    "weight": 0.3,
                    "required": True,
                },
            ],
            "hints": [
                "Full left = slider pushed all the way left",
                "Full right = slider pushed all the way right",
                "Center = resting position in the middle",
            ],
        },
    },

    # ─── PHASE 1 / LESSON 3 ───────────────────────────────────────────────────
    {
        "id": 3,
        "phase": 1,
        "phase_name": "Know Your Gear",
        "order_in_phase": 3,
        "title": "Channel Faders & Gain",
        "subtitle": "Individual track volumes",
        "xp_reward": 75,
        "estimated_minutes": 6,
        "prerequisites": [1],
        "theory": (
            "**Channel faders** control the volume of each individual deck going into the mixer. "
            "They are separate from the crossfader.\n\n"
            "- **Full up (max)** → that deck is at full volume in the mix\n"
            "- **Full down (0)** → that deck is silent\n\n"
            "**Why use channel faders when you have a crossfader?**\n"
            "Many DJs use channel faders for mixing (instead of the crossfader) because "
            "they give finer, more precise volume control. The crossfader is better for "
            "quick cuts. Channel faders are better for gradual blends.\n\n"
            "**Gain** is a separate knob that sets the sensitivity of the incoming signal "
            "from that track. Think of it as a trim — set it once per track so your channel "
            "fader at max produces a consistent level. A good starting point is center position."
        ),
        "key_concepts": ["channel fader", "gain", "unity gain"],
        "instructions": [
            "Push the LEFT channel fader to the top — Deck 1 is at full volume.",
            "Pull it back down to zero.",
            "Repeat with the RIGHT channel fader.",
            "For a mix, both channel faders should be fully open when tracks are playing.",
        ],
        "challenge": {
            "type": "technique",
            "duration": 40,
            "description": "Raise both channel faders to max, then bring them both to zero",
            "criteria": [
                {
                    "id": "ch1_up",
                    "description": "Left channel fader raised to max",
                    "control": "deck1_channel_fader",
                    "condition": "reaches_maximum",
                    "weight": 0.25,
                    "required": True,
                },
                {
                    "id": "ch2_up",
                    "description": "Right channel fader raised to max",
                    "control": "deck2_channel_fader",
                    "condition": "reaches_maximum",
                    "weight": 0.25,
                    "required": True,
                },
                {
                    "id": "ch1_down",
                    "description": "Left channel fader back to zero",
                    "control": "deck1_channel_fader",
                    "condition": "reaches_minimum",
                    "weight": 0.25,
                    "required": True,
                },
                {
                    "id": "ch2_down",
                    "description": "Right channel fader back to zero",
                    "control": "deck2_channel_fader",
                    "condition": "reaches_minimum",
                    "weight": 0.25,
                    "required": True,
                },
            ],
            "hints": [
                "Push each fader all the way to the top",
                "Then pull each back to zero",
            ],
        },
    },

    # ─── PHASE 1 / LESSON 4 ───────────────────────────────────────────────────
    {
        "id": 4,
        "phase": 1,
        "phase_name": "Know Your Gear",
        "order_in_phase": 4,
        "title": "EQ Fundamentals",
        "subtitle": "Shaping your sound",
        "xp_reward": 100,
        "estimated_minutes": 8,
        "prerequisites": [1],
        "theory": (
            "EQ (equaliser) lets you boost or cut frequency bands in a track:\n\n"
            "- **HI (High)** → cymbals, hi-hats, air, brightness (above ~4kHz)\n"
            "- **MID (Mid)** → vocals, synth leads, guitars (~400Hz–4kHz)\n"
            "- **LOW (Low)** → kick drum, bassline, sub-bass (below ~400Hz)\n\n"
            "**Center position** = no boost or cut (unity).\n"
            "**Turned fully counter-clockwise (killed)** = that frequency band is completely removed.\n"
            "**Turned fully clockwise (boosted)** = that band is amplified.\n\n"
            "The most important EQ band for DJs is the **LOW**. Two tracks playing "
            "simultaneously will almost always have clashing kick drums and basslines. "
            "EQ gives you the tool to manage that clash — which is the foundation of "
            "every professional DJ transition."
        ),
        "key_concepts": ["HI EQ", "MID EQ", "LOW EQ", "kill", "boost", "unity"],
        "instructions": [
            "Find the three EQ knobs on the left (Deck 1): HI, MID, LOW.",
            "Turn the LOW knob fully counter-clockwise — the bass on Deck 1 is now killed.",
            "Return it to center.",
            "Turn the LOW knob on the RIGHT deck (Deck 2) fully counter-clockwise.",
            "Return it to center.",
        ],
        "challenge": {
            "type": "technique",
            "duration": 45,
            "description": "Kill and restore the bass on both decks",
            "criteria": [
                {
                    "id": "kill_deck1_low",
                    "description": "Bass killed on Deck 1 (Low EQ to minimum)",
                    "control": "deck1_eq_low",
                    "condition": "reaches_minimum",
                    "weight": 0.25,
                    "required": True,
                },
                {
                    "id": "restore_deck1_low",
                    "description": "Bass restored on Deck 1",
                    "control": "deck1_eq_low",
                    "condition": "at_center",
                    "after": "kill_deck1_low",
                    "weight": 0.25,
                    "required": False,
                },
                {
                    "id": "kill_deck2_low",
                    "description": "Bass killed on Deck 2 (Low EQ to minimum)",
                    "control": "deck2_eq_low",
                    "condition": "reaches_minimum",
                    "weight": 0.25,
                    "required": True,
                },
                {
                    "id": "restore_deck2_low",
                    "description": "Bass restored on Deck 2",
                    "control": "deck2_eq_low",
                    "condition": "at_center",
                    "after": "kill_deck2_low",
                    "weight": 0.25,
                    "required": False,
                },
            ],
            "hints": [
                "Turn the LOW knob fully counter-clockwise to kill",
                "Center position = no cut/boost",
            ],
        },
    },

    # ─── PHASE 2: YOUR FIRST MIX ──────────────────────────────────────────────
    {
        "id": 5,
        "phase": 2,
        "phase_name": "Your First Mix",
        "order_in_phase": 1,
        "title": "Setting Levels",
        "subtitle": "Gain staging before every mix",
        "xp_reward": 100,
        "estimated_minutes": 8,
        "prerequisites": [2, 3],
        "theory": (
            "Before you mix a track in, you need to set the levels correctly. "
            "This process is called **gain staging** and it's done before the audience hears the incoming track.\n\n"
            "**Correct starting position:**\n"
            "- Channel faders: fully open (max)\n"
            "- Crossfader: on the side of the track that's currently playing (e.g., full left if Deck 1 is playing)\n"
            "- All EQ knobs: center (unity gain)\n"
            "- Incoming deck's channel fader: can be down if you're using crossfader only\n\n"
            "**Why this matters:** If your levels are wrong before a mix, the energy will "
            "either spike (too loud) or drop (too quiet) when the new track comes in. "
            "Professional DJs have consistent levels every single time because they always "
            "start from the same base position."
        ),
        "key_concepts": ["gain staging", "unity", "pre-mix position"],
        "instructions": [
            "Set the crossfader to full left (Deck 1 is playing).",
            "Set both channel faders to maximum.",
            "Set all EQ knobs on both decks to center position.",
            "This is your default starting position before every mix.",
        ],
        "challenge": {
            "type": "technique",
            "duration": 60,
            "description": "Set up for a mix: crossfader left, both channel faders up, EQs at center",
            "criteria": [
                {
                    "id": "cf_left",
                    "description": "Crossfader positioned to Deck 1 (left)",
                    "control": "crossfader",
                    "condition": "reaches_minimum",
                    "weight": 0.2,
                    "required": True,
                },
                {
                    "id": "ch1_open",
                    "description": "Left channel fader open",
                    "control": "deck1_channel_fader",
                    "condition": "reaches_maximum",
                    "weight": 0.2,
                    "required": True,
                },
                {
                    "id": "ch2_open",
                    "description": "Right channel fader open",
                    "control": "deck2_channel_fader",
                    "condition": "reaches_maximum",
                    "weight": 0.2,
                    "required": True,
                },
                {
                    "id": "eq1_low_center",
                    "description": "Deck 1 Low EQ at center",
                    "control": "deck1_eq_low",
                    "condition": "at_center",
                    "weight": 0.2,
                    "required": False,
                },
                {
                    "id": "eq2_low_center",
                    "description": "Deck 2 Low EQ at center",
                    "control": "deck2_eq_low",
                    "condition": "at_center",
                    "weight": 0.2,
                    "required": False,
                },
            ],
            "hints": [
                "Crossfader all the way left first",
                "Then bring both channel faders to the top",
                "Check your EQ knobs are centered",
            ],
        },
    },

    # ─── PHASE 2 / LESSON 2 ───────────────────────────────────────────────────
    {
        "id": 6,
        "phase": 2,
        "phase_name": "Your First Mix",
        "order_in_phase": 2,
        "title": "The Cut Mix",
        "subtitle": "Snapping between tracks",
        "xp_reward": 125,
        "estimated_minutes": 8,
        "prerequisites": [5],
        "theory": (
            "The **cut mix** (or hard cut) is the simplest transition: you snap the crossfader "
            "instantly from one deck to the other.\n\n"
            "It sounds like switching channels on a TV — abrupt, immediate. "
            "Used at exactly the right moment (a beat boundary), a cut mix sounds perfectly clean.\n\n"
            "**When to cut:**\n"
            "- At the start of a phrase (every 8 or 16 bars)\n"
            "- At a drop or build\n"
            "- On beat 1 of a new section\n\n"
            "Cutting off-beat sounds jarring. Cutting on-beat sounds intentional. "
            "For now, just practice the physical movement — snap the crossfader across "
            "in one fast motion."
        ),
        "key_concepts": ["cut mix", "hard cut", "phrase", "on-beat"],
        "instructions": [
            "Start with the crossfader at full left (Deck 1 playing).",
            "In one fast motion, snap the crossfader to full right (Deck 2).",
            "The movement should take less than half a second.",
            "Practice this 5 times until it feels natural.",
        ],
        "challenge": {
            "type": "technique",
            "duration": 30,
            "description": "Perform a clean cut mix: snap crossfader from left to right",
            "setup": [
                {
                    "id": "setup_cf_left",
                    "control": "crossfader",
                    "condition": "reaches_minimum",
                    "description": "Crossfader at full left (Deck 1 playing)",
                },
            ],
            "criteria": [
                {
                    "id": "fast_cut",
                    "description": "Cut crossfader to full right in one fast motion",
                    "control": "crossfader",
                    "condition": "reaches_maximum",
                    "weight": 1.0,
                    "required": True,
                    "timing": {"grid": "bar", "tolerance": 0.5},
                },
            ],
            "hints": [
                "Setup: push crossfader to full left first — timer starts when you do",
                "Then snap it all the way right in one fast motion",
                "Timing: with Serato's MIDI clock running, land the cut on the first beat of a bar for full marks",
            ],
        },
    },

    # ─── PHASE 2 / LESSON 3 ───────────────────────────────────────────────────
    {
        "id": 7,
        "phase": 2,
        "phase_name": "Your First Mix",
        "order_in_phase": 3,
        "title": "The Blend",
        "subtitle": "Smooth crossfader transitions",
        "xp_reward": 125,
        "estimated_minutes": 10,
        "prerequisites": [6],
        "theory": (
            "A **blend** (or slow mix) moves the crossfader gradually from one deck to the other "
            "over several beats — typically 16 to 32 bars.\n\n"
            "This creates a gradual shift in energy as the new track fades in while the old one fades out. "
            "It's the most forgiving type of transition for beginners because "
            "small timing errors are less noticeable when the change happens slowly.\n\n"
            "**Tips for a clean blend:**\n"
            "- Move the crossfader at a consistent, even speed\n"
            "- Start the incoming track at a phrase boundary\n"
            "- Make sure both tracks are at similar BPM (or use Sync)\n"
            "- Both channel faders should be at max during the blend"
        ),
        "key_concepts": ["blend", "slow mix", "fade in", "fade out"],
        "instructions": [
            "Crossfader at full left, both channel faders at max.",
            "Over 8 seconds, move the crossfader from full left to full right — smoothly and evenly.",
            "Don't rush or pause midway.",
            "Practice until the motion feels slow and controlled.",
        ],
        "challenge": {
            "type": "technique",
            "duration": 25,
            "description": "Smooth blend: move crossfader slowly from full left to full right",
            "setup": [
                {
                    "id": "setup_cf_left",
                    "control": "crossfader",
                    "condition": "reaches_minimum",
                    "description": "Crossfader at full left",
                },
                {
                    "id": "setup_d1_open",
                    "control": "deck1_channel_fader",
                    "condition": "reaches_maximum",
                    "description": "Left channel fader open (max)",
                },
                {
                    "id": "setup_d2_open",
                    "control": "deck2_channel_fader",
                    "condition": "reaches_maximum",
                    "description": "Right channel fader open (max)",
                },
            ],
            "criteria": [
                {
                    "id": "passes_center",
                    "description": "Crossfader passes through center",
                    "control": "crossfader",
                    "condition": "at_center",
                    "weight": 0.4,
                    "required": True,
                },
                {
                    "id": "reaches_right",
                    "description": "Crossfader reaches full right",
                    "control": "crossfader",
                    "condition": "reaches_maximum",
                    "after": "passes_center",
                    "weight": 0.6,
                    "required": True,
                },
            ],
            "hints": [
                "Setup: crossfader full left + both channel faders up — timer starts when ready",
                "Then move the crossfader slowly through center all the way to the right",
            ],
        },
    },

    # ─── PHASE 3: CLEAN TRANSITIONS ───────────────────────────────────────────
    {
        "id": 8,
        "phase": 3,
        "phase_name": "Clean Transitions",
        "order_in_phase": 1,
        "title": "Why Bass Clashes",
        "subtitle": "The problem every transition has",
        "xp_reward": 100,
        "estimated_minutes": 8,
        "prerequisites": [7],
        "theory": (
            "When two tracks play simultaneously during a blend, their basslines overlap. "
            "Two kick drums fighting each other creates a muddy, boomy mess — called a **bass clash**.\n\n"
            "The low frequencies carry the most energy in a mix. If both tracks have active bass, "
            "the combined output is nearly double the intended level. On a club system this can "
            "blow speakers; on a home setup it just sounds awful.\n\n"
            "**The solution:** Only one track's bass plays at a time during a transition.\n\n"
            "You already know how to kill the bass with the Low EQ knob. "
            "The technique is: before bringing in the new track, kill its bass with the Low EQ. "
            "Once the transition is complete, restore the bass on the new track."
        ),
        "key_concepts": ["bass clash", "low frequency", "bass kill before mix"],
        "instructions": [
            "When Deck 1 is playing, turn Deck 2's Low EQ fully counter-clockwise (bass killed).",
            "Now perform a blend or cut mix.",
            "After Deck 2 is the main track, restore its Low EQ to center.",
            "This simple habit eliminates bass clash.",
        ],
        "challenge": {
            "type": "technique",
            "duration": 50,
            "description": "Kill incoming bass before mixing, then restore it",
            "criteria": [
                {
                    "id": "kill_incoming_bass",
                    "description": "Kill bass on incoming deck (Deck 2 Low EQ to minimum)",
                    "control": "deck2_eq_low",
                    "condition": "reaches_minimum",
                    "weight": 0.4,
                    "required": True,
                },
                {
                    "id": "perform_crossfade",
                    "description": "Crossfader moved to Deck 2",
                    "control": "crossfader",
                    "condition": "reaches_maximum",
                    "after": "kill_incoming_bass",
                    "order_deduction": 20,
                    "weight": 0.3,
                    "required": True,
                },
                {
                    "id": "restore_bass",
                    "description": "Restore bass on Deck 2 after transition",
                    "control": "deck2_eq_low",
                    "condition": "at_center",
                    "after": "perform_crossfade",
                    "weight": 0.3,
                    "required": False,
                },
            ],
            "hints": [
                "First kill the bass on Deck 2 (incoming track)",
                "Then move the crossfader to the right",
                "Then restore Deck 2's bass knob to center",
            ],
        },
    },

    # ─── PHASE 3 / LESSON 2 ───────────────────────────────────────────────────
    {
        "id": 9,
        "phase": 3,
        "phase_name": "Clean Transitions",
        "order_in_phase": 2,
        "title": "The Bass Swap",
        "subtitle": "The signature DJ technique",
        "xp_reward": 200,
        "estimated_minutes": 12,
        "prerequisites": [8],
        "theory": (
            "The **bass swap** is one of the most important techniques in DJing. "
            "Rather than just killing the incoming bass, you actively trade the bass "
            "from one deck to the other — creating a smooth, professional handoff.\n\n"
            "**The sequence:**\n"
            "1. Deck 1 is playing, Deck 2 is cued up with Low EQ killed\n"
            "2. Blend or cut the crossfader toward Deck 2\n"
            "3. **At the moment of transition:** cut Deck 1's Low EQ to zero AND raise Deck 2's Low EQ to center — simultaneously\n"
            "4. The bass 'swaps' from Deck 1 to Deck 2 in an instant\n\n"
            "Done right, the kick and bassline never double up. The music sounds continuous. "
            "The crowd never notices the track changed.\n\n"
            "This takes practice. Start slowly and gradually speed up until both hands move at the same time."
        ),
        "key_concepts": ["bass swap", "simultaneous EQ", "transition technique"],
        "instructions": [
            "Deck 2's Low EQ should be at zero (killed) before you start.",
            "When ready to transition, in one motion: turn Deck 1's Low EQ to zero AND turn Deck 2's Low EQ to center.",
            "Both movements should happen within 2 seconds of each other.",
            "Move the crossfader to Deck 2 at the same time or just before.",
        ],
        "challenge": {
            "type": "technique",
            "duration": 60,
            "description": "Execute a bass swap: kill Deck 1 bass and restore Deck 2 bass together",
            "setup": [
                {
                    "id": "setup_d2_bass",
                    "control": "deck2_eq_low",
                    "condition": "reaches_minimum",
                    "description": "Kill Deck 2 bass before the swap (incoming deck prep)",
                },
            ],
            "criteria": [
                {
                    "id": "kill_deck1_bass",
                    "description": "Deck 1 bass cut to zero",
                    "control": "deck1_eq_low",
                    "condition": "reaches_minimum",
                    "weight": 0.45,
                    "required": True,
                    "timing": {"grid": "bar", "tolerance": 0.5},
                },
                {
                    "id": "restore_deck2_bass",
                    "description": "Deck 2 bass restored to center",
                    "control": "deck2_eq_low",
                    "condition": "at_center",
                    "after": "kill_deck1_bass",
                    "order_deduction": 25,
                    "weight": 0.45,
                    "required": True,
                },
                {
                    "id": "crossfade_deck2",
                    "description": "Crossfader moved to Deck 2",
                    "control": "crossfader",
                    "condition": "reaches_maximum",
                    "weight": 0.1,
                    "required": False,
                },
            ],
            "hints": [
                "Setup: Kill Deck 2 bass first — timer starts once it's killed",
                "Then cut Deck 1's Low EQ and restore Deck 2's at the same time",
                "Move the crossfader right during or just before the swap",
                "Timing: with Serato's MIDI clock running, make the bass kill on the first beat of a bar",
            ],
        },
    },

    # ─── PHASE 3 / LESSON 3 ───────────────────────────────────────────────────
    {
        "id": 10,
        "phase": 3,
        "phase_name": "Clean Transitions",
        "order_in_phase": 3,
        "title": "Filter Sweeps",
        "subtitle": "Tension and release in transitions",
        "xp_reward": 150,
        "estimated_minutes": 10,
        "prerequisites": [9],
        "theory": (
            "A **filter** sweeps through frequencies, removing everything above or below a cutoff point. "
            "Your DJ-202 has a filter knob on each channel.\n\n"
            "- **Counter-clockwise** = high-pass filter (removes bass, leaves highs) — sounds thin and distant\n"
            "- **Center** = no filter applied\n"
            "- **Clockwise** = low-pass filter (removes highs, leaves bass) — sounds muffled and dark\n\n"
            "**As a transition tool:**\n"
            "Sweep the filter on the incoming track from closed (fully counter-clockwise) to open (center) "
            "as it comes into the mix. This creates a swelling, dramatic entry — very popular in house and techno.\n\n"
            "Alternatively, apply a filter to the outgoing track as it exits, creating a fade-into-the-distance effect."
        ),
        "key_concepts": ["filter", "high-pass", "low-pass", "sweep", "filter in/out"],
        "instructions": [
            "Find the Filter knob on each channel (often labeled 'FILTER' or has an icon).",
            "Turn Deck 2's filter fully counter-clockwise (high-pass, thin sound).",
            "As you blend in Deck 2, smoothly sweep the filter from counter-clockwise back to center.",
            "The incoming track will swell in frequency range as it enters the mix.",
        ],
        "challenge": {
            "type": "technique",
            "duration": 45,
            "description": "Filter sweep in: open the filter on Deck 2 from minimum to center",
            "criteria": [
                {
                    "id": "close_filter",
                    "description": "Deck 2 filter closed (counter-clockwise minimum)",
                    "control": "deck2_filter",
                    "condition": "reaches_minimum",
                    "weight": 0.4,
                    "required": True,
                },
                {
                    "id": "open_filter",
                    "description": "Filter swept to center (opened up)",
                    "control": "deck2_filter",
                    "condition": "at_center",
                    "after": "close_filter",
                    "weight": 0.6,
                    "required": True,
                },
            ],
            "hints": [
                "Turn the Filter knob on Deck 2 all the way left first",
                "Then smoothly sweep it back to center",
            ],
        },
    },

    # ─── PHASE 3 / LESSON 4 ───────────────────────────────────────────────────
    {
        "id": 11,
        "phase": 3,
        "phase_name": "Clean Transitions",
        "order_in_phase": 4,
        "title": "The Full Transition",
        "subtitle": "Putting it all together",
        "xp_reward": 300,
        "estimated_minutes": 15,
        "prerequisites": [10],
        "theory": (
            "A professional transition combines multiple techniques at once:\n\n"
            "1. **Prepare the incoming track:** kill its bass (Low EQ to zero)\n"
            "2. **Close the filter:** turn filter counter-clockwise on incoming track\n"
            "3. **Blend in:** move crossfader toward the incoming track over 16–32 bars\n"
            "4. **Bass swap:** at the peak of the blend, swap the bass from old to new deck\n"
            "5. **Open the filter:** sweep filter to center on the new track\n"
            "6. **Finalise:** cut the old track's HI EQ or let it fade naturally\n\n"
            "You don't need all 6 every time — pick 2 or 3 that suit the music. "
            "But knowing all of them gives you options in any situation.\n\n"
            "This is the challenge where all your skills come together for the first time."
        ),
        "key_concepts": ["full transition", "technique combination", "timing"],
        "instructions": [
            "Kill Deck 2's bass (Low EQ counter-clockwise) and close its filter.",
            "Begin blending the crossfader from left to right.",
            "Execute the bass swap at center position.",
            "Open the filter on Deck 2 as it becomes the main track.",
        ],
        "challenge": {
            "type": "technique",
            "duration": 90,
            "description": "Full transition: prep → blend → bass swap → filter open",
            "setup": [
                {
                    "id": "setup_d2_bass",
                    "control": "deck2_eq_low",
                    "condition": "reaches_minimum",
                    "description": "Kill Deck 2 bass",
                },
                {
                    "id": "setup_d2_filter",
                    "control": "deck2_filter",
                    "condition": "reaches_minimum",
                    "description": "Close Deck 2 filter",
                },
            ],
            "criteria": [
                {
                    "id": "start_blend",
                    "description": "Crossfader moved to center (blend started)",
                    "control": "crossfader",
                    "condition": "at_center",
                    "weight": 0.25,
                    "required": True,
                },
                {
                    "id": "bass_swap",
                    "description": "Deck 1 bass killed (swap point)",
                    "control": "deck1_eq_low",
                    "condition": "reaches_minimum",
                    "after": "start_blend",
                    "weight": 0.25,
                    "required": True,
                    "timing": {"grid": "bar", "tolerance": 0.5},
                },
                {
                    "id": "restore_bass",
                    "description": "Deck 2 bass restored",
                    "control": "deck2_eq_low",
                    "condition": "at_center",
                    "after": "bass_swap",
                    "weight": 0.25,
                    "required": False,
                },
                {
                    "id": "open_filter",
                    "description": "Filter opened on Deck 2",
                    "control": "deck2_filter",
                    "condition": "at_center",
                    "after": "start_blend",
                    "weight": 0.25,
                    "required": False,
                },
            ],
            "hints": [
                "Setup: Kill Deck 2 bass and close its filter — timer starts when both are done",
                "Then slowly blend the crossfader to center",
                "Swap the bass when you reach center",
                "Open the filter as Deck 2 takes over",
                "Timing: with Serato's MIDI clock running, the bass swap should land on the first beat of a bar",
            ],
        },
    },

    # ─── PHASE 4: PERFORMANCE MOVES ───────────────────────────────────────────
    {
        "id": 12,
        "phase": 4,
        "phase_name": "Performance Moves",
        "order_in_phase": 1,
        "title": "Hot Cues",
        "subtitle": "Instant jump points in a track",
        "xp_reward": 150,
        "estimated_minutes": 10,
        "prerequisites": [11],
        "theory": (
            "**Hot cues** are saved jump points in a track. "
            "In Serato, you can set up to 8 hot cue points (A–H or 1–8) anywhere in a track. "
            "Pressing the hot cue button instantly jumps playback to that saved point.\n\n"
            "**Common uses:**\n"
            "- Mark the start of a verse, chorus, or drop\n"
            "- Re-trigger a vocal sample\n"
            "- Jump back to the intro for an extended mix\n"
            "- Creative stutter effects\n\n"
            "**Setting a hot cue in Serato:** While a track is paused or playing, press an unlit hot cue button. "
            "It lights up — that point is saved.\n\n"
            "**Triggering:** While a track plays, press a lit hot cue button to instantly snap back to that point."
        ),
        "key_concepts": ["hot cue", "jump point", "re-trigger", "Serato workflow"],
        "instructions": [
            "In Serato, load a track on Deck 1 and find the start of a section you like.",
            "Press Hot Cue 1 (first button in the hot cue row) to set a cue point there.",
            "Let the track play forward, then press Hot Cue 1 again to jump back.",
            "Set a second hot cue at a different point and practice jumping between them.",
        ],
        "challenge": {
            "type": "technique",
            "duration": 30,
            "description": "Trigger hot cue pads in sequence to demonstrate cue point navigation",
            "criteria": [
                {
                    "id": "hc1_d1",
                    "description": "Hot Cue 1 triggered on Deck 1",
                    "control": "deck1_hot_cue_1",
                    "condition": "pressed",
                    "weight": 0.35,
                    "required": True,
                },
                {
                    "id": "hc2_d1",
                    "description": "Hot Cue 2 triggered on Deck 1",
                    "control": "deck1_hot_cue_2",
                    "condition": "pressed",
                    "after": "hc1_d1",
                    "order_deduction": 10,
                    "weight": 0.35,
                    "required": True,
                },
                {
                    "id": "hc1_d2",
                    "description": "Hot Cue 1 triggered on Deck 2",
                    "control": "deck2_hot_cue_1",
                    "condition": "pressed",
                    "weight": 0.3,
                    "required": False,
                },
            ],
            "hints": [
                "Press pad 1 on Deck 1, then pad 2 on Deck 1",
                "Bonus: also trigger pad 1 on Deck 2",
                "In Serato: make sure hot cue mode is active on the pads",
            ],
        },
    },

    # ─── PHASE 4 / LESSON 2 ───────────────────────────────────────────────────
    {
        "id": 13,
        "phase": 4,
        "phase_name": "Performance Moves",
        "order_in_phase": 2,
        "title": "Loops",
        "subtitle": "Extending moments in a track",
        "xp_reward": 175,
        "estimated_minutes": 12,
        "prerequisites": [12],
        "theory": (
            "A **loop** repeats a section of audio seamlessly — useful for extending a breakdown, "
            "holding a moment while you prepare the next track, or creating build tension.\n\n"
            "**Basic loop workflow:**\n"
            "1. Press Loop In at the start of the section you want to loop\n"
            "2. Press Loop Out at the end — playback now loops between those points\n"
            "3. Press Loop Out (or Exit Loop) to exit\n\n"
            "**Loop sizes:** Many controllers let you set loops by bar length (1/2, 1, 2, 4, 8 bars). "
            "A 4-bar loop is a common DJ tool. Loops that don't land on beat boundaries sound glitchy.\n\n"
            "**Practical use:** If your next track isn't ready and the current track is about to end, "
            "set a loop on a breakdown section to buy yourself time."
        ),
        "key_concepts": ["loop", "loop in", "loop out", "bar", "loop size"],
        "instructions": [
            "While a track plays, press Loop In at the start of a 4-beat section.",
            "Press Loop Out 4 beats later — the section now loops.",
            "Let it loop 2–3 times, then press Exit Loop to continue.",
        ],
        "challenge": {
            "type": "technique",
            "duration": 40,
            "description": "Set a loop on Deck 1 (Loop In → Loop Out), then set one on Deck 2",
            "criteria": [
                {
                    "id": "loop_in_d1",
                    "description": "Loop In set on Deck 1",
                    "control": "deck1_loop_in",
                    "condition": "pressed",
                    "weight": 0.25,
                    "required": True,
                },
                {
                    "id": "loop_out_d1",
                    "description": "Loop Out set on Deck 1 (loop now active)",
                    "control": "deck1_loop_out",
                    "condition": "pressed",
                    "after": "loop_in_d1",
                    "order_deduction": 20,
                    "weight": 0.35,
                    "required": True,
                },
                {
                    "id": "loop_in_d2",
                    "description": "Loop In set on Deck 2 (bonus)",
                    "control": "deck2_loop_in",
                    "condition": "pressed",
                    "weight": 0.4,
                    "required": False,
                },
            ],
            "hints": [
                "Press LOOP IN at the start of the section you want to loop",
                "Press LOOP OUT at the end — the loop is now active",
                "Loop Out before Loop In = -20 point order deduction",
                "Bonus: set a loop on Deck 2 too",
            ],
        },
    },

    # ─── PHASE 4 / LESSON 3 ───────────────────────────────────────────────────
    {
        "id": 14,
        "phase": 4,
        "phase_name": "Performance Moves",
        "order_in_phase": 3,
        "title": "HI EQ Exit",
        "subtitle": "A clean way to close a track",
        "xp_reward": 175,
        "estimated_minutes": 10,
        "prerequisites": [11],
        "theory": (
            "Once you've blended in the new track and done your bass swap, "
            "the outgoing track still has its HI frequencies active — cymbals, hi-hats, "
            "brightness. Cutting these with the HI EQ as the track exits gives a clean, "
            "professional close.\n\n"
            "**The exit sequence:**\n"
            "1. Bass swap complete — Deck 2 is now the main track\n"
            "2. Slowly cut Deck 1's HI EQ to zero over 4–8 bars\n"
            "3. The old track disappears naturally without a jarring cut\n\n"
            "This is sometimes combined with slowly pulling down Deck 1's channel fader "
            "at the same time for an even smoother exit."
        ),
        "key_concepts": ["HI EQ exit", "frequency fade", "outgoing track"],
        "instructions": [
            "After a bass swap where Deck 2 is now main, turn Deck 1's HI EQ slowly to zero.",
            "Do this over 4–8 bars (about 8–16 seconds at 120 BPM).",
            "The cymbals and brightness of Deck 1 will gradually disappear.",
        ],
        "challenge": {
            "type": "technique",
            "duration": 40,
            "description": "Kill the HI EQ on Deck 1 (outgoing track exit)",
            "criteria": [
                {
                    "id": "kill_deck1_hi",
                    "description": "Deck 1 HI EQ cut to zero",
                    "control": "deck1_eq_high",
                    "condition": "reaches_minimum",
                    "weight": 0.7,
                    "required": True,
                },
                {
                    "id": "deck2_hi_ok",
                    "description": "Deck 2 HI EQ remains at center (new track unaffected)",
                    "control": "deck2_eq_high",
                    "condition": "at_center",
                    "weight": 0.3,
                    "required": False,
                },
            ],
            "hints": [
                "Turn Deck 1's HI EQ (top EQ knob, left side) to zero",
                "Leave Deck 2's HI EQ at center",
            ],
        },
    },

    # ─── PHASE 4 / LESSON 4 ───────────────────────────────────────────────────
    {
        "id": 15,
        "phase": 4,
        "phase_name": "Performance Moves",
        "order_in_phase": 4,
        "title": "Full Mix Routine",
        "subtitle": "Zero to hero: complete transition",
        "xp_reward": 500,
        "estimated_minutes": 20,
        "prerequisites": [13, 14],
        "theory": (
            "You've learned every component. Now put them together in a full professional routine:\n\n"
            "**1. PREP (before the mix)**\n"
            "- Kill Deck 2 bass (Low EQ counter-clockwise)\n"
            "- Close Deck 2 filter (filter counter-clockwise)\n"
            "- Both channel faders at max\n\n"
            "**2. BLEND IN**\n"
            "- Slowly move crossfader from Deck 1 toward center\n"
            "- Open Deck 2's filter as you blend\n\n"
            "**3. BASS SWAP**\n"
            "- Cut Deck 1 Low EQ to zero\n"
            "- Restore Deck 2 Low EQ to center — simultaneously\n\n"
            "**4. EXIT Deck 1**\n"
            "- Gradually cut Deck 1 HI EQ to zero\n"
            "- Move crossfader to full right\n\n"
            "**5. RESET Deck 1**\n"
            "- You're now free to load the next track on Deck 1 and start again\n\n"
            "This full sequence is the foundation of professional DJing."
        ),
        "key_concepts": ["full routine", "prep-blend-swap-exit", "reset"],
        "instructions": [
            "Start with crossfader full left, Deck 1 playing.",
            "Kill Deck 2 bass and close its filter.",
            "Blend crossfader to center, opening Deck 2 filter.",
            "Execute bass swap.",
            "Kill Deck 1 HI EQ and move crossfader to full right.",
        ],
        "challenge": {
            "type": "technique",
            "duration": 120,
            "description": "Execute the complete 5-step mix routine",
            "criteria": [
                {"id": "prep_bass", "description": "Deck 2 bass killed", "control": "deck2_eq_low", "condition": "reaches_minimum", "weight": 0.1, "required": True},
                {"id": "prep_filter", "description": "Deck 2 filter closed", "control": "deck2_filter", "condition": "reaches_minimum", "weight": 0.1, "required": True},
                {"id": "blend_start", "description": "Crossfader moved to center", "control": "crossfader", "condition": "at_center", "after": "prep_bass", "weight": 0.15, "required": True},
                {"id": "filter_open", "description": "Deck 2 filter opened", "control": "deck2_filter", "condition": "at_center", "after": "blend_start", "weight": 0.15, "required": True},
                {"id": "bass_kill_1", "description": "Deck 1 bass killed (swap)", "control": "deck1_eq_low", "condition": "reaches_minimum", "after": "blend_start", "weight": 0.15, "required": True},
                {"id": "bass_restore_2", "description": "Deck 2 bass restored", "control": "deck2_eq_low", "condition": "at_center", "after": "bass_kill_1", "weight": 0.15, "required": True},
                {"id": "exit_hi", "description": "Deck 1 HI EQ killed (exit)", "control": "deck1_eq_high", "condition": "reaches_minimum", "after": "bass_kill_1", "weight": 0.1, "required": False},
                {"id": "cf_right", "description": "Crossfader moved to Deck 2", "control": "crossfader", "condition": "reaches_maximum", "after": "bass_restore_2", "weight": 0.1, "required": False},
            ],
            "hints": [
                "Take your time — you have 2 minutes",
                "Follow the 5 steps: Prep → Blend → Swap → Exit → Done",
            ],
        },
    },

    # ─── PHASE 5: ADVANCED TECHNIQUE ─────────────────────────────────────────
    {
        "id": 16,
        "phase": 5,
        "phase_name": "Advanced Technique",
        "order_in_phase": 1,
        "title": "Mid EQ Control",
        "subtitle": "Sculpting the midrange",
        "xp_reward": 200,
        "estimated_minutes": 10,
        "prerequisites": [11],
        "theory": (
            "The **midrange (MID EQ)** contains vocals, synth leads, guitars, and snares — "
            "everything that carries the emotional weight of a track.\n\n"
            "Cutting mids on the outgoing track creates space for the incoming track's "
            "vocals and melodic elements to come through cleanly. Boosting mids adds "
            "aggression and presence.\n\n"
            "**Key technique:** As you blend in a new track, gradually cut the mids on "
            "the outgoing track over 8–16 bars. The two tracks will stop fighting each "
            "other in the midrange, and the new track's vocals will naturally emerge.\n\n"
            "**Warning:** Boosting mids during a transition creates a harsh, claustrophobic "
            "sound — avoid this unless it's intentional for effect."
        ),
        "key_concepts": ["MID EQ", "midrange sculpting", "frequency carving", "EQ blend"],
        "instructions": [
            "Turn Deck 1's MID EQ fully counter-clockwise (mids killed on Deck 1).",
            "Return it to center position.",
            "Turn Deck 2's MID EQ fully counter-clockwise.",
            "Return it to center.",
            "Avoid boosting — keep movements smooth and controlled.",
        ],
        "challenge": {
            "type": "technique",
            "duration": 60,
            "description": "Kill and restore mids on both decks in sequence",
            "criteria": [
                {
                    "id": "kill_d1_mid",
                    "description": "Deck 1 mids killed",
                    "control": "deck1_eq_mid",
                    "condition": "reaches_minimum",
                    "weight": 0.25,
                    "required": True,
                },
                {
                    "id": "restore_d1_mid",
                    "description": "Deck 1 mids restored to center",
                    "control": "deck1_eq_mid",
                    "condition": "at_center",
                    "after": "kill_d1_mid",
                    "order_deduction": 15,
                    "weight": 0.25,
                    "required": True,
                },
                {
                    "id": "kill_d2_mid",
                    "description": "Deck 2 mids killed",
                    "control": "deck2_eq_mid",
                    "condition": "reaches_minimum",
                    "after": "restore_d1_mid",
                    "order_deduction": 10,
                    "weight": 0.25,
                    "required": True,
                },
                {
                    "id": "restore_d2_mid",
                    "description": "Deck 2 mids restored to center",
                    "control": "deck2_eq_mid",
                    "condition": "at_center",
                    "after": "kill_d2_mid",
                    "order_deduction": 15,
                    "weight": 0.25,
                    "required": True,
                },
            ],
            "penalties": [
                {
                    "id": "boost_d1_mid",
                    "description": "Penalty: Deck 1 mids boosted (avoid this)",
                    "control": "deck1_eq_mid",
                    "condition": "reaches_maximum",
                    "deduction": 15,
                },
                {
                    "id": "boost_d2_mid",
                    "description": "Penalty: Deck 2 mids boosted (avoid this)",
                    "control": "deck2_eq_mid",
                    "condition": "reaches_maximum",
                    "deduction": 15,
                },
            ],
            "hints": [
                "Turn each MID knob fully left to kill, back to center to restore",
                "Do Deck 1 first, then Deck 2",
                "Do not boost — that incurs a penalty",
            ],
        },
    },

    # ─── PHASE 5 / LESSON 2 ───────────────────────────────────────────────────
    {
        "id": 17,
        "phase": 5,
        "phase_name": "Advanced Technique",
        "order_in_phase": 2,
        "title": "Filter as Effect",
        "subtitle": "Push the filter for drama",
        "xp_reward": 225,
        "estimated_minutes": 10,
        "prerequisites": [16],
        "theory": (
            "You've used the filter to sweep in a track from the high-pass minimum. "
            "But the filter can also go the other direction — past center into **low-pass** territory.\n\n"
            "- **Full clockwise (maximum)** = low-pass filter fully engaged: only deep bass and sub remain. "
            "Everything bright and melodic is gone — dark, rumbling, tension.\n"
            "- **Back to center** = full frequency range returns — the 'drop' effect.\n\n"
            "**The technique:** During a transition, after the incoming track is audible, "
            "push its filter clockwise past center to maximum. Hold it. Then snap it back "
            "to center on a drop or phrase boundary. The crowd hears everything return at once.\n\n"
            "Order matters: close → open to center → push to max → return to center. "
            "Skipping steps sounds uncontrolled."
        ),
        "key_concepts": ["low-pass filter", "filter push", "tension-release", "filter effect"],
        "instructions": [
            "Turn Deck 2's filter fully counter-clockwise (high-pass, minimum).",
            "Sweep it to center — full frequency range.",
            "Continue pushing clockwise to full maximum (low-pass, dark rumble).",
            "Return it to center — the 'drop' moment.",
        ],
        "challenge": {
            "type": "technique",
            "duration": 50,
            "description": "Full filter arc: min → center → max → center",
            "criteria": [
                {
                    "id": "filter_close",
                    "description": "Filter swept to minimum (high-pass closed)",
                    "control": "deck2_filter",
                    "condition": "reaches_minimum",
                    "weight": 0.2,
                    "required": True,
                },
                {
                    "id": "filter_center1",
                    "description": "Filter opened to center",
                    "control": "deck2_filter",
                    "condition": "at_center",
                    "after": "filter_close",
                    "order_deduction": 15,
                    "weight": 0.25,
                    "required": True,
                },
                {
                    "id": "filter_push",
                    "description": "Filter pushed to maximum (low-pass engaged)",
                    "control": "deck2_filter",
                    "condition": "reaches_maximum",
                    "after": "filter_center1",
                    "order_deduction": 20,
                    "weight": 0.3,
                    "required": True,
                },
                {
                    "id": "filter_return",
                    "description": "Filter returned to center (drop!)",
                    "control": "deck2_filter",
                    "condition": "at_center",
                    "after": "filter_push",
                    "order_deduction": 15,
                    "weight": 0.25,
                    "required": True,
                },
            ],
            "hints": [
                "Full left → center → full right → center",
                "Each step must complete before the next",
                "Doing steps out of order incurs a point deduction",
            ],
        },
    },

    # ─── PHASE 5 / LESSON 3 ───────────────────────────────────────────────────
    {
        "id": 18,
        "phase": 5,
        "phase_name": "Advanced Technique",
        "order_in_phase": 3,
        "title": "Channel Fader Blend",
        "subtitle": "Mix without the crossfader",
        "xp_reward": 225,
        "estimated_minutes": 12,
        "prerequisites": [17],
        "theory": (
            "Many professional DJs blend using **channel faders** rather than the crossfader. "
            "The crossfader stays centered; each deck's channel fader controls when it enters and exits the mix.\n\n"
            "**Why?** Channel faders give more precise control over the blend speed. "
            "You can raise the incoming track to exactly where you want it, hold it there, "
            "and slowly fade out the old track — all while the crossfader stays untouched.\n\n"
            "**Technique:**\n"
            "1. Crossfader at center\n"
            "2. Both channel faders at max (both decks audible)\n"
            "3. Slowly lower Deck 1's channel fader to zero — Deck 2 takes over\n\n"
            "Moving the crossfader during a channel-fader blend undoes the technique — "
            "it defeats the purpose and creates an abrupt cut at the wrong moment."
        ),
        "key_concepts": ["channel fader blend", "crossfader center", "volume automation"],
        "instructions": [
            "Set the crossfader to center position.",
            "Push both channel faders to maximum.",
            "Slowly lower Deck 1's channel fader to zero.",
            "Keep the crossfader at center throughout — don't touch it.",
        ],
        "challenge": {
            "type": "technique",
            "duration": 55,
            "description": "Channel fader blend: crossfader centered, both faders up, fade out Deck 1",
            "setup": [
                {
                    "id": "setup_cf_center",
                    "control": "crossfader",
                    "condition": "at_center",
                    "description": "Crossfader at center",
                },
            ],
            "criteria": [
                {
                    "id": "d1_open",
                    "description": "Deck 1 channel fader at maximum",
                    "control": "deck1_channel_fader",
                    "condition": "reaches_maximum",
                    "weight": 0.25,
                    "required": True,
                },
                {
                    "id": "d2_open",
                    "description": "Deck 2 channel fader at maximum",
                    "control": "deck2_channel_fader",
                    "condition": "reaches_maximum",
                    "weight": 0.25,
                    "required": True,
                },
                {
                    "id": "d1_fade",
                    "description": "Deck 1 channel fader faded to zero",
                    "control": "deck1_channel_fader",
                    "condition": "reaches_minimum",
                    "after": "d1_open",
                    "order_deduction": 15,
                    "weight": 0.5,
                    "required": True,
                },
            ],
            "penalties": [
                {
                    "id": "cf_moved_left",
                    "description": "Penalty: Crossfader moved to extreme left (defeats channel blend)",
                    "control": "crossfader",
                    "condition": "reaches_minimum",
                    "deduction": 20,
                },
                {
                    "id": "cf_moved_right",
                    "description": "Penalty: Crossfader moved to extreme right (defeats channel blend)",
                    "control": "crossfader",
                    "condition": "reaches_maximum",
                    "deduction": 20,
                },
            ],
            "hints": [
                "Setup: move crossfader to center — timer starts when it's there",
                "Then raise both channel faders to max",
                "Then lower Deck 1's fader to zero",
                "Do NOT touch the crossfader — penalty if you move it to either extreme",
            ],
        },
    },

    # ─── PHASE 5 / LESSON 4 ───────────────────────────────────────────────────
    {
        "id": 19,
        "phase": 5,
        "phase_name": "Advanced Technique",
        "order_in_phase": 4,
        "title": "EQ Cascade Exit",
        "subtitle": "Fade a track out with EQ only",
        "xp_reward": 250,
        "estimated_minutes": 12,
        "prerequisites": [18],
        "theory": (
            "The **EQ cascade exit** fades a track out by killing its frequency bands "
            "from top to bottom — HI first, then MID, then LOW.\n\n"
            "Each kill removes a layer:\n"
            "- Kill HI: cymbals and brightness disappear\n"
            "- Kill MID: vocals and melodic elements drop out\n"
            "- Kill LOW: kick and bass vanish — the track is gone\n\n"
            "**Why top-down?** It mirrors how tracks naturally decay — brightness fades first, "
            "then the body, then the bass. Killing LOW first sounds abrupt and unnatural.\n\n"
            "**Timing:** Space each kill about 4–8 bars apart. The full exit takes 12–24 bars. "
            "Done well, the audience barely notices the track left."
        ),
        "key_concepts": ["EQ cascade", "frequency exit", "top-down EQ", "invisible exit"],
        "instructions": [
            "Turn Deck 1's HI EQ fully counter-clockwise — cymbals are gone.",
            "After a few bars, turn the MID EQ fully counter-clockwise — vocals drop out.",
            "Finally, turn the LOW EQ fully counter-clockwise — bass is gone. Track is done.",
            "Order is critical: HI → MID → LOW. Killing LOW first sounds wrong.",
        ],
        "challenge": {
            "type": "technique",
            "duration": 60,
            "description": "EQ cascade: kill Deck 1 HI → MID → LOW in strict order",
            "criteria": [
                {
                    "id": "kill_hi",
                    "description": "Deck 1 HI EQ killed",
                    "control": "deck1_eq_high",
                    "condition": "reaches_minimum",
                    "weight": 0.3,
                    "required": True,
                },
                {
                    "id": "kill_mid",
                    "description": "Deck 1 MID EQ killed (after HI)",
                    "control": "deck1_eq_mid",
                    "condition": "reaches_minimum",
                    "after": "kill_hi",
                    "order_deduction": 20,
                    "weight": 0.35,
                    "required": True,
                },
                {
                    "id": "kill_low",
                    "description": "Deck 1 LOW EQ killed (after MID)",
                    "control": "deck1_eq_low",
                    "condition": "reaches_minimum",
                    "after": "kill_mid",
                    "order_deduction": 20,
                    "weight": 0.35,
                    "required": True,
                },
            ],
            "penalties": [
                {
                    "id": "boost_hi",
                    "description": "Penalty: Deck 1 HI boosted (should be killing, not boosting)",
                    "control": "deck1_eq_high",
                    "condition": "reaches_maximum",
                    "deduction": 15,
                },
                {
                    "id": "boost_low",
                    "description": "Penalty: Deck 1 LOW boosted (worsens the exit)",
                    "control": "deck1_eq_low",
                    "condition": "reaches_maximum",
                    "deduction": 20,
                },
            ],
            "hints": [
                "Kill HI first (top EQ knob, left side)",
                "Then MID (middle knob)",
                "Then LOW (bottom knob) — track is gone",
                "Strict top-down order required for full marks",
            ],
        },
    },

    # ─── PHASE 6: PRO WORKFLOW ────────────────────────────────────────────────
    {
        "id": 20,
        "phase": 6,
        "phase_name": "Pro Workflow",
        "order_in_phase": 1,
        "title": "Dual EQ Prep",
        "subtitle": "Strip the incoming track before mixing",
        "xp_reward": 275,
        "estimated_minutes": 12,
        "prerequisites": [19],
        "theory": (
            "Pros don't just kill the incoming bass — they also kill the **highs** on the incoming track. "
            "This removes any clashing cymbals and hi-hats before the blend starts.\n\n"
            "**Full strip prep:**\n"
            "1. Kill incoming LOW (bass clash prevention)\n"
            "2. Kill incoming HI (cymbal clash prevention)\n"
            "3. Blend crossfader\n"
            "4. Restore HI first (brightness returns gradually)\n"
            "5. Restore LOW last (bass arrives — this is the impact moment)\n\n"
            "**Why restore in reverse order?** Restoring bass last makes it a deliberate "
            "impact moment rather than an accidental double-bass. Restoring bass before highs "
            "gives you low-end without brightness — which sounds incomplete and confusing."
        ),
        "key_concepts": ["dual EQ prep", "full strip", "restore order", "impact moment"],
        "instructions": [
            "Kill Deck 2's LOW EQ (bass killed).",
            "Kill Deck 2's HI EQ (cymbals killed).",
            "Blend the crossfader to center.",
            "Restore Deck 2's HI EQ first.",
            "Then restore Deck 2's LOW EQ — the bass impact.",
        ],
        "challenge": {
            "type": "technique",
            "duration": 75,
            "description": "Full strip prep: kill D2 bass + HI → blend → restore HI → restore bass",
            "criteria": [
                {
                    "id": "prep_bass",
                    "description": "Deck 2 bass killed",
                    "control": "deck2_eq_low",
                    "condition": "reaches_minimum",
                    "weight": 0.15,
                    "required": True,
                },
                {
                    "id": "prep_hi",
                    "description": "Deck 2 HI killed (after bass kill)",
                    "control": "deck2_eq_high",
                    "condition": "reaches_minimum",
                    "after": "prep_bass",
                    "order_deduction": 15,
                    "weight": 0.15,
                    "required": True,
                },
                {
                    "id": "blend_center",
                    "description": "Crossfader moved to center (blend started)",
                    "control": "crossfader",
                    "condition": "at_center",
                    "after": "prep_hi",
                    "order_deduction": 20,
                    "weight": 0.2,
                    "required": True,
                },
                {
                    "id": "restore_hi",
                    "description": "Deck 2 HI restored (brightness returns)",
                    "control": "deck2_eq_high",
                    "condition": "at_center",
                    "after": "blend_center",
                    "order_deduction": 15,
                    "weight": 0.25,
                    "required": True,
                },
                {
                    "id": "restore_bass",
                    "description": "Deck 2 bass restored (impact moment — bass last)",
                    "control": "deck2_eq_low",
                    "condition": "at_center",
                    "after": "restore_hi",
                    "order_deduction": 25,
                    "weight": 0.25,
                    "required": True,
                },
            ],
            "penalties": [
                {
                    "id": "boost_d2_bass",
                    "description": "Penalty: Deck 2 bass boosted during prep (adds double bass!)",
                    "control": "deck2_eq_low",
                    "condition": "reaches_maximum",
                    "deduction": 20,
                },
            ],
            "hints": [
                "Kill bass first, then HI — both on Deck 2",
                "Blend crossfader only after both are killed",
                "Restore in reverse: HI first, bass last",
                "Restoring bass before HI = -25 point deduction",
            ],
        },
    },

    # ─── PHASE 6 / LESSON 2 ───────────────────────────────────────────────────
    {
        "id": 21,
        "phase": 6,
        "phase_name": "Pro Workflow",
        "order_in_phase": 2,
        "title": "Tension & Release",
        "subtitle": "Build anticipation, then drop it",
        "xp_reward": 300,
        "estimated_minutes": 12,
        "prerequisites": [20],
        "theory": (
            "**Tension and release** is one of the most powerful tools in a DJ's arsenal. "
            "You create tension by stripping frequencies from a track — closing the filter and "
            "killing the highs. The crowd senses something is coming. Then you release everything "
            "at once on a beat boundary.\n\n"
            "**The arc:**\n"
            "1. Close the filter on Deck 2 (high-pass: thin, distant, no bass)\n"
            "2. Kill Deck 2's HI EQ (no brightness — muffled and filtered)\n"
            "3. [Hold the tension for 4–8 bars]\n"
            "4. Open the filter back to center\n"
            "5. Restore the HI EQ\n\n"
            "The release at steps 4–5 should happen within 1–2 beats of each other for "
            "maximum impact. This is the 'moment' the crowd responds to."
        ),
        "key_concepts": ["tension", "release", "filter tension", "EQ tension", "drop moment"],
        "instructions": [
            "Close Deck 2's filter (fully counter-clockwise).",
            "Kill Deck 2's HI EQ (fully counter-clockwise).",
            "Hold — this is the tension.",
            "Open the filter back to center.",
            "Restore the HI EQ to center — this is the release.",
        ],
        "challenge": {
            "type": "technique",
            "duration": 65,
            "description": "Tension arc: close filter + kill HI → open filter → restore HI",
            "criteria": [
                {
                    "id": "tension_filter",
                    "description": "Deck 2 filter closed (tension begins)",
                    "control": "deck2_filter",
                    "condition": "reaches_minimum",
                    "weight": 0.2,
                    "required": True,
                },
                {
                    "id": "tension_hi",
                    "description": "Deck 2 HI killed (full tension)",
                    "control": "deck2_eq_high",
                    "condition": "reaches_minimum",
                    "after": "tension_filter",
                    "order_deduction": 15,
                    "weight": 0.2,
                    "required": True,
                },
                {
                    "id": "release_filter",
                    "description": "Filter opened to center (release starts)",
                    "control": "deck2_filter",
                    "condition": "at_center",
                    "after": "tension_hi",
                    "order_deduction": 15,
                    "weight": 0.3,
                    "required": True,
                },
                {
                    "id": "release_hi",
                    "description": "Deck 2 HI restored (full release)",
                    "control": "deck2_eq_high",
                    "condition": "at_center",
                    "after": "release_filter",
                    "order_deduction": 15,
                    "weight": 0.3,
                    "required": True,
                },
            ],
            "penalties": [
                {
                    "id": "boost_filter",
                    "description": "Penalty: Filter pushed to maximum during tension (reverses the effect)",
                    "control": "deck2_filter",
                    "condition": "reaches_maximum",
                    "deduction": 15,
                },
            ],
            "hints": [
                "Close filter first, then kill HI — build the tension",
                "Release in order: open filter, then restore HI",
                "Doing steps out of order deducts points",
            ],
        },
    },

    # ─── PHASE 6 / LESSON 3 ───────────────────────────────────────────────────
    {
        "id": 22,
        "phase": 6,
        "phase_name": "Pro Workflow",
        "order_in_phase": 3,
        "title": "Reverse Blend",
        "subtitle": "Mix back from Deck 2 to Deck 1",
        "xp_reward": 300,
        "estimated_minutes": 12,
        "prerequisites": [21],
        "theory": (
            "Everything you've learned has been Deck 1 → Deck 2. "
            "In a real DJ set, you mix back and forth — Deck 2 → Deck 1 → Deck 2 — endlessly.\n\n"
            "The **reverse blend** applies the same bass-swap transition technique but in the "
            "opposite direction. Deck 2 is playing; Deck 1 is the incoming track.\n\n"
            "**The sequence (reversed):**\n"
            "1. Kill Deck 1's bass (Deck 1 is now the incoming track)\n"
            "2. Blend the crossfader from right → center → left\n"
            "3. Bass swap: kill Deck 2 bass, restore Deck 1 bass simultaneously\n"
            "4. Crossfader reaches full left — Deck 1 is now the main track\n\n"
            "The logic is identical — you're just swapping which deck is incoming vs outgoing."
        ),
        "key_concepts": ["reverse blend", "D2→D1", "incoming track prep", "direction independence"],
        "instructions": [
            "Kill Deck 1's LOW EQ (Deck 1 is incoming, bass killed before blend).",
            "Move the crossfader from right toward center.",
            "Continue to full left — Deck 1 is now main.",
            "Restore Deck 1's LOW EQ (incoming track takes its bass back).",
        ],
        "challenge": {
            "type": "technique",
            "duration": 70,
            "description": "Reverse blend: prep D1 bass → blend CF right to left → restore D1 bass",
            "criteria": [
                {
                    "id": "prep_d1_bass",
                    "description": "Deck 1 bass killed (incoming prep)",
                    "control": "deck1_eq_low",
                    "condition": "reaches_minimum",
                    "weight": 0.2,
                    "required": True,
                },
                {
                    "id": "blend_to_center",
                    "description": "Crossfader moved to center (blend in progress)",
                    "control": "crossfader",
                    "condition": "at_center",
                    "after": "prep_d1_bass",
                    "order_deduction": 20,
                    "weight": 0.2,
                    "required": True,
                },
                {
                    "id": "blend_to_left",
                    "description": "Crossfader reached full left (Deck 1 is main)",
                    "control": "crossfader",
                    "condition": "reaches_minimum",
                    "after": "blend_to_center",
                    "order_deduction": 20,
                    "weight": 0.3,
                    "required": True,
                },
                {
                    "id": "restore_d1_bass",
                    "description": "Deck 1 bass restored",
                    "control": "deck1_eq_low",
                    "condition": "at_center",
                    "after": "blend_to_left",
                    "order_deduction": 20,
                    "weight": 0.3,
                    "required": True,
                },
            ],
            "penalties": [
                {
                    "id": "cf_goes_right",
                    "description": "Penalty: Crossfader pushed to full right (wrong direction)",
                    "control": "crossfader",
                    "condition": "reaches_maximum",
                    "deduction": 20,
                },
            ],
            "hints": [
                "Kill Deck 1 bass first (Deck 1 is INCOMING this time)",
                "Move crossfader from right → center → left",
                "Only restore D1 bass once crossfader is fully left",
                "Pushing crossfader right = wrong direction penalty",
            ],
        },
    },

    # ─── PHASE 6 / LESSON 4 ───────────────────────────────────────────────────
    {
        "id": 23,
        "phase": 6,
        "phase_name": "Pro Workflow",
        "order_in_phase": 4,
        "title": "Master Class Routine",
        "subtitle": "Full professional transition from memory",
        "xp_reward": 750,
        "estimated_minutes": 25,
        "prerequisites": [22],
        "theory": (
            "This is the capstone challenge. No hints during the challenge — you execute "
            "the full professional transition from memory.\n\n"
            "**The complete sequence:**\n"
            "1. **PREP** — Kill D2 bass + Kill D2 HI (full strip)\n"
            "2. **BLEND** — Crossfader to center\n"
            "3. **RELEASE** — Open D2 HI → Open D2 filter (if closed)\n"
            "4. **BASS SWAP** — Kill D1 LOW + Restore D2 LOW simultaneously\n"
            "5. **EXIT** — Kill D1 HI → Kill D1 MID (cascade exit)\n"
            "6. **COMPLETE** — Crossfader to full right\n\n"
            "You have 2.5 minutes. Deductions apply for wrong order and incorrect moves. "
            "3 stars requires 90%+ — no major mistakes."
        ),
        "key_concepts": ["full routine", "memory execution", "professional transition", "mastery"],
        "instructions": [
            "PREP: Kill Deck 2 bass, then kill Deck 2 HI.",
            "BLEND: Crossfader to center.",
            "RESTORE: Restore Deck 2 HI, then open filter if needed.",
            "BASS SWAP: Kill Deck 1 bass + restore Deck 2 bass.",
            "EXIT: Kill Deck 1 HI, then Deck 1 MID.",
            "DONE: Crossfader to full right.",
        ],
        "challenge": {
            "type": "technique",
            "duration": 150,
            "description": "Full professional transition — execute the complete routine from memory",
            "setup": [
                {
                    "id": "setup_d2_bass",
                    "control": "deck2_eq_low",
                    "condition": "reaches_minimum",
                    "description": "Kill Deck 2 bass (prep step 1)",
                },
                {
                    "id": "setup_d2_hi",
                    "control": "deck2_eq_high",
                    "condition": "reaches_minimum",
                    "description": "Kill Deck 2 HI (prep step 2)",
                },
            ],
            "criteria": [
                {
                    "id": "blend_center",
                    "description": "Crossfader to center (blend)",
                    "control": "crossfader",
                    "condition": "at_center",
                    "weight": 0.1,
                    "required": True,
                },
                {
                    "id": "restore_d2_hi",
                    "description": "D2 HI restored after blend",
                    "control": "deck2_eq_high",
                    "condition": "at_center",
                    "after": "blend_center",
                    "order_deduction": 15,
                    "weight": 0.1,
                    "required": True,
                },
                {
                    "id": "bass_kill_d1",
                    "description": "D1 bass killed (bass swap)",
                    "control": "deck1_eq_low",
                    "condition": "reaches_minimum",
                    "after": "blend_center",
                    "order_deduction": 15,
                    "weight": 0.15,
                    "required": True,
                },
                {
                    "id": "bass_restore_d2",
                    "description": "D2 bass restored (swap complete)",
                    "control": "deck2_eq_low",
                    "condition": "at_center",
                    "after": "bass_kill_d1",
                    "order_deduction": 25,
                    "weight": 0.15,
                    "required": True,
                },
                {
                    "id": "exit_d1_hi",
                    "description": "D1 HI killed (cascade exit starts)",
                    "control": "deck1_eq_high",
                    "condition": "reaches_minimum",
                    "after": "bass_kill_d1",
                    "order_deduction": 10,
                    "weight": 0.13,
                    "required": False,
                },
                {
                    "id": "exit_d1_mid",
                    "description": "D1 MID killed (cascade exit continues)",
                    "control": "deck1_eq_mid",
                    "condition": "reaches_minimum",
                    "after": "exit_d1_hi",
                    "order_deduction": 15,
                    "weight": 0.12,
                    "required": False,
                },
                {
                    "id": "cf_complete",
                    "description": "Crossfader to full right (Deck 2 solo)",
                    "control": "crossfader",
                    "condition": "reaches_maximum",
                    "after": "bass_restore_d2",
                    "order_deduction": 15,
                    "weight": 0.15,
                    "required": True,
                },
                {
                    "id": "reset_d1_bass",
                    "description": "D1 bass restored (Deck 1 reset for next mix)",
                    "control": "deck1_eq_low",
                    "condition": "at_center",
                    "after": "cf_complete",
                    "weight": 0.1,
                    "required": False,
                },
            ],
            "penalties": [
                {
                    "id": "boost_d2_bass",
                    "description": "Penalty: D2 bass boosted (double bass during transition)",
                    "control": "deck2_eq_low",
                    "condition": "reaches_maximum",
                    "deduction": 20,
                },
                {
                    "id": "boost_d1_low",
                    "description": "Penalty: D1 bass boosted during exit",
                    "control": "deck1_eq_low",
                    "condition": "reaches_maximum",
                    "deduction": 15,
                },
                {
                    "id": "cf_wrong_dir",
                    "description": "Penalty: Crossfader pushed to full left after blend started",
                    "control": "crossfader",
                    "condition": "reaches_minimum",
                    "deduction": 15,
                },
            ],
            "hints": [
                "Setup: Kill D2 bass then D2 HI — timer starts when both are done",
                "Then: Blend → Restore D2 HI → Bass swap → Exit cascade → Crossfader right",
                "You have 2.5 minutes — no hints during the challenge, from memory only",
            ],
        },
    },

    # ─── PHASE 7 / LESSON 1 ───────────────────────────────────────────────────
    {
        "id": 24,
        "phase": 7,
        "phase_name": "Mastery & Performance",
        "order_in_phase": 1,
        "title": "Echo-Out Exit",
        "subtitle": "Trail the outgoing track with delay",
        "xp_reward": 350,
        "estimated_minutes": 10,
        "prerequisites": [23],
        "theory": (
            "Pro DJs rarely cut a track dead. They **echo it out** — engage a delay/echo FX, "
            "then strip the EQ so only the FX tail remains, ringing into the new track.\n\n"
            "**The sequence:**\n"
            "1. Engage FX 1 on Deck 1 (assumes echo/delay assigned in Serato).\n"
            "2. Kill Deck 1 LOW — bass disappears, FX tail keeps low rumble bouncing.\n"
            "3. Kill Deck 1 HI — top end strips, mids only.\n"
            "4. Disengage FX 1 — tail decays naturally.\n\n"
            "Done right, the outgoing track dissolves into a pad of echo. Crowd never hears a hard cut."
        ),
        "key_concepts": ["echo out", "FX tail", "EQ strip", "smooth exit"],
        "instructions": [
            "Press FX 1 on Deck 1 — engage echo (toggle on).",
            "Kill Deck 1 LOW.",
            "Kill Deck 1 HI.",
            "Press FX 1 on Deck 1 again — disengage (toggle off).",
        ],
        "challenge": {
            "type": "technique",
            "duration": 45,
            "description": "Echo-out Deck 1: FX on → kill LOW → kill HI → FX off",
            "criteria": [
                {
                    "id": "fx_on",
                    "description": "FX 1 engaged on Deck 1",
                    "control": "deck1_fx_1",
                    "condition": "toggled_on",
                    "weight": 0.2,
                    "required": True,
                },
                {
                    "id": "kill_low",
                    "description": "Deck 1 LOW killed",
                    "control": "deck1_eq_low",
                    "condition": "reaches_minimum",
                    "after": "fx_on",
                    "order_deduction": 15,
                    "weight": 0.25,
                    "required": True,
                },
                {
                    "id": "kill_hi",
                    "description": "Deck 1 HI killed",
                    "control": "deck1_eq_high",
                    "condition": "reaches_minimum",
                    "after": "kill_low",
                    "order_deduction": 15,
                    "weight": 0.25,
                    "required": True,
                },
                {
                    "id": "fx_off",
                    "description": "FX 1 disengaged (let the tail decay)",
                    "control": "deck1_fx_1",
                    "condition": "toggled_off",
                    "after": "kill_hi",
                    "order_deduction": 15,
                    "weight": 0.3,
                    "required": True,
                },
            ],
            "penalties": [
                {
                    "id": "boost_low_during_exit",
                    "description": "Penalty: D1 LOW boosted during echo-out",
                    "control": "deck1_eq_low",
                    "condition": "reaches_maximum",
                    "deduction": 15,
                },
            ],
            "hints": [
                "FX 1 must be a delay/echo in Serato — assign it before starting",
                "Strip LOW first, then HI — the mids carry the FX tail",
                "Turn FX off LAST so the tail rings out naturally",
            ],
        },
    },

    # ─── PHASE 7 / LESSON 2 ───────────────────────────────────────────────────
    {
        "id": 25,
        "phase": 7,
        "phase_name": "Mastery & Performance",
        "order_in_phase": 2,
        "title": "32-Bar Structured Transition",
        "subtitle": "Long blend with timed bass + mid swaps",
        "xp_reward": 400,
        "estimated_minutes": 12,
        "prerequisites": [23],
        "theory": (
            "Most pro transitions span **32 bars** (~30 seconds at 128 BPM). That's enough time "
            "to swap bass, then mids, then HI cleanly — each on its own phrase boundary.\n\n"
            "**The arc:**\n"
            "- Bars 1–8: blend in (crossfader to center, filter sweep open)\n"
            "- Bars 9–16: bass swap (kill D1 LOW, restore D2 LOW)\n"
            "- Bars 17–24: mid swap (kill D1 MID, restore D2 MID)\n"
            "- Bars 25–32: HI swap + exit (kill D1 HI, crossfader full right)\n\n"
            "Each band swaps independently. Slow + deliberate. No element is louder than it should be."
        ),
        "key_concepts": ["32 bars", "phrase boundaries", "EQ band cascade", "long blend"],
        "instructions": [
            "Setup: Kill Deck 2 bass.",
            "Crossfader to center (blend).",
            "Bass swap: kill D1 LOW, restore D2 LOW.",
            "Mid swap: kill D1 MID, restore D2 MID.",
            "HI swap: kill D1 HI.",
            "Crossfader to full right.",
        ],
        "challenge": {
            "type": "technique",
            "duration": 120,
            "description": "Long structured blend — bass → mid → HI cascade",
            "setup": [
                {
                    "id": "setup_d2_bass",
                    "control": "deck2_eq_low",
                    "condition": "reaches_minimum",
                    "description": "Kill Deck 2 bass before starting",
                },
            ],
            "criteria": [
                {
                    "id": "blend_center",
                    "description": "Crossfader to center",
                    "control": "crossfader",
                    "condition": "at_center",
                    "weight": 0.1,
                    "required": True,
                },
                {
                    "id": "bass_kill_d1",
                    "description": "D1 bass killed",
                    "control": "deck1_eq_low",
                    "condition": "reaches_minimum",
                    "after": "blend_center",
                    "order_deduction": 15,
                    "weight": 0.15,
                    "required": True,
                },
                {
                    "id": "bass_restore_d2",
                    "description": "D2 bass restored",
                    "control": "deck2_eq_low",
                    "condition": "at_center",
                    "after": "bass_kill_d1",
                    "order_deduction": 15,
                    "weight": 0.15,
                    "required": True,
                },
                {
                    "id": "mid_kill_d1",
                    "description": "D1 MID killed",
                    "control": "deck1_eq_mid",
                    "condition": "reaches_minimum",
                    "after": "bass_restore_d2",
                    "order_deduction": 15,
                    "weight": 0.15,
                    "required": True,
                },
                {
                    "id": "mid_restore_d2",
                    "description": "D2 MID at center (was already there or restored)",
                    "control": "deck2_eq_mid",
                    "condition": "at_center",
                    "after": "mid_kill_d1",
                    "weight": 0.1,
                    "required": False,
                },
                {
                    "id": "hi_kill_d1",
                    "description": "D1 HI killed",
                    "control": "deck1_eq_high",
                    "condition": "reaches_minimum",
                    "after": "mid_kill_d1",
                    "order_deduction": 15,
                    "weight": 0.15,
                    "required": True,
                },
                {
                    "id": "cf_right",
                    "description": "Crossfader to full right",
                    "control": "crossfader",
                    "condition": "reaches_maximum",
                    "after": "hi_kill_d1",
                    "order_deduction": 10,
                    "weight": 0.2,
                    "required": True,
                    "min_beats_after": {"criterion": "blend_center", "beats": 128},
                },
            ],
            "penalties": [
                {
                    "id": "premature_cf_right",
                    "description": "Penalty: Crossfader pushed right before bass swap done",
                    "control": "crossfader",
                    "condition": "reaches_maximum",
                    "deduction": 20,
                    "before": "bass_restore_d2",
                },
            ],
            "hints": [
                "Swap one band at a time — bass → mid → HI",
                "Each band swap is a phrase boundary in real DJing",
                "Don't rush — long transitions reward patience",
                "Pacing: take at least 32 bars (128 beats) from the first blend move to the final crossfader push",
            ],
        },
    },

    # ─── PHASE 7 / LESSON 3 ───────────────────────────────────────────────────
    {
        "id": 26,
        "phase": 7,
        "phase_name": "Mastery & Performance",
        "order_in_phase": 3,
        "title": "Double Drop",
        "subtitle": "Two tracks drop simultaneously",
        "xp_reward": 425,
        "estimated_minutes": 10,
        "prerequisites": [23],
        "theory": (
            "A **double drop** lines up the breakdowns of two tracks so the drops fire at "
            "the exact same beat. Both decks audible, both bass at center, crossfader at center, "
            "filters fully open. Massive payoff — one of the most-loved moves in EDM.\n\n"
            "**The setup:**\n"
            "- Both bass at center (no clash because we're snapping in sync, not blending).\n"
            "- Both filters fully open (no high-pass cut).\n"
            "- Crossfader at center the moment the drops hit.\n\n"
            "Penalty if you let either bass drop below center — that's a chickened-out double drop."
        ),
        "key_concepts": ["double drop", "phrase alignment", "crossfader center", "drop sync"],
        "instructions": [
            "Setup: Both bass at center (start position), both filters at center.",
            "When the drops align — crossfader to center.",
            "Confirm Deck 1 bass at center.",
            "Confirm Deck 2 bass at center.",
            "Confirm both filters fully open (at center).",
        ],
        "challenge": {
            "type": "technique",
            "duration": 40,
            "description": "Snap both decks in at the drop — crossfader + bass + filter centered",
            "setup": [
                {
                    "id": "setup_d1_bass",
                    "control": "deck1_eq_low",
                    "condition": "at_center",
                    "description": "D1 bass at center (start)",
                },
                {
                    "id": "setup_d2_bass",
                    "control": "deck2_eq_low",
                    "condition": "at_center",
                    "description": "D2 bass at center (start)",
                },
            ],
            "criteria": [
                {
                    "id": "cf_center",
                    "description": "Crossfader at center (drop sync)",
                    "control": "crossfader",
                    "condition": "at_center",
                    "weight": 0.3,
                    "required": True,
                    "timing": {"grid": "bar", "tolerance": 0.5},
                },
                {
                    "id": "d1_filter_open",
                    "description": "D1 filter fully open (at center)",
                    "control": "deck1_filter",
                    "condition": "at_center",
                    "after": "cf_center",
                    "weight": 0.2,
                    "required": True,
                },
                {
                    "id": "d2_filter_open",
                    "description": "D2 filter fully open (at center)",
                    "control": "deck2_filter",
                    "condition": "at_center",
                    "after": "cf_center",
                    "weight": 0.2,
                    "required": True,
                },
                {
                    "id": "d1_low_ok",
                    "description": "D1 bass held at center",
                    "control": "deck1_eq_low",
                    "condition": "at_center",
                    "after": "cf_center",
                    "weight": 0.15,
                    "required": True,
                    "mode": "state",
                },
                {
                    "id": "d2_low_ok",
                    "description": "D2 bass held at center",
                    "control": "deck2_eq_low",
                    "condition": "at_center",
                    "after": "cf_center",
                    "weight": 0.15,
                    "required": True,
                    "mode": "state",
                },
            ],
            "penalties": [
                {
                    "id": "kill_d1_low",
                    "description": "Penalty: D1 bass killed (chickened out)",
                    "control": "deck1_eq_low",
                    "condition": "reaches_minimum",
                    "deduction": 25,
                },
                {
                    "id": "kill_d2_low",
                    "description": "Penalty: D2 bass killed (chickened out)",
                    "control": "deck2_eq_low",
                    "condition": "reaches_minimum",
                    "deduction": 25,
                },
            ],
            "hints": [
                "Both decks must be audible at the drop — no bass kill",
                "Crossfader at center, filters fully open, bass at center",
                "Time it to the actual drop — no preview moves",
                "Timing: with Serato's MIDI clock running, hit center on the first beat of a bar — that's the drop",
            ],
        },
    },

    # ─── PHASE 7 / LESSON 4 ───────────────────────────────────────────────────
    {
        "id": 27,
        "phase": 7,
        "phase_name": "Mastery & Performance",
        "order_in_phase": 4,
        "title": "Filter + Echo Combo",
        "subtitle": "Stack filter sweep with echo trigger",
        "xp_reward": 400,
        "estimated_minutes": 10,
        "prerequisites": [24, 17],
        "theory": (
            "Combining the filter push (Lesson 17) with an echo FX (Lesson 24) creates "
            "the most dramatic build-and-release in dance music.\n\n"
            "**The combo:**\n"
            "1. Filter on Deck 2 sweeps from center to MAX (low-pass — kills highs and mids).\n"
            "2. At max, hit FX 1 — echo engages on the muffled rumble.\n"
            "3. Filter snaps back to center — full track returns with echo trail.\n"
            "4. FX 1 off — clean.\n\n"
            "Builds tension, releases on the snap-back, leaves an echo wash that decays naturally."
        ),
        "key_concepts": ["filter + FX", "tension build", "snap return", "stacking effects"],
        "instructions": [
            "Sweep Deck 2 filter to maximum.",
            "Press FX 1 on Deck 2 — engage echo.",
            "Snap Deck 2 filter back to center.",
            "Press FX 1 again — disengage.",
        ],
        "challenge": {
            "type": "technique",
            "duration": 45,
            "description": "Filter to max → FX on → filter return → FX off",
            "criteria": [
                {
                    "id": "filter_max",
                    "description": "D2 filter pushed to maximum",
                    "control": "deck2_filter",
                    "condition": "reaches_maximum",
                    "weight": 0.25,
                    "required": True,
                },
                {
                    "id": "fx_on",
                    "description": "FX 1 engaged on Deck 2",
                    "control": "deck2_fx_1",
                    "condition": "toggled_on",
                    "after": "filter_max",
                    "order_deduction": 15,
                    "weight": 0.25,
                    "required": True,
                },
                {
                    "id": "filter_return",
                    "description": "D2 filter returned to center",
                    "control": "deck2_filter",
                    "condition": "at_center",
                    "after": "fx_on",
                    "order_deduction": 15,
                    "weight": 0.3,
                    "required": True,
                },
                {
                    "id": "fx_off",
                    "description": "FX 1 disengaged",
                    "control": "deck2_fx_1",
                    "condition": "toggled_off",
                    "after": "filter_return",
                    "order_deduction": 10,
                    "weight": 0.2,
                    "required": True,
                },
            ],
            "hints": [
                "Filter MAX = low-pass — only deep rumble remains",
                "Hit FX while filter is held at max for max drama",
                "Snap filter back FAST to release tension",
            ],
        },
    },

    # ─── PHASE 7 / LESSON 5 ───────────────────────────────────────────────────
    {
        "id": 28,
        "phase": 7,
        "phase_name": "Mastery & Performance",
        "order_in_phase": 5,
        "title": "Live Set Capstone",
        "subtitle": "Two transitions back-to-back from memory",
        "xp_reward": 1000,
        "estimated_minutes": 25,
        "prerequisites": [25, 26, 27],
        "theory": (
            "Real DJ sets are chains of transitions. This capstone asks you to perform "
            "two complete transitions in sequence:\n\n"
            "**First transition (D2 → D1):**\n"
            "- Setup: D1 bass killed.\n"
            "- Blend (crossfader full right → center) → bass swap → cascade exit on D2 → crossfader full left.\n\n"
            "**Second transition (D1 → D2):**\n"
            "- Bass kill on D2 → blend back to center → bass swap back → exit on D1 → crossfader full right.\n\n"
            "Four full minutes. Heavy point deductions for wrong order. From memory only."
        ),
        "key_concepts": ["live set", "back-to-back transitions", "memory", "endurance"],
        "instructions": [
            "Setup: Kill Deck 1 bass, crossfader full right (Deck 2 solo).",
            "Transition 1: blend center → swap → exit D2 → crossfader full left.",
            "Transition 2: kill D2 bass → blend center → swap → exit D1 → crossfader full right.",
        ],
        "challenge": {
            "type": "technique",
            "duration": 240,
            "description": "Two complete transitions back-to-back — D2→D1 then D1→D2",
            "setup": [
                {
                    "id": "setup_d1_bass",
                    "control": "deck1_eq_low",
                    "condition": "reaches_minimum",
                    "description": "D1 bass killed (start position)",
                },
                {
                    "id": "setup_cf_right",
                    "control": "crossfader",
                    "condition": "reaches_maximum",
                    "description": "Crossfader full right (D2 solo start)",
                },
            ],
            "criteria": [
                {
                    "id": "t1_blend",
                    "description": "T1: Crossfader to center (first blend)",
                    "control": "crossfader",
                    "condition": "at_center",
                    "weight": 0.08,
                    "required": True,
                },
                {
                    "id": "t1_bass_kill_d2",
                    "description": "T1: D2 bass killed",
                    "control": "deck2_eq_low",
                    "condition": "reaches_minimum",
                    "after": "t1_blend",
                    "order_deduction": 15,
                    "weight": 0.1,
                    "required": True,
                },
                {
                    "id": "t1_bass_restore_d1",
                    "description": "T1: D1 bass restored",
                    "control": "deck1_eq_low",
                    "condition": "at_center",
                    "after": "t1_bass_kill_d2",
                    "order_deduction": 15,
                    "weight": 0.1,
                    "required": True,
                },
                {
                    "id": "t1_exit_d2_hi",
                    "description": "T1: D2 HI killed",
                    "control": "deck2_eq_high",
                    "condition": "reaches_minimum",
                    "after": "t1_bass_kill_d2",
                    "order_deduction": 10,
                    "weight": 0.08,
                    "required": True,
                },
                {
                    "id": "t1_cf_left",
                    "description": "T1 done: Crossfader full left",
                    "control": "crossfader",
                    "condition": "reaches_minimum",
                    "after": "t1_bass_restore_d1",
                    "order_deduction": 15,
                    "weight": 0.12,
                    "required": True,
                },
                {
                    "id": "t2_bass_kill_d2_pre",
                    "description": "T2: D2 bass re-killed (prep next blend)",
                    "control": "deck2_eq_low",
                    "condition": "reaches_minimum",
                    "after": "t1_cf_left",
                    "order_deduction": 10,
                    "weight": 0.08,
                    "required": True,
                    "mode": "state",
                },
                {
                    "id": "t2_blend",
                    "description": "T2: Crossfader back to center",
                    "control": "crossfader",
                    "condition": "at_center",
                    "after": "t2_bass_kill_d2_pre",
                    "order_deduction": 15,
                    "weight": 0.1,
                    "required": True,
                },
                {
                    "id": "t2_bass_kill_d1",
                    "description": "T2: D1 bass killed",
                    "control": "deck1_eq_low",
                    "condition": "reaches_minimum",
                    "after": "t2_blend",
                    "order_deduction": 15,
                    "weight": 0.1,
                    "required": True,
                },
                {
                    "id": "t2_bass_restore_d2",
                    "description": "T2: D2 bass restored",
                    "control": "deck2_eq_low",
                    "condition": "at_center",
                    "after": "t2_bass_kill_d1",
                    "order_deduction": 15,
                    "weight": 0.1,
                    "required": True,
                },
                {
                    "id": "t2_exit_d1_hi",
                    "description": "T2: D1 HI killed",
                    "control": "deck1_eq_high",
                    "condition": "reaches_minimum",
                    "after": "t2_bass_kill_d1",
                    "order_deduction": 10,
                    "weight": 0.07,
                    "required": True,
                },
                {
                    "id": "t2_cf_right",
                    "description": "T2 done: Crossfader full right",
                    "control": "crossfader",
                    "condition": "reaches_maximum",
                    "after": "t2_bass_restore_d2",
                    "order_deduction": 15,
                    "weight": 0.07,
                    "required": True,
                },
            ],
            "penalties": [
                {
                    "id": "boost_d1_low_t1",
                    "description": "Penalty: D1 bass boosted out of phase",
                    "control": "deck1_eq_low",
                    "condition": "reaches_maximum",
                    "deduction": 15,
                },
                {
                    "id": "boost_d2_low_t1",
                    "description": "Penalty: D2 bass boosted out of phase",
                    "control": "deck2_eq_low",
                    "condition": "reaches_maximum",
                    "deduction": 15,
                },
            ],
            "hints": [
                "4 minutes total — pace yourself",
                "Two full transitions, mirrored — D2→D1 then D1→D2",
                "From memory — no on-screen criteria during execution",
            ],
        },
    },
]
