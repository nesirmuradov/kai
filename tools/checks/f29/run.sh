#!/bin/bash
# Build step 30 checks: every fight, keys only.
cd "$(dirname "$0")/../../.."
rm -f tools/checks/f29/r-*.json tools/checks/f29/job-*.json
node tools/checks/f29/mkfights.mjs
for f in tools/checks/f29/job-*.json; do
  perl -e 'alarm 600; exec @ARGV' node tools/shot.mjs 1280 720 "$f" > /dev/null 2>&1
done
node tools/checks/sum.mjs tools/checks/f29
