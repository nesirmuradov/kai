#!/bin/bash
# 18 Dec 2026: the new keys and the mouse.
cd "$(dirname "$0")/../../.."
rm -f tools/checks/fkeys/r-*.json
node tools/checks/fkeys/mk.mjs
perl -e 'alarm 300; exec @ARGV' node tools/shot.mjs 960 540 tools/checks/fkeys/keys.json > /dev/null 2>&1
node tools/checks/sum.mjs tools/checks/fkeys
