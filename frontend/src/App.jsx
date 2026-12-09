import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { WebSocketProvider } from './hooks/useWebSocket'
import Navbar from './components/Navbar'
import OverlayHUD from './components/OverlayHUD'
import Dashboard from './components/Dashboard'
import LessonBrowser from './components/LessonBrowser'
import LessonDetail from './components/LessonDetail'
import PracticeMode from './components/PracticeMode'
import MidiMonitor from './components/MidiMonitor'
import ControllerSetup from './components/ControllerSetup'

export default function App() {
  const [isOverlay, setIsOverlay] = useState(false)

  useEffect(() => {
    document.body.style.background = isOverlay ? 'transparent' : ''
  }, [isOverlay])

  return (
    <WebSocketProvider>
      <BrowserRouter>
        {isOverlay ? (
          <OverlayHUD isOverlay={isOverlay} onToggleOverlay={setIsOverlay} />
        ) : (
          <div className="min-h-screen bg-bg flex flex-col">
            <Navbar isOverlay={isOverlay} onToggleOverlay={setIsOverlay} />
            <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-8">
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
