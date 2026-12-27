#!/bin/bash
# Plan 27 checks: the six side jobs in their areas.
cd "$(dirname "$0")/../../.."
rm -f tools/checks/f27/r-*.json tools/checks/f27/job-*.json
node tools/checks/f27/mkjobs.mjs
for f in tools/checks/f27/job-*.json; do
  perl -e 'alarm 420; exec @ARGV' node tools/shot.mjs 1280 720 "$f" > /dev/null 2>&1
done
node tools/checks/sum.mjs tools/checks/f27
