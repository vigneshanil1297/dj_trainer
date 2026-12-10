import { NavLink, Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { useWs } from '../hooks/useWebSocket'
import WindowControls from './WindowControls'
import { Led } from './ui'

const XP_PER_LEVEL = 500
const nodrag = { WebkitAppRegion: 'no-drag' }

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/lessons', label: 'Skill tree' },
  { to: '/setup', label: 'Setup' },
  { to: '/midi', label: 'Monitor' },
]

export function Logo({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
      <circle cx="14" cy="14" r="12.5" fill="none" stroke="#F2F2F0" strokeWidth="1.5" />
      <circle cx="14" cy="14" r="7.5" fill="none" stroke="#F2F2F0" strokeWidth="1" opacity=".45" />
      <circle cx="14" cy="14" r="3" fill="#F2F2F0" />
      <path d="M14 1.5v5" stroke="#F2F2F0" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

export default function Navbar({ isOverlay, onToggleOverlay }) {
  const { deviceConnected, deviceName, on } = useWs()
  const [stats, setStats] = useState({ total_xp: 0 })

  useEffect(() => {
    fetch('/api/stats').then((r) => r.json()).then(setStats).catch(() => {})
  }, [])
  useEffect(() => on('stats', setStats), [on])
  useEffect(() => on('challenge_complete', (d) => {
    if (d.total_xp != null) setStats((s) => ({ ...s, total_xp: d.total_xp, level: d.level }))
  }), [on])

  const xp = stats.total_xp || 0
  const level = Math.floor(xp / XP_PER_LEVEL) + 1
  const pct = ((xp % XP_PER_LEVEL) / XP_PER_LEVEL) * 100

  return (
    <nav className="sticky top-0 z-40 bg-chassis/90 backdrop-blur border-b border-line" style={{ WebkitAppRegion: 'drag' }}>
      <div className="max-w-[1400px] mx-auto px-6 h-14 flex items-center gap-6">
        <Link to="/" style={nodrag} className="flex items-center gap-2.5 shrink-0" aria-label="DJ Trainer home">
          <Logo />
          <span className="text-base font-semibold tracking-[-0.02em]">DJ Trainer</span>
        </Link>

        <div className="flex items-center gap-1.5" style={nodrag}>
          {NAV.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `text-sm font-medium h-8 px-3.5 rounded-md flex items-center transition-colors ${
                  isActive ? 'bg-fg text-chassis' : 'text-dim hover:text-fg hover:bg-panel2'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-5 shrink-0" style={nodrag}>
          <span className="hidden md:flex items-center gap-2 label">
            <Led on={deviceConnected} pulse />
            {deviceConnected ? deviceName || 'Controller' : 'No device'}
          </span>
          <span className="hidden sm:flex items-center gap-2.5 font-mono text-micro text-dim" title={`${xp} XP total`}>
            <span className="text-fg">LV {String(level).padStart(2, '0')}</span>
            <span className="w-14 h-1.5 bg-panel3 rounded-full overflow-hidden" aria-hidden="true">
              <span className="block h-full bg-focus rounded-full" style={{ width: `${pct}%` }} />
            </span>
            <span className="num">{xp.toLocaleString()} XP</span>
          </span>
          <WindowControls isOverlay={isOverlay} onToggleOverlay={onToggleOverlay} />
        </div>
      </div>
    </nav>
  )
}
