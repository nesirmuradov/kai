# Jam review 1 (17 Dec 2026)

A fresh-eyes pass over branch `build/features`, run headless through the normal play camera. No game file was changed.

**What was looked at:**
- The title and the loading screen.
- Area 1 and Area 2 from start to clear. Fights were knocked out by script, and Kai was teleported between the goals.
- Area 3 up to Hook's fight, plus a survey of the lift, the summit and the terrace.
- The first 16 s of the car chase and the train, standing still, and the NEXT from the clear card into the chase.
- The dojo menu, every menu screen, the shop and wardrobe from the clear card, a side-job giver, the R key, and the whole ending through to MAIN MENU.

**Good news:**
- No JS errors in anything sampled.
- The text log showed no film word before the ending, apart from the browser tab title (item 2).
- The objective chains in Areas 1 and 2 advance properly.
- MAIN MENU on the credits card lands on the title.

**Not tested (worth a quick human play):**
- The chase and train run all the way to their end cards.
- Area 3 from the generators through Leung to the tin.
- The wall run and climbing, already covered by checks f02 and fsee.
- Real fights by hand: only scripted knockouts were used.

Screenshots are in the scratch folder `/tmp/kai/review/` (it may be cleared later). Paths below are relative to it.

Map numbers are E, N, H as in the checks (E = x, N = -z, H = y).

---

## The list (most noticeable in a 10-minute play first)

### 1. Auntie Lan's clothes still can't be seen when you shop between areas
- **What:** the 16 Dec close-up of Kai only works when the camera updates. The normal way to the stall is the clear card: AUNTIE LAN'S STALL, then CLOTHES. There, `game.frozen` is true, so `step()` never runs, `cam.update()` never applies the wardrobe's `cam.override`, and the game camera stays on the street. The list shows on the right, with no Kai on the left.
- **How to see it:** clear Area 1, then pick AUNTIE LAN'S STALL, then CLOTHES, then move down a row.
- **Screens:** `v2/wardrobe1.png`, `v2/wardrobe4.png`.
- **Fix:** in `frame()` (`main.js:736`), when `menus.screen === 'wardrobe'`, also run `cam.apply(dt)` and `game.player.c.update(dt)`, as the title branch already does. The title's own CLOTHES row goes through `cam.apply` and should already work. Re-check both.
- **Size:** small.

### 2. The browser tab says "KAI — stunt test (working title)" (twist leak, live online too)
- **What:** `index.html:6`. It shows the banned word STUNT from the first second and reads as unfinished. `make-upload.sh` doesn't rewrite it: kai.nesirmuradov.com serves the same title today.
- **Fix:** `<title>KAI: MIDNIGHT FIST</title>`.
- **Size:** small.

### 3. The loading screen shows developer text before every area
- **What:** while an area builds (after PLAY CAMPAIGN, NEXT, area select), `hud.js:436-440` draws "WORKING TITLE · LOOK AND FEEL TEST", "LOADING MOCAP 28/29" and "MOCAP CLIPS: 29" (`main.js:428`). "STUNT TEST" is already swapped to MIDNIGHT FIST, so that part is fine.
- **Screens:** `v2/loading600.png`, `v2/chase-from-clear.png`.
- **Fix:**
  - Drop the "WORKING TITLE" line and the clip count.
  - Change "LOADING MOCAP" to plain "LOADING".
  - A combat tip in their place would be a bonus.
- **Size:** small.

### 4. Boss banners are drawn on top of the objective line and speech bubbles
- **What:** when a named fight starts, the banner draws in the same row as the objective strip and over any bubble there. The strip tucks away for pop-ups, toasts and radio, but not for banners (`hud.js:314`, `busy`). Examples:
  - "THE LION: TWO MEN, ONE BAD TEMPER" on top of "BEAT THE LION".
  - "HOOK: THE CRANE IS HIS" on top of a thug's bubble.
- **Where:** Area 1 market, E 24 N 20 (the Lion); Area 3 hotel roof, E -20 N 20 H 7 (Hook); the same goes for every `hud.banner`.
- **Screens:** `a1/b06-lion.png`, `a3/05-hotel.png`.
- **Fix:** add the banner to `busy`, and keep bubbles out of the banner's row while one shows.
- **Size:** small.

