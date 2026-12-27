# Pillar: levels, missions and set pieces

Owner: the levels agent, on branch `pillar/levels` (worktree `games/kai-pillar-levels`, from `build/features`).
Lane: the three areas' layouts, routes, pacing and flow; mission and objective design; how the player is guided (objective line, guide arrow, radio lines); seals, secrets and daredevil spot placement; the car chase and the train top; set pieces; checkpoints; and making each area finishable from start to end.
Not my lane: enemy AI and bosses (the enemies agent), combat feel (the combat agent).

## 1. What I tested (14 Dec 2026)

- **Pictures from the play camera** of the chase at 3, 28, 58, 98 and 140 m (`pics/levels-before-chase-*.png`).
- **Pictures of the guide** before and after, from the play camera, using the main game folder for "before" and this worktree for "after": Area 1's relay (`pics/levels-guide-a1-relay-*.png`), Area 1's Bruiser step (`-a1-bruiser-*`), Area 3's start (`-a3-start-*`). The train at 6 s (`pics/levels-train-6s.png`).
- **Baseline checks before any change** (headless, silent, run against this worktree): f21 16 pass, f22 21 pass, f29 30 pass, then the full run (section 5).
- **How the checks were run:** the checks have `kai-stunts/` written into them. I ran them from a copy in my scratch folder with the address changed to `kai-pillar-levels/`. Nothing in `tools/checks` was changed for that.

## 2. Findings

**The chase (the user: "just looks like a straight street")**
- It is one straight street, 150 m long, 10 m wide and flat from end to end. The obstacles change every 25 m, but the street around them never does. From the play camera the pictures at 28 m and 98 m look like the same place (`pics/levels-before-chase-28.png`, `-98.png`).
- The scooter, the rolling barrels and the new wall looks (build step 30) added things to dodge, but not places. Nothing turns, narrows, widens or climbs.
- The car always drives down the exact middle (x = 0), so it never swerves, skids or leaves the ground.
- What works and stays: the car's pace rule (keeps pace when you flee, catches you when you stop), the checkpoints, the lorry finish with its set shot, the warnings before each moving thing.

**Guiding the player (the arrow and the gold cone)**
- Area 1, "SMASH THE RELAY ON THE ROOFS": the goal is the relay itself, 10 m up on the tenement roofs. From the yard the arrow points straight at it, through walls. The real way is a long loop: west along the yard, up onto the 6.4 m roofs, west, north and up twice.
- Area 1, "BEAT THE IRON VEST BRUISER": the goal is empty, so the arrow and cone vanish. At that moment Kai stands on a roof 10 m up, the Bruiser waits in the yard, and the only way down is the ladder that just dropped. Nothing points at it.
- Area 3, "SMASH THE GENERATORS" and the steps after it: the goal is the generator (or the terrace, or the lift) in a straight line, up to 12 m above the street. The level data already holds waypoints for the tenement, the launch, the shaft, the west branch and the hotel, but nothing uses them.
- Area 2 already does this well: its guide steps through doors and rooms (the kitchen door, the cold store, the hall door, the tower, the crane).

**Missions**
- Most objectives are "beat N thugs": 5 of 8 in Area 1, 6 of 10 in Area 2, 1 of 5 plus the generators in Area 3. The variety comes from the bosses and set pieces, not from the mission verbs.
- Every area can be finished: the old flow checks and the keys-only fight bot (f29) all pass at the start of this work.


## 3. The 10x plan, ranked

Ranked by how much it changes what a player feels, for the work it costs. Items 1 and 2 are built (section 4).

1. **The chase stops being a straight street** (built). It jogs, narrows into an alley, climbs a bridge and opens into a square, and the car follows, skids and jumps. This was the user's own complaint.
2. **The guide follows the route** (built for the three worst cases). The arrow and the gold cone lead along the roofs and ladders instead of pointing through walls, and never go blank while there is somewhere to go.
3. **Give each mission a verb that isn't "beat N".** One per area, using systems that already exist:
   - Area 1, the market: "SAVE AUNTIE FONG'S STALL": the trio smash her stall unless Kai stops them first (breakables, plus a stall health bar).
   - Area 2, the loading bay: "STOP THE VAN": the van starts to roll out after 40 s, and smashing its tyres or beating the driver stops it (a mover, plan 18).
   - Area 3, the gauntlet: "BEAT THE LIGHTS": the generators restart after 60 s, so the gauntlet is a timed run across the roofs.
