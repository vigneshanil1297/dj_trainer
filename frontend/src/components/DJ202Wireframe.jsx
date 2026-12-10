import { useEffect, useState } from 'react'

// DJ-202 as a technical line drawing: hairline chassis on a dot grid, tick-ringed
// knobs, scaled fader slots, knurled jogs. Live values move the parts; highlights
// draw a glowing outline — blue = do this, green = just met, red = penalty.

const T = {
  chassis: '#0E0E0E',
  edge: '#3D3D3D',
  hair: '#2A2A2A',
  dot: '#262626',
  line: '#D9D9D6',
  sub: '#5A5A57',
  track: '#333333',
  body: '#141414',
  lit: '#F2F2F0',
  text: '#F2F2F0',
  label: '#8A8A87',
  focus: '#8DB0E6',
  ok: '#8CC9A3',
  bad: '#E68C8C',
}
const MONO = '"Geist Mono Variable", ui-monospace, monospace'

const polar = (cx, cy, r, deg) => {
  const rad = ((deg - 90) * Math.PI) / 180
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)]
}
const arcPath = (cx, cy, r, a0, a1) => {
  const [x1, y1] = polar(cx, cy, r, a0)
  const [x2, y2] = polar(cx, cy, r, a1)
  return `M ${x1} ${y1} A ${r} ${r} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} ${a1 > a0 ? 1 : 0} ${x2} ${y2}`
}
const norm = (v) => (v == null ? null : Math.max(0, Math.min(127, v)) / 127)
const recently = (ts, ms) => ts && Date.now() - ts < ms

function Label({ x, y, children, anchor = 'middle', fill = T.label, size = 7.5 }) {
  return <text x={x} y={y} fill={fill} fontSize={size} textAnchor={anchor} fontFamily={MONO} letterSpacing="0.9">{children}</text>
}

// Glowing outline for a highlighted control.
function Halo({ kind, circle, x, y, w, h, r = 6 }) {
  if (!kind) return null
  const c = kind === 'violation' ? T.bad : kind === 'met' ? T.ok : T.focus
  const common = { fill: c, fillOpacity: 0.1, stroke: c, strokeWidth: 1.6, filter: 'url(#wf-glow)' }
  const ants = kind === 'active' ? { strokeDasharray: '5 4', className: 'wf-ants' } : kind === 'violation' ? { strokeDasharray: '3 3' } : {}
  return circle
    ? <circle cx={x} cy={y} r={r} {...common} {...ants} />
    : <rect x={x} y={y} width={w} height={h} rx={r} {...common} {...ants} />
}

function Knob({ cx, cy, r = 13, value, label, highlight, pulseAt, detent = false }) {
  const v = norm(value)
  const angle = v == null ? -135 : -135 + v * 270
  const hot = recently(pulseAt, 600)
  const [px, py] = polar(cx, cy, r - 3.5, angle)
  return (
    <g>
      <Halo kind={highlight} circle x={cx} y={cy} r={r + 8} />
      {Array.from({ length: 11 }, (_, i) => {
        const a = -135 + i * 27
        const [x1, y1] = polar(cx, cy, r + 5, a)
        const [x2, y2] = polar(cx, cy, r + (i === 5 && detent ? 9 : 7), a)
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={T.sub} strokeWidth={i === 5 && detent ? 1.2 : 0.8} />
      })}
      {v != null && <path d={arcPath(cx, cy, r + 2, -135, angle)} fill="none" stroke={T.line} strokeWidth={hot ? 2 : 1.4} strokeLinecap="round" />}
      <circle cx={cx} cy={cy} r={r} fill={T.body} stroke={hot ? T.lit : T.line} strokeWidth={hot ? 1.4 : 1} />
      <circle cx={cx} cy={cy} r={r * 0.62} fill="none" stroke={T.hair} strokeWidth={1} />
      <line x1={cx} y1={cy} x2={px} y2={py} stroke={T.line} strokeWidth={1.6} strokeLinecap="round" />
      {label && <Label x={cx} y={cy + r + 17}>{label}</Label>}
    </g>
  )
}

