---
name: wsm-design-system
description: The WSM (วังสามหมอ / Wang Sam Mo) geo-ad design system — dark filmic gold-on-satellite look for vertical 9:16 Thai real-estate and land motion ads. Holds every token (colours, fonts, type scale, layout anchors, radii, glass, glow, motion curves) and the visual rules, and routes to the right WSM skill for copy, timing, honesty, maps, overlays, Remotion, rendering or audio. Use this whenever the user mentions WSM, วังสามหมอ, the gold/black filmic land-ad style, asks for colours, fonts, CSS or tokens in this style, wants a poster, thumbnail, slide or UI that should match these videos, or starts any new WSM video and needs to know which skill to use — even if they only say "make it look like our map ads".
---

# WSM Geo-Ad Design System

The look: **dark filmic documentary over live satellite imagery**. Golden rice-ear gold, paddy green
and cotton cream on film black. Thai first. Every value is canvas px on a fixed **1080×1920 stage at
30 fps** — scale the stage to fit the screen, never the tokens.

## Files in this skill
- `assets/colors_and_type.css` — all tokens as CSS custom properties plus `.wsm-*` type roles and the
  Google Fonts import. Link it or copy values from it; never invent colours.
- `assets/tokens.json` — the same tokens as data (colour, type, spacing, radius, shadow/glow, blur,
  easing, timing), for code generators and design tools.
- `assets/frames/` — three reference frames from a real render (hook at 1.5 s, data panel at 12 s,
  CTA at 42 s). Look at them before designing anything new in this style.

## Which skill does the work
This skill owns the look. For the job itself, use the matching skill by name:

| Task | Skill |
|---|---|
| Hooks, subtitles, kickers, CTA wording in Thai | `wsm-thai-ad-copy` |
| Beat table, subtitle timing, letterbox, CTA start time | `wsm-storyboard-timing` |
| Whether a number may appear, provenance badges, "—", honesty notes | `wsm-data-honesty` |
| Mapbox camera moves, parcel outlines, distances, ไร่-งาน-วา | `wsm-geo-map-camera` |
| Editing `Wangsammo Ad Cuts 9x16.html` / `ads-cuts.js` | `geo-ad-cut-builder` |
| A Remotion project or composition | `remotion-builder` |
| Hook, HUD, DataPanel, CtaCard, Letterbox components | `wsm-react-overlays` |
| Frames → MP4, ffprobe, QC before delivery | `wsm-render-qc` |
| SFX bed, voice-over mix, loudness | `wsm-audio-mix` |

If a listed skill is not installed, apply the rules below yourself and say which skill would help.

## Colour

| Token | Value | Role |
|---|---|---|
| `film-0` | `#000000` | letterbox bars |
| `film-1` | `#050607` | stage background |
| `map-bg` | `#0b0d10` | map background layer |
| `gold` | `#e3b448` | lines, pins, meters, rules, kickers, CTA button |
| `gold-2` | `#f6d27e` | **only** emphasised words and values (`**word**`) |
| `paddy` | `#7fb069` | ok / done / real |
| `paddy-ink` | `#cfe6c2` | text on paddy outlines |
| `cream` | `#f4eee0` | primary ink |
| `muted` | `#c9c2b0` | secondary ink, HUD labels |
| `ink-on-gold` | `#16150f` | text on the gold button |
| `st-wait` | `#e98a77` (ink `#e9a08f`) | waiting for data — always a **dashed** outline |
| `st-sim` | `#b78bea` (ink `#c9b8f0`) | reserved for simulation / concept |
| `panel` | `rgba(9,11,10,.74)` | HUD, chip, tag glass |
| `panel-cta` | `rgba(8,10,9,.80)` | CTA card glass |
| `subs-bg` | `rgba(5,6,7,.62)` | subtitle card |
| `line` | `rgba(244,238,224,.16)` | 1.5 px glass border |
| `line-gold` | `rgba(227,180,72,.40)` | CTA card border |

One accent only: gold. Never add a second accent colour, and never bold a whole line for emphasis.

## Type
Fonts (Google Fonts; wait for them before the first rendered frame):
```css
@import url("https://fonts.googleapis.com/css2?family=Noto+Serif+Thai:wght@500;700;800&family=IBM+Plex+Sans+Thai:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap");
```
- **Noto Serif Thai 800** — hooks 136 (line-height 1.22), CTA titles 82, tambon names 96, map pins 50.
- **IBM Plex Sans Thai** — everything read in motion: subtitles 50/600, chips 42/500, button 42/700,
  tags 34, panel rows 32, kicker 30/600 gold, HUD label 28 muted, big numbers 144/700 tabular.
- **IBM Plex Mono** — sources 20, honesty notes 21, codes 26, badges 19.

Full scale: mega 300 · km 144 · hook 136 · tambon 96 · cta 82 · pin 50 · sub 50 · hook-sub 48 · chip 42 ·
btn 42 · tag 34 · row 32 · kicker 30 · hud-k 28 · brand 26 · hud-row 25 · note 21 · src 20 · badge 19.

