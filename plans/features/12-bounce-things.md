# 12 — More things to bounce on (idea 21)

**Size:** small. **Depends on:** shared rules (skip check). **Extends:** the awning bounce that exists.

## What it is
Awnings aren't the only trampoline. Umbrellas, mattresses, car roofs and more launch Kai.

## The bouncers
Peak height is above the bouncer's own top. Speeds are starting values.
- **Awning** (exists): 12 m/s, peak 2.9 m.
- **Market umbrella:** 10 m/s, peak 2.0 m. It folds for 1.5 s after a bounce, so no double bounce.
- **Mattress pile:** 7.5 m/s, peak 1.1 m. Its real job: landing on it from any height is always a soft landing, with no roll and no damage.
- **Car roof:** 9 m/s, peak 1.6 m (the roof is 1.4 m up). The alarm goes off and the lights blink for 4 s. Thugs within 12 m who are idle turn and walk to it.
- **Dumpster lid:** 8 m/s, peak 1.3 m. The lid flips open after one bounce. Landing in the open dumpster is soft, and Kai climbs out with a rubbish bag on his shoulder for 2 s.
- **Drum (roof or festival):** 11 m/s, peak 2.4 m, with a boom.
- **Canvas truck top:** 10 m/s. Used in the chase (plan 21).

## How it plays
- Land on one from above and Kai is launched. Holding jump at the moment of contact adds 10%. Holding guard cancels the bounce (he just lands). Not the slide key: in the air that's the ground pound.
- The flip that plays on an awning bounce plays on all of them when the launch is 9 m/s or more.
- A ground pound (plan 08) on a bouncer gives a 25% higher bounce, once.

## Rules and edge cases
- **Every bouncer is a tagged box with its own speed.** Nothing bounces by accident.
- **Skip check (shared rules, section 4):** work out the height each bouncer gives and make sure it doesn't reach a roof or ledge that is meant to need a later unlock. Mattresses give almost no height, so they're safe anywhere and best under long drops.
- Thugs knocked onto a bouncer bounce once, for a laugh, and land knocked down.
- Bouncers are not breakable.
- A bouncer next to a wall-run wall or pole makes a chain: this is wanted, but each chain is run through the skip check as one object.
- Umbrellas south of a path must be under 1.2 m when folded, or be in a cutaway group.
- The car alarm never pulls a boss, a mini-boss or an enemy from a locked mission group.

## Where
- **Area 1:** umbrellas across the market (a roof-level path over the stalls), mattresses under the roof loop's two worst drops, two parked cars against the north kerb of the east street (a car is 1.4 m tall, so never south of the path), a dumpster in the alley.
- **Area 2:** a mattress stack in the warehouse under the rafters, drums on the pier.
- **Area 3:** mattresses on lower roofs under the long jumps, so a miss costs time, not a restart; festival drums on the hotel roof.

## Engine work
- `builder.js`: `bounce` already exists as a tag; add a per-box `bounceSpeed` and a `kind`.
- `player.js`: read the speed; the jump and slide modifiers.
- Small scripts for the umbrella fold, the lid, the alarm.

## Twist check
Mattresses under drops are clue material: after the ending they're plainly crash mats.

## Done when
- Each bouncer launches to its listed height within 0.1 m in the lab.
- A fall from 12 m onto a mattress does no damage.
- The skip check list for every placed bouncer is written down and passes.

## As built (12 Dec 2026, build step 12)
- **Code:** each bouncer is a tagged box with its own `bounceSpeed` and `bounceKind` (the builder passes them to the collider). `builder.js` `W.bouncer(kind, x, y, z)` builds an umbrella, a mattress pile, a parked car, a dumpster or a festival drum. `player.js` `bounce()` reads the speed (an awning keeps 12): holding jump at contact adds 10%, holding guard cancels the bounce, the flip plays from 9 m/s up, and the launch height no longer depends on holding jump after it. A mattress or the inside of a dumpster is always a soft landing. `src/game/bouncers.js` folds the umbrella for 1.5 s (Kai drops through if he lands on it again in time), flips the dumpster lid open after one bounce, runs the car alarm (4 s of honking and blinking lights; idle thugs within 12 m walk over, never a boss or a held-back enemy) and the rubbish bag (2 s on his shoulder once he has climbed out of a dumpster). A thug knocked onto a bouncer bounces once and lands knocked down. Bouncers are not breakable.
- **Numbers (rule 7):** the speeds are the plan's. Measured peaks in the lab: umbrella 1.92 m, mattress 1.06, car 1.55, dumpster 1.21, drum 2.33 (all within 0.1 m of the plan's heights; the frame step costs a few cm). A mattress only throws him back up when he lands on it falling at 10 m/s or more: its own throw lands at about 9, so a lower threshold bounced him for ever. The dumpster stands 1.08 m (the plan didn't say; at 1.28 it was too high to hop out of, and it also keeps it under the 1.2 m camera limit).
- **Lab** (the zip strip, N -58): one of each in a row, and an awning to compare.
- **Placed, each with its skip check (the surfaces its height brings into reach must already be reachable; a locked gate counts only if the bounce could clear its top or the wall above it):**
  - Area 1: two umbrellas in the market alley south of the court, at least 6.8 m from the 6 m roof by the market gate (closer, a bounce and a ledge grab could reach that roof and the wall over the locked gate), in cutaway groups because they stand south of the court; two parked cars against the east street's north kerb; a dumpster in the alley strip against the 5 m building's south wall; two crash mattresses in the yard under the roof loop (off R7's south edge, off R6's east edge).
  - Area 2: a crash mattress under the warehouse rafters (R1); two festival drums on the pier.
  - Area 3: two festival drums on the hotel roof, in its north part, away from Hook's clamps (a drum bounce under a clamp would reach it without riding the hook).
- **Not built:** the ground pound bonus (25% higher, plan 08 adds the ground pound); the canvas truck top keeps the chase's own setting (12 m/s, as plan 21 tuned it); no umbrellas "across the market" over the court (the skip check above), no mattresses under Area 3's long jumps (the gaps under them are fall zones that old checks use).
- **Checked (headless, silent):** `tools/checks/f12` 26 pass: each bouncer's height within 0.1 m, the awning unchanged, the flip from 9 m/s, the jump bonus, the guard cancel, the umbrella's fold, a 12 m fall onto a mattress (soft, no damage) and a hop without a throw, the car alarm and its lights, the lure (a near thug walks over; a far one and a boss don't), the dumpster lid, the soft inside and the bag, the drum, a thug bouncing once, not breakable; each area's bouncers launching as in the lab, and the skip check in each area.
