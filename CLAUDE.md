# CLAUDE.md

Guidance for Claude Code in this repo. Session-by-session history lives in `docs/HISTORY.md` (historical, may be stale); this file is the current truth.

## What this is

Gamified DJ trainer for a **Roland DJ-202** + **Serato DJ Pro**. Runs alongside Serato (no integration — Serato has no API), reads the controller's MIDI directly via Core MIDI (multiple apps can share a device), and optionally follows Serato's **MIDI clock** for beat-locked scoring. Python backend + React frontend, shipped as an Electron app with a PyInstaller-frozen backend.

## Commands

```bash
bash start.sh                       # dev: venv + FastAPI :8000 (--reload) + Vite :5173, opens Chrome
.venv/bin/pytest                    # 131 tests: scoring, clock, mapping, DB, lessons, API/WebSocket
.venv/bin/pip install -r requirements-dev.txt   # pytest + httpx (first time)
cd frontend && npm run build        # frontend build check
.venv/bin/pyinstaller --noconfirm backend.spec  # frozen backend → dist/dj-trainer-backend
npx electron .                      # run Electron against dist/ backend + frontend/dist
bash release.sh [patch|minor|major] # bump, rebuild everything, publish DMG to GitHub Releases (needs GH_TOKEN)
bash debug-app.sh                   # run installed app with logs → /tmp/dj-trainer.log
```

Dev without hardware: run the backend with `DJ_TRAINER_DEV=1` (enables `POST /api/dev/midi` `{control_name|channel,message_type,number, value}` and `POST /api/dev/clock` `{bpm|null}`), `DJ_TRAINER_NO_MIDI=1` (no device threads; `/api/dev/clock` still broadcasts), `DJ_TRAINER_DB=/path.db` (scratch DB — also honoured by frozen builds).

Git: local repo initialised 2026-12-09 (no remote pushed). Release publishing to `vigneshanil1297/dj_trainer` Releases is separate from source.

## Architecture

```
backend/
  main.py           FastAPI app: REST (/api/*), WebSocket (/ws), MIDI callback, ticker, unlock rules
  scoring.py        ChallengeSession — evaluates resolved events against a lesson's challenge spec
  mapping.py        MappingIndex — (channel,type,number,value) → control name; shared by live path + scoring
  presets.py        Built-in Roland DJ-202 mapping (seeded on first run)
  clock_listener.py MIDI clock follower: BPM, beat/bar, interpolated beat position; simulate() for dev/tests
  midi_listener.py  Finds DJ-202 by port name, auto-reconnects, dispatches events
  lessons_data.py   28 lessons (single source of truth; validated by tests/test_lessons.py)
  database.py       SQLite (stdlib): mappings, progress, attempts log, stats; record_attempt() owns XP rules
frontend/src/
  App.jsx           Router + ChallengeGuard (leaving /practice/* aborts the challenge) + overlay switch
  hooks/useWebSocket.jsx  same-origin WS (/ws), auto-reconnect, on(type, fn) pub/sub
  hooks/useControllerState.js  pad-mode state machine + per-control values (MidiMonitor + wireframe)
  components/       Dashboard, LessonBrowser (skill tree), LessonDetail, PracticeMode (incl. calibration),
                    MidiMonitor, ControllerSetup, OverlayHUD, DJ202Wireframe, Navbar, WindowControls
  components/ui.jsx Module (numbered "01 — TAG" panel), Led, Stars, Meter, ControlGlyph, control naming helpers
  components/BeatGrid.jsx  4-bar lane grid (moves as ✓/OFF/NEXT markers, snapped to cells) + useBeatClock
  components/icons.jsx, TheoryArt.jsx  icon set; per-lesson theory illustrations
electron/main.js    Picks a free port (8000+), spawns backend, loads http://localhost:PORT/, overlay IPC,
                    auto-updater, backend-crash dialog with restart
tests/              pytest suite; tests/golden.py plays the ideal run of any lesson
```

Backend serves the built frontend via `StaticFiles` when `FRONTEND_DIST_PATH` is set (packaged). In dev, Vite proxies `/api` and `/ws` to :8000.

## UI system ("mono hardware")

