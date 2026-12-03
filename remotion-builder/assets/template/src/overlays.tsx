// WSM overlays for Remotion — 1:1 ports of H.* in ads.js. Pure functions of t (seconds); no CSS transitions.
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { canvas, color, font, radius, status, Status, type } from './tokens';
import { eout, fio, parseMd, pr, useT, wipe } from './kit';

const glass = (blur = 12): React.CSSProperties => ({ background: color.panel, backdropFilter: `blur(${blur}px)`, border: `1.5px solid ${color.line}` });
const abs = (top: number): React.CSSProperties => ({ position: 'absolute', left: canvas.gutter, right: canvas.gutter, top });

export const Md: React.FC<{ s: string; em?: string }> = ({ s, em = color.gold2 }) => (
  <>{parseMd(s).map((p, i) => (p.em ? <b key={i} style={{ color: em, fontWeight: 700 }}>{p.text}</b> : <React.Fragment key={i}>{p.text}</React.Fragment>))}</>
);

/** Film finish: gold soft-light grade + vignette + top/bottom protection */
export const Grade: React.FC = () => (
  <>
    <AbsoluteFill style={{ background: 'rgba(227,180,72,.06)', mixBlendMode: 'soft-light' }} />
    <AbsoluteFill style={{ background: 'radial-gradient(120% 75% at 50% 46%,transparent 48%,rgba(0,0,0,.6) 100%),linear-gradient(180deg,rgba(0,0,0,.62) 0%,transparent 16%,transparent 60%,rgba(0,0,0,.72) 100%)' }} />
  </>
);

export const Letterbox: React.FC<{ bar: number }> = ({ bar }) => {
  const h = canvas.barMax * bar;
  return (<>
    <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: h, background: '#000', zIndex: 5 }} />
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: h, background: '#000', zIndex: 5 }} />
  </>);
};

export const Brand: React.FC<{ name: string; tagline: string; bar: number }> = ({ name, tagline, bar }) => (
  <div style={{ ...abs(canvas.brandTop + canvas.barMax * bar), display: 'flex', gap: 18, alignItems: 'baseline', fontFamily: font.sans, fontSize: type.brand, color: color.muted, letterSpacing: '.02em', zIndex: 6 }}>
    <b style={{ color: color.gold, fontWeight: 600 }}>{name}</b><span>{tagline}</span>
  </div>
);

export const Progress: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT();
  return <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 6, background: 'rgba(255,255,255,.08)', zIndex: 6 }}><div style={{ height: '100%', width: `${(t / dur) * 100}%`, background: color.gold }} /></div>;
};

export const Hook: React.FC<{ a: number; b: number; k: string; title: string[]; sub?: string; top?: number }> = ({ a, b, k, title, sub, top = 330 }) => {
  const t = useT(); const op = fio(t, a, b, 0.3, 0.45); if (op <= 0) return null;
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top, textAlign: 'center', opacity: op, transform: `translateY(${(1 - eout(pr(t, a, a + 0.9))) * 40}px) scale(${1 + 0.03 * pr(t, a, b)})` }}>
      <div style={{ fontFamily: font.sans, fontSize: type.kicker, color: color.gold, fontWeight: 600, letterSpacing: '.04em', opacity: pr(t, a, a + 0.3) }}>{k}</div>
      {title.map((l, i) => (
        <div key={i} style={{ fontFamily: font.serif, fontWeight: 800, fontSize: type.hook, lineHeight: 1.22, color: '#fff', whiteSpace: 'nowrap', textShadow: '0 8px 60px rgba(0,0,0,.9),0 2px 8px rgba(0,0,0,.6)', ...wipe(pr(t, a + 0.1 + i * 0.3, a + 0.8 + i * 0.3)) }}><Md s={l} /></div>
      ))}
      <div style={{ height: 4, background: color.gold, margin: '22px auto 24px', boxShadow: `0 0 24px ${color.gold}`, width: 420 * eout(pr(t, a + 0.6, a + 1.4)) }} />
      {sub && <div style={{ fontFamily: font.sans, fontSize: type.hookSub, fontWeight: 500, color: color.cream, textShadow: '0 3px 20px #000', opacity: pr(t, a + 0.9, a + 1.4) }}><Md s={sub} em={color.gold} /></div>}
    </div>
  );
};

