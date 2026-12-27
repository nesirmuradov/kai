# First check of the 3 map answers (11 Dec, before "go")

Read in full: each `answer.md` and `map.png`, plus `side.png` for Area 3. Every route step was checked by hand against Kai's limits (`src/config.js`, `src/game/player.js`).

## Result: all 3 maps are usable

- **Routes:** every jump, ledge grab, awning bounce, ladder, lift hand-off and plank gap stays inside the limits.
  - Jumps rise at most 1.3 m, with gaps of 2 m or less.
  - Grabs rise 2.2–2.85 m, on south, east or west faces.
  - Bounces rise 2.0 m with gaps of 1 m or less.
  - Lift and crane gaps are 1.5 m.
- **Counts all match the brief:** 8 seals, the buns, about 10–11 thugs, never more than 3 at once, and fight spaces of at least 8 × 8 m. The boss spaces are 16 × 12 (A1), 16 × 12 (A2) and 20 × 14 (A3).
- **Fits the bounds.** Area 3 tops out at H 19.65.
- **Area 1** keeps the built street corner. It moves the Container Yard north of the back wall (N 27–60), fixing the overlap in the old plan.
- **Areas link up:** the A1 exit (E 3, north edge) leads to the A2 start (E 3), and the A2 lift (E 4.5) leads to the A3 start (E 4.5).

## Fix before building

1. **A1 camera: the yard sits right behind the 11 m back wall.** With the camera 6.5 m back and about 6.3 m up, Kai is hidden behind X23/X24 from N 27 to about N 34, which covers checkpoint C3, the yard entry and two sentries. The market gates M18–M20 (6 m, N 26–27) do the same for N 27–33.
   - **Fix:** put X23, X24 and M18–M20 in a cutaway group, hidden while Kai is at N 27–35.
2. **A1 camera: the slide nook (N 11–14) is behind the 5 m ice house M16,** which sits directly south of it.
   - **Fix:** make M16's roof and north wall a cutaway while Kai is in the nook, or lower M16 to 2.5 m.
3. **All 3 answers assume the game can fade any mesh between the camera and Kai.** It can't. The engine only hides named cutaway groups, triggered by zones.
   - **Fix:** turn each "fade" in the camera sections into a named cutaway group plus a zone. The A2 rooms already work that way. Building a real fade isn't worth it, because the builder merges boxes into big meshes.

## Test in the game once built

- **Chained wall kicks:** A1 seal 7 (+6 m), A2 seal 5 (+6.85 m) and A3 shaft (+5.2 m, optional, since the west route avoids it). On paper each kick gains about 1.4 m (8.4 m/s up, 5.2 m/s push across a 2.6 m shaft). It hasn't been tried yet.
- **The bounce arcs** to the airborne seals (A3 S1), and the A2 boat-canopy landing on the wheelhouse (2.8 m away, +2 m).
- **Vertex count** for A1, which adds a 25 × 26 × 12 m cinema and big yard blocks. The budget is 36k.

## Needs engine work first (Worker D, plan 04)

Moving crane and lift, collapsing planks, ring-outs and water, props, gates, and kick-down ladders. Today these exist only as builder data (Wave 0).
