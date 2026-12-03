---
name: wsm-thai-ad-copy
description: Write Thai ad copy in the WSM / วังสามหมอ voice for land and real-estate short videos and posts — question hooks, subtitle/voice-over lines with one **gold** emphasis, mid-dot kickers, CTA cards with "ทัก… →" buttons, CTA pills, captions, and honesty notes. Use this whenever the user asks to write, rewrite or translate a script, hook, คำโปรย, แคปชัน, ซับ, บทพูด voiceover, CTA or ad text for a land plot, parcel, route, tambon, terrain or property video, or to review copy for tone — even if they don't mention WSM. For when each line appears (seconds, beats), use wsm-storyboard-timing.
---

# WSM Thai Ad Copy

The voice is a **friendly expert talking to land sellers, brokers and investors**. Short, spatial,
concrete. Thai first; English only for proper nouns, data sources (Mapbox Directions, GISTDA, DOPA, Esri)
and storyboard titles in parentheses ("Parcel Boundary & Area Analysis").

Real examples from shipped cuts are in `references/examples.md` — read them before writing, and match
their rhythm rather than inventing a new style.

## Pieces of copy and their rules

### Hook (on-screen title, 0–3 s)
- A **question about space**: "แปลงนี้ หน้าตาแบบไหน?", "อยู่โซนไหน?", "ทำไมคนเลื่อนผ่าน?",
  "เข้า-ออกแปลงนี้ จริงยังไง?".
- 1–2 lines, **≤ 9 base glyphs per line is the target, 10 is the hard maximum**. The hook is set in
  Noto Serif Thai 800 at 136 px across a 936 px column with `white-space: nowrap`; measured, every line
  of 11+ base glyphs runs past the column. Count base glyphs only — vowel/tone marks above or below,
  spaces, `**` and narrow punctuation (`? ! -`) take no width.
- One `**emphasis**` in the hook, on the spatial keyword.
- Optional kicker above it and optional one-line sub below ("…แต่แผนที่ 3 มิติเห็น**ทุกมิติ**").

### Kicker
- Mid-dot list or short context line in gold: "แนวเขต · รูปร่าง · สัดส่วน",
  "บริการที่ 11 · วิดีโอแผนที่ 3 มิติ", "ก่อนซื้อที่ดินสร้างบ้าน".
- Separator is always ` · ` (space, middle dot, space).

### Subtitles / voice-over
- The subtitle is the verbatim VO line. Each card ≤ 2 lines at 50 px (roughly ≤ 30 base glyphs).
- **One** `**emphasis**` per line, on the word the narrator stresses — it turns gold-2 in sync.
- The first two lines restate the hook as a spoken question + a promise ("ดูจากเส้นทางบน**แผนที่ 3 มิติ**นี้ได้เลย!").
- Body lines describe what the camera is doing and why it matters to the buyer
  ("กล้องหมุนรอบแปลง", "ช่วยให้ผู้ซื้อ**เข้าใจรูปทรงที่ดิน**ได้ง่ายขึ้น").
- Address the viewer as **คุณ** ("เฉพาะแปลงของคุณ"). The final VO line ends with **ครับ**
  ("ทักมา**สร้างวิดีโอเฉพาะแปลงของคุณ**ได้เลยครับ!").

### CTA card (last ~10 s)
- Kicker: service line ("บริการที่ 12 · วิดีโอแผนที่ 3 มิติ").
- Title: 2 short lines, benefit-led, one emphasis ("หลายทำเล", "**เข้าใจง่ายในคลิปเดียว**").
- 3 pills: concrete deliverables ("เส้นทางจริง", "ไร่-งาน-ตร.ว.", "หมุนรอบแปลง"). Mark partial ones with `*`.
- Optional foot: audience or scope ("สำหรับนักลงทุน · ผู้พัฒนาโครงการ · เจ้าของที่ดินแปลงใหญ่").
- Button: a casual chat invitation starting with **ทักมา…** — "ทักมาสร้างวิดีโอ", "ทักมาคุยได้เลย",
  "ทักมาวางสตอรี่บอร์ด", "ทักมาสอบถามได้เลย". The **→** is added by the component; don't type it twice.
  When writing the button as plain text (caption, brief), write it with the arrow: "ทักมาสร้างวิดีโอ →".

### Honesty copy
Honesty lines are part of the brand voice, not legal small print. Mono note examples:
"ภาพตัวอย่างการนำเสนอ · ไม่ใช่แนวเขตกรรมสิทธิ์จริง", "สาธารณูปโภคแสดงเมื่อมีข้อมูลยืนยัน".
Never write a fact the video can't support — no invented prices, deed sizes, distances or flood claims.
If a number is unknown, the copy says so or avoids it (the `wsm-data-honesty` skill has the full rules).

## Style rules
- **No emoji.** Functional unicode only: → ✓ ✕ · × —.
- Emphasis is colour, never weight or caps: mark it `**…**`, one per line, never the whole line.
- Numbers carry Thai units: กม., นาที, ม., ตร.กม., ไร่-งาน-ตร.ว.
- No hype words that promise outcomes ("รวยแน่", "ขายได้ชัวร์"); "ปิดการขายง่ายขึ้น" is as far as it goes.
- No pressure tactics or fake scarcity. The client is a service, the tone is helpful.

## Check hook length — `scripts/check_hooks.py`
Run it on every hook you write **and** on hooks the user hands you:
`python3 scripts/check_hooks.py hooks.txt` (or pipe with `-`; JSON, `HOOK: [...]` lines or plain lines
work). `--count 'text'` prints one line's base-glyph count. A line over 10 is a `-` FAIL; 10 is a `~`
warning.

When a hook is too long:
1. **Flag it first** — quote the line and its count ("'ที่ดินติดถนนใหญ่แปลงนี้' = 16 glyphs, max 10"), so
   the user sees why it changed. Don't silently swap in a shorter line.
2. **Shorten**, in this order: drop words the visuals already say (ที่ดิน/แปลงนี้ when the parcel is on
   screen) and filler particles (กันแน่, จริงหรือไม่ → ไหม); break into two lines at a phrase boundary;
   move context into the kicker or the one-line sub. Keep the question, the spatial keyword and its one
   `**emphasis**`.
3. **Re-run the checker on the new lines and quote its output.** Without a shell, give the counts per
   line and the command, and say you haven't run it.

Hooks that already pass stay as they are.

## Output format
When asked for copy, return it in this shape so it can be pasted into a cut:
```
KICKER: …
HOOK:   ['line 1', '**line 2**?']
SUB:    … (optional)
SUBS:   numbered VO lines, one **emphasis** each
CTA:    k: … | title: ['…', '**…**'] | pills: […, …, …] | foot: … | btn: ทักมา…
NOTE:   honesty note, if any demo/concept visuals are used
```
If the user asks for options (e.g. "3 hooks"), give distinct angles (location, shape, access, value),
each passing `check_hooks.py` (≤ 10 base glyphs per line), and say which you'd pick and why in one line.
