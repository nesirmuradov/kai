#!/bin/bash
# Plan 26 checks: Kai's outfits.
cd "$(dirname "$0")/../../.."
rm -f tools/checks/f26/r-*.json tools/checks/f26/job-*.json
node tools/checks/f26/mkclothes.mjs
for f in tools/checks/f26/job-*.json; do
  perl -e 'alarm 420; exec @ARGV' node tools/shot.mjs 1280 720 "$f" > /dev/null 2>&1
done
node tools/checks/sum.mjs tools/checks/f26
