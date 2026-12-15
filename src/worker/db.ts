/*
  D1 access for the desk. Every row is mapped to the app's shape here, so the
  pages and the Worker never see SQL column names.
*/
import { sentimentLabel } from '../data'
import type { Channel, Client, DraftItem, DraftStatus, Lang, Mention, MentionRow, RiskFlag, Source, Triage } from '../data'

type CoverageRow = {
  id: string
  client_id: string
  channel: string
  outlet: string
  title: string
  excerpt: string
  url: string
  lang: string
  published_at: string
  reach: number
  state: string | null
  sector: string
  score: number
  audience: string
  topics: string
  risk_flag: string
  risk_confidence: number
  triage_status: string
  triage_note: string
  indexed: number
}

type ClientRow = {
  id: string
  name: string
  sector: string
  home_state: string
  whatsapp_status: string
  phone_number_id: string | null
  paired_at: string | null
  brand_voice: string
  objectives: string
}

type FeedRow = { id: string; name: string; url: string; lang: string; active: number; last_ok: string | number | null; last_items: number; last_error: string | null }

type DraftRow = {
  id: string
  client_id: string
  brief: string
  language: string
  holding: number
  external: number
  approvers: string
  body: string
  variants: string
  status: string
  model: string
  created_at: string
}

const json = <T>(raw: string, fallback: T): T => {
  try {
    const v = JSON.parse(raw)
    return Array.isArray(v) ? (v as T) : fallback
  } catch {
    return fallback
  }
}

export const toMention = (r: CoverageRow): MentionRow => ({
  id: r.id,
  clientId: r.client_id,
  channel: r.channel as Channel,
  outlet: r.outlet,
  title: r.title,
  excerpt: r.excerpt,
  url: r.url,
  lang: r.lang as Lang,
  publishedAt: r.published_at,
  reach: r.reach,
  state: r.state ?? undefined,
  tags: { sector: r.sector, score: r.score, sentiment: sentimentLabel(r.score), audience: r.audience, topics: json<string[]>(r.topics, []) },
  risk: { flag: r.risk_flag as RiskFlag, confidence: r.risk_confidence },
  triage: { status: r.triage_status as Triage['status'], note: r.triage_note },
  indexed: r.indexed === 1,
})

export const toClient = (r: ClientRow): Client => ({
  id: r.id,
  name: r.name,
  sector: r.sector,
  homeState: r.home_state,
  whatsapp: { status: r.whatsapp_status === 'paired' ? 'paired' : 'unpaired', phoneNumberId: r.phone_number_id ?? undefined, pairedAt: r.paired_at ?? undefined },
  brandVoice: r.brand_voice,
  objectives: json<string[]>(r.objectives, []),
})

export const toSource = (r: FeedRow): Source => ({
  id: r.id,
  name: r.name,
  url: r.url,
  lang: r.lang as Lang,
  active: r.active === 1,
  // Local rows store ISO text; the live table stores unix seconds.
  lastOk: typeof r.last_ok === 'number' ? new Date(r.last_ok * 1000).toISOString() : r.last_ok,
  lastItems: r.last_items,
  lastError: r.last_error,
})

export const toDraft = (r: DraftRow): DraftItem => ({
  id: r.id,
  clientId: r.client_id,
  brief: r.brief,
  language: r.language as Lang,
  holding: r.holding === 1,
  external: r.external === 1,
  approvers: json<string[]>(r.approvers, []),
  text: r.body,
  variants: json<string[]>(r.variants, []),
  status: r.status as DraftStatus,
  model: r.model,
  createdAt: r.created_at,
})

export type CoverageFilter = { client?: string; channel?: string; flagged?: boolean; sentiment?: string; q?: string; limit?: number }

