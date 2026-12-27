#!/bin/bash
# Plan 07 checks (the lab): the rising kick, who can be launched, the jump-cancel, the air punches and the
# spike, the drop kick ender, one launch per stand-up, a low ceiling, the water and the hit-stops.
cd "$(dirname "$0")/../../.."
rm -f tools/checks/f07/r-*.json tools/checks/f07/job-*.json
node tools/checks/f07/mkjuggle.mjs
for f in tools/checks/f07/job-*.json; do
  perl -e 'alarm 420; exec @ARGV' node tools/shot.mjs 1280 720 "$f" > /dev/null 2>&1
done
node tools/checks/sum.mjs tools/checks/f07
