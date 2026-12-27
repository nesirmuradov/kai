#!/bin/bash
# 18 Dec 2026: the three-stage punch and kick combo.
cd "$(dirname "$0")/../../.."
rm -f tools/checks/fcombo/r-*.json
node tools/checks/fcombo/mkcombo.mjs
perl -e 'alarm 300; exec @ARGV' node tools/shot.mjs 960 540 tools/checks/fcombo/combo.json 2>&1 | grep -E "ERROR"
node tools/checks/sum.mjs tools/checks/fcombo
