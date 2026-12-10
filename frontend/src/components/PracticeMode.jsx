import { useEffect, useState, useRef, useCallback, useMemo } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useWs } from '../hooks/useWebSocket'
import { useControllerState } from '../hooks/useControllerState'
import DJ202Wireframe from './DJ202Wireframe'
import { Icon, LessonIcon, controlIcon } from './icons'
import BeatGrid, { useBeatClock, markerBeat, lanesFor, GRID_BEATS } from './BeatGrid'
import {
  Module, Stars, Meter, Led, Loading, ControlGlyph,
  controlShort, controlKind, conditionVerb, zoneFor,
} from './ui'

const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.max(0, Math.floor(s % 60))).padStart(2, '0')}`

function gridBeats(timing) {
  if (!timing) return null
  const g = timing.grid ?? 'bar'
  return typeof g === 'number' ? g : GRID_BEATS[g] ?? 4
}

// First criterion that can be met right now (its `after` is satisfied).
function nextCriterion(criteria, status) {
  return criteria.find((c) => !status[c.id] && (!c.after || status[c.after])) || criteria.find((c) => !status[c.id]) || null
}

function markersFor(criteria, status, metInfo) {
  return criteria
    .filter((c) => status[c.id] && metInfo[c.id] && c.control)
    .map((c) => {
      const t = metInfo[c.id].timing
      return {
        lane: c.control,
        beat: markerBeat(metInfo[c.id]),
        kind: t?.checked && !t.on_grid ? 'late' : 'hit',
        label: c.description,
      }
    })
    .filter((m) => m.beat != null)
}

// ── Calibration (Lesson 1) ───────────────────────────────────────────────────
// The DJ-202 preset is seeded on first run, so the default path only asks for the
// controls lessons need that the preset can't cover.
function CalibrationChallenge({ lesson }) {
  const { send, on } = useWs()
  const allSteps = lesson.challenge.steps || []
  const [status, setStatus] = useState(null)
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

  const finish = useCallback(() => {
    setFinishing(true)
    send({ type: 'cancel_mapping' })
    send({ type: 'complete_calibration' })
  }, [send])

  const begin = (which, missing = status?.missing || []) => {
    const list = which === 'full' ? allSteps : allSteps.filter((s) => missing.includes(s.control))
    setSteps(list)
    setCurrentStep(0)
    setMissingAfter(null)
    setMode(which)
    if (list.length === 0) finish()
  }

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
      <Module tag="Done" tone="invert" className="md:col-span-3 flex flex-col items-start gap-4 py-10">
        <h2 className="h-display text-onaccent">Controller ready.</h2>
        <p className="text-onaccent/70 max-w-lg">Every control the lessons use is mapped. You can remap anything later in Setup.</p>
        <Link to="/lessons" className="key key-lg bg-onaccent text-fg hover:bg-black">Continue to the tree →</Link>
      </Module>
    )
  }

  if (!status || finishing || (mode && currentStep >= steps.length)) {
    return <div className="md:col-span-3"><Loading>Checking your mappings…</Loading></div>
  }

  if (!mode) {
    const missing = missingAfter || status.missing
    return (
      <>
        {missingAfter && (
          <div role="alert" className="md:col-span-3 rounded-xl border border-bad/70 bg-bad/10 px-5 py-3 text-sm">
            Still unmapped: <span className="font-mono">{missingAfter.map(controlShort).join(', ')}</span> — lessons need these.
          </div>
        )}
        <Module tag="Recommended" tone="invert" className="md:col-span-2 flex flex-col min-h-[240px]">
          <h2 className="text-3xl font-semibold tracking-[-0.035em] text-onaccent mt-auto">Use the {status.preset_name} defaults</h2>
          <p className="text-onaccent/70 mt-2 max-w-lg">
            Most controls are already mapped from a known-good DJ-202 profile.
            {missing.length > 0
              ? ` You'll map the ${missing.length} remaining control${missing.length > 1 ? 's' : ''} the lessons need.`
              : ' Nothing left to map.'}
          </p>
          <button className="key key-lg mt-5 self-start bg-onaccent text-fg hover:bg-black"
                  onClick={() => refreshStatus().then((s) => begin('missing', s.missing))}>
            {missing.length > 0 ? `Map ${missing.length} control${missing.length > 1 ? 's' : ''} →` : 'Finish setup →'}
          </button>
        </Module>
        <Module tag="Full calibration" className="flex flex-col">
          <p className="body text-sm">
            Walk through all {allSteps.length} controls. Use this if your controller is in a different mode or the defaults don't respond. Any step can be skipped.
          </p>
          <button className="key-outline mt-auto self-start" onClick={() => begin('full')}>Calibrate everything</button>
        </Module>
      </>
    )
  }

  const step = steps[currentStep]
  const kind = controlKind(step.control)
  const isButton = kind === 'button'
  return (
    <>
      <Module tag={`Control ${currentStep + 1} of ${steps.length}`} className="md:col-span-2 flex flex-col min-h-[320px]"
              right={<Meter pct={(currentStep / steps.length) * 100} className="w-32" />}>
        <p className="label text-focus">{isButton ? 'Press this' : 'Move this'}</p>
        <h2 className="h-display mt-2">{step.instruction}</h2>
        <p className="body mt-3">{isButton ? 'Press and release it several times.' : 'Move it slowly from one end to the other.'}</p>
        <div className="mt-auto pt-6">
          {collecting ? (
            <>
              <div className="flex justify-between label mb-2">
                <span>Listening…</span><span className="num">{Math.round(collectPct)}%</span>
              </div>
              <Meter pct={collectPct} />
            </>
          ) : lastDetected && collectPct === 100 ? (
            <p className="font-mono text-sm text-ok">
              ✓ Mapped — Ch{lastDetected.channel} · {lastDetected.message_type === 'control_change' ? 'CC' : 'Note'} {lastDetected.number}
            </p>
          ) : (
            <p className="label flex items-center gap-2"><Led on pulse color="focus" />Waiting for MIDI…</p>
          )}
        </div>
      </Module>
      <Module tag="Control" className="flex flex-col items-center justify-center gap-4">
        <Icon name={controlIcon(step.control)} size={96} strokeWidth={1} className="text-fg" />
        <span className="font-mono text-xs uppercase">{controlShort(step.control)}</span>
        <button className="key-outline key-sm" onClick={skip}>Skip this control</button>
      </Module>
    </>
  )
}

