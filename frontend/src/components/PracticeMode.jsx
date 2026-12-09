import { useEffect, useState, useRef, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useWs } from '../hooks/useWebSocket'

function Stars({ count, big = false }) {
  const cls = big ? 'text-4xl' : 'text-xl'
  return (
    <span>
      {[1, 2, 3].map((i) => (
        <span key={i} className={`${cls} ${i <= count ? 'text-warning' : 'text-border'}`}>★</span>
      ))}
    </span>
  )
}

function CriterionRow({ criterion, met }) {
  return (
    <div className={met ? 'criterion-met' : 'criterion-pending'}>
      <span className="text-lg">{met ? '✓' : '○'}</span>
      <span className="text-sm font-medium flex-1">{criterion.description}</span>
      {criterion.required === false && (
        <span className="text-xs opacity-60 shrink-0">bonus</span>
      )}
      <span className="text-xs opacity-60 shrink-0">{Math.round((criterion.weight || 0) * 100)}%</span>
    </div>
  )
}

function SetupRow({ criterion, met }) {
  return (
    <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition-all ${
      met ? 'bg-success/10 border-success/30' : 'bg-surface border-border'
    }`}>
      <span className={`text-lg font-bold ${met ? 'text-success' : 'text-muted'}`}>
        {met ? '✓' : '○'}
      </span>
      <span className={`text-sm font-medium flex-1 ${met ? 'text-success' : 'text-ink2'}`}>
        {criterion.description}
      </span>
      {met && <span className="text-xs text-success font-mono">ready</span>}
    </div>
  )
}

// Calibration challenge. The DJ-202 preset is seeded on first run, so the default
// path only asks for the controls lessons need that the preset can't cover.
function CalibrationChallenge({ lesson }) {
  const { send, on } = useWs()
  const allSteps = lesson.challenge.steps || []
  const [status, setStatus] = useState(null) // /api/mappings/status
  const [mode, setMode] = useState(null) // null (choosing) | 'missing' | 'full'
  const [steps, setSteps] = useState([])
  const [currentStep, setCurrentStep] = useState(0)
  const [collecting, setCollecting] = useState(false)
  const [collectPct, setCollectPct] = useState(0)
  const [lastDetected, setLastDetected] = useState(null)
  const [finishing, setFinishing] = useState(false)
  const [missingAfter, setMissingAfter] = useState(null)
  const [done, setDone] = useState(false)

  const refreshStatus = useCallback(
    () => fetch('/api/mappings/status').then((r) => r.json()).then((s) => { setStatus(s); return s }),
    [],
  )
  useEffect(() => { refreshStatus() }, [refreshStatus])

  const begin = (which, missing = status?.missing || []) => {
    const list = which === 'full' ? allSteps : allSteps.filter((s) => missing.includes(s.control))
    setSteps(list)
    setCurrentStep(0)
    setMissingAfter(null)
    setMode(which)
    if (list.length === 0) finish()
  }

  const finish = useCallback(() => {
    setFinishing(true)
    send({ type: 'cancel_mapping' })
    send({ type: 'complete_calibration' })
  }, [send])

  // Arm mapping for the current step; always disarm on unmount so the backend
  // never keeps swallowing MIDI into a mapping nobody is watching.
  useEffect(() => {
    if (!mode || finishing) return
    if (currentStep < steps.length) {
      setCollecting(false)
      setCollectPct(0)
      send({ type: 'start_mapping', control_name: steps[currentStep].control })
    } else if (steps.length > 0) {
      finish()
    }
  }, [mode, currentStep, steps, finishing, send, finish])
  useEffect(() => () => send({ type: 'cancel_mapping' }), [send])

  useEffect(() => on('mapping_collecting', (d) => {
    setCollecting(true)
    setCollectPct(Math.min(100, (d.elapsed / d.window) * 100))
  }), [on])

  useEffect(() => on('mapping_detected', (d) => {
    setLastDetected(d)
    setCollecting(false)
    setCollectPct(100)
    setTimeout(() => setCurrentStep((s) => s + 1), 800)
  }), [on])

  useEffect(() => on('calibration_incomplete', (d) => {
    setFinishing(false)
    setMissingAfter(d.missing)
    setMode(null)
  }), [on])

  useEffect(() => on('challenge_complete', (d) => {
    if (d.lesson_id === lesson.id) setDone(true)
  }), [on, lesson.id])

  const skip = () => {
    send({ type: 'cancel_mapping' })
    setCurrentStep((s) => s + 1)
  }

  if (done) {
    return (
      <div className="text-center py-12 space-y-6">
        <h2 className="text-2xl font-bold text-ink">Controller ready</h2>
        <p className="text-muted">Every control the lessons use is mapped. You can remap anything later in Setup.</p>
        <Link to="/lessons" className="btn-primary inline-block">Continue to Lessons →</Link>
      </div>
    )
  }

  if (!status) return <p className="text-center text-muted py-12">Checking your mappings…</p>

  if (!mode) {
    const missing = missingAfter || status.missing
    return (
      <div className="max-w-xl mx-auto space-y-6">
        {missingAfter && (
          <div className="criterion-violation">
            <span className="text-sm flex-1">
              Still unmapped: {missingAfter.join(', ')}. Lessons need these.
            </span>
          </div>
        )}
        <div className="card space-y-4">
          <p className="eyebrow">Recommended</p>
          <h2 className="text-xl font-bold text-ink">Use the {status.preset_name} defaults</h2>
          <p className="text-sm text-muted">
            Most controls are already mapped from a known-good DJ-202 profile.
            {missing.length > 0
              ? ` You'll map the ${missing.length} remaining control${missing.length > 1 ? 's' : ''} the lessons need.`
              : ' Nothing left to map.'}
          </p>
          <button className="btn-primary w-full" onClick={() => refreshStatus().then((s) => begin('missing', s.missing))}>
            {missing.length > 0 ? `Map ${missing.length} remaining control${missing.length > 1 ? 's' : ''}` : 'Finish setup'}
          </button>
        </div>
        <div className="card space-y-3">
          <h2 className="font-semibold text-ink">Full calibration</h2>
          <p className="text-sm text-muted">
            Walk through all {allSteps.length} controls. Use this if your controller is in a different mode
            or the defaults don't respond. Any step can be skipped.
          </p>
          <button className="btn-secondary w-full" onClick={() => begin('full')}>Calibrate everything</button>
        </div>
      </div>
    )
  }

  if (finishing || currentStep >= steps.length) {
    return <p className="text-center text-muted py-12">Checking your mappings…</p>
  }

  const step = steps[currentStep]
  const isButton = step?.instruction?.toLowerCase().includes('press') || step?.instruction?.toLowerCase().includes('hold')
  return (
    <div className="max-w-xl mx-auto space-y-8">
      <div className="text-center">
        <p className="text-muted text-sm mb-2">Control {currentStep + 1} of {steps.length}</p>
        <div className="w-full bg-border rounded-full h-2 mb-1">
          <div className="bg-primary h-2 rounded-full transition-all" style={{ width: `${(currentStep / steps.length) * 100}%` }} />
        </div>
      </div>

      <div className={`card text-center py-10 transition-all ${collecting ? 'border-warning/60' : 'border-primary/40 animate-pulse-glow'}`}>
        <p className="text-muted text-sm mb-4">
          {collecting
            ? (isButton ? 'Press it a few more times…' : 'Keep moving it…')
            : (isButton ? 'Press this control:' : 'Move this control:')}
        </p>
        <h2 className="text-2xl font-bold text-ink">{step.instruction}</h2>
        <p className="text-muted text-sm mt-3">
          {isButton ? 'Press and release several times' : 'Move it slowly from one extreme to the other'}
        </p>
      </div>

      {collecting && (
        <div className="card border-warning/30 space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-warning font-medium">Analysing signal…</span>
            <span className="text-muted font-mono">{Math.round(collectPct)}%</span>
          </div>
          <div className="h-2 bg-border rounded-full overflow-hidden">
            <div className="h-2 bg-warning rounded-full transition-all duration-200" style={{ width: `${collectPct}%` }} />
          </div>
        </div>
      )}

      {!collecting && lastDetected && collectPct === 100 && (
        <div className="card border-success/40 flex items-center gap-3">
          <span className="text-success text-2xl">✓</span>
          <div>
            <p className="font-semibold text-ink">Mapped!</p>
            <p className="text-xs text-muted font-mono">
              Ch{lastDetected.channel} · {lastDetected.message_type === 'control_change' ? 'CC' : 'Note'}#{lastDetected.number}
            </p>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <p className="text-muted text-sm">{collecting ? '' : 'Waiting for MIDI input…'}</p>
        <button className="btn-secondary text-sm" onClick={skip}>Skip this control</button>
      </div>
    </div>
  )
}

// Main technique challenge
export default function PracticeMode() {
  const { id } = useParams()
  const { send, on } = useWs()
  const [lesson, setLesson] = useState(null)
  const [nextLesson, setNextLesson] = useState(null)
  // ready | setup | active | complete
  const [phase, setPhase] = useState('ready')
  const [criteria, setCriteria] = useState([])
  const [criteriaStatus, setCriteriaStatus] = useState({})
  const [setupCriteria, setSetupCriteria] = useState([])
  const [setupStatus, setSetupStatus] = useState({})
  const [timeLeft, setTimeLeft] = useState(null)
  const [result, setResult] = useState(null)
  const [recentEvents, setRecentEvents] = useState([])
  const [violationFlash, setViolationFlash] = useState(null)
  const [clockState, setClockState] = useState({ is_playing: false, bpm: null, beat: 1 })
  const [error, setError] = useState(null)
  const timerRef = useRef(null)
  const violationTimerRef = useRef(null)

  const refreshNext = useCallback(() => {
    fetch('/api/lessons')
      .then((r) => r.json())
      .then((all) => {
        const sorted = all.sort((a, b) => a.id - b.id)
        setNextLesson(sorted.find((l) => l.id > parseInt(id) && !l.locked) || null)
      })
      .catch(() => setNextLesson(null))
  }, [id])

  useEffect(() => {
    setPhase('ready')
    setResult(null)
    setError(null)
    fetch(`/api/lessons/${id}`)
      .then((r) => r.json())
      .then((l) => {
        setLesson(l)
        refreshNext()
        // Resume a challenge already running for this lesson (e.g. after leaving overlay mode).
        send({ type: 'get_active_challenge' })
      })
  }, [id, refreshNext, send])

  useEffect(() => {
    return on('challenge_state', (d) => {
      const c = d.challenge
      if (!c || c.lesson_id !== parseInt(id)) return
      setCriteria(c.criteria || [])
      setCriteriaStatus(c.criteria_status || {})
      setSetupCriteria(c.setup_criteria || [])
      setSetupStatus(c.setup_status || {})
      if (c.phase === 'active') {
        setTimeLeft(Math.ceil(c.time_left ?? c.duration))
        setPhase('active')
      } else {
        setPhase('setup')
      }
    })
  }, [on, id])

  useEffect(() => {
    return on('challenge_error', (d) => {
      if (d.lesson_id !== parseInt(id)) return
      setError(d.error)
      setPhase('ready')
    })
  }, [on, id])

  useEffect(() => {
    return on('challenge_aborted', (d) => {
      if (d.lesson_id !== parseInt(id)) return
      clearInterval(timerRef.current)
      setPhase('ready')
    })
  }, [on, id])

  // Listen for clock state
  useEffect(() => {
    return on('clock_state', (d) => setClockState(d))
  }, [on])

  const startChallenge = useCallback(() => {
    if (!lesson) return
    setError(null)
    const crit = lesson.challenge?.criteria || []
    const setup = lesson.challenge?.setup || []
    setCriteria(crit)
    setCriteriaStatus(Object.fromEntries(crit.map((c) => [c.id, false])))
    setSetupCriteria(setup)
    setSetupStatus(Object.fromEntries(setup.map((c) => [c.id, false])))
    send({ type: 'start_challenge', lesson_id: lesson.id })
    // If lesson has setup, enter setup phase; backend will fire challenge_started when done
    // If no setup, backend fires challenge_started immediately
    setPhase(setup.length > 0 ? 'setup' : 'waitstart')
  }, [lesson, send])

  // Backend broadcasts challenge_setup when entering setup phase (carries initial status)
  useEffect(() => {
    return on('challenge_setup', (d) => {
      if (d.lesson_id !== parseInt(id)) return
      setSetupCriteria(d.setup_criteria || [])
      setSetupStatus(Object.fromEntries((d.setup_criteria || []).map((c) => [
        c.id,
        (d.setup_status || {})[c.id] || false,
      ])))
      setCriteria(d.criteria || [])
      setCriteriaStatus(Object.fromEntries((d.criteria || []).map((c) => [c.id, false])))
      setPhase('setup')
    })
  }, [on, id])

  // Setup criterion met
  useEffect(() => {
    return on('setup_criterion_met', (d) => {
      setSetupStatus((s) => ({ ...s, [d.criterion_id]: true }))
    })
  }, [on])

  // challenge_started fires when setup is complete (or immediately if no setup)
  useEffect(() => {
    return on('challenge_started', (d) => {
      if (d.lesson_id !== parseInt(id)) return
      setTimeLeft(d.duration || lesson?.challenge?.duration || 60)
      setPhase('active')
    })
  }, [on, id, lesson])

  // Timer — only runs in active phase
  useEffect(() => {
    if (phase !== 'active') return
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(timerRef.current)
          return 0
        }
        return t - 1
      })
    }, 1000)
    return () => clearInterval(timerRef.current)
  }, [phase])

  useEffect(() => {
    return on('criterion_met', (d) => {
      setCriteriaStatus((s) => ({ ...s, [d.criterion_id]: true }))
    })
  }, [on])

  useEffect(() => {
    return on('violation', (d) => {
      setViolationFlash(d)
      clearTimeout(violationTimerRef.current)
      violationTimerRef.current = setTimeout(() => setViolationFlash(null), 2500)
    })
  }, [on])

  useEffect(() => {
    return on('challenge_complete', (d) => {
      if (d.lesson_id !== parseInt(id)) return
      clearInterval(timerRef.current)
      setResult(d)
      setPhase('complete')
      refreshNext()
    })
  }, [on, id, refreshNext])

  useEffect(() => {
    return on('midi_event', (d) => {
      if (phase !== 'active') return
      const label = d.control_name || `Ch${d.channel} ${d.message_type === 'control_change' ? 'CC' : 'Note'}${d.number}`
      setRecentEvents((e) => [{ label, value: d.value, ts: Date.now() }, ...e].slice(0, 6))
    })
  }, [on, phase])

  if (!lesson) return <div className="text-center text-muted py-20">Loading…</div>

  const isCalibration = lesson.challenge?.type === 'calibration'
  const duration = lesson.challenge?.duration || 60
  const timerPct = timeLeft !== null ? (timeLeft / duration) * 100 : 100

  // BPM/beat indicator (shown during active and setup phases)
  const ClockBadge = () => {
    if (!clockState.bpm && !clockState.is_playing) return null
    return (
      <div className="flex items-center gap-2 text-xs font-mono">
        {clockState.is_playing ? (
          <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
        ) : (
          <span className="w-2 h-2 rounded-full bg-muted" />
        )}
        {clockState.bpm ? (
          <span className="text-accent font-bold">{clockState.bpm} BPM</span>
        ) : (
          <span className="text-muted">{clockState.is_playing ? 'Playing' : 'Stopped'}</span>
        )}
        {clockState.bpm && (
          <span className="text-muted">beat {clockState.beat}/4</span>
        )}
      </div>
    )
  }

  // ── CALIBRATION ─────────────────────────────────────────────────────────────
  if (isCalibration) {
    return (
      <div className="max-w-3xl mx-auto space-y-6 animate-slide-in">
        <Link to={`/lessons/${id}`} className="text-muted hover:text-ink text-sm flex items-center gap-2">
          ← Back to Lesson
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-ink">{lesson.title}</h1>
          <p className="text-muted">Controller calibration — move each control when prompted</p>
        </div>
        <CalibrationChallenge lesson={lesson} />
      </div>
    )
  }

  // ── READY ────────────────────────────────────────────────────────────────────
  if (phase === 'ready') {
    const hasSetup = (lesson.challenge?.setup || []).length > 0
    return (
      <div className="max-w-3xl mx-auto space-y-6 animate-slide-in">
        <Link to={`/lessons/${id}`} className="text-muted hover:text-ink text-sm flex items-center gap-2">
          ← Back to Lesson
        </Link>
        <div className="card text-center py-12 space-y-6">
          <div className="text-5xl">🎚️</div>
          <div>
            <h1 className="text-2xl font-bold text-ink">{lesson.title}</h1>
            <p className="text-muted mt-1">{lesson.challenge?.description}</p>
          </div>

          {hasSetup && (
            <div className="text-left max-w-sm mx-auto space-y-2">
              <p className="text-xs font-semibold text-muted uppercase tracking-widest">Starting position required</p>
              {(lesson.challenge.setup || []).map((s) => (
                <p key={s.id} className="text-sm text-ink2 pl-3 border-l-2 border-warning/40">{s.description}</p>
              ))}
              <p className="text-xs text-muted italic">Timer starts automatically once in position.</p>
            </div>
          )}

          <div className="space-y-2 text-left max-w-sm mx-auto">
            {lesson.challenge?.hints?.map((h, i) => (
              <p key={i} className="text-sm text-muted pl-3 border-l-2 border-primary/40">{h}</p>
            ))}
          </div>

          <div className="flex items-center justify-center gap-6 text-sm text-muted">
            <span>⏱ {duration}s time limit</span>
            <span>⚡ up to {lesson.xp_reward} XP</span>
          </div>

          {error && <p className="text-sm text-secondary">{error}</p>}
          {lesson.locked ? (
            <div className="space-y-3">
              <p className="text-sm text-muted">Locked — earn a star on the prerequisite lessons first.</p>
              <Link to="/lessons" className="btn-secondary inline-block">Back to the tree</Link>
            </div>
          ) : (
            <button className="btn-primary text-lg px-10 py-4" onClick={startChallenge}>
              {hasSetup ? 'Get in Position' : 'Start Challenge'}
            </button>
          )}
        </div>
      </div>
    )
  }

  // ── SETUP PHASE ──────────────────────────────────────────────────────────────
  if (phase === 'setup' || phase === 'waitstart') {
    const setupDone = setupCriteria.length > 0 && setupCriteria.every((c) => setupStatus[c.id])
    const metCount = Object.values(setupStatus).filter(Boolean).length

    return (
      <div className="max-w-3xl mx-auto space-y-6 animate-slide-in">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-ink">{lesson.title}</h1>
          <ClockBadge />
        </div>

        <div className="card border-warning/40 space-y-4">
          <div className="flex items-center gap-3">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${
              setupDone ? 'bg-success/20 text-success' : 'bg-warning/20 text-warning animate-pulse'
            }`}>
              {setupDone ? '✓' : '⚙'}
            </div>
            <div>
              <p className="font-semibold text-ink">
                {setupDone ? 'Position confirmed — starting…' : 'Get in starting position'}
              </p>
              <p className="text-muted text-sm">
                {setupDone
                  ? 'Timer starting now'
                  : `${metCount}/${setupCriteria.length} conditions met — timer starts when all ready`}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {setupCriteria.map((c) => (
              <SetupRow key={c.id} criterion={c} met={setupStatus[c.id] || false} />
            ))}
          </div>
        </div>

        <div className="card space-y-3">
          <h2 className="font-semibold text-ink text-sm">Then complete these criteria:</h2>
          <div className="space-y-2 opacity-50">
            {criteria.map((c) => (
              <div key={c.id} className="flex items-center gap-3 px-4 py-2 text-sm text-muted">
                <span>○</span>
                <span className="flex-1">{c.description}</span>
                {c.required === false && <span className="text-xs opacity-60">bonus</span>}
              </div>
            ))}
          </div>
        </div>

        <button
          className="btn-secondary w-full text-sm"
          onClick={() => send({ type: 'abort_challenge' })}
        >
          Cancel
        </button>
      </div>
    )
  }

  // ── ACTIVE CHALLENGE ──────────────────────────────────────────────────────────
  if (phase === 'active') {
    const metCount = Object.values(criteriaStatus).filter(Boolean).length
    const pct = criteria.length > 0 ? (metCount / criteria.length) * 100 : 0

    return (
      <div className="max-w-3xl mx-auto space-y-6 animate-slide-in">
        {/* Timer bar */}
        <div>
          <div className="flex justify-between text-sm mb-2">
            <span className="font-semibold text-ink">{lesson.title}</span>
            <div className="flex items-center gap-3">
              <ClockBadge />
              <span className={`font-mono font-bold ${timeLeft <= 10 ? 'text-secondary' : 'text-ink'}`}>
                {timeLeft > 0 ? `${timeLeft}s` : 'Scoring…'}
              </span>
            </div>
          </div>
          <div className="xp-bar h-2">
            <div
              className={`h-full rounded-full transition-all duration-1000 ${
                timeLeft <= 10 ? 'bg-ink animate-pulse' : 'bg-ink'
              }`}
              style={{ width: `${timerPct}%` }}
            />
          </div>
        </div>

        {violationFlash && (
          <div className="criterion-violation animate-slide-in">
            <span className="text-lg">⚠</span>
            <div className="flex-1">
              <span className="text-sm font-medium">{violationFlash.description}</span>
            </div>
            <span className="text-xs font-mono font-bold">-{violationFlash.deduction}pts</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {/* Criteria */}
          <div className="card space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-ink">Criteria</h2>
              <span className="text-sm text-muted">{metCount}/{criteria.length}</span>
            </div>
            <div className="xp-bar h-1.5 mb-1">
              <div className="xp-bar-fill" style={{ width: `${pct}%` }} />
            </div>
            <div className="space-y-2">
              {criteria.map((c) => (
                <CriterionRow key={c.id} criterion={c} met={criteriaStatus[c.id] || false} />
              ))}
            </div>
          </div>

          {/* Live MIDI */}
          <div className="card space-y-3">
            <h2 className="font-semibold text-ink">Live Input</h2>
            {recentEvents.length === 0 ? (
              <p className="text-muted text-sm">Move a control to see input…</p>
            ) : (
              <div className="space-y-1.5 font-mono text-xs">
                {recentEvents.map((e, i) => (
                  <div
                    key={`${e.ts}-${i}`}
                    className="flex items-center gap-3 midi-event-row text-ink3"
                  >
                    <span className="text-accent w-32 truncate">{e.label}</span>
                    <div className="flex-1 bg-surface rounded h-1.5">
                      <div
                        className="bg-primary h-1.5 rounded transition-all duration-100"
                        style={{ width: `${(e.value / 127) * 100}%` }}
                      />
                    </div>
                    <span className="text-muted w-6 text-right">{e.value}</span>
                  </div>
                ))}
              </div>
            )}

            <button
              className="btn-danger w-full mt-4"
              onClick={() => send({ type: 'end_challenge' })}
            >
              End Early
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ── COMPLETE ─────────────────────────────────────────────────────────────────
  if (phase === 'complete' && result) {
    return (
      <div className="max-w-2xl mx-auto space-y-6 animate-slide-in">
        <div className="card text-center py-10 space-y-4">
          <div className="text-6xl">
            {result.stars === 3 ? '🏆' : result.stars === 2 ? '🎉' : result.stars === 1 ? '👍' : '💪'}
          </div>
          <h2 className="text-3xl font-bold text-ink">
            {result.stars >= 2 ? 'Great work!' : result.stars === 1 ? 'Good effort!' : 'Keep practicing!'}
          </h2>
          <Stars count={result.stars} big />
          <div className="flex items-center justify-center gap-8 text-lg">
            <div>
              <p className="text-muted text-sm">Score</p>
              <p className="text-3xl font-bold text-ink">{result.score}%</p>
            </div>
            <div>
              <p className="text-muted text-sm">XP Earned</p>
              <p className="text-3xl font-bold text-primary">+{result.xp_earned}</p>
              {result.improved === false && <p className="text-xs text-muted">practice XP — beat your best for more</p>}
            </div>
          </div>
        </div>

        {result.feedback?.length > 0 && (
          <div className="card space-y-3">
            <h3 className="font-semibold text-ink">Breakdown</h3>
            {result.feedback.map((f) => (
              <div
                key={f.criterion_id}
                className={
                  f.is_violation
                    ? 'criterion-violation'
                    : f.met
                    ? 'criterion-met'
                    : f.required
                    ? 'criterion-failed'
                    : 'criterion-pending'
                }
              >
                <span>{f.is_violation ? '⚠' : f.met ? '✓' : '✗'}</span>
                <span className="text-sm flex-1">
                  {f.description}
                  {f.timing && <span className="block text-xs opacity-70">{f.timing.note}</span>}
                  {f.pacing && <span className="block text-xs opacity-70">Pacing: {f.pacing.note}</span>}
                </span>
                {f.credit !== undefined && f.met && f.credit < 1 && (
                  <span className="text-xs font-mono">{Math.round(f.credit * 100)}% credit</span>
                )}
                {f.is_violation && (
                  <span className="text-xs font-mono font-bold">-{f.deduction}pts</span>
                )}
                {!f.is_violation && !f.required && (
                  <span className="text-xs opacity-60">optional</span>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="flex gap-4">
          <button className="btn-secondary flex-1" onClick={() => {
            setPhase('ready')
            setResult(null)
            setCriteriaStatus({})
            setSetupStatus({})
            setRecentEvents([])
          }}>
            Try Again
          </button>
          {nextLesson && result.stars > 0 ? (
            <Link to={`/practice/${nextLesson.id}`} className="btn-primary flex-1 text-center">
              Next Lesson →
            </Link>
          ) : (
            <Link to="/lessons" className="btn-primary flex-1 text-center">
              All Lessons
            </Link>
          )}
        </div>
      </div>
    )
  }

  return null
}
