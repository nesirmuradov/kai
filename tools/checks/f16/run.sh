#!/bin/bash
# Plan 16 checks: the bamboo scaffold (the lab run and the Area 3 run).
cd "$(dirname "$0")/../../.."
rm -f tools/checks/f16/r-*.json tools/checks/f16/job-*.json
node tools/checks/f16/mkscaffold.mjs
for f in tools/checks/f16/job-*.json; do
  perl -e 'alarm 240; exec @ARGV' node tools/shot.mjs 1280 720 "$f" > /dev/null 2>&1
done
node tools/checks/sum.mjs tools/checks/f16
