#!/bin/bash
# Plan 03 checks: placement, every kind, the rules, drops, fps, wreckage; and the old routes with everything broken.
cd "$(dirname "$0")/../../.."
rm -f tools/checks/f03/r-*.json tools/checks/f03/broken-*.json tools/checks/f03/job-*.json
node tools/checks/f03/mkbreak.mjs
for m in a1/mkroute a1/mkroute2 a1/mkseals a1/mkshaft a1/mkleak a2/mkphys a2/mkflow a3/mkphys a3/mkflow; do node tools/checks/$m.mjs > /dev/null 2>&1; done
node tools/checks/f03/mkbroken.mjs
node tools/checks/f03/mkhide.mjs
# the fps job runs alone (it measures real frames); the rest side by side, four at a time
for j in tools/checks/f03/job-*.json; do
  case "$j" in *job-fps.json) continue;; esac
  (perl -e 'alarm 420; exec @ARGV' node tools/shot.mjs 1280 720 "$j" > /dev/null 2>&1) &
  while [ $(jobs -r | wc -l) -ge 4 ]; do sleep 1; done
done
wait
perl -e 'alarm 120; exec @ARGV' node tools/shot.mjs 1280 720 tools/checks/f03/job-fps.json > /dev/null 2>&1
pkill -f "user-data-dir=.*kai-shot-" 2>/dev/null
node tools/checks/f03/sumbroken.mjs > /dev/null
node tools/checks/sum.mjs tools/checks/f03
