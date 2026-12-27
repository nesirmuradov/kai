# Map design with ChatGPT or Claude

One folder per area. Each folder has a `brief.md` to paste into ChatGPT or Claude.

**The loop**
1. Paste `brief.md` (everything below its line) into ChatGPT or Claude.
2. Save its text answer as `answer.md` and the picture as `map.png` in the same folder.
3. Ask Claude Code to check it. That means drawing the map from the numbers, testing every jump against Kai's real limits (`src/config.js`), checking the camera, and listing problems.
4. Fix it with the outside AI if needed, then the checked map goes into `plans/0X-hub-*.md`.

**Areas**
- `01-backstreets/`: brief ready (11 Dec). Builds around the street corner that's already made.
- `02-harbor/`: brief ready (11 Dec). New area: restaurant, kitchen, warehouse, pier.
- `03-rooftops/`: brief ready (11 Dec). New area: climbs north and up to the crane deck and the final boss.

Kai's limits in the brief come from `src/config.js` and `src/game/player.js` (11 Dec). If those numbers change, update the briefs.