// ── Technique challenge ─────────────────────────────────────────────────────
export default function PracticeMode() {
  const { id } = useParams()
  const lessonId = parseInt(id)
  const { send, on } = useWs()
  const { valuesByName, pulses, deckState } = useControllerState()
  const [lesson, setLesson] = useState(null)
  const [notFound, setNotFound] = useState(false)
  const [nextLesson, setNextLesson] = useState(null)
  // ready | waitstart | setup | active | complete
  const [phase, setPhase] = useState('ready')
  const [criteria, setCriteria] = useState([])
  const [criteriaStatus, setCriteriaStatus] = useState({})
  const [setupCriteria, setSetupCriteria] = useState([])
  const [setupStatus, setSetupStatus] = useState({})
  const [metInfo, setMetInfo] = useState({})
  const [liveScore, setLiveScore] = useState(0)
  const [deducted, setDeducted] = useState(0)
  const [startedAt, setStartedAt] = useState(null)
  const [duration, setDuration] = useState(60)
  const [now, setNow] = useState(Date.now())
  const [result, setResult] = useState(null)
  const [violationFlash, setViolationFlash] = useState(null)
  const [clockState, setClockState] = useState({ is_playing: false, bpm: null, beat: 1, bar: 0 })
  const [error, setError] = useState(null)
  const violationTimerRef = useRef(null)

  const refreshNext = useCallback(() => {
    fetch('/api/skill-tree')
      .then((r) => r.json())
      .then((t) => {
        const open = t.nodes
          .filter((n) => n.state === 'available' && n.id !== lessonId)
          .sort((a, b) => a.phase - b.phase || a.order_in_phase - b.order_in_phase)
        setNextLesson(open[0] || null)
      })
      .catch(() => setNextLesson(null))
  }, [lessonId])

  const resetRun = () => {
    setCriteriaStatus({})
    setSetupStatus({})
    setMetInfo({})
    setLiveScore(0)
    setDeducted(0)
    setStartedAt(null)
    setViolationFlash(null)
  }

  useEffect(() => {
    setPhase('ready')
    setResult(null)
    setError(null)
    setNotFound(false)
    resetRun()
    fetch(`/api/lessons/${id}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((l) => {
        setLesson(l)
        setDuration(l.challenge?.duration || 60)
        refreshNext()
        // Resume a challenge already running for this lesson (e.g. after leaving overlay mode).
        send({ type: 'get_active_challenge' })
      })
      .catch(() => setNotFound(true))
  }, [id, refreshNext, send])

  useEffect(() => on('challenge_state', (d) => {
    const c = d.challenge
    if (!c || c.lesson_id !== lessonId) return
    setCriteria(c.criteria || [])
    setCriteriaStatus(c.criteria_status || {})
    setSetupCriteria(c.setup_criteria || [])
    setSetupStatus(c.setup_status || {})
    setDuration(c.duration)
    setLiveScore(c.score ?? 0)
    setMetInfo(Object.fromEntries(Object.entries(c.met || {}).map(([k, v]) => [k, { ...v, bpm: clockState.bpm }])))
    if (c.phase === 'active') {
      setStartedAt(Date.now() - (c.elapsed || 0) * 1000)
      setPhase('active')
    } else {
      setPhase('setup')
    }
  }), [on, lessonId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => on('challenge_error', (d) => {
    if (d.lesson_id !== lessonId) return
    setError(d.error)
    setPhase('ready')
  }), [on, lessonId])

  useEffect(() => on('challenge_aborted', (d) => {
    if (d.lesson_id !== lessonId) return
    setPhase('ready')
    resetRun()
  }), [on, lessonId])

  useEffect(() => on('clock_state', setClockState), [on])

  const startChallenge = useCallback(() => {
    if (!lesson) return
    setError(null)
    resetRun()
    const crit = lesson.challenge?.criteria || []
    const setup = lesson.challenge?.setup || []
    setCriteria(crit)
    setCriteriaStatus(Object.fromEntries(crit.map((c) => [c.id, false])))
    setSetupCriteria(setup)
    setSetupStatus(Object.fromEntries(setup.map((c) => [c.id, false])))
    send({ type: 'start_challenge', lesson_id: lesson.id })
    // With setup, the backend sends challenge_setup; without, challenge_started right away.
    setPhase(setup.length > 0 ? 'setup' : 'waitstart')
  }, [lesson, send])

  useEffect(() => on('challenge_setup', (d) => {
    if (d.lesson_id !== lessonId) return
    setSetupCriteria(d.setup_criteria || [])
    setSetupStatus(Object.fromEntries((d.setup_criteria || []).map((c) => [c.id, (d.setup_status || {})[c.id] || false])))
    setCriteria(d.criteria || [])
    setCriteriaStatus(Object.fromEntries((d.criteria || []).map((c) => [c.id, false])))
    setPhase('setup')
  }), [on, lessonId])

  useEffect(() => on('setup_criterion_met', (d) => {
    setSetupStatus((s) => ({ ...s, [d.criterion_id]: true }))
  }), [on])

  useEffect(() => on('challenge_started', (d) => {
    if (d.lesson_id !== lessonId) return
    setDuration(d.duration || 60)
    setStartedAt(Date.now())
    setPhase('active')
  }), [on, lessonId])

  // Clock for the countdown (derived from startedAt, so it never drifts).
  useEffect(() => {
    if (phase !== 'active') return
    const t = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(t)
  }, [phase])

  useEffect(() => on('criterion_met', (d) => {
    setCriteriaStatus((s) => ({ ...s, [d.criterion_id]: true }))
    setMetInfo((m) => ({ ...m, [d.criterion_id]: { beats: d.beats, elapsed: d.elapsed, bpm: d.bpm, timing: d.timing } }))
    if (d.score != null) setLiveScore(d.score)
  }), [on])

  useEffect(() => () => clearTimeout(violationTimerRef.current), [])
  useEffect(() => on('violation', (d) => {
    setViolationFlash(d)
    setDeducted((x) => x + (d.deduction || 0))
    if (d.score != null) setLiveScore(d.score)
    clearTimeout(violationTimerRef.current)
    violationTimerRef.current = setTimeout(() => setViolationFlash(null), 3000)
  }), [on])

  useEffect(() => on('challenge_complete', (d) => {
    if (d.lesson_id !== lessonId) return
    setResult(d)
    setPhase('complete')
    refreshNext()
  }), [on, lessonId, refreshNext])

  const beatClock = useBeatClock({ running: phase === 'active', startedAt })
  const lanes = useMemo(() => lanesFor(criteria), [criteria])

  if (notFound) {
    return (
      <div className="text-center py-20">
        <p className="label">Lesson not found</p>
        <Link to="/lessons" className="key-plain mt-4">← Skill tree</Link>
      </div>
    )
  }
  if (!lesson) return <Loading />

  const ch = lesson.challenge || {}
  const back = (
    <Link to={`/lessons/${id}`} className="key-ghost key-sm -ml-3 w-max">← Theory &amp; steps for {lesson.title}</Link>
  )
  // Live screens fill exactly one viewport on desktop: nav (56) + main padding (40).
  const FIT = 'lg:h-[calc(100vh-96px)] lg:min-h-[560px]'

  // ── CALIBRATION ────────────────────────────────────────────────────────────
  if (ch.type === 'calibration') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 animate-slide-in">
        <Link to={`/lessons/${id}`} className="key-ghost key-sm -ml-3 md:col-span-3 w-max">← {lesson.title}</Link>
        <Module tag="Lesson 1 — Setup" className="md:col-span-3">
          <h1 className="h-title">Map your DJ-202</h1>
          <p className="body text-sm mt-1">Move each control when prompted so the trainer can read it.</p>
        </Module>
        <CalibrationChallenge lesson={lesson} />
      </div>
    )
  }

  const timeLeft = startedAt ? Math.max(0, duration - (now - startedAt) / 1000) : duration
  const clockOn = clockState.is_playing && clockState.bpm

  const beatDots = (cls = 'h-6') => (
    <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
      {[1, 2, 3, 4].map((b) => (
        <span key={b} className={`${cls} rounded ${clockOn && clockState.beat === b ? (b === 1 ? 'bg-focus' : 'bg-fg') : 'bg-panel3'}`} />
      ))}
    </div>
  )

  const clockModule = (
    <Module tag="Clock" className="flex flex-col" right={clockOn ? `Bar ${(clockState.bar ?? 0) + 1} · ${clockState.beat}` : null}>
      <div className="flex items-baseline gap-2 mt-auto">
        <span className="readout text-5xl">{clockState.bpm ? clockState.bpm.toFixed(1) : '—'}</span>
        <span className="label">BPM</span>
      </div>
      <p className="text-xs text-dim mt-2 mb-3">{clockOn ? 'Locked to Serato clock' : 'No clock — timing estimated'}</p>
      {beatDots()}
    </Module>
  )

  // ── READY ──────────────────────────────────────────────────────────────────
  if (phase === 'ready') {
    const setup = ch.setup || []
    const controls = [...new Set([...(ch.criteria || []), ...setup].map((c) => c.control).filter(Boolean))]
    const highlights = Object.fromEntries(controls.map((c) => [c, 'active']))
    return (
      <div className={`flex flex-col gap-3 animate-slide-in ${FIT}`}>
        {back}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 shrink-0">
          <Module tag={`Lesson ${lesson.id} · Challenge`} tone="raised" className="lg:col-span-6 flex flex-col">
            <div className="flex items-start gap-5">
              <h1 className="h-display flex-1">{lesson.title}</h1>
              <LessonIcon id={lesson.id} size={48} strokeWidth={1.2} className="shrink-0" />
            </div>
            <p className="body mt-3 max-w-2xl">{ch.description}</p>
          </Module>

          <Module tag={setup.length ? 'Starting position' : 'Tips'} className="lg:col-span-3 flex flex-col min-h-0">
            {setup.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {setup.map((s) => (
                  <li key={s.id} className="flex items-start gap-2.5 text-sm">
                    <Icon name={controlIcon(s.control)} size={20} className="shrink-0 text-dim mt-px" />
                    <span>{s.description}</span>
                  </li>
                ))}
                <li className="text-xs text-dim mt-1">Timer starts once you're in position.</li>
              </ul>
            ) : (
              <ul className="flex flex-col gap-2 text-sm text-dim">
                {(ch.hints || []).slice(0, 3).map((h, i) => <li key={i}>{h}</li>)}
              </ul>
            )}
          </Module>

          <Module tag={lesson.locked ? 'Locked' : 'Go'} tone={lesson.locked ? undefined : 'invert'} className="lg:col-span-3 flex flex-col">
            <div className="flex items-baseline justify-between">
              <span className="readout text-6xl">{fmtTime(ch.duration || 60)}</span>
              <span className={`text-sm ${lesson.locked ? 'text-dim' : 'text-onaccent/60'}`}>up to {lesson.xp_reward} XP</span>
            </div>
            {error && <p role="alert" className="mt-3 text-sm font-semibold">{error}</p>}
            {lesson.locked ? (
              <>
                <p className="body text-sm mt-auto pt-4">Earn a star on the prerequisite lessons first.</p>
                <Link to="/lessons" className="key-plain mt-3">Back to the tree</Link>
              </>
            ) : (
              <button className="key key-lg w-full mt-auto bg-onaccent text-fg hover:bg-black" onClick={startChallenge}>
                {setup.length ? 'Get in position →' : 'Start →'}
              </button>
            )}
          </Module>
        </div>

        <Module tag="Controls in this lesson" className="flex-1 min-h-[300px] flex flex-col"
                right={<span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-focus" />used in this lesson</span>}>
          <DJ202Wireframe values={valuesByName} pulses={pulses} highlights={highlights} deckState={deckState} fill />
        </Module>
      </div>
    )
  }

  if (phase === 'waitstart') return <Loading>Starting…</Loading>

  // ── SETUP ──────────────────────────────────────────────────────────────────
  if (phase === 'setup') {
    const metCount = setupCriteria.filter((c) => setupStatus[c.id]).length
    const pending = setupCriteria.find((c) => !setupStatus[c.id])
    const highlights = Object.fromEntries(setupCriteria.filter((c) => !setupStatus[c.id]).map((c) => [c.control, 'active']))
    return (
      <div className={`grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[auto_minmax(0,1fr)] gap-3 animate-slide-in ${FIT}`}>
        <Module tag={`${lesson.title} · Setup`} tone="raised" className="lg:col-span-6 flex flex-col" right={`${metCount}/${setupCriteria.length} ready`}>
          <h1 className="h-display">Get in position.</h1>
          <p className="body mt-2">The timer starts by itself once every control is where it should be.</p>
          <ul className="flex flex-col gap-1.5 mt-auto pt-4">
            {setupCriteria.map((c) => {
              const met = setupStatus[c.id]
              return (
                <li key={c.id} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 bg-panel2 ${met ? '' : 'ring-1 ring-focus'}`}>
                  <span className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${met ? 'bg-ok text-chassis' : 'border border-line2'}`}>{met && <Icon name="check" size={14} strokeWidth={2.2} />}</span>
                  <Icon name={controlIcon(c.control)} size={20} className="text-dim shrink-0" />
                  <span className={`flex-1 text-sm ${met ? 'text-dim' : 'font-medium'}`}>{c.description}</span>
                </li>
              )
            })}
          </ul>
        </Module>

        <Module tag={pending ? conditionVerb(pending.condition) : 'Ready'} className="lg:col-span-3 flex flex-col items-center justify-center gap-3">
          {pending ? (
            <>
              <ControlGlyph control={pending.control} value={valuesByName[pending.control]} condition={pending.condition} size={150} />
              <span className="font-mono text-xs uppercase">{controlShort(pending.control)} · {valuesByName[pending.control] ?? '—'}</span>
            </>
          ) : (
            <p className="label text-ok">✓ In position — starting</p>
          )}
        </Module>

        <div className="lg:col-span-3 flex flex-col gap-3">
          {clockModule}
          <button className="key-outline w-full" onClick={() => send({ type: 'abort_challenge' })}>Cancel</button>
        </div>

        <Module tag="Controller" className="lg:col-span-9 flex flex-col min-h-[220px]">
          <DJ202Wireframe values={valuesByName} pulses={pulses} highlights={highlights} deckState={deckState} fill />
        </Module>
        <Module tag="Then" className="lg:col-span-3 flex flex-col min-h-0">
          <ol className="flex flex-col gap-2 text-sm text-dim overflow-y-auto min-h-0">
            {criteria.map((c, i) => <li key={c.id} className="flex gap-2"><span className="num text-micro w-4 mt-0.5">{i + 1}</span>{c.description}</li>)}
          </ol>
        </Module>
      </div>
    )
  }

  // ── ACTIVE ─────────────────────────────────────────────────────────────────
  if (phase === 'active') {
    const metCount = criteria.filter((c) => criteriaStatus[c.id]).length
    const next = nextCriterion(criteria, criteriaStatus)
    const nextIdx = next ? criteria.indexOf(next) : -1
    const current = beatClock.beat
    const markers = markersFor(criteria, criteriaStatus, metInfo)
    const g = gridBeats(next?.timing)
    if (next?.control && g) markers.push({ lane: next.control, beat: Math.ceil((current + 0.01) / g) * g, kind: 'next', label: next.description })
    const highlights = next?.control ? { [next.control]: 'active' } : {}
    const low = timeLeft <= 10

    const scoreTone = liveScore >= 90 ? 'text-ok' : ''
    const zone = next ? zoneFor(next.condition) : null
    const val = next?.control ? valuesByName[next.control] : null
    const inZone = zone && val != null && val >= zone[0] && val <= zone[1]

    return (
      <div className={`grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[auto_auto_minmax(0,1fr)] gap-3 animate-slide-in ${FIT}`}>
        {/* Now — the one thing to do */}
        <Module tag={next ? `Now · step ${nextIdx + 1} of ${criteria.length}` : 'Now'} right={lesson.title} tone="raised"
                className="lg:col-span-6 flex flex-col relative overflow-hidden !border-focus/50">
          {violationFlash && (
            <div role="alert" className="absolute inset-x-0 top-0 flex items-center gap-3 bg-bad text-chassis px-5 py-2.5 animate-slide-in z-10">
              <span className="font-mono text-micro uppercase font-semibold">Penalty</span>
              <span className="flex-1 text-sm font-medium truncate">{violationFlash.description}</span>
              <span className="num font-semibold">−{violationFlash.deduction}</span>
            </div>
          )}
          <div className="flex items-center gap-4 min-w-0">
            {next?.control && <Icon name={controlIcon(next.control)} size={44} strokeWidth={1.2} className="text-focus shrink-0" />}
            <div className="min-w-0">
              <h1 className="text-3xl font-semibold leading-[1.05] tracking-[-0.04em]">
                {next ? `${next.description}.` : 'All steps done — scoring…'}
              </h1>
              {next && (
                <p className="body text-sm mt-1.5">
                  {conditionVerb(next.condition)}
                  {next.timing ? ` — land it on the ${next.timing.grid === 'beat' ? 'beat' : `next ${next.timing.grid}`}` : ''}
                  {next.mode === 'state' ? ' and keep it there' : ''}.
                </p>
              )}
            </div>
          </div>
        </Module>

        {/* Time + score — one compact strip */}
        <Module tag="Time" className="lg:col-span-3 flex flex-col justify-between" right={`of ${duration}s`}>
          <div className={`readout text-5xl ${low ? 'text-bad' : ''}`} aria-live="off">{fmtTime(timeLeft)}</div>
          <Meter pct={(timeLeft / duration) * 100} className="mt-3" color={low ? 'bg-bad' : 'bg-focus'} />
        </Module>
        <Module tag="Score" className="lg:col-span-3 flex flex-col justify-between"
                right={<span className={deducted ? 'text-bad' : ''}>{deducted ? `−${deducted} penalty` : 'no penalty'}</span>}>
          <div className="flex items-baseline gap-3">
            <span className={`readout text-5xl ${scoreTone}`}>{liveScore}</span>
            <span className="label">/ 100</span>
          </div>
          <div className="flex items-center gap-3 mt-3">
            <span className="num text-xs">{clockState.bpm ? clockState.bpm.toFixed(1) : '—'} <span className="text-dim">{clockOn ? 'BPM' : 'BPM est.'}</span></span>
            <div className="flex-1">{beatDots('h-2')}</div>
          </div>
        </Module>

        {/* Beat grid */}
        <Module tag="Beat grid · 4 bars" className="lg:col-span-8 py-4"
                right={
                  <span className="flex items-center gap-4 normal-case tracking-normal font-sans text-xs">
                    <span className="text-ok">✓ on time</span><span className="text-bad">OFF late</span><span className="text-focus">NEXT target</span>
                    <span className="text-dim">{beatClock.estimated ? `est. ${Math.round(beatClock.bpm || 120)} BPM` : 'Serato clock'}</span>
                  </span>
                }>
          <BeatGrid lanes={lanes} markers={markers} current={current} highlightLane={next?.control} compact={lanes.length > 2} />
        </Module>

        {/* Steps — full height on the right */}
        <Module tag="Steps" tone="raised" right={`${metCount}/${criteria.length} done`} className="lg:col-span-4 lg:row-span-2 flex flex-col min-h-0">
          <Meter pct={(metCount / Math.max(1, criteria.length)) * 100} color="bg-ok" className="mb-3 shrink-0" />
          <ol className="flex flex-col gap-1 overflow-y-auto min-h-0 flex-1 p-1 -m-1">
            {criteria.map((c, i) => {
              const met = criteriaStatus[c.id]
              const isNext = c === next
              const t = metInfo[c.id]?.timing
              return (
                <li key={c.id} className={`flex items-start gap-3 rounded-lg px-3 py-2.5 ${isNext ? 'bg-panel2 ring-1 ring-focus' : ''}`}>
                  <span className={`w-6 h-6 rounded-md flex items-center justify-center num text-micro shrink-0 ${
                    met ? 'bg-ok text-chassis' : isNext ? 'bg-focus text-chassis' : 'border border-line2 text-dim'}`}>
                    {met ? <Icon name="check" size={14} strokeWidth={2.2} /> : i + 1}
                  </span>
                  <Icon name={controlIcon(c.control)} size={20} className={`shrink-0 mt-0.5 ${isNext ? 'text-focus' : 'text-dim'}`} />
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm ${met ? 'text-dim line-through decoration-line2' : isNext ? 'font-medium' : 'text-fg/75'}`}>{c.description}</p>
                    {met && t && (
                      <p className={`font-mono text-micro mt-0.5 ${t.checked ? (t.on_grid ? 'text-ok' : 'text-bad') : 'text-dim'}`}>{t.note}</p>
                    )}
                  </div>
                  {c.required === false && <span className="chip">bonus</span>}
                </li>
              )
            })}
          </ol>
          <button className="key-outline w-full mt-3 shrink-0" onClick={() => send({ type: 'end_challenge' })}>End &amp; score</button>
        </Module>

        {/* Controller + zoomed view of the control to move */}
        <Module tag="Controller · live" className="lg:col-span-8 flex flex-col min-h-[220px]">
          <div className="flex-1 min-h-0 flex gap-5">
            <div className="flex-1 min-w-0 min-h-0 flex flex-col">
              <DJ202Wireframe values={valuesByName} pulses={pulses} highlights={highlights} deckState={deckState} fill />
            </div>
            {next?.control && (
              <div className="hidden md:flex w-48 shrink-0 flex-col items-center justify-center gap-3 rounded-lg bg-panel2 p-4">
                <ControlGlyph control={next.control} value={val} condition={next.condition} size={128} />
                <div className="text-center">
                  <p className="font-mono text-xs uppercase">{controlShort(next.control)}</p>
                  <p className="num text-2xl mt-1">
                    <span className={inZone ? 'text-ok' : ''}>{val ?? '—'}</span>
                    {zone && <span className="text-sm text-focus"> → {zone[0]}–{zone[1]}</span>}
                  </p>
                </div>
              </div>
            )}
          </div>
        </Module>
      </div>
    )
  }

  // ── COMPLETE ───────────────────────────────────────────────────────────────
  if (phase === 'complete' && result) {
    const fb = result.feedback || []
    const markers = markersFor(criteria, criteriaStatus, metInfo)
    const beats = markers.map((m) => m.beat)
    const start = beats.length ? Math.floor(Math.min(...beats) / 4) * 4 : 0
    const end = beats.length ? Math.max(...beats) : 0
    const bars = Math.min(64, Math.max(4, Math.ceil((end - start + 1) / 4)))
    const verdict = result.stars === 3 ? 'Mastered.' : result.stars === 2 ? 'Clean work.' : result.stars === 1 ? 'Passed.' : 'Not yet.'
    const reasonNote = { timeout: 'Time ran out', ended: 'Ended early', complete: 'All steps done' }[result.reason] || ''

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 animate-slide-in">
        <Module tag={`${lesson.title} · Result`} tone="invert" className="lg:col-span-6 flex flex-col min-h-[260px]" right={reasonNote}>
          <div className="flex items-end gap-6 mt-auto">
            <div className="readout text-[128px] leading-[0.8]">{result.score}</div>
            <div className="pb-2">
              <Stars count={result.stars} size="lg" invert />
              <p className="text-3xl font-semibold tracking-[-0.035em] mt-3">{verdict}</p>
            </div>
          </div>
          <p className="font-mono text-micro uppercase tracking-[0.08em] text-onaccent/55 mt-4">1 dot 50 · 2 dots 70 · 3 dots 90</p>
        </Module>

        <Module tag="XP" className="lg:col-span-3 flex flex-col">
          <div className="readout text-7xl mt-auto text-focus">+{result.xp_earned ?? 0}</div>
          <p className="text-sm text-dim mt-3">
            {result.improved === false ? 'Practice XP — beat your best for more.' : 'New best.'}
          </p>
        </Module>

        <Module tag="Totals" className="lg:col-span-3 flex flex-col">
          <div className="mt-auto grid grid-cols-2 gap-3">
            <div><p className="label">Level</p><p className="readout text-5xl mt-2">{String(result.level ?? 1).padStart(2, '0')}</p></div>
            <div><p className="label">Streak</p><p className="readout text-5xl mt-2">{result.streak_days ?? 0}</p></div>
          </div>
          <p className="text-sm text-dim mt-3">{(result.total_xp ?? 0).toLocaleString()} XP total</p>
        </Module>

        {markers.length > 0 && (
          <Module tag="Where your moves landed" className="lg:col-span-12">
            <BeatGrid lanes={lanes} markers={markers} start={start} bars={bars} />
          </Module>
        )}

        <Module tag="Breakdown" className="lg:col-span-12">
          <ul className="flex flex-col gap-1.5">
            {fb.map((f) => {
              const crit = criteria.find((c) => c.id === f.criterion_id)
              const iconCls = f.is_violation ? 'bg-bad text-chassis' : f.met ? 'bg-ok text-chassis' : 'border border-line2 text-dim'
              return (
                <li key={f.criterion_id} className="flex items-center gap-3 rounded-lg bg-panel2 px-3.5 py-3">
                  <span className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${iconCls}`}>
                    {f.is_violation ? <span className="font-mono text-xs font-bold">!</span> : <Icon name={f.met ? 'check' : 'close'} size={13} strokeWidth={2.2} />}
                  </span>
                  {crit?.control && <Icon name={controlIcon(crit.control)} size={20} className="text-dim shrink-0 hidden sm:block" />}
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm ${f.met || f.is_violation ? '' : 'text-dim'}`}>{f.description}</p>
                    {f.timing && <p className={`font-mono text-micro mt-0.5 ${f.timing.checked ? (f.timing.on_grid ? 'text-ok' : 'text-bad') : 'text-dim'}`}>{f.timing.note}</p>}
                    {f.pacing && <p className={`font-mono text-micro mt-0.5 ${f.pacing.ok ? 'text-ok' : 'text-bad'}`}>Pacing: {f.pacing.note}</p>}
                  </div>
                  {!f.is_violation && !f.required && <span className="chip">bonus</span>}
                  {f.is_violation ? (
                    <span className="num text-bad font-semibold">−{f.deduction}</span>
                  ) : (
                    <span className={`num text-sm w-12 text-right ${f.met ? '' : 'text-dim'}`}>{Math.round((f.credit ?? (f.met ? 1 : 0)) * 100)}%</span>
                  )}
                </li>
              )
            })}
          </ul>
        </Module>

        <div className="lg:col-span-12 flex flex-wrap gap-3">
          <button className="key-plain key-lg" onClick={() => { setPhase('ready'); setResult(null); resetRun() }}>Try again</button>
          {nextLesson && result.stars > 0 ? (
            <Link to={`/lessons/${nextLesson.id}`} className="key-accent key-lg">Next: {nextLesson.title} →</Link>
          ) : (
            <Link to="/lessons" className="key-accent key-lg">Skill tree →</Link>
          )}
        </div>
      </div>
    )
  }

  return null
}
