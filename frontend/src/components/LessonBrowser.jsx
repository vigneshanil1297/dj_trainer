import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

// ─── Layout constants ─────────────────────────────────────────────────────
const NODE_W = 220
const NODE_H = 96
const COL_GAP = 56
const ROW_GAP = 64
const PAD_X = 48
const PAD_Y = 48

// ─── Glyphs ───────────────────────────────────────────────────────────────
function MasteryDots({ stars }) {
  return (
    <span className="inline-flex gap-0.5">
      {[1, 2, 3].map((i) => (
        <span
          key={i}
          className={`inline-block w-1.5 h-1.5 rounded-full ${
            i <= stars ? 'bg-ink' : 'bg-line'
          }`}
        />
      ))}
    </span>
  )
}

function tierLabel(t) {
  return t === 'gold' ? 'Gold' : t === 'silver' ? 'Silver' : t === 'bronze' ? 'Bronze' : ''
}

// ─── Node positioning ─────────────────────────────────────────────────────
function buildLayout(nodes) {
  const byPhase = {}
  for (const n of nodes) {
    if (!byPhase[n.phase]) byPhase[n.phase] = []
    byPhase[n.phase].push(n)
  }
  const phaseIds = Object.keys(byPhase).map(Number).sort((a, b) => a - b)

  const positions = {}
  let maxCols = 0
  phaseIds.forEach((pid, rowIdx) => {
    const lessons = byPhase[pid].sort((a, b) => a.order_in_phase - b.order_in_phase)
    maxCols = Math.max(maxCols, lessons.length)
    lessons.forEach((n, colIdx) => {
      positions[n.id] = {
        x: PAD_X + colIdx * (NODE_W + COL_GAP),
        y: PAD_Y + rowIdx * (NODE_H + ROW_GAP),
      }
    })
  })

  const width = PAD_X * 2 + maxCols * NODE_W + (maxCols - 1) * COL_GAP
  const height = PAD_Y * 2 + phaseIds.length * NODE_H + (phaseIds.length - 1) * ROW_GAP
  return { positions, width, height, byPhase, phaseIds }
}

// ─── Edge path ────────────────────────────────────────────────────────────
function edgePath(from, to) {
  const x1 = from.x + NODE_W / 2
  const y1 = from.y + NODE_H
  const x2 = to.x + NODE_W / 2
  const y2 = to.y
  const midY = (y1 + y2) / 2
  return `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`
}

// ─── Node ─────────────────────────────────────────────────────────────────
function Node({ node, position }) {
  const { state, is_boss, stars, tier, title, subtitle, xp_reward, estimated_minutes } = node
  const locked = state === 'locked'
  const completed = state === 'completed'

  const baseClasses = 'absolute rounded-lg border transition-all duration-200 select-none'
  const interactive = locked
    ? 'cursor-not-allowed opacity-55 stripe-locked border-line bg-paper2'
    : 'hover:-translate-y-0.5 hover:shadow-pop bg-white border-line'
  const filled = completed && !locked ? 'bg-ink text-paper border-ink' : ''
  const bossOutline = is_boss && !locked ? 'ring-2 ring-ink ring-offset-2 ring-offset-paper' : ''

  const content = (
    <div
      className={`${baseClasses} ${interactive} ${filled} ${bossOutline}`}
      style={{
        left: position.x,
        top: position.y,
        width: NODE_W,
        height: NODE_H,
      }}
    >
      <div className="px-3.5 pt-2.5 pb-2 h-full flex flex-col">
        <div className="flex items-center justify-between">
          <span className={`text-[10px] font-medium uppercase tracking-[0.14em] ${
            completed ? 'text-paper/70' : 'text-mute'
          }`}>
            {is_boss ? 'Boss · ' : ''}P{node.phase}
          </span>
          <MasteryDots stars={stars} />
        </div>

        <div className="mt-1 leading-tight">
          <div className={`font-serif text-[15px] ${completed ? 'text-paper' : 'text-ink'} truncate`}>
            {title}
          </div>
          <div className={`text-[11px] truncate ${completed ? 'text-paper/70' : 'text-mute'}`}>
            {subtitle}
          </div>
        </div>

        <div className="mt-auto flex items-center justify-between text-[10px] num">
          <span className={completed ? 'text-paper/80' : 'text-mute'}>
            {estimated_minutes}m · {xp_reward} XP
          </span>
          <span className={`font-sans font-medium ${completed ? 'text-paper' : 'text-ink2'}`}>
            {locked ? 'Locked' : completed ? tierLabel(tier) || 'Done' : 'Open'}
          </span>
        </div>
      </div>
    </div>
  )

  if (locked) return content
  return <Link to={`/lessons/${node.id}`}>{content}</Link>
}

