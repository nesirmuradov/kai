# Jam review 2 (17 Dec 2026)

Round 2 of the bug hunt on branch `build/features` (at 6a3d08e). No game file was changed. Everything ran headless and silent through the normal play camera.

**What was played this time:**
- The car chase to its clear card (robot runner), then NEXT into Area 2, and the stall and the clothes from that card.
- The train from car 1 to the jump onto the lift hut, driven by a key-pressing bot (walks, jumps the car gaps, slides, fights), then NEXT into Area 3.
- Area 3 from the tenement through both generators, the gauntlet, the lift, Master Leung's duel (by key presses), the tin and the whole ending to the credits.
- Real fights by keys with `&traits`: a guard, a dodger and a plain thug together, five ways of fighting, on Area 1's plaza and Area 3's hotel roof.
- About 800 scripted wall runs, climbs, back flips and side leaps on every runnable face in Areas 1 to 3, and every zip line.
- Pause, area select, MAIN MENU from pause.

**Caveat on the fight numbers:** the bot aims at once and presses keys on exact frames. "The bot won easily" means simple button plans work, not that a new player will find it easy. Scripted misses (walking straight off roofs) are left out.

Screenshots are in the scratch folder `/tmp/kai/review2/` (it may be cleared later). Paths below are relative to it. Map numbers are E, N, H (E = x, N = -z, H = y).

---

## The list (most noticeable first)

### 1. Twist leak: Master Leung says "STUNTMAN" before the ending
- **What:** as Kai rides the crane lift, Leung's radio line is "SO THE STUNTMAN WANTS A SPEAKING PART. COME UP AND EARN IT." Both "stuntman" and "speaking part" give the movie set away just before the final fight. The banned-word rule (`\bSTUNTS?\b` in `strings.js`) doesn't catch STUNTMAN, so the word test passes it.
- **Where:** `src/game/rooftops-runtime.js:320`. Area 3, on the lift (E 0, N 43.5, H 12 to 16.5).
- **How to see it:** reach the lift in Area 3 and ride it up; it shows in the radio box. It was in the text log of every Area 3 run.
- **Fix:** change it to something like "SO THE KID WANTS A REAL FIGHT. COME UP AND EARN IT." Add STUNTMAN and STUNTMEN to the banned list (or match `STUNT\w*`) so the word test catches the next one. A search for other compound film words (`STUNT\w+`, `FILM\w+`, `SHOOT\w+` and so on) found nothing else.
- **Size:** small.

### 2. Area 3: the crane lift has a gap at both ends, and nothing says to jump
- **What:** the terrace ends at N 40 and the lift platform starts at N 41.5, a 1.5 m drop. At the top there's another gap between the lift and the summit deck. The objective says "RIDE THE CRANE LIFT" and Mei says "RIDE IT UP TO THE TOP DECK". Neither says jump.
  - Walking at the arrow from the C5 save: 3 knockdowns in 3.5 s. He respawns at C5, facing the same gap.
  - Walking off the lift at the top: he falls, goes back to C5 and has to ride the lift again. This happened on 4 tries in a row in one run.
- **Where:** terrace edge E 0 N 40 H 12; lift top E 0 N 45.5 H 16.5.
- **Screens:** `menus/l1-c5.png` (the gap from C5), `menus/l2-top.png` (the lift at the top).
- **Fix:** add the word to the lines: "JUMP ONTO THE LIFT" and, at the top, "JUMP ACROSS TO THE DECK". Painting hazard stripes on both edges would also help. Or close the gaps to about 0.4 m so a walk steps over.
- **Size:** small.

### 3. The train: you can't climb out of the flat wagon with a tapped jump
- **What:** at the east end of the wagon (car 4), a crate 0.9 m high is the only way up. Right behind it is the 1.5 m gap to car 5. Kai's jump height depends on how long Space is held:
  - a 0.05 s tap rises 0.49 m;
  - a 0.10 s tap rises 0.51 m;
  - a 0.15 s tap rises 0.65 m;
  - a full hold rises 1.27 m.

  A player who taps Space bounces off the crate again and again while bottles fly in from the other train. The first train run stalled there for 200 s.
- **Where:** train, wagon floor H -0.9, the crate at E 50.9 to 52.5 (wagon from E 40.5 to 52.5).
- **Screen:** `train/t-end.png` (an earlier run, Kai stuck against the crate).
- **Fix:** lower the crate to 0.6 m or add a small step crate in front of it. Also add "HOLD SPACE TO JUMP HIGHER" to Mei's line as the wagon starts.
- **Size:** small.

