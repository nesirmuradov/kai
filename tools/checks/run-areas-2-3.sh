#!/bin/bash
# Area 2 and Area 3 checks, run from tools/checks. Needs the game at http://localhost:5310/kai-stunts/.
# Each job gets 7 minutes at most: a job's last step is a screenshot, and that step can hang.
cd "$(dirname "$0")/../.."
for a in a2 a3; do
  for m in mkphys mkflow mksurvey; do node tools/checks/$a/$m.mjs > /dev/null 2>&1; done
  rm -f tools/checks/$a/phys-[0-9].json tools/checks/$a/flow-[0-9].json tools/checks/$a/survey-[0-9].json
  for j in phys flow survey; do
    (perl -e 'alarm 420; exec @ARGV' node tools/shot.mjs 1280 720 tools/checks/$a/$j.json 2>&1 | grep -iE "error" > tools/checks/$a/$j.err) &
  done
done
wait
pkill -f "user-data-dir=.*kai-shot-" 2>/dev/null
for a in a2 a3; do
  echo "== $a"; cat tools/checks/$a/*.err 2>/dev/null | head -5
  ls tools/checks/$a | grep -E "^(phys|flow|survey)-[0-9]\.json$" | sed 's/\.json$//' | xargs node tools/checks/$a/show.js 2>&1 | tail -6
done
