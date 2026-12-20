-- Scraped pages cache: one row per public web page read for a claim check or on demand.
-- Shared platform-wide (no org_id): a public web page is the same for every organisation, and no customer data is stored here.
CREATE TABLE IF NOT EXISTS scraped_sources (
  url TEXT PRIMARY KEY,
  title TEXT,
  description TEXT,
  text TEXT,
  source TEXT,                        -- host name without www., e.g. bernama.com
  published_at INTEGER,               -- from the page's own published-time tag, when it has one
  fetched_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_scraped_sources_fetched ON scraped_sources (fetched_at);
