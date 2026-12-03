#!/bin/bash
# Static checks for every skill script: bash/node/python syntax, SKILL.md frontmatter name = folder,
# and JSON eval files parse. Run from anywhere; CI runs this on every pull request.
# usage: bash tools/validate.sh
set -uo pipefail
cd "$(dirname "$0")/.."
bad=0; n=0
fail() { echo "FAIL $1"; bad=$((bad+1)); }
for f in */scripts/*.sh tools/*.sh tests/*.sh tests/fixtures/*.sh; do n=$((n+1)); bash -n "$f" || fail "bash syntax: $f"; done
for f in $(git ls-files '*.js' 2>/dev/null || find . -name '*.js' -not -path './node_modules/*'); do
  case $f in */assets/*|*/references/*|tests/fixtures/*) continue;; esac   # browser bundles / fixtures, not CLI scripts
  n=$((n+1)); node --check "$f" || fail "node syntax: $f"; done
for f in */scripts/*.py; do n=$((n+1)); python3 -c "import ast,sys; ast.parse(open(sys.argv[1]).read(), sys.argv[1])" "$f" || fail "python syntax: $f"; done
for f in */SKILL.md; do d=${f%/SKILL.md}; n=$((n+1))
  name=$(awk 'NR==1&&$0!="---"{exit} NR>1&&/^---$/{exit} /^name:/{sub(/^name:[ ]*/,"");print}' "$f")
  [ "$name" = "$d" ] || fail "frontmatter name '$name' != folder '$d' ($f)"
  grep -q '^description:' "$f" || fail "no description in $f"; done
for f in */evals/*.json; do n=$((n+1)); python3 -c "import json,sys;json.load(open(sys.argv[1]))" "$f" || fail "invalid JSON: $f"; done
echo "$n checks, $bad failed"; [ $bad -eq 0 ]
