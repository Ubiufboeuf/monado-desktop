import { app, BrowserWindow, dialog } from 'electron'
import { startFrontend } from './services/frontend.mjs'
import { startBackend } from './services/backend.mjs'
import { waitForPort } from './services/waitForPort.mjs'
import { FRONTEND_URL, FRONTEND_PORT, BACKEND_PORT } from './config.mjs'

let window
let frontend
let backend

async function main () {
  backend = startBackend()
  frontend = startFrontend()

  for (const child of [backend, frontend]) {
    child.on('error', err => {
      console.error(err)
      app.quit()
    })
  }

  await Promise.all([
    waitForPort(FRONTEND_PORT),
    waitForPort(BACKEND_PORT)
  ])

  window = new BrowserWindow({
    width: 1280,
    height: 800,
    title: 'Monado',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  await window.loadURL(FRONTEND_URL)
}

app.whenReady()
  .then(main)
  .catch(err => {
    dialog.showErrorBox('Monado', err.message)
    app.quit()
  })

app.on('window-all-closed', () => app.quit())

app.on('before-quit', () => {
  frontend?.kill()
  backend?.kill()
})