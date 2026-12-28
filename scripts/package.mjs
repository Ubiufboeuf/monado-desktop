import { packager } from '@electron/packager'
import {
  cp,
  mkdir,
  rm,
  writeFile,
  chmod,
  symlink,
  rename
} from 'node:fs/promises'
import { resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const electronVersion = require('electron/package.json').version
const packageInfo = require('../package.json')

const version = String(Date.now())

const root = resolve(import.meta.dirname, '..')
const staging = resolve(root, '.package', version)
const application = resolve(staging, 'app')
const runtime = resolve(staging, 'runtime')

const dist = resolve(root, 'dist')
const output = resolve(dist, 'releases', version)

async function copy (from, to) {
  await mkdir(resolve(to, '..'), { recursive: true })

  await cp(from, to, {
    recursive: true,
    verbatimSymlinks: true
  })
}

async function prepareApplication () {
  await copy(
    resolve(root, 'src'),
    resolve(application, 'src')
  )

  await writeFile(
    resolve(application, 'package.json'),
    JSON.stringify({
      name: 'monado-desktop',
      productName: 'Monado',
      version: packageInfo.version,
      type: 'module',
      main: 'src/main.mjs'
    }, null, 2)
  )
}

async function prepareApps () {
  const apps = {
    monado: [
      'dist',
      'node_modules',
      'package.json'
    ],
    'monado-server': [
      'src',
      'index.ts',
      'tsconfig.json',
      'node_modules',
      'package.json'
    ]
  }

  for (const [name, files] of Object.entries(apps)) {
    console.log(`Preparando ${name}...`)

    for (const file of files) {
      await copy(
        resolve(root, 'apps', name, file),
        resolve(runtime, 'apps', name, file)
      )
    }
  }
}

async function prepareBinaries () {
  const bunPath = execFileSync('bun', [
    '--eval',
    'console.log(process.execPath)'
  ], {
    encoding: 'utf8'
  }).trim()

  const binaries = {
    node: process.execPath,
    bun: bunPath
  }

  await mkdir(resolve(runtime, 'bin'), { recursive: true })

  for (const [name, path] of Object.entries(binaries)) {
    const destination = resolve(runtime, 'bin', name)

    await cp(path, destination, { dereference: true })
    await chmod(destination, 0o755)
  }
}

async function packageApplication () {
  const paths = await packager({
    dir: application,
    name: 'Monado',
    executableName: 'monado',
    platform: 'linux',
    arch: 'x64',
    electronVersion,
    out: output,
    extraResource: [runtime],
    overwrite: false,
    prune: false,
    asar: true
  })

  return resolve(paths[0])
}

async function activateVersion (path) {
  const current = resolve(dist, 'current')
  const temporary = resolve(dist, `current-${version}`)

  try {
    await symlink(path, temporary)
    await rename(temporary, current)
  } finally {
    await rm(temporary, { force: true })
  }
}

try {
  await prepareApplication()
  await prepareApps()
  await prepareBinaries()

  const path = await packageApplication()

  await activateVersion(path)

  console.log(`Monado empaquetado: ${path}`)
  console.log(`Versión seleccionada: ${version}`)
} finally {
  await rm(staging, { recursive: true, force: true })
}