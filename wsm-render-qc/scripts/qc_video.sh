#!/bin/bash
# QC a delivery MP4 against the WSM spec and pull 3 stills (hook, mid, CTA) to look at.
# usage: qc_video.sh <file.mp4> <expected_dur_s> [out_dir=qc] [w=1080] [h=1920] [fps=30]
# exit 0 = all checks pass, 1 = a check failed, 2 = usage error. Stills: <out_dir>/<name>_hook.jpg, _mid.jpg, _cta.jpg
set -u
[ $# -ge 2 ] || { echo "usage: qc_video.sh <file.mp4> <expected_dur_s> [out_dir=qc] [w=1080] [h=1920] [fps=30]" >&2; exit 2; }
F=$1; D=$2; O=${3:-qc}; W=${4:-1080}; H=${5:-1920}; R=${6:-30}
[ -f "$F" ] || { echo "FAIL file not found: $F"; exit 1; }
mkdir -p "$O"; N=$(basename "${F%.*}"); bad=0
v=$(ffprobe -v error -select_streams v:0 -show_entries stream=codec_name,width,height,r_frame_rate,pix_fmt -of default=nw=1 "$F")
a=$(ffprobe -v error -select_streams a:0 -show_entries stream=codec_name,sample_rate,channels -of default=nw=1 "$F")
dur=$(ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 "$F")
get() { echo "$1" | sed -n "s/^$2=//p"; }
chk() { if [ "$2" = "1" ]; then echo "PASS $1"; else echo "FAIL $1"; bad=$((bad+1)); fi; }
chk "video codec h264 ($(get "$v" codec_name))" "$([ "$(get "$v" codec_name)" = h264 ] && echo 1)"
chk "size ${W}x${H} ($(get "$v" width)x$(get "$v" height))" "$([ "$(get "$v" width)" = "$W" ] && [ "$(get "$v" height)" = "$H" ] && echo 1)"
chk "fps $R/1 ($(get "$v" r_frame_rate))" "$([ "$(get "$v" r_frame_rate)" = "$R/1" ] && echo 1)"
chk "pix_fmt yuv420p ($(get "$v" pix_fmt))" "$([ "$(get "$v" pix_fmt)" = yuv420p ] && echo 1)"
chk "audio stream aac ($(get "$a" codec_name))" "$([ "$(get "$a" codec_name)" = aac ] && echo 1)"
chk "duration ≈ ${D}s ±0.2 (${dur})" "$(awk -v a="$dur" -v b="$D" 'BEGIN{d=a-b; if(d<0)d=-d; print (d<=0.2)?1:0}')"
if [ -n "$(get "$a" codec_name)" ]; then
  L=$(ffmpeg -hide_banner -nostats -i "$F" -map 0:a:0 -af ebur128=peak=true -f null - 2>&1 | awk '/Integrated loudness/{f=1} f&&/I:/{i=$2} f&&/Peak:/{p=$2} END{print i, p}')
  I=${L% *}; P=${L#* }
  chk "loudness -16..-14 LUFS (I=$I)" "$(awk -v x="$I" 'BEGIN{print (x>=-16.6 && x<=-13.4)?1:0}')"
  chk "true peak ≤ -1.5 dBTP, 0.1 dB AAC tolerance (${P})" "$(awk -v x="$P" 'BEGIN{print (x<=-1.4)?1:0}')"
fi
for s in hook:1.5 mid:$(awk -v d="$dur" 'BEGIN{printf "%.2f", d/2}') cta:$(awk -v d="$dur" 'BEGIN{printf "%.2f", d-3}'); do
  k=${s%%:*}; t=${s#*:}
  ffmpeg -v error -y -ss "$t" -i "$F" -frames:v 1 -q:v 3 "$O/${N}_$k.jpg" && echo "still $O/${N}_$k.jpg (t=$t)"
done
echo "$([ $bad -eq 0 ] && echo ALL PASS || echo "$bad FAILED") — now open the 3 stills and look at them before reporting."
[ $bad -eq 0 ]  # exit 1 on any failure (2 is reserved for usage errors)
