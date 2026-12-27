# Kai: Midnight Stunt — Full Game & Orchestration Plan

**Target:** Complete **35–55 minute** PS1-style Chinatown stunt brawler in Three.js for the **OpenGame Jam (deadline: Dec 18, 2026)**.
**Codebase:** `kai-stunts/` (locked look & feel: 240p integer PS1 pipeline, 4×4 Bayer 15-bit dither, affine warp, baked vertex lighting/AO, VCR pass, high ¾ camera with cutaways, and Mixamo runtime/baked mocap rig).

---

## 1. Premise & Game Loop

**Premise:** It is 1999 on a midnight Hong Kong action film shoot. The rival **Red Fist Syndicate** hijacks three neighborhood locations, steals the **3 Master Film Reels**, and abducts veteran stunt coordinator **Uncle Wing**. The director refuses to cut—so rookie stuntman **Kai** fights, climbs, and parkours through **3 large hub-style Chinatown districts** before dawn to recover the reels, rescue Uncle Wing, and nail the rooftop finale.

**How Hub Districts Hit 35–55 Minutes Naturally:**
- Each district is an **open, multi-route PS1 neighborhood hub** (~12–18 min first playthrough) with **vertical layers** (street → alleys/interiors → fire escapes/scaffolding → rooftops).
- Inside each hub, Kai completes **3–4 interconnected Stunt Objectives** (clearing ambushes, unlocking kick-down ladders/shortcut gates, chasing couriers, triggering set-pieces) to unlock the **District Showdown & Master Film Reel**.
- **24 Hidden Golden Seals** (8 per district) reward rooftop exploration, awning chains, wall-kicks, and hidden alleys.
- **Film Slate Checkpoints** inside each hub track takes (`TAKE 1`, `TAKE 2`...) with zero harsh restarts, and `localStorage` saves progress, unlocked hubs, Seals, and Director's Grade (`S / A / B / C`).

---

## 2. The 3 Hub-Style Districts

> **Maps locked on 12 Dec 2026:** the detailed layouts are in `plans/maps/01-backstreets`, `02-harbor` and `03-rooftops` (each has `answer.md` and `map.png`). They've been put into `plans/01` to `03`. Where the zone lists below differ, the maps win.

Each district lives in its own isolated module (`src/world/districts/<id>.js`) and stays inside `kai-stunts/`'s 60 FPS vertex budget (`~25k–40k` static verts, ~20–30 ms light bake).

### Hub 1 — Kowloon Backstreets & Tea Market *(12–16 min)*
- **Mood:** Slate-blue night, warm glowing apartment windows, crimson lanterns, construction barricades.
- **Layout:** Expands the existing `kai-stunts` street corner into a full interconnected 4-zone neighborhood hub:
  1. **Lantern Street Plaza** (central hub with barricades, tea shop, fruit stalls, main fire escape).
  2. **Night Market Alley** (red archway, tight brawler lanes, hanging lanterns, cutaway roofs, kick-open shortcut gate).
  3. **Container Yard & Annex** (shipping containers, ledge-climb routes, tin shed, wall-kick shaft).
  4. **Tenement Rooftop Ring** (interconnected upper roofs, awning flip bridge, kick-down ladder back to Plaza).
- **Hub Objectives:**
  1. Break up 2 Red Fist street ambushes to open the Market Gate.
  2. Climb the fire escapes & containers to smash the Roof Signal Relay (unlocks yard shortcut).
  3. **District Showdown:** Defeat the **Iron Vest Bruiser** + crew in the Container Yard to claim **Master Reel #1** and open the Harbor alley exit.
- **Secrets:** 8 Golden Seals + hidden Dim Sum stalls (HP refills).

### Hub 2 — Dim Sum Kitchen & Harbor Warehouse *(12–18 min)*
- **Mood:** Moody sea-green/teal kitchen tiles + olive cargo warehouse interior with dramatic warm overhead light pools and dockside mist.
- **Layout:** A multi-level indoor/outdoor dockside hub with clean ceiling/wall cutaways:
  1. **Golden Dragon Dining Hall & Kitchen** (tiled brawler floors, counters, barrels, smashing tables/crates, kitchen vents).
  2. **Cold Storage & Loading Bay** (low pipes for `Running Slide`, oil drums, crate stacks).
  3. **Cargo Warehouse Floor & Rafters** (multi-tier olive crate towers, ladders, **moving cargo crane platform**).
  4. **Harbor Pier Overlook** (waterfront dock edge with ring-out knockoffs).
