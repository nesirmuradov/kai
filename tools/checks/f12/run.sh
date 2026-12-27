#!/bin/bash
# Plan 12 checks: bouncers (the lab row, and each placed bouncer in the areas).
cd "$(dirname "$0")/../../.."
rm -f tools/checks/f12/r-*.json tools/checks/f12/job-*.json
node tools/checks/f12/mkbounce.mjs
for f in tools/checks/f12/job-*.json; do
  perl -e 'alarm 240; exec @ARGV' node tools/shot.mjs 1280 720 "$f" > /dev/null 2>&1
done
node tools/checks/sum.mjs tools/checks/f12
