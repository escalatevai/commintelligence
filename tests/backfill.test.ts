import { describe, expect, test } from 'bun:test'

import { app } from '../src/worker/index'

/* The route writes to the live Vectorize index, so these tests check the lock.
   They never touch a database: a guarded request must return before any query. */

const SECRET = 'test-secret-value-0123456789'

const forbiddenDb = {
  prepare: () => {
    throw new Error('the database must not be touched when the route is locked')
  },
}

const emptyDb = {
  prepare: () => ({ bind: () => ({ all: async () => ({ results: [] }) }) }),
}

type Env = { DB: unknown; BACKFILL_SECRET?: string; INDEX?: unknown }

const call = (opts: { secret?: string; header?: string; db?: unknown } = {}) =>
  app.request(
    'http://localhost/api/coverage/backfill',
    { method: 'POST', headers: opts.header === undefined ? {} : { 'x-backfill-secret': opts.header } },
    { DB: opts.db ?? forbiddenDb, ...(opts.secret === undefined ? {} : { BACKFILL_SECRET: opts.secret }) } as Env,
  )

describe('POST /api/coverage/backfill', () => {
  test('401 with no header', async () => {
    const res = await call({ secret: SECRET })
    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ ok: false, error: 'Missing or wrong x-backfill-secret header.' })
  })

  test('401 with a wrong value of a different length', async () => {
    const res = await call({ secret: SECRET, header: 'nope' })
    expect(res.status).toBe(401)
  })

  test('401 with a wrong value of the same length', async () => {
    const res = await call({ secret: SECRET, header: 'x'.repeat(SECRET.length) })
    expect(res.status).toBe(401)
  })

  test('401 when the header holds the right value plus one character', async () => {
    const res = await call({ secret: SECRET, header: `${SECRET}x` })
    expect(res.status).toBe(401)
  })

  test('503 when BACKFILL_SECRET is unset, even with a header', async () => {
    const res = await call({ header: SECRET })
    expect(res.status).toBe(503)
    const body = (await res.json()) as { ok: boolean; error: string }
    expect(body.ok).toBe(false)
    expect(body.error).toContain('BACKFILL_SECRET')
  })

  test('200 with the right secret, and nothing to embed is not an error', async () => {
    const res = await call({ secret: SECRET, header: SECRET, db: emptyDb })
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true, scanned: 0, embedded: 0, remaining: 0, vectorize: 'missing' })
  })
})
