// Illustrations for lesson theory. Most techniques read best as automation lanes
// (what each control does over a few bars); a handful get a bespoke diagram.
// White = outgoing / Deck 1, blue = incoming / Deck 2, red = problem zone.
import { COLORS } from './ui'

const W = 720
const MONO = '"Geist Mono Variable", ui-monospace, monospace'
const TONE = { a: COLORS.fg, b: COLORS.focus, bad: COLORS.bad, ok: COLORS.ok, dim: COLORS.dim }

function Txt({ x, y, children, anchor = 'start', fill = COLORS.dim, size = 10, weight }) {
  return <text x={x} y={y} fill={fill} fontSize={size} fontFamily={MONO} textAnchor={anchor} letterSpacing="0.6" fontWeight={weight}>{children}</text>
}

// ── Automation lanes ────────────────────────────────────────────────────────
function Lanes({ bars = 8, lanes, markers = [] }) {
  const LX = 112
  const LH = 44
  const top = 22
  const H = top + lanes.length * LH + 6
  const x = (t) => LX + (t / bars) * (W - LX - 8)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block" role="img" aria-label="Automation diagram">
      {Array.from({ length: bars + 1 }, (_, i) => (
        <g key={i}>
          <line x1={x(i)} x2={x(i)} y1={top - 4} y2={H - 6} stroke={i % 4 === 0 ? COLORS.line2 : COLORS.line} strokeWidth="1" />
          {i < bars && (bars <= 16 || i % 4 === 0) && <Txt x={x(i) + 4} y={top - 8} size={9}>{i + 1}</Txt>}
        </g>
      ))}
      {lanes.map((ln, i) => {
        const y0 = top + i * LH
        const base = y0 + LH - 8
        const pts = ln.pts.map(([t, v]) => [x(t), base - v * (LH - 16)])
        const d = pts.map(([px, py], j) => `${j ? 'L' : 'M'} ${px} ${py}`).join(' ')
        const c = TONE[ln.tone || 'a']
        return (
          <g key={ln.label}>
            <Txt x={0} y={y0 + LH / 2 + 2} fill={c} size={10} weight="600">{ln.label}</Txt>
            <line x1={LX} x2={W - 8} y1={base} y2={base} stroke={COLORS.line2} strokeWidth="1" />
            <path d={`${d} L ${pts[pts.length - 1][0]} ${base} L ${pts[0][0]} ${base} Z`} fill={c} opacity="0.1" />
            <path d={d} fill="none" stroke={c} strokeWidth="2" strokeLinejoin="round" strokeDasharray={ln.dash ? '5 4' : undefined} />
          </g>
        )
      })}
      {markers.map((m) => (
        <g key={m.label}>
          <line x1={x(m.at)} x2={x(m.at)} y1={top - 4} y2={H - 6} stroke={COLORS.ok} strokeWidth="1.5" strokeDasharray="3 3" />
          <rect x={x(m.at) - 2} y={H - 22} width={m.label.length * 6.6 + 12} height={16} rx="3" fill={COLORS.chassis} />
          <Txt x={x(m.at) + 4} y={H - 10} fill={COLORS.ok} size={9.5}>{m.label}</Txt>
        </g>
      ))}
    </svg>
  )
}

