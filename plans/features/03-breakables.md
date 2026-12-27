# 03 — Breakables everywhere (idea 40)

**Size:** medium. **Depends on:** shared rules. **Feeds:** plans 04, 06, 19, 20, 21, 23, 25.

## What it is
The streets are full of things that smash. Most drop nothing. Breaking them is the fun.

## How it plays
- **What breaks them:** any punch, kick, slide, roll, wall-run kick, a thrown or swung prop, a ground pound, a moving car or trolley, and any body (Kai or thug) knocked into them.
- **Hits to break:** small things 1 hit. Big things (tables, stalls, fish tanks, TV sets) 2 hits: the first hit dents them.
- **Running or sliding through small things breaks them** without slowing Kai. Big things block until broken.
- **What they drop:** 60% nothing, 30% one to three coins, 8% a tea cup (+10 health), 2% a bun. You asked for plenty even when nothing drops, so the count matters more than the loot.
- **Wreckage meter:** each area counts what's broken. The clear screen shows "WRECKAGE 74%". 100% is a challenge.
- They stay broken until the area is restarted.

## The list (30 kinds)
- **Street:** wooden crate, cardboard box pile, clay pot, plant pot, barrel, rubbish bags, bicycle (falls over, bell rings), paper lantern, signboard, phone-booth glass, bird cage (empty).
- **Market:** melon pile (melons roll), orange crate (oranges roll), bamboo steamer stack, bottle rack, noodle bowls on a table, fruit stall (collapses in two stages), fish tank (splash, fish flop), mahjong table (tiles scatter).
- **Indoors:** chair, table (snaps in two), vase, plate stack, TV set (pops with a flash), glass pane.
- **Roofs:** neon tube, bamboo pole bundle, washing on a line, satellite dish, water bucket.

## How many
- Target 100 to 120 per area. That's one every 2 to 3 m along the main path, with clusters in the dead zones the audit found: the east half of Area 1's street, the east and north of its yard, Area 2's west pier, and Area 3's west tenements and high bridge.
- **Budget:** 60 vertices each on average, so about 7,000 per area. Measure each area first: if it's already over 29,000, cut the count, don't cut the look.

## Rules and edge cases (these prevent real bugs)
- **Nothing on a checked route may break.** Crates and boxes that Kai climbs on, or that block a skip, stay solid. Today's bun crates (P8, Y7, D17 and so on) keep working as they do.
- **Breakables never block a door, gate or ladder** when whole or when broken.
- A breakable under a ledge must not change the ledge height Kai can reach: nothing breakable is taller than 1.2 m on a climbing route.
- Rolling pieces (melons, oranges) are for show. They don't trip anyone and vanish after 4 s.
- Debris is particles (`chips` in `fx.js` exists), 6 to 10 per break, no physics. A flat "broken" version is left on the ground for big things.
- Thugs knocked into a breakable take +1 damage. Kai takes none.
- Mission objects (the relay, the fuse box, the generators) are not breakables and keep their own code.
- At most 6 breaks are processed per frame. Extra ones wait a frame.

## Engine work
- `src/game/breakables.js` (new): one manager, a pool of meshes, hit tests against attacks and against moving bodies.
- `builder.js`: `W.breakable(kind, x, y, z, { yaw, drop })`. The old smashable crates keep their path.
- `fx.js`: chips in the kind's colours, splash for the fish tank, flash for the TV.
- `audio.js`: wood, clay, glass, metal and squelch sounds, with 3 pitch variants each.
- `save.js`: best wreckage % per area.

## Camera
None taller than 1.2 m south of a path (shared rules).

## Twist check
Easy-breaking furniture is clue 2. In film mode the clear screen calls the meter "PROPS BUDGET SPENT".

## Done when
- Each of the 30 kinds breaks from a punch, a slide and a thrown thug.
- An area with 120 breakables holds 60 fps with 10 breaking at once.
- The route checks pass with every breakable broken, and again with none broken.
- The wreckage % shows on the clear screen and saves.

## As built (12 Dec 2026, build step 2)
- `src/game/breakables.js`: the 30 kinds (each a few small boxes, about 70 vertices), the placement rules, and the system in play. `builder.js`: `W.breakable(kind, shape, x, y, z, { yaw, drop })` and `W.finalizeLate()`.
- **Placement is code, not a hand list:** clusters in the audit's dead zones first, then spots along each area's coin trail. Each spot is checked: a floor under all four corners, nothing in the way, clear of ladders, gates, checkpoints, seals, buns, the start and water, 1.1 m from other breakables; big things 1.6 m off the main path, small ones 0.55 m. The seed is fixed, so the same spots come up every load. Area 1 112, Area 2 106, Area 3 105.
- **Placed after the area's checkpoints and pickups exist,** then baked with `finalizeLate()` (the areas create those after `finalize()`, so the first version couldn't see them).
- **Changed from the plan:**
  - Area 3 has no big (blocking) things. Its roofs are narrow and its mix is roof things, all small.
  - A punch reaches 1 m above a breakable's top, so low things (a bucket, a plate stack) can be punched.
  - The film-mode name of the meter is "PROPS SPENT" (shorter than "PROPS BUDGET SPENT", to fit the card).
  - Clue 2 ("breaks a little too easily") is simply true: small things go in one hit.
- **Size:** Area 1 30,362 vertices (it was 24,850), Area 2 22,554, Area 3 19,643. 60 fps; 60 fps with 10 breaking at once.