export const Chips: React.FC<{ list: [number, string, boolean?][]; b: number; top?: number }> = ({ list, b, top = canvas.chipsTop }) => {
  const t = useT();
  return (
    <div style={{ ...abs(top), display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 18 }}>
      {list.map(([a, txt, ok], i) => { const op = fio(t, a, b, 0.35, 0.4); if (op <= 0) return null; const c = ok ? color.paddy : color.gold;
        return (
          <div key={i} style={{ ...glass(12), display: 'flex', alignItems: 'center', gap: 18, padding: '16px 32px', borderRadius: radius.pill, fontFamily: font.sans, fontSize: type.chip, fontWeight: 500, color: color.cream, opacity: op, transform: `translateX(${(1 - eout(pr(t, a, a + 0.5))) * -50}px)` }}>
            <i style={{ width: 16, height: 16, borderRadius: 8, background: c, boxShadow: `0 0 16px ${c}` }} /><span><Md s={txt} /></span>
          </div>
        ); })}
    </div>
  );
};

export const Badge: React.FC<{ st: Status; label?: string }> = ({ st, label }) => { const s = status[st];
  return <em style={{ fontStyle: 'normal', fontFamily: font.mono, fontSize: type.badge, padding: '5px 12px', borderRadius: 20, whiteSpace: 'nowrap', color: s.ink, border: `1.5px ${s.dashed ? 'dashed' : 'solid'} ${s.border}` }}>{label || s.label}</em>;
};