### 4. Guard and dodge thugs barely change a fight
- **What:** the user asked for variety. But every simple key plan beat a mixed trio (a suited guard, a QUICK FIST dodger and a plain thug) in 5 to 8 s with no damage taken, in Area 1 and on Area 3's hotel roof. The plans were punch only, punch-punch-kick, kick only, and punches with guard.
  - Dodgers dodged only 0 to 2 times per fight.
  - Guards break after 3 blocked punches, so mashing J still gets through.
  - Thugs hardly attacked while being hit.
  - The only costly plan was sliding in: 72 HP lost in Area 1. Yet the dodger hint says "SLIDE INTO HIM".
- **Where:** `src/game/thug.js:30-37` (TRAITS and the hints).
- **How to see it:** `fight/job-a1.json` and `fight/job-a3.json` (`fight/out-a1.txt` and `fight/out-a3.txt` hold the numbers).
- **Fix:** let only a kick, a slide or a hit from behind break the guard (no break from punches). Give the dodger a quick counter-jab after each dodge, so mashing J gets punished. Change his hint to "KICK HIM, OR KEEP AT HIM TILL HE TIRES."
- **Size:** medium.

### 5. The ending's wide shots still show big bare grey wedges
- **What:** the 22 m pull-back and the credits band from round 1 are in. But during the fly-round, large flat grey-purple triangles fill both sides and the background behind the tower. There's also a long untextured dark side on the tower under the deck.
- **Screens:** `a3/b5-c.png`, `a3/b5-d.png`, `a3/sheet-end.png`.
- **Fix:** carry the outskirts' lit blocks round Area 3 at the heights the ending camera sees, or thicken the ending's fog so the far shapes fade into the sky.
- **Size:** medium.

### 6. Three lines pile up when Leung goes down
- **What:** at the final blow, the banner "MASTER LEUNG: THE LAST DOOR", the popup "THE STREET IS FREE!" and "K.O.!" are drawn on top of each other. The banner shows again at the knockout, or is still up.
- **Where:** Area 3 summit, E 0 N 56 H 16.5.
- **Screen:** `a3/b3-duel.png`.
- **Fix:** clear `hud.banner` on Leung's final blow, and keep popups out of the banner's row (as the objective line already is).
- **Size:** small.

### 7. The same popup stacks three times
- **What:** quick knockdowns, like falls at the lift gap or a roof edge, stack "GET UP, KAI!" three times, one over the other.
- **Screens:** `a3/3-duel.png`, `fight/fight-a3.png`.
- **Fix:** in `hud.popup`, if the same text is already showing, restart it instead of adding another.
- **Size:** small.

### 8. A perfect chase run only just gets an A
- **What:** the chase's par is 60 s (`chase-runtime.js:338`). The robot runner, with zero bumps and zero hits at full speed, finished in 59.7 s (grade A) on one run and 62.0 s (grade B) on another. A person will always be slower, so a flawless human run gets B.
- **Screens:** `chase/clean-card.png` (A, 1:00), `menus/c1-card.png` (B, 1:02).
- **Fix:** par 70 s.
- **Size:** small.

### 9. "SEALS 0/0" on the chase and train cards
- **What:** the chase and train have no seals, but the clear card still lists "SEALS 0/0" in gold.
- **Screens:** `chase/clean-card.png`, `menus/c1-card.png`.
- **Fix:** skip the SEALS row when the total is 0.
- **Size:** small.

### 10. The goal arrow peeks out under the clear card
- **What:** the HUD's gold goal arrow is still drawn while the clear card is open. Its stem sticks out below the panel.
- **Screens:** `chase/clean-card.png` (bottom middle), `menus/c1-card.png`.
- **Fix:** don't draw the guide arrow while a menu is open.
- **Size:** small.

### 11. The bottom key strip doesn't show guard
- **What:** the strip reads "WASD MOVE  SPACE JUMP  J PUNCH  K KICK  L SLIDE  ESC PAUSE". Meanwhile the game says "GRABBED! TAP GUARD!", Mei says "PARRY HIS PUNCHES!" for Leung, and the guard hint says to get behind him. Only the CONTROLS page lists "GUARD / PARRY: U OR E".
- **Fix:** add "E GUARD" to the strip, or say the key in the prompts ("TAP E!", "PARRY WITH E!").
- **Size:** small.

### 12. Chase: "SCOOTER! JUMP IT OR WAIT!"
- **What:** the chase opens with "HOLD S AND DON'T STOP!", but the first warning tells you to wait. Waiting lets the car close in.
- **Where:** `chase-runtime.js:119`.
- **Fix:** "SCOOTER! JUMP IT!" (or "JUMP IT OR GO AROUND!").
- **Size:** small.

