# Kai — stunt test (working title)

Hand-over file. Every prompt, decision and change gets logged here.

**What it is:** a look-and-feel test for a Three.js browser stunt brawler, made for the OpenGame jam (closes 18 Dec 2026). It's a spiritual nod to late-90s PS1 stunt games, with our own hero (Kai), our own street, our own art and our own code. It's not a copy of any game.

**Started:** 11 Dec 2026, as a fresh build. It shares no code with `games/stunt-runner`, which is an older test from another tool, left untouched. Only the user's Mixamo clips and the three.js library were copied in.

## Run it

**Online:** https://kai.nesirmuradov.com (Cloudflare Worker "kai-stunts"; uses the baked clips). The old address, stuntmaster.nesirmuradov.com, forwards there (since 14 Dec 2026).
**Put it online:** `bash games/kai-stunts/tools/bake-mocap.sh` (with the games server running), then `bash games/kai-stunts/tools/make-upload.sh`, then from "AI builds" run `npx --yes wrangler@4.160.0 deploy -c games/kai-stunts/wrangler.jsonc`.

- Open `http://localhost:5310/kai-stunts/index.html` on the shared "games" server (`.claude/launch.json`).
- Add `?mute` to start silent, or `?test` to start silent and skip the title screen.
- Add `?area=1` to play Area 1 (Backstreets & Tea Market), `?area=2` for Area 2 (Dim Sum Kitchen & Harbor Warehouse), or `?area=3` for Area 3 (Neon Rooftops, the finale). Without it the old test street loads, as before. Each clear screen offers Enter to go on to the next area; Area 3 ends on THE END.

**Keys**
- **Move and fight:** WASD/arrows move (relative to the screen) · Space jumps (hold for full height) · J or F punch (press again for the combo) · K kick · L or Shift slide.
- **Effect toggles:** P switches the whole PS1 look on and off (HD comparison). V turns the VCR pass on or off. 1–4 turn dither, vertex wobble, texture warp and 15-bit colour on or off one at a time.
- **Other:** H hides the HUD · M turns sound on or off · Esc pauses · R restarts.

## How it's built (files)

**Setup**
- `src/setup.js` turns colour management off. Colours are used as written, like 1999 hardware.
- `src/config.js` holds every tuning number, in one place.

**PS1 look**
- `src/ps1/material.js` is the one material everything uses:
  - Gouraud lighting per vertex (or baked vertex colour)
  - vertex snapping to the low-res grid
  - affine texture warp, blended so it stays subtle
  - fog per vertex
- `src/ps1/pipeline.js` runs the frame:
  - draws the scene at about 240 lines, then the HUD on top
  - applies the PS1 4x4 dither table, truncated to 15-bit
  - upscales by a whole number, so pixels stay square
  - adds an optional VCR pass: composite blur, colour bleed, tracking wobble, head-switch noise, grain
- `src/ps1/textures.js` draws every texture in code, then cuts each one down to 16 colours.

**Mocap**
- `src/anim/mocap.js` loads Mixamo FBX at runtime with three's FBXLoader:
  - keeps the 25 body bones (fingers dropped, because the hands are fists)
  - resamples every clip to 30 fps
  - measures each clip: feet contact, air spans, toe speed, end position
  - makes clips "in place", except the climb-up, which keeps its travel
- `src/anim/clip-names.js` matches file names to move slots.
- `src/anim/moves.js` cuts clips into game moves. Strike frames are measured (where the fist or foot reaches furthest), not guessed.
- `src/anim/body.js` builds the low-poly skinned bodies: Kai, the red-shirt thug and the suit thug.
- `src/anim/rig.js` runs a character:
  - cross-fades between moves
  - blends idle and run, with leg speed matched to ground speed
  - freezes for hit-stop
  - lights each character with its 4 nearest lights
- `src/anim/pose.js` is the hand-made pose layer (two-bone IK). It's only used where no clip exists yet.

**World**
- `src/world/builder.js` builds boxes with faces split into 1.25 m tiles and handles colliders and ladders. Lighting is baked into vertex colour once at load (moon and lamps with shadows, corner darkening). The bake takes about 14 ms.
- `src/world/level.js` is the street corner itself.

**Game**
- `src/game/player.js` is Kai's controller.
- `src/game/thug.js` is the enemy AI.
- `src/game/camera.js` is the fixed high ¾ camera with zones.
- `src/game/fx.js` handles dust, sparks, chips, blob shadows and the dragon idol.
- `src/game/hud.js` and `src/game/font.js` draw the HUD with our own pixel font.
- `src/game/audio.js` makes the sound effects in code.

**Tools**
- `tools/shot.mjs` takes exact, silent screenshots in headless Chrome.
- `tools/sync-mocap.mjs` copies `games/mocaps/*.fbx` into `assets/mocap/` and writes `manifest.json`, so the game works without the drop folder (for example, online).
- `tools/mocap-check.html` reports what every clip in the drop folder does.

**Mocap pickup:** on the local server the game reads `games/mocaps/` directly, so a new Mixamo download is used on reload, matched by file name. Run the sync tool before putting the game online.

## Numbers that matter (11 Dec)

**Picture**
- Internal resolution: 240 lines. At 1280x720 that's a 427x240 picture shown at exactly 3x.
- About 21,300 world vertices, 60 fps in headless Chrome. The level bake takes 14 ms.

**Camera:** 48° lens, 39° down, 8.4 m away. It moves closer in the alley (6.4 m) and gets steeper in the yard (47°).

**Movement**
- Run: 5.0 m/s. It takes 0.33 s to reach full speed and 0.19 s to stop.
- Jump: a 0.085 s crouch, then 8.2 m/s up. That's lighter going up (25 m/s²) and heavier coming down (38 m/s²), for a peak of about 1.35 m and about 0.6 s in the air.
- Tapping jump gives a short hop of about 0.55 m.
- Landings: soft above a 7 m/s fall, heavy above 13 m/s (0.42 s recovery and a camera shake).

**Clips as measured**
- **Running:** in place, its own pace about 4.6 m/s, so leg speed is matched.
- **Jumping:** crouch until 0.47 s, in the air from 0.47 to 0.93 s, then the landing.
- **Front Flip:** in the air from 0.40 to 1.07 s; its 6.4 m of travel is removed.
- **Freehang Climb:** ledge 2.46 m above the clip's floor; ends 0.64 m in, standing on top.
- **Punching:** the left fist lands at 0.55 s. Kai plays it from 0.31 s at 1.25x, so it lands 0.19 s after the press. Thugs play it from 0.12 s at 0.92x, so they telegraph for 0.47 s.
- **Martelo 2:** the left foot peaks at 0.28 s, 1.6 m high.
- **Drop Kick:** in the air from 0.53 to 0.90 s, then a landing on the back and a get-up.

**Fights:** 65 ms hit-stop for punches and 110 ms for kicks. Attacks lunge in to the right distance. Only one thug swings at a time, and each waits half a second after you come into reach.

## Open / next

**Mocap (12 Dec): 22 clips, no stand-ins left for the core moves.** Walk, ladder, hard landing, fall, guard (Fighting Idle), cross punch and get-up are all used.
- **Loaded but not played yet:** Knocked Down (thugs still use hitHeavy plus a hand-made lying pose), Inward Block, Vault One Hand and Falling To Roll. Wiring these in is Worker D's job (plan 04).
- **New clips go in `games/mocaps/`, not `assets/mocap/`.** Then run `node tools/sync-mocap.mjs` and `bash tools/bake-mocap.sh`.

**Before the jam build**
- Bake the FBX clips into one compact file. That means quicker loading (about 6 MB of FBX now) and no raw Mixamo files in the build.
- Bake the drawn textures to PNG, so the sign's Chinese characters don't depend on system fonts.
- **Music:** none yet. Code-made music wasn't to the user's taste before, so sampled or AI music is the next step.

**HUD:** kept simple and our own for this test. The dragon counter box and the clapperboard "takes" counter are close to the original game's own art, so we should design our own versions for the full game. (Added 27 Dec: done since. The game has its own jade and gold seal and its own film-reel badge, drawn in `src/game/hud.js`.)

**Jam:** memory says two entries at most, and Lamplight and Seaside Post already exist. Which games to enter is the user's call.

## Log

### 11 Dec 2026 — prompt 1: "build a fresh test: stronger PS1 look + weighty mocap movement"
- The user asked for a new game test (not the old `stunt-runner` files), inspired by PS1 stunt brawlers, with an original hero, Kai. Focus: (1) a stronger PS1/VCR look, (2) weighty movement with real mocap. The full game plan comes after the feel is locked.
- The user added 7 more Mixamo clips during the build (11 in total). All are used.
- **Built:** everything listed above, plus a small street corner:
  - a tenement with a fire escape (3 ladders)
  - an alley under a red gate with lantern strings
  - a one-storey tea shop with a bouncy awning, reached from a fruit stall
  - a back yard with a container (ledge), a lower annex (second ledge) and a tin shed
  - 3 thugs (2 red shirt, 1 suit) and 4 golden dragons
- **Changed while testing:**
  - The camera moved closer: Kai went from about 10% to about 18% of the screen height.
  - The two-storey shop hid the yard from the north-facing camera, so it became one storey and all climbs now face the camera.
  - The awning went to 2.3 m, the stall to 1.45 m and the annex to 5.0 m, so the routes work with a normal jump.
  - The HUD texture is rebuilt on resize.
  - Clip measuring now plays each clip once, so the last frame isn't read as frame 0.
- **Checked** in headless Chrome, with screenshots in `design/`:
  - the punch → punch → kick combo and a knockout
  - knockdown and get-up
  - jump, ledge hang and climb-up (container and annex)
  - the awning flip onto the roof
  - the ladder onto the fire escape
  - the slide and the air kick
  - the effect toggles
- **Second pass the same evening, after a review:**
  - **Key presses during hit-stop** used to be thrown away, losing combo presses when mashing. Now they wait for the next real step.
  - **The air kick** read the punch's strike after a ground attack. It now uses its own strike data, and was tested landing on a thug (3 damage, knockdown).
  - **Thugs sank into the ground while shuffling in guard.** Cause: three.js only writes a bone when the animated value changes, so a held pose writes once and the procedural edits piled up. Fix: `rig.js` restores the animation pose before each frame. This also explained the "invisible" suit thug on the roof.
  - **Night lighting rebalanced:** sky and moon dimmer, lamps 1.8x with a softer falloff, two lights moved to where their pools show.
  - **Alley:** the gate's beams and tiled roof are a cutaway group, hidden while Kai is in the alley behind them (classic PS1 trick).
  - **Future clips made safe to drop in:**
    - **Climbing Ladder:** its upward drift is removed and its speed is matched to the climb.
    - **Hanging Idle:** not used while the climb clip gives the hang, because that one lines up with the ledge.
  - **Also checked:**
    - ladders 2 and 3 (to the fire-escape dragon and the roof)
    - the wall kick off the tenement
    - a slide trip on a thug
    - the suit thug on the roof
    - all 4 dragons collected on their real routes ("THAT'S A WRAP!")
  - The screenshots in `design/` were retaken.
- **Not checked yet:** played by a person, sound by ear, other browsers, real phone (desktop only until v1 anyway). Nothing is committed (no git yet).

### 11 Dec 2026 — prompt 2: "Full game plan + git & Wave 0 Orchestration prep"
- **Plan locked in `PLAN.md`:** 3 large interconnected hub-style Chinatown districts (Backstreets & Tea Market → Dim Sum Kitchen & Harbor Warehouse → Neon Rooftops & Construction Tower + Master Leung 3-phase boss), targeting 35–55 min playtime for the Dec 18 OpenGame jam.
- **Git initialized:** `main` branch created with clean root baseline commit (`692c05a`) and `.gitignore`.
- **Wave 0 shared contracts built (100% backwards-compatible with existing test):**
  - `src/world/builder.js`: added `setLighting()`, `plank()` (collapsing scaffolding), `platform()` (moving crane/lift), `shortcutGate()`, `shortcutLadder()`, `ringOut()`, `checkpoint()`, `pickup()`.
  - `src/world/district-api.js` + `src/world/districts/README.md`: standardized `DistrictSpec` registry & parallel worker contract for Workers A/B/C.
  - `src/game/save.js`: `localStorage` campaign save (`kai.stunts.save.v1`) for unlocked hubs, Seals, grades, best times, and settings.
  - `src/game/missions.js`: hub objective, ambush, shortcut unlock, Film Slate checkpoint, Director radio queue, and Director's Grade scorer.
  - `src/anim/clip-names.js`: added expandable future Mixamo drop-in slots (`parry`, `block`, `vault`, `roll`, `pickup`, `weaponSwing`, `bossTaunt`, `bossSpecial`).
  - `assets/music/README.md`: ElevenLabs `.mp3`/`.ogg` track drop folder ready (`title`, `backstreets`, `harbor`, `rooftops`, `boss`, `wrap`).
- **Per-section worker briefs added in `plans/`:**
  - `plans/01-hub-backstreets.md` (Worker A)
  - `plans/02-hub-harbor.md` (Worker B)
  - `plans/03-hub-rooftops.md` (Worker C)
  - `plans/04-combat-mocap-boss.md` (Worker D)
  - `plans/05-ui-hud-audio-music.md` (Worker E)

### 11 Dec 2026 — prompts 2–3: Mixamo links for the move-slot table, and host the test
- **Links:** every slot was checked against Mixamo's own search, which works without logging in.
  - Clip names were confirmed one by one.
  - Mixamo has no parry clip.
  - Some names would steal another slot: "Jumping" and "Jump Over" take jump; "Run To Rolling" and "Sprinting Forward Roll" take run; "Punch Combo" takes punch.
  - "Stunned" and "Picking Up" match no slot.
  - Safe file names were given to the user.
- **Online at stuntmaster.nesirmuradov.com:** a new Worker, "kai-stunts", with the custom domain set in `wrangler.jsonc`.
  - The 11 clips are baked into `assets/mocap/clips.json` (346 KB, against 5.9 MB of FBX).
  - Raw Mixamo FBX files are never uploaded, because Mixamo's terms don't allow handing out the raw files.
  - The game loads the baked file whenever the drop folder isn't there. `?baked` forces it locally.
  - Three.js is minified in the upload.
  - Checked live in headless Chrome: baked clips, 20 moves, 60 fps, 0 FBX requests, combo and K.O. work. The FBX address returns 404.
- **Noticed:** another tool (Orca workers, "Wave 1") is adding hub-district files here: `src/world/district-api.js`, `src/world/districts/`, `src/game/missions.js`, `src/game/save.js`, plus extra slots in `clip-names.js`. They aren't wired into `main.js` yet. The upload copies `src/` as it is, so those files are online too, but unused.

### 11 Dec 2026 — prompt 4: "design each map with Claude or ChatGPT, then feed it into the plans"
- **Choices made by the user:** the outside AI gives back a picture plus measurements. It improves the current maps rather than starting fresh. Area 1 goes first, to test the loop.
- **Added:** `plans/maps/README.md` (the loop) and `plans/maps/01-backstreets/brief.md`, a paste-ready brief with:
  - Kai's real limits from `config.js` and `player.js`
  - the camera rule
  - every built piece of the street corner in map numbers (E = x, N = −z)
  - the zones, missions, seals and buns
  - a fixed answer format
- **Ledge grab range checked:** the code allows a ledge top 1.45–2.45 m above the feet at the moment of the grab. Allowing for the jump, the brief uses 1.6–3.4 m above the takeoff floor. There's no fall damage. Drops over about 2.2 m give a heavy landing.
- **Found:** `plans/01-hub-backstreets.md` puts the Container Yard (x −24..−4, z −36..−13) on top of the built west back building (x −15.5..−3.5, z −23..−13) and the back wall (z −27..−23). The brief asks the outside AI to fix this.
- **Next:** the user runs the brief and drops `answer.md` and `map.png` into `plans/maps/01-backstreets/`. Then Claude checks it and updates plan 01.

### 11 Dec 2026 — prompt 5: "do the rest, then I'll provide all of them"
- **Added:** `plans/maps/02-harbor/brief.md` and `plans/maps/03-rooftops/brief.md`. They use the same rules and answer format as Area 1, and their zones and missions come from plans 02 and 03.
- **Harbor:** indoor rooms need south walls and ceilings as cutaways. The water is at H −2.2, and falling in sends Kai back to the checkpoint. The pier has open edges for ring-outs. The brief also asks for the crane path, its speed, and the hand-off gaps.
- **Rooftops:** H 0 is the start roof. The area must climb north and upward (because of the camera), and gaps over a drop are 2.2 m or less. There's a checkpoint before each risky stretch. The brief also asks for a side view.
- **Note:** collapsing planks, moving lifts, ring-outs and props exist only as builder data (Wave 0). Kai can't ride or trigger them in play yet. That's Worker D's job (plan 04).
- **Next:** the user runs all 3 briefs and drops `answer.md` and `map.png` into each folder. Then Claude checks each one and updates plans 01–03.

### 11 Dec 2026 — prompt 6: "answers, maps and new mocaps added; check everything is ready"
- **Map answers read:** all 3 (`answer.md`, `map.png`, plus `side.png` for Area 3). Every route was checked against Kai's limits, and all fit. Findings are in `plans/maps/CHECK.md`:
  - 2 camera fixes in Area 1: the yard behind the 11 m back wall, and the slide nook behind the ice house
  - "fade any mesh" has to become named cutaway groups
  - chained wall kicks still need testing in the game
- **New mocaps:** 11 Mixamo files (Walking, Climbing Ladder, Knocked Down, Getting Up, Hard Landing, Falling Idle, Falling To Roll, Fighting Idle, Cross Punch, Inward Block, Vault One Hand).
  - They were saved into `assets/mocap/`, not the drop folder `games/mocaps/`. So the local game doesn't see them, and they aren't in `manifest.json` or the baked `clips.json`.
  - Every name matches a move: walk, ladder, knockdown, getUp, land, fall, roll, guard, punch2, block, vault.
  - roll, block and vault aren't used by the code yet (Worker D).
- Nothing changed in the game. Waiting for the user's "go".

### 12 Dec 2026 — prompt 7: "go"
- **Mocap:**
  - Moved the 11 new clips from `assets/mocap/` to the drop folder `games/mocaps/` (22 files now). Ran the sync, which gave 22 slots in `manifest.json`, and the bake (`clips.json` is now 606 KB).
  - **Checked in headless Chrome:** 22 clips and 25 moves load from both the drop folder and the baked file, with no errors.
  - **Screenshots:** the ladder climb uses the Climbing Ladder clip now, not the hand-made stand-in. A thug knockdown and get-up also work.
- **Maps into the plans:** in `plans/01`–`03`, the old sections 3–5 (map, missions, camera) were replaced by one section, "Map, missions and camera (locked 12 Dec 2026)". It covers:
  - build from `plans/maps/0X/answer.md`
  - how map numbers become game numbers (x = E, z = −N, y = H)
  - "fade" becomes named cutaway groups plus zones
  - the fixes (Area 1: the back wall and market gates at N 27–35, the ice house in front of the slide nook, and keeping `level.js` exactly)
  - what needs Worker D first, and what to test in the game
- The acceptance criteria are now section 4, and every route in the answer is a test. Plan 01's ledge rule was aligned to 1.6–3.4 m. `PLAN.md` notes that the maps win where they differ.
- **Git:** everything was saved in one commit (the hosting tools, baked clips, map briefs, answers and checks, and the updated plans). Following the user's rule from Delivery Artist and this repo's earlier commits, there's no co-author line.

### 12 Dec 2026: Orca thread 1, "make Area 1 playable" (branch orch/area-1-thread-1)
- **Open it:** `index.html?area=1` (add `&test` for silent, no title). R restarts the whole area. The old test street is still the default and is unchanged (same 21,296 vertices, 3 thugs, 4 dragons, 51 colliders).
- **New files:**
  - `src/world/districts/backstreets.js`: the whole area, built from `plans/maps/01-backstreets/answer.md`. The street corner is copied line for line from `level.js`. The only changes to old pieces: the back wall is split into X23 and X24 around the 3 m passage, the awning is a cutaway while Kai is under it, and the old skyline is moved outside the map (it stood inside the new yard and market).
  - `src/world/districts/backstreets-tex.js`: two drawn signs (the cinema marquee and the tea-market sign), cut to a few flat colours like the other textures.
  - `src/game/area-runtime.js`: the missions in order, thug groups spawned per mission (never more than 3 fighting), shutters that slide down, the kick-down ladder, checkpoints, buns, the relay, Film Reel 1, the harbor exit and the clear screen.
  - `src/game/music.js`: the user's tracks in `assets/music/` (committed as they are). Title on the title screen, backstreets in play, boss from the Bruiser's arrival until he falls, wrap once on the clear screen. 1.2 s cross-fades, at 0.55 of the effects volume. It follows the mute rules (M, `?mute`, `?test`) and starts after the first key. A missing file means silence. The old street plays backstreets too. Harbor and rooftops aren't wired yet.
- **Small hooks in existing files:** `main.js` (load the area, spawn thugs on request, smash and KO hooks, music), `player.js` (respawn at the area's checkpoint; losing all health goes back to it), `thug.js` (optional size, health, speed, punch and weight, with the old values as defaults), `body.js` (the Iron Vest Bruiser look), `hud.js` (objective line, director messages, the clear screen).
- **Missions:** beat the plaza pair, then the market trio (opens both shutters, saves C2), then the yard sentries (arms the relay), then smash the relay (drops ladder L5, brings the Bruiser and 2 helpers), then beat the Bruiser (drops the reel, opens the harbor gate). Reaching the gate with the reel shows "AREA 1 CLEAR" with time, seals, takes and a grade. A gold marker points to the next goal.
- **Camera:** named cutaways for the back wall and market gates (N 27 to 35, below H 6), the ice-house roof over the slide nook, the cold-store roof over the yard strip east of the gate, the duct, the catwalk, both lantern strings, the cinema canopy, the tea-shop roof furniture (when Kai is behind the shop), the noodle and fish stalls, the tin shed, the container stack, the kick walls, roofs R1, R2 and R7, and the dye cloth. A survey of the answer's camera spots checked the rest; Kai stays visible on the fire escape, the booth, the deck, the containers and the exit lane. The corner building X18 and lift house R5 were added in review round 1 (see below). Faces that point north are never seen by this camera, so new boxes skip them.
- **Checked headless (76 scripted checks, all passed):** every row of the main route, all 8 seal routes, the market return loop and the ground approach, the optional roof lap, both bun crates, the roof bun, checkpoint respawns (health and falling), the encounter order, the Bruiser and the exit. 60 fps throughout. About 24,800 vertices (budget 36,000). Screenshots: `design/area1-*.png`.
- **Found:**
  - Kai's real jump peak is about 1.27 m, not 1.35 m (frame stepping trims it). So the fruit stall (+1.30 m) can't be jumped onto, in the test street too. Area 1 adds a low crate beside the stall as a step. The test street still has this.
  - Ladders can't be climbed down from the top (the climb only starts from below). So "R7 down L5" is a 10.4 m drop with a heavy landing. L5 works going up.
  - Seal 7's shaft works: 5 wall kicks of about 1.2 m each.
  - 34 baked lights (plan 01 asks for 28 or fewer) and the bake takes 40 to 57 ms at load (plan 01 asks for 30 or less). Frame rate is unaffected.
  - From the annex roof Kai could hop over the shut return gate into the yard before the market fight and get stuck. An invisible stop above the gate (H 6 to 11) closes it; it doesn't block the passage once the gate is open.
  - Small differences from the answer: the far kerb stays 0.9 m like the corner's (the answer says 0.35 m), and the market shutter hides by sliding down rather than by the back-wall cutaway.
- **Not done yet:** progress doesn't survive a page reload (seals and the area clear are saved, mid-area progress isn't). Not played by a person; the music hasn't been heard (only checked that it loads and switches).

