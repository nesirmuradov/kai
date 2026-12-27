# Plan 02 — Hub 2: Dim Sum Kitchen & Harbor Warehouse

- **Worker:** Worker B
- **Owned Files:**
  - `src/world/districts/harbor.js` *(new — exports `DISTRICT` via `registerDistrict`)*
  - `src/ps1/tex-harbor.js` *(new — adds 5–6 Hub 2 16-color CLUT textures: `kitchenTile`, `woodFloor`, `stove`, `dockWood`, `oilDrum`, `warehouseWall`)*
- **Do NOT Edit:** `src/world/level.js`, `src/world/builder.js`, `src/main.js`, `src/game/*`, `src/anim/*`.
- **Target Playtime:** 12–18 minutes (first playthrough + exploration).
- **Performance Budget:** `<= 38,000` static vertices, `<= 30` baked point lights, `<= 35 ms` light bake.

---

## 1. Visual Mood & Lighting (Direct Nod to Classic PS1 Kitchen & Warehouse Brawlers!)

Rich contrast between **moody sea-green/teal interior rooms** with warm circular lamp pools and **misty dark-slate harbor cargo docks**:
- **Sky & Fog (`mood`):** `fogColor: 0x162426`, `skyTop: 0x091316`, `skyHorizon: 0x22383a`, `skyGlow: 0x4a5e52`.
- **Baked Lighting (`builder.setLighting`):**
  - `sky: [0.16, 0.27, 0.26]` (cool sea-green ambient!)
  - `ground: [0.06, 0.08, 0.08]`
  - `moon: [0.14, 0.22, 0.26]`
  - `lampBoost: 1.9`, `falloff: 1.45`
- **Localized Light Pools:**
  - Overhead kitchen lamps casting warm golden-white circular pools (`[1.0, 0.84, 0.56]`) onto teal checkered floor tiles + fiery orange stove grill glow (`[1.0, 0.42, 0.14]`).
  - Dim green-gold warehouse ceiling pendants (`[0.85, 0.92, 0.62]`) highlighting stacked olive cargo crates.
  - Harbor pier sodium lamps (`[1.0, 0.68, 0.34]`) reflecting over dark harbor water (`y = -2.2`).

---

## 2. New Hub 2 Textures (`src/ps1/tex-harbor.js`)

Follow the exact `textures.js` 16-color k-means CLUT + 15-bit palette + `NearestFilter` pipeline (`64×64` each):
1. `kitchenTile`: Sea-green / mint ceramic floor & wall tiles with tiny dark square corner inlays (classic PS1 restaurant kitchen look!).
2. `woodFloor`: Warm varnished honey-brown wooden dining-room floorboards with dark plank seams.
3. `stove`: Dark steel wok range with glowing red-orange burner grates.
4. `warehouseWall`: Olive-slate riveted sheet steel & concrete warehouse paneling.
5. `dockWood`: Weathered wet harbor pier planks.
6. `oilDrum`: Rusty red/blue ribbed industrial oil drum.

---

## 3. Map, missions and camera (locked 12 Dec 2026)

**The map to build is `plans/maps/02-harbor/answer.md`.** It's the checked answer from the map brief, with the pictures `plans/maps/02-harbor/map.png`. It replaces the old map, missions and camera sections that used to be here. The check notes are in `plans/maps/CHECK.md`.

**Use from `answer.md`:**
- section 2 (shapes)
- section 3 (ladders)
- section 4 (the moving crane: path, speed and hold times)
- the points (start, checkpoints, thugs, bosses, seals, buns, props, fuse box, cage, exit lift)
- the encounter rules under the points
- the routes, which are your test list

**Turning map numbers into game numbers:** `x = E`, `z = −N` and `y = H`. North on the map is −z in the game, and the camera looks towards −z. A box `E a..b, N c..d, H e..f` becomes `W.box(a, e, -d, b, f, -c, ...)`. Watch the z order: z runs from −(N to) up to −(N from).

**Kai's limits** are in `plans/maps/02-harbor/brief.md` under "What Kai can do". Every route in `answer.md` was checked against them. Don't stretch a gap or a height beyond what the answer gives.

**Camera rule for this build:** the answer's camera section asks to "fade" any mesh between the camera and Kai. The engine can't do that, because the builder merges boxes into big meshes. Instead:
- Put every piece the camera section names into a **named cutaway group** (`{ group: '...' }`).
- Hide that group with a `W.zone(...)` or a cutaway test (see how `gateTop` works in `src/world/level.js`).
- Turn each "fade X when south of Kai" into a cutaway group for X, hidden while Kai is in the area just north of it.
- Never hide the surface Kai is standing on.

**Fixes on top of the answer:** none to the layout. Every room's south wall and lid is already a cutaway. Map each room to its own group (dining, kitchen, cold store, bay, hall, pier) with a zone per room. Pre-hide the next room at each doorway, as the answer asks.

**Needs engine work from Worker D first (plan 04):** the moving crane R3, the water (H −2.2 sends Kai back to a checkpoint, and thugs knocked in are out), props, gates and the kick-down ladder L1. Build the geometry with the Wave 0 builder helpers (`platform`, `ringOut`, `shortcutGate`, `shortcutLadder`, `pickup`, `checkpoint`) so it plugs in.

**Test in the game:** the chained wall kick to seal 5 (+6.85 m in a 2.6 m shaft), the boat-canopy bounce to the wheelhouse (2.8 m away, +2 m), and both crane hand-offs (1.5 m level jumps at N 28).

---

## 4. Acceptance Criteria (Self-Check Before PR/Merge)

- Every route in `plans/maps/02-harbor/answer.md` (main path, loops and all 8 seals) can be played start to finish in the real game, with screenshots from `tools/shot.mjs`.
- The camera never loses Kai behind a wall on any route. Take a screenshot at each spot named in the answer's camera section and in the fixes above.

1. `node --check src/world/districts/harbor.js` and `src/ps1/tex-harbor.js` pass cleanly.
2. `builder.stats.verts <= 38000` and `builder.stats.bakeMs <= 40`.
3. Indoor rooms (Dining Hall, Kitchen, Warehouse) cleanly hide overhead/south walls via cutaway groups so the ¾ camera NEVER clips or gets blocked.
4. Moving crane platform (`builder.platform`) cleanly connects east catwalk to Uncle Wing's rafter cage within Kai's jump reach (`<= 2.2 m` gap at nearest phase).
5. All 8 Seals and 4 Objectives verified reachable; returns `normalizeBuiltDistrict(...)`.