Black & white modular panels; colour only carries meaning: **focus** mellow blue = do this / next / open / XP progress, **ok** green = met / mastery (3 dots, 90+ scores), **bad** red = penalty / off-grid / low time. Use colour sparingly — progress cells stay white. Surfaces step up by priority: `chassis` < `tone="sunk"` < panel < `tone="raised"` < `tone="invert"` (white hero). White (`accent` token) is the primary-action colour; one white `tone="invert"` hero module per screen. Decks are not colour-coded (`deckColor()` returns fg). Tokens in `tailwind.config.js` (`chassis`, `panel/2/3`, `line/2`, `fg`, `dim`, `faint`, `focus`, `ok`, `bad`) + a custom type scale (`text-micro` 11 … `text-7xl` 84); SVG mirrors them in `ui.jsx` `COLORS`. Fonts bundled: Geist (UI, light-weight readouts) + Geist Mono (`.label` = mono 11px uppercase). Don't name a colour `base`. `.readout` inherits colour (works on invert modules). A `Module` with a tag renders the tag as its first child — if the module is a flex *row*, wrap content in an inner div. After changing `tailwind.config.js`, restart Vite (dev server caches it).

- `icons.jsx`: 24px line icon set — `Icon`, `LessonIcon` (`LESSON_ICONS` per lesson id), `controlIcon(controlId)`.
- `TheoryArt.jsx`: one illustration per lesson (`ART` map) — automation lanes or a bespoke diagram (spectrum, crossfader curves, waveform cues/loop, phrase grid…).
- Skill tree: one band per phase, lessons placed by in-phase depth pushed as-late-as-possible; connectors route only through column/band gaps.
- Home "Begin lesson" goes straight to `/practice/:id` (ready state); the lesson overview stays reachable from there.
- Active challenge: compact Now/Time/Score strip; Steps spans the right column; the current control's glyph sits beside the wireframe.
- Live screens (practice ready/setup/active, dashboard) fit one viewport on desktop (`lg:h-[calc(100vh-96px)]`); `DJ202Wireframe fill` grows to its flex parent.
- Lesson page: right column (Start + Steps) is sticky. Setup page: tabs (Transport/Mixer/Pads/FX/Jog & shift) × Deck 1/2 switch.

## Runtime model

- **Threads:** MIDI and clock listeners run on their own threads; WebSocket handlers + `ticker()` on the event loop. All challenge/mapping globals in `main.py` are guarded by `state_lock` (RLock). `emit()` broadcasts safely from any thread.
- **ticker()** (every 0.2 s): closes mapping windows and ends timed-out challenges even when no MIDI arrives; confirms pending center order-violations.
- **finish_challenge()** pops the session under the lock first → a challenge is scored/persisted exactly once.
- **abort_challenge()** discards without recording (setup Cancel, navigating away).
- **`GET /api/attempts?limit=`**: recent finished challenges (newest first, feedback decoded, + lesson `title`) — for history/visual results.
- **criterion_met** carries `control`, `beats` (clock position or null), `elapsed`, `bpm`, `timing`, `score`; `violation` carries `score`; `challenge_state` carries `elapsed`, `score`, `met` — this is what places markers on the beat grid.
- Packaged frontend is served by `SPAStaticFiles` (unknown non-API paths → `index.html`) so a reload on `/lessons/9` works.
- **challenge_state**: sent on every WS connect and on `get_active_challenge`; also `GET /api/challenge/active`. PracticeMode and OverlayHUD hydrate from it (overlay mounts mid-challenge).

WS messages client→server: `start_challenge`, `end_challenge` (score now), `abort_challenge`, `get_active_challenge`, `get_control_state`, `start_mapping`, `cancel_mapping`, `complete_calibration`, `get_state`.
Server→client: `device_status`, `stats`, `clock_state`, `midi_event` (+`control_name`), `challenge_setup`, `setup_criterion_met`, `challenge_started` (+`title`), `criterion_met`, `violation` (+`control`), `challenge_complete`, `challenge_aborted`, `challenge_error`, `challenge_state`, `control_state` (`values`/`toggles` per named control — sent on connect; seeds `useControllerState` so the overlay draws real positions), `mapping_mode`, `mapping_collecting`, `mapping_detected`, `calibration_incomplete`.

## Mapping & calibration

- **Preset first:** if `midi_mappings` is empty at startup, `DJ202_PRESET` is seeded. It was derived from two real calibrations and mirrored across decks (deck controls ch 1/2, pads ch 5/6, FX ch 9/10, crossfader ch 16 CC 8). Not covered (calibrate manually): loop in/out, shift, sampler/sequencer pads, hot cues 5–8.
- **Lesson 1** offers "use defaults + map the N missing lesson controls" (recommended) or full calibration (125 steps, each skippable). `complete_calibration` succeeds only when every control used by any lesson (`REQUIRED_CONTROLS`, 19) is mapped. Setup page has "Fill from / Reset to DJ-202 defaults".
- **Resolution (`MappingIndex`)**: unique (ch,type,number) → that control. Shared keys (pad-mode buttons: same note, mode in value) → exact `midi_value` match, else match on the value's **high nibble** (0x00 HOT CUE, 0x10 LOOP, 0x20 TR-S, 0x30 SAMPLER; low bits vary by sub-state). Releases (value 0) on shared keys are unresolvable → ignored. `note_off` is treated as `note_on`.
- **Calibration capture (`_pick_best_cc`)**: widest value range over a 2.5 s window, but a CC `n+32` is dropped when CC `n` was also seen (14-bit LSB jitter used to win — one real calibration saved CC 53 instead of 23). `midi_value` is stored only for buttons (first non-zero press value).

