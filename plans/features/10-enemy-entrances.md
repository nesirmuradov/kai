# 10 — Enemies arrive with style (idea 33)

**Size:** medium. **Depends on:** plan 03 for doors and crates that burst.

## What it is
Enemies stop simply appearing. They burst through doors, drop from roofs and pile out of a van.

## The six entrances
1. **Door burst:** a door panel flies off (a breakable) and one or two run out.
2. **Roof drop:** a shadow grows on the ground for 0.6 s, then he lands with dust and the landing clip.
3. **Van:** a van drives in along a set line, stops, the back doors swing open and up to 3 climb out, one every 0.5 s.
4. **Crate pop:** a crate lid flies up and he climbs out.
5. **Pole slide:** he slides down a pole or drainpipe.
6. **Run-in:** he runs in from off-screen with a shout bubble (plan 11).

## How it's set
Each enemy in a level's list gets an `entrance` field. With no field he stands and patrols as today, so nothing already built changes until someone adds the field.

## Rules and edge cases
- **Always in view:** the entrance point is within 5 m east or west of Kai's expected position and never to the south, so the player sees it.
- **A warning first:** a sound and a "!" for 0.6 s. The "!" pop-up already exists in Area 3.
- **Never on top of Kai:** if Kai stands within 2.5 m of the spot, the entrance waits (up to 3 s), then picks the group's spare spot. Every group lists one spare spot.
- Enemies can be hit during an entrance, but can't attack until it ends plus 0.5 s.
- An enemy knocked out during his entrance counts for the mission.
- The van is a moving platform that pushes (plan 18). Thugs inside it are not riding it: they're created at its back doors once it has stopped. Until plan 18's push is built, every van entrance falls back to a run-in. It never drives through a fight space while Kai is in its lane: it waits at its start. It can't be ridden to skip a gate, so its line never crosses a gate.
- Roof drops need at least 4 m of clear air above the spot, and floor that isn't a plank or platform.
- Entrances pause during slow motion (they run on game time).
- If the mission restarts from a checkpoint, entrances replay.

## Where
- **Area 1:** the plaza pair run in from the cinema doors (door burst); the market trio pop from crates and a stall; the yard sentries arrive by van; the Bruiser's helpers drop from containers.
- **Area 2:** dining pair kick over a table and stand up from behind it; the bay trio come by forklift lane and van; hall thugs slide down the rack poles.
- **Area 3:** roof drops and door bursts from stair huts; the gauntlet pair drop from the crane frame (roof drop). They can't come up on the crane lift: thugs don't ride platforms.

## Engine work
- `thug.js`: an `entering` state with the six scripts.
- The three runtimes: call the entrance when a group spawns (they already spawn group by group).
- `builder.js`: `W.entrance(kind, x, y, z, { yaw, spare })` to mark spots.
- The van mesh: one low-poly van, shared.

## Animations
Landing, run and climb-up clips exist. The crate pop uses the climb-up clip. Pole slide: fallback is a fixed hanging pose moved down.

## Twist check
A van full of thugs fits the cover story. In film mode the van has "ACTION UNIT" on its side.

## Done when
- Each of the six plays in the lab, with the warning, and the enemy fights afterwards.
- Standing on the entrance spot makes it wait or use the spare spot.
- A group restarted from a checkpoint enters again correctly.

## As built (13 Dec 2026, build step 18)
- **The system** (`src/game/entrances.js`): a thug def with an `entrance` (made with `W.entrance(kind, e, h, n, opts)` in the area's build) arrives by its script; with none he stands and patrols as before. The six scripts: door (a panel flies off, he runs out), drop (a shadow grows 0.6 s, he lands from 4.5 m with dust and the landing clip), van (drives in, stops, the back doors swing open, they climb out 0.5 s apart and go round its camera side to their spots), crate (the lid flies, he climbs out and hops down in front), pole (he slides down at 4 m/s), run (from the side). A seventh, close to the crate: table (he kicks a table over and stands up behind it), for Area 2's dining pair.
- **Rules:** an entrance starts only once Kai is within 12 m on about the same level (15 m where set), so it is seen; first a "!" and a sound for 0.6 s (Area 3 keeps its own warning). Kai on the spot: it waits up to 3 s, then the group's spare spot. Hidden (in the van, behind the door, in the crate) he can't be hit; in view a hit lands and ends his entrance; a knockout during it counts for the mission. He can't attack until 0.5 s after it ends. The van waits at its start while Kai is in its lane (after 3 s its thugs run in instead), pushes him along if he steps in front of it, stays parked as a solid block, and fades while Kai is just behind it (the camera rule). A checkpoint restart replays any entrance still under way (the door back on its hinges, the van back to its start). Entrances run on game time.
- **Placed:** Area 1: the plaza pair burst out of two cinema doors; the market trio pop from two crates and run in from behind the stalls; the yard sentries come by van along N 33.6 from the yard's east side; the Iron Vest's helpers drop in once Kai is down in the court. Area 2: the dining pair kick tables over; the bay trio run in (the forklift lane, the east wall) and pop from a cargo crate; the hall pair slide down the rack poles. Area 3: every roof group drops in after the area's own warning.
- **Not built as the plan wrote it:** a van in Area 2 (the loading bay is walled in, with no way in for a van) and door bursts in Area 3 (there are no stair huts on its roofs); those groups run in, pop from a crate, or drop instead. The "!" is the screen pop-up, not a bubble over the enemy; plan 11's shout bubble will replace it on run-ins.
- **Joining the fight:** at the end of his entrance he joins the normal way (approach, or patrol while 3 are already fighting), so the "never more than 3 at once" cap holds (found by step 0's Area 3 check, which saw 5).
- **Old checks changed on purpose:** plan 23's three Hook jobs now run with `&nohazards` (where a hazard is in its cycle depends on how long the page took to load; under a full run one landed just before the sweep). The old route and flow jobs run with `&noentrances`, as they already run with `&noextras&nohazards` (they test the map and the missions, and were written before entrances).
- **Checked (headless, silent):** `tools/checks/f10` 19 pass: each kind in the lab (hidden first, the warning, ends on its spot, then fights, never in the first 0.5 s); the van waiting in Kai's lane, driving in, parking, unloading 0.5 s apart, solid, fading; Kai on the spot (wait, then the spare); hidden can't be hit, a hit in view ends it; a restart replays it; every placed group in the three areas entering and ending properly (a knockout during one counting for the plaza); and where each was placed (never south of where he ends, drops with 4 m of clear air over a fixed floor, no van line across a gate).
