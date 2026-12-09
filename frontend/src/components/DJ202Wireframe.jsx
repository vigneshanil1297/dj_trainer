import { useEffect, useState } from 'react'

// ── Geometry helpers ─────────────────────────────────────────────────────────
const polar = (cx, cy, r, deg) => {
  const rad = (deg - 90) * Math.PI / 180
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)]
}

const arcPath = (cx, cy, r, fromDeg, toDeg) => {
  const [x1, y1] = polar(cx, cy, r, fromDeg)
  const [x2, y2] = polar(cx, cy, r, toDeg)
  const sweep = toDeg > fromDeg ? 1 : 0
  const large = Math.abs(toDeg - fromDeg) > 180 ? 1 : 0
  return `M ${x1} ${y1} A ${r} ${r} 0 ${large} ${sweep} ${x2} ${y2}`
}

// Monochrome themes — single ink hue, only luminance/dash/weight vary
const THEMES = {
  light: {
    panel:   '#fafaf7',
    panelStroke: '#0a0a0a',
    surface: '#ffffff',
    line:    '#0a0a0a',
    lineSub: 'rgba(10,10,10,0.18)',
    track:   'rgba(10,10,10,0.10)',
    fill:    '#0a0a0a',
    text:    '#0a0a0a',
    textSub: 'rgba(10,10,10,0.55)',
    accent:  '#0a0a0a',
    pillFill:'#0a0a0a',
    pillText:'#fafaf7',
  },
  dark: {
    panel:   '#0a0a0a',
    panelStroke: 'rgba(255,255,255,0.18)',
    surface: '#141414',
    line:    '#fafaf7',
    lineSub: 'rgba(250,250,247,0.30)',
    track:   'rgba(250,250,247,0.18)',
    fill:    '#fafaf7',
    text:    '#fafaf7',
    textSub: 'rgba(250,250,247,0.62)',
    accent:  '#fafaf7',
    pillFill:'#fafaf7',
    pillText:'#0a0a0a',
  },
}

// Highlight stroke colors (still mono — same hue, different dash pattern)
function highlightStroke(theme, kind) {
  if (!kind) return null
  return {
    color: theme.line,
    dash: kind === 'violation' ? '4 3' : kind === 'met' ? '0 0' : undefined,
    width: kind === 'met' ? 2.6 : 2.2,
    fill: kind === 'met' ? theme.fill : 'none',
    opacity: kind === 'met' ? 0.18 : 1,
  }
}

// ── Hook to force a re-render every 80ms while pulses are active ─────────────
function useTicker(active) {
  const [, setTick] = useState(0)
  useEffect(() => {
    if (!active) return
    const id = setInterval(() => setTick((t) => t + 1), 80)
    return () => clearInterval(id)
  }, [active])
}

// ── Primitives ───────────────────────────────────────────────────────────────
function Knob({ cx, cy, r = 13, value, label, highlight, pulseAt, theme }) {
  const v = value == null ? null : Math.max(0, Math.min(127, value)) / 127
  const angle = v == null ? -135 : -135 + v * 270
  const [px, py] = polar(cx, cy, r - 3, angle)
  const recent = pulseAt && Date.now() - pulseAt < 600
  const hl = highlightStroke(theme, highlight)

  return (
    <g>
      {hl && (
        <circle cx={cx} cy={cy} r={r + 5} fill={hl.fill} stroke={hl.color}
                strokeWidth={hl.width} strokeDasharray={hl.dash} opacity={hl.opacity}>
          {highlight === 'active' && (
            <>
              <animate attributeName="r" values={`${r + 4};${r + 7};${r + 4}`} dur="1.2s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.6;1;0.6" dur="1.2s" repeatCount="indefinite" />
            </>
          )}
        </circle>
      )}
      <path d={arcPath(cx, cy, r + 2.5, -135, 135)} fill="none" stroke={theme.track} strokeWidth={2} strokeLinecap="round" />
      {v != null && (
        <path d={arcPath(cx, cy, r + 2.5, -135, angle)} fill="none" stroke={theme.line} strokeWidth={recent ? 2.4 : 2} strokeLinecap="round" />
      )}
      <circle cx={cx} cy={cy} r={r} fill={theme.surface} stroke={theme.line} strokeWidth={1} />
      <line x1={cx} y1={cy} x2={px} y2={py} stroke={theme.line} strokeWidth={1.6} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={1.6} fill={theme.line} />
      {label && <text x={cx} y={cy + r + 11} fill={theme.textSub} fontSize="8" textAnchor="middle" fontFamily="ui-monospace, monospace" letterSpacing="0.5">{label}</text>}
    </g>
  )
}

