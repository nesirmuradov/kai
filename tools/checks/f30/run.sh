#!/bin/bash
# Build step 31 checks: the user's music and sound files (silent).
cd "$(dirname "$0")/../../.."
rm -f tools/checks/f30/r-*.json tools/checks/f30/job-*.json
node tools/checks/f30/mkaudio.mjs
for f in tools/checks/f30/job-*.json; do
  perl -e 'alarm 300; exec @ARGV' node tools/shot.mjs 1280 720 "$f" > /dev/null 2>&1
done
node tools/checks/sum.mjs tools/checks/f30
