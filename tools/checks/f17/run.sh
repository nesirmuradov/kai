#!/bin/bash
# Plan 17 checks: the neon sign that breaks loose (the lab rig and the Area 1 shop sign).
cd "$(dirname "$0")/../../.."
rm -f tools/checks/f17/r-*.json tools/checks/f17/job-*.json
node tools/checks/f17/mksign.mjs
for f in tools/checks/f17/job-*.json; do
  perl -e 'alarm 240; exec @ARGV' node tools/shot.mjs 1280 720 "$f" > /dev/null 2>&1
done
node tools/checks/sum.mjs tools/checks/f17
