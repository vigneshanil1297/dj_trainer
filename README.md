# DJ Trainer

A gamified DJ teacher that watches your hands. Plug in a **Roland DJ-202**, open **Serato DJ Pro**, and DJ Trainer runs alongside it. It reads the controller's MIDI in real time, grades each lesson move by move and, when Serato's MIDI clock is running, checks whether your moves land on the beat grid.

<!-- TODO: overlay GIF — record the overlay HUD on top of Serato during a bass swap -->

## Download

**[Download the latest macOS build](https://github.com/vigneshanil1297/dj_trainer/releases/latest)** (Apple Silicon, `.dmg`).

The app is unsigned, so macOS blocks the first launch. Open it once with right-click › **Open**, or run `xattr -dr com.apple.quarantine "/Applications/DJ Trainer.app"`. Installed copies update themselves from GitHub Releases.

## What it does

- **28 lessons in a skill tree.** They run from "what is a crossfader" to a two-transition live-set capstone, across 7 phases. Lessons unlock with bronze/silver/gold mastery, and the boss lesson at the end of each phase needs silver on its prerequisites.
- **Scored challenges.** Each lesson is a sequence of controller moves (kill the bass, swap EQs, open the filter) with ordering, penalties for wrong moves (e.g. boosting the bass mid-transition) and a starting position the timer waits for.
- **Beat-locked grading.** With Serato's MIDI clock enabled, key moves are scored against the bar grid ("0.3 beats late for the bar"). Long transitions are scored on pacing ("96 of 128 beats"). Without a clock, these checks degrade gracefully.
- **Overlay HUD.** A transparent, always-on-top window sits over Serato. It shows a live SVG wireframe of the controller: knobs turn and faders slide as you move them, and the next control to touch pulses.
- **Zero-setup mapping.** A built-in DJ-202 profile maps most controls out of the box. You calibrate only the handful it can't know, and full calibration (with skips) stays available.

## Architecture

```
DJ-202 ──MIDI──▶ midi_listener ─┐
Serato ─clock──▶ clock_listener ─┤   FastAPI backend (Python)
                                 ├─▶ MappingIndex → ChallengeSession (scoring) → SQLite
                                 └─▶ WebSocket ──▶ React UI (skill tree, practice, overlay HUD)
Electron: spawns the PyInstaller-frozen backend on a free port and hosts the UI
```

- **Backend:** FastAPI + mido/rtmidi. One lock guards shared state between the MIDI thread, the clock thread and the asyncio loop. A ticker ends timed-out challenges and closes calibration windows even when no MIDI arrives.
- **Scoring engine:** data-driven. Lessons are declarative specs (conditions, ordering, penalties, timing, pacing), so adding a lesson needs no engine code.
- **Frontend:** React + Vite + Tailwind, built on a monochrome design system (Fraunces + Inter).
- **Desktop:** Electron, with a PyInstaller-frozen backend, an unsigned arm64 DMG and auto-updates from GitHub Releases.

## Engineering notes

Problems that made this interesting:

- **14-bit MIDI.** Faders send an MSB/LSB pair, and the LSB jitters across its whole range. Calibration therefore discards a CC when its MSB partner (n−32) was also seen.
- **One note, four buttons.** The DJ-202's pad-mode buttons share a MIDI note and encode the mode in the value's high nibble, while the low bits carry sub-state. Resolution matches the exact value first, then the nibble.
- **"Passing through" isn't "stopping at".** Sweeping a fader end to end crosses center, so out-of-order checks for center positions require the control to *rest* there (350 ms).
- **Beat position from MIDI clock.** The listener counts 24 pulses per beat from Start and interpolates between pulses using the measured tempo. An off-by-one in the original BPM math (23 intervals per beat) read ~4% fast.
- **Exactly-once scoring.** The MIDI thread, the ticker and the user can all end a challenge, so the session is claimed atomically before scoring.

## Testing

```bash
.venv/bin/pip install -r requirements.txt -r requirements-dev.txt
.venv/bin/pytest
```

127 tests cover the scoring engine, clock math, MIDI resolution, the XP/streak rules and full WebSocket flows. MIDI is injected through a dev-only endpoint, crossing the same thread boundary as real hardware.

Lessons are tested as code. A **golden-path runner** plays the ideal performance of every lesson, with realistic fader sweeps and timing, and asserts 100%, both with and without a clock. It found bugs in six lessons: correct play being penalised, moves that could never score and weights adding up to 110%.

## Running it

```bash
bash start.sh          # dev: backend :8000 + Vite :5173
```

Without a controller:

```bash
DJ_TRAINER_DEV=1 DJ_TRAINER_NO_MIDI=1 .venv/bin/uvicorn backend.main:app --port 8000
curl -X POST localhost:8000/api/dev/midi  -H 'content-type: application/json' -d '{"control_name":"crossfader","value":127}'
curl -X POST localhost:8000/api/dev/clock -H 'content-type: application/json' -d '{"bpm":124}'
```

Desktop build: `bash release.sh` (see `CLAUDE.md`).

## Limitations

- The app grades *what you did with the controller*, not the audio. Serato exposes no API, so it can't hear a train-wreck.
- The beat grid is relative to the clock's Start message. It's accurate when Serato's clock is phase-aligned with the playing track.
- The macOS build is arm64-only and unsigned.
