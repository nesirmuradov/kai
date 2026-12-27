# 13 — Swing on poles and lantern ropes (idea 14)

**Size:** medium. **Depends on:** shared rules, plan 02 for chains.

## What it is
Kai catches a bar or a hanging rope in the air, swings and lets go to fly further than a jump.

## Poles (rigid bars)
- **Catch:** automatic. In the air, with hands within 0.5 m of a tagged pole and moving toward it at any speed above 1 m/s. The bar sits 2.2 to 2.6 m above the floor he jumps from, or lower if he drops onto it.
- **Swing:** he swings under the bar, forward and back, about 60° each way. One full swing takes 0.9 s.
- **Let go:** Space. At the front of the swing he leaves at 6.5 m/s forward and 6.0 m/s up. That clears a gap of about 4 m to a floor at the same height (measure in the lab). Let go at the wrong moment and he gets less.
- **Slide key:** drop straight down.
- After 3 full swings without letting go, he drops by himself.
- The swing direction is the direction he arrived from. He can't turn on the bar.

## Ropes (lantern strings, cables, hanging chains)
- A rope hangs from a point 4 to 6 m up. Catch it the same way, anywhere on its lower 2 m.
- The rope swings like a pendulum through about 45° each way and carries Kai 5 to 7 m, depending on its length.
- Space lets go with the speed of the swing at that moment, plus 2 m/s up.
- A rope keeps swinging gently after he leaves, so he can't catch it again for 1.5 s.

## Chains
Pole to pole, pole to wall run, rope to awning: all allowed. A second pole can be caught straight from the first.

## Where
- **Area 1:** three flagpoles across the east street between upper floors (a high road over the dead part of the street); lantern ropes over the market.
- **Area 2:** hanging hooks and chains in the warehouse rafters; mooring ropes at the pier.
- **Area 3:** scaffold bars across the alleys; lantern ropes between the hotel and the cedar tank; two bars along the high bridge so it's a swing line, not a walk.
- First pole: low, over a gap of 2 m with a mattress below, with a coin trail in an arc.

## Rules and edge cases
- **Tagged only** (`pole`, `rope`). Ordinary bars and railings do nothing.
- **Bar direction and the camera:** the bar runs across Kai's path. Paths that go east–west or north are fine. Don't build a swing that carries him south toward the camera behind anything tall.
- Kai drops a held prop when he catches a pole or rope (plan 06).
- A hit from a thrown bottle knocks him off.
- If the far side has no floor within reach, that's a design error, not a challenge: every swing must have a landing that a good release reaches and a soft or safe spot for a bad one, except inside marked daredevil spots (plan 15).
- Ropes don't collide with anything. They're drawn as 6 short segments.
- Thugs don't use them. A swinging Kai who hits a thug with his feet at 5 m/s or more knocks him down (1 damage).
- Each pole and rope goes through the skip check as a 4 m and a 7 m reach.

## Engine work
- `builder.js`: `W.pole(x0, y, z0, x1, z1)` and `W.rope(x, yTop, z, length)`.
- `player.js`: a `swing` state for both, sharing the catch test with the ledge grab code.
- `fx.js`: none. `audio.js`: a creak and a whoosh.

## Animations
- Slot `swingBar`. Rule `/bar\s*swing|monkey\s*bar|gymnast/i` at the top. Careful: any name with "swing" goes to `weaponSwing` and "Hanging" goes to `hang` today, so this rule must sit above both. Search words to confirm: "swinging", "hanging swing".
- Fallback in code: the `hang` clip, with the whole body turned around the hands by the swing angle. Build this first.

## Done when
- A 4 m gap is cleared from a pole and a 6 m gap from a rope in the lab; a bad release falls short.
- Catch, three swings, auto-drop, slide-key drop and a hit during the swing all end in the right state.
- A pole next to a ledge doesn't break the ledge grab.