// ── Bespoke diagrams ────────────────────────────────────────────────────────
function Layout() {
  const box = (x, w, label, sub, hl) => (
    <g>
      <rect x={x} y={20} width={w} height={150} rx={10} fill="none" stroke={hl ? COLORS.focus : COLORS.line2} strokeWidth="1.5" />
      <Txt x={x + 12} y={40} fill={hl ? COLORS.focus : COLORS.fg} weight="600">{label}</Txt>
      <Txt x={x + 12} y={56} size={9}>{sub}</Txt>
    </g>
  )
  return (
    <svg viewBox={`0 0 ${W} 190`} className="w-full h-auto block" role="img" aria-label="Controller layout: deck, mixer, deck">
      {box(8, 250, 'DECK 1', 'TRACK A · JOG · PADS')}
      {box(270, 180, 'MIXER', 'EQ · FILTER · FADERS', true)}
      {box(462, 250, 'DECK 2', 'TRACK B · JOG · PADS')}
      {[133, 587].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy={112} r={42} fill="none" stroke={COLORS.fg} strokeWidth="1.5" />
          <circle cx={cx} cy={112} r={24} fill="none" stroke={COLORS.line2} />
          <line x1={cx} y1={70} x2={cx} y2={80} stroke={COLORS.fg} strokeWidth="1.5" />
        </g>
      ))}
      {[310, 410].map((cx) => (
        <g key={cx}>
          {[78, 100, 122].map((cy) => <circle key={cy} cx={cx} cy={cy} r={7} fill="none" stroke={COLORS.fg} />)}
          <line x1={cx} y1={134} x2={cx} y2={150} stroke={COLORS.line2} strokeWidth="2" />
          <rect x={cx - 6} y={138} width={12} height={6} rx={1} fill={COLORS.fg} />
        </g>
      ))}
      <line x1={330} y1={160} x2={390} y2={160} stroke={COLORS.line2} strokeWidth="2" />
      <rect x={354} y={155} width={12} height={10} rx={1} fill={COLORS.focus} />
    </svg>
  )
}

function Xfader() {
  const L = 120, Rr = 600, top = 24, base = 140
  const x = (p) => L + p * (Rr - L)
  const y = (v) => base - v * (base - top)
  return (
    <svg viewBox={`0 0 ${W} 200`} className="w-full h-auto block" role="img" aria-label="Crossfader curves">
      <Txt x={0} y={y(1) + 4}>FULL</Txt><Txt x={0} y={y(0) + 4}>SILENT</Txt>
      <line x1={L} x2={Rr} y1={base} y2={base} stroke={COLORS.line2} />
      <path d={`M ${x(0)} ${y(1)} L ${x(0.5)} ${y(1)} L ${x(1)} ${y(0)}`} fill="none" stroke={COLORS.fg} strokeWidth="2" />
      <path d={`M ${x(0)} ${y(0)} L ${x(0.5)} ${y(1)} L ${x(1)} ${y(1)}`} fill="none" stroke={COLORS.focus} strokeWidth="2" strokeDasharray="6 4" />
      <Txt x={x(0.02)} y={y(1) - 8} fill={COLORS.fg}>DECK 1</Txt>
      <Txt x={x(0.98)} y={y(1) - 8} fill={COLORS.focus} anchor="end">DECK 2</Txt>
      {/* the fader itself */}
      <line x1={L} x2={Rr} y1={176} y2={176} stroke={COLORS.line2} strokeWidth="3" strokeLinecap="round" />
      {[0, 0.5, 1].map((p, i) => (
        <g key={p}>
          <rect x={x(p) - 8} y={168} width={16} height={16} rx={2} fill={i === 1 ? COLORS.fg : 'none'} stroke={COLORS.fg} strokeWidth="1.5" />
          <Txt x={x(p)} y={160} anchor="middle" size={9}>{['LEFT', 'CENTRE', 'RIGHT'][i]}</Txt>
        </g>
      ))}
    </svg>
  )
}

function Spectrum({ focus }) {
  const L = 40, Rr = 700, base = 150
  const bands = [
    { k: 'low', label: 'LOW', sub: 'KICK · BASS', x0: L, x1: 250 },
    { k: 'mid', label: 'MID', sub: 'VOCALS · SYNTHS', x0: 250, x1: 480 },
    { k: 'high', label: 'HIGH', sub: 'HATS · AIR', x0: 480, x1: Rr },
  ]
  return (
    <svg viewBox={`0 0 ${W} 190`} className="w-full h-auto block" role="img" aria-label="Frequency bands">
      {bands.map((b) => {
        const hl = !focus || focus === b.k
        const c = focus === b.k ? COLORS.focus : COLORS.fg
        const mid = (b.x0 + b.x1) / 2
        return (
          <g key={b.k} opacity={hl ? 1 : 0.35}>
            <path d={`M ${b.x0} ${base} C ${b.x0 + 40} ${base}, ${mid - 60} 40, ${mid} 40 S ${b.x1 - 40} ${base}, ${b.x1} ${base}`} fill={c} opacity="0.1" />
            <path d={`M ${b.x0} ${base} C ${b.x0 + 40} ${base}, ${mid - 60} 40, ${mid} 40 S ${b.x1 - 40} ${base}, ${b.x1} ${base}`} fill="none" stroke={c} strokeWidth="2" />
            <Txt x={mid} y={30} anchor="middle" fill={c} weight="600">{b.label}</Txt>
            <Txt x={mid} y={172} anchor="middle" size={9}>{b.sub}</Txt>
          </g>
        )
      })}
      <line x1={L} x2={Rr} y1={base} y2={base} stroke={COLORS.line2} />
      <Txt x={L} y={186} size={8.5}>20 HZ</Txt><Txt x={Rr} y={186} size={8.5} anchor="end">20 KHZ</Txt>
    </svg>
  )
}

