#!/usr/bin/env node
// Parcel geometry for WSM videos: side lengths, perimeter, area (m²) and ไร่-งาน-ตร.ว.
// Same math as kit.ts (hav, mLL, raiNganWa) and the parcel11 cut (local-metre shoelace area).
// usage:
//   node geo.js parcel.json
//   node geo.js '[[103.44,16.94],[103.45,16.94],[103.45,16.95]]'
// input: [[lng,lat],...]  |  {"corners":[[lng,lat],...]}  |  {"center":[lng,lat],"offsets":[[x_m,y_m],...],"rot":12}
// output (stdout JSON): { corners, sides_m, perimeter_m, area_m2, rai_ngan_wa, status: "calc" }
const fs = require('fs');
const arg = process.argv[2];
if (!arg) { console.error('usage: node geo.js <file.json | inline JSON>'); process.exit(2); }
const raw = fs.existsSync(arg) ? fs.readFileSync(arg, 'utf8') : arg;
const inp = JSON.parse(raw);

const rad = (d) => (d * Math.PI) / 180;
const hav = (a, b) => { const dLa = rad(b[1] - a[1]), dLo = rad(b[0] - a[0]); const h = Math.sin(dLa / 2) ** 2 + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dLo / 2) ** 2; return 2 * 6371 * Math.asin(Math.sqrt(h)); };
const mLL = (c, x, y, rot = 0) => { const r = rad(rot), xr = x * Math.cos(r) - y * Math.sin(r), yr = x * Math.sin(r) + y * Math.cos(r); return [c[0] + xr / (111320 * Math.cos(rad(c[1]))), c[1] + yr / 110540]; };
// 1 ไร่ = 4 งาน = 400 ตร.ว. = 1600 m²; 1 งาน = 100 ตร.ว. = 400 m²; 1 ตร.ว. = 4 m²
const raiNganWa = (m2) => {
  let w = Math.round((m2 / 4) * 10) / 10;           // square wa, 0.1 precision
  const r = Math.floor(w / 400); w -= r * 400;
  const n = Math.floor(w / 100); w -= n * 100;
  let wa = Math.round(w), rr = r, nn = n;
  if (wa === 100) { wa = 0; nn += 1; } if (nn === 4) { nn = 0; rr += 1; }  // carry after rounding
  return { text: `${rr}-${nn}-${wa}`, rai: rr, ngan: nn, wa };
};

let P;
if (Array.isArray(inp)) P = inp;
else if (inp.corners) P = inp.corners;
else if (inp.center && inp.offsets) P = inp.offsets.map(([x, y]) => mLL(inp.center, x, y, inp.rot || 0));
else { console.error('input needs corners or center+offsets'); process.exit(2); }
if (P.length < 3) { console.error('need at least 3 corners'); process.exit(2); }
if (P[0][0] === P[P.length - 1][0] && P[0][1] === P[P.length - 1][1]) P = P.slice(0, -1);  // drop closing point

const ring = [...P, P[0]];
const sides = P.map((q, i) => hav(q, ring[i + 1]) * 1000);
const c = ring[0], kx = 111320 * Math.cos(rad(c[1])), ky = 110540;
let s = 0;
for (let i = 0; i < P.length; i++) { const a = ring[i], b = ring[i + 1]; s += (a[0] - c[0]) * kx * ((b[1] - c[1]) * ky) - (b[0] - c[0]) * kx * ((a[1] - c[1]) * ky); }
const area = Math.abs(s / 2);
const rnw = raiNganWa(area);
console.log(JSON.stringify({
  corners: P.map((p) => [+p[0].toFixed(6), +p[1].toFixed(6)]),
  sides_m: sides.map((x) => +x.toFixed(1)),
  perimeter_m: +sides.reduce((a, b) => a + b, 0).toFixed(1),
  area_m2: +area.toFixed(1),
  rai_ngan_wa: rnw.text,
  rai_ngan_wa_parts: { rai: rnw.rai, ngan: rnw.ngan, wa: rnw.wa },
  status: 'calc',
  note: 'Computed from the given corners (flat-earth local metres; < 0.1% error for parcels). Badge: คำนวณ. Not a deed area.',
}, null, 1));
