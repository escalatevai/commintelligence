import { Hono } from 'hono'
import type { Context } from 'hono'

import type { Lang } from '../data'
import { validateCoverage, validateDemoRequest, validateDraft, validateFeed, validatePairing, validateSignup, validateSubscribe, validateTriage } from '../shared/validate'
import type { Result } from '../shared/validate'
import { draftVariants, indexText, searchIds, tagItem } from './ai'
import {
  coverageByIds,
  countUnindexed,
  deleteDraft,
  deleteFeed,
  getClientById,
  getCoverage,
  insertCoverage,
  insertDraft,
  insertFeed,
  listClients,
  listCoverage,
  listDrafts,
  listFeeds,
  listRelated,
  listUnindexed,
  markIndexed,
  pairClient,
  setDraftStatus,
  setFeedActive,
  updateTriage,
} from './db'
import type { Env } from './env'
import { refreshLiveCoverage } from './live-sync'

/*
  The Worker in front of the static site.
  - D1 holds clients, coverage, feeds and drafts.
  - Workers AI tags new coverage and drafts statements.
  - Vectorize stores embeddings for semantic search.
  Each AI or Vectorize call has a rule-based fallback, so local dev (no remote
  bindings) still serves a working desk. Wire secrets and real bindings before
  a deploy; see README.
*/
export const app = new Hono<{ Bindings: Env }>()

async function body(c: Context): Promise<Record<string, unknown> | null> {
  try {
    const v = await c.req.json()
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null
  } catch {
    return null
  }
}

function handle<T>(validate: (input: Record<string, unknown>) => Result<T>, respond: (c: Context, value: T) => Promise<Record<string, unknown>> | Record<string, unknown>, status: 200 | 201 = 200) {
  return async (c: Context) => {
    const input = await body(c)
    if (!input) return c.json({ error: 'Send a JSON object.' }, 400)
    const r = validate(input)
    if (!r.ok) return c.json({ error: 'Check the highlighted fields.', fields: r.errors }, 422)
    return c.json(await respond(c, r.value), status)
  }
}

const id = (prefix: string) => `${prefix}-${crypto.randomUUID().slice(0, 8)}`

/** A six-digit pairing code derived from the phone number ID, so it is stable for a demo. */
function pairingCode(phoneNumberId: string) {
  let h = 7
  for (const ch of phoneNumberId) h = (h * 31 + ch.charCodeAt(0)) % 1000000
  return String(h).padStart(6, '0')
}

app.get('/api/health', async (c) => {
  let d1 = 'error'
  try {
    await c.env.DB.prepare('SELECT 1').first()
    d1 = 'ok'
  } catch {
    /* reported below */
  }
  return c.json({ ok: d1 === 'ok', d1, ai: c.env.AI ? 'bound' : 'missing', vectorize: c.env.INDEX ? 'bound' : 'missing' })
})

/* ---- Clients ---- */

app.get('/api/clients', async (c) => {
  const clients = await listClients(c.env.DB)
  const { results } = await c.env.DB.prepare("SELECT client_id, COUNT(*) AS items, SUM(CASE WHEN channel = 'whatsapp' THEN 1 ELSE 0 END) AS whatsapp FROM coverage GROUP BY client_id").all<{ client_id: string; items: number; whatsapp: number }>()
  const stats: Record<string, { items: number; whatsapp: number; linkedinCompany?: number; linkedinLinkOnly?: number; linkedinPlatform?: number; linkedinIncidental?: number }> = {}
  for (const r of results) stats[r.client_id] = { items: r.items, whatsapp: r.whatsapp }
  try {
    const audit = await c.env.DB.prepare(`SELECT client_id, category, COUNT(*) AS n FROM social_match_audit GROUP BY client_id, category`).all<{ client_id: string; category: string; n: number }>()
    for (const row of audit.results) {
      const target = stats[row.client_id] ?? (stats[row.client_id] = { items: 0, whatsapp: 0 })
      const key = ({ company: 'linkedinCompany', link_only: 'linkedinLinkOnly', platform: 'linkedinPlatform', incidental: 'linkedinIncidental' } as const)[row.category as 'company' | 'link_only' | 'platform' | 'incidental']
      if (key) target[key] = row.n
    }
  } catch {
    // Local D1 before migration 0003 has no Bluesky audit table yet.
  }
  return c.json({ clients, stats })
})

app.post('/api/clients/:id/pair', async (c) => {
  const input = await body(c)
  if (!input) return c.json({ error: 'Send a JSON object.' }, 400)
  const v = validatePairing({ ...input, clientId: c.req.param('id') })
  if (!v.ok) return c.json({ error: 'Check the highlighted fields.', fields: v.errors }, 422)
  const client = await getClientById(c.env.DB, v.value.clientId)
  if (!client) return c.json({ error: 'Unknown client.', fields: { clientId: 'Choose a client.' } }, 422)
  const updated = await pairClient(c.env.DB, client.id, v.value.phoneNumberId)
  return c.json({ ok: true, client: updated, pairingCode: pairingCode(v.value.phoneNumberId), expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString() })
})

