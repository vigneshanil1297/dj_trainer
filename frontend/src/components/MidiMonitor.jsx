import { useEffect, useState, useRef } from 'react'
import { useWs } from '../hooks/useWebSocket'
import { useControllerState, DECK_HANDLED } from '../hooks/useControllerState'

const TYPE_COLORS = {
  control_change: 'text-accent',
  note_on: 'text-success',
  note_off: 'text-muted',
}

function DeckCard({ d }) {
  const anyFx = d.fx.some(Boolean)
  return (
    <div className="bg-surface rounded-lg p-2 space-y-1.5 border border-border">
      <div className="flex items-center justify-between">
        <span className="text-ink text-xs font-bold font-mono">Deck {d.activeDeck}</span>
        <div className="flex gap-1 items-center">
          {d.shift && (
            <span className="text-[10px] px-1 py-0.5 rounded bg-yellow-400/15 text-yellow-400 font-bold">⇧ SHIFT</span>
          )}
        </div>
      </div>

      <div className="flex gap-1 flex-wrap">
        <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-semibold ${d.playing ? 'bg-success/20 text-success' : 'bg-border text-muted'}`}>
          {d.playing ? '▶ PLAY' : '⏸ PAUSE'}
        </span>
        <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-semibold ${d.sync ? 'bg-accent/20 text-accent' : 'text-muted'}`}>
          ⇄ {d.sync ? 'SYNC' : 'NO SYNC'}
        </span>
        {d.channelCue && (
          <span className="text-[10px] px-1.5 py-0.5 rounded font-mono bg-primary/20 text-primary font-semibold">🎧 CUE</span>
        )}
      </div>

      {d.cue && (
        <div className="text-[10px] text-muted font-mono">
          {d.cue === 'set' ? '◁ Cue point set' : '◁ Cue → track start'}
        </div>
      )}

      {d.padMode && (
        <div className="text-[10px] text-accent font-mono leading-tight border-t border-border pt-1">
          {d.padMode}
        </div>
      )}

      {anyFx && (
        <div className="flex gap-1 border-t border-border pt-1">
          {d.fx.map((on, i) => (
            <span key={i} className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-semibold ${on ? 'bg-warning/20 text-warning' : 'text-border'}`}>
              FX{i + 1}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

export default function MidiMonitor() {
  const { on, deviceConnected, deviceName } = useWs()
  const [paused, setPaused] = useState(false)
  const { valuesByLabel, deckState, buttonState } = useControllerState({ paused })

  const [events, setEvents] = useState([])
  const pausedRef = useRef(paused)
  useEffect(() => { pausedRef.current = paused }, [paused])

  useEffect(() => {
    return on('midi_event', (d) => {
      if (pausedRef.current) return
      const label = d.control_name
        || `Ch${d.channel}·${d.message_type === 'control_change' ? 'CC' : d.message_type === 'note_on' ? 'NoteOn' : 'NoteOff'}${d.number}`
      setEvents((e) => [{
        id: Date.now() + Math.random(),
        ts: new Date().toLocaleTimeString('en-GB', { hour12: false }),
        channel: d.channel,
        type: d.message_type,
        number: d.number,
        value: d.value,
        label,
        control_name: d.control_name || null,
      }, ...e].slice(0, 200))
    })
  }, [on])

  // CC controls only — strip note_on entries from valuesByLabel for the knobs/faders panel
  const ccEntries = Object.entries(valuesByLabel)

  // Filter out deck-handled note_on buttons + leave the rest as "other buttons"
  const otherButtons = Object.entries(buttonState).filter(([label]) => !DECK_HANDLED.has(label))

  const clear = () => setEvents([])

  return (
    <div className="space-y-6 animate-slide-in">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">MIDI Monitor</h1>
          <p className="text-muted text-sm mt-1">
            {deviceConnected
              ? `Receiving from ${deviceName || 'controller'}`
              : 'Connect your Roland DJ-202 to see MIDI data'}
          </p>
        </div>
        <div className="flex gap-2">
          <button className="btn-secondary" onClick={() => setPaused((p) => !p)}>
            {paused ? '▶ Resume' : '⏸ Pause'}
          </button>
          <button className="btn-secondary" onClick={clear}>Clear</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card p-0 overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <span className="font-semibold text-ink text-sm">Event Log</span>
            <span className="text-xs text-muted">{events.length} events</span>
          </div>
          <div className="h-96 overflow-y-auto p-2 space-y-0.5 font-mono text-xs">
            {events.length === 0 ? (
              <p className="text-muted text-center py-10">No events yet — move a control</p>
            ) : (
              events.map((e) => (
                <div key={e.id} className="flex items-center gap-3 px-2 py-1 rounded hover:bg-surface midi-event-row">
                  <span className="text-muted w-20 shrink-0">{e.ts}</span>
                  <span className={`w-8 shrink-0 ${TYPE_COLORS[e.type] || 'text-ink3'}`}>
                    {e.type === 'control_change' ? 'CC' : e.type === 'note_on' ? 'NON' : 'NOF'}
                  </span>
                  <span className="text-muted w-6 shrink-0">Ch{e.channel}</span>
                  <span className="text-ink2 flex-1 truncate">
                    {e.control_name
                      ? <span className="text-accent">{e.control_name}</span>
                      : <span>#{e.number}</span>}
                  </span>
                  <div className="w-24 flex items-center gap-2 shrink-0">
                    <div className="flex-1 h-1 bg-border rounded">
                      <div
                        className="h-1 bg-primary rounded transition-all duration-50"
                        style={{ width: `${(e.value / 127) * 100}%` }}
                      />
                    </div>
                    <span className="text-muted w-6 text-right">{e.value}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card p-0 overflow-hidden">
          <div className="px-4 py-3 border-b border-border">
            <span className="font-semibold text-ink text-sm">Current State</span>
          </div>
          <div className="h-96 overflow-y-auto p-3 space-y-3">

            <div className="grid grid-cols-2 gap-2">
              <DeckCard d={deckState.d1} />
              <DeckCard d={deckState.d2} />
            </div>

            {ccEntries.length > 0 && (
              <div className="space-y-1">
                <div className="text-[10px] text-muted uppercase tracking-wider font-semibold">Knobs & Faders</div>
                {ccEntries
                  .sort(([a], [b]) => a.localeCompare(b))
                  .map(([label, { value }]) => (
                    <div key={label} className="flex items-center gap-2">
                      <span className="text-accent text-xs font-mono truncate flex-1 w-0">{label}</span>
                      <div className="w-16 h-1.5 bg-border rounded shrink-0">
                        <div
                          className="h-1.5 bg-primary rounded transition-all duration-100"
                          style={{ width: `${(value / 127) * 100}%` }}
                        />
                      </div>
                      <span className="text-muted text-xs font-mono w-6 text-right shrink-0">{value}</span>
                    </div>
                  ))}
              </div>
            )}

            {otherButtons.length > 0 && (
              <div className="space-y-1">
                <div className="text-[10px] text-muted uppercase tracking-wider font-semibold">Other Buttons</div>
                {otherButtons
                  .sort(([a], [b]) => a.localeCompare(b))
                  .map(([label, { on }]) => (
                    <div key={label} className="flex items-center gap-2">
                      <span className="text-accent text-xs font-mono truncate flex-1 w-0">{label}</span>
                      <span className={`text-xs font-mono font-bold shrink-0 ${on ? 'text-success' : 'text-muted'}`}>
                        {on ? 'ON' : 'OFF'}
                      </span>
                    </div>
                  ))}
              </div>
            )}

            {ccEntries.length === 0 && otherButtons.length === 0 && (
              <p className="text-muted text-xs text-center py-2">Move controls to see knob & button state</p>
            )}

          </div>
        </div>
      </div>

      {!deviceConnected && (
        <div className="card border-warning/30 text-center py-6">
          <p className="text-warning font-medium">No controller detected</p>
          <p className="text-muted text-sm mt-1">Connect your Roland DJ-202 via USB. The app auto-detects it.</p>
        </div>
      )}
    </div>
  )
}
