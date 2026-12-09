import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react'

const WsContext = createContext(null)

export function WebSocketProvider({ children }) {
  const ws = useRef(null)
  const listenersRef = useRef({})
  const [connected, setConnected] = useState(false)
  const [deviceConnected, setDeviceConnected] = useState(false)
  const [deviceName, setDeviceName] = useState(null)

  const connect = useCallback(() => {
    if (ws.current?.readyState === WebSocket.OPEN) return
    // Same origin as the page: Vite proxies /ws in dev; the backend serves the app when packaged.
    const proto = window.location.protocol === 'https:' ? 'wss' : 'ws'
    const socket = new WebSocket(`${proto}://${window.location.host}/ws`)

    socket.onopen = () => {
      setConnected(true)
    }

    socket.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data)
        if (data.type === 'device_status') {
          setDeviceConnected(data.connected)
          setDeviceName(data.device_name)
        }
        const handlers = listenersRef.current[data.type] || []
        handlers.forEach((fn) => fn(data))
        const allHandlers = listenersRef.current['*'] || []
        allHandlers.forEach((fn) => fn(data))
      } catch {}
    }

    socket.onclose = () => {
      setConnected(false)
      setTimeout(connect, 2000)
    }

    socket.onerror = () => {
      socket.close()
    }

    ws.current = socket
  }, [])

  useEffect(() => {
    connect()
    return () => {
      ws.current?.close()
    }
  }, [connect])

  const send = useCallback((data) => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify(data))
    }
  }, [])

  const on = useCallback((type, fn) => {
    if (!listenersRef.current[type]) listenersRef.current[type] = []
    listenersRef.current[type].push(fn)
    return () => {
      listenersRef.current[type] = listenersRef.current[type].filter((h) => h !== fn)
    }
  }, [])

  return (
    <WsContext.Provider value={{ send, on, connected, deviceConnected, deviceName }}>
      {children}
    </WsContext.Provider>
  )
}

export function useWs() {
  return useContext(WsContext)
}