// ─── Phase rail (left-side label) ─────────────────────────────────────────
function PhaseRail({ phaseIds, byPhase, height }) {
  return (
    <div className="absolute left-0 top-0 h-full" style={{ width: PAD_X - 8 }}>
      {phaseIds.map((pid, rowIdx) => {
        const items = byPhase[pid]
        const completed = items.filter((n) => n.state === 'completed').length
        const y = PAD_Y + rowIdx * (NODE_H + ROW_GAP)
        return (
          <div
            key={pid}
            className="absolute -left-2 flex flex-col items-end"
            style={{ top: y - 4, width: PAD_X - 16 }}
          >
            <span className="eyebrow">Phase {pid}</span>
            <span className="text-[11px] text-mute num mt-0.5">
              {completed}/{items.length}
            </span>
          </div>
        )
      })}
    </div>
  )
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

  const layout = useMemo(() => {
    if (!tree) return null
    return buildLayout(tree.nodes)
  }, [tree])

  if (loading) {
    return <div className="py-20 text-center text-mute">Loading skill tree…</div>
  }

  if (!tree || !layout) {
    return <div className="py-20 text-center text-mute">Skill tree unavailable.</div>
  }

  const totalCompleted = tree.nodes.filter((n) => n.state === 'completed').length
  const totalAvailable = tree.nodes.filter((n) => n.state === 'available').length

  return (
    <div className="animate-slide-in">
      {/* Title */}
      <div className="mb-8">
        <p className="eyebrow">Path</p>
        <h1 className="display-1 mt-1">Skill Tree</h1>
        <p className="body mt-3 max-w-xl">
          Each lesson is a node. Earn one star to unlock its neighbours, two stars
          on every prerequisite to break into a Boss. Three stars marks mastery.
        </p>
        <div className="flex items-center gap-6 mt-5 text-sm">
          <span className="num"><span className="text-ink">{totalCompleted}</span> <span className="text-mute">completed</span></span>
          <span className="num"><span className="text-ink">{totalAvailable}</span> <span className="text-mute">available</span></span>
          <span className="num"><span className="text-ink">{tree.nodes.length}</span> <span className="text-mute">total</span></span>
        </div>
      </div>

      {/* Tree canvas — horizontally scrollable */}
      <div className="overflow-x-auto -mx-4 px-4 pb-4">
        <div
          className="relative"
          style={{ width: layout.width, height: layout.height }}
        >
          <PhaseRail
            phaseIds={layout.phaseIds}
            byPhase={layout.byPhase}
            height={layout.height}
          />

          {/* SVG edges */}
          <svg
            className="absolute inset-0 pointer-events-none"
            width={layout.width}
            height={layout.height}
          >
            {tree.edges.map((e, i) => {
              const fp = layout.positions[e.from]
              const tp = layout.positions[e.to]
              if (!fp || !tp) return null
              const targetNode = tree.nodes.find((n) => n.id === e.to)
              const dim = targetNode?.state === 'locked'
              return (
                <path
                  key={i}
                  d={edgePath(fp, tp)}
                  fill="none"
                  stroke={dim ? 'rgba(10,10,10,0.18)' : 'rgba(10,10,10,0.55)'}
                  strokeWidth={1.25}
                  strokeDasharray={dim ? '3 3' : undefined}
                />
              )
            })}
          </svg>

          {/* Nodes */}
          {tree.nodes.map((n) => (
            <Node key={n.id} node={n} position={layout.positions[n.id]} />
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="mt-8 flex flex-wrap gap-3 text-[11px]">
        <span className="tag">Open</span>
        <span className="tag-solid">Completed</span>
        <span className="tag stripe-locked">Locked</span>
        <span className="tag" style={{ boxShadow: 'inset 0 0 0 2px #0a0a0a' }}>Boss</span>
      </div>
    </div>
  )
}
