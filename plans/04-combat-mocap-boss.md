# Plan 04 — Combat, Enemy Archetypes, Boss AI, Props & Dynamic Mocap Slots

- **Worker:** Worker D
- **Owned Files:**
  - `src/game/thug.js` *(extend with 3 archetypes + ring-out death + dynamic mocap usage)*
  - `src/game/boss.js` *(new — Master Leung 3-phase boss controller)*
  - `src/game/props.js` *(new — Dim Sum HP buns, Golden Seals, Master Reels, collapsing planks, moving crane platforms, 1-button brawler props)*
  - `src/game/player.js` *(add Guard/Parry, prop swing, platform riding, plank trigger, ring-out/checkpoint respawn)*
  - `src/anim/body.js` *(add `thugBruiser` and `bossLeung` skinned low-poly variants)*
  - `src/anim/moves.js` & `src/anim/rig.js` *(wire expandable drop-in mocap slots cleanly)*
- **Do NOT Edit:** `src/world/districts/*`, `src/game/hud.js`, `src/game/audio.js`, `src/game/menus.js`, `src/ps1/*`.

---

## 1. Dynamic Drop-In Mocap Architecture (Future-Proof!)

The user will keep downloading new Mixamo **"Without Skin" FBX** clips into `games/mocaps/`. Every move in `moves.js`, `player.js`, `thug.js`, and `boss.js` MUST gracefully upgrade when a clip exists and fall back cleanly when it doesn't:

| Slot Key (from `clip-names.js`) | If Clip Is Present | Fallback If Clip Is Missing |
| :--- | :--- | :--- |
| `walk` | Play measured `walk` clip scaled to ground speed for thug patrols & Kai slow movement. | Blend `idle` + procedural `shuffleLegs` (current behavior). |
| `ladder` | Play `ladder` clip (upward drift already stripped in `mocap.js`) synced to `vy / climbSpeed`. | Procedural `pose.js` ladder IK. |
| `knockdown` | Play full `knockdown` mocap on KO or heavy trip/drop-kick. | `hitHeavy` + procedural `lying(S)`. |
| `getUp` | Play real `getUp` / kip-up clip when rising from `down`. | Blend out of `lying(S)` into `guard`. |
| `land` | Play `land` clip on heavy drops (`fallSpeed > MOVE.landHard`). | `jump` tail landing frames. |
| `punch2` | Combo chain becomes `punch → punch2 → kick` (3 distinct mocap strikes!). | `punch → punch (mirrored/faster) → kick`. |
| `block` / `parry` | Play `block` while holding Guard (`U` / `Q` / `Right-Click` hold) and `parry` on timed deflect! | Play `guard` / `idle` tightened with raised forearms. |
| `pickup` / `weaponSwing` | Play real pickup + prop swing clip when wielding crate/wok/broom. | Reuse fast `punch` / `kick` arc with prop attached to `RightHand` bone. |
| `vault` / `roll` | Optional low-obstacle vault or hard-landing roll when `Shift` pressed on landing. | Standard jump / `slide`. |
| `bossTaunt` / `bossSpecial` | Master Leung plays flair clip on phase transitions & Phase 2/3 special attack. | `guard` + golden aura burst / `airKick`. |

---

## 2. Player Combat & World Interaction Upgrades (`src/game/player.js`)

1. **Guard & Timed Stunt Parry (`KeyU` or `KeyE`):**
   - Holding Guard reduces incoming melee damage by 70% (`12 → 4 HP`) and prevents knockdown.
   - Pressing Guard within `0.18 s` before a thug/boss punch connects triggers **STUNT PARRY!**:
     - `90 ms` hit-stop, bright cyan-gold spark burst, audio deflect clang, `0` damage taken, and puts the attacker into a `1.1 s` vulnerable stagger (`hitLight` + double damage on next hit)!
2. **1-Button Brawler Props (`src/game/props.js`):**
   - Pickable props (`kind: 'prop'`, subtype `'wok' | 'crate' | 'broom'`): pressing Punch (`J`/`F`) within `1.1 m` picks it up onto Kai's `RightHand` bone (`durability: 3` swings).
   - While holding a prop, pressing Punch swings with extended reach (`1.9 m`), `2` damage, heavy knockback, and splinters/breaks on the 3rd hit!
3. **Collapsing Planks (`level.planks`):**
   - Stepping on a `tag === 'plank'` collider starts `plank.state = 'shaking'` (visual jitter `±0.05 m` + wood creak SFX). After `collapseDelay` (`1.0 s`), collider disables and plank falls; after `respawnDelay` (`4.5 s`), snaps back cleanly.
4. **Moving Crane Platforms (`level.platforms`):**
   - `props.js` updates each platform's sinusoidal offset `(dx, dy, dz)` and collider bounds every frame; if Kai is grounded on that platform collider, carry `(player.b.x += dx, player.b.y += dy, player.b.z += dz)` cleanly before `moveBody`!
5. **Ring-Out Awareness:**
   - If a knocked-back thug enters any `level.ringOuts` box (`y < r.yMax`), trigger instant **`RING OUT!`** KO (bonus combo +2, splash/whoosh SFX, camera shake) and mark the thug defeated for ambush/mission counts!

