import { homedir } from 'node:os'
import { resolve } from 'node:path'

export const DATA_PATH = resolve(homedir(), 'Dev/monado-server')
export const DATABASE_PATH = resolve(DATA_PATH, 'monado.db')