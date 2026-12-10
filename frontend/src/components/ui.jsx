// Shared building blocks for the "hardware dark" UI: modules, LEDs, star keys and
// control glyphs. Colours come from tailwind.config.js; SVG needs raw values, so the
// few it uses are mirrored in COLORS.

export const COLORS = {
  chassis: '#070707',
  panel: '#1A1A1A',
  raised: '#242424',
  panel2: '#2B2B2B',
  panel3: '#363636',
  line: '#2B2B2B',
  line2: '#444444',
  fg: '#F2F2F0',
  dim: '#A3A3A0',
  faint: '#6A6A67',
  accent: '#F2F2F0',
  focus: '#8DB0E6',
  ok: '#8CC9A3',
  bad: '#E68C8C',
}

// ── Module ───────────────────────────────────────────────────────────────────
// `tag` renders as a mono label ("01 · TAG", num optional). tone, by priority:
// 'invert' (white hero, one per screen) > 'raised' > default panel > 'sunk'.
export function Module({ num, tag, right, className = '', children, tone, as: As = 'section', ...rest }) {
  const invert = tone === 'invert' || tone === 'accent'
  const toneCls = invert ? 'bg-fg text-onaccent border border-fg'
    : tone === 'raised' ? 'bg-raised border border-line2'
    : tone === 'sunk' ? 'bg-chassis border border-line'
    : 'bg-panel border border-line'
  const tagCls = invert ? 'text-onaccent/60' : 'text-dim'
  return (
    <As className={`rounded-xl p-5 ${toneCls} ${className}`} {...rest}>
      {(tag || right) && (
        <div className="flex items-center justify-between gap-3 mb-4 shrink-0">
          {tag && (
            <span className={`font-mono text-micro tracking-[0.08em] uppercase ${tagCls}`}>
              {num != null && <span className="opacity-60">{String(num).padStart(2, '0')} · </span>}{tag}
            </span>
          )}
          {right && <div className={`font-mono text-micro uppercase tracking-[0.06em] ${tagCls}`}>{right}</div>}
        </div>
      )}
      {children}
    </As>
  )
}

export function Led({ on, color = 'ok', pulse = false, className = '' }) {
  const c = on ? (color === 'focus' || color === 'accent' ? 'bg-focus' : color === 'bad' ? 'bg-bad' : 'bg-ok') : 'bg-line2'
  return <span aria-hidden="true" className={`inline-block w-2 h-2 rounded-full ${c} ${on && pulse ? 'animate-led' : ''} ${className}`} />
}

// Three dots — lit per star earned. `invert` for use on a white module.
export function Stars({ count = 0, size = 'sm', label = true, invert = false }) {
  const dim = size === 'lg' ? 'w-5 h-5' : size === 'md' ? 'w-3 h-3' : 'w-2 h-2'
  // Mastery (all three) lights green; partial progress stays white.
  const lit = invert ? 'bg-onaccent' : count >= 3 ? 'bg-ok' : 'bg-fg'
  const off = invert ? 'bg-onaccent/15' : 'bg-panel3'
  return (
    <span className={`inline-flex ${size === 'lg' ? 'gap-2' : 'gap-1'}`} role={label ? 'img' : undefined} aria-label={label ? `${count} of 3 stars` : undefined}>
      {[1, 2, 3].map((i) => (
        <span key={i} className={`inline-block ${dim} rounded-full ${i <= count ? lit : off}`} />
      ))}
    </span>
  )
}

export function Meter({ pct, className = '', color = 'bg-fg' }) {
  return (
    <div className={`h-1.5 bg-panel3 rounded-full overflow-hidden ${className}`}>
      <div className={`h-full rounded-full transition-[width] duration-500 ${color}`} style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
    </div>
  )
}

export function Loading({ children = 'Loading…' }) {
  return <p className="label text-center py-20">{children}</p>
}

// ── Control naming ───────────────────────────────────────────────────────────
export function controlShort(name = '') {
  if (name === 'crossfader') return 'XFADER'
  return name
    .replace(/^deck(\d)_/, 'D$1 ')
    .replace('eq_', '')
    .replace('channel_fader', 'fader')
    .replace('headphone_cue', 'hp cue')
    .replace('hot_cue_', 'cue ')
    .replace('pad_mode_', 'mode ')
    .replace(/_/g, ' ')
    .toUpperCase()
}

export function deckOf(name = '') {
  const m = name.match(/^deck(\d)_/)
  return m ? Number(m[1]) : null
}

// Decks aren't colour-coded in the mono theme (colour is reserved for meaning);
// kept as a hook so lanes/labels have one place to change.
export function deckColor() {
  return COLORS.fg
}

export function controlKind(name = '') {
  if (name === 'crossfader') return 'hfader'
  if (/channel_fader|pitch/.test(name)) return 'vfader'
  if (/eq_|filter|fx_knob|gain/.test(name)) return 'knob'
  return 'button'
}

