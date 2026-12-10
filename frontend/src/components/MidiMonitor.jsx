import { useEffect, useState, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useWs } from '../hooks/useWebSocket'
import { useControllerState, DECK_HANDLED } from '../hooks/useControllerState'
import DJ202Wireframe from './DJ202Wireframe'
import { Module, Led, controlShort, deckColor } from './ui'

const TYPE_LABEL = { control_change: 'CC', note_on: 'ON', note_off: 'OFF' }

function Flag({ on, children, tone = 'fg' }) {
  const lit = tone === 'focus' ? 'bg-focus text-chassis' : tone === 'ok' ? 'bg-ok text-chassis' : 'bg-fg text-chassis'
  return (
    <span className={`font-mono text-micro font-medium uppercase h-6 px-2 rounded flex items-center ${on ? lit : 'bg-panel3 text-dim'}`}>
      {children}
    </span>
  )
}

function DeckCard({ d, num }) {
  return (
    <div className="rounded-lg bg-panel2 p-3.5 flex flex-col gap-2.5">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold">Deck {d.activeDeck}</span>
        {d.shift && <Flag on tone="focus">Shift</Flag>}
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Flag on={d.playing} tone="ok">{d.playing ? 'Play' : 'Paused'}</Flag>
        <Flag on={d.sync}>Sync</Flag>
        <Flag on={d.channelCue}>HP cue</Flag>
        {d.fx.map((on, i) => <Flag key={i} on={on} tone="focus">FX{i + 1}</Flag>)}
      </div>
      <p className="font-mono text-micro text-dim truncate" title={d.padMode || ''}>
        PADS · {d.padMode || '—'}
      </p>
      {d.cue && <p className="font-mono text-micro text-dim">{d.cue === 'set' ? 'Cue point set' : 'Cue → track start'}</p>}
    </div>
  )
}

export default function MidiMonitor() {
  const { on, deviceConnected, deviceName } = useWs()
  const [paused, setPaused] = useState(false)
  const { valuesByName, valuesByLabel, deckState, buttonState, pulses } = useControllerState({ paused })
  const [events, setEvents] = useState([])
  const pausedRef = useRef(paused)
  useEffect(() => { pausedRef.current = paused }, [paused])

  useEffect(() => on('midi_event', (d) => {
    if (pausedRef.current) return
    setEvents((e) => [{
      id: Date.now() + Math.random(),
      ts: new Date().toLocaleTimeString('en-GB', { hour12: false }),
      channel: d.channel,
      type: d.message_type,
      number: d.number,
      value: d.value,
      control_name: d.control_name || null,
    }, ...e].slice(0, 200))
  }), [on])

  const ccEntries = Object.entries(valuesByLabel).sort(([a], [b]) => a.localeCompare(b))
  const otherButtons = Object.entries(buttonState).filter(([label]) => !DECK_HANDLED.has(label)).sort(([a], [b]) => a.localeCompare(b))

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 animate-slide-in">
      <Module tag="MIDI monitor" className="lg:col-span-12">
        <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-3 mr-auto">
          <Led on={deviceConnected} pulse />
          <div>
            <h1 className="h-title">{deviceConnected ? deviceName || 'Controller connected' : 'No controller'}</h1>
            <p className="body text-sm">
              {deviceConnected ? 'Every message from the controller, live. Named controls are mapped.' : 'Connect your Roland DJ-202 over USB — it’s detected automatically.'}
            </p>
          </div>
        </div>
        <button className={paused ? 'key-accent' : 'key-outline'} onClick={() => setPaused((p) => !p)} aria-pressed={paused}>
          {paused ? 'Resume' : 'Pause'}
        </button>
        <button className="key-outline" onClick={() => setEvents([])}>Clear log</button>
        <Link to="/setup" className="key-ghost">Mappings →</Link>
        </div>
      </Module>

      <Module tag="Controller" className="lg:col-span-9">
        <DJ202Wireframe values={valuesByName} pulses={pulses} deckState={deckState} />
      </Module>

      <Module tag="Decks" className="lg:col-span-3 flex flex-col gap-2.5">
        <DeckCard d={deckState.d1} num={1} />
        <DeckCard d={deckState.d2} num={2} />
      </Module>

      <Module tag="Event log" right={`${events.length} events`} className="lg:col-span-8 flex flex-col">
        <div className="grid grid-cols-[72px_40px_44px_1fr_110px] gap-3 px-2 pb-2 label border-b border-line">
          <span>Time</span><span>Type</span><span>Ch</span><span>Control</span><span className="text-right">Value</span>
        </div>
        <div className="h-[320px] overflow-y-auto font-mono text-xs pt-1">
          {events.length === 0 ? (
            <p className="label text-center py-16">No events yet — move a control</p>
          ) : (
            events.map((e) => (
              <div key={e.id} className="grid grid-cols-[72px_40px_44px_1fr_110px] gap-3 items-center px-2 py-1 rounded hover:bg-panel2 midi-event-row">
                <span className="text-dim">{e.ts}</span>
                <span className={e.type === 'control_change' ? 'text-fg' : e.type === 'note_on' ? 'text-focus' : 'text-dim'}>{TYPE_LABEL[e.type] || e.type}</span>
                <span className="text-dim">{e.channel}</span>
                <span className="truncate" style={{ color: e.control_name ? deckColor(e.control_name) : undefined }}>
                  {e.control_name ? controlShort(e.control_name) : <span className="text-dim">#{e.number} · unmapped</span>}
                </span>
                <span className="flex items-center gap-2">
                  <span className="flex-1 h-1 bg-panel3 rounded"><span className="block h-1 bg-fg rounded" style={{ width: `${(e.value / 127) * 100}%` }} /></span>
                  <span className="w-7 text-right">{e.value}</span>
                </span>
              </div>
            ))
          )}
        </div>
      </Module>

      <Module tag="Knobs, faders & buttons" className="lg:col-span-4 flex flex-col">
        <div className="h-[340px] overflow-y-auto flex flex-col gap-1.5 pr-1">
          {ccEntries.map(([label, { value }]) => (
            <div key={label} className="flex items-center gap-2">
              <span className="font-mono text-micro truncate flex-1 w-0" style={{ color: deckColor(label) }}>{label.startsWith('deck') || label === 'crossfader' ? controlShort(label) : label}</span>
              <span className="w-16 h-1.5 bg-panel3 rounded shrink-0"><span className="block h-1.5 bg-fg rounded" style={{ width: `${(value / 127) * 100}%` }} /></span>
              <span className="num text-micro text-dim w-7 text-right">{value}</span>
            </div>
          ))}
          {otherButtons.map(([label, { on: isOn }]) => (
            <div key={label} className="flex items-center gap-2">
              <span className="font-mono text-micro truncate flex-1 w-0" style={{ color: deckColor(label) }}>{label.startsWith('deck') ? controlShort(label) : label}</span>
              <Flag on={isOn} tone="focus">{isOn ? 'On' : 'Off'}</Flag>
            </div>
          ))}
          {ccEntries.length === 0 && otherButtons.length === 0 && (
            <p className="label py-4">Move controls to see their values</p>
          )}
        </div>
      </Module>
    </div>
  )
}
