#!/bin/bash
# Regression tests for the WSM scripts, using the synthetic fixtures in tests/fixtures/.
# Covers the encode/QC fixes: yuv420p (not yuvj420p) from JPEG frames, two-pass loudness on target,
# true-peak limit -1.5 dBTP, HOOK limit 3.1 s in both timing validators, mix_vo.sh refusing a VO longer
# than the bed, and a usage message (exit 2) from every script run without arguments.
# Also: the committed fixtures still match a fresh rebuild, and the validators (validate.sh,
# check_workflow.py) fail with a clear message on malformed eval JSON, bad SKILL.md frontmatter and
# broken workflow files.
# Copy and style checkers: Thai hook lines over the 10-glyph limit are flagged (check_hooks.py) and a
# shortened rewrite passes; dark drop shadows are rejected and CTA buttons must use the recipe and the
# --glow-gold token (check_css.py, check_design_recipe.py); the tool-enabled eval cases exist and
# quote the checker output they expect.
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

echo "check_hooks.py: Thai hook glyph limit (≤ 10 base glyphs per line)"
H=wsm-thai-ad-copy/scripts/check_hooks.py
expect "--count ignores tone/vowel marks, ** and ?" 0 "^8$" -- python3 $H --count 'อยู่**โซนไหน**?'
expect "--count of an over-long line" 0 "^16$" -- python3 $H --count 'ที่ดินติดถนนใหญ่แปลงนี้'
printf '%s\n' "['แปลงนี้', '**หน้าตา**ไหน?']" "['อยู่**โซนไหน**?']" | sed 's/^/HOOK: /' > "$T/h_ok.txt"
expect "short hooks pass" 0 "2 hook\(s\), 0 failing" -- python3 $H "$T/h_ok.txt"
printf '%s\n\n%s\n' "ที่ดินติดถนนใหญ่แปลงนี้
**ทำเลดีขนาดไหน**กันแน่?" "อยู่**โซนไหน**?" > "$T/h_long.txt"
expect "flags line 1 with its count" 1 "line 1 'ที่ดินติดถนนใหญ่แปลงนี้' is 16 glyphs > 10 — overflows the 936 px column; shorten it" -- python3 $H "$T/h_long.txt"
expect "flags line 2 with its count" 1 "line 2 '\*\*ทำเลดีขนาดไหน\*\*กันแน่\?' is 16 glyphs > 10" -- python3 $H "$T/h_long.txt"
expect "a passing hook in the same input stays PASS" 1 "^PASS hook 2: อยู่" -- python3 $H "$T/h_long.txt"
printf '%s\n\n%s\n' "ติดถนนใหญ่
ทำเล**ดีแค่ไหน**?" "อยู่**โซนไหน**?" > "$T/h_short.txt"
expect "the shortened rewrite passes" 0 "2 hook\(s\), 0 failing" -- python3 $H "$T/h_short.txt"
expect "exactly 10 glyphs is a warning, not a FAIL" 0 "is 10 glyphs — tight" -- python3 $H - <<<'ทำเล**ดีแค่ไหน**?'
expect "JSON input" 1 "line 2 .* 14 glyphs > 10" -- python3 $H - <<<'[["ที่ดินผืนนี้", "**ต่อยอด**เป็นอะไรได้?"]]'
expect "three lines is a FAIL" 1 "3 lines — a hook is 1–2 lines" -- python3 $H - <<<$'แปลงนี้\nอยู่**ไหน**\nดูกัน?'
expect "no emphasis is a FAIL" 1 "0 \*\*emphasis\*\* spans" -- python3 $H - <<<'อยู่โซนไหน?'
expect "two emphasis spans is a FAIL" 1 "2 \*\*emphasis\*\* spans" -- python3 $H - <<<'**อยู่**โซน**ไหน**?'
expect "emoji is a FAIL" 1 "contains emoji" -- python3 $H - <<<'อยู่**โซนไหน**? 📍'
expect "usage without arguments" 2 "usage:" -- python3 $H

