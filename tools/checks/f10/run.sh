#!/bin/bash
# Plan 10 checks: the entrances in the lab, their rules, every placed group in the three areas, and where
# each was placed.
cd "$(dirname "$0")/../../.."
rm -f tools/checks/f10/r-*.json tools/checks/f10/job-*.json
node tools/checks/f10/mkenter.mjs
for f in tools/checks/f10/job-*.json; do
  perl -e 'alarm 420; exec @ARGV' node tools/shot.mjs 1280 720 "$f" > /dev/null 2>&1
done
node tools/checks/sum.mjs tools/checks/f10