### 12 Dec 2026: Orca thread 2, "shared engine and combat for Areas 2 and 3" (branch orch/stage-2-engine)
- **Open it:** `index.html?area=lab` is a grey-box test lab with every new piece (add `&test` for silent, no title). `&boss` starts in Master Leung's arena, `&bosshp=9` shortens his fight, `&twins` adds the Area 2 Twin Suits. `&drop=knockdown,block,...` removes clips, to check that every move still falls back cleanly.
- **New keys:** hold U or E to guard. Tap it just before a punch lands to parry.
- **New files:**
  - `src/game/dynamics.js`: moving platforms, collapsing planks, water, ring-outs and fall zones. Every area gets it. It does nothing when a level has none of these, so the old street and Area 1 are untouched.
  - `src/game/props.js`: the stool and the clay pot.
  - `src/game/boss.js`: Master Leung, and a helper for the Twin Suits.
  - `src/game/lab-runtime.js` and `src/world/districts/lab.js`: the lab.
- **Builder (additive only):**
  - `platform()` takes `travel`, `speed`, `hold` and `holdEnd` for stop-to-stop paths. It can also start when Kai boards (`startOnBoard`) or stay locked until unlocked (`locked`), for T3's interlock. Without `travel` it swings as before.
  - New `water(x0, z0, x1, z1, y)` and `fallZone(x0, z0, x1, z1, yBelow, yAbove)`.
  - `ringOut()` takes an optional lower height too. Floor below a roof edge can then stay walkable, and a valid landing below stays safe.
  - A box tagged `'vault'` can be vaulted.
  - Areas pass `W` in their level object, as Area 1 does, so the dynamics can find the lists.
- **Moving platforms:**
  - Each step, a platform moves first and Kai, if he is standing on it, is moved by the same amount. So there's no slipping, and jumping off adds no extra speed.
  - A ledge hang on a platform moves with it.
  - Thugs are never carried. Their "is there floor ahead" check ignores platforms, so they don't step onto one.
  - The lab copies R3 (12 m at 2 m/s, 2 s holds, 16 s cycle) and T3 (4.5 m at 1.5 m/s, 2 s holds, 10 s cycle).
- **Planks:** a plank shakes (with a creak) for 1.0 s after Kai first steps on it. Then it drops out of collision (with a crash) and comes back 4.5 s later, but never while Kai stands inside its space. Retrying from a checkpoint resets them.
- **Ring-outs and water:**
  - A thug in a ring-out box, below its height, or in the water is out at once. The screen says "RING OUT!" and the combo goes up by 2. It goes through `onKO`, so missions count it.
  - A thug already knocked out by the hit that carries him over the edge is counted only once.
  - Thugs could never be knocked off anything before, because their edge check stopped all movement. Now a knocked-back thug may cross an edge only where that edge leads to a ring-out or water. Area 1's roofs work as before.
  - Kai in the water, or below a fall zone's height, goes back to the last checkpoint and a take is added. This never happens on a ladder, a ledge or during a vault.
  - The water is a dark, gently moving surface with glints, updated about 20 times a second.
- **Enemy types:** these are defaults per body style. Anything written in a thug's own definition wins, so the Area 1 Bruiser keeps his stage 1 numbers.
  - **Red Fist:** unchanged.
  - **Suit Enforcer:** 5 HP and 1.85 m/s. He blocks Kai's first front punch of an exchange 40% of the time ("BLOCKED!", one roll per punch). Kicks, slides, drop kicks, props and a parry are never blocked. A quick follow-up punch gets through.
  - **Iron Vest Bruiser:** 8 HP, 1.18x size, 1.15 m/s. He shrugs off the first jab of a chain without flinching (super-armour). His swing is slow (about 0.65 s of warning, against 0.48 s for a Red Fist) and does 20 damage.
  - **Twin Suits:** `spawnTwinSuits()` makes two Suits with the boss flag and one shared boss bar.
- **Guard and parry:**
  - Guard takes 70% less damage (12 becomes 4) and Kai turns to face the nearest thug.
  - A guard press within 0.18 s before a punch lands is a STUNT PARRY: no damage, a 90 ms freeze, a cyan and gold flash, and a clang. The attacker staggers for 1.1 s, and the next hit does double damage and floors him.
  - Guard uses the Inward Block clip (raised, then held), or the Fighting Idle clip when that's missing.
- **New clips now played:**
  - **Knocked Down:** used for thug knockdowns and K.O.s. A thug already on the floor stays down. Without the clip, the old hitHeavy plus lying pose is used.
  - **Falling To Roll:** used on a hard landing while moving. The roll never carries Kai off an edge.
    - It lasts about 0.83 s, but after 0.4 s it can be cut into a jump or an attack. The old heavy landing locks Kai for 0.42 s.
    - Landing without a direction held, or without the clip, gives the old heavy landing.
  - **Vault One Hand:** used when Kai runs (above 3.8 m/s for 0.2 s) into a box tagged `'vault'` that is 0.75 to 1.25 m high and up to 1.4 m deep, with room to land. It's opt-in by tag, so Area 1's crates and kerbs still block as before.
- **Props:** punch next to a stool or pot (within 1.1 m) to pick it up into the punching hand. Punches then reach 1.45 m and hit heavy for 2. It breaks after 3 hits.
- **Master Leung:** his phases change at two-thirds and one-third of his health (16 and 8 of 24).
  - **Phase 1:** a 2-hit punch (0.55 s warning) and a Martelo kick (0.5 s warning, 18 damage) with a 0.85 s opening after it. He blocks a third raw punch in a row. His punches can be parried.
  - **Phase 2:** he taunts and calls 2 Red Fists once. He adds a leaping drop kick: a flashing square marks the landing, then a 2.6 m shockwave ring runs along the floor (15 damage, jump over it).
  - **Phase 3:** the helpers leave and he moves faster (2.1 m/s). He chains punch, cross and kick with shorter pauses, mixes in delayed leaps and stops blocking.
  - **Final blow:** a freeze, he stays down, and Film Reel #3 drops.
  - He stays inside the court rectangle he's given, and he's floored after 5 hits in a row.
  - He has his own look (`bossLeung` in `body.js`): a white tunic with gold frogs and cuffs, a black sash, a grey topknot and a beard. The HUD gets a boss bar at the bottom.
- **Small hooks in existing files:**
  - `main.js`: guard keys, the two new systems, a blocked punch result, ring-out K.O.s, the lab and the boss bar.
  - `player.js`, `thug.js`, `moves.js` and `physics.js`: as described above.
  - `hud.js`: the boss bar only.
  - `area-runtime.js`: `reelMesh` is exported so the lab can reuse it.
  - `audio.js`: creak, plank drop, splash, block, parry, prop break, shockwave and taunt.
  - `fx.js`: splash and parry particles.
- **Checked headless:**
  - **74 lab checks, all passed:**
    - Kai rides each platform for a full cycle, grounded on every frame, with no drift, and jumps on and off at both stops. The camera follows. A ledge hang on the lift rises with it.
    - The planks fall and come back.
    - Thugs are rung out in the water and off the roof. A thug knocked out by the hit itself counts as one K.O.
    - Walking the lane past the roof pit to the arena costs no take.
    - Kai respawns at the checkpoint, with one more take.
    - Guard cuts 12 to 4. A parry staggers the thug.
    - A prop breaks after 3 hits.
    - Each archetype behaves as described.
    - Leung goes through all 3 phases and drops the reel.
    - Thugs don't ride platforms.
    - Every fallback works with the clips removed.
    - It runs at 60 fps.
  - **Stage 1's 76 Area 1 checks still pass.**
  - **The default street is unchanged:** 21,296 vertices, 51 colliders, 22 lights, 7 zones.
  - **No console errors.**
  - **Screenshots:** `design/stage2-*.png`.
