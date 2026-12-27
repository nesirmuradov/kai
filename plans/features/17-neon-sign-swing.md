# 17 — The neon sign that breaks loose (idea 18)

**Size:** medium. **Depends on:** nothing new in the engine: a hanging ledge on a swinging platform already works.

## What it is
A big neon sign hangs over a gap. Kai jumps and grabs its lower edge. One bracket snaps and the sign swings him across.

## What exists
- `platform()` swings when it has no travel set.
- A ledge hang on a platform moves with it.

## How it plays
1. Kai jumps from the roof edge to the sign's lower rail and hangs (the normal ledge grab; the rail is in reach from a run and jump).
2. After 0.4 s a bracket snaps with sparks. The sign drops 0.5 m and starts to swing, hinged on its other bracket.
3. It swings across the gap in 1.4 s, slows at the far end, and swings back.
4. **Space at the far end** (the last 0.4 s of the swing): Kai lets go and lands on the far roof.
5. **Too early or too late:** he falls short onto an awning below, which bounces him back up to the starting side. No damage. Try again.
6. On the third full swing the second bracket goes. The sign falls and smashes on the street (a big breakable effect). If Kai is still on it, he drops to the awning.
7. The broken sign leaves a pole (plan 13) in its place, so the gap can still be crossed later.

## Where
- **Area 1:** a shop sign over the market, between two roofs of the same height that are 5 to 7 m apart, with room for an awning in the gap below. The builder picks the pair. Not the cinema: it's about 17 m from the tea shop, with a taller block in between. This is daredevil spot 4.
- **Area 3:** the hotel sign (the plan has one at the hotel roof's north edge), as the showy way from the hotel roof toward the cedar tank.

## Rules and edge cases
- **The gap must also have another way across** (the walk round stays). The sign is the fast and fun way.
- The sign's rail faces south. Kai hangs on the camera's side of it.
- While he hangs, thrown bottles can knock him off (he lands on the awning).
- The sign can only be grabbed from the starting side while it's whole. After it falls, only the pole is there.
- The awning below must reach both sides of the fall area, so no bad release ends in a restart.
- The sign resets when the area restarts.
- If plan 15 is in, a release inside the middle 0.2 s plays the slow-motion shot and pays the daredevil bonus. If plan 15 isn't in yet, this plan still works by itself.
- The light from the sign flickers and goes out when it falls: update the area's lights list so nothing glows from an empty spot.
- Skip check: the far roof must be one Kai could already reach at that stage.

## Engine work
- `dynamics.js`: a swinging platform that starts on a trigger, with a hinge point, and a "break after N swings" option.
- A small script per sign: sparks, the drop, the fall, swapping in the pole.
- `audio.js`: a neon buzz, a metal snap, a long crash.

## Animations
None new. Hang and climb clips exist. Legs trail behind by the swing angle, set in code.

## Twist check
After the ending the sign is seen hanging on a visible safety cable.

## Done when
- In the lab: grab, snap, swing, a good release that lands, a bad release that bounces back.
- The third swing drops the sign and leaves a working pole.
- Lights update when the sign falls.

## As built (13 Dec 2026, build step 14)
- **Code:** `builder.js` `W.neonSign(px, py, pz, opts)` (the beam and its bracket; the sign record) and a hidden pole (`pole(..., { hidden: true })`, switched on in play). `src/game/signs.js` makes the sign (a panel with a neon face, two cables, a light in the area's lights list), holds it back at -34 degrees until Kai grabs its rail, snaps the bracket 0.4 s later (sparks, a snap, a 0.5 m drop) and swings it on its cables: out to +60 degrees in 1.4 s and back (2.8 s a full swing; it rides higher on the far side, so a let-go in the last 0.4 s lands on the far roof). Mid-way back on the third swing the second bracket goes: Kai drops off, the sign falls and smashes (chips, dust, sparks, a long crash), its light leaves the lights list, and the pole appears. Hanging on the rail is the swing state (plan 13) with kind `sign`: the sign carries him, his legs trail by its angle, Space lets go with the sign's own motion plus a 2 m/s hop, a hit knocks him off. It can only be grabbed while it hangs whole, coming from its start side.
- **Numbers:** the plan's 1.4 s swing and 0.4 s window. The rail hangs 4.5 m below the pivot; held back at -34 degrees it is 0.48 m out from the start roof and 2.0 m above it (in reach from a run and jump). The far end (+60 degrees) is not the mirror of the start: a symmetric swing left Kai's feet below the far roof, so the snap gives it more swing on the far side.
- **Lab** (N -67): a 6 m gap between two 3 m blocks, an awning below.
- **Area 1:** a shop sign over the 6 m alley between M7 (2.45) and M6 (2.65) on the east street, at N 7. No awning under it: the alley is the old way north to the market and an awning there blocked an old route check; a bad let-go drops Kai onto the alley floor (a safe floor, no restart, no damage) and M7 is a ledge grab from it, so the plan's "no restart" rule holds. The pole left behind is 2.4 m out from M7 at 4.85 m. The walk round (down into the alley and up) stays. Skip check: M6 and everything a let-go from the swing reaches (M7, the 3.75 and 3.9 roofs, a market umbrella) are already reachable. Daredevil spot 4 comes with plan 15.
- **Not built:** Area 3's hotel sign (it stands in Hook's court beside his crane, and the cedar tank is 5 m higher than the hotel roof: a swing can't carry him up there and still look like a swing; the tank's ladder stays); the slow-motion release (plan 15).
- **Checked (headless, silent):** `tools/checks/f17` 17 pass, for the lab sign and the Area 1 sign each: the grab and the snap at 0.4 s with the 0.5 m drop, a release at the far end landing on the far roof, a too-early release landing safely (the lab's awning, Area 1's alley floor; no damage), the third swing dropping the sign with Kai landing safely, the light leaving the lights list, no grab once it has fallen, and the pole left behind carrying him across; and Area 1's skip check.