function VFader({ x, y, w, h, value, label, highlight, pulseAt, theme, center = false }) {
  const v = value == null ? 0.5 : Math.max(0, Math.min(127, value)) / 127
  const trackH = h - 8
  const capH = 12
  const capY = y + 4 + (1 - v) * (trackH - capH)
  const recent = pulseAt && Date.now() - pulseAt < 600
  const hl = highlightStroke(theme, highlight)

  return (
    <g>
      {hl && (
        <rect x={x - 4} y={y - 4} width={w + 8} height={h + 8} rx={6}
              fill={hl.fill} stroke={hl.color} strokeWidth={hl.width}
              strokeDasharray={hl.dash} opacity={hl.opacity}>
          {highlight === 'active' && (
            <animate attributeName="opacity" values="0.6;1;0.6" dur="1.2s" repeatCount="indefinite" />
          )}
        </rect>
      )}
      <rect x={x + w / 2 - 1.2} y={y + 4} width={2.4} height={trackH} fill={theme.track} rx={1.2} />
      {center && <line x1={x - 2} y1={y + 4 + trackH * 0.5} x2={x + w + 2} y2={y + 4 + trackH * 0.5} stroke={theme.lineSub} strokeWidth={1} />}
      <rect x={x} y={capY} width={w} height={capH} rx={2}
            fill={theme.surface} stroke={theme.line} strokeWidth={recent ? 1.6 : 1} />
      <line x1={x + 2} y1={capY + capH / 2} x2={x + w - 2} y2={capY + capH / 2} stroke={theme.line} strokeWidth={1.2} />
      {label && <text x={x + w / 2} y={y + h + 10} fill={theme.textSub} fontSize="8" textAnchor="middle" fontFamily="ui-monospace, monospace" letterSpacing="0.5">{label}</text>}
    </g>
  )
}

function HFader({ x, y, w, h, value, label, highlight, pulseAt, theme }) {
  const v = value == null ? 0.5 : Math.max(0, Math.min(127, value)) / 127
  const trackW = w - 8
  const capW = 14
  const capX = x + 4 + v * (trackW - capW)
  const recent = pulseAt && Date.now() - pulseAt < 600
  const hl = highlightStroke(theme, highlight)
  return (
    <g>
      {hl && (
        <rect x={x - 4} y={y - 4} width={w + 8} height={h + 8} rx={6}
              fill={hl.fill} stroke={hl.color} strokeWidth={hl.width}
              strokeDasharray={hl.dash} opacity={hl.opacity}>
          {highlight === 'active' && (
            <animate attributeName="opacity" values="0.6;1;0.6" dur="1.2s" repeatCount="indefinite" />
          )}
        </rect>
      )}
      <rect x={x + 4} y={y + h / 2 - 1.2} width={trackW} height={2.4} fill={theme.track} rx={1.2} />
      <line x1={x + w / 2} y1={y + 2} x2={x + w / 2} y2={y + h - 2} stroke={theme.lineSub} strokeWidth={1} />
      <rect x={capX} y={y} width={capW} height={h} rx={2}
            fill={theme.surface} stroke={theme.line} strokeWidth={recent ? 1.6 : 1} />
      <line x1={capX + capW / 2} y1={y + 3} x2={capX + capW / 2} y2={y + h - 3} stroke={theme.line} strokeWidth={1.2} />
      {label && <text x={x + w / 2} y={y + h + 10} fill={theme.textSub} fontSize="8" textAnchor="middle" fontFamily="ui-monospace, monospace" letterSpacing="0.5">{label}</text>}
    </g>
  )
}

