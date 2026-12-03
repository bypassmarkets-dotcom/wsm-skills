#!/bin/bash
# Static checks: bash/node/python syntax for every script, SKILL.md frontmatter and eval JSON
# (tools/validate_meta.py). CI runs this on every pull request.
# usage: bash tools/validate.sh [root=repo root]      exit 0 = ok, 1 = problems found
set -uo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
ROOT=$(cd "${1:-$HERE/..}" && pwd); cd "$ROOT"
bad=0; n=0
fail() { echo "FAIL $1"; bad=$((bad+1)); }
shopt -s nullglob
for f in */scripts/*.sh tools/*.sh tests/*.sh tests/fixtures/*.sh; do n=$((n+1)); bash -n "$f" 2>&1 || fail "bash syntax: $f"; done
while IFS= read -r f; do
  case $f in */assets/*|*/references/*|tests/fixtures/*|*/node_modules/*) continue;; esac   # browser bundles / fixtures
  n=$((n+1)); node --check "$f" 2>&1 || fail "node syntax: $f"
done < <(find . -name '*.js' -not -path './.git/*' | sed 's|^\./||' | sort)
for f in */scripts/*.py tools/*.py tests/*.py; do n=$((n+1)); python3 -c "import ast,sys; ast.parse(open(sys.argv[1]).read(), sys.argv[1])" "$f" 2>&1 || fail "python syntax: $f"; done
echo "$n script files checked"
python3 "$HERE/validate_meta.py" "$ROOT" || bad=$((bad+1))
[ $bad -eq 0 ] && echo "validate: ALL PASS" || echo "validate: $bad problem group(s)"
[ $bad -eq 0 ]
