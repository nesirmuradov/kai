# 14 — Slide down washing lines and cables (idea 15)

**Size:** medium (small once plan 13's catch code exists). **Depends on:** plan 13.

## What it is
A sloping line between two high points. Kai catches it and slides down, fast.

## How it plays
- **Catch:** automatic, in the air, hands within 0.6 m of a tagged line. From a roof edge: jump at the line.
- **The slide:** starts at 5 m/s, speeds up by 3 m/s each second, top speed 9 m/s. A 25 m line takes about 3.5 s.
- **Space:** let go, keeping the speed, plus 3 m/s up.
- **Slide key:** drop straight down.
- **At the end** he lets go by himself and lands running (or rolls, if he's 2 m or more above the floor).
- **Zip kick:** arriving at an enemy at 6 m/s or more hits him with both feet: 2 damage, knockdown, 3 m knockback. Kai drops off the line there.
- Washing on the line flies off as he passes (it's a breakable, plan 03).

## Building a line
- From a high end to a low end, with a drop of at least 15% of the length, and no more than 45%.
- Lines only go down. He can't slide up, and can't catch a line within 2 m of its low end.
- Length 8 to 30 m.

## Where
- **Area 1:** from a market roof down into the market court; from the roof loop down to the yard as a fast way back after the relay. Not from the tea-shop roof to the market: the 8.4 m corner building stands in between.
- **Area 2:** the crane mast down to the pier; rafters to the warehouse floor into the boss court's edge, never into its middle.
- **Area 3:** cinema sign walk down to the terrace; hotel roof to the low tenements, which turns the dead west side into the fast way round.

## Rules and edge cases
- **Tagged only** (`zip`).
- **A line is a one-way shortcut, so the skip check matters most here:** the low end must be somewhere Kai could already be at that point in the missions, or behind a gate that is already open by the time the high end can be reached. Write this check down for each line.
- A line may pass over a locked area only if letting go there lands him somewhere he can't leave except by an exit he already has.
- Camera: the line may run in any direction, but nothing tall may stand between it and the camera along its length. A line running straight south toward the camera is not allowed for more than 8 m.
- Kai drops a held prop when he catches a line.
- A thrown bottle knocks him off.
- If something solid is in the way, he lets go 0.5 m before it. Lines must be built with no solid in the way.
- Lines over water or fall zones are fine. Letting go early is the player's choice.
- Thugs don't use lines. The zip kick doesn't work on bosses' super-armour: they take 2 and Kai bounces off.
- A line can't end on a plank or a moving platform.

## Engine work
- `builder.js`: `W.zip(x0, y0, z0, x1, y1, z1)`, drawn as a thin cable with a sag.
- `player.js`: a `zip` state.
- `audio.js`: a rising buzz with speed.

## Animations
- Slot `zip`. Search words to confirm: "zipline", "hanging idle". Careful: "Hanging" goes to `hang`, which is in fact the right fallback.
- Fallback in code: the `hang` clip with the legs swung back by the speed.

## Done when
- A 25 m line is ridden end to end; the timing is within 0.3 s of 3.5 s.
- Let go, drop, end-of-line landing and the zip kick each work in the lab.
- Each placed line has its skip check written and passed.

## As built (12 Dec 2026, build step 11)
- **Code:** `builder.js` `W.zip(x0, y0, z0, x1, y1, z1)` (high end first; a thin cable with a 0.2 m sag, baked; warns if a line breaks the building rules). `swing.js` hangs the washing (runtime breakables with their own shape, not counted in the wreckage) and does the catch test. `player.js` has the `zip` state, caught after poles and ropes: hands within 0.6 m, not within 2 m of the low end, the same line not again for 0.4 s. Space lets go with the speed plus 3 m/s up; the slide key drops straight down; at the end he lets go by himself; something solid 0.5 m ahead makes him let go. The zip kick: at 6 m/s or more his feet hit a thug for 2, a knockdown and about 3 m of slide, and he drops off there; armour or a boss takes 2 and he bounces back. Thugs count him as busy. Fall zones wait while he is on a line or a rope (the plan: lines over fall zones are fine; the fall counts once he lets go).
- **Numbers (rule 7):** the plan's speeds (start 5, plus 3 each second, top 9) made a 25 m line take about 3.1 s, not 3.5. Now plus 2 each second, top 8: the lab's 25.7 m line takes 3.48 s. The zip kick's knock-back is 14 m/s (8 slid only 1.6 m).
- **Stand-in animation:** the `hang` clip, legs swung back by speed (up to 0.45 rad), hands kept on the line. A `zip` slot and name rule (`zipline`, `zip line`) sit above `hang`.
- **Lab** (south, N -70..-52): a 25.7 m line from an 8 m tower (ladder, checkpoint C7 "ZIP") east down to a post, with four pieces of washing.
- **Placed lines, each with its skip check (the low end is already reachable whenever the high end is):**
  - Area 1, `yardZip`: from the relay roof (R7, 10.4) east down into the yard by the containers, 24.6 m, 42%. It starts at N 43.6, clear of the old route's step off the roof at N 42 (first placed at N 42.4, it caught Kai there). The yard is crossed before the roof loop is reached, so the low end is already open: a fast way back after the relay.
  - Area 1, `marketZip`: from the east roofs (M16, 5) north-west down into the market court, 12 m, 40%. The court is open from the market alley anyway. (Checked against the Lion's camera watch: no problem.)
  - Area 2, `mastZip`: from the crane mast's top (7.65, up ladder L2) west down to the pier, 17.5 m, 42%. The mast stands on the pier. Its low post hid Kai in Area 2's camera survey when he stood just north of it, so it is a cutaway group now (hidden while he is there). Ending the line further south, by the lamp post, was tried: riding 3 m up so near the warehouse wall, the warehouse roof hid him from the camera.
  - Area 3, `hotelZip`: from the hotel roof's south edge east-south-east down to the low tenements (3), 12.7 m, 31%, over the gap. The tenements are the start of the area.
- **Not placed:** cinema sign walk down to the terrace (both are at 12 m, so there is no drop, and the cinema board stands south of the walk); the warehouse rafters down to the floor (the line would cross the crane's path and the plan 13 chains). Area 2 has the mast line.
- **Checked (headless, silent):** `tools/checks/f14` 25 pass: the 25 m line end to end in 3.48 s, the end landing running, the four pieces of washing, the speeds, Space keeping the speed plus 3 up, the slide-key drop, no catch within 2 m of the low end, a hit knocking him off, a held prop dropped, the zip kick (2, knockdown, about 3 m, he drops off), the bounce off armour, the stop 0.5 m before something solid, the lab line's rules; for each placed line its rules and clearance, a ride from its high end to its low end landing where the skip check says, and the camera seeing Kai on every frame; the clip-name rule.
