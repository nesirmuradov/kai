# 04 — Stronger hits (idea 59)

**Size:** small. **Depends on:** nothing. **Works with:** plans 03, 05.

## What it is
Every hit should feel heavy. This is feel only: no rule of the fight changes.

## What gets added
- **Hit flash:** the struck enemy turns white for 1 frame (2 for heavy hits).
- **Shake, by strength:** punch 0.05, kick 0.10, prop or wall-run kick 0.16, finisher 0.22. Today's shake scale is kept as the top end.
- **Lens punch:** on heavy hits the lens narrows from 48° to 46° for 80 ms, then eases back.
- **Tape jolt:** on heavy hits the VCR tracking jumps for 120 ms. This is the game's own trick, since the VHS pass already exists.
- **Dust:** a puff at the enemy's feet on every hit, and a dust trail while a knocked-back enemy slides.
- **Impact words:** on heavy hits only, a pixel word pops at the hit point for 0.35 s: "BAM!", "WHAK!", "KRAK!", "THUD!". At most one every 0.25 s.
- **Sound:** each hit is two layers, a low thump plus a sharp crack. Heavy hits add a short ring-out tail.
- **Knockback read:** knocked-back enemies travel 20% further, with the same end point rules as today (they still stop at edges unless there's a ring-out).
- **Kai's own hits taken:** red edge flash for 0.2 s and a 0.08 shake.

## Rules and edge cases
- Hit-stop stays as it is (65 ms and 110 ms). The flash and the shake happen inside it.
- Shake never moves the camera so far that Kai leaves the screen: cap at 0.25.
- All of it can be scaled by one setting, "IMPACT: FULL / LOW / OFF", for players who get motion sick. Low halves shake and turns off the tape jolt and lens punch.
- No effect may hide a boss's warning flash. Impact words never draw over the boss bar or the objective line.
- In slow motion (plan 05) shake is halved.

## Engine work
- `ps1/material.js`: a per-enemy flash value.
- `camera.js`: lens punch and the shake table.
- `ps1/pipeline.js`: a tracking-jolt value the game can bump.
- `hud.js` and `font.js`: impact words in world position.
- `fx.js`, `audio.js`: dust trail and layered hit sounds.
- `main.js`: the impact setting, saved.

## Twist check
The impact words are comic-book words, not film words. Allowed.

## Done when
- A punch, a kick, a prop hit and a finisher each look and sound clearly different in a side-by-side clip.
- With "IMPACT: OFF" nothing shakes or flashes.
- Frame rate holds at 60 with 3 enemies hit in the same second.

## As built (13 Dec 2026, build step 22)
- **One place for a hit's feel** (`impact()` in `main.js`, from `strikeAt`): the shake by strength (punch 0.05, kick 0.10, a prop or the wall-run kick 0.16, the finisher 0.22; capped at 0.25; halved in slow motion); the enemy white for 1 frame (2 for heavy hits and the finisher); a dust puff at his feet; and on heavy hits the lens punch (48 to 46 degrees for 80 ms, then easing back), the tape jolt (the VCR tracking jumps for 120 ms: `uJolt` in the output shader) and a comic word at the hit point for 0.35 s ("BAM!", "WHAK!", "KRAK!", "THUD!"; at most one every 0.25 s; kept between the objective line and the boss bar).
- **Sound:** a punch (thump and crack), a kick (plus a ring-out tail), a prop (a wooden crack) and the finisher (a deeper thump, a crack and a long tail) each sound different.
- **Knockback** with the default numbers travels 20% further (3.2 to 3.84 m/s, 6.0 to 7.2); the edge and ring-out rules are unchanged. A dust trail follows a knocked-back enemy while he slides.
- **Kai's hits taken:** a red edge for 0.2 s and a 0.08 shake (was 0.18).
- **IMPACT: FULL / LOW / OFF** in the options (saved): LOW halves the shake and drops the lens punch and the tape jolt; OFF has no shake, flash or words. On LOW or OFF plan 24's lightning is a soft glow.
- **Checked (headless, silent):** `tools/checks/f04` 12 pass: the four kinds' shakes and sounds, the 1- and 2-frame flashes, the heavy-only lens, jolt and word, knockback 20% further, one word per 0.25 s, the lens and jolt ending, LOW, OFF (Kai's hits too), the red edge and 0.08 shake, the halved shake in slow motion, 60 fps with 3 enemies hit in a second, and the soft lightning on LOW.
