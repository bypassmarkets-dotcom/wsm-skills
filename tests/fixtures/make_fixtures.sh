#!/bin/bash
# Regenerate the small synthetic media fixtures used by tests/run.sh. Output is committed; rerun only
# when a fixture needs to change. Everything is synthetic (ffmpeg test sources), nothing is a real ad.
# usage: bash tests/fixtures/make_fixtures.sh [out_dir=tests/fixtures]
#        (tests/check_fixtures.py builds into a temp dir and compares with the committed copies)
set -euo pipefail
D=${1:-$(dirname "$0")}; mkdir -p "$D"; cd "$D"
rm -rf frames audio qc; mkdir -p frames/c1 audio qc

# 1) encode.sh input: 40 tiny JPEG frames (4 s at 10 fps). JPEG decodes as full-range yuvj420p,
#    which is exactly what used to leak into the delivery file before the out_range=tv fix.
ffmpeg -v error -f lavfi -i "testsrc2=size=54x96:rate=10:duration=4" -q:v 8 frames/c1/%05d.jpg

# 2) encode.sh input: 4 s audio bed at a deliberately wrong level (~-26 LUFS), 8 kHz mono to keep it small.
#    A single-pass loudnorm used to land well off -15 LUFS on input like this.
ffmpeg -v error -f lavfi -i "sine=f=220:sample_rate=8000:duration=4" -f lavfi -i "anoisesrc=a=0.02:c=pink:r=8000:d=4:seed=7" \
  -filter_complex "[0][1]amix=inputs=2:normalize=0,volume=-20dB" -ac 1 -ar 8000 -c:a pcm_s16le audio/a1.wav

# 3) QC negatives at full delivery spec except for ONE property each (4 s, 1080x1920, 30 fps, AAC, -15 LUFS).
SRC="color=c=0x203040:size=1080x1920:rate=30:duration=4"
AUD="sine=f=440:sample_rate=48000:duration=4"
#    a) pix_fmt yuvj420p (old encode.sh output) — qc_video.sh must FAIL the pix_fmt check
ffmpeg -v error -y -f lavfi -i "$SRC" -f lavfi -i "$AUD" -vf format=yuvj420p -c:v libx264 -preset ultrafast -crf 40 \
  -af "loudnorm=I=-15:TP=-3:LRA=11" -c:a aac -b:a 64k -ar 48000 -shortest qc/bad_yuvj420p.mp4
#    b) loudness OK (-15 LUFS) but one 10 ms burst puts the true peak near -0.7 dBTP, hotter than the
#       -1.5 dBTP spec — qc_video.sh must FAIL the true-peak check and PASS loudness
ffmpeg -v error -y -f lavfi -i "$SRC" -f lavfi -i "anoisesrc=a=0.5:c=pink:r=48000:d=4:seed=7" \
  -f lavfi -i "aevalsrc='if(between(t\\,2\\,2.01)\\,0.5*sin(2*PI*1000*t)\\,0)':s=48000:d=4" \
  -filter_complex "[1:a]loudnorm=I=-15:TP=-6:LRA=11,volume=2.9dB[n];[n][2:a]amix=inputs=2:normalize=0,aresample=48000[a]" \
  -map 0:v -map "[a]" -c:v libx264 -preset ultrafast -crf 40 -pix_fmt yuv420p -c:a aac -b:a 64k -ar 48000 -shortest qc/bad_true_peak.mp4
du -sh frames audio qc
