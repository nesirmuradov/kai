# Plan 33: jump attacks, story scenes, a tutorial, tidy menus and a new chase (18 Dec 2026)

## The user's request, made clearer
1. **Three different jump attacks.** Jump then J: a new flying punch, rebuilt frame by frame from the user's video (no clip exists). Jump then tap K: today's jump kick, unchanged. Jump then hold K: the new `Flying Bicycle Kick` clip.
2. **Story scenes at the start and end of every level** (Area 1, the chase, Area 2, the train, Area 3), in one style, telling one story that makes sense from start to finish. Skippable.
3. **A tutorial screen** the first time Area 1 starts. The same moves can be looked up later in the menu.
4. **Menus in order.** A short Esc menu; every setting under SETTINGS.
5. **A new chase map**, based on the alternative one (`kai-maps-alt`, "under the bridge, then over it"), but narrower and properly dressed. Nothing that looks wrong, such as a car driving through a building.

Rules that stay: no film words before the ending; nothing tall on the camera's side; old checks change only on purpose; no Co-Authored-By; nothing goes online until asked.

## 1. Jump attacks
- The video (56 frames, 0.98 s) is a "superman punch": push off the left foot, right knee drives up while the left hand feints (frames 8-20), then the right leg kicks back as the right fist shoots out (27-37), landing on the left foot with both hands back in guard (39-56).
- Built as a real clip in code from key poses on the Mixamo skeleton (`src/anim/flying-punch.js`), then treated like any other clip. Checked side by side with the video.
- J in the air: 2 damage, a short lunge, lands on his feet (no knockdown: punches don't put people down). On a launched thug J stays the juggle.
- K in the air starts the drop kick at once; still held after about 0.13 s it becomes the bicycle kick: two kicks, the second knocks down, lands on his feet.

## 2. Story scenes (`src/game/cutscene.js`, `src/game/story.js`)
One look: black bars, close cameras in the real level, a name and a line at the bottom, SPACE to skip. 8 to 20 seconds each.

| Scene | What happens |
|---|---|
| Area 1 start | Hong Kong, 1999. Red Fist men pull Uncle Wing out of his tea shop; Leung has the three red tins (the street's deeds). Kai is too late. Mei calls on the radio. |
| Area 1 end | Kai has tin 1. Headlights: a black car. |
| Chase start | The engine roars, Kai looks back and runs. |
| Chase end | The car is stuck in the truck. Kai sees the Golden Dragon, the gang's kitchen. Wing is behind it. |
| Area 2 start | Kai walks into the dining room; two men stand up. |
| Area 2 end | Wing is free with tin 2. Leung has the last tin, up on the roofs; the night train goes there. |
| Train start | Kai lands on the roof of the train. |
| Train end | He's across on the tower and looks up at the neon roofs. |
| Area 3 start | Leung waits at the top with tin 3. |
| Area 3 end | The ending already in the game. |

## 3. Tutorial and moves page
One screen, used twice: Kai shows the chosen move live on the left, the moves and their keys are on the right.
- First time in Area 1, after the opening scene: six short lessons, SPACE for the next, ESC to skip. Remembered in the save.
- MOVES in the title menu and the Esc menu: every move, with the locked ones and the seals they need.

## 4. Menus
- **Esc:** RESUME, RESTART CHECKPOINT, MOVES, CHALLENGES (the daredevil spots), SETTINGS, MAIN MENU.
- **Title:** CONTINUE, NEW GAME, AREA SELECT, AUNTIE LAN'S STALL (clothes inside), MOVES, SETTINGS, and EXTRAS after the ending (dojo, ending).
- **SETTINGS:** SOUND (music, sounds), PICTURE (PS1 look, VCR, hit effects), GAME (slow motion, chatter, film mode after the ending), CONTROLS.

## 5. The chase
Same route as the alternative map, streets about 8 m wide instead of 12, sides filled with stalls, parked vans, signs and lamps. Every car path is measured against every wall (a check), and the crossing car comes out of one side street and goes into another.