function Levels() {
  const seg = (x, n, label, c) => (
    <g>
      {Array.from({ length: 14 }, (_, i) => {
        const on = i < n
        const red = i >= 12
        return <rect key={i} x={x} y={160 - i * 10} width={34} height={7} rx={1.5} fill={on ? (red ? COLORS.bad : c) : COLORS.panel3} />
      })}
      <Txt x={x + 17} y={184} anchor="middle" fill={c}>{label}</Txt>
    </g>
  )
  return (
    <svg viewBox={`0 0 ${W} 192`} className="w-full h-auto block" role="img" aria-label="Level meters with unity line">
      {seg(200, 11, 'DECK 1', COLORS.fg)}
      {seg(260, 11, 'DECK 2', COLORS.focus)}
      {seg(460, 13, 'TOO HOT', COLORS.dim)}
      <line x1={180} x2={320} y1={57} y2={57} stroke={COLORS.ok} strokeDasharray="4 3" />
      <Txt x={330} y={60} fill={COLORS.ok}>MATCHED · UNITY</Txt>
      <line x1={440} x2={520} y1={37} y2={37} stroke={COLORS.bad} strokeDasharray="4 3" />
      <Txt x={530} y={40} fill={COLORS.bad}>CLIPPING</Txt>
    </svg>
  )
}

function Clash() {
  const wave = (amp, phase) =>
    Array.from({ length: 121 }, (_, i) => {
      const x = 40 + i * 5.5
      return `${i ? 'L' : 'M'} ${x} ${95 - amp * Math.sin(i / 6 + phase)}`
    }).join(' ')
  return (
    <svg viewBox={`0 0 ${W} 190`} className="w-full h-auto block" role="img" aria-label="Two bass lines adding up">
      <rect x={40} y={10} width={665} height={24} fill={COLORS.bad} opacity="0.12" />
      <rect x={40} y={156} width={665} height={24} fill={COLORS.bad} opacity="0.12" />
      <Txt x={48} y={26} fill={COLORS.bad}>MUDDY · DISTORTED · TOO LOUD</Txt>
      <path d={wave(40, 0)} fill="none" stroke={COLORS.fg} strokeWidth="1.5" opacity=".7" />
      <path d={wave(40, 0.6)} fill="none" stroke={COLORS.focus} strokeWidth="1.5" opacity=".7" />
      <path d={wave(76, 0.3)} fill="none" stroke={COLORS.bad} strokeWidth="2" />
      <Txt x={705} y={110} anchor="end" fill={COLORS.bad}>SUM</Txt>
    </svg>
  )
}

function FilterSweep() {
  const curve = (fc, c, op) => (
    <path d={`M 40 60 L ${fc - 60} 60 C ${fc} 60, ${fc + 10} 70, ${fc + 50} 160`} fill="none" stroke={c} strokeWidth="2" opacity={op} />
  )
  return (
    <svg viewBox={`0 0 ${W} 190`} className="w-full h-auto block" role="img" aria-label="Filter sweep">
      {curve(620, COLORS.fg, 1)}
      {curve(460, COLORS.fg, 0.55)}
      {curve(300, COLORS.fg, 0.3)}
      {curve(160, COLORS.focus, 1)}
      <path d="M 600 40 L 200 40" stroke={COLORS.focus} strokeWidth="1.5" markerEnd="url(#arr)" />
      <defs><marker id="arr" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8z" fill={COLORS.focus} /></marker></defs>
      <Txt x={400} y={32} anchor="middle" fill={COLORS.focus}>TURN THE FILTER — HIGHS FALL AWAY</Txt>
      <line x1={40} x2={705} y1={160} y2={160} stroke={COLORS.line2} />
      <Txt x={40} y={180} size={8.5}>LOW FREQ</Txt><Txt x={705} y={180} size={8.5} anchor="end">HIGH FREQ</Txt>
    </svg>
  )
}

