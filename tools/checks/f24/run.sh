#!/bin/bash
# Plan 24 checks (Area 3): rain on the last fight, lightning, then sunrise.
cd "$(dirname "$0")/../../.."
rm -f tools/checks/f24/r-*.json tools/checks/f24/job-*.json
node tools/checks/f24/mkweather.mjs
perl -e 'alarm 420; exec @ARGV' node tools/shot.mjs 1280 720 tools/checks/f24/job-weather.json > /dev/null 2>&1
node tools/checks/sum.mjs tools/checks/f24
