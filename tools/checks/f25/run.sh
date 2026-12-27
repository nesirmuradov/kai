#!/bin/bash
# Plan 25 checks: Auntie Lan's stall.
cd "$(dirname "$0")/../../.."
rm -f tools/checks/f25/r-*.json tools/checks/f25/job-*.json
node tools/checks/f25/mkshop.mjs
for f in tools/checks/f25/job-*.json; do
  perl -e 'alarm 420; exec @ARGV' node tools/shot.mjs 1280 720 "$f" > /dev/null 2>&1
done
node tools/checks/sum.mjs tools/checks/f25
