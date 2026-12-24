-- Private Dima ↔ Vlada message channel.
-- Messages are isolated from tora_memories and are never passed to Tora AI.
CREATE TABLE IF NOT EXISTS companion_users (
  profile TEXT PRIMARY KEY CHECK (profile IN ('dima', 'vlada')),
  password_salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS companion_sessions (
  token_hash TEXT PRIMARY KEY,
  profile TEXT NOT NULL REFERENCES companion_users(profile) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  revoked_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_companion_sessions_profile_expiry
  ON companion_sessions(profile, expires_at);
CREATE TABLE IF NOT EXISTS companion_messages (
  id TEXT PRIMARY KEY,
  sender TEXT NOT NULL CHECK (sender IN ('dima', 'vlada')),
  body TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 4000),
  created_at INTEGER NOT NULL,
  read_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_companion_messages_created
  ON companion_messages(created_at DESC);
CREATE TABLE IF NOT EXISTS companion_auth_limits (
  ip_hash TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  attempts INTEGER NOT NULL
);