- **Changes Area 1 players will notice:** its Suits now block sometimes, and are a little tougher and faster. Its Bruiser shrugs off the first jab. Guard, parry and the Knocked Down clip work there too. The route and mission checks are unaffected.
- **Not done yet:**
  - The stool or pot isn't dropped when Kai is hit.
  - No `bossTaunt` or `bossSpecial` clips exist yet (the code uses them when they're dropped in).
  - Not played by a person; the new sounds haven't been heard.
### 12 Dec 2026: Orca thread 1, Neon review round 1 fixes (branch orch/area-1-thread-1)
- **Fixed:**
  1. Music came back while muted. `Sfx.unlock()` no longer resumes the audio while muted, and `Music.sync()` sets the music bus to 0 while muted (back to its level on unmute). This was also true on the old test street.
  2. The corner building X18 hid Kai on the M3 catwalk. It's now cutaway group `cornerX18`, with its two street windows, hidden while Kai is at E 12 to 18.5, N 9 to 16, below H 8.
  3. A slide into the M14 duct could trap Kai under it for good. In `player.js`, while there's no headroom and the slide has slowed below 1.8 m/s, Kai keeps crawling at 1.8 m/s in the direction he faces. He also turns faster (3 instead of 1.2 rad/s), so he can steer out if he faces a wall. This works for any future low gap. Slides on open floor are unchanged (same 3.5 m).
  4. Pressing M on the title screen started the title music. M is now handled before the audio unlock, on the title too. There's no "SOUND OFF" note on the title screen.
  5. Lift house R5 hid Kai on the 1 m strip of R4 behind it. It's now cutaway group `liftR5` (N 53 to 54.5, below H 11), so it still shows while Kai stands on top at S8.
  6. Floating decorations: the back-wall window that hung in the open M22 passage moved onto X24 (E 16). R7's south windows now hide with `roofR7`. The shed door and lamp box hide with `shed` (the baked lamp light stays).
  8. The long gate toast is now "MARKET AND ALLEY GATES OPEN" (300 px down to 189 px). Every area toast now clears Kai's health bar at 427x240. The widest is "CLEAR THE YARD SENTRIES FIRST" at 202 px.
- **Not changed (user's call):** item 7, the light count (34) and bake time.
- **Checked headless:** 21 new checks in `.shots/a1/mkreview.mjs` (git-ignored): 14 world checks and 7 audio checks. On the old code 15 fail; the other 6 are controls that pass either way. On the new code all 21 pass. They cover: Kai never fully hidden on the catwalk or the floor behind X18 (also just outside the cutaway, N 16.5 to 19.5, and on the M4 deck), nor behind R5. Slides from E 26.5 to 31 heading east, and from E 36.5 to 33.25 heading west, never end under the duct. Starting stopped under the duct facing either wall, holding west gets Kai out. All toast widths fit. The audio checks run in a Chrome that allows sound without a click: M on the title, keys while muted, and unmuting, on both `?area=1` and the old street. A crawl that faces a wall needs a direction key to get out. The 76 route and mission checks still pass. The default street is unchanged (21,296 vertices, 3 thugs, 4 dragons, 51 colliders, 60 fps). Screenshots: `.shots/a1/rv-*.png`.
### 12 Dec 2026: Orca thread 3, "make Area 2 playable" (branch orch/stage-3-harbor)
- **Open it:** `index.html?area=2` (add `&test` for silent, no title). R restarts the whole area. Area 1's clear screen now says "ENTER  ON TO AREA 2", and Enter loads `?area=2` with the other switches kept.
- **New files:**
  - `src/world/districts/harbor.js`: the whole area, built from `plans/maps/02-harbor/answer.md`. That means every shape in section 2, both ladders, the crane R3, the water at H −2.2, every point in section 5, the camera zones and the cutaways.
  - `src/ps1/tex-harbor.js`: the 6 Harbor textures from plan 02 (kitchen tile, dining floorboards, stove, warehouse wall, pier planks, oil drum), plus the restaurant sign and a bay number board. They use the same 16-colour steps as `textures.js`, copied, because that file keeps its helpers private.
  - `src/game/harbor-runtime.js`: the missions, gates, checkpoints, Wing, the boss fight, the reel and the exit.
- **Small hooks in existing files:**
  - `main.js`: loads `?area=2`, plus the Enter-for-next-area hook on a clear screen.
  - `hud.js`: the clear screen takes an optional reel line (Area 2 says "FILM REEL 2 IN THE CAN") and an optional next-area line. Area 1's clear screen is otherwise unchanged.
  - `area-runtime.js`: `bunMesh` is exported, and Area 1's clear screen offers Area 2.
  - No changes to `thug.js`, `dynamics.js`, `music.js`, `player.js` or `level.js`. The music needed no change: the runtime asks for `harbor`, `boss` and `wrap` by name.
- **Missions, in order:**
  - Beat the dining pair, then the kitchen pair. Those four K.O.s open the cold-store shutter K11.
  - Slide under the two pipes, then beat the bay trio. That arms the fuse box F.
  - Smashing F opens the freight shutter W7 and the service door W3 back to the dining room, and saves CP2.
  - CP3 saves on the first step into the warehouse, on the floor or on the rafters.
  - Beat the hall pair. That arms the cage lock Q.
  - Climb W16, W17, R1 and R2, ride the crane, and smash the lock. Wing walks out and kicks ladder L1 down.
  - The Twin Suits (one boss bar) and the Iron Vest Bruiser spawn on the floor and wait for Kai to come down.
  - The last boss K.O. drops Film Reel 2 where he fell and opens the pier gate W10.
  - The freight lift needs the reel, then shows "AREA 2 CLEAR" with time, seals, takes and grade.
  - The pier pair is optional.
- **Encounter rules:**
  - Each group spawns only when the one before it is beaten and Kai is in its room. That includes the case where he's already standing there when the group before it falls.
  - So only one group is ever active, and never more than 3 thugs at once.
  - If Kai reaches the cage by the rafters first, the lock says "CLEAR THE HALL FLOOR FIRST".
  - Losing all health during the boss fight puts the living bosses back on their marks, with a short pause before they attack.
  - Falling in the water costs a take and goes back to the last checkpoint. Gates, the reel and K.O.s are kept.
- **Music:** harbor in play, boss from the lock smash until the last boss falls, harbor again, and wrap on the clear screen. It follows the same fades and mute rules as Area 1.
- **Look:**
  - Warm lamps in the dining room and kitchen, an orange stove glow, a blue cold store, sodium lamps in the bay, green-gold pendants in the warehouse and sodium lamps on the pier. The lighting is baked as in Area 1.
  - The boss court is painted on the warehouse floor.
  - The harbor fog colour is used in Area 2 only. The sky dome stays as built.
  - Wing has his own look (cream vest, work trousers, grey hair). It's added to the body styles at run time, so `body.js` is untouched.
- **Camera:**
  - Each room's south wall and lid is its own cutaway group with its own hide area: `dining`, `kitchen`, `coldFront`, `coldLid`, `bay`, `hall`, `hallNorth`, `bayNorth`.
  - The next room is hidden ahead of time at each doorway.
  - Overhead decks (the rafters, the catwalk, R4, the crane, the cage front and lid) hide while Kai is below them or up to 6 m north of them. From the floor the camera's line passes under them that far. They never hide while he's just south of them, so the B10 lip and the R4 deck stay in view for the grab and the L1 climb.
  - Walls the following camera can line up behind, seen edge-on, are cutaways too: the dining west wall, the cold-store side walls, the hall east wall over the freight door, and the thin rafter hangers.
  - The surface under Kai is never hidden.
- **Changes from the answer:**
  1. The B10 catwalk's south edge is a 0.95 m deep front beam with the same 5.6 m top. As a thin 0.3 m slab, Kai bumped his head on its underside from B9 before his hands reached the lip.
  2. The cage lock's hit box reaches into the cage panel, where Kai's fist actually lands.
  3. The pier lamp posts sit off the answer's walking lines at N 38.5 and N 40.
  4. "R4 → W1 via L1" is a 5.45 m drop, because ladders still can't be climbed down from the top (the stage 1 limit). Climbing up L1 works.
- **Checked headless (104 Area 2 checks, all passed; `.shots/a2/runall.sh`, git-ignored):**
  - **Every route row in the answer's section 6:**
    - the main path (all 18 rows)
    - the return loop and the alternate ascent
    - all 8 seal routes
  - **The risky moves:**
    - The seal 5 shaft takes 6 wall kicks and finishes on top of W18 (+6.85 m).
    - The canopy bounce lands on the wheelhouse (+2 m, 0.5 m gap).
    - Both crane hand-offs work (1.5 m jumps at the east and west stops), both ways.
    - Kai is carried on every frame of the ride.
  - **The missions:**
    - the encounter order and the 3-thug cap
    - the fuse and lock refusing early
    - the boss bar switching from TWIN SUITS to IRON VEST
    - the reel and W10
    - a ring-out into the water
    - the water and health respawns
    - the lift refusing without the reel
    - the clear screen and its music
  - **Pickups:** all 4 buns, and picking up the stool.
  - **Camera:**
    - A survey of 2,644 standing spots, plus the crane at both stops, found Kai never hidden and the surface under him never hidden.
    - A per-frame watch over about 17,000 frames of the route runs found no frame with Kai fully hidden. It uses rays from the camera to his head, chest, feet and both shoulders.
  - **Numbers:**
    - 60 fps in the dining room, the boss fight and on the pier.
    - 17,150 vertices (budget 38,000).
    - 27 baked lights (budget 30).
    - The bake takes about 30 ms (budget 35 to 40).
    - No console errors.
- **Neighbours still work:**
  - Stage 1's 76 Area 1 checks all pass.
  - The lab passed 73 of 74. The one failure ("Leung phase 3 chains punch, punch, kick") passed on two reruns. It depends on a random choice, like the phase 1 parry check that was already flaky at stage 2.
  - The default street is unchanged: 21,296 vertices, 51 colliders, 3 thugs, 4 dragons, 7 zones, 60 fps.
- **Screenshots:** `design/area2-*.png` (start, kitchen fight, cold-store slide, loading bay, crane ride, cage, boss fight, pier and lift).
- **Not done yet:**
  - Ladders still can't be climbed down.
  - Mid-area progress isn't kept over a page reload (seals and the clear are saved).
  - The sky dome keeps Area 1's colours.
  - Not played by a person, and the music hasn't been listened to.

### 12 Dec 2026: thread 2, review round 1 fixes (branch orch/stage-2-engine)
- **Rising platforms:** a rising platform that meets Kai's feet (he has just jumped off it, or is landing on it) now lifts him onto its top. Before, he was thrown about 2.8 m sideways off the lift.
- **Falling planks:** they tip over around their own centre. Before, they swung around the world origin; on the east side (Area 3's E2–E4) they flew upward.
- **Hanging from a moving platform:** a hang on a platform that is going down lets go when Kai's feet reach the floor, and he stands there.
  - Dropping from any ledge (S) now never puts Kai below the floor under him. Before, a low ledge could drop him through the world.
- **Master Leung:**
  - He only starts the duel when Kai is on his own level (within 0.8 m up or down), so walking under Area 3's court doesn't start it.
  - His landing square goes away when a hit cuts his leap short.
- **Missing clips:**
  - Without the Punching clip, Kai's jab and the thugs' swing come from the Cross Punch (or else the kick).
  - Without the kick clip, Kai's kick becomes the cross, and Leung picks another strike.
  - No more errors with `&drop=punch` or `&drop=kick`.
- **Body push:** walking into a thug no longer shoves him off an edge. At an edge, Kai takes the whole push. Only hits ring thugs out.
- **Tests:** the two Leung checks that sometimes failed now fix their random rolls. 10 new checks cover the fixes above.
- **Result:** 84 lab checks and 76 Area 1 checks pass, the boss checks passed 3 runs in a row, and there are no console errors.
### 12 Dec 2026: Orca thread 4, "make Area 3 playable" (branch orch/stage-4-rooftops)
- **Open it:** `index.html?area=3` (add `&test` for silent, no title, and `&bosshp=9` to shorten Master Leung for a test). R restarts the area. Area 2's clear screen now says "ENTER  ON TO AREA 3".
- **Merged first:** `orch/stage-3-harbor` with the stage 2 review fixes (rising lift, plank pivot, Leung intro height, edge shove).
- **New files:**
  - `src/world/districts/rooftops.js`: the whole area from `plans/maps/03-rooftops/answer.md`. That means every shape and ladder, the lift T3, every point, the camera zones, the cutaways, the fall zones and the ring-out edges.
    - Every roof is a building that reaches down to a street far below (H −24, out of reach). So nothing can pass under a roof, and the gaps between buildings are real drops.
    - Floating pieces keep the answer's real bottoms: the alley cloth, the duct, the boards, the bridges, the sign walk and the lift.
  - `src/ps1/tex-rooftops.js`: plan 03's 6 textures (scaffold wood, crane steel, cedar tank, AC duct, hotel board, cinema board), plus a tar roof and the summit marquee. All 16 colours. The sign names are our own: JADE MOON HOTEL, PALACE CINEMA and "KAI · MIDNIGHT STUNT" on the marquee.
  - `src/game/rooftops-runtime.js`: encounters, generators, ladders, checkpoints, the lift, the duel, the reel and THE END.
- **Small hooks in existing files:**
  - `main.js` loads `?area=3`. The airborne seals S1 and S3 have their own radius round their centre, tested against Kai's body swept from one step to the next. A respawn jump doesn't count as a sweep.
  - `boss.js`: `Leung.reset()` puts him back on his mark (full health, phase 1, waiting). His phase 2 helpers are reused instead of new ones being made each attempt.
  - `harbor-runtime.js`: the one-line "ON TO AREA 3".
  - No changes to `thug.js`, `dynamics.js`, `player.js`, `hud.js`, `music.js` or `level.js`. The music needed no change: the runtime asks for `rooftops`, `boss` and `wrap` by name.
- **How it plays:**
  - **Encounters by roof:** stepping onto a fight roof shows a director warning and a "!". The pair arrives about 1.3 s later. Leaving during the warning cancels it.
    - Only the roof Kai is on is active. A group on another roof is suspended: it patrols at home and sees nobody until he comes back. So no more than 3 thugs ever fight at once (Leung plus his 2 helpers is the most).
    - The terrace pair (the gauntlet: an Iron Vest and a Suit) waits for both generators, even on a return visit.
  - **Generators:** G1 on the scaffold and G2 on the hotel can only be smashed once their guard pair is down. G1 drops ladder L1. Each broken generator lights one half of the lift indicator on the terrace. Either side can come first, and the balcony guard is optional.
  - **L3:** stepping onto its hatch on E15 kicks it down.
  - **Boards E2–E4:** stage 2 planks (shake 1 s, back 4.5 s after falling). They reset on a retry.
  - **Falls:** every open gap is a stage 2 fall zone at "the lower neighbouring support minus 0.6 m". It's worked out on a 0.5 m grid at load (171 zones), so a lip Kai stands on is never inside one, and real landings below (W9, E10, W2 under W3) stay safe.
  - **Ring-outs:** A3 west above N 13, A8 east, E6 east, W2 west and T1 south.
  - **Checkpoints C1–C8:** the last one touched wins. A checkpoint saves on safe contact within 1.5 m, or on entering its approach lane: A1 for C1, the west exit of A3 for C6, E1's board end for C2, the shaft entrance for C3, W7's run-up for C4, the sign walk start for C7, the west bridge for C8 and the lift lip for C5.
    - C1, C3 and C5 say "SLATE SAVED"; the others say "RETRY POINT".
    - C5 arms only once the gauntlet is beaten. While Kai is on the lift or the deck, or in the duel, C5 is always where he comes back.
  - **The lift T3:** locked at its low stop until both generators and the gauntlet are done. Then its first 2 s hold starts when Kai boards, followed by a 3 s rise at 1.5 m/s, a 2 s hold at the top and a 3 s descent (a 10 s cycle). On a C5 restart the empty lift goes back to its low stop.
  - **Master Leung** (stage 2 `boss.js`) appears on his mark at M when Kai boards the lift. The duel starts as Kai steps into the 20 × 14 m court. During it, an invisible stop shuts the boarding notch, and the deck kerbs have invisible stops on top, so neither knockback nor a misstep takes Kai off the deck.
    - **A failed duel** (health gone, or a fall from the cab) resets everything: Leung, his helpers, the four corner cases and their buns, the lift, the music and Kai's health from the moment the duel started. Kai is back at C5, and the gauntlet stays beaten.
  - **The reel:** beating Leung drops Film Reel #3 at his feet. Kai takes it by pressing J next to it (a prompt shows), so he can still walk past it to the cab for seal 8 first.
  - **THE END:** the screen shows total time and seals for all 3 areas when Areas 1 and 2 are saved as cleared, otherwise this area's.
  - **Music:** rooftops in play, boss during the duel, wrap on THE END.
  - **The look:** night on the low roofs warming to dawn at the summit. The fog and the sky (the glow is behind the summit, to the north) shift with Kai's height. Work lamps, sign glows and two dawn floodlights are baked as in Areas 1 and 2.
- **Camera:** the answer's named pieces are cutaway groups:
  - the cloth (from below only), the flue, the duct (from the slide entry until the camera clears it)
  - the E7 gallery (by L1), the cinema board (with Kai behind it), the sign walk and the canvas (from below only)
  - the hotel board (behind it), the terrace AC box, the summit marquee, header and beams, and the four corner cases (each while Kai is just north of it)
  - The lift's guide masts have no crossbar, because the crossbar hid the rider at the top stop.
- **Checked headless: 121 Area 3 checks, all passed (`.shots/a3/`, git-ignored).**
  - **Routes (64):** every row of the answer's section 6 is scripted with real key input: arrival and scaffold, crossing and hotel, lift and finale, west first and shortcuts, and all 8 seal routes.
    - The bounce arc takes S1 in flight. The slide under the duct works, and the duct blocks walking.
    - The board run works, a board drops Kai if he stands still, and the boards come back.
    - The shaft takes 5 wall kicks (about 1.2 m each) to the top of E8 when the first jump goes at E9, and passes through S3.
    - The canvas bounce reaches the lone pier W8 (seal 6). Kai has to jump about a step back from W2's edge, or he clips the canvas's side.
    - Both lift hand-offs work, both ways, and Kai is carried on every frame. The timing is measured: a 2 s hold from boarding, a 3 s rise, a 2 s top hold and a 10 s cycle.
    - Also checked: L1, L3 and L2 going up, the falls (back at the checkpoint with a take), the buns, a health respawn and the deck kerbs.
  - **Missions and duel (55):** the warnings and their cancelling, roof suspension and return, the 3-thug cap, the generators refusing early, the K1 drop, the indicator halves, the terrace waiting for both generators, C5 arming late, the lift interlock, a ring-out off E6 counting for its group, and the notch shut during the duel.
    - A failed duel resets correctly to C5, as described above.
    - The whole duel runs to the reel with a seeded random number generator: all 3 phases, the helpers joining at two-thirds and leaving at one-third, the flashing square and the shockwave, and Leung inside the court. Walking onto the reel only shows the prompt; J takes it, and THE END plays wrap.
  - **Camera (2):** a survey of 1,787 standing spots plus the lift at 3 heights found Kai never fully hidden and the surface under him never hidden. A per-frame watch over about 7,000 route frames found no hidden frame.
  - **Numbers:** 60 fps in real time at the start, in a scaffold fight and in the Leung fight with his helpers. 13,983 vertices (budget 40,000), 25 baked lights (budget 32), and a bake of 22–39 ms across runs (budget 42). No console errors.
- **Neighbours still work:**
  - Stage 1's 76 Area 1 checks pass.
  - Stage 3's 104 Area 2 checks pass.
  - The lab's 74 checks pass.
  - The default street is unchanged (21,296 vertices, 51 colliders, 3 thugs, 4 dragons, 7 zones).
  - Enter on Area 2's clear screen loads Area 3 at A.
- **Screenshots:** `design/area3-*.png` (start, alley bounce, boards, scaffold fight, hotel, lift ride, Leung fight, THE END).
- **Not done yet, or different from the answer:**
  - Ladders still can't be climbed down, so "W3 → W2 via L2" (−5), "release L3, descend to E6" (−5.2) and "E7 → E1 via L1" (−2.6) are drops. Climbing all three ladders up works.
  - Leung's phase 1 is stage 2's 2-hit punch or kick, not the answer's "three-hit combination".
  - THE END's takes are Area 3's only, because Areas 1 and 2 don't save their takes.
  - The duel starts at N 47.5 (boss.js counts a 0.5 m margin round the court), just before the answer's N 48.
  - Started from the other wall, the shaft finishes on top of E9 instead of E8. Both are 12 m and lead on to the crown.
  - Mid-area progress isn't kept over a page reload. Not played by a person, and the music hasn't been listened to.

### 12 Dec 2026: Orca thread 3, Neon review round 1 fixes (branch orch/stage-3-harbor)
- **Fixed, all in `src/world/districts/harbor.js`:**
  1. The fuse box and the cage lock could be missed. A lunge, or a held stool or pot, overshot their hit boxes.
     - Both hit boxes now reach into the wall or the cage. They are hit triggers only, not solid.
     - F is hit from N 32.6 to 33.28 with a punch, a kick or the stool.
     - Q is hit from E −20.45 to −20.68, bare-handed or with the stool.
  2. The cage back walls R5 and R6 are now cutaway group `cageBack`. From the boat the camera no longer sits behind a close-up of chain-link, and Kai shows on R4's north strip.
  3. Two walls hid Kai from the next room north:
     - W8 is now cut away for Kai on the pier just north of it.
     - The dining screen and banquette D14/D15 are cut away for Kai in the warehouse just north of them.
  4. The crane R3 hides only for Kai on the floor, never while he hangs from its lip or climbs up.
  5. A shut gate and its wall no longer vanish in front of Kai. Hiding the next room through a doorway now waits for that doorway's gate (K11, W3, W7).
  6. Each dining lantern, kitchen pendant, the cage pendant and each pier lamp post is its own cutaway group. It hides while Kai is 0.25 to 6.5 m north of it.
  7. The pipes C4 and C5 hide only once Kai reaches them. A hazard stripe on the floor under each one stays in view.
  8. The solid 1 m rail slab on B10's grab lip is gone.
- **Checked headless:**
  - `.shots/a2/mkreview.mjs` (git-ignored) has 31 checks, one or more per finding. All 31 pass. On the old `harbor.js`, 20 fail and the camera part can't run at all.
  - The 104 Area 2 checks still pass. The camera survey now uses a 0.5 m grid: 9,756 spots plus the crane, Kai never fully hidden, and the surface under him never hidden.

### 12 Dec 2026: user test of Area 1, orchestration stopped (prompt: "Climbing in a wrong way / there are no enemies? / lets stop the orchestration for now")
- **Orchestration stopped** (Google usage ending). Stopped the Area 3 Neon review (unfinished) and the stage 5 builder (menus/HUD/audio); its unfinished work is kept uncommitted in its own copy `orca/workspaces/kai-stunts/orch-stage5-menus` on `orch/stage-5-menus`. Run notes: `~/.claude/orchestrations/2026-12-12-area-1/threads.md`.
- **Ladder climb fixed** (`src/anim/moves.js`): the Mixamo "Climbing Ladder" clip starts about 1 m to the side, with the hips already 1.8 m up, and faces the other way from every other clip. Kai floated beside the ladder facing the camera. The clip is now centred on the body, its feet put on the rung, and its hips turned half a turn. Checked headless on the test street ladder with both the baked clips and the drop folder.
- **"No enemies":** they are there. The plaza pair patrol at E −28 and −23, about 25 m west of the start, out of the camera's view, and nothing points the way. Not changed yet; needs a decision (an on-screen arrow to the current fight, or moving the pair closer).

### 12 Dec 2026: map audit, 28 feature plans, and the starting branch for the big build
**Prompts:** "audit map and level… feels small, boring… no clear guidance"; "what else can we add… at least 50 ideas"; the user's picks plus a wall run and a plot twist; "plan every feature separately"; "I want all… start from hardest"; "do everything needed before I start with Opus… dont get limited by the map size, feel free to expand."

**The audit (read from the data, not played)**
- The maps are thin, not small. The camera shows about 10 m across.
- Main paths: 231 m (Area 1), 203 m (Area 2), 165 m (Area 3). That's 33 to 46 s of running each.
- Enemies: 11, 14 and 10, in four or five clumps. Longest stretches with nobody: 59 m, 42 m, 53 m.
- Only 43%, 52% and 28% of each map is near its main path.
- Area 1's first thugs are 24 m to the left of the start, off screen. Then the path runs back past the start.
- Guidance is one line of text for 4 s and a cone that floats over the goal itself. There is no screen-edge arrow.
- The cause is mostly the briefs: they asked for about 10 thugs, hidden seals and loops.
- **Four fixes to do first:** a screen-edge arrow with a camera pan to the goal; a coin trail along each main path; start Area 1 at the west end with thugs in view; 25 to 30 enemies per area, still never more than 3 at once.

**The user's decisions**
- **The plot twist.** The game must feel like a plain hero story. Only the ending reveals it was a movie set. So no film words (cut, take, director, reel, stunt…) may show before the ending. This reverses the open film-shoot premise in `PLAN.md`. Full plan: `plans/features/01-plot-twist.md`.
- **A wall run** like Prince of Persia, with a kick off the wall.
- **26 picked ideas,** with notes: lots of breakables even if they drop nothing; a vending machine that drops cans when punched; rain on the last boss fight, then sunrise, with the last fight high up; a train; a moving car; the dojo after the game is finished.
- **Build all 28,** biggest and most gameplay-changing first; outfits and extras last.
- **The maps may grow.** Don't be limited by today's bounds.

**What was written**
- `plans/features/`: 28 plans, `00-shared-rules.md` and `README.md` (the build order and "Start here"). They are designs from reading the code. Nothing in them is built or tested.

**What was made ready**
- Branch `build/features`, from `orch/stage-4-rooftops`, plus the ladder fix (`61d4728`) and the unfinished stage 5 menus (saved as `219f303` on `orch/stage-5-menus`, then merged).
- Checked in the browser, silently: Areas 1, 2 and 3 load with their first mission and no console errors, before and after the menus were brought in. The title menu opens.
- The old check scripts were copied from git-ignored `.shots/` folders (some only in Orca worktrees) into `tools/checks/`, with paths and addresses changed to match. See `tools/checks/README.md`.
- **Checks on the starting branch, rerun from `tools/checks/`:** Area 1 78 pass, Area 2 104 pass, Area 3 121 pass, lab 74 pass. No fails. One lab check (parrying Leung's punch) failed once and passed on a rerun, so it is sensitive to timing.
- `main` was not changed. Nothing was put online.

**Open with the user (defaults are in the plans)**
- The cover title. "Kai: Midnight Stunt" and the `stuntmaster` address give the twist away. Suggested: "MIDNIGHT FIST" until the ending.
- Whether "moving car" means a car chasing Kai (planned) or Kai chasing a car.
- Whether the dojo unlocks at the ending (planned) or is simply built last.
- Whether film mode switches on by itself after the ending.

### 12 Dec 2026: build step 0, the groundwork (branch build/features)
**Prompt:** "Work in games/kai-stunts on branch build/features … Do step 0, then the plans in order, one at a time … The maps may grow. Leave main alone and put nothing online."

**Before:** all old checks pass (Area 1 76, Area 2 104, Area 3 121, lab 74). Size: Area 1 24,770 vertices, Area 2 17,154, Area 3 13,983, lab 7,116; 60 fps in each.

**Built**
- **One check runner:** `bash tools/checks/run-all.sh` runs the four old sets and every feature folder (`tools/checks/f*/run.sh`), about 6 minutes. `old` or `new` runs half. The lab runs alone at the end; Leung picks punch or kick at random, so his parry check gets one retry.
- **Save file version 2** (`save.js`): coins, moves, shop, costume, finished, filmMode, dojoBest, jobs, spots, wreck. The same storage key; an old save loads with the new fields empty and keeps its progress. Coins are capped at 9,999. New helpers: `addCoins()`, `markDone()`.
- **Plan 01 part 1, the strings file** (`src/game/strings.js`): film line → cover line for every shown line found (DIRECTOR → MEI, FILM REEL → RED TIN, CUT! PRINT IT! → CLEARED!, CUT! BACK TO ONE → GET UP, KAI!, ACTION! → GO!, TAKES → KNOCKDOWNS, the title → MIDNIGHT FIST …), plus word rules for anything else. `font.js` runs every drawn line through it, so nothing can slip past. New text uses `T(cover, film)`.
  - **Film mode stays ON by default** (the safety rule in the build order) until the reveal (step 19). `?film=0` shows the cover story; `save.filmMode` null means "the default".
  - Mei has her own radio portrait. The takes badge shows only in film mode. The reel is a red tea tin with a gold lid when film mode is off. The rooftop marquee reads KAI · MIDNIGHT FIST / LAST SHOW TONIGHT.
  - **Plan 01 was wrong about one thing:** there are no slate checkpoint meshes in the game, so there was nothing to swap for lanterns.
- **Coins** (`coins.js`, first part of plan 25): gold discs, 1.2 m pickup, saved the moment they're picked up, a counter under the seals for 2 s. A K.O. drops 3 (a boss 10); dropped coins hop out, land and vanish after 12 s.
- **Coin trails** (`trails.js`, audit fix 2): coins every 2.2 m along each main path, snapped to the floor, none in walls or over gaps. Area 1 80, Area 2 74, Area 3 54. The points come from the old route checks.
- **Goal arrow and pan** (`guide.js`, audit fix 1): a gold arrow with the distance at the screen edge while the goal is off screen; a 1.8 s camera look toward the goal (at most 12 m away) when a new mission starts, only if nobody is fighting. Each area runtime now sets `goal` in its `updateGuide()`.
- **Area 1 starts at the west end** (audit fix 3): E −36.5, N −5, facing east, with the plaza pair in view; C1 moved with it; the opening line says "RIGHT AHEAD". The path no longer runs back past the start. The cinema front (a south face) sits right along the first stretch, ready for plan 02's teaching wall.
- **More enemies** (`extras.js`, audit fix 4): Area 1 26, Area 2 28, Area 3 26 in all (mission thugs, bosses and extras). Extras stand in ones and twos on the checked routes and spawn when Kai is within 14 m on the same level (some wait for a mission to be done). They count for no mission and pay 3 coins.
  - **The cap of 3 is now real** (`thug.js`): a patrolling thug only joins in while fewer than 3 are fighting (`game.engagedCount()`).
- **Scripted moments** (`moments.js`, plan 15's tool): a set path with timed moves, a camera shot (used only with a clear line of sight, never a cut under 0.6 s), a time-scale curve (slow motion slows the whole world), sounds and breakables. Kai can't be hurt and thugs within 10 m wait; at the end he keeps the path's speed and facing. `SpotTrigger`: a run-up lane and launch strip (good press, bad press within 0.6 m = stumble and −10 health, no press = nothing). The lab has a test spot east of the start: a 1.8 m wall Kai vaults with a flip.

**Old checks changed on purpose (and why)**
- **Area 1 route:** its first row walked from the start; it now starts from the old start point, since the area starts at the west end.
- **Area 1, 2, 3 checks** load with `&noextras`. They test the map and the missions, and count every thug alive as "fighting", which the extras would break. The extras have their own checks, including the cap of 3 on each area's path.
- **Area 2 camera survey:** the floor scan now pins the crane at its home stop. The crane moved during the ~9,700 spots, so where it crossed the camera's line depended on load time (a timing-only fail near E −7, N 36, at two different spots in two runs). The crane is still checked at both stops and mid-way.

**Checked (headless, silent):** old sets Area 1 76, Area 2 104, Area 3 121, lab 74, all pass. New `tools/checks/f00`: 55 pass.
- The word test: 414 upper-case lines in `src/` and 167 lines actually shown across the three areas' mission flows with film mode off, no banned word (the test also catches plurals like TAKES and REELS). The old mission flows pass with film mode off too.
- Coins, trails, arrow, pan, the new start, the enemy counts, the cap of 3 on each area's path, an old save loading, and the moment tool's good, bad and no press, camera fallback, 0.6 s rule, waiting thugs and no damage.
- Size after: the baked world is unchanged (Area 1 24,770, Area 2 17,154, Area 3 13,983; lab 7,264 with the test wall). Coins add about 40 vertices each as separate meshes. 60 fps in each area.

**Not checked:** played by a person; the new sounds (coin, whoosh) by ear.

### 12 Dec 2026: plan 02, wall run and wall-run kick (build step 1)
- **How it plays:** jump at a tagged wall while holding the direction along it and Kai runs along it at 6 m/s for up to 1.1 s (6.6 m), sinking 0.3 m. Space jumps off (up and away); K launches a flying kick at the nearest thug ahead (4 m, 3 damage, a hard knock-back); a hit knocks him off. One run per time in the air. Untagged walls behave exactly as before, and the old wall kick and ledge grab still work on tagged walls (the grab wins when a ledge is in reach).
- **Built:** `WALLRUN` numbers in `config.js`; a `wallrun` face tag in `builder.js`; the `wallRun` state, jump-off, flying kick, 0.1 s grace jump and a 0.5 m "magnet" in `player.js`; harder knock-back for the kick in `thug.js` (the Iron Vest and bosses stay up); a `wallRun` clip slot (stand-in: the run cycle tilted 35° off the wall).
- **Tagged walls:** Area 1 the cinema front (the teaching spot right by the new start, with 4 low crates under it and coins in the air), the east arcade, the wharf store at the north of the yard. Area 2 the warehouse north wall over low cargo. Area 3 the E8 and E9 brick walls behind the scaffold roof.
- **Changed from the plan** (written back into `plans/features/02-wall-run.md`): the held direction counts within 50°, not 45°; a run starts only 0.9 m or more above the floor (so crates under a run are 0.55 m); the magnet; one clip slot; fast-knocked thugs look 0.7 m ahead for an edge instead of 0.35 s, so they slide to it instead of stopping dead.
- **A bug found and fixed while testing:** a hit that knocked Kai off a wall never reset the "one run per jump" flag, so his next run was refused. Any ground contact resets it now.
- **Skip check:** the probe in `tools/checks/f02/mkareas.mjs` lists every ledge within 9 m of a tagged face that a wall run brings into reach and a normal jump doesn't. None in any area. No run ends over a fall.
- **Old check changed on purpose:** the lab's "Area 1 vertex count" check now expects 24,850 (the 4 teaching crates add 80).
- **Checked (headless, silent):** old sets Area 1 76, Area 2 104, Area 3 121, lab 74; f00 55; new `tools/checks/f02` 28 (14 in the lab: the 6 m gap crossed on the tagged wall and not on the plain one, no climbing between facing walls, time-out, jump off, hit, flying kick, wall kick, ledge grab, reset on landing; 14 in the areas: each tagged wall run for real, the teaching spot over the crates and missed, an untagged wall, the skip probe). 60 fps. Size: Area 1 24,850, Area 2 17,294, Area 3 13,983, lab 7,956.
- **Note for the checks:** don't run another headless job while `run-all.sh` runs; the extra load made one Area 2 job start before the area had loaded.

### 12 Dec 2026: plan 03, breakables everywhere (build step 2)
- **What's in:** 30 kinds of breakable things, about 110 per area (Area 1 112, Area 2 106, Area 3 105), lit like the rest of the street. Small things break in one hit and Kai runs or slides straight through them; big things (tables, stalls, fish tanks, TVs, display cases) block until broken, take two hits (the first dents them) and leave a flat wreck. A slide, a roll or a thug knocked into anything breaks it outright, and the thug takes 1 more damage.
- **Drops:** 60% nothing, 30% 1–3 coins, 8% a tea cup (+10), 2% a bun (+40). Melons and oranges roll away; the bicycle rings; the fish tank and bucket splash; the TV and neon pop.
- **Wreckage meter:** the clear card shows WRECKAGE n% (PROPS SPENT in film mode) and the best per area is saved.
- **Placement** (`src/game/breakables.js`) is code with a fixed seed: the audit's dead zones first (the east street and the yard in Area 1, the dining room, kitchen, warehouse and piers in Area 2, the west tenements, high bridge and roofs in Area 3), then along the coin trails. Each spot is checked against floors, walls, ladders, gates, checkpoints, seals, buns, the start and water; big things stay 1.6 m off the main path.
- **Engine:** `W.breakable()` and `W.finalizeLate()` in `builder.js` (breakables are placed after an area's checkpoints and pickups exist, then baked); `smash()` in `main.js` hands breakables to the new system; at most 6 breaks a step; a `?broken` test switch starts with everything broken. The bun mesh moved to `src/game/bun.js`. Five break sounds (wood, clay, glass, metal, squelch) with 3 pitches each, plus a bell and a pop.
- **The lab** has a test field south of the start (new floor N −30..−10): three copies of all 30 kinds.
- **Checked (headless, silent):** `tools/checks/f03` 33 pass; old sets Area 1 76, Area 2 104, Area 3 121, lab 74; f00 55; f02 28. Placement rules in each area, all 30 kinds broken by punches (big ones dent first), by a slide and by a thrown thug, running through without slowing, big ones blocking, 6 a step, the drops (and their odds over 4,000 breaks), 60 fps with 10 breaking at once, the wreckage card and save. **The old route and flow checks pass with every breakable broken** (273 pass), and with none broken (the normal run).
- **Size:** Area 1 30,362 vertices (from 24,850), Area 2 22,554, Area 3 19,643, lab 14,365. 60 fps everywhere.
- **A camera problem found and fixed:** the old Area 2 survey caught breakables on top of the cargo tower hiding Kai on the floor behind it. None go there now, and a new check (`f03/mkhide.mjs`) stands Kai on every walkable spot near a breakable in all three areas (1,394 / 1,230 / 720 spots) and fails if a breakable hides him. None do.
- **Old checks changed on purpose:** the lab's "Area 1 vertex count" check now asks for under 36,000 (the build plans add to Area 1 on purpose; it was pinned at the stage 2 number). The lab's Leung checks get one retry each (his moves are random), not just the parry one.
- **Plan file updated** with the as-built notes (Area 3 has no big breakables; punches reach down to low ones; "PROPS SPENT").

### 12 Dec 2026: plan 18, moving parts (build step 3)
- **Engine:** movers can now push Kai (and thugs) instead of passing through, hurt on contact above 3 m/s (10 damage, thrown aside; thugs knocked down for 2), and ring a bell before leaving a stop. Conveyor belts carry whoever stands on them. **Nobody is ever crushed:** pinned against a wall, Kai slides sideways to a free spot (never through a wall); with nowhere to go, the mover waits. Movers run on game time and keep their place on a retry.
- **Placed:** Area 1 a cargo tricycle on the east street (the plan's fallback for the tram), Area 2 a forklift in the loading bay, a fork lift by the side stack, a warehouse belt and a sampan out to a buoy, Area 3 a laundry trolley on a cable to the balcony. Breakables keep out of every mover's lane.
- **Left for later:** the delivery lorry and the Area 3 crane load (both belong to plan 15's daredevil spots), belt crates.
- **Bugs found while testing:** the first slide-out could pass Kai through a corridor wall (slide-outs now need a clear straight line); a breakable could be placed on the crane deck at its starting spot and hang in the air once it moved (none on platforms or belts now); a broken or dented big breakable shrank toward the world's origin instead of its own base, so on a roof it dropped a metre (fixed); breakables on the north edge of a raised floor could hide the floor behind them (kept back from such edges now).
- **Camera:** the first forklift had a 2.4 m cab and hid Kai on the bay floor behind it; it's a low pallet truck under 1.2 m now. The old Area 2 return-loop camera check failed on timing alone when the crane passed right by the camera (Kai on the pier strip north of the warehouse puts the camera inside it); the crane is now also a cutaway while Kai is on that strip.
- **Old check changed on purpose:** the lab's "Area 1 loads" check no longer asks for "no stage 2 dynamics" (Area 1 has the tricycle now).
- **Checked (headless, silent):** old sets Area 1 76, Area 2 104, Area 3 121, lab 74; f00 55, f02 28, f03 33; `tools/checks/f18` 27 pass: in the lab, pushed without passing through, slid out at a wall, the mover waits in a dead-end corridor and goes on after, the tricycle's bell then its hit, belts at 2 m/s (faster with, slower against, a thug carried); in the areas, every mover works and no lane crosses a checkpoint or a gate.

### 12 Dec 2026: plan 22, on top of the train (build step 4)
- **A new scene between Area 2 and Area 3** (`?area=train`). Area 2's clear card leads to it, and it leads to Area 3. The train stands still and the city slides past (`scroller.js`), so thugs fight on the roof like on any floor.
- **The ride, car by car:** a signal gantry to slide under; two Red Fists climb up; gantry, sign, gantry, then an acrobat; on the flat wagon a batter while a second train pulls up and a thug leaps across; the tunnel goes dark with two thugs; an Iron Vest on the engine. Then the train brakes beside the construction tower and Kai jumps onto the lift hut roof.
- **Rules:** gantries warn 1.2 s ahead (a bell and a red light on the right edge); standing under one costs 12 and Kai lands flat on the roof, never thrown off; sliding under is free. The hanging sign costs 8 unless jumped. About 70% of thugs duck a gantry; the rest are knocked down. At most 2 fight at once. Checkpoints at cars 1, 3 and 5; a fall between cars is one knockdown. The scenery keeps moving on a restart (no pop).
- **A HUD bug caught before it was committed:** an edit had put a comment in the middle of the HUD state line, which hid the enemy bar, the combo and the takes. Fixed, and `f00` now has a check that the HUD state carries them.
- **Checked (headless, silent):** old sets Area 1 76, Area 2 104, Area 3 121, lab 74; f00 56, f02 28, f03 33, f18 27; `tools/checks/f22` 21 pass: the warning timing, standing still and sliding under a gantry, the sign both ways, the 1.5 s gap and the no-hazard-over-a-gap rule, thugs ducking about 70%, a thug rung out once, a restart from each checkpoint with no scenery pop, a fall between cars, and the whole ride (8 enemies, never more than 2 fighting, the second train and its leaper, the tunnel's dark, the brake, the tower stopping exactly at its mark, the jump ending the scene with Area 3 next). 60 fps; 35,981 vertices.
- **Plan file updated** (the train brakes at the tower; the cab is a 0.9 m hop; plan 09's enemies stand in as Red Fists, Suits and an Iron Vest; no wind yet).

### 12 Dec 2026: plan 21, the car chase (build step 5)
- **A new scene between Area 1 and Area 2** (`?area=chase`): a black car hunts Kai down a 150 m market street. He runs toward the camera and the car comes behind him in full view. Area 1's clear card leads here, and this one leads to Area 2.
- **How it plays:** hold S and steer (with no key held he runs at 80% by himself). The street: open, then stalls that cross the middle in a zigzag, two rows of low crates to vault, two awning bars to slide under, a second car pinching from a side street (vault the crate row or wall-run the west wall), an open straight with coins where the car closes to 5 m, and a lorry across the street: onto its bonnet, off its canvas and over, while the car crashes into it. A set camera shot takes over from 130 m.
- **The car:** keeps his pace while he runs clean, gains when he's blocked, hit or standing (it reaches a standing Kai in about 2 s), bumps at 3 m (15), hits at 0 (30, then drops back to 9 m), smashes everything it touches, never hits in the first second after a restart. Attacks on it clang. He can't run back past it.
- **Found while testing:** the car's first pace rule counted weaving as stumbling; the stalls left the middle lane free; the bonnet and canvas were too tall to jump; the first side shot looked through the canvas. All fixed (see the plan's as-built notes).
- **A plan 03 bug found on the way:** a breakable told to drop a tea cup could drop coins instead, depending on a random roll (its check had passed by luck). Forced drops now always win.
- **Checked (headless, silent):** old sets Area 1 77 (one more result than before in its second route job; all pass), Area 2 104, Area 3 121, lab 74; f00 56, f02 28, f03 33, f18 27, f22 21; `tools/checks/f21` 16 pass: a robot player's clean run reaches the Golden Dragon with the car never closer than 5 m, no bumps or hits, the car smashing things and crashing into the lorry, the coin line; standing still gives a bump then a hit and the car drops back; running into the stalls lets it close in; a restart from each checkpoint (car 9 m back, nothing in the first second); attacks clang; he can't get behind it; the finish on its own with the set shot given back; 60 fps with 10 things breaking in a second.

### 12 Dec 2026: plan 06, pick-up props (build step 6)
- **Nine kinds** now (stool, clay pot, bamboo pole, wok, bottle, folding chair, tray, fish, bat), each with its own reach, damage, wear and swing speed, and a special: the pole sweeps wider, the wok blocks a guarded hit completely, the bottle stuns, the chair knocks down, the tray flies like a disc.
- **Throw with Q or I** (locked until 5 seals, as plan 08 says): it flies 8 m (the tray 12), hits the first thug for 2 and knocks him into whatever is behind him, or breaks on a wall or the floor. **Put down:** hold slide 0.3 s standing still. **Kai drops it** on a heavy hit, a ledge grab, a ladder or a wall run.
- Props never knock a boss down; a prop's last hit flashes. About 10–17 placed per area by theme.
- **Checked (headless, silent):** old sets Area 1 78, Area 2 104, Area 3 121, lab 74; f00 56, f02 28, f03 33, f18 27, f21 16, f22 21; `tools/checks/f06` 18 pass: all 9 kinds picked up, swung until they break after their own number of hits, and thrown; a thrown bottle stuns; a thrown chair knocks a thug into a crate that breaks; the throw distances (8 m, 12 m for the tray); the lock before 5 seals; put-down and pick up again; the drop on a heavy hit and on a ledge grab; the wok's guard; a swung bottle stuns and breaks; the chair knocks down; no boss knockdown; the last-hit flash; props placed in Area 1.

### 12 Dec 2026: plan 09, five new enemy kinds (build step 7)
- **The bottle thrower** (perched, bottles with a landing shadow; parry one back to knock him out), **the batter** (winds up and charges; dodge him into a wall and he's stunned; drops his bat), **the grabber** (bear hug; tap guard three times), **the acrobat** (jumping kick; flips away after two hits; hops slides), **the wok chef** (blocks from the front; open after his swing, or hit him from behind).
- They're `Thug` subclasses in `kinds.js`, with bottles in `projectiles.js` and their own looks. Placed as extras in all three areas (enemy totals stay 26 / 29 / 28) and on the train (acrobat, batter, a thrower on the second train, grabber).
- **A plan 18 bug found on the way:** resetting a mover during its stop left its "bell rung" flag set, so the bell could stay silent after a reset (timing-dependent). Fixed.
- **Checked (headless, silent):** old sets Area 1 76, Area 2 104, Area 3 121, lab 74; f00 56, f02 28, f03 33, f06 18, f18 27, f21 16, f22 21; `tools/checks/f09` 29 pass, each kind's attack, warning time and answer (the thrower's shadow 0.6 s ahead and 10 damage, the parry back that knocks him out, his panic; the batter's 0.6 s windup, 15 standing, nothing sliding, the wall stun for 1.5 s, the bat; the grabber's 0.5 s reach, breaking free, the 2 s squeeze for 10, the flinch; the acrobat's 0.45 s kick for 12, its parry, the flip, the open landing, the hop; the chef's block, behind, the wall-run kick, the 0.55 s swing for 14, the opening, the parry). The train's checks pass with the new kinds aboard (f22 21).

### 12 Dec 2026: plan 19, hazards (build step 8)
- **What's in:** steam vents, icy and oily floors (Kai skids, thugs slip), oil that burns when set alight, live puddles that spark on a cycle, falling crates with a growing shadow, fireworks crates that pop in a chain, hot stoves that send knocked thugs hopping. They hurt thugs too. Each warns at least 0.5 s; none hits for more than 15; the same one can't hurt Kai again within 0.8 s.
- **Where:** Area 1 the alley, the market, the yard, the east street; Area 2 the kitchen, the cold store (ice), the loading bay; Area 3 the roofs and the scaffold. None near checkpoints, gates or ladders, none in boss courts.
- **Old check affected, fixed in the game:** the cold store's ice first started at its door, and Kai skidded 0.2 m past one Area 2 route mark; the ice now starts just inside, so the old check passes unchanged.
- **Checked (headless, silent):** `tools/checks/f19` 26 pass: steam's 0.5 s hiss, 8 damage, about 2 m push, a thug stunned; the live puddle's flicker, 12, the 0.8 s re-hit guard, a thug stunned; ice (four times slower to speed up and to stop, a running thug slips); oil (slippery, burns 10 a second, goes out after 4 s); the stove; the fireworks fuse, the chain of three in order, the pop's 10 and knockdown; the falling crate's 0.9 s shadow, 15, and the crate left behind; in each area, the placement rules and the 1.5 s safe gap of every timed hazard on the main path. All old sets pass with the hazards on (Area 1 76, Area 2 104, Area 3 121, lab 74), and every feature set (f00 56, f02 28, f03 33, f06 18, f09 29+, f18 27, f21 16, f22 21).

### 12 Dec 2026: plan 23, three mini-bosses (build step 9)
- **The Lion** (Area 1 market, after the trio): a lion dance costume with two men inside. Front hits bounce off its head. It paws and charges, or swings its head up close. Lure a charge into one of four fireworks crates around the court: the head drops off for 3 s and it can be hit. After two crates it throws firecrackers that leave small fires. It splits in two when beaten, and only then do the market gates open (a new mission step, `lion`).
- **The Head Chef** (Area 2 kitchen, after the kitchen pair): a new serving counter now stands in front of the cold store door. He throws fans of three plates (parry one back), and every 8 s stops to restock: vault the counter and hit him, then he shoves Kai back over. At half health he comes out with two woks and spins across the room; lure the spin into a steam vent and he's stunned. Beaten, he sits in the pots, the counter goes and the cold store opens (new step `headchef`; the bay waits for it).
- **Hook** (Area 3 hotel roof, with the hotel pair): a crane on the roof's north edge. The hook sweeps the roof along a painted line that flashes first; every third time a crate drops instead. When the hook stops and hangs, grab it, ride it up and punch the clamp above. Three clamps and it drops on generator two's new cage. Hook climbs down, hands up, and falls to one punch. G2 can only be smashed once the cage is broken.
- Each fight has the boss bar, stays in its room, widens the camera while it lasts, and restarts cleanly after a knockout. Built in `src/game/minibosses.js`, with plates and firecrackers added to `projectiles.js`, small fires to `hazards.js`, and moving hooks to `dynamics.js`. The market's three old fireworks crates moved into the Lion fight.
- **Old checks changed (the three the plan names):** Area 1's "M2 done", Area 2's "Four K.O.s open K11" and Area 3's "G2 smashed" now go through the new boss first. Area 1's route-2 also needed one setup line (it skips missions by hand and now skips the Lion too).
- **Not built yet:** the slow-motion finish (plan 05), the twist details after the ending (plan 01 part 2), the rule about rising kicks and counter throws (those come with plan 08).
- **Checked (headless, silent):** `tools/checks/f23` 28 pass (each fight won with its trick, each lost and restarted, the missions moving on, the camera zones). All old sets pass (Area 1 77, Area 2 105, Area 3 122, lab 74 after its usual Leung retry) and every feature set (f00 56, f02 28, f03 33, f06 18, f09 29, f18 27, f19 26, f21 16, f22 21).

### 12 Dec 2026: plan 23 follow-up (fixes after a review)
- **Fixed:** a knockout during the Lion stacked four new fireworks crates each time (now only broken spots are refilled); Hook's crane swept and dropped crates on Kai anywhere in Area 3 (now only while he is on the hotel roof); the Lion's runners left shadows; finishing the Head Chef from behind also ran the normal K.O.; props and wall-run kicks now land only while a boss is open; both bosses drop 10 coins; the generator cage is see-through (it hid Kai behind it).
- **Checks:** f23 now watches the camera on every frame of each fight, refills after two restarts, the crane waiting while Kai is on another roof, and the chef finished from behind: 34 pass.
- **Test tools:** Area 1's summary now says MISSING when a job stops early (it used to print nothing, which looked clean). The lab's Leung parry step pins his pick to a punch for that one step (it was random and missed about 4 times in 10); the retry in `run-all.sh` stays as a guard.
- **All sets pass on the first try:** Area 1 77, Area 2 105, Area 3 122, lab 74, f00 56, f02 28, f03 33, f06 18, f09 29, f18 27, f19 26, f21 16, f22 21, f23 34.

### 12 Dec 2026: plan 13, poles and ropes (build step 10)
- **New move:** Kai catches a tagged pole or rope by himself in the air and swings. Space lets go with speed, the slide key drops straight down, and after 3 full swings he drops by himself. A swinging Kai's feet knock a thug down (1 damage; a boss takes 1 but stays up). Thugs count him as busy, like a ledge hang. Code in `src/game/swing.js` (ropes drawn and swung, the catch test), the `swing` state in `player.js`, `W.pole` / `W.rope` in the builder.
- **Tuned in the lab:** the plan's let-go speeds cleared 6 m, not 4; now a good pole let-go clears 4 m and a good rope let-go clears 6 m, and early ones fall short (numbers in the plan).
- **Placed:** Area 1, the first pole (low, over a 2 m gap between crate stacks, a mattress below, coins) and three flagpoles as a high road over the empty east street (a new ladder up X18, a new balcony by the arcade roof). Area 2, three chains in the warehouse (between the boss court and the crane's path) and a mooring rope off the pier to a new moored boat, with a float below. Area 3, two bars above the high west bridge (the bridge is the safety net).
- **Not placed:** the market's lantern ropes (the market alley is where the camera stands during the Lion fight; the ropes hid Kai and plan 23's camera watch caught it), and Area 3's scaffold bars and hotel ropes (Hook's court). Written in the plan.
- **Skip check** in f13: for every pole and rope, the surfaces it newly brings into reach must already be reachable, and no locked gate may be in reach. It caught market ropes that could reach a 6 m roof and chains near Wing's cage door and the freight gate; all moved.
- **Test tools:** `tools/shot.mjs` now lets Chrome pick a free port. With a random port, two runs side by side sometimes shared one browser and mixed their results (that caused today's odd f00, f03 and f19 results). Two old checks that failed by chance are now fixed in place: the lab's Leung phase 3 chain (he leaps 22% of the time; his pick is pinned for that step) and f09's thrower panic (his first throw comes at a random time; Kai now keeps stepping up to him). New map notes in `plans/maps/*/additions.md` list what the feature plans added to each area.
- **Checked (headless, silent):** f13 41 pass. All old sets (Area 1 77, Area 2 105, Area 3 122, lab 74) and every feature set pass (f00 56, f02 28, f03 33, f06 18, f09 29, f18 27, f19 26, f21 16, f22 21, f23 34).

### 12 Dec 2026: plan 14, zip lines (build step 11)
- **New move:** Kai catches a tagged line by himself in the air and slides down it, faster and faster. Space lets go with the speed plus a hop, the slide key drops straight down, at the end he lets go and lands running. Arriving at a thug at speed is a zip kick (2 damage, knocked down and back about 3 m; armour and bosses take 2 and he bounces off). Washing on the lines flies off as he passes. Code: `W.zip` in the builder, the catch and the washing in `swing.js`, the `zip` state in `player.js`.
- **Tuned:** the plan's speeds made a 25 m line take 3.1 s; now a 25.7 m line takes 3.48 s (the plan asks 3.5 s).
- **Fall zones** no longer send Kai back while he is on a rope or a line (the plan: lines over gaps are fine; the fall counts once he lets go). Found on the hotel line, which crosses a gap.
- **Placed (each with its skip check written in the plan):** Area 1, the relay roof down into the yard, and the east roofs down into the market court; Area 2, the crane mast down to the pier; Area 3, the hotel roof down to the low tenements. Not placed: the cinema walk to the terrace (no drop between them) and the warehouse rafters line (it would cross the crane and the chains).
- **Found by the old checks and fixed:** the yard line first caught Kai where an old Area 1 route steps off the relay roof (moved 1.2 m north); the mast line's low post hid Kai in Area 2's camera survey (now a cutaway group). Plan 03's floor check now skips washing on lines (it hangs by design).
- **Checked (headless, silent):** f14 25 pass (the lab line and every placed line, each ridden with the camera watched). All old sets (Area 1 77, Area 2 105, Area 3 122, lab 74) and every feature set pass (f00 56, f02 28, f03 33, f06 18, f09 29, f13 41, f18 27, f19 26, f21 16, f22 21, f23 34).

### 12 Dec 2026: plan 12, more things to bounce on (build step 12)
- **New:** umbrellas (10 m/s, fold 1.5 s after a bounce), crash mattresses (7.5, always a soft landing), parked cars (9, an alarm that idle thugs walk over to), dumpsters (8, the lid flips open, a soft landing inside and a rubbish bag on the way out) and festival drums (11, a boom). Each is a tagged box with its own speed; the awning keeps 12. Holding jump at contact adds 10%, holding guard cancels the bounce, the flip plays from 9 m/s. A thug knocked onto one bounces once and lands knocked down. Code: `W.bouncer` in the builder, `bounce()` in `player.js`, `src/game/bouncers.js` for the moving parts.
- **Placed (each with its skip check):** Area 1, two umbrellas in the market alley (in cutaway groups), two cars on the east street, a dumpster in the alley strip, two crash mattresses in the yard; Area 2, a mattress under the warehouse rafters and two drums on the pier; Area 3, two drums on the hotel roof, away from Hook's clamps. Not placed: umbrellas over the market court (a bounce there reaches the roof by the locked market gate) and mattresses under Area 3's jumps (fall zones used by old checks).
- **Tuned:** a mattress throws him up only from a fall at 10 m/s or more (at 8 its own throw re-triggered it for ever); the dumpster is 1.08 m tall so he can hop out.
- **Checked (headless, silent):** f12 26 pass. All old sets (Area 1 77, Area 2 105, Area 3 122, lab 74) and the feature sets pass, except three frame-rate checks (f03, f21, f22) that read 30.5 fps: **the Mac is on battery (19%) in Low Power Mode, and even a blank page runs at 31 fps**, so frame rate can't be judged until it is plugged in. Recheck those three then (they passed at 60 before).

### 13 Dec 2026: plan 16, bamboo scaffolding that collapses behind Kai (build step 13)
- **New:** chained planks. A scaffold's 2 m bays fall in order once Kai passes the first bay's 1 m mark, the collapse moving at 4.2 m/s (Kai runs 5): a cross-bar to slide under, a missing bay to jump, a bucket to run through. Any stop and it catches him. The chain comes back 6 s after the last bay falls, or at once on a retry. Code: `plank()` chain options and `W.scaffold` in the builder, chains in `dynamics.js`.
- **Area 3:** a 26 m run on the central block's south face at 6.8 m, from the scaffold roof (E6) west to a corner bay that steps onto the hotel roof: a showy way to the west side (the walk round stays). A new low annexe roof underneath, with crash mattresses, catches a fall (no restart), and a ladder takes Kai back up to E6.
- **Not built:** the Area 1 scaffold (the wharf store's face is plan 02's wall-run wall) and the slow-motion finish (plan 15).
- **Breakables** are never placed on planks now (they would hang in the air once a plank falls).
- **Checked (headless, silent):** f16 15 pass (lab and Area 3 runs, the collapse 1.5 to 3.5 m behind on a clean run, caught after a 1 s stop and unhurt, the chain's return, the camera on every frame). All old sets and feature sets pass; the frame-rate checks pass again now the Mac is on mains power. Plan 12's Area 3 check now also counts the annexe's three mattresses. One Area 1 route step failed once in the full run and passed alone (a wandering thug can stand in its way).

### 13 Dec 2026: plan 17, the neon sign that breaks loose (build step 14)
- **New:** a neon sign hangs over a gap, held back by a bracket. Kai grabs its lower rail with a run and jump; 0.4 s later the bracket snaps (sparks, a 0.5 m drop) and the sign swings him across on its cables. Let go in the last 0.4 s of the swing and he lands on the far roof; too early or late he drops below (no damage, no restart). On the third swing it falls and smashes, its light goes out, and a pole (plan 13) appears in its place. Code: `src/game/signs.js`, `W.neonSign`, the swing state's `sign` kind.
- **Placed:** the lab (with an awning below) and Area 1, a shop sign over the alley between M7 and M6 on the east street. No awning in Area 1: the alley is the old way north to the market and an awning there blocked an old route check; the alley floor is a safe landing. Not placed: Area 3's hotel sign (in Hook's court, and the tank is 5 m higher).
- **Hazards now repeat exactly:** each timed hazard's starting point in its cycle comes from where it stands, not from chance (the kitchen vents had made an Area 2 seal route fail now and then). With that fixed, the old Area 1 route through the alley's two steam vents failed every time, so the old area route jobs now run with `&nohazards`, as they already ran with `&noextras` (both were written before those features; plan 19's own checks test the hazards on the main path).
- **Checked (headless, silent):** f17 17 pass. All old sets (Area 1 77, Area 2 105, Area 3 122, lab 74) and every feature set pass.


### 13 Dec 2026: plan 15, daredevil spots (build step 15)
- **New:** 15 set-piece stunts, five per area. Each has a spinning marker at its take-off strip (red while it won't start), chevrons on the run-up, and a scripted moment with its own camera shot and slow motion in the middle. A jump on the strip plays it; 0.4 m early he still does it but lands badly (-10 health, no bonus). The first time pays "DAREDEVIL!" (STUNT! in film mode) and +20 coins, then +5. It won't start with an enemy within 4 m, in a boss fight, with something left in its path, or once done if its breakables are already broken. The pause menu lists the area's spots with ticks, and offers SKIP while a spot already done plays. Code: `src/game/spots.js` (the runtime), `src/game/spots/defs.js` (the 15 spots and their dressing), and three new hooks in the moments tool (`onStart`, `tick`, `onEnd`).
- **The spots:** Area 1: window crash (a new shack), truck slide (plan 18's deferred lorry, now a mover), stall hop (five stall roofs that fall in a chain), lantern line (a well-timed let-go from plan 17's sign), container drop (a van's canvas roof). Area 2: table run, forklift vault, hook ride (it waits for the crane), fish slide (onto plan 13's boat), rafter fall (three canvas sheets). Area 3: bamboo run (plan 16's leap in slow motion), sign smash (through the hotel board, which stays smashed), board bridge (a kicked ladder), tank burst (a wall run round the cedar tank), girder walk (plan 18's deferred crane load, up to the escape lip at 12 m, never the summit). Each one's end point is somewhere Kai can already reach (its skip check). Map notes in `plans/maps/*/additions.md`.
- **Found by the old checks and fixed:** the stall row first stood in the main path to the harbor gate, then in front of the wharf store's wall run (plan 02); it now stands in the open east side of the yard, just north of the market gate; the banquet table crossed Area 2's main path north from A (it now starts at E -1); the fish tank stood where the old water check starts (moved to the ramp's foot); Kai could walk into the fish ramp (it has no collider) and be hidden by it (a cutaway group now, kept during the slide); the canvas sheets and the van's canvas hid Kai from the camera (they now fade while he's under or behind them, like the cutaways); the girder crane's mast hid Kai on the scaffold roof (a cutaway group now); the chevrons on rafters R1 and R2 stayed when the rafters' cutaways hid them (they hide with the rafters now).
- **Vertex guide:** the spots added 2,705 vertices to Area 1. Flat chevrons, fewer faces on the stall posts and no faces hidden inside walls brought that to about 2,000 (Area 1 now about 36,700). **Old check changed on purpose:** the lab's Area 1 guide line moved from 36,000 to 38,000. The shared rules call 36,000 a guide and frame rate the real limit, and Area 1 still runs at 60 fps. **And on purpose:** plan 03's "100 to 120 breakables" count now includes the spots' own breakables (Area 2's placed ones fell to 98 around the new pieces; with its 8 spot ones it has 106).
- **Checked (headless, silent):** f15 80 pass (two added after the commit's first run: a skipped fish slide and girder walk end properly). All old sets (Area 1 77, Area 2 105, Area 3 122, lab 74) and every feature set pass (f00 56, f02 28, f03 33, f06 18, f09 29, f12 26, f13 41, f14 25, f16 15, f17 17, f18 27, f19 26, f21 16, f22 21, f23 34); Area 2's camera survey was rerun alone after the last fix.
- **Not built:** a dive animation (flip and roll stand in), and the "mission item" rule (Kai never carries one in this build).

### 13 Dec 2026: plan 08, seals unlock new moves (build step 16)
- **New:** the 24 Golden Seals now teach moves. Seals from all three areas count: 2 the rising kick (built with plan 07, next), 5 the prop throw (plan 06's gate), 8 the ground pound, 12 the spin kick, 16 the counter throw, 20 second wind, 24 the gold outfit (plan 26 will draw it) and a gold trail on the wall run. A seal that crosses a line shows "NEW MOVE: ... - keys" for 3 s without pausing, and the move is saved at once. An older save gets its moves at load. Code: the ladder and `hasMove` in `save.js`, the moves in `player.js` and `thug.js` (a `thrown` state), the banner, goal and heart in `hud.js`, a MOVES page in `menus.js`. `?allmoves` gives every move (tests).
- **The moves:** ground pound (L in the air from 1.5 m up: a 2 m ring knocks thugs down for 1 and smashes breakables; never planks or spot pieces; onto a bouncer it's just a bounce); spin kick (K held 0.4 s after a kick: everyone within 1.6 m takes 2, bosses 1, then a 0.5 s recovery; not with a pole); counter throw (J right after a perfect parry: 4 m, knocks down whoever he hits, breaks what he lands on, takes 2; rung out over the water; never the Iron Vest, the grabber or a boss); second wind (once per area a knockout becomes a stand-up at 30%; not falls or water, not the chase; a small heart while unused).
- **HUD:** the seal counter shows seals saved against the next move ("SEALS 4/5"); the area's own count stays in the "SEAL 3/8" pop-up. The banner sits just under the counter.
- **Animations:** no new clips yet; stand-ins from the kick, the drop kick and the punch. Name rules for their own clips are ready in `clip-names.js`.
- **Checked (headless, silent):** f08 25 pass, including the three areas' old mission flows rerun with every move unlocked (144 pass; second wind counted as spent there, since by design it turns their deliberate knockouts into stand-ups). All old sets (Area 1 77, Area 2 105, Area 3 122, lab 74) and every feature set pass (f00 56, f02 28, f03 33, f06 18, f09 29, f12 26, f13 41, f14 25, f15 80, f16 15, f17 17, f18 27, f19 26, f21 16, f22 21, f23 34).

### 13 Dec 2026: plan 07, the rising kick and air hits (build step 17)
- **New (unlocked at 2 seals):** punch, punch, then K, with both punches landed, is the rising kick (1 damage). The thug rises 2.2 m (a low ceiling stops him), stays up about 1.0 s, drifts away, and lands knocked down. Jump within 0.3 s, and in the air J on him is an air punch (1, a small lift for both); the third is the spike (driven down, a bounce for 2 more, a 1.5 m shockwave that knocks down anyone standing). 6 at most from the rising kick on. K in the air stays the drop kick and ends it for 2. One launch per thug until he stands up again; over the water he is rung out. Code: `player.js` (the chain test, the hop, air punches), `thug.js` (a `launched` state), `JUGGLE` in `config.js`.
- **Who:** not the Iron Vest, the grabber, a wok chef from the front, mini-bosses or bosses (a heavy hit and a flinch). Every hit turns the chef to face Kai, so "from behind" goes by where the exchange's first hit came from.
- **The plan's note checked:** J in the air was already the drop kick (the plan thought it did nothing). It still is, unless a launched thug is in reach. J, J, J stays the normal finisher.
- **Animations:** stand-ins (the kick at 1.3x with a 0.4 m hop; the thug tilted back in the hit clip). A real clip is picked up by name.
- **Checked (headless, silent):** f07 18 pass. f08's old-flow rerun with every move unlocked still passes with the rising kick live. All old sets (Area 1 77, Area 2 105, Area 3 122, lab 74) and every feature set pass (f00 56, f02 28, f03 33, f06 18, f08 25, f09 29, f12 26, f13 41, f14 25, f15 80, f16 15, f17 17, f18 27, f19 26, f21 16, f22 21, f23 34).

### 13 Dec 2026: plan 10, enemies arrive with style (build step 18)
- **New:** thugs no longer just appear. A def with an `entrance` (`W.entrance(...)` in the area's build) arrives by door burst, roof drop, van, crate pop, pole slide or run-in (and Area 2's dining pair kick a table over and stand up behind it). Code: `src/game/entrances.js`, an `entering` state in `thug.js`, the hook in `spawnThug`.
- **Rules:** an entrance starts once Kai is within 12 m (so it's seen), with a "!" and a sound first (Area 3 keeps its own warning); Kai on the spot makes it wait up to 3 s, then use the group's spare spot; hidden he can't be hit, in view a hit ends it, and a knockout during it counts; no attack until 0.5 s after it ends; he then joins through the normal 3-at-once cap. The van waits while Kai is in its lane, pushes him if he steps in front of it, stays parked as a solid block and fades while he's behind it. A checkpoint restart replays any entrance under way.
- **Placed:** Area 1: plaza pair through the cinema doors, market trio from crates and a run-in, yard sentries by van ("ACTION UNIT" on its side in film mode), the Iron Vest's helpers drop in. Area 2: dining pair kick tables over, bay trio run in and pop from a crate (no van: the bay is walled in), hall pair slide down the rack poles. Area 3: every roof group drops in (no stair huts there for door bursts). Map notes in `plans/maps/*/additions.md`.
- **Found by the checks and fixed:** a dropped thug kept falling through the floor after landing; one dining thug was too far from the start to begin (his trigger is 15 m); thugs ending an entrance went straight to fighting, past the 3-at-once cap (step 0's Area 3 check saw 5).
- **Old checks changed on purpose:** the old route and flow jobs run with `&noentrances` (written before entrances, like `&noextras&nohazards`); plan 23's Hook jobs run with `&nohazards` (a hazard's place in its cycle depends on page-load time, and under a full run one landed just before the sweep).
- **Checked (headless, silent):** f10 19 pass. Every feature set passes (f00 56, f02 28, f03 33, f06 18, f07 18, f08 25, f09 29, f12 26, f13 41, f14 25, f15 80, f16 15, f17 17, f18 27, f19 26, f21 16, f22 21, f23 34); the old sets (Area 1 77, Area 2 105, Area 3 122, lab 74) passed in the full run before the last small fix, which only changes how an entrance ends (the old sets run without entrances).

### 13 Dec 2026: plan 24, rain on the last fight, then sunrise (build step 19)
- **New:** `src/game/weather.js` (Area 3). Rain from the moment the crane lift starts to rise, full by Leung's name: 160 streaks round the camera and 30 ring splashes on the deck (440 vertices), a wet shine, darker fog, Kai and Leung a little darker, a rain loop and drips. Drawn only on the lift and the deck; a restart in the fight brings it back at full. Slides go 15% further on the wet deck (the only rule change). Lightning only at Leung's two phase changes (a 2-frame flash, thunder 0.6 s later). On the final blow the rain is gone in 4 s and the sun comes up over 12 s: violet, pink, pale gold, the sun rising on the right behind the skyline, warmer light, the neon off one by one, the moon gone, a little steam; nothing can hurt Kai from then on; after 60 s Mei asks for the tin. The far skyline is now under 14 m (below the deck), cloud wisps drift below deck level, a red light blinks on the crane, the camera dips 8 degrees on the ride up. In film mode the rain towers stand at the deck's corners.
- **Engine:** two shared uniforms in the PS1 material: `uTint` (the whole picture warms at sunrise, baked light included) and `uBolt` (the flash). A `morning` track plays if `assets/music/morning.mp3` exists (none yet: silence). The "IMPACT: LOW" soft flash waits for plan 04.
- **Checked (headless, silent):** f24 12 pass. (Committed apart from plan 01 part 2, which was built next in the same working tree; the full run that covers both is logged there.)

### 13 Dec 2026: plan 01 part 2, the reveal (build step 19)
- **New:** `src/game/ending.js`. The third tin starts the reveal, once per save by itself (about 70 s): THE END; at 3.5 s Mei's "CUT! ... THAT'S A WRAP, EVERYBODY!", applause, film mode on, the summit marquee flips to the real title; the camcorder look (no VCR pass, REC, a date stamp, a hand-held sway); Leung and three students get up, Kai and Leung bow; at 12 s the camera pulls back to 30 m and the film set appears (camera crane, moon balloon, rain towers, crash mats, catering table, crew, Mei's chair and megaphone); at 22 s the tin turns: REEL 3, "NO WIRES. YOU ARE CRAZY."; credits over a slow fly-round; then `finished` and film mode saved and the area's totals. Not skippable the first time; once seen the tin goes straight to the totals, and the title menu has ENDING (skippable with J).
- **The default flipped:** `FILM_DEFAULT` is false now. A fresh save is all cover story: MIDNIGHT FIST on a plain red banner (no film strip anywhere before the ending), no film words, no takes badge. After the ending film mode is on, the title shows the film strip, the real title and a clapperboard, and OPTIONS has FILM MODE.
- **Not built as written:** the credits fly round Area 3 only (each area is its own page); still crew figures, nobody sweeping or at tea; no thumbs-up clip; a crew figure sits in Mei's chair. Plans 26 and 28 will read `finished`.
- **Old checks changed on purpose:** the old Area 3 flow runs with `&noending`; step 0's word test skips the two after-the-ending lines (`AFTER_ENDING` in `strings.js`), as it skips the credits.
- **Checked (headless, silent):** f01 8 pass. Full run with plans 24 and 01 part 2 in: all old sets (Area 1 77, Area 2 105, Area 3 122, lab 74) and every feature set pass (f00 56 after the word-test change, f01 8, f02 28, f03 33, f06 18, f07 18, f08 25, f09 29, f10 19, f12 26, f13 41, f14 25, f15 80, f16 15, f17 17, f18 27, f19 26, f21 16, f22 21, f23 34, f24 12). An earlier full run I started for plan 24 was stopped (I had begun plan 01's edits while it ran, so it didn't count); it overlapped this run for about 3 minutes at the start, and this run's results file shows its stray f13/f14 lines at the top; the real f13 and f14 results further down pass.

### 13 Dec 2026: plan 20, toys to play with (build step 20)
- **New:** `src/game/toys.js` (specs from `W.toy`), answering Kai's hits through `strikeAt`: vending machines (5 cans one per hit, then the door bursts for 3 more; cans heal 5, gold 25, wait at full health, last 20 s; a thug knocked into one shakes a can out; a slide rocks it), a gong (thugs within 4 m hold their ears 0.8 s, not bosses, every 10 s), a trolley (jump in: 12 m at 6 m/s, bowling thugs over, smashing breakables; tips at walls, edges and the end; Space out), an arcade (5 coins on the third punch, once), a payphone (rings as Kai passes; 3 coins, once; the caterer after the ending), a radio (another track for 20 s, never over the boss music), a lucky cat (a coin, once) and chimes. A new player state `trolley`; four new sounds (gong, ring, jingle, fizz). Not breakables, never in a path, never needed for a mission.
- **Placed:** Area 1: two vending machines, the arcade, the trolley, a payphone, the lucky cat, chimes; Area 2: two vending machines, the gong and the radio on the pier's north edge, a payphone, the lucky cat; Area 3: two vending machines and a trolley on the tenement roof. Tall toys stand against walls or at edges (the camera rule). Map notes in `plans/maps/*/additions.md`.
- **Found by the checks and fixed:** the radio and the cat were too low for a punch (a punch now reaches down to low toys); the trolley was very hard to jump into; a slowed-down thug didn't shake a can out; jumping out of the trolley climbed straight back in; the east street toys sat 0.15 m sunk in the pavement; then the old checks: the first east-street machine and the arcade stood in plan 02's arcade wall run, and the yard machine in the S6 seal climb (all three moved).
- **Checked (headless, silent):** f20 19 pass. All old sets (Area 1 77, Area 2 105, Area 3 122, lab 74) and every feature set pass (f00 56, f01 8, f02 28, f03 33, f06 18, f07 18, f08 25, f09 29, f10 19, f12 26, f13 41, f14 25, f15 80, f16 15, f17 17, f18 27, f19 26, f20 19, f21 16, f22 21, f23 34, f24 12); Area 1, f02, f03, f20 and f23 rerun after the moves.
- **13 Dec, plan 20 follow-up:** the east street's vending machine and arcade moved again, to the tea shop's front (E 27 to 29): at the X18 corner they stood on plan 13's ladder (found by f13). The chimes moved east to E 30.3.

### 13 Dec 2026: plan 05, the slow-motion finish (build step 21)
- **New:** `src/game/slowmo.js`. Kai's hit that knocks out the last living enemy of a mission group (or any group of 3+) plays, after the hit-stop, at 25% for 0.9 s of real time (bosses 1.6 s with a 30 degree circle) from a second camera: east side, west side or low south-east, the first with a clear line, else the normal camera moved in to 75%. Kai can't be hurt; presses act; music keeps its speed, hit sounds drop a third; not more than once every 20 s; never for a ring-out, water, a hazard or another's hit, nor when a new group arrives in view that second (the next mission's group spawning far off, as in Area 1, doesn't count). OPTIONS: SLOW-MO ON/OFF. "REPLAY CAM B" in film mode.
- **Old checks changed on purpose:** the lab jobs run with `&noslowmo` (the twin Suits' bar check waits a fixed time after their finish).
- **Checked (headless, silent):** f05 10 pass. All old sets and every feature set pass (Area 1 77, Area 2 105, Area 3 122, lab 74 after `&noslowmo`; f00 56, f01 8, f02 28, f03 33, f05 10, f06 18, f07 18, f08 25, f09 29, f10 19, f12 26, f13 41 after the toy move, f14 25, f15 80, f16 15, f17 17, f18 27, f19 26, f20 19, f21 16, f22 21, f23 34, f24 12).

### 13 Dec 2026: plan 04, stronger hits (build step 22)
- **New (feel only):** every hit of Kai's goes through `impact()` in `main.js`: the shake by strength (punch 0.05, kick 0.10, prop or wall-run kick 0.16, finisher 0.22; capped 0.25; halved in slow motion), the enemy white for 1 frame (2 for heavy), a dust puff, and on heavy hits a lens punch (48 to 46 degrees), a 120 ms tape jolt (VCR tracking, `uJolt`) and a comic word ("BAM!", "WHAK!", "KRAK!", "THUD!", one per 0.25 s, never over the objective line or the boss bar). Punch, kick, prop and finisher each have their own sound. Knockback with the default numbers goes 20% further (a dust trail behind). Kai hit: a red edge for 0.2 s and a 0.08 shake. OPTIONS: IMPACT FULL / LOW / OFF; on LOW or OFF plan 24's lightning is a soft glow.
- **Old check changed on purpose:** plan 23's Hook sweep test failed now and then; the cause: the sweep smashes a breakable on the hotel roof, and 8% of breakables drop a tea cup, which healed Kai 10 at his feet. The test now stops drops on that roof during the sweep (`drop = 'none'`).
- **Checked (headless, silent):** f04 12 pass. All old sets (Area 1 77, Area 2 105, Area 3 122, lab 74) and every feature set pass (f00 56, f01 8, f02 28, f03 33, f04 12, f05 10, f06 18, f07 18, f08 25, f09 29, f10 19, f12 26, f13 41, f14 25, f15 80, f16 15, f17 17, f18 27, f19 26, f20 19, f21 16, f22 21, f23 34 after the fix, run three times, f24 12).

### 13 Dec 2026: plan 11, banter in speech bubbles (build step 23)
- **New:** `src/game/banter.js`, 66 lines in a pixel bubble over the speaker's head for 1.6 s: thugs spotting Kai (also at the end of an entrance), a friend down, the last one left, knocked down, blocked or parried; Kai after a fight and on a prop; the batter, chef and thrower's own; "PSST! KID!" kept for plan 27. One bubble at a time, 4 s apart, no repeats in a row, never in a boss warning or just before a punch lands, never off screen; a knockout ends a line; real time in slow motion. About 1 in 15 lines before the ending has a second meaning; in film mode the open set joins in. OPTIONS: BANTER ON/OFF.
- **Found by the checks and fixed:** the on-screen test now refreshes the camera's matrices (between frames they could be a step behind).
- **Checked (headless, silent):** f11 10 pass. All old sets (Area 1 77, Area 2 105, Area 3 122, lab 74) and every feature set pass (f00 56, f01 8, f02 28, f03 33, f04 12, f05 10, f06 18, f07 18, f08 25, f09 29, f10 19, f11 10, f12 26, f13 41, f14 25, f15 80, f16 15, f17 17, f18 27, f19 26, f20 19, f21 16, f22 21, f23 34, f24 12).

### 13 Dec 2026: plan 27, small side jobs (build step 24)
- **New:** `src/game/jobs.js` and seven new looks in `body.js`. Six neighbours give a favour each (two per area): a "!" over their heads, "PSST! KID!" within 6 m, Q asks (a two-line request), Q again accepts, walking away declines; the objective line shows the job and its timer; coins on success (saved as done; the giver thanks Kai from then on), "MAYBE LATER." on failure (retry at once). Never in a fight, a boss or another job; a mission fight ends a job quietly. Carrying (cat, bowl, lantern): no punch, kick, guard or prop; a hit drops it (the bowl also spills on a slide or roll). Area 1: Auntie Fong's cat off the tea-shop roof (60 s, 40), the noodle man's bowl up to his customer (45 s, 45); Area 2: the cook's thief on a loop through the dining room and kitchen, vaulting the banquet table (40 s, 40; after the kitchen fight), the boatman's five ice crates onto the sampan (50; once the pier is open); Area 3: four lanterns on four hooks (50), three gongs on three roofs in 30 s (60). All six done: plan 26's pyjamas half price.
- **Found by the checks and fixed:** Q next to the running job's own giver returned early (no hand-over, no hook near another giver); ice crates sank in the gap off the pier; the scaffold roof's job gong stood on an old Area 3 route (moved).
- **Checked (headless, silent):** f27 15 pass. All old sets (Area 1 77, Area 2 105, Area 3 122 after the gong move, lab 74) and every feature set pass (f00 56, f01 8, f02 28, f03 33, f04 12, f05 10, f06 18, f07 18, f08 25, f09 29, f10 19, f11 10, f12 26, f13 41, f14 25, f15 80, f16 15, f17 17, f18 27, f19 26, f20 19, f21 16, f22 21, f23 34, f24 12, f27 15).

### 13 Dec 2026: plan 25, Auntie Lan's stall (build step 25)
- **New:** `src/game/shop.js` and the stall screen in `menus.js`. Coins buy bigger health (+20, three times, 150/300/450), tough hands (props +2 hits, 200), coin pull (150), long combo (+1 s, 250) and the thermos (20 health above the bar at an area's start, 200). Saved at once, no refunds; nothing in it is needed to finish. On every clear card after NEXT and on the title once there are coins. Auntie Lan drawn behind her counter; J buys, Q or Escape leaves; grey prices when the coins don't reach. Film mode: CRAFT SERVICES and a crew lanyard.
- **Effects in code:** `COMBAT.playerHp` grows with the health bought (every refill follows; the HUD bar is drawn longer); `player.extra` and `player.soak()` for the thermos; `game.combo.extra`; tough hands at pickup in `props.js`.
- **A first run's coins**, worked out from the build: 1,211 (the plan asks 1,000 to 1,300).
- **Fixed on the way (a plan 27 slip):** plan 27's comment on the objective line hid the HUD's `msg` field on the same line, so the areas' radio lines stopped showing; it's back on its own line, and f27 now checks it (16 checks).
- **Checked (headless, silent):** f25 20 pass (one of its own coin tests was steadied: a dropped coin hops at random, so it's held still at 2.5 m). Full run: Area 1 77, Area 2 105, Area 3 122, lab 74, and every feature set f00 to f27 passes (f27 16 with the new check).

### 13 Dec 2026: plan 28, the training dojo (build step 26)
- **New:** `src/world/districts/dojo.js`, `src/game/dojo-runtime.js` (`?area=dojo`; `&mode=practice` or `&mode=survival` skips its menu). DOJO on the title once the game is finished. The film studio's stunt gym: one 20 × 14 m hall with padded walls, a blue mat court, perches with ladders, a wall-run wall, a pole, a mattress pile, a prop rack, four training dummies (new breakable `dummy`), a crew member with a clipboard (new `crew` look) and the lion head on a shelf.
- **Practice:** a padded dummy (new `stuntDummy` look) that stands, blocks, swings every 3 s or throws bottles; no health lost; it gets back up; HITS and BEST on the objective line; every move listed, locked ones with their seals.
- **Survival:** waves of 3 to 10, mixes as the plan, never more than 3 fighting, entrances by door, drop and crate, 6 s rest, 5 coins a wave (+50 at 5/10/15/20), the Twins, the Lion (with its crates), the Chef (a 12-health wok chef) and Leung (phases 1 and 3), a knockout ends the run and saves `dojoBest`; LEAVE RUN on the pause menu.
- **Engine additions:** Leung `def.skipPhase2`; entrance `e.nearUp`; `area.slowmoOK` in the slow-motion finish; the Lion's coin drop respects `def.noCoins`.
- **Old check changed on purpose:** plan 03's lab check lists the street kinds itself; it (and the lab's own test field) now leave out kinds marked `dojo`, so the field stays the 30 kinds three times (the full run had shown 31 kinds and 4 f03 fails).
- **Checked (headless, silent):** f28 28 pass. Full run: Area 1 77, Area 2 105, Area 3 122, lab 74, every feature set passes (f03 33 after the change above, f25 20, f27 16, f28 28).

### 13 Dec 2026: plan 26, outfits (build step 27, the last of the 28 plans)
- **New:** `src/game/costumes.js`; nine outfit styles and five small add-ons in `body.js`; `Character.setStyle()` in `rig.js`. Street clothes, six at the stall (red tracksuit 100, kitchen whites 150, delivery raincoat 200, kung fu tunic 250, white dinner jacket 300, pyjamas and slippers 400, half price after all six jobs), lion trousers (the Lion beaten unhurt), the gold outfit (24 seals), the stunt gear (the ending; never shown before it). Looks only.
- **Chosen** in CLOTHES (WARDROBE in film mode) at the stall and on the title, with Kai turning in the row's outfit; saved in `save.costume` and used in every area, the dojo and the reveal (stunt gear at "CUT!", then back). Unknown or unowned outfits fall back to street clothes.
- **Found by the full run and fixed:** f00's word test caught "STUNT GEAR" (STUNT is a twist word); the outfit is listed only after the ending, so its name joins `AFTER_ENDING` in `strings.js`, the list that test already lets through (the test itself is unchanged).
- **Checked (headless, silent):** f26 20 pass. Full run: Area 1 77, Area 2 105, Area 3 122, lab 74, every feature set f00 to f28 passes (f00 56 after the fix above).

### 13 Dec 2026: the build order is done
All 28 feature plans, in the README's order (step 0, then waves 1 to 9), are built on `build/features`, one commit each, each with its own check set in `tools/checks/fNN` and an "As built" section in its plan. `main` is untouched and nothing was put online.

### 13 Dec 2026: build step 28, objects break only when hit (the user's playtest)
- **The user, after playing:** "Objects are getting broken while running to it, it should break only when you hit them"; "Objects are very low-detailed, looks like just blocks. It needs to be understandable in a pixel form. Do a visual overhaul, improve models." Also asked for a list of what's missing (music per area and the ending, mocap that would improve the animation, and so on).
- **The fix (`breakables.js`):** running, walking, rolling or wall-running into a small thing no longer breaks it; Kai shoves it aside (up to 0.3 m a step, staying on its floor and out of walls) with a little wobble and a clack. Hits still break: punches, kicks, thrown props, a thug knocked in, a slide (the slide trip) and an air kick. Big things block, as before. The zip line's washing still flies off as Kai passes (a set piece). Nothing moved, so placements and routes are unchanged.
- **Old check changed on purpose:** f03's "running into a small thing breaks it" is now "it's shoved aside, not broken, and Kai doesn't slow", plus "a punch breaks it" (34 checks).
- **Checked:** f03 34, f15 80, f19 26, f21 16 pass; the full run comes after the look work.
- **The look (`src/game/looks.js`, second commit):** one shared pixel texture sheet (256 × 256, 64 tiles of 32 px, painted in code: crate faces, cardboard and tape, barrel hoops, porcelain, lantern paper, a TV screen, fish in water, mahjong felt, fruit, cloth, a vending front, an arcade screen, fur, and so on; invented glyphs only, no words or brands). Each kind gets a look made of boxes, cylinders, tubes and low balls on that sheet; its old `boxes` stay its footprint (bounds, collider, height, hits), so placement, the camera rule and the checks are unchanged. Done for all 30 breakable kinds, the training dummy and the fireworks crate, the nine props, the toys (vending, arcade, payphone, gong, radio, cat, trolley) and the side-job items (a real cat, the noodle bowl, paper lanterns, crates of ice). `?oldlook` shows the old boxes (before-and-after pictures; `plans/look-before-after.png`).
- **Builder:** `W.breakable` builds a kind's look when it has one; its light is baked once per object (the light on the six sides of its box, blended by each normal) instead of per vertex, so the extra detail costs almost nothing at load. Things made while playing (entrance crates, the dojo's dummies, the Lion's crates) get the same look with a simple sky light.
- **What's missing** is written up for the user in `plans/whats-missing.md` (music per scene, Mixamo clips with search words and file names, sound, departures, open questions).
- **Old check changed on purpose:** the Area 1 vertex guide in `s2/mkextra.mjs` is now 48,000 (was 38,000): the new look adds about 6,500 there (44,469), still 60 fps.
- **Checked (headless, silent):** full run: Area 1 77, Area 2 105, Area 3 122, lab 74 (after the guide change), every feature set passes; f22's gantry-duck share came out at 50% once (it's random) and passed on a rerun (21).

### 13 Dec 2026: build step 29, the rest of the visual overhaul (plan in `plans/visual-overhaul.md`)
- **The user:** "Plan it and do the rest one by one - bouncy objects, buildings, characters and rest what is left." Four stages, each with its own commit: bouncy objects, buildings, characters, everything left.
- **Stage 1, bouncy objects:** the texture sheet grew to 128 tiles (256 × 512). New `W.ensureAtlas()`, `W.addLook()` and `W.decor()` in the builder (a look with its own mesh, lit once). Each of the 19 bouncers keeps its exact colliders (their faces hidden) under a new look: a round striped umbrella with a rim and a finial on a pole and base; ticking-striped mattresses with piping and a pillow; a parked car with a body, cabin windows and pillars, wheels with hubs, bumpers, a front grille and lights, white headlights and red tail lights (the alarm still flashes them); a green ribbed dumpster with wheels and handles and a ribbed lid (it still flips open on its hinge); a round red festival drum with gold studs and a skin top. `?oldlook` keeps the boxes. Picture: `plans/look-bouncers.png`.
- **Checked:** f12 26, lab 74 pass (the full run comes after stage 2).
- **Stage 2, buildings:** new `src/world/dress.js`, run by `W.finalize` for Areas 1 to 3 (`W.areaKey`; the chase and the train keep their own windows, `W.noDress`). It dresses tall, visible, still walls near the main path (from `trails.js`), skipping cutaway walls, gates and doors that open, anything that moves, wall-run faces and hidden faces: windows in up to three rows from 3 m (lit warm, lit cool, dark, shuttered, barred) with frames, and on south faces sills, air-conditioners and a drain pipe; roller shutters, lit shop windows under awnings and doors on ground floors beside the path (side walls get only the flat parts, so nothing sticks out where Kai hugs a wall); posters and the odd vertical neon sign on street walls; low air-conditioners, vents, skylights and antennas on roofs Kai never walks on; a light painted edge round wall and roof tops. No colliders. Wall decoration gets a light bake without shadow rays (`P.cheap`). Colliders now remember their group, faces and material. Area 2's three cloth tables are banquet tables (cloth with a red runner, a turntable, bowls, plates, a teapot) over the same colliders. Picture: `plans/look-buildings.png`.
- **Found by the checks and fixed:** Area 2's camera checks caught a shop awning on a side wall hiding Kai as he hugged it, and windows on the cold store's door (a gate) staying put when it hides; gates, doors and moving boxes are now left alone and side walls get only flat decoration. The old test street's fixed vertex count caught the dresser running there; it now runs only in Areas 1 to 3.
- **Old check changed on purpose:** the Area 1 vertex guide is 58,000 (51,347 now, still 60 fps).
- **Checked:** Area 1 77, Area 2 105, Area 3 122, lab 74, f03 (before the fixes: its only fail was Area 2's camera check, rerun in the full run at the end).
- **Stage 3, characters:** new body options in `body.js`: `apron` (a bib on the shirt and a skirt to the knees), `vestShirt` and `sleeve` (a vest open at the front over a shirt), `pinstripe`, `pantsStripe` (a stripe down each trouser leg) and `straw` (a conical straw hat). Each enemy kind and giver gets a look of its own (only when `?oldlook` is off): Red Fists a red trouser stripe; the Bruiser knee and elbow pads; the thrower an olive vest over a cream shirt; the batter pinstripes and trouser stripes; the grabber braces; the acrobat a gold sash; the wok chef a tall chef's hat and a navy apron; Auntie Fong a cream apron; the noodle man a red apron; the cook a chef's hat and a white apron; the boatman a straw hat; the lantern lady a red apron; the crew dark caps. Kai is unchanged. Picture: `plans/look-characters.png` (old above, new below).
- **Checked:** f09 29, f26 20, f27 16 pass.
- **Stage 4, the rest:** buns (a soft dome with a pleated top and a red dot), tea cups (porcelain with tea), the entrances' door panels (two-panel wooden doors with a handle), crate lids and the kicked-over table (a cloth top) all use the atlas (`PICKUP_LOOKS`); the train's car roofs get cream painted edges, dark ribs across and a hatch (flat, nothing to trip on). Picture: `plans/look-train-roof.png`. Left as they were, on purpose: the seals (already a coiled gold dragon), the hazards (already painted floor patches), the film reel, the chase's vehicles and the backdrop (the chase and train already carry lit windows).
- **Checked (headless, silent), all four stages together:** full run: Area 1 77, Area 2 105, Area 3 122, lab 74, and every feature set f00 to f28 passes (34 sets, no fails). `?oldlook` shows the old look everywhere.

### 13 Dec 2026: build step 30, bug fixing so the game can be finished (the user's playtest)
- **The user:** "check the missions, boss fights. For example, in the car chase, the car stops when you stop. Also, we need to make car chase more fun... more different obstacles. And also in the kitchen fight, the boss is behind the counter, and when I hit the boss or other two guys, their health is not going down... In general, I want you to do a bug fixing. I want the game to be able to finish properly." Also asked why the first boss is a tiger and not a human (it's the Lion: plan 23's lion-dance costume with a man inside; left as it is, a question for the user).
- **The kitchen fight, the real bug:** the Head Chef stood 1.2 m behind a 0.8 m counter, 2.3 m from Kai at its front, so no punch could reach him; the only way in was vaulting the counter during a 2.6 s restock window nothing explained. The counter is 0.55 m deep now and he stands right behind it (`harbor.js`, `harbor-runtime.js`): a punch across it reaches him (measured: 1.4 m connects without a step in).
- **Guards that block forever (shared rule, `thug.js` `noteBlock`, `GUARD_BREAK`):** every blocked hit from Kai counts; the third in a row (each within 2 s) knocks the guard aside ("GUARD BROKEN!"), and the first block of each kind of fight shows a hint. The wok chef staggers open 1.3 s; the Head Chef in part 1 drops into his restock opening (3 hits, then the shove), in part 2 he's stunned; the Lion's head comes off (so it can be beaten with no fireworks crates left). The old ways still work and are quicker.
- **The chase car, the real bug:** "running clean" counted any run over 4 m/s in any direction and any time in the air, and the car then took Kai's forward speed, so running back at it, sideways or jumping on the spot stopped it. Now forward progress is measured from his position over the last 0.3 s; fleeing at half his top speed or more (lane changes count) keeps the car at his pace, clean vaults and wall runs hold it too, and anything else (standing, running back, straight sideways) lets it come on at full speed.
- **New check set `tools/checks/f29`:** a bot that fights with keys only (`bot.js`: walks up, punches and kicks, circles after blocks, waits by entrances; reads the game, never writes enemies). Every fight in Areas 1 to 3 (plaza, market, the Lion, sentries, the Bruiser pair, dining, kitchen, the Head Chef, bay, hall, the Twin Suits and the Iron Vest, tenement, balcony, scaffold, hotel, terrace, Master Leung) must be won in time with at least a quarter of the hits landing, and each must move its mission on. The chase's car must come on at full speed when Kai runs back or sideways and keep his pace when he flees. 30 checks pass; fights take 2 to 16 s of plain attacking (the Head Chef 14 s).
- **Checked:** f29 30, f09 29, f21 16, f23 34, f28 28, Area 2 105 pass.
- **The chase, more fun (own commit):** moving obstacles in `chase-runtime.js` (`MOVERS`): a delivery scooter cuts across the street at 15.5 m after a horn ("SCOOTER! JUMP IT OR WAIT!"); on the open straight a crash and "BARRELS! JUMP OR FIND THE GAP!" start two waves of rolling barrels (from 137 m and 141 m, 2.2 s apart), the first leaving the middle free, the second only the west lane. A touch costs 10 and a stumble (the car gains); all are under 1 m, so a jump clears them; the car smashes any it meets; a checkpoint restart resets them. Each stretch has its own look on the walls: red lanterns along the market (0-50), roller shutters and sacks along the warehouse stretch (50-90), neon signs and posters along the last straight (112-140). Picture: `plans/look-chase.png`.
- **Old check changed on purpose:** f21's clean runner now jumps the scooter and steers through the nearest barrel wave's free lane, as a player would (16 pass, no bumps or hits on a clean run). A runner who doesn't dodge is hit by the scooter and a barrel (measured).
- **Not judged:** whether the chase is fun now can only be told by playing it.
- **Full run after build step 30:** all 35 sets pass (Area 1 77, Area 2 105, Area 3 122, lab 74, f00 to f29).

### 13 Dec 2026: build step 31, the user's music and sound files
- **The brief** (written by the user's fork session, pasted by the user): wire the new music (chase, train, leung, credits, dojo-waves, morning; already in `assets/music`) and 19 sounds in `assets/sound`, with the code sounds kept as the fallback. Missing on purpose, keeping today's behaviour: music for the Lion, the Twins, the Chef, a calm dojo, the stall and the clear card; the sounds whoosh and steps-tiles.
- **The files (ffmpeg; originals kept outside the repo):** leading silence trimmed (block, kick, body-fall, cans, punch, punch-heavy, the smashes, steps-concrete/wet/wood); every sound set to a -1 dB peak (punch +14.4 dB, finisher +13.3 dB); `thunder-clos.mp3` renamed `thunder-close.mp3`; `leung.mp3` lost its 1.1 s of silence (its fade-in stays); `credits.mp3` lowered 1 dB.
- **Music:** the chase plays `chase`, the train `train`, Leung's duel `leung` (other boss fights keep `boss`), the reveal and credits `credits` (90 s, once; clear cards keep `wrap`), dojo survival `dojo-waves` (practice keeps `backstreets`); the sunrise's `morning` now loads.
- **Sounds (`audio.js`):** `SOUND_FILES`, `SOUND_MAP`, `SOUND_LEVEL`; `Sfx.loadFiles()` on unlock; `play(name)` uses the file once it has loaded and the code sound otherwise (a missing or broken file never breaks a sound); same mute and effects volume, and the slow-motion pitch. hit → punch, hitHeavy → punch-heavy, hitFinish → finisher, block and parry → block, ko and fall → body-fall, smashes by material (wood, glass, clay, metal; smash and propBreak → wood), the vending machine's can drop (now its own `cans` sound) → cans, thunder → close then far, the rain → the file looped with a 0.5 s blend at the seam, the ending's applause → the file. `kick.mp3` is the same file as `block.mp3`, so it's left out and the kick keeps its code sound until the user sends a new one. Footsteps: each steps file is cut into single steps where the loudness jumps (5 or 6 each), one at random per step; the floor under Kai picks the file (`audio.floorOf`: a grate, tin or metal top is metal, wood, planks, decks and crates are wood, anywhere in the rain is wet, the rest concrete).
- **Checks `tools/checks/f30` (silent: an offline audio context):** every sound and music file decodes; each game sound plays its file (from the player's own log); thunder close then far; footsteps by floor; a missing file falls back without breaking; the rain loops its file; the applause plays; each scene asks for its own track (chase, train, Leung, the sunrise, the credits, the dojo). 15 pass.
- **Old check changed on purpose:** Area 3's flow expected the duel to start with the `boss` track; it's `leung` now (`a3/mkflow.mjs`). That one line also failed inside f00, f03 and f08, which rerun the old flows.
- **Checked:** full run: Area 1 77, Area 2 105, Area 3 122 (after the change), lab 74, f00 56, f03 34, f08 25 (after the change), f30 15, and every other set passes.

### 14 Dec 2026: put online (the user: "put it online")
- **Deployed build/features** (as it stands, not merged into main) to stuntmaster.nesirmuradov.com: synced and re-baked the 22 clips, packaged with `tools/make-upload.sh`, deployed with wrangler (version 69e6003d). stunttest.nesirmuradov.com is untouched (it's built from main).
- **`make-upload.sh` now packs the music and the sounds** (it used to pack only the code and the baked clips, so the online game would have had no music or sounds); `kick.mp3` is left out (unused, a copy of block.mp3). The upload is 28 MB, with no raw FBX.
- **Checked live:** the page carries the new build stamp; the music, sounds and clips are served; the live game loads Area 2 with the new kitchen counter and the dressed walls.

### 14 Dec 2026: backed up to a private GitHub repo
- **The user:** "Yes, private repo".
- A private repository holds `main` and `build/features`. (This public copy came later, on 27 Dec, with a fresh history.)
- The history was tidied before the push, so commit IDs written in this file before 14 Dec no longer exist.

### 14 Dec 2026: the game moved to kai.nesirmuradov.com
- **The user:** "move the game from stuntmaster.nesirmuradov.com to kai.nesirmuradov.com."
- `wrangler.jsonc` now attaches both custom domains to the Worker, with a small `worker.js` in front of the static files: requests to stuntmaster.nesirmuradov.com get a permanent redirect (301) to the same path and query on kai.nesirmuradov.com, so old links keep working; everything else is the same static build (`run_worker_first`, `env.ASSETS`). Deployed as version ee18eafc (the game files unchanged).
- This also takes the `stuntmaster` address off the twist list (CONTEXT's open question, plans/features/01-plot-twist.md); the title "Kai: Midnight Stunt" and the browser tab's "stunt test (working title)" still hint at it.

### 14 Dec 2026: three pillar agents, merged (combat, enemies and bosses, levels)
- **The user:** start three Opus agents (medium effort), one per pillar (combat feel, enemies and bosses, levels and set pieces), to review, test, play, bug-hunt and improve each to 10x, noting and planning everything. Each worked in its own worktree and branch (`pillar/combat`, `pillar/enemies`, `pillar/levels`); their full write-ups, evidence and pictures are in `plans/pillars/combat.md`, `enemies.md`, `levels.md` and `plans/pillars/pics/`.
- **Combat:** plain thugs could never hit a Kai who stood still (the fist stopped 1.1 m short); now the punch steps in, aimed once, with a red glint and a tick as the tell; guard faces the swinger; an attack buffer (0.2 s); the struck enemy shakes in the hit-stop; one plain thug may swing at Kai's back while he attacks (`flankEvery`, 0 switches it off). Checks `tools/checks/fcombat` (19).
- **Enemies and bosses:** bosses lost to mashing (each jab cancelled their wind-up); now they keep their footing (`POISE`: wind-ups go through jabs, a flashing break-out shove after three hits in a row), Leung's phases can't be skipped and phase 3 has a counter stance; groups take turns with a breather, hold back and spread round Kai; the Lion reads as a lion-dance costume with two men inside (legs, hands, the face; an opening; a charge lane; a rear-up stamp; hazard and crate bugs fixed); the Twin Suits fight as a pair (pincer, scissors), the Iron Vest waits his turn; the Head Chef's spin shows its line; a title banner for each named fight. Checks `tools/checks/fenemies` (32) and an audit tool.
- **Levels:** the chase is 220 m with a shape (a jog round planters, a narrow alley with a bridge, a fruit-market square with a handcart, then the old straight), the car follows the street, a 4th checkpoint; the guide arrow follows the real routes in Areas 1 and 3 (`routeGoal`). Checks `tools/checks/flevels` (24).
- **The merge:** levels and enemies merged cleanly; combat overlapped enemies in `thug.js` (both made the punch step in): kept the combat step-in (aimed once, with its tell) plus the enemies' flash, the enemies' breather between turns plus the combat flank, and the bosses' break-out. f02's teaching-spot check: both had changed it; kept the version that clears the thugs and resets health.
- **Found by the full run after the merge and fixed:** f00 caught 4 thugs fighting at once in Area 2 (once in two runs): a hurt or knocked-down thug left the count, a 4th joined, then the first got up. The cap's counter (`game.engagedCount`, main.js) now counts thugs who are hurt, staggered, down, getting up or being thrown (the `engaged` flag itself is unchanged, as nine other places use it). f00 passed 3 runs out of 3 after.
- **Checks:** full run after the merge: Area 1 77, Area 2 105, Area 3 122, lab 74 (its Leung job hit its time limit under load once, then gave all 11 alone), fcombat 19, fenemies 32, flevels 24, every other set passes; after the cap fix f00 56 (x3), f29 30, fcombat 19, fenemies 32, f10 19, f09 29.
- **Also on its own branch, not merged:** `pillar/maps` (worktree `games/kai-pillar-maps`): new map designs for every section, design only (`plans/new-maps/`, open-but-linear zones with one gate each), waiting for the user's choices.
- **Waiting on the user:** difficulty (standing still costs about 9 health a second against 3 thugs; mashing Leung can lose), keep the swing at Kai's back, the chase's length and the handcart, which new maps to build.

### 15 Dec 2026: the dev line off the live title menu; the easy wall run
- **The user:** "remove test street dev from online version." The title menu's dim "TEST STREET (DEV)" (and "TEST LAB (DEV)") line now shows only on the local server (localhost or 127.0.0.1) or with `?dev` (`main.js`, `freePlay`). **Online:** to keep the pillar work local, only that one line was patched into the existing `kai-stunts-upload` (still the 14 Dec build, c240831) and its script stamp bumped; deployed as version c0fff890. Checked live: the title shows PLAY CAMPAIGN, AREA SELECT, OPTIONS and nothing else.
- **The user:** "how do I wall run? it should be as easy as jumping on the wall and moving along the lines of wall with the controls. Just like in old Prince of Persia games." Before, a run needed a running jump at 3.5 m/s along a tagged wall with the direction held within 50° of the wall's line, so a jump at the wall did nothing.
- **Now** (tagged walls only, still one per time in the air, same speed, length, sink and jump-off numbers):
  - **No run-up:** in the air beside a tagged wall (at least 0.9 m above the floor, as before), holding any direction that isn't away from the wall starts it.
  - **Holding along it** (20° or more off straight-in, `WALLRUN.grabCone`): he runs that way at once.
  - **Holding straight into it:** he grabs the wall at the top of the jump (rising slower than 1 m/s, `grabRise`), facing it, sliding down slowly (0.5 m/s); left or right then runs him along it (the run's clock and height start then); with no direction he lets go after 0.6 s (`grabTime`). While he's still rising, Space is the old wall kick, as before.
  - **Steering:** holding the other way mid-run turns him round; letting go keeps him running. Space jumps off (from a grab: straight up and away); K is the wall-run kick (from a grab: out from the wall).
  - `WALLRUN.minSpeed` and `holdCone` are no longer used.
- **Checks:** `tools/checks/f02/mkeasy.mjs` (8 new: no run-up, grab then steer, turn round, let go, away does nothing, no keys does nothing, jump off a grab), added to `f02/run.sh`. f02: 36 pass (the 28 old ones unchanged).

### 15 Dec 2026: every building wall can be wall-run
- **The user:** "why cant we make it run every wall?" then "yes, building walls".
- `src/world/wallruns.js`: in Areas 1 to 3 every brick, plaster, concrete, tile or warehouse wall, and the rooftops' plain building blocks, at least 2.6 m tall and 2 m long, take a wall run on their south, east and west faces (never north: the camera). Not crates, containers, stalls, sheds, fences, metal, anything that moves or opens, nor the wall-kick chimneys. `markAutoWallRuns` runs before the wall dresser (which now keeps air-con boxes below 3.4 m, shop awnings and drain pipes off these faces, so Kai doesn't run through them) and `openAutoWallRuns` after it. `?handpicked` keeps only the old walls.
- **Shortcut check:** a probe over every runnable face (every floor in front, each metre) for ledges a run and its jump-off reach that a plain jump can't. 13 faces did; they were closed with `W.noWallRun` (Area 1: the tenement, corner building X18, the tea shop front, the east arcade's west ends, R1; Area 3: five rooftop faces). Then 142 faces open: Area 1 47, Area 2 34, Area 3 61.
- **Checks:** `tools/checks/f02/mkallwalls.mjs` (per area: faces open, the probe finds nothing, real runs from a standing start; and `?handpicked`). f02: 46 pass. Full run: Area 1 77, Area 2 105, Area 3 122, lab 74, every feature set passes (fenemies missed one under load, 32 alone).
- **Also:** research on the invisible walls at the camera side, `plans/camera-edges-research.md` (sources are thin; ranked ideas: dither-fade what hides Kai, visible low barriers, a soft edge).

### 15 Dec 2026: plan 31, climb anything (the vertical wall run, side leaps, back flips)
- **The user:** "I also want to include vertical wall run and then jump either left, right or back. I know it will create moments like unreachable places becoming reachable but its okay. So almost anything needs to be climbable." Asked whether story gates, boss courts and map edges stay locked: "open everything". Plan: `plans/features/31-climb-anything.md`.
- **The moves** (`player.js`, numbers in `config.js` `WALLRUN`): in the air, holding straight into a climbable wall, Kai runs UP it (2.2 m in 0.45 s, slowing; "WALL CLIMB!"), grabs a ledge that comes in reach (the old ledge grab), hops onto the top if he passes it, else holds on 0.6 s. During the climb or the hold: Space alone or with back = a back flip (7.0 up, 5.5 away; "WALL FLIP!"); Space with left or right = a side leap (6.5 up, 5.0 along, 2.5 away; a direction pressed up to 0.15 s before Space still counts); left or right alone = the sideways run; K = the wall-run kick. Space as he first touches the wall while rising is still the old wall kick (the climb starts 0.9 m above the floor).
- **Chains:** one run per wall per time in the air; a jump off onto a *different* wall allows another (alley climbs). The old rule "one per time in the air" now means "not the same wall twice".
- **What's climbable** (`wallruns.js`): every solid face facing south, east or west, at least 1.5 m tall and 1 m long, in Areas 1 to 3: buildings, crates, containers, stalls, sheds, fences, metal, the wall-kick chimneys. Never north faces (the camera), invisible stops (the map's edge; kept so Kai can't leave the world), or things that move, open or break. The 13 shortcut closures were removed from the districts. Faces: Area 1 119, Area 2 99, Area 3 87. The lab, dojo, train and chase keep their hand-picked walls only.
- **Falls** never hurt (a heavy landing or a roll), so high roofs needed no change.
- **Clips:** new name rules for `Wall Climb Run`, `Wall Back Flip`, `Wall Side Leap` (stand-ins until then: the run cycle facing the wall, the front flip, the jump). The full list of moves without mocap: `plans/mocap-wishlist.md` (34).
- **Checks:** `tools/checks/f02/mkclimb.mjs` (11: climb, height, back flip, side leaps, switch to the sideways run, alley climb, not the same wall twice, the wall kick, the tea shop ledge in Area 1, a container). The shortcut probe in `mkallwalls.mjs` is now a report only (the user accepted new reach). f02: 57 pass. Full run: Area 1 77, Area 2 105, Area 3 123, lab 74; f22 and fenemies missed under load (21 and 32 alone); every other set passes.

### 15 Dec 2026: the see-through round Kai, and fences instead of bare invisible walls
- **The user:** "we also need to find a better solution for the invisible walls due to the camera angle" (research: `plans/camera-edges-research.md`), then "Yes, build the fade".
- **The see-through** (`src/ps1/material.js`, fed from `main.js` each frame): every world surface (the builder's materials, `uSee`) that lies within 1.5 m of the line from the camera to Kai's chest, more than 0.5 m in front of him and higher than 0.25 m above his feet, breaks up into a 4 × 4 ordered dither (up to 92 % gone in the middle, fading out at the edge of the tube). Characters never fade. On the low-resolution picture it reads as the PS1's own dither. `?nosee` switches it off. It matters most now that Kai climbs anything: behind a taller building he no longer disappears (pictures in `plans/see-through/`).
- **What it can't do:** replace a whole south edge with a tall solid wall (the camera looks over that edge at the whole street, so it would hide everything, not just Kai).
- **The edges instead** (`src/world/edges.js`, `edgeFence`): a 2.1 m chain-link fence with posts every 3 m and a top rail, see-through, no collider of its own, in front of each south invisible stop: Area 1 on the street's 0.9 m south wall; Area 2, where the street ended in nothing, a new 0.6 m kerb wall plus the fence; Area 3 a 1.5 m fence on the summit deck's south kerbs (D3, D18). The invisible stops behind them still do the stopping.
- **Checks:** `tools/checks/fsee` (12: every world surface takes part, Kai never, it follows Kai, `?nosee` turns it off, both south edges still stop a jump). Full run: Area 1 77, Area 2 105, Area 3 123, lab 74, every feature set passes (f20 missed one under load, 19 alone).

### 15 Dec 2026: put online (the user: "put it online")
- **Deployed build/features at 9556473** to kai.nesirmuradov.com (version 047382c4): everything since 14 Dec goes live together: the three pillar merges (combat, enemies, levels), the easy wall run, wall runs on every wall and plan 31's climbing (vertical run, side leaps, back flips, alley climbs), the see-through round Kai and the south-edge fences. The test street line was already hidden online (since version c0fff890).
- **Clips:** synced (22, unchanged); the re-bake failed because Google Chrome was missing from /Applications at that moment (the headless tools need it), so the 14 Dec `clips.json` was used: git shows no clip file changed since that bake.
- **Checked live:** the new build stamp loads; Area 1 has 119 climbable faces; the see-through is on (Kai shows behind the brick building); 22 clips, no stand-ins; the only 404 is the expected look for the local `mocaps/` drop folder. Files are served with `max-age=0, must-revalidate`, so returning players get the new modules.
- Not pushed to GitHub (not asked).

### 15 Dec 2026: plan 32, proper item placement and a look for each area
- **The user:** "the items on the map are scattered randomly and dont really make sense. Look at all the map and items and give them a proper placement" and "the atmosphere on each level looks same because graphically there is not much different. each level should have their own distinct visual look." Plan: `plans/features/32-dressing-and-looks.md`; pictures in `plans/dressing/` (before, after, looks, signatures).
- **Why it looked random:** `placeBreakables` dropped about 110 breakables per area at seeded-random spots near the coin trails, at random quarter turns, so crates, tables and stalls stood alone in open floors.
- **Set dressing** (`src/game/breakables.js`, new `placeBreakables`; the old one is `placeBreakablesScatter`, `?scatter` brings it back): small sets of 1 to 3 things side by side against real walls, backs to the wall and fronts facing out, chosen by the zone (street: back doors with bin bags, shop fronts with signboards and plant pots, stacked deliveries, parked bikes; market: produce, steamers, fish tanks; indoor: shelves of bottles and plates, a TV corner, and tables in tidy rows with a chair each side; pier: cargo, drums, fishing gear; roof: washing lines, dishes, plant pots, bamboo). Roofs and piers also use the rim of a raised floor. All the old safety rules stay; on purpose, set members may stand flush to a wall and side by side (they never overlap). Big things never stand against a wall Kai can wall-run (it would block the run): in markets and indoors the set stands 0.9 m forward, a stall row with a lane behind; elsewhere the big things are left out. Nothing on north faces (from the camera a thing there is behind its wall and the two together hid Kai), nothing under an overhang, canopy or hanging thing. The camera's north-edge rule now stops at a wall rising from the same floor (the ground under a building isn't a floor anyone sees). Counts: Area 1 113, Area 2 115, Area 3 104 (the check wants 100 to 120). Weapon props, toys, hidden-bun crates and the daredevil spots' own breakables didn't move.
- **The looks** (`src/game/area-look.js`; `?oldlook2` turns all of it off): each area its own colour family. Area 1 a warm red-lantern night (amber-brown fog, orange city glow, warmer baked light in `backstreets.js`, steam rising from 8 street grates). Area 2 sea fog before four in the morning (thick grey-green fog from 9 to 40 m, no moon, washed-out colour with green shadows, a red-and-white lighthouse on a rock in the bay past the east pier with its beam sweeping low through the fog, six fog banks drifting over the water). Area 3 high, clear and cold (deep navy sky, stars, thin far fog, a neon magenta grade, and the gaps between the roofs glowing pink from the street far below; the grade eases to a plain morning and the stars and glow fade at the sunrise). Each area also gets a colour grade in the screen pass (`pipeline.js setGrade`: shadow lift, highlight gain, saturation; before the HUD and the 15-bit cut) and its own wall and ground tints on world surfaces (`material.js` `uWallTint`/`uGroundTint`, by which way a surface faces).
- **Tried and dropped:** stars and a far lighthouse barely show, because the game camera looks down at 39°; car lights on the street far below in Area 3 never show at all (looking down into a 3 m gap shows only the wall going down), hence the gap glow and the lighthouse moved near.
- **Checks changed on purpose:** f03's shove test now picks the first small thing with a clear run past it (things now stand against walls). New in f03: at least 90 things per area dressed in sets, each against its wall or rim, most sets of 2 or more.
- **Tools:** `tools/shot.mjs` and `s5/shot5.mjs` fall back to the test Chrome in `~/.cache/puppeteer` when Google Chrome is missing from /Applications (it was, today). `tools/checks/mkdress-shots.mjs` (pictures at nine places), `tools/checks/sheet.py` (a contact sheet).

### 15 Dec 2026: seven new mocap clips wired in
- **The user:** "I added some mocaps, wire them in, will do the rest as I find it." They were put in the game's own `assets/mocap`; moved to the drop folder `games/mocaps` (where `tools/sync-mocap.mjs` picks them up) and synced: 29 clips now.
- `Wall Run`, `Wall Climb Run`, `Wall Back Flip`, `Wall Side Leap`, `Bar Swing` matched existing slots. New slots: `wallHold` (`Wall Hold`, played while Kai holds on at the top of a wall climb; else the fall pose) and `swingRope` (`Rope Swinging`, ropes only; it used to land on the bar swing's slot).
- **Fixes the clips needed** (`src/anim/moves.js`, `player.js`): `Wall Run.fbx` was exported in metres (hips at 0.72 where every other clip has about 94 cm), so Kai sank to the floor; any clip like that is now scaled back to centimetres. The climb loop's own 1.5 m rise is taken out (the game lifts Kai); the back flip's and side leap's arcs are flattened (the physics jump owns them, as for the old jump and flip). The game's own 35° wall-run lean is off when the Wall Run clip is there (with both he lay flat). Swing clips run in step with the game's swing (their highest point at the front of the arc) and Kai is moved so the clip's hands stay on the bar or rope.
- Pictures: `plans/mocap-check/` (crops). Wish list rows 1 to 5 and 8 marked DONE; f13's clip-name check covers the three new names.
- **Two follow-up fixes the checks found:** pinning the swing clip's hands moved Kai's body off the old arc, so let-gos fell short (f13, 5 fails): now only the drawn body is shifted (`swVis`), the body stays on the arc. The wall back flip, now playing its own clip, was no longer called `flip`, so letting go of Space cut its rise and the alley climb missed the facing wall (f02): it's exempt from the jump cut again and lands like a flip.
- **Full run (plan 32 and the clips):** Area 1 77, Area 2 105, Area 3 123, lab 63, f03 43 (with the new placement checks), every feature set passes; f13 44 and f02 57 after the two fixes above, run alone. The lab ran before the clips were synced.

### 15 Dec 2026: put online (the user: "Yes, put it online")
- **Deployed build/features at d3ece8a** to kai.nesirmuradov.com (version b038894a): plan 32 (set dressing, each area its own look) and the seven new clips.
- **Clips:** synced and baked (29, `clips.json` 775 KB) with the spare test Chrome (Google Chrome is still missing from /Applications; `shot.mjs` falls back to `~/.cache/puppeteer`).
- **Checked live:** build stamp 202612152139; "MOCAP CLIPS: 29"; the Wall Run clip comes through in centimetres (hips 72); wall hold and rope swing present; Area 2 look, lighthouse and grade on; 117 breakables, 106 in sets; the only 404 is the expected `mocaps/` folder look.
- Not pushed to GitHub (not asked).

### 16 Dec 2026: wall run fixes, the fade everywhere, the stunt board, Hook's cues, the ending's bow, guard and dodge thugs
- **The user:** "wall run works good on one direction but there is a problem on the other side"; "wall run shouldnt happen on small boxes"; "when wall running, character should only run one side, if I press the opposite direction, it shouldnt turn the other way around"; "fade is not working on some parts of the map"; "there is a ladder that is not going anywhere and not climbeable"; "hook section of the map is not fully clear on what to do"; "use still position for idle after the game finishes and then they can bow"; "most of the thugs are just three hit enemies, need variation, blocking on their side or dodge to make the game more interesting".
- **Wall run, the other side:** the Wall Run clip is made for a wall on Kai's right; with the wall on his left it leaned him into it (he looked like he was flying flat). Now he's drawn mirrored then (`player.js`, root scale x −1; three.js flips the face winding itself).
- **One way only:** once a sideways run has a direction, holding the other way does nothing (from a climb or a hold he can still pick a side). f02's "turn round" check changed on purpose.
- **Proper walls only** (`wallruns.js`): a face needs 2.2 m of height and 2.5 m of length, and crates never run. Faces now: Area 1 89, Area 2 72, Area 3 69 (were 116, 98, 85).
- **The fade:** toys (vending machines), neon signs and their cables, weapon props, hazards and entrances were made outside the map builder and never faded. A sweep in `main.js` (about once a second) turns the see-through on for every material in the scene except characters' (`Rig` roots carry `userData.character`) and the sky's. fsee: 2 new checks.
- **The ladder that went nowhere:** every real ladder in Areas 1 to 3 climbs top to bottom (tested); the kick-down ladders are hidden until they drop. The one that looked climbable is Area 3's BOARD BRIDGE stunt spot: a free-standing 4.4 m ladder at the roof's edge, only there to be kicked over. It's now a tall scaffold board with a striped top (`spots/defs.js`), same stunt.
- **Hook's crane** (`minibosses.js`, `rooftops-runtime.js`): Mei says what to do as the fight starts (dodge the hook when the red line flashes; when it stops, jump on, ride it up, punch the three red clamps); while it hangs the hook flashes, a bobbing arrow points at it and "JUMP ON THE HOOK!" shows until he's ridden it once; riding up, the arrow moves to the next clamp, the clamps blink and "PUNCH THE CLAMP!" shows at the top. It hangs 2.2 s now (was 1.5).
- **The ending** (`ending.js`, `pose.js bowPose`): everyone stands still (the idle clip's first frame, held) instead of the idle loop, and the bow bends at the waist (down, a held moment, up; Kai, Leung, the students and helpers) instead of tipping the whole body from the feet. Seen while checking, not changed: one student near the camera is stuck half-lying in the reveal (it was like that before).
- **Guard and dodge thugs** (`thug.js TRAITS`, `main.js giveTrait`, a new `thugQuick` look in `body.js`): in Areas 1 to 3 every suited thug holds his guard (blocks front punches through a whole combo; kicks, slides, throws, props and hits from behind get through; three blocked punches still break it), and every second red thug is a QUICK FIST in a mustard vest and cap who side-steps 60% of front punches and ground kicks, counters quickly, and after two dodges in a row is out of breath (a flinch, no dodging for 2.5 s); slides, throws, props, air and wall kicks always catch him. A one-line hint the first time each is met. Area 1's first pair stay plain. `?notraits` turns it off. New check set `tools/checks/ftraits` (13).
- The special kinds (thrower, batter, grabber, acrobat, chef) still appear only in the dojo and on the train; bringing some into Areas 1 to 3 is a possible next step.

### 16 Dec 2026: main menu after the ending, the chase and the train in area select, seeing the clothes
- **The user:** "after the game ends, we should be able to click to main menu. same as during the game. Also on area selection, car chase and train mission should be there." and "while selecting outfit from aunties shop, we should be able to see the clothes."
- **Main menu** (`menus.js toTitle`): the credits after the ending now list MAIN MENU first (a click or Enter takes it), then AREA SELECT; the pause menu has MAIN MENU under AREA SELECT. It goes to the title over Area 1 (as the dojo's TITLE does).
- **Area select** (`menus.js SELECT_ROWS`): five rows in story order: Area 1, THE CAR CHASE (open with Area 2), Area 2, THE TRAIN (open with Area 3), Area 3. The save's own three-area list (`save.js AREAS`, seals, grades) is unchanged.
- **The wardrobe** (Auntie Lan's stall and the title's clothes): the outfit preview turned Kai in the chosen clothes, but the game camera stayed on the street, so he was a small figure cut off at the bottom. Now a close shot from the front puts him on the left, the list on the right (wider, so the long names no longer run into the prices); the game camera comes back on the way out.
- **Traits, after the full run:** only the map's own thugs get one (the side job's thief had been given one), guards always block front punches (was 90%, which also made a check random), and traits are off in the checks' `?test` mode unless `&traits` (the old route and fight checks script fights for plain thugs; `tools/checks/ftraits`, 14, covers the traits).
- **Full run (17 Dec):** Area 1 77, Area 2 105, Area 3 123, lab 63, every feature set passes (ftraits 14) except: f27's thief checks, which failed on the 16 Dec code too: the area's thugs face a random way at the start and one sometimes spotted Kai by the thief's giver, ending the job quietly by design; the job check now clears the area's thugs first (changed on purpose), f27 16 pass. f24's "60 fps in the rain" reads 0 fps in the headless test browser right now, for the 16 Dec code as well (frames don't run in it at the moment; the game's own step is 0.07 ms and a render 0.48 ms), so it isn't today's changes; rerun when the machine is awake.

### 17 Dec 2026: put online (the user: "Yes, put it online")
- **Deployed build/features at c5c3404** to kai.nesirmuradov.com (version 8cb4af0e): the 16 Dec work (wall run mirrored, one way, proper walls only; the fade for everything; the stunt board; Hook's cues; the still ending and the waist bow; guard and dodge thugs) and the menus (MAIN MENU after the ending and in pause, the chase and the train in area select, the wardrobe close-up).
- **Clips:** 29, re-baked (unchanged). The local server had stopped mid-bake; restarted and baked again.
- **Checked live:** build stamp 202612170906; "MOCAP CLIPS: 29"; area select shows the five rows; 89 runnable faces in Area 1; the look on; in play the plain thugs come out as guards, yellow dodgers and plain ones; the only 404 is the expected `mocaps/` folder look.
- Not pushed to GitHub (not asked).

### 17 Dec 2026: jam polish, round 1 (the jam closes 18 Dec, 11:59 pm PT)
- **The user:** "fix this empty areas on every map (image attached). It should be all polished look." and "jam ends tomorrow so we need to do final improvements ... find any kind of bugs, stuff that doesn't make sense, needs improvement, do it. create a medium opus agent if needed ... After finishing each round of review, ask me" (they check their usage between rounds).
- **The empty areas** (`src/world/outskirts.js`): past each map's edge nothing was drawn, so the play camera saw the fog colour (a flat brown strip by Area 1's start since the warm look). `outskirts()` lays a ground floor under and round the map and rows of lit city blocks just outside the west, east and north edges (no colliders, nothing tall south); Area 2 also gets the sea running on past the piers; Area 3's street far below runs on further. A probe (`tools/checks/mkvoid.mjs`: rays through the play camera along the routes, counting empty ground) went from up to 12% (Area 1 start) and 9% (Area 2 pier) to 0 to 1%. Pictures: `plans/jam-polish/edges-before.png`, `edges-after.png`.
- **Review agent** (Opus, medium): `plans/jam-review-1.md`, 20 items. Fixed this round:
  - the clothes from the clear card's stall (the game is frozen there, so the wardrobe's camera and Kai now run in `frame()` while it's open);
  - the browser tab title ("KAI: MIDNIGHT FIST"; it said "stunt test", a twist leak, live too); no "WORKING TITLE" line or clip count on the loading screen, "LOADING ..." instead of "LOADING MOCAP n/n";
  - the HUD: banners tuck the objective line away, speech bubbles stay below it, the goal arrow stays above the radio strip, the boss bar sits at the bottom above the radio strip;
  - "GO!" (read as "60!") is now "FIGHT!"; CONTROLS has TALK / USE / THROW (Q OR I); a giver calls "PSST! KID! (Q)";
  - R restarts an area only when pressed twice within 2 s; the clear card's panel grows with its rows; the seal counter reads "NEXT MOVE 0/2" (it's the next move's goal);
  - Mei: the yard sentries are "WEST OF THE SHUTTER"; a goal's own radio line gives way to the area's more specific line when both come together (no more near-identical pairs);
  - Area 2: up in the rafters after Wing, the arrow points to his ladder down; during a side job the arrow points at the job's own target (the cat, the customer, the thief, the next crate, lantern or gong);
  - the ending pulls back to 22 m (30 m showed the bare outside of the map), the credits have a dark band behind them; shop and wardrobe footers say ESC like the rest.
  - Left for later: extras not counting toward a fight's counter without a hint (item 17), MOVES listing the GOLD OUTFIT (item 19b).
- **Checks changed on purpose:** f01's ending pull-back now 22 m.
- **Full run after round 1:** Area 1 77, Area 2 105, Area 3 123, every feature set passes; the lab's vertex guide failed (Area 1 90,518 vertices against 58,000: the outskirts' ground was cut into small texture tiles). The outskirts now use big tiles (16 m ground and sea, 6 m blocks): Area 1 52,362, Area 2 37,132 (was 93,422), Area 3 34,122; the lab passes.

### 17 Dec 2026: put online after round 1 (the user: "put it online first and then start round 2")
- **Deployed build/features at 6a3d08e** to kai.nesirmuradov.com (version 4e38ddf9): the outskirts and round 1's fixes. Clips 29, re-baked (unchanged).
- **Checked live:** tab title "KAI: MIDNIGHT FIST"; build stamp 202612171717; 29 clips; Area 1 52,362 vertices; the HUD's NEXT MOVE goal; the only 404 is the expected `mocaps/` folder look.
- Round 2's review agent (Opus, medium) started: chase and train to their end, Area 3 to the ending, real fights with traits, climbing, and a check of round 1's fixes; report to `plans/jam-review-2.md`.

### 17 Dec 2026: three broken moves (the user's playtest)
- **The user:** "wall run backflip is broken", "wall run is broken (now both sides are broken)", "bar movement animation is broken (too fast)", and: "when I said fix the broken things, I meant these type of issues ... Game needs to have proper polished gameplay first. If you are not sure, tell me to test it and share feedback with you."
- **Wall back flip:** Kai was turned to face away from the wall (right for the old stand-in front flip), so the Wall Back Flip clip turned him over backwards into the wall. With the clip he now faces the wall as he leaves it and flips backwards away from it.
- **Wall run:** the 16 Dec mirroring was the wrong way round (the clip is made for a wall on Kai's LEFT), which broke the side that had been fine. Now mirrored when the wall is on his right.
- **Bar swing:** the game's pole swing was 0.9 s a swing, which played the 1.63 s Bar Swing clip at 1.8x. Now 1.5 s a swing, and he drops after 2 swings (3.0 s, was 2.7 s). f13's drop check changed on purpose; f13 44 and f02 57 pass. Waiting for the user to try all three.

### 17 Dec 2026: jam polish, round 2
- **Review agent** (Opus, medium): `plans/jam-review-2.md`, 14 items; the chase, the train and Area 3 to the ending all finish, no JS errors, ~800 scripted wall runs and climbs never trapped Kai. Fixed:
  - **Twist leak:** Leung's lift line said "STUNTMAN ... SPEAKING PART"; now "SO THE KID WANTS A REAL FIGHT." The word rule (`strings.js BANNED_RE`) also catches -MAN/-MEN now.
  - **Area 3's lift:** the 1.5 m gaps onto and off it (a missed jump fell 24 m back to C5) are closed to 0.2 m by steel lips, hazard-striped; the lift still rises between them.
  - **Train:** a half-height step crate before the wagon's 0.9 m crate, so a tapped jump climbs out; Mei says "SLIDE (L) UNDER THE LOW BARS! HOLD SPACE TO JUMP HIGHER."
  - **Thug traits had little effect** (mashing J won): punches never break a guard thug's guard (kicks, slides, throws or hits from behind do); a dodger counter-jabs 0.22 s after each dodge (6, stepping back in; a guard or parry takes it); his hint is "HE DODGES AND HITS BACK. GUARD, THEN KICK HIM." ftraits 13 pass (the guard check changed on purpose).
  - **The ending's wide shots** showed bare grey shapes: the fog closes in as the camera pulls back (morning haze).
  - **HUD:** Leung's banner is cleared on his final blow; pop-ups start below a banner; the same pop-up restarts instead of stacking ("GET UP, KAI!" x3); "E GUARD" in the bottom key strip; no goal arrow or marker under a clear card.
  - **Chase:** par 70 s (a flawless robot run took 60 to 62 s); "SCOOTER! JUMP IT!". The chase and train cards no longer show SEALS 0/0.
  - Left as is: the thug bark "DID THAT LOOK REAL?" (a wink at the twist; the user's call).
- **A slip found and fixed in the same round:** a comment swallowed a closing brace in `rooftops-runtime.js`, so Area 3 didn't load; `node --check` on a `.js` file didn't catch it. Changed files are now checked as modules (a `.mjs` copy).
- **Full run after round 2:** Area 1 77, Area 2 105, every feature set passes except the old "walk off T1 into the lift gap falls" check (Area 3 and f03's broken-route copy): with the lips he now steps onto the waiting lift, so that check changed on purpose (a3 phys 65 pass).

### 18 Dec 2026: the back flip, the bar and the heavy landing, frame by frame (the jam closes tonight, 11:59 pm PT)
- **The user:** "wall run backflip is still need some polish, and bar swing is better but still there is some kind of visual bug. Check them frame by frame."
- **How it was checked:** `tools/checks/film.mjs` (+ `filmsheet.py`) films a move close up from the side every few frames and measures hands, hips, feet and trunk each frame. Before and after sheets: `plans/moves-18dec/`. The measurements are now checks: `tools/checks/fanim` (16, the baked clips included). The last two rounds had only looked at a handful of stills and missed all of this.
- **Bar, rope, neon sign:** the Bar Swing and Rope Swinging clips aren't loops but whole stunts (jump up, one swing, let go, land); looped, he stood up beside the bar and "landed" in the air twice a hang. `moves.js swingSpan` finds the swing part (back to front); `player.js swingPose` sets it by the swing's angle, the rest of the angle turns the body. `afterAnim` (called in `main.js` after the pose) puts the hands exactly on the grip (was up to 27 cm off, a frame late), and eases the catch (0.2 s) and the let-go (0.3 s). Letting go well forward plays the clip's own let-go. The see-through is off on a swing or zip line (it dissolved the bar in his hands). Only drawing changed: arcs, distances and catches are as before.
- **Wall back flip:** the spin is over 0.9 s into the 1.53 s clip; stretched whole over the jump he stood upright in the air on the way down. Now only the push-off and the spin are the jump, timed to the real fall (`fitFlip`), then the clip's own landing; the keys can't turn him round in the middle.
- **Heavy landings, everywhere:** the Hard Landing clip starts 2.1 m up, so after every heavy landing his feet jumped into the air and he came down again. It now starts as his feet touch the floor.
- **Local server:** runs in the Terminal panel now (`python3 games/delivery-artist/tools/serve.py 5310 games` from "AI builds"); the app's preview server stops when the chat is idle. The checks need Node 22 or newer (this shell can default to 20).

### 18 Dec 2026: the three-stage punch and kick combo, and 10 new clips
- **The user:** "I want punch and kick in 3 stages. One press J shows stage one punch. Two press on J, will show stage two and same on kick ... Players could easily combine both. During the punch combo, enemies shouldn't fall to the ground. Only when we kick them at stage 3 kick."
- **The combo** (`player.js pressAttack/comboNext`, moves `jab1-3`, `leg1-3`): J and K count their stages apart, so J,K,J,K,J,K plays all six. Up to two presses wait their turn; a press up to 0.3 s late still continues. Damage: punches 1, 1, 1 (the third is four quick blows); kicks 1, 1, 2. Nothing but the third kick puts a standing thug down (`keepUp`), except that a thug out of health always falls. Mashing J has a gap after the third punch; K goes straight on.
- **Changed with it:** the rising kick is J, J, J, K (was J, J, K, which would block mixing). A kick into an opening (after a parry) still does 4.
- **New clips:** Punch and Kick stage one to three, Hurricane Kick (the spin, hold K; he travels with it so it reaches the thug), Item On Hand Fight cut into three swings (held items moved to the right hand, pointing the way the arm swings), Strafe Left and Right (thugs' legs as they circle; shorter steps at slow speed so the feet don't slide: 1.0 to 0.14 m/s).
- **Leung:** the faster combo kept him flinching, so mashing only ever met his break-out. After a break-out and a 0.5 s opening he now strikes back through blows, with a kick as light as his punch (12).
- **Checks:** new set `fcombo` (22). Changed on purpose: f07 (launcher keys, its timing, 4 damage in all), f08 (the key text), fcombat (the landing kick is `leg1`), Area 1's bruiser (a first-stage kick does 1).

### 18 Dec 2026, afternoon: plan 33 (jump attacks, story scenes, lessons, menus, the new chase)
- **The user:** "different animation when jump punch and jump kick and jump kick hold. Jump kick stays the same ... jump punch I couldnt find proper mocap but have a reference video. Can you recreate it by looking at it frame by frame?"; "some kind of cutscenes. When area 1 starts and ends, same with car chase and other areas. It should be consistent and make sense for the whole story"; "a tutorial screen when the game starts on area 1. Player should also be able to see the moves on the menu later on"; "too many selections on the escape menu. Settings should be on settings"; "change car chase scene map from current to alternative car chase map. Narrower, well designed environment (nothing that visually incorrect like car moving inside the building)". Plan: `plans/features/33-story-tutorial-menus.md`.
- **Jump attacks** (`player.js startFlyPunch, startBicycle`, numbers in `config.js AIRMOVES`): J in the air is the flying punch (`src/anim/flying-punch.js`: key poses read off the video's frames, turned into a clip on the Mixamo skeleton; 2 damage, he stays up). K tapped is the old jump kick, unchanged. K held past 0.16 s is the user's Flying Bicycle Kick (a 0.4 s loop; three kicks of 0.5, the fourth 1.5 and it knocks down; up to 1 s, once a jump). With someone in front both aim for chest height.
- **A loader fix:** Mixamo files can hold an empty "Take 001" beside the real clip; `mocap.js` now picks the animation with the most tracks (the bicycle kick was empty without it).
- **From the last full run:** a kick into a parry's opening floors him again (a punch there only does double damage); the third punch's four blows count as one hit on toys; a punch reaches low things again (bamboo).
- **Story scenes:** `cutscene.js` plays them, `story.js` holds all nine (Area 1, chase, Area 2, train: start and end; Area 3: start, its end is the ending). In the real level, black bars, typed lines, SPACE skips. Off under `?test` unless `&story`; `?nostory` off. Lines are tested against the twist's word list.
- **Lessons and MOVES:** `movelist.js` (every move, its keys and words), `studio.js` (a small room under the map where a second Kai shows the move live), five lessons once after Area 1's opening (`settings.learned`), MOVES in the title and Esc menus.
- **Menus:** Esc: RESUME, RESTART CHECKPOINT, MOVES, CHALLENGES, SETTINGS, MAIN MENU (asks first). SETTINGS: SOUND, PICTURE, GAME, CONTROLS. Title: the dojo and the ending are under EXTRAS, the clothes are at the stall.
- **The chase** (built by an Opus helper on `build/chase`, merged): the alternative map's route under the bridge and back over it, running width 7.1 to 7.9 m (was about 12), dressed market streets, the Golden Dragon at the finish. The crossing car now drives into an open garage (it used to end inside a shop). The hunter's turned outline is checked against every wall: 3,583 poses, none overlap. A clean run is 75 s, par 90. The old street and its checks (f21, flevels' chase) are gone; pictures in `plans/chase-18dec/`.
- **Checks:** new sets `fair` (11), `fstory` (54), `fchase` (54). Changed on purpose for the new labels and rules: f01, f04, f05, f08, f11, f15, f25, f26, f28, f29 and the lab's parry.

- **Full run before going online:** Area 1 77, Area 2 105, Area 3 123, lab 64, all pass; f03, f04, f08, f24 and f25 each missed one or two under load (0 fps readings) and pass alone.
- **Deployed build/features** (after 934ed38, with the 40 clips baked) to kai.nesirmuradov.com, version 2bfc4e4a. Checked live: story, lessons, play, the chase at 60 fps, the openings of Areas 2 and 3 and the train; raw mocap files are not online. Not pushed to GitHub.

### 18 Dec 2026, evening: the canopy, jump + hold K, real acting, and a scene for every boss
- **The user:** (picture of the cinema's canopy) "I should be able to jump here and stay on top"; "During the cutscene, characters shouldnt use idle animation (which is just looking around). They should use simple animations. Do them one by one. Each mini boss, boss fight should have a proper cutscene. Big bosses need proper cutscene. All of the storyline should make sense and should have some kind of humor spirinkled"; "Jump + K hold should be intuitive. Right now, it takes a few times to be able to do flying kick move."
- **Canopy:** it was drawn with no collider; now solid on top (from the ticket booth's roof he grabs its edge). It still hides while Kai walks under it.
- **Jump + hold K** (`player.js` kAt, kUsed, kEarly, kHeld): K pressed in the crouch or the first moment of the jump was thrown away, and the right mouse button never counted as held. Now K from 0.15 s before the jump to 0.6 s after works, K held since before the jump goes off near the top, a kick just begun gives way to the jump, and the kick starts with a small lift. Checked at 13 timings, taps too (`fair` 14).
- **Acting** (`src/anim/acting.js`, 39 small moves posed by hand with `src/anim/poser.js`, the flying punch's tool made general): stand, talk, ask, point, cross, hips, radio, shrug, laugh, bow, scared, kneel, flex, hug, salute ... The idle clip is never used in a scene. Who speaks acts his line; Kai holds the radio while Mei talks.
- **Scenes** (`story.js`, now written as a list of shots, lines and moves whose times work themselves out): all nine level scenes rewritten, and 11 new ones: the Lion, the Iron Vest (start, end), the Head Chef (start, end), the Twins (start, end), the Grabber, Hook, Master Leung (start, end; after it comes the ending). Running jokes: the oranges, the vest his mother made, the parking, the soup, the ticket, the tea. `game.tell(when, delay)` plays a boss's scene once, when Kai stands on the floor and nothing else is going on.
- **Checks:** `fstory` 110 (each boss scene starts by itself, once, nobody in the idle clip, Kai back in his place).

### 18 Dec 2026, evening: comic hits, the faster chase, Mei everywhere, the Area 3 stairway
- **The user** (with pictures): spiky effects on each punch and kick, in our own style; the knockdown words (K.O. and the rest) on comic stars, smaller than before; "remove this from area 2" (three bright panels); in the chase, never stuck at a slide bar after the car hits you, more danger, "if I keep just pressing direction button I dont get hit", "Roads are too wide"; "it should always show Mei. After finishing the game and beating the final boss, then it should only then be director"; "This part of the map needs a good overhaul. It directs me to that direction but I cannot jump to this area" (the start of Area 3).
- **Hit marks** (`src/game/comic.js`, drawn on the HUD's 240 lines): a fan of spikes thrown the way the blow went, claw streaks behind a kick, a full star for the finishing blow; the words only when he goes down, on a small gold star at the man (the big K.O.! across the screen is gone). They run on through the hit freeze. IMPACT OFF switches them off.
- **Area 2's panels** were the three canvas sheets of a daredevil spot (RAFTER FALL); the whole spot is gone (Area 2 has four now).
- **Mei and the Director:** film mode used to switch itself on for good after the ending, so a finished save showed DIRECTOR in most places and MEI where a line was written for her (the chase, the story scenes). Now the levels always have Mei, also on a finished save; the Director is only in the ending and its credits. FILM MODE in SETTINGS (after the ending) turns the Director's version on, and then it's DIRECTOR everywhere. Old saves are put right once (`filmPick`).
- **Area 3's climb to the scaffold:** it was a 1.2 m hop at the edge of his jump, three boards that fell when he paused, and a bare 2.6 m wall. Now one bamboo stairway, 4 m wide, with rails, lanterns and painted arrows: he runs straight up. Calmer plank texture (the rope marks read as stray letters). The BOARD BRIDGE spot moved a metre south.
- **The chase, round two** (the Opus helper, `build/chase`): running width 4.7 m (was about 7.5), 6.5 m/s (was 5.0), the car always gains and clean moves win ground back (a bar shows it), four lunges with a lit lane and DODGE!, a falling sign, spilt fruit; a hit smashes the barrier and throws him through it. Robots: skilled 60 s with no hits; direction key only is knocked out in 15 s.
- **Also found:** the new punch clips swung over plain crates (a bun crate in Area 2); punches reach them again.
- **Checks changed on purpose:** a3 phys (stairs for boards), f01, f04, f29's chase job, fchase (61).
- **The local link showed "the requested module '../world/districts/chase.js' does not provide ..."** (the user, 18 Dec): the browser had kept the old map file; the local server sent no cache header, and a hard reload doesn't reach files a level loads later. `tools/serve-local.py` (now running in the Terminal tab, `python3 games/kai-stunts/tools/serve-local.py 5310 games` from "AI builds") makes the browser check every file and clears what it kept of the game when the page opens; saves stay. The live site already tells browsers to check.
- **Holes found in the checks (18 Dec, 15:30 to 16:00):** the lab set ran out of its 7 minutes before its last jobs, and a crashed job wrote an empty result, so both passed in silence; nine lab checks still wanted the old one-kick knockdown. Now a job that never ran or crashed is a failure (`tools/shot.mjs`, `s2/sum.js`), the lab has 15 minutes and runs in three parts. Two small game fixes came out of it: the follow-up punch after an Enforcer's block gets through again (0.95 s), and Leung blocks all four blows of the third punch. Never run a check set beside `run-all.sh`: it closes every test browser between its stages.

### 18 Dec 2026: polishing round (the full checks wait until the user says it's done; then online, then GitHub)
- **"game ends abruptly after defeating the final boss. what happened to cutscene?"** Three causes: the ending played once per save (a finished save jumped to the totals), the tin could be taken before Leung's last scene began, and J (or a click) skipped scenes while he was still punching. Now the ending plays every time (SPACE skips it once it has been seen), the tin waits for Leung's scene (`game.telling`), and only SPACE, ENTER and ESC skip a scene, after its first second.
- **The ending itself** (`ending.js`, now 81 s): after the CUT they talk close up (the kick, "MAKE IT LOOK GOOD", who ate the prop oranges, from the very first scene), acting moves instead of the frozen idle, a warm light on their faces, the tin in his hand with REEL 3 on it, and the camera goes up over the corner instead of through the lift's steelwork.
- **The local server** wiped the browser's copy on every page for an hour, which made each area slow to open; gone.
- **The menus** (user: "Menu items should follow the game design. First item should say New game, then Moves, then Shop, then Settings. Extras and Level select should appear after the game ends. ... it should have Continue"). Title order: CONTINUE (only with a game under way, with the level's name beside it), NEW GAME (asks first if you are past the Tea Market; coins, clothes and seals stay), MOVES, SHOP, SETTINGS, and after the ending LEVEL SELECT and EXTRAS. `save.last` holds the level CONTINUE goes to: set as a level starts, moved on when it's cleared, emptied by the ending; an older save without it continues from its furthest area. SHOP is the one name everywhere (was AUNTIE LAN'S STALL / CRAFT SERVICES). Before the ending the clear card offers MAIN MENU where AREA SELECT was.
- **Their look** (`menus.js`, "the look of the game's shop fronts"): hanging red signs on chains with a lantern by the chosen one, wood and gold frames for pages. `src/game/title.js`: Kai waiting outside the tea shop, his own figure, removed when play starts. The plain address now opens the title over Area 1; the old test street is `?dev`.
- Checks changed on purpose: f25 (order of the title, SHOP), f26 (SHOP wording, and he changes back at 24 s in the ending).
- **The controls, the user's list, final:** slide SHIFT or L; punch J or left click; kick K or right click; guard and parry Q; talk, use, pick up and throw E. Holding works on key and mouse alike: kick as before (bicycle in the air, hurricane on the ground), and a held punch now keeps the three-punch combo coming (`player.js punchHold`). Gone: F, C, U, I, and R (restart), V (video tape look), 1 to 4 (picture effects); VIDEO TAPE LOOK and PS1 LOOK stay in SETTINGS. J no longer picks things up, and the third tin is taken with E. New: a small E key over whatever he can talk to, use or pick up (`main.js useSpot`, `jobs.reach`). Every page, hint, spoken line and seal move names the new keys. In the shop ENTER, J or E buys and ESC leaves (Q used to).
- New check set `fkeys` (26): real key and mouse events. Old sets moved to the new keys on purpose (guard U to Q, use Q to E, pick up J to E).
- **The full checks** (18 Dec, 16:53 to 18:13): first run on the new controls, then each failing set again alone until it passed. Area 1 77, Area 2 105, Area 3 121, lab 75, every feature set 0 fail. One real bug: the market zip line (Area 1) began over the roof, so he let go at once; it now starts past the edge with a post and arm. f14, f08 had scripts that crashed unseen until today; mended.
- **Locked screen:** with the Mac's screen locked the test pages never redraw (0 frames), so fstory, fchase's cost and fsee fail or hang. `KAI_LOCKED=1` before any check command draws without the screen.
- **ONLINE 18 Dec 2026, 18:15** at kai.nesirmuradov.com, version 032ce330-4cd1-442b-80ab-a2005c9c6a58: everything since 2bfc4e4a (canopy, boss scenes, comic hits, chase round two, Area 3 stairway, the ending, the new menus, the new controls). Title and all five levels opened live, no errors.


### 18 Dec 2026, evening: shorter necks (in `build/features`; NOT online yet)
- **The user:** "the neck of the characters are too long, can we make it normal length?", then "Add to main game".
- **Cause:** Mixamo's skeleton has the Head joint 9.34 cm above the Neck joint, right for its own realistic body, long on ours. `NECK_UP = 5` in `src/anim/mocap.js` sets it when the clips load, so every character, outfit, hat and beard follows. 6.5 still looked long, 3.8 sank the head into the shoulders. To undo: revert 7da3658.
- **Checked (silent):** 40 clips at 5 moments each against the old version: every other joint exactly the same, the head 4.34 cm lower. All 31 looks seen before and after. Area 1 77, Area 2 105, Area 3 121, lab 64 pass; the feature sets weren't rerun.
- **The lab's Leung job is a coin toss:** it crashes ("null (reading 'x')", `leapNow`) when his random pick isn't the leap five times running: 3 of 6 runs with the new necks, 3 of 6 with the old. A finished run passes all 11. The fault is in the check script, not the game; not mended.
- The painted-clothes test stays on its own branch (`test/painted-kai`).

### 18 Dec 2026, late evening: the Head Chef comes out of his kitchen counter (in `build/features`; NOT online yet)
- **The user** (with a picture): "the head chef is always stuck behind the counter and he pushes me out when try to go there".
- **Cause:** plan 23 built it that way. Until half health he was held in the strip behind the counter (tables close off both ends, so he couldn't walk out) and a "SHOVED!" threw Kai back over it. A test bot once spent a whole 90 s round with him never leaving.
- **Now** (`minibosses.js` HeadChef): one fan of plates from behind the counter, then he jumps it (at once if Kai comes close) and fights in the kitchen: a wok swing up close, plates from further off, front hits blocked, hits from behind land, out of plates every 8 s (open, up to 3 hits). The shove is gone. If Kai hides behind the counter for 1.5 s he follows, and takes the fight back out after 4 s. Part 2 (two woks, the spin) is as before, but starts where he stands. He lands beside Kai, never on him (pushing the two apart squeezed Kai through the counter).
- **Checked (silent):** 27 rounds by a bot with keys only, all won in 9 to 16 s (about as before), Kai never moved by him, the chef behind the counter about 6% of the time. f23 38, f29's Area 2 12, Area 2's mission flow 63, the chef's scene 5, all pass. f23's chef job changed on purpose.

### 18 Dec 2026, night: a new one-minute trailer, and the painted skin is dropped
- **The user:** "not much difference, so keep the current one with new smaller neck. Lets create a better trailer, use cutscenes, moves, areas and so on. 1 min is enough." So Kai keeps his flat look; the painted test stays parked on `test/painted-kai`.
- **The trailer:** `games/kai-trailer/kai-trailer-60s.mp4` (and `-small`), how it's made in `kai-trailer/v3/README.md`. Filmed from a frozen copy (`games/kai-film`, 032d38a); nothing in the game was changed. The twist is not shown, and every caption passed the banned-word list.

### 19 Dec 2026, 00:05: online, and ready for the jam
- **ONLINE 19 Dec 2026, 00:02** at kai.nesirmuradov.com, version 5a09333b-2a84-4cb4-9742-62bd6e58191b: the shorter necks and the Head Chef out of his counter. Title and all five levels opened live with the new necks, no errors.
- **The OpenGame entry:** `bash tools/make-opengame.sh` builds `games/kai-opengame/build` (the online build, with its own CREDITS.txt instead of the README). `games/kai-opengame/opengame.json` is the entry's manifest. `opengame check` passes (its one finding, "THREE.JS" missing, is the credits' text). In their local player: title, new game, the first scene, a level change and the save all work; the window is filled at all five sizes; 60 fps. Deploys and publishing only with the user's yes each time.

### 19 Dec 2026, 00:05: online, and ready for the jam
- **ONLINE 19 Dec 2026, 00:02** at kai.nesirmuradov.com, version 5a09333b-2a84-4cb4-9742-62bd6e58191b: the shorter necks and the Head Chef out of his counter. Title and all five levels opened live with the new necks, no errors.
- **The OpenGame entry:** `bash tools/make-opengame.sh` builds `games/kai-opengame/build` (the online build, with its own CREDITS.txt instead of the README). `games/kai-opengame/opengame.json` is the entry's manifest. `opengame check` passes (its one finding, "THREE.JS" missing, is the credits' text). In their local player: title, new game, the first scene, a level change and the save all work; the window is filled at all five sizes; 60 fps at 1080p. Deploys and publishing only with the user's yes each time.

### 19 Dec 2026: in the jam
- **Published on OpenGame by the user at 00:33 Warsaw** (before the 8:59 close): https://opengame.io/g/ar5zaqfb59, entered in Action & adventure and the ElevenLabs track. The judged version is the build made from 44eb2aa's `make-opengame.sh`. Winners on 11 January 2027.
- OpenGame refused the trailer because its end card showed a web address; it now ends on the logo alone (`games/kai-trailer/kai-trailer-60s.mp4`).
