# Tora feedback fixes — 2026-12-29

## User feedback
- The holiday tree is visible, but the overall site theme did not look changed enough.
- When asked whether she now has internet access, Tora replied with a cat joke and incorrectly denied the capability.

## Changes on this branch
- Added a final, intentionally stronger glacier-blue / midnight winter theme layer affecting the page background, navigation, hero, sections, Tora chat, message bubbles, inputs, companion channel, and holiday banner.
- Preserved the existing DOM, game sections, RPG state, Tora memory, and private companion channel.
- Added explicit persona knowledge that Tora has a server-side public web-search capability, while clearly limiting it to public information and user-requested searches.
- Kept capability questions separate from actual search: asking whether search is available should be answered directly without making an unnecessary external request.
- Expanded explicit search intent to include the verb “поискать”.
- Added regression tests for capability acknowledgement, no unnecessary search, the “поискать” intent, and visible theme overrides.

## Safety and scope
- No secrets, tokens, D1 data, account data, or user messages were changed.
- No paid search or AI service was added.
- Changes are isolated to this feature branch; merge and deployment are not yet claimed.
