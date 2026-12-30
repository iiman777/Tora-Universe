# Private companion chat: notifications and read receipts

## Checkpoint — 2026-12-30

Base branch: `feature/tora-universe-night-one`  
Implementation branch: `feature/companion-notifications-read-receipts`  
Merged PR #42: https://github.com/iiman777/Tora-Universe/pull/42
Merge commit: `bba7991829e3fe83867d1c29288a1c57e4c07db3`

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

### Operator setup completed

- Both VAPID values were generated locally and stored as Cloudflare Worker secrets on the correct Worker, explicitly targeted as `tora-universe-ai`.
- Secret names verified with `wrangler secret list --name tora-universe-ai`: `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` are present alongside the three existing private-chat secrets.
- Secret values are not stored in Git, documentation, or chat messages.
- The first attempted uploads targeted a different Worker because Wrangler resolved an unexpected default name; the correct Worker was then explicitly targeted. Both required VAPID secrets are confirmed on `tora-universe-ai`.

### Deployment completed

- D1 migration `0003_companion_push_subscriptions.sql` applied successfully to remote database `tora-universe-memory`.
- Cloudflare Worker deployment workflow #26 succeeded. Deployed Worker: `tora-universe-ai`; version ID: `c432fdd4-d8d6-4aa1-a50b-e5ca384d907a`.
- GitHub Pages deployment workflow #120 succeeded: https://iiman777.github.io/Tora-Universe/.
- Pages/AI integrity workflow #136 succeeded on the merge commit.
- Before merge, private companion checks #178 and persona/memory checks #115 passed; Worker dependency install and `wrangler deploy --dry-run` both passed.

### Device setup after deployment

- Sign into the private channel on each device.
- Press `Включить уведомления` once on each device and allow browser notifications.
- On iPhone/iPad, use iOS/iPadOS 16.4 or newer, add the site to the Home Screen, open it from that icon, then enable notifications from inside the installed web app.
- On supported Android browsers, enable notifications from the site while signed in.
- The control can remove that device's subscription again.

### Verification status

- All three PR checks passed on the final PR head. Two stale Pages assertions were corrected to match the current text-only Tora chat composer; no production feature was removed by that test correction.
- Remote D1 migration and both production deployments completed successfully as recorded above.
- Real browser/device push delivery has not yet been verified; this requires Dima and Vlada to enable notifications on their own devices and send a test message.

### Safety and privacy

- Notification payload contains only generic text, never message bodies.
- Subscription records are keyed by endpoint hash and attached to the authenticated profile.
- Push endpoint host validation prevents arbitrary HTTPS URLs from being used as outbound fetch targets.
- Private companion messages are never passed to Tora AI or memory.
