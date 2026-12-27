# 02 — Wall run and wall-run kick (your idea)

**Size:** medium. **Depends on:** shared rules. **Feeds:** plans 08, 15, 28.

## What it is
Kai runs sideways along a wall for a short stretch, like Prince of Persia. From the wall he can jump off, or kick off into an enemy.

## How it plays
- **Start:** jump toward a tagged wall while holding the direction along it. Kai sticks and runs. No extra key.
- **Needs:** speed along the wall of at least 3.5 m/s, and the held direction mostly along the wall (within about 45°).
- **The run:** 6.0 m/s along the wall for up to 1.1 s, so up to 6.6 m. He keeps the height he touched the wall at, then sinks 0.3 m by the end. The run never lifts him.
- **Space:** jump off the wall: 6.0 m/s up (a rise of 0.7 m) and 5.2 m/s away. That's weaker than today's wall kick (8.4 m/s up) on purpose, see "Height" below.
- **K:** wall-run kick. Kai launches off the wall, feet first, at the nearest enemy inside 4 m and a 60° cone ahead. With no enemy, he kicks straight ahead and out.
  - Heavy hit, 3 damage, knocks down, pushes the enemy back 4 m. Enemies pushed into breakables smash them (plan 03).
  - Never blocked by Suits. The Bruiser staggers but stays up. Bosses take the damage without the knockdown.
- **End of the wall or of the time:** he drops off with 0.1 s to still jump.
- **One wall run per time in the air.** After a wall run he must touch the ground before the next one, on any wall. Without this, two facing tagged walls would be an endless climb.
- It gives a gap of about 6 m along a wall. A plain jump clears 2 m.

## What must not change
- **Untagged walls:** nothing. All old routes hold.
- **Wall kick:** pushing into a wall and pressing jump works as today, also on tagged walls. The wall run starts only when the held direction is along the wall.
- **Ledge grab:** if a ledge is in reach and Kai is moving up and pushing into the wall, the grab wins.
- **Ladders:** a ladder on a tagged wall wins inside its own width.

## Where it goes
Tag only wall faces that point south (toward the camera). Kai then runs east or west across the screen with the wall behind him. East- and west-facing walls are allowed for runs of 4 m or less. Never north-facing.
- **Area 1:** the cinema front and the shop fronts on the north side of the street (their faces point south over the street); the south faces of the two warehouses on the yard's north edge, which fills the dead north-east of the yard; one south-facing shop wall in the market. Not the big back wall: its yard side faces north, so Kai would be hidden behind it.
- **Area 2:** the warehouse north wall over the stacked cargo; the cold-store wall over the wet floor (plan 19).
- **Area 3:** two brick faces between the tenement roofs, so a wall run replaces a long walk; one over the falling-board chain as the stylish way across.
- **Teaching spot:** the first tagged wall is in Area 1, 6–10 m from the start, over a 4 m stretch of crates, with a coin trail along the wall. Missing it costs nothing: he lands in the crates.
- **Height (for the skip check):** the run itself adds no height, but he can touch the wall at the top of a jump (1.35 m) and then jump off for 0.7 m more. So his feet can reach about 2.1 m above the floor he left, against 1.35 m today, and a ledge up to about 4.5 m can be grabbed, against 3.8 m today. Every tagged wall's skip check must use 6.6 m sideways and these heights.
- Today's wall kick still works after a jump-off, on any wall, exactly as it does now.
- Every tagged wall must end at a floor or a ledge, never at empty air above a fall, except in marked daredevil spots (plan 15).

## Rules and edge cases
- Hit during a wall run: Kai falls off and takes the hit.
- A wall shorter than 2 m can't be tagged.
- Wall run over water or a fall zone is allowed. Falling in is a normal fall.
- Moving walls (platforms) can't be tagged.
- Thugs never wall run.
- The wall-run kick needs the landing spot to have floor. If the target stands at an edge with a ring-out, the kick still goes and the ring-out rule applies.

