#!/bin/bash
# Encode frames + audio bed into the delivery MP4.
# usage: encode.sh <cut_no> <capture_fps> [frames_dir=frames] [audio_dir=audio] [out_dir=out]
# Output: 1080x1920, 30 fps (motion-interpolated from capture fps), H.264 High CRF 20, AAC 192k, -16 LUFS, faststart.
set -e
C=$1; F=$2; FR=${3:-frames}; AU=${4:-audio}; O=${5:-out}; mkdir -p "$O"
ffmpeg -y -loglevel error -framerate "$F" -i "$FR/c$C/%05d.jpg" -i "$AU/a$C.wav" \
  -vf "scale=1080:1920:flags=lanczos,framerate=fps=30:interp_start=0:interp_end=255:scene=100,format=yuv420p" \
  -c:v libx264 -preset medium -crf 20 -profile:v high \
  -af "loudnorm=I=-16:TP=-1.5:LRA=11" -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart \
  "$O/ep$C.tmp.mp4"
mv "$O/ep$C.tmp.mp4" "$O/ep$C.mp4"
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate:format=duration -of compact "$O/ep$C.mp4"
