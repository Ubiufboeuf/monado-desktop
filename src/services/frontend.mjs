import { spawn } from 'node:child_process'
import {
  FRONTEND_PATH,
  FRONTEND_PORT,
  CERT_PATH,
  KEY_PATH,
  NODE_BIN
} from '../config.mjs'

export function startFrontend () {
  return spawn(NODE_BIN, ['dist/server/entry.mjs'], {
    cwd: FRONTEND_PATH,
    stdio: 'inherit',
    env: {
      ...process.env,
      NODE_ENV: 'production',
      HOST: '127.0.0.1',
      PORT: String(FRONTEND_PORT),
      SERVER_CERT_PATH: CERT_PATH,
      SERVER_KEY_PATH: KEY_PATH
    }
  })
}