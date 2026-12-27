# 01 — The plot twist: it was a movie set all along

**Size:** large (two parts). **Build first:** part 1 touches text everywhere, so every other feature must be written on top of it.

## What it is
For the whole game the player believes this is a plain story: Kai fights the Red Fist gang to save Uncle Wing. After the last boss a voice shouts "CUT!" and the camera pulls back. The roof is a film set, the gang are stunt performers, and the voice that guided Kai all night was the director.

## The problem today
The game says it's a film from the first second. The current premise in `PLAN.md` is an open film shoot. These all have to be hidden until the ending.

## Part 1 — hide the film (cover story)
**Cover story:** Hong Kong, 1999. The Red Fist gang takes over the neighbourhood, kidnaps Uncle Wing from his tea shop and steals his three red tea tins, which hold the deeds to the street. Kai, his nephew, goes after them. His friend Mei talks him through it on a walkie-talkie.

**Why these choices pay off at the end**
- **The three tea tins** are flat, round, red tins. A 35 mm film can looks exactly like that. At the ending the label reads REEL 1, 2, 3.
- **Mei on the radio** is the director. Her lines already sound like stage directions. That's the joke on second viewing.
- **The VHS look** is the film itself. At the ending the picture changes to a camcorder making-of look.

**Word swaps (every string found in the code on 12 Dec)**
- "DIRECTOR: …" (16 radio lines in the three area files) → "MEI: …". Keep the rest of each line.
- "DIRECTOR: HE CALLED HIS STUNT TEAM…" → "MEI: HE CALLED HIS STUDENTS…"
- "DIRECTOR: FINAL TAKE. HE IS OPEN, GO GO GO!" → "MEI: LAST CHANCE. HE IS OPEN, GO GO GO!"
- "DIRECTOR: CUT! RESET THE DECK. RIDE BACK UP…" → "MEI: BREATHE. RIDE BACK UP WHEN YOU ARE READY."
- "DIRECTOR: LAST REEL, KAI…" → "MEI: LAST TIN, KAI…"
- "CUT! PRINT IT!" (after each fight) → "CLEARED!"
- "CUT! BACK TO ONE" (after a fall or knockout) → "GET UP, KAI!"
- "ACTION!" (restart) → "GO!"
- "SLATE SAVED: …" → "SAVED: …". "RETRY POINT: …" stays.
- "FILM REEL 1!/2!/3!", "GOT THE REEL!", "GRAB THE FILM REEL FIRST", "GRAB FILM REEL 1/2" → the same lines with "RED TIN" ("RED TIN 1!", "GOT THE TIN!", and so on).
- "TAKE FILM REEL 3", "PRESS J TO TAKE FILM REEL 3" → "GRAB RED TIN 3", "PRESS J TO GRAB RED TIN 3". "TAKE" is a banned word, even as a verb, so the word test stays simple.
- "FILM REEL 1 IN THE CAN", "ALL 3 FILM REELS IN THE CAN", "IT'S A WRAP!" → before the ending: "RED TIN 1 IS SAFE", "ALL 3 TINS ARE SAFE", "THE STREET IS FREE". The film lines come back in film mode.
- "STUNT PARRY" → "PERFECT PARRY". "STUNT TEST" (title) → the cover title.
- The clear screen: "takes" → "KNOCKDOWNS", "grade" stays as "RANK S/A/B/C". The words "Director's grade" must not show.
- The takes counter with the clapperboard on the HUD: hidden before the ending. Keep counting silently.
- Checkpoint markers (black-and-white slates) → a red paper lantern that turns gold.
- The reel mesh (`reelMesh`) → a red round tin with a gold lid band. Same size and spin.
- Area titles and the objective lines have no film words. Leave them.

