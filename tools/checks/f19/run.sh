#!/bin/bash
# Plan 19 checks: each hazard in the lab (warning, damage, thugs), the fireworks chain, the rules in the areas.
cd "$(dirname "$0")/../../.."
rm -f tools/checks/f19/r-*.json tools/checks/f19/job-*.json
node tools/checks/f19/mkhazards.mjs
for j in timed floors fireworks area1 area2 area3; do (perl -e 'alarm 200; exec @ARGV' node tools/shot.mjs 1280 720 tools/checks/f19/job-$j.json > /dev/null 2>&1) & while [ $(jobs -r | wc -l) -ge 4 ]; do sleep 1; done; done
wait
pkill -f "user-data-dir=.*kai-shot-" 2>/dev/null
node tools/checks/sum.mjs tools/checks/f19
