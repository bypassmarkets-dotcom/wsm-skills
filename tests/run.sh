#!/bin/bash
# Regression tests for the WSM scripts, using the synthetic fixtures in tests/fixtures/.
# Covers the encode/QC fixes: yuv420p (not yuvj420p) from JPEG frames, two-pass loudness on target,
# true-peak limit -1.5 dBTP, HOOK limit 3.1 s in both timing validators, mix_vo.sh refusing a VO longer
# than the bed, and a usage message (exit 2) from every script run without arguments.
# Also: the committed fixtures still match a fresh rebuild, and the validators (validate.sh,
# check_workflow.py) fail with a clear message on malformed eval JSON, bad SKILL.md frontmatter and
# broken workflow files.
# usage: bash tests/run.sh          (needs ffmpeg/ffprobe, node, python3 with numpy, scipy, pyyaml)
set -uo pipefail
cd "$(dirname "$0")/.."
FX=tests/fixtures; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
pass=0; fail=0
ok()   { echo "  ok   $1"; pass=$((pass+1)); }
bad()  { echo "  FAIL $1"; [ -n "${2:-}" ] && echo "$2" | sed 's/^/       | /'; fail=$((fail+1)); }
# expect <name> <exit code> <grep pattern or ""> -- cmd...
expect() {
  local name=$1 code=$2 pat=$3; shift 4
  local out; out=$("$@" 2>&1); local rc=$?
  if [ "$rc" != "$code" ]; then bad "$name (exit $rc, want $code)" "$out"; return; fi
  if [ -n "$pat" ] && ! grep -qE -- "$pat" <<<"$out"; then bad "$name (output lacks /$pat/)" "$out"; return; fi
  ok "$name"
}

echo "encode.sh → qc_video.sh (JPEG frames, quiet audio)"
cp -r "$FX/frames" "$FX/audio" "$T/"
expect "encode.sh succeeds" 0 "" -- bash wsm-render-qc/scripts/encode.sh 1 10 "$T/frames" "$T/audio" "$T/out"
pf=$(ffprobe -v error -select_streams v:0 -show_entries stream=pix_fmt,color_range -of default=nw=1 "$T/out/ep1.mp4" 2>&1)
grep -qx "pix_fmt=yuv420p" <<<"$pf" && ok "output pix_fmt is yuv420p, not yuvj420p" || bad "output pix_fmt" "$pf"
grep -qx "color_range=tv" <<<"$pf" && ok "output color_range is tv" || bad "output color_range" "$pf"
[ ! -e "$T/out/ep1.tmp.mp4" ] && ok "no leftover temp file" || bad "leftover ep1.tmp.mp4"
expect "qc_video.sh: encoded file is ALL PASS" 0 "ALL PASS" -- bash wsm-render-qc/scripts/qc_video.sh "$T/out/ep1.mp4" 4 "$T/qc"
expect "qc_video.sh: loudness on target after two-pass" 0 "PASS loudness" -- bash wsm-render-qc/scripts/qc_video.sh "$T/out/ep1.mp4" 4 "$T/qc"
expect "encode.sh: missing audio is a clear FAIL" 1 "FAIL audio not found" -- bash wsm-render-qc/scripts/encode.sh 9 10 "$T/frames" "$T/audio" "$T/out"

echo "qc_video.sh negatives"
expect "rejects yuvj420p" 1 "FAIL pix_fmt yuv420p \(yuvj420p\)" -- bash wsm-render-qc/scripts/qc_video.sh "$FX/qc/bad_yuvj420p.mp4" 4 "$T/qc"
expect "rejects true peak above -1.5 dBTP" 1 "FAIL true peak" -- bash wsm-render-qc/scripts/qc_video.sh "$FX/qc/bad_true_peak.mp4" 4 "$T/qc"
expect "true-peak fixture still passes loudness" 1 "PASS loudness" -- bash wsm-render-qc/scripts/qc_video.sh "$FX/qc/bad_true_peak.mp4" 4 "$T/qc"
expect "rejects wrong duration" 1 "FAIL duration" -- bash wsm-render-qc/scripts/qc_video.sh "$FX/qc/bad_yuvj420p.mp4" 10 "$T/qc"
expect "missing file is a FAIL" 1 "FAIL file not found" -- bash wsm-render-qc/scripts/qc_video.sh "$T/nope.mp4" 4 "$T/qc"

echo "HOOK limit 3.1 s (both validators agree)"
expect "check_timing.js: HOOK 3.1 s passes"   0 "^PASS" -- node wsm-storyboard-timing/scripts/check_timing.js "$FX/timing/hook_3.1.json"
expect "check_timing.js: HOOK 3.2 s fails"    1 "HOOK ends 3.2s > 3.1s" -- node wsm-storyboard-timing/scripts/check_timing.js "$FX/timing/hook_3.2.json"
expect "validate_cuts.js: HOOK 3.1 s passes"  0 "0 failing" -- node wsm-storyboard-timing/scripts/validate_cuts.js "$FX/timing/cuts_hook_3.1.js"
expect "validate_cuts.js: HOOK 3.2 s fails"   1 "HOOK must end by 3.1s" -- node wsm-storyboard-timing/scripts/validate_cuts.js "$FX/timing/cuts_hook_3.2.js"