function VFader({ x, y, w, h, value, label, highlight, pulseAt, center = false }) {
  const v = norm(value) ?? 0.5
  const capH = 13
  const top = y + 4
  const travel = h - 8 - capH
  const capY = top + (1 - v) * travel
  const cx = x + w / 2
  const hot = recently(pulseAt, 600)
  return (
    <g>
      <Halo kind={highlight} x={x - 7} y={y - 6} w={w + 14} h={h + 12} />
      {Array.from({ length: 11 }, (_, i) => {
        const ty = top + capH / 2 + (i / 10) * travel
        const long = i % 5 === 0
        return (
          <g key={i}>
            <line x1={x - (long ? 5 : 3)} x2={x - 1} y1={ty} y2={ty} stroke={T.sub} strokeWidth={0.8} />
            <line x1={x + w + 1} x2={x + w + (long ? 5 : 3)} y1={ty} y2={ty} stroke={T.sub} strokeWidth={0.8} />
          </g>
        )
      })}
      {center && <line x1={x - 7} x2={x + w + 7} y1={top + capH / 2 + travel / 2} y2={top + capH / 2 + travel / 2} stroke={T.label} strokeWidth={1} />}
      <rect x={cx - 2} y={y + 2} width={4} height={h - 4} rx={2} fill={T.chassis} stroke={T.track} strokeWidth={1} />
      <rect x={x} y={capY} width={w} height={capH} rx={2.5} fill={T.body} stroke={hot ? T.lit : T.line} strokeWidth={hot ? 1.5 : 1} />
      {[-3, 0, 3].map((d) => <line key={d} x1={x + 3} x2={x + w - 3} y1={capY + capH / 2 + d} y2={capY + capH / 2 + d} stroke={d ? T.sub : T.line} strokeWidth={d ? 0.8 : 1.3} />)}
      {label && <Label x={cx} y={y + h + 13}>{label}</Label>}
    </g>
  )
}

function HFader({ x, y, w, h, value, label, highlight, pulseAt }) {
  const v = norm(value) ?? 0.5
  const capW = 15
  const left = x + 4
  const travel = w - 8 - capW
  const capX = left + v * travel
  const cy = y + h / 2
  const hot = recently(pulseAt, 600)
  return (
    <g>
      <Halo kind={highlight} x={x - 8} y={y - 7} w={w + 16} h={h + 14} />
      {Array.from({ length: 11 }, (_, i) => {
        const tx = left + capW / 2 + (i / 10) * travel
        const long = i % 5 === 0
        return <line key={i} x1={tx} x2={tx} y1={y - (long ? 5 : 3)} y2={y - 1} stroke={i === 5 ? T.label : T.sub} strokeWidth={i === 5 ? 1.1 : 0.8} />
      })}
      <rect x={x + 2} y={cy - 2} width={w - 4} height={4} rx={2} fill={T.chassis} stroke={T.track} strokeWidth={1} />
      <rect x={capX} y={y} width={capW} height={h} rx={2.5} fill={T.body} stroke={hot ? T.lit : T.line} strokeWidth={hot ? 1.5 : 1} />
      {[-3, 0, 3].map((d) => <line key={d} x1={capX + capW / 2 + d} x2={capX + capW / 2 + d} y1={y + 3} y2={y + h - 3} stroke={d ? T.sub : T.line} strokeWidth={d ? 0.8 : 1.3} />)}
      {label && <Label x={x + w / 2} y={y + h + 14}>{label}</Label>}
    </g>
  )
}

function Pad({ x, y, w, h, label, on, pulseAt, highlight }) {
  const lit = on || recently(pulseAt, 350)
  return (
    <g>
      <Halo kind={highlight} x={x - 4} y={y - 4} w={w + 8} h={h + 8} r={6} />
      <rect x={x} y={y} width={w} height={h} rx={4} fill={lit ? T.lit : T.body} stroke={lit ? T.lit : T.line} strokeWidth={1} />
      <rect x={x + 3} y={y + 3} width={w - 6} height={h - 6} rx={2.5} fill="none" stroke={lit ? T.chassis : T.hair} strokeOpacity={lit ? 0.25 : 1} strokeWidth={1} />
      {label && <Label x={x + 6} y={y + 11} anchor="start" fill={lit ? T.chassis : T.label} size={7}>{label}</Label>}
    </g>
  )
}

function Btn({ x, y, w = 36, h = 16, label, on, pulseAt, highlight }) {
  const lit = on || recently(pulseAt, 350)
  return (
    <g>
      <Halo kind={highlight} x={x - 4} y={y - 4} w={w + 8} h={h + 8} r={h / 2 + 4} />
      <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={lit ? T.lit : T.body} stroke={lit ? T.lit : T.line} strokeWidth={1} />
      <text x={x + w / 2} y={y + h / 2 + 2.6} fill={lit ? T.chassis : T.text} fontSize="7.2" textAnchor="middle" fontFamily={MONO} fontWeight="600" letterSpacing="0.6">{label}</text>
    </g>
  )
}

