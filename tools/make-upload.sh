#!/bin/bash
# Builds games/kai-stunts-upload: only what the online game needs.
#  - minified three.js, the game code, the baked clips (assets/mocap/clips.json), the music and the sounds
#  - no raw Mixamo FBX files, no tools, no notes
# Then deploy from "AI builds":  npx --yes wrangler@4.160.0 deploy -c games/kai-stunts/wrangler.jsonc
set -e
HERE="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$(dirname "$HERE")/kai-stunts-upload"
[ -f "$HERE/assets/mocap/clips.json" ] || { echo "Bake the clips first: bash tools/bake-mocap.sh"; exit 1; }
rm -rf "$OUT"
mkdir -p "$OUT/lib/three" "$OUT/assets/mocap"
cp -R "$HERE/src" "$OUT/src"
cp -R "$HERE/lib/three/addons" "$OUT/lib/three/addons"
cp "$HERE/lib/three/three.module.min.js" "$HERE/lib/three/three.core.min.js" "$HERE/lib/three/LICENSE" "$OUT/lib/three/"
cp "$HERE/assets/mocap/clips.json" "$OUT/assets/mocap/"
# (build step 31: the user's music and sound files; kick.mp3 is a copy of block.mp3 and is not used)
mkdir -p "$OUT/assets/music" "$OUT/assets/sound"
cp "$HERE"/assets/music/*.mp3 "$OUT/assets/music/"
find "$HERE/assets/sound" -name '*.mp3' ! -name 'kick.mp3' -exec cp {} "$OUT/assets/sound/" \;
cp "$HERE/README.md" "$OUT/"
STAMP="$(date +%Y%m%d%H%M)"
sed -e 's#./lib/three/three.module.js#./lib/three/three.module.min.js#' \
    -e "s#src/main.js?v=[0-9]*#src/main.js?v=$STAMP#" "$HERE/index.html" > "$OUT/index.html"
find "$OUT" -name '.DS_Store' -delete
echo "Built $OUT ($(du -sh "$OUT" | cut -f1))"
find "$OUT" -type f | sed "s#$OUT/##" | sort
