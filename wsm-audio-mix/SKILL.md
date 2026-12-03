---
name: wsm-audio-mix
description: Sound for WSM / วังสามหมอ 9:16 map and land videos — a procedural music bed with whooshes on beat changes, ticks on subtitles and a swell under the CTA (no samples, no AI music), voice-over mixing with music ducked ~8 dB under the voice, and loudness to −14…−16 LUFS with true peak −1.5 dBTP for TikTok/Reels/YouTube. Use this whenever the user asks for เสียง, เพลงประกอบ, sound effects, SFX, a music bed, adding or mixing a voiceover/บทพากย์ with music, ducking, loudness, LUFS, "the voice is too quiet" or "the music is too loud" — even if they only say "add audio". Video encoding and file QC belong to wsm-render-qc.
compatibility: Python 3 with numpy + scipy; ffmpeg.
---

# WSM Audio Mix

The picture is calm and documentary, so the sound is too: a low drone pad, soft pulse and air, with
small transitions that mark the edit. The voice (when there is one) always wins.

## Targets
| Item | Target |
|---|---|
| Integrated loudness | **−14 to −16 LUFS** (default −15, used by `mix_vo.sh` and `encode.sh`; social platforms normalise around −14) |
| True peak | **≤ −1.5 dBTP** |
| Music under VO | ducked **≈ 8 dB** while the voice speaks, 20 ms attack / 350 ms release |
| Format | 48 kHz, stereo, WAV for intermediates; AAC 192 kbps in the delivery MP4 |

## 1. Music + SFX bed (procedural)
```
python3 scripts/sfx_bed.py cuts.json audio/        # → audio/a<no>.wav per cut
```
`cuts.json` is a list of `{no, dur, beats:[[a,b,name]], subs:[[a,b]]}`. For the HTML engine, export it
with the cut validator's `--dump cuts.json` (geo-ad-cut-builder / wsm-storyboard-timing skills); for any
other video, write it by hand from the beat table. What it makes, per cut:
- pad (55 / 82.4 / 110 / 165 Hz with a 9 s LFO), band-passed air, a soft 1.6 s pulse; fades in 1.2 s,
  out 1.8 s
- a **whoosh 0.45 s before every beat change**, panned alternately
- a quiet **tick at each subtitle start**
- a **swell 0.2 s after the CTA beat starts** (the beat must be named `CTA`)
- peak-normalised to −6 dBFS (final loudness is set at the mix/encode stage)

It is deterministic (fixed random seed), so re-running gives the same file.

## 2. Mix with voice-over
```
bash scripts/mix_vo.sh vo.wav audio/a11.wav mix.wav [duck_db=8] [lufs=-15] [tp=-1.5]
```
- The VO is the key for a sidechain compressor on the bed. The key is flattened first (`compand`), so
  the duck depth is the same for quiet and loud voices; measured on a test bed: −17.5 → −25.4 dB
  (≈ 7.9 dB) with both a quiet and a loud VO.
- Then two-pass `loudnorm` to the target; the script prints the measured `I` and `Peak` of the result —
  quote those numbers, don't restate the target as if it were the measurement.
- Output length = bed length; the VO is padded with silence. If the VO is longer than the bed minus a
  0.3 s tail, the script stops instead of cutting the voice off — lengthen the cut's `dur` and regenerate
  the bed, or trim the VO.
- Line up the VO with the subtitles first (subtitle starts are the VO cue points).

If there is **no recorded voice-over**, say so plainly in the report ("bed + SFX only; subtitles carry
the script"). Don't generate or imply a voice that doesn't exist.

## 3. Into the video
The encode step (`encode.sh` in the `wsm-render-qc` skill) muxes `audio/a<no>.wav` and applies two-pass
loudnorm to −15 LUFS / −1.5 dBTP — the same target as `mix_vo.sh`, so a mastered mix passes through almost unchanged. If you mixed a VO, pass the mixed file as that cut's audio. For Remotion, put the files
in `public/` and use `<Audio>` (VO at volume 1, music around 0.12 ≈ −18 dB if you are not pre-mixing).

## Checks before you report
- `ffmpeg -i mix.wav -af ebur128=peak=true -f null -` → I within −16…−14, peak ≤ −1.5.
- Listen-through points: first whoosh at the first beat change, no clipping at the CTA swell, VO
  intelligible over the bed everywhere.
- Report measured numbers, the duck depth used, and whether a real VO was included.
