# Build status: Phases 1–4 (plus parts of 5–7)

Legend: **Tested** = covered by automated tests. **Implemented** = works in the game, checked by hand and screenshots only. **Partial**. **Pending** = not in this build.

## What changed in Phase 4

- **Furniture system** replaces the fixed slots. You buy pieces and place, move, rotate or sell them in an edit mode with a live ghost preview, green/red tiles (with a cross pattern on invalid tiles), undo, and keyboard placement. The catalog has 24 pieces: 5 tables, 4 kitchen stations, 7 decor, 3 rugs and 5 wall pieces.
- **Second location: Forest Bakery.** It has its own look, menu (7 forest dishes plus 2 shared), furniture, two named staff (Moss and Hazel), guest accessories (mushroom caps, leaves), +25% bakery prices and more patient guests. You travel between cafés from the Map. The café you leave keeps earning in the background.
- **Quests:** 20 daily quests (3 drawn each day, resetting at 04:00 local time) and 20 long-term goals.
- **Content:** 16 recipes (was 8), 30 achievements (was 15), 6 named staff (was 4).
- **Balance pass:**
  - Click upgrades scale more steeply, so the balanced player's click share at 8 h dropped from 41% to 39%. The share at 2 h is now 31%.
  - The owner works faster and guests wait longer for food, to soften the solo start.
  - The prestige threshold now matches the new income curve.
- **Save format v3**, with automatic migration from v2 (slot upgrades become placed furniture).

## Tested

| Area | What | Tests |
|---|---|---|
| Clicker | click value, combos, crits, 25/s rate limit, auto-boops independent of frame rate | `clicker.test.ts` |
| Upgrades | exact `baseCost × growth^level` costs, unlock conditions, no charge when refused | `clicker.test.ts` |
| Numbers | K…Dc suffixes, scientific notation beyond, NaN/∞/negative sanitising | `clicker.test.ts` |
| Restaurant | full customer and order state machines; payments only for served orders; revenue = Σ paid orders; 30 simulated minutes at maximum crowd with invariant checks; no double-claimed orders; dismissal mid-task; walk-outs never pay | `restaurant.test.ts` |
| Furniture | zones, overlaps, reserved tiles (queue, entrance, pass), path blocking; 600 random placements keep every seat and station reachable; scaled costs; rotation moves the chairs; move, sell for 50%, and undo of all three back to the exact start; pieces in use can't move; the last table and drinks station can't be removed; sell refunds don't count as earnings (no prestige farming); decor raises measured satisfaction | `phase4.test.ts`, `restaurant.test.ts` |
| Locations | unlock needs stars and coins; travel swaps cafés; forest guests only order forest-menu dishes; background income is exactly 50% of the measured rate; background income is part of offline rewards; travelling back restores staff and rate; switching never pays for unfinished orders; named staff work at only one café; a save with two cafés round-trips | `phase4.test.ts` |
| Quests | 3 dailies on different metrics; reset at exactly 04:00 local; progress counts from when drawn; claim once; long-term quests absolute and claim once | `phase4.test.ts` |
| Shared state | identical results with or without view switching; one wallet | `integration.test.ts` |
| Offline | short gaps simulated, long gaps paid once, 8 h cap, 65%, negative time ignored | `integration.test.ts` |
| Save | mid-service round trip; IndexedDB; tamper detection → backup; garbage → fresh game; v1 → v3 and v2 → v3 migrations; field repair | `integration.test.ts`, `phase4.test.ts` |
| Achievements, events, prestige | granted once; golden capybara once; prestige needs confirmation and resets exactly the listed fields | `integration.test.ts` |
| End to end (real Chrome) | boot; boop; buy an upgrade; keyboard play; restaurant runs in the clicker view; switching doesn't pay; reload keeps progress; every nav control opens its panel; **buy and place a table with the toolbar, then undo with Ctrl+Z**; **claim a quest once**; **open and travel to the Forest Bakery from the map** | `tests/e2e/smoke.spec.ts` |

Totals: 45 Vitest tests and 9 Playwright tests, all passing.

## Implemented (checked in the browser)