function Pad({ x, y, w = 26, h = 20, label, on, pulseAt, highlight, theme }) {
  const recent = pulseAt && Date.now() - pulseAt < 350
  const lit = on || recent
  const hl = highlightStroke(theme, highlight)
  return (
    <g>
      {hl && (
        <rect x={x - 3} y={y - 3} width={w + 6} height={h + 6} rx={5}
              fill={hl.fill} stroke={hl.color} strokeWidth={hl.width}
              strokeDasharray={hl.dash} opacity={hl.opacity}>
          {highlight === 'active' && (
            <animate attributeName="opacity" values="0.6;1;0.6" dur="1.2s" repeatCount="indefinite" />
          )}
        </rect>
      )}
      <rect x={x} y={y} width={w} height={h} rx={3}
            fill={lit ? theme.fill : theme.surface}
            stroke={theme.line} strokeWidth={1} />
      {label && (
        <text x={x + w / 2} y={y + h / 2 + 3}
              fill={lit ? (theme === THEMES.dark ? '#0a0a0a' : '#fafaf7') : theme.textSub}
              fontSize="8" textAnchor="middle"
              fontFamily="ui-monospace, monospace" fontWeight="bold">
          {label}
        </text>
      )}
    </g>
  )
}

function Btn({ x, y, w = 36, h = 18, label, on, pulseAt, highlight, theme }) {
  const recent = pulseAt && Date.now() - pulseAt < 350
  const lit = on || recent
  const hl = highlightStroke(theme, highlight)
  return (
    <g>
      {hl && (
        <rect x={x - 3} y={y - 3} width={w + 6} height={h + 6} rx={5}
              fill={hl.fill} stroke={hl.color} strokeWidth={hl.width}
              strokeDasharray={hl.dash} opacity={hl.opacity}>
          {highlight === 'active' && (
            <animate attributeName="opacity" values="0.6;1;0.6" dur="1.2s" repeatCount="indefinite" />
          )}
        </rect>
      )}
      <rect x={x} y={y} width={w} height={h} rx={3}
            fill={lit ? theme.fill : theme.surface}
            stroke={theme.line} strokeWidth={1} />
      <text x={x + w / 2} y={y + h / 2 + 3}
            fill={lit ? (theme === THEMES.dark ? '#0a0a0a' : '#fafaf7') : theme.text}
            fontSize="8" textAnchor="middle"
            fontFamily="ui-monospace, monospace" fontWeight="bold">{label}</text>
    </g>
  )
}

function JogWheel({ cx, cy, r = 64, playing, pulseAt, highlight, theme }) {
  const recent = pulseAt && Date.now() - pulseAt < 800
  const hl = highlightStroke(theme, highlight)
  return (
    <g>
      {hl && (
        <circle cx={cx} cy={cy} r={r + 5} fill={hl.fill} stroke={hl.color}
                strokeWidth={hl.width} strokeDasharray={hl.dash} opacity={hl.opacity}>
          {highlight === 'active' && (
            <animate attributeName="r" values={`${r + 4};${r + 8};${r + 4}`} dur="1.2s" repeatCount="indefinite" />
          )}
        </circle>
      )}
      <circle cx={cx} cy={cy} r={r} fill={theme.surface} stroke={theme.line} strokeWidth={recent ? 1.8 : 1.2} />
      <circle cx={cx} cy={cy} r={r * 0.78} fill="none" stroke={theme.lineSub} strokeWidth={1} />
      <circle cx={cx} cy={cy} r={r * 0.5}  fill="none" stroke={theme.lineSub} strokeWidth={1} />
      <g style={playing ? { transformOrigin: `${cx}px ${cy}px`, animation: 'jogspin 2.2s linear infinite' } : null}>
        <line x1={cx} y1={cy - r * 0.78} x2={cx} y2={cy - r + 4} stroke={theme.line} strokeWidth={1.8} strokeLinecap="round" />
      </g>
      {playing && (
        <circle cx={cx} cy={cy} r={r * 0.14} fill={theme.line} opacity={0.6}>
          <animate attributeName="opacity" values="0.3;0.7;0.3" dur="0.8s" repeatCount="indefinite" />
        </circle>
      )}
    </g>
  )
}