echo "mix_vo.sh"
ffmpeg -v error -f lavfi -i "sine=f=300:sample_rate=48000:duration=12" -af volume=-12dB "$T/vo12.wav"
ffmpeg -v error -f lavfi -i "sine=f=300:sample_rate=48000:duration=4"  -af volume=-12dB "$T/vo4.wav"
ffmpeg -v error -f lavfi -i "anoisesrc=a=0.1:c=pink:r=48000:d=10:seed=3" -ac 2 "$T/bed10.wav"
expect "refuses a 12 s VO over a 10 s bed" 1 "FAIL voice-over .* longer than the bed" -- bash wsm-audio-mix/scripts/mix_vo.sh "$T/vo12.wav" "$T/bed10.wav" "$T/mix.wav"
[ ! -e "$T/mix.wav" ] && ok "writes no truncated output" || bad "truncated mix.wav was written"
expect "mixes a 4 s VO over a 10 s bed" 0 "mixed →" -- bash wsm-audio-mix/scripts/mix_vo.sh "$T/vo4.wav" "$T/bed10.wav" "$T/mix.wav"
d=$(ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 "$T/mix.wav" 2>/dev/null)
awk -v d="${d:-0}" 'BEGIN{exit !(d>9.9 && d<10.1)}' && ok "mix length = bed length (${d}s)" || bad "mix length ${d:-?}s, want 10s"

echo "usage messages (no arguments → exit 2)"
for s in wsm-render-qc/scripts/encode.sh wsm-render-qc/scripts/qc_video.sh wsm-audio-mix/scripts/mix_vo.sh; do
  expect "$s" 2 "usage:" -- bash "$s"; done
for s in wsm-storyboard-timing/scripts/check_timing.js wsm-storyboard-timing/scripts/validate_cuts.js; do
  expect "$s" 2 "usage:" -- node "$s"; done

echo "fixtures match a fresh rebuild"
expect "check_fixtures.py: rebuilt fixtures match committed" 0 "0 problem" -- python3 tests/check_fixtures.py

echo "validate.sh: malformed eval JSON / bad SKILL.md frontmatter"
# mkskill <root> <folder> <SKILL.md content>  — a minimal skill tree for the validator to scan
mkskill() { mkdir -p "$1/$2/evals"; printf '%s\n' "$3" > "$1/$2/SKILL.md"; }
GOOD=$'---\nname: demo-skill\ndescription: A demo skill.\n---\n# Demo'
v() { local r="$T/v_$1"; rm -rf "$r"; mkdir -p "$r"; echo "$r"; }
r=$(v good); mkskill "$r" demo-skill "$GOOD"; echo '{"evals": []}' > "$r/demo-skill/evals/evals.json"
expect "valid skill tree passes" 0 "ALL PASS" -- bash tools/validate.sh "$r"
r=$(v json1); mkskill "$r" demo-skill "$GOOD"; printf '{\n  "evals": [\n    {"id": 1,}\n  ]\n}\n' > "$r/demo-skill/evals/evals.json"
expect "trailing comma in eval JSON: file + line/column" 1 "FAIL demo-skill/evals/evals.json: invalid JSON at line 3, column [0-9]+: " -- bash tools/validate.sh "$r"
r=$(v json2); mkskill "$r" demo-skill "$GOOD"; mkdir -p "$r/demo-skill/evals/case-a"; printf '{"prompt": "unterminated' > "$r/demo-skill/evals/case-a/meta.json"
expect "truncated JSON in a nested eval folder" 1 "FAIL demo-skill/evals/case-a/meta.json: invalid JSON at line 1, column [0-9]+: Unterminated string" -- bash tools/validate.sh "$r"
r=$(v json3); mkskill "$r" demo-skill "$GOOD"; : > "$r/demo-skill/evals/evals.json"
expect "empty eval JSON file" 1 "FAIL demo-skill/evals/evals.json: invalid JSON at line 1, column 1: Expecting value" -- bash tools/validate.sh "$r"
r=$(v fm1); mkskill "$r" demo-skill $'# Demo\nname: demo-skill'
expect "SKILL.md without frontmatter" 1 "FAIL demo-skill/SKILL.md: does not start with a '---' frontmatter line" -- bash tools/validate.sh "$r"
r=$(v fm2); mkskill "$r" demo-skill $'---\nname: demo-skill\ndescription: x\n# Demo'
expect "frontmatter never closed" 1 "FAIL demo-skill/SKILL.md: frontmatter has no closing '---' line" -- bash tools/validate.sh "$r"
r=$(v fm3); mkskill "$r" demo-skill $'---\nname: other-skill\ndescription: x\n---'
expect "name does not match folder" 1 "FAIL demo-skill/SKILL.md: frontmatter name 'other-skill' does not match folder 'demo-skill'" -- bash tools/validate.sh "$r"
r=$(v fm4); mkskill "$r" demo-skill $'---\nname: demo-skill\n---'
expect "missing description" 1 "FAIL demo-skill/SKILL.md: frontmatter is missing .description." -- bash tools/validate.sh "$r"
r=$(v fm5); mkskill "$r" demo-skill $'---\ndescription: x\n---'
expect "missing name" 1 "FAIL demo-skill/SKILL.md: frontmatter is missing .name." -- bash tools/validate.sh "$r"
r=$(v fm6); mkskill "$r" demo-skill $'---\nname: demo-skill\ndescription: "unclosed\n---'
expect "frontmatter that is not valid YAML" 1 "FAIL demo-skill/SKILL.md: frontmatter is not valid YAML" -- bash tools/validate.sh "$r"
r=$(v fm7); mkskill "$r" Demo_Skill $'---\nname: Demo_Skill\ndescription: x\n---'
expect "name with uppercase/underscore" 1 "name 'Demo_Skill' must be lowercase letters, digits and hyphens" -- bash tools/validate.sh "$r"
r=$(v many); mkskill "$r" demo-skill $'---\nname: wrong\n---'; echo '{' > "$r/demo-skill/evals/evals.json"
expect "reports every problem, not just the first" 1 "3 problem\(s\)" -- bash tools/validate.sh "$r"

