#!/bin/bash
# 15 Dec 2026: the see-through round Kai and the edge fences.
cd "$(dirname "$0")/../../.."
rm -f tools/checks/fsee/r-*.json
node tools/checks/fsee/mksee.mjs
perl -e 'alarm 300; exec @ARGV' node tools/shot.mjs 1280 720 tools/checks/fsee/see.json > /dev/null 2>&1
node tools/checks/sum.mjs tools/checks/fsee
