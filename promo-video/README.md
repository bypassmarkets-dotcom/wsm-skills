<div align="center">

# วังสามหมอ แอดคัต — วิดีโอพรีเซนต์ 3 นาที

**เห็นทำเลครบ ด้วยข้อมูลที่ซื่อตรง**

แนวตั้ง 9:16 · 1080×1920 · 30 fps · 2:59 นาที · เสียงพากย์ไทย · ซับไทย

[![ดาวน์โหลด MP4](https://img.shields.io/badge/⬇_ดาวน์โหลด-MP4_80_MB-e3b448?style=for-the-badge&labelColor=16150f)](https://github.com/bypassmarkets-dotcom/wsm-skills/raw/main/promo-video/wsm-presentation-1080x1920.mp4)
&nbsp;
[![ดูบน GitHub](https://img.shields.io/badge/▶_เปิดดู-บน_GitHub-7fb069?style=for-the-badge&labelColor=16150f)](wsm-presentation-1080x1920.mp4)

<img src="docs/hero.jpg" alt="ตัวอย่างฉากจากวิดีโอ" width="100%">

</div>

---

## 🎬 ดูตัวอย่าง

<table>
<tr>
<td width="34%" valign="top">

<img src="docs/route.gif" alt="เส้นทางจริงจากอุดรธานีถึงวังสามหมอ" width="100%">

<sub>เส้นทางถนนจริง อุดรธานี → วังสามหมอ · 98.5 กม. / 106 นาที</sub>

</td>
<td valign="top">

### เนื้อหาในคลิป

| ช่วง | เวลา | เรื่อง |
|---|---|---|
| 01 | 0:00 | ฮุก — ประกาศที่ดินที่ถูกเลื่อนผ่าน |
| 02 | 0:10 | บินตามถนนจริง 98.5 กม. |
| 03 | 0:21 | แนะนำโปรเจกต์ + ขอบเขต 6 ตำบล |
| 04 | 0:34 | เอนจิน: ทุกเฟรม = f(เวลา) |
| 05 | 0:50 | 10 คัต โครงเดียวกัน |
| 06 | 1:12 | ภาพลักษณ์ ฟิล์มดำ · ทองรวงข้าว |
| 07–08 | 1:32 | ความซื่อตรงต่อข้อมูล · 5 สถานะ |
| 09 | 1:53 | พอร์ตเข้า Remotion |
| 10 | 2:04 | สกิล 2 ตัว (Claude Code / OpenCode / Codex) |
| 11 | 2:19 | ผลทดสอบ 30 / 30 |
| 12 | 2:38 | แพ็กเกจส่งต่อนักพัฒนา |
| 13–14 | 2:46 | เป้าหมาย + การ์ดปิด |

</td>
</tr>
</table>

### ภาพนิ่งจากคลิป

<p align="center">
<img src="docs/frames/01.jpg" width="19%"> <img src="docs/frames/02.jpg" width="19%"> <img src="docs/frames/03.jpg" width="19%"> <img src="docs/frames/04.jpg" width="19%"> <img src="docs/frames/05.jpg" width="19%">
<br>
<img src="docs/frames/06.jpg" width="19%"> <img src="docs/frames/07.jpg" width="19%"> <img src="docs/frames/08.jpg" width="19%"> <img src="docs/frames/09.jpg" width="19%"> <img src="docs/frames/10.jpg" width="19%">
</p>

---

## ⬇️ ดาวน์โหลด

| ไฟล์ | รายละเอียด |
|---|---|
| [`wsm-presentation-1080x1920.mp4`](https://github.com/bypassmarkets-dotcom/wsm-skills/raw/main/promo-video/wsm-presentation-1080x1920.mp4) | H.264 + AAC 48 kHz · 1080×1920 · 30 fps · 179 วินาที · เสียง −14.7 LUFS (ระดับโซเชียล) |

พร้อมอัปโหลด Reels / TikTok / YouTube Shorts (Shorts จำกัด 3 นาที — คลิปนี้ยาว 2:59 พอดี)

---

## 🛠️ สร้างใหม่ / แก้ไขเอง

ทำด้วย [Remotion](https://www.remotion.dev) + [MapLibre GL](https://maplibre.org) — **ไม่ต้องใช้ API key**

```bash
cd promo-video
npm ci
npx remotion studio src/index.ts      # เปิดดู/แก้ในเบราว์เซอร์
npm run render                        # → out/wsm-presentation.mp4
```

บนเครื่อง Linux ที่ไม่มี GPU ให้ใช้ `--gl=swangle` แทน `--gl=angle`

| ไฟล์ | หน้าที่ |
|---|---|
| `src/Presentation.tsx` | ฉากทั้ง 14 ช่วง, ซับ, แบรนด์ (ทุกอย่างเป็นฟังก์ชันของเวลา) |
| `src/MapPlate.tsx` | แผนที่ดาวเทียม MapLibre + เส้นทางสีทอง |
| `src/timeline.json` | เวลาตัดฉากและซับ (สร้างจาก `scripts/timeline.js`) |
| `src/geo.json` | เส้นทาง, ขอบเขตอำเภอ/ตำบล (จาก `data.js` ของ handoff โดยไม่แก้) |
| `scripts/prepare.mjs` | คำนวณมุมกล้อง + โหลด tile ดาวเทียมเก็บใน `public/tiles/` |
| `public/vo.mp3` | เสียงพากย์ |

**หลักการ:** กล้องแผนที่นิ่งต่อฉาก (ไม่สั่นจาก tile) แล้วใช้ push-in แบบ CSS ทั้งแผนที่และป้าย · ป้ายภาษาไทยวาดเป็น DOM/SVG ด้วย Web-Mercator ที่ตรงกับ MapLibre เป๊ะ · ฟอนต์และ tile เก็บในโปรเจกต์ เรนเดอร์ได้แม้ไม่มีเน็ต

---

## 📌 ที่มาของข้อมูลและเครดิต

- ภาพดาวเทียม © Esri, Maxar, Earthstar Geographics (Esri World Imagery) — ตรวจเงื่อนไขการใช้งานของ Esri ก่อนนำไปใช้เชิงพาณิชย์
- ขอบเขตตำบล/อำเภอ: GISTDA / DOPA · เส้นทาง: Mapbox Directions (ฝังใน `geo.json`)
- ฟอนต์: Noto Serif Thai, IBM Plex Sans Thai, IBM Plex Mono (SIL OFL)
- ตัวเลขทุกตัวในคลิปมีป้ายสถานะข้อมูล · ประกาศขายในฉากเปิดเป็นภาพประกอบ ไม่ใช่ประกาศจริง
