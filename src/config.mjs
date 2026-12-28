import { resolve } from 'node:path'
import { homedir } from 'node:os'

const root = resolve(import.meta.dirname, '..')

export const FRONTEND_PATH = resolve(root, 'apps/monado')
export const BACKEND_PATH = resolve(root, 'apps/monado-server')

export const DATA_PATH = resolve(homedir(), 'Dev/monado-server')
export const DATABASE_PATH = resolve(DATA_PATH, 'monado.db')

export const FRONTEND_PORT = 7101
export const BACKEND_PORT = 7102

export const FRONTEND_URL = `https://localhost:${FRONTEND_PORT}`

export const CERT_PATH = resolve(DATA_PATH, '.cert/cert.pem')
export const KEY_PATH = resolve(DATA_PATH, '.cert/key.pem')