### 5. Speech bubbles cover the objective line, so a side job's request is cut off
- **What:** a bubble over a speaker near the top of the screen sits under the objective strip. For Auntie Fong, "MY CAT IS ON THE TEA / SHOP ROOF! BRING HER?" shows only half of its first line. Once the job is accepted, its "BRING THE CAT DOWN 59" covers the rest.
- **Where:** Area 1, the giver at E 12.2 N 0.55; stand at E 12.2 N -0.7 and press Q.
- **Screens:** `job/02-q.png`, `job/03-q2.png`.
- **Fix:** tuck the objective while a bubble overlaps its row, or clamp bubbles to start below the strip (y 72 in HUD pixels).
- **Size:** small.

### 6. "GO!" at the start of every area reads as "60!"
- **What:** at pop-up size the pixel font's G looks like a 6 and the O like a zero. The cover line for "ACTION!" (`strings.js:51`) is the first thing on screen in every area. The title banner's G at its smaller size reads fine.
- **Screen:** `go-zoom.png` (from `intro/i1.png`).
- **Fix:** the cheapest fix is a different cover word, for example `'ACTION!': 'FIGHT!'`, which the word test also accepts. Leave the font alone a day before the jam closes.
- **Size:** small.

### 7. Nothing tells the player how to talk to a "!" giver
- **What:** jobs start with Q or I next to the giver: once to ask, once to accept. The giver only calls "PSST! KID!". The CONTROLS screen (`menus.js:22`) has no Q/I row at all, so prop throwing isn't listed either. A first-time player walks up, punches them and gives up.
- **Screen:** `sheet-menus.png` (the controls panel).
- **Fix:** add "TALK / USE / THROW: Q OR I" to CONTROLS, and make the giver's call "PSST! KID! (Q)" or show "Q TALK" under the "!" within 1.5 m.
- **Size:** small.

### 8. R reloads the page and wipes the area's progress at once
- **What:** in the areas, R calls `resetWorld()`, which does `location.reload()` (`main.js:347`, `main.js:567`). There's no confirm. It is listed in CONTROLS as RESTART AREA, so it's on purpose, but R sits between E (guard) and T, next to F (punch). In the test, pressing R after the plaza pair reloaded the page mid-script.
- **Fix:** in the areas, make R open the pause menu on RESTART CHECKPOINT, or ask "PRESS R AGAIN TO RESTART" for 2 s.
- **Size:** small.

### 9. The clear card's last row sits on the panel's border
- **What:** on the clear card, "AREA SELECT" is drawn across the panel's bottom gold line.
- **Screen:** `a1/b19-clear2.png`.
- **Fix:** make the panel one row taller in `drawClear` (`menus.js:599`).
- **Size:** small.

### 10. "SEALS 0/2" on the HUD and "SEALS 0/8" on the clear card don't match
- **What:** the HUD counts seals against the next move's unlock (`hud.js:251`, `sealGoal`). The clear card and area select show seals per area (0/8). A new player reads "0/2" as "this area has 2 seals".
- **Fix:** label it "NEXT MOVE 0/2", or show the area's "SEALS 0/8" and leave the move goal to the pause menu's MOVES.
- **Size:** small.

### 11. The goal arrow is drawn over the radio text
- **What:** when the goal is below the screen, the edge arrow and its distance ("16M", "14M") sit on top of Mei's radio box. For example, "SHU16MR IS UP" and "14MSHUTTERS UP".
- **Where:** Area 2 after the fuse box (E 17 N 33) and on entering the warehouse (E 4.8 N 23).
- **Screens:** `sheet-a2a.png` (08-fuse, 09-hall).
- **Fix:** clamp the arrow's y above `radioTop`, as the take badge already does.
- **Size:** small.

### 12. Area 2: after freeing Wing, there's no arrow or marker down from the rafters
- **What:** after the cage lock (E -20.5 N 29 H 5.6), "LADDER DOWN!" shows and Mei says the fighters are "ON THE FLOOR". But the area's goal is `null`, so there's no arrow and no gold marker. The trio waits until Kai comes down, so a player who misses the pop-up just stands there with a boss bar showing.
- **Screen:** `a2/12-cage.png` (`goal: null` in `a2/log.json`).
- **Fix:** while Kai is above H 3 and the fight hasn't started, point the goal at the L1 ladder top.
- **Size:** small.

