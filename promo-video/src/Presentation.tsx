// WSM Geo-Ad Cuts — 3-minute presentation, 1080×1920 @30, synced to the Thai VO (public/vo.mp3).
// Everything on screen is a pure function of t (frame / fps). Scene = one VO paragraph (timeline.json).
import React from 'react';
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame } from 'remotion';
import geo from './geo.json';
import tl from './timeline.json';
import { BrandFonts } from './fonts';
import { MapPlate } from './MapPlate';
import cams from './cams.json';
import { project, type Cam, W } from './proj';
import { canvas, color, font, status, type Status } from './tokens';

// ───────── time helpers ─────────
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const pr = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], clamp);
const eio = Easing.bezier(0.645, 0.045, 0.355, 1);
const fade = (t: number, a: number, b: number, fi = 0.4, fo = 0.4) => Math.min(pr(t, a, a + fi), 1 - pr(t, b - fo, b));
const rise = (t: number, a: number, d = 28) => (1 - eio(pr(t, a, a + 0.5))) * d;

// ───────── geography ─────────
const P = tl.paras;
const districtRing = (geo.district.geometry.coordinates as number[][][])[0];
const tambons = geo.tambon.features as { properties: { name: string; en: string; area: number; code: string; c: number[] }; geometry: { coordinates: number[][][] } }[];
const start = geo.route[0], end = geo.route[geo.route.length - 1];
const CAM = cams as unknown as Record<string, Cam>; // fixed plates, computed by scripts/prepare.mjs
// camera plate per paragraph (index 0 = p01)
const PLATE = ['close', 'route', 'district', 'closeB', 'district', 'close', 'district', 'district', 'route', 'closeB', 'district', 'route', 'close', 'district'];
const ROUTE_A = P[1].s + 0.6, ROUTE_B = P[1].e - 1.6;

const sceneAt = (t: number) => { let i = 0; while (i < P.length - 1 && t >= P[i + 1].s) i++; return i; };

// ───────── small UI pieces ─────────
const Badge: React.FC<{ s: Status }> = ({ s }) => {
  const b = status[s];
  return (
    <span style={{ display: 'inline-block', font: `600 19px ${font.sans}`, color: b.ink, border: `2px ${b.dashed ? 'dashed' : 'solid'} ${b.border}`, borderRadius: 60, padding: '4px 14px', whiteSpace: 'nowrap', background: 'rgba(5,6,7,.55)' }}>
      {b.label}
    </span>
  );
};
const Kicker: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ font: `500 28px ${font.mono}`, letterSpacing: 3, color: color.gold, textTransform: 'uppercase' }}>{children}</div>
);
const Title: React.FC<{ children: React.ReactNode; size?: number }> = ({ children, size = 76 }) => (
  <div style={{ font: `800 ${size}px/1.22 ${font.serif}`, color: color.cream, textShadow: '0 4px 30px rgba(0,0,0,.6)' }}>{children}</div>
);
const Panel: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{ background: color.panel, border: `1.5px solid ${color.line}`, borderRadius: 22, padding: '30px 38px', boxShadow: '0 30px 80px rgba(0,0,0,.45)', backdropFilter: 'blur(6px)', ...style }}>{children}</div>
);
const Row: React.FC<{ k: React.ReactNode; v: React.ReactNode; s?: Status; o?: number }> = ({ k, v, s, o = 1 }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '13px 0', borderTop: `1px solid ${color.line}`, opacity: o }}>
    <div style={{ flex: 1, font: `500 32px ${font.sans}`, color: color.muted }}>{k}</div>
    <div style={{ font: `600 34px ${font.mono}`, color: color.gold2 }}>{v}</div>
    {s && <Badge s={s} />}
  </div>
);
// stagger helper: item k appears at a + k*step
const st = (t: number, a: number, k: number, step = 0.35) => ({ opacity: pr(t, a + k * step, a + k * step + 0.4), transform: `translateY(${rise(t, a + k * step, 22)}px)` });

// ───────── map-space overlays (inside the push-in wrapper) ─────────
const ringPath = (cam: Cam, ring: number[][]) => ring.map((p, i) => { const [x, y] = project(cam, p); return `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`; }).join('') + 'Z';