## As built (12 Dec 2026, build step 10)
- **Code:** `builder.js` `W.pole(x0, y, z0, x1, z1)` (a thin bar with brackets, no collider) and `W.rope(x, yTop, z, length)` (an anchor; the rope is drawn in play). `src/game/swing.js` draws each rope as 6 segments with a lantern (or a hook for chains), keeps it swinging after Kai lets go, and does the catch test. `player.js` has the `swing` state: caught after the ledge grab test and before the wall run; poles swing about 60 degrees each way in 0.9 s, ropes are a pendulum through 45 degrees in the plane he came in; Space lets go, the slide key drops straight down, 3 full swings and he drops by himself; leaving the swing any way (let go, drop, hit, respawn) goes through one place that frees the rope and resets the pose. Thugs and Leung count him as busy while he swings. A swing kick hits a boss for 1 but never knocks him down.
- **Numbers tuned in the lab (rule 7):** the plan's let-go speeds (6.5 forward, 6.0 up) cleared about 6 m, not 4. Now 5.2 forward and 5.0 up at the front of the swing (1.5 / 2.0 at the back, in between by how far forward he is): a let-go past about 45 degrees clears the 4 m gap by 0.4 to 1.1 m; under about 30 degrees he falls short. The rope's pull is set so a let-go between about 20 and 44 degrees clears the 6 m gap (by up to 0.9 m) and an early one falls short. For a few frames after a let-go (0.45 s) the air keys don't pull him back to running speed, so the swing's speed carries him.
- **Stand-in animation:** the `hang` clip, turned about the hands by the swing angle (the hand point is the hang clip's own hand height, 2.26 m). A `swingBar` clip slot and name rule (`bar swing`, `monkey bar`, `gymnast`, `hanging swing`, `swinging`) sit at the top of the rules; "Hanging Idle" still goes to `hang` and "Bat Swing" to `weaponSwing`.
- **Lab** (south, over a pit, with a ladder out): a pole over a 4 m gap, a rope over a 6 m gap, a rope over flat floor (the swing kick), a pole beside a ledge, and two poles over 8 m (pole to pole). Checkpoint C6 "SWINGS".
- **Placed in the areas:**
  - Area 1: the first pole, low (3.4 m) over a 2 m gap between two crate stacks on the street's south side, a mattress below, coins in an arc; three flagpoles as a high road over the empty east street, from the top of X18 (a new ladder on its south face) to a new balcony on the arcade roof's west side, with coins.
  - Area 2: three chains with hooks hanging from the warehouse roof in the strip between the twin suits' court and the crane's path (first placed over the floor inside the court, and too near Wing's cage door; moved); a mooring rope on a small gantry off the pier's east end, a moored boat 4 m out, and a float in the gap a step below the deck (a bad let-go lands on it).
  - Area 3: two bars over the high west bridge (W5) at 14.4 m: bar to bar onto the central block, the bridge below as the safe spot.
- **Not placed:** the lantern ropes over the market (tried in the market alley: the alley is where the camera stands while Kai fights in the Lion's court, and plan 23's camera watch caught the ropes hiding him; anywhere south of the court has the same problem). Area 3's scaffold bars across alleys and the lantern ropes between the hotel and the cedar tank (the hotel roof is Hook's court now, and the rule is no poles or ropes in boss courts). Area 2's "hooks in the rafters" are the three chains.
- **Skip check** (in `tools/checks/f13`): for each pole (4 m reach) and rope (7 m reach), the surfaces it brings into reach that a ledge grab from its floor couldn't: each must be on the area's list of places Kai can already reach, and no locked gate may be in reach. It found two problems (market ropes that could reach a 6 m roof, and a chain within reach of Wing's cage door), both fixed by moving them.
- **Checked (headless, silent):** `tools/checks/f13` 41 pass: in the lab, the pole caught by itself with the hands on the bar, the swing going the way he came (holding back doesn't turn him), a front let-go clearing 4 m and an early one falling short, 3 full swings then the drop, the slide-key drop straight down, a hit knocking him off; the rope caught on its lower 2 m, a let-go at about 30 degrees clearing 6 m and an early one falling short, the rope swinging on and locked for 1.5 s, about 45 degrees each way, 3 swings then the drop; pole to pole over 8 m; the ledge beside a pole still grabbed, and the pole caught; a held prop dropped on the catch; the swing kick knocking a thug down for 1; the clip-name rule. In the areas: each placement ridden (good let-go lands on the far side, bad one lands somewhere safe), the new ladder, and the skip check in all three. All old sets and every feature set pass.