// Deterministic pseudo-waveform.
const WAVE = Array.from({ length: 96 }, (_, i) => 0.25 + 0.75 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.37)))
function Waveform({ mode }) {
  const x = (i) => 30 + i * 7.1
  const drop = 48
  return (
    <svg viewBox={`0 0 ${W} 190`} className="w-full h-auto block" role="img" aria-label="Waveform">
      {(mode === 'double' ? [0, 1] : [0]).map((row) => {
        const cy = mode === 'double' ? 60 + row * 76 : 100
        const amp = mode === 'double' ? 28 : 52
        return WAVE.map((v, i) => {
          const loud = mode === 'double' ? (i >= drop ? 1 : 0.45) : 1
          const h = v * amp * loud
          const inLoop = mode === 'loop' && i >= 40 && i < 56
          const c = row === 1 ? COLORS.focus : inLoop ? COLORS.focus : COLORS.fg
          return <rect key={`${row}-${i}`} x={x(i)} y={cy - h} width={4} height={h * 2} rx={1} fill={c} opacity={mode === 'loop' && !inLoop ? 0.35 : 0.85} />
        })
      })}
      {mode === 'cues' && [6, 30, 48, 72].map((i, n) => (
        <g key={i}>
          <line x1={x(i)} x2={x(i)} y1={30} y2={170} stroke={COLORS.focus} strokeWidth="1.5" />
          <rect x={x(i)} y={22} width={18} height={16} rx={2} fill={COLORS.focus} />
          <Txt x={x(i) + 9} y={34} anchor="middle" fill={COLORS.chassis} weight="700">{n + 1}</Txt>
        </g>
      ))}
      {mode === 'loop' && (
        <g>
          <path d={`M ${x(40)} 30 L ${x(40)} 22 L ${x(56)} 22 L ${x(56)} 30`} fill="none" stroke={COLORS.focus} strokeWidth="1.5" />
          <path d={`M ${x(56) - 4} 172 C ${x(52)} 186, ${x(44)} 186, ${x(40) + 4} 172`} fill="none" stroke={COLORS.focus} strokeWidth="1.5" markerEnd="url(#arr2)" />
          <defs><marker id="arr2" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8z" fill={COLORS.focus} /></marker></defs>
          <Txt x={x(40)} y={16} fill={COLORS.focus}>LOOP IN</Txt>
          <Txt x={x(56)} y={16} fill={COLORS.focus} anchor="end">LOOP OUT</Txt>
        </g>
      )}
      {mode === 'double' && (
        <g>
          <line x1={x(drop)} x2={x(drop)} y1={18} y2={180} stroke={COLORS.ok} strokeWidth="1.5" strokeDasharray="3 3" />
          <Txt x={x(drop) + 6} y={182} fill={COLORS.ok}>BOTH DROPS LAND TOGETHER</Txt>
        </g>
      )}
    </svg>
  )
}

function Phrase() {
  const cw = 19.5
  return (
    <svg viewBox={`0 0 ${W} 150`} className="w-full h-auto block" role="img" aria-label="32 bars in four 8-bar phrases">
      {Array.from({ length: 32 }, (_, i) => {
        const ph = Math.floor(i / 8)
        const x = 30 + i * cw + ph * 10
        return <rect key={i} x={x} y={50} width={cw - 4} height={40} rx={2} fill={ph === 0 ? COLORS.fg : ph === 3 ? COLORS.focus : COLORS.panel3} opacity={ph === 0 || ph === 3 ? 0.85 : 1} />
      })}
      {['HIGHS', 'MIDS', 'LOWS', 'FADE OUT'].map((t, ph) => (
        <g key={t}>
          <Txt x={30 + ph * (8 * cw + 10)} y={40}>PHRASE {ph + 1} · BARS {ph * 8 + 1}–{ph * 8 + 8}</Txt>
          <Txt x={30 + ph * (8 * cw + 10)} y={112} fill={COLORS.fg}>SWAP {t}</Txt>
        </g>
      ))}
    </svg>
  )
}