echo "check_css.py: no dark drop shadows; CTA button recipe + --glow-gold"
C=wsm-design-system/scripts/check_css.py
css() { printf '%s\n' "$2" > "$T/$1.css"; echo "$T/$1.css"; }
BTN='.wsm-cta-btn { padding:22px 40px; border-radius:var(--r-pill); background:var(--gold); color:var(--ink-on-gold); font:700 var(--t-btn) var(--sans);'
expect "colors_and_type.css passes" 0 "^PASS .* 0 failure" -- python3 $C wsm-design-system/assets/colors_and_type.css
expect "recipe button, no shadow" 0 "0 failure\(s\), 0 warning" -- python3 $C "$(css b0 "$BTN box-shadow:none; }")"
expect "recipe button with var(--glow-gold)" 0 "0 failure\(s\), 0 warning" -- python3 $C "$(css b1 "$BTN box-shadow:var(--glow-gold); }")"
expect "rejects black drop shadow on a panel" 1 "dark drop shadow '0 8px 24px #000'" -- python3 $C "$(css s1 '.card { box-shadow: 0 8px 24px #000; }')"
expect "rejects soft blurred rgba(0,0,0,.45) 'glow'" 1 "dark drop shadow '0 0 18px rgba\(0,0,0,.45\)'" -- python3 $C "$(css s2 '.wsm-cta { box-shadow: 0 0 18px rgba(0,0,0,.45); }')"
expect "rejects grey shadow" 1 "dark drop shadow .*#888" -- python3 $C "$(css s3 '.chip { box-shadow: 0 2px 6px #888; }')"
expect "rejects named black / hsl dark" 1 "2 failure" -- python3 $C "$(css s4 '.a { box-shadow: 0 4px 8px black; } .b { box-shadow: 0 4px 8px hsl(0 0% 10%); }')"
expect "rejects a dark shadow hidden in a custom property" 1 "dark drop shadow" -- python3 $C "$(css s5 ':root { --lift: 0 6px 20px rgba(0,0,0,.6); } .card { box-shadow: var(--lift); }')"
expect "rejects filter: drop-shadow() in black" 1 "filter: dark drop shadow" -- python3 $C "$(css s6 '.pin { filter: drop-shadow(0 4px 6px rgba(0,0,0,.5)); }')"
expect "rejects a second accent colour as glow" 1 "is not gold/paddy" -- python3 $C "$(css s7 '.dot { box-shadow: 0 0 16px #3b82f6; }')"
expect "allows gold and paddy glows" 0 "0 failure" -- python3 $C "$(css g1 '.a { box-shadow: 0 0 16px #e3b448; } .b { box-shadow: var(--glow-paddy); }')"
expect "allows the pin halo ring" 0 "0 failure" -- python3 $C "$(css g2 '.pin { box-shadow: 0 0 0 7px rgba(5,6,7,.55), 0 0 30px #e3b448; }')"
expect "dark ring without a gold glow is still a shadow" 1 "dark drop shadow" -- python3 $C "$(css g3 '.pin { box-shadow: 0 0 0 7px rgba(5,6,7,.55); }')"
expect "text-shadow over imagery is allowed" 0 "0 failure" -- python3 $C "$(css g4 '.sub { text-shadow: 0 2px 14px #000; }')"
expect "button: black shadow rejected" 1 "CTA button: dark drop shadow" -- python3 $C "$(css c1 "$BTN box-shadow:0 6px 16px rgba(0,0,0,.4); }")"
expect "button: raw gold glow must be the token" 1 "use exactly var\(--glow-gold\) or none" -- python3 $C "$(css c2 "$BTN box-shadow:0 0 16px #e3b448; }")"
expect "button: wrong radius" 1 "border-radius '12px' — must be var\(--r-pill\)" -- python3 $C "$(css c3 '.cta-btn { padding:22px 40px; border-radius:12px; background:var(--gold); color:var(--ink-on-gold); font:700 var(--t-btn) var(--sans); }')"
expect "button: white text on gold" 1 "text colour '#fff' — must be var\(--ink-on-gold\)" -- python3 $C "$(css c4 '.cta-btn { border-radius:var(--r-pill); background:var(--gold); color:#fff; font:700 var(--t-btn) var(--sans); }')"
expect "button: weight 600" 1 "font weight 600 — must be 700" -- python3 $C "$(css c5 '.cta-btn { border-radius:var(--r-pill); background:var(--gold); color:var(--ink-on-gold); font:600 var(--t-btn) var(--sans); }')"
expect "button: gold background detected without btn in the name" 1 "missing border-radius" -- python3 $C "$(css c6 '.go { background:#e3b448; color:#16150f; font:700 42px var(--sans); }')"
expect "button: raw token values are warnings" 0 "WARN .*use the token var\(--gold\)" -- python3 $C "$(css c7 '.cta-btn { padding:22px 40px; border-radius:60px; background:#e3b448; color:#16150f; font:700 42px var(--sans); }')"
expect "button: :focus override only checks what it sets" 0 "0 failure" -- python3 $C "$(css c8 "$BTN } .wsm-cta-btn:focus { outline: 2px solid var(--gold); }")"
expect "usage without arguments" 2 "usage:" -- python3 $C
expect "recipe consistent: SKILL.md = .wsm-cta-btn = tokens.json = CtaCard" 0 "^0 problem" -- python3 tests/check_design_recipe.py
# drift: copy the four sources into a temp root and break one thing at a time
drift() { local r="$T/drift_$1"; rm -rf "$r"; mkdir -p "$r/wsm-design-system/assets" "$r/wsm-design-system/scripts" "$r/wsm-react-overlays/assets"
  cp wsm-design-system/SKILL.md "$r/wsm-design-system/"; cp wsm-design-system/assets/{colors_and_type.css,tokens.json} "$r/wsm-design-system/assets/"
  cp $C "$r/wsm-design-system/scripts/"; cp wsm-react-overlays/assets/overlays.tsx "$r/wsm-react-overlays/assets/"; sed -i "$2" "$r/$3"; echo "$r"; }
