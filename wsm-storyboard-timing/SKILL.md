---
name: wsm-storyboard-timing
description: Plan and check the timing of WSM / วังสามหมอ 9:16 map and land ads — beat tables (HOOK → body beats → CTA), subtitle start/end times, reading speed, hold times, letterbox open/close, and the CTA start for 30/45/60 s cuts — with scripts that validate a storyboard JSON or an ads-cuts.js file. Use this whenever the user asks for a storyboard, สตอรี่บอร์ด, beat sheet, shot list, ไทม์มิ่งซับ, "script with timings", "how long should each part be", wants subtitles retimed, or a cut checked for overlaps or pacing — even if they only give a duration and a topic. Pair it with wsm-thai-ad-copy for the wording.
---

# WSM Storyboard Timing

Short vertical ads lose most viewers in the first 3 seconds and again before the call to action. The
timing rules below are built around that: answer "why watch?" by 3.1 s, pay it off in 2–3 body beats,
and give the CTA ~10 s at the end. Everything is in seconds at 30 fps on a 1080×1920 stage.

## Rules
| Rule | Value | Why |
|---|---|---|
| HOOK ends | **≤ 3.1 s** | The question must land before the first swipe |
| Body | **2–3 beats** | One idea per beat; more feels like a slideshow |
| CTA starts | **dur − 9.6 s** (45 s → **35.4**, 60 s → **50.4**; 48.4 is also used for 60 s) | Long enough to read the card and the button pulse |
| Letterbox | opens **3.0 → 3.8 s**, starts closing **0.8 s** before the CTA, fully closed at CTA start | Frames the body; the CTA gets the full screen |
| Text hold | any on-screen text **≥ 2 s** | Thai needs time to read on a phone |
| Subtitles | no overlaps, ≤ 2 lines (≈ 30 base glyphs), reading speed **≤ 17 glyph/s** after the hook | Count base glyphs only — Thai vowel/tone marks take no reading width |
| Gaps | 0.05–0.4 s between subtitle cards | Lets the eye reset without a blank feel |
| Motion | something moves in every beat (drift, orbit, route follow, fly) | A static frame reads as a frozen video |
| Fades | 0.3–0.5 s in/out; hook title wipes 0.3 s per line | Matches the overlay components |

30 s cuts are the one exception: the shipped examples use `0–3 HOOK · 3–14 · 14–23 · 23–30 CTA`, with the
CTA card at 23.4 (≈ dur − 6.6), because the card is short. The checker accepts that for 30 s only if you
pass `"dur":30` and keep the CTA ≥ 6.5 s — otherwise follow dur − 9.6.

## Beat table format
Write the beat table **before** any code or copy — every other decision hangs off it:
```
beats: [[a, b, 'ACT', 'camera / visual', 'graphics', 'VO purpose'], ...]
```
Example, 45 s parcel video:
```
[[0,  3,  'HOOK',        'high angle pitch 45°',     'hook title',      'ask the question'],
 [3,  18, 'เปิดแนวเขต',   'pitch 18° · gold outline',  'data panel',      'real vs computed'],
 [18, 35, 'หมุนรอบแปลง',  'pitch 60° orbit 200°',      '4 chips',         'buyer value'],
 [35, 45, 'CTA',         'pull back',                'CTA card',        'invite to order']]
```
Beats must start at 0, touch end-to-start with no gaps, and end exactly at `dur`. Name the first `HOOK`
and the last `CTA` (the checkers look for those labels).

Then place subtitles (`[start, end, 'line **keyword**']`) inside the beats: two lines in the hook
(≈ 0.15–1.6 and 1.65–3.1), 2–4 per body beat, two in the CTA. Then place holds (panels, chips, tags)
with their windows.

## Check it — scripts in this skill
- Standalone storyboard (a brief, a doc, a Remotion cut): save it as JSON and run
  `node scripts/check_timing.js storyboard.json`. Shape:
  `{"dur":45,"beats":[[0,3,"HOOK"],…],"subs":[[0.15,1.6,"…"],…],"holds":[[6,17.6,"panel"]],"bar":[3,3.8,34.6,35.4]}`.
  Errors (`-`) must be fixed; warnings (`~`) need a reason if kept.
- Cuts inside the HTML engine: `node scripts/validate_cuts.js assets/wsm/ads-cuts.js` (all cuts at once;
  `--dump cuts.json` exports beats/subs for audio work).

Report the script output verbatim. Don't claim a storyboard passes unless you ran the script on it.

## Checking or fixing a storyboard someone gives you
The user needs to know what was wrong, not just receive a new JSON — otherwise they repeat the mistake
in the next cut. Work in this order:

1. **Run the checker on the original as given** (`check_timing.js`) and quote its output. If you can't
   run commands, say so and do the same checks by hand.
2. **List every problem before fixing anything**, one line each, naming the rule, the value you found
   and the value it must be. Use the plain words *too late*, *too early*, *overlap*, *gap*, *too fast*:
   - `HOOK ends at 4.0 s — too late, must end ≤ 3.1 s`
   - `CTA starts at 20.0 s — too early for a 45 s cut, must start at 35.4 s (dur − 9.6)`
   - `Beat "X" (38–45) comes after the CTA — CTA must be the last beat`
   - `Subs 1 and 2 overlap: #1 ends 2.0 s, #2 starts 1.8 s`
   Walk the whole rules table — beats, hook end, CTA start, body-beat count, subs (overlap, gaps,
   speed, lines), holds, letterbox — so nothing is reported only implicitly through the fix.
3. **Give the corrected JSON**, then one line per change tying it back to the problem it fixes.
4. **Run the checker on the corrected JSON and quote the output verbatim.** If you cannot run it, give
   the exact command (`node scripts/check_timing.js storyboard.json`), say plainly that you have not run
   it, and say what a pass looks like (no `-` error lines). Never write "passes" without real output.

## Retiming subtitles
When a line is too fast, first shorten the words (the `wsm-thai-ad-copy` skill), then stretch into the
gap, then split into two cards. Never overlap cards or push a body line into the CTA beat.

## Letterbox formula
`bar(t) = min(pr(t, 3, 3.8), 1 − pr(t, ctaStart − 0.8, ctaStart))`, where `pr(t,a,b)` clamps
`(t−a)/(b−a)` to 0..1. HUD tops ride under it: `190 + 96·bar`.
