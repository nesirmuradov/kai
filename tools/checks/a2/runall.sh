#!/bin/bash
# Area 2 checks: physics routes and seals, main path and missions, return loop, camera survey.
# Needs a static server for this copy on port 5340 (python3 -m http.server 5340 --bind 127.0.0.1).
cd "$(dirname "$0")/../../.."
for m in mkphys mkflow mksurvey; do node tools/checks/a2/$m.mjs; done
rm -f tools/checks/a2/phys-1.json tools/checks/a2/phys-2.json tools/checks/a2/flow-1.json tools/checks/a2/flow-2.json tools/checks/a2/survey-1.json
for j in phys flow survey; do node tools/shot.mjs 1280 720 tools/checks/a2/$j.json 2>&1 | grep -iE "error"; done
ALL=${ALL:-} node tools/checks/a2/show.js phys-1 phys-2 flow-1 flow-2 survey-1