function Echo() {
  return (
    <svg viewBox={`0 0 ${W} 170`} className="w-full h-auto block" role="img" aria-label="Echo tail">
      {Array.from({ length: 8 }, (_, i) => {
        const h = 110 * Math.pow(0.68, i)
        return <rect key={i} x={60 + i * 80} y={140 - h} width={18} height={h} rx={2} fill={i ? COLORS.focus : COLORS.fg} opacity={i ? 0.9 - i * 0.09 : 1} />
      })}
      <line x1={40} x2={705} y1={140} y2={140} stroke={COLORS.line2} />
      <Txt x={60} y={160} fill={COLORS.fg}>LAST BEAT</Txt>
      <Txt x={140} y={160} fill={COLORS.focus}>ECHOES DECAY WHILE THE NEXT TRACK COMES IN</Txt>
    </svg>
  )
}

// ── Per-lesson spec ─────────────────────────────────────────────────────────
const ramp = (a, b, v0, v1, bars = 8) => [[0, v0], [a, v0], [b, v1], [bars, v1]]

const ART = {
  1: { kind: 'layout' },
  2: { kind: 'xfader' },
  3: { kind: 'levels' },
  4: { kind: 'spectrum' },
  5: { kind: 'levels' },
  6: { kind: 'lanes', bars: 8, lanes: [{ label: 'D1 VOLUME', pts: ramp(4, 4, 1, 0) }, { label: 'D2 VOLUME', pts: ramp(4, 4, 0, 1), tone: 'b' }], markers: [{ at: 4, label: 'CUT ON THE PHRASE' }] },
  7: { kind: 'lanes', bars: 8, lanes: [{ label: 'D1 VOLUME', pts: ramp(2, 7, 1, 0) }, { label: 'D2 VOLUME', pts: ramp(1, 6, 0, 1), tone: 'b' }] },
  8: { kind: 'clash' },
  9: { kind: 'lanes', bars: 8, lanes: [{ label: 'D2 FADER', pts: ramp(0, 3, 0, 1), tone: 'b' }, { label: 'D1 LOW EQ', pts: ramp(4, 4, 0.5, 0) }, { label: 'D2 LOW EQ', pts: ramp(4, 4, 0, 0.5), tone: 'b' }], markers: [{ at: 4, label: 'SWAP' }] },
  10: { kind: 'filter' },
  11: { kind: 'lanes', bars: 16, lanes: [{ label: 'D2 FADER', pts: ramp(0, 4, 0, 1, 16), tone: 'b' }, { label: 'D1 FILTER', pts: ramp(4, 8, 0.5, 0.05, 16) }, { label: 'BASS SWAP', pts: [[0, 0.5], [8, 0.5], [8, 0], [16, 0]] }, { label: 'D1 FADER', pts: ramp(10, 15, 1, 0, 16) }], markers: [{ at: 8, label: 'SWAP' }] },
  12: { kind: 'wave', mode: 'cues' },
  13: { kind: 'wave', mode: 'loop' },
  14: { kind: 'lanes', bars: 8, lanes: [{ label: 'D1 HIGH EQ', pts: ramp(1, 5, 0.5, 0) }, { label: 'D1 FADER', pts: ramp(5, 8, 1, 0) }] },
  15: { kind: 'lanes', bars: 16, lanes: [{ label: 'PREP', pts: [[0, 0], [2, 1], [4, 1], [4, 0], [16, 0]], tone: 'dim' }, { label: 'BLEND', pts: ramp(4, 8, 0, 1, 16), tone: 'b' }, { label: 'SWAP', pts: [[0, 0], [10, 0], [10, 1], [16, 1]] }, { label: 'EXIT', pts: ramp(12, 16, 1, 0, 16) }], markers: [{ at: 10, label: 'SWAP' }] },
  16: { kind: 'spectrum', focus: 'mid' },
  17: { kind: 'lanes', bars: 8, lanes: [{ label: 'FILTER', pts: [[0, 0.5], [1, 0.5], [3.9, 0.95], [4, 0.5], [5, 0.5], [7.9, 0.95], [8, 0.5]] }], markers: [{ at: 4, label: 'SNAP BACK' }] },
  18: { kind: 'lanes', bars: 8, lanes: [{ label: 'XFADER', pts: [[0, 0.5], [8, 0.5]], tone: 'dim', dash: true }, { label: 'D1 FADER', pts: ramp(3, 8, 1, 0) }, { label: 'D2 FADER', pts: ramp(0, 4, 0, 1), tone: 'b' }] },
  19: { kind: 'lanes', bars: 12, lanes: [{ label: 'D1 HIGH', pts: ramp(1, 3, 0.5, 0, 12) }, { label: 'D1 MID', pts: ramp(4, 6, 0.5, 0, 12) }, { label: 'D1 LOW', pts: ramp(7, 9, 0.5, 0, 12) }, { label: 'D1 FADER', pts: ramp(9, 12, 1, 0, 12) }] },
  20: { kind: 'lanes', bars: 8, lanes: [{ label: 'D2 HIGH', pts: ramp(2, 3, 0, 0.5), tone: 'b' }, { label: 'D2 MID', pts: ramp(4, 5, 0, 0.5), tone: 'b' }, { label: 'D2 LOW', pts: ramp(6, 6, 0, 0.5), tone: 'b' }], markers: [{ at: 6, label: 'IMPACT' }] },
  21: { kind: 'lanes', bars: 8, lanes: [{ label: 'FILTER', pts: [[0, 0.5], [1, 0.5], [6, 0.1], [6, 0.5], [8, 0.5]] }, { label: 'LOW EQ', pts: [[0, 0.5], [2, 0.5], [2.5, 0], [6, 0], [6, 0.5], [8, 0.5]] }], markers: [{ at: 6, label: 'RELEASE' }] },
  22: { kind: 'lanes', bars: 8, lanes: [{ label: 'D2 VOLUME', pts: ramp(2, 7, 1, 0), tone: 'b' }, { label: 'D1 VOLUME', pts: ramp(1, 6, 0, 1) }] },
  23: { kind: 'lanes', bars: 16, lanes: [{ label: 'D2 FADER', pts: ramp(0, 4, 0, 1, 16), tone: 'b' }, { label: 'D1 HIGH', pts: ramp(4, 6, 0.5, 0, 16) }, { label: 'BASS SWAP', pts: [[0, 0.5], [8, 0.5], [8, 0], [16, 0]] }, { label: 'D1 FADER', pts: ramp(12, 16, 1, 0, 16) }], markers: [{ at: 8, label: 'SWAP' }] },
  24: { kind: 'echo' },
  25: { kind: 'phrase' },
  26: { kind: 'wave', mode: 'double' },
  27: { kind: 'lanes', bars: 8, lanes: [{ label: 'FILTER', pts: [[0, 0.5], [1, 0.5], [4, 0.95], [4.1, 0.5], [8, 0.5]] }, { label: 'ECHO FX', pts: [[0, 0], [3, 0], [3, 1], [5, 1], [5, 0], [8, 0]], tone: 'b' }], markers: [{ at: 4, label: 'SNAP' }] },
  28: { kind: 'lanes', bars: 16, lanes: [{ label: 'DECK 1', pts: [[0, 1], [4, 1], [7, 0], [10, 0], [13, 1], [16, 1]] }, { label: 'DECK 2', pts: [[0, 0], [3, 0], [6, 1], [11, 1], [14, 0], [16, 0]], tone: 'b' }], markers: [{ at: 5, label: 'A→B' }, { at: 12, label: 'B→A' }] },
}

export default function TheoryArt({ lessonId }) {
  const a = ART[lessonId]
  if (!a) return null
  switch (a.kind) {
    case 'layout': return <Layout />
    case 'xfader': return <Xfader />
    case 'levels': return <Levels />
    case 'spectrum': return <Spectrum focus={a.focus} />
    case 'clash': return <Clash />
    case 'filter': return <FilterSweep />
    case 'wave': return <Waveform mode={a.mode} />
    case 'phrase': return <Phrase />
    case 'echo': return <Echo />
    default: return <Lanes {...a} />
  }
}
