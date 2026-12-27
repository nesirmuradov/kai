# 28 — Training dojo with wave survival (idea 57, after the game is finished)

**Size:** medium. **Depends on:** plan 01 (it unlocks at the ending), plans 06, 08, 09 for what it holds; the lab's court and code as a base.

## What it is
A place that opens after the ending. Two things to do there: practise any move on a dummy, and see how many waves you can survive.

## When it opens
When the save has `finished` (plan 01). It appears on the title menu. Because the secret is out by then, it's openly the film studio's stunt gym: crash mats, pads on the walls, a crew member with a clipboard, the lion head on a shelf.

## The room
One hall, 20 × 14 m, built from the lab's court. One wall-run wall, one pole, one mattress pile, a rack of props, four breakable dummies along the north wall. The camera uses the boss-court zone.

## Practice
- A menu of every move in the game. Locked seal moves show their seal count.
- Pick one: a dummy stands in front of Kai and the keys show on screen.
- The dummy can be set to: stand, block, swing every 3 s (to practise the parry), or throw bottles.
- No health is lost in practice. The dummy never falls for good.
- A small counter shows hits and the best combo.

## Survival
- Waves come one after another. **Never more than 3 enemies fighting at once**, as everywhere; the rest of a wave waits at the doors and steps in as others fall.
- **Wave size:** 3 enemies in wave 1, one more each wave, up to 10 from wave 8 on.
- **Who:** waves 1–3 Red Fists and Suits; from 4 batters and throwers; from 6 acrobats and wok chefs; from 8 grabbers and Bruisers. Every fifth wave is a named fight: 5 the Twins, 10 the Lion, 15 the Chef, 20 Leung (phases 1 and 3 only).
- **Between waves:** 6 s of rest. Props and dummies respawn every 5 waves. One bun drops after every third wave.
- **Entrances** use plan 10: doors, roof drops through a skylight, crates.
- **Score:** waves cleared, then the best combo as a tie-break. Saved as `dojoBest`.
- **Pay:** 5 coins per wave cleared, 50 extra at waves 5, 10, 15 and 20.
- **The end:** a knockout ends the run. Second wind (plan 08) works once per run. After wave 20 the run continues with wave 20's mix, without Leung, for score.

## Rules and edge cases
- The dojo never changes the story save except coins and `dojoBest`.
- All moves the save owns work. Nothing is unlocked just for the dojo.
- No ring-outs, water or hazards in the hall, so a score is about fighting.
- If an enemy kind isn't built yet (plan 09 not finished), the wave table falls back to Red Fists and Suits. The dojo must work with only today's enemies.
- A run can be left from the pause menu; the score so far counts.
- Slow-motion finishes (plan 05) play only on the last enemy of every fifth wave.
- The chosen outfit (plan 26) is used.

## Engine work
- `src/world/districts/dojo.js` and `src/game/dojo-runtime.js` (new), starting from the lab's files.
- `menus.js`: the title entry (hidden until `finished`), the practice menu, the result screen.
- `save.js`: `dojoBest`.

## Twist check
The dojo must not show on the title menu, in any file name the player sees, or in any hint, before the ending.

## Done when
- A fresh save shows no dojo. A finished save does.
- Practice: each dummy mode works and no health is lost.
- Survival: waves 1 to 6 play in the lab with the right sizes and mixes; a knockout saves the score; coins are paid.

## As built (13 Dec 2026, build step 26)
- **`src/world/districts/dojo.js`** (the hall) and **`src/game/dojo-runtime.js`** (`?area=dojo`), built fresh in the lab's style rather than copied from its files. The hall: 20 × 14 m, a blue mat court on a wood floor, padded walls (red and blue on the north), a low padded rail along the south (1 m: the camera sees over it), doors in the west and east walls, two balconies in the north corners with a ladder each (the bottle throwers' perches), a tagged wall-run stretch on the west wall, a pole, a mattress pile, a rack of five props along the east wall, four breakable training dummies (a new `dummy` kind) along the north wall, crash mats, the lion head on a shelf, a lamp row, and a crew member with a clipboard (new `crew` look) in the north-east corner. The camera uses a court view over the whole hall (`W.zone`, 10.5 m, 44°).
- **Menus:** DOJO on the title only with `finished`. In the dojo: its menu (PRACTICE, SURVIVAL, the best run, TITLE), the practice list (the dummy's mode on top, then the base moves and the seal moves; locked ones show their seals), the result screen (waves, best combo, coins, best run, NEW BEST!), and its own pause rows (LEAVE RUN, PRACTICE MENU, DOJO MENU).
- **Practice:** a padded stunt dummy (new `stuntDummy` look) holds its mark in front of Kai, who stands 2 m south; the move's keys and a HITS / BEST counter on the objective line. Modes: STAND, BLOCK (punches are blocked; kicks, heavies and props get through), SWING every 3 s, BOTTLES every 3 s. Health refills every frame; a knocked-out dummy gets back up after 1.6 s.
- **Survival:** as the plan: sizes 3 to 10, the mixes by wave (the newest pair first, at most 2 throwers, a missing kind falls back to Red Fists and Suits), never more than 3 fighting (the rest come in as others fall, by the doors, drops through the skylight and the corner crates; throwers drop onto a perch), 6 s rest, props and dummies back every 5 waves, a bun after every third, 5 coins a wave and 50 more at 5, 10, 15, 20 (the dojo's enemies drop no coins of their own), a knockout ends the run (second wind once per run), the score saved as `dojoBest` (waves, then the best combo), slow motion only on a fifth wave's last enemy, after wave 20 wave 20's mix without Leung.
- **Not built as the plan wrote it:** the Lion brings its four fireworks crates for its wave (its fight needs them; they go when it's beaten), although the hall has no hazards otherwise; the Chef at wave 15 is a wok chef with the Head Chef's 12 health, since the Head Chef's fight needs Area 2's counter and steam; the skylight is a drop from above with no roof drawn (the camera looks down into the hall).
- **Old check changed on purpose:** the training dummy is marked `dojo`, and the lab's test field and plan 03's lab check leave such kinds out (still the 30 street kinds, three times).
- **Small engine additions:** `def.skipPhase2` for Leung (`boss.js`), `e.nearUp` for an entrance (a drop onto a 2.8 m perch starts with Kai on the floor), `area.slowmoOK` read by the slow-motion finish, `def.noCoins` on the Lion's own drop, `game.restJoints`.
- **Checked (headless, silent):** `tools/checks/f28` 28 pass: the title before and after the ending; practice (each dummy mode, no health lost, the counter, the dummy gets up, the moves list); survival (sizes, mixes, the fallback, the named-fight table, wave 1 after the rest pays 5, a 6 s rest, wave 4's six with never more than 3 fighting and at least two kinds of entrance, wave 5's Twins pay 55, no slow motion for wave 6, a knockout ends the run with the result screen and the saved score, the story save untouched but coins and `dojoBest`); the named fights at 10, 15 and 20 and wave 21; leaving from the pause menu; the hall's camera rule and its pieces.
