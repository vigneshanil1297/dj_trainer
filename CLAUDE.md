# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A gamified DJ learning app for a beginner using a **Roland DJ-202** controller with **Serato DJ Pro**. The app runs alongside Serato (not integrated with it) and reads MIDI directly from the controller via Core MIDI, which allows multiple apps to share the same MIDI device simultaneously.

## Running the app

```bash
bash start.sh
```

This creates a Python venv, installs dependencies, starts the FastAPI backend on port 8000, and the Vite frontend on port 5173. Opens Chrome automatically. Backend has `--reload` so Python file changes apply immediately without restart.

## Releasing a new version (auto-update)

```bash
bash release.sh           # patch bump (default)
bash release.sh minor
bash release.sh major
```

`release.sh` bumps `package.json` version, wipes prior build artefacts (`dist/`, `build/`, `frontend/dist/`), rebuilds frontend, freezes backend with PyInstaller, then runs `electron-builder --publish always` to push the DMG + `latest-mac.yml` to GitHub Releases. Requires `GH_TOKEN` exported in shell (already in `~/.zshrc`). Existing installed app users get an "update available" prompt on next launch via `electron-updater`.

## Architecture

```
backend/          FastAPI + mido (Python)
  main.py         App entry point, WebSocket handler, REST endpoints
  midi_listener.py  Polls for DJ-202 by name, auto-reconnects, dispatches events
  clock_listener.py Watches for Serato MIDI clock port; broadcasts BPM/beat/play state
  scoring.py      ChallengeSession class — evaluates MIDI events against criteria
  lessons_data.py All 23 lesson definitions (single source of truth)
  database.py     SQLite via stdlib sqlite3 — mappings, progress, XP/level

frontend/src/     React + Vite + Tailwind
  App.jsx         Router: /, /lessons, /lessons/:id, /practice/:id, /midi, /setup
  hooks/useWebSocket.jsx  WebSocket context provider + auto-reconnect
  components/     Dashboard, LessonBrowser, LessonDetail, PracticeMode,
                  MidiMonitor, ControllerSetup
```

Frontend proxies `/api/*` → backend at `localhost:8000` (strips `/api` prefix). WebSocket connects directly to `ws://localhost:8000/ws`.

## Key design decisions

**14-bit MIDI handling:** The DJ-202 sends high-resolution (14-bit) MIDI for faders and most knobs — two CC messages per control (MSB + LSB). During calibration, events are collected for 2.5 seconds and the CC with the widest observed value range is selected (always the MSB). The filter knob is standard 7-bit and works the same way.

**Calibration = Lesson 1:** The first lesson IS the MIDI mapping step. Moving each control during Lesson 1 populates the `midi_mappings` table. The Setup page (`/setup`) allows re-mapping at any time. Calibration maps all controls including performance pad buttons (hot cues 1–4 per deck), loop in/out per deck, pitch faders, FX buttons (3 per deck), FX beats knobs, jog wheels, and shift buttons. Users who calibrated before this update need to redo calibration via `/setup` to pick up the new controls.

**ControllerSetup.jsx control groups:** Transport, Mixer, EQ, Filter, Headphones, Pitch, Pad Modes, Performance Pads, Loop Pads, Loops, Sampler Pads, Sequencer Pads, Parameters, FX, Jog Wheels, Modifiers, Shift Actions. Controls with `is_button: true` show "Press and release" instructions instead of "Move" instructions during mapping. The mapping backend handles both `control_change` and `note_on` events identically — `_pick_best_cc` selects the event type+number with the widest value range over 2.5s.

**Pad mode mapping:** Pads 1–8 send different MIDI notes in different modes (HOT CUE / LOOP / TR-S / SAMPLER). Calibration instructs users to switch to the correct mode before pressing each pad. Shift combos (Shift+Sync, Shift+TR-S, Shift+Cue, Shift+Play) also send distinct MIDI notes and have their own mapping entries in the "Shift Actions" group.

**Pad mode BUTTON mapping (value-disambiguated):** The four pad mode buttons per deck (HOT CUE, LOOP, TR-S, SAMPLER) all share the same MIDI channel and note number but send different values: HOT CUE=3, LOOP=19, SEQUENCER=32 (or 34 when blinking), SAMPLER=51. The `midi_mappings` table has a `midi_value` column (nullable) for this. `_pick_best_cc` stores the first non-zero value (the press value). Resolution groups all mappings by (channel, type, number): if only one matches, return it; if multiple match, disambiguate by `midi_value`. Existing users must recalibrate pad mode buttons via `/setup` to populate `midi_value`. Sequencer calibration note: calibrate when no pattern is running to capture value=32 (steady); value=34 (blinking) won't match if 32 was saved.

**Challenge completion:** A challenge auto-completes only when ALL criteria are met (required + optional). If time expires first, it scores on partial completion.

**Scoring:** 0–100% score, weighted by criterion. Stars: ≥90% = 3, ≥70% = 2, ≥50% = 1. XP = `base_xp × multiplier` (1.0 / 0.75 / 0.5 / 0.1). Level = `total_xp // 500 + 1`.

**Sequential criteria:** Criteria declare `"after": "criterion_id"` — not evaluated until prerequisite is met. Criteria can also declare `"order_deduction": N` — if the condition fires while the prerequisite is unmet, N points are deducted and the violation is recorded (but evaluation continues after prerequisite is eventually met).

**Penalties:** Challenge spec can include a `"penalties"` array. Each penalty has `control`, `condition`, `deduction` (points). Fires once when the wrong action is detected (e.g. boosting bass when you should kill it). Penalty items appear in the post-challenge breakdown with `-Xpts` label and orange styling.

**Positional criteria require transition:** `reaches_minimum`, `reaches_maximum`, `at_center` all require `prev is not None` plus the control entering the zone from outside it. This prevents a fader already at the target position from auto-completing a criterion at challenge start. Exception: `pressed` uses `value > 0` with no prev check — buttons are spring-loaded so "already pressed" at challenge start is impossible.

**Setup phase (pre-challenge positioning):** Challenges can declare a `"setup"` array of conditions that must be satisfied before the timer starts. Setup uses `_evaluate_static()` (no transition required — just checks if value is in target zone). When `start_challenge` fires, known `control_state` values are seeded into the session to auto-complete any conditions already satisfied. The backend broadcasts `challenge_setup` (with setup criteria + status) if setup is pending, or `challenge_started` immediately if there's no setup. When all setup conditions met, backend broadcasts `challenge_started` and timer begins. Frontend shows a setup checklist phase between ready and active. Lessons with setup: L6 Cut Mix, L7 Blend, L9 Bass Swap, L11 Full Transition, L18 Channel Fader Blend, L23 Master Class. In each case, the "starting position" actions were removed from scored criteria and placed in setup only.