function JogWheel({ cx, cy, r = 60, playing, pulseAt, highlight }) {
  const hot = recently(pulseAt, 800)
  return (
    <g>
      <Halo kind={highlight} circle x={cx} y={cy} r={r + 9} />
      <circle cx={cx} cy={cy} r={r} fill={T.body} stroke={hot ? T.lit : T.line} strokeWidth={hot ? 1.6 : 1.2} />
      {Array.from({ length: 90 }, (_, i) => {
        const a = i * 4
        const [x1, y1] = polar(cx, cy, r - 2, a)
        const [x2, y2] = polar(cx, cy, r - 6, a)
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={T.sub} strokeWidth={0.6} />
      })}
      <circle cx={cx} cy={cy} r={r * 0.8} fill="none" stroke={T.hair} strokeWidth={1} />
      <circle cx={cx} cy={cy} r={r * 0.56} fill={T.chassis} stroke={T.sub} strokeWidth={1} />
      <circle cx={cx} cy={cy} r={r * 0.56 - 5} fill="none" stroke={T.hair} strokeWidth={1} strokeDasharray="1 3" />
      <g className={playing ? 'wf-spin' : undefined} style={{ transformOrigin: `${cx}px ${cy}px` }}>
        <line x1={cx} y1={cy - r * 0.8} x2={cx} y2={cy - r + 7} stroke={T.lit} strokeWidth={2} strokeLinecap="round" />
        <line x1={cx} y1={cy - r * 0.2} x2={cx} y2={cy - r * 0.5} stroke={T.sub} strokeWidth={1} />
      </g>
      <circle cx={cx} cy={cy} r={r * 0.1} fill={playing ? T.lit : T.body} stroke={T.line} strokeWidth={1} />
    </g>
  )
}

