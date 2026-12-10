import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useWs } from '../hooks/useWebSocket'
import { Module, Led, Meter } from './ui'
import { Icon, controlIcon } from './icons'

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
  { id: 'deck1_headphone_cue', label: 'Headphone Cue — Deck 1 (CUE below EQ)', group: 'Headphones', icon: 'HP', is_button: true },
  { id: 'deck2_headphone_cue', label: 'Headphone Cue — Deck 2 (CUE below EQ)', group: 'Headphones', icon: 'HP', is_button: true },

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

// Tabs bundle related groups so the page fits on screen.
const TABS = [
  { id: 'transport', label: 'Transport', icon: 'play', groups: ['Transport'] },
  { id: 'mixer', label: 'Mixer', icon: 'fader', groups: ['Mixer', 'EQ', 'Filter', 'Headphones', 'Pitch'] },
  { id: 'pads', label: 'Pads', icon: 'padMode', groups: ['Pad Modes', 'Performance Pads', 'Loop Pads', 'Loops', 'Sampler Pads', 'Sequencer Pads'] },
  { id: 'fx', label: 'FX', icon: 'fx', groups: ['FX', 'Parameters'] },
  { id: 'jog', label: 'Jog & shift', icon: 'jog', groups: ['Jog Wheels', 'Modifiers', 'Shift Actions'] },
]

const deckNum = (id) => { const m = id.match(/^deck([12])_/); return m ? Number(m[1]) : null }
const splitLabel = (label) => {
  const [name, rest] = label.split(' — ')
  const note = rest?.match(/\((.*)\)/)?.[1]
  return { name, note }
}

function Segmented({ value, onChange, options }) {
  return (
    <div className="inline-flex p-1 rounded-lg bg-chassis border border-line" role="tablist">
      {options.map(([v, l]) => (
        <button key={v} role="tab" aria-selected={value === v} onClick={() => onChange(v)}
                className={`h-8 px-3.5 rounded-md text-sm font-medium transition-colors ${value === v ? 'bg-fg text-chassis' : 'text-dim hover:text-fg'}`}>
          {l}
        </button>
      ))}
    </div>
  )
}

