# Private Companion Channel — design and checkpoint

Дата: 2026-12-24
Ветка: `feature/private-companion-channel-20261224`
База: `feature/tora-universe-night-one` (не изменяется)
Статус: foundation started; not deployed; not yet safe for real personal messages or emergency use.

## Product placement

Add a compact "Связь с Димой" section immediately beside/below the existing Tora chat in the same page flow:
- private two-person chat;
- a distinct, clearly labeled "Я в беде" SOS action;
- explicit confirmation before sending an SOS;
- delivery/acknowledgement state visible to sender;
- mobile-first layout consistent with the current lilac/pink visual system.

The feature is separate from Tora. Private messages and SOS content must never enter `tora_memories`, AI prompts, or Tora conversation history.

## Security model

- Exactly two principals: `dima` and `vlada`.
- Profile selector is not identity. All private endpoints require a server-issued session.
- Passwords are stored as salted PBKDF2 hashes; raw passwords are never stored.
- Sessions are opaque random tokens; only SHA-256 token hashes are stored server-side; expiry and revocation are required.
- Setup is gated by a Cloudflare Worker secret `CHAT_SETUP_TOKEN`; it is not embedded in HTML or committed to Git.
- Each person must independently opt in and set their own password. In particular, Vlada must choose to create/use her account; Dima cannot silently enroll her.
- All endpoints validate Origin, content type, request size, profile, and authorization. Messages are rendered as text, never HTML.
- The pair chat is private from Tora, but this design does not claim end-to-end encryption. HTTPS protects transport; database access remains an administrative trust boundary.

## SOS delivery

- SOS is user-initiated only, with an explicit confirmation; no background location collection or tracking.
- Store an alert/outbox row before attempting Telegram delivery. Delivery is at-least-once: a network timeout after Telegram accepts a message can produce a duplicate on retry. Attempt delivery using Worker secrets `TELEGRAM_BOT_TOKEN` and `DIMA_TELEGRAM_CHAT_ID`; retry transient failures on a scheduled Worker run with bounded backoff.
- The app must distinguish `pending`, `delivered`, and `acknowledged`. Telegram API acceptance is not proof Dima has read the alert; only an explicit acknowledgement in the app means acknowledged.
- If Telegram secrets are absent, do not claim that a notification was sent. Keep the alert in the in-app inbox and show that external delivery is not configured.
- The SOS feature is not a substitute for local emergency services.

## Data separation

New D1 tables are defined in `worker/migrations/0002_private_companion.sql`:
- `companion_users`, `companion_sessions`
- `companion_messages`
- `companion_sos_alerts`

No foreign key or query path connects these tables to `tora_memories`. Chat content must not be used as Tora context.

## Required configuration before live use

Cloudflare Worker secrets (set out-of-band; never commit values):
- `CHAT_SETUP_TOKEN_DIMA`\n- `CHAT_SETUP_TOKEN_VLADA`
- `TELEGRAM_BOT_TOKEN`
- `DIMA_TELEGRAM_CHAT_ID`

A Telegram bot must be created and Dima must initiate it once to obtain a chat ID. Give each person only their own setup token. Share `CHAT_SETUP_TOKEN_VLADA` with Vlada only if she independently agrees to activate the private channel. Never paste secrets into this conversation or GitHub.

## Acceptance checks

1. Unauthenticated requests cannot read/send messages, create SOS alerts, or acknowledge alerts.
2. Dima and Vlada can authenticate independently; a session cannot change its profile.
3. Expired/revoked sessions fail.
4. Message history is shared only between the two authenticated profiles; XSS payloads display literally.
5. Tora AI and memory endpoints never receive private-chat or SOS data.
6. SOS is persisted before notification, retries safely, and never reports delivery without Telegram confirmation.
7. Mobile layout remains usable at 360px width and with keyboard open.
8. Tests cover authentication, authorization, input limits, isolation, retries, and acknowledgement.

## Checkpoint

- Created isolated feature branch from current Pages branch. No merge, Pages deployment, Worker deployment, or change to the Pages branch has been performed.
- Migration and design contract are being staged first.
- Live configuration and delivery cannot be verified until Cloudflare secrets and a Telegram bot/chat target are configured.
