# Pillar: enemies and bosses (14 Dec 2026)

Branch `pillar/enemies`, worktree `games/kai-pillar-enemies`. Lane: how every enemy and boss behaves. Not Kai's own moves, hit feel or damage numbers (the combat pillar), not maps or set pieces (the levels pillar).

## 1. What I tested

- **The f29 key bot** (walks up, punches, punches, kicks, goes round after blocks) on every fight in Areas 1 to 3.
- **A new audit** (`tools/checks/fenemies/mkaudit.mjs`). For each boss it plays two runs:
  - **mash:** the f29 bot fights it.
  - **still:** Kai stands in the court and does nothing for 20 to 25 s.
  - It logs every point of damage Kai takes (by enemy and the state it was in), every move each boss starts, and the time to win. Kai's health is topped up so runs always finish.
- **A reach probe:** how far away a Red Fist is when his punch lands, and how far his fist is from Kai's chest.
- **Pictures** of the Lion at game size (`pics/enemies-lion-before*.png`).

## 2. Findings (baseline, before any change)

### Bosses fall to plain mashing before they get to fight
Single runs. The numbers are noisy (see the Lion).

| Fight | Mash: time | Mash: damage to Kai | Moves the boss got to start while mashed |
|---|---|---|---|
| Master Leung (24 hp, 3 phases) | 16 s | 0 | 1 punch, 1 leap wind-up; 12 times knocked into "hit" |
| Twin Suits + Iron Vest | 7 s | 0 | 1 punch |
| Head Chef | 9.5 s | 28 | 1 restock, 1 spin |
| Iron Vest (Area 1) + helpers | 8 s | 30 | 2 punches |
| The Lion | 12.6 s in f29, 108.6 s in the audit | 60 to 72 | 31 charges, 2 head swings |

- **Why:** every jab puts a boss into the plain "hit" reaction, which cancels whatever he was winding up. A boss's patterns only show if the player stops hitting.
- **Standing still is the opposite:** Leung deals 250 a minute in phase 1, 240 in phase 2 and 460 in phase 3. So the fight is either a free win or a beating, never a read-and-answer duel.

### Ordinary thugs can't hit a Kai who stands still
- **The probe:** a Red Fist starts his punch from 1.78 m away. At the strike his fist is 1.11 m from Kai's chest. The hit needs 0.85 m, so it misses every time.
- **It's the circling distance:** thugs circle 1.1 to 1.8 m out and start the punch from anywhere in that band. They only land hits when Kai walks into them.
- **In numbers:** the Area 1 Iron Vest group started 15 punches on a still Kai in 20 s and did 0 damage. The Twins and the Iron Vest started 11 and did 0.
- **What it means:** groups are no threat unless the player walks in. A player waiting to parry is never attacked properly.

### The Lion doesn't read as a lion dance
- **What shows:** a red box head with two small eyes, a red box body, and four thin dark grey sticks for legs. It reads as an animal (the user: "why is the first boss a tiger?").
- **What's missing:**
  - the two men's legs (trousers and shoes)
  - the big lion-dance face: a wide mouth, big eyes with lids, a mirror on the brow, pompoms
  - any sign of the man holding the head up
- **Its fight is one move on repeat:** it keeps 3.6 m away and charges, again and again (31 charges in one run). Nothing on the floor shows where a charge will go, so "lure it into a crate" is luck more than a plan.