export type PanelRow = { a: number; l: string; v?: string; st: Status; b?: string; dot?: string };
export const Panel: React.FC<{ a: number; b: number; k: string; rows: PanelRow[]; src?: string; top?: number; bar?: number }> = ({ a, b, k, rows, src, top = canvas.hudTop, bar = 0 }) => {
  const t = useT(); const op = fio(t, a, b, 0.45, 0.5); if (op <= 0) return null;
  return (
    <div style={{ ...abs(top + canvas.barMax * bar), ...glass(14), padding: '30px 38px', borderRadius: radius.hud, opacity: op, fontFamily: font.sans, color: color.cream }}>
      <div style={{ fontSize: type.hudK, color: color.muted, fontWeight: 500 }}>{k}</div>
      {rows.map((r, i) => { const v = pr(t, r.a, r.a + 0.4); const wait = r.st === 'wait';
        return (
          <div key={i} style={{ display: 'grid', gridTemplateColumns: '18px minmax(0,1fr) auto auto', alignItems: 'center', gap: 16, marginTop: 16, fontSize: type.row, fontWeight: 500, opacity: v, transform: `translateX(${(1 - eout(v)) * -30}px)`, color: wait ? color.src : undefined }}>
            <i style={{ width: 16, height: 16, borderRadius: 8, background: r.dot, visibility: r.dot ? 'visible' : 'hidden' }} />
            <span><Md s={r.l} /></span>
            {r.v != null ? <b style={{ fontSize: 34, color: wait ? color.src : '#fff', fontWeight: 700, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{r.v}</b> : <span />}
            <Badge st={r.st} label={r.b} />
          </div>
        ); })}
      {src && <div style={{ fontFamily: font.mono, fontSize: type.src, color: color.src, marginTop: 12, letterSpacing: '.02em' }}>{src}</div>}
    </div>
  );
};

export const BigNumberHud: React.FC<{ a: number; b: number; label: string; value: string; unit: string; p: number; left: string; mid: string; right: string; src: string; bar?: number }> = ({ a, b, label, value, unit, p, left, mid, right, src, bar = 0 }) => {
  const t = useT(); const op = fio(t, a, b, 0.5, 0.6); if (op <= 0) return null;
  return (
    <div style={{ ...abs(canvas.hudTop + canvas.barMax * bar), ...glass(14), padding: '30px 38px', borderRadius: radius.hud, opacity: op, fontFamily: font.sans, color: color.cream }}>
      <div style={{ fontSize: type.hudK, color: color.muted, fontWeight: 500 }}>{label}</div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 16, marginTop: 2 }}>
        <b style={{ fontWeight: 700, fontSize: type.km, lineHeight: 1, color: '#fff', fontVariantNumeric: 'tabular-nums', letterSpacing: '-.02em' }}>{value}</b>
        <span style={{ fontSize: 50, fontWeight: 600, color: color.gold }}>{unit}</span>
      </div>
      <div style={{ position: 'relative', height: 12, background: 'rgba(255,255,255,.14)', borderRadius: 8, margin: '22px 0 12px' }}>
        <i style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${p * 100}%`, background: color.gold, borderRadius: 8, boxShadow: `0 0 18px ${color.gold}` }} />
        <em style={{ position: 'absolute', top: '50%', left: `${p * 100}%`, width: 28, height: 28, margin: '-14px 0 0 -14px', borderRadius: 14, background: '#fff', border: `5px solid ${color.gold}` }} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: type.hudRow, color: color.muted }}><span>{left}</span><span style={{ color: color.cream }}>{mid}</span><span>{right}</span></div>
      <div style={{ fontFamily: font.mono, fontSize: type.src, color: color.src, marginTop: 12 }}>{src}</div>
    </div>
  );
};

export const Note: React.FC<{ a: number; b: number; txt: string; bar?: number }> = ({ a, b, txt, bar = 0 }) => {
  const t = useT(); const op = fio(t, a, b); if (op <= 0) return null;
  return <div style={{ ...abs(canvas.noteTop + canvas.barMax * bar), fontFamily: font.mono, fontSize: type.note, color: color.note, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', zIndex: 6, opacity: op }}>{txt}</div>;
};

export const Cta: React.FC<{ a: number; k: string; title: string[]; pills: string[]; foot?: string; btn: string }> = ({ a, k, title, pills, foot, btn }) => {
  const t = useT(); const op = pr(t, a, a + 0.5); if (op <= 0) return null;
  return (
    <div style={{ ...abs(560), padding: '44px 48px 48px', borderRadius: radius.cta, background: color.panelCta, backdropFilter: 'blur(16px)', border: `1.5px solid ${color.lineGold}`, opacity: op, transform: `translateY(${(1 - eout(pr(t, a, a + 0.9))) * 50}px)`, fontFamily: font.sans, color: color.cream }}>
      <div style={{ fontSize: type.kicker, color: color.gold, fontWeight: 600, letterSpacing: '.04em' }}>{k}</div>
      {title.map((l, i) => <div key={i} style={{ fontFamily: font.serif, fontWeight: 800, fontSize: type.cta, lineHeight: 1.3, color: '#fff', whiteSpace: 'nowrap', ...wipe(pr(t, a + 0.2 + i * 0.3, a + 1 + i * 0.3)) }}><Md s={l} /></div>)}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 26 }}>
        {pills.map((p, i) => <span key={i} style={{ padding: '10px 22px', borderRadius: 40, border: '1.5px solid rgba(127,176,105,.6)', color: color.paddyInk, fontSize: 28, fontWeight: 500, opacity: pr(t, a + 1 + i * 0.25, a + 1.4 + i * 0.25) }}>{p}</span>)}
      </div>
      {foot && <div style={{ marginTop: 20, fontSize: 28, color: color.muted, opacity: pr(t, a + 1.8, a + 2.3) }}>{foot}</div>}
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 20, marginTop: 34, padding: '22px 40px', borderRadius: 60, background: color.gold, color: color.onGold, fontSize: type.btn, fontWeight: 700, transformOrigin: 'left center', opacity: pr(t, a + 1.6, a + 2.1), transform: `scale(${1 + 0.035 * Math.max(0, Math.sin((t - a) * 4)) * pr(t, a + 2.2, a + 2.6)})` }}>{btn}<span>→</span></div>
    </div>
  );
};

export type Sub = [number, number, string];
export const Subtitles: React.FC<{ subs: Sub[] }> = ({ subs }) => {
  const t = useT(); const s = subs.find(([a, b]) => t >= a && t <= b); if (!s) return null;
  const op = Math.min(pr(t, s[0], s[0] + 0.15), 1 - pr(t, s[1] - 0.12, s[1]));
  return (
    <div style={{ position: 'absolute', left: 56, right: 56, top: canvas.subsTop, display: 'flex', justifyContent: 'center', zIndex: 4 }}>
      <div style={{ fontFamily: font.sans, fontWeight: 600, fontSize: type.sub, lineHeight: 1.5, textAlign: 'center', padding: '16px 32px', borderRadius: radius.sub, background: color.subsBg, color: color.cream, textShadow: '0 2px 14px #000', textWrap: 'balance' as any, opacity: op }}><Md s={s[2]} /></div>
    </div>
  );
};
