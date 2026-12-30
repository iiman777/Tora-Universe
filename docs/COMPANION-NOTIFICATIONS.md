# Private companion chat: notifications and read receipts

## Checkpoint — 2026-12-30

Base branch: `feature/tora-universe-night-one`
Implementation branch: `feature/companion-notifications-read-receipts`

### Existing behavior discovered
- Private Dima ↔ Vlada messages are stored separately in D1 table `companion_messages`.
- The table already has nullable `read_at`.
- The browser client polls `GET /companion/messages` every 20 seconds.
- Previously, the GET endpoint marked every incoming message as read before the client rendered it.

### Changes in this checkpoint
- `GET /companion/messages` is now read-only and returns `readAt` as stored.
- Authenticated `POST /companion/messages/read` explicitly marks incoming messages as read.
- The client requests read marking only when the private chat section is visible in the foreground.
- Own messages display `Отправлено` or `Прочитано` next to the timestamp.
- The client keeps polling while the tab is backgrounded and can show native browser notifications for newly received messages after the user grants notification permission.
- Notification text intentionally does not expose message contents.

### Important limitation
This checkpoint uses the browser Notifications API while the site tab remains open (including a background tab). It does **not** yet deliver notifications after all site tabs are closed. True closed-site delivery requires Web Push subscriptions, a service worker, VAPID keys stored as Cloudflare Worker secrets, and a D1 subscription table. Do not describe this checkpoint as full Web Push.

### Verification still required
- Run Worker tests and syntax checks.
- Apply no database migration is needed for this checkpoint.
- Deploy Worker and Pages only after review.
- Test both profiles: Dima sends → Vlada receives notification; Vlada opens chat → Dima sees `Прочитано`.
- Test notification permission independently in each browser/device.

### Safety
- Do not expose message bodies in OS notifications.
- Do not merge this branch into `main` without review.
- Never pass private companion messages into Tora's AI or memory.