## Engine work
- `builder.js`: a `wallrun` tag on a box face, stored with the face's direction and its two ends.
- `player.js`: a `wallRun` state; start test in the air states; exits to `air`, `airKick` or `hang`.
- `physics.js`: report which tagged face Kai is touching.
- `moves.js`: the wall-run kick as an attack with its own numbers.
- `fx.js`: dust puffs at each footfall on the wall.

## Animations
- Slot `wallRunL` and `wallRunR`. Rule `/wall\s*run/i` at the top of the list (a name with "run" would otherwise miss, and "Wall Flip" would go to `flip`). Mixamo search words to confirm: "wall run".
- **Fallback in code (build this first):** the run clip, with the body tilted 35° away from the wall and the inside hand reaching to the wall with the two-bone IK that already exists.
- The kick reuses the `airKick` clip. That clip is the drop kick, which lands Kai on his back, so the wall-run kick has the same get-up cost. If that feels too slow in the lab, use a flying kick with a standing landing instead (search words to confirm: "flying kick"; the name rule already sends it to `airKick`, so the old drop kick file would need renaming to keep both).

## Camera
No change. Because only south-facing walls are tagged, Kai is always in front of the wall.

## Done when (lab checks)
- A 6 m gap along a tagged wall is crossed; the same gap along an untagged wall is not.
- Between two facing tagged walls Kai can't gain height by wall runs: the second run doesn't start.
- Jump off, kick off, time-out and hit-during-run each end in the right state.
- The wall kick and the ledge grab on a tagged wall still work as before.
- The kick knocks a Red Fist down and through a breakable crate.
- All old area checks pass.

## As built (12 Dec 2026, build step 1)
- **Final numbers** (all in `config.js` `WALLRUN`): min speed along the wall 3.5 m/s; held direction within **50°** of the wall's line (45° made a plain diagonal key press miss by a hair); run 6.0 m/s for up to 1.1 s (6.6 m), 4 m on east/west faces; sink 0.3 m; jump off 6.0 up, 5.2 away, 3.0 along; 0.1 s grace jump after the run ends (with the wall-run numbers, not a full jump, so the skip-check heights hold); kick: 4 m, 30° either side, 7 m/s launch, 3 damage, knock-back 16 m/s.
- **Changed from the plan:**
  - A run only starts when Kai is at least **0.9 m above the floor** (the run keeps the touch height and sinks 0.3 m, so anything under a run must be lower than 0.6 m). Teaching crates and harbour cargo are 0.55 m.
  - **A "magnet":** in the air, a tagged wall within 0.5 m of his side pulls him onto it. Without it a diagonal jump from 1.5 m out ran out of air before reaching the wall, and the move was hard to find.
  - **One clip slot, `wallRun`** (rule `/wall\s*run/i` at the top of the list), not `wallRunL`/`wallRunR`. The stand-in is the run cycle with the body tilted 35° away from the wall; the hand-on-wall IK was left out.
  - The kick pops "FLYING KICK!" (the old wall kick keeps "WALL KICK!").
  - Thugs knocked back fast now look 0.7 m ahead for an edge instead of 0.35 s ahead (at 16 m/s that was 5.6 m, so they stopped dead). Walking and ring-outs are unchanged.
- **Tagged walls:** Area 1 the cinema front (teaching spot, 4 low crates and air coins), the east arcade, the wharf store on the yard's north edge; Area 2 the warehouse north wall W9 over low cargo; Area 3 the E8 and E9 brick walls at the back of the scaffold roof. Not yet: the market shop wall, Area 2's cold store (waits for plan 19), Area 3's falling-board chain (no wall stands beside it).
- **Skip check:** `tools/checks/f02/mkareas.mjs` lists every ledge within 9 m of a tagged face that a wall run brings into reach and a normal jump doesn't. It found none in any area.
