// QC for WSM_CUTS: required fields, unique numbers, subtitle timing/overlap, beat coverage,
// HOOK ≤ 3.1 s, CTA present, and an on-screen honesty note for demo-geometry cuts (no > 10).
// usage: node validate_cuts.js assets/wsm/ads-cuts.js [--dump cuts.json]
if (!process.argv[2]) { console.error('usage: node validate_cuts.js assets/wsm/ads-cuts.js [--dump cuts.json]'); process.exit(2); }
global.window = {}; require(require('path').resolve(process.argv[2]));
const cuts = window.WSM_CUTS, out = []; let bad = 0;
const need = ['id', 'short', 'dur', 'tagline', 'title', 'fit', 'cam', 'state', 'ui', 'subs', 'beats'];
const seenNo = new Set();
cuts.forEach((c, i) => {
  const no = c.no || i + 1, E = [], W = [];
  need.forEach((k) => { if (c[k] == null) E.push(`missing ${k}`); });
  if (seenNo.has(no)) E.push(`duplicate number ${no}`); seenNo.add(no);
  (c.subs || []).forEach(([a, b, s], k) => {
    if (!(a < b)) E.push(`sub ${k} start>=end`);
    if (b > c.dur) E.push(`sub ${k} ends ${b}s > dur ${c.dur}s`);
    const n = c.subs[k + 1]; if (n && n[0] < b) E.push(`sub ${k} overlaps next (${b} > ${n[0]})`);
    // Thai combining marks (vowels above/below, tone marks) take no horizontal reading time — count base glyphs only.
    const chars = s.replace(/\*\*/g, '').replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E\s]/g, '').length, cps = chars / (b - a);
    if (a >= 3.2 && cps > 17) W.push(`sub ${k} fast: ${cps.toFixed(1)} glyph/s`);
  });
  const B = c.beats || [];
  if (B.length && B[0][0] !== 0) E.push('beats do not start at 0');
  if (B.length && B[B.length - 1][1] !== c.dur) E.push(`beats end ${B[B.length - 1][1]} != dur ${c.dur}`);
  B.forEach((b, k) => { if (B[k + 1] && B[k + 1][0] !== b[1]) E.push(`beat gap/overlap at ${b[1]}s`); });
  if (!B.some((b) => b[2] === 'CTA')) E.push('no CTA beat');
  if (!B.some((b) => b[2] === 'HOOK' && b[1] <= 3.1)) E.push('HOOK must end by 3.1s');
  if (no > 10 && !/H\.note\(/.test(c.ui.toString())) E.push('demo cut without on-screen honesty note');
  if (E.length) bad++;
  out.push(`${E.length ? 'FAIL' : 'PASS'}  #${no} ${c.id} ${c.dur}s  subs=${(c.subs || []).length} beats=${B.length}${E.length ? '\n      - ' + E.join('\n      - ') : ''}${W.length ? '\n      ~ ' + W.join('\n      ~ ') : ''}`);
});
const di = process.argv.indexOf('--dump');
if (di > 0) require('fs').writeFileSync(process.argv[di + 1], JSON.stringify(cuts.map((c, i) => ({ no: c.no || i + 1, dur: c.dur, beats: c.beats.map((b) => b.slice(0, 3)), subs: c.subs.map((x) => x.slice(0, 2)) }))));
console.log(out.join('\n')); console.log(`\n${cuts.length} cuts · ${bad} failing`); process.exit(bad ? 1 : 0);
