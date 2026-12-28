import { createRequire } from 'node:module'
import { existsSync } from 'node:fs'
import { mkdtemp, rename, rm } from 'node:fs/promises'
import { resolve } from 'node:path'
import { DATA_PATH, DATABASE_PATH } from '../src/paths.mjs'
import { execFileSync, spawnSync } from 'node:child_process'

const require = createRequire(
  new URL('../apps/monado-server/package.json', import.meta.url)
)

const { createClient } = require('@libsql/client')

process.loadEnvFile(resolve(DATA_PATH, '.env'))

const { TURSO_DATABASE_URL, TURSO_AUTH_TOKEN } = process.env

if (!TURSO_DATABASE_URL || !TURSO_AUTH_TOKEN) {
  throw new Error('Faltan las credenciales de Turso')
}

function query (path, sql) {
  return execFileSync(
    'sqlite3',
    ['-readonly', path, sql],
    { encoding: 'utf8' }
  ).trim()
}

function checkDatabaseUsage () {
  if (!existsSync(DATABASE_PATH)) return

  const { status, stdout, error } = spawnSync(
    'fuser',
    [DATABASE_PATH],
    { encoding: 'utf8' }
  )

  if (error) throw error

  if (status === 0) {
    throw new Error(
      `La base de datos está en uso por los procesos: ${stdout.trim()}`
    )
  }

  if (status !== 1) {
    throw new Error('No se pudo comprobar el uso de la base de datos')
  }
}

async function sync () {
  checkDatabaseUsage()
  const tempDir = await mkdtemp(resolve(DATA_PATH, '.sync-'))
  const tempPath = resolve(tempDir, 'monado.db')
  const snapshotPath = resolve(tempDir, 'snapshot.db')

  try {
    console.log('Descargando la base de datos...')

    const db = createClient({
      url: `file:${tempPath}`,
      syncUrl: TURSO_DATABASE_URL,
      authToken: TURSO_AUTH_TOKEN
    })

    try {
      await db.sync()

      await db.execute({
        sql: 'VACUUM INTO ?',
        args: [snapshotPath]
      })
    } finally {
      db.close()
    }

    console.log('Verificando la base de datos...')

    if (query(snapshotPath, 'PRAGMA integrity_check') !== 'ok') {
      throw new Error('La base de datos está dañada')
    }

    if (query(snapshotPath, 'PRAGMA foreign_key_check')) {
      throw new Error('Existen referencias inválidas')
    }

    const videos = Number(
      query(snapshotPath, 'SELECT COUNT(*) FROM videos')
    )

    const creators = Number(
      query(snapshotPath, 'SELECT COUNT(*) FROM creators')
    )

    if (!videos || !creators) {
      throw new Error('El catálogo descargado está vacío')
    }

    checkDatabaseUsage()

    if (existsSync(DATABASE_PATH)) {
      execFileSync('sqlite3', [
        DATABASE_PATH,
        `.backup '${DATABASE_PATH}.bak'`
      ])

      execFileSync('sqlite3', [
        DATABASE_PATH,
        `.restore '${snapshotPath}'`
      ])
    } else {
      await rename(snapshotPath, DATABASE_PATH)
    }

    console.log('Base de datos sincronizada')
    console.log(`Videos: ${videos}`)
    console.log(`Creadores: ${creators}`)
  } finally {
    await rm(tempDir, { recursive: true, force: true })
  }
}

await sync()