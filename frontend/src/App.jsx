import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useState, useEffect, useRef } from 'react'
import { WebSocketProvider, useWs } from './hooks/useWebSocket'
import Navbar from './components/Navbar'
import OverlayHUD from './components/OverlayHUD'
import Dashboard from './components/Dashboard'
import LessonBrowser from './components/LessonBrowser'
import LessonDetail from './components/LessonDetail'
import PracticeMode from './components/PracticeMode'
import MidiMonitor from './components/MidiMonitor'
import ControllerSetup from './components/ControllerSetup'

// Leaving a practice page abandons its challenge (not recorded). Toggling overlay
// mode doesn't change the URL, so a challenge keeps running into the overlay.
function ChallengeGuard() {
  const { pathname } = useLocation()
  const { send } = useWs()
  const prev = useRef(pathname)
  useEffect(() => {
    const was = prev.current.match(/^\/practice\/(\d+)/)
    if (was && pathname !== prev.current) send({ type: 'abort_challenge' })
    prev.current = pathname
  }, [pathname, send])
  return null
}

export default function App() {
  const [isOverlay, setIsOverlay] = useState(false)

  useEffect(() => {
    document.body.style.background = isOverlay ? 'transparent' : ''
  }, [isOverlay])

  return (
    <WebSocketProvider>
      <BrowserRouter>
        <ChallengeGuard />
        {isOverlay ? (
          <OverlayHUD isOverlay={isOverlay} onToggleOverlay={setIsOverlay} />
        ) : (
          <div className="min-h-screen bg-chassis flex flex-col">
            <Navbar isOverlay={isOverlay} onToggleOverlay={setIsOverlay} />
            <main className="flex-1 min-h-0 max-w-[1400px] mx-auto w-full px-6 py-5">
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/lessons" element={<LessonBrowser />} />
                <Route path="/lessons/:id" element={<LessonDetail />} />
                <Route path="/practice/:id" element={<PracticeMode />} />
                <Route path="/midi" element={<MidiMonitor />} />
                <Route path="/setup" element={<ControllerSetup />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
          </div>
        )}
      </BrowserRouter>
    </WebSocketProvider>
  )
}