const Pin: React.FC<{ cam: Cam; at: number[]; label: string; sub?: string; o: number; gold?: boolean; left?: boolean }> = ({ cam, at, label, sub, o, gold, left }) => {
  const [x, y] = project(cam, at);
  return (
    <div style={{ position: 'absolute', left: x, top: y, opacity: o }}>
      <div style={{ position: 'absolute', left: -14, top: -14, width: 28, height: 28, borderRadius: 14, background: gold ? color.gold : color.cream, border: `4px solid ${color.onGold}`, boxShadow: `0 0 0 10px ${gold ? 'rgba(227,180,72,.25)' : 'rgba(244,238,224,.18)'}` }} />
      <div style={{ position: 'absolute', ...(left ? { right: 30, textAlign: 'right' as const } : { left: 30 }), top: -34, whiteSpace: 'nowrap', font: `700 44px ${font.serif}`, color: gold ? color.gold2 : color.cream, textShadow: '0 2px 14px rgba(0,0,0,.9)' }}>
        {label}
        {sub && <div style={{ font: `500 24px ${font.mono}`, color: color.muted }}>{sub}</div>}
      </div>
    </div>
  );
};

const MapOverlay: React.FC<{ t: number; i: number; cam: Cam }> = ({ t, i, cam }) => {
  const s = P[i].s, e = P[i].e;
  const plate = PLATE[i];
  const showTambon = i === 2 || i === 6 || i === 7;
  const showDistrict = plate === 'district';
  const draw = pr(t, s + 0.3, s + 2.2);
  return (
    <>
      <svg width={W} height={1920} style={{ position: 'absolute', inset: 0 }}>
        {showDistrict && (
          <path d={ringPath(cam, districtRing)} fill="none" stroke={color.gold} strokeWidth={5} strokeDasharray={9000} strokeDashoffset={9000 * (1 - draw)} opacity={0.9} />
        )}
        {showTambon && tambons.map((f, k) => {
          const o = pr(t, s + 0.8 + k * 0.25, s + 1.4 + k * 0.25);
          const hot = i >= 6 && f.properties.code === '411006';
          return <path key={f.properties.code} d={ringPath(cam, f.geometry.coordinates[0])} fill={hot ? 'rgba(127,176,105,.28)' : 'rgba(227,180,72,.07)'} stroke={hot ? color.paddy : 'rgba(246,210,126,.75)'} strokeWidth={hot ? 4 : 2.2} opacity={o} />;
        })}
      </svg>
      {i === 2 && tambons.map((f, k) => {
        const [x, y] = project(cam, f.properties.c);
        const o = pr(t, s + 1.2 + k * 0.25, s + 1.8 + k * 0.25);
        return (
          <div key={f.properties.code} style={{ position: 'absolute', left: x, top: y, transform: 'translate(-50%,-50%)', textAlign: 'center', opacity: o, whiteSpace: 'nowrap' }}>
            <div style={{ font: `700 34px ${font.serif}`, color: color.cream, textShadow: '0 2px 12px rgba(0,0,0,.95)' }}>{f.properties.name}</div>
            <div style={{ font: `500 22px ${font.mono}`, color: color.gold2, textShadow: '0 2px 10px #000' }}>{f.properties.area} ตร.กม.</div>
          </div>
        );
      })}
      {plate === 'route' && (
        <>
          <Pin cam={cam} at={start} label="อุดรธานี" sub="ตัวเมือง" o={pr(t, s + 0.2, s + 0.7)} />
          <Pin cam={cam} at={end} label="วังสามหมอ" sub="ปลายทางตัวอย่าง" gold left o={i === 1 ? pr(t, ROUTE_B - 0.3, ROUTE_B + 0.3) : pr(t, s + 0.2, s + 0.7)} />
        </>
      )}
    </>
  );
};

// ───────── per-paragraph foreground content ─────────
const TOP = 330; // hook / title anchor
const Abs: React.FC<{ top: number; o?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ top, o = 1, children, style }) => (
  <div style={{ position: 'absolute', left: canvas.gutter, right: canvas.gutter, top, opacity: o, ...style }}>{children}</div>
);

