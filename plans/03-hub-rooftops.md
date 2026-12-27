# Plan 03 — Hub 3: Neon Rooftops & Midnight Construction Tower

- **Worker:** Worker C
- **Owned Files:**
  - `src/world/districts/rooftops.js` *(new — exports `DISTRICT` via `registerDistrict`)*
  - `src/ps1/tex-rooftops.js` *(new — adds 5–6 Hub 3 16-color CLUT textures: `scaffoldWood`, `billboard1`, `billboard2`, `craneSteel`, `waterTower`, `acDuct`)*
- **Do NOT Edit:** `src/world/level.js`, `src/world/builder.js`, `src/main.js`, `src/game/*`, `src/anim/*`.
- **Target Playtime:** 14–20 minutes (first playthrough + final boss + rooftop secrets).
- **Performance Budget:** `<= 40,000` static vertices, `<= 32` baked point lights, `<= 40 ms` light bake.

---

## 1. Visual Mood & Lighting

High-altitude pre-dawn Kowloon skyline transitioning from deep indigo rooftops up into blazing warm sodium construction floodlights at the Sky Crane Summit:
- **Sky & Fog (`mood`):** `fogColor: 0x1e2236`, `skyTop: 0x090c18`, `skyHorizon: 0x423850`, `skyGlow: 0x9c563a` (first hint of Hong Kong dawn on the horizon!).
- **Baked Lighting (`builder.setLighting`):**
  - `sky: [0.22, 0.24, 0.38]`
  - `ground: [0.09, 0.07, 0.11]`
  - `moon: [0.24, 0.26, 0.42]`
  - `lampBoost: 1.9`, `falloff: 1.45`
- **Light Pools:** Warm construction work-lamps (`[1.0, 0.72, 0.32]`), glowing rooftop shop billboards (vintage red/gold & teal/amber — grounded 1999 HK signage, NOT neon-cyberpunk!), and dramatic floodlight beams framing the Sky Crane Boss Arena.

---

## 2. New Hub 3 Textures (`src/ps1/tex-rooftops.js`)

Follow `textures.js` 16-color CLUT + 15-bit palette + `NearestFilter` (`64×64` or `128×64` for billboards):
1. `scaffoldWood`: Tied bamboo/timber construction planks with rope lashings.
2. `craneSteel`: Riveted yellow-ochre construction crane lattice steel.
3. `waterTower`: Weathered wooden tank slats with dark iron bands.
4. `acDuct`: Ribbed galvanized rooftop ventilation ducting.
5. `billboard1` & `billboard2`: Vintage 1999 Hong Kong rooftop signboards (crimson/gold hotel sign & teal/amber cinema sign — keep crisp 16-color pixel craft).

---

## 3. Map, missions and camera (locked 12 Dec 2026)

**The map to build is `plans/maps/03-rooftops/answer.md`.** It's the checked answer from the map brief, with the pictures `plans/maps/03-rooftops/map.png` and the side view `side.png`. It replaces the old map, missions and camera sections that used to be here. The check notes are in `plans/maps/CHECK.md`.

**Use from `answer.md`:**
- section 2 (shapes)
- section 3 (ladders)
- section 4 (the moving lift: path, speed and hold times)
- the points (start, checkpoints, thugs, bosses, seals, buns, generators, lift)
- the encounter rules under the points
- the routes, which are your test list

**Turning map numbers into game numbers:** `x = E`, `z = −N` and `y = H`. North on the map is −z in the game, and the camera looks towards −z. A box `E a..b, N c..d, H e..f` becomes `W.box(a, e, -d, b, f, -c, ...)`. Watch the z order: z runs from −(N to) up to −(N from).

**Kai's limits** are in `plans/maps/03-rooftops/brief.md` under "What Kai can do". Every route in `answer.md` was checked against them. Don't stretch a gap or a height beyond what the answer gives.

**Camera rule for this build:** the answer's camera section asks to "fade" any mesh between the camera and Kai. The engine can't do that, because the builder merges boxes into big meshes. Instead:
- Put every piece the camera section names into a **named cutaway group** (`{ group: '...' }`).
- Hide that group with a `W.zone(...)` or a cutaway test (see how `gateTop` works in `src/world/level.js`).
- Turn each "fade X when south of Kai" into a cutaway group for X, hidden while Kai is in the area just north of it.
- Never hide the surface Kai is standing on.

**Fixes on top of the answer:** none to the layout. The area climbs north as the camera needs. Keep all **8 checkpoints** from the answer, not 3: C1, C3 and C5 are the main saves, and the others are retry points. Falling below a roof sends Kai to the last checkpoint. Thugs knocked off ring-out edges are out.

**Needs engine work from Worker D first (plan 04):** the collapsing boards E2–E4 (shake for 1 s, return after 4.5 s), the vertical lift T3, ring-outs and falls, the generators, and the kick-down ladders L1 and L3. Build them with the Wave 0 builder helpers (`plank`, `platform`, `ringOut`, `shortcutLadder`, `pickup`, `checkpoint`) so they plug in.

**Test in the game:** the wall-kick shaft (+5.2 m, optional, because the west route goes round it), the bounce arc through airborne seal S1, the canvas bounce to the lone pillar W8 (seal 6), and the 1.5 m lift hand-offs at both stops.

---

## 4. Acceptance Criteria (Self-Check Before PR/Merge)

- Every route in `plans/maps/03-rooftops/answer.md` (main path, loops and all 8 seals) can be played start to finish in the real game, with screenshots from `tools/shot.mjs`.
- The camera never loses Kai behind a wall on any route. Take a screenshot at each spot named in the answer's camera section and in the fixes above.

1. `node --check src/world/districts/rooftops.js` and `src/ps1/tex-rooftops.js` pass cleanly.
2. `builder.stats.verts <= 40000` and `builder.stats.bakeMs <= 42`.
3. Every collapsing plank gap (`<= 2.2 m`), awning flip (`<= 3.4 m`), wall-kick chimney (`2.6 m`), and crane lift handoff is mathematically reachable with `config.js` physics.
4. All 4 ring-out drop zones cleanly catch knocked-off thugs without trapping Kai.
5. Returns `normalizeBuiltDistrict(DISTRICT, W, { thugs, boss, exitGate, ... })`.
