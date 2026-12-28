import { spawn } from 'node:child_process'
import { resolve } from 'node:path'
import {
  BACKEND_PATH,
  BACKEND_PORT,
  BUN_BIN,
  DATA_PATH,
  DATABASE_PATH
} from '../config.mjs'

export function startBackend () {
  return spawn(BUN_BIN, [
    '--env-file', resolve(DATA_PATH, '.env'),
    '--tsconfig-override', resolve(BACKEND_PATH, 'tsconfig.json'),
    resolve(BACKEND_PATH, 'index.ts')
  ], {
    cwd: DATA_PATH,
    stdio: 'inherit',
    env: {
      ...process.env,
      DB: 'local',
      LOCAL_DATABASE_URL: `file:${DATABASE_PATH}`,
      NODE_ENV: 'development',
      PORT: String(BACKEND_PORT)
    }
  })
}