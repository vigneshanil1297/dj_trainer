const api = window.electronAPI

export default function WindowControls({ isOverlay, onToggleOverlay, dark }) {
  const handleOverlay = async () => {
    // In a plain browser (dev / demos) there's no window to resize — just switch views.
    if (api) await api.toggleOverlay(!isOverlay)
    onToggleOverlay(!isOverlay)
  }

  // Two palettes — light (paper) for main app, dark (overlay glass)
  const c = dark
    ? {
        toggle: 'text-paper border-white/30 hover:bg-white/10',
        toggleOn: 'bg-paper text-ink border-paper',
        ico: 'text-paper/70 hover:text-paper hover:bg-white/10',
      }
    : {
        toggle: 'text-ink2 border-line hover:bg-paper2',
        toggleOn: 'bg-ink text-paper border-ink',
        ico: 'text-ink2 hover:bg-paper2',
      }

  return (
    <div className="flex items-center gap-1 shrink-0" style={{ WebkitAppRegion: 'no-drag' }}>
      <button
        onClick={handleOverlay}
        title={isOverlay ? 'Exit overlay' : 'Enter overlay mode'}
        className={`h-7 px-2.5 rounded-md text-[11px] font-medium tracking-wide border transition-colors ${
          isOverlay ? c.toggleOn : c.toggle
        }`}
      >
        {isOverlay ? 'Exit' : 'Overlay'}
      </button>

      <button
        onClick={() => api?.minimizeWindow()}
        title="Minimize"
        className={`w-7 h-7 flex items-center justify-center rounded-md leading-none text-base transition-colors ${c.ico}`}
      >
        &#x2013;
      </button>

      <button
        onClick={() => api?.closeWindow()}
        title="Close"
        className={`w-7 h-7 flex items-center justify-center rounded-md leading-none text-sm transition-colors ${c.ico}`}
      >
        &#x2715;
      </button>
    </div>
  )
}
