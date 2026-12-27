#!/bin/bash
# Step 0 checks: the plot-twist word test (static + in play), and the later step 0 checks (sum.mjs).
cd "$(dirname "$0")/../../.."
node tools/checks/f00/wordtest.mjs > /dev/null
rm -f tools/checks/f00/words-*.json tools/checks/f00/flowfilm-*.json
perl -e 'alarm 500; exec @ARGV' node tools/shot.mjs 1280 720 tools/checks/f00/words.json > /dev/null 2>&1
node tools/checks/f00/sumwords.mjs > /dev/null
[ -f tools/checks/f00/mkstep0.mjs ] && { node tools/checks/f00/mkstep0.mjs > /dev/null; rm -f tools/checks/f00/r-s0-*.json 2>/dev/null; perl -e 'alarm 420; exec @ARGV' node tools/shot.mjs 1280 720 tools/checks/f00/step0.json > /dev/null 2>&1; }
node tools/checks/f00/mkmoment.mjs > /dev/null; perl -e 'alarm 200; exec @ARGV' node tools/shot.mjs 1280 720 tools/checks/f00/moment.json > /dev/null 2>&1
node tools/checks/sum.mjs tools/checks/f00
