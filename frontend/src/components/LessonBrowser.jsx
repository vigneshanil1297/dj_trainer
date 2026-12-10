import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Stars, Loading } from './ui'
import { Icon, LessonIcon } from './icons'

// ─── Layout ───────────────────────────────────────────────────────────────
// One horizontal band per phase; inside a band lessons flow left → right by
// prerequisite depth. Columns line up across bands, so column gaps and band gaps
// are free corridors — every connector is routed through them and never crosses
// a node.
const NODE_W = 228
const NODE_H = 116
const COL_GAP = 64
const STACK_GAP = 14
const BAND_GAP = 60
const LABEL_W = 168
const PAD_Y = 28
const PAD_R = COL_GAP / 2 + 12
const R = 9 // connector corner radius

function buildLayout(nodes, edges) {
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]))
  const prereqs = {}
  const succs = {}
  for (const e of edges) {
    ;(prereqs[e.to] ||= []).push(e.from)
    ;(succs[e.from] ||= []).push(e.to)
  }
  const phaseIds = [...new Set(nodes.map((n) => n.phase))].sort((a, b) => a - b)

  const col = {}
  const bands = []
  let maxCols = 0
  for (const pid of phaseIds) {
    const members = nodes.filter((n) => n.phase === pid).sort((a, b) => a.order_in_phase - b.order_in_phase)
    const inBand = (id) => byId[id]?.phase === pid
    // ASAP depth from in-band prerequisites…
    const depth = {}
    const d = (id) => (depth[id] ??= Math.max(0, ...(prereqs[id] || []).filter(inBand).map((p) => d(p) + 1)))
    members.forEach((n) => d(n.id))
    const maxD = Math.max(...members.map((n) => depth[n.id]))
    // …then pushed as late as possible, so in-band edges only join adjacent columns.
    const late = {}
    const l = (id) => {
      if (late[id] != null) return late[id]
      const s = (succs[id] || []).filter(inBand)
      return (late[id] = s.length ? Math.min(...s.map((x) => l(x) - 1)) : maxD)
    }
    members.forEach((n) => { col[n.id] = l(n.id) })
    const cols = maxD + 1
    maxCols = Math.max(maxCols, cols)
    const stacks = Array.from({ length: cols }, (_, c) => members.filter((n) => col[n.id] === c))
    const rows = Math.max(...stacks.map((s) => s.length))
    bands.push({ pid, name: members[0].phase_name, members, stacks, rows })
  }

  const pos = {}
  let y = PAD_Y
  for (const b of bands) {
    b.y = y
    b.h = b.rows * NODE_H + (b.rows - 1) * STACK_GAP
    b.stacks.forEach((stack, c) => {
      const sh = stack.length * NODE_H + (stack.length - 1) * STACK_GAP
      stack.forEach((n, i) => {
        pos[n.id] = { x: LABEL_W + c * (NODE_W + COL_GAP), y: y + (b.h - sh) / 2 + i * (NODE_H + STACK_GAP), band: b }
      })
    })
    y += b.h + BAND_GAP
  }
  const width = LABEL_W + maxCols * NODE_W + (maxCols - 1) * COL_GAP + PAD_R
  const height = y - BAND_GAP + PAD_Y
  return { pos, bands, width, height }
}

// Orthogonal polyline → path with rounded corners.
function rounded(pts) {
  let d = `M ${pts[0][0]} ${pts[0][1]}`
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i - 1]
    const [x, y] = pts[i]
    const [nx, ny] = pts[i + 1]
    const r = Math.min(R, Math.hypot(x - px, y - py) / 2, Math.hypot(nx - x, ny - y) / 2)
    const ax = x - Math.sign(x - px) * r
    const ay = y - Math.sign(y - py) * r
    const bx = x + Math.sign(nx - x) * r
    const by = y + Math.sign(ny - y) * r
    d += ` L ${ax} ${ay} Q ${x} ${y} ${bx} ${by}`
  }
  const [lx, ly] = pts[pts.length - 1]
  return d + ` L ${lx} ${ly}`
}

