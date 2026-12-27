#!/bin/bash
# Plan 01 part 2 checks (Area 3): the reveal, finished and film mode, ENDING from the title, FILM MODE.
cd "$(dirname "$0")/../../.."
rm -f tools/checks/f01/r-*.json tools/checks/f01/job-*.json
node tools/checks/f01/mkending.mjs
for f in tools/checks/f01/job-*.json; do
  perl -e 'alarm 420; exec @ARGV' node tools/shot.mjs 1280 720 "$f" > /dev/null 2>&1
done
node tools/checks/sum.mjs tools/checks/f01
