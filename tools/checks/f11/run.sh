#!/bin/bash
# Plan 11 checks (the lab): banter in speech bubbles.
cd "$(dirname "$0")/../../.."
rm -f tools/checks/f11/r-*.json tools/checks/f11/job-*.json
node tools/checks/f11/mkbanter.mjs
for f in tools/checks/f11/job-*.json; do
  perl -e 'alarm 300; exec @ARGV' node tools/shot.mjs 1280 720 "$f" > /dev/null 2>&1
done
node tools/checks/sum.mjs tools/checks/f11