function edgePath(s, t) {
  const sy = s.y + NODE_H / 2
  const ty = t.y + NODE_H / 2
  const sx = s.x + NODE_W
  const xR = sx + COL_GAP / 2
  const xL = t.x - COL_GAP / 2
  if (s.band === t.band) return rounded([[sx, sy], [xR, sy], [xR, ty], [t.x, ty]])
  // Down the column gap after the source, along the gap above the target's band,
  // down the column gap before the target.
  const gapY = t.band.y - BAND_GAP / 2
  return rounded([[sx, sy], [xR, sy], [xR, gapY], [xL, gapY], [xL, ty], [t.x, ty]])
}

// ─── Node ─────────────────────────────────────────────────────────────────
function Node({ node, p }) {
  const { state, is_boss, stars, title, subtitle, xp_reward, estimated_minutes } = node
  const locked = state === 'locked'
  const open = state === 'available'

  const look = locked
    ? 'bg-chassis stripe-locked border-line text-faint cursor-not-allowed'
    : open
    ? 'bg-panel2 border-focus hover:bg-panel3 shadow-[0_0_0_4px_rgba(141,176,230,0.12)]'
    : 'bg-panel2 border-line2 hover:bg-panel3'

  const content = (
    <div className={`absolute rounded-xl border transition-colors duration-150 select-none ${look}`}
         style={{ left: p.x, top: p.y, width: NODE_W, height: NODE_H }}>
      <div className="px-3.5 pt-3 pb-3 h-full flex flex-col">
        <div className="flex items-start justify-between">
          <LessonIcon id={node.id} size={28} strokeWidth={1.4} className={locked ? 'text-faint' : open ? 'text-focus' : 'text-fg'} />
          <div className="flex items-center gap-2">
            <span className={`font-mono text-micro tracking-[0.06em] ${locked ? 'text-faint' : 'text-dim'}`}>
              {is_boss ? 'BOSS · ' : ''}{String(node.id).padStart(2, '0')}
            </span>
            {locked ? <Icon name="lock" size={13} className="text-faint" /> : <Stars count={stars} />}
          </div>
        </div>
        <div className="mt-2 leading-tight min-w-0">
          <div className={`text-[15px] font-semibold tracking-[-0.015em] truncate ${locked ? 'text-dim' : 'text-fg'}`}>{title}</div>
          <div className={`text-xs truncate mt-0.5 ${locked ? 'text-faint' : 'text-dim'}`}>{subtitle}</div>
        </div>
        <div className={`mt-auto flex items-center gap-4 text-sm font-medium ${locked ? 'text-faint' : 'text-fg/90'}`}>
          <span className="flex items-center gap-1.5"><Icon name="clock" size={15} className="opacity-60" />{estimated_minutes} min</span>
          <span className="flex items-center gap-1.5"><Icon name="bolt" size={15} className="opacity-60" />{xp_reward} XP</span>
        </div>
      </div>
    </div>
  )

  if (locked) return <div aria-label={`${title} (locked)`}>{content}</div>
  return <Link to={`/lessons/${node.id}`} aria-label={title}>{content}</Link>
}

