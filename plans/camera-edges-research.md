# Camera edges: how other games do it

Plain research notes. Only claims with a source are stated as fact. Ideas for Kai are my own judgement and are marked as that.

Honest warning first. Web search found very little from developers about this exact problem. For many games on the wish list (Streets of Rage 4, River City Girls, Double Dragon Gaiden, Shredder's Revenge, Sifu, Absolver, God Hand, Crash, Spyro, Ape Escape, Dynamite Cop, Astro Bot, Bastion, Transistor, Diablo III/IV, Hades) I found no developer source on edges or see-through walls. I do not guess about them. Several of the 2D brawlers are 2D anyway, so the problem does not apply to them.

## 1. Short answer: best ideas for Kai (ranked, my judgement)

1. **Dither-fade the thing that hides Kai (and tall near-edge props), instead of keeping tall things away.**
   Dither means the surface is drawn as a fine see-through pattern of dots. It looks like old hardware, so it suits PS1 style. Tall things south of Kai may then exist, and they fade when they block him. This removes the reason for most invisible walls. A "wall hides while Kai is behind it" cutaway is the same idea, so you already have the base. Effort: medium (a camera-to-Kai check plus a small shader tweak per material).
2. **Replace invisible walls with visible low barriers that really block.**
   Rails, planters, parked cars, bins, crates, water edges, hedges. Make the collision taller than the picture only by a little, and make the picture clearly read as "not passable". Wikipedia says visible barriers (stone walls, fences) are generally preferred over invisible walls. Effort: easy to medium (mostly art and level edits). Weak point: a player may still try to jump a 1 m rail.
3. **Soft push-back edge, with a visible edge cue.**
   Near the edge, slow Kai and push him gently back, and cancel jumps that would cross the line, instead of a hard stop. Add a marker such as a kerb line, painted line, shadow or glow. No game source found for this exact trick; it is common sense from the invisible-wall problem. Effort: easy.
4. **Silhouette of Kai through anything that hides him.**
   Draw Kai a second time, as a flat colour, only where something is in front of him. This is documented for Torchlight 2 style games. It is a good backup to idea 1. Effort: medium in Three.js (second pass or render-order trick).
5. **Make the camera work with the edge.**
   Raise or pull the camera slightly when Kai is near a south edge, or nudge it. Only weak support in sources (see Tunic and Mario below). Use as a last resort. Effort: medium, and risky for the "feel".

Suggested order to try: 2 first (cheap, visible), then 3, then 1 for the rooms and streets where you most need tall things.

## 2. Game by game

**Hades (Supergiant).** Found no source on camera, edges or occlusion. The only developer source found is a level designer's thread about wall kits: full cover (blocks shots and movement) and half cover (blocks movement only). So "low things that block walking but not shots" is a known building block. Source: https://threadreaderapp.com/thread/1311777010239193088 . Not about the camera.

**Death's Door (Acid Nerve).** Search found no developer statement on hiding walls. A review mention suggests some paths get hidden by the isometric view, so occlusion was not fully solved. Unsure. Source for the isometric choice: https://www.wikiwand.com/en/articles/Death's_Door_(video_game) . The Unity article on its environments did not give a clear answer in my search; I did not read it fully.

**Tunic.** Fixed isometric view with a true orthographic camera. The developer used this to hide secrets, and targeting an enemy shifts the camera, which can reveal hidden spots. So Tunic uses the camera itself as a design tool. Source: https://blog.unity.com/games/smoke-mirrors-and-scrolling-textures-behind-the-scenes-of-tunic . I did not find anything on fading or silhouettes in Tunic.

**Diablo II (and Diablo-style games).** A Blizzard forum post says that in original D2 most walls look transparent when your character is behind them, and that Diablo II Resurrected's new graphics mode makes them opaque instead (players complained). Source: https://us.forums.blizzard.com/en/d2r/t/in-d2r-graphics-certain-walls-arent-transparent-when-your-character-is-behind-them/160254 . A forum post also recalls D1 walls using dithered transparency; this is anecdotal. Nothing official found for Diablo III or IV. Unsure.

**Torchlight 2.** Draws the character as a silhouette when hidden. A Game Developer article describes the method: draw the level first, then draw the character again only where it is behind existing geometry, in a flat colour. Source: https://gamedeveloper.com/programming/rendering-silhouettes-for-concealed-objects . A forum thread asks for the same look: https://urho4d.github.io/t/torchlight-2-ish-occlusion-ghosting/109 .

**Path of Exile 2.** Only a player post: red enemy outlines help when your character is hidden behind something. Not an official statement. Source: https://steamcommunity.com/app/2694490/discussions/0/594008672803419938 .

**Super Mario 3D Land / 3D World, Captain Toad.** Iwata Asks: the team uses a "parallel" camera that keeps a set distance and direction from Mario, so players get lost less. I found nothing on how they handle level edges. Level edges are, as far as I can tell, not described anywhere in sources I found. Source: https://iwataasks.nintendo.com/interviews/wiiu/super-mario-3d-world/0/2 . Also, a 3D Land Q&A says a moving camera made some players queasy, so they fixed it: https://gamespot.com/articles/super-mario-3ds-yoshiaki-koizumi-qanda/1100-6319714/ .

**Crash Bandicoot.** The camera runs on a set path, so the team could pre-calculate what is visible (retro-reversing write-up). An invisible wall exists at the edge of the cut level Stormy Ascent (TCRF). So Crash used invisible walls too. Sources: https://retroreversing.com/crash-bandicoot , https://tcrf.net/Crash_Bandicoot .

**Shovel Knight: Specter of Torment (side-on, but a clear dev note).** Invisible "blockers" act as a collision ceiling that only turns on in adjacent rooms. Zooming out reveals them. Art also continues one tile past the screen edge so rooms never end abruptly. Source: https://www.yachtclubgames.com/blog/specter-of-torment-level-design-deep-dive-4-5 . The "art continues past the edge" idea applies to Kai too.

**Mercenaries: Playground of Destruction.** Guards its limits with deadly airstrikes instead of walls. Source: https://en.wikipedia.org/wiki/Invisible_wall . Not a fit for a brawler, but shows "make the edge a threat".

**Fighting Force, Dynamite Cop, Spyro, Ape Escape, Sifu, Absolver, God Hand, Astro Bot, Bastion, Transistor, Hades camera, Streets of Rage 4, River City Girls, Double Dragon Gaiden, Shredder's Revenge.** No usable developer source found. I will not claim anything about them. A video review of each (watching the near edge in play) would be the next step if you want it.

**Indie devlogs (not famous games, but they describe real fixes).**
- A top-down game lists three ways to stop walls hiding the hero: open levels with no big blockers, hide blocking objects by layer (may look poor), or a see-through dissolve shader (looks best, most work). Source: https://purplanestudio.itch.io/heist-against-heretics/devlog/370116/top-down-view-and-character-obstruction
- Another devlog fades a wall out when it blocks, but leaves a faint partial fade as the player gets near, so they know the wall is there. Each wall needs setup. Source: https://tonycooper.itch.io/penitence/devlog/385977/fading-walls

## 3. Techniques

**Dither fade near the camera or over the player.** Used by: A Hat in Time (a community tutorial recreates its dither fade; it is not the developer's own write-up: https://forums.unrealengine.com/t/a-hat-in-time-camera-dithering-object-fade-unreal-engine-4-tutorial/101909 ), old Diablo walls (anecdotal). Pros: cheap, looks retro, no sorting problems with see-through surfaces. Cons: can look noisy; needs a shader change.

**Cutaway or wall hide while the player is behind.** Used by: Diablo II style games, the devlogs above. Pros: you already have it. Cons: abrupt pop if not faded; per-wall setup.

**Silhouette through walls.** Used by: Torchlight 2 (article above). Pros: Kai is never lost, even with a full wall in front. Cons: extra draw pass; flat colour can look un-PS1 unless tinted to match.

**Visible barriers.** Recommended by Wikipedia over invisible walls. Pros: honest and readable. Cons: has to be low (camera rule) so it may look jumpable; a slightly taller hidden collision is a small cheat.

**Invisible walls / blockers.** Used by: Crash (Stormy Ascent), Shovel Knight (ceilings). Pros: simple. Cons: players hit them and it feels cheap (your problem). If kept, hide them behind a visible cue.

**Threat or hazard edge.** Used by: Mercenaries. Pros: no wall at all. Cons: changes the game feel; needs story reasons.

**Camera tricks.** Fixed parallel camera (Mario 3D Land / 3D World), orthographic and target shift (Tunic), set-path camera (Crash). Pros: controls what the player sees. Cons: a moving camera can upset some players (the 3D Land Q&A above); changes your camera rule.

**Soft push-back, edge markers, art past the edge.** No direct game source except the "extend art past the edge" note from Shovel Knight. Treat as my own suggestions.

## Gaps

Searching did not reach GDC talks on this topic. If you want certainty, the next step is to watch gameplay of Hades, Death's Door, Tunic and Streets of Rage 4 and note what the near edge looks like, or search GDC Vault directly.
