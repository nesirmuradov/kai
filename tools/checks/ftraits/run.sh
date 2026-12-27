#!/bin/bash
# 16 Dec 2026: thug traits (guard and dodge).
cd "$(dirname "$0")/../../.."
rm -f tools/checks/ftraits/r-*.json
node tools/checks/ftraits/mktraits.mjs
perl -e 'alarm 300; exec @ARGV' node tools/shot.mjs 1280 720 tools/checks/ftraits/traits.json > /dev/null 2>&1
node tools/checks/sum.mjs tools/checks/ftraits
