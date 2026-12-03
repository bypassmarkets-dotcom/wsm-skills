#!/usr/bin/env python3
"""Check WSM hook titles (the 136 px serif lines at 0–3 s) for length, line count, emphasis and emoji.

usage: python3 scripts/check_hooks.py FILE|-        check hooks from a file or stdin
       python3 scripts/check_hooks.py --count TEXT  print the base-glyph count of one line

Input, any of:
  - JSON: a list of hooks, each a list of 1–2 line strings  [["แปลงนี้", "**หน้าตา**แบบไหน?"], ...]
  - lines like   HOOK: ['แปลงนี้', '**หน้าตา**แบบไหน?']   (one hook per line, the copy output format)
  - plain text: one hook line per line, hooks separated by a blank line
Leading numbering ("1.", "2)", "- ", "•") is ignored in plain text.

Length is counted in base glyphs: Thai vowel/tone marks above or below a consonant, spaces, the **
markers and narrow punctuation (? ! - . , …) take no width and are not counted. Measured with Noto
Serif Thai 800 at 136 px, every shipped line of up to 10 base glyphs fits the 936 px
column (72 px gutters) and every line of 11 or more overflows it. ≤ 9 is the comfortable target, 10 is tight.

Exit 0 = no FAIL (warnings allowed), 1 = at least one FAIL, 2 = usage / unreadable input."""
import sys, re, json, ast

TARGET, MAX = 9, 10
MARKS = '\u0E31\u0E34-\u0E3A\u0E47-\u0E4E'           # Thai above/below vowels and tone marks
NARROW = r'\s?!\-.,…:;\'"“”‘’()'
EMOJI = re.compile('[\U0001F000-\U0001FAFF\u2600-\u27BF\uFE0F\u200D]')

def glyphs(line):
    return len(re.sub(f'[{MARKS}{NARROW}]', '', line.replace('**', '')))

def parse(text):
    t = text.strip()
    if t.startswith('['):
        data = json.loads(t)
        return [[l for l in h] if isinstance(h, list) else [h] for h in data]
    hooks = []
    tagged = re.findall(r'^\s*(?:\d+[.)]\s*)?HOOK\s*:\s*(\[.*\])\s*$', text, re.M)
    if tagged:
        return [list(ast.literal_eval(h)) for h in tagged]
    block = []
    for raw in text.splitlines():
        line = re.sub(r'^\s*(?:\d+[.)]|[-•*](?!\*))\s*', '', raw).strip()
        if not line:
            if block: hooks.append(block); block = []
            continue
        block.append(line)
    if block: hooks.append(block)
    return hooks

def check(hook):
    E, W = [], []
    if not 1 <= len(hook) <= 2:
        E.append(f'{len(hook)} lines — a hook is 1–2 lines')
    for i, line in enumerate(hook, 1):
        n = glyphs(line)
        if n > MAX:
            E.append(f"line {i} '{line}' is {n} glyphs > {MAX} — overflows the 936 px column; shorten it")
        elif n > TARGET:
            W.append(f"line {i} '{line}' is {n} glyphs — tight (target ≤ {TARGET})")
        if EMOJI.search(line): E.append(f"line {i} '{line}' contains emoji")
    joined = ' '.join(hook)
    if joined.count('**') % 2: E.append('unbalanced ** markers')
    else:
        k = joined.count('**') // 2
        if k != 1: E.append(f'{k} **emphasis** spans — use exactly one, on the spatial keyword')
    if not joined.rstrip().endswith('?'): W.append('does not end with "?" (hooks are usually a question)')
    return E, W

def main(argv):
    if len(argv) == 3 and argv[1] == '--count':
        print(glyphs(argv[2])); return 0
    if len(argv) != 2:
        print(__doc__.strip().split('\n\n')[1]); return 2
    try:
        text = sys.stdin.read() if argv[1] == '-' else open(argv[1], encoding='utf-8').read()
        hooks = parse(text)
    except (OSError, ValueError, SyntaxError) as e:
        print(f'FAIL cannot read hooks: {e}'); return 2
    if not hooks:
        print('FAIL no hooks found in input'); return 2
    failed = 0
    for h, hook in enumerate(hooks, 1):
        E, W = check(hook)
        failed += bool(E)
        counts = ' / '.join(str(glyphs(l)) for l in hook)
        print(f"{'FAIL' if E else 'PASS'} hook {h}: {' | '.join(hook)}  [{counts} glyphs]")
        for e in E: print(f'  - {e}')
        for w in W: print(f'  ~ {w}')
    print(f'{len(hooks)} hook(s), {failed} failing')
    return 1 if failed else 0

if __name__ == '__main__':
    sys.exit(main(sys.argv))
