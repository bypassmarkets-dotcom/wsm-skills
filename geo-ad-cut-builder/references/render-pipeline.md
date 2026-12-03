# Render pipeline (HTML → MP4)

Deterministic frame capture: seek → wait for tiles → screenshot → ffmpeg.

## Steps
1. Serve the project root over HTTP (Mapbox needs http, not file://):
   `setsid -f python3 -m http.server 8800 > /dev/null 2>&1 < /dev/null`
2. Frames per cut (resumable — skips existing frames):
   `python3 scripts/render_cut.py <no> <fps> <dsf> '<query>'`
   - GPU machine: `render_cut.py 11 30 1 ''` → full quality, terrain on.
   - CPU sandbox (2 cores, swiftshader): `render_cut.py 11 10 0.6 '&lite=1&pr=0.6'` ≈ 1.4 s/frame.
     Terrain mesh is skipped (`lite`) — flat ground, everything else identical.
3. Audio bed + SFX per cut (procedural, no samples): `python3 scripts/sfx_bed.py cuts.json audio/`
   (export `cuts.json` with `node scripts/validate_cuts.js ads-cuts.js --dump cuts.json`).
   Whoosh 0.45 s before each beat change, tick at each subtitle start, swell under CTA.
   There is **no recorded voiceover yet** — subtitles carry the script. Mix VO in later with
   sidechain ducking (music −8 dB under voice).
4. Encode: `bash scripts/encode.sh <no> <fps>` → `out/ep<no>.mp4`
   1080×1920, 30 fps (motion-interpolated from the capture fps), H.264 High CRF 20, AAC 192k,
   two-pass loudnorm −15 LUFS / −1.5 dBTP (yuv420p TV range), faststart.
5. QC each file: `ffprobe` duration ≈ cut `dur`, 1080×1920, 30 fps; pull 3 frames (hook, mid, CTA)
   and look at them before reporting.

## Gotchas
- Run captures sequentially on 2-core boxes; two parallel Chromiums are slower than one.
- Long sandbox jobs must be started with `setsid -f … < /dev/null` or the tool timeout kills them.
- `page.screenshot` at device_scale_factor 1 with terrain can exceed 30 s/frame on CPU — use lite.
- First seek of a cut is slow (tile cold start); later frames reuse cache.