- **Hub Objectives:**
  1. Fight through the Kitchen ambush and pull the Loading Bay shutter switch.
  2. Ride the Cargo Crane & climb the warehouse rafters to free **Uncle Wing** (unlocks shortcut zip/ladder).
  3. **District Showdown:** Defeat the **Twin Suit Enforcers** in the Cargo Bay to claim **Master Reel #2** and reach the Uptown elevator.
- **Secrets:** 8 Golden Seals hidden behind crate towers, kitchen pass-throughs, and upper rafters.

### Hub 3 — Neon Rooftops & Midnight Construction Tower *(14–20 min)*
- **Mood:** Deep pre-dawn indigo skyline transitioning into warm sodium construction floodlights and glowing rooftop billboards.
- **Layout:** High-altitude vertical hub combining every parkour & combat skill:
  1. **Lower Tenement Roof Cluster** (bouncy awning chains, AC ducts to slide under, rooftop ring-outs).
  2. **Bamboo & Timber Scaffolding Web** (**collapsing planks** that shake for `1.0s` before dropping, wall-kick shafts, kick-down ladders linking back to lower roofs).
  3. **Water Tower & Billboard Overlook** (optional high-risk parkour paths for Golden Seals).
  4. **Sky Crane Summit Arena** (illuminated steel deck overlooking the city).
- **Hub Objectives:**
  1. Navigate the awning chains & scaffolding to disable 2 Red Fist generator floodlights (unlocking the Crane Lift shortcut).
  2. Survive the Rooftop Gauntlet (mix of Brawlers, Suit Enforcers, and Bruisers—rewarding ring-out KOs).
  3. **Final Boss — Master Leung (3 Phases on Sky Crane Deck):**
     - *Phase 1:* Disciplined martial-arts duel (telegraphed punches & Martelo kicks; punish recovery).
     - *Phase 2:* Summons 2 Brawlers + leaping Drop Kick shockwaves.
     - *Phase 3:* Faster counter-rushes; 3 knockdowns trigger **"CUT! THAT'S A WRAP!"**, end credits, total time, Seals (`?/24`), Director's Grade (`S/A/B/C`), and free Hub Select!
- **Secrets:** 8 Golden Seals across daring outer girders and secret water-tower climbs.

---

## 3. Modular Mocap & Combat Expansion Architecture

Because new Mixamo clips may be added at any point during development, **all character moves and future abilities are slot-driven**—never hardcoded to a fixed list of FBX files.

### Drop-In Mocap Pipeline
1. Drop any Mixamo **"Without Skin" FBX** into `games/mocaps/`.
2. `src/anim/clip-names.js` maps filenames → standardized move slots; `src/anim/mocap.js` auto-measures foot contact, strike peak frames, air spans, and strips horizontal travel (except climb-up/vault travel).
3. Run `node kai-stunts/tools/sync-mocap.mjs` before online builds (and our final **binary/JSON clip baker** before submission so the web build loads ~400 KB instead of 6–10 MB of raw FBX).

### Planned Move Slot Table (Existing + Future Drop-Ins)

| Slot Key | Current Status | Gameplay Role (Auto-Upgrades on Drop-In) |
| :--- | :--- | :--- |
| `idle`, `run`, `jump`, `flip`, `slide`, `climbUp`, `punch`, `kick`, `airKick`, `hitLight`, `hitHeavy` | **Active (11 clips)** | Core movement, awning flip, ledge mantle, 3-hit combo, Drop Kick, light/heavy hit-reacts. |
| `walk` | *Priority Mixamo add* | Natural thug patrol & smooth low-speed stick/tap walk for Kai. |
| `ladder` | *Priority Mixamo add* | Replaces IK ladder climb (drift stripping already wired in `CONTEXT.md`!). |
| `knockdown`, `getUp` | *Priority Mixamo add* | Grounded sprawl & kip-up/get-up for both thugs and Kai. |
| `land`, `fall` | *Priority Mixamo add* | Heavy rooftop drop compression & long fall loop. |
| `punch2` (`Cross Punch` / `Hook`) | *Nice-to-have* | Turns combo into distinct 3-move chain (`Punch → Cross → Martelo`). |
| `guard` / `block` / `parry` | *Expandable slot* | If a block/guard clip is dropped in, enables **Guard & Timed Stunt Parry** (`U` / `R-Click`); otherwise falls back cleanly to combat stance pose. |
| `vault` / `roll` | *Expandable slot* | Optional low-obstacle vault over barricades or landing roll. |
| `pickup` / `weaponSwing` | *Expandable slot* | Optional 1-button prop pickup & swing (crate / broom / wok in Hub 2). |
| `bossTaunt` / `bossSpecial` | *Expandable slot* | Optional flair for Master Leung's phase transitions. |

