# Map brief — Area 1: Backstreets & Tea Market

**How to use:** copy everything below the line into ChatGPT or Claude, in one message. When the answer comes back, save the text as `answer.md` and the picture as `map.png` in this folder (`plans/maps/01-backstreets/`).

- **ChatGPT:** use a thinking model. After Part A, it draws the picture itself (Part B).
- **Claude:** it can't paint, so in Part B it makes an SVG drawing instead. That's fine, and it matches the numbers exactly.

---

You are a level designer for a small 3D browser game. Please design the full map of one area, as a top-down layout with exact measurements, and then a picture of it. I'll build it from your numbers, so the numbers matter more than the picture.

## The game

"Kai: Midnight Stunt" is a late-90s style stunt brawler with a low-poly PS1 look. It's 1999, night, during a Hong Kong action film shoot. A gang, the Red Fist, has taken over the neighbourhood. Kai, a young stuntman, fights, climbs and jumps across the area to get a stolen film reel back. The world is built only from boxes (blocky buildings, crates, platforms), with no curves or slopes.

It's an original game. Don't copy the layout, names or landmarks of any existing game.

This is **Area 1 of 3**, and the player's first. It should take **12 to 16 minutes** on a first play and teach the moves gently, from easy at the start to harder near the end.

## Directions and units

- All sizes are in **metres**.
- **E** = east (to the right on the map). **N** = north (up on the map). **H** = height above the street.
- The street is at H 0 and the pavement at H 0.15.
- The whole area must fit inside **E −40 to +40, N −11 to +60**. The south edge (N −11) is a kerb wall that closes the map.

## The camera (very important)

The camera always sits **south of Kai**, about 8 m back and 6 m up, **looking north** and tilted down at about 40°. This means:

- **Anything tall south of where Kai walks hides him.** Put tall buildings on the north side of paths and keep the south side of paths low or open.
- **Every ladder and every climbable ledge must face south, east or west, never north.** Kai climbing a north face would be behind the wall.
- A roof, beam or arch over a walkway is allowed only if you list it as a **cutaway** (the game hides it while Kai is underneath).
- Routes that go north (up the map) read best. Long east–west runs are fine too.

## What Kai can do (his real limits; please design inside them)

Kai is 1.72 m tall and about 0.65 m wide.

1. **Step up** onto anything up to **0.35 m** high without jumping (kerbs, low steps).
2. **Jump up** onto something at most **1.35 m** higher than where he stands.
3. **Jump across** a gap of at most **2.4 m** (same height or lower).
4. **Ledge grab:** jump at a wall, catch the top edge and climb up. The edge top must be **1.6 to 3.4 m** above the floor he jumps from. The wall must face south, east or west.
5. **Ladders:** any height. They're for going higher than a ledge grab, and must be on a south, east or west face.
6. **Awning bounce:** a cloth shop awning, usually 2.0 to 2.6 m off the ground, works like a trampoline. Landing on it launches him about **2.9 m above the awning**. From there he can land on something up to **2.3 m higher than the awning** and up to **3.5 m away** sideways.
7. **Wall kick:** jumping into a wall and pressing jump again kicks him up about 1.4 m and away. Two facing walls **2.4 to 2.8 m apart** make a shaft he can kick up, back and forth.
8. **Slide:** at a run he slides under gaps between **1.0 and 1.6 m** high (aim for 1.2 m), such as pipes, ducts and half-open shutters.
9. **Drop down** from any height. There's no fall damage, but drops over about 2.2 m make him stagger for a moment.
10. **Fight:** punch, kick, flying kick and slide-trip. A fight needs an open space of at least **8 × 8 m**, with **no more than 3 thugs** fighting at once.

## What's already built (keep this; build around it)

This street corner is finished and playable. Keep every piece exactly where it is. You may add to it, and you may add openings in the back wall (item 10) or replace it.

1. **Start point:** E −0.9, N −1.3, on the pavement, facing north.
2. **Road:** E −26 to 26, N −10.5 to −2.2, H 0. There are 2 road-works barricades on it. **Pavement:** N −2.2 to 1, H 0.15.
3. **Tenement (west):** E −15.5 to −3.5, N 1 to 13, roof H 9.75. Its south face has a **fire escape** (platforms at H 3.3 and 6.5, sticking out to N −0.35), with 3 ladders: pavement → 3.3 → 6.5 → roof.
4. **West back building:** E −15.5 to −3.5, N 13 to 23, roof H 6.2.
5. **Red gate (paifang):** two posts at E −3.15 and 1.15, N 1.7, 4.4 m tall, with a decorated roof (a cutaway). It's the way north into the alley.
6. **Alley floor:** E −3.5 to 15, N 1 to 23, H 0.15.
7. **Tea shop:** E 1.5 to 13, N 1 to 7, roof H 3.75. On its roof are a small stair hut (E 2.4 to 4.6, N 4.6 to 6.6, top H 6.05) and a water tank (E 10.2 to 12, N 4.6 to 6.4).
   - **Awning (bounce):** E 2.5 to 8.6, N −1.3 to 1, H 2.3.
   - **Fruit stall** under it: E 3 to 5.2, N −2.05 to −1.35, H 1.45. The route is pavement → stall → awning → shop roof.
