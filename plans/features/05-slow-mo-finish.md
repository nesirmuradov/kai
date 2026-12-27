# 05 — Slow-motion finish with a second camera (idea 10)

**Size:** small. **Depends on:** nothing. **Shares:** the camera-cut tool with plan 15.

## What it is
The last hit of each fight plays in slow motion from a different angle, then snaps back.

## How it plays
- **When:** the hit that knocks out the last living enemy of a mission group, or of any group of 3 or more.
- **What:** the normal hit-stop first (110 ms). Then time runs at 25% for 0.9 s of real time. The camera cuts to a side view, then cuts back.
- **Bosses:** 1.6 s, and the camera circles 30° during it. Leung's final blow keeps its own freeze, then uses this.
- Kai can't be hurt during it. Buttons pressed during it are remembered and play when time returns.
- **Not more than once every 20 s**, so it stays special.

## Choosing the second camera
Try these in order and take the first with a clear line to both Kai and the enemy:
1. Side-on from the east, 5 m away, 1.2 m high.
2. Side-on from the west, same.
3. Low from the south-east, 4 m away, 0.6 m high, looking up.
4. Fallback: stay on the normal camera and move in to 75% of the distance.
- "Clear line" means no collider between the camera and each fighter, and the camera itself is not inside a collider or below the floor.
- Cutaway groups that are hidden stay hidden.

## Rules and edge cases
- If the last enemy is knocked out by a ring-out, by water or by a hazard, there's no slow motion: just the pop-up.
- If Kai is in the air over a fall zone, use the fallback (no cut), so the player doesn't lose track of the landing.
- If a new group spawns in the same second, skip it.
- Music keeps normal speed. Hit sounds drop in pitch by a third.
- Moving platforms, planks and hazards also slow down, since game time itself slows. Check the crane and lift don't jump when time returns.
- A setting turns it off ("SLOW-MO: ON / OFF").

## Engine work
- `main.js`: a time scale applied to the game step, not to the picture.
- `camera.js`: a temporary shot (position, target, time) with the line test.
- The three runtimes: call it when a group's last enemy falls.

## Twist check
Slow motion fits a hero story. In film mode a small "REPLAY CAM B" label may show.

## Done when
- In the lab, the last enemy of a group triggers it; the middle ones don't.
- With a wall placed east and west of the fight, the low camera or the fallback is used.
- A ring-out finish skips it.
- Buttons pressed during it act right after.

## As built (13 Dec 2026, build step 21)
- **`src/game/slowmo.js`**, asked from `game.onKO`. The hit that knocks out the last living enemy of a mission group (or of any group of 3 or more) with a hit of Kai's: after the normal hit-stop the game runs at 25% for 0.9 s of real time (bosses 1.6 s, the camera circling 30 degrees round the pair), then snaps back. The time scale is applied to the game step, not the picture; music keeps its speed, hit sounds drop a third (`audio.pitch`). Kai can't be hurt during it; his presses act (slowly). Not more than once every 20 s.
- **The second camera:** side-on from the east (5 m, 1.2 m up), the west, then low from the south-east (4 m, 0.6 m up, looking up); the first whose spot is not inside a collider or over a drop and has a clear line to both fighters; else the normal camera moved in to 75%. Kai in the air over a drop: always that fallback. Cutaway groups keep their state. In film mode a small "REPLAY CAM B" shows.
- **Skipped:** a ring-out, the water, a hazard or anyone else's hit (the thug remembers who hit him last); during a scripted moment; when a new group arrives in view (within 15 m, not hidden for its entrance) in the same second. The next mission's group spawning far off, as Area 1 does on every mission, doesn't stop it. OPTIONS has SLOW-MO ON/OFF (saved).
- **Checked (headless, silent):** `tools/checks/f05` 10 pass (all in the lab): the last enemy of a group slows time and the middle ones don't; 25% for about 54 real steps from the east camera; walls east and west give the low camera or the fallback; a ring-out finish skips it; Kai unhurt and a press acting during it; not again within 20 s; a new group in view skips it, one far off doesn't; a boss gets about 96 steps and a 30 degree circle; SLOW-MO OFF; a moving platform slows down with it and doesn't jump when time returns.
