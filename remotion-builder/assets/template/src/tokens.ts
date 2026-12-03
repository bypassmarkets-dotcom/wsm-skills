// WSM Geo-Ad tokens for Remotion. Source of truth: source/assets/wsm/ads.css + ads.js.
// Every px is canvas px on a 1080×1920 composition.
export const canvas = {
  width: 1080, height: 1920, fps: 30,
  gutter: 72, brandTop: 66, noteTop: 118, hudTop: 190, chipsTop: 1110, subsTop: 1340,
  barMax: 96, // letterbox height at bar=1
  logoZone: { right: 56, bottom: 110, width: 340, height: 200 },
} as const;

export const color = {
  film0: '#000000', film1: '#050607', film2: '#0b0d0c', mapBg: '#0b0d10',
  gold: '#e3b448', gold2: '#f6d27e', sun: '#fff3c4',
  paddy: '#7fb069', paddyInk: '#cfe6c2',
  cream: '#f4eee0', inkWarm: '#fff7df', muted: '#c9c2b0', onGold: '#16150f',
  panel: 'rgba(9,11,10,.74)', panelCta: 'rgba(8,10,9,.8)', subsBg: 'rgba(5,6,7,.62)',
  line: 'rgba(244,238,224,.16)', lineGold: 'rgba(227,180,72,.4)',
  src: 'rgba(244,238,224,.55)', note: 'rgba(244,238,224,.62)',
} as const;

export const font = {
  serif: '"Noto Serif Thai", serif',
  sans: '"IBM Plex Sans Thai", sans-serif',
  mono: '"IBM Plex Mono", monospace',
} as const;

export const type = {
  mega: 300, km: 144, hook: 136, tambon: 96, cta: 82, pin: 50, sub: 50, hookSub: 48,
  chip: 42, btn: 42, tag: 34, row: 32, kicker: 30, hudK: 28, brand: 26, hudRow: 25, note: 21, src: 20, badge: 19,
} as const;

export const radius = { meter: 8, tag: 14, sub: 18, hud: 22, cta: 28, pill: 60 } as const;

// Provenance badges — every on-screen value declares one (see README › Honesty).
export const status = {
  ok:   { label: 'ข้อมูลจริง',     ink: '#cfe6c2', border: 'rgba(127,176,105,.7)', dashed: false },
  calc: { label: 'คำนวณ',         ink: '#f6d27e', border: 'rgba(227,180,72,.6)', dashed: false },
  demo: { label: 'ตัวอย่าง',       ink: '#c9c2b0', border: 'rgba(244,238,224,.16)', dashed: false },
  wait: { label: 'รอข้อมูลยืนยัน', ink: '#e9a08f', border: 'rgba(233,138,119,.6)', dashed: true },
  sim:  { label: 'แนวคิดจำลอง',   ink: '#c9b8f0', border: 'rgba(183,139,234,.6)', dashed: false },
} as const;
export type Status = keyof typeof status;

// Timing conventions (seconds) — match ads-cuts.js
export const timing = {
  hookEnd: 3.1,          // hook out by 3.1s
  barOpen: [3, 3.8],     // letterbox opens
  barCloseLead: 0.8,     // closes this long before CTA
  ctaFromEnd: 9.6,       // CTA starts at dur − 9.6 (45s → 35.4)
  holdMin: 2.0,          // any text stays ≥ 2s
  fadeIn: 0.4, fadeOut: 0.4,
} as const;
