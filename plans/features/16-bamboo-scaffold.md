# 16 — Bamboo scaffolding that collapses behind you (idea 17)

**Size:** medium. **Depends on:** plan 15 for the camera; extends the planks that exist.

## What it is
A run along bamboo scaffolding on the face of a building. Each bay falls away just behind Kai.

## What exists
`plank()`: a plank shakes for 1.0 s after Kai steps on it, drops, and comes back after 4.5 s. Area 3 already has a 6 m chain of three falling boards.

## How it plays
- The scaffold is 24 m long, on a south-facing wall, three levels high. Kai runs it east to west on the middle level.
- **The trigger:** stepping on the first bay starts the collapse.
- **The collapse** moves along the scaffold at 4.2 m/s. Kai runs at 5.0, so he gains only 0.8 m each second: any stop and it catches him.
- **Three things in the way:** a low cross-bar (slide under), a missing bay of 2 m (jump), and a hanging bucket (it's a breakable, run through it or lose a step).
- **The end:** a jump onto the next roof as the last bay goes. If plan 15 is in, a good press here plays the "Bamboo run" finish in slow motion.
- **Falling:** he drops to a lower roof with mattresses (plan 12), walks back to the start by a ladder, and the scaffold has rebuilt. No health lost, about 15 s lost.

## Where
- **Area 3:** on the brick face west of the scaffold tower, as the showy way to the west side. The walk round stays.
- **Area 1 (smaller, 12 m):** on the south face of the long warehouse at the yard's north-east edge. It starts and ends inside the yard (up a short ladder, down onto a container). It must not give a way onto the warehouse roofs: those stand beside the locked harbour gate.

## New for the builder
`plank()` gets two options:
- `chain: id` and `order: n`: planks in a chain fall in order once the first is stepped on.
- `fuse`: the time between one plank and the next (bay length ÷ 4.2 m/s; 0.48 s for 2 m bays).
Without these options planks behave as today.

## Rules and edge cases
- The scaffold is never on the main path. It's a faster or richer way round.
- Bays never drop while Kai stands still on the first bay before stepping forward: the chain starts when he passes its 1 m mark.
- A bay doesn't return while Kai is inside its space (today's rule). The whole chain returns together 6 s after the last bay falls, or at once on a checkpoint retry.
- Enemies never stand on the scaffold. A thug knocked onto it falls with the bays (and is rung out only if the ground below is a ring-out).
- The pieces that fall are for show: they don't hurt anyone.
- Camera: the scaffold is north of the path's open air, facing south, so nothing hides Kai. The wall behind it must be at least as long as the scaffold.
- The fall area below must be a safe floor, never a fall zone, so a miss isn't a restart.
- Budget: bamboo poles are thin boxes; cap the scaffold at 1,500 vertices.

## Engine work
- `dynamics.js`: chained planks.
- `builder.js`: the two options and a helper `W.scaffold(x0, x1, z, levels)` that lays out poles, bays and cross-bars.
- `audio.js`: bamboo clatter in three pitches.

## Twist check
After the ending the fallen bamboo is seen to be foam tubes. A crew member carries a bundle.

## Done when
- Running without stopping reaches the end with the collapse about 2 m behind.
- Stopping for 1 s gets Kai caught; he lands on the mattress roof unhurt and can retry.
- The old three-board chain in Area 3 still passes its checks.

## As built (13 Dec 2026, build step 13)
- **Code:** `plank()` takes `chain` and `order` (and `fuse`, kept for the record); chained planks wait for their chain. `dynamics.js` starts a chain when Kai, on its first bay, passes 1 m along it; the collapse then moves at 4.2 m/s and each bay shakes 0.15 s and drops when it arrives; a bucket on a bay goes with it; the whole chain comes back together 6 s after the last bay falls (never while Kai is inside a bay), or at once on a retry (respawn). `builder.js` `W.scaffold(xStart, xEnd, zWall, y, opts)` lays out 2 m chained bays, a low cross-bar (slide under: it sits 1.15 m up, the slide is 0.95 m tall), missing bays and buckets, with poles and rails for three levels (the outer two for show). Breakables are never placed on planks now (they'd hang in the air once a plank falls). A bamboo clatter in three pitches.
- **Numbers (rule 7):** the plan's 4.2 m/s is right. 4.6 was tried, but a slide under the bar covers about 1.5 m less than running, and the collapse caught a clean run. With 4.2: a clean run in the lab ends with the collapse about 3 m behind, and it comes within 1.3 m just after the slide. Stopping 1 s anywhere gets him caught. The bar sits in the fifth bay, so he has a lead before the slide.
- **Lab** (on a new wall at N -53): a 24 m scaffold at 3 m, east to west, the bar in bay 4, a missing bay (7), a bucket (9), mattresses under it, a start platform with a ladder, an end block 1.8 m on.
- **Area 3:** a 26 m run on the central block's south face (N 29) at 6.8 m, from the scaffold roof (E6) west, the bar in bay 4, a missing bay (7), a bucket (10), and a corner bay at the end that turns south to the hotel roof's edge (a 0.2 m step up; it falls about a second after the last bay, because the turn takes time). Backing walls fill the face where the central block doesn't reach. A low annexe roof (3 m) under it, with three crash mattresses, catches a fall (a safe floor, not a fall zone), and a ladder up E6's west face takes Kai back to the start. It is never the main path: the walk round to the west side stays.
- **Not built:** the Area 1 scaffold (the wharf store's south face is plan 02's wall-run wall all along, and a scaffold in front of it would block that run); the "Bamboo run" slow-motion finish (plan 15's moments).
- **Checked (headless, silent):** `tools/checks/f16` 15 pass: the lab rig's parts; nothing falls before the 1 m mark; a clean run reaching the end 1.5 to 3.5 m ahead; the bucket breaking; the chain coming back after 6 s; stopping 1 s gets him caught, landing unhurt; a retry bringing it back at once; a bay not coming back with him inside it; a thug falling with the bays; under 1,500 vertices; in Area 3 the 26 m layout, a clean run onto the hotel roof with the camera seeing him on every frame, a stop landing him on the annexe roof unhurt with no restart, and the ladder back up. The old three-board chain in Area 3 passes its old checks.