**Found in a second, wider search (district files, `boss.js`, `hud.js`, `missions.js`, the textures and the unsaved `menus.js`)**
- The speaker name 'DIRECTOR' in the three district files and `missions.js` → 'MEI'.
- "NICE TAKE. NOW THE MARKET: UP OVER THE TEA SHOP." → "NICE WORK. NOW THE MARKET: UP OVER THE TEA SHOP."
- "GRAB THAT REEL. HARBOR GATE IS OPEN." / "…THE PIER GATE IS OPEN." → "GRAB THAT TIN. …"
- "CUT! PRINT IT! TAKE THAT REEL, KID." → "YOU DID IT! GRAB THAT TIN, KID."
- `boss.js`: "PHASE 2: STUNT SHOWDOWN" → "PHASE 2: THE STUDENTS". "PHASE 3: FINAL TAKE" → "PHASE 3: LAST STAND".
- `hud.js`: "TAKE n" and "TAKES ……" on the HUD and clear screen → hidden, and "KNOCKDOWNS ……" on the clear screen.
- **Painted in the world** (`tex-rooftops.js`, the marquee over the final deck): "KAI · MIDNIGHT STUNT" and "LAST TAKE TONIGHT". Before the ending the marquee shows the cover title and "LAST SHOW TONIGHT". At "CUT!" its letters flip to the real title. This is a good moment for the reveal.
- `menus.js` (stage 5, not saved yet): the titles "KAI: MIDNIGHT STUNT" and "MIDNIGHT STUNT", "CLEAR ALL 3 AREAS FOR THE FULL CUT", "TAKES", "TOTAL TAKES", "CUT! PRINT IT!", and the credits lines "THE DIRECTOR", "STUNT COORDINATOR", "NO STUNT FOLK WERE HURT", "CUT! THAT'S A WRAP!". The titles and counters get cover words. The credits lines stay as they are, because credits only roll after the reveal.
- This list is from text searches on 12 Dec. The word test in the shared rules is what proves nothing was missed; the list is only the starting point.
- The lab (`?area=lab`) is not for players. Leave its text.

**One switch:** `filmMode` in the save. Off = cover words. On = today's film words. So nothing already built is thrown away. All strings move into one file with both versions.

**Clues to plant (all deniable; at most one per area section)**
1. A thug knocked off a roof lands with a soft "whump", never a crash.
2. Furniture breaks a little too easily (plan 03).
3. Thugs politely attack one at a time. Already true.
4. Once per area, a boom-mic shadow crosses a wall for one second.
5. The moon in Area 3 is a little too round and too close. It's a lighting balloon.
6. Mei's lines are slightly too well timed: "Hold it… now!"
7. On a knockdown the screen plays a faint clap sound before "GET UP, KAI!".
8. The rain in the last fight falls only on the deck (plan 24).

## Part 2 — the reveal (about 70 seconds; skippable after the first time)
1. Final blow on Leung. Rain thins. The sun rises (plan 24). The third tin drops.
2. Kai picks up the tin and holds it up. Music swells. A title card: "THE END".
3. Mei's voice, now loud and not on the radio: "CUT! … THAT'S A WRAP, EVERYBODY!" Applause.
4. The picture changes: the VCR wobble stops, a red "REC" dot and a date stamp appear, and the camera sways as if hand-held.
5. Leung sits up laughing. Kai helps him to his feet and they bow. Knocked-out thugs get up and stretch (the `getUp` clip exists).
6. The camera pulls back and up, from 8.4 m to about 30 m. Now visible: a camera crane, the moon balloon, rain towers still dripping, crash mats and air bags under every roof edge, a catering table stacked with dim sum buns, crew with clipboards, and Mei in a director's chair with a megaphone.
7. The tin's label turns to the camera: "REEL 3". Mei: "KAI, THAT WALL RUN. NO WIRES. YOU ARE CRAZY." Kai gives a thumbs-up to the camera.
8. Credits over a slow fly-by of each area in the morning: crew sweeping up broken props, thugs drinking tea together.
9. After the credits: the title screen now shows a clapperboard. Film mode, the stunt gym (plan 28) and the wardrobe (plan 26) unlock. `finished` is saved.

**After the ending (film mode on):** all the film words return, the takes counter shows, crew and mats stay visible at the edges of the areas, and plan 11's banter switches to its film set.

## Rules and edge cases
- The reveal plays once per save by itself. Later it is in the menu as "ENDING".
- Skipping still sets `finished`.
- If Kai is hurt when the fight ends, the reveal still plays. No knockdown may interrupt it: Kai can't take damage after the final blow.
- The reveal set pieces (crane, mats, crew, table) sit outside the play area in their own group, hidden until step 6. Count their vertices in the Area 3 budget.
- Crew are still figures with one idle pose. No walking crew.