**control_state global (main.py):** Dict tracking last-seen MIDI value for every named control. Updated on every `midi_event` with a resolved `control_name`. Used to seed `ChallengeSession` at challenge start so setup conditions already met auto-complete without requiring the user to move the control again.

**MIDI clock (Serato integration):** `clock_listener.py` scans for a MIDI input port named "serato" or "iac driver" (case-insensitive). Reads real-time messages: `clock` (0xF8, 24 per beat), `start` (0xFA), `stop` (0xFC), `continue` (0xFB). BPM calculated from timestamps of last 24 pulses, emitted once per beat. Broadcasts `clock_state` WS event: `{is_playing, bpm, beat (1–4), bar, clock_connected}`. Frontend shows live BPM + beat indicator and play state dot in setup and active challenge phases. `/api/midi/status` also returns current clock state. No Serato API access — purely MIDI clock protocol.

**Progress never regresses:** `upsert_progress` uses `best_stars` (not new `stars`) to set the `completed` flag — retrying a lesson and failing cannot un-complete it.

**Next lesson navigation:** PracticeMode fetches `/api/lessons` (full list) and finds the first lesson with `id > current` — does not assume sequential IDs. "Next Lesson" button only shows when `result.stars > 0` (lesson passed).

**FastAPI 404s:** Use `raise HTTPException(status_code=404)` — Flask tuple-return syntax `return {}, 404` does NOT work in FastAPI (returns 200 with a tuple body).

**LessonBrowser phases are dynamic:** Phases are derived from lesson data at render time, not hardcoded. Adding new phases to `lessons_data.py` makes them appear automatically. Phase color themes are in `PHASE_COLORS` dict in `LessonBrowser.jsx` — add an entry for any new phase number.

## Lesson structure

23 lessons across 6 phases:
- **Phase 1 — Know Your Gear:** Controller overview + calibration, crossfader, channel faders, EQ basics
- **Phase 2 — Your First Mix:** Gain staging, cut mix, blend
- **Phase 3 — Clean Transitions:** Bass clash theory, bass swap, filter sweeps, full transition
- **Phase 4 — Performance Moves:** Hot cues (pad buttons), loops (loop in/out), HI EQ exit, full mix routine
- **Phase 5 — Advanced Technique:** Mid EQ control, filter as effect (min→center→max→center arc), channel fader blend, EQ cascade exit (HI→MID→LOW)
- **Phase 6 — Pro Workflow:** Dual EQ prep, tension & release, reverse blend (D2→D1), master class routine

Challenge types: `calibration` (maps controls), `technique` (scored against criteria + penalties). No remaining `exploration` lessons — hot cues and loops are now scored technique challenges using mapped pad/button controls.

## MIDI event flow

```
DJ-202 → mido (sync thread) → on_midi_event callback
  → update control_state[control_name]
  → if mapping_mode: collect into buffer for 2.5s → pick_best_cc → save_mapping
  → WebSocket broadcast to all clients
  → if challenge active + setup NOT complete:
      process_setup_event() → setup_criterion_met events
      if all setup met: mark_setup_complete() → challenge_started event (timer starts)
  → if challenge active + setup complete:
      process_event() → criterion_met events
                      → violation events (penalty/order)
      if all criteria met OR timer expired: _finish_challenge() → challenge_complete event

Serato → MIDI clock port → clock_listener (separate thread)
  → on clock/start/stop/continue → clock_state WS broadcast (once per beat)
```

## Scoring internals (ChallengeSession)

- `criteria_status`: dict of criterion_id → bool
- `_setup_status`: dict of setup criterion_id → bool (not scored)
- `_timer_start`: float set by `mark_setup_complete()` — timeout measured from here, not challenge start
- `violations`: list of triggered penalties/order violations, each with `id`, `description`, `deduction`
- `total_deduction`: accumulated point deductions (capped at 100)
- `drain_violations()`: returns and clears newly triggered violations since last call — used by `main.py` to broadcast `violation` WS events
- `get_score()`: `max(0, weighted_pct - total_deduction)`
- `get_feedback()`: returns criteria rows + violation rows (with `is_violation: true`)
- `_evaluate()`: transition-based (requires `prev`) — used for challenge criteria
- `_evaluate_static()`: position-based (no `prev`) — used for setup conditions and seeding

## Database

SQLite at `backend/dj_trainer.db`. Tables: `midi_mappings`, `user_progress`, `challenge_attempts`, `user_stats`. Created on first run via `init_db()` in lifespan.

## Session history

### Session — 2026-04-21: Full control mapping expansion

**Context:** User is building this as a browser app (React + FastAPI). Confirmed: converting to Electron later is low-risk — all HTML/CSS/JS transfers directly. Electron supports `alwaysOnTop` + `transparent` + frameless windows for overlay use on top of Serato. Serato has no public API so any overlay is visual-only (can parse session files from disk if needed). Decision: keep building browser app, migrate to Electron when ready.

**Controls added this session** — `ControllerSetup.jsx` CONTROLS array and Lesson 1 calibration steps expanded to cover all remaining DJ-202 inputs:

| Group | New controls |
|---|---|
| Transport | Play/Pause, Cue (above play), Sync, TAP/FX Mode — per deck |
| Headphones | CUE button below EQ (headphone monitor) — per deck |
| Pad Modes | HOT CUE, LOOP, TR-S, SAMPLER mode buttons — per deck |
| Performance Pads | Hot Cues 5–8 (1–4 already existed) — per deck |
| Loop Pads | 8 auto-loop pads (1/8→16 bar) — per deck |
| Sampler Pads | Slots 1–8 — per deck |
| Sequencer Pads | TR-S step pads 1–8 — per deck |
| Parameters | Param ◀ and Param ▶ (Param 2) — per deck |
| Modifiers | Deck 3 Select, Deck 4 Select buttons |
| Shift Actions | Shift+Sync (Sync Off), Shift+TR-S (Pattern), Shift+Cue, Shift+Play — per deck |

**Key decisions:**
- Pads 1–8 send different MIDI notes per pad mode → each pad×mode combination is a separate mapping entry. Calibration instructs user to switch mode before pressing.
- Shift combos send distinct MIDI notes → mapped as separate controls under "Shift Actions" group, not derived from shift+button at runtime.
- Loop Pads labeled by bar size (1/8 → 16 bar) for clarity. Manual Loop In/Out remain in the separate "Loops" group.
- Calibration (Lesson 1) now has ~115 steps total. Existing users must redo calibration via `/setup` to pick up new controls.

### Session — 2026-04-21 (continued): Pad mode button value disambiguation

**Problem:** All four pad mode buttons (HOT CUE, LOOP, TR-S, SAMPLER) per deck send the same MIDI message — same channel and note number — but with different values (3, 19, 32/34, 51). The mapping schema had no `midi_value` column, so all four resolved to the same control.

