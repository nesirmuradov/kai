# 24 — Rain on the last fight, then sunrise (idea 48)

**Size:** medium. **Depends on:** plan 01 for what follows. **Feeds:** the reveal.

## What you asked for
Rain during the last boss fight. After the fight the sun rises. The last battle is high up.

## The height
The final deck already stands at 16.5 m, the highest floor in the game, with the crane frame above it at 19.65 m, so the place is right. To make it feel high:
- Lower the far skyline so roofs and lit windows are seen below the deck's edge.
- Add drifting cloud wisps below deck level and a red aircraft light on the crane top.
- During the lift ride up, the camera tilts 8° lower for a moment to show the drop.

## The rain
- **When:** the first drops fall as the crane lift starts to rise. Full rain by the time Leung's name shows.
- **Look, in the PS1 style:** about 160 thin streaks drawn near the camera, slanted by the wind; small ring splashes on the deck (30 at a time); a wet shine on the floor made by a slow-moving highlight texture; darker fog.
- **Lightning:** one flash (the lights jump bright for 2 frames) and thunder 0.6 s later, at each of Leung's phase changes. No other time, so it means something.
- **Sound:** a rain loop, quieter under the music, plus single drips on metal.
- **Play:** the rain is for mood. The only rule change is that slides go 15% further on the wet deck. No lightning damage, no slipping. The boss fight stays as tuned.
- Kai and Leung get a simple wet look: slightly darker clothes and a highlight.

## The sunrise
- **Starts** on the final blow. The rain thins to nothing over 4 s.
- **Over the next 12 s:** the sky goes from night blue through violet and pink to pale gold. The area already has a dawn fog colour (`dawnFog`) to head for.
- **The sun** comes up low on the east side (the right of the screen), behind the skyline. Light now comes from the right and is warm; shadows stretch left.
- Street lamps and neon switch off one by one. The moon fades.
- The wet deck steams a little and glints.
- Music: the boss track ends on the final blow; a quiet morning theme fades in.
- The player has control during the sunrise. The third tin drops when Leung falls and waits, glowing.

## Then
Picking up the tin starts the reveal (plan 01, part 2). Clue 8 pays off there: the rain fell only on the deck because it came from rain towers.

## Rules and edge cases
- The rain is drawn only while the camera is in the final deck's zone or on the lift.
- If the player rides the lift back down mid-fight (the game allows "ride back up when you are ready"), the rain stays on; the fight's own reset rules apply.
- A restart during the fight restarts the rain at full, not the drizzle.
- The sunrise can't be interrupted: after the final blow nothing can hurt Kai.
- If the player waits and doesn't pick up the tin, the morning simply stays. After 60 s Mei says: "KAI? THE TIN."
- Rain streaks are drawn before the dither pass, so they get the same 15-bit look.
- Frame rate: streaks and splashes are two single meshes updated in place. Budget 700 vertices.
- "IMPACT: LOW" (plan 04) turns the lightning flash into a soft glow.
- In film mode the rain towers are visible at the deck's corners from the start.

## Engine work
- `src/game/weather.js` (new): rain, splashes, lightning, the sky and light change over time.
- `rooftops-runtime.js`: start and stop points.
- `builder.js` `setLighting`: allow the light values to be blended over time (today they're set once).
- `ps1/textures.js`: the wet highlight and a 3-step sky.

## Done when
- Rain starts on the lift and is full at the boss intro.
- Lightning fires exactly twice, at the two phase changes.
- After the final blow: rain gone in 4 s, full morning in 12 s, lamps off, sun on the right.
- 60 fps holds on the deck in full rain with Leung and two helpers.

## As built (13 Dec 2026, build step 19)
- **`src/game/weather.js`** (Area 3 only), hooked into the rooftops runtime at the lift, the duel start, Leung's phase changes, the final blow and a restart.
- **Rain:** the first drops as the crane lift starts to rise, full by the time Leung's name shows. 160 streaks in a box round the camera (one line mesh) and 30 ring splashes on the deck (one mesh): 440 vertices together. A slow-moving wet shine on the deck, darker fog, Kai and Leung 22% darker (wet), a rain loop and drips (quiet under the music). Drawn only while Kai is on the lift or the deck. A restart during the fight brings it back at full; riding back down keeps it on. The one rule change: slides go 15% further on the wet deck (a slide lasts a fixed 0.95 s, so its slow-down eases 26%).
- **Lightning:** only at Leung's two phase changes: everything jumps bright for 2 frames (a shared `uBolt` in the PS1 material) and thunder follows 0.6 s later.
- **Sunrise:** on the final blow the rain thins to nothing in 4 s (on the game clock) and the sun comes up over 12 s: the sky through violet and pink to pale gold, brightest low in the east; a sun disc rises on the right, behind the skyline; a warmer, brighter light over everything (a shared `uTint`, since the level's light is baked into its vertices) and the character light from the right; the neon and lamps off one by one; the moon gone; a little steam. Nothing can hurt Kai from then on. The boss track stops for a `morning` track, which plays if `assets/music/morning.mp3` exists (none yet: silence until then). After 60 s with the tin still waiting, Mei says "KAI? THE TIN."
- **The height:** the far skyline is now no taller than 14 m (below the 16.5 m deck), six cloud wisps drift at 11 to 13.5 m round the summit, a red light blinks on the crane, and the camera dips 8 degrees on the ride up.
- **Film mode:** four rain towers (a pipe and a sprinkler bar) stand at the deck's corners from the start (hidden when film mode is off; the reveal, plan 01 part 2, shows them).
- **Not built:** the "IMPACT: LOW" soft flash (plan 04 isn't built yet).
- **Checked (headless, silent):** `tools/checks/f24` 12 pass: no rain before the lift, the first drops as it rises, drawn on the lift; the 8 degree dip; full rain at the boss intro; the wet look; the slide 15% further; lightning exactly twice, at phases 2 and 3; 60 fps in full rain with Leung and his two helpers (440 vertices); a restart brings the rain back at full; rain gone in 4 s and full morning at 12 s; lamps off, the sun up on the right of the screen; nothing hurts Kai after the final blow; Mei's line after 60 s.
