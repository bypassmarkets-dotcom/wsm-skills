// Minimal WSM_CUTS for validate_cuts.js: HOOK ends exactly at the 3.1 s limit → must PASS.
window.WSM_CUTS = [{ no: 1, id: 'fixture', short: 'f', dur: 30, tagline: 't', title: 'T', fit: {}, cam: {}, state: {},
  ui: function (H) { return null; },
  subs: [[0.2, 1.6, 'ที่ดินติดถนน'], [3.4, 5.2, 'เนื้อที่ 2 ไร่']],
  beats: [[0, 3.1, 'HOOK'], [3.1, 12, 'PLOT'], [12, 22.5, 'ROAD'], [22.5, 30, 'CTA']] }];
