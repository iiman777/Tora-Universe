-- Device-specific Web Push subscriptions for the private Dima ↔ Vlada channel.
-- Subscription records are deliberately separate from Tora memory and chat messages.
CREATE TABLE IF NOT EXISTS companion_push_subscriptions (
  endpoint_hash TEXT PRIMARY KEY,
  profile TEXT NOT NULL REFERENCES companion_users(profile) ON DELETE CASCADE,
  endpoint TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_companion_push_profile
  ON companion_push_subscriptions(profile);
