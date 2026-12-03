#!/bin/bash
# Fast checks to run before pushing (~1 s): workflow config lint + script/frontmatter/eval validators.
# usage: bash tools/pre-push.sh
# as a git hook: ln -s ../../tools/pre-push.sh .git/hooks/pre-push
set -e
cd "$(dirname "$(readlink -f "$0")")/.."
python3 tools/check_workflow.py
bash tools/validate.sh
