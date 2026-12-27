# Kai — feature plans (12 Dec 2026)

One plan per feature you picked, plus the wall run and the plot twist. 28 plans and one file of shared rules.

**Where these live:** `plans/features/` inside the game, on branch `build/features`. They were written outside the game folder first and moved in on 12 Dec, once you said the folder was free.

**What the plans are based on:** the code on branch `orch/stage-4-rooftops` (all three areas and the shared engine), read on 12 Dec. Nothing was built or played for these plans. They are designs on paper: unbuilt and untested.

## Read first
- `00-shared-rules.md`: the camera rule, the opt-in tags, the one key table, the banned words, the save file, who owns what. Every plan depends on it.

## The game's new order
Area 1 Backstreets → **car chase** (21) → Area 2 Harbour → **train top** (22) → Area 3 Rooftops → Leung in the **rain**, then **sunrise** (24) → **the reveal** (01) → credits → the **dojo** (28), wardrobe and film mode open.

## The plans, with the idea number you picked
**Story**
- `01-plot-twist.md` — it was a movie set (your idea)

**Moves and fighting**
- `02-wall-run.md` — wall run and wall-run kick (your idea)
- `06-props.md` — pick-up props (1)
- `07-launcher-air-juggle.md` — rising kick and air hits (9)
- `08-seal-moves.md` — seals unlock moves (50)
- `04-stronger-hits.md` — stronger hits (59)
- `05-slow-mo-finish.md` — slow-motion last hit, second camera (10)

**Enemies**
- `09-enemy-types.md` — five new kinds (32)
- `10-enemy-entrances.md` — arriving with style (33)
- `23-mini-bosses.md` — the Lion, the Head Chef, Hook (36)
- `11-banter-bubbles.md` — speech bubbles (39)

**Getting around**
- `12-bounce-things.md` — more things to bounce on (21)
- `13-poles-and-ropes.md` — poles and lantern ropes (14)
- `14-zip-lines.md` — washing lines and cables (15)
- `15-daredevil-spots.md` — marked set-piece stunts (12)
- `16-bamboo-scaffold.md` — collapsing bamboo scaffolding (17)
- `17-neon-sign-swing.md` — the sign that breaks loose (18)

**The world**
- `03-breakables.md` — breakables everywhere (40)
- `18-moving-parts.md` — tram, forklifts, belts, boats (45)
- `19-hazards.md` — steam, ice, sparks, fireworks (46)
- `20-toys.md` — vending machine with cans, gong, trolley and more (47)
- `24-rain-and-sunrise.md` — rain on the last fight, then sunrise (48)

**New scenes**
- `21-car-chase.md` — the car chase (19)
- `22-train-top.md` — on top of the train (16)

**Around the game**
- `25-coins-and-shop.md` — coins and the stall (52)
- `26-costumes.md` — outfits (30)
- `27-side-jobs.md` — six small jobs (42)
- `28-training-dojo.md` — practice and wave survival, after the ending (57)

## Do first (from the audit, not in the 28)
These fix the "small, empty, no guidance" problems and every plan assumes them:
1. A screen-edge arrow to the goal, and a short camera pan to it when a mission starts.
2. A trail of coins along each main path.
3. Area 1 starts at the west end with the first thugs in view.
4. 25 to 30 enemies per area in ones and twos, still never more than 3 at once.

## Build order — all 28, biggest and most gameplay-changing first (set 12 Dec)
You chose to build everything. The order below puts the long, game-changing work first and the extras last. It still respects what each plan needs.

**Step 0 — short groundwork (nothing else works without it)**
- The four audit fixes: pointer arrow, coin trail, new Area 1 start, more enemies.
- Save file version 2, and the coin pickup and counter (the first part of `25`).
- `01` part 1: every shown line moves into one strings file, with cover words and film words.
- The scripted-moment tool (the first part of `15`).

