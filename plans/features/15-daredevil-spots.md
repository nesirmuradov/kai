# 15 — Daredevil spots (idea 12, "marked stunt spots")

**Size:** large. **Depends on:** shared rules. **Owns:** the scripted-moment tool that plans 01, 05, 16, 17, 21 and 22 use.

## What it is
Marked places where one well-timed press plays a big, hand-made stunt with its own camera angle.

**Name:** before the ending they're called DAREDEVIL SPOTS (the word "stunt" is banned until then). In film mode they're STUNTS.

## How it plays
- A spot has a run-up lane marked with yellow-and-black chevrons on the ground and a small spinning marker.
- Run into the lane at 4 m/s or more and press Jump inside the launch zone (a 1.2 m strip, about 0.25 s at a run).
- **Good press:** the camera cuts to the spot's own angle, time slows to 50% for the middle of it, Kai follows a set path, and lands in control. Pop-up "DAREDEVIL!", +20 coins the first time, +5 after.
- **Late or early press (within 0.6 m of the strip):** he still does it, but lands badly: a stumble, −10 health, no bonus.
- **No press:** nothing happens. He just runs through or stops at the edge. A spot is never the only way forward.
- Each spot shows a tick in the pause menu once done. 5 per area, 15 in all.

## The spots
**Area 1**
1. **Window crash:** from the raised market walkway, through a paper window into a market building's upper room, and out onto its awning.
2. **Truck slide:** slide under a lorry reversing out of the yard gate.
3. **Stall hop:** run across five market stall roofs as each collapses behind him.
4. **Lantern line:** the neon sign swing (plan 17).
5. **Container drop:** jump from the top container through a van's canvas roof.

**Area 2**
6. **Table run:** run along the long banquet table and dive through the kitchen hatch.
7. **Forklift vault:** up the forks of a rising forklift and over a rack.
8. **Hook ride:** catch the crane hook as it swings across the hall.
9. **Fish slide:** slide down the wet fish ramp and off the pier onto a boat.
10. **Rafter fall:** drop through three canvas sheets to the floor.

**Area 3**
11. **Bamboo run:** the collapsing scaffold (plan 16).
12. **Sign smash:** jump through the hotel's neon sign in a shower of glass.
13. **Board bridge:** kick a ladder down across a gap and run over it as it slides.
14. **Tank burst:** wall-run round the cedar water tank as it splits and floods the roof.
15. **Girder walk:** run along a girder as the small crane swings it from the scaffold roof to the brick tower. It's on the east branch, well below the final deck, and is not a way up to the boss.

## The tool (what every scripted moment shares)
**Build the tool early, in wave B with plan 05.** The reveal (plan 01) needs it. The 15 spots themselves come later, in wave D.
- A path made of points with times, a clip or pose per stretch, a camera shot (place, target, lens) with a clear-line test and a fallback to the normal camera, a time-scale curve, sounds, and things to break along the way.
- Kai can't be hurt during a moment and enemies near it wait.
- When it ends, Kai's speed and facing are set so that holding the same direction keeps him running.