4. **A set piece every two minutes, and one big one per area.** Measure the time between memorable moments in each area with a keys-only run. Fill the longest gap first: Area 1's walk from the yard to the roofs, and Area 3's walk from generator one to the terrace.
5. **Checkpoint spacing.** Measure the time between checkpoints on a real run. No stretch should cost more than 90 s to replay after a knockout.
6. **The chase, next steps:**
   - a fork (the alley, or a short cut over the bridge's railing), so a second run can go another way
   - the car's jump in slow motion with the moments tool
   - a named driver with one taunt (plan 01 owns the words)
7. **The train, next steps:**
   - a moment where the second train runs alongside long enough to jump across and back
   - a low bridge sequence of three gantries in a row
   - The ride itself works and its checks pass. It is the second-best set piece after the lorry finish.
8. **Area openings.** A 3 s camera tour at each area's start, showing the goal (the relay, the freight lift, the crane), the way the title card already tours.
9. **Seals and daredevil spots.** List each area's empty stretches (the old map audit found 40 to 60 m with nothing in them). Put the next seals or spots there, keeping the skip check (00-shared-rules, section 4).
10. **Area 3's later steps** (the terrace, the lift and Leung) still point in a straight line. They need the same breadcrumbs once the way from generator two back up to the terrace is confirmed on a run (it isn't in the trail data).

## 4. What I built

### 4.1 The chase gets a shape (commit `ba97e80`)
- **70 m of new middle after 115 m.** Everything that stood from 115 m on moves 70 m further down (`CHASE.shift`). The run is now 220 m and takes about 53 s for a clean runner (par 60 s, was 45 s).
  - **115-121 m, the jog east:** the street steps 6 m east round three low planter walls.
  - **121-150 m, the alley:** 5 m wide, with washing lines overhead, air-conditioners and drain pipes on one wall and lanterns on the other. It holds a crate row to vault, a fallen pipe to slide under, and a hump-backed bridge (four 0.25 m steps up and four down).
  - **150-158 m, the jog back west** into **the fruit market square (158-185 m)**, 16.5 m wide. It has two staggered rows of fruit stalls (solid, so Kai weaves), fruit crates between them, and lanterns on both sides.
  - **A handcart** is shoved across the square from the west after a crash and "A HANDCART! JUMP IT OR GO RIGHT!". It meets a runner in the middle; the east side is free.
