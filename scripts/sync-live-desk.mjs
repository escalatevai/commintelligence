/*
  Build a one-time SQL refresh for the same client/title watchlist rules used
  by the scheduled Worker. New rows get stable, per-client Vectorize-safe ids.

  Usage: node scripts/sync-live-desk.mjs clients.json [limit] > copy.sql
*/
import { readFileSync } from 'node:fs'

const [, , file, limitArg] = process.argv
const limit = Math.max(1, Math.min(5000, Number(limitArg ?? 500)))
const raw = JSON.parse(readFileSync(file, 'utf8'))
const clients = Array.isArray(raw) ? (raw[0]?.results ?? raw) : (raw.results ?? [])
const q = (s) => `'${String(s).replace(/'/g, "''")}'`
const parse = (rawWatchlist) => {
  try { return JSON.parse(rawWatchlist ?? '{}') } catch { return {} }
}
const normalized = "lower(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(i.title, ',', ' '), '.', ' '), '(', ' '), ')', ' '), ':', ' '), ';', ' '), '-', ' '), '/', ' '), '!', ' '), '?', ' '))"
const matchTerm = (term) => term.length <= 4
  ? `instr(' ' || ${normalized} || ' ', ' ' || lower(${q(term)}) || ' ') > 0`
  : `instr(lower(i.title), lower(${q(term)})) > 0`

const out = ['-- client-specific desk coverage from live items']
for (const client of clients) {
  const watchlist = parse(client.watchlist)
  const includes = [...new Set((Array.isArray(watchlist.include) ? watchlist.include : []).filter((t) => typeof t === 'string').map((t) => t.trim()).filter(Boolean))]
  const excludes = [...new Set((Array.isArray(watchlist.exclude) ? watchlist.exclude : []).filter((t) => typeof t === 'string').map((t) => t.trim()).filter(Boolean))]
  if (!includes.length) continue
  const matched = `(${includes.map(matchTerm).join(' OR ')})${excludes.length ? ` AND NOT (${excludes.map(matchTerm).join(' OR ')})` : ''}`
  out.push(`
INSERT OR IGNORE INTO coverage (id, client_id, channel, outlet, title, excerpt, url, lang, published_at, reach, state, sector, score, audience, topics, risk_flag, risk_confidence, triage_status, triage_note, indexed)
SELECT 'l-' || substr(${q(client.id)}, 1, 8) || '-' || substr(i.id, 1, 44), ${q(client.id)}, 'news', COALESCE(i.source, 'Unknown'), i.title, i.title, i.url, 'en',
  strftime('%Y-%m-%dT%H:%M:%SZ', i.published_at, 'unixepoch'),
  0, ${q(client.home_state || 'Malaysia')}, COALESCE(i.sector, 'General'),
  CASE i.sentiment WHEN 'Positive' THEN 0.6 WHEN 'Negative' THEN -0.6 ELSE 0 END,
  'Public audience', '[]', COALESCE(i.risk, 'none'), COALESCE(i.risk_conf, 0) / 100.0,
  'new', '', 0
FROM items i
WHERE ${matched}
  AND NOT EXISTS (SELECT 1 FROM coverage c WHERE c.client_id = ${q(client.id)} AND (c.id = i.id OR c.id = 'l-' || substr(${q(client.id)}, 1, 8) || '-' || substr(i.id, 1, 44)))
ORDER BY i.published_at DESC
LIMIT ${limit};`)
}
process.stdout.write(`${out.join('\n')}\n`)
