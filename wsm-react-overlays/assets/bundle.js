/* @ds-bundle: {"format":4,"namespace":"WSM","components":[{"name":"Hook"},{"name":"TambonCard"},{"name":"HudMeter"},{"name":"DataPanel"},{"name":"ProvenanceBadge"},{"name":"Checklist"},{"name":"Stepper"},{"name":"Chip"},{"name":"Subtitle"},{"name":"Pin"},{"name":"Tag"},{"name":"CtaCard"},{"name":"Letterbox"}]} */
(function () {
  "use strict";
  var React = window.React;
  var h = React.createElement;
  var Fragment = React.Fragment;

  /* ── kit: identical math to kit.ts / ads.js, every value a pure function of t (seconds) ── */
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var pr = function (t, a, b) { return clamp((t - a) / (b - a), 0, 1); };
  var eio = function (x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  var eout = function (x) { return 1 - Math.pow(1 - x, 3); };
  var esine = function (x) { return -(Math.cos(Math.PI * x) - 1) / 2; };
  var fio = function (t, a, b, fi, fo) { fi = fi == null ? 0.4 : fi; fo = fo == null ? 0.4 : fo; return Math.max(0, Math.min(pr(t, a, a + fi), 1 - pr(t, b - fo, b))); };
  var wipe = function (p) { return { clipPath: "inset(-40% " + (1 - eout(p)) * 100 + "% -40% 0)" }; };
  var parseMd = function (s) { return String(s).split(/\*\*(.+?)\*\*/g).map(function (text, i) { return { text: text, em: i % 2 === 1 }; }); };
  var raiNganWa = function (m2) { var w = m2 / 4, r = Math.floor(w / 400), n = Math.floor((w - r * 400) / 100); return r + "-" + n + "-" + Math.round(w - r * 400 - n * 100); };
  var STATUS = {
    ok: "ข้อมูลจริง", calc: "คำนวณ", demo: "ตัวอย่าง", wait: "รอข้อมูลยืนยัน", sim: "แนวคิดจำลอง"
  };
  var cx = function () { return Array.prototype.filter.call(arguments, Boolean).join(" "); };
  // t === undefined → static (fully shown) frame; a number → animated per the source timing.
  var live = function (t) { return typeof t === "number"; };

  /** "**word**" → <b> in gold-2 (or the em class given) */
  function Md(props) {
    return h(Fragment, null, parseMd(props.children == null ? "" : props.children).map(function (p, i) {
      return p.em ? h("b", { key: i, className: props.emClass }, p.text) : h(Fragment, { key: i }, p.text);
    }));
  }

  function ProvenanceBadge(props) {
    var st = props.status || "demo";
    return h("em", { className: cx("wsm-badge", st, props.className), style: props.style }, props.label || STATUS[st]);
  }

  function Hook(props) {
    var t = props.t, a = props.start || 0, b = props.end == null ? 3.1 : props.end, lines = props.title || [];
    var box = {}, k = {}, rule = {}, sub = {};
    if (live(t)) {
      var op = fio(t, a, b, 0.3, 0.45);
      if (op <= 0) return null;
      box = { opacity: op, transform: "translateY(" + (1 - eout(pr(t, a, a + 0.9))) * 40 + "px) scale(" + (1 + 0.03 * pr(t, a, b)) + ")" };
      k = { opacity: pr(t, a, a + 0.3) };
      rule = { width: 420 * eout(pr(t, a + 0.6, a + 1.4)) };
      sub = { opacity: pr(t, a + 0.9, a + 1.4) };
    }
    return h("div", { className: cx("wsm-hook", props.className), style: Object.assign({}, props.style, box) },
      props.kicker && h("div", { className: "wsm-kicker", style: k }, props.kicker),
      lines.map(function (l, i) {
        return h("div", { key: i, className: "wsm-hook-h1", style: live(t) ? wipe(pr(t, a + 0.1 + i * 0.3, a + 0.8 + i * 0.3)) : undefined }, h(Md, null, l));
      }),
      h("div", { className: "wsm-rule", style: rule }),
      props.sub && h("div", { className: "wsm-hook-sub", style: sub }, h(Md, null, props.sub)));
  }

  function Chip(props) {
    var t = props.t, s = {};
    if (live(t)) {
      var a = props.start || 0, op = fio(t, a, props.end == null ? a + 3 : props.end, 0.35, 0.4);
      if (op <= 0) return null;
      s = { opacity: op, transform: "translateX(" + (1 - eout(pr(t, a, a + 0.5))) * -50 + "px)" };
    }
    return h("div", { className: cx("wsm-chip", props.ok && "ok", props.className), style: Object.assign({}, props.style, s) },
      h("i", { className: "wsm-dot" }), h("span", null, h(Md, null, props.children)));
  }

  function Chips(props) {
    return h("div", { className: cx("wsm-chips", props.className), style: props.style }, props.children);
  }

  function Glass(props, t, fi, fo) {
    var s = {};
    if (live(t)) {
      var a = props.start || 0, op = fio(t, a, props.end == null ? a + 4 : props.end, fi, fo);
      if (op <= 0) return null;
      s = { opacity: op };
    }
    return s;
  }

  function HudMeter(props) {
    var s = Glass(props, props.t, 0.5, 0.6);
    if (s === null) return null;
    var p = clamp(props.progress == null ? 0 : props.progress, 0, 1) * 100 + "%";
    return h("div", { className: cx("wsm-hud", props.className), style: Object.assign({}, props.style, s) },
      h("div", { className: "wsm-hud-k" }, props.label),
      h("div", { className: "wsm-km" }, h("b", null, props.value == null ? "—" : props.value), props.unit && h("span", null, props.unit)),
      h("div", { className: "wsm-meter" }, h("i", { style: { width: p } }), h("em", { style: { left: p } })),
      (props.left || props.mid || props.right) && h("div", { className: "wsm-hud-row" }, h("span", null, props.left), h("span", null, props.mid), h("span", null, props.right)),
      props.source && h("div", { className: "wsm-src" }, props.source));
  }

  function DataPanel(props) {
    var t = props.t, s = Glass(props, t, 0.45, 0.5);
    if (s === null) return null;
    return h("div", { className: cx("wsm-hud", props.className), style: Object.assign({}, props.style, s) },
      h("div", { className: "wsm-hud-k" }, props.label),
      (props.rows || []).map(function (r, i) {
        var st = r.status || "demo", rs;
        if (live(t) && r.at != null) { var v = pr(t, r.at, r.at + 0.4); rs = { opacity: v, transform: "translateX(" + (1 - eout(v)) * -30 + "px)" }; }
        return h("div", { key: i, className: cx("wsm-row", st === "wait" && "wait"), style: rs },
          h("i", { className: cx("wsm-dot", r.active && "on", r.ok && "ok") }),
          h("span", null, h(Md, { emClass: "wsm-em" }, r.label)),
          h("b", { className: "v" }, st === "wait" ? "—" : (r.value == null ? "—" : r.value)),
          h(ProvenanceBadge, { status: st, label: r.badge }));
      }),
      props.source && h("div", { className: "wsm-src" }, props.source));
  }

  function TambonCard(props) {
    var s = Glass(props, props.t, 0.45, 0.5);
    if (s === null) return null;
    var n = props.total || 0, cur = props.index || 0;
    return h("div", { className: cx("wsm-hud", props.className), style: Object.assign({}, props.style, s) },
      props.code && h("div", { className: "wsm-tk" }, props.code),
      h("div", { className: "wsm-tn" }, props.name),
      props.nameEn && h("div", { className: "wsm-te" }, props.nameEn),
      props.meta && h("div", { className: "wsm-tmeta" }, props.meta.map(function (m, i) { return h("span", { key: i }, h("b", null, m.value == null ? "—" : m.value), m.unit); })),
      n > 0 && h("div", { className: "wsm-dots" }, Array.from({ length: n }, function (_, i) { return h("i", { key: i, className: i < cur ? "done" : i === cur ? "on" : undefined }); })));
  }

  function Checklist(props) {
    return h("div", { className: cx("wsm-hud", props.className), style: props.style },
      props.label && h("div", { className: "wsm-hud-k" }, props.label),
      (props.rows || []).map(function (r, i) {
        return h("div", { key: i, className: cx("wsm-check", r.ok ? "ok" : "no") },
          h("div", { className: "mk" }, r.ok ? "✓" : "✕"),
          h("div", null, h("div", { className: "q" }, r.question), r.answer && h("div", { className: "ans" }, h(Md, null, r.answer))));
      }));
  }

  function Stepper(props) {
    var steps = props.steps || [], cur = props.current || 0, out = [];
    steps.forEach(function (s, i) {
      if (i) out.push(h("i", { key: "i" + i }));
      out.push(h("span", { key: "s" + i, className: i < cur ? "done" : i === cur ? "on" : undefined }, i < cur ? "✓ " + s : s));
    });
    return h("div", { className: cx("wsm-steps", props.className), style: props.style }, out);
  }

  function Subtitle(props) {
    var t = props.t, s = {};
    if (live(t)) {
      var a = props.start || 0, b = props.end == null ? a + 2 : props.end;
      if (t < a || t > b) return null;
      s = { opacity: Math.min(pr(t, a, a + 0.15), 1 - pr(t, b - 0.12, b)) };
    }
    return h("div", { className: cx("wsm-subs", props.className), style: props.style },
      h("div", { className: "wsm-sub", style: s }, String(props.children == null ? "" : props.children).split("\n").map(function (line, i) {
        return h(Fragment, { key: i }, i ? h("br") : null, h(Md, null, line));
      })));
  }

  function Pin(props) {
    var stem = props.stem == null ? 140 : props.stem;
    return h("div", { className: cx("wsm-pin", props.className), style: props.style },
      h("div", { className: "stem", style: { height: stem } }),
      h("div", { className: "dot", style: { top: -stem - 15 } }),
      props.label && h("div", { className: "tx", style: { top: -stem - 30 } }, props.label, props.sub && h("small", null, props.sub)));
  }

  function MapLabel(props) { return h("div", { className: cx("wsm-maplabel", props.className), style: props.style }, props.children); }
  function Tag(props) { return h("span", { className: cx("wsm-tag", props.className), style: props.style }, h(Md, null, props.children)); }
  function LengthTag(props) { return h("span", { className: cx("wsm-len", props.className), style: props.style }, props.children); }

  function CtaCard(props) {
    var t = props.t, a = props.start || 0, live_ = live(t), s = {};
    var at = function (x, y) { return live_ ? { opacity: pr(t, a + x, a + y) } : undefined; };
    if (live_) {
      var op = pr(t, a, a + 0.5);
      if (op <= 0) return null;
      s = { opacity: op, transform: "translateY(" + (1 - eout(pr(t, a, a + 0.9))) * 50 + "px)" };
    }
    var btn = live_ ? Object.assign(at(1.6, 2.1), { transformOrigin: "left center", transform: "scale(" + (1 + 0.035 * Math.max(0, Math.sin((t - a) * 4)) * pr(t, a + 2.2, a + 2.6)) + ")" }) : undefined;
    return h("div", { className: cx("wsm-cta", props.className), style: Object.assign({}, props.style, s) },
      props.kicker && h("div", { className: "wsm-kicker" }, props.kicker),
      (props.title || []).map(function (l, i) {
        return h("div", { key: i, className: "wsm-cta-title", style: live_ ? wipe(pr(t, a + 0.2 + i * 0.3, a + 1 + i * 0.3)) : undefined }, h(Md, null, l));
      }),
      props.pills && props.pills.length > 0 && h("div", { className: "wsm-pills" }, props.pills.map(function (p, i) { return h("span", { key: i, style: at(1 + i * 0.25, 1.4 + i * 0.25) }, p); })),
      props.foot && h("div", { className: "wsm-cta-foot", style: at(1.8, 2.3) }, props.foot),
      h("div", { className: "wsm-btn", style: btn }, props.button || "ทักมาคุยได้เลย", h("span", null, "→")));
  }

  /** The 1080×1920 stage: letterbox bars (0→96 by bar 0→1), grade + vignette, progress bar; children go on top. */
  function Letterbox(props) {
    var bar = props.bar == null ? 1 : clamp(props.bar, 0, 1), hgt = 96 * bar;
    var abs = { position: "absolute", left: 0, right: 0 };
    return h("div", { className: props.className, style: Object.assign({ position: "relative", width: 1080, height: 1920, overflow: "hidden", background: "var(--film-1)" }, props.style) },
      props.background,
      h("div", { style: Object.assign({}, abs, { top: 0, bottom: 0, background: "var(--grade-gold)", mixBlendMode: "soft-light", pointerEvents: "none" }) }),
      h("div", { style: Object.assign({}, abs, { top: 0, bottom: 0, pointerEvents: "none", background: "radial-gradient(120% 75% at 50% 46%,transparent 48%,rgba(0,0,0,.6) 100%),linear-gradient(180deg,rgba(0,0,0,.62) 0%,transparent 16%,transparent 60%,rgba(0,0,0,.72) 100%)" }) }),
      props.brand && h("div", { className: "wsm-brand", style: { position: "absolute", left: 72, right: 72, top: 66 + hgt, zIndex: 6 } }, h("b", null, props.brand), props.tagline && h("span", null, props.tagline)),
      props.note && h("div", { className: "wsm-note", style: { position: "absolute", left: 72, right: 72, top: 118 + hgt, zIndex: 6 } }, props.note),
      props.children,
      h("div", { style: Object.assign({}, abs, { top: 0, height: hgt, background: "var(--film-0)", zIndex: 5 }) }),
      h("div", { style: Object.assign({}, abs, { bottom: 0, height: hgt, background: "var(--film-0)", zIndex: 5 }) }),
      props.progress != null && h("div", { style: Object.assign({}, abs, { bottom: 0, height: 6, background: "rgba(255,255,255,.08)", zIndex: 6 }) },
        h("div", { style: { height: "100%", width: clamp(props.progress, 0, 1) * 100 + "%", background: "var(--gold)" } })));
  }

  /** Letterbox amount at time t for a cut of duration dur (opens 3→3.8 s, closes 0.8 s before the CTA). */
  var barAt = function (t, dur) { var cta = dur - 9.6; return Math.min(eio(pr(t, 3, 3.8)), 1 - eio(pr(t, cta - 0.8 - 0.6, cta - 0.8))); };

  var C = window;
  C.WSM = C.WSM || {};
  Object.assign(C.WSM, {
    Hook: Hook, TambonCard: TambonCard, HudMeter: HudMeter, DataPanel: DataPanel, ProvenanceBadge: ProvenanceBadge,
    Checklist: Checklist, Stepper: Stepper, Chip: Chip, Chips: Chips, Subtitle: Subtitle, Pin: Pin, MapLabel: MapLabel,
    Tag: Tag, LengthTag: LengthTag, CtaCard: CtaCard, Letterbox: Letterbox, Md: Md,
    kit: { clamp: clamp, lerp: lerp, pr: pr, eio: eio, eout: eout, esine: esine, fio: fio, wipe: wipe, parseMd: parseMd, raiNganWa: raiNganWa, barAt: barAt },
    STATUS: STATUS
  });
})();
