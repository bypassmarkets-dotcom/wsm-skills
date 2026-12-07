<div align="center">

<img src="docs/banner.jpg" alt="WSM Geo-Ad Skills — วิดีโอขายที่ดินด้วยแผนที่จริง" width="100%">

# WSM Skills

**10 Claude skills for 9:16 land-sale videos made with real satellite maps, Thai copy and honest data labels**

ชุดสกิล Claude สำหรับทำวิดีโอแนวตั้งขายที่ดิน · แผนที่ดาวเทียมจริง · ข้อความไทย · ข้อมูลที่ซื่อตรง

![skills](https://img.shields.io/badge/skills-10-e3b448?style=flat-square&labelColor=16150f)
![format](https://img.shields.io/badge/format-1080×1920_·_30fps-f6d27e?style=flat-square&labelColor=16150f)
![remotion](https://img.shields.io/badge/Remotion-4-7fb069?style=flat-square&labelColor=16150f)
![lang](https://img.shields.io/badge/ภาษา-ไทย-f4eee0?style=flat-square&labelColor=16150f)

[**⬇ Download skills**](#-the-10-skills) · [**▶ Watch the 3-minute video**](promo-video/) · [**🚀 Install**](#-install) · [**🛡 Honesty rules**](#-honest-data-built-in)

</div>

---

## 🎬 See it in action

<table>
<tr>
<td width="25%" align="center"><img src="docs/sample-hook.jpg" width="100%"><br><sub><b>Hook</b> · out by 3.1 s</sub></td>
<td width="25%" align="center"><img src="docs/sample-panel.jpg" width="100%"><br><sub><b>Data panel</b> · every value badged</sub></td>
<td width="25%" align="center"><img src="docs/sample-cta.jpg" width="100%"><br><sub><b>CTA card</b> · last 9.6 s</sub></td>
<td width="25%" align="center"><a href="promo-video/"><img src="promo-video/docs/route.gif" width="100%"></a><br><sub><b>Real road route</b> · 98.5 km</sub></td>
</tr>
</table>

> **🎥 3-minute presentation video:** a 1080×1920 MP4 with Thai voice-over, built with these skills, Remotion and MapLibre.
> [Watch it and download it →](promo-video/) · [Direct MP4 (80 MB)](https://github.com/bypassmarkets-dotcom/wsm-skills/raw/main/promo-video/wsm-presentation-1080x1920.mp4)

---

## 📦 The 10 skills

Each zip holds one folder with one `SKILL.md`. Pick only the ones you need.

| | Skill | What it does | Download |
|:-:|---|---|:-:|
| 🎨 | **`wsm-design-system`** | Colours, fonts, layout anchors and sample frames; routes you to the other skills | [zip](https://github.com/bypassmarkets-dotcom/wsm-skills/raw/main/dist/wsm-design-system.zip) |
| ✍️ | **`wsm-thai-ad-copy`** | Thai hooks, subtitles and CTA cards, with real examples | [zip](https://github.com/bypassmarkets-dotcom/wsm-skills/raw/main/dist/wsm-thai-ad-copy.zip) |
| ⏱️ | **`wsm-storyboard-timing`** | Beat tables and subtitle timing; `check_timing.js` | [zip](https://github.com/bypassmarkets-dotcom/wsm-skills/raw/main/dist/wsm-storyboard-timing.zip) |
| 🛡️ | **`wsm-data-honesty`** | 5 data-source badges; an unknown value shows "—", never a guess | [zip](https://github.com/bypassmarkets-dotcom/wsm-skills/raw/main/dist/wsm-data-honesty.zip) |
| 🗺️ | **`wsm-geo-map-camera`** | Map camera moves; `geo.js` gives side lengths and ไร่-งาน-วา on the WGS84 ellipsoid | [zip](https://github.com/bypassmarkets-dotcom/wsm-skills/raw/main/dist/wsm-geo-map-camera.zip) |
| 🧩 | **`geo-ad-cut-builder`** | Builds cuts for the HTML map engine | [zip](https://github.com/bypassmarkets-dotcom/wsm-skills/raw/main/dist/geo-ad-cut-builder.zip) |
| ⚛️ | **`remotion-builder`** | Remotion starter template | [zip](https://github.com/bypassmarkets-dotcom/wsm-skills/raw/main/dist/remotion-builder.zip) |
| 🪟 | **`wsm-react-overlays`** | React overlay components; `bundle.css` carries every token it needs | [zip](https://github.com/bypassmarkets-dotcom/wsm-skills/raw/main/dist/wsm-react-overlays.zip) |
| ✅ | **`wsm-render-qc`** | Render, encode to MP4 and check the file with `qc_video.sh` | [zip](https://github.com/bypassmarkets-dotcom/wsm-skills/raw/main/dist/wsm-render-qc.zip) |
| 🎧 | **`wsm-audio-mix`** | Procedural music bed, plus `mix_vo.sh` for voice-over ducking and loudness | [zip](https://github.com/bypassmarkets-dotcom/wsm-skills/raw/main/dist/wsm-audio-mix.zip) |

Every skill has test cases in `evals/`, except `geo-ad-cut-builder`, which keeps its original `evals.json`.

### How they fit together

```mermaid
flowchart LR
  DS["🎨 design-system"] --> ST["⏱️ storyboard-timing"]
  ST --> CP["✍️ thai-ad-copy"]
  ST --> CAM["🗺️ geo-map-camera"]
  CP --> OV["🪟 react-overlays"]
  CAM --> BLD["🧩 cut-builder / ⚛️ remotion-builder"]
  OV --> BLD
  HON["🛡️ data-honesty"] -.-> OV
  HON -.-> CP
  BLD --> QC["✅ render-qc"]
  AU["🎧 audio-mix"] --> QC
  QC --> MP4(["📱 9:16 MP4"])
```

---

## 🚀 Install

**Claude.ai / Claude desktop app:** download a zip from the table above, then upload it as a skill in **Settings**. Upload one zip at a time.

**Claude Code:** unzip into your skills folder.

```bash
git clone https://github.com/bypassmarkets-dotcom/wsm-skills.git
```

```bash
mkdir -p ~/.claude/skills && for z in wsm-skills/dist/*.zip; do unzip -o "$z" -d ~/.claude/skills; done
```

Then ask in plain words, for example *"ทำคลิปขายที่ดินวังสามหมอ 45 วินาที มีเส้นทางจากอุดรฯ"*. Claude picks the right skill.

---

## 🛡 Honest data, built in

Every number on screen declares where it came from. If a value isn't known, the video shows **"—"**. It never guesses.

| Badge | Meaning | When it's used |
|---|---|---|
| ![](https://img.shields.io/badge/ข้อมูลจริง-ok-7fb069?style=flat-square&labelColor=16150f) | Real data | From an official or measured source |
| ![](https://img.shields.io/badge/คำนวณ-calc-e3b448?style=flat-square&labelColor=16150f) | Calculated | Derived from real data, e.g. area from corners |
| ![](https://img.shields.io/badge/ตัวอย่าง-demo-c9c2b0?style=flat-square&labelColor=16150f) | Sample | An illustration, not a real listing |
| ![](https://img.shields.io/badge/รอข้อมูลยืนยัน-wait-e9a08f?style=flat-square&labelColor=16150f) | Awaiting confirmation | Shows "—" in a dashed box |
| ![](https://img.shields.io/badge/แนวคิดจำลอง-sim-c9b8f0?style=flat-square&labelColor=16150f) | Simulated concept | Development concepts and mock-ups |

Sample parcels carry a note for the whole clip: *ไม่ใช่แนวเขตกรรมสิทธิ์จริง* (not a real ownership boundary).

---

## 🎨 The look: film black and rice-gold

![](https://img.shields.io/badge/ดำฟิล์ม-%23050607-050607?style=for-the-badge)
![](https://img.shields.io/badge/ทองรวงข้าว-%23e3b448-e3b448?style=for-the-badge)
![](https://img.shields.io/badge/ทองอ่อน-%23f6d27e-f6d27e?style=for-the-badge)
![](https://img.shields.io/badge/เขียวนาข้าว-%237fb069-7fb069?style=for-the-badge)
![](https://img.shields.io/badge/ครีม-%23f4eee0-f4eee0?style=for-the-badge)

**Noto Serif Thai** for headings · **IBM Plex Sans Thai** for body text · **IBM Plex Mono** for numbers.
The layout anchors are 1080×1920: hook at 330, HUD at 190, subtitles at 1340, CTA at 560, gutter of 72.

---

## 🧰 Requirements

| Tool | Used for |
|---|---|
| Node 18+ | Remotion, `geo.js`, `check_timing.js` |
| Python 3 + numpy, scipy | Music bed, audio analysis |
| ffmpeg | Encode, mix, loudness, QC |
| Mapbox token *(optional)* | Mapbox map cuts. The token is read from an environment variable, and **none is included here**. [`promo-video/`](promo-video/) shows a MapLibre route that needs no key. |

---

## 🗂 Repository layout

```
wsm-skills/
├── dist/              ← 10 ready-to-upload skill zips
├── wsm-*/ …           ← skill sources (SKILL.md, scripts, assets, evals)
├── promo-video/       ← 3-minute presentation: MP4 + Remotion/MapLibre source
├── promo/             ← Thai voice-over script for announcing the skills
├── docs/              ← images for this README
└── tools/build.sh     ← drift check + rebuild every zip
```

## 🛠 Editing the skills

Some scripts are shared between skills. Edit the copy in the skill that owns it (the owners are listed in `tools/build.sh`), then run:

```bash
bash tools/build.sh
```

The script fails if a shared copy has drifted, and it rebuilds every zip in `dist/`.

---

---

## 📄 License

[MIT](LICENSE). Free to use, change and share, including commercial use. Please keep the copyright notice. Satellite imagery and map data keep their own providers' terms.

<div align="center">
<sub>Satellite imagery © Esri, Maxar, Earthstar Geographics · Boundaries: GISTDA / DOPA · Route: Mapbox Directions<br>
<b>วังสามหมอ แอดคัต</b> — เห็นทำเลครบ ด้วยข้อมูลที่ซื่อตรง</sub>
</div>
