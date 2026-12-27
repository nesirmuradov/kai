# Visual overhaul, the rest (13 Dec 2026)

The user, after the objects' new look: "Plan it and do the rest one by one - bouncy objects, buildings,
characters and rest what is left."

The goal is the same as for the objects: everything should read clearly as what it is at the game's 240
lines, from the play camera, with bold shapes and few colours. "Game-looking, not artsy."

## Rules for every stage
- **Footprints and colliders stay where they are.** A new look is drawn over the old collider, or replaces only its faces. Routes, ledges, wall runs, the camera rule (nothing over 1.2 m south of where Kai walks unless it's at a wall, at an edge or in a cutaway) and every check stay valid.
- **No new colliders** on any path, lane, ladder, strip or entrance.
- **New decoration** is either flat on a wall, or above head height (2.2 m and up), or inside an existing footprint.
- **One shared texture sheet**, `looks.js`, grown from 64 to 128 tiles. Tiles use invented glyphs only: no words, no brands, no twist words.
- **Cheap to build.** Looks are lit once per object. Wall decoration gets a light bake without shadows. Load time and 60 fps hold; vertex guides are raised on purpose and logged.
- **Each stage:**
  - a before/after picture (`?oldlook` keeps the old look)
  - the old checks rerun
  - a CONTEXT.md entry
  - its own commit, so any stage can be undone alone

## Stage 1: bouncy objects (plan 12's 19 bouncers)
- **Umbrella:** a round striped canopy with ribs, a rim and a finial on a pole with a base.
- **Mattress pile:** ticking-striped mattresses with piping and a pillow on top.
- **Parked car:** a body with rounded ends, windows all round, wheels with hubs, headlights and tail lights, chrome bumpers and a blank number plate.
- **Dumpster:** ribbed sides, wheels, handles and a lid with a grip.
- **Festival drum:** a round red drum with gold stud rows and a skin top.

## Stage 2: buildings (Areas 1 to 3, the chase, the train, the dojo)
- **Walls:**
  - windows in rows on tall walls, some lit warm and some dark, with frames, sills and the odd shutter or bars
  - drain pipes, air-conditioner boxes, vertical signs with invented glyphs, and posters at street level
- **Shop fronts:** roller shutters, shop signs and awnings where the street has shops.
- **Roofs** that Kai never walks on: water tanks, vents and antennas.
- **Indoors (Area 2):**
  - the banquet table gets a tablecloth, plates and chairs
  - wall tiles and wallpaper get a pattern
  - kitchen walls get a tiled splashback
- **Textures:** brick, plaster and concrete get stronger detail (stains, mortar, cracks).

## Stage 3: characters
- **Faces:** bigger, clearer pixel faces (eyes, brows and mouth read at 240 lines).
- **Clothes:** stripes, seams, pockets, buttons and shoe detail on the character atlas.
- **Each enemy kind gets its own silhouette:**
  - the batter: a cap
  - the chef: a hat and apron
  - the grabber: a vest
  - the acrobat: a headband with tails
  - the thrower: a jacket
  - the Suits: shades
- **Givers and crew** each get a look of their own.
- **Kai** keeps his outline, so he's always easy to find.

## Stage 4: everything left
- **Pickups:** buns, tea cups, seals and film reels.
- **Hazards:** steam vents, fireworks and hooks.
- **Entrance pieces:** door panels, crate lids, tables and the van.
- **Vehicles:** the chase car and van, and the train cars.
- **Set pieces:** cranes, lifts and zip lines.
- **The backdrop:** skyline, sky and water.
