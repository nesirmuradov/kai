# Map brief — Area 2: Dim Sum Kitchen & Harbor Warehouse

**How to use:** copy everything below the line into ChatGPT or Claude, in one message. When the answer comes back, save the text as `answer.md` and the picture as `map.png` in this folder (`plans/maps/02-harbor/`).

- **ChatGPT:** use a thinking model. After Part A, it draws the picture itself (Part B).
- **Claude:** it can't paint, so in Part B it makes an SVG drawing instead. That's fine, and it matches the numbers exactly.

---

You are a level designer for a small 3D browser game. Please design the full map of one area, as a top-down layout with exact measurements, and then a picture of it. I'll build it from your numbers, so the numbers matter more than the picture.

## The game

"Kai: Midnight Stunt" is a late-90s style stunt brawler with a low-poly PS1 look. It's 1999, night, during a Hong Kong action film shoot. A gang, the Red Fist, has taken over the neighbourhood. Kai, a young stuntman, fights, climbs and jumps across three areas to get back 3 stolen film reels and rescue the old stunt coordinator, Uncle Wing. The world is built only from boxes (blocky buildings, crates, platforms), with no curves or slopes.

It's an original game. Don't copy the layout, names or landmarks of any existing game.

This is **Area 2 of 3**. It's the middle of the game, so the player already knows every move. It should take **12 to 18 minutes** on a first play. It mixes **indoor rooms** (a restaurant, a kitchen, a warehouse) with an **outdoor pier** over the harbour water.

The player arrives from Area 1 (the street) through a back alley door into the restaurant. They leave by a **freight lift** that goes up to Area 3 (the rooftops).

## Directions and units

- All sizes are in **metres**.
- **E** = east (to the right on the map). **N** = north (up on the map). **H** = height above the floor.
- The ground floor is at H 0.15. The harbour water is at **H −2.2**.
- The whole area must fit inside **E −35 to +35, N −10 to +55**.

## The camera (very important)

The camera always sits **south of Kai**, about 8 m back and 6 m up, **looking north** and tilted down at about 40°. This means:

- **Anything tall south of where Kai walks hides him.** Put tall things (crate towers, shelves, walls) on the north side of paths, and keep the south side low or open.
- **Indoor rooms:** the camera looks in from the south, like a dollhouse. So every room's **south wall and ceiling must be cutaways** (the game hides them while Kai is inside). Inner walls running east–west should be low (under 1.6 m) or cutaways too. North, east and west walls can be solid and tall.
- **Every ladder and every climbable ledge must face south, east or west, never north.**
- List every roof, ceiling, beam or arch over a walkway as a **cutaway**.

## What Kai can do (his real limits; please design inside them)

Kai is 1.72 m tall and about 0.65 m wide.

1. **Step up** onto anything up to **0.35 m** high without jumping.
2. **Jump up** onto something at most **1.35 m** higher than where he stands.
3. **Jump across** a gap of at most **2.4 m** (same height or lower).
4. **Ledge grab:** jump at a wall, catch the top edge and climb up. The edge top must be **1.6 to 3.4 m** above the floor he jumps from. The wall must face south, east or west.
5. **Ladders:** any height, on a south, east or west face.
6. **Awning bounce:** a cloth awning or canopy works like a trampoline. Landing on it launches him about **2.9 m above it**. From there he can land on something up to **2.3 m higher than the awning** and up to **3.5 m away** sideways.
7. **Wall kick:** jumping into a wall and pressing jump again kicks him up about 1.4 m and away. Two facing walls **2.4 to 2.8 m apart** make a shaft he can kick up, back and forth.
8. **Slide:** at a run he slides under gaps between **1.0 and 1.6 m** high (aim for 1.2 m), such as pipes and half-open shutters.
9. **Drop down** from any height. There's no fall damage, but drops over about 2.2 m make him stagger for a moment. **Falling into the water** sends him back to the last checkpoint.
10. **Moving platform (crane):** a platform that slides back and forth on a fixed path. Kai rides it standing on top. Getting on or off must be a normal jump (gaps of 2.4 m or less) at the closest point of its path. Give its path end points and speed.
11. **Pick up a prop** (a pot, a stool) and swing it for 3 heavy hits.
12. **Fight:** punch, kick, flying kick and slide-trip. A fight needs an open space of at least **8 × 8 m**, with **no more than 3 thugs** fighting at once. Thugs knocked off the pier edge into the water are out at once (a "ring-out"), which is fun, so give the pier open edges with no rails.

## Enemies in this area

- **Red Fist Brawler:** a normal thug.
- **Suit Enforcer:** quicker, and blocks the first punch.
- **Iron Vest Bruiser:** big and slow.
- **Boss fight:** the **Twin Suit Enforcers** plus 1 Bruiser, in an open warehouse space of at least **14 × 10 m**.

## What the area needs

The area has **4 zones** that connect, with shortcuts that open as you progress, so the player loops back instead of walking in a straight line.

