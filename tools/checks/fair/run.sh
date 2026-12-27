#!/bin/bash
# 18 Dec 2026: the three jump attacks (J, K, hold K).
cd "$(dirname "$0")/../../.."
rm -f tools/checks/fair/r-*.json
node tools/checks/fair/mkair.mjs
perl -e 'alarm 300; exec @ARGV' node tools/shot.mjs 960 540 tools/checks/fair/air.json > /dev/null 2>&1
node tools/checks/sum.mjs tools/checks/fair
