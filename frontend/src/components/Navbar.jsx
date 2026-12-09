import { Link, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { useWs } from '../hooks/useWebSocket'
import WindowControls from './WindowControls'

const XP_PER_LEVEL = 500

function levelProgress(xp) {
  const level = Math.max(1, Math.floor(xp / XP_PER_LEVEL) + 1)
  const levelXp = (level - 1) * XP_PER_LEVEL
  const pct = Math.min(100, ((xp - levelXp) / XP_PER_LEVEL) * 100)
  return { level, pct }
}

const nodrag = { WebkitAppRegion: 'no-drag' }

export default function Navbar({ isOverlay, onToggleOverlay }) {
  const location = useLocation()
  const { deviceConnected, deviceName, on } = useWs()
  const [stats, setStats] = useState({ total_xp: 0, level: 1 })

  useEffect(() => {
    fetch('/api/stats').then((r) => r.json()).then(setStats).catch(() => {})
  }, [])

  useEffect(() => on('stats', (d) => setStats(d)), [on])

  useEffect(() => {
    return on('challenge_complete', (d) => {
      setStats((s) => ({ ...s, total_xp: d.total_xp, level: d.level }))
    })
  }, [on])

  const { level, pct } = levelProgress(stats.total_xp || 0)

  const nav = [
    { to: '/', label: 'Home' },
    { to: '/lessons', label: 'Tree' },
    { to: '/setup', label: 'Setup' },
    { to: '/midi', label: 'MIDI' },
  ]

  return (
    <nav
      className="bg-paper/85 hairline-b sticky top-0 z-50 backdrop-blur"
      style={{ WebkitAppRegion: 'drag' }}
    >
      <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between gap-6">
        {/* Logo */}
        <Link to="/" style={nodrag} className="flex items-center gap-2.5 shrink-0">
          <div className="w-7 h-7 bg-ink rounded-md flex items-center justify-center">
            <span className="font-serif text-paper text-[13px] leading-none italic">d</span>
          </div>
          {!isOverlay && (
            <span className="font-serif text-ink text-[15px] tracking-tightest leading-none">
              DJ Trainer
            </span>
          )}
        </Link>

        {/* Nav */}
        {!isOverlay && (
          <div className="flex items-center gap-0.5" style={nodrag}>
            {nav.map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                className={`px-3 py-1.5 rounded-md text-[13px] font-medium transition-colors ${
                  location.pathname === to
                    ? 'bg-ink text-paper'
                    : 'text-ink2 hover:bg-paper2'
                }`}
              >
                {label}
              </Link>
            ))}
          </div>
        )}

        {/* Right */}
        <div className="flex items-center gap-4 shrink-0 ml-auto" style={nodrag}>
          <div className="flex items-center gap-2">
            <div
              className={`w-1.5 h-1.5 rounded-full ${
                deviceConnected ? 'bg-ink animate-ink-pulse' : 'bg-line'
              }`}
            />
            {!isOverlay && (
              <span className="text-[11px] text-mute hidden sm:block">
                {deviceConnected ? deviceName || 'Controller' : 'No device'}
              </span>
            )}
          </div>

          {!isOverlay && (
            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="text-[10px] uppercase tracking-[0.14em] text-mute leading-none">L{level}</div>
                <div className="text-[11px] text-ink2 num leading-none mt-0.5">{stats.total_xp || 0}</div>
              </div>
              <div className="w-14">
                <div className="xp-bar">
                  <div className="xp-bar-fill" style={{ width: `${pct}%` }} />
                </div>
              </div>
            </div>
          )}

          <WindowControls isOverlay={isOverlay} onToggleOverlay={onToggleOverlay} />
        </div>
      </div>
    </nav>
  )
}
