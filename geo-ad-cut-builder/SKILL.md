---
name: geo-ad-cut-builder
description: Add, edit, QC and render vertical 9:16 real-estate 3D-map ad cuts (Mapbox satellite + terrain, Thai subtitles, dark-filmic gold UI) inside the existing HTML engine "Wangsammo Ad Cuts 9x16.html" and its assets/wsm/ files (ads-cuts.js, ads.js, ads.css, data.js). Use this skill whenever the user asks to add service N, change a cut's camera, storyboard, subtitles or overlays, check the cuts with the validator, or render the HTML cuts to MP4, or mentions WSM_CUTS, ads-cuts.js, วังสามหมอ, แผนที่ 3 มิติ, แนวเขตที่ดิน, เส้นทาง, ภูมิประเทศ, ขอบเขตตำบล — even if they do not name the file. For Remotion/React projects use remotion-builder instead.
compatibility: Browser preview for authoring. Rendering needs Python 3 + Playwright Chromium (swiftshader OK), ffmpeg, numpy/scipy; Node for the validator.
---

# Geo Ad Cut Builder

Builds short-form (30–60 s) vertical map ads on one deterministic engine. Every frame is a pure
function of `(cut, t)`, so a cut is just data + three functions. You almost never touch the engine;
you write a **cut object** and, rarely, a new overlay helper or map layer.

Paths below are relative to the user's engine project (the folder holding the HTML file). Scripts are
in this skill's `scripts/` folder — call them by their path inside the skill.

## File map (edit these, do not create parallel copies)

| File | Role | Touch when |
|---|---|---|
| `Wangsammo Ad Cuts 9x16.html` | Shell: stage 1080×1920, tabs, scrubber, storyboard panel | Almost never |
| `assets/wsm/ads-cuts.js` | **All cut definitions** → `window.WSM_CUTS = [...]` | Every new / edited cut |
| `assets/wsm/ads.js` | Engine: camera math, toolkit `X`, overlay helpers `H`, map layers, `apply(t)`, render protocol | New helper, new layer, new state key |
| `assets/wsm/ads.css` | Overlay styling (gold `#e3b448`, paddy `#7fb069`, cream `#f4eee0`, panel glass) | New helper styling |
| `assets/wsm/data.js` | **Only source of real data**: route (98.5 km / 106 min), 6 tambon polygons + DOPA codes/areas, district bbox | Never invent into it |

The user's standing rule for this project: **extend existing files, do not add new HTML/CSS/JS**.
Keep cuts 1–5 byte-for-byte unless asked.

## Workflow for a new cut

1. **Read the brief into a beat table** first: HOOK (0–3 s) → 2 body beats → CTA (last ~10 s).
   Write the `beats` array before any code; it drives the storyboard panel and the QC.
2. **Classify every on-screen fact** (see Honesty below). If a number is not in `data.js` and not
   computable from geometry you drew, it gets a `รอข้อมูลยืนยัน` badge, not a value.
3. **Write the cut object** in `ads-cuts.js` (contract below). Reuse `K` cameras and `H` helpers.
4. **Register it** by appending to `window.WSM_CUTS`. Set `no` so tabs show the service number;
   `?cut=<no>` deep-links to it.
5. **Validate**: `node <skill>/scripts/validate_cuts.js assets/wsm/ads-cuts.js` → must be 0 failing.
6. **Preview** the file, scrub the beat boundaries, toggle "โซนโลโก้" to confirm the bottom-right
   logo zone stays clean.
7. **Render** (only when asked) — see `references/render-pipeline.md`.

## Cut contract

```js
const C16 = {
  id: 'slug', no: 16, short: 'tab label ≤ 14 chars', dur: 45,
  tagline: 'บริการที่ 16 · …',          // shown top-left under brand
  title: 'storyboard title (TH + EN)', fit: 'who it is for',
  cam(t, X)   { return {center, zoom, pitch, bearing}; },   // zoom is 1080-px-relative
  state(t, X) { return { ...layer/HUD state, see DEF }; },
  ui(t, X)    { return '<html string of overlays>'; },
  subs:  [[start, end, 'ข้อความ **คำเน้น**'], ...],           // verbatim VO, **gold**
  beats: [[a, b, 'ACT', 'ภาพ/กล้อง', 'กราฟิก', 'หน้าที่ VO'], ...],
};
```

