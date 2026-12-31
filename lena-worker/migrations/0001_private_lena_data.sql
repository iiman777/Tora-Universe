-- Lena-only data model. Every row is owned by a verified Neon Auth subject.
CREATE TABLE IF NOT EXISTS lena_conversations (
  id UUID PRIMARY KEY,
  owner_id TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT 'Новый разговор',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS lena_conversations_owner_updated
  ON lena_conversations(owner_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS lena_messages (
  id UUID PRIMARY KEY,
  conversation_id UUID NOT NULL REFERENCES lena_conversations(id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL CHECK (length(content) BETWEEN 1 AND 12000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS lena_messages_owner_conversation
  ON lena_messages(owner_id, conversation_id, created_at);

CREATE TABLE IF NOT EXISTS lena_memories (
  id UUID PRIMARY KEY,
  owner_id TEXT NOT NULL,
  content TEXT NOT NULL CHECK (length(content) BETWEEN 1 AND 2000),
  category TEXT NOT NULL DEFAULT 'preference',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(owner_id, content)
);
CREATE INDEX IF NOT EXISTS lena_memories_owner_updated
  ON lena_memories(owner_id, updated_at DESC);

-- Deliberately no shared/global profile table and no cross-persona identifiers.

CREATE TABLE IF NOT EXISTS lena_rate_limits (
  owner_id TEXT NOT NULL,
  window_start TIMESTAMPTZ NOT NULL,
  request_count INTEGER NOT NULL CHECK (request_count BETWEEN 1 AND 5),
  PRIMARY KEY(owner_id, window_start)
);
