#!/bin/bash
# Packs the synced clips (assets/mocap/manifest.json) into assets/mocap/clips.json for the online build.
# Needs the local "games" server on 5310. Run from anywhere:  bash games/kai-stunts/tools/bake-mocap.sh
set -e
HERE="$(cd "$(dirname "$0")/.." && pwd)"
JOBS="$(mktemp -t kai-bake).json"
cat > "$JOBS" <<JSON
[
 {"url": "http://localhost:5310/kai-stunts/tools/bake-mocap.html", "wait": 1200},
 {"js": "while (!window.__bake) await new Promise(r => setTimeout(r, 100)); return await window.__bake();", "save": "$HERE/assets/mocap/clips.json"}
]
JSON
node "$HERE/tools/shot.mjs" 640 360 "$JOBS"
rm -f "$JOBS"
