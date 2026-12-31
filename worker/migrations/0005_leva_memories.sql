-- Separate persistent memory for Leva. Shared family memories remain in tora_memories(profile='shared').
CREATE TABLE IF NOT EXISTS leva_memories (
  id TEXT PRIMARY KEY,
  text TEXT NOT NULL UNIQUE,
  source TEXT NOT NULL DEFAULT 'explicit',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_leva_memories_updated ON leva_memories(updated_at DESC);
