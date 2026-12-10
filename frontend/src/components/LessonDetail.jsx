import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { Module, Stars, Loading, controlShort } from './ui'
import { Icon, LessonIcon, controlIcon } from './icons'
import TheoryArt from './TheoryArt'

// Lesson theory is plain text: paragraphs, "- " bullets, "1. " steps, **bold** spans.
// Rendered as React nodes (no innerHTML).
function Inline({ text }) {
  return text.split(/\*\*(.*?)\*\*/g).map((part, j) =>
    j % 2 ? <strong key={j} className="text-fg font-semibold">{part}</strong> : part,
  )
}

function TheoryBlock({ text }) {
  const blocks = []
  for (const line of text.split('\n')) {
    if (!line.trim()) continue
    const bullet = line.match(/^\s*-\s+(.*)/)
    const step = line.match(/^\s*(\d+)\.\s+(.*)/)
    const last = blocks[blocks.length - 1]
    if (bullet) {
      if (last?.type === 'ul') last.items.push(bullet[1])
      else blocks.push({ type: 'ul', items: [bullet[1]] })
    } else if (step) {
      if (last?.type === 'ol') last.items.push(step[2])
      else blocks.push({ type: 'ol', items: [step[2]] })
    } else if (/^\*\*[^*]+\*\*:?$/.test(line.trim())) {
      blocks.push({ type: 'h', text: line.trim().replace(/\*\*/g, '') })
    } else {
      blocks.push({ type: 'p', text: line })
    }
  }
  return (
    <div className="flex flex-col gap-4 max-w-[68ch]">
      {blocks.map((b, i) => {
        if (b.type === 'h') return <h3 key={i} className="text-lg font-semibold tracking-[-0.02em] mt-2">{b.text}</h3>
        if (b.type === 'p') return <p key={i} className="body text-base"><Inline text={b.text} /></p>
        if (b.type === 'ul') {
          return (
            <ul key={i} className="flex flex-col gap-2">
              {b.items.map((t, j) => (
                <li key={j} className="flex gap-3 body text-base"><span className="w-1.5 h-1.5 rounded-full bg-focus mt-[9px] shrink-0" /><span><Inline text={t} /></span></li>
              ))}
            </ul>
          )
        }
        return (
          <ol key={i} className="flex flex-col gap-2">
            {b.items.map((t, j) => (
              <li key={j} className="flex gap-3 body text-base">
                <span className="num text-micro text-fg w-5 h-5 rounded border border-line2 flex items-center justify-center shrink-0 mt-0.5">{j + 1}</span>
                <span><Inline text={t} /></span>
              </li>
            ))}
          </ol>
        )
      })}
    </div>
  )
}

