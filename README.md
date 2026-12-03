# WSM Skills — 10 Claude skills for land-sale map videos

Ten separate Claude skills for making 9:16 (1080×1920, 30 fps) videos that sell land with 3D maps, Thai copy and honest data labels.

**Install:** download a zip from [`dist/`](dist/) and upload it as a skill, one zip at a time. Each zip holds one folder with one `SKILL.md`.

| Skill | What it does |
|---|---|
| `wsm-design-system` | Colours, fonts, layout anchors, sample frames; routes to the other skills |
| `wsm-thai-ad-copy` | Thai hooks, subtitles and CTA cards, with real examples |
| `wsm-storyboard-timing` | Beat tables and subtitle timing; `check_timing.js` |
| `wsm-data-honesty` | 5 data-source badges; unknown values show "—", never a guess |
| `wsm-geo-map-camera` | Map camera moves; `geo.js` for side lengths and ไร่-งาน-วา |
| `geo-ad-cut-builder` | Building cuts for the HTML map engine |
| `remotion-builder` | Remotion starter template |
| `wsm-react-overlays` | React overlay components (`bundle.js` / `.css`) |
| `wsm-render-qc` | Render, encode to MP4, and `qc_video.sh` file checks |
| `wsm-audio-mix` | Procedural music bed and `mix_vo.sh` voice-over ducking + loudness |

Each skill (except `geo-ad-cut-builder`, which keeps its original `evals.json`) has test cases in `evals/`.

**Requirements:** rendering map cuts needs your own Mapbox token (read from an environment variable — no token is included here) and internet access. Scripts use Node, Python 3 (numpy, scipy) and ffmpeg.

**Editing:** some scripts are shared between skills. Edit the copy in the skill that owns it (listed in `tools/build.sh`), then run `bash tools/build.sh` — it fails if a shared copy has drifted and rebuilds every zip in `dist/`.

**Tests:** `bash tools/pre-push.sh` runs the quick checks before you push: `tools/check_workflow.py` (lints `.github/workflows/` for bad triggers, steps and missing scripts) and `tools/validate.sh` (script syntax, SKILL.md frontmatter, eval JSON). `bash tests/run.sh` runs the regression tests: encode, QC, timing and VO mixing on the small synthetic media in `tests/fixtures/`, a check that those fixtures still match a fresh rebuild (`tests/check_fixtures.py`), and failure cases for the validators themselves. GitHub Actions runs all of it on every pull request, together with `tools/build.sh` and a check that `dist/` matches the source.

`promo/` holds a 3-minute Thai voice-over script for announcing the free skills.