const Scene: React.FC<{ t: number; i: number }> = ({ t, i }) => {
  const { s, e } = P[i];
  const u = t - s; // local seconds
  const o = fade(t, s, e, 0.35, 0.3);
  switch (i) {
    case 0: { // hook: out by 3.1 s, then a listing card scrolls past
      const card = pr(t, 3.4, 9.8);
      return (
        <>
          <Abs top={TOP} o={fade(t, 0, 3.1, 0.25, 0.35)} style={{ transform: `translateY(${rise(t, 0, 40)}px)` }}>
            <Title size={120}>อีกแปลง<br />ที่ถูกเลื่อนผ่าน?</Title>
          </Abs>
          <div style={{ position: 'absolute', left: 140, right: 140, top: interpolate(eio(card), [0, 1], [1950, -700]), opacity: pr(t, 3.3, 3.7) }}>
            <Panel style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ height: 420, background: 'linear-gradient(160deg,#4d5a3a,#2a2f22 60%,#1a1c17)', display: 'grid', placeItems: 'center', font: `500 30px ${font.mono}`, color: 'rgba(244,238,224,.35)' }}>[ รูปถ่ายมุมเดียว ]</div>
              <div style={{ padding: '26px 32px' }}>
                <div style={{ font: `700 44px ${font.sans}`, color: color.cream }}>ขายที่ดิน · วังสามหมอ</div>
                <div style={{ font: `500 34px ${font.mono}`, color: color.muted, marginTop: 8 }}>ราคา — · ขนาด —</div>
                <div style={{ marginTop: 16 }}><Badge s="demo" /></div>
              </div>
            </Panel>
          </div>
        </>
      );
    }
    case 1: { // route: real road, 98.5 km / 106 min from data.js
      const p = eio(pr(t, ROUTE_A, ROUTE_B));
      return (
        <>
          <Abs top={TOP - 110} o={o}><Kicker>อุดรธานี → วังสามหมอ · ถนนจริง</Kicker></Abs>
          <Abs top={1110} o={o} style={{ display: 'flex', gap: 22 }}>
            <Panel style={{ flex: 1.25 }}>
              <div style={{ font: `800 104px/1 ${font.serif}`, color: color.gold }}>{(98.5 * p).toFixed(1)}<span style={{ font: `600 40px ${font.sans}`, color: color.cream }}> กม.</span></div>
              <div style={{ marginTop: 12 }}><Badge s="ok" /></div>
            </Panel>
            <Panel style={{ flex: 1 }}>
              <div style={{ font: `800 104px/1 ${font.serif}`, color: color.cream }}>{Math.round(106 * p)}<span style={{ font: `600 40px ${font.sans}` }}> นาที</span></div>
              <div style={{ marginTop: 12 }}><Badge s="ok" /></div>
            </Panel>
          </Abs>
        </>
      );
    }
    case 2: // project intro over district + 6 tambon
      return (
        <Abs top={TOP - 130} o={o} style={{ transform: `translateY(${rise(t, s)}px)` }}>
          <Kicker>โปรเจกต์ · 9:16</Kicker>
          <Title size={92}>วังสามหมอ แอดคัต</Title>
          <div style={{ font: `500 36px/1.45 ${font.sans}`, color: color.cream, marginTop: 10, opacity: pr(t, s + 1, s + 1.5) }}>
            วิดีโอโฆษณาแนวตั้ง จากภาพดาวเทียมจริง<br />
            <span style={{ color: color.muted }}>เจ้าของที่ดิน · นายหน้า · โครงการอสังหาฯ</span>
          </div>
        </Abs>
      );
    case 3: { // deterministic engine
      const items = ['กล้อง', 'เส้นทาง', 'ตัวเลข', 'ตัวอักษร'];
      return (
        <Abs top={TOP} o={o}>
          <Kicker>หัวใจของระบบ</Kicker>
          <Title>ทุกเฟรม = f(เวลา)</Title>
          <Panel style={{ marginTop: 36 }}>
            {items.map((k, n) => (
              <div key={k} style={{ ...st(t, s + 2.5, n, 0.6), display: 'flex', justifyContent: 'space-between', padding: '14px 0', borderTop: n ? `1px solid ${color.line}` : 'none', font: `500 40px ${font.mono}`, color: color.gold2 }}>
                <span style={{ font: `600 40px ${font.sans}`, color: color.cream }}>{k}</span>
                <span>({'t'})</span>
              </div>
            ))}
          </Panel>
          <div style={{ display: 'flex', gap: 14, marginTop: 30, flexWrap: 'wrap' }}>
            {['ไม่สุ่ม', 'ไม่ค้าง', 'พรีวิว = เรนเดอร์ ทุกเฟรม'].map((x, n) => (
              <span key={x} style={{ ...st(t, s + 7.5, n, 1.2), font: `600 34px ${font.sans}`, color: color.onGold, background: color.gold, borderRadius: 60, padding: '10px 26px' }}>{x}</span>
            ))}
          </div>
        </Abs>
      );
    }
    case 4: { // 10 cuts + structure
      const cuts = ['เส้นทางจริง', 'ภูมิประเทศ 3D', 'ขอบเขตตำบล', 'แบบเดิม vs 3D', 'โชว์เคสพรีเมียม', 'แนวเขตแปลง', 'เทียบหลายทำเล', 'ทิศและแสงแดด', 'โครงสร้างพื้นฐาน', 'ศักยภาพการพัฒนา'];
      const nos = [1, 2, 3, 4, 5, 11, 12, 13, 14, 15];
      const bar = pr(t, s + 11.5, s + 13);
      return (
        <Abs top={TOP - 140} o={o}>
          <Kicker>10 คัต · โครงเดียวกัน</Kicker>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginTop: 22 }}>
            {cuts.map((c, n) => (
              <div key={c} style={{ ...st(t, s + 0.6, n, 0.5), background: color.panel, border: `1.5px solid ${color.line}`, borderRadius: 16, padding: '16px 20px', display: 'flex', gap: 14, alignItems: 'baseline' }}>
                <span style={{ font: `500 26px ${font.mono}`, color: color.gold }}>{String(nos[n]).padStart(2, '0')}</span>
                <span style={{ font: `600 32px ${font.sans}`, color: color.cream }}>{c}</span>
              </div>
            ))}
          </div>
          <Panel style={{ marginTop: 26, opacity: bar }}>
            <div style={{ display: 'flex', height: 64, borderRadius: 12, overflow: 'hidden', font: `600 26px ${font.sans}` }}>
              <div style={{ width: '16%', background: color.gold, color: color.onGold, display: 'grid', placeItems: 'center' }}>ฮุก ≤ 3 วิ</div>
              <div style={{ flex: 1, background: 'rgba(244,238,224,.12)', color: color.cream, display: 'grid', placeItems: 'center' }}>เล่าเรื่อง 2–3 จังหวะ</div>
              <div style={{ width: '24%', background: color.paddy, color: color.onGold, display: 'grid', placeItems: 'center' }}>CTA 10 วิท้าย</div>
            </div>
          </Panel>
        </Abs>
      );
    }
    case 5: { // look: film-black / paddy gold
      const sw = [['ดำฟิล์ม', '#050607'], ['ทองรวงข้าว', '#e3b448'], ['ทองอ่อน', '#f6d27e'], ['เขียวนาข้าว', '#7fb069'], ['ครีม', '#f4eee0']];
      return (
        <Abs top={TOP - 110} o={o}>
          <Kicker>ภาพลักษณ์</Kicker>
          <Title size={84}>ฟิล์มดำ · ทองรวงข้าว</Title>
          <div style={{ display: 'flex', gap: 14, marginTop: 34 }}>
            {sw.map(([n, hex], k) => (
              <div key={hex} style={{ ...st(t, s + 2.5, k, 0.5), flex: 1 }}>
                <div style={{ height: 190, borderRadius: 18, background: hex, border: `1.5px solid ${color.line}` }} />
                <div style={{ font: `600 26px ${font.sans}`, color: color.cream, marginTop: 10 }}>{n}</div>
                <div style={{ font: `400 22px ${font.mono}`, color: color.muted }}>{hex}</div>
              </div>
            ))}
          </div>
          <Panel style={{ marginTop: 30, ...st(t, s + 9, 0) }}>
            <div style={{ font: `800 58px ${font.serif}`, color: color.cream }}>หัวเรื่อง · มีเชิง</div>
            <div style={{ font: `500 38px ${font.sans}`, color: color.muted, marginTop: 6 }}>เนื้อความ · IBM Plex Sans Thai</div>
            <div style={{ font: `500 34px ${font.mono}`, color: color.gold2, marginTop: 6 }}>98.5 km · 1080×1920</div>
          </Panel>
        </Abs>
      );
    }
    case 6: // honesty — short line, statement
      return (
        <Abs top={TOP} o={o} style={{ transform: `translateY(${rise(t, s)}px)` }}>
          <Title size={96}>ความซื่อตรง<br />ต่อข้อมูล</Title>
        </Abs>
      );
    case 7: { // 5 statuses + dash rule + parcel note
      const keys: Status[] = ['ok', 'calc', 'demo', 'wait', 'sim'];
      return (
        <Abs top={TOP - 140} o={o}>
          <Kicker>ทุกตัวเลขบอกที่มา</Kicker>
          <Panel style={{ marginTop: 20 }}>
            {keys.map((k, n) => (
              <div key={k} style={{ ...st(t, s + 1.5, n, 0.9), display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0', borderTop: n ? `1px solid ${color.line}` : 'none' }}>
                <span style={{ font: `600 36px ${font.sans}`, color: status[k].ink }}>{status[k].label}</span>
                <Badge s={k} />
              </div>
            ))}
          </Panel>
          <div style={{ display: 'flex', gap: 22, marginTop: 24, ...st(t, s + 7.2, 0) }}>
            <Panel style={{ flex: 1, border: `2px dashed ${status.wait.border}` }}>
              <div style={{ font: `500 28px ${font.sans}`, color: color.muted }}>ยังไม่มีข้อมูล</div>
              <div style={{ font: `800 80px ${font.serif}`, color: status.wait.ink }}>—</div>
            </Panel>
            <Panel style={{ flex: 1.4 }}>
              <div style={{ font: `600 30px/1.4 ${font.sans}`, color: color.cream }}>ไม่เดา · ไม่เติม</div>
              <div style={{ font: `500 24px/1.4 ${font.sans}`, color: color.note, marginTop: 8 }}>แปลงตัวอย่าง · ไม่ใช่แนวเขตกรรมสิทธิ์จริง</div>
            </Panel>
          </div>
        </Abs>
      );
    }
    case 8: { // Remotion port
      const steps = ['เอนจิน HTML ต้นฉบับ', 'React + Remotion', 'ไฟล์ MP4'];
      return (
        <Abs top={TOP - 110} o={o}>
          <Kicker>ขั้นต่อมา</Kicker>
          <Title size={84}>พอร์ตเข้า Remotion</Title>
          <div style={{ marginTop: 30 }}>
            {steps.map((x, n) => (
              <div key={x} style={st(t, s + 1.5, n, 1.4)}>
                <Panel style={{ padding: '22px 34px', font: `600 40px ${font.sans}`, color: n === 2 ? color.gold2 : color.cream }}>{x}</Panel>
                {n < 2 && <div style={{ textAlign: 'center', font: `600 40px ${font.mono}`, color: color.gold, margin: '6px 0' }}>↓</div>}
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 14, marginTop: 26 }}>
            {['โทเคน', 'ตัวช่วยเวลา', 'คอมโพเนนต์'].map((x, n) => (
              <span key={x} style={{ ...st(t, s + 7.5, n, 0.6), font: `600 30px ${font.sans}`, color: color.gold2, border: `1.5px solid ${color.lineGold}`, borderRadius: 60, padding: '8px 22px' }}>{x}</span>
            ))}
          </div>
        </Abs>
      );
    }
    case 9: { // two skills
      const sk = [['สกิล 1', 'สร้างวิดีโออะไรก็ได้ ด้วย Remotion'], ['สกิล 2', 'เพิ่ม · แก้ไข · เรนเดอร์คัต ในเอนจินเดิม']];
      return (
        <Abs top={TOP - 110} o={o}>
          <Kicker>ให้ AI ทำงานต่อได้</Kicker>
          <Title size={84}>สกิล 2 ตัว</Title>
          {sk.map(([a, b], n) => (
            <Panel key={a} style={{ marginTop: 22, ...st(t, s + 2.5, n, 2.5) }}>
              <div style={{ font: `500 26px ${font.mono}`, color: color.gold }}>{a}</div>
              <div style={{ font: `600 40px/1.35 ${font.sans}`, color: color.cream }}>{b}</div>
            </Panel>
          ))}
          <div style={{ display: 'flex', gap: 14, marginTop: 26 }}>
            {['Claude Code', 'OpenCode', 'Codex'].map((x, n) => (
              <span key={x} style={{ ...st(t, s + 10, n, 0.5), font: `500 30px ${font.mono}`, color: color.onGold, background: color.gold2, borderRadius: 60, padding: '8px 22px' }}>{x}</span>
            ))}
          </div>
        </Abs>
      );
    }
    case 10: // tests — 10/10, 1080×1920, 30 fps, 2 bugs from TEST_REPORT.md; 30/30 as stated by the project team (VO)
      return (
        <Abs top={TOP - 110} o={o}>
          <Kicker>ทดสอบจริงก่อนส่งมอบ</Kicker>
          <Panel style={{ marginTop: 20 }}>
            <Row k="ตัวตรวจคัต" v="10 / 10" s="ok" o={st(t, s + 1.2, 0).opacity} />
            <Row k="ขนาดวิดีโอ" v="1080×1920" s="ok" o={st(t, s + 4.5, 0).opacity} />
            <Row k="เฟรมเรต" v="30 fps" s="ok" o={st(t, s + 6.5, 0).opacity} />
            <Row k="บั๊กใน Remotion" v="2 · แก้แล้ว" s="ok" o={st(t, s + 9.5, 0).opacity} />
            <Row k="ผลรวม" v="30 / 30" s="ok" o={st(t, s + 13.5, 0).opacity} />
          </Panel>
          <div style={{ font: `500 22px ${font.sans}`, color: color.src, marginTop: 14, opacity: pr(t, s + 13.5, s + 14) }}>ที่มา: TEST_REPORT.md · ผลรวมตามทีมพัฒนา · 3 ธ.ค. 2026</div>
        </Abs>
      );
    case 11: { // handoff package
      const files = ['README.md', 'TEST_REPORT.md', 'ui_kit/', 'source_engine/', 'remotion/', 'skills/'];
      return (
        <Abs top={TOP - 110} o={o}>
          <Kicker>แพ็กเกจส่งต่อนักพัฒนา</Kicker>
          <Panel style={{ marginTop: 20 }}>
            <div style={{ font: `600 34px ${font.mono}`, color: color.gold }}>design_handoff/</div>
            {files.map((f, n) => (
              <div key={f} style={{ ...st(t, s + 0.8, n, 0.45), font: `500 34px/1.7 ${font.mono}`, color: color.cream }}>├─ {f}</div>
            ))}
          </Panel>
          <div style={{ font: `600 38px/1.4 ${font.sans}`, color: color.cream, marginTop: 26, ...st(t, s + 4.5, 0) }}>หยิบไปทำต่อได้ · ไม่ต้องเริ่มใหม่</div>
        </Abs>
      );
    }
    case 12: // goal
      return (
        <Abs top={TOP} o={o}>
          <div style={{ font: `600 40px ${font.sans}`, color: color.muted, ...st(t, s + 0.3, 0) }}>ไม่ใช่แค่ทำให้ที่ดินดูสวย</div>
          <div style={{ marginTop: 18, ...st(t, s + 3.2, 0) }}><Title size={98}>แต่ให้เข้าใจทำเล<br />ตั้งแต่วินาทีแรก</Title></div>
        </Abs>
      );
    case 13: // end card
      return (
        <Abs top={TOP + 120} o={fade(t, s, tl.dur + 1, 0.4, 0.4)} style={{ textAlign: 'center', transform: `translateY(${rise(t, s)}px)` }}>
          <Title size={104}>วังสามหมอ<br />แอดคัต</Title>
          <div style={{ font: `600 42px ${font.sans}`, color: color.gold2, marginTop: 24, opacity: pr(t, s + 1, s + 1.5) }}>เห็นทำเลครบ ด้วยข้อมูลที่ซื่อตรง</div>
        </Abs>
      );
  }
  return null;
};

// ───────── subtitles (anchor 1340) ─────────
const Subs: React.FC<{ t: number; i: number }> = ({ t, i }) => {
  const sub = P[i].subs.find((x) => t >= x.s && t < x.e);
  if (!sub || i === 13) return null;
  return (
    <div style={{ position: 'absolute', left: canvas.gutter, right: canvas.gutter, top: canvas.subsTop, display: 'flex', justifyContent: 'center' }}>
      <div style={{ background: color.subsBg, borderRadius: 18, padding: '14px 28px', font: `500 46px/1.35 ${font.sans}`, color: color.inkWarm, textAlign: 'center', opacity: Math.min(1, (t - sub.s) / 0.12, (sub.e - t) / 0.08 + 0.4) }}>{sub.text}</div>
    </div>
  );
};

export const Presentation: React.FC = () => {
  const t = useCurrentFrame() / 30;
  const i = sceneAt(t);
  const { s, e } = P[i];
  const cam = CAM[PLATE[i]];
  const routeP = t < ROUTE_A ? 0 : eio(pr(t, ROUTE_A, ROUTE_B));
  const push = 1 + 0.07 * pr(t, s, e); // slow push-in on the whole plate (map + map-space overlays)
  const mapFocus = [1, 2, 13].includes(i) || (i === 0 && t < 3.1);
  const dim = mapFocus ? 0.18 : 0.52;
  const dip = Math.max(1 - pr(t, s, s + 0.35), pr(t, e - 0.2, e) * 0.85) * (i === 0 ? 0 : 1);
  return (
    <AbsoluteFill style={{ background: color.film1, overflow: 'hidden' }}>
      <BrandFonts />
      <Audio src={staticFile('vo.mp3')} />
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${push})`, transformOrigin: '50% 45%' }}>
        <MapPlate cam={cam} routeP={routeP} />
        <MapOverlay t={t} i={i} cam={cam} />
      </div>
      {/* film grade: dim + vignette + top/bottom protection */}
      <div style={{ position: 'absolute', inset: 0, background: `rgba(5,6,7,${dim})` }} />
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(120% 80% at 50% 45%, transparent 55%, rgba(0,0,0,.7))' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 420, background: 'linear-gradient(rgba(0,0,0,.7), transparent)' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 700, background: 'linear-gradient(transparent, rgba(0,0,0,.75))' }} />
      <Scene t={t} i={i} />
      <Subs t={t} i={i} />
      {/* brand + section */}
      <div style={{ position: 'absolute', left: canvas.gutter, right: canvas.gutter, top: canvas.brandTop, display: 'flex', justifyContent: 'space-between', font: `500 26px ${font.mono}`, letterSpacing: 3, color: color.gold }}>
        <span>WSM · GEO-AD CUTS</span>
        <span style={{ color: color.muted }}>{String(i + 1).padStart(2, '0')} / 14</span>
      </div>
      {i === 0 && t > 3.3 && (
        <div style={{ position: 'absolute', left: canvas.gutter, top: canvas.noteTop, font: `500 21px ${font.sans}`, color: color.note }}>ภาพประกอบ · ไม่ใช่ประกาศขายจริง</div>
      )}
      {/* sources / attribution, always visible */}
      <div style={{ position: 'absolute', left: canvas.gutter, right: canvas.gutter, bottom: 44, font: `400 19px ${font.sans}`, color: color.src, textAlign: 'center' }}>
        ภาพดาวเทียม © Esri, Maxar, Earthstar Geographics · ขอบเขต GISTDA/DOPA · เส้นทาง Mapbox Directions
      </div>
      <div style={{ position: 'absolute', inset: 0, background: '#000', opacity: dip }} />
    </AbsoluteFill>
  );
};