### 13. Area 1: the radio says the sentries are "NORTH-EAST", but they're west
- **What:** after the Lion, Mei says "THREE SENTRIES IN THE YARD, NORTH-EAST." (`area-runtime.js`, `lionDown`). From the north shutter (E 24.5 N 28.5) they stand at E -6 to 4, N 33, and the HUD arrow points left at the same moment.
- **Screen:** `a1/b08-shutter.png`.
- **Fix:** "THREE SENTRIES IN THE YARD, WEST OF THE SHUTTER."
- **Size:** small.

### 14. Two radio lines in a row say nearly the same thing
- **What:** at most mission ends, both the mission's `radioOnDone` and the runtime's own radio play. For example:
  - "GATES ARE UP. THE YARD IS THROUGH..." and then "GATES ARE UP. THREE SENTRIES..."
  - "RELAY IS ON THE ROOFS..." and "THE RELAY ON THE ROOFS IS LIVE..."
  - "HERE COMES THE BIG ONE..." and "HERE COMES THE IRON VEST..."
  - In Area 2: "SHUTTER IS UP. WING IS CAGED..." and "SHUTTERS UP. UNCLE WING IS LOCKED..."

  Mei sounds repetitive, and the objective stays tucked twice as long.
- **Fix:** keep one line per moment.
- **Size:** small.

### 15. The boss bar sits in the middle of the fight
- **What:** it is drawn at about 70% of screen height, right under Kai. It covers fighters standing just south of him.
- **Screens:** `a2/13-boss.png`, `a3/07-hook2.png`, `a2/04-chef2.png`.
- **Fix:** move it to the bottom strip, above the radio box, or make it thinner.
- **Size:** small.

### 16. The ending's wide shot shows the bare outside of the map; credits are hard to read
- **What:** during the credits fly-round (30 m back, pitch 55°), the edges show flat grey untextured planes and big grey triangles. The credit lines have no backing, so they sit on busy roofs.
- **Screens:** `end/e6.png`, `end/sheet.png`.
- **Fix:** bring the fly-round in (dist about 22 m) or thicken the fog for the ending, and put a soft dark band behind the credits.
- **Size:** small to medium.

### 17. Extra thugs fight Kai between missions but don't count, with no hint why
- **What:** each area has 25 to 30 extras (`extras.js`). A new player can beat five men and still see "BEAT THE MARKET TRIO 0/3".
- **Fix:** put the goal marker's small gold cone over the mission thugs, or say "THE TRIO IS IN THE MARKET" the first time an extra goes down while a counter shows.
- **Size:** small to medium.

### 18. During a side job, the arrow still points at the main mission
- **What:** after accepting "BRING THE CAT DOWN" (60 s timer), the arrow and marker still point at the plaza, 39 m away. Nothing shows where the cat is.
- **Screen:** `job/03-q2.png`.
- **Fix:** while a job runs, set the guide goal to the job's target.
- **Size:** small to medium.

### 19. Small menu wording
- **Shop and wardrobe footers:** they say "Q LEAVE" / "Q BACK" (`menus.js:458`, `menus.js:542`), while every other menu says ESC. Make it "ESC LEAVE" and keep Q working.
- **The MOVES list:** it ends with "GOLD OUTFIT 24 SEALS", which is clothes, not a move.
- **Size:** small.

### 20. Map edges (already on the user's list, so briefly)
- Area 1's west strip by the start (`a1-start.png`).
- Around Area 3, seen from the ending's wide shot (item 16).

---

## How each part felt
- **Area 1:** the best-looking area. The goals are clear, apart from the doubled radio lines and the wrong "north-east". The Lion's banner clash is the first rough edge most players will see.
- **Car chase:** reads fine as a run toward the camera (as planned). Standing still gets you hit. Only the first 16 s were seen.
- **Area 2:** the kitchen and warehouse read well. The gaps are the missing way down from the rafters (item 12) and the arrow over the radio (item 11).
- **Train:** a clear objective ("REACH THE ENGINE CAR 1/6"). The backdrop is plain dark blocks, which is fine for a jam. Only the first 16 s were seen.
- **Area 3:** the strongest look. Hook's cues are clear (`a3/06-hook.png`). The boss bar and banners crowd the tight roof fights. Not played past Hook.
- **Ending:** the reveal, credits and MAIN MENU work (`v2/after-credits.png`). The wide shot needs its edges hidden.
