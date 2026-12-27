#!/bin/bash
# Plan 08 checks: the seal ladder, each new move in the lab, the moves locked on a fresh save, and the old
# mission flows rerun with every move unlocked (?allmoves).
cd "$(dirname "$0")/../../.."
for a in a1 a2 a3; do node tools/checks/$a/mkflow.mjs > /dev/null 2>&1; done
rm -f tools/checks/f08/r-*.json tools/checks/f08/job-*.json tools/checks/f08/flowall-*.json
node tools/checks/f08/mkmoves.mjs
for f in tools/checks/f08/job-*.json; do
  perl -e 'alarm 420; exec @ARGV' node tools/shot.mjs 1280 720 "$f" > /dev/null 2>&1
done
node tools/checks/f08/sumflows.mjs
node tools/checks/sum.mjs tools/checks/f08