## Engine work
- `src/game/strings.js` (new): every shown line, two versions, read through one function.
- `hud.js`, `main.js`, the three runtimes, `boss.js`, `missions.js`: read from `strings.js`.
- `src/game/ending.js` (new): the reveal timeline. Uses plan 15's scripted-moment tool for the camera.
- `pipeline.js`: a "making-of" look (VCR pass off, REC overlay, sway).
- `save.js`: `finished`, `filmMode`.

## Decisions that are yours
- **The title.** "Kai: Midnight Stunt" and the address `stuntmaster.…` give the twist away. Suggested cover title on the title screen: "MIDNIGHT FIST". The real name appears after the ending.
- Whether film mode switches on by itself after the ending, or stays a menu choice. The plan assumes it switches on.

## Done when
- The word test passes: with film mode off, no shown string has a banned word (shared rules, section 8).
- A fresh save plays start to end with no film word, slate or clapperboard on screen.
- The reveal plays after Leung, can be skipped the second time, and sets `finished`.
- With film mode on, every old film line shows again.

## As built, part 2 (13 Dec 2026, build step 19)
- **The reveal** (`src/game/ending.js`): picking up the third tin starts it, once per save by itself. About 70 s: Kai holds the tin up and THE END shows (the end track plays); at 3.5 s Mei, loud and in a caption, "CUT! ... THAT'S A WRAP, EVERYBODY!", applause, film mode comes on and the summit marquee flips to the real title; at 4.5 s the making-of picture (no VCR pass, a blinking REC dot, a date stamp, a hand-held sway); at 5 s Leung gets up (the getUp clip) and three students lying on the deck get up too (and his two helpers if they're there); Kai goes to his side and they bow twice; at 12 s the camera pulls back and up to 30 m and the film set appears (its own group, hidden until then): a camera crane on the deck's corner, the moon balloon on its tether, the rain towers, blue crash mats under the roof edges, a catering table of buns on the terrace, crew with clipboards and Mei's director's chair with a megaphone; at 22 s the tin turns to the camera, REEL 3, and Mei: "KAI, THAT WALL RUN. NO WIRES. YOU ARE CRAZY."; at 30 s the credits roll over a slow fly-round of the set; at 70 s `finished` and film mode are saved and the area's own totals (the credits screen) follow.
- **Rules:** nothing can hurt Kai from the final blow on (plan 24); the first time it can't be skipped; once seen it doesn't play by itself (the tin goes straight to the totals) and the title menu has ENDING, which plays it from the summit in the morning and can be skipped with J (skipping keeps `finished`). `?noending` switches it off.
- **The default flipped:** `FILM_DEFAULT` is now false: a fresh save plays in the cover story (MIDNIGHT FIST on a plain red banner, no film strip, no slates, no takes badge). After the ending film mode switches on (the plan's assumption) and the OPTIONS menu has FILM MODE to switch it back. The title screen then shows the film strip, the real title and a clapperboard.
- **Not built as the plan wrote it:** the credits fly round Area 3 only (each area is its own page, so Areas 1 and 2 can't be flown past from here); the crew are still figures (as the plan says) and nobody sweeps or drinks tea; Kai's thumbs-up has no clip (he faces the camera); no "Mei" figure of her own (a crew figure sits in her chair). The stunt gym (plan 28) and the wardrobe (plan 26) will read `finished` when they are built.
- **Old checks changed on purpose:** the old Area 3 flow job runs with `&noending` (its last steps check the totals right after the tin). Step 0's word test also skips two lines that only show after the ending (`AFTER_ENDING` in `strings.js`: the reveal's "CUT! ... THAT'S A WRAP, EVERYBODY!" and the FILM MODE option), as it already skips the credits.
- **Checked (headless, silent):** `tools/checks/f01` 8 pass: a fresh save in the cover story starts the reveal at the tin; its beats at their times; the set hidden until the pull-back and no film word before CUT!; Kai unhurt and the first time not skippable; `finished`, film mode and the marquee at the end, then the totals; the second time straight to the totals; ENDING and FILM MODE only after the ending; ENDING from the title skippable.