// ─── Main view ────────────────────────────────────────────────────────────
export default function LessonBrowser() {
  const [tree, setTree] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/skill-tree')
      .then((r) => r.json())
      .then((data) => { setTree(data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  const layout = useMemo(() => (tree ? buildLayout(tree.nodes, tree.edges) : null), [tree])

  if (loading) return <Loading>Loading skill tree…</Loading>
  if (!tree || !layout) return <Loading>Skill tree unavailable — is the backend running?</Loading>

  const byId = Object.fromEntries(tree.nodes.map((n) => [n.id, n]))
  const totalCompleted = tree.nodes.filter((n) => n.state === 'completed').length
  const totalAvailable = tree.nodes.filter((n) => n.state === 'available').length
  // Locked edges first so lit ones draw on top where corridors are shared.
  const edges = [...tree.edges]
    .map((e) => ({ ...e, kind: byId[e.to]?.state === 'locked' ? 'locked' : byId[e.to]?.state === 'available' ? 'open' : 'done' }))
    .sort((a, b) => ['locked', 'done', 'open'].indexOf(a.kind) - ['locked', 'done', 'open'].indexOf(b.kind))
  const stroke = { locked: '#3D3D3D', done: '#8A8A87', open: '#8DB0E6' }

  return (
    <div className="animate-slide-in flex flex-col gap-3">
      <section className="module flex flex-wrap items-end gap-x-10 gap-y-4">
        <div className="mr-auto">
          <p className="label">Path</p>
          <h1 className="h-display mt-2">Skill tree</h1>
          <p className="body text-sm mt-2 max-w-xl">
            One star on every prerequisite opens a lesson. Bosses — the last lesson of each phase — need two. Three stars is mastery.
          </p>
        </div>
        <div><p className="label">Completed</p><p className="readout text-5xl mt-2">{totalCompleted}<span className="text-2xl text-dim">/{tree.nodes.length}</span></p></div>
        <div><p className="label">Open now</p><p className="readout text-5xl mt-2 text-focus">{totalAvailable}</p></div>
        <div className="flex flex-col gap-1.5 text-xs text-dim">
          <span className="flex items-center gap-2"><span className="w-4 h-3 rounded-[3px] bg-panel2 border border-focus" />Open</span>
          <span className="flex items-center gap-2"><span className="w-4 h-3 rounded-[3px] bg-panel2 border border-line2" />Played</span>
          <span className="flex items-center gap-2"><span className="w-4 h-3 rounded-[3px] bg-chassis stripe-locked border border-line" />Locked</span>
        </div>
      </section>

      <div className="module p-0 overflow-x-auto">
        <div className="relative mx-auto" style={{ width: layout.width, height: layout.height }}>
          {/* Phase labels */}
          {layout.bands.map((b) => {
            const done = b.members.filter((n) => n.stars > 0).length
            return (
              <div key={b.pid} className="absolute left-6 flex flex-col" style={{ top: b.y, width: LABEL_W - 72, minHeight: Math.min(b.h, NODE_H) }}>
                <span className="label">Phase {b.pid}</span>
                <span className="text-base font-semibold tracking-[-0.02em] leading-tight mt-1">{b.name}</span>
                <span className="flex gap-1 mt-2.5" aria-label={`${done} of ${b.members.length} played`}>
                  {b.members.map((n) => (
                    <span key={n.id} className={`h-1 flex-1 rounded-full ${n.stars > 0 ? 'bg-fg' : n.state === 'available' ? 'bg-focus' : 'bg-panel3'}`} />
                  ))}
                </span>
              </div>
            )
          })}

          <svg className="absolute inset-0 pointer-events-none" width={layout.width} height={layout.height} aria-hidden="true">
            {edges.map((e, i) => {
              const s = layout.pos[e.from]
              const t = layout.pos[e.to]
              if (!s || !t) return null
              return (
                <path key={i} d={edgePath(s, t)} fill="none" stroke={stroke[e.kind]}
                      strokeWidth={e.kind === 'open' ? 1.6 : 1.2} strokeDasharray={e.kind === 'locked' ? '3 4' : undefined} />
              )
            })}
            {edges.map((e, i) => {
              const t = layout.pos[e.to]
              if (!t) return null
              return <circle key={`d${i}`} cx={t.x} cy={t.y + NODE_H / 2} r={2.6} fill={stroke[e.kind]} />
            })}
          </svg>

          {tree.nodes.map((n) => <Node key={n.id} node={n} p={layout.pos[n.id]} />)}
        </div>
      </div>
    </div>
  )
}