## Layout (1080×1920)
- Gutters 72 left and right.
- Anchors from the top: brand **66**, note **118**, HUD **190** (+ letterbox height), hook **330**, CTA
  **560**, chips **1110**, subtitles **1340**.
- **Logo zone** 340×200 at right 56 / bottom 110 stays empty — no panels, chips or labels there.
- Letterbox bars grow 0 → 96 px; HUD, note and brand ride under them (`top + bar`).

## Surfaces, radii, elevation
- Glass: `panel` fill + `backdrop-filter: blur(12px chip | 14px HUD | 16px CTA)` + 1.5 px `line` border.
- Radii: meter 8 · tag 14 · subtitle 18 (no border) · HUD 22 · CTA 28 (`line-gold` border) · pill 60.
- **Glow, not shadow.** Gold/paddy dots and meters glow in their own colour (`0 0 16–30px`). Pins get a
  dark 7 px halo. Text over imagery gets `text-shadow: 0 2px 14px #000`. No grey drop shadows, no
  gradients on panels.
- What counts as a shadow: any `box-shadow` whose colour is black, grey or a dark `rgba(…)` — a blurred
  `0 0 18px rgba(0,0,0,.45)` is still a drop shadow, not a glow. A `box-shadow` may only use `gold` or
  `paddy` (the `glow-*` tokens). Dark colours appear in exactly two places: the pin's 7 px halo ring and
  `text-shadow` on text over imagery. Glass panels and the CTA card/button get **no** `box-shadow` —
  their edge is the 1.5 px border and the backdrop blur.

## CTA button recipe
The button inside the CTA card, exactly as the video engine draws it (`wsm-react-overlays` `CtaCard`).
`.wsm-cta-btn` in `assets/colors_and_type.css` is this same rule:
```css
.wsm-cta-btn {
  display: inline-flex; align-items: center; gap: 20px;
  padding: 22px 40px;
  border-radius: var(--r-pill);          /* 60px */
  background: var(--gold);               /* #e3b448 */
  color: var(--ink-on-gold);             /* #16150f */
  font: 700 var(--t-btn) var(--sans);    /* IBM Plex Sans Thai 700, 42px */
  border: 0;
  box-shadow: none;                      /* optional: var(--glow-gold) — never a dark shadow */
  transform-origin: left center;
}
```
The label ends with ` →`. It fades in 1.6–2.1 s after the card starts, then pulses
`scale(1 + 0.035·max(0, sin(4·(t − start))))` — computed from *t*, never a CSS animation. Hover states
don't exist in a video; skip them unless the user is building a web page.

## Motion
- Every frame is a pure function of *t* (seconds). No CSS transitions, keyframes, timers or randomness.
- Curves: cubic-out `eout` for entrances, cubic in-out `eio` for camera flights, sine for drifts.
- Headlines reveal with a left→right clip-path wipe, staggered 0.3 s per line. Chips slide in from
  −50 px. The CTA card rises from +50 px; its button pulses 3.5 %. Fades 0.3–0.5 s.
- **Something always moves** — drift, orbit or route follow. A static frame is a bug.

## Imagery and icons
- Backgrounds are full-bleed real satellite (Esri World Imagery on terrain ×1.4), desaturated ~8 %,
  with a 6 % gold soft-light wash and a vignette. No flat colour slides.
- **Never** phones or hands holding phones. No stock mock-ups. No emoji.
- No icon set. Status = glowing 16 px dots, outlined badges, and pins (30 px gold disc + halo + stem).
  Functional unicode only: → ✓ ✕ ⟲ ＋ ◎ × · — ▶ ❚❚.
- No logo asset exists: the wordmark is the text **วังสามหมอ** in gold sans 600 at the brand anchor,
  followed by a muted tagline. The client's logo goes in the logo zone, supplied per job.

## Check CSS before handing it over
`python3 scripts/check_css.py your.css` fails any dark/grey `box-shadow` or `drop-shadow()` (including
soft blurred ones) and any CTA button that strays from the recipe above (gold background, ink-on-gold
text, pill radius, `700 var(--t-btn) var(--sans)`, shadow `none` or exactly `var(--glow-gold)`). Raw
values that equal a token come back as warnings — swap in the token. Run it on CSS you write and quote
the result; without a shell, give the command and say you haven't run it.

## Answering token and style questions
Quote values from `assets/colors_and_type.css` or `assets/tokens.json` exactly. When you write CSS or
a component in this style, use the custom-property names (`var(--gold)`, `var(--r-hud)`) so the output
stays linked to the system.

## Do / don't
| Do | Don't |
|---|---|
| Badge every on-screen value with its provenance | Show a guessed number — use "—" |
| One `gold-2` emphasis per line | Bold whole lines or add a second accent |
| Glass + same-colour glow | Grey/black drop shadows (even soft blurred ones), gradient panels |
| Keep the bottom-right logo zone empty | Put labels or chips in it |
| Keep the camera moving | Hold a fully static frame |
| Real satellite imagery | Flat slides, phone mock-ups, emoji |
