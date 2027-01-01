---
name: remotion-builder
description: Build any video in Remotion (React → MP4) with the WSM / วังสามหมอ geo-ad system — vertical 9:16 ads, map flyovers, data explainers, product promos, captioned shorts, or ports of existing HTML animations — starting from a ready project template (tokens, time kit, overlays, deterministic Mapbox layer, cut registry, font loader). Use whenever the user says "Remotion", "React video", "render to mp4 with React", "make this a Remotion composition", "port the HTML cut to Remotion", or wants a programmatic/deterministic video, even if Remotion is not named but the deliverable is a code-rendered video. For cuts inside Wangsammo Ad Cuts 9x16.html use geo-ad-cut-builder instead.
compatibility: Node ≥ 18, npm. Map cuts need WebGL (GPU or --gl=swiftshader), a REMOTION_MAPBOX_TOKEN env var, and internet for tiles.
---

# Remotion Builder

Every Remotion frame is a pure function of `frame`. This system works in **seconds** (`useT()`) and reuses
the WSM engine's math, so a scene authored in the HTML preview renders in Remotion unchanged.

## Start a project from the template
`assets/template/` is a complete, tested Remotion 4 project (`package.json`, `tsconfig.json`, `src/`).
Copy it, don't rewrite it:
```bash
cp -r <skill>/assets/template ./remotion && cd remotion && npm i
export REMOTION_MAPBOX_TOKEN=pk....        # only for map cuts; never commit it
npx remotion studio src/index.ts           # preview
```
```
src/tokens.ts      palette, type, radii, status badges, timing   ← never hard-code colours in scenes
src/kit.ts         useT, pr, fio, eio/eout/esine, wipe, fly/drift/orbit/mix, hav, mLL, raiNganWa, parseMd
src/overlays.tsx   Grade Letterbox Brand Progress Hook Chips Badge Panel BigNumberHud Note Cta Subtitles
src/MapLayer.tsx   deterministic Mapbox (delayRender per frame, wait for 'idle')
src/AdCut.tsx      the 9:16 shell; takes a CutSpec (map → grade → ui → letterbox → brand → subs → progress → audio)
src/cuts/parcel11.tsx  complete worked example (45 s parcel boundary cut)
src/registry.tsx   { compositionId: CutSpec } — add new cuts here; includes WSM-Test-overlays (no map)
src/fonts.tsx      BrandFonts (delayRender until Google Fonts are ready)
src/Root.tsx       one <Composition> per registry entry, props = { cutId }
```

## 0. Decide the shape first (write it down before you code)
- **Canvas**: 1080×1920 @30 (Reels/TikTok, default), 1080×1080, or 1920×1080. Keep tokens in canvas px.
- **Beat table**: `[[a, b, ACT, camera/visual, graphics, VO purpose], …]`. HOOK ends by 3.1 s, the body
  runs as 2–3 beats, the CTA covers the last ~10 s (`dur − 9.6`).
- **Script**: `subs: [[start, end, 'text **keyword**'], …]`. No overlaps, ≤ 2 lines, every line ≥ 2 s.
- **Facts list**: tag each number `ok | calc | demo | wait | sim`. Anything unverified shows "—" with `wait`.

(The `wsm-storyboard-timing`, `wsm-thai-ad-copy` and `wsm-data-honesty` skills cover these in depth.)

## 1. Adding a cut
1. Copy `src/cuts/parcel11.tsx` to `src/cuts/<slug><no>.tsx` and fill in the `CutSpec`
   (`id, no, dur, brand, tagline, cam, geo?, bar, ui, subs, beats, audio?, backdrop?`).
2. Add it to `CUTS` in `src/registry.tsx` (key = composition id, e.g. `WSM-12-multi`).
3. Open it in the studio and scrub the beat boundaries.

For a non-map ad (product, footage, stills), set `backdrop: <OffthreadVideo …/>` or `<Img …/>`;
everything else stays the same.

## 2. Rules that keep renders frame-exact
- Read time only through `useT()`. **No** `useState` timers, CSS transitions, `@keyframes`, `Date.now()`
  or `Math.random()` — use `random('seed')` from remotion if you need noise.
- Animate with windows: `op = fio(t, a, b, .4, .4)`, enter with `eout(pr(t, a, a+.5))`, reveal headlines
  with `wipe(p)`.
- Async work (fonts, tiles, data) goes through `delayRender` / `continueRender`. `BrandFonts` already
  does this for the three families.
- Media via `staticFile()` from `public/`: `<OffthreadVideo>` for clips, `<Img>` for stills, `<Audio>`.
- **Props must be JSON-safe.** Remotion serialises `defaultProps`/`inputProps`; functions and JSX are
  dropped (`cut.bar is not a function`). Pass ids only and resolve them in `registry.tsx`.
- `<Sequence from={sec*fps} durationInFrames={…}>` for scene blocks; inside it `useT()` is local time.
- Something must always move (camera drift, push-in 1.02→1.09, slow orbit). A static frame is a bug.

## 3. Visual system (mirrored in `src/tokens.ts`)
Film black `#050607`; gold `#e3b448` for lines/pins/CTA; gold-2 `#f6d27e` for **emphasis words**; paddy
`#7fb069` for ok; cream `#f4eee0` ink. Noto Serif Thai 800 for hooks/CTA titles, IBM Plex Sans Thai for
body and tabular numbers, IBM Plex Mono for sources and notes. Glass `rgba(9,11,10,.74)` + blur 12–16 +
1.5 px `rgba(244,238,224,.16)` border; radii 14 tag · 22 HUD · 28 CTA · 60 pill. Glow, never grey drop
shadows. Gutters 72; brand y66; HUD y190+bar; chips y1110; subtitles y1340; bottom-right 340×200 logo
zone stays clear. No phones, no emoji.

## 4. Porting an HTML animation
1. Lift its timing functions verbatim into `kit.ts` (for WSM they are already identical).
2. Turn each DOM-string helper into a component that calls `useT()`; class styles become inline styles
   from `tokens`.
3. Map/WebGL: `preserveDrawingBuffer: true`, `fadeDuration: 0`, `interactive: false`, `jumpTo` per frame.
4. Check with `npx remotion still … --frame=N` at the hook, the middle and the CTA, and compare with the
   HTML preview at the same *t*.

## 5. Render + QC
- Smoke test without a GPU or token:
  `npx remotion still src/index.ts WSM-Test-overlays out/t.png --frame=360`.
- Type check: `npx tsc --noEmit -p .`
- Render only when the user explicitly asks for a render or export; until then, check with the type check
  and stills above: `npx remotion render src/index.ts <CompId> out/x.mp4 --codec h264 --crf 20`
  (`--gl=angle` with a GPU; `--gl=swiftshader --concurrency=1` on CPU boxes, ~1–3 s/frame).
- Audio target: −14 to −16 LUFS integrated, true peak −1.5 dBTP, music ducked ~8 dB under VO
  (`audio.musicVol` defaults to 0.12).
- QC after a render: ffprobe duration/size/fps, then pull 3 stills and look at them (the `wsm-render-qc` skill has a
  script). **Never report a render you did not run.**

## 6. Honesty (non-negotiable for client work)
Each value is `ok` (real, named source), `calc` (computed), `demo` (illustrative), `wait` ("—") or
`sim` (concept). Demo geometry needs a `<Note>` for its whole duration. Never present AI or concept
imagery as the real site. Never show phones or hands holding phones.
