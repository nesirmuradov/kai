#!/bin/bash
# Plan 09 checks: the five new kinds in the lab (attack, warning time, answer).
cd "$(dirname "$0")/../../.."
rm -f tools/checks/f09/r-*.json tools/checks/f09/job-*.json
node tools/checks/f09/mkkinds.mjs
for j in thrower batter grabber acrobat chef; do (perl -e 'alarm 200; exec @ARGV' node tools/shot.mjs 1280 720 tools/checks/f09/job-$j.json > /dev/null 2>&1) & done
wait
pkill -f "user-data-dir=.*kai-shot-" 2>/dev/null
node tools/checks/sum.mjs tools/checks/f09
