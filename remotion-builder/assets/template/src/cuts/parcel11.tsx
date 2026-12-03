// Service 11 · Parcel boundary — worked reference cut (port of C11 in source/assets/wsm/ads-cuts.js).
import React from 'react';
import { clamp, drift, eio, esine, fly, hav, lerp, mLL, orbit, pr, raiNganWa, useT } from '../kit';
import type { Cam } from '../kit';
import { Chips, Cta, Hook, Note, Panel } from '../overlays';
import type { CutSpec } from '../AdCut';

const PC = [103.4465, 16.9415]; // DEMO parcel centre — not a real parcel
const PQ = [[-70, -90], [78, -78], [66, 98], [-82, 86]].map(([x, y]) => mLL(PC, x, y, 12));
const RING = [...PQ, PQ[0]];
const LENS = PQ.map((q, i) => hav(q, RING[i + 1]) * 1000);
const AREA = (() => { const c = RING[0], kx = 111320 * Math.cos((c[1] * Math.PI) / 180), ky = 110540; let s = 0; for (let i = 0; i < 4; i++) { const a = RING[i], b = RING[i + 1]; s += (a[0] - c[0]) * kx * ((b[1] - c[1]) * ky) - (b[0] - c[0]) * kx * ((a[1] - c[1]) * ky); } return Math.abs(s / 2); })();
const trace = (p: number) => { const n = 4 * clamp(p, 0, 1), k = Math.floor(n), out = RING.slice(0, k + 1); if (k < 4) { const a = RING[k], b = RING[k + 1], s = n - k; out.push([lerp(a[0], b[0], s), lerp(a[1], b[1], s)]); } return out; };
const K: Record<string, Cam> = {
  hi: { center: PC as [number, number], zoom: 14.6, pitch: 45, bearing: -10 },
  top: { center: PC as [number, number], zoom: 17.0, pitch: 18, bearing: 0 },
  low: { center: PC as [number, number], zoom: 16.8, pitch: 60, bearing: 20 },
};
const pp = (t: number) => eio(pr(t, 5.6, 13.6));

const UI: React.FC<{ bar: number }> = ({ bar }) => {
  const t = useT();
  return (<>
    <Hook a={0} b={3.1} k="แนวเขต · รูปร่าง · สัดส่วน" title={['แปลงนี้', '**หน้าตา**แบบไหน?']} />
    <Note a={3.4} b={44.8} bar={bar} txt="ภาพตัวอย่างการนำเสนอ · ไม่ใช่แนวเขตกรรมสิทธิ์จริง" />
    <Panel a={6} b={17.6} bar={bar} k="ข้อมูลแปลง · ตัวอย่างการแสดงผล" src="ตัวเลขคำนวณจากรูปทรงตัวอย่าง · งานจริงใช้ข้อมูลโฉนด/กรมที่ดินที่ได้รับ" rows={[
      { a: 6.6, l: 'ไล่แนวเขต **4 ด้าน**', v: `${Math.round(100 * pp(t))}%`, st: 'demo' },
      { a: 9.0, l: 'ความยาวแต่ละด้าน', v: LENS.map((l) => l.toFixed(0)).join(' · ') + ' ม.', st: 'calc' },
      { a: 11.4, l: 'พื้นที่รูปทรง (ไร่-งาน-ตร.ว.)', v: raiNganWa(AREA * clamp((t - 11.4) / 1.2, 0, 1)), st: 'calc' },
      { a: 13.6, l: 'ขนาดตามโฉนด / ระวาง', v: '—', st: 'wait' },
    ]} />
    <Chips b={34.6} list={[[21.4, '**ตำแหน่ง**ของแปลง'], [23.6, '**ทางเข้าออก** · แนวถนน'], [25.8, '**พื้นที่ติดกัน**โดยรอบ'], [28.6, 'เข้าใจรูปทรง**ได้ง่ายขึ้น**', true]]} />
    <Cta a={35.4} k="บริการที่ 11 · วิดีโอแผนที่ 3 มิติ" title={['โชว์แนวเขตแปลง', 'ให้**เห็นชัดเจน**']} pills={['แนวเขตจากข้อมูลจริง', 'ไร่-งาน-ตร.ว.', 'หมุนรอบแปลง']} btn="ทักมาสร้างวิดีโอ" />
  </>);
};

export const parcel11: CutSpec = {
  id: 'parcel', no: 11, dur: 45, brand: 'วังสามหมอ', tagline: 'บริการที่ 11 · แนวเขตและขนาดแปลง',
  bar: (t) => Math.min(pr(t, 3, 3.8), 1 - pr(t, 34.6, 35.4)),
  cam(t) {
    if (t < 3) return drift(K.hi, pr(t, 0, 3), 10, 0.2);
    if (t < 5.6) return fly(drift(K.hi, 1, 10, 0.2), K.top, pr(t, 3, 5.6));
    if (t < 18) return drift(K.top, pr(t, 5.6, 18), 14, 0.1);
    const top = drift(K.top, 1, 14, 0.1);
    if (t < 20.5) return fly(top, K.low, pr(t, 18, 20.5));
    if (t < 35) return orbit(K.low, esine(pr(t, 20.5, 35)), 200, -0.3, 6);
    const oE = orbit(K.low, 1, 200, -0.3, 6);
    return fly(oE, { ...oE, zoom: 15.6, pitch: 55, bearing: oE.bearing + 40 }, pr(t, 35, 45));
  },
  geo: (t) => ({
    lines: pp(t) > 0 ? [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: trace(pp(t)) } }] : [],
    fill: pr(t, 13.6, 15) > 0 ? [{ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [RING] } }] : [],
  }),
  ui: UI,
  subs: [[0.15, 1.6, 'ที่ดินแปลงนี้**มีรูปร่างและขอบเขต**อย่างไร?'], [1.65, 3.1, 'ดูภาพรวมของพื้นที่ได้ใน**มุมมอง 3 มิติ**'], [3.3, 6.8, 'เปิด**แนวเขตที่ดิน**บนภาพถ่ายดาวเทียม'], [6.9, 11.2, 'ไล่เส้นขอบเขต**ทีละด้าน**'], [11.3, 17.8, 'พร้อมแสดง**สัดส่วนและขนาดพื้นที่**จากข้อมูลที่ได้รับ'], [18.2, 21.6, 'กล้องหมุนรอบแปลง'], [21.7, 27.4, 'เผยให้เห็น**ตำแหน่ง ทางเข้าออก** และพื้นที่โดยรอบ'], [27.5, 34.6, 'ช่วยให้ผู้ซื้อ**เข้าใจรูปทรงที่ดิน**ได้ง่ายขึ้น'], [35.2, 39.6, 'อยากนำเสนอที่ดินให้เห็น**ขอบเขตชัดเจน**แบบนี้'], [39.7, 44.8, 'ทักมา**สร้างวิดีโอเฉพาะแปลงของคุณ**ได้เลยครับ!']],
  beats: [[0, 3, 'HOOK', 'มุมสูง pitch 45°', 'หัวข้อ', 'ตั้งคำถาม'], [3, 18, 'เปิดแนวเขต', 'pitch 18° · วาดเส้นทอง', 'แผงข้อมูลแปลง', 'แยกคำนวณ/จริง'], [18, 35, 'หมุนรอบแปลง', 'pitch 60° โคจร 200°', 'ชิป 4 ใบ', 'คุณค่าผู้ซื้อ'], [35, 45, 'CTA', 'ถอยกล้อง', 'การ์ด CTA', 'ชวนสั่งทำ']],
};