### 13. Mei's train line says "SIGNALS" for the gantries
- **What:** "SLIDE UNDER THE SIGNALS!" The things to slide under are the signal gantries that sweep in, which a player may not link to "signals". In the train run the bot was still hit by gantries 2 to 3 times. That is partly the bot, but the warning (a bell and a red light) is the only cue.
- **Fix:** "SLIDE (L) UNDER THE LOW BARS!" The first gantry could also show a "SLIDE!" popup as its bell rings.
- **Size:** small.

### 14. A thug line hints at the twist (your call)
- **What:** the rare bark "DID THAT LOOK REAL?" (`banter.js:25`) is said by thugs during fights. It reads as a wink at the movie set. That may be on purpose as a hint; if not, swap it for "THAT HURT MORE THAN IT LOOKED!"
- **Size:** small.

---

## Checked and fine
- **Chase:** a clean run reaches the Golden Dragon with no film word on screen (text collected all the way). NEXT goes to Area 2 ("BEAT THE DINING PAIR 0/2").
- **Train:** a key-driven run is finishable: 49 s, 3 knockdowns, grade B, all 8 enemies appear. The jump onto the lift hut ends it. NEXT loads Area 3, and the loading screen reads only "BUILDING THE STREET".
- **Area 3:** the generators, gauntlet, lift unlock, Leung's three phases, the tin ("PRESS J TO GRAB RED TIN 3") and the ending all run in order. No JS errors anywhere.
  - Leung can be beaten by key presses (16 s, Kai down to 10 HP). One run lost to him 4 times in a row, so the duel is swingy but fair enough.
- **Dodgers and edges:** dodgers forced to dodge toward a roof edge (Area 3's E6 east edge and the tenement roof) stopped at the edge and never fell or left the roof. Area 2's piers were not tried.
- **Climbing and traversal:**
  - Across 808 scripted wall runs, climbs, back flips and side leaps, nobody ended up inside a wall or outside the map, and nobody got stuck in the air.
  - All 4 zip lines rode to the end.
  - The only knockdowns were falls into water or open roof gaps, which respawn as designed.
- **Menus:**
  - Pause lists RESUME, RESTART CHECKPOINT, AREA SELECT, MAIN MENU and the rest.
  - Area select shows the five rows in story order, with the right "LOCKED, CLEAR AREA n FIRST" lines.
  - MAIN MENU from pause reloads Area 1 without `play`.
  - The stall and the clothes from the chase card both work, and ESC goes back to the card.

## Not tested this round
- Hook's crane fight by hand (scripted past; f23 covers it).
- Area 2's ropes (4), its fights with traits, and its pier edges.
- The R-twice restart, speech bubbles under the objective line, the side-job arrow, and Wing's ladder arrow.
- Credits MAIN MENU (round 1 saw it work).

## Round 1 fixes: do they work?
- **1. Wardrobe from the clear card:** works. Kai is shown in the chosen outfit (`menus/c3-wardrobe.png`).
- **2. Tab title:** works ("KAI: MIDNIGHT FIST").
- **3. Loading screen:** works ("BUILDING THE STREET", no dev lines).
- **4. Banners and the objective line:** partly. The objective tucks away, but a banner still overlaps popups at Leung's knockout (item 6).
- **5. Bubbles below the strip:** not re-checked.
- **6. "FIGHT!" instead of "GO!":** in the code; not seen on screen.
- **7. TALK in CONTROLS, and "PSST! KID! (Q)":** in the code; not seen on screen.
- **8. R twice:** not re-checked.
- **9. Clear card panel:** works; AREA SELECT sits inside the border.
- **10. NEXT MOVE label:** works.
- **11. Arrow above the radio:** not re-checked.
- **12. Wing ladder arrow:** not re-checked.
- **13. Sentries "WEST OF THE SHUTTER":** in the code.
- **14. Doubled radio lines:** not re-checked.
- **15. Boss bar at the bottom:** not re-checked.
- **16. Ending pull-back and credits band:** partly. The band works and reads well; bare wedges still show (item 5).
- **18. Side-job arrow:** not re-checked.
- **19. ESC footers:** works ("ESC LEAVE", "ESC BACK").

## How each part felt
- **Area 1:** fights are quick and clean. The new thug looks read well, but they don't change how you fight (item 4).
- **Car chase:** clear and exciting with the callouts (alley, bridge, square, barrels, lorry). It's tight on time for an A.
- **Area 2:** not replayed this round beyond loading from the chase's NEXT.
- **Train:** good pace and a clear "REACH THE ENGINE n/6". The wagon's tall crate is the one real trap (item 3).
- **Area 3:** the strongest part. Clear generator, gauntlet and lift chain. The lift's gaps (item 2) and Leung's "STUNTMAN" line (item 1) are the two things to fix before the jam closes.
- **Ending:** the reveal, the bow and the credits work. The fly-round still shows bare grey shapes at the edges (item 5).
