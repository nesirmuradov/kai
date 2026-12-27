# 22 — Riding on top of the train (idea 16)

**Size:** large. **Depends on:** plans 15, 18; plan 09 for its enemies.

## What it is
A scene of its own between Area 2 and Area 3. The freight lift brings Kai up to the elevated railway. He drops onto the roof of a passing train and fights along it as the city rushes by.

## The trick that makes it possible
Thugs can't ride moving platforms in this engine. So **the train stands still and the world moves.** The train roof is an ordinary floor. The buildings, signals and lamps slide past it. To the player it's a train at full speed. To the engine it's a normal level, so thugs walk and fight on it with no new work.

## The train
- 6 cars in a line running east–west. Each is 12 m long and 2.8 m wide, with 1.5 m gaps. About 80 m in all.
- Kai starts on the last car (west) and works east to the engine.
- The camera is the normal one, side-on, a little further back (10 m).
- Off either side is a ring-out for thugs and a fall for Kai (back to the last checkpoint, one knockdown counted).

## What comes at him
Things fixed to the world sweep along the train from east to west at 12 m/s, each with a warning:
- **Signal gantries:** a low bar over the roof. Slide under (the slide is 0.95 m high) or be knocked down (12 damage). A bell and a red light on the HUD's right edge 1.2 s before.
- **Tunnel mouths:** the same, but the screen then goes dark for 2 s with only the train's lamps.
- **The second train:** a carriage slides in on the north track and stops level with ours for 8 s. Only once it has stopped does a thrower climb out of its roof hatch. Before it pulls away he ducks back in (or he's been knocked out). Nobody ever stands on it while it moves, because thugs can't ride moving things.
- **Hanging signs:** jump over.

## The ride, in order (about 90 seconds)
1. **Car 1:** nothing but one gantry. Learn to slide.
2. **Car 2:** two Red Fists climb up from between the cars.
3. **Car 3:** gantry, sign, gantry. Then an acrobat.
4. **Car 4 (a flat wagon with crates):** a batter. His charge can take him off the end.
5. **Car 5:** the tunnel, with two thugs lit only by lamps.
6. **Car 6 (the engine):** a grabber. Then the train passes the construction tower: a marked jump onto the lift hut roof, which is Area 3's start.
- If plan 15 is in, the last jump is a daredevil moment with the train roaring past below.

## Rules and edge cases
- **Checkpoints** at cars 1, 3 and 5.
- **Never more than 2 enemies at once** here: the roof is narrow.
- Enemies warned of a gantry duck in time 70% of the time. The rest are knocked down by it, which is half the fun.
- Kai knocked down by a gantry is never pushed off the train: he falls flat on the roof.
- A gantry never arrives while Kai is in a car gap's jump, and never two within 1.5 s.
- Thugs knocked off either side are rung out (exists). Kai's wall-run kick and throws are strong here on purpose.
- Car gaps are 1.5 m: a plain jump. Falling into one is a fall.
- The moving scenery never collides with anything except through the listed hazards.
- The scenery loops: 8 building pieces recycled from east to west. Keep it under 6,000 vertices on screen.
- Wind: Kai's run toward the east (against the travel) is 4.5 m/s, toward the west 5.5 m/s. To be tested; drop it if it feels bad.
- **Camera rule:** all tall scenery passes on the north side of the train. The south side shows only low rails and far lights. Gantries hang from a north-side post on one arm, with no post on the south side.
- If plan 09's enemies aren't built yet, every enemy here is a Red Fist or a Suit.
- Props can be placed on the flat wagon. They don't slide.
- No breakable sits where a gantry sweeps, so the two systems don't fight.

## Engine work
- `src/world/districts/train.js` and `src/game/train-runtime.js` (new).
- `src/game/scroller.js` (new): moves a list of scenery pieces and hazard bars past a fixed level, with warnings.
- `main.js`: the scene in the order (after Area 2's lift, before Area 3). Opens at `?area=train`.
- `audio.js`: a wheel rhythm loop, a whoosh per gantry, a horn.
- Models: one carriage (reused 5 times), one engine, one gantry, 8 building pieces.

## Twist check
After the ending the train is seen sitting still in the studio with a big screen behind it. This is exactly how the scene is built, which is the joke.

## Done when
- A full ride from car 1 to the jump works in the lab at 60 fps.
- Sliding under every gantry costs no health; standing still under one costs 12 and never throws Kai off.
- A thug knocked off the side is rung out once.
- Restart from each checkpoint works and the scenery doesn't pop.

## As built (12 Dec 2026, build step 4)
- `src/world/districts/train.js` (the scene), `src/game/train-runtime.js` (the ride), `src/game/scroller.js` (moves the city and the hazards past). Opens at `?area=train`; Area 2's clear card now leads to it ("NEXT (THE TRAIN)"), and its own clear card leads to Area 3.
- **As planned:** six cars (12 m, 1.5 m gaps), car 4 a flat wagon 0.9 m down with step crates, the engine at the east; ring-outs off both sides, the back and the gaps; Kai falls back to cars 1, 3 or 5; camera 10 m back at 36°; at most 2 fighting; gantries (bar 1.1–1.5 m: slide under, or 12 damage flat on the roof, never thrown off), a hanging sign (jump it, or 8), the tunnel (2 s of dark), the second train (stops level for 8 s while a thug leaps across), eight looping building pieces on the north side only, wheel clacks, a horn.
- **Changed:**
  - **The ending:** the train brakes to a stop beside the tower (12 m/s to 0 at 3 m/s²) instead of passing it, so the jump to the lift hut is a fair 1.5 m hop from the engine's cab roof.
  - The engine's cab is 0.9 m tall (an easy hop) so the front of the train leads straight to the jump.
  - The fall zone sits 2.6 m below the roofs, so Kai can still catch a car end if he drops into a gap.
  - Hazards are timed by where Kai is (car by car), not by a clock. A hazard asked for while he's over a gap, or within 1.5 s of the last one, waits.
  - **Enemies:** plan 09's types aren't built yet, so the acrobat, batter and thrower are Red Fists and Suits, and the grabber is an Iron Vest. The thrower became a Red Fist who leaps across from the second train.
  - **Not done:** the wind (the plan said to drop it if it felt wrong; untested, so left out); props on the flat wagon (plan 06).
- **Size:** 35,981 vertices (mostly the building windows), 60 fps.
