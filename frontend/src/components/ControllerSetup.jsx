import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useWs } from '../hooks/useWebSocket'

const CONTROLS = [
  // ── Transport ──────────────────────────────────────────────────────────────
  { id: 'deck1_play',    label: 'Play / Pause — Deck 1',  group: 'Transport', icon: '▶', is_button: true },
  { id: 'deck1_cue_btn', label: 'Cue Button — Deck 1',    group: 'Transport', icon: '◁', is_button: true },
  { id: 'deck1_sync',    label: 'Sync — Deck 1',          group: 'Transport', icon: '⇄', is_button: true },
  { id: 'deck1_tap',     label: 'TAP / FX Mode — Deck 1', group: 'Transport', icon: '⏺', is_button: true },
  { id: 'deck2_play',    label: 'Play / Pause — Deck 2',  group: 'Transport', icon: '▶', is_button: true },
  { id: 'deck2_cue_btn', label: 'Cue Button — Deck 2',    group: 'Transport', icon: '◁', is_button: true },
  { id: 'deck2_sync',    label: 'Sync — Deck 2',          group: 'Transport', icon: '⇄', is_button: true },
  { id: 'deck2_tap',     label: 'TAP / FX Mode — Deck 2', group: 'Transport', icon: '⏺', is_button: true },

  // ── Mixer ──────────────────────────────────────────────────────────────────
  { id: 'crossfader',          label: 'Crossfader',              group: 'Mixer', icon: '↔' },
  { id: 'deck1_channel_fader', label: 'Channel Fader — Deck 1',  group: 'Mixer', icon: '↕' },
  { id: 'deck2_channel_fader', label: 'Channel Fader — Deck 2',  group: 'Mixer', icon: '↕' },

  // ── EQ ─────────────────────────────────────────────────────────────────────
  { id: 'deck1_eq_high', label: 'EQ High — Deck 1', group: 'EQ', icon: 'H' },
  { id: 'deck1_eq_mid',  label: 'EQ Mid — Deck 1',  group: 'EQ', icon: 'M' },
  { id: 'deck1_eq_low',  label: 'EQ Low — Deck 1',  group: 'EQ', icon: 'L' },
  { id: 'deck2_eq_high', label: 'EQ High — Deck 2', group: 'EQ', icon: 'H' },
  { id: 'deck2_eq_mid',  label: 'EQ Mid — Deck 2',  group: 'EQ', icon: 'M' },
  { id: 'deck2_eq_low',  label: 'EQ Low — Deck 2',  group: 'EQ', icon: 'L' },

  // ── Filter ─────────────────────────────────────────────────────────────────
  { id: 'deck1_filter', label: 'Filter — Deck 1', group: 'Filter', icon: '~' },
  { id: 'deck2_filter', label: 'Filter — Deck 2', group: 'Filter', icon: '~' },

  // ── Headphones ─────────────────────────────────────────────────────────────
  { id: 'deck1_headphone_cue', label: 'Headphone Cue — Deck 1 (CUE below EQ)', group: 'Headphones', icon: '🎧', is_button: true },
  { id: 'deck2_headphone_cue', label: 'Headphone Cue — Deck 2 (CUE below EQ)', group: 'Headphones', icon: '🎧', is_button: true },

  // ── Pitch Faders ───────────────────────────────────────────────────────────
  { id: 'deck1_pitch', label: 'Pitch Fader — Deck 1', group: 'Pitch', icon: '♩' },
  { id: 'deck2_pitch', label: 'Pitch Fader — Deck 2', group: 'Pitch', icon: '♩' },

  // ── Pad Mode Buttons ───────────────────────────────────────────────────────
  { id: 'deck1_pad_mode_hot_cue',    label: 'Pad Mode: HOT CUE — Deck 1',    group: 'Pad Modes', icon: 'H', is_button: true },
  { id: 'deck1_pad_mode_loop',       label: 'Pad Mode: LOOP — Deck 1',        group: 'Pad Modes', icon: 'L', is_button: true },
  { id: 'deck1_pad_mode_sequencer',  label: 'Pad Mode: TR-S / SEQ — Deck 1', group: 'Pad Modes', icon: 'S', is_button: true },
  { id: 'deck1_pad_mode_sampler',    label: 'Pad Mode: SAMPLER — Deck 1',     group: 'Pad Modes', icon: 'P', is_button: true },
  { id: 'deck2_pad_mode_hot_cue',    label: 'Pad Mode: HOT CUE — Deck 2',    group: 'Pad Modes', icon: 'H', is_button: true },
  { id: 'deck2_pad_mode_loop',       label: 'Pad Mode: LOOP — Deck 2',        group: 'Pad Modes', icon: 'L', is_button: true },
  { id: 'deck2_pad_mode_sequencer',  label: 'Pad Mode: TR-S / SEQ — Deck 2', group: 'Pad Modes', icon: 'S', is_button: true },
  { id: 'deck2_pad_mode_sampler',    label: 'Pad Mode: SAMPLER — Deck 2',     group: 'Pad Modes', icon: 'P', is_button: true },

  // ── Performance Pads — Hot Cues ────────────────────────────────────────────
  { id: 'deck1_hot_cue_1', label: 'Hot Cue 1 — Deck 1', group: 'Performance Pads', icon: '1', is_button: true },
  { id: 'deck1_hot_cue_2', label: 'Hot Cue 2 — Deck 1', group: 'Performance Pads', icon: '2', is_button: true },
  { id: 'deck1_hot_cue_3', label: 'Hot Cue 3 — Deck 1', group: 'Performance Pads', icon: '3', is_button: true },
  { id: 'deck1_hot_cue_4', label: 'Hot Cue 4 — Deck 1', group: 'Performance Pads', icon: '4', is_button: true },
  { id: 'deck1_hot_cue_5', label: 'Hot Cue 5 — Deck 1', group: 'Performance Pads', icon: '5', is_button: true },
  { id: 'deck1_hot_cue_6', label: 'Hot Cue 6 — Deck 1', group: 'Performance Pads', icon: '6', is_button: true },
  { id: 'deck1_hot_cue_7', label: 'Hot Cue 7 — Deck 1', group: 'Performance Pads', icon: '7', is_button: true },
  { id: 'deck1_hot_cue_8', label: 'Hot Cue 8 — Deck 1', group: 'Performance Pads', icon: '8', is_button: true },
  { id: 'deck2_hot_cue_1', label: 'Hot Cue 1 — Deck 2', group: 'Performance Pads', icon: '1', is_button: true },
  { id: 'deck2_hot_cue_2', label: 'Hot Cue 2 — Deck 2', group: 'Performance Pads', icon: '2', is_button: true },
  { id: 'deck2_hot_cue_3', label: 'Hot Cue 3 — Deck 2', group: 'Performance Pads', icon: '3', is_button: true },
  { id: 'deck2_hot_cue_4', label: 'Hot Cue 4 — Deck 2', group: 'Performance Pads', icon: '4', is_button: true },
  { id: 'deck2_hot_cue_5', label: 'Hot Cue 5 — Deck 2', group: 'Performance Pads', icon: '5', is_button: true },
  { id: 'deck2_hot_cue_6', label: 'Hot Cue 6 — Deck 2', group: 'Performance Pads', icon: '6', is_button: true },
  { id: 'deck2_hot_cue_7', label: 'Hot Cue 7 — Deck 2', group: 'Performance Pads', icon: '7', is_button: true },
  { id: 'deck2_hot_cue_8', label: 'Hot Cue 8 — Deck 2', group: 'Performance Pads', icon: '8', is_button: true },

  // ── Loop Pads (auto-loop sizes, active in LOOP mode) ───────────────────────
  { id: 'deck1_loop_pad_1', label: 'Loop Pad 1 (1/8 bar) — Deck 1', group: 'Loop Pads', icon: '1', is_button: true },
  { id: 'deck1_loop_pad_2', label: 'Loop Pad 2 (1/4 bar) — Deck 1', group: 'Loop Pads', icon: '2', is_button: true },
  { id: 'deck1_loop_pad_3', label: 'Loop Pad 3 (1/2 bar) — Deck 1', group: 'Loop Pads', icon: '3', is_button: true },
  { id: 'deck1_loop_pad_4', label: 'Loop Pad 4 (1 bar) — Deck 1',   group: 'Loop Pads', icon: '4', is_button: true },
  { id: 'deck1_loop_pad_5', label: 'Loop Pad 5 (2 bar) — Deck 1',   group: 'Loop Pads', icon: '5', is_button: true },
  { id: 'deck1_loop_pad_6', label: 'Loop Pad 6 (4 bar) — Deck 1',   group: 'Loop Pads', icon: '6', is_button: true },
  { id: 'deck1_loop_pad_7', label: 'Loop Pad 7 (8 bar) — Deck 1',   group: 'Loop Pads', icon: '7', is_button: true },
  { id: 'deck1_loop_pad_8', label: 'Loop Pad 8 (16 bar) — Deck 1',  group: 'Loop Pads', icon: '8', is_button: true },
  { id: 'deck2_loop_pad_1', label: 'Loop Pad 1 (1/8 bar) — Deck 2', group: 'Loop Pads', icon: '1', is_button: true },
  { id: 'deck2_loop_pad_2', label: 'Loop Pad 2 (1/4 bar) — Deck 2', group: 'Loop Pads', icon: '2', is_button: true },
  { id: 'deck2_loop_pad_3', label: 'Loop Pad 3 (1/2 bar) — Deck 2', group: 'Loop Pads', icon: '3', is_button: true },
  { id: 'deck2_loop_pad_4', label: 'Loop Pad 4 (1 bar) — Deck 2',   group: 'Loop Pads', icon: '4', is_button: true },
  { id: 'deck2_loop_pad_5', label: 'Loop Pad 5 (2 bar) — Deck 2',   group: 'Loop Pads', icon: '5', is_button: true },
  { id: 'deck2_loop_pad_6', label: 'Loop Pad 6 (4 bar) — Deck 2',   group: 'Loop Pads', icon: '6', is_button: true },
  { id: 'deck2_loop_pad_7', label: 'Loop Pad 7 (8 bar) — Deck 2',   group: 'Loop Pads', icon: '7', is_button: true },
  { id: 'deck2_loop_pad_8', label: 'Loop Pad 8 (16 bar) — Deck 2',  group: 'Loop Pads', icon: '8', is_button: true },

  // ── Manual Loop Buttons ────────────────────────────────────────────────────
  { id: 'deck1_loop_in',  label: 'Loop In — Deck 1',         group: 'Loops', icon: '[', is_button: true },
  { id: 'deck1_loop_out', label: 'Loop Out / Exit — Deck 1', group: 'Loops', icon: ']', is_button: true },
  { id: 'deck2_loop_in',  label: 'Loop In — Deck 2',         group: 'Loops', icon: '[', is_button: true },
  { id: 'deck2_loop_out', label: 'Loop Out / Exit — Deck 2', group: 'Loops', icon: ']', is_button: true },

  // ── Sampler Pads (active in SAMPLER mode) ──────────────────────────────────
  { id: 'deck1_sampler_1', label: 'Sampler Slot 1 — Deck 1', group: 'Sampler Pads', icon: '1', is_button: true },
  { id: 'deck1_sampler_2', label: 'Sampler Slot 2 — Deck 1', group: 'Sampler Pads', icon: '2', is_button: true },
  { id: 'deck1_sampler_3', label: 'Sampler Slot 3 — Deck 1', group: 'Sampler Pads', icon: '3', is_button: true },
  { id: 'deck1_sampler_4', label: 'Sampler Slot 4 — Deck 1', group: 'Sampler Pads', icon: '4', is_button: true },
  { id: 'deck1_sampler_5', label: 'Sampler Slot 5 — Deck 1', group: 'Sampler Pads', icon: '5', is_button: true },
  { id: 'deck1_sampler_6', label: 'Sampler Slot 6 — Deck 1', group: 'Sampler Pads', icon: '6', is_button: true },
  { id: 'deck1_sampler_7', label: 'Sampler Slot 7 — Deck 1', group: 'Sampler Pads', icon: '7', is_button: true },
  { id: 'deck1_sampler_8', label: 'Sampler Slot 8 — Deck 1', group: 'Sampler Pads', icon: '8', is_button: true },
  { id: 'deck2_sampler_1', label: 'Sampler Slot 1 — Deck 2', group: 'Sampler Pads', icon: '1', is_button: true },
  { id: 'deck2_sampler_2', label: 'Sampler Slot 2 — Deck 2', group: 'Sampler Pads', icon: '2', is_button: true },
  { id: 'deck2_sampler_3', label: 'Sampler Slot 3 — Deck 2', group: 'Sampler Pads', icon: '3', is_button: true },
  { id: 'deck2_sampler_4', label: 'Sampler Slot 4 — Deck 2', group: 'Sampler Pads', icon: '4', is_button: true },
  { id: 'deck2_sampler_5', label: 'Sampler Slot 5 — Deck 2', group: 'Sampler Pads', icon: '5', is_button: true },
  { id: 'deck2_sampler_6', label: 'Sampler Slot 6 — Deck 2', group: 'Sampler Pads', icon: '6', is_button: true },
  { id: 'deck2_sampler_7', label: 'Sampler Slot 7 — Deck 2', group: 'Sampler Pads', icon: '7', is_button: true },
  { id: 'deck2_sampler_8', label: 'Sampler Slot 8 — Deck 2', group: 'Sampler Pads', icon: '8', is_button: true },

  // ── Sequencer Pads (active in TR-S mode) ───────────────────────────────────
  { id: 'deck1_seq_1', label: 'Sequencer Step 1 — Deck 1', group: 'Sequencer Pads', icon: '1', is_button: true },
  { id: 'deck1_seq_2', label: 'Sequencer Step 2 — Deck 1', group: 'Sequencer Pads', icon: '2', is_button: true },
  { id: 'deck1_seq_3', label: 'Sequencer Step 3 — Deck 1', group: 'Sequencer Pads', icon: '3', is_button: true },
  { id: 'deck1_seq_4', label: 'Sequencer Step 4 — Deck 1', group: 'Sequencer Pads', icon: '4', is_button: true },
  { id: 'deck1_seq_5', label: 'Sequencer Step 5 — Deck 1', group: 'Sequencer Pads', icon: '5', is_button: true },
  { id: 'deck1_seq_6', label: 'Sequencer Step 6 — Deck 1', group: 'Sequencer Pads', icon: '6', is_button: true },
  { id: 'deck1_seq_7', label: 'Sequencer Step 7 — Deck 1', group: 'Sequencer Pads', icon: '7', is_button: true },
  { id: 'deck1_seq_8', label: 'Sequencer Step 8 — Deck 1', group: 'Sequencer Pads', icon: '8', is_button: true },
  { id: 'deck2_seq_1', label: 'Sequencer Step 1 — Deck 2', group: 'Sequencer Pads', icon: '1', is_button: true },
  { id: 'deck2_seq_2', label: 'Sequencer Step 2 — Deck 2', group: 'Sequencer Pads', icon: '2', is_button: true },
  { id: 'deck2_seq_3', label: 'Sequencer Step 3 — Deck 2', group: 'Sequencer Pads', icon: '3', is_button: true },
  { id: 'deck2_seq_4', label: 'Sequencer Step 4 — Deck 2', group: 'Sequencer Pads', icon: '4', is_button: true },
  { id: 'deck2_seq_5', label: 'Sequencer Step 5 — Deck 2', group: 'Sequencer Pads', icon: '5', is_button: true },
  { id: 'deck2_seq_6', label: 'Sequencer Step 6 — Deck 2', group: 'Sequencer Pads', icon: '6', is_button: true },
  { id: 'deck2_seq_7', label: 'Sequencer Step 7 — Deck 2', group: 'Sequencer Pads', icon: '7', is_button: true },
  { id: 'deck2_seq_8', label: 'Sequencer Step 8 — Deck 2', group: 'Sequencer Pads', icon: '8', is_button: true },

  // ── Parameters ─────────────────────────────────────────────────────────────
  { id: 'deck1_param_1', label: 'Param ◀ — Deck 1',  group: 'Parameters', icon: '◀', is_button: true },
  { id: 'deck1_param_2', label: 'Param ▶ — Deck 1',  group: 'Parameters', icon: '▶', is_button: true },
  { id: 'deck2_param_1', label: 'Param ◀ — Deck 2',  group: 'Parameters', icon: '◀', is_button: true },
  { id: 'deck2_param_2', label: 'Param ▶ — Deck 2',  group: 'Parameters', icon: '▶', is_button: true },

  // ── FX ─────────────────────────────────────────────────────────────────────
  { id: 'deck1_fx_1',   label: 'FX Button 1 — Deck 1',   group: 'FX', icon: 'F', is_button: true },
  { id: 'deck1_fx_2',   label: 'FX Button 2 — Deck 1',   group: 'FX', icon: 'F', is_button: true },
  { id: 'deck1_fx_3',   label: 'FX Button 3 — Deck 1',   group: 'FX', icon: 'F', is_button: true },
  { id: 'deck2_fx_1',   label: 'FX Button 1 — Deck 2',   group: 'FX', icon: 'F', is_button: true },
  { id: 'deck2_fx_2',   label: 'FX Button 2 — Deck 2',   group: 'FX', icon: 'F', is_button: true },
  { id: 'deck2_fx_3',   label: 'FX Button 3 — Deck 2',   group: 'FX', icon: 'F', is_button: true },
  { id: 'deck1_fx_knob', label: 'FX Beats Knob — Deck 1', group: 'FX', icon: 'B' },
  { id: 'deck2_fx_knob', label: 'FX Beats Knob — Deck 2', group: 'FX', icon: 'B' },

  // ── Jog Wheels ─────────────────────────────────────────────────────────────
  { id: 'deck1_jog', label: 'Jog Wheel — Deck 1', group: 'Jog Wheels', icon: '○' },
  { id: 'deck2_jog', label: 'Jog Wheel — Deck 2', group: 'Jog Wheels', icon: '○' },

  // ── Modifiers ──────────────────────────────────────────────────────────────
  { id: 'deck1_shift',  label: 'Shift Button — Deck 1', group: 'Modifiers', icon: '⇧', is_button: true },
  { id: 'deck2_shift',  label: 'Shift Button — Deck 2', group: 'Modifiers', icon: '⇧', is_button: true },
  { id: 'deck3_select', label: 'Deck 3 Select Button',  group: 'Modifiers', icon: '3', is_button: true },
  { id: 'deck4_select', label: 'Deck 4 Select Button',  group: 'Modifiers', icon: '4', is_button: true },

  // ── Shift Actions (Shift + button = different MIDI note) ───────────────────
  { id: 'deck1_sync_off',        label: 'Shift + Sync (Sync Off) — Deck 1',         group: 'Shift Actions', icon: '✕', is_button: true },
  { id: 'deck2_sync_off',        label: 'Shift + Sync (Sync Off) — Deck 2',         group: 'Shift Actions', icon: '✕', is_button: true },
  { id: 'deck1_pad_mode_pattern', label: 'Shift + TR-S (Pattern Mode) — Deck 1',    group: 'Shift Actions', icon: 'P', is_button: true },
  { id: 'deck2_pad_mode_pattern', label: 'Shift + TR-S (Pattern Mode) — Deck 2',    group: 'Shift Actions', icon: 'P', is_button: true },
  { id: 'deck1_shift_cue',       label: 'Shift + Cue (Prev Cue / Return) — Deck 1', group: 'Shift Actions', icon: '◁', is_button: true },
  { id: 'deck2_shift_cue',       label: 'Shift + Cue (Prev Cue / Return) — Deck 2', group: 'Shift Actions', icon: '◁', is_button: true },
  { id: 'deck1_shift_play',      label: 'Shift + Play (Stutter) — Deck 1',          group: 'Shift Actions', icon: '▶', is_button: true },
  { id: 'deck2_shift_play',      label: 'Shift + Play (Stutter) — Deck 2',          group: 'Shift Actions', icon: '▶', is_button: true },
]

