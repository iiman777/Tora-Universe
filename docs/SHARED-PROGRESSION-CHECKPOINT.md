# Tora-Universe — shared progression checkpoint

Date: 2026-12-21

## Scope

Branch: `feature/tora-shared-progression`  
Base: `feature/tora-universe-night-one`  
The work is limited to the RPG preview and shared story systems. PR #11 was squash-merged into the preview source branch `feature/tora-universe-night-one` (merge commit `f9cb9cee4d74ecfc60f6df3346f7cb14712e40b6`). The production `main` branch was not modified.

## Design decision

The landing-universe stories and the turn-based RPG are two presentation layers of one hero journey, not separate games. A small versioned localStorage service, `tora-shared-progression-v1`, is the authoritative source for hero XP, level and star currency.

- Existing `toraStars`, `tora-rpg-save-v1`, and legacy `tora-rpg-save` are migrated once. Old story and RPG balances are added together so neither balance is silently discarded. Historical main-story choices and explored locations also receive their one-time XP during migration; their reward IDs are seeded so replay cannot pay twice.
- Main-story choices award 5 XP and 1 star once per story/place/episode. First-time visits to a location award 5 XP once. Revisiting or replaying the same scene cannot farm XP.
- RPG puzzles award 10 XP plus their existing star rewards. Existing battle rewards award their existing XP and stars through the same service.
- RPG shop purchases and resting spend the shared star wallet. Both the main header and the RPG UI read the same balance.
- Location visits are shared in both directions. The RPG's sequential unlocks also gate the corresponding seven stops on the landing-world map; previously visited legacy locations are migrated as unlocked.
- Level thresholds remain 40 XP per current level. Level-ups increase max HP by 10 and max energy by 1, preserving the RPG's existing growth behavior.
- The main-page chronicle/profile now exposes the shared level, XP, star balance and RPG inventory/equipment counts, with a direct route into the RPG hero screen.
- RPG save schema remains v1. The RPG inventory, equipment, quest flags, memories, story history, and relationship stores are not reset or merged destructively.

## Reference design patterns

The progression takes inspiration from party-wide XP and story-paced leveling in *Sea of Stars*, where inactive party members remain viable and the game avoids forcing repetitive grinding. Its world exploration, puzzle rewards, and hub-based quest flow also support a single continuous journey. Sources: Nintendo Life review and Lords of Gaming developer Q&A (see PR description for links).

## Verification

- JavaScript syntax checked for `shared-progression.js` and `rpg-game.js`.
- Mock localStorage test exercised legacy-wallet migration, unique story reward, level-up stat growth, shared spending, and legacy-key migration.
- Direct RPG star/XP mutations were checked; rewards and spending now route through the shared service.
- Not yet verified in a real browser, iPhone Safari, or Android Chrome. The merge publishes the preview only; manual browser and mobile QA remain outstanding.

## Next steps

1. Run `node --test tests/shared-progression.test.mjs` in a checkout.
2. Run the existing RPG regression suite and browser smoke test.
3. Verify one story choice -> shared XP/stars -> RPG profile/shop; then one RPG reward/purchase -> updated landing profile/header.
4. Verify migration with a copy of an existing browser save before considering the preview ready.
5. Test iPhone Safari and Android Chrome before treating the preview as complete or promoting anything to production.
