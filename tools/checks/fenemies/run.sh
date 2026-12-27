#!/bin/bash
# Enemies pillar checks: reach, boss poise, fair windows (the answer bot), Leung's rules, the Twins.
# (No pkill here: other runs on the same machine keep their browsers.)
cd "$(dirname "$0")/../../.."
rm -f tools/checks/fenemies/r-*.json tools/checks/fenemies/job-*.json
node tools/checks/fenemies/mkchecks.mjs
for f in tools/checks/fenemies/job-*.json; do
  perl -e 'alarm 420; exec @ARGV' node tools/shot.mjs 1280 720 "$f" > /dev/null 2>&1
done
node tools/checks/sum.mjs tools/checks/fenemies
