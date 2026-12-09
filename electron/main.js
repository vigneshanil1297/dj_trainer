const { app, BrowserWindow, Menu, dialog, ipcMain, session } = require('electron')
const { spawn } = require('child_process')
const path = require('path')
const http = require('http')
const net = require('net')
const { autoUpdater } = require('electron-updater')

const PREFERRED_PORT = parseInt(process.env.DJ_TRAINER_PORT || '8000', 10)
let PORT = PREFERRED_PORT
let quitting = false
const isDev = process.env.NODE_ENV === 'development'

let backendProcess = null
let mainWindow = null

function getBackendPath() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'dj-trainer-backend')
  }
  return path.join(__dirname, '..', 'dist', 'dj-trainer-backend')
}

function getFrontendDistPath() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'frontend-dist')
  }
  return path.join(__dirname, '..', 'frontend', 'dist')
}

// Port 8000 is popular (dev servers, other apps). If it's taken, the window would
// silently talk to whatever owns it — so take the first free port instead.
function portFree(port) {
  return new Promise((resolve) => {
    const srv = net.createServer()
    srv.once('error', () => resolve(false))
    srv.once('listening', () => srv.close(() => resolve(true)))
    srv.listen(port, '127.0.0.1')
  })
}

async function findFreePort(start) {
  for (let p = start; p < start + 50; p++) {
    if (await portFree(p)) return p
  }
  throw new Error(`No free port in ${start}-${start + 49}`)
}

function startBackend() {
  const backendPath = getBackendPath()
  const frontendPath = getFrontendDistPath()

  backendProcess = spawn(backendPath, [], {
    env: {
      ...process.env,
      DJ_TRAINER_PORT: String(PORT),
      FRONTEND_DIST_PATH: frontendPath,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  })

  backendProcess.stdout.on('data', (d) => process.stdout.write('[backend] ' + d))
  backendProcess.stderr.on('data', (d) => process.stderr.write('[backend] ' + d))
  backendProcess.on('exit', (code, signal) => {
    console.log(`[backend] exited ${code ?? signal}`)
    backendProcess = null
    if (quitting) return
    dialog.showMessageBox({
      type: 'error',
      title: 'DJ Trainer',
      message: 'The DJ Trainer engine stopped unexpectedly.',
      detail: 'Restart it to keep practising. If this keeps happening, run debug-app.sh to see the log.',
      buttons: ['Restart engine', 'Quit'],
      defaultId: 0,
    }).then(async ({ response }) => {
      if (response !== 0) return app.quit()
      startBackend()
      await waitForBackend()
      if (mainWindow) mainWindow.reload()
    })
  })
}

function waitForBackend(timeout = 30000) {
  const start = Date.now()
  return new Promise((resolve, reject) => {
    function attempt() {
      const req = http.get(`http://localhost:${PORT}/api/lessons`, (res) => {
        res.resume()
        if (res.statusCode === 200) return resolve()
        retry()
      })
      req.on('error', retry)
      req.setTimeout(1000, () => { req.destroy(); retry() })
    }
    function retry() {
      if (Date.now() - start > timeout) return reject(new Error('Backend did not start in time'))
      setTimeout(attempt, 500)
    }
    attempt()
  })
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 900,
    minWidth: 400,
    minHeight: 300,
    frame: false,
    transparent: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    title: 'DJ Trainer',
    backgroundColor: '#00000000',
    show: false,
  })

  mainWindow.loadURL(`http://localhost:${PORT}/`)

  mainWindow.once('ready-to-show', () => mainWindow.show())
  mainWindow.on('closed', () => { mainWindow = null })

  if (isDev) {
    mainWindow.webContents.openDevTools()
  }
}

function registerIpcHandlers() {
  ipcMain.handle('toggle-overlay', (_, enable) => {
    if (!mainWindow) return enable
    mainWindow.setAlwaysOnTop(enable, 'floating')
    if (enable) {
      mainWindow.setMinimumSize(640, 380)
      mainWindow.setSize(900, 560)
      mainWindow.setResizable(true)
    } else {
      mainWindow.setMinimumSize(400, 300)
      mainWindow.setSize(1280, 900)
      mainWindow.setResizable(true)
    }
    return enable
  })

  ipcMain.handle('close-window', () => mainWindow && mainWindow.close())
  ipcMain.handle('minimize-window', () => mainWindow && mainWindow.minimize())
}

function setupAutoUpdater() {
  if (isDev) return

  autoUpdater.autoDownload = true
  autoUpdater.autoInstallOnAppQuit = true

  autoUpdater.on('update-downloaded', () => {
    dialog.showMessageBox(mainWindow, {
      type: 'info',
      title: 'Update Ready',
      message: 'A new version of DJ Trainer has been downloaded. Restart now to apply the update.',
      buttons: ['Restart Now', 'Later'],
      defaultId: 0,
    }).then(({ response }) => {
      if (response === 0) autoUpdater.quitAndInstall()
    })
  })

  autoUpdater.on('error', (err) => {
    console.error('[updater] error:', err.message)
  })

  autoUpdater.checkForUpdates().catch((err) => {
    console.error('[updater] check failed:', err.message)
  })
}

process.on('unhandledRejection', (reason) => {
  console.error('[unhandledRejection]', reason && reason.message ? reason.message : reason)
})

app.whenReady().then(async () => {
  Menu.setApplicationMenu(null)
  await session.defaultSession.clearCache()
  PORT = await findFreePort(PREFERRED_PORT)
  startBackend()
  console.log('Waiting for backend on port', PORT, '...')
  await waitForBackend()
  console.log('Backend ready')
  registerIpcHandlers()
  createWindow()
  setupAutoUpdater()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
}).catch((err) => {
  console.error('Startup failed:', err)
  quitting = true
  if (backendProcess) backendProcess.kill()
  app.quit()
})

function killBackend() {
  quitting = true
  if (backendProcess) {
    backendProcess.kill()
    backendProcess = null
  }
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    killBackend()
    app.quit()
  }
})

app.on('before-quit', () => {
  quitting = true
  killBackend()
})
