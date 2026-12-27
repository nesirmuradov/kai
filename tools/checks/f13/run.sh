#!/bin/bash
# Plan 13 checks: poles and ropes (the lab's swing rigs, the clip-name rule, and the areas' placed ones).
cd "$(dirname "$0")/../../.."
rm -f tools/checks/f13/r-*.json tools/checks/f13/job-*.json
node tools/checks/f13/mkswing.mjs
for f in tools/checks/f13/job-*.json; do
  perl -e 'alarm 240; exec @ARGV' node tools/shot.mjs 1280 720 "$f" > /dev/null 2>&1
done
node tools/checks/sum.mjs tools/checks/f13