**Fix:**
- Added `midi_value INTEGER DEFAULT NULL` to `midi_mappings` schema + migration (`ALTER TABLE ADD COLUMN` in `init_db`, safe to re-run)
- `save_mapping()` now accepts optional `midi_value`
- `_pick_best_cc` now returns first non-zero value from buffer (press value) instead of last value
- Control resolution in `on_midi_event` is now group-based: find all mappings matching channel/type/number; if 1 → return directly; if >1 → match by `midi_value`
- Calibration save passes `midi_value` from `_pick_best_cc` result

**Action required:** Users must recalibrate pad mode buttons via `/setup` to populate `midi_value` in their existing DB rows.

### Session — 2026-04-21 (continued): Button toggle state tracking

**Problem:** Buttons send `127` (press) + `0` (release) every time — both events share the same mapping. For toggle buttons (e.g. headphone CUE), MIDI is identical on press 1 (turn on) and press 2 (turn off). No way to score "enable" vs "disable" with just `pressed`.

**Fix:**
- `ChallengeSession` now tracks `button_toggle_state: dict[str, bool]` — flips on every `value > 0` event in `process_event`
- New scoring conditions: `toggled_on` (fires when press leaves button ON — 1st, 3rd press…), `toggled_off` (fires when press leaves button OFF — 2nd, 4th press…)
- Existing `pressed` unchanged — still correct for "press this button once" criteria
- `MidiMonitor.jsx`: Current State panel now shows `note_on` buttons as `ON`/`OFF` badge (green/grey) alongside existing knob/fader value bars. Toggle flips on press only, ignores `0` releases.

**Usage in lessons:** Use `"condition": "toggled_on"` for "enable X" and `"condition": "toggled_off"` for "disable X again".

### Session — 2026-04-23: MidiMonitor button state machines

**Problem:** All note_on buttons showed as a simple ON/OFF toggle — no awareness of multi-state cycling, shift modifiers, or set-vs-clear semantics.

**Fix — `MidiMonitor.jsx` rewrite:**
- Added `deckState` per deck: `activeDeck` (1/3 or 2/4), `shift` (held), `playing`, `sync`, `cue`, `padMode`, `fx[3]`, `channelCue`
- `advancePadMode(current, buttonKey, isShiftPress)` state machine implements two-group cycling for all 4 pad mode buttons. Normal presses cycle within the normal group; shift presses cycle within the shift group; pressing without shift while the **active button is a different pad mode button** (crossing buttons) always resets to group[0] of the normal group — previous toggle state is discarded.
- Pad mode sub-states per button:
  - HOT CUE: normal → [Hot Cues 1-8, Pitch 1-8]; shift → [Cue Loop 1-8, Hot Cues 1-4 + Manual Loop 5-8]. Cross-button reset: non-shift press from any other pad mode (e.g. SEQ, LOOP) → Hot Cues 1-8.
  - LOOP: normal → [Loop 1-4 + Nudge L/R 5,8 + Timing 4,5; Loop 1-4 + Manual Loop 5-8]; shift → [Roll 1-4 + Nudge L/R 5,8 + Timing 4,5; Roll 1-4 + Manual Loop 5-8]. Param buttons change bar duration in option a). Pads 5,8 = nudge L/R; pads 4,5 = nudge timing. Cross-button reset: non-shift press from any other pad mode → Loop 1-4 + Nudge L/R 5,8 + Timing 4,5.
  - SEQ: normal → [Sequencer — Toggle Hits (shift+pad = select drum sample); Sequencer — Instrument Record (pad records hit into running sequence)]; shift (via `deck_pad_mode_pattern` — separate MIDI note, passes `isShiftPress=true` to `advancePadMode`) → [Sequencer — Pattern Select; Sequencer — Instrument Play]. Cross-button reset: non-shift press from any other pad mode → Sequencer — Toggle Hits.
  - SAMPLER: normal → [Sampler 1-8; Slicer Loop 1-8]; shift → [Slicer (no loop) 1-8; Sampler 1-4 + Manual Loop 5-8]. Cross-button reset: non-shift press from any other pad mode → Sampler 1-8.
- Sync: set-only on `deck_sync`; cleared on `deck_sync_off` (Shift+Sync). NOT a toggle.
- Cue: `'set'` on `deck_cue_btn` press; `'at_beginning'` on `deck_shift_cue`. Not cleared by app (requires Load which has no MIDI mapping).
- Deck 3/4 Select: toggles `activeDeck` 1↔3 / 2↔4.
- FX 1/2/3 and headphone CUE moved into `deckState` (away from generic toggle list).
- Current State panel restructured: always-visible deck cards (D1/D2) at top showing all deck state, then Knobs & Faders section, then Other Buttons (pads, loop in/out, params, unmapped).

**Key note:** HOT CUE, LOOP, SAMPLER shift variants send the same MIDI note as normal press — shift state read from `deckState.shift` at press time to pick which group to cycle. TR-S shift variant (`Shift+TR-S`) sends a distinct MIDI note and is mapped as `deck_pad_mode_pattern` — no shift tracking needed for it.

### Session — 2026-04-23 (continued): Electron + PyInstaller migration — Step 1 complete

**Decision:** Convert browser app to standalone Electron app with PyInstaller-frozen Python backend.

**Why Electron over alternatives:** Tauri considered (smaller binary) but requires Rust toolchain + MIDI library swap from battle-tested `mido`. Node.js backend rewrite also rejected — too much risk in re-implementing 14-bit MIDI handling and scoring logic. Electron + PyInstaller keeps all existing code unchanged.

**Architecture:**
- PyInstaller freezes `backend/` as a single binary (`dist/dj-trainer-backend`, 17MB)
- Electron main process spawns binary as child process, loads Vite-built frontend from `file://`
- `electron-builder` packages everything into `.dmg`
- `alwaysOnTop` + frameless window for overlay on top of Serato

**Changes made this session:**
- `backend/database.py`: `DB_PATH` now uses `~/Library/Application Support/DJ Trainer/dj_trainer.db` when running frozen (`sys.frozen`); dev path unchanged. Also respects `DJ_TRAINER_DB` env var.
- `backend/main.py`: CORS `allow_origins` changed from `["http://localhost:5173", "http://localhost:3000"]` to `["*"]` — Electron loads from `file://` with no predictable origin (local-only app, no security regression).
- `run_backend.py`: New standalone entry point at repo root; reads `DJ_TRAINER_PORT` env var (default 8000); used by PyInstaller as the analysis target.
- `backend.spec`: PyInstaller spec — onefile build, no console window, collects all uvicorn/fastapi/starlette/anyio/websockets hidden imports, excludes unused heavy packages.

**Build command:** `.venv/bin/pyinstaller backend.spec` → `dist/dj-trainer-backend`

**Verified:** Frozen binary starts, `/lessons` returns all 23 lessons correctly.

**Step 2 complete** — see next session entry.

### Session — 2026-04-23 (continued): Electron scaffold — Step 2 complete

