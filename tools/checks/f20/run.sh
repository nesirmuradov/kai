#!/bin/bash
# Plan 20 checks: each toy in the lab, and where each is placed in the three areas.
cd "$(dirname "$0")/../../.."
rm -f tools/checks/f20/r-*.json tools/checks/f20/job-*.json
node tools/checks/f20/mktoys.mjs
for f in tools/checks/f20/job-*.json; do
  perl -e 'alarm 420; exec @ARGV' node tools/shot.mjs 1280 720 "$f" > /dev/null 2>&1
done
node tools/checks/sum.mjs tools/checks/f20
