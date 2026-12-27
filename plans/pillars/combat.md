# Combat feel pillar (branch `pillar/combat`, 14 Dec 2026)

One of three pillars worked on side by side (the others: enemies and bosses; levels and set pieces).
This file is the combat pillar's review, plan and log. CONTEXT.md is not touched on this branch (three
branches would clash); when the branch is merged, copy the "Log" section below into CONTEXT.md.

**My lane:** Kai's moves, hits, combos, guard and parry, hit-stop, knockback, impact effects, the camera in
fights, how fast the keys answer, how readable attacks are, and how dangerous fights are.
**Not my lane:** enemy AI design, the new enemy kinds' own attacks (`kinds.js`) and the bosses
(`boss.js`, `minibosses.js`). Where I found something there, it's in "Notes for the enemies pillar".

## How I tested

Everything headless and silent (`tools/shot.mjs`, `g.manual` stepping at 60 steps a second, no sound out).
- **The f29 fight bot** (keys only: walks up, punches and kicks) through every fight in Areas 1 to 3, on
  this copy, before any change. It logs how much health Kai lost.
- **Probes in the lab** (pier, E -23 N 27): Kai standing still in a ring of 3 Red Fists or 3 Suits for
  20 s; the bot against 3 and 5 Red Fists; the distance from a thug's fist to Kai's chest at the strike
  frame; key presses at awkward moments (during a hit, a landing, a roll); how fast J, J, J chains.
- **A camera probe:** how often a fighting thug is off screen during the Area 1 plaza fight.
- **The full check suite** on this copy before any change (Area 1 77, Area 2 105, Area 3 122, lab 74 and
  every feature set): the baseline every change is held to.

## What I found (before any change)

### 1. Plain thugs can't hit a Kai who stands still (the big one)
- Kai stood still among 3 Red Fists for 20 s: they swung **15 times and hit him 0 times**. Same with 3 Suits.
- Why: a thug circles about 1.79 m away and punches from there without stepping in. His fist reaches
  0.69 m in front of his body, so it stops **1.14 m from Kai's chest**. The hit test needs 0.85 m or less.
  Every one of the 15 swings measured the same (1.12 to 1.15 m).
- So a thug only ever hit Kai when Kai walked into the punch. Guard, parry and the counter throw were
  almost never needed against them, and fights had no danger.
- The fight bot (it only attacks, never guards) beat **every fight in the game**, Master Leung included,
  and its health never went under 60 in any fight but the Lion (9) and the Head Chef (10).
- Picture: `pics/combat-punch-before.png` (the punch at its strike frame, well short of Kai).

### 2. No tell on a plain thug's punch
- The new kinds (batter, chef, acrobat) blink while winding up. The plain punch, which every Red Fist,
  Suit and Iron Vest uses, has no tell at all: only the animation, seen from 8 m up at 240 lines.

### 3. Attack keys pressed a moment too early are thrown away
- J pressed during a hit reaction (0.62 s), a landing (0.1 to 0.42 s), early in a roll (before 0.4 s), or
  during a kick's recovery: nothing happens. Only jump has a buffer (0.13 s). Mashing works only because
  the bot presses every 0.13 s; a player who presses once, a little early, gets nothing.

### 4. Hits freeze, but nothing moves in the freeze
- The hit-stop (65 ms punch, 110 ms kick) freezes the whole world, including the enemy. Brawlers usually
  shake the struck body during the freeze; here it's a still frame. Cheap to add, big for feel.

### 5. Camera in fights: fine for now
- During the Area 1 plaza fight a fighting thug was off screen 1.6% of the time, and **never** while
  swinging (0 of 90 samples). The screen shows only about 3.3 m south of Kai, but swings start within 1.9 m.

### 6. Turn-taking is generous (for the enemies pillar, measured here)
- One thug swings at a time (`g.token`), then waits 0.45 s plus a random 1.1 to 2.2 s. Any hit on a thug
  cancels his swing. Against the mashing bot, 3 Red Fists started 1 swing in 7.2 s; 5 started 7 in 11.4 s.

## Plan for 10x, ranked by impact
1. **Plain punches land** (step in during the wind-up, aimed at where Kai stood when it began). [built]
2. **A tell on every plain punch** (a red glint at the fist and a short sound as the wind-up starts). [built]
3. **Attack buffer:** a J or K pressed while Kai can't act is kept for 0.2 s. [built]
4. **Hit-stop shiver:** the struck enemy shakes a few cm during the freeze. [built]
5. **A swing at Kai's back while he's busy:** one thug at a time made mashing safe, because the thug
   holding the turn is always the one being hit. [built, small and switchable: `COMBAT.flankEvery`]
