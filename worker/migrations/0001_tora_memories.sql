-- Tora persistent memory. Profiles are application-level partitions, not authentication.
CREATE TABLE IF NOT EXISTS tora_memories (
  id TEXT PRIMARY KEY,
  profile TEXT NOT NULL CHECK (profile IN ('vlada', 'dima', 'shared')),
  text TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'explicit',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (profile, text)
);
CREATE INDEX IF NOT EXISTS idx_tora_memories_profile_updated
  ON tora_memories(profile, updated_at DESC);