export default function LessonDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [lesson, setLesson] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    fetch(`/api/lessons/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { setLesson(d); setLoading(false) })
      .catch(() => { setLesson(null); setLoading(false) })
  }, [id])

  if (loading) return <Loading />
  if (!lesson) {
    return (
      <div className="text-center py-20">
        <p className="label">Lesson not found</p>
        <Link to="/lessons" className="key-plain mt-4">← Skill tree</Link>
      </div>
    )
  }

  const ch = lesson.challenge || {}
  const isCalibration = ch.type === 'calibration'
  const p = lesson.progress || {}
  const totalWeight = (ch.criteria || []).reduce((s, c) => s + (c.weight || 0), 0) || 1
  const controls = [...new Set([...(ch.criteria || []), ...(ch.setup || [])].map((c) => c.control).filter(Boolean))]
  const locked = lesson.locked

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 animate-slide-in items-start">
      <Link to="/lessons" className="key-ghost key-sm -ml-3 lg:col-span-12 w-max">← Skill tree</Link>

      {/* Main column */}
      <div className="lg:col-span-8 flex flex-col gap-3 min-w-0">
        <Module tag={`Lesson ${lesson.id} · Phase ${lesson.phase} — ${lesson.phase_name}`} tone="raised">
          <div className="flex items-start gap-6">
            <div className="flex-1 min-w-0">
              <h1 className="h-display">{lesson.title}</h1>
              <p className="text-lg text-dim mt-3 max-w-xl">{lesson.subtitle}</p>
            </div>
            <LessonIcon id={lesson.id} size={64} strokeWidth={1.1} className="text-fg shrink-0 hidden sm:block" />
          </div>
          {lesson.key_concepts?.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-5">
              {lesson.key_concepts.map((c) => <span key={c} className="chip">{c}</span>)}
            </div>
          )}
        </Module>

        <Module tag="Theory">
          <div className="rounded-lg bg-chassis/70 border border-line p-4 mb-6">
            <TheoryArt lessonId={lesson.id} />
          </div>
          {lesson.theory && <TheoryBlock text={lesson.theory} />}
          {controls.length > 0 && (
            <div className="mt-6 pt-5 border-t border-line">
              <p className="label mb-3">Controls you'll use</p>
              <div className="flex flex-wrap gap-x-6 gap-y-3">
                {controls.map((c) => (
                  <span key={c} className="flex items-center gap-2 text-sm">
                    <Icon name={controlIcon(c)} size={22} className="text-fg" />
                    <span className="font-mono text-xs">{controlShort(c)}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </Module>

        {!isCalibration && ch.criteria?.length > 0 && (
          <Module tag="How it's scored">
            <p className="body text-sm mb-4">{ch.description}</p>
            <div className="flex h-2 gap-1 mb-4" aria-hidden="true">
              {ch.criteria.map((c, i) => (
                <span key={c.id} className="rounded-sm" style={{ flex: c.weight || 0.01, background: i % 2 ? '#8A8A87' : '#F2F2F0' }} />
              ))}
            </div>
            <ul className="flex flex-col gap-1.5">
              {ch.criteria.map((c, i) => (
                <li key={c.id} className="flex items-center gap-3 rounded-lg bg-panel2 px-3.5 py-2.5">
                  <span className="num text-micro text-dim w-5">{i + 1}</span>
                  <Icon name={controlIcon(c.control)} size={18} className="text-dim shrink-0" />
                  <span className="font-mono text-xs w-24 truncate">{controlShort(c.control)}</span>
                  <span className="flex-1 text-sm">{c.description}</span>
                  {c.timing && <span className="chip">on {c.timing.grid}</span>}
                  {c.required === false && <span className="chip">bonus</span>}
                  <span className="num text-sm w-10 text-right">{Math.round(((c.weight || 0) / totalWeight) * 100)}%</span>
                </li>
              ))}
            </ul>
            {ch.hints?.length > 0 && (
              <div className="mt-5 grid gap-2 sm:grid-cols-2">
                {ch.hints.map((h, i) => (
                  <p key={i} className="text-sm text-dim bg-chassis border border-line rounded-lg px-3.5 py-3">
                    <span className="label text-focus block mb-1">Tip {i + 1}</span>
                    {h}
                  </p>
                ))}
              </div>
            )}
          </Module>
        )}
      </div>

      {/* Side column — start + steps stay in view while reading */}
      <div className="lg:col-span-4 flex flex-col gap-3 lg:sticky lg:top-[72px] lg:max-h-[calc(100vh-88px)] min-h-0">
        <Module tag={locked ? 'Locked' : 'Start'} tone={locked ? undefined : 'invert'} className={`shrink-0 ${locked ? 'stripe-locked' : ''}`}
                right={p.stars > 0 ? <span className="flex items-center gap-2"><Stars count={p.stars} invert={!locked} /> best {p.best_score}%</span> : null}>
          <div className="grid grid-cols-3 gap-3">
            {[
              ['Time', ch.duration ? ch.duration : lesson.estimated_minutes, ch.duration ? 's' : ' min'],
              ['Reward', lesson.xp_reward, ' XP'],
              ['Tries', p.attempts || 0, ''],
            ].map(([k, v, u]) => (
              <div key={k}>
                <div className={`font-mono text-micro uppercase tracking-[0.08em] ${locked ? 'text-dim' : 'text-onaccent/55'}`}>{k}</div>
                <div className="text-3xl font-medium tracking-[-0.035em] mt-1">{v}<span className={`text-base ${locked ? 'text-dim' : 'text-onaccent/55'}`}>{u}</span></div>
              </div>
            ))}
          </div>
          {locked ? (
            <>
              <p className="body text-sm mt-4">
                Earn {lesson.unlock_threshold >= 2 ? 'two stars' : 'a star'} on every prerequisite to open this one.
              </p>
              <Link to="/lessons" className="key-plain mt-3 w-full">Back to the tree</Link>
            </>
          ) : (
            <button className="key key-lg w-full mt-5 bg-onaccent text-fg hover:bg-black"
                    onClick={() => navigate(`/practice/${lesson.id}`)}>
              {isCalibration ? 'Set up controller →' : 'Begin challenge →'}
            </button>
          )}
        </Module>

        <Module tag="Steps" tone="raised" className="flex flex-col min-h-0" right={`${lesson.instructions?.length || 0}`}>
          <ol className="flex flex-col gap-3 overflow-y-auto min-h-0 -mr-2 pr-2">
            {lesson.instructions?.map((step, i) => (
              <li key={i} className="flex gap-3">
                <span className="num w-6 h-6 rounded-md border border-line2 text-micro flex items-center justify-center shrink-0 mt-0.5">{i + 1}</span>
                <p className="text-sm text-fg/90 leading-relaxed flex-1">{step}</p>
              </li>
            ))}
          </ol>
        </Module>
      </div>
    </div>
  )
}