export async function listCoverage(db: D1Database, f: CoverageFilter = {}) {
  const where: string[] = []
  const args: unknown[] = []
  if (f.client) {
    where.push('client_id = ?')
    args.push(f.client)
  }
  if (f.channel) {
    where.push('channel = ?')
    args.push(f.channel)
  }
  if (f.flagged) where.push("risk_flag != 'none' AND risk_confidence >= 0.6")
  if (f.sentiment === 'positive') where.push('score > 0.15')
  if (f.sentiment === 'negative') where.push('score < -0.15')
  if (f.sentiment === 'neutral') where.push('score BETWEEN -0.15 AND 0.15')
  if (f.q) {
    // Each word must appear somewhere in the row, so "refund scam" still matches.
    for (const term of f.q.split(/\s+/).filter(Boolean).slice(0, 6)) {
      where.push('(title LIKE ? OR excerpt LIKE ? OR outlet LIKE ? OR topics LIKE ?)')
      const like = `%${term}%`
      args.push(like, like, like, like)
    }
  }
  const limit = Math.min(Math.max(f.limit ?? 100, 1), 200)
  const sql = `SELECT * FROM coverage${where.length ? ` WHERE ${where.join(' AND ')}` : ''} ORDER BY published_at DESC LIMIT ${limit}`
  const { results } = await db.prepare(sql).bind(...args).all<CoverageRow>()
  return results.map(toMention)
}

export async function getCoverage(db: D1Database, id: string) {
  const row = await db.prepare('SELECT * FROM coverage WHERE id = ?').bind(id).first<CoverageRow>()
  return row ? toMention(row) : null
}

export async function listRelated(db: D1Database, clientId: string, excludeId: string, limit = 4) {
  const { results } = await db
    .prepare('SELECT * FROM coverage WHERE client_id = ? AND id != ? ORDER BY published_at DESC LIMIT ?')
    .bind(clientId, excludeId, limit)
    .all<CoverageRow>()
  return results.map(toMention)
}

export async function updateTriage(db: D1Database, id: string, patch: { status?: string; note?: string }) {
  const sets: string[] = []
  const args: unknown[] = []
  if (patch.status) {
    sets.push('triage_status = ?')
    args.push(patch.status)
  }
  if (patch.note !== undefined) {
    sets.push('triage_note = ?')
    args.push(patch.note)
  }
  if (!sets.length) return getCoverage(db, id)
  args.push(id)
  await db.prepare(`UPDATE coverage SET ${sets.join(', ')} WHERE id = ?`).bind(...args).run()
  return getCoverage(db, id)
}

export type NewCoverage = Mention & { indexed?: boolean }

