#!/bin/bash
# Every check in one go: Area 1, Areas 2 and 3, the lab, then each feature's own checks (tools/checks/f*/run.sh).
# Needs the game at http://localhost:5310/kai-stunts/ (the "games" entry in AI builds/.claude/launch.json).
# Each job gets 7 minutes at most (a job's last step is a screenshot, and that step can hang).
# Usage: bash tools/checks/run-all.sh            -> everything
#        bash tools/checks/run-all.sh old        -> only the four old sets
#        bash tools/checks/run-all.sh new        -> only the feature checks
cd "$(dirname "$0")/../.."
WHAT=${1:-all}
OUT=tools/checks/last-run.txt
: > $OUT
limit() { perl -e 'alarm 420; exec @ARGV' "$@"; }

if [ "$WHAT" != "new" ]; then
  # ---- Area 1 ----
  for m in mkroute mkroute2 mkflow mkleak mkshaft mkseals; do node tools/checks/a1/$m.mjs > /dev/null 2>&1; done
  rm -f tools/checks/a1/{route,route2,flow,leak,shaft,seals}-[0-9].json
  for j in route route2 flow leak shaft seals; do
    (limit node tools/shot.mjs 1280 720 tools/checks/a1/$j.json 2>&1 | grep -E "ERROR|error" > tools/checks/a1/$j.err) &
  done
  wait
  pkill -f "user-data-dir=.*kai-shot-" 2>/dev/null
  # ---- Areas 2 and 3 ----
  for a in a2 a3; do
    for m in mkphys mkflow mksurvey; do node tools/checks/$a/$m.mjs > /dev/null 2>&1; done
    rm -f tools/checks/$a/phys-[0-9].json tools/checks/$a/flow-[0-9].json tools/checks/$a/survey-[0-9].json
    for j in phys flow survey; do
      (limit node tools/shot.mjs 1280 720 tools/checks/$a/$j.json 2>&1 | grep -iE "error" > tools/checks/$a/$j.err) &
    done
  done
  wait
  pkill -f "user-data-dir=.*kai-shot-" 2>/dev/null
  # ---- lab, alone: its Leung parry check is sensitive to timing and fails under load ----
  node tools/checks/s2/mklab.mjs > /dev/null 2>&1; node tools/checks/s2/mkextra.mjs > /dev/null 2>&1
  rm -f tools/checks/s2/r-*.json
  perl -e 'alarm 900; exec @ARGV' node tools/shot.mjs 1280 720 tools/checks/s2/lab.json > /dev/null 2>&1
  # Leung picks his moves at random (punch or kick, chain or leap), so his checks can miss: one retry each
  for try in 1 2; do
    node tools/checks/s2/sum.js | grep -q "^FAIL Leung" || break
    echo "(lab: Leung parry missed on try $try, running the lab again)" >> $OUT
    perl -e 'alarm 900; exec @ARGV' node tools/shot.mjs 1280 720 tools/checks/s2/lab.json > /dev/null 2>&1
  done
  perl -e 'alarm 900; exec @ARGV' node tools/shot.mjs 1280 720 tools/checks/s2/extra.json > /dev/null 2>&1
  perl -e 'alarm 900; exec @ARGV' node tools/shot.mjs 1280 720 tools/checks/s2/extra2.json > /dev/null 2>&1
  pkill -f "user-data-dir=.*kai-shot-" 2>/dev/null
  { echo "== Area 1"; node tools/checks/a1/summary.js | grep -E "FAIL|MISSING|checks:"; } >> $OUT
  for a in a2 a3; do
    { echo "== $a"; ls tools/checks/$a | grep -E "^(phys|flow|survey)-[0-9]\.json$" | sed 's/\.json$//' | xargs node tools/checks/$a/show.js 2>&1 | grep -E "FAIL|TOTAL|pass|fail" | tail -8; } >> $OUT
  done
  { echo "== lab"; node tools/checks/s2/sum.js | grep -E "^FAIL|Lab checks"; } >> $OUT
fi

if [ "$WHAT" != "old" ]; then
  for r in tools/checks/f*/run.sh; do
    [ -f "$r" ] || continue
    { echo "== $(dirname $r | xargs basename)"; bash "$r" 2>&1 | tail -15; } >> $OUT
  done
fi
cat $OUT