### 3 Enemy Archetypes (Zero Extra Rigging)
All thugs share `src/anim/body.js` + `src/anim/rig.js` with distinct palette, scale, HP, and AI state parameters:
1. **Red Fist Brawler** (3 HP) — Balanced speed, telegraphed punch, vulnerable to full combo.
2. **Suit Enforcer** (4 HP) — Faster footwork, guards the first jab (break guard with **Slide**, **Martelo Kick**, or **Drop Kick**).
3. **Iron Vest Bruiser** (6 HP, 1.18× scale) — Heavy slow telegraph swing, resists light flinch; knock down with **Kick**, **Drop Kick**, or **Slide Trip**.

---

## 4. ElevenLabs Music & Audio Integration

Since procedural code music is out, `src/game/audio.js` will include a clean **Music Deck** loading compressed `.mp3` / `.ogg` loops from `kai-stunts/assets/music/` with smooth 1.2s crossfades and graceful silent fallback if a track isn't added yet:

| File Path | Plays When | ElevenLabs Music Style Direction |
| :--- | :--- | :--- |
| `assets/music/title.mp3` | Title Screen & Hub Select | Late-90s PlayStation Hong Kong action-movie theme, funky bass, crisp breakbeat, subtle erhu/gong accents, 110 BPM. |
| `assets/music/backstreets.mp3` | Hub 1 (Backstreets) | Moody 1999 PS1 Chinatown groove, upright/slap bass, muted electric guitar, light percussion, loopable, 116 BPM. |
| `assets/music/harbor.mp3` | Hub 2 (Kitchen & Warehouse) | Gritty stealth-brawler industrial funk, tight drums, smoky synth pads, tense bassline, loopable, 118 BPM. |
| `assets/music/rooftops.mp3` | Hub 3 (Neon Rooftops) | High-energy 90s Hong Kong rooftop chase breakbeat, urgent bass & brass stabs, loopable, 128 BPM. |
| `assets/music/boss.mp3` | Showdowns & Master Leung Boss | Intense PS1 martial-arts boss theme, driving taiko/breakbeat drums, dramatic oriental synth hits, 134 BPM. |
| `assets/music/wrap.mp3` | Stage Clear / Credits | Upbeat triumphant 90s film-wrap funk outro (short 20–30s cue). |

*(SFX stay crisp procedural/layered in `audio.js`: meaty kung-fu slaps, wood crate crunch, awning boing, scaffolding creak, dim sum bite chime, and seal pickup arpeggio.)*

---

## 5. Orchestration Execution Plan (Parallel Worker DAG)

Structured so Orca worker agents can execute in parallel worktrees with **strict, non-overlapping file ownership** and zero merge conflicts.

```mermaid
flowchart TD
    W0["Wave 0: Shared Contracts & Core Upgrades<br/>(District API, Save, Builder Extensions, Mocap Slots)"]
    W1A["Worker A: Hub 1<br/>Backstreets & Tea Market"]
    W1B["Worker B: Hub 2<br/>Kitchen & Harbor Warehouse"]
    W1C["Worker C: Hub 3<br/>Neon Rooftops & Boss Arena"]
    W1D["Worker D: Combat & Enemies<br/>3 Archetypes, Boss AI, Props, Mocap Hooks"]
    W1E["Worker E: UI, HUD & Audio<br/>Hub Select, Radio Dialogue, ElevenLabs Music Deck"]
    W2["Wave 2: Integration, Asset Baking & Full QA<br/>(Merge, Bake FBX+PNGs, Headless Shots, Balance)"]

    W0 --> W1A
    W0 --> W1B
    W0 --> W1C
    W0 --> W1D
    W0 --> W1E
    W1A --> W2
    W1B --> W2
    W1C --> W2
    W1D --> W2
    W1E --> W2
```

