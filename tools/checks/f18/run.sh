#!/bin/bash
# Plan 18 checks: movers in the lab (push, no crush, hurt with a bell, belts) and in the three areas.
cd "$(dirname "$0")/../../.."
rm -f tools/checks/f18/r-*.json tools/checks/f18/job-*.json
node tools/checks/f18/mkmovers.mjs; node tools/checks/f18/mkareas.mjs
for j in tools/checks/f18/job-*.json; do (perl -e 'alarm 240; exec @ARGV' node tools/shot.mjs 1280 720 "$j" > /dev/null 2>&1) & done
wait
pkill -f "user-data-dir=.*kai-shot-" 2>/dev/null
node tools/checks/sum.mjs tools/checks/f18
