import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useWs } from '../hooks/useWebSocket'
import { Module, Led, Stars, Meter } from './ui'
import { LessonIcon } from './icons'

const XP_PER_LEVEL = 500

function formatPractice(seconds = 0) {
  const m = Math.round(seconds / 60)
  return m < 60 ? { v: m, u: 'min' } : { v: `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`, u: 'hours' }
}

function timeAgo(iso) {
  if (!iso) return ''
  const t = new Date(iso.replace(' ', 'T') + 'Z').getTime()
  const s = Math.max(0, (Date.now() - t) / 1000)
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))}m ago`
  if (s < 86400) return `${Math.round(s / 3600)}h ago`
  return `${Math.round(s / 86400)}d ago`
}

// One square per lesson: lit by stars, blue outline when open, striped when locked.
function LessonCell({ n }) {
  const cls =
    n.state === 'locked' ? 'bg-panel2 stripe-locked'
    : n.stars >= 3 ? 'bg-fg'
    : n.stars === 2 ? 'bg-fg/70'
    : n.stars === 1 ? 'bg-fg/35'
    : 'border-2 border-focus'
  return (
    <Link
      to={n.state === 'locked' ? '#' : `/lessons/${n.id}`}
      aria-disabled={n.state === 'locked'}
      onClick={(e) => n.state === 'locked' && e.preventDefault()}
      title={`${n.title} — ${n.state === 'locked' ? 'locked' : `${n.stars} of 3`}`}
      className={`block h-6 flex-1 rounded-[4px] ${cls} ${n.state === 'locked' ? 'cursor-not-allowed' : 'hover:opacity-80'}`}
    >
      <span className="sr-only">{n.title}</span>
    </Link>
  )
}

function Stat({ label, value, unit, big = false }) {
  return (
    <div className="min-w-0">
      <p className="label">{label}</p>
      <p className={`readout mt-2 ${big ? 'text-7xl' : 'text-4xl'}`}>{value}</p>
      {unit && <p className="text-xs text-dim mt-1.5">{unit}</p>}
    </div>
  )
}

export default function Dashboard() {
  const { on, deviceConnected, deviceName } = useWs()
  const [stats, setStats] = useState({ total_xp: 0 })
  const [tree, setTree] = useState(null)
  const [attempts, setAttempts] = useState([])

  const load = () => {
    fetch('/api/stats').then((r) => r.json()).then(setStats).catch(() => {})
    fetch('/api/skill-tree').then((r) => r.json()).then(setTree).catch(() => {})
    fetch('/api/attempts?limit=12').then((r) => r.json()).then(setAttempts).catch(() => {})
  }
  useEffect(load, [])
  useEffect(() => on('challenge_complete', load), [on])
  useEffect(() => on('stats', setStats), [on])

  const nodes = tree?.nodes || []
  const completed = nodes.filter((n) => n.state === 'completed').length
  const available = nodes
    .filter((n) => n.state === 'available')
    .sort((a, b) => a.phase - b.phase || a.order_in_phase - b.order_in_phase)
  const next = available[0]

  const xp = stats.total_xp || 0
  const level = Math.floor(xp / XP_PER_LEVEL) + 1
  const toNext = level * XP_PER_LEVEL - xp
  const practice = formatPractice(stats.total_practice_seconds)

  const phases = Object.values(
    nodes.reduce((m, n) => {
      ;(m[n.phase] ||= { id: n.phase, name: n.phase_name, nodes: [] }).nodes.push(n)
      return m
    }, {}),
  ).sort((a, b) => a.id - b.id)
  phases.forEach((p) => p.nodes.sort((a, b) => a.order_in_phase - b.order_in_phase))

  const trend = [...attempts].reverse()

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-3 animate-slide-in lg:h-[calc(100vh-96px)] lg:min-h-[620px]">
      {/* Hero — next lesson */}
      <Module tag="Up next" tone="invert" className="lg:col-span-7 lg:row-span-2 flex flex-col min-h-[340px]"
              right={next ? `Phase ${next.phase} · ${next.phase_name}` : null}>
        {next ? (
          <>
            <LessonIcon id={next.id} size={72} strokeWidth={1.1} className="mt-2" />
            <div className="mt-auto">
              <h1 className="font-semibold tracking-[-0.045em] text-onaccent text-6xl max-w-2xl">{next.title}</h1>
              <p className="text-lg text-onaccent/65 mt-3 max-w-xl">{next.subtitle}</p>
            </div>
            <div className="flex flex-wrap items-end gap-10 mt-8 pt-5 border-t border-onaccent/15">
              <div>
                <p className="font-mono text-micro uppercase tracking-[0.08em] text-onaccent/55">Time</p>
                <p className="text-3xl font-medium tracking-[-0.03em] mt-1">{next.estimated_minutes}<span className="text-lg text-onaccent/55"> min</span></p>
              </div>
              <div>
                <p className="font-mono text-micro uppercase tracking-[0.08em] text-onaccent/55">Reward</p>
                <p className="text-3xl font-medium tracking-[-0.03em] mt-1">{next.xp_reward}<span className="text-lg text-onaccent/55"> XP</span></p>
              </div>
              {next.is_boss && <span className="chip border-onaccent/30 text-onaccent/70 mb-1.5">Boss</span>}
              <Link to={`/practice/${next.id}`} className="key key-lg ml-auto bg-onaccent text-fg hover:bg-black">Begin lesson →</Link>
            </div>
          </>
        ) : (
          <>
            <h1 className="font-semibold tracking-[-0.045em] text-onaccent text-6xl mt-auto">{nodes.length ? 'Everything open is done.' : 'Welcome.'}</h1>
            <p className="text-lg text-onaccent/65 mt-3 max-w-md">
              {nodes.length ? 'Replay a lesson for a third star, or push a boss to two stars to unlock the next phase.' : 'Start with Lesson 1 to set up your DJ-202.'}
            </p>
            <Link to="/lessons" className="key key-lg mt-6 self-start bg-onaccent text-fg hover:bg-black">Open the skill tree →</Link>
          </>
        )}
      </Module>

      {/* Level + secondary stats */}
      <Module tag="Progress" tone="raised" className="lg:col-span-5 flex flex-col" right={`${xp.toLocaleString()} XP`}>
        <div className="flex items-end gap-8 mt-auto">
          <Stat label="Level" value={String(level).padStart(2, '0')} big />
          <div className="flex gap-8 pb-1">
            <Stat label="Streak" value={stats.streak_days || 0} unit={(stats.streak_days || 0) === 1 ? 'day' : 'days'} />
            <Stat label="Practice" value={practice.v} unit={practice.u} />
          </div>
        </div>
        <Meter pct={((xp % XP_PER_LEVEL) / XP_PER_LEVEL) * 100} className="mt-5" color="bg-focus" />
        <p className="text-xs text-dim mt-2"><span className="text-focus">{toNext} XP</span> to level {level + 1}</p>
      </Module>

      {/* Recent sessions + trend */}
      <Module tag="Recent sessions" className="lg:col-span-5 flex flex-col min-h-0" right={trend.length ? `last ${trend.length}` : null}>
        {attempts.length === 0 ? (
          <p className="body text-sm my-auto">No sessions yet — finished challenges land here.</p>
        ) : (
          <>
            <div className="flex items-end gap-1 h-10 shrink-0" aria-hidden="true">
              {trend.map((a, i) => (
                <div key={a.id} title={`L${a.lesson_id} ${a.title}: ${a.score}`}
                     className={`flex-1 rounded-[2px] ${a.stars >= 3 ? 'bg-ok' : a.stars >= 1 ? 'bg-fg/70' : 'bg-bad/60'}`}
                     style={{ height: `${Math.max(6, a.score)}%` }} />
              ))}
            </div>
            <ul className="flex flex-col mt-3 min-h-0 overflow-y-auto -mx-2">
              {attempts.slice(0, 6).map((a) => (
                <li key={a.id}>
                  <Link to={`/lessons/${a.lesson_id}`} className="flex items-center gap-3 rounded-lg hover:bg-panel2 px-2 py-2 transition-colors">
                    <LessonIcon id={a.lesson_id} size={20} className="text-dim shrink-0" />
                    <span className="flex-1 min-w-0 text-sm font-medium truncate">{a.title}</span>
                    <Stars count={a.stars} />
                    <span className={`num text-sm w-8 text-right ${a.stars >= 3 ? 'text-ok' : a.stars === 0 ? 'text-bad' : ''}`}>{a.score}</span>
                    <span className="font-mono text-micro text-dim w-12 text-right">{timeAgo(a.attempted_at)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </Module>

      {/* Skill tree progress */}
      <Module tag="Skill tree" right={`${completed}/${nodes.length} lessons`} className="lg:col-span-9">
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-x-4 gap-y-4">
          {phases.map((p) => {
            const done = p.nodes.filter((n) => n.stars > 0).length
            return (
              <div key={p.id} className="min-w-0">
                <div className="flex items-start justify-between gap-2 h-9">
                  <span className="text-xs font-medium leading-tight line-clamp-2" title={p.name}>{p.name}</span>
                  <span className="num text-micro text-dim">{done}/{p.nodes.length}</span>
                </div>
                <div className="flex gap-1 mt-2">{p.nodes.map((n) => <LessonCell key={n.id} n={n} />)}</div>
              </div>
            )
          })}
        </div>
      </Module>

      {/* Controller */}
      <Module tag="Controller" tone="sunk" className="lg:col-span-3 flex flex-col">
        <div className="flex items-center gap-2.5 mt-auto">
          <Led on={deviceConnected} pulse />
          <span className={`text-xl font-semibold tracking-[-0.02em] ${deviceConnected ? 'text-ok' : ''}`}>{deviceConnected ? 'Online' : 'Offline'}</span>
        </div>
        <div className="flex items-center justify-between mt-1">
          <p className="text-xs text-dim truncate">{deviceConnected ? deviceName || 'DJ-202' : 'Plug in the DJ-202'}</p>
          <Link to="/midi" className="text-xs text-dim hover:text-fg">Monitor →</Link>
        </div>
      </Module>
    </div>
  )
}
