#!/bin/bash
# Regression tests for the WSM scripts, using the synthetic fixtures in tests/fixtures/.
# Covers the encode/QC fixes: yuv420p (not yuvj420p) from JPEG frames, two-pass loudness on target,
# true-peak limit -1.5 dBTP, HOOK limit 3.1 s in both timing validators, mix_vo.sh refusing a VO longer
# than the bed, and a usage message (exit 2) from every script run without arguments.
# usage: bash tests/run.sh          (needs ffmpeg/ffprobe, node, python3 with numpy+scipy)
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

echo; echo "$pass passed, $fail failed"; [ $fail -eq 0 ]
