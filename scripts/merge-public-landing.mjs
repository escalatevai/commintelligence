import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join, resolve } from 'node:path'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
const workspace = join(dist, 'workspace')
const publicDir = join(root, 'public')

// The landing build output location varies by environment (local vs Cloudflare).
// Check multiple possible locations.
const landingCandidates = [
  join(root, 'landing', 'dist', 'client'),
  join(root, 'landing', 'dist'),
  dist,
]
const landing = landingCandidates.find((p) => existsSync(join(p, 'index.html')))

if (!existsSync(join(workspace, 'index.html')) || !landing) {
  throw new Error('Build the desk app and the landing page before merging.')
}

// The old full app is gone. The desk app owns /workspace/; the marketing
// landing page owns the root. The commintelligence Pages Functions stay at
// /api/*, /webhooks/*, /n/*, /r/*.
mkdirSync(dist, { recursive: true })
// If the landing output is already in dist (e.g. Cloudflare build), skip the copy.
if (landing !== dist) {
  cpSync(landing, dist, { recursive: true, force: true })
}

// Shared public files (icons, fonts, legal pages, headers, routes) go to the root.
for (const name of ['index.html', 'index.html.bak']) {
  if (name === 'index.html') continue
  rmSync(join(publicDir, name), { recursive: true, force: true })
}
for (const name of ['_headers', '_routes.json', '_redirects']) {
  const src = join(publicDir, name)
  if (existsSync(src)) cpSync(src, join(dist, name))
}
for (const name of ['icons', 'fonts', 'images', 'logos', 'cards', 'data', 'demo', 'how', 'md', 'wallpapers']) {
  const src = join(publicDir, name)
  if (existsSync(src)) cpSync(src, join(dist, name), { recursive: true, force: true })
}
for (const name of ['privacy.html', 'terms.html', 'responsible-ai.html', 'status.html', 'offline.html', 'llms.txt', 'manifest.webmanifest', 'robots.txt', 'sitemap.xml', 'sw.js', 'theme.js', 'status.js', 'og-image.png', 'logo.png', 'favicon.svg', 'hero-map.svg', 'hero.webp', 'landing-bg.webp']) {
  const src = join(publicDir, name)
  if (existsSync(src)) cpSync(src, join(dist, name))
}
console.log('Landing at /; desk app at /workspace/.')
