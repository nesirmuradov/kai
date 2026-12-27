#!/bin/bash
# The OpenGame jam entry: games/kai-opengame/build is the online build (make-upload.sh) with the entry's own credits file.
# Then, from games/kai-opengame: opengame check . ; opengame deploy . (only with the user's yes, every time)
set -e
HERE="$(cd "$(dirname "$0")/.." && pwd)"; ENTRY="$(dirname "$HERE")/kai-opengame"
bash "$HERE/tools/make-upload.sh" > /dev/null
mkdir -p "$ENTRY"; rm -rf "$ENTRY/build"; cp -R "$(dirname "$HERE")/kai-stunts-upload" "$ENTRY/build"; rm -f "$ENTRY/build/README.md"
cat > "$ENTRY/build/CREDITS.txt" <<'T'
KAI: MIDNIGHT FIST
A browser brawler made for OpenGame Game Jam #1. Started on 11 December 2026.

Made in code for this game: the characters, levels, textures, lighting, story, menus and the 1999 console look, with AI coding tools.
Music and recorded sound effects: made with ElevenLabs. Some sound effects are made in code.
Animation: Adobe Mixamo motion clips, used under Mixamo's terms, and hand-posed moves made in code.
Library: three.js (MIT licence, see lib/three/LICENSE).
T
echo "Built $ENTRY/build ($(du -sh "$ENTRY/build" | cut -f1), $(find "$ENTRY/build" -type f | wc -l | tr -d ' ') files)"