## Scoring (`scoring.py`)

Challenge spec fields — criteria: `id, control, condition, weight, required, after, order_deduction, mode, timing, min_beats_after`; `setup[]`; `penalties[]` (`control, condition, deduction, before`).

- Conditions: `reaches_minimum` (<10), `reaches_maximum` (>117), `at_center` (50–77), `pressed`, `toggled_on/off`, `increases/decreases` (>20 jump), `increases_from_minimum`.
- `mode: "transition"` (default) — control must **enter** the zone (needs a previous value; prevents auto-complete at start). `mode: "state"` — met as soon as the control **is** in the zone once `after` is met (for "keep X here"). Setup conditions are always static.
- **Order deductions**: firing a criterion's move while its `after` is unmet deducts `order_deduction` once. A move that just met another criterion with the same control+condition never counts. For `at_center`, the control must **rest in center ≥ 0.35 s** (`CENTER_DWELL`) — sweeping a fader end-to-end passes through center and must not be penalised.
- **Penalties**: fire once; optional `before: criterion_id` limits the penalty to before that criterion is met.
- **Timing** (`timing: {grid: beat|bar|phrase|N, tolerance: beats=0.5, weight: 0.3}`): beat position comes from the clock when the criterion is met; off-grid → lose `weight` of that criterion's credit. No clock running → "unchecked", full credit. Phrase = 8 bars. Grid is relative to the clock's Start message — accurate only if Serato's clock is phase-aligned with the playing track.
- **Pacing** (`min_beats_after: {criterion, beats, tolerance: 0.25, weight: 0.5}`): beats between two criteria, from the clock, or estimated from wall time at last-seen BPM (fallback 120).
- Score = weighted credit % − deductions (floor 0). Stars ≥90/70/50 → 3/2/1. Feedback rows carry `credit`, `timing`, `pacing` notes.
- Used today: timing on L6, L9, L11, L26; pacing on L25 (32 bars / 128 beats, duration 120 s); state mode on L26, L28; penalty guard on L25.

## Progress, XP, unlocks (`database.record_attempt`, `main.unlock_info`)

- XP pays per mastery tier once: `base × {0:0.1, 1:0.5, 2:0.75, 3:1.0}` minus what that lesson already paid; non-improving replays earn 5%. Level = `total_xp // 500 + 1`.
- Every finished challenge is logged in `challenge_attempts` (with feedback JSON); `streak_days` (consecutive local days) and `total_practice_seconds` are maintained.
- Progress never regresses (best stars/score kept); `completed_at` = first completion only.
- One unlock rule everywhere (lessons list, skill tree, `start_challenge`): ≥1★ on every prerequisite; **boss** lessons (last in each phase) need ≥2★. Locked lessons can't be started.

## Lessons

28 lessons in 7 phases (Know Your Gear → Mastery & Performance); lesson 1 = calibration, the rest `technique`. Every lesson must pass `tests/test_lessons.py`: well-formed spec, controls exist in calibration, acyclic prerequisites, and the **golden path** (ideal performance, realistic fader sweeps) scores 100% with and without a clock. Add a lesson → run the tests; if the golden path needs a "pointless wiggle", use `mode: "state"`.

## Hard-won rules

- FastAPI 404s: `raise HTTPException(404)` (tuple returns give 200).
- PyInstaller: packages with dynamic imports (mido → rtmidi) need `collect_all` + `hiddenimports` in `backend.spec`; new backend modules go in `hiddenimports` too.
- Frozen backend can't read inside `app.asar` → `frontend/dist` ships as `extraResources/frontend-dist`.
- Electron caches `index.html` across versions for a stable URL → `session.clearCache()` on launch.
- Register `ipcMain.handle` once (not per window); on macOS don't kill the backend on window close.
- `autoUpdater.checkForUpdates()` returns a promise — `.catch()` it, or an unhandled rejection kills the app.
- Transparent overlay: body background must be cleared inline from JS; any `-webkit-app-region: drag` container needs `no-drag` on its buttons.
- A wrapper with `transform` (e.g. `animate-slide-in`) traps `position: fixed` children → use a portal.
- Unsigned DMG: users need `xattr -cr "/Applications/DJ Trainer.app"` after a browser download.
