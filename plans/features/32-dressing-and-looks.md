# Plan 32: proper item placement, and a look for each area (15 Dec)

## What's wrong now
- `placeBreakables` (src/game/breakables.js) drops about 110 breakables per area at seeded-random spots
  near the coin trails and in rectangles, at random quarter turns. So crates, tables and stalls stand
  alone in the middle of open floors, facing any way. Nothing says why a thing is there.
- Every area is built with Area 1's sky (main.js `makeSky` uses RENDER). Area 2 only swaps the fog
  colour; Area 3 warms towards dawn as Kai climbs. Lighting is slate blue in all three. They read as one place.

## Part 1: set dressing instead of scatter
Same safety rules as now (the `ok()` test stays as is: floor under all corners, no wall in the way,
clear of ladders, gates, checkpoints, pickups, the start, water, movers, the camera's north-edge rule,
big things 1.6 m off the main path). Same count (100 to 120 per area). Only the spots change:

1. **Against walls.** Candidate spots are found along real walls: walk each wall face at floor level,
   step 1 m, a spot sits just off the wall. Each thing stands with its back to the wall and its front
   (screen, shelf, sign) facing out. Nothing in the middle of an open floor except table sets.
2. **In small scenes ("sets"), not one by one.** Each set is 2 to 4 things side by side along a wall,
   chosen for the place:
   - street: back door (bin bags, bags, crate), shop front (signboard, plant pot, lantern),
     stacked deliveries (crate, crate, boxes), bike parked (bicycle, plant pot), bird seller (birdcage, crate)
   - market: stall row (fruit stall, oranges, melons), food stall (steamers, noodle table, bottles),
     fish seller (fish tank, bucket... crate), old men's corner (mahjong, chair)
   - indoor (dim sum kitchen and dining room): shelves (bottles, plates, vase), kitchen line
     (steamers, steamers, crate), table sets in rows (table with a chair each side), a TV corner
   - pier: cargo (crate, crate, barrel), drums (barrel, barrel, barrel), fishing (bucket, bags, bamboo)
   - roof: washing line, satellite dish by a parapet, plant pots by a roof door, bamboo pile, neon tube
     leaning on a wall
3. **Where.** The set type comes from the area's existing zones (the cluster rectangles, else the mix
   of the nearest trail line). Sets go first in the dead zones, then along walls near the routes, one set
   every few metres of wall so it doesn't become a solid line.
4. Spot-owned breakables, washing on zip lines, hidden-bun crates and the hand-placed toys don't move.
   Weapon props stay hand-placed (only ones standing alone mid-floor get nudged to a stall or wall).

## Part 2: each area its own look
| | Area 1 Backstreets & Tea Market | Area 2 Dim Sum Kitchen & Harbor | Area 3 Neon Rooftops |
|---|---|---|---|
| idea | hot neon night after rain | sea fog before 4 am | high, clear, cold, before dawn |
| sky | violet top, hot pink city glow | grey-green, no moon, no stars | deep navy, stars, amber edge to the north |
| fog | purple, normal distance | thick sea green, much closer | thin blue, far (you see the city) |
| light | warm lamps, magenta-tinted ambient | orange sodium lamps against green | cold moonlight, warm work lamps |
| grade | pinker shadows, rich colour | washed out, green shadows | crisp, blue shadows, warmer as dawn comes |

- The sky is painted from each area's own `mood` (Area 3 keeps its dawn and rain on top).
- A small colour grade per area in the last screen pass (shadow tint, highlight tint, saturation).
- `?oldlook2` turns Part 2 off for before-and-after pictures.

## Checks
- f03 placement checks unchanged (count, floor, paths, height, ladders/gates) plus new ones:
  every street/market/pier/roof thing within 1 m of a wall (table sets excepted), and each thing faces out.
- Full suite, then before/after pictures of each area.

## As built (15 Dec)
- Part 1 as planned, plus: roof and pier rims, no north faces, nothing under overhangs; tables capped at 4 per indoor zone.
- Part 2 changed after the advisor's hue check and after looking through the game camera: Area 1 became the warm
  red-lantern night (not pink neon; Area 3 is the neon one), Area 3's signature became the pink gap glow (stars stay
  but are seldom on screen; car lights far below were invisible from the camera), and the lighthouse moved onto a rock
  just past the east pier. Details in CONTEXT.md.
