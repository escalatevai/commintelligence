import { cpSync, copyFileSync, mkdirSync, existsSync, readdirSync, renameSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join, resolve } from 'node:path'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
const landing = join(root, 'landing', 'dist', 'client')
const desk = join(root, 'dist', 'desk')
const appIndex = join(dist, 'index.html')

if (!existsSync(appIndex) || !existsSync(join(landing, 'index.html')) || !existsSync(join(desk, 'index.html'))) {
  throw new Error('Build the app, the desk app and the landing page before merging.')
}

// The commintelligence app build runs first: its shell, its bundle and the
// public files move to /workspace, so every working screen stays where people
// already look for it.
const workspaceDir = join(dist, 'workspace')
const workspaceAssets = join(workspaceDir, 'assets')
mkdirSync(workspaceDir, { recursive: true })
if (existsSync(workspaceAssets)) rmSync(workspaceAssets, { recursive: true, force: true })
if (existsSync(join(dist, 'assets'))) renameSync(join(dist, 'assets'), workspaceAssets)
copyFileSync(appIndex, join(workspaceDir, 'index.html'))

for (const name of readdirSync(dist)) {
  if (['index.html', 'assets', 'workspace', 'desk'].includes(name)) continue
  cpSync(join(dist, name), join(workspaceDir, name), { recursive: true, force: true })
}

// The new desk sits beside it at /workspace/desk while Coverage and Drafts are
// still being built.
cpSync(desk, join(workspaceDir, 'desk'), { recursive: true, force: true })
rmSync(desk, { recursive: true, force: true })

// The marketing landing page owns the root. The commintelligence Pages
// Functions stay at /api/*, /webhooks/*, /n/*, /r/*.
cpSync(landing, dist, { recursive: true, force: true })
console.log('Landing at /; full app at /workspace/; new desk at /workspace/desk/.')
