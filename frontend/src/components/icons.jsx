// Line icon set — 24×24 grid, 1.5 stroke, currentColor. One set covers controller
// controls (Setup, MIDI) and lessons (skill tree, lesson pages).

const P = {
  // ── Controls ───────────────────────────────────────────────────────────────
  play: <path d="M8 5.5v13l10.5-6.5z" />,
  cue: <><path d="M6 5v14" /><path d="M18 5.5v13L9 12z" /></>,
  sync: <><path d="M4.5 10.5A7.5 7.5 0 0 1 18 6.5" /><path d="M18.5 3v3.8h-3.8" /><path d="M19.5 13.5A7.5 7.5 0 0 1 6 17.5" /><path d="M5.5 21v-3.8h3.8" /></>,
  syncOff: <><path d="M4.5 10.5A7.5 7.5 0 0 1 18 6.5" /><path d="M18.5 3v3.8h-3.8" /><path d="M19.5 13.5A7.5 7.5 0 0 1 6 17.5" /><path d="M5.5 21v-3.8h3.8" /><path d="M4 4l16 16" /></>,
  tap: <><circle cx="12" cy="12" r="2.5" /><circle cx="12" cy="12" r="6" strokeDasharray="2 2.7" /><circle cx="12" cy="12" r="9.5" opacity=".45" /></>,
  crossfader: <><path d="M3 12h18" /><path d="M3 9v6M21 9v6" /><rect x="9.5" y="7.5" width="5" height="9" rx="1" /></>,
  fader: <><path d="M12 3v18" /><path d="M9 3h6M9 21h6" /><rect x="7.5" y="9.5" width="9" height="5" rx="1" /></>,
  pitch: <><path d="M14 3v18" /><rect x="10" y="12" width="8" height="4" rx="1" /><path d="M4 6h4M6 4v4M4 18h4" /></>,
  knob: <><path d="M5.6 17.6a8.5 8.5 0 1 1 12.8 0" /><circle cx="12" cy="12" r="5" /><path d="M12 12l2.6-3.4" /></>,
  eqHigh: <><path d="M2.5 12q1.2-4.5 2.4 0t2.4 0t2.4 0t2.4 0t2.4 0t2.4 0t2.4 0t2.4 0" /><path d="M2.5 19h19" opacity=".4" /></>,
  eqMid: <><path d="M2 12q2.5-6.5 5 0t5 0t5 0t5 0" /><path d="M2 19h20" opacity=".4" /></>,
  eqLow: <><path d="M2 12q5-9 10 0t10 0" /><path d="M2 19h20" opacity=".4" /></>,
  filter: <><path d="M3 7.5h8.5c3 0 4 2.5 5.3 6.5S19.5 20 21 20" /><path d="M3 20h4" opacity=".4" /></>,
  headphones: <><path d="M4 15v-3a8 8 0 0 1 16 0v3" /><rect x="3" y="14" width="4" height="6.5" rx="1.5" /><rect x="17" y="14" width="4" height="6.5" rx="1.5" /></>,
  padMode: <><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" fill="currentColor" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></>,
  hotCue: <path d="M7 3.5h10v17l-5-4-5 4z" />,
  loop: <><path d="M20 12a8 8 0 1 1-2.3-5.7" /><path d="M20 3.5v4.2h-4.2" /></>,
  loopIn: <><path d="M10 4H6v16h4" /><path d="M13 12h7" /><path d="M16.5 8.5 20 12l-3.5 3.5" /></>,
  loopOut: <><path d="M14 4h4v16h-4" /><path d="M4 12h7" /><path d="M7.5 8.5 11 12l-3.5 3.5" /></>,
  sampler: <path d="M4 10v4M7 7v10M10 9v6M13 4v16M16 8v8M19 10.5v3" />,
  sequencer: <><rect x="2.5" y="9" width="4" height="6" rx="1" fill="currentColor" /><rect x="7.5" y="9" width="4" height="6" rx="1" /><rect x="12.5" y="9" width="4" height="6" rx="1" fill="currentColor" /><rect x="17.5" y="9" width="4" height="6" rx="1" /></>,
  pattern: <><circle cx="6" cy="6" r="1.3" fill="currentColor" /><circle cx="12" cy="6" r="1.3" /><circle cx="18" cy="6" r="1.3" fill="currentColor" /><circle cx="6" cy="12" r="1.3" /><circle cx="12" cy="12" r="1.3" fill="currentColor" /><circle cx="18" cy="12" r="1.3" /><circle cx="6" cy="18" r="1.3" fill="currentColor" /><circle cx="12" cy="18" r="1.3" /><circle cx="18" cy="18" r="1.3" fill="currentColor" /></>,
  paramL: <path d="M14.5 5.5 8 12l6.5 6.5" />,
  paramR: <path d="M9.5 5.5 16 12l-6.5 6.5" />,
  fx: <path d="M12 3v4.5M12 16.5V21M3 12h4.5M16.5 12H21M5.6 5.6l3 3M15.4 15.4l3 3M18.4 5.6l-3 3M8.6 15.4l-3 3" />,
  fxKnob: <><circle cx="12" cy="13" r="5" /><path d="M12 13V9.5" /><circle cx="4.5" cy="13" r=".9" fill="currentColor" /><circle cx="6.7" cy="7.2" r=".9" fill="currentColor" /><circle cx="12" cy="4.6" r=".9" fill="currentColor" /><circle cx="17.3" cy="7.2" r=".9" fill="currentColor" /><circle cx="19.5" cy="13" r=".9" fill="currentColor" /></>,
  jog: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.2" fill="currentColor" /><path d="M12 3v3" /></>,
  shift: <path d="M12 4 4 12.5h4.5V20h7v-7.5H20z" />,
  deckSelect: <><path d="M12 4 3 8.5l9 4.5 9-4.5z" /><path d="M3 12.5 12 17l9-4.5" /><path d="M3 16.5 12 21l9-4.5" /></>,
  pencil: <><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="M13.5 6.5l4 4" /></>,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  lock: <><rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></>,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  bolt: <path d="M13 3 5 13.5h6L10 21l8-10.5h-6z" />,

  // ── Lessons ────────────────────────────────────────────────────────────────
  controller: <><rect x="2.5" y="6" width="19" height="12" rx="2" /><circle cx="7" cy="12" r="3" /><circle cx="17" cy="12" r="3" /><path d="M11 9v6M13 9v6" /></>,
  eqBands: <><path d="M6 4v16M12 4v16M18 4v16" /><path d="M4 8h4M10 14h4M16 10.5h4" /></>,
  levels: <><path d="M5 20v-4M9.5 20v-8M14 20v-11M18.5 20v-13" /><path d="M3 9.5h18" strokeDasharray="1.5 2" opacity=".6" /></>,
  cut: <><circle cx="6" cy="7" r="2.5" /><circle cx="6" cy="17" r="2.5" /><path d="M8.2 8.4 20 17M8.2 15.6 20 7" /></>,
  blend: <><circle cx="9" cy="12" r="6" /><circle cx="15" cy="12" r="6" /></>,
  clash: <><path d="M2 12q5-8 10 0t10 0" /><path d="M2 12q5 8 10 0t10 0" opacity=".55" /></>,
  swap: <><path d="M4 8h15" /><path d="M15.5 4.5 19 8l-3.5 3.5" /><path d="M20 16H5" /><path d="M8.5 12.5 5 16l3.5 3.5" /></>,
  transition: <><circle cx="5" cy="17.5" r="2" /><circle cx="19" cy="6.5" r="2" /><path d="M7 17.5c6.5 0 3.5-11 10-11" /></>,
  routine: <><path d="M10 6h10M10 12h10M10 18h10" /><path d="M3.5 6l1.3 1.3L7.3 4.8M3.5 12l1.3 1.3 2.5-2.5M3.5 18l1.3 1.3 2.5-2.5" /></>,
  hiExit: <><path d="M2 9q1.1-4 2.2 0t2.2 0t2.2 0t2.2 0t2.2 0" /><path d="M18 5v13" /><path d="M14.5 14.5 18 18l3.5-3.5" /><path d="M2 15h11" opacity=".4" /></>,
  filterFx: <><path d="M3 7.5h6.5c2.5 0 3.3 2.5 4.3 6.5S16 20 17 20" /><path d="M18.5 3v4M16.5 5h4" /></>,
  dualFader: <><path d="M8 3v18M16 3v18" /><rect x="5.5" y="6" width="5" height="4" rx="1" /><rect x="13.5" y="13" width="5" height="4" rx="1" /></>,
  cascade: <path d="M3 5h4.5v4.5H12V14h4.5v4.5H21" />,
  dualKnob: <><circle cx="7.5" cy="12" r="4.5" /><path d="M7.5 12 5 8.5" /><circle cx="16.5" cy="12" r="4.5" /><path d="M16.5 12 19 8.5" /></>,
  tension: <><path d="M3 18.5l3-2 3 1 3-4.5 3 1L17 6" /><path d="M19.5 6v13" /><path d="M17 16.5l2.5 2.5 2.5-2.5" /></>,
  reverse: <><path d="M19 12H5" /><path d="M9 8l-4 4 4 4" /><path d="M19 6v12" /></>,
  crown: <><path d="M3.5 18.5h17" /><path d="M4.5 16 3.5 7l5 4 3.5-6 3.5 6 5-4-1 9z" /></>,
  echo: <><circle cx="5" cy="12" r="1.6" fill="currentColor" /><path d="M9 8.5a5 5 0 0 1 0 7" /><path d="M13 6a8.5 8.5 0 0 1 0 12" opacity=".7" /><path d="M17 4a11.5 11.5 0 0 1 0 16" opacity=".4" /></>,
  phrase: <><rect x="3" y="6" width="18" height="12" rx="1.5" /><path d="M7.5 6v12M12 6v12M16.5 6v12M3 12h18" /></>,
  doubleDrop: <><path d="M8 3.5V17M4.5 13.5 8 17l3.5-3.5" /><path d="M16 3.5V17M12.5 13.5 16 17l3.5-3.5" /><path d="M3 20.5h18" /></>,
  filterEcho: <><path d="M2.5 7.5h5c2 0 2.8 2.5 3.6 6.5S12.5 20 13.5 20" /><path d="M16 9.5a3.5 3.5 0 0 1 0 5" /><path d="M19 7.5a6.5 6.5 0 0 1 0 9" opacity=".55" /></>,
  trophy: <><path d="M8 4h8v5a4 4 0 0 1-8 0z" /><path d="M8 5.5H5a2.5 2.5 0 0 0 3 4.3M16 5.5h3a2.5 2.5 0 0 1-3 4.3" /><path d="M12 13v4M8.5 20.5h7M10 17h4" /></>,
}

