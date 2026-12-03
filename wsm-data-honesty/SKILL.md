---
name: wsm-data-honesty
description: Provenance and honesty rules for every number, line, shape and claim shown in WSM / วังสามหมอ land and real-estate videos, posts and client decks — classify each value as ok (real, named source), calc (computed), demo (illustrative), wait (unknown, shown as "—") or sim (concept), choose the Thai badge, and write the required on-screen honesty note. Use this whenever someone asks "can I put this number on screen", wants to fill in a deed size, distance, area, price, utility line or flood fact they don't have, needs badges or source lines, reviews a cut or script before it goes to a client, or uses sample/demo geometry — even if they don't mention honesty or provenance. Never guess a value to make a video look complete.
---

# WSM Data Honesty

This client's brand promise is that nothing on screen is invented. A viewer must always be able to tell
what is real, what was computed, what is only an example, what is still unknown, and what is a concept.
The badge is part of the design, not a footnote — treat it as required as the number itself.

## The five statuses

| `st` | Thai badge | Outline | Use for |
|---|---|---|---|
| `ok` | ข้อมูลจริง | paddy `rgba(127,176,105,.7)`, solid; ink `#cfe6c2` | Values from client data or a **named** public source: route km/min from Mapbox Directions, DOPA tambon codes and areas, GISTDA boundaries, Esri imagery, AWS terrain, Mapbox Streets/OSM roads and POIs |
| `calc` | คำนวณ | gold `rgba(227,180,72,.6)`, solid; ink `#f6d27e` | Values you derived from geometry or astronomy you can show: side lengths of a drawn shape, ไร่-งาน-ตร.ว. of a polygon, straight-line distance, sun azimuth/elevation, bearing |
| `demo` | ตัวอย่าง | cream `rgba(244,238,224,.16)`, solid; ink `#c9c2b0` | Illustrative progress or state ("ไล่แนวเขต 70%"), sample positions, example dates |
| `wait` | รอข้อมูลยืนยัน | salmon `rgba(233,138,119,.6)`, **dashed**; ink `#e9a08f` | Anything real-world you do not have: deed size, ระวาง number, utility lines, road distance to an unknown plot, flood depth, price. Show **"—"** and draw nothing |
| `sim` | แนวคิดจำลอง | purple `rgba(183,139,234,.6)`, solid; ink `#c9b8f0` | Masterplans, massing, concept roads, "after" images |

A custom badge label is fine when it is more specific (e.g. `ok` with "GISTDA"), but the colour and
outline must stay those of the status.

## Decision procedure (run it for every on-screen fact)
1. **Is it in the client's data or a named public layer?** → `ok`, and put the source in the mono source
   line ("ที่มา: Mapbox Directions").
2. **Can you compute it from geometry or a formula you actually ran?** → `calc`. Say what it was computed
   from ("ตัวเลขคำนวณจากรูปทรงตัวอย่าง"). A calc on a *demo* shape is still a demo result — pair it with the
   demo note below.
3. **Is it illustrative only?** → `demo`.
4. **Is it a concept or future state?** → `sim`. Never present it as current site condition.
5. **Otherwise it is unknown** → `wait`, value **"—"**. Never estimate, round from a similar plot, or
   use "ประมาณ" to sneak a guess in. Offer to fill it in once the client supplies the document.

When a user asks you to put in a guess ("ใส่ประมาณ 5 ไร่ไปก่อน"), decline the number, show "—" with
`wait`, and explain in one sentence that the badge protects them and the client; then say exactly which
document would let it go `ok` (โฉนด, ระวาง, หนังสือรับรองจากการไฟฟ้า, etc.).

## Honesty notes (mono line at y 118, under the brand)
Required, for the **whole duration** after the hook, whenever a cut shows:
- demo geometry (invented parcels, sample site centres, tambon centroids used as plot positions):
  `ภาพตัวอย่างการนำเสนอ · ไม่ใช่แนวเขตกรรมสิทธิ์จริง`
- sample positions: `แปลง A/B/C เป็นตำแหน่งตัวอย่าง · วางที่จุดกึ่งกลางตำบล`
- an example date: append `· วันที่ตัวอย่าง ≈ 21 มี.ค.`
- layers with partial data: `ชั้นถนน/สถานที่: Mapbox Streets (OSM) · สาธารณูปโภคแสดงเมื่อมีข้อมูลยืนยัน`
- concepts: `ภาพแนวคิดจำลองเพื่อการนำเสนอ · ไม่ใช่สภาพพื้นที่จริงหรือโครงการที่ได้รับอนุญาต`
- risk topics (flood, slope): say it is not an official map, e.g.
  `ภูมิประเทศจากข้อมูลความสูง · ไม่ใช่แผนที่เสี่ยงน้ำท่วมทางการ`

In CTA pills, mark partial items with `*` and add a foot line (`* แสดงเมื่อมีข้อมูลยืนยัน`).

## Hard rules
- Never draw power, water or drainage lines without data. Never draw a "real" boundary from a guess.
- Never state flood depth, return period, price or legal status unless the client supplied it — and even
  then badge it `ok` with the source.
- Never present AI or concept imagery as the real site. No phones or hands holding phones.
- Every number carries a Thai unit (กม., นาที, ม., ตร.กม., ไร่-งาน-ตร.ว.) and tabular numerals.
- In reports to the user, separate what you ran from what you did not. Never claim a render, a
  measurement or a data check you did not actually perform.

## Review checklist (before anything goes to a client)
Go through each panel row, chip, tag, pin label, subtitle and CTA pill and record:
`value · status · source or method · note needed?`. Flag any value with no status, any `wait` that shows
a number, any demo geometry without its note, and any subtitle that states a fact the visuals mark as
unknown. Report the list, then the fixes.

## Example
Input: "Panel for a parcel: 4 sides drawn from the client's sketch, area, deed size unknown."
```
ไล่แนวเขต 4 ด้าน            100%                     ตัวอย่าง
ความยาวแต่ละด้าน            (computed) ม.             คำนวณ
พื้นที่รูปทรง (ไร่-งาน-ตร.ว.)  (computed)               คำนวณ
ขนาดตามโฉนด / ระวาง         —                        รอข้อมูลยืนยัน (dashed)
source: ตัวเลขคำนวณจากรูปทรงตัวอย่าง · งานจริงใช้ข้อมูลโฉนด/กรมที่ดินที่ได้รับ
note:   ภาพตัวอย่างการนำเสนอ · ไม่ใช่แนวเขตกรรมสิทธิ์จริง
```
Fill the computed rows only with numbers you actually calculated (see the `wsm-geo-map-camera` skill for
the formulas); never type plausible-looking figures.