// ── Deck panel ───────────────────────────────────────────────────────────────
function Deck({ origin, deck, side, values, pulses, highlights, deckState, theme }) {
  const [ox, oy] = origin
  const num = deck
  const padN = (n) => `deck${num}_hot_cue_${n}`
  const v = (n) => values[n]
  const p = (n) => pulses[n]
  const h = (n) => highlights[n]

  const fxX = ox + 30
  const fxY = oy + 30
  const pitchX = side === 'L' ? ox + 8 : ox + 300
  const pitchY = oy + 70

  const jogCx = ox + 165
  const jogCy = oy + 165
  const transY = oy + 270
  const padModeY = oy + 320
  const padsY = oy + 350

  const dState = deckState[`d${num}`] || {}
  const isShifted = dState.shift

  return (
    <g>
      <text x={ox + 165} y={oy + 18} fill={theme.text} fontSize="10" textAnchor="middle"
            fontFamily="ui-monospace, monospace" fontWeight="bold" letterSpacing={2}>
        DECK {dState.activeDeck || num}{isShifted ? '  ⇧' : ''}
      </text>

      {/* FX */}
      <text x={fxX + 16} y={fxY - 4} fill={theme.textSub} fontSize="7" textAnchor="middle" fontFamily="ui-monospace, monospace">FX</text>
      <Btn x={fxX} y={fxY}      w={32} h={16} label="FX1" on={dState.fx?.[0]} pulseAt={p(`deck${num}_fx_1`)} highlight={h(`deck${num}_fx_1`)} theme={theme} />
      <Btn x={fxX} y={fxY + 22} w={32} h={16} label="FX2" on={dState.fx?.[1]} pulseAt={p(`deck${num}_fx_2`)} highlight={h(`deck${num}_fx_2`)} theme={theme} />
      <Btn x={fxX} y={fxY + 44} w={32} h={16} label="FX3" on={dState.fx?.[2]} pulseAt={p(`deck${num}_fx_3`)} highlight={h(`deck${num}_fx_3`)} theme={theme} />
      <Knob cx={fxX + 16} cy={fxY + 90} r={14} value={v(`deck${num}_fx_knob`)} label="BEATS" pulseAt={p(`deck${num}_fx_knob`)} highlight={h(`deck${num}_fx_knob`)} theme={theme} />

      {/* Pitch */}
      <VFader x={pitchX} y={pitchY} w={20} h={200} value={v(`deck${num}_pitch`)} label="PITCH"
              highlight={h(`deck${num}_pitch`)} pulseAt={p(`deck${num}_pitch`)} theme={theme} center />

      {/* Loop / param row */}
      <Btn x={ox + 80}  y={oy + 235} w={36} h={16} label="LOOP IN"  pulseAt={p(`deck${num}_loop_in`)}  highlight={h(`deck${num}_loop_in`)}  theme={theme} />
      <Btn x={ox + 122} y={oy + 235} w={36} h={16} label="LOOP OUT" pulseAt={p(`deck${num}_loop_out`)} highlight={h(`deck${num}_loop_out`)} theme={theme} />
      <Btn x={ox + 164} y={oy + 235} w={28} h={16} label="◀" pulseAt={p(`deck${num}_param_1`)} highlight={h(`deck${num}_param_1`)} theme={theme} />
      <Btn x={ox + 196} y={oy + 235} w={28} h={16} label="▶" pulseAt={p(`deck${num}_param_2`)} highlight={h(`deck${num}_param_2`)} theme={theme} />

      {/* Jog */}
      <JogWheel cx={jogCx} cy={jogCy} r={56} playing={dState.playing} pulseAt={p(`deck${num}_jog`)} highlight={h(`deck${num}_jog`)} theme={theme} />

      {/* Transport */}
      <Btn x={ox + 70}  y={transY} w={42} h={20} label="PLAY" on={dState.playing}     pulseAt={p(`deck${num}_play`)}    highlight={h(`deck${num}_play`)}    theme={theme} />
      <Btn x={ox + 118} y={transY} w={42} h={20} label="CUE"  on={dState.cue === 'set'} pulseAt={p(`deck${num}_cue_btn`)} highlight={h(`deck${num}_cue_btn`)} theme={theme} />
      <Btn x={ox + 166} y={transY} w={42} h={20} label="SYNC" on={dState.sync}        pulseAt={p(`deck${num}_sync`)}    highlight={h(`deck${num}_sync`)}    theme={theme} />
      <Btn x={ox + 214} y={transY} w={42} h={20} label="TAP"                          pulseAt={p(`deck${num}_tap`)}     highlight={h(`deck${num}_tap`)}     theme={theme} />

      {/* Pad mode buttons */}
      {[
        ['hot_cue', 'HOT CUE'],
        ['loop',    'LOOP'],
        ['sequencer','TR-S'],
        ['sampler', 'SAMPLER'],
      ].map(([mode, label], i) => {
        const isActive = dState.padMode && (
          (mode === 'hot_cue'  && /Hot Cues|Pitch|Cue Loop/.test(dState.padMode)) ||
          (mode === 'loop'     && /(Loop 1-4|Manual Loop|Roll)/.test(dState.padMode)) ||
          (mode === 'sequencer'&& /Sequencer/.test(dState.padMode)) ||
          (mode === 'sampler'  && /(Sampler|Slicer)/.test(dState.padMode))
        )
        return (
          <Btn key={mode} x={ox + 30 + i * 60} y={padModeY} w={56} h={18}
               label={label} on={isActive}
               pulseAt={p(`deck${num}_pad_mode_${mode}`)}
               highlight={h(`deck${num}_pad_mode_${mode}`)}
               theme={theme} />
        )
      })}

      {/* 8 pads */}
      {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => {
        const col = (i - 1) % 4
        const row = Math.floor((i - 1) / 4)
        return (
          <Pad key={i} x={ox + 30 + col * 60} y={padsY + row * 28} w={50} h={24}
               label={String(i)} pulseAt={p(padN(i))} highlight={h(padN(i))} theme={theme} />
        )
      })}

      {dState.channelCue && (
        <text x={ox + 165} y={oy + 305} fill={theme.text} fontSize="8" textAnchor="middle"
              fontFamily="ui-monospace, monospace" fontWeight="bold">⌑ CUE</text>
      )}
    </g>
  )
}

