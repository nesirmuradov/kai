#!/bin/bash
cd "$(dirname "$0")/../../.."
rm -f tools/checks/a1/route-1.json tools/checks/a1/route-2.json tools/checks/a1/flow-1.json tools/checks/a1/flow-2.json tools/checks/a1/leak-1.json tools/checks/a1/shaft-1.json tools/checks/a1/seals-1.json
for j in route route2 flow leak shaft seals; do (node tools/shot.mjs 1280 720 tools/checks/a1/$j.json 2>&1 | grep -E "ERROR|error" > tools/checks/a1/$j.err) & done
wait
cat tools/checks/a1/*.err
node tools/checks/a1/summary.js
