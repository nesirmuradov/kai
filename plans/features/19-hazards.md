# 19 — Hazards (idea 46)

**Size:** medium. **Depends on:** plans 03 and 18.

## What it is
The stage bites back: steam, wet floors, sparks, falling crates, fireworks. They hurt thugs as much as Kai, so they're tools as well as dangers.

## The hazards
- **Steam vent:** hisses for 0.5 s, then blows for 1.5 s, then rests 2.5 s. 8 damage and a push back of 2 m. A thug pushed into steam is stunned 1 s.
- **Wet or icy floor:** grip drops (speeding up and stopping take four times longer), so Kai skids. A thug who runs onto it slips and falls: a free knockdown. Slides go 30% further.
- **Oil spill:** like ice, and a spark or firework sets it burning for 4 s (10 damage per second to anyone in it).
- **Sparking sign or live puddle:** on for 1.2 s, off for 2 s, with a buzz and a flicker before it comes on. 12 damage and a 0.6 s stun.
- **Falling crates:** a crane or shelf drops a crate on a marked shadow. The shadow grows for 0.9 s. 15 damage in a 1.2 m circle. The crate is a breakable and may hold coins.
- **Fireworks crate:** hit it and a fuse burns for 1.2 s, then it pops in a 2.5 m circle: 10 damage, knockdown, and it sets off any other fireworks crate inside the circle.
- **Hot wok station:** a kitchen stove. Knocking a thug into it stuns him and sends him hopping away.
- **Swinging hook:** see plan 18's crane load; hurts when moving fast.

## Where
- **Area 1:** steam pipes in the alley; fireworks crates in the market and yard; an oil patch by the lorry.
- **Area 2:** steam and stoves in the kitchen; the cold store is ice (it already has slides); falling crates in the loading bay; oil drums in the bay (a line there already says "use the oil drum").
- **Area 3:** live puddles and broken signs on the roofs, more of them once it rains (plan 24); falling tools from the scaffold.

## Rules and edge cases
- **Every hazard warns for at least 0.5 s** with a sound and something to see.
- **No hazard does more than 15 damage in one hit.** Fire is the only one that ticks.
- **Hazards hurt thugs too**, and a thug knocked out by one counts for the mission.
- A hazard never sits within 4 m of a checkpoint, on a ladder top, or on a ledge Kai must hang from.
- On any narrow path that the main route needs, a timed hazard must leave a safe gap of at least 1.5 s.
- **Boss courts:** no hazards, unless the boss's own plan adds them (plan 23). The final deck gets rain only (plan 24).
- Wet floor next to an edge needs a ring-out or a rail: Kai must never skid off a roof into a restart without a rail.
- Fire can't spread to breakables (keep it simple), but fireworks break them.
- Kai can't be hurt again by the same hazard within 0.8 s.
- Hazards run on game time and pause in scripted moments.
- With "IMPACT: LOW" (plan 04) hazard flashes are dimmed.

## Engine work
- `src/game/hazards.js` (new): timed zones with a warning, a damage rule, and a grip value.
- `builder.js`: `W.hazard(kind, x0, z0, x1, z1, y, opts)`.
- `physics.js`: a grip value per floor zone.
- `thug.js`: the slip.
- `fx.js`: steam, sparks, fire, firework stars.

## Twist check
After the ending the steam is seen to come from a smoke machine with a crew member beside it.

## Done when
- Each hazard passes a lab check: warning time, damage, effect on a thug.
- A chain of three fireworks crates goes off in order.
- Kai can cross every timed hazard on the main paths without damage by waiting for the gap.

## As built (12 Dec 2026, build step 8)
- `src/game/hazards.js`: steam vents, ice, oil (and burning oil), live puddles / sparking signs, falling crates, fireworks crates, hot stoves. Placed from `HAZARD_SPOTS` per area (and a lab strip), each spot checked: a floor under it, 4 m from checkpoints (except fireworks crates, stoves and the crate zone, which checks each drop instead), 1.6 m from gates and ladders.
- **Engine:** the player's grip (`gripAt`: speeding up and stopping take 4x longer on ice and oil; slides go 30% further), a running thug slips (a free knockdown), fireworks crates are a breakable kind that lights a fuse when hit (`breakables.js`), and runtime breakables (`addRuntime`) for crates made in play.
- **Numbers as planned:** steam 0.5 / 1.5 / 2.5 s, 8 and about 2 m of push (push speed 10 m/s: the hit state's drag eats most of it); sparks on 1.2 off 2.0 with 0.5 s of flicker and buzz, 12; falling crate shadow 0.9 s, 15 in 1.2 m; fireworks fuse 1.2 s, 10 in 2.5 m, knockdown, chains; fire 10 a second (5 every half second, and it doesn't push, or he'd be carried out between ticks); re-hit guard 0.8 s.
- **Placed:** Area 1 two steam vents in the alley under the gate, five fireworks crates in the market and the yard, an oil patch on the east street; Area 2 three steam vents and a stove line in the kitchen, ice in the cold store (from just inside its door: starting at the door made Kai skid past an old route check's mark), falling crates in the loading bay, an oil patch by the oil drum; Area 3 three live puddles on the roofs, falling crates on the scaffold roof. None in boss courts.
- **Not built:** the "IMPACT: LOW" dimming (plan 04 adds that setting), a swinging hook (plan 23's Hook), oil lit by a spark sign (only live puddles touching oil light it).
