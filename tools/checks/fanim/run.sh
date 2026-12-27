#!/bin/bash
# 18 Dec 2026: the back flip, the bar, the rope and the heavy landing, frame by frame.
cd "$(dirname "$0")/../../.."
rm -f tools/checks/fanim/r-*.json
node tools/checks/fanim/mkanim.mjs
perl -e 'alarm 400; exec @ARGV' node tools/shot.mjs 960 540 tools/checks/fanim/anim.json > /dev/null 2>&1
node tools/checks/sum.mjs tools/checks/fanim
