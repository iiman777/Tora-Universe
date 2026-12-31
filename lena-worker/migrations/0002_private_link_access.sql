-- One-time private invitation and opaque browser sessions for Lena.
-- Invite and session credentials are stored only as SHA-256 hashes.
CREATE TABLE IF NOT EXISTS lena_access_invites (
  token_hash TEXT PRIMARY KEY CHECK (length(token_hash) = 64),
  owner_id TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS lena_access_sessions (
  token_hash TEXT PRIMARY KEY CHECK (length(token_hash) = 64),
  owner_id TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_used_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS lena_access_sessions_owner ON lena_access_sessions(owner_id, expires_at);
