const api = window.electronAPI

export default function WindowControls({ isOverlay, onToggleOverlay }) {
  const handleOverlay = async () => {
    // In a plain browser (dev / demos) there's no window to resize — just switch views.
    if (api) await api.toggleOverlay(!isOverlay)
    onToggleOverlay(!isOverlay)
  }

  return (
    <div className="flex items-center gap-1 shrink-0" style={{ WebkitAppRegion: 'no-drag' }}>
      <button
        onClick={handleOverlay}
        title={isOverlay ? 'Back to the full window' : 'Shrink to a floating overlay over Serato'}
        className={`h-8 px-3 rounded-md text-xs font-medium transition-colors ${
          isOverlay ? 'bg-panel2 text-fg hover:bg-panel3' : 'border border-line2 text-fg hover:bg-panel2'
        }`}
      >
        {isOverlay ? 'Exit' : 'Overlay'}
      </button>
      {api && (
        <>
          <button onClick={() => api.minimizeWindow()} aria-label="Minimize"
                  className="w-8 h-8 flex items-center justify-center rounded-md text-dim hover:text-fg hover:bg-panel2">
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6h8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
          </button>
          <button onClick={() => api.closeWindow()} aria-label="Close"
                  className="w-8 h-8 flex items-center justify-center rounded-md text-dim hover:text-fg hover:bg-panel2">
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
          </button>
        </>
      )}
    </div>
  )
}
