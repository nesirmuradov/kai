#!/bin/bash
# Plan 02 checks: the wall run in the lab and in the three areas (with the skip probe).
cd "$(dirname "$0")/../../.."
rm -f tools/checks/f02/r-*.json
node tools/checks/f02/mkwallrun.mjs; node tools/checks/f02/mkareas.mjs; node tools/checks/f02/mkeasy.mjs; node tools/checks/f02/mkallwalls.mjs; node tools/checks/f02/mkclimb.mjs
perl -e 'alarm 200; exec @ARGV' node tools/shot.mjs 1280 720 tools/checks/f02/wallrun.json > /dev/null 2>&1
perl -e 'alarm 300; exec @ARGV' node tools/shot.mjs 1280 720 tools/checks/f02/areas.json > /dev/null 2>&1
perl -e 'alarm 200; exec @ARGV' node tools/shot.mjs 1280 720 tools/checks/f02/easy.json > /dev/null 2>&1
perl -e 'alarm 300; exec @ARGV' node tools/shot.mjs 1280 720 tools/checks/f02/allwalls.json > /dev/null 2>&1
perl -e 'alarm 300; exec @ARGV' node tools/shot.mjs 1280 720 tools/checks/f02/climb.json > /dev/null 2>&1
node tools/checks/sum.mjs tools/checks/f02
