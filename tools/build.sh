#!/bin/bash
# Check that files shared between skills are identical, then rebuild dist/<skill>.zip (one folder per zip).
# usage: bash tools/build.sh            (run from the repo root)
set -euo pipefail
cd "$(dirname "$0")/.."
# canonical copy → mirrors (edit the canonical one, then run this script)
PAIRS=(
  "wsm-render-qc/scripts/render_cut.py geo-ad-cut-builder/scripts/render_cut.py"
  "wsm-render-qc/scripts/encode.sh geo-ad-cut-builder/scripts/encode.sh"
  "wsm-render-qc/references/render-pipeline.md geo-ad-cut-builder/references/render-pipeline.md"
  "wsm-audio-mix/scripts/sfx_bed.py geo-ad-cut-builder/scripts/sfx_bed.py"
  "wsm-storyboard-timing/scripts/validate_cuts.js geo-ad-cut-builder/scripts/validate_cuts.js"
  "wsm-geo-map-camera/references/MapLayer.tsx remotion-builder/assets/template/src/MapLayer.tsx"
  "wsm-react-overlays/assets/overlays.tsx remotion-builder/assets/template/src/overlays.tsx"
)
bad=0
for p in "${PAIRS[@]}"; do set -- $p
  if ! cmp -s "$1" "$2"; then echo "DRIFT: $2 differs from $1 (copy the canonical file over it)"; bad=1; fi
done
[ $bad -eq 0 ] || exit 1
echo "shared files in sync"
mkdir -p dist
for f in */SKILL.md; do d=${f%/SKILL.md}
  rm -f "dist/$d.zip"; zip -qrX "dist/$d.zip" "$d" -x '*.DS_Store' '*__pycache__*' '*.pyc'; echo "built dist/$d.zip"
done
