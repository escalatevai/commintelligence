import { matchesWatchlist, withClientName } from '../shared/watchlist-match'
import { classifyLinkedInPost } from '../shared/linkedin-relevance'
import { indexText } from './ai'
import type { Env } from './env'
import { listUnindexed, markIndexed } from './db'

type Client = { id: string; name: string; watchlist: string | null; home_state: string | null }
type Item = {
  id: string; title: string; url: string; source: string | null; published_at: number
  sector: string | null; sentiment: string | null; risk: string | null; risk_conf: number | null
  audience: string | null; embedded: number
}
type SocialPost = { id: string; text: string; url: string; label: string | null; published_at: number; score: number; sentiment: string | null; sector: string | null; audience: string | null; risk: string | null; risk_conf: number | null }
const MAX_NEW_PER_RUN = 100

async function socialCoverageId(clientId: string, sourceId: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sourceId))
  const hash = [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('')
  return `b-${clientId.slice(0, 8)}-${hash.slice(0, 40)}`
}

/** Add unseen client/story pairs from the live app's item table and index them. */
export async function refreshLiveCoverage(env: Env) {
  const { results: clients } = await env.DB.prepare('SELECT id, name, watchlist, home_state FROM clients').all<Client>()
  let inserted = 0

  for (const client of clients) {
    if (inserted >= MAX_NEW_PER_RUN) break
    const includes = withClientName(client.watchlist, client.name).include
    if (!includes.length) continue
    const candidates = includes.map(() => 'instr(lower(i.title), lower(?)) > 0').join(' OR ')
    const { results } = await env.DB.prepare(`
      SELECT i.id, i.title, i.url, i.source, i.published_at, i.sector, i.sentiment,
             i.risk, i.risk_conf, i.audience, i.embedded
      FROM items i
      WHERE (${candidates})
        AND NOT EXISTS (
          SELECT 1 FROM coverage c WHERE c.client_id = ?
            AND (c.id = i.id OR c.id = 'l-' || substr(?, 1, 8) || '-' || substr(i.id, 1, 44))
        )
      ORDER BY i.published_at DESC LIMIT 5000
      `).bind(...includes, client.id, client.id).all<Item>()

    const matched = results.filter((item) => matchesWatchlist(item.title, client.watchlist, client.name)).slice(0, MAX_NEW_PER_RUN - inserted)
    for (const item of matched) {
      // Vectorize limits ids to 64 bytes; source ids are 64-char SHA-256 hashes.
      const id = `l-${client.id.slice(0, 8)}-${item.id.slice(0, 44)}`
      await env.DB.prepare(`
        INSERT OR IGNORE INTO coverage
          (id, client_id, channel, outlet, title, excerpt, url, lang, published_at, reach, state, sector, score, audience, topics, risk_flag, risk_confidence, triage_status, triage_note, indexed)
        VALUES (?, ?, 'news', ?, ?, ?, ?, 'en', ?, 0, ?, ?, ?, ?, '[]', ?, ?, 'new', '', 0)
      `).bind(
        id, client.id, item.source ?? 'Unknown', item.title, item.title, item.url,
        new Date(item.published_at * 1000).toISOString(), client.home_state || 'Malaysia', item.sector || 'General',
        item.sentiment === 'Positive' ? 0.6 : item.sentiment === 'Negative' ? -0.6 : 0,
        item.audience || 'Public audience', item.risk || 'none', (item.risk_conf ?? 0) / 100,
      ).run()
      inserted += 1
    }
  }

  // Bluesky posts come from the live social_posts table. The original source
  // label is retained in `outlet`; `channel` is the actual platform name.
  for (const client of clients) {
    if (inserted >= MAX_NEW_PER_RUN) break
    const includes = withClientName(client.watchlist, client.name).include.slice(0, 24)
    if (!includes.length) continue
    const candidates = includes.map(() => 'instr(lower(p.text), lower(?)) > 0').join(' OR ')
    const auditCondition = client.name.trim().toLowerCase() === 'linkedin'
      ? 'NOT EXISTS (SELECT 1 FROM social_match_audit a WHERE a.client_id = ? AND a.source_id = p.id)'
      : 'NOT EXISTS (SELECT 1 FROM coverage c WHERE c.client_id = ? AND c.channel = \'bluesky\' AND c.url = p.url)'
    const { results: posts } = await env.DB.prepare(`
      SELECT p.id, p.text, p.url, p.label, p.published_at, p.score, p.sentiment, p.sector, p.audience, p.risk, p.risk_conf
      FROM social_posts p
      WHERE p.channel = 'bluesky' AND (${candidates}) AND ${auditCondition}
      ORDER BY p.published_at DESC LIMIT 1000
    `).bind(...includes, client.id).all<SocialPost>()

    for (const post of posts) {
      if (!matchesWatchlist(post.text, client.watchlist, client.name)) continue
      const isLinkedInClient = client.name.trim().toLowerCase() === 'linkedin'
      const category = isLinkedInClient ? classifyLinkedInPost(post.text, post.url) : 'company'
      if (category === 'company' && inserted >= MAX_NEW_PER_RUN) break
      if (isLinkedInClient && category !== 'company') {
        await env.DB.prepare(`INSERT OR IGNORE INTO social_match_audit (client_id, source_id, category, text, url, published_at) VALUES (?, ?, ?, ?, ?, ?)`)
          .bind(client.id, post.id, category, post.text, post.url, post.published_at).run()
        continue
      }
      const coverageId = await socialCoverageId(client.id, post.id)
      await env.DB.prepare(`
        INSERT OR IGNORE INTO coverage
          (id, client_id, channel, outlet, title, excerpt, url, lang, published_at, reach, state, sector, score, audience, topics, risk_flag, risk_confidence, triage_status, triage_note, indexed)
        VALUES (?, ?, 'bluesky', ?, ?, ?, ?, 'en', ?, ?, ?, ?, ?, ?, '[]', ?, ?, 'new', '', 0)
      `).bind(
        coverageId, client.id, post.label || 'Bluesky', post.text.slice(0, 240), post.text, post.url,
        new Date(post.published_at * 1000).toISOString(), Math.max(0, post.score), client.home_state || 'Malaysia',
        post.sector || 'General', post.sentiment === 'Positive' ? 0.6 : post.sentiment === 'Negative' ? -0.6 : 0,
        post.audience || 'Public audience', post.risk || 'none', (post.risk_conf ?? 0) / 100,
      ).run()
      inserted += 1
      if (isLinkedInClient) {
        await env.DB.prepare(`INSERT OR IGNORE INTO social_match_audit (client_id, source_id, category, text, url, published_at) VALUES (?, ?, 'company', ?, ?, ?)`)
          .bind(client.id, post.id, post.text, post.url, post.published_at).run()
      }
    }
  }

  let indexed = 0
  if (env.INDEX && env.AI) {
    const pending = await listUnindexed(env.DB, 100)
    if (pending.length) {
      const ids = await indexText(env, pending.map((item) => ({
        id: item.id, text: `${item.title}. ${item.excerpt}`, clientId: item.clientId, channel: item.channel, lang: item.lang,
      })))
      if (ids.length) await markIndexed(env.DB, ids)
      indexed = ids.length
    }
  }
  return { inserted, indexed }
}
