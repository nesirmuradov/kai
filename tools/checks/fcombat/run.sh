#!/bin/bash
# Combat pillar checks (plans/pillars/combat.md): punches land, the tell, guard and parry, danger, the attack buffer, the shiver.
cd "$(dirname "$0")/../../.."
rm -f tools/checks/fcombat/r-*.json tools/checks/fcombat/job-*.json
node tools/checks/fcombat/mkcombat.mjs
for f in tools/checks/fcombat/job-*.json; do
  perl -e 'alarm 300; exec @ARGV' node tools/shot.mjs 1280 720 "$f" > /dev/null 2>&1
done
node tools/checks/sum.mjs tools/checks/fcombat