### Wave 0 — Shared Contracts & Engine Extensions *(Day 1 · Sequential, 1 Agent)*
- **Files owned:** `src/config.js`, `src/world/builder.js`, `src/world/district-api.js`, `src/game/save.js`, `src/game/missions.js`, `src/anim/clip-names.js`.
- **Deliverables:**
  - Standard `DistrictSpec` interface (`id, title, mood, musicKey, spawn, checkpoints, missions, seals, shortcuts, thugs, crates, props, build(builder, tex)`).
  - `WorldBuilder` additions: **collapsing planks**, **moving platform (crane)**, **kick-down shortcut ladders/gates**, **indoor cutaway triggers**, **ring-out kill zones**, and **Dim Sum HP pickups**.
  - Extend `clip-names.js` with expandable mocap slots (`block`, `vault`, `pickup`, `weaponSwing`, `bossTaunt`).
  - `localStorage` save/load schema for unlocked hubs, Seals, grades, and best times.

### Wave 1 — Parallel Fan-Out *(Days 2–4 · Up to 5 Parallel Workers)*
Each worker owns **only** its assigned files and follows its dedicated detailed brief in `plans/`:
- **Worker A (Hub 1 — Backstreets):** [`plans/01-hub-backstreets.md`](plans/01-hub-backstreets.md) → `src/world/districts/backstreets.js` (+ optional `src/ps1/tex-backstreets.js`).
- **Worker B (Hub 2 — Kitchen & Harbor):** [`plans/02-hub-harbor.md`](plans/02-hub-harbor.md) → `src/world/districts/harbor.js` + `src/ps1/tex-harbor.js`.
- **Worker C (Hub 3 — Rooftops & Construction):** [`plans/03-hub-rooftops.md`](plans/03-hub-rooftops.md) → `src/world/districts/rooftops.js` + `src/ps1/tex-rooftops.js`.
- **Worker D (Combat, Boss & Dynamic Mocap Slots):** [`plans/04-combat-mocap-boss.md`](plans/04-combat-mocap-boss.md) → `src/game/thug.js`, `src/game/boss.js`, `src/game/props.js`, `src/game/player.js`, `src/anim/body.js`, `src/anim/moves.js`, `src/anim/rig.js`.
- **Worker E (Music Deck, Radio Dialogue & Original HUD/Menus):** [`plans/05-ui-hud-audio-music.md`](plans/05-ui-hud-audio-music.md) → `src/game/audio.js`, `src/game/hud.js`, `src/game/menus.js`, `index.html`.

### Wave 2 — Integration, Baking & Polish *(Days 5–7 · Integration + QA)*
- **Day 5 (Dec 16):** Merge all Wave 1 branches into `src/main.js`, drop in ElevenLabs music tracks + any new Mixamo clips downloaded, verify Hub 1 → Hub 2 → Hub 3 → Boss progression end-to-end.
- **Day 6 (Dec 17):**
  - Build & run asset bakers: **compact binary/JSON mocap bundle** (no raw FBX shipped) + **baked PNG Chinese sign textures** (cross-OS font safety).
  - Full 40-minute human playtest + `tools/shot.mjs` regression visual pass across all 3 hubs; tune jump gaps, cutaways, checkpoint placement, and boss difficulty.
- **Day 7 (Dec 18 — Jam Submission):**
  - Cross-browser test (Chrome, Safari, Firefox), verify mute/pause/resize/save-reset, package web build zip, record 30s VCR-style gameplay clip, and submit!

---

## 6. Jam Readiness Checklist
- [ ] All 3 Hub Districts playable start-to-finish (35–55 min total playtime).
- [ ] All newly added Mixamo clips synced & baked into compact web bundle.
- [ ] ElevenLabs music loops integrated in `assets/music/` with volume/mute controls.
- [ ] Original HUD art pass complete (Seal counter, Film Slate takes, clean Director's Grade screen).
- [ ] Chinese sign textures pre-baked to PNG.
- [ ] Confirm OpenGame Jam entry slot (max 2 entries across your projects).
