#!/bin/bash
# Plan 23 checks: the three mini-bosses (the Lion, the Head Chef, Hook).
cd "$(dirname "$0")/../../.."
node tools/checks/f23/mkbosses.mjs
rm -f tools/checks/f23/r-*.json
for j in lion lionlose chef chefparry chefparry2 hook hooklose camlion camchef camhook; do
  perl -e 'alarm 240; exec @ARGV' node tools/shot.mjs 1280 720 tools/checks/f23/job-$j.json > /dev/null 2>&1
done
node tools/checks/sum.mjs tools/checks/f23