- Both views, split view, procedural art for everything (now including 24 furniture pieces, 16 dish icons and the forest theme), animations, audio, accessibility options, tutorial (its last step now teaches furniture placement), welcome-back summary, export/import.
- Edit mode on touch: tap a tile to place, plus toolbar buttons for Rotate, Place here, Cancel, Undo and Done.

## Content vs full-release targets

| | Now | Target |
|---|---|---|
| Locations | 2 playable (Riverside Café, Forest Bakery), 6 listed | 8 |
| Recipes | 16 | 40 |
| Furniture | 24 | 50 |
| Click upgrades | 6 | 25 |
| Restaurant upgrades | 5 per café | 40 |
| Staff roles | 4 (chef, waiter, barista, manager) + owner | 7 |
| Staff variations | 6 named + 2 trainee types (16 names × 6 personalities) | 20 |
| Customer variations | 30 (5 furs × 6 accessories) | 20 ✓ |
| Achievements | 30 | 50 |
| Quests | 40 (20 daily, 20 long-term) | 40 ✓ |
| Events | 2 | 12 |
| Prestige upgrades | income bonus only | 20 |

## Partial

- **Furniture:** placement is grid-based with 2 rotations. There's no drag-and-drop (click/tap to place) and no wall-art collision with windows. Furniture can't be stored for later; you can only sell it.
- **Pathfinding:** A* with static obstacles and fallbacks, but characters can overlap each other.
- **Satisfaction:** no cleanliness factor yet (there's no cleaner role).
- **Golden Acorns:** earned but there's nothing to spend them on yet (acorn shop pending).
- **Scenes:** the map is a DOM panel, not a Phaser scene. There's no main-menu scene.

## Pending

- Collectible capybara album
- Locations 3–8 and per-location music
- 10 more events
- Cleaner, cashier and entertainer roles
- Acorn shop and prestige upgrades
- Pinch-zoom and pan for the restaurant on phones in portrait (the whole room is shown scaled down)

## Balancing results (`npm run sim`, full output in economy-simulation-output.txt)

Balanced profile, 8-hour run:

| Milestone | Target | Actual | Verdict |
|---|---|---|---|
| First upgrade | 1 min | 20 s | ok |
| First employee | 5 min | 2 min 40 s | ok |
| Automation (chef + waiter) | 10 min | 4 min 20 s | ok |
| Café expansion (3 tables) | 20 min | 5 min 20 s | too early |
| Three recipes | 45 min | 5 min 20 s | too early |
| Second location | 90 min | 1 h 0 min | ok |
| Advanced automation (manager) | 3 h | 1 h 18 min | ok |
| First prestige | 10 h | about 10 h by extrapolation (1.02B of the 1.3B needed at 8 h) | ok |

What the simulator caught this phase:
- **A dead end, now fixed.** After moving to the Forest Bakery, every profile stalled for the rest of the run: no staff could be hired (named staff work elsewhere, trainees needed café level 5), the owner alone lost 1,000+ guests, and Reputation fell to 0. Fixed with forest-only staff (Moss, Hazel) and trainees available from the start at new cafés.
- **The income plateau is gone.** Restaurant net income at 8 h is now about 520/s, up from about 150/s, because the second café adds capacity and earns in the background.

Still open:
- **Early-game furniture and recipes come too early** for the balanced and active players.
- **The idle player is slow early.** The first hire still takes about 1 h, because the owner alone can't keep up with one table's worth of guests.
- **Active and optimizer players reach prestige at about 6–7 h**, against a 10 h target.

## Known limitations

- **Performance:** only measured in headless software-rendered (SwiftShader) Chrome, at 20–45 FPS. Real-GPU FPS was not measured. The café now fits more characters (up to 8 tables = 16 seated, plus queue and staff, about 30), but the 50+ target is not stress-tested.
- **Clock cheating:** setting the system clock forward can earn offline rewards and skip to the next daily quests early. Detecting this needs a server.
- **Debug hook:** `window.__cce` exposes the simulation for tests; players could use it to cheat.
- **Icons:** emoji in the UI depend on the operating system.
