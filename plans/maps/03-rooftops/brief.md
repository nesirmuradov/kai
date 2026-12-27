# Map brief — Area 3: Neon Rooftops & Construction Tower

**How to use:** copy everything below the line into ChatGPT or Claude, in one message. When the answer comes back, save the text as `answer.md` and the picture as `map.png` in this folder (`plans/maps/03-rooftops/`).

- **ChatGPT:** use a thinking model. After Part A, it draws the picture itself (Part B).
- **Claude:** it can't paint, so in Part B it makes an SVG drawing instead. That's fine, and it matches the numbers exactly.

---

You are a level designer for a small 3D browser game. Please design the full map of one area, as a top-down layout with exact measurements, and then a picture of it. I'll build it from your numbers, so the numbers matter more than the picture.

## The game

"Kai: Midnight Stunt" is a late-90s style stunt brawler with a low-poly PS1 look. It's 1999, during a Hong Kong action film shoot, and the night is almost over. A gang, the Red Fist, has taken over the neighbourhood. Kai, a young stuntman, fights, climbs and jumps across three areas to get back 3 stolen film reels. The world is built only from boxes (blocky roofs, scaffolding, crates, platforms), with no curves or slopes.

It's an original game. Don't copy the layout, names or landmarks of any existing game.

This is **Area 3 of 3, the finale**. It should take **14 to 20 minutes** on a first play, including the final boss. It's the hardest area. It's all **rooftops**, climbing higher and higher, from low tenement roofs up a construction site to a **crane deck at the top** where the final boss waits. The sky is starting to get light (dawn), with old 1999-style rooftop signs (hotel and cinema boards, not cyberpunk neon).

The player arrives from Area 2 by a **freight lift** that comes out on a low roof.

## Directions and units

- All sizes are in **metres**.
- **E** = east (to the right on the map). **N** = north (up on the map). **H** = height above the start roof, so the start roof is H 0. The street is far below and out of reach.
- The whole area must fit inside **E −35 to +35, N −8 to +65**, and H must stay under **20**.
- **Falling off the roofs** (below the lowest roof nearby) sends Kai back to the last checkpoint. So put a checkpoint just before each hard stretch.

## The camera (very important)

The camera always sits **south of Kai**, about 9 m back and 6 m up, **looking north** and tilted down at about 40°. This means:

- **Anything tall south of where Kai walks hides him.** So the area should **climb towards the north**, with each new level further north and higher than the last. Keep the south side of paths low or open.
- **Every ladder and every climbable ledge must face south, east or west, never north.**
- List every roof, sign or beam over a walkway as a **cutaway** (the game hides it while Kai is underneath).

## What Kai can do (his real limits; please design inside them)

Kai is 1.72 m tall and about 0.65 m wide.

1. **Step up** onto anything up to **0.35 m** high without jumping.
2. **Jump up** onto something at most **1.35 m** higher than where he stands.
3. **Jump across** a gap of at most **2.4 m** (same height or lower). Over a deadly drop, keep gaps at **2.2 m or less**.
4. **Ledge grab:** jump at a wall, catch the top edge and climb up. The edge top must be **1.6 to 3.4 m** above the floor he jumps from. The wall must face south, east or west.
5. **Ladders:** any height, on a south, east or west face.
6. **Awning bounce:** a cloth shop awning works like a trampoline. Landing on it launches him about **2.9 m above it**. From there he can land on something up to **2.3 m higher than the awning** and up to **3.5 m away** sideways.
7. **Wall kick:** jumping into a wall and pressing jump again kicks him up about 1.4 m and away. Two facing walls **2.4 to 2.8 m apart** make a shaft he can kick up, back and forth.
8. **Slide:** at a run he slides under gaps between **1.0 and 1.6 m** high (aim for 1.2 m), such as AC ducts and pipes.
9. **Drop down** onto a lower roof. There's no fall damage, but drops over about 2.2 m make him stagger for a moment.
10. **Collapsing plank:** a scaffolding plank shakes for **1 second** after Kai steps on it, then falls, and comes back after 4.5 seconds. Chains of them make him keep moving. The gaps between planks follow rule 3.
11. **Moving lift (crane):** a platform that moves up and down (or side to side) on a fixed path. Kai rides it standing on top. Getting on or off must be a normal jump at the closest point of its path. Give its path end points and speed.
12. **Fight:** punch, kick, flying kick and slide-trip. A fight needs an open space of at least **8 × 8 m**, with **no more than 3 thugs** fighting at once. Thugs knocked off a roof edge are out at once (a "ring-out"), which is fun, so give some fight roofs open edges without walls.

## Enemies in this area

