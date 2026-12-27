#!/bin/bash
# Plan 22 checks: the train top (hazards, ring-out, checkpoints, the whole ride, fps).
cd "$(dirname "$0")/../../.."
rm -f tools/checks/f22/r-*.json tools/checks/f22/job-*.json
node tools/checks/f22/mktrain.mjs
for j in hazards ring ride; do (perl -e 'alarm 240; exec @ARGV' node tools/shot.mjs 1280 720 tools/checks/f22/job-$j.json > /dev/null 2>&1) & done
wait
perl -e 'alarm 100; exec @ARGV' node tools/shot.mjs 1280 720 tools/checks/f22/job-fps.json > /dev/null 2>&1
pkill -f "user-data-dir=.*kai-shot-" 2>/dev/null
node tools/checks/sum.mjs tools/checks/f22
