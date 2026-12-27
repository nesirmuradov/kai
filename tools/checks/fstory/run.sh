#!/bin/bash
# 18 Dec 2026 (plan 33): the story scenes, the lessons, the moves page and the tidy menus.
cd "$(dirname "$0")/../../.."
rm -f tools/checks/fstory/r-*.json tools/checks/fstory/job-*.json
node tools/checks/fstory/mkstory.mjs
for f in tools/checks/fstory/job-*.json; do perl -e 'alarm 200; exec @ARGV' node tools/shot.mjs 854 480 "$f" > /dev/null 2>&1; done
node tools/checks/sum.mjs tools/checks/fstory