export function Icon({ name, size = 24, strokeWidth = 1.5, className = '', title, ...rest }) {
  const body = P[name] || P.knob
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
         strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
         className={className} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true} {...rest}>
      {title && <title>{title}</title>}
      {body}
    </svg>
  )
}

export const LESSON_ICONS = {
  1: 'controller', 2: 'crossfader', 3: 'fader', 4: 'eqBands',
  5: 'levels', 6: 'cut', 7: 'blend',
  8: 'clash', 9: 'swap', 10: 'filter', 11: 'transition',
  12: 'hotCue', 13: 'loop', 14: 'hiExit', 15: 'routine',
  16: 'eqMid', 17: 'filterFx', 18: 'dualFader', 19: 'cascade',
  20: 'dualKnob', 21: 'tension', 22: 'reverse', 23: 'crown',
  24: 'echo', 25: 'phrase', 26: 'doubleDrop', 27: 'filterEcho', 28: 'trophy',
}

export function LessonIcon({ id, ...rest }) {
  return <Icon name={LESSON_ICONS[id] || 'controller'} {...rest} />
}

// Control id (e.g. deck1_eq_high) → icon name.
export function controlIcon(id = '') {
  const rules = [
    [/sync_off/, 'syncOff'], [/shift_play|_play$/, 'play'], [/shift_cue|cue_btn/, 'cue'], [/_sync$/, 'sync'],
    [/_tap$/, 'tap'], [/^crossfader$/, 'crossfader'], [/channel_fader/, 'fader'], [/eq_high/, 'eqHigh'],
    [/eq_mid/, 'eqMid'], [/eq_low/, 'eqLow'], [/filter/, 'filter'], [/headphone_cue/, 'headphones'],
    [/pitch/, 'pitch'], [/pad_mode_pattern/, 'pattern'], [/pad_mode/, 'padMode'], [/hot_cue_/, 'hotCue'],
    [/loop_pad/, 'loop'], [/loop_in/, 'loopIn'], [/loop_out/, 'loopOut'], [/sampler_/, 'sampler'],
    [/seq_/, 'sequencer'], [/param_1/, 'paramL'], [/param_2/, 'paramR'], [/fx_knob/, 'fxKnob'],
    [/fx_\d/, 'fx'], [/jog/, 'jog'], [/_shift$/, 'shift'], [/deck\d_select/, 'deckSelect'],
  ]
  for (const [re, name] of rules) if (re.test(id)) return name
  return 'knob'
}