**Key decision:** Backend serves frontend via FastAPI `StaticFiles` mount (not `file://` + proxy). Electron loads `http://localhost:PORT/`. Zero frontend fetch changes needed.

**Files added/changed:**
- `backend/main.py`: `app.mount('/', StaticFiles(dir=FRONTEND_DIST_PATH, html=True))` at bottom, guarded by `FRONTEND_DIST_PATH` env var. Explicit API routes still take precedence.
- `electron/main.js`: Spawns backend binary with `FRONTEND_DIST_PATH` + `DJ_TRAINER_PORT` env vars. Polls `/lessons` until ready (30s). Creates `BrowserWindow` at `http://localhost:PORT/`. Kills backend on quit.
- `electron/preload.js`: Minimal contextBridge placeholder.
- `package.json` (root): electron + electron-builder. `electron-builder` bundles `electron/`, `frontend/dist/`, backend binary as extraResource. Mac `.dmg` target (arm64 only — M1).

**Build:** `cd frontend && npm run build` → `pyinstaller backend.spec` → `npx electron .` to run. `npm run dist` for `.dmg`.

**Verified:** `npx electron .` spawns backend, serves frontend, window loads correctly.

**Step 3 complete** — see next session entry.

### Session — 2026-04-23 (continued): DMG packaging — Step 3 complete

**Build config:** arm64 only (M1), no code signing (`CSC_IDENTITY_AUTO_DISCOVERY=false`).

**Changes made:**
- `package.json`: `arch` changed from `["arm64", "x64"]` to `["arm64"]`

**Output:** `dist/DJ Trainer-1.0.0-arm64.dmg`

**First-launch gatekeeper workaround** (unsigned app): right-click → Open → Open Anyway, or strip quarantine before mounting:
```bash
xattr -cr "dist/DJ Trainer-1.0.0-arm64.dmg"
```

**Build command:** `CSC_IDENTITY_AUTO_DISCOVERY=false npm run dist`

**Verified:** DMG built successfully, 97MB Electron downloaded + packaged.

### Session — 2026-04-24: Auto-updater + packaged frontend fix — Steps 4 complete

**Step 4: Auto-updater (`electron-updater`)**
- Installed `electron-updater` as runtime dependency
- Added `publish` config to `package.json`: GitHub provider, owner `vigneshanil1297`, repo `dj_trainer`
- `electron/main.js`: `setupAutoUpdater()` runs on launch (packaged only). Auto-downloads updates, shows "Restart Now / Later" dialog on completion. `autoInstallOnAppQuit = true`.
- Release workflow: bump `version` in `package.json` → `GH_TOKEN=<token> CSC_IDENTITY_AUTO_DISCOVERY=false npm run dist` → electron-builder publishes to GitHub Releases automatically.

**Bug fix: black screen in packaged DMG (frontend not loading)**
- **Root cause:** `frontend/dist` was in `files` (bundled into `app.asar`). PyInstaller backend is a native process — cannot read from `.asar` virtual filesystem. `FRONTEND_DIST_PATH` pointed inside asar → `StaticFiles` mount silently skipped → backend served raw JSON at `/`.
- **Fix:** Moved `frontend/dist` from `files` to `extraResources` (as `frontend-dist`). Updated `getFrontendDistPath()` in `main.js` to use `path.join(process.resourcesPath, 'frontend-dist')` when packaged.
- Old step-3 DMG was never actually verified end-to-end in packaged mode — only `npx electron .` (dev) was tested.
- Rebuilt and verified.

### Session — 2026-04-24 (continued): Black screen fix — missing /api prefix

**Problem:** App showed blank black screen in packaged DMG.

**Root cause:** Frontend calls `/api/lessons`, `/api/stats`, `/api/mappings` etc. FastAPI routes were registered at `/lessons`, `/stats`, `/mappings` — no `/api` prefix. In dev mode, Vite proxy stripped the `/api` prefix before forwarding to backend, so dev worked fine. In packaged Electron, no proxy exists — `/api/*` requests hit FastAPI directly, got 404, app failed to render.

Note: the previous session's "black screen fix" (moving `frontend/dist` to `extraResources`) was a different root cause. This was a second, separate black screen bug.

**Fix:**
- `backend/main.py`: Created `APIRouter(prefix="/api")`, moved all REST route decorators from `@app.get/delete` to `@api.get/delete`. Added `app.include_router(api)` before the static files mount. WebSocket stays on `@app.websocket("/ws")` unchanged.
- `vite.config.js`: Removed `rewrite` from `/api` proxy — proxy now forwards `/api/*` → `http://localhost:8000/api/*` (no stripping).
- `electron/main.js`: `waitForBackend` now polls `/api/lessons` instead of `/lessons`.

**Rebuild sequence:** `npm run build:frontend` → `.venv/bin/pyinstaller backend.spec` → `CSC_IDENTITY_AUTO_DISCOVERY=false npm run dist`

**Verified:** `/api/lessons` and `/api/stats` return 200. Packaged DMG loads UI correctly.

### Session — 2026-04-24 (continued): GitHub release workflow setup

**Decisions:**
- `GH_TOKEN` stored in `~/.zshrc` (not passed inline). Token needs `repo` scope, 90-day expiry recommended.
- GitHub repo `vigneshanil1297/dj_trainer` confirmed to exist — matches `publish` config in `package.json`.
- Auto-updater code already complete from prior session. No code changes this session.
- **Release workflow going forward:** Claude bumps `version` in `package.json`; user runs `CSC_IDENTITY_AUTO_DISCOVERY=false npm run dist`. electron-builder builds + publishes to GitHub Releases. Existing app users get update prompt on next launch.

### Session — 2026-04-24 (continued): Overlay mode implementation

**Goal:** Run app as always-on-top overlay on top of Serato DJ Pro while practicing.

**Key decisions:**
- **Toggle approach (not always-overlay):** App launches as normal window. User clicks "Overlay" button to switch modes. Allows full UI for lesson browsing, compact overlay during practice. "Exit Overlay" restores full window.
- **`frame: false` + `transparent: true` set at window creation** — these cannot be changed after creation in Electron. Always frameless from first launch. Custom window controls replace OS title bar permanently.
- **No Tauri, no Node.js rewrite** — kept existing Electron + PyInstaller stack. Overlay is purely Electron `BrowserWindow` flags + IPC.