1. **Golden Dragon restaurant (the start).** A dining hall with a wooden floor, tables he can jump onto, chairs and crates to break, and 2 props. Through a wide doorway is a **kitchen** with a tiled floor, steel counters at H 1.0 to climb, a stove line along the north wall and a high exhaust hood. A shutter door out of the kitchen opens after the kitchen fight.
2. **Cold store and loading bay.** A chilly corridor with **2 low pipes to slide under one after the other**, then an open loading dock with pallets, oil drums and crate stacks. A **fuse box** to smash opens the big **warehouse shutter**. A crate stack along a side wall leads up to a high catwalk that overlooks the warehouse.
3. **Cargo warehouse.** A tall hall with crate towers to climb, steel pillars, lockers and **iron rafters at about H 5.6**. Uncle Wing is locked in a **cage up in the rafters**. A **moving crane platform** carries Kai across to the cage. There's also a crate-tower climb as another way up, and a wall-kick shaft to the highest beam. The boss fight space is on the floor.
4. **Harbour pier.** Wooden pier planks over dark water, with mooring posts, crates, open edges for ring-outs, a small moored boat with a **canopy to bounce on**, a **dock crane** to climb, and low pilings just above the water to step down to. The **exit freight lift** is here.

**Missions, in order:**
1. Beat 4 thugs across the dining hall and kitchen. This opens the kitchen shutter.
2. Smash the fuse box in the loading bay. This opens the warehouse shutter.
3. Reach Uncle Wing's cage in the rafters and smash the lock. He kicks down a ladder to the warehouse floor (a shortcut), and the boss fight starts.
4. Beat the Twin Suit Enforcers and the Bruiser. This drops **Film Reel #2** and opens the way to the pier and the exit lift.

**Also place:**
- **8 hidden Golden Seals.** Each should need a different move or route (top of the exhaust hood, behind breakable chairs, up the catwalk, top of the crate tower, up the wall-kick shaft, after the boat-canopy bounce, on the dock crane, down on the low pilings, and so on). Make 2 easy, 4 medium and 2 hard.
- **4 Dim Sum buns** (health): some inside breakable crates or barrels, and 1 on a climb route.
- **3 checkpoints:** the start, the loading bay (after mission 2) and the warehouse floor.
- **About 11 thugs in total** across the zones, plus the boss fight, with never more than 3 fighting at once.
- **The way in** from Area 1 (the restaurant's back door, at the start) and **the exit** lift on the pier.

## A starting idea to improve (from the first draft)

The draft has the restaurant along the south (start, E −16 to 18), the cold store and loading bay in the middle east, the warehouse in the middle west and the pier along the north edge (about N 34 to 48). Water lies beyond the pier. Use it, change it or replace it. Just keep the 4 zones and the missions.

## Part A — the layout (text)

Please answer in exactly these sections.

**1. Overview.** Up to 6 sentences on the idea, the flow and the main loop.

**2. Shapes.** One table row for every box (floors, walls, rooms, counters, tables, crates, crate towers, rafters, catwalks, pier, boat, crane, pipes, shutters). Columns:

| id | what | E from | E to | N from | N to | H bottom | H top | climb faces / notes |

- **H bottom** is usually the floor (0.15). For things that float (pipes, rafters, catwalks, canopies) give the real bottom height.
- In **notes**, say "ledge S" (or E or W) for a climbable edge, "bounce" for canopies, "cutaway" for ceilings, south walls and overhead pieces, "slide gap 1.2" for pipes, and "gate: <what opens it>" for shutters and doors.

**3. Ladders.** Columns: id | E | N | bottom H | top H | which face (S/E/W) | from → to.

**4. Moving crane.** Path start (E, N, H), path end, platform size, and seconds for one full trip. Also give the closest gap to each place you get on or off.

**5. Points.** One row for each spot. Columns: id | kind (start / checkpoint / thug / suit / bruiser / twin boss / seal / bun / prop / fuse box / cage / kick-down ladder / exit lift) | E | N | H | notes (patrol path, which mission, what opens it).

**6. Routes.** The main path, step by step, from the start to the exit lift. Then the route to each seal. For each step give: from → to | move (walk / jump / ledge grab / ladder / bounce / wall kick / slide / drop / ride crane) | height change | gap. Every step must fit Kai's limits above.

**7. Camera check.** For each room, say which walls and ceilings are cutaways. List any spot where something south of Kai could hide him, and how you handled it.

**8. Self-check.** Confirm every jump, grab, bounce and crane hand-off is inside the limits. List anything you aren't sure about.

## Part B — the picture

After Part A, please draw a **top-down map** of the area from your numbers:

- North is up, with a light grid every 5 m and the E and N numbers on the edges.
- Colour each box by its top height (darker = lower, lighter = higher), with its H written on it. Show the water in dark blue.
- Show ladders as short bars, canopies as striped boxes, cutaways as dashed outlines, and the crane path as an arrow.
- Use simple icons for the start, checkpoints, thugs, the boss fight, Uncle Wing's cage, seals (numbered 1–8), buns, props, the fuse box and the exit lift.
- Draw the main route as a line and seal routes as dotted lines.
- Mark the 4 zones with their names.

Keep the style clean, like a level designer's plan, not a painting. If you can, add a second picture: a moody three-quarter view from the south, at night, low-poly PS1 style (sea-green kitchen tiles, olive warehouse, misty pier), so we can see the feel.