## Rules and edge cases
- **Every spot's end point must be somewhere Kai could already reach at that stage** (skip check). No spot leads to the final deck: only the crane lift does, because the lift starts the rain and the duel.
- A spot can't start while an enemy is within 4 m, while Kai holds a mission item, or during a boss.
- If something blocks the path (a prop, a thug's body), the spot doesn't start and the marker turns red.
- Breakables used by a spot respawn when the area restarts, not before. Done once, a spot can be repeated only if its breakables are whole; otherwise it's a normal jump.
- The camera cut may never last under 0.6 s.
- All 15 can be skipped with the pause button's "SKIP" after the first time.

## Engine work
- `src/game/moments.js` (new): the tool.
- `builder.js`: `W.spot(id, lane, launchZone, script)`.
- One small script file per spot under `src/game/spots/`.
- `save.js`: `spots` done.

## Animations
Mostly existing clips (run, jump, flip, slide, roll, landing) placed along the path. New ones only where a fallback pose won't do: a dive ("dive roll", to confirm) for spots 1 and 6.

## Done when
- The tool plays a test moment in the lab with a good press, a bad press and no press.
- Each of the 15 has: a clear-line camera test, a written skip check, and a pass with all its breakables.
- Old area checks pass with all spots placed.

## As built (13 Dec 2026, build step 15)
- **The tool** (`src/game/moments.js`, from step 0) gained `onStart`, `tick` and `onEnd` hooks so a spot can move its own pieces. `src/game/spots.js` runs the spots: a spinning marker at each strip (red while it won't start), the rules (no enemy within 4 m, no boss fight, nothing left in its path such as a prop or a thug's body, and once done it repeats only while its breakables are whole), "DAREDEVIL!" with +20 coins the first time and +5 after (STUNT! in film mode), saved in `spots`, a "DAREDEVIL SPOTS n/5" row in the pause menu with a tick list, and SKIP in the pause menu while a spot already done is playing. Each area's spots are in `src/game/spots/defs.js` (their dressing is built inside the area's build, with chevrons on the run-up and the strip painted).
- **The 15 spots** (each with its own camera shot, slow motion in the middle, and its end point written as its skip check: somewhere Kai can already reach):
  - Area 1: (1) Window crash: off the tall container, in through a shack's paper window, out the far one onto its awning and down to the yard (the shack is a cutaway group). (2) Truck slide: under the delivery lorry as it reverses (plan 18's deferred lorry: a mover with its bed 1.0 m up, so a slide also fits under it outside the spot). (3) Stall hop: across five stall roofs that fall in a chain behind him (plan 16's chained planks, started by the moment); the stalls stand in the open east side of the yard just north of the market gate (E 28 to 40, N 30 to 32), clear of the main path to the harbor gate and of the wharf store's wall run. (4) Lantern line: a let-go from plan 17's shop sign in the middle 0.2 s of its window plays the flight in slow motion. (5) Container drop: off the tall container through a van's canvas roof.
  - Area 2: (6) Table run: along a banquet table through the dishes and a dive through the kitchen doorway (the table starts at E -1, clear of the main path north along E -3). (7) Forklift vault: onto the forks as they rise and over onto the rack. (8) Hook ride: off the rafter to a hook under the warehouse crane as it leaves (it waits for the crane), across the hall and a swing onto the rescue deck. (9) Fish slide: down a fish ramp off the crane base and off the pier onto plan 13's moored boat. (10) Rafter fall: off rafter R1 through three canvas sheets.
  - Area 3: (11) Bamboo run: the leap off plan 16's scaffold onto the hotel roof in slow motion. (12) Sign smash: off the cedar tank through the hotel's neon board in a shower of glass (it stays smashed until the area restarts). (13) Board bridge: kick a ladder down across the alley and run over it as it slides. (14) Tank burst: a wall run round the cedar tank as it splits, onto the bamboo run's last bays. (15) Girder walk: onto a girder on the scaffold roof as a small crane hoists and swings it to the escape lip (plan 18's deferred crane load; it reaches the escape lip at 12 m, the same level the wall-kick shaft leads to, never the summit).
- **The camera rule:** canvas sheets and the van's canvas fade while Kai is under or behind them (a spot's `fade` rule, like the cutaways); the girder crane's mast is a cutaway group; the chevrons on rafters R1 and R2 hide with the rafters' own cutaways; the fish ramp (no collider) is a cutaway group too, kept while the slide plays.
- **Vertex guide:** the spots added 2,705 vertices to Area 1 at first. Flat chevrons (top faces only, fewer of them), no hidden post tops and no faces hidden inside the shack and van walls brought it to about 2,000 (Area 1: about 36,700). The lab's guide line moved from 36,000 to 38,000 on purpose (the shared rules: frame rate is the real limit, and Area 1 still runs at 60 fps).
- **Not built:** the dive animation (the flip and roll clips stand in); the "mission item" rule (Kai never carries one in this build).
- **Checked (headless, silent):** `tools/checks/f15` 80 pass: for each of the 15, a good press plays it and ends at its skip-check point, its camera shot has a clear line, the bonus and the save, an early press plays it with a bad landing (-10), and no press does nothing; the lantern line's slow-motion let-go and a plain late one; the rules (an enemy near, a boss fight, a prop in the path, done and broken); the pause menu's list and SKIP; a skipped fish slide and girder walk end properly (the ramp's cutaway works again, the crane lowers the girder).