**Changes made:**
- `electron/main.js`: Window created with `frame: false`, `transparent: true`, `backgroundColor: '#00000000'`, `minWidth: 400`, `minHeight: 300`. Added `ipcMain` handlers: `toggle-overlay` (calls `setAlwaysOnTop` + resizes to 440×340 in overlay / 1280×900 in normal), `close-window`, `minimize-window`.
- `electron/preload.js`: Exposes `toggleOverlay(enable)`, `closeWindow()`, `minimizeWindow()` via `contextBridge`.
- `frontend/src/components/WindowControls.jsx`: New component — "Overlay"/"Exit Overlay" toggle button, minimize (–), close (✕). All buttons have `WebkitAppRegion: 'no-drag'` to stay clickable inside drag region.
- `frontend/src/components/Navbar.jsx`: Navbar element gets `WebkitAppRegion: 'drag'` (whole bar is drag handle). All interactive children get `WebkitAppRegion: 'no-drag'`. Nav links + XP bar hidden in overlay mode. Navbar height reduced to `h-12`. Accepts `isOverlay` + `onToggleOverlay` props.
- `frontend/src/App.jsx`: Holds `isOverlay` state. In overlay mode: root div gets `bg-bg/80 rounded-xl overflow-hidden` (semi-transparent dark bg). Page content hidden; placeholder text shown instead. Passes state down to Navbar.

**Drag region rule:** `-webkit-app-region: drag` on a container makes the whole area a window drag handle. Any interactive element (button, link) inside must explicitly set `no-drag` or clicks are eaten by the OS drag handler.

**Overlay body content:** Currently shows placeholder text — "Overlay active — practice your set". Fine-tuning of what to display in overlay (e.g. active challenge status, BPM, score) deferred to future session.

**Rebuild sequence:** `npm run build` (frontend) → `.venv/bin/pyinstaller backend.spec` → `npx electron .` to test, or `CSC_IDENTITY_AUTO_DISCOVERY=false npm run dist` for DMG.

### Session — 2026-04-24 (continued): PyInstaller rtmidi bundling fix

**Problem:** Packaged Electron app showed `connected: false` — DJ-202 never detected. Dev mode (start.sh) worked fine.

**Root cause:** `backend.spec` called `collect_all()` only for uvicorn/fastapi/starlette/anyio/h11/websockets/wsproto — not for `mido` or `rtmidi`. `mido` loads its backend via `importlib.import_module('mido.backends.rtmidi')` at runtime (dynamic import), so PyInstaller's static analysis missed it. The native extension `_rtmidi.cpython-314-darwin.so` was never bundled → `mido.get_input_names()` failed silently inside the frozen binary.

**Fix:** Added `'mido'` and `'rtmidi'` to the `collect_all` loop in `backend.spec`. Added `'mido.backends.rtmidi'`, `'rtmidi'`, `'rtmidi._rtmidi'` to `hiddenimports`. Rebuilt binary and DMG.

**Verified:** Frozen binary logs `Connected to DJ-202` on launch.

**Rule:** Any package that uses dynamic/lazy imports for its backend (like mido→rtmidi) needs explicit `collect_all` + `hiddenimports` entries in `backend.spec`. Static analysis alone won't find them.

### Session — 2026-04-29: Overlay mode rewrite — true transparent HUD

**Problems fixed:**
1. Overlay showed nothing — `text-muted` (#6b6b8a) text was barely visible against the dark fill.
2. Background was never truly transparent — `body { @apply bg-bg }` in `index.css` always painted the body opaque regardless of root div classes.

**Root cause:** `bg-bg/80` on root div + the global body CSS both produced solid/semi-solid fills. Electron `transparent: true` only works if the entire DOM renders transparent.

**Fix:**
- `App.jsx`: added `useEffect` that sets `document.body.style.background = 'transparent'` in overlay and `''` (clears) on exit. Inline style beats CSS class specificity.
- `App.jsx`: in overlay mode, renders `<OverlayHUD>` exclusively — no Navbar, no main content, no background div.
- New `OverlayHUD.jsx`: floating cards stacked vertically with `p-2 gap-2`. Each card uses `rgba(0,0,0,0.72)` background + `border border-white/10`. Gaps between cards (and below all cards) are fully transparent — Serato shows through.

**OverlayHUD widgets:**
- **Top bar** (always visible): drag handle + DJ logo + device dot + WindowControls.
- **BPM card**: appears only when `clock?.clock_connected`. Shows BPM (3 decimal, font-mono), 4 beat dots (accent-lit on current beat), play/stop dot.
- **Challenge card**: appears when a challenge is active (listens to `challenge_started`, `criterion_met`, `challenge_complete`). Shows lesson name (fetched via `/api/lessons/:id`), countdown timer, criteria progress bars.

**Key rule:** For any overlay/transparent Electron window, never use global body background CSS. Always use inline style toggle from JS to ensure the compositor sees true transparency.

### Session — 2026-04-30: Wireframe HUD redesign

**Goal:** Replace text-only overlay cards with live SVG wireframe of the DJ-202. Knobs rotate, faders slide, pads light, jog spins. Active criterion pulses ring on bound control; met flashes green; violation flashes orange.

**Files:**
- `frontend/src/hooks/useControllerState.js` — new shared hook. Owns pad-mode state machine + `valuesByName`/`valuesByLabel`/`deckState`/`buttonState`/`pulses`. Single `midi_event` subscription for all consumers.
- `frontend/src/components/MidiMonitor.jsx` — refactored to use the hook. No UX change.
- `frontend/src/components/DJ202Wireframe.jsx` — new SVG (viewBox 1000×480). Primitives: `Knob`/`VFader`/`HFader`/`Pad`/`Btn`/`JogWheel`. Two decks + centre mixer (master/booth/HP row, 2 channel strips HI/MID/LOW/FILTER + CUE + fader, crossfader). Pad colour from `deckState.padMode` substring (HOT CUE orange, LOOP green, TR-S red, SAMPLER blue). `HL_COLOR` ring: `active` violet pulsing, `met` green, `violation` orange. 80ms internal ticker re-renders while any pulse < 800ms old. CSS `@keyframes jogspin` while playing.
- `frontend/src/components/OverlayHUD.jsx` — full rewrite. Top strip (drag + logo + device dot + BPM/beats + challenge name/timer/SETUP badge + window controls), wireframe panel, caption row (first unmet criterion + progress dots). Derives `highlights: { control_name → 'active'|'met'|'violation' }` from active criteria via `controlsFor(c)` (checks optional `target_controls[]`, falls back to `c.control`).
- `electron/main.js` — overlay dims 440×340 → 900×560, `setMinimumSize(640, 380)` in overlay / `(400, 300)` restored.

**Key decisions:**
- **No backend change.** Lesson `criterion.control` already echoed in `challenge_started`/`challenge_setup` payloads. `target_controls[]` is optional future-proofing for multi-control criteria.
- **Schematic, not photoreal.** Rectangles + circles + mono labels. Easier to read at 900px overlay width.
- **Single hook owns MIDI state** — MidiMonitor and wireframe share one subscription / one state machine.
- **Path-redraw knob arcs**, no CSS transform transitions. Smoothness comes from 14-bit MSB+LSB MIDI sampling rate, not animation interpolation.

**Visual rules:**
- `active` (`#9b8cff`) — pulsing ring on every unmet-criterion control during active/setup phase
- `met` (`#3ddc97`) — 1.5s green flash on `criterion_met`
- `violation` (`#ff7a59`) — 1.5s orange flash on `violation`
- Recent pulse — accent stroke brightens for 350–600ms after any event on that control

**Permissions agreed up front:** edit anywhere in `frontend/src/**`, `electron/main.js`, `backend/lessons_data.py`, `CLAUDE.md`. No git commits. No PyInstaller / DMG rebuild. Backend untouched (no Python changes needed).

**Verification:** `cd frontend && npm run build` clean, 247 KB JS / 25 KB CSS. End-to-end overlay behaviour not yet tested by user.

**Known follow-ups:**
- Caption shows only first unmet criterion; parallel criteria all share equal `active` highlight (could distinguish "next" vs "later").
- Master/booth/HP knobs drawn but not value-bound (DJ-202 doesn't expose them on MIDI).
- Jog wheel spin is a `playing` indicator only; not driven by actual jog ticks yet.

### Session — 2026-04-30 (continued): Advanced lessons + skill tree + monochrome design system

**Three-part overhaul.** Permissions agreed up front: edit `frontend/src/**`, `backend/lessons_data.py`, `backend/main.py`, `backend/database.py`, `frontend/tailwind.config.js`, `frontend/src/index.css`, `frontend/package.json`, `electron/main.js`, `CLAUDE.md`. No git commits. No PyInstaller / DMG. No backend MIDI/scoring logic changes.

**1) Advanced lessons — `backend/lessons_data.py`**
Added Phase 7 "Mastery & Performance" with 5 new lessons (IDs 24–28):
- L24 Echo-Out Exit (FX1 toggle + EQ strip cascade) — prereq L23
- L25 32-Bar Structured Transition (long bass→mid→HI swap) — prereq L23
- L26 Double Drop (snap-in with both bass + filters centered) — prereq L23
- L27 Filter + Echo Combo (filter max → FX → return) — prereqs L24 + L17
- L28 Live Set Capstone (two transitions back-to-back, 4 minutes) — prereqs L25/L26/L27
All use existing scoring conditions (`reaches_minimum/maximum`, `at_center`, `toggled_on/off`) + `setup`/`penalties`/`order_deduction` machinery — no scoring engine changes needed. Total lesson count now **28** (phases 1–7). Phase 7 phase_name appears automatically via dynamic phase derivation in LessonBrowser.

**2) Skill tree — `backend/main.py` + `LessonBrowser.jsx`**
- New endpoint `GET /api/skill-tree` returns `{ nodes, edges }`. Nodes carry `state` ∈ {locked, available, completed}, `tier` ∈ {none, bronze, silver, gold} from current stars (1/2/3), and `is_boss` flag (last lesson per phase).
- Unlock rule: regular node needs ≥1 star on every prereq; **boss** node needs ≥2 stars (silver) on every prereq. Encoded in `unlock_threshold`.
- `LessonBrowser.jsx` rewritten as a 2D DAG: phase = horizontal row, `order_in_phase` = column. SVG bezier edges between prereq → node. Locked nodes get diagonal stripe pattern + reduced opacity. Boss nodes get a black ring outline.
- Navbar label "Lessons" → "Tree". Existing `/api/lessons` endpoint still returns the flat list — kept untouched for Dashboard's recent-completions list.

