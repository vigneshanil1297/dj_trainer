import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useWs } from '../hooks/useWebSocket'

const XP_PER_LEVEL = 500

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

function Stat({ label, value, sub }) {
  return (
    <div className="card">
      <p className="eyebrow">{label}</p>
      <p className="display-2 mt-2">{value}</p>
      {sub && <p className="text-[11px] text-mute mt-1.5 num">{sub}</p>}
    </div>
  )
}

export default function Dashboard() {
  const { on, deviceConnected } = useWs()
  const [stats, setStats] = useState({ total_xp: 0, level: 1 })
  const [lessons, setLessons] = useState([])
  const [tree, setTree] = useState(null)

  const load = () => {
    fetch('/api/stats').then((r) => r.json()).then(setStats).catch(() => {})
    fetch('/api/lessons').then((r) => r.json()).then(setLessons).catch(() => {})
    fetch('/api/skill-tree').then((r) => r.json()).then(setTree).catch(() => {})
  }

  useEffect(load, [])
  useEffect(() => on('challenge_complete', load), [on])

  const completed = lessons.filter((l) => l.progress?.completed).length
  const total = lessons.length

  // Available = unlocked + not yet completed (from skill tree)
  const available = tree
    ? tree.nodes.filter((n) => n.state === 'available').sort((a, b) => a.phase - b.phase || a.order_in_phase - b.order_in_phase)
    : []
  const nextLesson = available[0]

  const level = Math.max(1, Math.floor((stats.total_xp || 0) / XP_PER_LEVEL) + 1)
  const levelXp = (level - 1) * XP_PER_LEVEL
  const nextLevelXp = level * XP_PER_LEVEL
  const pct = Math.min(100, (((stats.total_xp || 0) - levelXp) / XP_PER_LEVEL) * 100)

  // Phase progress (derived from tree)
  const phaseRows = (() => {
    if (!tree) return []
    const m = {}
    for (const n of tree.nodes) {
      if (!m[n.phase]) m[n.phase] = { id: n.phase, name: n.phase_name, total: 0, done: 0, stars: 0 }
      m[n.phase].total += 1
      if (n.state === 'completed') m[n.phase].done += 1
      m[n.phase].stars += n.stars || 0
    }
    return Object.values(m).sort((a, b) => a.id - b.id)
  })()

  const recentDone = lessons
    .filter((l) => l.progress?.completed)
    .sort((a, b) => b.id - a.id)
    .slice(0, 4)

  return (
    <div className="space-y-12 animate-slide-in">
      {/* Header */}
      <div>
        <p className="eyebrow">Today</p>
        <h1 className="display-1 mt-1">Welcome back.</h1>
        <p className="body mt-3 max-w-xl">
          {completed === 0
            ? 'Begin with Lesson 1 — calibrate your DJ-202 and unlock the rest of the tree.'
            : `${completed} of ${total} nodes complete. ${available.length} open.`}
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Stat label="Total XP" value={(stats.total_xp || 0).toLocaleString()} />
        <Stat label="Level" value={level} sub={`${Math.max(0, nextLevelXp - (stats.total_xp || 0))} XP to L${level + 1}`} />
        <Stat label="Mastery" value={`${completed}/${total}`} sub={`${available.length} available`} />
        <Stat label="Device" value={deviceConnected ? 'Online' : 'Offline'} sub={deviceConnected ? 'DJ-202' : 'No controller'} />
      </div>

      {/* Level progress */}
      <div className="card">
        <div className="flex items-baseline justify-between mb-4">
          <div>
            <p className="eyebrow">Progression</p>
            <h2 className="display-3 mt-1">Level {level}</h2>
          </div>
          <span className="num text-sm text-mute">
            {(stats.total_xp || 0).toLocaleString()} / {nextLevelXp.toLocaleString()}
          </span>
        </div>
        <div className="xp-bar">
          <div className="xp-bar-fill" style={{ width: `${pct}%` }} />
        </div>
      </div>

      {/* Next lesson CTA */}
      {nextLesson && (
        <div className="card flex items-center justify-between gap-6">
          <div className="min-w-0">
            <p className="eyebrow">Up Next · Phase {nextLesson.phase}</p>
            <h2 className="display-2 mt-2 truncate">{nextLesson.title}</h2>
            <p className="body mt-1 text-sm truncate">{nextLesson.subtitle}</p>
            <p className="text-[11px] text-mute num mt-3">
              {nextLesson.estimated_minutes} min · {nextLesson.xp_reward} XP
            </p>
          </div>
          <Link to={`/lessons/${nextLesson.id}`} className="btn-primary btn-lg shrink-0">
            Begin →
          </Link>
        </div>
      )}

      {/* Phase progression */}
      {phaseRows.length > 0 && (
        <div>
          <p className="eyebrow mb-4">Phases</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {phaseRows.map((p) => (
              <div key={p.id} className="card-flat">
                <div className="flex items-baseline justify-between mb-3">
                  <div>
                    <span className="eyebrow">Phase {p.id}</span>
                    <h3 className="display-3 mt-0.5">{p.name}</h3>
                  </div>
                  <span className="num text-sm text-ink2">{p.done}/{p.total}</span>
                </div>
                <div className="xp-bar">
                  <div className="xp-bar-fill" style={{ width: p.total ? `${(p.done / p.total) * 100}%` : '0%' }} />
                </div>
                <p className="text-[11px] text-mute mt-2 num">{p.stars} mastery stars</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent completions */}
      {recentDone.length > 0 && (
        <div>
          <p className="eyebrow mb-4">Recent</p>
          <div className="space-y-2">
            {recentDone.map((l) => (
              <Link
                key={l.id}
                to={`/lessons/${l.id}`}
                className="flex items-center justify-between hairline rounded-md px-4 py-3 bg-white hover:bg-paper2 transition-colors"
              >
                <div>
                  <span className="eyebrow">Phase {l.phase}</span>
                  <p className="font-serif text-ink mt-0.5">{l.title}</p>
                </div>
                <div className="flex items-center gap-4">
                  <MasteryDots stars={l.progress.stars} />
                  <span className="num text-sm text-mute">{l.progress.best_score}%</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
