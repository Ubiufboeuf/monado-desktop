import { createConnection } from 'node:net'
import { setTimeout } from 'node:timers/promises'

function isAvailable (port) {
  return new Promise(resolve => {
    const socket = createConnection({
      host: '127.0.0.1',
      port
    })

    socket.setTimeout(500)

    function finish (available) {
      socket.destroy()
      resolve(available)
    }

    socket.once('connect', () => finish(true))
    socket.once('error', () => finish(false))
    socket.once('timeout', () => finish(false))
  })
}

export async function waitForPort (port, timeout = 30000) {
  const start = Date.now()

  while (Date.now() - start < timeout) {
    if (await isAvailable(port)) return

    await setTimeout(250)
  }

  throw new Error(`El puerto ${port} no está disponible`)
}