**3) Monochrome design system**
- Fonts: `@fontsource-variable/fraunces` (display serif, incl. italic axis) + `@fontsource-variable/inter` (sans body/UI). Imported once in `index.css`.
- Palette: pure paper/ink — `#fafaf7` paper, `#0a0a0a` ink, 5 grey steps in between (`paper2/paper3/line/mute/ink2/ink3`). Legacy semantic tokens (`primary/secondary/accent/success/warning`) all aliased to `#0a0a0a` so unchanged class strings still render in mono. Pastels deferred per user.
- `tailwind.config.js`: tokens for paper/ink + line, plus `font-serif/sans/mono/display`, smaller radius scale (`md = 6px`), three pencil-thin elevations (`shadow-hair/soft/pop`).
- `index.css`: rewritten — `body { @apply bg-paper text-ink2 font-sans }`. Component classes restyled: `.card` is white on line, `.btn-primary` is ink-on-paper, `.criterion-met` is filled black, `.criterion-violation` is dashed outline (no orange), stars rendered as 3 dot-glyphs (filled vs outline) instead of warning-colored stars. New `.eyebrow` for uppercase metadata, `.display-1/2/3` headings in Fraunces, `.num` for tabular monospace numerals, `.stripe-locked` diagonal pattern.
- Components rewritten visually (logic unchanged): `Dashboard.jsx`, `LessonBrowser.jsx` (now skill tree), `LessonDetail.jsx`, `Navbar.jsx`, `WindowControls.jsx`, `OverlayHUD.jsx`. `PracticeMode.jsx` + `MidiMonitor.jsx` + `ControllerSetup.jsx` re-tokenized in place via sed (`text-gray-*` → `text-ink*`, `text-white` → `text-ink`, gradients flattened) and color-aliasing in tailwind config.
- `DJ202Wireframe.jsx` rewrite: now accepts `theme` prop (`"light"` | `"dark"`) — same SVG geometry, palette swaps via `THEMES` dict. Highlight semantics carried by stroke style not hue: `active` = pulsing solid ink ring, `met` = filled ink rectangle, `violation` = dashed ink ring. `OverlayHUD` passes `theme="dark"` (renders on rgba(0,0,0,0.78) glass), `MidiMonitor` defaults to `light`.
- `WindowControls` accepts `dark` prop so the Overlay/Exit/min/close buttons render correctly on the overlay's glass cards.

**Build:** clean. 247 KB JS / 33 KB CSS, plus variable fonts as woff2 sub-files (~370 KB total fonts). End-to-end UX in dev server / Electron not yet visually verified by user.

**Session conversation summary (this session, 2026-04-30 night):**
- User report: overlay only showing placeholder copy "Overlay active — practice your set". Diagnosis: that string lives only in CLAUDE.md, not in current source or in `frontend/dist` (built 30 Apr 00:38, newer than source). User running stale packaged DMG. **Fix deferred** — user explicitly asked to skip overlay debugging in favour of bigger redesign work.
- User requested 5 things in one message: revamp UI to mono B&W with serif+sans fonts, add advanced lessons, replace linear leveling with skill tree, more reactive scoring, fix overlay. User then narrowed scope/order: (1) advanced lessons, (2) skill tree, (3) full design system incl. overlay. Reactive scoring + overlay symptom investigation explicitly **deferred**.
- Decisions agreed up front:
  - Fonts: **Fraunces Variable** (display serif) + **Inter Variable** (sans). Offline via `@fontsource-variable`.
  - Skill tree shape: DAG (not pure tree). Bronze/Silver/Gold mastery = 1/2/3 stars. Bronze on prereqs unlocks neighbours; Silver required for Boss nodes (last lesson per phase).
  - Strict mono palette now; pastels deferred to a later phase per user direction.
  - 5 advanced lessons in a new Phase 7 "Mastery & Performance" (echo-out exit, 32-bar structured, double drop, filter+echo combo, live-set capstone). Picked over alternatives (key-aware EQ swap, scratch primer, drum-loop layering) for clarity and reuse of existing controls/conditions.
