import { useEffect, useRef, useState } from 'react'
import { useWs } from './useWebSocket'

// Pad-mode sub-states. Each mode button cycles within its current group on press.
// Pressing without shift while in shift group → jump to normal[0].
// Pressing without shift while in a DIFFERENT button's group → jump to normal[0] (reset).
export const PAD_MODES = {
  hot_cue: {
    normal: ['Hot Cues 1-8', 'Pitch 1-8'],
    shift:  ['Cue Loop 1-8', 'Hot Cues 1-4 + Manual Loop 5-8'],
  },
  loop: {
    normal: ['Loop 1-4 + Nudge L/R 5,8 + Timing 4,5', 'Loop 1-4 + Manual Loop 5-8'],
    shift:  ['Roll 1-4 + Nudge L/R 5,8 + Timing 4,5', 'Roll 1-4 + Manual Loop 5-8'],
  },
  sequencer: {
    normal: ['Sequencer — Toggle Hits', 'Sequencer — Instrument Record'],
    shift:  ['Sequencer — Pattern Select', 'Sequencer — Instrument Play'],
  },
  sampler: {
    normal: ['Sampler 1-8', 'Slicer Loop 1-8'],
    shift:  ['Slicer (no loop) 1-8', 'Sampler 1-4 + Manual Loop 5-8'],
  },
}

export function advancePadMode(current, buttonKey, isShiftPress) {
  const modes = PAD_MODES[buttonKey]
  if (!modes) return current
  const targetGroup = isShiftPress ? modes.shift : modes.normal
  const otherGroup = isShiftPress ? modes.normal : modes.shift
  // Cross-group or cross-button: always land at targetGroup[0]
  if (otherGroup.includes(current)) return targetGroup[0]
  if (targetGroup.includes(current)) {
    return targetGroup[(targetGroup.indexOf(current) + 1) % targetGroup.length]
  }
  return targetGroup[0]
}

export const DECK_HANDLED = new Set([
  'deck1_shift', 'deck2_shift',
  'deck1_sync', 'deck2_sync', 'deck1_sync_off', 'deck2_sync_off',
  'deck1_play', 'deck2_play',
  'deck1_cue_btn', 'deck2_cue_btn', 'deck1_shift_cue', 'deck2_shift_cue',
  'deck1_pad_mode_hot_cue', 'deck2_pad_mode_hot_cue',
  'deck1_pad_mode_loop', 'deck2_pad_mode_loop',
  'deck1_pad_mode_sequencer', 'deck2_pad_mode_sequencer',
  'deck1_pad_mode_pattern', 'deck2_pad_mode_pattern',
  'deck1_pad_mode_sampler', 'deck2_pad_mode_sampler',
  'deck3_select', 'deck4_select',
  'deck1_headphone_cue', 'deck2_headphone_cue',
  'deck1_fx_1', 'deck1_fx_2', 'deck1_fx_3',
  'deck2_fx_1', 'deck2_fx_2', 'deck2_fx_3',
])

export const mkDeck = (activeDeck) => ({
  activeDeck,
  shift: false,
  playing: false,
  sync: false,
  cue: null,
  padMode: null,
  channelCue: false,
  fx: [false, false, false],
})

function applyMidiToDeckState(prev, cn, value) {
  const isPress = value > 0
  const next = {
    d1: { ...prev.d1, fx: [...prev.d1.fx] },
    d2: { ...prev.d2, fx: [...prev.d2.fx] },
  }
  if (cn === 'deck1_shift') { next.d1.shift = isPress; return next }
  if (cn === 'deck2_shift') { next.d2.shift = isPress; return next }
  if (!isPress) return prev

  for (const [dk, num] of [['d1', '1'], ['d2', '2']]) {
    const sh = next[dk].shift
    if      (cn === `deck${num}_sync`)               next[dk].sync = true
    else if (cn === `deck${num}_sync_off`)            next[dk].sync = false
    else if (cn === `deck${num}_play`)                next[dk].playing = !next[dk].playing
    else if (cn === `deck${num}_cue_btn`)             next[dk].cue = 'set'
    else if (cn === `deck${num}_shift_cue`)           next[dk].cue = 'at_beginning'
    else if (cn === `deck${num}_pad_mode_hot_cue`)    next[dk].padMode = advancePadMode(next[dk].padMode, 'hot_cue', sh)
    else if (cn === `deck${num}_pad_mode_loop`)       next[dk].padMode = advancePadMode(next[dk].padMode, 'loop', sh)
    else if (cn === `deck${num}_pad_mode_sequencer`)  next[dk].padMode = advancePadMode(next[dk].padMode, 'sequencer', false)
    else if (cn === `deck${num}_pad_mode_pattern`)    next[dk].padMode = advancePadMode(next[dk].padMode, 'sequencer', true)
    else if (cn === `deck${num}_pad_mode_sampler`)    next[dk].padMode = advancePadMode(next[dk].padMode, 'sampler', sh)
    else if (cn === `deck${num}_fx_1`)                next[dk].fx[0] = !prev[dk].fx[0]
    else if (cn === `deck${num}_fx_2`)                next[dk].fx[1] = !prev[dk].fx[1]
    else if (cn === `deck${num}_fx_3`)                next[dk].fx[2] = !prev[dk].fx[2]
    else if (cn === `deck${num}_headphone_cue`)       next[dk].channelCue = !next[dk].channelCue
  }

  if (cn === 'deck3_select') next.d1.activeDeck = next.d1.activeDeck === 1 ? 3 : 1
  if (cn === 'deck4_select') next.d2.activeDeck = next.d2.activeDeck === 2 ? 4 : 2

  return next
}

