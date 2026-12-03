#!/usr/bin/env python3
"""Compare two dist/ folders by zip contents (names + CRCs), ignoring timestamps.
usage: python3 tools/check_dist.py <old_dist> <new_dist>   → exit 1 if any skill zip's contents differ."""
import sys, zipfile, pathlib
def content(p): return {i.filename: i.CRC for i in zipfile.ZipFile(p).infolist() if not i.is_dir()}
old, new = map(pathlib.Path, sys.argv[1:3]); bad = 0
for z in sorted({p.name for p in old.glob('*.zip')} | {p.name for p in new.glob('*.zip')}):
    a, b = old / z, new / z
    if not a.exists() or not b.exists(): print(f"STALE {z}: {'missing from commit' if not a.exists() else 'no longer built'}"); bad += 1; continue
    ca, cb = content(a), content(b)
    if ca != cb:
        diff = sorted(k for k in ca.keys() | cb.keys() if ca.get(k) != cb.get(k))
        print(f"STALE {z}: {len(diff)} file(s) differ, e.g. {', '.join(diff[:3])}"); bad += 1
print("dist/ is up to date" if not bad else "\nRun `bash tools/build.sh` and commit dist/."); sys.exit(1 if bad else 0)