- Permissions explicitly granted by user (sleeping during execution): edit `frontend/src/**`, `backend/lessons_data.py`, `backend/main.py`, `backend/database.py`, `frontend/tailwind.config.js`, `frontend/src/index.css`, `frontend/package.json`, `electron/main.js`, `CLAUDE.md`. **Excluded:** git commits, PyInstaller / DMG rebuild, GitHub release, backend MIDI/scoring engine changes, deletion of existing lessons.
- `database.py` ended up untouched — skill tree state is computed from existing `user_progress.stars` + lesson `prerequisites` field. No migration needed.
- `electron/main.js` ended up untouched — overlay sizing from prior session (900×560) still fits the new wireframe.
- Next session priorities (carry-over): (a) overlay symptom — verify in dev mode that user's wireframe renders, then rebuild DMG only if confirmed; (b) reactive scoring system (per-event score deltas, combo streaks, beat-locked grading — design discussion needed before code); (c) pastel accent layer on top of mono base.

### Session — 2026-04-30 (continued): Build automation + debug logging

**Goal:** stop manually rebuilding after every change; surface runtime logs for diagnosis.

**Added — `release.sh`** (executable, repo root): one-command release pipeline. Default `bash release.sh` does patch bump (`1.0.1` → `1.0.2`); `minor`/`major` arg supported. Steps with `set -euo pipefail`:
1. Verify `GH_TOKEN` exported, `.venv/bin/pyinstaller` present, `node_modules` + `frontend/node_modules` present (auto-install if missing).
2. Bump `version` in `package.json` (no `npm version` — direct JSON write, no git tag).
3. `rm -rf dist build frontend/dist` — kills stale-cache half-builds.
4. `cd frontend && npm run build` → `.venv/bin/pyinstaller --noconfirm backend.spec` → `CSC_IDENTITY_AUTO_DISCOVERY=false npx electron-builder --publish always`.
5. Print release URL.

**Added — `debug-app.sh`** (executable, repo root): launches installed `/Applications/DJ Trainer.app/Contents/MacOS/DJ Trainer` from Terminal so backend + Electron stdout/stderr stream live; tee'd to `/tmp/dj-trainer.log`. Quits any running instance first via `osascript` + `pkill`. Backend stdout already forwarded by `electron/main.js:40-41`, so single `tee` captures everything.

**Documented — Gatekeeper "damaged" error after install:** unsigned DMG + browser-download quarantine xattr → macOS shows "damaged" lie. One-liner fix per install: `xattr -cr "/Applications/DJ Trainer.app"`. Auto-update path doesn't hit this — `electron-updater` downloads to internal cache without quarantine xattr. Permanent fix would be Apple Developer cert ($99/yr) + notarize via `electron-builder` `CSC_LINK` + `APPLE_ID` env vars. Deferred.

**Diagnosed — "v1.0.1 looks identical to v1.0.0":** false symptom. v1.0.0 process was running when user drag-installed v1.0.1 over it. macOS About menu reads new `Info.plist` from disk (shows 1.0.1) but running JS/CSS bundle stayed v1.0.0 in RAM. Verified installed `frontend-dist/assets/*.js` + `*.css` contain new strings (`Tree`, `eyebrow`, `bg-paper`, etc). Fix: full quit (`osascript -e 'quit app "DJ Trainer"'` or Cmd-Q) + relaunch — or always use `debug-app.sh` which kills first.

**Diagnosed — "GitHub repo still empty":** Code tab vs Releases tab confusion. `release.sh` only publishes to Releases. dj-trainer dir was never `git init`'d locally — no source ever pushed. Auto-updater reads from Releases (correct), not Code. Pushing source would be a separate task; not required for auto-update. Verified via API: `vigneshanil1297/dj_trainer` Releases has v1.0.1 with 3 assets (DMG + blockmap + `latest-mac.yml`).

**CLAUDE.md updates:** added a "Releasing a new version (auto-update)" section under "Running the app" pointing at `release.sh`.

**Decisions / scope:**
- GitHub Actions deferred. Local `release.sh` chosen for v1 because the repo dir is not git-init'd and user wants a one-button rebuild today, not a CI setup task.
- No `electron-log` package added. `debug-app.sh` + Terminal tee covers diagnosis without adding a runtime dep.
- Auto-update prompt not yet verified end-to-end; user accepted "ignore auto-update for now" and will test via reinstall.

**Carry-overs:**
- (a) End-to-end auto-update verification (install old version, publish newer, confirm prompt fires + install).
- (b) Optional: code-sign + notarize so DMG installs without `xattr -cr`.
- (c) Optional: `git init` + push source so Code tab is populated and CI/Actions becomes possible.
- Plus prior carry-overs: overlay symptom verification, reactive scoring system design, pastel accent layer.

### Session — 2026-04-30 (continued): v1.0.1 silent crash fix → v1.0.2

**Symptom:** v1.0.1 launched, no UI window, appeared crashed.

**Root cause chain:**
1. Backend spawned + bound :8000 fine (~10s).
2. `BrowserWindow` created with `show: false`, `loadURL('http://localhost:8000/')`.
3. `autoUpdater.checkForUpdates()` returned a Promise — never `.catch()`'d.
4. GitHub `releases.atom` returned 404 (repo `vigneshanil1297/dj_trainer` is private; atom feed needs public repo or auth token). `latest-mac.yml` itself is reachable, so DMG download path is unaffected — only the atom probe 404s.
5. Unhandled promise rejection → process tore down → `before-quit` → `killBackend()` → backend exited (`[backend] exited null` = SIGTERM).
6. Window never reached `ready-to-show` → stayed hidden → looked like crash.

The `autoUpdater.on('error')` listener catches the *event* but does NOT prevent the Promise returned by `checkForUpdates()` from rejecting. Both must be handled.

**Fix (`electron/main.js`):**
- `autoUpdater.checkForUpdates().catch(err => console.error('[updater] check failed:', err.message))`
- Added top-level `process.on('unhandledRejection', ...)` net so any future unhandled rejection logs instead of killing the app.

**Released as v1.0.2** via `bash release.sh` (patch bump). DMG + blockmap + `latest-mac.yml` published to GitHub Releases.

**Migration note:** Installed v1.0.1 cannot self-update (same updater bug kills it before update prompt fires). Manual reinstall required once: `open dist/"DJ Trainer-1.0.2-arm64.dmg"` → drag to `/Applications` → `xattr -cr "/Applications/DJ Trainer.app"`. From v1.0.2 onward auto-update path is intact.

