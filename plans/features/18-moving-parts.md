# 18 — Moving parts: trams, forklifts, belts, boats (idea 45)

**Size:** medium. **Owns:** everything built on `platform()`. **Depends on:** shared rules.

## What it is
The world moves. Things drive past, lift, carry and push.

## What exists
`platform()` carries Kai with no slip, stop to stop or swinging, and can start when boarded or stay locked. Area 2 has the crane shuttle and freight lift; Area 3 has the crane lift. Thugs never step onto platforms.

## Three new abilities for a mover
- **Push:** a mover that meets Kai from the side pushes him along instead of passing through him.
- **Hurt:** an optional hit on contact when it moves faster than 3 m/s (10 damage, knockdown, thrown aside).
- **Belt:** a floor that moves whoever stands on it (Kai and thugs) at a set speed.
Without these options a platform behaves as today.

## The movers
- **Tram (Area 1, east street):** crosses the far east end of the street (about E 36–40) from south to north, between two arches, every 25 s at 6 m/s, with a bell 2 s before. It hurts on contact. Its roof can be ridden (drop from the flagpoles, plan 13).
  - It can't run along the street: a 3 m tram on the south side would hide Kai, and on the north side it would run through the shop steps.
  - If the buildings at that end can't take the arches, swap it for a delivery tricycle that loops the east street. It's 1.2 m tall, so it hides nothing.
- **Delivery lorry (Area 1 yard gate):** backs in and out every 20 s. Used by daredevil spot 2.
- **Forklifts (Area 2, loading bay and hall):** drive a set lane back and forth at 2.5 m/s. They push. Standing on the forks lifts Kai 2.5 m to a rack top.
- **Conveyor belts (Area 2 warehouse):** 2 m/s. Crates ride them (breakables). Running against one is slow; with one is fast. Thugs on a belt are carried too.
- **Sampan (Area 2 pier):** drifts between the pier and a buoy in a 16 s loop. Rideable.
- **Crane load (Area 3):** a pallet swinging on a cable across a gap. Rideable, swings as platforms do today.
- **Hanging laundry trolley (Area 3):** a small cart on a cable between two roofs, 3 m/s, starts when boarded.
- **Vans** for plan 10 and the car for plan 21 use the same code.

## Rules and edge cases
- **Never crush.** If Kai is caught between a mover and a wall, he is slid out sideways to the nearest free spot. If there's none, the mover stops until he moves. No damage from squeezing.
- A hurting mover always has a warning: a sound, a light, or rails on the ground showing its line.
- Movers don't stop for thugs. A thug hit by a hurting mover is knocked down and takes 2. A thug knocked into a mover's lane counts as "knocked into a breakable": +1 damage.
- **Thugs still don't step onto platforms.** Belts are floors, not platforms, so thugs can stand on them.
- Lanes never cross a checkpoint spot, a mission trigger or a door.
- A mover never blocks the main path for more than 4 s.
- A rideable mover that reaches a new height goes through the skip check.
- Movers run on game time, so slow motion slows them.
- On a checkpoint retry, movers keep their place in their loops. They don't reset, so there's no pop.
- Each mover's roof or deck that Kai can stand on needs the camera rule: no tall mover passing south of a fight space.

## Engine work
- `dynamics.js`: push, hurt and belt.
- `builder.js`: `W.platform(..., { push, hurt })` and `W.belt(x0, z0, x1, z1, y, vx, vz)`.
- `thug.js`: belts move thugs.
- Low-poly models: tram, lorry, forklift, sampan, cart (about 300 vertices each).

## Done when
- Lab checks: pushed by a forklift without passing through it; never crushed against a wall; hurt by the tram with its warning first; carried by a belt at 2 m/s, and a thug carried too.
- The existing 74 lab checks for platforms still pass.

## As built (12 Dec 2026, build step 3)
- **Engine** (`dynamics.js`, `builder.js`): `W.platform(..., { push, hurt, bell })`, `W.platformDecor(entry, boxes)` for a mover's model, `W.belt(x0, z0, x1, z1, y, vx, vz)` (a 0.3 m floor with moving slats; carries Kai and thugs). Push moves Kai out of the mover's way each step; hurt hits him (10, thrown aside with some of its speed) above 3 m/s; bell rings before it leaves a stop when Kai is within 30 m. Thugs: a hurting mover knocks them down (2 damage), a pusher shoves them, belts carry them.
- **Never crush:** pinned against a wall, Kai is slid sideways up to 1.5 m, but only along a line that passes through no wall (the first version slid him through a corridor wall). With nowhere to go, the mover waits until he moves.
- **Movers placed:**
  - Area 1: a cargo tricycle on the empty east street (E 9–36, N −8), 4 m/s, hurts, bell 1.5 s, with painted lane lines. **The tram became this tricycle** (the plan's own fallback: a 3 m tram on the south side would hide Kai).
  - Area 2: a forklift in the loading bay (lane N 23.4–24.6, clear of CP2), pushes; a fork lift by the side stack (stand on it, it lifts 2.5 m to 2.8 m); a belt in the warehouse (E −16 to −2, N 29–30.5, east at 2 m/s); a sampan drifting from the pier edge to a buoy and back (16 s), with coins at the far stop.
  - Area 3: a laundry trolley on a cable from the low tenement to the balcony roof (3 m/s, starts when boarded).
- **Not yet:** the delivery lorry (it exists for daredevil spot 2, so it comes with plan 15); the Area 3 crane load (plan 15's girder walk uses the same idea); belt crates. Breakables now keep out of every mover's lane.