**Then, in this order**
1. `02` Wall run and kick — the new core move; level changes build on it.
2. `03` Breakables — six other plans feed on it.
3. `18` Moving parts — the chase, the train, hazards and the van need it.
4. `22` Train top — large.
5. `21` Car chase — large.
6. `06` Props — enemy types, mini-bosses and side jobs need it.
7. `09` Enemy types — large.
8. `19` Hazards — the mini-bosses use them.
9. `23` Mini-bosses — large.
10. `13` Poles and ropes.
11. `14` Zip lines.
12. `12` Bouncers.
13. `16` Bamboo scaffold.
14. `17` Neon sign swing.
15. `15` The 15 daredevil spots — large; spots 4 and 11 are plans 17 and 16.
16. `08` Seal moves, with `07` rising kick and air hits.
17. `10` Enemy entrances.
18. `24` Rain and sunrise.
19. `01` part 2: the reveal.
20. `20` Toys.
21. `05` Slow-motion finish.
22. `04` Stronger hits.
23. `11` Banter bubbles.
24. `27` Side jobs — large, but optional play.
25. `25` The shop (needs the menus).
26. `28` Dojo.
27. `26` Costumes.

**One safety rule for this order.** The reveal is step 19. Until it's built, keep film mode switched **on** by default, so the game shows today's film words. If the cover words went live without the reveal, the game would have a hidden twist and no ending for it. The moment step 19 lands, the default flips to off.

**Running two builders at once**
- These plans all change `player.js`: 02, 06, 07, 08, 09, 13, 14. Never run two of them at the same time.
- Pairs that clash least: 02 with 03; 18 with 06; 22 with 09; 21 with 19; 13 with 10; 15 with 08; 24 with 20. Most plans add a line or two to `builder.js` and `main.js`, so merge those two files with care.
- The two new scenes (21, 22) and the dojo (28) live in their own files, so they clash least.

## Start here (for the builder)
**The branch is `build/features`.** Build there. Leave `main` alone: the test site is built from it.

**What was made ready on 12 Dec**
- `build/features` starts from `orch/stage-4-rooftops`, which has all three areas and the shared engine.
- The ladder-climb fix (`61d4728`) was brought in.
- The unfinished stage 5 work (menus, HUD, music, save) was saved on `orch/stage-5-menus` and brought in. The title menu opens and all three areas load with no errors. It is unfinished: treat it as a starting point, and note that its titles and counters still use film words (plan 01).
- The old check scripts were copied out of git-ignored scratch folders into `tools/checks/`. Read `tools/checks/README.md`.
- These plans were moved into `plans/features/`.

**The user's note for you:** don't be limited by the map size. Feel free to expand. See section 12 of `00-shared-rules.md`.

**How to work through it**
1. Read `CONTEXT.md` (the hand-over file), then `00-shared-rules.md`, then this file.
2. Do step 0 of the build order, then the plans in order. One plan at a time.
3. For each plan: read it, build it, add its checks to `tools/checks/`, run the old checks, test silently (`&test` or `?mute`), write a log entry in `CONTEXT.md`, and commit.
4. Every number in a plan is a starting value. Tune it in the lab and write the final value back into the plan.
5. If a plan turns out to be wrong about the code, fix the plan and say so in the log. The plans were written from reading the code, not from building.
6. Don't put anything online unless the user asks.

**Open decisions have defaults in the plans.** Go ahead with them; the user can change them later: the cover title "MIDNIGHT FIST", a car that chases Kai, a dojo that unlocks at the ending, and film mode switching on after the ending.

## Rough size
Small = about half a day for one builder, medium = 1 to 1.5 days, large = 2 to 4. All 28 add up to about 44 builder-days by this guess. The guess could be well off in either direction.

## Decisions that are yours
1. **The title.** "Kai: Midnight Stunt" and the `stuntmaster` address give the twist away. The plan suggests "MIDNIGHT FIST" on the title screen until the ending.
2. **The car chase:** I read "moving car" as a car chasing Kai. Say if you meant Kai chasing a car.
3. **The train:** planned as a scene of its own between Areas 2 and 3, with the train standing still and the city moving past. That's what lets thugs fight on it.
4. **Scope:** settled on 12 Dec. All 28, in the order above.
5. **Film mode after the ending:** on by itself, or a menu choice.
6. **The dojo:** you wrote "57 (after we finish the game)". I planned it as something that unlocks after the player sees the ending. If you meant "build it after the game is done", the plan still holds; it just moves to the very end of the build order.

## What is not certain
- **Places are zones, not exact spots.** Each plan says where a thing goes by area and part of the map. The exact spot is picked at build time and must pass the skip check and the area's old route checks.
- **Clip names are search words.** Nobody has checked they exist on Mixamo. Every clip has a fallback made in code.
- **Every number is a starting value** to tune in the lab.
- **Vertex counts** for the areas weren't measured. Breakables, scenery and models have budgets, but each area needs measuring first.
