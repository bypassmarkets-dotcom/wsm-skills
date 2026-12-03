---
name: wsm-render-qc
description: Render WSM / วังสามหมอ 9:16 videos to delivery MP4 and quality-check them before they go out — Playwright frame capture of the HTML map engine (GPU or CPU/lite), ffmpeg encode to 1080×1920 30 fps H.264/AAC with faststart, Remotion render commands, and a QC script that checks codec, size, fps, duration and loudness and pulls hook/mid/CTA stills to look at. Use this whenever the user asks to render, export, encode, เรนเดอร์, ทำเป็น mp4, check a video file, "is this ready for TikTok/Reels", or deliver final files — and whenever you are about to tell anyone a render succeeded. Never report a render you did not actually run.
compatibility: ffmpeg/ffprobe; Python 3 + Playwright Chromium for HTML capture; Node for Remotion.
---

# WSM Render & QC

A video is "done" only when the file exists, its specs check out, and someone has **looked at frames
from it**. This skill gets you there and keeps the report honest.

## Delivery spec
1080×1920 · 30 fps (`30/1`) · H.264 High, CRF 20, `yuv420p` · AAC 192 kbps 48 kHz · `+faststart` ·
duration = cut `dur` ± 0.2 s · loudness −16…−14 LUFS integrated, true peak ≤ −1.5 dBTP.
File name: `out/ep<no>.mp4` (HTML engine) or `out/<CompId>.mp4` (Remotion).

## Path A — HTML map engine (Wangsammo Ad Cuts 9x16.html)
Full details and gotchas: `references/render-pipeline.md`. In short:
1. Serve the project over HTTP (Mapbox needs http, not file://):
   `setsid -f python3 -m http.server 8800 > /dev/null 2>&1 < /dev/null`
2. Capture frames (resumable; skips existing frames):
   - GPU: `python3 scripts/render_cut.py 11 30 1 ''`
   - CPU sandbox: `python3 scripts/render_cut.py 11 10 0.6 '&lite=1&pr=0.6'` (≈1.4 s/frame, terrain mesh
     skipped → flat ground; **say so in the report**)
   Long jobs: start with `setsid -f … < /dev/null` so a tool timeout doesn't kill them; run cuts one at a
   time on 2-core machines.
3. Audio bed per cut (the `wsm-audio-mix` skill makes `audio/a<no>.wav`). There is no recorded voice-over
   unless the user supplied one — say so.
4. Encode: `bash scripts/encode.sh <no> <capture_fps> [frames] [audio] [out]` → `out/ep<no>.mp4`
   (motion-interpolates the capture fps up to 30, applies two-pass loudnorm −15 LUFS / −1.5 dBTP, outputs yuv420p).

## Path B — Remotion
```
npx remotion still src/index.ts WSM-Test-overlays out/t.png --frame=360     # smoke test, no GPU/token
npx remotion render src/index.ts <CompId> out/<CompId>.mp4 --codec h264 --crf 20 --gl=angle
#   CPU box: --gl=swiftshader --concurrency=1  (~1–3 s/frame)
```
Map compositions need `REMOTION_MAPBOX_TOKEN` in the environment and internet access for tiles.

## QC — run it on every file you deliver
```
bash scripts/qc_video.sh out/ep11.mp4 45 qc
```
It prints PASS/FAIL for codec, size, fps, pix_fmt, audio, duration, loudness and true peak, and writes
`qc/ep11_hook.jpg` (1.5 s), `_mid.jpg` (dur/2) and `_cta.jpg` (dur − 3). Then **open the three stills and
look at them**: hook title readable and inside the frame, map actually loaded (not black or grey tiles),
fonts are Thai brand fonts (not a fallback), honesty note present when demo geometry is shown, CTA card
and button visible, bottom-right logo zone empty. A file that passes ffprobe but shows a black map is a
failed render.

## Reporting
Report exactly what happened, in this shape:
```
Rendered:  out/ep11.mp4 — 45.0 s, 1080×1920, 30/1, h264 + aac, <size from ls>
QC:        qc_video.sh ALL PASS (I = <measured> LUFS, TP = <measured> dBTP)
Looked at: hook / mid / CTA stills — <what you saw>
Caveats:   CPU lite capture (flat terrain); no voice-over; demo parcel
Not done:  <anything skipped or failed, with the error>
```
Never write "rendered" for a file you did not create in this session, never invent sizes or durations,
and never skip the stills. If a step could not run here (no GPU, no token, no network), say which and
give the exact command for the user's machine.
