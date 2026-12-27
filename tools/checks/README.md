# The old checks

These are the scripted checks the Orca builders wrote for each area on 12 Dec 2026. They lived only in git-ignored `.shots/` folders, some of them in Orca worktrees, so they were copied here on 12 Dec to keep them safe.

## What's here
- `a1/` — Area 1: the main route, the seal routes, the return loop, leaks and the shaft (76 checks), plus `mkreview.mjs` (21 checks from review round 1).
- `a2/` — Area 2: physics routes and seals, the main path and missions, the return loop, a camera survey (104 checks), plus `mkreview.mjs` (31 checks).
- `r2/` — extra Area 2 checks from its review.
- `a3/` — Area 3: 121 checks.
- `s2/` — the lab: platforms, planks, ring-outs, guard and parry, props, enemy kinds, Leung (74 checks).
- `rv2/` — probes from the shared-engine review.
- `s5/` — layout shots for the unfinished menus.

## How they work
1. Each `mk*.mjs` writes a job file (a `.json`) next to itself.
2. `node tools/shot.mjs 1280 720 <job>.json` plays the job in headless Chrome, silently, and saves results.
3. A small script (`summary.js`, `show.js` or `sum.js`) prints the passes and fails.
4. `a1/runall.sh` and `a2/runall.sh` do all of that for their area.

They need the game served at `http://localhost:5310/kai-stunts/` (the "games" entry in `AI builds/.claude/launch.json`).

## What was changed when they were copied
- Paths that said `.shots/` now say `tools/checks/`.
- Addresses on ports 5340 to 5370 (the Orca worktrees' own servers) now point at `http://localhost:5310/kai-stunts/index.html`.
- `runall.sh` now steps up three folders instead of two.
- Job files, pictures and logs they write are git-ignored.

## Status: all rerun from this folder on 12 Dec, on branch `build/features`
- **Area 1:** 78 pass, 0 fail.
- **Area 2:** 104 pass, 0 fail.
- **Area 3:** 121 pass, 0 fail.
- **Lab:** 74 pass, 0 fail.
- Not rerun: the review sets (`a1/mkreview.mjs`, `a2/mkreview.mjs`, `r2/`, `rv2/`) and the menu layout shots (`s5/`). They may need a small path fix.

## The commands that were used
Run them from the game folder, with the game served on port 5310.
- **Area 1:** `for m in mkroute mkroute2 mkflow mkleak mkshaft mkseals; do node tools/checks/a1/$m.mjs; done`, then `bash tools/checks/a1/runall.sh`.
- **Areas 2 and 3:** `bash tools/checks/run-areas-2-3.sh` (or `bash tools/checks/run-area-3.sh` for Area 3 alone).
- **Lab:** `node tools/checks/s2/mklab.mjs; node tools/checks/s2/mkextra.mjs`, then `node tools/shot.mjs 1280 720 tools/checks/s2/lab.json` and the same for `extra.json`, then `node tools/checks/s2/sum.js`.

## Two things to know
- **The last step of some jobs is a screenshot, and it can hang.** Area 1's `route2` job did: its results were already saved, but the process had to be stopped by hand. `run-areas-2-3.sh` gives each job 7 minutes for this reason. `a1/runall.sh` has no such limit yet.
- **One lab check is sensitive to timing.** "Leung phase 1: his punch can be parried" failed once and passed on the next run with no change to the game. If it fails, run it again before looking for a bug.
- **The browser can keep old files.** After switching branches, a page can load a stale module and show a black screen with an error about a missing export. The headless checks don't have this problem (they use a fresh profile). In a normal browser, reload without the cache.

## Since build step 0 (12 Dec)
- **One runner:** `bash tools/checks/run-all.sh` (about 6 minutes) runs Area 1, Areas 2 and 3, the lab (alone, with one retry for the random Leung parry check), then every `f*/run.sh`. Results go to `last-run.txt`. `run-all.sh old` and `run-all.sh new` run half.
- **`&noextras`:** the old area checks load without the extra thugs (step 0, `extras.js`), because they count every thug alive as fighting. The extras have their own checks in `f00`.
- **Area 1 route:** its first row now starts from the old start point (the area starts at the west end since step 0).
- **Area 2 survey:** the floor scan pins the crane at its home stop (it used to fail on timing alone).
- **`sum.mjs`:** `node tools/checks/sum.mjs tools/checks/f02` prints any feature folder's passes and fails (every `r-*.json` in it).
- **`f00/mkperf.mjs`:** frame rate and size per area; run it before and after a feature.

## For new features
Add each feature's checks here in its own folder, in the same style, and add them to one `run-all.sh` so everything can be rerun with one command.