// ── Mixer ────────────────────────────────────────────────────────────────────
function Mixer({ origin, values, pulses, highlights, theme }) {
  const [ox, oy] = origin
  const v = (n) => values[n]
  const p = (n) => pulses[n]
  const h = (n) => highlights[n]
  const c1 = ox + 60
  const c2 = ox + 220

  return (
    <g>
      <text x={ox + 140} y={oy + 18} fill={theme.text} fontSize="10" textAnchor="middle"
            fontFamily="ui-monospace, monospace" fontWeight="bold" letterSpacing={2}>
        MIXER
      </text>

      <Knob cx={ox + 50}  cy={oy + 45} r={11} value={null} label="MASTER" theme={theme} />
      <Knob cx={ox + 110} cy={oy + 45} r={11} value={null} label="BOOTH"  theme={theme} />
      <Knob cx={ox + 170} cy={oy + 45} r={11} value={null} label="HP MIX" theme={theme} />
      <Knob cx={ox + 230} cy={oy + 45} r={11} value={null} label="HP LVL" theme={theme} />

      <line x1={ox + 16} y1={oy + 70} x2={ox + 264} y2={oy + 70} stroke={theme.lineSub} strokeWidth={1} />

      {[{ num: 1, cx: c1 }, { num: 2, cx: c2 }].map(({ num, cx }) => (
        <g key={num}>
          <Knob cx={cx} cy={oy + 100} r={13} value={v(`deck${num}_eq_high`)} label="HI"
                pulseAt={p(`deck${num}_eq_high`)} highlight={h(`deck${num}_eq_high`)} theme={theme} />
          <Knob cx={cx} cy={oy + 145} r={13} value={v(`deck${num}_eq_mid`)} label="MID"
                pulseAt={p(`deck${num}_eq_mid`)} highlight={h(`deck${num}_eq_mid`)} theme={theme} />
          <Knob cx={cx} cy={oy + 190} r={13} value={v(`deck${num}_eq_low`)} label="LOW"
                pulseAt={p(`deck${num}_eq_low`)} highlight={h(`deck${num}_eq_low`)} theme={theme} />
          <Knob cx={cx} cy={oy + 240} r={13} value={v(`deck${num}_filter`)} label="FILTER"
                pulseAt={p(`deck${num}_filter`)} highlight={h(`deck${num}_filter`)} theme={theme} />
          <Btn x={cx - 16} y={oy + 268} w={32} h={14} label="CUE"
               pulseAt={p(`deck${num}_headphone_cue`)} highlight={h(`deck${num}_headphone_cue`)} theme={theme} />
          <VFader x={cx - 12} y={oy + 295} w={24} h={130} value={v(`deck${num}_channel_fader`)}
                  label={`CH ${num}`} pulseAt={p(`deck${num}_channel_fader`)}
                  highlight={h(`deck${num}_channel_fader`)} theme={theme} />
        </g>
      ))}

      <HFader x={ox + 30} y={oy + 432} w={220} h={18} value={v('crossfader')}
              label="CROSSFADER" pulseAt={p('crossfader')} highlight={h('crossfader')} theme={theme} />
    </g>
  )
}

