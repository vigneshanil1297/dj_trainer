import { useState, useEffect, useRef, useMemo } from 'react'
import { useWs } from '../hooks/useWebSocket'
import { useControllerState } from '../hooks/useControllerState'
import WindowControls from './WindowControls'
import DJ202Wireframe from './DJ202Wireframe'

const nodrag = { WebkitAppRegion: 'no-drag' }

const GLASS = { background: 'rgba(10,10,10,0.78)', backdropFilter: 'blur(8px)' }
const GLASS_BORDER = '1px solid rgba(255,255,255,0.10)'

function controlsFor(criterion) {
  if (!criterion) return []
  if (Array.isArray(criterion.target_controls) && criterion.target_controls.length) {
    return criterion.target_controls
  }
  if (criterion.control) return [criterion.control]
  return []
}

export default function OverlayHUD({ isOverlay, onToggleOverlay }) {
  const { deviceConnected, on, send } = useWs()
  const { valuesByName, pulses, deckState } = useControllerState()

  const [clock, setClock] = useState(null)
  const [challenge, setChallenge] = useState(null)
  const [flashes, setFlashes] = useState({})
  const flashTimerRef = useRef(null)

  useEffect(() => on('clock_state', setClock), [on])

  useEffect(() => {
    return on('challenge_setup', (d) => {
      const criteria = d.criteria || []
      setChallenge((prev) => ({
        lesson_id: d.lesson_id,
        name: d.title || prev?.name || `Lesson ${d.lesson_id}`,
        duration: null,
        timeLeft: null,
        criteria,
        status: Object.fromEntries(criteria.map((c) => [c.id, false])),
        phase: 'setup',
        setup_criteria: d.setup_criteria || [],
        setup_status: d.setup_status || {},
      }))
    })
  }, [on])

  useEffect(() => {
    return on('setup_criterion_met', (d) => {
      setChallenge((prev) => prev ? { ...prev, setup_status: { ...prev.setup_status, [d.criterion_id]: true } } : prev)
    })
  }, [on])

  useEffect(() => {
    return on('challenge_started', (d) => {
      const criteria = d.criteria || []
      setChallenge((prev) => ({
        lesson_id: d.lesson_id,
        name: d.title || prev?.name || `Lesson ${d.lesson_id}`,
        duration: d.duration,
        timeLeft: d.duration,
        criteria,
        status: Object.fromEntries(criteria.map((c) => [c.id, false])),
        phase: 'active',
      }))
    })
  }, [on])

  useEffect(() => {
    return on('criterion_met', (d) => {
      setChallenge((prev) => {
        if (!prev) return prev
        const next = { ...prev, status: { ...prev.status, [d.criterion_id]: true } }
        const crit = (prev.criteria || []).find((c) => c.id === d.criterion_id)
        const ctrls = controlsFor(crit)
        if (ctrls.length) {
          const until = Date.now() + 1500
          setFlashes((f) => {
            const out = { ...f }
            ctrls.forEach((cn) => { out[cn] = { kind: 'met', until } })
            return out
          })
        }
        return next
      })
    })
  }, [on])

  useEffect(() => {
    return on('violation', (d) => {
      const crit = (challenge?.criteria || []).find((c) => c.id === d.criterion_id)
      const ctrls = crit ? controlsFor(crit) : (d.control ? [d.control] : [])
      if (!ctrls.length) return
      const until = Date.now() + 1500
      setFlashes((f) => {
        const out = { ...f }
        ctrls.forEach((cn) => { out[cn] = { kind: 'violation', until } })
        return out
      })
    })
  }, [on, challenge])

  useEffect(() => {
    const clear = () => {
      setChallenge(null)
      setFlashes({})
    }
    const offs = [on('challenge_complete', clear), on('challenge_aborted', clear)]
    return () => offs.forEach((off) => off())
  }, [on])

  // The overlay usually mounts mid-challenge (started from the full window), after
  // challenge_started has fired — ask the backend for the live state.
  useEffect(() => {
    const off = on('challenge_state', ({ challenge: c }) => {
      if (!c) return setChallenge(null)
      setChallenge({
        lesson_id: c.lesson_id,
        name: c.title,
        duration: c.duration,
        timeLeft: c.time_left == null ? null : Math.ceil(c.time_left),
        criteria: c.criteria || [],
        status: c.criteria_status || {},
        phase: c.phase,
        setup_criteria: c.setup_criteria || [],
        setup_status: c.setup_status || {},
      })
    })
    send({ type: 'get_active_challenge' })
    return off
  }, [on, send])

  useEffect(() => {
    if (!challenge || challenge.phase !== 'active') return
    const id = setInterval(() => {
      setChallenge((prev) => {
        if (!prev || prev.timeLeft == null || prev.timeLeft <= 0) return prev
        return { ...prev, timeLeft: prev.timeLeft - 1 }
      })
    }, 1000)
    return () => clearInterval(id)
  }, [challenge?.phase])

  useEffect(() => {
    flashTimerRef.current = setInterval(() => {
      setFlashes((f) => {
        const now = Date.now()
        let changed = false
        const out = {}
        for (const [k, v] of Object.entries(f)) {
          if (v.until > now) out[k] = v
          else changed = true
        }
        return changed ? out : f
      })
    }, 200)
    return () => clearInterval(flashTimerRef.current)
  }, [])

  const highlights = useMemo(() => {
    const out = {}
    if (challenge && challenge.phase === 'active') {
      for (const c of challenge.criteria || []) {
        if (challenge.status?.[c.id]) continue
        for (const cn of controlsFor(c)) out[cn] = 'active'
      }
    }
    if (challenge && challenge.phase === 'setup') {
      for (const c of challenge.setup_criteria || []) {
        if (challenge.setup_status?.[c.id]) continue
        for (const cn of controlsFor(c)) out[cn] = 'active'
      }
    }
    for (const [cn, f] of Object.entries(flashes)) out[cn] = f.kind
    return out
  }, [challenge, flashes])

  const activeCrit = useMemo(() => {
    if (!challenge) return null
    if (challenge.phase === 'setup') {
      return (challenge.setup_criteria || []).find((c) => !challenge.setup_status?.[c.id])
    }
    if (challenge.phase === 'active') {
      return (challenge.criteria || []).find((c) => !challenge.status?.[c.id])
    }
    return null
  }, [challenge])

  const metCount = challenge?.phase === 'active'
    ? Object.values(challenge.status || {}).filter(Boolean).length : 0
  const totalCount = challenge?.phase === 'active' ? (challenge.criteria || []).length : 0
  const mins = challenge?.timeLeft != null ? Math.floor(challenge.timeLeft / 60) : null
  const secs = challenge?.timeLeft != null ? challenge.timeLeft % 60 : null
  const timerLow = challenge?.timeLeft != null && challenge.timeLeft <= 10

  return (
    <div className="p-2 flex flex-col gap-2 select-none font-sans">
      {/* ── Top strip ───────────────────────────────────────────────── */}
      <div
        className="flex items-center gap-3 px-3 py-1.5 rounded-lg"
        style={{ ...GLASS, border: GLASS_BORDER, WebkitAppRegion: 'drag' }}
      >
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-paper rounded-md flex items-center justify-center">
            <span className="font-serif italic text-ink text-[12px] leading-none">d</span>
          </div>
          <div
            className={`w-1.5 h-1.5 rounded-full ${
              deviceConnected ? 'bg-paper animate-pulse' : 'bg-white/30'
            }`}
            title={deviceConnected ? 'Controller connected' : 'No controller'}
          />
        </div>

        {clock?.clock_connected && (
          <div className="flex items-center gap-2" style={nodrag}>
            <span className="text-base font-mono font-medium text-paper leading-none tabular-nums">
              {clock.bpm ? clock.bpm.toFixed(1) : '--.-'}
            </span>
            <span className="text-[10px] text-white/60 uppercase tracking-[0.14em]">BPM</span>
            <div className="flex gap-1">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className={`w-1.5 h-1.5 rounded-full transition-colors duration-75 ${
                    clock.is_playing && clock.beat === i ? 'bg-paper' : 'bg-white/20'
                  }`}
                />
              ))}
            </div>
            <div className={`w-1.5 h-1.5 rounded-full ${
              clock.is_playing ? 'bg-paper animate-pulse' : 'bg-white/30'
            }`} />
          </div>
        )}

        {challenge && (
          <div className="flex items-center gap-2 flex-1 min-w-0" style={nodrag}>
            <span className="text-[12px] font-serif text-paper truncate">{challenge.name}</span>
            {challenge.timeLeft != null && (
              <span className={`font-mono text-sm shrink-0 tabular-nums ${
                timerLow ? 'text-paper animate-pulse' : 'text-white/85'
              }`}>
                {mins}:{String(secs).padStart(2, '0')}
              </span>
            )}
            {challenge.phase === 'setup' && (
              <span className="text-[10px] uppercase tracking-[0.14em] px-2 py-0.5 rounded-full
                               border border-white/40 text-paper shrink-0">
                Setup
              </span>
            )}
          </div>
        )}

        {!challenge && <div className="flex-1" />}

        <div style={nodrag}>
          <WindowControls isOverlay={isOverlay} onToggleOverlay={onToggleOverlay} dark />
        </div>
      </div>

      {/* ── Wireframe ──────────────────────────────────────────────── */}
      <div className="rounded-lg p-2" style={{ ...GLASS, border: GLASS_BORDER }}>
        <DJ202Wireframe
          values={valuesByName}
          pulses={pulses}
          highlights={highlights}
          deckState={deckState}
          theme="dark"
        />
      </div>

      {/* ── Caption ────────────────────────────────────────────────── */}
      {challenge && activeCrit && (
        <div
          className="px-3 py-2 rounded-lg flex items-center gap-3"
          style={{ ...GLASS, border: GLASS_BORDER }}
        >
          <span className="text-paper text-sm shrink-0">→</span>
          <span className="text-sm font-serif text-paper truncate flex-1">
            {activeCrit.description}
          </span>
          {challenge.phase === 'active' && (
            <>
              <div className="flex gap-0.5 shrink-0">
                {(challenge.criteria || []).map((c) => (
                  <div
                    key={c.id}
                    className={`h-1 w-4 rounded-full ${
                      challenge.status?.[c.id] ? 'bg-paper' : 'bg-white/20'
                    }`}
                  />
                ))}
              </div>
              <span className="text-[11px] text-white/70 font-mono tabular-nums shrink-0">
                {metCount}/{totalCount}
              </span>
            </>
          )}
        </div>
      )}
    </div>
  )
}