// Target zone (0–127) a condition asks for; null when it's a movement, not a place.
export function zoneFor(condition) {
  switch (condition) {
    case 'reaches_minimum': return [0, 10]
    case 'reaches_maximum': return [117, 127]
    case 'at_center': return [50, 77]
    default: return null
  }
}

export function conditionVerb(condition) {
  return {
    reaches_minimum: 'All the way down',
    reaches_maximum: 'All the way up',
    at_center: 'Bring it to centre',
    pressed: 'Press',
    toggled_on: 'Switch on',
    toggled_off: 'Switch off',
    increases: 'Push it up',
    decreases: 'Pull it down',
    increases_from_minimum: 'Bring it up from zero',
  }[condition] || 'Move'
}

// ── Control glyph — one big physical control with its target zone ────────────
const polar = (cx, cy, r, deg) => {
  const rad = ((deg - 90) * Math.PI) / 180
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)]
}
const arc = (cx, cy, r, a0, a1) => {
  const [x1, y1] = polar(cx, cy, r, a0)
  const [x2, y2] = polar(cx, cy, r, a1)
  return `M ${x1} ${y1} A ${r} ${r} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} 1 ${x2} ${y2}`
}
const toAngle = (v) => -135 + (Math.max(0, Math.min(127, v)) / 127) * 270

export function ControlGlyph({ control, value, condition, size = 180, active = true }) {
  const kind = controlKind(control)
  const zone = zoneFor(condition)
  const v = value ?? null
  const inZone = zone && v != null && v >= zone[0] && v <= zone[1]
  const fill = active ? COLORS.fg : COLORS.panel3
  const label = `${controlShort(control)} ${v == null ? '— no reading yet' : `at ${v}`}${zone ? `, target ${zone[0]}–${zone[1]}` : ''}`

  if (kind === 'knob') {
    const c = size / 2
    const r = size * 0.34
    return (
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label}>
        <path d={arc(c, c, r + 16, -135, 135)} fill="none" stroke={COLORS.line} strokeWidth="5" strokeLinecap="round" />
        {zone && <path d={arc(c, c, r + 16, toAngle(zone[0]), toAngle(zone[1]))} fill="none" stroke={COLORS.focus} strokeWidth="5" strokeLinecap="round" />}
        <circle cx={c} cy={c} r={r} fill={inZone ? COLORS.ok : fill} />
        {v != null && (
          <line x1={c} y1={c} x2={c} y2={c - r + 8} stroke={COLORS.chassis} strokeWidth="7" strokeLinecap="round"
                transform={`rotate(${toAngle(v)} ${c} ${c})`} style={{ transition: 'transform 120ms linear' }} />
        )}
        <circle cx={c} cy={c} r={size * 0.05} fill={COLORS.chassis} />
      </svg>
    )
  }

  if (kind === 'vfader' || kind === 'hfader') {
    const horiz = kind === 'hfader'
    const L = size
    const T = 26
    const pos = (val) => (horiz ? (val / 127) * (L - 40) + 20 : (1 - val / 127) * (L - 40) + 20)
    const w = horiz ? L : 90
    const h = horiz ? 90 : L
    const cx = w / 2
    const cy = h / 2
    return (
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label}>
        {horiz ? (
          <>
            <rect x="14" y={cy - T / 2} width={L - 28} height={T} rx={T / 2} fill={COLORS.panel2} />
            {zone && <rect x={pos(zone[0]) - 6} y={cy - T / 2 - 6} width={pos(zone[1]) - pos(zone[0]) + 12} height={T + 12} rx="8" fill="none" stroke={COLORS.focus} strokeWidth="3" />}
            {v != null && <circle cx={pos(v)} cy={cy} r={T / 2 + 6} fill={inZone ? COLORS.ok : fill} style={{ transition: 'cx 120ms linear' }} />}
          </>
        ) : (
          <>
            <rect x={cx - T / 2} y="14" width={T} height={L - 28} rx={T / 2} fill={COLORS.panel2} />
            {zone && <rect x={cx - T / 2 - 6} y={pos(zone[1]) - 6} width={T + 12} height={pos(zone[0]) - pos(zone[1]) + 12} rx="8" fill="none" stroke={COLORS.focus} strokeWidth="3" />}
            {v != null && <rect x={cx - 30} y={pos(v) - 10} width="60" height="20" rx="5" fill={inZone ? COLORS.ok : fill} style={{ transition: 'y 120ms linear' }} />}
          </>
        )}
      </svg>
    )
  }

  // Button
  const lit = v != null && v > 0
  const s = size * 0.62
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={controlShort(control)}>
      <rect x={(size - s) / 2} y={(size - s) / 2} width={s} height={s} rx="16" fill={lit ? COLORS.ok : fill} />
      <rect x={(size - s) / 2 + 10} y={(size - s) / 2 + 10} width={s - 20} height={s - 20} rx="10" fill="none" stroke={COLORS.chassis} strokeOpacity="0.35" strokeWidth="3" />
    </svg>
  )
}