- **Red Fist Brawler:** a normal thug.
- **Suit Enforcer:** quicker, and blocks the first punch.
- **Iron Vest Bruiser:** big and slow.
- **Final boss: Master Leung,** a martial-arts master in 3 phases. In phase 2 he calls in 2 Brawlers and does leaping kicks that send out shockwaves. The arena is the crane deck, at least **20 × 14 m**, open and flat, with low kerbs (so Kai doesn't fall off by accident) and 4 crates in the corners.

## What the area needs

The area has **4 zones** that climb north and up, with shortcuts that open as you progress.

1. **Low tenement roofs (the start, H 0 to about 4.5).** The lift hut roof where Kai arrives, a gap over an alley crossed with an **awning bounce**, a roof with a long **AC duct to slide under**, open roof edges for ring-out fights, and a side balcony reached by a narrow plank.
2. **Scaffolding and wall-kick tower (one side, about H 4 to 13).** A run of **collapsing planks** to a scaffold roof, **generator #1** to smash (guarded), a **brick wall-kick shaft** up to a high roof, and a narrow catwalk behind a big rooftop sign.
3. **Water tower and sign overlook (the other side, about H 4 to 13).** A wooden water tower to climb, **generator #2** to smash on a tight roof with ring-out edges, an optional risky awning bounce to a lone pillar, and a **gauntlet terrace** right before the crane lift. Link zones 2 and 3 with a high plank bridge so the player can cross between them.
4. **Crane summit (the top, about H 16 to 17).** The boss arena on a steel deck with crane beams, floodlights and a big glowing sign on the north side. It's reached by the **crane lift**, which only works after both generators are smashed.

**Missions, in order** (missions 1 and 2 can be done in either order):
1. Smash generator #1. This drops a kick-down ladder (a shortcut back down).
2. Smash generator #2. This, together with mission 1, powers the crane lift.
3. Beat the gauntlet at the crane base (1 Bruiser and 1 Suit Enforcer).
4. Ride the lift up and beat **Master Leung**. He drops **Film Reel #3**, and that's the end of the game.

**Also place:**
- **8 hidden Golden Seals.** Each should need a different move or route (along the awning bounce arc, behind the side-balcony guard, inside the wall-kick shaft, on the sign catwalk, on top of the water tower, on the lone pillar, on the gauntlet terrace, on the crane cab above the arena, and so on). Make 2 easy, 3 medium and 3 hard.
- **5 Dim Sum buns** (health): 3 along the climb and 2 in the corner crates of the boss arena.
- **3 checkpoints:** the start, the scaffold roof and right beside the crane lift (so boss retries are quick). Add more before risky stretches if needed.
- **About 11 thugs in total** across the zones, plus Master Leung, with never more than 3 fighting at once.
- **The way in** from Area 2 (the lift hut, at the start).

## A starting idea to improve (from the first draft)

The draft has the low roofs along the south (start at E 0, N 0), the scaffolding on the east, the water tower on the west, and the crane deck at the far north (about N 44 to 60, H 16.5). The lift rises from about H 7 to 16.5 near N 41. Use it, change it or replace it. Just keep the 4 zones, the missions, and the climb north and upward.

## Part A — the layout (text)

Please answer in exactly these sections.

**1. Overview.** Up to 6 sentences on the idea, the flow and the main loop.

**2. Shapes.** One table row for every box (roofs, huts, parapets, awnings, ducts, scaffolding, planks, water tower, signs, chimneys, crane deck and beams, crates). Columns:

| id | what | E from | E to | N from | N to | H bottom | H top | climb faces / notes |

- For roofs, **H bottom** can be the roof's own floor level minus about 0.5 m (it stands on a building we don't need to model). For things that float (ducts, planks, catwalks, signs, awnings) give the real bottom height.
- In **notes**, say "ledge S" (or E or W) for a climbable edge, "bounce" for awnings, "cutaway" for overhead pieces, "slide gap 1.2" for ducts, "collapsing" for planks, and "ring-out edge" for open roof edges in fight spots.

**3. Ladders.** Columns: id | E | N | bottom H | top H | which face (S/E/W) | from → to.

**4. Moving lift.** Path start (E, N, H), path end, platform size, and seconds for one full trip. Also give the closest gap to each place you get on or off.

**5. Points.** One row for each spot. Columns: id | kind (start / checkpoint / thug / suit / bruiser / boss / seal / bun / generator / kick-down ladder / lift) | E | N | H | notes (patrol path, which mission, what opens it).

**6. Routes.** The main path, step by step, from the start to the boss arena. Then the route to each seal. For each step give: from → to | move (walk / jump / ledge grab / ladder / bounce / wall kick / slide / drop / plank run / ride lift) | height change | gap. Every step must fit Kai's limits above.

**7. Camera check.** List any spot where something south of Kai could hide him, and how you handled it.

**8. Self-check.** Confirm every jump, grab, bounce, plank gap and lift hand-off is inside the limits, and that there's a checkpoint before each risky stretch. List anything you aren't sure about.

## Part B — the picture

After Part A, please draw a **top-down map** of the area from your numbers:

- North is up, with a light grid every 5 m and the E and N numbers on the edges.
- Colour each box by its top height (darker = lower, lighter = higher), with its H written on it. Show the street far below as near-black.
- Show ladders as short bars, awnings as striped boxes, collapsing planks in orange, cutaways as dashed outlines, and the lift as a box with an up arrow.
- Use simple icons for the start, checkpoints, thugs, generators, Master Leung, seals (numbered 1–8), buns and the lift.
- Draw the main route as a line and seal routes as dotted lines.
- Mark the 4 zones with their names.

Keep the style clean, like a level designer's plan, not a painting. Because height matters so much here, please also add a simple **side view** (looking from the east), showing how the zones step up from H 0 to the crane deck. If you can, add a third picture: a moody three-quarter view from the south at dawn, low-poly PS1 style, so we can see the feel.
