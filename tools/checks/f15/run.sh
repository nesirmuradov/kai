#!/bin/bash
# Plan 15 checks: the 15 daredevil spots (good, early and no press, camera, end point, bonus), the rules, the menu.
cd "$(dirname "$0")/../../.."
rm -f tools/checks/f15/r-*.json tools/checks/f15/job-*.json
node tools/checks/f15/mkspots.mjs
for f in tools/checks/f15/job-*.json; do
  perl -e 'alarm 400; exec @ARGV' node tools/shot.mjs 1280 720 "$f" > /dev/null 2>&1
done
node tools/checks/sum.mjs tools/checks/f15
