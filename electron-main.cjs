const { app, BrowserWindow, shell } = require('electron')
const { execFile } = require('node:child_process')

// Required by some Linux desktop/session configurations, including MATE.
app.commandLine.appendSwitch('no-sandbox')
app.commandLine.appendSwitch('disable-gpu')
app.commandLine.appendSwitch('disable-dev-shm-usage')

const URL = 'http://127.0.0.1:8787/'
let window

const gotLock = app.requestSingleInstanceLock()
if (!gotLock) app.quit()

app.on('second-instance', () => {
  if (!window) return
  if (window.isMinimized()) window.restore()
  window.show()
  window.focus()
})

function startServer() {
  execFile('systemctl', ['--user', 'start', 'nocturne.service'])
}

async function waitForServer() {
  for (let i = 0; i < 30; i += 1) {
    try {
      const response = await fetch('http://127.0.0.1:8787/api/health')
      if (response.ok) return
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 500))
  }
}

async function createWindow() {
  startServer()
  window = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 720,
    minHeight: 500,
    show: true,
    title: 'Nocturne',
    backgroundColor: '#07060b',
    center: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  })
  window.show()
  window.focus()
  app.focus({ steal: true })
  window.on('ready-to-show', () => window.show())
  window.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })
  window.loadURL(URL).catch((error) => {
    console.error(`[Nocturne] Could not load the local app: ${error.message}`)
  })
}

app.whenReady().then(createWindow)
app.on('window-all-closed', () => app.quit())
