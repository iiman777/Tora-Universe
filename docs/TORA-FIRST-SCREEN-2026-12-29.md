# Tora-first landing page — 2026-12-29

- Branch: `feature/tora-chat-first-landing`
- Base: `feature/tora-universe-night-one`
- The landing page order now puts Tora's interactive chat first, the separate private Dima↔Vlada channel directly below it, and the welcome/game entry after both chats.
- The worlds, story, profile, RPG systems, saved progress, and game entry remain in the document and are not deleted or reset.
- The change is structural only: it reorders existing semantic sections instead of using CSS visual order, so keyboard and screen-reader reading order follows the visible order.
- Added a contract test to protect the intended first-screen sequence.
- Pending PR CI and Pages deployment; no device-level visual test claimed.
