#!/bin/bash
# Plan 28 checks: the training dojo.
cd "$(dirname "$0")/../../.."
rm -f tools/checks/f28/r-*.json tools/checks/f28/job-*.json
node tools/checks/f28/mkdojo.mjs
for f in tools/checks/f28/job-*.json; do
  perl -e 'alarm 420; exec @ARGV' node tools/shot.mjs 1280 720 "$f" > /dev/null 2>&1
done
node tools/checks/sum.mjs tools/checks/f28
