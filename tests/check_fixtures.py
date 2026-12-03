#!/usr/bin/env python3
"""Rebuild the synthetic media fixtures in a temp dir and check they match the committed ones.
usage: python3 tests/check_fixtures.py          exit 0 = match, 1 = drift (rerun make_fixtures.sh and commit)

Byte-identical files pass outright. ffmpeg builds differ slightly between versions (x264/AAC/JPEG
encoders), so other files pass when they are equivalent where it matters:
  .jpg  same size, mean abs pixel difference ≤ 3 (of 255)
  .wav  same format/length, max sample difference ≤ 1% of full scale
  .mp4  same codec/size/fps/pix_fmt/duration, loudness and true peak within 0.3 dB, and the same
        PASS/FAIL verdict from qc_video.sh for every check (the property the tests rely on)."""
import sys, os, subprocess, tempfile, pathlib, filecmp, re, json
import numpy as np
ROOT = pathlib.Path(__file__).resolve().parent.parent
FX = ROOT / 'tests/fixtures'; MEDIA = ('frames', 'audio', 'qc')
def sh(*a): return subprocess.run(a, capture_output=True, text=True)
def files(base): return sorted(str(p.relative_to(base)) for d in MEDIA for p in (base / d).rglob('*') if p.is_file())

def probe(p):
    r = sh('ffprobe', '-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,r_frame_rate,pix_fmt,sample_rate,channels:format=duration', '-of', 'json', str(p))
    return json.loads(r.stdout)
def pixels(p):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(p), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True)
    return np.frombuffer(r.stdout, np.uint8).astype(int)
def samples(p):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(p), '-f', 's16le', '-'], capture_output=True)
    return np.frombuffer(r.stdout, np.int16).astype(int)
def qc(p):
    r = sh('bash', str(ROOT / 'wsm-render-qc/scripts/qc_video.sh'), str(p), '4', tempfile.mkdtemp())
    lines = [l for l in r.stdout.splitlines() if l.startswith(('PASS', 'FAIL'))]
    verdict = [(l.split()[0], re.sub(r'\s*\([^()]*\)$', '', l)) for l in lines]
    num = lambda pat: float(re.search(pat, r.stdout).group(1))
    return verdict, num(r'I=(-?[\d.]+)'), num(r'tolerance \((-?[\d.]+)\)')

def compare(a, b, rel):
    if filecmp.cmp(a, b, shallow=False): return None
    ext = a.suffix
    if ext == '.jpg':
        pa, pb = pixels(a), pixels(b)
        if probe(a)['streams'][0]['width'] != probe(b)['streams'][0]['width'] or pa.size != pb.size: return "image size differs"
        d = np.abs(pa - pb).mean(); return None if d <= 3 else f"pixels differ (mean abs {d:.1f} > 3)"
    if ext == '.wav':
        if probe(a)['streams'] != probe(b)['streams']: return "audio format differs"
        sa, sb = samples(a), samples(b)
        if abs(sa.size - sb.size) > 0: return f"length differs ({sa.size} vs {sb.size} samples)"
        d = np.abs(sa - sb).max() / 32768; return None if d <= 0.01 else f"samples differ (max {d:.1%} of full scale)"
    if ext == '.mp4':
        ka = [{k: v for k, v in s.items()} for s in probe(a)['streams']]; kb = [{k: v for k, v in s.items()} for s in probe(b)['streams']]
        if ka != kb: return f"stream properties differ: {ka} vs {kb}"
        va, ia, ta = qc(a); vb, ib, tb = qc(b)
        if va != vb: return f"qc_video.sh verdict differs: {[x for x in va if x not in vb]} vs {[x for x in vb if x not in va]}"
        if abs(ia - ib) > 0.3: return f"loudness differs ({ia} vs {ib} LUFS)"
        if abs(ta - tb) > 0.3: return f"true peak differs ({ta} vs {tb} dBTP)"
        return None
    return "bytes differ"

with tempfile.TemporaryDirectory() as t:
    t = pathlib.Path(t)
    r = sh('bash', str(FX / 'make_fixtures.sh'), str(t))
    if r.returncode: print("FAIL make_fixtures.sh failed:\n" + r.stdout + r.stderr); sys.exit(1)
    fa, fb = files(FX), files(t); bad = 0; same = 0; equiv = 0
    for f in sorted(set(fa) ^ set(fb)):
        print(f"FAIL {f}: {'committed but no longer generated' if f in fa else 'generated but not committed'}"); bad += 1
    for f in sorted(set(fa) & set(fb)):
        why = compare(FX / f, t / f, f)
        if why: print(f"FAIL {f}: {why}"); bad += 1
        elif filecmp.cmp(FX / f, t / f, shallow=False): same += 1
        else: equiv += 1
    print(f"{len(fb)} fixtures rebuilt: {same} byte-identical, {equiv} equivalent, {bad} problem(s)")
    if bad: print("Rerun `bash tests/fixtures/make_fixtures.sh` and commit tests/fixtures/ if the change is intended.")
    sys.exit(1 if bad else 0)