### Smaller things noted
- **Damage with no source:** the audit put it down to the nearest enemy, so plates and shockwaves were misfiled (for example "WOK CHEF:circle"). Fixed in step 4b: hazards and thrown things are filed by source.
- **Outsiders in boss fights:** an Enforcer and a wok chef hit Kai inside boss courts. Confirmed in mission order (f29's fights) and fixed in step 6.

## 3. The plan, ranked (10x)
Ranked by how much each changes what a fight feels like, measured against the audit. Status in brackets.

1. **Bosses keep their footing.** Committed wind-ups go through jabs, a break-out after three hits in a row, no free knockdowns. Leung's phases can't be skipped. *(done, step 1)*
2. **Thugs can actually reach Kai.** The step-in on the punch. Without it every group fight was harmless unless the player walked in. *(done, step 1)*
3. **Groups fight like a group.** One swing at a time with a breather, the others holding a wider ring, spread round Kai, each on his own rhythm. A stuck attack turn is freed. *(done, steps 2 and 4)*
4. **The Lion reads as a lion dance and fights like one.** Men inside, a lit costume whose warnings show, the opening, the charge lane, the rear-up stamp, no self-harm on hazards. *(done, step 3)*
5. **The Twin Suits are a pair.** The pincer, the scissors (dodge it and they crash), fury. The Iron Vest waits his turn, then steps in. *(done, step 4)*
6. **Every named fight opens with a title.** A banner with the name and a short line. *(done, step 4)*
7. **The Head Chef's spin shows its line**, like the Lion's charge, so luring it into the steam is a plan. *(done, step 5)*
8. **Leung's third phase gets its own move**, a counter stance (rain, last stand), so phase 3 isn't just phase 1 faster. *(done, step 5)*
9. **Enemy attack clips** (baseball swing, throw, bear hug, jump kick) instead of the punch or guard pose. Needs Mixamo files from the user (listed in `plans/whats-missing.md`). *(not started: needs files)*
10. **Hook's crane and the plain kinds** (thrower, batter, grabber, acrobat, wok chef) got only the shared changes. Their warnings were already in place and tested (f09). A second pass could give each a sound and a clearer pose. *(not started)*

## 4. What I built
(newest last)

### Step 1: thugs reach, bosses keep their footing (`thug.js`, `boss.js`)
- **Thugs step in when they punch.** During the wind-up a plain thug closes to 1.2 m (times his size) at up to 3.2 m/s, and flashes for the first 0.3 s. Stepping back still dodges it.
  - Measured first: a Red Fist's punch lands up to 1.5 m, an Iron Vest's up to 1.7 m. They used to start from up to 1.9 m.
  - Now a still Kai is hit from 1.27 m, fist 0.6 m from his chest.
- **Bosses keep their footing ("poise").** This covers both Iron Vests, the Twin Suits and Leung.
  - Once a boss commits to a wind-up, Kai's normal hits don't stop it. They still do their damage, and the boss flashes.
  - Three hits in a row and he **breaks out**: a 0.35 s flashing guard (hits bounce), then a shove for 8 that knocks Kai back. A perfect parry turns the shove into an opening.
  - The way to beat it: two hits, then step out, or parry.
  - Plain kicks no longer knock a boss down. Openings, slides and special moves still do.
  - A boss's flinch is shorter (0.32 s), and his next attack keeps counting down through it. Before, steady jabs held Leung off for ever.
- **Leung's phases can't be skipped.** His health stops at each phase line (16, then 8) until that phase's taunt has started. So every phase shows its moves, and the rain's lightning plays at each one.
- **Leung and the court line.** The summit deck is bigger than the painted court. A Kai standing just past the line used to leave Leung waiting at the line for good (found by the answer bot). Now:
  - he still strikes a Kai within reach
  - he leaps at one who stays out for a second (the warning mark shows as always)
- **Numbers after the change:**
  - Mashing Leung: 26 s, 138 damage to Kai. Before: 16 s and 0, with 1 punch from him. (These are step 1's numbers. After steps 5 and 6: about 20 s and 96.)
  - The answer bot (backs off from wind-ups, jumps the ring, hits his openings): 58 s, 60 damage.
  - Mashing the Twins and Iron Vest: 13 s, 64 damage (was 7 s and 0).
  - Leung's shockwave ring can be jumped: a held jump 0.2 to 0.4 s before it arrives clears it (measured). A tap hop only works at exactly 0.2 s.
- **Checks:** `tools/checks/fenemies` (11 pass): reach, Leung mashed, Leung answered, the phase line, the court line, the Twins. Old sets pass: f09 29, f10 19, f22 21, f23 34, f28 28, f29 30, lab 74.
- **Difficulty note for the user and the combat pillar:** fights now cost health when mashed. A player who only mashes may lose to Leung, about 1.4 health bars' worth. The numbers to tune are in `POISE` (`thug.js`).

### Step 2: groups fight like a group (`thug.js`, `GROUP`)
- **Still one swing at a time, but with a breather.** Between one thug's turn and the next there's now 0.35 to 0.85 s. The turn used to pass on at once.
- **The others hold back while one attacks.** Plain thugs who don't have the turn hold a ring of 2.3 m (times their size) instead of 1.55 m. So you can see who is coming.
- **They spread out.** Fighters closer than 1.5 m push apart, so they stand round Kai instead of in a clump.
- **Each circles on his own rhythm.** He changes side every 1.4 to 3.4 s. They all used to turn on one shared clock.
- **Measured** on a still Kai against the sentries (3 thugs, 25 s):
  - damage per minute: 403 before, 288 after
  - time between punches: 1.29 s, like a clock, before; 1.7 to 2.3 s after
  - smallest angle between two neighbours round Kai: 48 degrees before, 62 after
  - time two thugs stood closer than 1 m: 40% before, under 10% after
- **The answer bot** now also steps back into a boss's court if it drifts out. A player would; without it the bot sometimes stood past Leung's line and ate leap after leap.
- **Checks:** fenemies +3 (a group hits a still Kai at least 4 times in 25 s; one swing at a time with at least 1.2 s between; spread out). Leung's "answered" limit is now under 120 damage (runs measured 0 to 90). f29 30 (scaffold timed out once in three runs, passed twice on rerun: random), f09 29.

### Step 3: the Lion reads as a lion dance, and fights like one (`minibosses.js`)
Pictures: `pics/enemies-lion-before-after.png` (top: before; bottom: after, left to right: circling, the charge lane with the flash, the rear-up ring, head off) and `pics/enemies-lion-intro.png` (the opening).
- **Two men in a costume, clearly.**
  - Two pairs of human legs: gold fur trousers, white cuffs, black shoes. They stride and bend at the knee, and the back man stoops.
  - The front man's hands hold the head up.
  - The lion-dance face: a big jaw that snaps to a beat, teeth, round eyes that blink, a mirror on the brow, a horn, pompoms, ears, a white beard.
  - It nods and sways to a beat while it circles.
  - With the head off, the front man shows: costume shirt, sash, headband, arms. He looks about, dazed.
  - The collider and the court are unchanged.
- **It opens with the man in view.** The fight starts with the head at his feet. He looks at Kai, lifts the head on, and it's "THE LION DANCES!" (about 1.7 s; it can't be hit then). A restart after a knockout skips this.
- **Found and fixed: the costume never got the street lamps or the warning flash.** Its materials weren't fed the nearest lights (so it looked dark and muddy, maroon and olive). Its wind-up flash lit only the hidden body underneath, so **its paw and head-swing warnings never showed.** All costume materials now share one light-and-flash set, fed every frame.
- **The charge lane.** While it paws, a red lane is painted on the floor where it will run, as far as the court edge. The aim locks 0.3 s before the run, so stepping aside late still works. "Lure it into a crate" is now a plan: stand so the lane runs through a crate, then step out.
- **A new move: rear up and stamp** (the lion dance's big move). Up close, and only when it isn't between Kai and the camera:
  - the back man lifts the front man high (0.9 s), with a flashing ring on the floor showing the stamp's reach (1.9 m)
  - it stamps for 12
  - then it's dazed for 1.3 s, jaw hanging and eyes shut, and front hits land
  - at most once every 5 s
- **Found and fixed: it wore itself down.** A live-wire hazard sits in its court. Its charges ran over it again and again, a point of damage each time, and it could die while Kai stood still. Floor hazards no longer touch it (fireworks still do).
- **Numbers:** the answer bot (steps out of lanes and rings, hits it while stunned or dazed) wins in about 68 s. It takes under 100 damage, about half of it from extra thugs, and sees 14 charges, 3 stamps and 6 crate stuns.
- **Checks:** fenemies +7 (the opening, the costume's legs, hands and shared lights, the lane and its lock, the stamp in and out of its ring and the opening after, hazards, the answer bot and its full move set). Old sets pass: f23 34 (its camera check watches every frame of the fight), f28 28, f29 30.

### Step 4: the Twin Suits are a pair, the Iron Vest waits, every named fight has a title (`boss.js`, `thug.js`, a line or two in `area-runtime.js` and `harbor-runtime.js`)
Picture: `pics/enemies-twins-scissors.png` (the two lanes, the title, the call).
- **Before:** two plain Suits and an Iron Vest, all rushing at once. Mashing won in 7 s with no damage, and Twin B often never fought (he waited on his mark over 7.5 m away).
- **The pincer.** While one twin has the turn, the other goes round to Kai's far side (measured: 51 degrees apart to 161). Only one flanks; the other is the anchor. Both flanking left them stacked on one spot.
- **The scissors.** Every 8 s or so (first at 6 s), when both are up and at least 70 degrees apart round Kai, they flash and paint a lane each through him. The aim locks 0.25 s before they dash (5.2 m, 14 damage).
  - Standing in them hurts.
  - Step out as they lock and they run into each other: "THEY RAN INTO EACH OTHER!", both stunned 2 s and open (double damage).
- **Fury.** When one falls, the other is "FURIOUS!": 30% quicker on his feet, a quicker punch, and he attacks sooner.
- **A twin follows his brother into the fight** from across the floor. He has a longer leash (18 m), so he doesn't flip back to patrol at 12 m.
- **The Iron Vest waits his turn.** He stands on his mark facing Kai while both twins stand. He steps in ("IRON VEST STEPS IN!") when one falls, after 30 s, or when Kai hits him.
- **Found and fixed (all groups): a stuck attack turn.** A thug who got the turn and then stopped fighting (back on patrol, down, gone, hidden) kept it, and nobody else attacked. The turn is now freed.
- **Titles.** Each named fight opens with a banner (the HUD's NEW MOVE banner, 3 s):
  - "THE LION: TWO MEN, ONE BAD TEMPER"
  - "IRON VEST: HE SHRUGS OFF A JAB"
  - "THE HEAD CHEF: HIS KITCHEN, HIS RULES"
  - "THE TWIN SUITS: TWO AS ONE"
  - "HOOK: THE CRANE IS HIS"
  - "MASTER LEUNG: THE LAST DOOR"

  All new lines pass the word test. At the Twins it shows with "WING IS FREE!", which is busy but readable.
- **Numbers:**
  - Mashing the floor: about 13 s and 40 damage.
  - The answer bot: 8 scissors and 3 crashes; both twins beaten.
  - The bot then lost to the Iron Vest near a wall. That's a weakness of the bot's footwork, not the fight, so the checks test the pair's moves directly in the open.
- **Checks:** fenemies +5 (the pincer, the scissors standing and stepping out, the Iron Vest's wait and step-in, the fury).
- **Found by the old Area 2 flow check:** after a checkpoint respawn the joining twin left his mark at once. A twin now joins his brother only after standing on his mark for 1.2 s, the pause the respawn intends.

### Step 4b: the Lion, second look (fixes found while measuring it)
- **Found and fixed: one crate counted as two.** A charge into a fireworks crate stunned the Lion twice: once from the blast, once from the charge code. So its firecrackers started after one crate, not two. This bug was there before this pillar.
- **The lanes now match the real reach.** The Lion's charge hits within 1.1 m of its centre (unchanged), but its lane was painted 1.3 m wide, so a Kai just outside the paint still got hit. The lane is now 2.2 m wide. The Twins' lanes match their 0.8 m reach too (1.6 m).
- **Measured after both fixes:** the answer bot beats the Lion in 25 to 43 s and takes 0 to 10 damage. The only damage is a crate's blast when standing next to it. Before the fixes, the same bot took 125 to 580.
- **The Iron Vest's step-in punch can be backed out of:**
  - against a Red Fist, at every distance (1.3, 1.6, 2.0 m) and every reaction time tried (0, 0.1, 0.2 s)
  - against the Iron Vest, in every case but one: 1.3 m away and reacting 0.2 s late (fair for a big man with a 1.7 m reach)
  - so the damage the answer bot took from him came from the bot's own footwork (it backs into walls)
- **The damage meter** in the audit now files hazard and thrown-object damage by source ("hazard:fireworks", "thrown"), not by the nearest enemy.
- **The full-fight answer runs are audit numbers now, not pass/fail checks.** The same code gave 50 to 1,000 damage before the fixes, because one bot's footwork varies. Fairness is checked directly instead: the lane is honest (inside it hits, just outside misses), the stamp's ring, the scissors dodge, and Leung's ring can be jumped. Leung's "answered" check keeps only "wins inside 4 minutes".
- **Checks:** fenemies +2 (one crate counts once; the lane is honest). The full-fight Lion check is removed; it's in the audit now. The group "spread" limit is now 35% (one run in five came out at 29% when thugs dropped in from the van; it is usually under 5%).
- **Old sets after steps 4 and 4b:** Area 2 flow 63, lab 74, f09 29, f10 19, f22 21, f23 34, f28 28, f29 30, fenemies 25, all passing.

### Step 5: the Head Chef's spin shows its line; Leung's last phase has its own move (`minibosses.js`, `boss.js`)
Picture: `pics/enemies-chef-spin-lane.png`.
- **The Head Chef's spin (part 2).** While he winds up (1.0 s), a red lane is painted along the spin's path, as wide as it hits (2.4 m), as far as the kitchen lets it run. The aim locks 0.3 s before he goes, so stepping aside late works. Luring a spin into a steam vent is now a plan, not luck.
- **Leung's counter stance (phase 3 only).** Up close he sometimes stops and waits, glowing steadily (the wind-ups flicker), with "HE WAITS...". Odds 35%, at most once every 6 s.
  - Hit him then and it's "COUNTER!": 12 to Kai, nothing to Leung.
  - Wait it out and he comes at you: a kick if you're in reach, a leap if you're not. Each has its usual opening after.
  - The leap was added after the answer bot found a stand-off: a patient Kai out of reach and a waiting Leung looped for 5 minutes.
- **Leung numbers now:**
  - Mashing: about 20 s and 96 damage. The bot usually finishes phase 3 before he picks the stance.
  - Answering: 60 to 93 s and 24 to 84 damage over four runs, all won, with 4 to 6 stances.
- **Checks:** fenemies +4 (the Chef's lane and its lock; Leung's counter; his kick in reach; his leap out of reach).

### Step 6: last fairness checks (from a review of the work)
- **The break-out can now be answered after a full J, J, K.** Measured:
  - At a 0.35 s wind-up, nothing worked. Kai was still finishing his kick when the shove landed, whatever he pressed.
  - At 0.55 s, a guard pressed from +0.2 s cuts it to 2, and a late press (about +0.5 s) is a perfect parry: 0 damage, and the boss is open.
  - Stepping away doesn't escape its 2 m reach.
  - So `POISE.wind` is 0.55. The answers: stop after two hits, or guard or parry it.
- **Leung's counter stance has a 0.3 s grace.** A punch already thrown as the stance begins only bounces; after that it's countered.
- **No more outsiders in named fights.** In mission order, an extra Enforcer joined the Lion fight and an extra wok chef the Head Chef's (plan 23 says they shouldn't). While either boss is up, extra thugs within 14 m wait on their spot (no "steps in" call) until it falls or Kai hits them. Ordinary group fights keep their extras, as placed.
- **Leung's phase line is safe at tiny health.** A blow that knocks him out stays a knockout. Before, with test-sized health (`?bosshp`), the clamp could set his health back after the knockout. Real numbers can't reach it.
- **Checks:** fenemies +3 (the break-out guarded after J, J, K; the stance's grace; an extra waits during the Lion). After step 6: fenemies 32, f29 30, f28 28, f23 34, f09 29, f00 56, f22 21, f10 19, lab 74, Area 1 77, Area 2 flow 63, all passing (each run alone).

### The full run (all old sets), and what it found
- **Area 1's flow broke on the Lion fix.** The old flow script knocks the Lion out with a stand-in attacker (just a position, no body). My hazard rule read every bodiless hit as a floor hazard and ignored it, so the Lion never fell and the flow stopped. The rule is narrower now: bodiless hits are ignored only while the Lion isn't open (stunned or dazed). The live wire still can't wear it down mid-charge, and the flow passes (77).
- **One old check changed on purpose: f02's "missing the Area 1 teaching spot costs nothing".** Since thugs step in to reach, the start-street thug lands a punch on the still Kai during the page's 8 s wait, before the job clears the floor (Kai starts the test at 88). The check is about the wall run, not that thug, so it now resets Kai's health before that step. Measured: on the old source the job passes; on this branch it failed 3 times in 3 for this reason only, and passes after the change (f02 28).
- **The answer bot** now steps back into Leung's court even while dodging. One run in four stood just past the line, jumping 64 leap rings for 5 minutes. After the change it won 4 runs in 4 (66 to 97 s, 24 to 93 damage).
- **The check scripts** use the `kai-stunts` address by default, like every other check.
- **Full run result (this branch, headless, silent):**
  - old sets: Area 1 77, Area 2 105, Area 3 122, lab 74
  - feature sets: f00 56, f01 8, f02 28 (after the change above), f03 34, f04 12, f05 10, f06 18, f07 18, f08 25, f09 29, f10 19, f11 10, f12 26, f13 41, f14 25, f15 80, f16 15, f17 17, f18 27, f19 26, f20 19, f21 16, f22 21, f23 34, f24 12, f25 20, f26 20, f27 16, f28 28, f29 30, f30 15
  - fenemies 29
  - no fails
  - Under load, some jobs stopped before writing results. Each such job was rerun alone and passed.

## 5. What's left

**Decisions for the user**
- **Difficulty went up for button-mashers.** Bosses used to fall to plain mashing with no damage taken. Now mashing still wins, but it costs health:
  - Leung: about 100 to 140 damage
  - the Twins floor: about 40
  - the Head Chef: about 60 to 70

  A player who only mashes may lose to Leung once or twice before learning his openings. The numbers to turn are in one place each: `POISE`, `STEP_IN` and `GROUP` in `thug.js`, `LEUNG`/`TWINS` in `boss.js`, `LION`/`HEADCHEF` in `minibosses.js`. This overlaps the combat pillar's "difficulty numbers": agree who owns the final values.
- **The Lion fight is short for a good player:** 25 to 43 s for the answer bot. Its health (10) is unchanged; raising it is a difficulty call.
- **The Lion stays a lion dance** (not replaced by a man), with the men inside now shown from the first second. Say if it should go further, for example the two men fighting on after it splits.
- **Titles** are one line each (section 4, step 4). Change the wording freely; they pass the word test.

**Not done (ranked)**
1. **Enemy attack clips.** Enemies still use the punch and guard clips for the batter's swing, the bottle throw, the bear hug, the acrobat's kick and the wok swing. This needs Mixamo files (search words in `plans/whats-missing.md`), then a small change each.
2. **A second pass on the plain kinds** (thrower, batter, grabber, acrobat, wok chef). They got the shared changes: reach, turns, spacing, the stuck turn. Their own warnings were already tested (f09). Each could get its own sound and a clearer pose.
3. **Hook's crane** got only a title. Its sweep line and hang already warn fairly (f23). It isn't a fist fight, so poise doesn't apply.
4. **The Iron Vest in Area 1** got poise and a title but no move of his own. A slow overhead slam with a floor ring would suit him.
5. **The Lion ignores Kai's bodiless hits while it's closed.** The ground pound, the zip-line kick and the pole swing kick reach enemies without a body behind them, so the hazard rule treats them like the live wire unless the Lion is stunned or dazed. Its front blocks most hits anyway, but these used to land from the side. A cleaner fix is a hazard tag in `hazards.js` (the levels pillar's file).
6. **A court line for the Lion.** A Kai standing just south of the Lion's court can't be charged (the court clamps it), as Leung's line was. A player who wants to win steps back in, so I left it. If wanted, it's the same fix as Leung's: a leap or a charge clamped to the line.
7. **Busy text at fight starts.** The Twins' title shows with "WING IS FREE!" and the radio line. Readable, but crowded.
8. **The answer bot** is good enough to show that fights can be won cheaply. It isn't a reliable pass/fail tool for whole fights (its footwork backs it into walls), so whole-fight costs are audit numbers (`mkaudit.mjs`), and fairness is checked move by move.

**How to rerun**
- Checks: `bash tools/checks/fenemies/run.sh` (pass/fail).
- Numbers: `node tools/checks/fenemies/mkaudit.mjs`, then `node tools/shot.mjs 1280 720 tools/checks/fenemies/job-a-<name>.json`. It writes `a-<name>.json` with time, damage by move and each boss's moves for mash, still and answer runs.
- Both use the `kai-stunts` address like every other check. For a worktree, pass its address as the first argument (for example `node tools/checks/fenemies/mkaudit.mjs http://localhost:5310/kai-pillar-enemies/index.html`).
