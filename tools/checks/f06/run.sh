#!/bin/bash
# Plan 06 checks: props in the lab (every kind, throw, drops, put-down, wok, stun, chair, lock, bosses) and in Area 1.
cd "$(dirname "$0")/../../.."
rm -f tools/checks/f06/r-*.json tools/checks/f06/job-*.json
node tools/checks/f06/mkprops.mjs
for j in swing throw rules areas; do (perl -e 'alarm 240; exec @ARGV' node tools/shot.mjs 1280 720 tools/checks/f06/job-$j.json > /dev/null 2>&1) & done
wait
pkill -f "user-data-dir=.*kai-shot-" 2>/dev/null
node tools/checks/sum.mjs tools/checks/f06