// ── Deck panel ───────────────────────────────────────────────────────────────
function Deck({ origin, deck, side, values, pulses, highlights, deckState }) {
  const [ox, oy] = origin
  const n = deck
  const v = (k) => values[k]
  const p = (k) => pulses[k]
  const h = (k) => highlights[k]
  const d = deckState[`d${n}`] || {}
  const L = side === 'L'

  const fxX = L ? ox + 22 : ox + 262
  const pitchX = L ? ox + 290 : ox + 22
  const jogCx = ox + 165
  const jogCy = oy + 150

  return (
    <g>
      <text x={L ? ox + 18 : ox + 310} y={oy + 22} fill={T.text} fontSize="10" textAnchor={L ? 'start' : 'end'} fontFamily={MONO} fontWeight="600" letterSpacing="2">
        DECK {d.activeDeck || n}{d.shift ? '  ⇧' : ''}
      </text>
      <Label x={L ? ox + 18 : ox + 310} y={oy + 34} anchor={L ? 'start' : 'end'}>{d.padMode ? d.padMode.toUpperCase() : 'CH ' + n}</Label>

      {/* FX column */}
      <Label x={fxX + 16} y={oy + 56}>FX</Label>
      {[0, 1, 2].map((i) => (
        <Btn key={i} x={fxX} y={oy + 62 + i * 22} w={32} h={15} label={`FX${i + 1}`} on={d.fx?.[i]}
             pulseAt={p(`deck${n}_fx_${i + 1}`)} highlight={h(`deck${n}_fx_${i + 1}`)} />
      ))}
      <Knob cx={fxX + 16} cy={oy + 148} r={12} value={v(`deck${n}_fx_knob`)} label="BEATS" pulseAt={p(`deck${n}_fx_knob`)} highlight={h(`deck${n}_fx_knob`)} />

      {/* Pitch */}
      <VFader x={pitchX} y={oy + 52} w={18} h={176} value={v(`deck${n}_pitch`)} label="PITCH" highlight={h(`deck${n}_pitch`)} pulseAt={p(`deck${n}_pitch`)} center />

      {/* Jog */}
      <JogWheel cx={jogCx} cy={jogCy} r={68} playing={d.playing} pulseAt={p(`deck${n}_jog`)} highlight={h(`deck${n}_jog`)} />

      {/* Loop / param row */}
      <Btn x={ox + 72}  y={oy + 236} w={44} h={15} label="IN"  pulseAt={p(`deck${n}_loop_in`)}  highlight={h(`deck${n}_loop_in`)} />
      <Btn x={ox + 120} y={oy + 236} w={44} h={15} label="OUT" pulseAt={p(`deck${n}_loop_out`)} highlight={h(`deck${n}_loop_out`)} />
      <Btn x={ox + 176} y={oy + 236} w={34} h={15} label="◀" pulseAt={p(`deck${n}_param_1`)} highlight={h(`deck${n}_param_1`)} />
      <Btn x={ox + 214} y={oy + 236} w={34} h={15} label="▶" pulseAt={p(`deck${n}_param_2`)} highlight={h(`deck${n}_param_2`)} />
      <Label x={ox + 118} y={oy + 263}>LOOP</Label>
      <Label x={ox + 212} y={oy + 263}>PARAM</Label>

      {/* Transport */}
      {[
        ['PLAY', 'play', d.playing], ['CUE', 'cue_btn', d.cue === 'set'], ['SYNC', 'sync', d.sync], ['TAP', 'tap', false],
      ].map(([label, key, on], i) => (
        <Btn key={key} x={ox + 46 + i * 62} y={oy + 274} w={54} h={19} label={label} on={on}
             pulseAt={p(`deck${n}_${key}`)} highlight={h(`deck${n}_${key}`)} />
      ))}

      {/* Pad modes */}
      {[['hot_cue', 'HOT CUE'], ['loop', 'LOOP'], ['sequencer', 'TR-S'], ['sampler', 'SAMPLER']].map(([mode, label], i) => {
        const active = d.padMode && (
          (mode === 'hot_cue' && /Hot Cues|Pitch|Cue Loop/.test(d.padMode)) ||
          (mode === 'loop' && /(Loop 1-4|Manual Loop|Roll)/.test(d.padMode)) ||
          (mode === 'sequencer' && /Sequencer/.test(d.padMode)) ||
          (mode === 'sampler' && /(Sampler|Slicer)/.test(d.padMode))
        )
        return (
          <Btn key={mode} x={ox + 46 + i * 62} y={oy + 310} w={54} h={15} label={label} on={active}
               pulseAt={p(`deck${n}_pad_mode_${mode}`)} highlight={h(`deck${n}_pad_mode_${mode}`)} />
        )
      })}

      {/* 8 pads */}
      {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
        <Pad key={i} x={ox + 46 + ((i - 1) % 4) * 62} y={oy + 336 + Math.floor((i - 1) / 4) * 46} w={54} h={40}
             label={String(i)} pulseAt={p(`deck${n}_hot_cue_${i}`)} highlight={h(`deck${n}_hot_cue_${i}`)} />
      ))}
    </g>
  )
}

// ── Mixer ────────────────────────────────────────────────────────────────────
function Mixer({ origin, values, pulses, highlights, deckState }) {
  const [ox, oy] = origin
  const v = (k) => values[k]
  const p = (k) => pulses[k]
  const h = (k) => highlights[k]
  const c1 = ox + 76
  const c2 = ox + 204

  return (
    <g>
      <text x={ox + 140} y={oy + 22} fill={T.text} fontSize="10" textAnchor="middle" fontFamily={MONO} fontWeight="600" letterSpacing="2">MIXER</text>
      {[['MASTER', 40], ['BOOTH', 107], ['HP MIX', 174], ['HP LVL', 241]].map(([l, dx]) => (
        <Knob key={l} cx={ox + dx} cy={oy + 52} r={9} value={null} label={l} />
      ))}
      <line x1={ox + 14} y1={oy + 86} x2={ox + 266} y2={oy + 86} stroke={T.hair} strokeWidth={1} />

      {/* channel strip separator */}
      <line x1={ox + 140} y1={oy + 96} x2={ox + 140} y2={oy + 410} stroke={T.hair} strokeWidth={1} strokeDasharray="2 4" />
      {[['HI', 'eq_high', 112], ['MID', 'eq_mid', 156], ['LOW', 'eq_low', 200]].map(([l, k, dy]) => (
        <Label key={k} x={ox + 140} y={oy + dy + 3} fill={T.sub}>{l}</Label>
      ))}

      {[{ num: 1, cx: c1 }, { num: 2, cx: c2 }].map(({ num, cx }) => (
        <g key={num}>
          {[['eq_high', 112], ['eq_mid', 156], ['eq_low', 200]].map(([k, dy]) => (
            <Knob key={k} cx={cx} cy={oy + dy} r={13} value={v(`deck${num}_${k}`)} pulseAt={p(`deck${num}_${k}`)} highlight={h(`deck${num}_${k}`)} detent />
          ))}
          <Knob cx={cx} cy={oy + 250} r={14} value={v(`deck${num}_filter`)} label="FILTER" pulseAt={p(`deck${num}_filter`)} highlight={h(`deck${num}_filter`)} detent />
          <Btn x={cx - 18} y={oy + 286} w={36} h={14} label="CUE" on={deckState[`d${num}`]?.channelCue}
               pulseAt={p(`deck${num}_headphone_cue`)} highlight={h(`deck${num}_headphone_cue`)} />
          <VFader x={cx - 11} y={oy + 312} w={22} h={102} value={v(`deck${num}_channel_fader`)} label={`CH ${num}`}
                  pulseAt={p(`deck${num}_channel_fader`)} highlight={h(`deck${num}_channel_fader`)} />
        </g>
      ))}

      <HFader x={ox + 48} y={oy + 444} w={184} h={18} value={v('crossfader')} label="CROSSFADER" pulseAt={p('crossfader')} highlight={h('crossfader')} />
    </g>
  )
}

