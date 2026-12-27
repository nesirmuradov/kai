# 00 — Shared rules (read before any feature plan)

Written 12 Dec 2026 from the code on branch `orch/stage-4-rooftops` (all three areas plus the shared engine). Every feature plan follows these rules. If a plan and this file disagree, this file wins.

## 1. What the engine already has (don't rebuild it)
- **Moves:** run 5.0 m/s, jump (peak 1.35 m, gaps up to 2 m), short hop, slide (7.4 m/s for 0.95 s), roll on hard landings, ledge grab (ledge 1.45–2.45 m above the feet), ladder, vault (boxes tagged `vault`), wall kick (jump within 0.16 s of touching a wall in the air: 8.4 m/s up, 5.2 m/s away), awning bounce (12 m/s, peak 2.9 m), guard and parry.
- **Fighting:** punch chain, kick, air drop kick, hit-stop (65 ms punch, 110 ms kick), one thug swings at a time, never more than 3 fighting at once.
- **Enemies:** Red Fist, Suit Enforcer, Iron Vest Bruiser, Twin Suits, Master Leung (3 phases).
- **World tools in the builder:** `box`, `ladder`, `zone` (camera), `plank` (shakes 1.0 s, drops, returns after 4.5 s), `platform` (moves stop to stop, or swings; carries Kai; a ledge hang rides with it), `water`, `fallZone`, `ringOut`, `shortcutGate`, `shortcutLadder`, `checkpoint`, `pickup`, cutaway groups.
- **Props:** stool and clay pot (`src/game/props.js`): punch next to one to pick it up, reach 1.45 m, heavy hit, breaks after 3 hits.
- **Other:** save file (`save.js`), missions, HUD with objective line and boss bar, music, a test lab at `?area=lab`.

## 2. Known gaps the plans must respect
- **Thugs don't ride moving platforms.** Any fight on something that moves needs the trick in plan 22 (the thing stands still, the world moves).
- **The camera can't fade walls.** It only hides named cutaway groups, switched by zones.
- **Breakables must be separate meshes.** The guide is 36,000 vertices per area; the real limit is 60 fps (section 12). Measure each area before and after.
- **The menus are half built and not saved** (stage 5 worktree: `menus.js` plus changes to `save.js`, `hud.js`, `main.js`). Plans 25, 26 and 28 must build on that work once it lands, not beside it.

## 3. The camera rule (for every new object)
The camera sits south of Kai, 8.4 m back, tilted 39° down, looking north. It shows about 10 m across.
- Nothing taller than 1.2 m may stand south of where Kai moves, unless it is in a named cutaway group with a zone.
- Anything Kai climbs, hangs from or runs along must face south, east or west. Never north.
- Any new camera angle (plans 05, 15, 21) needs a clear-line test and a fallback to the normal camera.

## 4. New moves are opt-in by tag
Every route in the three areas was checked by hand against Kai's old limits. A new move that works everywhere would open skips past locked gates. So:
- Wall run works only on faces tagged `wallrun`. Poles need `pole`, ropes `rope`, zip lines `zip`, bouncers `bounce` with their own speed.
- On untagged surfaces nothing changes. The old wall kick, ledge grab and vault behave exactly as today.
- **Skip check for every placed object:** from the object, work out the furthest and highest point Kai can now reach. It must not land past a gate that is still locked at that point in the missions. Then rerun the area's existing checks. They live in `tools/checks/` (see its README): Area 1, Area 2, Area 3 and the lab.
- **The main path never needs a move unlocked by seals** (plan 08) or anything bought in the shop (plan 25).

## 5. One key table
- **Move:** WASD or arrows. **Jump:** Space. **Punch:** J or F. **Kick:** K. **Slide:** L, Shift or C. **Guard:** U or E.
- **New, Use / Throw:** Q or I (both do the same). Talk, accept a job, enter the shop stall, throw the prop in hand.
- **Taken by the system, don't reuse:** H, M, P, R, V, Enter.
- **Move inputs that reuse keys (no new keys):**
  - Rising kick: J, J, then K (plan 07).
  - Spin kick: keep K held 0.4 s after a kick (plan 08).
  - Ground pound: slide key in the air (plan 08). Confirm first that the slide key does nothing in the air today.
  - Counter throw: J on a staggered thug after a parry (plan 08).
  - Wall run: jump at a tagged wall while holding along it. K = wall-run kick. Space = jump off (plan 02).
  - Pole, rope, zip line: grabbed automatically in the air. Space = let go with speed. Slide key = drop straight down.
