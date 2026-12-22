# Tora Universe — mobile chat and adventure UX checkpoint

Date: 2026-12-22  
Working branch: `assistant/mobile-chat-adventure-ux-20261222`  
Target publishing branch: `feature/tora-universe-night-one`

## Implemented

- Expanded the Tora conversation history on mobile; its height now follows the available viewport instead of remaining capped at 300px.
- Hardened message bubbles against long words, URLs, and long AI responses with constrained widths, safe wrapping, and predictable box sizing.
- Kept the composer usable on narrow iPhone/Android screens, with a compact single-column fallback on very narrow devices.
- Made the Moon Harbor story dialog taller on mobile, reduced the artwork's share of the viewport, kept its header visible while scrolling, and increased choice tap targets.
- Added safe-area and dynamic viewport handling to the full-screen RPG interface; constrained panels and card text to prevent horizontal overflow.
- Added a regression contract test and CI triggers for the production RPG stylesheet.

## Verification

- CSS brace-balance checks passed before writing the changes.
- A Node contract test was added for the chat, Moon Harbor dialog, and RPG responsive rules. Its CI result is pending.
- No live deployment was triggered from this isolated working branch.
- Real-device visual QA is still required on iPhone Safari and Android Chrome; CSS contract tests cannot prove the final rendered layout on either device.

## Files changed

- `index.html`
- `rpg-game.css`
- `tests/tora-pages-ai-wiring.test.mjs`
- `.github/workflows/tora-pages-integrity.yml`

## Next step

Review the draft PR, run the integrity workflow, then merge into `feature/tora-universe-night-one` to publish. Verify chat long replies, long URLs, keyboard-open composer, story choices, and RPG tabs on both mobile browsers.
