# 27 — Small side jobs (idea 42)

**Size:** large (six small jobs). **Depends on:** plans 03, 06, 11, 25. **Needs:** standing people to give the jobs.

## What it is
People in the street ask Kai for a quick favour. Each takes under 90 seconds, uses moves he already has, and pays coins.

## How a job works
- A person stands with a "!" over their head and calls "PSST! KID!" (plan 11) when Kai is within 6 m.
- Q or I next to them: a two-line request in a bubble. Q or I again to accept. Walking away declines.
- The objective line switches to the job, with a timer when there is one. The mission it replaced comes back when the job ends.
- Success: coins and a short thank-you. Failure: "MAYBE LATER." The job can be tried again at once.
- Two jobs per area, six in all. All six done: the pyjamas outfit is half price (plan 26).

## The jobs
**Area 1**
1. **The cat on the roof.** Auntie Fong's cat is on the tea-shop roof. Climb up, pick it up (it's carried like a prop, but Kai can't punch while holding it), and bring it down within 60 s. Being hit makes the cat jump out; it goes back to the roof. 40 coins.
2. **Noodles, hot.** Carry a bowl from the noodle stall on the street to a man on the tea-shop roof within 45 s. Getting hit, sliding or rolling spills it. The way up is the awning bounce. 45 coins.

**Area 2**
3. **Stop, thief!** A pickpocket takes the cook's wallet and runs a set loop through the dining room and kitchen. Catch him with any hit within 40 s. He vaults tables. 40 coins.
4. **Ice for the boat.** Kick five ice crates down the pier ramp onto the sampan as it passes (plan 18). It comes by every 16 s. 50 coins.

**Area 3**
5. **Lanterns up.** Four fallen lanterns must be hung back on four hooks along the tenement roofs. Carry one at a time. No timer, but thugs wander the route. 50 coins.
6. **Ring the three gongs.** Hit three gongs on three roofs within 30 s. The fastest route uses a pole, a zip line and a wall run. 60 coins.

## Rules and edge cases
- **Jobs are never needed.** They don't open gates and aren't on the mission list.
- A job can't start during a fight (an enemy within 8 m), a boss, or another job.
- If a mission fight starts during a job, the job fails quietly and can be retried.
- Carrying: Kai walks and runs at full speed, can jump, climb ladders and grab ledges (the carried thing goes onto his back for the climb). He can't punch, hold a prop or guard.
- Job givers can't be hit, pushed or used as cover. Enemies ignore them. They stand off the main path, on the north side, so they hide nothing.
- A job that needs a place Kai can't reach yet doesn't offer itself until that place is open.
- Jobs done are saved. A done job's giver stays, waves, and says a thank-you line.
- Job 6 needs plans 02, 13 and 14 in place. Until they are, give it 50 s and let it be done on foot.
- The thief is not a thug: he can't hurt Kai, doesn't count for missions and can't be rung out (he stops at edges).

## The people
Six standing figures with an idle pose, built from the same body code with their own looks. No walking townsfolk in this plan.

## Engine work
- `src/game/jobs.js` (new): offer, accept, timer, success, failure.
- `builder.js`: `W.giver(id, x, y, z, { look, yaw })`.
- `props.js`: carried items (cat, bowl, lantern) with the "no punching" rule and the spill rule.
- `thug.js`: a harmless runner on a set loop, for the thief.
- `hud.js`: the job line and timer.

## Twist check
Before the ending these are neighbours. In film mode each giver wears an "EXTRA" badge, and the cat is plainly a toy.

## Done when
- Each job can be accepted, won, failed and retried in the lab.
- A job interrupted by a mission fight ends cleanly and the mission line returns.
- All three areas can be finished without touching a job.

## As built (13 Dec 2026, build step 24)
- **`src/game/jobs.js`**, givers from `W.giver(id, e, h, n, { look })` and spots from `W.jobSpots` in the area's build; seven new looks in `body.js` (Auntie Fong, the noodle man, his customer, the cook, the boatman, the lantern lady, the gong keeper). Givers are still figures with an idle pose, no collider; enemies ignore them and they can't be hit.
- **How a job works:** a spinning "!" over the giver while the job waits (and its place is open); "PSST! KID!" (plan 11) when Kai comes within 6 m; Q or I asks (a two-line request in the bubble), Q or I again accepts, walking away (4 m) declines; the objective line shows the job, its count and its timer, and the mission line returns when it ends. Success: coins, saved as done, the giver says thanks from then on. Failure: "MAYBE LATER.", retry at once. Not with an enemy within 8 m, a boss or another job ("NOT NOW, KID."); a mission fight within 10 m during a job ends it quietly. All six done: "PYJAMAS HALF PRICE" (plan 26 will read the six in the save).
- **Carrying** (the cat, the bowl, a lantern): in his hands, on his back on a ladder or a ledge; no punch, kick, guard or prop (a prop in hand is dropped); a hit drops it (the cat jumps back to the roof, a lantern falls where he stands, the bowl spills and the job fails, as on a slide or a roll).
- **The six:** Area 1: Auntie Fong's cat from the tea-shop roof (60 s, 40 coins); the noodle man's bowl up to his customer on the tea-shop roof (45 s, 45). Area 2: the cook's thief on a loop through the dining room and the kitchen, vaulting the banquet table, caught by any hit (40 s, 40; offered once the kitchen fight is done); the boatman's five ice crates, kicked off the pier's edge onto the sampan while it's at the pier (50; offered once the pier gate is open; a miss sinks and comes back). Area 3: four fallen lanterns for four hooks along the tenement roof (50); three gongs (plan 20's toys) on the tenement, balcony and scaffold roofs in 30 s (60).
- **Not built as the plan wrote it:** the jobs are tried in their own areas rather than the lab; the EXTRA badge after the ending is a plain yellow patch; the cat is a simple block cat in every mode.
- **Found by the checks and fixed:** the scaffold roof's gong first stood on an old Area 3 route to the E10 shaft (moved against the E14-18 block); Q next to the running job's own giver returned early, so the cat couldn't be handed over and a lantern couldn't be hung (the running job's actions now come first, also because a hook stood near the other giver); ice crates sank in the gap between the pier and the sampan (a little leeway onto the boat).
- **Checked (headless, silent):** `tools/checks/f27` 15 pass: the call and the "!"; asking and declining; each job accepted, failed (where it has a timer), retried and won with its coins; carrying stops punches; hits drop the cat (back to the roof) and a lantern; a slide spills the bowl; a job can't start in a fight and a mission fight ends one quietly; a done job's giver says thanks; givers can't be hit; the Area 2 jobs wait for their places to open; the thief vaults the table.
