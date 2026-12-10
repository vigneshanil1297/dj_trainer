import { useEffect, useRef, useState } from 'react'
import { useWs } from '../hooks/useWebSocket'
import { controlShort, deckColor, COLORS } from './ui'

const FALLBACK_BPM = 120
export const GRID_BEATS = { beat: 1, bar: 4, phrase: 32 }

// Current beat position. With Serato's clock running it follows the clock (bar/beat
// from clock_state, interpolated between messages); otherwise it's estimated from the
// challenge timer at the last known BPM, and `estimated` is true.
export function useBeatClock({ running, startedAt }) {
  const { on } = useWs()
  const clockRef = useRef(null) // { base, at, bpm, playing }
  const [state, setState] = useState({ beat: 0, bpm: null, estimated: true, playing: false })

  useEffect(() => on('clock_state', (d) => {
    clockRef.current = {
      base: d.bar != null && d.beat != null ? d.bar * 4 + (d.beat - 1) : null,
      at: performance.now(),
      bpm: d.bpm,
      playing: !!d.is_playing,
    }
  }), [on])

  useEffect(() => {
    if (!running) return
    const id = setInterval(() => {
      const c = clockRef.current
      if (c && c.playing && c.bpm && c.base != null) {
        const frac = Math.min(((performance.now() - c.at) / 1000) * (c.bpm / 60), 0.999)
        setState({ beat: c.base + frac, bpm: c.bpm, estimated: false, playing: true })
      } else if (startedAt) {
        const bpm = c?.bpm || FALLBACK_BPM
        setState({ beat: ((Date.now() - startedAt) / 1000) * (bpm / 60), bpm, estimated: true, playing: false })
      }
    }, 50)
    return () => clearInterval(id)
  }, [running, startedAt])

  return state
}

// Where a met criterion lands on the grid: the clock position if there was one,
// else seconds-since-start at the BPM we knew then.
export function markerBeat(met) {
  if (met.beats != null) return met.beats
  if (met.elapsed != null) return met.elapsed * ((met.bpm || FALLBACK_BPM) / 60)
  return null
}

export function lanesFor(criteria) {
  const seen = new Set()
  const out = []
  for (const c of criteria || []) {
    if (!c.control || seen.has(c.control)) continue
    seen.add(c.control)
    out.push({ id: c.control, label: controlShort(c.control), color: deckColor(c.control) })
  }
  return out
}

/**
 * lanes   [{id, label, color}]
 * markers [{lane, beat, kind: 'hit'|'late'|'unchecked'|'next', label}]
 * current playhead beat (float) or null
 * start   first beat shown (defaults to the 4-bar window holding `current`)
 */
export default function BeatGrid({ lanes, markers = [], current = null, start: startProp, bars = 4, highlightLane, compact = false }) {
  const beats = bars * 4
  const start = startProp ?? Math.floor((current ?? 0) / beats) * beats
  // Long spans (e.g. a 32-bar transition) draw one cell per bar instead of per beat.
  const perBar = bars > 8
  const cells = perBar ? bars : beats
  const labelEvery = perBar ? Math.ceil(bars / 8) : 1
  const pct = (b) => ((b - start) / beats) * 100
  const LABEL_W = compact ? 64 : 84
  const laneH = compact ? 24 : 32

  return (
    <div className="select-none">
      <div className="flex font-mono text-micro text-dim mb-1.5" style={{ paddingLeft: LABEL_W }}>
        {Array.from({ length: bars }, (_, i) => {
          const barNo = start / 4 + i + 1
          const isNow = current != null && Math.floor(current / 4) === start / 4 + i
          return (
            <span key={i} className={`flex-1 min-w-0 overflow-hidden whitespace-nowrap ${isNow ? 'text-fg' : ''}`}>
              {i % labelEvery === 0 ? (perBar ? barNo : `BAR ${barNo}`) : ''}
            </span>
          )
        })}
      </div>

      <div className="relative flex flex-col gap-1.5">
        {lanes.map((lane) => {
          const hl = highlightLane === lane.id
          return (
            <div key={lane.id} className="flex items-center" style={{ height: laneH }}>
              <span className="font-mono text-micro font-medium truncate pr-2" style={{ width: LABEL_W, color: lane.color }}>
                {lane.label}
              </span>
              <div className={`relative flex-1 h-full grid gap-[3px] rounded ${hl ? 'ring-1 ring-focus ring-offset-2 ring-offset-panel' : ''}`}
                   style={{ gridTemplateColumns: `repeat(${cells}, minmax(0, 1fr))` }}>
                {Array.from({ length: cells }, (_, i) => (
                  <span key={i} className={`h-full rounded-[3px] ${perBar ? (i % 4 === 0 ? 'bg-panel3' : 'bg-panel2') : i % 4 === 0 ? 'bg-panel3' : 'bg-panel2'}`} />
                ))}
                {markers.filter((m) => m.lane === lane.id && m.beat >= start - 0.5 && m.beat < start + beats).map((m, i) => (
                  <Marker key={i} m={m} left={(Math.min(cells - 1, Math.floor((Math.max(start, m.beat) - start) / (beats / cells))) * 100) / cells} width={100 / cells} color={lane.color} />
                ))}
              </div>
            </div>
          )
        })}

        {current != null && current >= start && current < start + beats && (
          <div aria-hidden="true" className="absolute -top-1 -bottom-1 w-0.5 rounded bg-fg pointer-events-none"
               style={{ left: `calc(${LABEL_W}px + (100% - ${LABEL_W}px) * ${pct(current) / 100})`, boxShadow: "0 0 0 3px rgba(242,242,240,0.12)" }} />
        )}
      </div>
    </div>
  )
}

function Marker({ m, left, width, color }) {
  const base = 'absolute top-0 bottom-0 rounded-[3px] flex items-center justify-center font-mono text-[10px] font-semibold overflow-hidden whitespace-nowrap'
  // Snapped to its cell and kept inside the lane.
  const place = (w) => ({ left: `min(${left}%, calc(100% - ${w}))`, width: w })
  const style = place(`max(${width}%, 22px)`)
  if (m.kind === 'next') {
    return (
      <span className={`${base} border-2 border-dashed border-focus text-focus animate-next`} style={place(`max(${width * 2}%, 44px)`)} title={m.label}>
        NEXT
      </span>
    )
  }
  if (m.kind === 'late') {
    return <span className={`${base} border-2`} style={{ ...style, borderColor: COLORS.bad, color: COLORS.bad, background: 'rgba(230,140,140,0.12)' }} title={m.label}>OFF</span>
  }
  return (
    <span className={base} style={{ ...style, background: color, color: COLORS.chassis }} title={m.label}>
      {m.kind === 'hit' ? '✓' : '•'}
    </span>
  )
}
