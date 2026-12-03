---
name: wsm-geo-map-camera
description: Map camera and geo math for WSM / วังสามหมอ satellite map videos — Mapbox camera moves (fly, drift, orbit, mix, route follow), deterministic frame-exact map rendering, parcel outlines from corner coordinates or metre offsets, side lengths, distances, bearings, and area in ไร่-งาน-ตร.ว. with a script that computes them. Use this whenever the user wants to fly the camera from A to B, orbit a plot, set zoom/pitch/bearing, draw or trace a parcel boundary, convert coordinates or m² to rai-ngan-wa, measure a distance, or make a Mapbox scene render the same every frame — even outside the WSM engine. Never estimate an area by eye; compute it.
---

# WSM Geo Map & Camera

Map videos in this system are **deterministic**: the camera is a pure function of *t*, and every frame
waits for the map to finish drawing before it is captured. That is what lets a 45 s flyover render
identically on any machine.

## Camera object
`{ center: [lng, lat], zoom, pitch, bearing }`. Zoom is defined for a **1080 px wide** stage (engines add
an offset for the real canvas width). Pitch 0–60° (45° establishing, 18° top-down for outlines, 60° low
orbit). Bearing in degrees clockwise from north.

## Camera moves (identical in the HTML engine and Remotion)
```ts
const eio   = (x) => x < .5 ? 4*x*x*x : 1 - Math.pow(-2*x + 2, 3) / 2;   // flights
const esine = (x) => -(Math.cos(Math.PI*x) - 1) / 2;                      // drifts
const pr    = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
// mix: lerp centre/zoom/pitch; bearing takes the short way round
const mix = (a, b, t) => { const d = ((b.bearing - a.bearing + 540) % 360) - 180;
  return { center: [lerp(a.center[0], b.center[0], t), lerp(a.center[1], b.center[1], t)],
           zoom: lerp(a.zoom, b.zoom, t), pitch: lerp(a.pitch, b.pitch, t), bearing: a.bearing + d*t }; };
const fly   = (a, b, t, dip = 0) => { const c = mix(a, b, eio(t)); c.zoom -= dip * Math.sin(Math.PI*t); return c; };
const drift = (c, p, db = 9, dz = .12) => ({ ...c, bearing: c.bearing + db*esine(p), zoom: c.zoom + dz*esine(p) });
const orbit = (c, p, db, dz = 0, dp = 0) => ({ ...c, bearing: c.bearing + db*p, zoom: c.zoom + dz*p, pitch: c.pitch + dp*p });
```
- **fly** between two cameras over 2–3 s; add `dip` (0.5–1.5 zoom) for long hops so the viewer sees context.
- **drift** during holds (bearing ±9–14°, zoom +0.1–0.2) — the camera is never still.
- **orbit** around a plot (150–200° over 12–15 s, pitch +6°) to show access and neighbours.
- Chain them piecewise by *t*, and start each segment from the **end state** of the previous one
  (`drift(K.hi, 1, …)`), otherwise the camera jumps at the boundary.

Example (45 s parcel): `0–3 drift(hi) → 3–5.6 fly(hi→top) → 5.6–18 drift(top) → 18–20.5 fly(top→low)
→ 20.5–35 orbit(low, esine(p), 200, −0.3, 6) → 35–45 fly(back out)`.

## Deterministic rendering
- Map options: `interactive: false`, `fadeDuration: 0`, `preserveDrawingBuffer: true`, raster
  `raster-fade-duration: 0`.
- Per frame: set data → `map.jumpTo(cam(t))` → wait for `idle` → capture. In Remotion that is
  `delayRender` / `continueRender`; in Playwright it is the engine's `__wsmSeek(t)` promise.
- Style: Esri World Imagery raster (saturation −0.08, contrast +0.08, brightness-max 0.92) on AWS
  terrarium DEM with terrain exaggeration ×1.4; background `#0b0d10`.
- Lines: gold `#e3b448` 5 px with a 14 px blurred glow underneath; fills gold at 0.18 opacity.
- The token comes from an environment variable (`REMOTION_MAPBOX_TOKEN` or the engine's config) — never
  paste a token into a skill, a cut or a commit.

`references/MapLayer.tsx` is a complete Remotion implementation of this; reuse it rather than writing a
new map component.

## Geo math
```ts
hav(a, b)          // great-circle km between [lng,lat] points (R = 6371)
mLL(c, x, y, rot)  // offset c by x/y metres (east/north), rotated rot° → [lng,lat]
                   // 1° lng = 111320·cos(lat) m, 1° lat = 110540 m
brg(a, b)          // initial bearing, degrees from north
```
Area: shoelace formula in local metres around the first corner. Thai units:
**1 ไร่ = 4 งาน = 400 ตร.ว. = 1,600 m²; 1 งาน = 400 m²; 1 ตร.ว. = 4 m².**

### Compute — use the script, don't do it in your head
```
node scripts/geo.js '[[lng,lat],[lng,lat],[lng,lat],[lng,lat]]'
node scripts/geo.js '{"center":[103.4465,16.9415],"offsets":[[-70,-90],[78,-78],[66,98],[-82,86]],"rot":12}'
```
It prints side lengths (m), perimeter, area (m²), `rai_ngan_wa` and the `method` used (the second
example gives "16-1-48", 26,192 m²). Quote its output.
- **Corners** are projected to local metres on the WGS84 ellipsoid (meridian and prime-vertical radii at
  the mean latitude): accurate to < 0.01% for a parcel. The engine's `hav` uses a sphere and is ~0.5% off
  on north–south lengths, so don't use it for numbers you show as measurements.
- **center + offsets** (a drawn/demo shape) uses the offsets directly — they are already metres, so the
  result is exact for the shape as designed and matches `kit.ts`.
- `--engine` reproduces the HTML engine / `kit.ts` numbers (sphere + 111320/110540 scales). Use it only
  to match a value an existing cut already shows on screen; say so if you do. Every number from it is **`calc`** (badge คำนวณ) — it is the
area of the shape you were given, not the deed area. If the corners are a sketch or a demo shape, the
cut also needs the demo honesty note (see the `wsm-data-honesty` skill).

Tracing a boundary: reveal the ring side by side with `trace(p)` — for `p` in 0..1, take
`n = sides·p`, keep the first `floor(n)+1` corners and add a point `n − floor(n)` along the current side.

## Real data rules (data.js in the HTML engine)
`window.WSM_DATA` is the **only** source of real geography for the Wang Sam Mo project: `route`
(Udon → Wang Sam Mo, `km` 98.5, `min` 106, from Mapbox Directions), `tambon` (6 polygons with DOPA
`code`, `area` km², centroid `c`), `district` polygon, `bbox`. Read from it; never add invented features
to it. Demo geometry (sample parcel centre, sample sites, tambon centroids used as plot positions) lives
in the cut, is labelled as a sample, and is replaced by client coordinates when they arrive.
