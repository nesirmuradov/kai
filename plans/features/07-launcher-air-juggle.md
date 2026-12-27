# 07 — Rising kick and air hits (idea 9)

**Size:** medium. **Depends on:** plan 08 (it's the first move unlocked by seals).

## What it is
A kick that pops an enemy into the air, and hits to keep him there for a moment.

## How it plays
- **Rising kick:** punch, punch, then kick (J, J, K). After two punches have landed in a chain, the kick becomes the rising kick. A kick at any other time is the normal kick.
- **The enemy** rises about 2.2 m and is helpless for about 1.0 s.
- **Follow up:** jump (allowed for 0.3 s after the rising kick, cutting its recovery). In the air, punch (J) the launched enemy.
  - Up to 3 air punches: 1 damage each. Each hit holds Kai and the enemy in the air a little longer (both get a small 2 m/s lift).
  - The third air punch is a spike: the enemy is driven into the ground, bounces once and takes 2. Enemies standing within 1.5 m of the landing are knocked down.
  - **K in the air stays today's drop kick.** On a launched enemy it ends the juggle at once for 2 damage, and Kai lands on his back as he does now. It's the quick, risky ender. Air punches are new: today J does nothing in the air (confirm before building).
- **Total:** 1 (rising kick) + 3 + 2 = 6 damage at most on one enemy.

## Who can be launched
- Red Fist, Suit, thrower, batter, acrobat: yes.
- Iron Vest Bruiser, grabber, wok chef (from the front), mini-bosses and bosses: no. They take the rising kick as a heavy hit and stagger.

## Rules and edge cases
- One launch per enemy until he has stood up again. This stops endless juggles.
- A Suit can't block the rising kick (kicks are never blocked).
- If the enemy is launched under a low ceiling (less than 3 m of room), he rises only as far as the ceiling.
- A launched enemy who drifts over a ring-out edge or water is rung out as normal.
- Kai landing from the air hits uses the normal landing. Over a fall zone, he falls.
- While one enemy is in the air, the others keep to today's "one swings at a time" rule. The enemy with the turn may still swing at Kai when he lands.
- Air punches use the punch hit-stop; the spike uses the kick's. Slow motion (plan 05) can trigger on the spike.
- Before the move is unlocked, J, J, K gives the normal kick.

## Engine work
- `moves.js`: the rising kick and three air hits, with the chain position test.
- `player.js`: jump-cancel window; small lift on air hits.
- `thug.js`: a `launched` state with its own up-and-down path, the bounce, and the "one launch" flag.

## Animations
- Slot `riseKick`. Rule `/rising\s*kick|flip\s*kick|upward\s*kick/i` at the top. Careful: "Uppercut" already goes to `hitHeavy`, so don't use an uppercut clip name. Mixamo search words to confirm: "flip kick", "high kick".
- Slot `launched` for the enemy. Fallback: the `hitHeavy` pose tilted back while rising, the `knockdown` clip from the bounce.
- Air punches reuse the two punch clips.
- Fallback for the rising kick: the existing kick clip played 1.3x with a 0.4 m hop.

## Done when
- J, J, K launches a Red Fist; J, K does not.
- Three air hits and the spike land; a fourth air hit is impossible.
- A Bruiser staggers and stays on the ground.
- A launched enemy over the lab's water is rung out once.

## As built (13 Dec 2026, build step 17)
- **Rising kick** (unlocked at 2 seals, plan 08): punch, punch, then K, with both punches landed (blocked ones don't count): the kick becomes the rising kick, 1 damage. J, J, J stays the normal finisher, and before the move is unlocked J, J, K is the normal kick. Stand-in animation: the kick clip at 1.3x with a 0.4 m hop (a real "rising kick" / "flip kick" clip would be picked up by name and used without the hop).
- **The launch:** he rises 2.2 m (to a low ceiling at most) and is in the air about 1.0 s, drifting 0.8 m/s away from Kai, tilted back (the stand-in pose), then lands knocked down. One launch per enemy until he has stood up again. Drifting over the water or a ring-out edge, he is rung out as normal.
- **Who:** a Red Fist, Suit, thrower, batter, acrobat, and a wok chef caught from behind. Not the Iron Vest, the grabber, a wok chef from the front, mini-bosses or bosses: they take it as a heavy hit and flinch (the Iron Vest stays on the ground). Every hit turns the chef to face Kai, so "from behind" goes by where the exchange's first hit came from.
- **Follow-up:** jump within 0.3 s of the rising kick landing (it cuts the recovery). In the air, J on a launched thug within 1.7 m is an air punch (1 damage, a 2 m/s lift for both); the third is the spike: he is driven down, bounces once for 2 more, and every thug standing within 1.5 m is knocked down. 1 + 3 + 2 = 6 at most from the rising kick on. A fourth air hit is impossible. Air punches don't use up the air attack: **K in the air stays today's drop kick**, and on a launched thug it ends the juggle at once for 2 (Kai lands on his back as now).
- **Checked against the plan's note:** today J in the air was already the drop kick (the plan thought it did nothing). It still is, except when a launched thug is in reach.
- **Hit-stops:** air punches use the punch's, the spike the kick's. The spike's slow motion waits for plan 05.
- **Checked (headless, silent):** `tools/checks/f07` 18 pass (all in the lab): the launch height and air time, J, K and J, J, J not launching, blocked punches not counting, the move locked on a fresh save, the jump-cancel, three air punches and the spike (damage, bounce, shockwave, no fourth), the hit-stops, the drop kick ender, the four kinds that aren't launched, a Bruiser staying down, the chef from behind, one launch per stand-up, a low ceiling, and the water (rung out, counted once). f08's rerun of the old mission flows with every move unlocked still passes (144) with the rising kick live.