6. **Guard faces the one swinging,** not just the nearest thug. [built]
7. Recorded hit sounds and a kick sound (needs the user's files; `kick.mp3` is the block sound today).
8. A real "stunned" clip for staggers and a proper knockdown for juggle ends (needs Mixamo clips).

## What I built

All numbers are in `COMBAT` in `src/config.js`. Every change is small and marked "combat pillar" in the code.

1. **Plain punches land** (`thug.js`: `aimPunch()`, the `attack` case, one line in `setState`).
   As the wind-up starts, the thug works out a step-in toward where Kai stands at that moment, fast enough
   that his fist arrives on the strike frame with his body `thugReach` 1.05 m from that spot (at most
   `thugLunge` 4 m/s). It goes through `walk()`, the same edge-safe walking every thug uses (not tested on its
   own at an edge). It's aimed once and doesn't home in, but he still turns toward Kai for the first 0.25 s,
   so a dodge has to be quick: a step back started up to 0.2 s into the wind-up dodges it, a sidestep up to
   about 0.15 s (measured, 3 tries each). Later than that, guard or parry is the answer. Dojo dummies don't step. Pictures: `pics/combat-punch-before.png` (short by 1.14 m) and `pics/combat-punch-after.png` (lands).
2. **The tell** (`thug.js`, `fx.js` `tell`, `audio.js` `tell`): a red glint at the fist and a short bright
   tick as every plain wind-up starts, about 0.45 s before the fist lands. Code sound only (no file yet).
   Picture: `pics/combat-tell-after.png`.
3. **Guard faces the one swinging** (`player.js` `swinger()`): raising or holding guard turns Kai to the
   thug holding the attack turn if he's within 3.2 m, else the nearest one, as before.
4. **Attack buffer** (`player.js`): J or K pressed during a hit reaction, a landing, a drop-kick landing, a
   counter throw, early in a roll or in a kick's recovery is kept `attackBuffer` 0.2 s and fires the moment
   Kai can act. A press made earlier than that is dropped (no surprise attacks).
5. **Hit-stop shiver** (`main.js` `shiver()`): the struck enemy shakes `shiver` 3.5 cm side to side on screen,
   every frame of the hit-stop, then is put back. None when IMPACT is OFF.
6. **A swing at Kai's back** (`main.js` `game.mayFlank`, one condition in `thug.js`): while Kai is attacking,
   a thug 100 degrees or more off the way he faces may start his swing without waiting for the turn, at most
   once every `flankEvery` 2.5 s. Only plain thugs: not bosses (which includes the Area 1 and 2 Iron Vests and
   the Twin Suits), not mini-bosses, not the kinds with their own attacks. **This is a change to turn-taking,
   which borders on the enemies pillar; it's in its own commit and `flankEvery: 0` switches it off.**

### Results (lab and the f29 bot, before -> after)
- Kai standing still among 3 Red Fists for 20 s: **0 -> 180** health lost (15 of 15 swings land).
- The same, guarding each swing: **60** (blocks cut each hit to 4). Guarding now matters.
- One Red Fist, one Suit, one Iron Vest each against a still Kai for 12 s: **4 of 4** swings land (before 0).
- The f29 bot (attacks only, never guards) through all 17 fights: fights that cost it no health at all
  went **13 of 17 -> 6 of 17**; total health lost 284 -> 384 (one run each; the bosses' own attacks are
  random and the Head Chef alone was 176 of the 284 before). It still wins every fight in time.
- Numbers come from one run each; the fights are random (who swings, when), so expect some spread.
- **Be clear about what changed:** standing still or walking into a fight is now punished, and guard and
  parry finally have a job. A player who keeps attacking is still rarely hit: the bot lost nothing in 6 of 17
  fights and only 12 health against 3 Red Fists in the lab. Making attackers pay more is mostly the enemies
  pillar's work (health, armour on the wind-up, turn-taking).

## Checks: `tools/checks/fcombat` (19 checks, all in the lab, about 2 minutes)
Run with `bash tools/checks/fcombat/run.sh`; `run-all.sh` picks it up. Each check would have caught one of
the problems above:
- **reach (4):** a Red Fist, a Suit and an Iron Vest each land most punches on a still Kai; a step back or
  sideways at the start of the wind-up dodges; a step back 0.15 s in (a human reaction) still dodges; the
  step-in numbers are in `COMBAT` and capped.
- **tell (2):** the glint and its sound start with the wind-up, 0.35 to 0.8 s before the fist lands.
- **guard (2):** holding guard blocks a plain punch; a press 0.1 s before it lands is a parry that staggers him.
- **danger (3):** doing nothing among 3 thugs costs 25 or more in 20 s; guarding their swings costs under half
  of that; the f29 bot still beats them in time and is hit along the way.
- **flank (3):** with another thug holding the turn, the one behind Kai waits while Kai stands still, swings
  while Kai attacks, and not more than once every 2.5 s. With `flankEvery: 0` the second check flips to
  "he waits", so the set still passes with the flank switched off.
- **input (4):** J during a hit reaction, K during a landing and J early in a roll each fire as soon as Kai can
  act; a press made long before is not kept.
- **shiver (1):** the struck enemy shakes a few cm during the hit-stop and ends back in place.

## What's left, and why
- **Not judged by hand.** Everything here was measured by bots. Whether 180 health in 20 s standing still is
  too harsh, and whether the tell reads well on the red pier and the dark streets, needs a play by the user.
  The knobs are all in `COMBAT`: `thugReach` (bigger = shorter punches), `thugLunge`, `flankEvery` (0 = off).
- **Fights are still short.** A Red Fist has 4 health and goes down after 3 hits in a row, so most fights end
  in 5 to 8 s of mashing. Health and knockdowns per kind are the enemies pillar's numbers.
- **Kai's hits still cancel any wind-up.** A light jab interrupts a Red Fist's or a Suit's swing (only the Iron Vest shrugs off one jab). That keeps the
  game friendly; a heavier enemy with "armour" on his wind-up would make timing matter more (enemies pillar).
- **Sound:** the tell, punches and kicks are code sounds; `kick.mp3` is a copy of the block sound, so the kick
  has no recorded sound. Needs files from the user.
- **Clips:** staggers play the light hit at half speed; a "stunned" or "dizzy" Mixamo clip would read better.
- **Camera:** left as it is. On flat ground the screen shows only about 3.3 m south of Kai (the camera side),
  so a thug waiting 4 m south is off screen (that's why a lab ring of 5 thugs 4 m out read 72% off screen).
  But a swing starts only within about 1.9 m of Kai, so every tell starts on screen: 0 of 5 tells off screen
  in a 5-thug lab fight after the change, and a fighting thug was off screen 1.6% of the time in the Area 1
  plaza fight (0 of 90 samples while swinging, before the change).

## Notes for the enemies pillar
- **Plain punches now land** (`thug.js` `aimPunch()`; the attack case sets `mvx/mvz` during the wind-up).
  If you change the plain punch, keep the step-in, or the old whiff comes back (fcombat "reach" checks it).
- **New kinds and bosses not touched.** The batter, chef, acrobat, the Lion, the Head Chef, Hook and Leung
  have their own hit tests; I didn't measure each of them against a still Kai. The same probe can: spawn the
  kind next to a still Kai in the lab and count `takeHit` results (see `fcombat/mkcombat.mjs`, job `reach`).
- **One condition was added to the turn rule** in the circle case: `|| (this.g.mayFlank && this.g.mayFlank(this))`.
  If you rework turn-taking, keep a way for someone behind Kai to punish mashing, or drop it and set
  `COMBAT.flankEvery: 0` (then the fcombat "flank" checks need changing too).
- **`setState('attack')` now clears `this.aim`.** Any kind that reuses the `attack` state name gets a fresh aim
  (and the tell) each swing.
- **The guard now faces `g.token`** (whoever holds the turn, within 3.2 m). Kinds that take the token for their
  own attacks get this for free.

## Log
### 14 Dec 2026: combat pillar, first pass (branch `pillar/combat`)
- Read CONTEXT.md, the shared rules and the code; ran the full suite on this copy first (all 36 sets pass:
  Area 1 77, Area 2 105, Area 3 122, lab 74, f00 to f30).
- Measured (headless, silent): the punch whiff, the missing tell, the dropped key presses, the camera in fights,
  turn-taking (see "What I found").
- Built, one commit each: punches land with a tell and guard faces the swinger; the attack buffer; the
  hit-stop shiver; the swing at Kai's back; then the checks (`tools/checks/fcombat`) and this file.
- After a review: the flank was narrowed to plain thugs (the kinds' own attacks and bosses keep the old turn
  rule), the attack buffer uses a time stamp (so a press can't wait out a scripted moment), a delayed-dodge
  check was added, and the camera was measured again.
- **Old check changed on purpose (one):** f02's "Area 1 teaching spot: missing it costs nothing ... no harm"
  found Kai at 88 health. A start-street thug's punch had landed during the test (before, it could never land).
  The check is about the wall-run spot, not the thugs, so it now clears the thugs and sets health to 100 first
  (`tools/checks/f02/mkareas.mjs`). f02: 28 pass after the change.
- **Checked (headless, silent), full suite after the change:** Area 1 77, Area 2 105, Area 3 122, lab 74, and
  every feature set f00 to f30 passes (f02 28 after the check change above), plus fcombat 18. After the
  review fixes: fcombat 19, lab 74, f09 29, f23 34, f29 30 rerun and passing (the rest of the suite doesn't
  touch the flank or the buffer).
- **How I ran the checks on this copy:** they hardcode `/kai-stunts/`; for each run the path was swapped to
  `/kai-pillar-combat/` in the working tree only and swapped back before every commit (the committed checks
  still point at `/kai-stunts/`, so they work after the merge).