**Diagnosis tooling used:** `debug-app.sh` streamed Electron + backend stdout to `/tmp/dj-trainer.log`. Polling `lsof -i :8000` over 30s confirmed backend bound port at t=10s, gone by t=15s — pinpointed the kill window vs. updater error.

**Open follow-up:** make repo public or set `GH_TOKEN` in app env to silence the atom 404 entirely (cosmetic now that rejection is handled).

### Session — 2026-04-30 (continued): v1.0.2 "old purple UI" cache fix

**Symptom:** v1.0.2 launched and rendered old v1.0.0 purple UI. User read this as a crash / "going round and round."

**Root cause:** Electron HTTP cache in `~/Library/Application Support/dj-trainer/Cache` (and `Code Cache`, `GPUCache`, `Session Storage`) was seeded by v1.0.0 on 23 Apr. `BrowserWindow.loadURL('http://localhost:8000/')` URL is identical across versions → cache hit served stale `index.html` referencing old hashed assets before reaching new backend. New mono bundle (`frontend-dist/assets/index-CwFjohSc.js` + `index-q3lfu-Ym.css`) was installed correctly — never fetched.

**Diagnosis path:** `debug-app.sh` log showed backend started cleanly + port 8000 LISTEN + renderer connected. No crash. Inspected installed `frontend-dist/assets/index-*.css` — confirmed `bg-paper` + `Fraunces` present. Then checked user-data dir → `Cache` mtime 23 Apr → cache poisoning identified.

**Fix:**
- Manual one-shot: `rm -rf ~/Library/Application\ Support/dj-trainer/{Cache,Code\ Cache,GPUCache,Session\ Storage,DawnGraphiteCache,DawnWebGPUCache,Shared\ Dictionary}` → relaunch → new mono UI rendered.
- Permanent (`electron/main.js`): import `session` from electron, call `await session.defaultSession.clearCache()` in `app.whenReady` before `startBackend()`. Every launch wipes HTTP cache — guarantees fresh `index.html` + assets after every release.

**Rule:** when `BrowserWindow` loads a stable URL (`http://localhost:PORT/`) across versions, Electron's disk cache will serve stale assets across upgrades. Either bust the URL (query string version) or clear cache on launch. Hashed asset filenames alone don't help — `index.html` itself gets cached and pins old hashes.

**Status:** code change in `electron/main.js` only. Not yet released. Next `bash release.sh` → v1.0.3 → bakes the cache-clear so future users skip the manual wipe.

**Updater 404 still logs:** repo private → `releases.atom` 404 → `[updater] check failed: No published versions on GitHub`. Caught by `.catch()`, non-fatal. Cosmetic only. Silence by making repo public or setting `GH_TOKEN` in app env.

### Session — 2026-04-30 (continued): Dock-reopen crash + repo public

**Bug:** Reopen from macOS Dock threw `Error: Attempted to register a second handler for 'toggle-overlay'` (`electron/main.js:92`).

**Two root causes:**
1. `ipcMain.handle()` calls (`toggle-overlay`, `close-window`, `minimize-window`) sat inside `createWindow()`. Dock-reopen fires `activate` → `createWindow` again → duplicate handler throw.
2. `window-all-closed` called `killBackend()` unconditionally before the platform check, killing the backend on macOS even while the app stayed alive — would have black-screened the Dock-reopen even after fix 1.

**Fix (`electron/main.js`):**
- New `registerIpcHandlers()` called once from `app.whenReady` after backend ready. Handlers null-guard `mainWindow`.
- `window-all-closed`: `killBackend()` + `app.quit()` only on non-darwin. macOS keeps app + backend alive between window closes.

**Repo public:** User made `vigneshanil1297/dj_trainer` public — silences the prior `releases.atom` 404 from updater. GitHub setting only, no code change.

**Status:** not released. Next `bash release.sh` → v1.0.3 ships cache-clear + dock-reopen fix together.

### Session — 2026-05-01: Pad mode MIDI behaviour corrections

**Files changed:** `frontend/src/hooks/useControllerState.js`, `frontend/src/components/DJ202Wireframe.jsx`

**Bug fixed — `deck_pad_mode_pattern` cycling wrong group:**
`applyMidiToDeckState` called `advancePadMode(…, 'sequencer_shift', false)` for Shift+TR-S. The `sequencer_shift` key was remapped to `'sequencer'` inside `advancePadMode`, but `isShiftPress = false` meant it cycled the **normal** group instead of the **shift** group. Fix: call `advancePadMode(…, 'sequencer', true)` directly and remove the `sequencer_shift` remap logic from `advancePadMode`.

**Label corrections — LOOP pad mode:**
| | Old | New |
|---|---|---|
| normal[0] | `Auto Loop 1-4 + Nudge 5-8` | `Loop 1-4 + Nudge L/R 5,8 + Timing 4,5` |
| normal[1] | `Manual Loop 5-8 only` | `Loop 1-4 + Manual Loop 5-8` |
| shift[0] | `Roll 1-4 + Nudge 5-8` | `Roll 1-4 + Nudge L/R 5,8 + Timing 4,5` |

Loop mode option b) (normal and shift) still has pads 1-4 doing loop/roll — only 5-8 switch to manual loop. Old label `"Manual Loop 5-8 only"` was wrong; it implied pads 1-4 were idle.
Param buttons change bar duration in option a) of both normal and shift. Pads 5 and 8 = nudge left/right; pads 4 and 5 = change nudge timing.

**Label correction — SAMPLER shift[0]:**
`'Slicer 1-8'` → `'Slicer (no loop) 1-8'` to distinguish from normal[1] `'Slicer Loop 1-8'`.

**Wireframe regex update (`DJ202Wireframe.jsx` line ~310):**
`/(Auto Loop|Manual Loop|Roll)/` → `/(Loop 1-4|Manual Loop|Roll)/` so the LOOP button lights up correctly with the new labels.

**Reset rule clarification (already implemented, now documented):**
`advancePadMode` returns `targetGroup[0]` whenever `current` is not in the target or other group — this means crossing to a different pad mode button (e.g. pressing HOT CUE after being in SEQ) always resets to the first normal sub-state, discarding any previous toggle position. This is correct behaviour per controller spec.

### Session — 2026-04-21 (continued): Controller Setup UX improvements

**Changes:**
- Added `DELETE /mappings/{control_name}` endpoint (`backend/main.py` + `database.py: delete_mapping()`)
- `ControllerSetup.jsx`: Remove button shown beside Remap for any mapped control; calls `DELETE /api/mappings/:id` then reloads mappings. Disabled during active mapping. Uses `secondary` color on hover.
- Mapping panel converted to React portal (`createPortal` into `document.body`) so it renders outside the `animate-slide-in` wrapper. **Root cause:** `animate-slide-in` applies `transform: translateY` which creates a stacking context that traps `fixed`-positioned children relative to the element instead of the viewport. Portal escapes this — panel now stays fixed at viewport top regardless of scroll position.
