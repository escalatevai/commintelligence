/** Bindings the Worker expects. Declared once so every module shares them. */
export type Env = {
  ASSETS: Fetcher
  DB: D1Database
  AI: Ai
  INDEX: VectorizeIndex
  /** Shared secret for POST /api/coverage/backfill. Set it as a Worker secret. */
  BACKFILL_SECRET?: string
}