expect "drift: SKILL.md recipe given a black shadow" 1 "recipe box-shadow '0 0 18px rgba\(0,0,0,.45\)'" -- python3 tests/check_design_recipe.py "$(drift d1 's/  box-shadow: none; /  box-shadow: 0 0 18px rgba(0,0,0,.45);/' wsm-design-system/SKILL.md)"
expect "drift: .wsm-cta-btn radius changed in the CSS" 1 "border-radius: SKILL.md 'var\(--r-pill\)' != colors_and_type.css 'var\(--r-hud\)'" -- python3 tests/check_design_recipe.py "$(drift d2 '/\.wsm-cta-btn/s/var(--r-pill)/var(--r-hud)/' wsm-design-system/assets/colors_and_type.css)"
expect "drift: --glow-gold no longer matches tokens.json" 1 "--glow-gold: colors_and_type.css '0 0 24px #e3b448'" -- python3 tests/check_design_recipe.py "$(drift d3 's/--glow-gold: 0 0 16px #e3b448/--glow-gold: 0 0 24px #e3b448/' wsm-design-system/assets/colors_and_type.css)"
expect "drift: CtaCard button gains a dark boxShadow" 1 "CtaCard button has a non-glow boxShadow" -- python3 tests/check_design_recipe.py "$(drift d4 "/color.onGold/s/borderRadius: 60,/borderRadius: 60, boxShadow: '0 4px 12px rgba(0,0,0,.5)',/" wsm-react-overlays/assets/overlays.tsx)"

echo "tool-enabled eval cases quote the checker output they expect"
E1=wsm-storyboard-timing/evals/report-checker-findings
sb=$(grep -o '{"dur".*' $E1/prompt.md); printf '%s' "$sb" > "$T/sb.json"
out=$(node wsm-storyboard-timing/scripts/check_timing.js "$T/sb.json" 2>&1)
miss=0; while IFS= read -r l; do q=$(sed -E 's/^  [-~] //' <<<"$l"); grep -qF -- "$q" <<<"$(cat $E1/graders/*.md)" || { miss=1; echo "       | grader lacks: $q"; }; done < <(grep -E '^  [-~] ' <<<"$out")
[ $miss -eq 0 ] && ok "report-checker-findings graders quote every current checker line" || bad "report-checker-findings graders out of date with check_timing.js"
E2=wsm-thai-ad-copy/evals/shorten-long-hooks
grep -E "^[0-9]\. \[" $E2/prompt.md | sed 's/^[0-9]\. /HOOK: /' > "$T/e2.txt"
expect "shorten-long-hooks prompt: hooks 1 and 3 fail, hook 2 passes" 1 "3 hook\(s\), 2 failing" -- python3 $H "$T/e2.txt"
for n in 16 24; do grep -q "($n base glyphs)" $E2/graders/*.md && ok "shorten-long-hooks graders state the $n-glyph count" || bad "grader count $n missing"; done

echo; echo "$pass passed, $fail failed"; [ $fail -eq 0 ]