- **The car follows the street.** It drives the street's middle line, swings its tail round both jogs (with tyre dust), scrapes sparks off the alley walls, leaves the ground over the bridge (1.25 m up, nose up then down) and lands with a thump. It ploughs through the alley's crate row and the middle fruit stall.
- **Callouts** as each part starts: "HARD RIGHT, INTO THE ALLEY!", "OVER THE BRIDGE!", "THE MARKET SQUARE! WEAVE THROUGH THE STALLS!".
- **A fourth checkpoint,** "THE SQUARE", at the square's mouth.
- **Coins** lead the line through the alley, over the bridge and through the square's gaps.
- **The camera rule holds.** Wherever a wall would stand south of open street (the inside of each jog, the square's narrow end), it is a low planter wall, 1.1 m. The jogs and the alley use a steeper camera (38°). A check proves the camera sees Kai from every open spot.
- **Size:** about 26,000 vertices for the whole scene; 60 fps in the square with the car smashing stalls.
- Files: `src/world/districts/chase.js`, `src/game/chase-runtime.js`.
- Pictures: `pics/levels-after-chase-jog.png`, `-alley.png`, `-bridge.png`, `-bridge-car.png` (the car on top of the bridge), `-square.png`, `-square-cart.png`, `-square-end.png`. Compare with `pics/levels-before-chase-*.png`.

### 4.3 Chase fixes after a review (commit `0f91fa3`)
- **Checkpoint 4 moved to 158 m.** At 152 m, a restart left the car hanging over the bridge for its 1 s head start.
- **No way out over the square's south planters.** They are 1.1 m tall and the jump peaks at 1.35 m. Their parts outside the square's walls now have tall invisible caps, and the fronts after them reach the floor's edge. A check jumps onto each one and pushes south and outward.
- **The washing lines keep their cloths by the walls.** The middle stays clear, because a cloth across the alley crossed the camera's line to Kai's head. The camera check only tests colliders, and the cloths have none.
- **In the wide square the car steers at Kai,** at most 2.5 m/s sideways and up to 4.5 m off the middle. It used to drive the middle line and could "hit" him 7 m to the side.
- **The planter tops are rows of shrub clumps,** not one flat green slab.

### 4.2 The guide follows the route (commit `e64c110`)
- **`routeGoal()` in `src/game/guide.js`** takes a route from `trails.js` and finds the nearest stretch to Kai (a height difference counts double). The goal becomes the next point on it, and route points are spots Kai can stand on. The arrow and gold cone then lead along the way a player can really go.
- **Area 1, the relay:** follows the roof route from the yard (west, up to the 6.4 m roofs, west, north, up twice), then the relay.
- **Area 1, the Bruiser:** while Kai is on the roof (above 3 m), the goal is the top of the ladder that just dropped; once down, the Bruiser. Before this, the goal was empty and the arrow vanished.
- **Area 3, the generators:** follows the tenement, the boards and the scaffold up to generator one (or on to generator two).
- Area 2, the train and the chase were already fine and are unchanged.
- Pictures: `pics/levels-guide-*-before.png` and `-after.png`.
- Files: `src/game/guide.js`, `src/game/area-runtime.js` (`updateGuide` only), `src/game/rooftops-runtime.js` (`updateGuide` only). Nothing in the boss or enemy code was touched.

## 5. Checks

**New: `tools/checks/flevels` (24 checks).** `run.sh` runs them; the frame rate job runs alone, last.
- **The chase (`mkchase.mjs`):**
  - a clean run from the start reaches the Golden Dragon in 40 to 55 s, with the car never closer than 5 m
  - the camera sees Kai every 0.1 s from 105 m to the set shot, and from every open spot of the new middle (grid)
  - the car follows the street, jumps the bridge, smashes the crate row and a stall, and steers in the square
  - the callouts come in order
  - the handcart hits a runner who stays in its way
  - checkpoint 4 works with the car on the ground
  - there's no way out over the planters
  - running into a stall lets the car catch him
  - 60 fps in the square
- **The guide (`mkguide.mjs`):**
  - Area 1's relay route from the yard to the relay
  - the Bruiser step on the roof and in the yard
  - Area 3's way up to generator one

**Old check changed on purpose: f21 (`tools/checks/f21/mkchase.mjs`), because the street changed shape.**
- The robot's lanes follow the street's new middle line after 104 m: 6 m east in the alley. In the square it uses the gaps, 2.6 m east at the first row of stalls, then 5.8 m east round the handcart.
- It slides under the alley's pipe at 133 m.
- Everything after 115 m is 70 m further down: the lorry jump now starts at 212.1 m, not 142.1 m, and the finish test starts at 206 m, not 136 m.
- The clean run may take 70 s, not 50 s, because the street is 220 m long.
- Its checks and their pass rules are otherwise unchanged (16 checks).

**The baseline full run (before my changes) was not clean.** I edited the chase while it ran, which is where its 4 f21 fails came from. In it:
- f13 and f14 gave no results, because my scratch copy broke their import path. That's fixed in my copy only; nothing in `tools/checks` changed.
- f08 and f23 gave fewer results than usual, under load.
- The old sets were clean: Area 1 77, Area 2 105, Area 3 122, lab 74, and every other set passed.

**My first "final" full run tested the wrong folder** (a fault in how I copied the checks: the address wasn't changed), so it doesn't count. The real final run is below.

**Final full run (after all changes, commit `0f91fa3`), all pass:**
- **Old sets:** Area 1 77, Area 2 105, Area 3 122, lab 74.
- **Feature sets:** f00 56, f02 28, f03 34, f04 12, f05 10, f06 18, f07 18, f08 25, f09 29, f10 19, f11 10, f12 26, f13 41, f14 25, f15 80, f16 15, f17 17, f18 27, f19 26, f20 19, f21 16, f22 21, f23 34, f24 12, f25 20, f26 20, f27 16, f28 28, f29 30, f30 15.
- **New:** flevels 24.
- **f01** gave only 3 results inside the full run (load). Rerun alone: 8 pass, 0 fail. That includes the word test: the new lines use no film words.
- Every count matches or beats the last full run logged in CONTEXT.md.

## 6. What's left, and decisions for the user

**Left (in plan order, section 3):** items 3 to 10. Of those, item 3 (missions with other verbs) and item 4 (a set piece every two minutes) matter most for "better mission planning".

**Not checked by a check:**
- Whether the new chase feels better. Only a play by you can tell. The checks prove it can be finished cleanly, that the camera always sees Kai and that it holds 60 fps.
- The guide check proves the breadcrumbs are near a floor or a ledge, not that every step between them is walkable. It accepts any floor within 1.2 m to the side, from 1.6 m below to 2.5 m above. The routes themselves come from the old route checks, which did walk them.

**Decisions for you:**
1. **The chase is now 220 m (about 53 s clean, par 60 s).** Too long? The alley or the square could each be cut on its own.
2. **The handcart is meant to be dodged ("GO RIGHT"), not jumped.** Kai's jump carries too short to clear a cart crossing at speed, except with near-perfect timing. Keep it as a "go round" moment, or slow it and make it a jump?
3. **Item 3: which mission verbs?** Saving the stall, stopping the van, beating the lights. Say which you'd like, or other ideas, before I build them. They change the old mission flows and their checks.
4. **Area 3's later steps** (item 10) need a run by hand from generator two to the terrace. I couldn't confirm that way from the data.
