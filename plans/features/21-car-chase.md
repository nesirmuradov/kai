# 21 — The car chase (idea 19, "moving car")

**Size:** large. **Depends on:** plans 03 and 18. **Better with:** plans 02, 12, 13 and 15 (each has a fallback below).

**How I read your note:** a car hunts Kai down a street. He runs toward the camera with the car behind him. If you meant Kai chasing a car, say so: the same scene works with the roles swapped, and the ending below already puts him on the car.

## What it is
A short scene of its own between Area 1 and Area 2. After the Bruiser falls, a black car bursts out of the harbour gate lane and chases Kai down a market street to the Golden Dragon's door.

## Why a scene of its own
- A chase needs length. The scene is one straight street, 150 m long and 10 m wide. At 5 m/s that's 30 s of running.
- Nothing in the three checked areas changes.
- It opens at `?area=chase` for testing.

## The camera
The normal camera already looks north from the south. Kai runs **south, toward the camera**, and the car is behind him, in full view. So no new camera is needed: only a slightly lower one (pitch 30°, 9 m away) so the car reads.

## How it plays
- The car starts 9 m behind Kai. It matches his speed when he runs clean.
- **Each mistake lets it gain 2 m:** hitting a stall, missing a vault, running into a wall.
- **At 3 m it bumps him:** 15 damage and a shove forward. At 0 m it hits: 30 damage and he's thrown ahead; the car drops back to 9 m.
- **Clean running wins back 1 m every 4 s**, up to 9 m.
- The car smashes everything it touches (breakables, plan 03).

## The street, in order
1. **0–25 m:** open street, a few crates. Learn the rule.
2. **25–50 m:** stalls left and right in a zigzag. Weave.
3. **50–70 m:** low crates tagged `vault`. Running into them vaults them (the vault exists).
4. **70–90 m:** a row of low awning bars: slide under two of them.
5. **90–115 m:** a second car joins from a side street for 4 s and they try to pinch him. A 4 m wall run on the west side wall (plan 02) carries him over a blocked stretch. Without plan 02, a row of crates to vault does the same job.
6. **115–140 m:** an open stretch with a coin line. The car speeds up: the gap can't be held above 5 m here.
7. **140–150 m, the finish:** a canvas-topped lorry is parked across the street. Kai jumps onto its bonnet, bounces off the canvas (plan 12) and catches a flagpole (plan 13). The car hits the lorry. If plan 15 is in, a good press plays this in slow motion; without it, the jump is a normal one with the bounce. Without plans 12 and 13, he jumps onto the bonnet and over the cab.
   - From 130 m the camera swings round to the east side as a set shot. The lorry stands south of Kai, so the normal camera would lose him behind it.
- The scene ends with Kai dropping at the Golden Dragon's door. Area 2 starts.

## Rules and edge cases
- **Checkpoints at 0, 50 and 100 m.** A knockout restarts from the last one with full health.
- The car never hits him within 1 s of a checkpoint restart.
- Kai can't stop the car or fight it. Attacks on it do nothing but a "clang".
- If Kai stands still, the car reaches him in about 2 s. If he runs north past it (the wrong way), a wall of the second car blocks the street 15 m back.
- The sides of the street are closed: shop fronts, with no way out.
- No thugs on foot in this scene. A thrower (plan 09) may lean out of the second car in a later pass.
- Second wind (plan 08) doesn't apply to car hits.
- The car is a pushing, hurting mover (plan 18) driven by the gap rule, not by a fixed path.
- Because Kai runs toward the camera, obstacles must be visible early: nothing taller than 1.2 m, and the camera looks 3 m ahead of him (south).
- Left and right on the keys stay left and right on screen. Holding down (S) is "run"; the scene also runs him forward by itself at 80% speed if no key is held, so the player only steers. To be tested: auto-run on or off.

## Engine work
- `src/world/districts/chase.js` and `src/game/chase-runtime.js` (new).
- `main.js`: the scene in the area order (after Area 1's clear screen, before Area 2).
- `camera.js`: a look-ahead toward the south.
- One low-poly car (about 350 vertices) with headlights that light the street.

## Twist check
After the ending the car is seen to be towed on a rig, with a camera mounted on its bonnet.

## Done when
- A clean run finishes with the car never closer than 5 m.
- Three mistakes in a row cause a bump; a restart from each checkpoint works.
- The finish works with and without plan 15.
- It runs at 60 fps with the car breaking 10 things in a second.

## As built (12 Dec 2026, build step 5)
- `src/world/districts/chase.js` and `src/game/chase-runtime.js`; opens at `?area=chase`. Area 1's clear card now leads to it ("NEXT (THE CHASE)"); its own clear card leads to Area 2.
- **As planned:** one straight street, 10 m wide, Kai runs south toward the camera; the camera at 30°, 9 m, looking 3 m ahead (a new `aheadZ` zone option in `camera.js`); the car starts 9 m back, bumps at 3 m (15, shoved ahead), hits at 0 (30, thrown ahead, drops back to 9 m), smashes what it touches, never hits in the first second after a restart; checkpoints at 0, 50 and 100 m; attacks on the car clang; a wall follows behind the car so he can't run back past it; the second car pulls out of an east side street for about 4.6 s; the coin line on the last straight; the lorry at the end and the car crashing into it.
- **Changed:**
  - **How the car keeps pace:** it matches his forward speed while he runs clean (running, or mid-slide, vault, roll or jump) and drops back 1 m every 4 s; blocked, hit or standing, it closes in at 5 m/s. Comparing total speed made weaving count as a stumble. On the last straight it hurries until the gap is 5.3 m.
  - **The stalls cross the middle,** so the free side swaps every 7 m and he really weaves (with stalls on the edges only, the middle lane was free all the way).
  - **The lorry:** bonnet 0.9 m (a running jump up; 1.15 was too tight), canvas 0.95 m above it (1.85 from the street, so it can only be reached from the bonnet), and the canvas bounces him over. Plans 12, 13 and 15 aren't built yet, so this is the fallback finish: no flagpole, no slow motion.
  - **The set shot from 130 m** sits high by the east wall, behind him, looking past him at the lorry (from the east side itself the lorry's canvas got in the way).
  - **The pinch:** a crate row to vault across most of the street, with low crates under the west wall (tagged for a wall run) as the other way.
  - Auto-run at 80% with no key held is on (the plan said to test it); a test switch turns it off.
- **Size:** about 10,150 vertices, 60 fps.
