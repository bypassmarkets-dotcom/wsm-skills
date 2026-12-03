#!/usr/bin/env node
// Check a standalone WSM storyboard (beats + subtitles) against the timing rules.
// usage: node check_timing.js storyboard.json
// storyboard.json: { "dur": 45, "beats": [[0,3,"HOOK"],...,[35.4,45,"CTA"]],
//                    "subs": [[0.15,1.6,"text **kw**"], ...],
//                    "holds": [[a,b,"label"], ...]   // optional: on-screen text windows (chips, panels)
//                    "bar": [3,3.8,34.6,35.4] }      // optional: letterbox open start/end, close start/end
const fs = require('fs');
if (!process.argv[2]) { console.error('usage: node check_timing.js storyboard.json'); process.exit(2); }
const sb = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const E = [], W = [], R = (x) => Math.round(x * 100) / 100;
const dur = sb.dur, B = sb.beats || [], S = sb.subs || [];
if (!(dur > 0)) E.push('dur missing');

// beats
if (!B.length) E.push('no beats');
if (B.length && B[0][0] !== 0) E.push('beats do not start at 0');
if (B.length && B[B.length - 1][1] !== dur) E.push(`beats end ${B[B.length - 1][1]} != dur ${dur}`);
B.forEach((b, k) => { if (B[k + 1] && B[k + 1][0] !== b[1]) E.push(`beat gap/overlap at ${b[1]}s`); });
const hook = B.find((b) => b[2] === 'HOOK'), cta = B.find((b) => b[2] === 'CTA');
if (!hook) E.push('no HOOK beat'); else if (hook[1] > 3.1) E.push(`HOOK ends ${hook[1]}s > 3.1s`);
if (!cta) E.push('no CTA beat');
else {
  const want = R(dur - 9.6);
  const short = dur <= 30 && cta[1] - cta[0] >= 6.5 && cta[0] >= dur - 7.5;  // 30 s exception
  if (!short && (cta[0] < dur - 12 || cta[0] > dur - 9.0)) E.push(`CTA starts ${cta[0]}s; expected ≈ ${want}s (dur − 9.6)`);
  if (!short && cta[1] - cta[0] < 9) W.push(`CTA lasts only ${R(cta[1] - cta[0])}s`);
}
const body = B.filter((b) => b[2] !== 'HOOK' && b[2] !== 'CTA');
if (body.length < 2 || body.length > 3) W.push(`${body.length} body beats (aim for 2–3)`);

// subtitles
S.forEach(([a, b, s], k) => {
  if (!(a < b)) E.push(`sub ${k} start>=end`);
  if (b > dur) E.push(`sub ${k} ends ${b}s > dur`);
  const n = S[k + 1]; if (n && n[0] < b) E.push(`sub ${k} overlaps next (${b} > ${n[0]})`);
  // Thai combining marks take no horizontal reading time — count base glyphs only.
  const chars = s.replace(/\*\*/g, '').replace(/[ัิ-ฺ็-๎\s]/g, '').length, cps = chars / (b - a);
  if (a >= 3.2 && cps > 17) W.push(`sub ${k} fast: ${cps.toFixed(1)} glyph/s`);
  if (chars > 34) W.push(`sub ${k} long: ${chars} glyphs (≤ 2 lines ≈ 30)`);
  const em = (s.match(/\*\*/g) || []).length / 2; if (em > 1) W.push(`sub ${k} has ${em} emphases (use 1)`);
});
if (S.length && !/ครับ/.test(S[S.length - 1][2])) W.push('last subtitle does not end with ครับ');

// holds
(sb.holds || []).forEach(([a, b, l]) => { if (b - a < 2) E.push(`"${l}" on screen ${R(b - a)}s < 2s`); });

// letterbox
if (sb.bar) {
  const [o0, o1, c0, c1] = sb.bar;
  if (Math.abs(o0 - 3) > 1 || Math.abs(o1 - 3.8) > 1) W.push(`bar opens ${o0}→${o1}s (convention 3→3.8)`);
  if (cta && Math.abs(c1 - cta[0]) > 0.3) W.push(`bar fully closed at ${c1}s, CTA at ${cta[0]}s`);
  if (cta && (cta[0] - c0 < 0.5 || cta[0] - c0 > 1.0)) W.push(`bar starts closing ${R(cta[0] - c0)}s before CTA (0.6–0.8)`);
}

console.log(E.length ? 'FAIL' : 'PASS', `dur=${dur}s beats=${B.length} subs=${S.length}`);
E.forEach((e) => console.log('  - ' + e)); W.forEach((w) => console.log('  ~ ' + w));
process.exit(E.length ? 1 : 0);
