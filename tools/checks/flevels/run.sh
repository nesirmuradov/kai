#!/bin/bash
# Levels pillar checks (plans/pillars/levels.md): the guide in Areas 1 to 3. (The chase's old middle went with the old
# street on 18 Dec 2026: its checks are in fchase now.)
cd "$(dirname "$0")/../../.."
rm -f tools/checks/flevels/r-*.json tools/checks/flevels/job-*.json
node tools/checks/flevels/mkguide.mjs
for j in tools/checks/flevels/job-*.json; do (perl -e 'alarm 300; exec @ARGV' node tools/shot.mjs 1280 720 $j > /dev/null 2>&1) & done
wait
node tools/checks/sum.mjs tools/checks/flevels
