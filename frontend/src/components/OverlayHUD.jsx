import { useState, useEffect, useRef, useMemo } from 'react'
import { useWs } from '../hooks/useWebSocket'
import { useControllerState } from '../hooks/useControllerState'
import WindowControls from './WindowControls'
import DJ202Wireframe from './DJ202Wireframe'
import BeatGrid, { useBeatClock, markerBeat, lanesFor, GRID_BEATS } from './BeatGrid'
import { Led, controlShort, deckColor } from './ui'
import { Logo } from './Navbar'

const nodrag = { WebkitAppRegion: 'no-drag' }
const PANEL = 'rounded-xl bg-panel/95 border border-line'

function controlsFor(criterion) {
  if (!criterion) return []
  if (Array.isArray(criterion.target_controls) && criterion.target_controls.length) return criterion.target_controls
  return criterion.control ? [criterion.control] : []
}

// Floating HUD over Serato (900×560 window): status strip, live controller, and the
// next move with a compact beat grid.
export default function OverlayHUD({ isOverlay, onToggleOverlay }) {
  const { deviceConnected, on, send } = useWs()
  const { valuesByName, pulses, deckState } = useControllerState()

  const [clock, setClock] = useState(null)
  const [challenge, setChallenge] = useState(null)
  const [flashes, setFlashes] = useState({})
  const [now, setNow] = useState(Date.now())
  const challengeRef = useRef(null)
  challengeRef.current = challenge

  useEffect(() => on('clock_state', setClock), [on])

  useEffect(() => on('challenge_setup', (d) => {
    const criteria = d.criteria || []
    setChallenge((prev) => ({
      lesson_id: d.lesson_id,
      name: d.title || prev?.name || `Lesson ${d.lesson_id}`,
      duration: null,
      startedAt: null,
      criteria,
      status: Object.fromEntries(criteria.map((c) => [c.id, false])),
      met: {},
      phase: 'setup',
      setup_criteria: d.setup_criteria || [],
      setup_status: d.setup_status || {},
    }))
  }), [on])

  useEffect(() => on('setup_criterion_met', (d) => {
    setChallenge((prev) => prev ? { ...prev, setup_status: { ...prev.setup_status, [d.criterion_id]: true } } : prev)
  }), [on])

  useEffect(() => on('challenge_started', (d) => {
    const criteria = d.criteria || []
    setChallenge((prev) => ({
      lesson_id: d.lesson_id,
      name: d.title || prev?.name || `Lesson ${d.lesson_id}`,
      duration: d.duration,
      startedAt: Date.now(),
      criteria,
      status: Object.fromEntries(criteria.map((c) => [c.id, false])),
      met: {},
      phase: 'active',
    }))
  }), [on])

  const flash = (ctrls, kind) => {
    if (!ctrls.length) return
    const until = Date.now() + 1500
    setFlashes((f) => {
      const out = { ...f }
      ctrls.forEach((cn) => { out[cn] = { kind, until } })
      return out
    })
  }

  useEffect(() => on('criterion_met', (d) => {
    const crit = (challengeRef.current?.criteria || []).find((c) => c.id === d.criterion_id)
    flash(controlsFor(crit), 'met')
    setChallenge((prev) => prev && {
      ...prev,
      status: { ...prev.status, [d.criterion_id]: true },
      met: { ...prev.met, [d.criterion_id]: { beats: d.beats, elapsed: d.elapsed, bpm: d.bpm, timing: d.timing } },
    })
  }), [on])

  useEffect(() => on('violation', (d) => {
    flash(d.control ? [d.control] : [], 'violation')
  }), [on])

  useEffect(() => {
    const clear = () => { setChallenge(null); setFlashes({}) }
    const offs = [on('challenge_complete', clear), on('challenge_aborted', clear)]
    return () => offs.forEach((off) => off())
  }, [on])

  // The overlay usually mounts mid-challenge — ask the backend for the live state.
  useEffect(() => {
    const off = on('challenge_state', ({ challenge: c }) => {
      if (!c) return setChallenge(null)
      setChallenge({
        lesson_id: c.lesson_id,
        name: c.title,
        duration: c.duration,
        startedAt: c.elapsed != null ? Date.now() - c.elapsed * 1000 : null,
        criteria: c.criteria || [],
        status: c.criteria_status || {},
        met: c.met || {},
        phase: c.phase,
        setup_criteria: c.setup_criteria || [],
        setup_status: c.setup_status || {},
      })
    })
    send({ type: 'get_active_challenge' })
    return off
  }, [on, send])

  useEffect(() => {
    const id = setInterval(() => {
      setNow(Date.now())
      setFlashes((f) => {
        const t = Date.now()
        const live = Object.entries(f).filter(([, v]) => v.until > t)
        return live.length === Object.keys(f).length ? f : Object.fromEntries(live)
      })
    }, 250)
    return () => clearInterval(id)
  }, [])

  const active = challenge?.phase === 'active'
  const beatClock = useBeatClock({ running: active, startedAt: challenge?.startedAt })

  const next = useMemo(() => {
    if (!challenge) return null
    if (challenge.phase === 'setup') return (challenge.setup_criteria || []).find((c) => !challenge.setup_status?.[c.id])
    const cs = challenge.criteria || []
    return cs.find((c) => !challenge.status[c.id] && (!c.after || challenge.status[c.after])) || cs.find((c) => !challenge.status[c.id])
  }, [challenge])

  const highlights = useMemo(() => {
    const out = {}
    for (const cn of controlsFor(next)) out[cn] = 'active'
    for (const [cn, f] of Object.entries(flashes)) out[cn] = f.kind
    return out
  }, [next, flashes])

  const lanes = useMemo(() => lanesFor(challenge?.criteria), [challenge?.criteria])
  const markers = active
    ? (challenge.criteria || [])
        .filter((c) => challenge.status[c.id] && challenge.met?.[c.id] && c.control)
        .map((c) => {
          const t = challenge.met[c.id].timing
          return { lane: c.control, beat: markerBeat(challenge.met[c.id]), kind: t?.checked && !t.on_grid ? 'late' : 'hit' }
        })
        .filter((m) => m.beat != null)
    : []
  if (active && next?.timing && next.control) {
    const g = typeof next.timing.grid === 'number' ? next.timing.grid : GRID_BEATS[next.timing.grid] ?? 4
    markers.push({ lane: next.control, beat: Math.ceil((beatClock.beat + 0.01) / g) * g, kind: 'next' })
  }

  const timeLeft = active && challenge.startedAt ? Math.max(0, challenge.duration - (now - challenge.startedAt) / 1000) : null
  const metCount = active ? Object.values(challenge.status).filter(Boolean).length : 0
  const low = timeLeft != null && timeLeft <= 10

  return (
    <div className="h-screen p-2 flex flex-col gap-2 select-none text-fg">
      {/* Status strip */}
      <div className={`${PANEL} flex items-center gap-4 px-3 h-11 shrink-0`} style={{ WebkitAppRegion: 'drag' }}>
        <div className="flex items-center gap-2"><Logo size={22} /><Led on={deviceConnected} pulse /></div>

        {clock?.clock_connected && (
          <div className="flex items-center gap-2" style={nodrag}>
            <span className="num text-base font-medium">{clock.bpm ? clock.bpm.toFixed(1) : '--.-'}</span>
            <span className="label">BPM</span>
            <span className="flex gap-1" aria-hidden="true">
              {[1, 2, 3, 4].map((i) => (
                <span key={i} className={`w-2.5 h-2.5 rounded-[3px] ${clock.is_playing && clock.beat === i ? (i === 1 ? 'bg-focus' : 'bg-fg') : 'bg-panel3'}`} />
              ))}
            </span>
          </div>
        )}

        {challenge ? (
          <div className="flex items-center gap-3 flex-1 min-w-0" style={nodrag}>
            <span className="text-sm font-bold truncate">{challenge.name}</span>
            {challenge.phase === 'setup' && <span className="label px-2 h-5 rounded bg-panel3 flex items-center">Setup</span>}
            {timeLeft != null && (
              <span className={`num text-lg font-medium ml-auto ${low ? 'text-bad animate-led' : ''}`}>
                {Math.floor(timeLeft / 60)}:{String(Math.floor(timeLeft % 60)).padStart(2, '0')}
              </span>
            )}
          </div>
        ) : (
          <span className="flex-1 label">Free play — start a lesson to get prompts</span>
        )}

        <div style={nodrag}><WindowControls isOverlay={isOverlay} onToggleOverlay={onToggleOverlay} /></div>
      </div>

      {/* Controller */}
      <div className={`${PANEL} p-2 flex-1 min-h-0 flex items-center justify-center`}>
        <DJ202Wireframe values={valuesByName} pulses={pulses} highlights={highlights} deckState={deckState}
                        style={{ width: '100%', height: '100%' }} />
      </div>

      {/* Next move */}
      {challenge && next && (
        <div className={`${PANEL} px-3 py-2.5 shrink-0 flex flex-col gap-2`}>
          <div className="flex items-center gap-3">
            <span className="label text-focus shrink-0">Next</span>
            {next.control && <span className="font-mono text-micro shrink-0 text-dim">{controlShort(next.control)}</span>}
            <span className="text-sm font-semibold truncate flex-1">{next.description}</span>
            {active && (
              <>
                <span className="flex gap-1 shrink-0" aria-hidden="true">
                  {challenge.criteria.map((c) => (
                    <span key={c.id} className={`h-1.5 w-4 rounded-full ${challenge.status[c.id] ? 'bg-ok' : c === next ? 'bg-focus' : 'bg-panel3'}`} />
                  ))}
                </span>
                <span className="num text-micro text-dim shrink-0">{metCount}/{challenge.criteria.length}</span>
              </>
            )}
          </div>
          {active && lanes.length > 0 && lanes.length <= 4 && (
            <BeatGrid lanes={lanes} markers={markers} current={beatClock.beat} highlightLane={next.control} compact />
          )}
        </div>
      )}
    </div>
  )
}
