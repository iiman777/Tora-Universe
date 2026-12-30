# Private companion chat: notifications and read receipts

## Checkpoint — 2026-12-30

Base branch: `feature/tora-universe-night-one`  
Implementation branch: `feature/companion-notifications-read-receipts`  
Draft PR: https://github.com/iiman777/Tora-Universe/pull/42

### Implemented in this branch

- `GET /companion/messages` is read-only. Incoming messages are marked read only through authenticated `POST /companion/messages/read` after the private chat is visible in the foreground.
- Own messages display `Отправлено` or `Прочитано`.
- Browser client has a device-specific enable/disable control for Web Push.
- Added root-scoped `service-worker.js` for GitHub Pages project path `/Tora-Universe/`.
- Added authenticated push subscription registration/removal. A device is associated with the authenticated profile; the client cannot choose another profile.
- Added D1 migration `0003_companion_push_subscriptions.sql`.
- On new message, Worker sends a generic encrypted Web Push payload to all registered devices of the recipient. Message text is never included in push payload or OS notification.
- Push endpoints are restricted to HTTPS and known browser push-service host domains. Expired subscriptions (404/410) are removed.
- Push delivery failure does not roll back or fail the actual chat message.
- Private messages and push subscriptions remain separate from Tora memory and AI context.

### Web Push implementation

Worker uses pinned `@block65/webcrypto-web-push@2.0.0`, a WebCrypto implementation compatible with Cloudflare Workers. It implements RFC 8291 `aes128gcm` encryption and RFC 8292 VAPID authentication, including Apple push services.

References:
- https://github.com/block65/webcrypto-web-push
- https://www.rfc-editor.org/rfc/rfc8291
- https://www.rfc-editor.org/rfc/rfc8292

### Required operator setup before deployment

1. Generate a VAPID key pair locally (do not commit the private key):
   ```powershell
   npx --yes web-push generate-vapid-keys
   ```
2. From `worker/`, store both generated keys as Cloudflare secrets:
   ```powershell
   npx wrangler secret put VAPID_PUBLIC_KEY
   npx wrangler secret put VAPID_PRIVATE_KEY
   ```
   Paste the corresponding key when each command prompts. Neither key needs to be committed to Git; never paste the private key into chat.
3. Apply migration `worker/migrations/0003_companion_push_subscriptions.sql` to the production D1 database using Wrangler's remote D1 migration command.
4. Install dependencies (`npm install` from `worker/`) and deploy Worker, then publish the Pages branch only after review and tests.

### Device setup after deployment

- Sign into the private channel on each device.
- Press `Включить уведомления` once on each device and allow browser notifications.
- On iPhone/iPad, use iOS/iPadOS 16.4 or newer, add the site to the Home Screen, open it from that icon, then enable notifications from inside the installed web app.
- On supported Android browsers, enable notifications from the site while signed in.
- The control can remove that device's subscription again.

### Verification status

- Previous checkpoint: client and Worker syntax checks passed before Web Push was added.
- This Web Push update has not yet been run through a local dependency install, Worker tests, or real browser/device push delivery.
- No migration has been applied to production.
- No VAPID key pair or Cloudflare secret has been configured.
- No Worker or Pages deployment has been performed.
- Do not merge PR #42 until dependency bundling, D1 migration, Worker tests, and real-device delivery are verified.

### Safety and privacy

- Notification payload contains only generic text, never message bodies.
- Subscription records are keyed by endpoint hash and attached to the authenticated profile.
- Push endpoint host validation prevents arbitrary HTTPS URLs from being used as outbound fetch targets.
- Private companion messages are never passed to Tora AI or memory.