/* ---- Coverage ---- */

app.get('/api/coverage', async (c) => {
  const q = c.req.query()
  const items = await listCoverage(c.env.DB, {
    client: q.client,
    channel: q.channel,
    flagged: q.flagged === '1',
    sentiment: q.sentiment,
    q: q.q,
    limit: q.limit ? Number(q.limit) : undefined,
  })
  return c.json({ items })
})

app.get('/api/coverage/:id', async (c) => {
  const item = await getCoverage(c.env.DB, c.req.param('id'))
  if (!item) return c.json({ error: 'No such signal.' }, 404)
  const client = await getClientById(c.env.DB, item.clientId)
  const related = await listRelated(c.env.DB, item.clientId, item.id)
  const siblings = await listCoverage(c.env.DB, { client: item.clientId, limit: 200 })
  const total = await c.env.DB.prepare('SELECT COUNT(*) AS n FROM coverage').first<{ n: number }>()
  return c.json({ item, client, related, siblings, total: total?.n ?? 0 })
})

app.patch('/api/coverage/:id', async (c) => {
  const input = await body(c)
  if (!input) return c.json({ error: 'Send a JSON object.' }, 400)
  const v = validateTriage({ status: input.status ?? 'new', note: input.note ?? '' })
  if (!v.ok) return c.json({ error: 'Check the highlighted fields.', fields: v.errors }, 422)
  const existing = await getCoverage(c.env.DB, c.req.param('id'))
  if (!existing) return c.json({ error: 'No such signal.' }, 404)
  const item = await updateTriage(c.env.DB, existing.id, { status: v.value.status, note: v.value.note })
  return c.json({ item })
})

/**
 * Ingest one item: a feed entry or a client WhatsApp capture.
 * Workers AI tags it, D1 stores it, Vectorize gets the embedding.
 */
app.post('/api/coverage', async (c) => {
  const input = await body(c)
  if (!input) return c.json({ error: 'Send a JSON object.' }, 400)
  const v = validateCoverage(input)
  if (!v.ok) return c.json({ error: 'Check the highlighted fields.', fields: v.errors }, 422)
  const client = await getClientById(c.env.DB, v.value.clientId)
  if (!client) return c.json({ error: 'Unknown client.', fields: { clientId: 'Choose a client.' } }, 422)
  const { tags, risk, model } = await tagItem(c.env, { title: v.value.title, excerpt: v.value.excerpt, sector: client.sector, channel: v.value.channel, lang: v.value.lang })
  const item = await insertCoverage(c.env.DB, {
    id: id('m'),
    clientId: client.id,
    channel: v.value.channel,
    outlet: v.value.outlet,
    title: v.value.title,
    excerpt: v.value.excerpt,
    url: v.value.url,
    lang: v.value.lang,
    publishedAt: v.value.publishedAt,
    reach: v.value.reach,
    state: v.value.state,
    tags,
    risk,
  })
  const indexed = item ? await indexText(c.env, [{ id: item.id, text: `${item.title}. ${item.excerpt}`, clientId: item.clientId, channel: item.channel, lang: item.lang }]) : []
  if (indexed.length) await markIndexed(c.env.DB, indexed)
  return c.json({ ok: true, item, tagging: model, indexed: indexed.length > 0 }, 201)
})

/** Compares two strings without leaking where they differ. */
function sameSecret(given: string, expected: string) {
  if (given.length !== expected.length) return false
  let diff = 0
  for (let i = 0; i < given.length; i += 1) diff |= given.charCodeAt(i) ^ expected.charCodeAt(i)
  return diff === 0
}

/**
 * Backfill: embed every coverage row that still has indexed = 0, so items that
 * were stored before Vectorize was bound become searchable.
 * Locked: it writes to the live Vectorize index, so it needs the shared secret.
 * It refuses to run when BACKFILL_SECRET is not set.
 *   curl -X POST -H "x-backfill-secret: $BACKFILL_SECRET" \
 *     https://<domain>/api/coverage/backfill?limit=200
 * Repeat until `remaining` is 0.
 */
app.post('/api/coverage/backfill', async (c) => {
  const expected = c.env.BACKFILL_SECRET
  if (!expected) {
    return c.json({ ok: false, error: 'Backfill is locked: set the BACKFILL_SECRET Worker secret first.' }, 503)
  }
  const given = c.req.header('x-backfill-secret') ?? ''
  if (!sameSecret(given, expected)) {
    return c.json({ ok: false, error: 'Missing or wrong x-backfill-secret header.' }, 401)
  }
  const limitParam = Number(c.req.query('limit') ?? 200)
  const limit = Number.isFinite(limitParam) ? Math.min(Math.max(Math.trunc(limitParam), 1), 500) : 200
  const vectorize = c.env.INDEX ? 'bound' : 'missing'
  const pending = await listUnindexed(c.env.DB, limit)
  if (!pending.length) return c.json({ ok: true, scanned: 0, embedded: 0, remaining: 0, vectorize })
  if (vectorize === 'missing') {
    return c.json({
      ok: false,
      scanned: pending.length,
      embedded: 0,
      remaining: await countUnindexed(c.env.DB),
      vectorize,
      note: 'Vectorize is not bound here, so nothing was embedded. Deploy with wrangler.ai.jsonc, then call this route again.',
    })
  }
  const embedded = await indexText(
    c.env,
    pending.map((m) => ({ id: m.id, text: `${m.title}. ${m.excerpt}`, clientId: m.clientId, channel: m.channel, lang: m.lang })),
  )
  if (embedded.length) await markIndexed(c.env.DB, embedded)
  return c.json({ ok: true, scanned: pending.length, embedded: embedded.length, remaining: await countUnindexed(c.env.DB), vectorize })
})

