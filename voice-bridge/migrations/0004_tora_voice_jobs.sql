CREATE TABLE IF NOT EXISTS tora_voice_jobs (
  id TEXT PRIMARY KEY,
  requester_hash TEXT NOT NULL,
  text TEXT NOT NULL CHECK (length(text) BETWEEN 1 AND 2400),
  context TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('queued', 'processing', 'ready', 'failed')),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  lease_until INTEGER,
  attempts INTEGER NOT NULL DEFAULT 0,
  audio BLOB,
  mime TEXT,
  error_code TEXT
);

CREATE INDEX IF NOT EXISTS idx_tora_voice_jobs_queue
  ON tora_voice_jobs(status, created_at);

CREATE INDEX IF NOT EXISTS idx_tora_voice_jobs_requester
  ON tora_voice_jobs(requester_hash, created_at);

CREATE INDEX IF NOT EXISTS idx_tora_voice_jobs_expiry
  ON tora_voice_jobs(expires_at);