---

## 3. Three Distinct Enemy Archetypes (`src/game/thug.js` & `src/anim/body.js`)

Keep the existing **1-attacker token system** (`game.token`) so crowds feel fair and choreographed like a 90s Hong Kong movie!

| Archetype (`def.style`) | Visual (`body.js`) | HP | Speed | AI & Counterplay |
| :--- | :--- | :---: | :---: | :--- |
| **`thugRed`** (*Red Fist*) | Burgundy martial-arts tunic, black pants, skullcap. | `4` | `1.5 m/s` | Standard telegraph punch (`0.47 s` windup). Vulnerable to full 3-hit combo, slide trip, and air Drop Kick. |
| **`thugSuit`** (*Enforcer*) | Charcoal tailored suit, white tie, dark shades. | `5` | `1.85 m/s` | Faster circle-strafe; **blocks Kai's 1st front punch** (40% chance when upright, metallic guard spark + `"BLOCKED!"`). Break guard with **Slide (`L`/`Shift`)**, **Martelo Kick (`K`)**, **Drop Kick**, or **Parry**! |
| **`thugBruiser`** (*Iron Vest*) | `1.18×` scale, dark sleeveless armored vest, wristbands, heavier stance. | `8` | `1.15 m/s` | **Super-armor vs. light jabs** (takes damage but doesn't flinch on Hit 1). Slow heavy overhead swing (`0.68 s` telegraph, `20` dmg). Knock him down with **Martelo Kick**, **Drop Kick**, **Slide Trip**, or **Parry**! |

- **Mission Hook:** Each thug def may carry `missionId: 'market_ambush'` (optional). When a thug is KO'd (combat or ring-out), call `game.missions?.advanceObjective(thug.def.missionId, 1)`!

---

## 4. Final Boss — Master Leung (`src/game/boss.js`)

Spawns on Hub 3's Sky Crane Summit (`y = 16.5`, `maxHp = 24`, distinct white/gold grandmaster tunic + black sash in `body.js` as `bossLeung`):

- **Phase 1 (`HP 24 → 16` — Disciplined Master):**
  - Calm circling stance, blocks spammy raw punches after 2 hits.
  - Attacks: Telegraphed **2-Hit Punch** (`0.55 s` windup) and **Martelo Spinning Kick** (`0.50 s` windup, `18` dmg).
  - *Opening:* `0.85 s` clean recovery window after his Martelo Kick, OR **Stunt Parry** his punch for a massive combo window!
- **Phase 2 (`HP 16 → 8` — Stunt Showdown):**
  - Triggers brief boss taunt + Director radio callout + spawns **2 Red Fist Brawlers** on the north edge of the crane deck (only once).
  - Unlocks **Leaping Drop Kick Slam** (`airKick` mocap toward Kai; landing creates an expanding yellow dust shockwave ring of radius `2.6 m` that Kai can jump over!).
- **Phase 3 (`HP 8 → 0` — Final Take):**
  - Faster movement (`2.1 m/s`), chains **Punch → Martelo Kick**, drops guard more often during aggressive rushes (high risk, high reward!).
  - Final blow triggers **200 ms dramatic slow-mo hit-stop**, full knockdown, spawns **Master Film Reel #3**, and calls `missions.advanceObjective('master_leung', 1)`!

---

## 5. Pickups & Dynamic Props (`src/game/props.js`)

Single clean manager `PropSystem` updating and rendering all non-static district objects (using `ps1Material` so everything matches the 240p dither & lighting!):
- **Golden Seals (`kind: 'seal'`):** Spinning golden dragon-seal medallion (`makeDragon` / seal mesh) with subtle upward bob & pickup sparkle burst. Records to `save.js` and HUD counter.
- **Dim Sum Buns (`kind: 'bun'`):** Steaming white bamboo basket + buns mesh; walking over heals `+35 HP` with chime & `"+35 HP · DIM SUM!"` popup. Crates with `drop: 'bun'` spawn one when smashed!
- **Master Film Reels (`kind: 'reel'`):** Spinning silver-gold 35mm film reel; collecting completes the district reel objective & triggers District Clear!
- **Film Slate Checkpoints (`level.checkpoints`):** Small floating/mounted black-and-white slate marker that flips from red to gold when activated!

---

## 6. Acceptance Criteria (Self-Check Before PR/Merge)

1. `node --check` passes on all owned files (`thug.js`, `boss.js`, `props.js`, `player.js`, `body.js`, `moves.js`, `rig.js`).
2. Works cleanly with **both** the current 11 Mixamo clips AND any newly dropped Mixamo clips (`walk`, `ladder`, `knockdown`, `getUp`, `block`, `punch2`) with zero null-clip crashes.
3. All 3 enemy archetypes (`thugRed`, `thugSuit`, `thugBruiser`) and `MasterLeung` boss have readable telegraphs, fair hitboxes, and distinct combat feel.
4. Standing on a moving `platform` carries Kai smoothly without slipping; stepping on a `plank` shakes, collapses, and respawns cleanly.