export default function ControllerSetup() {
  const { send, on, deviceConnected, deviceName } = useWs()
  const [mappings, setMappings] = useState({})
  const [mappingControl, setMappingControl] = useState(null)
  const [collecting, setCollecting] = useState(false)
  const [collectPct, setCollectPct] = useState(0)
  const [lastDetected, setLastDetected] = useState(null)
  const [tab, setTab] = useState('transport')
  const [deck, setDeck] = useState(1)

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

  useEffect(() => on('mapping_collecting', (d) => {
    setCollecting(true)
    setCollectPct(Math.min(100, (d.elapsed / d.window) * 100))
  }), [on])

  useEffect(() => on('mapping_detected', (d) => {
    setLastDetected(d)
    setCollecting(false)
    setCollectPct(100)
  }), [on])

  useEffect(() => on('mapping_mode', (d) => {
    if (!d.control_name) {
      setMappingControl(null)
      setCollecting(false)
      setCollectPct(0)
      loadMappings()
    }
  }), [on])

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

  const [confirmReset, setConfirmReset] = useState(false)
  useEffect(() => {
    if (!confirmReset) return
    const t = setTimeout(() => setConfirmReset(false), 4000)
    return () => clearTimeout(t)
  }, [confirmReset])

  const inDeck = (c) => deckNum(c.id) == null || deckNum(c.id) === deck
  const tabStats = (t) => {
    const items = CONTROLS.filter((c) => t.groups.includes(c.group) && inDeck(c))
    return [items.filter((c) => mappings[c.id]).length, items.length]
  }
  const current = TABS.find((t) => t.id === tab)

  const mappingPanel = mappingControl && createPortal(
    <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 w-full max-w-xl px-4" role="status">
      <div className="rounded-xl bg-panel2 ring-1 ring-focus p-5 shadow-2xl shadow-black/60">
        <div className="flex items-center gap-4">
          <Icon name={controlIcon(mappingControl)} size={36} strokeWidth={1.2} className="text-focus shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="label text-focus flex items-center gap-2"><Led on pulse color="focus" />Mapping</p>
            <p className="font-semibold truncate mt-0.5">{activeControl?.label}</p>
          </div>
          {!collecting && collectPct < 100 && (
            <button className="key-outline key-sm" onClick={cancelMapping}>Cancel</button>
          )}
        </div>
        <div className="mt-4">
          {collecting ? (
            <>
              <div className="flex justify-between label mb-2">
                <span>{activeControl?.is_button ? 'Keep pressing…' : 'Listening — keep moving it'}</span>
                <span className="num">{Math.round(collectPct)}%</span>
              </div>
              <Meter pct={collectPct} color="bg-focus" />
            </>
          ) : collectPct === 100 && lastDetected ? (
            <p className="font-mono text-sm text-ok">
              ✓ Mapped — Ch{lastDetected.channel} · {lastDetected.message_type === 'control_change' ? 'CC' : 'Note'} {lastDetected.number}
            </p>
          ) : (
            <p className="body text-sm">
              {activeControl?.is_button ? 'Press the button a few times.' : 'Move the control slowly from one end to the other.'}
            </p>
          )}
        </div>
      </div>
    </div>,
    document.body
  )

  return (
    <>
    {mappingPanel}
    <div className="flex flex-col gap-3 animate-slide-in">
      <Module tag="Controller setup">
        <div className="flex flex-wrap items-end gap-x-10 gap-y-4">
          <div className="mr-auto">
            <h1 className="h-display">Mappings</h1>
            <p className="body mt-2 max-w-xl text-sm">
              The DJ-202 defaults cover most controls. Map or edit any control here.
            </p>
          </div>
          <div className="min-w-[200px]">
            <div className="flex items-center gap-2 label">
              <Led on={deviceConnected} pulse />
              <span className="truncate">{deviceConnected ? deviceName || 'Controller connected' : 'No controller'}</span>
            </div>
            <div className="readout text-5xl mt-2">{mappedCount}<span className="text-dim text-2xl">/{CONTROLS.length}</span></div>
            <Meter pct={(mappedCount / CONTROLS.length) * 100} className="mt-2" color={mappedCount === CONTROLS.length ? 'bg-ok' : 'bg-fg'} />
          </div>
          <div className="flex flex-col gap-2">
            <button className="key-outline key-sm" onClick={() => loadPreset(false)} title="Fill unmapped controls from the built-in DJ-202 profile">
              Fill from defaults
            </button>
            <button
              className={`key-sm ${confirmReset ? 'key bg-bad text-chassis' : 'key-ghost'}`}
              onClick={() => (confirmReset ? (loadPreset(true), setConfirmReset(false)) : setConfirmReset(true))}
              title="Replace every preset control with the built-in DJ-202 profile"
            >
              {confirmReset ? 'Click again to replace' : 'Reset to defaults'}
            </button>
          </div>
        </div>
      </Module>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-1" role="tablist" aria-label="Control groups">
          {TABS.map((t) => {
            const [m, n] = tabStats(t)
            const on = tab === t.id
            return (
              <button key={t.id} role="tab" aria-selected={on} onClick={() => setTab(t.id)}
                      className={`h-11 pl-3 pr-4 rounded-lg flex items-center gap-2.5 text-sm font-medium transition-colors border ${
                        on ? 'bg-panel2 border-line2 text-fg' : 'border-transparent text-dim hover:text-fg hover:bg-panel'}`}>
                <Icon name={t.icon} size={20} />
                {t.label}
                <span className={`num text-micro ${m === n ? 'text-ok' : 'text-dim'}`}>{m}/{n}</span>
              </button>
            )
          })}
        </div>
        <div className="ml-auto">
          <Segmented value={deck} onChange={setDeck} options={[[1, 'Deck 1'], [2, 'Deck 2']]} />
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {current.groups.map((group) => {
          const items = CONTROLS.filter((c) => c.group === group && inDeck(c))
          if (!items.length) return null
          const groupMapped = items.filter((c) => mappings[c.id]).length
          return (
            <Module key={group} tag={group} right={`${groupMapped}/${items.length}`}>
              <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                {items.map((control) => {
                  const m = mappings[control.id]
                  const isActive = mappingControl === control.id
                  const { name, note } = splitLabel(control.label)
                  return (
                    <li key={control.id}
                        className={`group min-w-0 flex items-center gap-3.5 rounded-lg px-3.5 py-3 bg-panel2 ${isActive ? 'ring-1 ring-focus' : ''}`}>
                      <Icon name={controlIcon(control.id)} size={32} strokeWidth={1.25} className={`shrink-0 ${m ? 'text-fg' : 'text-faint'}`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate" title={control.label}>{name}</p>
                        <p className="font-mono text-micro truncate mt-0.5">
                          {m ? (
                            <span className="text-ok">CH{m.midi_channel} · {m.midi_type === 'control_change' ? 'CC' : 'NOTE'} {m.midi_number}</span>
                          ) : (
                            <span className="text-dim">Not mapped{note ? ` · ${note}` : ''}</span>
                          )}
                        </p>
                      </div>
                      {m ? (
                        <div className="flex shrink-0 -mr-1.5">
                          <button className="key-icon w-8 h-8" onClick={() => startMapping(control.id)} disabled={!!mappingControl && !isActive}
                                  aria-label={`Edit mapping for ${control.label}`} title="Remap">
                            <Icon name="pencil" size={16} />
                          </button>
                          <button className="key-icon w-8 h-8 hover:text-bad" onClick={() => removeMapping(control.id)} disabled={!!mappingControl}
                                  aria-label={`Remove mapping for ${control.label}`} title="Remove mapping">
                            <Icon name="close" size={15} />
                          </button>
                        </div>
                      ) : (
                        <button className="key-accent key-sm shrink-0" onClick={() => startMapping(control.id)} disabled={!!mappingControl && !isActive}>
                          Map
                        </button>
                      )}
                    </li>
                  )
                })}
              </ul>
            </Module>
          )
        })}
      </div>
    </div>
    </>
  )
}