export async function insertCoverage(db: D1Database, m: NewCoverage) {
  await db
    .prepare(
      `INSERT INTO coverage (id, client_id, channel, outlet, title, excerpt, url, lang, published_at, reach, state, sector, score, audience, topics, risk_flag, risk_confidence, indexed)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      m.id,
      m.clientId,
      m.channel,
      m.outlet,
      m.title,
      m.excerpt,
      m.url,
      m.lang,
      m.publishedAt,
      m.reach,
      m.state ?? null,
      m.tags.sector,
      m.tags.score,
      m.tags.audience,
      JSON.stringify(m.tags.topics),
      m.risk.flag,
      m.risk.confidence,
      m.indexed ? 1 : 0,
    )
    .run()
  return getCoverage(db, m.id)
}

/** Coverage rows that still need an embedding, oldest first. */
export async function listUnindexed(db: D1Database, limit = 200) {
  const { results } = await db
    .prepare('SELECT id, client_id, channel, lang, title, excerpt FROM coverage WHERE indexed = 0 ORDER BY published_at ASC LIMIT ?')
    .bind(Math.min(Math.max(limit, 1), 500))
    .all<{ id: string; client_id: string; channel: string; lang: string; title: string; excerpt: string }>()
  return results.map((r) => ({ id: r.id, clientId: r.client_id, channel: r.channel, lang: r.lang, title: r.title, excerpt: r.excerpt }))
}

export async function countUnindexed(db: D1Database) {
  const row = await db.prepare('SELECT COUNT(*) AS n FROM coverage WHERE indexed = 0').first<{ n: number }>()
  return row?.n ?? 0
}

export async function markIndexed(db: D1Database, ids: string[]) {
  if (!ids.length) return
  await db.batch(ids.map((id) => db.prepare('UPDATE coverage SET indexed = 1 WHERE id = ?').bind(id)))
}

export async function coverageByIds(db: D1Database, ids: string[]) {
  if (!ids.length) return []
  const marks = ids.map(() => '?').join(', ')
  const { results } = await db.prepare(`SELECT * FROM coverage WHERE id IN (${marks})`).bind(...ids).all<CoverageRow>()
  const byId = new Map(results.map((r) => [r.id, toMention(r)]))
  return ids.map((id) => byId.get(id)).filter((m): m is MentionRow => !!m)
}

export async function listClients(db: D1Database) {
  const { results } = await db.prepare('SELECT * FROM clients ORDER BY name').all<ClientRow>()
  return results.map(toClient)
}

export async function getClientById(db: D1Database, id: string) {
  const row = await db.prepare('SELECT * FROM clients WHERE id = ?').bind(id).first<ClientRow>()
  return row ? toClient(row) : null
}

export async function pairClient(db: D1Database, id: string, phoneNumberId: string) {
  const at = new Date().toISOString()
  await db.prepare("UPDATE clients SET whatsapp_status = 'paired', phone_number_id = ?, paired_at = ? WHERE id = ?").bind(phoneNumberId, at, id).run()
  return getClientById(db, id)
}

export async function listFeeds(db: D1Database) {
  const { results } = await db.prepare('SELECT * FROM feeds ORDER BY name').all<FeedRow>()
  return results.map(toSource)
}

export async function insertFeed(db: D1Database, id: string, name: string, url: string, lang: string) {
  // created_at is explicit: the live feeds table has no default for it.
  await db
    .prepare("INSERT INTO feeds (id, name, url, lang, active, created_at) VALUES (?, ?, ?, ?, 1, strftime('%s','now'))")
    .bind(id, name, url, lang)
    .run()
  const row = await db.prepare('SELECT * FROM feeds WHERE id = ?').bind(id).first<FeedRow>()
  return row ? toSource(row) : null
}

export async function setFeedActive(db: D1Database, id: string, active: boolean) {
  await db.prepare('UPDATE feeds SET active = ? WHERE id = ?').bind(active ? 1 : 0, id).run()
  const row = await db.prepare('SELECT * FROM feeds WHERE id = ?').bind(id).first<FeedRow>()
  return row ? toSource(row) : null
}

export async function deleteFeed(db: D1Database, id: string) {
  await db.prepare('DELETE FROM feeds WHERE id = ?').bind(id).run()
}

export async function listDrafts(db: D1Database, clientId?: string) {
  const sql = clientId ? 'SELECT * FROM drafts WHERE client_id = ? ORDER BY created_at DESC LIMIT 50' : 'SELECT * FROM drafts ORDER BY created_at DESC LIMIT 50'
  const stmt = db.prepare(sql)
  const { results } = clientId ? await stmt.bind(clientId).all<DraftRow>() : await stmt.all<DraftRow>()
  return results.map(toDraft)
}

export async function insertDraft(db: D1Database, d: Omit<DraftItem, 'id' | 'createdAt'>) {
  const id = `d-${crypto.randomUUID().slice(0, 8)}`
  await db
    .prepare('INSERT INTO drafts (id, client_id, brief, language, holding, external, approvers, body, variants, status, model) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(id, d.clientId, d.brief, d.language, d.holding ? 1 : 0, d.external ? 1 : 0, JSON.stringify(d.approvers), d.text, JSON.stringify(d.variants), d.status, d.model)
    .run()
  const row = await db.prepare('SELECT * FROM drafts WHERE id = ?').bind(id).first<DraftRow>()
  return row ? toDraft(row) : null
}

export async function setDraftStatus(db: D1Database, id: string, status: DraftStatus) {
  await db.prepare('UPDATE drafts SET status = ? WHERE id = ?').bind(status, id).run()
  const row = await db.prepare('SELECT * FROM drafts WHERE id = ?').bind(id).first<DraftRow>()
  return row ? toDraft(row) : null
}

export async function deleteDraft(db: D1Database, id: string) {
  await db.prepare('DELETE FROM drafts WHERE id = ?').bind(id).run()
}
