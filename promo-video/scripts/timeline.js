// Paragraph timing: char-proportional estimate, snapped to the nearest measured pause (silencedetect -30dB/0.3s).
const fs = require('fs'), path = require('path');
const dir = process.argv[2];
const DUR = 178.99, START = 0.15, END = 178.6;
const pauses = [2.86,5.32,6.68,8.14,10.44,21.24,24.61,33.61,37.94,44.99,50.39,52.50,64.83,71.54,86.57,92.39,95.82,98.68,103.62,112.58,139.41,157.60,165.87,169.49,172.15,174.02,176.36];
const clean = (s) => s.replace(/\[[^\]]*\]/g, ' ').replace(/\.\.\./g, ' ').replace(/\s+/g, ' ').trim();
const paras = fs.readdirSync(dir).filter((f) => /^p\d+\.txt$/.test(f)).sort().map((f) => clean(fs.readFileSync(path.join(dir, f), 'utf8')));
const len = paras.map((p) => p.replace(/\s/g, '').length), tot = len.reduce((a, b) => a + b, 0);
let acc = 0; const b = [START];
for (let i = 0; i < paras.length - 1; i++) {
  acc += len[i]; const est = START + (END - START) * acc / tot;
  const near = pauses.reduce((m, p) => Math.abs(p - est) < Math.abs(m - est) ? p : m, 1e9);
  b.push(Math.abs(near - est) < 3 && near > b[b.length - 1] + 1 ? near : +est.toFixed(2));
}
b.push(END);
const out = paras.map((text, i) => {
  const s = b[i], e = b[i + 1];
  // subtitle chunks: split on spaces into pieces of ≤ 34 chars, timed by char share
  const words = text.split(' '); const chunks = []; let cur = '';
  for (const w of words) { if ((cur + ' ' + w).trim().length > 34 && cur) { chunks.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }
  if (cur) chunks.push(cur);
  const cl = chunks.map((c) => c.replace(/\s/g, '').length), ct = cl.reduce((a, x) => a + x, 0);
  let t = s; const subs = chunks.map((c, k) => { const d = (e - s) * cl[k] / ct; const o = { s: +t.toFixed(2), e: +(t + d).toFixed(2), text: c }; t += d; return o; });
  return { i: i + 1, s, e, text, subs };
});
fs.writeFileSync('src/timeline.json', JSON.stringify({ dur: DUR, paras: out }, null, 1));
out.forEach((p) => console.log(p.i, p.s, p.e, (p.e - p.s).toFixed(1), p.subs.length, p.text.slice(0, 40)));
