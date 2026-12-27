#!/bin/bash
# Plan 04 checks: stronger hits.
cd "$(dirname "$0")/../../.."
rm -f tools/checks/f04/r-*.json tools/checks/f04/job-*.json
node tools/checks/f04/mkimpact.mjs
for f in tools/checks/f04/job-*.json; do
  perl -e 'alarm 300; exec @ARGV' node tools/shot.mjs 1280 720 "$f" > /dev/null 2>&1
done
node tools/checks/sum.mjs tools/checks/f04