function useTicker(active) {
  const [, setTick] = useState(0)
  useEffect(() => {
    if (!active) return
    const id = setInterval(() => setTick((t) => t + 1), 80)
    return () => clearInterval(id)
  }, [active])
}

// ── Top-level ────────────────────────────────────────────────────────────────
// `fill`: grow to the parent's height (parent must be a flex column with a height).
export default function DJ202Wireframe({ values = {}, pulses = {}, highlights = {}, deckState = { d1: {}, d2: {} }, className = '', style, fill = false }) {
  useTicker(Object.values(pulses).some((ts) => recently(ts, 800)))
  const VW = 1000
  const VH = 500

  return (
    <svg viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="xMidYMid meet" className={`${fill ? 'flex-1 min-h-0' : ''} ${className}`}
         style={{ display: 'block', width: '100%', height: fill ? '100%' : 'auto', ...style }} role="img" aria-label="DJ-202 controller, live">
      <defs>
        <pattern id="wf-dots" width="12" height="12" patternUnits="userSpaceOnUse">
          <circle cx="6" cy="6" r="0.7" fill={T.dot} />
        </pattern>
        <filter id="wf-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3.5" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <style>{`
          @keyframes wf-spin { to { transform: rotate(360deg); } }
          .wf-spin { animation: wf-spin 1.8s linear infinite; }
          @keyframes wf-ants { to { stroke-dashoffset: -18; } }
          .wf-ants { animation: wf-ants 0.9s linear infinite; }
          @media (prefers-reduced-motion: reduce) { .wf-spin, .wf-ants { animation: none; } }
        `}</style>
      </defs>

      {/* Chassis */}
      <rect x="1" y="1" width={VW - 2} height={VH - 2} rx="18" fill={T.chassis} stroke={T.edge} strokeWidth="1.2" />
      <rect x="9" y="9" width={VW - 18} height={VH - 18} rx="12" fill="url(#wf-dots)" stroke={T.hair} strokeWidth="1" />
      {[[22, 22], [VW - 22, 22], [22, VH - 22], [VW - 22, VH - 22]].map(([x, y]) => (
        <g key={`${x}-${y}`} stroke={T.sub} strokeWidth="0.8">
          <circle cx={x} cy={y} r="3.2" fill={T.chassis} />
          <line x1={x - 2} y1={y - 2} x2={x + 2} y2={y + 2} />
        </g>
      ))}
      {/* Section dividers */}
      {[346, 654].map((x) => (
        <line key={x} x1={x} x2={x} y1={20} y2={VH - 20} stroke={T.hair} strokeWidth="1" strokeDasharray="1 5" />
      ))}

      <Deck origin={[10, 8]} deck={1} side="L" values={values} pulses={pulses} highlights={highlights} deckState={deckState} />
      <Mixer origin={[360, 8]} values={values} pulses={pulses} highlights={highlights} deckState={deckState} />
      <Deck origin={[660, 8]} deck={2} side="R" values={values} pulses={pulses} highlights={highlights} deckState={deckState} />

    </svg>
  )
}