echo "check_workflow.py: pull-request workflow config"
expect "repo workflow passes" 0 "^ok   .github/workflows/ci.yml" -- python3 tools/check_workflow.py
W=$T/wf; mkdir -p "$W"
# wf <name> <yaml> — write a workflow variant built from a valid base with one thing broken
wf() { printf '%s\n' "$2" > "$W/$1.yml"; echo "$W/$1.yml"; }
BASE_JOB=$'jobs:\n  checks:\n    runs-on: ubuntu-24.04\n    steps:\n      - uses: actions/checkout@v4\n      - run: bash tools/validate.sh'
expect "valid minimal workflow" 0 "^ok" -- python3 tools/check_workflow.py "$(wf ok $'on:\n  pull_request:\n'"$BASE_JOB")"
expect "misspelled trigger" 1 "unknown trigger event 'pull-request'" -- python3 tools/check_workflow.py "$(wf t1 $'on:\n  pull-request:\n'"$BASE_JOB")"
expect "no pull_request trigger" 1 "does not run on pull_request" -- python3 tools/check_workflow.py "$(wf t2 $'on: push\n'"$BASE_JOB")"
expect "missing on:" 1 "no .on:. triggers" -- python3 tools/check_workflow.py "$(wf t3 "$BASE_JOB")"
expect "missing runs-on" 1 "job 'checks': missing runs-on" -- python3 tools/check_workflow.py "$(wf j1 $'on: [pull_request]\njobs:\n  checks:\n    steps:\n      - run: echo hi')"
expect "step with both uses and run" 1 "needs exactly one of .uses. or .run." -- python3 tools/check_workflow.py "$(wf s1 $'on: [pull_request]\njobs:\n  checks:\n    runs-on: ubuntu-24.04\n    steps:\n      - uses: actions/checkout@v4\n        run: echo hi')"
expect "uses without @ref" 1 "should be owner/repo@ref" -- python3 tools/check_workflow.py "$(wf s2 $'on: [pull_request]\njobs:\n  checks:\n    runs-on: ubuntu-24.04\n    steps:\n      - uses: actions/checkout')"
expect "misspelled step key" 1 "unknown key 'working_directory'" -- python3 tools/check_workflow.py "$(wf s3 $'on: [pull_request]\njobs:\n  checks:\n    runs-on: ubuntu-24.04\n    steps:\n      - run: echo hi\n        working_directory: x')"
expect "run block with shell syntax error" 1 "shell syntax error" -- python3 tools/check_workflow.py "$(wf s4 $'on: [pull_request]\njobs:\n  checks:\n    runs-on: ubuntu-24.04\n    steps:\n      - run: if true; then echo hi')"
expect "run calls a script that does not exist" 1 "runs tools/nope.sh, which does not exist" -- python3 tools/check_workflow.py "$(wf s5 $'on: [pull_request]\njobs:\n  checks:\n    runs-on: ubuntu-24.04\n    steps:\n      - run: bash tools/nope.sh')"
expect "needs an unknown job" 1 "needs unknown job 'build'" -- python3 tools/check_workflow.py "$(wf n1 $'on: [pull_request]\njobs:\n  checks:\n    runs-on: ubuntu-24.04\n    needs: build\n    steps:\n      - run: echo hi')"
expect "invalid YAML" 1 "not valid YAML" -- python3 tools/check_workflow.py "$(wf y1 $'on: [pull_request\njobs: {')"

echo; echo "$pass passed, $fail failed"; [ $fail -eq 0 ]