Full toolkit/state/helper reference: `references/engine-api.md` (read it before writing `state`/`ui`).

### Timing conventions (why: these match how Reels/TikTok viewers drop off)
- HOOK ends by 3.1 s; big serif `H.hook` title, ≤ 2 lines, ≤ ~9 Thai glyphs per line at 136 px.
- Letterbox `bar` opens at ~3–4 s and closes ~0.6–0.8 s before CTA, so HUDs slide under it (`BAR`).
- Hold any text ≥ 2 s before replacing it; something must always move (drift/orbit, never static).
- CTA starts at `dur − 9.6…10` (45 s cuts: 35.4; 60 s: 48.4–50.4). Button pulse is automatic.
- Subtitle cards: no overlaps, ≤ 2 lines at 50 px, sync the gold word to the spoken keyword.

The `wsm-storyboard-timing` and `wsm-thai-ad-copy` skills go deeper on beats and wording if installed.

### Layout safety
- Stage is 1080×1920. Overlays use `left/right: 72px`. HUD tops: `190 + BAR` (or 210 for a tag
  under a note). Subtitles live at y = 1340. Chips default y = 1110 (use 1150 if a HUD is tall).
- Bottom-right 340×200 above y≈1610 is the **logo zone** — projected labels auto-fade there
  (`lzFade`); never place panels there.
- No phones / hands-holding-phones imagery, ever.

## Honesty rules (non-negotiable for this client)

Every value on screen is one of these, and the badge says which (`H.panel` row `st`):

| `st` | Badge | Use for |
|---|---|---|
| `ok` | ข้อมูลจริง / custom | From `data.js` or a named public layer (Mapbox Streets/OSM, Esri, AWS Terrain, GISTDA) |
| `calc` | คำนวณ | Derived from geometry or astronomy you computed (side lengths, rai-ngan-wa of a demo shape, sun azimuth) |
| `demo` | ตัวอย่าง | Progress/illustrative state |
| `wait` | รอข้อมูลยืนยัน | Deed size, utility lines, road distance to an unknown plot — show "—", draw nothing |
| `sim` | แนวคิดจำลอง | Masterplans, massing, concept roads |

Plus: any cut using demo geometry (`PC`, `SC`, `CMP`, invented parcels) must render
`H.note(...)` for its whole duration saying it is a sample / not a real boundary (the validator fails
cuts numbered above 10 without one). Never draw power/water lines without data. Never present a concept
image as current site condition. The `wsm-data-honesty` skill has the full decision procedure.

## Adding engine capability (only if a cut truly needs it)
- New map layer: add source+layer hidden in `map.on('load')`, add its key to `DEF`, drive it in
  `apply()` via the cached `paint()` (it dedupes setPaintProperty calls — keep values rounded).
- New overlay: add to `H` in `ads.js`, style in `ads.css` under the "services 11–15 components"
  block, keep it a pure function of `t` (no DOM state, no CSS transitions — render must be frame-exact).
- Expose new geometry to cuts through `X` rather than globals.

## Scripts in this skill
| Script | Use |
|---|---|
| `scripts/validate_cuts.js` | QC every cut; `--dump cuts.json` exports beats/subs for audio |
| `scripts/render_cut.py` | Playwright frame capture per cut (resumable) |
| `scripts/sfx_bed.py` | Procedural music bed + whoosh/tick/swell per cut |
| `scripts/encode.sh` | Frames + audio → 1080×1920 30 fps H.264/AAC MP4 |

## Final report to the user
List: cuts added/changed, files edited, validator output, what was rendered (paths, duration,
codec), and open issues (e.g. "demo parcel — needs client coordinates/deed to go real").
Do not claim success for anything you did not actually run.