- No move uses "up" or "down" as part of its input. In this camera those are walking directions.

## 6. Animation clips
- New Mixamo files go in `games/mocaps/`, then `node tools/sync-mocap.mjs` and `bash tools/bake-mocap.sh`. No raw FBX goes online.
- **The name rules in `src/anim/clip-names.js` will misfile new clips.** Known traps: "Uppercut" goes to `hitHeavy`; any name with "swing", "bat" (so "Combat") or "weapon" goes to `weaponSwing`; "Hanging" goes to `hang`; "Wall Flip" goes to `flip`; anything with "roll" goes to `roll`.
- So each plan lists the slot name and a new rule, and **new rules go at the top of the list**, above the general ones.
- Clip names in the plans are Mixamo search words, marked "to confirm". Nobody has checked they exist. Every clip has a fallback made in code, so no feature waits on a download.

## 7. Numbers
Every number in the plans is a starting value. Tune it in the lab (`?area=lab`) and write the final value back into the plan.

## 8. The plot-twist word rule
Until the ending, the game must look like a plain hero story (plan 01). No text shown to the player before the ending may contain: CUT, TAKE, ACTION, DIRECTOR, REEL, SLATE, PRINT, WRAP, SCENE, STUNT, SET, CREW, FILM, MOVIE, SHOOT. New features use the cover words in plan 01. The test matches whole words only (so "SUNSET" is fine) and scans every shown string with film mode off.

## 9. The save file
Add `version: 2`. New fields: `coins`, `moves` (unlocked), `shop` (bought), `costume`, `finished` (seen the ending), `filmMode`, `dojoBest`, `jobs` (done), `spots` (daredevil spots done), `wreck` (best wreckage % per area). An old save loads with these empty. Never wipe an old save.

## 10. Who owns what
- Plan 15 (daredevil spots) owns the scripted-moment tool. Plans 01, 05, 16, 17, 21 and 22 use it.
- Plan 18 (moving parts) owns everything built on `platform()`. Plans 20, 21, 22 and 23 borrow from it.
- Plan 03 (breakables) owns anything that breaks. Plans 04, 06, 19, 20, 21 and 23 feed it.
- Seals buy moves (plan 08). Coins buy shop items and clothes (plans 25, 26). The two never mix.
- Plan 01 owns every word the player reads.

## 11. Done means
Each plan ends with "Done when". On top of that, every feature must: keep 60 fps, add no console errors, pass the old checks, pass the word test in section 8, and add its own lab checks.

## 12. The maps may grow (the user's note, 12 Dec)
In the user's words: "dont get limited by the map size, feel free to expand."
- **The current bounds are not limits.** Area 1 is 80 × 71 m, Area 2 is 60 × 65 m and Area 3 is 70 × 73 m today. Add streets, rooms, roofs, floors or whole new sections wherever a feature needs room: a longer street for wall runs, a tram street, a bigger market, more roofs.
- **Grow with things to do, not with empty ground.** The audit found the maps thin: a third to half of each was unused, with stretches of 40 to 60 m with nothing in them. Every new 10 m of path should hold something to fight, break, grab or ride.
- **Prefer making the main path longer** over making the map wider.
- **What still holds when a map grows:**
  - The camera rule (section 3).
  - The areas still join up: Area 1's exit leads to the chase and on to Area 2's start; Area 2's lift leads to the train and on to Area 3's start.
  - The old routes and missions must still pass their checks. If a route is changed on purpose, change its check and say so in `CONTEXT.md`.
  - The far skyline sits outside the bounds. Move it out when the bounds move.
  - **Frame rate is the real limit.** 36,000 vertices per area is a guide for 60 fps, not a wall. Measure. If an area outgrows it, split the far parts into groups that are hidden by camera zone, or simplify what is far away.
- **Write the new size down:** update the area's numbers in `CONTEXT.md` and add a note in `plans/maps/<area>/` saying what was added and where.
