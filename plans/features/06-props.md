# 06 — Pick-up props (idea 1)

**Size:** medium. **Depends on:** plan 03 for the break effects. **Extends:** the stool and clay pot that already work.

## What it is
More things to grab and fight with, each with its own feel, and a throw.

## What exists today
Punch next to a stool or pot (within 1.1 m) to pick it up. Punches then reach 1.45 m and hit heavy for 2. It breaks after 3 hits. It isn't dropped when Kai is hit.

## How it plays after this plan
- **Pick up:** unchanged (punch next to it).
- **Throw:** Q or I. This is unlocked at 5 seals (plan 08); before that, props can only be swung. The prop flies 8 m at 12 m/s, hits the first enemy for 2, knocks him down and breaks. It also breaks any breakable it hits.
- **Put down:** hold the slide key 0.3 s while standing still. Confirm first that the slide key does nothing when Kai isn't moving.
- **Kai drops the prop** when he takes a heavy hit, is knocked down, grabs a ledge, pole, rope, zip line or ladder, or starts a wall run. It falls where he stood and can be picked up again unless broken.
- Kicks, slides and jumps still work while holding a prop.

## The props (9 kinds: 8 placed in the world, plus the bat)
- **Stool** (exists): reach 1.45 m, 2 damage, 3 hits.
- **Clay pot** (exists): same, and shatters with a big effect.
- **Broom or bamboo pole:** reach 1.9 m, 1 damage, a sweep that can hit two enemies, 5 hits.
- **Wok:** reach 1.2 m, 2 damage, fast. While it's held, guard stops all damage from one hit, then the wok takes 1 wear. 4 hits.
- **Bottle:** 1 damage and a 1.0 s stun, breaks on the first hit. Best thrown.
- **Folding chair:** reach 1.4 m, 2 damage, knocks down on every hit, 2 hits.
- **Tray:** reach 1.1 m, 1 damage, very fast, 6 hits. Thrown, it flies 12 m like a disc.
- **Fish:** 1 damage, a slap sound, 3 hits. A joke prop for the market.
- **Bat:** dropped by the batter enemy (plan 09). Reach 1.5 m, 2 damage, 5 hits.

## Where they go
Three to five per fight space, plus single ones along the paths. Kitchens get woks and trays, the market gets fish and bottles, the yard gets poles, roofs get chairs.

## Rules and edge cases
- Kai holds one prop at a time. Punching next to a second one while holding does a normal prop hit.
- Thugs never pick props up. Only the batter and the wok chef (plan 09) carry something.
- A prop can't be picked up during a mission cut or slow motion.
- A thrown prop that goes over an edge is gone.
- A prop left on a moving platform stays where it was dropped in the world (it doesn't ride). Don't place props on platforms.
- Prop hits are never blocked by Suits (today's rule).
- Bosses: props do their damage but never knock a boss down.
- A prop on its last hit flashes, so the player knows.

## Engine work
- `props.js`: the new kinds with a small table (reach, damage, hits, speed, special), throw, put down, drop on hit.
- `player.js`: the throw and the drop cases.
- `builder.js`: nothing new. `W.pickup('prop', …, { type })` exists.

## Animations
- Slot `weaponSwing` exists and is unused. Mixamo search words to confirm: "great sword slash" or "stable sword outward slash" for the pole sweep; "throw" for the throw (slot `throw`, rule `/throw/i` at the top).
- Fallback: today's punch clip with the longer reach (already how the stool works), and the punch clip for the throw.

## Twist check
Pop-up names are plain object names ("WOK!", "BOTTLE!"). Fine.

## Done when
- Each of the 9 kinds can be picked up, swung until it breaks, and thrown.
- Kai drops the prop on a heavy hit and when grabbing a ledge.
- A thrown bottle stuns; a thrown chair knocks down and breaks a crate behind the enemy.

## As built (12 Dec 2026, build step 6)
- `props.js` rewritten around a table (`PROP_KINDS`): stool, clay pot, bamboo pole (1.9 m reach, a wider sweep), wok (fast, a guarded hit costs a wear instead of health), bottle (stuns 1 s instead of knocking down, breaks on its first hit), folding chair (knocks down every hit), tray (very fast; thrown, flies 12 m), fish (a slap), bat (for plan 09's batter). Swing speed follows the kind (`rate`).
- **Throw:** Q or I, locked until 5 seals (`throwUnlocked()`: `save.moves` has 'throw', or 5 seals saved; `?allmoves` for tests). It homes on a thug ahead within 9 m, flies at 12 m/s for 8 m (12 for the tray), hits the first thug (2 damage, a 9 m/s knock-back so he smashes what's behind him; the bottle stuns instead), breaks breakables in its way, breaks on walls and where it lands, and is gone over an edge.
- **Put down:** hold the slide key 0.3 s standing still (the slide key did nothing at a standstill: the slide needs 2.5 m/s).
- **Drops:** on a heavy hit, a ledge grab, a ladder, a wall run. (Poles, ropes and zip lines will drop it too when plans 13 and 14 add them.)
- **Bosses:** props hurt them but never knock them down. The last hit flashes.
- **Placed:** `PROP_SPOTS` per area (Area 1 13 with the builder's own, Area 2 17, Area 3 10): bottles and fish in the market, poles and a bat in the yard, chairs on roofs, woks and trays in the kitchen.
- **Not built:** the "mission cut" rule (there are no mission cuts yet; slow motion already blocks a pick-up).
