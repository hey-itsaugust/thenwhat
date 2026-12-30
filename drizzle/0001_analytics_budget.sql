CREATE TABLE IF NOT EXISTS analytics_budget (
  bucket TEXT PRIMARY KEY,
  expires_at INTEGER NOT NULL,
  count INTEGER NOT NULL CHECK(count >= 0)
);
