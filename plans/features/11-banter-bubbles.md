# 11 — Banter in speech bubbles (idea 39)

**Size:** small. **Depends on:** plan 01 (it owns the words).

## What it is
Short lines pop over heads: thugs talk big, panic and complain; Kai answers.

## How it works
- A small pixel bubble with a tail, above the speaker's head, for 1.6 s. It follows him.
- At most 24 letters, capitals, the game's own pixel font.
- **Only one bubble on screen at a time.** At least 4 s between bubbles. No bubbles in boss warnings or the last 0.5 s before a thug swings.
- The game never pauses for a bubble.

## When they speak
- **Spotting Kai:** "THAT'S HIM!", "GET THE KID!", "YOU PICKED THE WRONG STREET"
- **Friend knocked out:** "HE GOT BIG LO!", "UH OH."
- **Last one left:** "I JUST WORK HERE!", "NICE WEATHER, EH?", "TRUCE?"
- **Knocked down:** "MY BACK…", "NOT THE FACE!", "I QUIT."
- **Blocked or parried:** "HOW?!", "LUCKY."
- **Kai, after a fight:** "WHO'S NEXT?", "SORRY ABOUT THE STALL.", "UNCLE WING, HOLD ON."
- **Kai, on a prop:** "BORROWING THIS.", "FRESH FISH!"
- **Enemy kinds (plan 09):** batter "BATTER UP!", chef "OUT OF MY KITCHEN!", thrower "HEADS UP!"
- **Job givers (plan 27):** "PSST! KID!"
Write at least 60 lines in total so repeats are rare. No line is used twice in a row.

## The twist layer
- **Before the ending:** a few lines have a second meaning, used rarely (about 1 in 15): "THAT WASN'T THE PLAN!", "WATCH THE NOSE!", "AGAIN? REALLY?", "DID THAT LOOK REAL?"
- **In film mode:** the open set joins in: "IS THE MAT THERE?", "I'M NOT PAID ENOUGH", "LUNCH AFTER THIS?", "SORRY, WAS THAT TOO HARD?"
- All lines live in the strings file from plan 01 and pass its word test. The second-meaning lines are checked by hand to hold no banned word.

## Rules and edge cases
- A speaker who is knocked out mid-line loses the bubble at once.
- Bubbles don't draw over the HUD corners, the objective line or the boss bar. Near a screen edge the bubble slides inward.
- Off-screen speakers don't get a bubble.
- A setting turns banter off.
- In slow motion the bubble timer runs on real time, so it doesn't hang.

## Engine work
- `hud.js`: draw a bubble from a world position.
- `src/game/banter.js` (new): the rules above and the line picker.
- `thug.js`, `player.js`, runtimes: send events (spotted, friend down, last one, knocked down, parried).

## Done when
- Each event shows a line in the lab.
- Two events in the same second give one bubble.
- With film mode off, no line contains a banned word (automatic test).

## As built (13 Dec 2026, build step 23)
- **`src/game/banter.js`**: 66 lines (spotting Kai, a friend down, the last one left, knocked down, blocked or parried, Kai after a fight, Kai on a prop, the batter, chef and thrower's own, the job givers' "PSST! KID!" for plan 27), the rare second-meaning set (about 1 in 15 before the ending) and the open set (a quarter of the thugs' lines in film mode). All under 24 letters; all pass step 0's word test.
- **Rules:** one bubble at a time, 1.6 s, at least 4 s between bubbles; no line twice in a row; never during a boss warning (Leung's square, an area's warning) or while a thug winds up or is in the last 0.5 s before his punch lands; never for a speaker off screen; a knockout ends his line at once; the timer runs on real time (slow motion doesn't stretch it); OPTIONS: BANTER ON/OFF.
- **Events:** a thug's first patrol-to-approach (or the end of his entrance: plan 10), a K.O. (a friend down, the last one left, or Kai 1.2 s after the fight), a knockdown, a Suit's block, a parry, a prop picked up.
- **The bubble:** the game's pixel font on a cream box with a tail pointing at the speaker's head; kept off the HUD corners, the objective line and the boss bar.
- **Checked (headless, silent):** `tools/checks/f11` 10 pass: every event shows a line; two events in one second give one bubble; 60+ lines, none too long or banned; no repeats in a row; a knockout ends a line; off screen nothing; quiet before a swing; BANTER OFF; real time in slow motion; the rare set before the ending and the open set in film mode.