// ── Top-level wireframe ──────────────────────────────────────────────────────
export default function DJ202Wireframe({
  values = {},
  pulses = {},
  highlights = {},
  deckState = { d1: {}, d2: {} },
  className = '',
  style,
  theme: themeName = 'light',
}) {
  const theme = THEMES[themeName] || THEMES.light
  const anyRecentPulse = Object.values(pulses).some((ts) => ts && Date.now() - ts < 800)
  useTicker(anyRecentPulse)

  return (
    <svg
      viewBox="0 0 1000 480"
      preserveAspectRatio="xMidYMid meet"
      className={className}
      style={{ display: 'block', width: '100%', height: 'auto', ...style }}
    >
      <defs>
        <style>{`@keyframes jogspin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
      </defs>

      <rect x="2" y="2" width="996" height="476" rx="14" fill={theme.panel} stroke={theme.panelStroke} strokeWidth="1" />

      <Deck  origin={[6, 6]}    deck={1} side="L" values={values} pulses={pulses} highlights={highlights} deckState={deckState} theme={theme} />
      <Mixer origin={[346, 6]}  values={values} pulses={pulses} highlights={highlights} theme={theme} />
      <Deck  origin={[666, 6]}  deck={2} side="R" values={values} pulses={pulses} highlights={highlights} deckState={deckState} theme={theme} />
    </svg>
  )
}
