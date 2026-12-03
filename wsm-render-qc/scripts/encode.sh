#!/bin/bash
# Encode frames + audio bed into the delivery MP4.
# usage: encode.sh <cut_no> <capture_fps> [frames_dir=frames] [audio_dir=audio] [out_dir=out]
# Output: 1080x1920, 30 fps (motion-interpolated from capture fps), H.264 High CRF 20, yuv420p (TV range),
#         AAC 192k 48 kHz, two-pass loudnorm to -15 LUFS / -1.5 dBTP (same target as mix_vo.sh), faststart.
set -euo pipefail
[ $# -ge 2 ] || { echo "usage: encode.sh <cut_no> <capture_fps> [frames_dir=frames] [audio_dir=audio] [out_dir=out]" >&2; exit 2; }
C=$1; F=$2; FR=${3:-frames}; AU=${4:-audio}; O=${5:-out}; mkdir -p "$O"
A="$AU/a$C.wav"; [ -f "$A" ] || { echo "FAIL audio not found: $A" >&2; exit 1; }
I=-15; TP=-1.5
# pass 1: measure the audio so pass 2 can normalise linearly (single-pass loudnorm misses the target)
J=$(ffmpeg -hide_banner -nostats -i "$A" -af "loudnorm=I=$I:TP=$TP:LRA=11:print_format=json" -f null - 2>&1 | sed -n '/^{/,/^}/p')
g() { echo "$J" | sed -n "s/.*\"$1\" : \"\(.*\)\".*/\1/p"; }
LN="loudnorm=I=$I:TP=$TP:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true"
# JPEG frames decode as full-range yuvj420p; scale to TV range so the file is plain yuv420p.
ffmpeg -y -loglevel error -framerate "$F" -i "$FR/c$C/%05d.jpg" -i "$A" \
  -vf "scale=1080:1920:flags=lanczos:out_range=tv,framerate=fps=30:interp_start=0:interp_end=255:scene=100,format=yuv420p" \
  -c:v libx264 -preset medium -crf 20 -profile:v high -pix_fmt yuv420p -color_range tv \
  -af "$LN,aresample=48000" -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart \
  "$O/ep$C.tmp.mp4"
mv "$O/ep$C.tmp.mp4" "$O/ep$C.mp4"
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,pix_fmt:format=duration -of compact "$O/ep$C.mp4"
