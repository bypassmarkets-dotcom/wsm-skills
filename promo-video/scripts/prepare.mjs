// 1) Camera plates → src/cams.json   2) Esri World Imagery tiles for those plates → public/tiles/{z}/{y}/{x}.jpg
// Tiles are cached locally so renders are reproducible and work where the browser can't reach the tile host.
import fs from 'node:fs';
const geo = JSON.parse(fs.readFileSync('src/geo.json', 'utf8'));
const W = 1080, H = 1920;
const mx = (lon) => (lon + 180) / 360;
const my = (lat) => { const s = Math.sin((lat * Math.PI) / 180); return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI); };
const ilat = (y) => (360 / Math.PI) * Math.atan(Math.exp((0.5 - y) * 2 * Math.PI)) - 90;
const bboxOf = (pts) => pts.reduce((a, [x, y]) => [Math.min(a[0], x), Math.min(a[1], y), Math.max(a[2], x), Math.max(a[3], y)], [Infinity, Infinity, -Infinity, -Infinity]);
const fit = (b, box) => {
  const [x0, y0, x1, y1] = [mx(b[0]), my(b[3]), mx(b[2]), my(b[1])];
  const ws = Math.min((box[2] - box[0]) / (x1 - x0), (box[3] - box[1]) / (y1 - y0));
  const cx = (x0 + x1) / 2 - ((box[0] + box[2]) / 2 - W / 2) / ws, cy = (y0 + y1) / 2 - ((box[1] + box[3]) / 2 - H / 2) / ws;
  return { center: [+(cx * 360 - 180).toFixed(6), +ilat(cy).toFixed(6)], zoom: +Math.log2(ws / 512).toFixed(4) };
};
const cams = {
  route: fit(bboxOf(geo.route), [130, 300, 950, 1030]),
  district: fit(bboxOf(geo.district.geometry.coordinates[0]), [110, 470, 970, 1300]),
  close: { center: [103.45016, 16.94372], zoom: 14.2 },
  closeB: { center: [103.54769, 17.12449], zoom: 13.4 },
};
fs.writeFileSync('src/cams.json', JSON.stringify(cams, null, 1));
console.log(cams);

const URL_T = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile';
const jobs = [];
for (const c of Object.values(cams)) {
  const ideal = c.zoom + 1; // 256-px raster tiles on a 512-px world
  for (const z of new Set([Math.floor(ideal), Math.ceil(ideal)].map((z) => Math.min(18, z)))) {
    const n = 2 ** z, ws = 512 * 2 ** c.zoom;
    const cx = mx(c.center[0]), cy = my(c.center[1]);
    const x0 = Math.floor((cx - W / 2 / ws) * n) - 1, x1 = Math.floor((cx + W / 2 / ws) * n) + 1;
    const y0 = Math.floor((cy - H / 2 / ws) * n) - 1, y1 = Math.floor((cy + H / 2 / ws) * n) + 1;
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) jobs.push([z, y, x]);
  }
}
let got = 0, skip = 0;
const run = async ([z, y, x]) => {
  const f = `public/tiles/${z}/${y}/${x}.jpg`;
  if (fs.existsSync(f)) { skip++; return; }
  const r = await fetch(`${URL_T}/${z}/${y}/${x}`);
  if (!r.ok) { console.warn('miss', z, y, x, r.status); return; }
  fs.mkdirSync(`public/tiles/${z}/${y}`, { recursive: true });
  fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); got++;
};
for (let i = 0; i < jobs.length; i += 6) await Promise.all(jobs.slice(i, i + 6).map(run));
console.log(`tiles: ${jobs.length} needed, ${got} downloaded, ${skip} cached`);
