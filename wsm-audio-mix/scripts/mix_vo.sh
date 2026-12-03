#!/bin/bash
# Mix a voice-over over a music/SFX bed with sidechain ducking, then two-pass loudnorm.
# usage: mix_vo.sh <vo.wav> <bed.wav> <out.wav> [duck_db=8] [target_lufs=-15] [tp=-1.5]
# - bed is ducked by ~duck_db while the VO speaks (sidechaincompress keyed by the VO)
# - output length = bed length (VO is padded); 48 kHz stereo 16-bit
set -e
[ $# -ge 3 ] || { echo "usage: mix_vo.sh <vo.wav> <bed.wav> <out.wav> [duck_db=8] [target_lufs=-15] [tp=-1.5]" >&2; exit 2; }
VO=$1; BED=$2; OUT=$3; DUCK=${4:-8}; I=${5:--15}; TP=${6:--1.5}
dur() { ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 "$1"; }
DV=$(dur "$VO"); DB=$(dur "$BED")
if awk -v v="$DV" -v b="$DB" 'BEGIN{exit !(v > b - 0.3)}'; then
  echo "FAIL voice-over (${DV}s) is longer than the bed (${DB}s) minus 0.3 s tail; it would be cut off." >&2
  echo "     Lengthen the cut (dur) and regenerate the bed, or trim the VO." >&2; exit 1
fi
# The key is flattened by compand (any speech above -45 dBFS → constant -12 dB), so the duck depth does
# not depend on how loud the VO is. With ratio 20 the gain reduction ≈ 0.95·(-11.7 − 20·log10(th)) dB;
# solve for th. Measured: th 0.1 → 7.9 dB, 0.08 → 9.7 dB, 0.12 → 6.4 dB.
TH=$(awk -v d="$DUCK" 'BEGIN{printf "%.4f", 10^((-11.7 - d/0.95)/20)}'); RATIO=20
PRE="[0:a]aformat=sample_rates=48000:channel_layouts=stereo,apad,asplit=2[vo][k0];\
[k0]compand=attacks=0.02:decays=0.3:points=-90/-90|-46/-90|-45/-12|0/-12[key];\
[1:a]aformat=sample_rates=48000:channel_layouts=stereo[bed];\
[bed][key]sidechaincompress=threshold=${TH}:ratio=${RATIO}:attack=20:release=350[duck];\
[duck][vo]amix=inputs=2:duration=first:normalize=0"
# pass 1: measure
J=$(ffmpeg -hide_banner -nostats -i "$VO" -i "$BED" -filter_complex "$PRE,loudnorm=I=$I:TP=$TP:LRA=11:print_format=json" -f null - 2>&1 | sed -n '/^{/,/^}/p')
g() { echo "$J" | sed -n "s/.*\"$1\" : \"\(.*\)\".*/\1/p"; }
# pass 2: apply with measured values (linear)
ffmpeg -hide_banner -loglevel error -y -i "$VO" -i "$BED" -filter_complex \
  "$PRE,loudnorm=I=$I:TP=$TP:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,aresample=48000" \
  -c:a pcm_s16le "$OUT"
echo "mixed → $OUT (duck ≈ ${DUCK} dB, threshold ${TH}, ratio ${RATIO})"
ffmpeg -hide_banner -nostats -i "$OUT" -af ebur128=peak=true -f null - 2>&1 | awk '/Summary/{f=1} f&&/I:|Peak:/'
