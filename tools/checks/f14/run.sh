#!/bin/bash
# Plan 14 checks: zip lines (the lab's 25 m line, the clip-name rule, and each placed line in the areas).
cd "$(dirname "$0")/../../.."
rm -f tools/checks/f14/r-*.json tools/checks/f14/job-*.json
node tools/checks/f14/mkzip.mjs
for f in tools/checks/f14/job-*.json; do
  perl -e 'alarm 240; exec @ARGV' node tools/shot.mjs 1280 720 "$f" > /dev/null 2>&1
done
node tools/checks/sum.mjs tools/checks/f14
