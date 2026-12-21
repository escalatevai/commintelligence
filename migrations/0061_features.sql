-- Face and expression analysis, lip-sync checks, batch review, SIEM/webhook formats,
-- custom retention rules and scheduled re-checks.

ALTER TABLE audio_transcripts ADD COLUMN lipsync TEXT;

ALTER TABLE webhooks ADD COLUMN format TEXT NOT NULL DEFAULT 'json';

CREATE TABLE IF NOT EXISTS org_retention (
  org_id TEXT PRIMARY KEY,
  audit_days INTEGER NOT NULL,
  vision_days INTEGER NOT NULL,
  webhook_days INTEGER NOT NULL,
  updated_by TEXT,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS rechecks (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  url TEXT NOT NULL,
  label TEXT,
  interval_hours INTEGER NOT NULL DEFAULT 24,
  active INTEGER NOT NULL DEFAULT 1,
  next_at INTEGER NOT NULL,
  last_run_at INTEGER,
  last_status TEXT,
  last_changed INTEGER NOT NULL DEFAULT 0,
  last_note TEXT,
  content_hash TEXT,
  title TEXT,
  created_by TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_rechecks_due ON rechecks (active, next_at);
CREATE INDEX IF NOT EXISTS idx_rechecks_org ON rechecks (org_id, created_at DESC);

CREATE TABLE IF NOT EXISTS batch_reviews (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  created_by TEXT,
  total INTEGER NOT NULL DEFAULT 0,
  flagged INTEGER NOT NULL DEFAULT 0,
  results TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_batch_reviews_org ON batch_reviews (org_id, created_at DESC);