/* ---- Search ---- */

app.get('/api/search', async (c) => {
  const q = (c.req.query('q') ?? '').trim()
  const client = c.req.query('client') || undefined
  if (q.length < 2) return c.json({ items: [], mode: 'd1' })
  const ids = await searchIds(c.env, q, 20, client)
  if (ids) return c.json({ items: await coverageByIds(c.env.DB, ids), mode: 'vectorize' })
  return c.json({ items: await listCoverage(c.env.DB, { q, client, limit: 25 }), mode: 'd1' })
})

/* ---- Feeds ---- */

app.get('/api/feeds', async (c) => c.json({ feeds: await listFeeds(c.env.DB) }))

app.post(
  '/api/feeds',
  handle(validateFeed, async (c, v) => ({ ok: true, feed: await insertFeed(c.env.DB, id('f'), v.name, v.url, v.lang) }), 201),
)

app.patch('/api/feeds/:id', async (c) => {
  const input = await body(c)
  if (!input) return c.json({ error: 'Send a JSON object.' }, 400)
  const feed = await setFeedActive(c.env.DB, c.req.param('id'), input.active === true)
  if (!feed) return c.json({ error: 'No such feed.' }, 404)
  return c.json({ feed })
})

app.delete('/api/feeds/:id', async (c) => {
  await deleteFeed(c.env.DB, c.req.param('id'))
  return c.json({ ok: true })
})

/* ---- Drafts ---- */

app.get('/api/drafts', async (c) => c.json({ drafts: await listDrafts(c.env.DB, c.req.query('client') || undefined) }))

app.post('/api/drafts', async (c) => {
  const input = await body(c)
  if (!input) return c.json({ error: 'Send a JSON object.' }, 400)
  const v = validateDraft(input)
  if (!v.ok) return c.json({ error: 'Check the highlighted fields.', fields: v.errors }, 422)
  const client = await getClientById(c.env.DB, v.value.clientId)
  if (!client) return c.json({ error: 'Unknown client.', fields: { clientId: 'Choose a client.' } }, 422)
  const { variants, model } = await draftVariants(c.env, { client: { name: client.name, brandVoice: client.brandVoice }, brief: v.value.brief, lang: v.value.language, holding: v.value.holding, count: v.value.variants })
  const draft = await insertDraft(c.env.DB, {
    clientId: client.id,
    brief: v.value.brief,
    language: v.value.language as Lang,
    holding: v.value.holding,
    external: v.value.external,
    approvers: v.value.approverIds,
    text: variants[0] ?? '',
    variants,
    status: v.value.external ? 'pending' : 'draft',
    model,
  })
  return c.json({ ok: true, draft, model }, 201)
})

app.patch('/api/drafts/:id', async (c) => {
  const input = await body(c)
  if (!input) return c.json({ error: 'Send a JSON object.' }, 400)
  const status = String(input.status)
  if (!['draft', 'pending', 'approved'].includes(status)) return c.json({ error: 'Unknown status.', fields: { status: 'Choose draft, pending or approved.' } }, 422)
  const draft = await setDraftStatus(c.env.DB, c.req.param('id'), status as 'draft' | 'pending' | 'approved')
  if (!draft) return c.json({ error: 'No such draft.' }, 404)
  return c.json({ draft })
})

app.delete('/api/drafts/:id', async (c) => {
  await deleteDraft(c.env.DB, c.req.param('id'))
  return c.json({ ok: true })
})

/* ---- Marketing forms ---- */

app.post('/api/demo-request', handle(validateDemoRequest, (_c, v) => ({ ok: true, reference: id('dr'), name: v.name })))

app.post('/api/signup', handle(validateSignup, (_c, v) => ({ ok: true, user: { ...v, id: id('u') } }), 201))

app.post('/api/subscribe', handle(validateSubscribe, () => ({ ok: true })))

app.all('/api/*', (c) => c.json({ error: 'Not found' }, 404))

app.all('*', (c) => c.env.ASSETS.fetch(c.req.raw))

export default {
  fetch: app.fetch,
  async scheduled(_controller: ScheduledController, env: Env) {
    const result = await refreshLiveCoverage(env)
    console.info('Scheduled live coverage refresh', result)
  },
}
