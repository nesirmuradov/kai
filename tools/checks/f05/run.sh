#!/bin/bash
# Plan 05 checks (the lab): the slow-motion finish.
cd "$(dirname "$0")/../../.."
rm -f tools/checks/f05/r-*.json tools/checks/f05/job-*.json
node tools/checks/f05/mkslowmo.mjs
for f in tools/checks/f05/job-*.json; do
  perl -e 'alarm 300; exec @ARGV' node tools/shot.mjs 1280 720 "$f" > /dev/null 2>&1
done
node tools/checks/sum.mjs tools/checks/f05
