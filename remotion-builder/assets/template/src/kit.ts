// Time toolkit — identical math to `X` in ads.js so HTML previews and Remotion renders match frame-for-frame.
import { useCurrentFrame, useVideoConfig } from 'remotion';

export const useT = () => { const f = useCurrentFrame(); const { fps } = useVideoConfig(); return f / fps; };
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const pr = (t: number, a: number, b: number) => clamp((t - a) / (b - a), 0, 1);
export const eio = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const eout = (x: number) => 1 - Math.pow(1 - x, 3);
export const eout2 = (x: number) => 1 - (1 - x) * (1 - x);
export const esine = (x: number) => -(Math.cos(Math.PI * x) - 1) / 2;
export const fio = (t: number, a: number, b: number, fi = 0.4, fo = 0.4) => Math.max(0, Math.min(pr(t, a, a + fi), 1 - pr(t, b - fo, b)));
/** left-to-right mask reveal used by every headline */
export const wipe = (p: number): React.CSSProperties => ({ clipPath: `inset(-40% ${(1 - eout(p)) * 100}% -40% 0)` });

// ── cameras ──
export type Cam = { center: [number, number]; zoom: number; pitch: number; bearing: number };
export const mix = (a: Cam, b: Cam, t: number): Cam => {
  const d = ((b.bearing - a.bearing + 540) % 360) - 180;
  return { center: [lerp(a.center[0], b.center[0], t), lerp(a.center[1], b.center[1], t)], zoom: lerp(a.zoom, b.zoom, t), pitch: lerp(a.pitch, b.pitch, t), bearing: a.bearing + d * t };
};
export const fly = (a: Cam, b: Cam, t: number, dip = 0): Cam => { const c = mix(a, b, eio(t)); c.zoom -= dip * Math.sin(Math.PI * t); return c; };
export const drift = (c: Cam, p: number, db = 9, dz = 0.12): Cam => ({ ...c, bearing: c.bearing + db * esine(p), zoom: c.zoom + dz * esine(p) });
export const orbit = (c: Cam, p: number, db: number, dz = 0, dp = 0): Cam => ({ ...c, bearing: c.bearing + db * p, zoom: c.zoom + dz * p, pitch: c.pitch + dp * p });

// ── geo ──
const rad = (d: number) => (d * Math.PI) / 180;
export const hav = (a: number[], b: number[]) => { const dLa = rad(b[1] - a[1]), dLo = rad(b[0] - a[0]); const h = Math.sin(dLa / 2) ** 2 + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dLo / 2) ** 2; return 2 * 6371 * Math.asin(Math.sqrt(h)); };
/** offset lng/lat by x/y metres (rotated rot°) */
export const mLL = (c: number[], x: number, y: number, rot = 0): [number, number] => { const r = rad(rot), xr = x * Math.cos(r) - y * Math.sin(r), yr = x * Math.sin(r) + y * Math.cos(r); return [c[0] + xr / (111320 * Math.cos(rad(c[1]))), c[1] + yr / 110540]; };
export const raiNganWa = (m2: number) => { const w = m2 / 4, r = Math.floor(w / 400), n = Math.floor((w - r * 400) / 100); return `${r}-${n}-${Math.round(w - r * 400 - n * 100)}`; };

/** "**word**" → [{text, em}] for gold emphasis */
export const parseMd = (s: string) => s.split(/\*\*(.+?)\*\*/g).map((text, i) => ({ text, em: i % 2 === 1 }));
