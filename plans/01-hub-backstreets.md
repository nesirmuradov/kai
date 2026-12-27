# Plan 01 — Hub 1: Kowloon Backstreets & Tea Market

- **Worker:** Worker A
- **Owned Files:**
  - `src/world/districts/backstreets.js` *(new — exports `DISTRICT` via `registerDistrict`)*
  - `src/ps1/tex-backstreets.js` *(optional — only if adding extra 16-color CLUT textures; reuse `textures.js` first)*
- **Do NOT Edit:** `src/world/level.js`, `src/world/builder.js`, `src/main.js`, `src/game/*`, `src/anim/*`.
- **Target Playtime:** 12–16 minutes (first playthrough + exploration).
- **Performance Budget:** `<= 36,000` static vertices, `<= 28` baked point lights, `<= 30 ms` light bake.

---

## 1. Visual Mood & Lighting

Classic 1999 Chinatown night street corner expanded into a full 4-zone neighborhood block:
- **Sky & Fog (`mood`):** `fogColor: 0x232c3b`, `skyTop: 0x0b0f17`, `skyHorizon: 0x3a3e58`, `skyGlow: 0x6a4a4e` (matches locked test slice!).
- **Baked Lighting (`builder.setLighting`):** Keep default `LIGHT` (`sky: [0.21, 0.26, 0.37]`, `ground: [0.07, 0.07, 0.09]`, `moon: [0.21, 0.26, 0.39]`, `lampBoost: 1.8`, `falloff: 1.5`).
- **Light Pools:** Warm amber (`[1.0, 0.72, 0.42]`) from apartment windows & street barricade lamps, deep crimson-orange (`[1.0, 0.42, 0.22]`) under red lantern strings & paifang archways, cool cyan-teal (`[0.35, 0.85, 0.9]`) behind chain-link security gates and alley steam vents.

---

## 2. Physics & Reach Rules (From `src/config.js`)

All jumps and climbs MUST obey Kai's exact measured reach:
- **Normal Jump:** max height `1.35 m`, horizontal gap `<= 2.4 m`.
- **Ledge Grab (`Freehang Climb`):** ledge top `1.6 m – 3.4 m` above takeoff floor (the code allows 1.45–2.45 m above the feet at the moment of the grab).
- **Awning Front-Flip (`bounce: 12.0`):** apex `~2.9 m` above awning; reaches platforms up to `+2.3 m` higher and `<= 3.5 m` away.
- **Wall-Kick Shaft:** opposing walls spaced `2.4 m – 2.8 m` apart.
- **Slide Clearance:** low barriers/ducts `1.20 m – 1.35 m` bottom clearance above floor.
- **Camera Sightline Rule:** Camera looks North (`-Z`, `39°` down). All ladders and ledge climbs face South (`+Z`) or East/West; any roof/beam above a walkway goes into a cutaway group (`{ group: '...' }`) paired with a `builder.zone(...)`.

---

## 3. Map, missions and camera (locked 12 Dec 2026)

**The map to build is `plans/maps/01-backstreets/answer.md`.** It's the checked answer from the map brief, with the pictures `plans/maps/01-backstreets/map.png`. It replaces the old map, missions and camera sections that used to be here. The check notes are in `plans/maps/CHECK.md`.

**Use from `answer.md`:**
- section 2 (shapes)
- section 3 (ladders)
- the points (start, checkpoints, thugs, bosses, seals, buns, relay, gates, exit)
- the encounter rules under the points
- the routes, which are your test list

**Turning map numbers into game numbers:** `x = E`, `z = −N` and `y = H`. North on the map is −z in the game, and the camera looks towards −z. A box `E a..b, N c..d, H e..f` becomes `W.box(a, e, -d, b, f, -c, ...)`. Watch the z order: z runs from −(N to) up to −(N from).

**Kai's limits** are in `plans/maps/01-backstreets/brief.md` under "What Kai can do". Every route in `answer.md` was checked against them. Don't stretch a gap or a height beyond what the answer gives.

**Camera rule for this build:** the answer's camera section asks to "fade" any mesh between the camera and Kai. The engine can't do that, because the builder merges boxes into big meshes. Instead:
- Put every piece the camera section names into a **named cutaway group** (`{ group: '...' }`).
- Hide that group with a `W.zone(...)` or a cutaway test (see how `gateTop` works in `src/world/level.js`).
- Turn each "fade X when south of Kai" into a cutaway group for X, hidden while Kai is in the area just north of it.
- Never hide the surface Kai is standing on.

**Fixes on top of the answer (must do):**
1. **The yard behind the back wall.** With the camera 6.5 m back and about 6.3 m up, Kai is hidden behind the 11 m wall X23/X24 from N 27 to about N 34. That covers checkpoint C3, the yard entry and sentries T6 and T8. The 6 m market gates M18, M19 and M20 hide him from N 27 to 33 in the same way. **Fix:** put X23, X24 and M18–M20 in one cutaway group (for example `backWall`), hidden while Kai is at N 27–35 (z −35..−27) and below H 6.
2. **The slide nook (N 11–14, E 33–39.5)** sits directly behind the 5 m ice house M16. **Fix:** put M16's roof and north wall in a cutaway group, hidden while Kai is in the nook. If that looks wrong, lower M16 to 2.5 m.
3. **Keep the built street corner exactly as in `src/world/level.js`.** That means the fire escape, the 3 original ladders, the gate, the tea shop, the awning, the stall, the container, the annex, the shed and the fence. Where the answer's "existing" rows differ from `level.js` (for example the fire-escape size or the ladder positions), `level.js` wins. The answer's only change to the old pieces is splitting the back wall into X23 (E −15.5..12) and X24 (E 15..18), with a 3 m passage M22 at E 12..15.

**Test in the game:** the chained wall kick to seal 7 (+6 m in a 2.6 m shaft), the X19 → X20 grab across a 1.4 m gap (this already works in the test slice), and the vertex count. The answer adds a 25 × 26 × 12 m cinema and big yard blocks, and the budget is 36k.

---

## 4. Acceptance Criteria (Self-Check Before PR/Merge)

- Every route in `plans/maps/01-backstreets/answer.md` (main path, loops and all 8 seals) can be played start to finish in the real game, with screenshots from `tools/shot.mjs`.
- The camera never loses Kai behind a wall on any route. Take a screenshot at each spot named in the answer's camera section and in the fixes above.

1. `node --check src/world/districts/backstreets.js` passes cleanly.
2. `builder.stats.verts <= 36000` and `builder.stats.bakeMs <= 40`.
3. Every single one of the 8 Seals and 4 Objectives is reachable using ONLY Kai's real `config.js` jump/ledge/awning/wall-kick values (no impossible gaps!).
4. No hanging roofs or archway beams obscure Kai when walking through the Market Alley or Container Yard.
5. Returns `normalizeBuiltDistrict(DISTRICT, W, { thugs, boss, exitGate, ... })`.