// Single subscription, broadcast-derived state for all consumers.
// valuesByName  — last value per named control (CC + note_on velocity)
// valuesByLabel — full map keyed by control_name OR `Ch·CC#` fallback (for monitor display of unmapped)
// deckState     — pad-mode/sync/play/cue/fx state per deck
// buttonState   — toggle indicator for non-deck note_on buttons
// pulses        — Date.now() per control_name on most recent event (for glow effect)
// onEvent       — register a raw midi_event callback (forwarded from ws)
export function useControllerState({ paused = false } = {}) {
  const { on, send } = useWs()
  const [valuesByName, setValuesByName] = useState({})
  const [valuesByLabel, setValuesByLabel] = useState({})
  const [deckState, setDeckState] = useState({ d1: mkDeck(1), d2: mkDeck(2) })
  const [buttonState, setButtonState] = useState({})
  const [pulses, setPulses] = useState({})
  const pausedRef = useRef(paused)

  useEffect(() => { pausedRef.current = paused }, [paused])

  // Seed current positions from the backend so faders/knobs draw where they are
  // now, not at zero, when a view mounts mid-session (overlay, monitor). Live
  // events received since mount win over the snapshot.
  useEffect(() => {
    const off = on('control_state', ({ values = {}, toggles = {} }) => {
      setValuesByName((s) => ({ ...values, ...s }))
      setButtonState((s) => {
        const seeded = Object.fromEntries(
          Object.entries(toggles)
            .filter(([name]) => !DECK_HANDLED.has(name))
            .map(([name, isOn]) => [name, { on: isOn, lastPress: 0, count: 0 }]),
        )
        return { ...seeded, ...s }
      })
    })
    send({ type: 'get_control_state' })
    return off
  }, [on, send])

  useEffect(() => {
    return on('midi_event', (d) => {
      if (pausedRef.current) return

      const cn = d.control_name
      const label = cn || `Ch${d.channel}·${
        d.message_type === 'control_change' ? 'CC'
        : d.message_type === 'note_on' ? 'NoteOn'
        : 'NoteOff'
      }${d.number}`
      const ts = Date.now()

      if (d.message_type === 'control_change') {
        setValuesByLabel((s) => ({ ...s, [label]: { value: d.value, channel: d.channel, number: d.number, ts } }))
        if (cn) {
          setValuesByName((s) => ({ ...s, [cn]: d.value }))
          setPulses((s) => ({ ...s, [cn]: ts }))
        }
        return
      }

      if (cn && DECK_HANDLED.has(cn)) {
        setDeckState((prev) => applyMidiToDeckState(prev, cn, d.value))
        if (d.value > 0) setPulses((s) => ({ ...s, [cn]: ts }))
        return
      }

      if (d.message_type === 'note_on' && d.value > 0) {
        setButtonState((s) => ({
          ...s,
          [label]: { on: !s[label]?.on, lastPress: ts, count: (s[label]?.count || 0) + 1 },
        }))
        if (cn) {
          setValuesByName((s) => ({ ...s, [cn]: d.value }))
          setPulses((s) => ({ ...s, [cn]: ts }))
        }
      }
    })
  }, [on])

  return { valuesByName, valuesByLabel, deckState, buttonState, pulses }
}
