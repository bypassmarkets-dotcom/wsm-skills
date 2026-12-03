---
name: wsm-react-overlays
description: Ready-made React overlay components for WSM / วังสามหมอ 9:16 videos and design comps — Hook title, HudMeter big number, DataPanel with provenance badges, ProvenanceBadge, TambonCard, Checklist, Stepper, Chip/Chips, Subtitle, Pin/MapLabel, Tag/LengthTag, CtaCard and the Letterbox stage — usable static (thumbnails, mock-ups) or animated by time t (Remotion, browser previews). Use this whenever the user wants to add or style an on-screen element such as a HUD, ตัวเลขใหญ่, data panel, chips, subtitle card, map pin, CTA card or letterbox in this style, build a still frame or thumbnail of a WSM video, or asks which props a WSM component takes. For setting up and rendering a whole Remotion project, use remotion-builder.
---

# WSM React Overlays

Two builds of the same overlays, with identical look and timing:

| File | Where it runs | How you get time |
|---|---|---|
| `assets/bundle.js` + `assets/bundle.css` | Browser (classic script, React 18 UMD) → `window.WSM` | pass `t` (seconds) as a prop |
| `assets/overlays.tsx` | Remotion project (imports `tokens.ts` and `kit.ts` from the Remotion template) | `useT()` inside each component |
| `assets/index.d.ts` | Types for `bundle.js` — read it for exact props | — |

Both are pure functions of *t*: no timers, no CSS transitions, so every frame renders identically.

## Load order (browser)
```html
<link rel="stylesheet" href="bundle.css">            <!-- self-contained: Google Fonts import + all WSM tokens -->
<script src="https://unpkg.com/react@18/umd/react.production.min.js"></script>
<script src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"></script>
<script src="bundle.js"></script>
<script>const { Letterbox, Hook, HudMeter, DataPanel, CtaCard, kit } = window.WSM;</script>
```
Wait for `document.fonts.ready` before taking a screenshot.

## Static vs animated
- **Omit `t`** → the component renders fully shown (design comps, thumbnails, review boards).
- **Pass `t`** (+ `start`, `end`) → it fades, wipes, slides and pulses exactly like the video engine.
  In Remotion `t = frame / fps`; in a browser scrubber, `t` is the slider value.

## Components (props in `assets/index.d.ts`)
| Component | Use | Key props | Anchor |
|---|---|---|---|
| `Hook` | Opening question | `kicker`, `title: string[]` (1–2 lines, ≈9 Thai glyphs), `sub` | top 330, centred |
| `HudMeter` | Big number + progress meter | `label`, `value`, `unit`, `progress 0–1`, `left/mid/right`, `source` | top 190 + bar |
| `DataPanel` | Rows of values with badges | `label`, `rows: {label, value, status, badge, at}`, `source` | top 190 + bar |
| `ProvenanceBadge` | ok / calc / demo / wait / sim pill | `status`, `label` | inline |
| `TambonCard` | Tambon name + metadata | `code`, `name`, `nameEn`, `meta`, `index/total` | top 190 + bar |
| `Checklist` | ✓ / ✕ question rows | `rows: {ok, question, answer}` | HUD |
| `Stepper` | Process steps | `steps`, `current` | HUD |
| `Chip` / `Chips` | Stacked value chips | `ok` (paddy dot) | top 1110 (1150 if HUD is tall) |
| `Subtitle` | VO card, ≤ 2 lines (`\n`) | children | top 1340 |
| `Pin` / `MapLabel` | Projected map marker / label | `label`, `sub`, `stem` | projected x/y |
| `Tag` / `LengthTag` | Small glass label / mono side length | children | projected |
| `CtaCard` | Closing card, stays to the end | `kicker`, `title[]`, `pills[]`, `foot`, `button` (→ appended) | top 560 |
| `Letterbox` | 1080×1920 stage: bars, grade, brand, note, progress | `bar 0–1`, `brand`, `tagline`, `note`, `progress`, `background` | full stage |

`WSM.kit` exposes the time math: `pr, fio, eout, eio, esine, wipe, parseMd, raiNganWa, barAt(t, dur)`.

The Remotion file names them slightly differently: `Panel` (= DataPanel), `BigNumberHud` (= HudMeter),
`Badge`, `Chips` (list prop), `Cta` (= CtaCard), `Note`, `Subtitles`, plus `Grade`, `Brand`, `Progress`.

## Text and status rules
- Any text prop accepts `**word**` → gold-2 emphasis. One per line.
- A row with `status: 'wait'` must have `value: null` (renders "—", dimmed, **dashed** badge). Never pass a
  guessed value with `wait`; the `wsm-data-honesty` skill explains the statuses.
- `sim` (purple) only for concepts; `ok` needs a named source in `source`.
- Keep the bottom-right 340×200 logo zone (right 56, bottom 110) empty.

## Example (animated)
```js
const h = React.createElement, dur = 45, bar = WSM.kit.barAt(t, dur);
h(Letterbox, { bar, brand: 'วังสามหมอ', tagline: 'บริการที่ 11 · แนวเขตและขนาดแปลง',
               note: 'ภาพตัวอย่างการนำเสนอ · ไม่ใช่แนวเขตกรรมสิทธิ์จริง', progress: t / dur, background: mapLayer },
  h(Hook, { t, start: 0, end: 3.1, kicker: 'แนวเขต · รูปร่าง · สัดส่วน', title: ['แปลงนี้', '**หน้าตา**แบบไหน?'] }),
  h(DataPanel, { t, start: 6, end: 17.6, style: { position: 'absolute', left: 72, right: 72, top: 190 + 96 * bar },
    label: 'ข้อมูลแปลง · ตัวอย่างการแสดงผล', source: 'ตัวเลขคำนวณจากรูปทรงตัวอย่าง',
    rows: [ { at: 9.0,  label: 'ความยาวแต่ละด้าน', value: '148 · 177 · 148 · 177 ม.', status: 'calc' },
            { at: 11.4, label: 'พื้นที่รูปทรง', value: '16-1-48', status: 'calc' },
            { at: 13.6, label: 'ขนาดตามโฉนด / ระวาง', value: null, status: 'wait' } ] }),
  h(CtaCard, { t, start: 35.4, style: { position: 'absolute', left: 72, right: 72, top: 560 },
    kicker: 'บริการที่ 11 · วิดีโอแผนที่ 3 มิติ', title: ['โชว์แนวเขตแปลง', 'ให้**เห็นชัดเจน**'],
    pills: ['แนวเขตจากข้อมูลจริง', 'ไร่-งาน-ตร.ว.', 'หมุนรอบแปลง'], button: 'ทักมาสร้างวิดีโอ' }));
```
(The calc values above were computed from a demo shape with the `wsm-geo-map-camera` script.)

Position components yourself at the anchors; the map layer stays in the host project.