const GROUPS = [
  'Transport',
  'Mixer', 'EQ', 'Filter', 'Headphones', 'Pitch',
  'Pad Modes', 'Performance Pads', 'Loop Pads', 'Loops', 'Sampler Pads', 'Sequencer Pads',
  'Parameters', 'FX', 'Jog Wheels',
  'Modifiers', 'Shift Actions',
]

export default function ControllerSetup() {
  const { send, on, deviceConnected, deviceName } = useWs()
  const [mappings, setMappings] = useState({})
  const [mappingControl, setMappingControl] = useState(null)
  const [collecting, setCollecting] = useState(false)
  const [collectPct, setCollectPct] = useState(0)
  const [lastDetected, setLastDetected] = useState(null)

  const loadMappings = () => {
    fetch('/api/mappings')
      .then((r) => r.json())
      .then(setMappings)
      .catch(() => {})
  }

  useEffect(() => {
    loadMappings()
  }, [])

  // Leaving the page mid-mapping must disarm the backend, or it keeps capturing MIDI.
  useEffect(() => () => send({ type: 'cancel_mapping' }), [send])

  const loadPreset = (overwrite) => {
    fetch('/api/mappings/preset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ overwrite }),
    })
      .then(() => loadMappings())
      .catch(() => {})
  }

  useEffect(() => {
    return on('mapping_collecting', (d) => {
      setCollecting(true)
      setCollectPct(Math.min(100, (d.elapsed / d.window) * 100))
    })
  }, [on])

  useEffect(() => {
    return on('mapping_detected', (d) => {
      setLastDetected(d)
      setCollecting(false)
      setCollectPct(100)
    })
  }, [on])

  useEffect(() => {
    return on('mapping_mode', (d) => {
      if (!d.control_name) {
        setMappingControl(null)
        setCollecting(false)
        setCollectPct(0)
        loadMappings()
      }
    })
  }, [on])

  const startMapping = (controlId) => {
    setMappingControl(controlId)
    setCollecting(false)
    setCollectPct(0)
    setLastDetected(null)
    send({ type: 'start_mapping', control_name: controlId })
  }

  const cancelMapping = () => {
    send({ type: 'cancel_mapping' })
    setMappingControl(null)
    setCollecting(false)
    setCollectPct(0)
  }

  const removeMapping = (controlId) => {
    fetch(`/api/mappings/${encodeURIComponent(controlId)}`, { method: 'DELETE' })
      .then(() => loadMappings())
      .catch(() => {})
  }

  const mappedCount = CONTROLS.filter((c) => mappings[c.id]).length
  const activeControl = CONTROLS.find((c) => c.id === mappingControl)

  const mappingPanel = mappingControl && createPortal(
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-full max-w-xl px-4">
      <div className="card border-primary/50 animate-pulse-glow space-y-4 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary animate-pulse">●</div>
          <div>
            <p className="font-semibold text-ink">Mapping mode active</p>
            <p className="text-muted text-sm">
              Control: <span className="text-primary">{activeControl?.label}</span>
            </p>
          </div>
        </div>

        {collecting ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-warning font-medium">
                {activeControl?.is_button ? 'Press and release the button repeatedly…' : 'Analysing signal… keep moving it'}
              </span>
              <span className="text-muted font-mono">{Math.round(collectPct)}%</span>
            </div>
            <div className="h-2 bg-border rounded-full overflow-hidden">
              <div
                className="h-2 bg-warning rounded-full transition-all duration-200"
                style={{ width: `${collectPct}%` }}
              />
            </div>
          </div>
        ) : collectPct === 100 && lastDetected ? (
          <div className="flex items-center gap-3 bg-surface rounded-xl p-3">
            <span className="text-success text-xl">✓</span>
            <p className="text-success font-medium text-sm">
              Mapped to Ch{lastDetected.channel} {lastDetected.message_type === 'control_change' ? 'CC' : 'Note'}#{lastDetected.number}
            </p>
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <p className="text-muted text-sm">
              {activeControl?.is_button
                ? 'Press the button a few times to register it…'
                : 'Move the control slowly from one extreme to the other…'}
            </p>
            <button className="btn-secondary text-sm" onClick={cancelMapping}>
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  )

  return (
    <>
    {mappingPanel}
    <div className="max-w-3xl mx-auto space-y-8 animate-slide-in">
      <div>
        <h1 className="text-2xl font-bold text-ink">Controller Setup</h1>
        <p className="text-muted mt-1">
          Map each control so the app can track your technique.
          You only need to do this once — or re-map any control individually here.
        </p>
      </div>

      {/* Status */}
      <div className="card flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`w-3 h-3 rounded-full ${deviceConnected ? 'bg-success animate-pulse' : 'bg-muted'}`} />
          <span className="font-medium text-ink">
            {deviceConnected ? deviceName || 'Controller connected' : 'No controller detected'}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted">{mappedCount}/{CONTROLS.length} mapped</span>
          <button className="btn-secondary text-xs" onClick={() => loadPreset(false)}
                  title="Fill unmapped controls from the built-in DJ-202 profile">
            Fill from DJ-202 defaults
          </button>
          <button className="btn-secondary text-xs"
                  onClick={() => window.confirm('Replace your mappings for preset controls with the DJ-202 defaults?') && loadPreset(true)}
                  title="Replace every preset control with the built-in DJ-202 profile">
            Reset to defaults
          </button>
        </div>
      </div>

      {!deviceConnected && (
        <div className="card border-warning/30 text-center py-6">
          <p className="text-warning font-medium">Connect your Roland DJ-202 via USB first</p>
          <p className="text-muted text-sm mt-1">The app auto-detects it. Plug in and wait a moment.</p>
        </div>
      )}

      {/* Control list by group */}
      {GROUPS.map((group) => (
        <div key={group}>
          <h2 className="text-sm font-semibold text-muted uppercase tracking-widest mb-3">{group}</h2>
          <div className="space-y-2">
            {CONTROLS.filter((c) => c.group === group).map((control) => {
              const m = mappings[control.id]
              const isActive = mappingControl === control.id
              return (
                <div
                  key={control.id}
                  className={`card flex items-center gap-4 transition-all ${
                    isActive ? 'border-primary/50' : m ? 'border-success/20' : ''
                  }`}
                >
                  <div className="w-8 h-8 rounded-lg bg-surface flex items-center justify-center text-sm font-bold text-muted shrink-0">
                    {control.icon}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-ink">{control.label}</p>
                    {m ? (
                      <p className="text-xs text-success font-mono">
                        Ch{m.midi_channel} · {m.midi_type === 'control_change' ? 'CC' : 'Note'}#{m.midi_number}
                      </p>
                    ) : (
                      <p className="text-xs text-muted">Not mapped</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {m && (
                      <button
                        className="text-sm px-3 py-1.5 rounded-lg border border-border text-muted hover:border-secondary/40 hover:text-secondary transition-colors"
                        onClick={() => removeMapping(control.id)}
                        disabled={!!mappingControl}
                        title="Remove mapping"
                      >
                        Remove
                      </button>
                    )}
                    <button
                      className={`text-sm px-4 py-1.5 rounded-lg border transition-colors ${
                        m
                          ? 'border-border text-muted hover:border-primary/40 hover:text-primary'
                          : 'border-primary/40 text-primary hover:bg-primary/10'
                      }`}
                      onClick={() => startMapping(control.id)}
                      disabled={!!mappingControl && !isActive}
                    >
                      {m ? 'Remap' : 'Map'}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ))}

      {mappedCount === CONTROLS.length && (
        <div className="card border-success/30 text-center py-6 glow-success">
          <p className="text-success text-lg font-bold">All controls mapped!</p>
          <p className="text-muted text-sm mt-1">The app can now score all techniques accurately.</p>
        </div>
      )}
    </div>
    </>
  )
}
