#!/bin/bash
# The car chase ("Under the bridge, then over it"). KAI_BASE: another address for the game (base.mjs).
cd "$(dirname "$0")/../../.."
rm -f tools/checks/fchase/r-*.json tools/checks/fchase/job-*.json tools/checks/fchase/cost-*.json
node tools/checks/fchase/mk.mjs
one() { for t in 1 2; do perl -e 'alarm 300; exec @ARGV' node tools/shot.mjs 1280 720 tools/checks/fchase/job-$1.json > tools/checks/fchase/$1.log 2>&1; [ -f tools/checks/fchase/r-$1.json ] && break; done; }
for set in "run hold each people" "rules warn geo walls"; do for j in $set; do one $j & done; wait; done
perl -e 'alarm 200; exec @ARGV' node tools/shot.mjs 1280 720 tools/checks/fchase/job-cost.json > /dev/null 2>&1
node tools/checks/fchase/cost.mjs
node tools/checks/sum.mjs tools/checks/fchase
