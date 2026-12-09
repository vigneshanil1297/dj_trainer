import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'

function MasteryDots({ stars, size = 'sm' }) {
  const dim = size === 'lg' ? 'w-2.5 h-2.5' : 'w-1.5 h-1.5'
  return (
    <span className="inline-flex gap-1">
      {[1, 2, 3].map((i) => (
        <span
          key={i}
          className={`inline-block ${dim} rounded-full ${i <= stars ? 'bg-ink' : 'bg-line'}`}
        />
      ))}
    </span>
  )
}

function TheoryBlock({ text }) {
  return (
    <div className="space-y-3">
      {text.split('\n').map((line, i) => {
        const html = line.replace(/\*\*(.*?)\*\*/g, '<strong class="text-ink font-medium">$1</strong>')
        return (
          <p
            key={i}
            className={`body ${line === '' ? 'h-2' : ''}`}
            dangerouslySetInnerHTML={{ __html: html || '&nbsp;' }}
          />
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
  const [theoryOpen, setTheoryOpen] = useState(true)

  useEffect(() => {
    fetch(`/api/lessons/${id}`)
      .then((r) => r.json())
      .then((d) => { setLesson(d); setLoading(false) })
      .catch(() => setLoading(false))
  }, [id])

  if (loading) return <div className="text-center text-mute py-20">Loading…</div>
  if (!lesson || lesson.error) return <div className="text-center text-mute py-20">Lesson not found.</div>

  const isExploration = lesson.challenge?.type === 'exploration'
  const hasChallenge = lesson.challenge && lesson.challenge.type !== 'exploration'

  return (
    <div className="max-w-3xl mx-auto space-y-10 animate-slide-in">
      <Link to="/lessons" className="text-mute hover:text-ink2 text-sm inline-flex items-center gap-2">
        ← Skill Tree
      </Link>

      {/* Header */}
      <div>
        <p className="eyebrow">Phase {lesson.phase} · {lesson.phase_name}</p>
        <h1 className="display-1 mt-2">{lesson.title}</h1>
        <p className="body mt-3 text-lg max-w-xl">{lesson.subtitle}</p>

        <div className="mt-6 flex flex-wrap items-center gap-6 text-[12px] num text-mute">
          <span><span className="text-ink2">{lesson.estimated_minutes}</span> min</span>
          <span><span className="text-ink2">{lesson.xp_reward}</span> XP</span>
          {lesson.progress?.stars > 0 && (
            <span className="inline-flex items-center gap-2">
              <MasteryDots stars={lesson.progress.stars} />
              <span className="text-ink2">{lesson.progress.best_score}% best</span>
            </span>
          )}
          {lesson.progress?.attempts > 0 && (
            <span><span className="text-ink2">{lesson.progress.attempts}</span> {lesson.progress.attempts === 1 ? 'attempt' : 'attempts'}</span>
          )}
        </div>
      </div>

      {/* Key concepts */}
      {lesson.key_concepts?.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {lesson.key_concepts.map((c) => (
            <span key={c} className="tag">{c}</span>
          ))}
        </div>
      )}

      {/* Theory */}
      <div className="card">
        <button
          className="w-full flex items-center justify-between text-left"
          onClick={() => setTheoryOpen(!theoryOpen)}
        >
          <h2 className="display-3">Theory</h2>
          <span className="text-mute text-sm num">{theoryOpen ? '−' : '+'}</span>
        </button>
        {theoryOpen && lesson.theory && (
          <div className="mt-4 hairline-t pt-4">
            <TheoryBlock text={lesson.theory} />
          </div>
        )}
      </div>

      {/* Steps */}
      <div className="card">
        <h2 className="display-3 mb-4">Steps</h2>
        <ol className="space-y-3">
          {lesson.instructions?.map((step, i) => (
            <li key={i} className="flex gap-4">
              <span className="w-6 h-6 rounded-full bg-ink text-paper text-[11px] font-medium flex items-center justify-center shrink-0 mt-0.5 num">
                {i + 1}
              </span>
              <p className="body flex-1">{step}</p>
            </li>
          ))}
        </ol>
      </div>

      {/* Challenge */}
      {lesson.challenge && (
        <div className="card">
          <h2 className="display-3 mb-2">Challenge</h2>
          <p className="body">{lesson.challenge.description}</p>

          {lesson.challenge.criteria?.length > 0 && (
            <div className="mt-5 space-y-1.5">
              <p className="eyebrow">Scoring</p>
              {lesson.challenge.criteria.map((c) => (
                <div key={c.id} className="flex items-center gap-3 text-sm text-ink3 hairline-b py-2 last:border-0">
                  <span className="text-mute">·</span>
                  <span className="flex-1">{c.description}</span>
                  <span className="num text-mute">{Math.round((c.weight || 0) * 100)}%</span>
                </div>
              ))}
            </div>
          )}

          {lesson.challenge.hints?.length > 0 && (
            <div className="mt-5 space-y-1.5">
              <p className="eyebrow">Hints</p>
              {lesson.challenge.hints.map((h, i) => (
                <p key={i} className="text-sm text-ink3 pl-3 border-l-2 border-line">{h}</p>
              ))}
            </div>
          )}

          {lesson.challenge.duration && (
            <p className="mt-5 num text-[12px] text-mute">Time limit · {lesson.challenge.duration}s</p>
          )}
        </div>
      )}

      {/* CTA */}
      <div className="flex gap-3">
        {isExploration ? (
          <button className="btn-primary flex-1" onClick={() => navigate(`/practice/${lesson.id}`)}>
            Mark Explored →
          </button>
        ) : hasChallenge ? (
          <button className="btn-primary btn-lg flex-1" onClick={() => navigate(`/practice/${lesson.id}`)}>
            Begin Challenge →
          </button>
        ) : null}
        <Link to="/lessons" className="btn-secondary">Back</Link>
      </div>
    </div>
  )
}