8. **East corner building:** E 13 to 17, N 1 to 9, roof H 8.4.
9. **Back yard** (between the alley and the back wall):
   - **Shipping container:** E 3.4 to 9.6, N 15.8 to 18.2, H 2.75.
   - **Annex:** E 2 to 12, N 19.6 to 23, roof H 5.0, reached by a ledge grab from the container.
   - **Tin shed:** E −3.4 to 0.6, N 18.2 to 21.8, roof H 2.5.
   - **Chain fence:** along E 15, N 9 to 23, 3.6 m tall.
10. **Back wall:** E −15.5 to 18, N 23 to 27, H 11. It closes the yard to the north.

## What the area needs

The area has **4 zones** that connect, with shortcuts that open as you progress, so the player loops back through earlier zones instead of walking in a straight line.

1. **Lantern Street Plaza** (the start). This is the built corner above, plus more to the west (E −40 to −15.5) and east (E 17 to 40). It's for learning to move and fight.
2. **Night Market Alley.** A narrow market lane with food stalls, lantern strings (cutaways), crates and barrels. It has a gate that opens a shortcut after the fight there, a low duct to slide under into a hidden nook, and a raised walkway reached from the tea-shop roof.
3. **Container Yard.** Shipping containers to climb with ledge grabs, a wall-kick shaft, and an open **boss fight space of at least 12 × 10 m** with crates. It must not overlap the buildings that already exist.
4. **Tenement Rooftop Ring.** A loop of roofs above everything (H 6 to 12), linked by ledge grabs, ladders, an awning bounce and jumps. A ladder that can be kicked down at the end is a shortcut back to the ground.

**Missions, in order:**
1. Beat 2 thugs on the plaza.
2. Beat 3 thugs in the market. This opens the market gate to the yard.
3. Climb to the roofs and smash the **signal relay box**. This drops a kick-down ladder into the yard, and the boss arrives.
4. Beat the **Iron Vest Bruiser** (a big thug) and 2 helpers in the yard. He drops **Film Reel #1** and opens the **exit to Area 2 (the Harbor)**.

**Also place:**
- **8 hidden Golden Seals.** Each should need a different move or route (behind a slide duct, on top of a ledge-grab stack, up the wall-kick shaft, after an awning bounce, on a high roof, and so on). Make 2 easy, 4 medium and 2 hard.
- **4 Dim Sum buns** (health): 2 inside breakable crates, 1 in the slide nook, 1 on the roofs.
- **3 checkpoints:** the start, the middle of the market (after mission 2) and the yard gate.
- **About 10 thugs in total** across the zones, plus the Bruiser, with never more than 3 fighting at once.
- **The exit** to Area 2. Put it on the north or east edge.

## A known problem to fix

The current draft put the Container Yard at E −24 to −4, N 13 to 36, which is right on top of the existing west back building and the back wall. Please put the yard somewhere it fits. One option is north of the back wall (open a passage through it). Another is west of the tenement. Use your judgement.

## Part A — the layout (text)

Please answer in exactly these sections.

**1. Overview.** Up to 6 sentences on the idea, the flow and the main loop.

**2. Shapes.** One table row for every box (buildings, roofs, platforms, containers, crates, awnings, walls, fences, ducts, walkways). Include the existing pieces, marked "existing". Columns:

| id | what | E from | E to | N from | N to | H bottom | H top | climb faces / notes |

- **H bottom** is usually the ground (0 or 0.15). For things that float (ducts, walkways, awnings, beams) give the real bottom height.
- In **notes**, say "ledge S" (or E or W) for a climbable edge, "bounce" for awnings, "cutaway" for overhead pieces, and "slide gap 1.2" for ducts.

**3. Ladders.** Columns: id | E | N | bottom H | top H | which face (S/E/W) | from → to.

**4. Points.** One row for each spot. Columns: id | kind (start / checkpoint / thug / bruiser / seal / bun / relay / gate / kick-down ladder / exit) | E | N | H | notes (patrol path, which mission, what opens it).

**5. Routes.** The main path, step by step, from the start to the exit. Then the route to each seal. For each step give: from → to | move (walk / jump / ledge grab / ladder / bounce / wall kick / slide / drop) | height change | gap. Every step must fit Kai's limits above.

**6. Camera check.** List any spot where something south of Kai could hide him, and how you handled it.

**7. Self-check.** Confirm every jump, grab and bounce in your routes is inside the limits. List anything you aren't sure about.

## Part B — the picture

After Part A, please draw a **top-down map** of the area from your numbers:

- North is up, with a light grid every 5 m and the E and N numbers on the edges.
- Colour each box by its top height (darker = lower, lighter = higher), with its H written on it.
- Show ladders as short bars, awnings as striped boxes, and cutaways as dashed outlines.
- Use simple icons for the start, checkpoints, thugs, the Bruiser, seals (numbered 1–8), buns, the relay box and the exit.
- Draw the main route as a line and seal routes as dotted lines.
- Mark the 4 zones with their names.

Keep the style clean, like a level designer's plan, not a painting. If you can, add a second picture: a moody three-quarter view from the south, at night, low-poly PS1 style, so we can see the feel.
