import { packager } from '@electron/packager'
import { cp, mkdir, rm, writeFile, chmod } from 'node:fs/promises'
import { resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const electronVersion = require('electron/package.json').version

const root = resolve(import.meta.dirname, '..')
const staging = resolve(root, '.package')
const application = resolve(staging, 'app')
const runtime = resolve(staging, 'runtime')

async function copy (from, to) {
  await mkdir(resolve(to, '..'), { recursive: true })

  await cp(from, to, {
    recursive: true,
    verbatimSymlinks: true
  })
}

await rm(staging, { recursive: true, force: true })

// Aplicación Electron
await copy(
  resolve(root, 'src'),
  resolve(application, 'src')
)

await writeFile(
  resolve(application, 'package.json'),
  JSON.stringify({
    name: 'monado-desktop',
    productName: 'Monado',
    version: '0.0.1',
    type: 'module',
    main: 'src/main.mjs'
  }, null, 2)
)

// Frontend y backend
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

// Entornos de ejecución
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

// Empaquetado
const paths = await packager({
  dir: application,
  name: 'Monado',
  executableName: 'monado',
  platform: 'linux',
  arch: 'x64',
  electronVersion,
  out: resolve(root, 'dist'),
  extraResource: [runtime],
  overwrite: true,
  prune: false,
  asar: true
})

console.log('Monado empaquetado:', paths)