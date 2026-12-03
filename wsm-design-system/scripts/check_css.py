#!/usr/bin/env python3
"""Lint CSS written in the WSM style: no dark drop shadows, and CTA buttons that follow the recipe.

usage: python3 scripts/check_css.py FILE.css|-  [--tokens path/to/colors_and_type.css]

Checks
  shadows   every box-shadow / filter: drop-shadow() layer must be a gold or paddy glow (e.g.
            var(--glow-gold)) or `none`. Black, grey or any dark colour is a drop shadow — even a soft
            blurred `0 0 18px rgba(0,0,0,.45)` — and fails. The one exception is the pin halo: a
            zero-blur dark spread ring next to a gold glow (`0 0 0 7px rgba(5,6,7,.55), 0 0 30px gold`).
            text-shadow is not checked (dark text protection over imagery is allowed).
  buttons   a rule is a CTA button when its selector names a button (btn / button / cta-*-btn) or its
            background is gold. It must use the recipe from SKILL.md / `.wsm-cta-btn`:
            background var(--gold), color var(--ink-on-gold), border-radius var(--r-pill),
            font 700 var(--t-btn) var(--sans), and box-shadow either none or exactly var(--glow-gold).
            Raw values equal to the token (#e3b448, 60px, 42px…) are warnings ("use the token");
            wrong values and any other button shadow are failures.

Custom properties are resolved from the file's own declarations, on top of the skill's
assets/colors_and_type.css (or --tokens). Exit 0 = no FAIL, 1 = FAIL found, 2 = usage / unreadable."""
import sys, re, pathlib

HERE = pathlib.Path(__file__).resolve().parent
DEFAULT_TOKENS = HERE.parent / 'assets' / 'colors_and_type.css'
NAMED = {'black': (0, 0, 0), 'white': (255, 255, 255), 'gray': (128, 128, 128), 'grey': (128, 128, 128),
         'dimgray': (105, 105, 105), 'darkgray': (169, 169, 169), 'silver': (192, 192, 192),
         'gold': (255, 215, 0), 'transparent': None}
GLOWS = {'gold': (227, 180, 72), 'gold-2': (246, 210, 126), 'paddy': (127, 176, 105)}

def strip_comments(css): return re.sub(r'/\*.*?\*/', lambda m: re.sub(r'[^\n]', ' ', m.group(0)), css, flags=re.S)

def rules(css):
    """yield (line, selector, [(prop, value)]) for flat and one-level nested (@media) rules"""
    css = strip_comments(css)
    for m in re.finditer(r'([^{}]+)\{([^{}]*)\}', css):
        sel = m.group(1).strip()
        nested = bool(re.match(r'@', sel)) or css[:m.start()].count('{') > css[:m.start()].count('}')
        sel = re.sub(r'^@[^{]*\{\s*', '', sel).strip()
        line = css.count('\n', 0, m.start(1) + len(m.group(1)) - len(m.group(1).lstrip())) + 1
        decls = []
        for d in m.group(2).split(';'):
            if ':' in d:
                k, v = d.split(':', 1); decls.append((k.strip().lower(), v.strip()))
        yield line, sel, decls, nested

def custom_props(css):
    return {k: v for _, _, ds, _ in rules(css) for k, v in ds if k.startswith('--')}

def resolve(v, props, depth=0):
    if depth > 10: return v
    return re.sub(r'var\(\s*(--[\w-]+)\s*(?:,\s*([^)]*))?\)',
                  lambda m: resolve(props.get(m.group(1), m.group(2) or m.group(0)), props, depth + 1), v)

def split_top(v, sep=','):
    out, depth, cur = [], 0, ''
    for ch in v:
        depth += ch == '('; depth -= ch == ')'
        if ch == sep and depth == 0: out.append(cur); cur = ''
        else: cur += ch
    out.append(cur); return [s.strip() for s in out if s.strip()]

def colour(layer):
    m = re.search(r'#([0-9a-fA-F]{3,8})\b', layer)
    if m:
        h = m.group(1)
        if len(h) in (3, 4): h = ''.join(c * 2 for c in h[:3])
        return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)), m.group(0)
    m = re.search(r'rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)', layer)
    if m: return tuple(round(float(x)) for x in m.groups()), m.group(0) + ')'
    m = re.search(r'hsla?\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%', layer)
    if m:
        import colorsys
        h, s, l = float(m.group(1)) / 360, float(m.group(2)) / 100, float(m.group(3)) / 100
        return tuple(round(c * 255) for c in colorsys.hls_to_rgb(h, l, s)), m.group(0) + ')'
    for w in re.findall(r'[a-zA-Z]+', layer):
        if w.lower() in NAMED: return NAMED[w.lower()], w
    return False, None

def is_glow(rgb): return rgb is not None and any(max(abs(a - b) for a, b in zip(rgb, g)) <= 12 for g in GLOWS.values())
def is_dark_or_grey(rgb):
    if rgb is None: return False
    lum = (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255
    return lum < 0.45 or max(rgb) - min(rgb) < 24

def lengths(layer):
    return [float(x) for x in re.findall(r'(-?[\d.]+)(?:px)?(?=\s|$)', re.sub(r'(#[0-9a-fA-F]+|\w+\([^)]*\))', ' ', layer))]

def check_shadow(value, props):
    """returns list of failure messages for a box-shadow value"""
    v = resolve(value, props)
    if v.strip().lower() in ('none', 'initial', 'unset', 'inherit'): return []
    layers = split_top(v); errs = []
    has_glow = any(is_glow(colour(l)[0]) for l in layers)
    for l in layers:
        rgb, txt = colour(l)
        n = lengths(l); blur = n[2] if len(n) > 2 else 0; spread = n[3] if len(n) > 3 else 0
        if rgb is False:
            errs.append(f"shadow layer '{l}' has no colour (defaults to the text colour) — use var(--glow-gold)")
        elif is_glow(rgb): continue
        elif is_dark_or_grey(rgb) and blur == 0 and spread > 0 and has_glow:
            continue                                  # pin halo ring
        elif is_dark_or_grey(rgb):
            errs.append(f"dark drop shadow '{l}' ({txt}) — WSM uses glow, not shadow; use var(--glow-gold) or none")
        else:
            errs.append(f"shadow colour {txt} in '{l}' is not gold/paddy — only same-colour glows are allowed")
    return errs

def is_button(sel, decl):
    if re.search(r'btn|button|cta-?\w*-btn', sel, re.I): return True
    bg = decl.get('background') or decl.get('background-color') or ''
    return 'var(--gold)' in bg.replace(' ', '') or '#e3b448' in bg.lower()

def check_button(decl, props, partial=False):
    """partial: a state/override rule (:hover, :focus, inside @media) — only check what it declares"""
    E, W = [], []
    def want(prop_names, token, raw, label):
        val = next((decl[p] for p in prop_names if p in decl), None)
        if val is None:
            if not partial: E.append(f"missing {label} ({token})")
            return
        if token in val.replace(' ', ''): return
        if raw(resolve(val, props)): W.append(f"{label} '{val}' — use the token {token}")
        else: E.append(f"{label} '{val}' — must be {token}")
    want(('background', 'background-color'), 'var(--gold)', lambda v: '#e3b448' in v.lower() or re.search(r'227\D+180\D+72', v), 'background')
    want(('color',), 'var(--ink-on-gold)', lambda v: '#16150f' in v.lower(), 'text colour')
    want(('border-radius',), 'var(--r-pill)', lambda v: v.strip() == '60px', 'border-radius')
    if partial and not any(k in decl for k in ('font', 'font-weight', 'font-family', 'font-size')):
        font_checked = False
    else: font_checked = True
    font = resolve(decl.get('font', ''), props)
    weight = decl.get('font-weight') or (re.search(r'\b([1-9]00|bold)\b', font) or [None, None])[1]
    family = resolve(decl.get('font-family', ''), props) + ' ' + font
    size = decl.get('font-size', '') + ' ' + decl.get('font', '')
    if partial:   # only judge the font parts this rule sets
        if ('font-weight' in decl or 'font' in decl) and str(weight) not in ('700', 'bold', 'None'): E.append(f"font weight {weight} — must be 700")
        if 'font-family' in decl and 'IBM Plex Sans Thai' not in family: E.append("font family is not var(--sans) (IBM Plex Sans Thai)")
        font_checked = 'font-size' in decl
    else:
        if str(weight) not in ('700', 'bold'): E.append(f"font weight {weight or 'missing'} — must be 700")
        if 'IBM Plex Sans Thai' not in family: E.append("font family is not var(--sans) (IBM Plex Sans Thai)")
    if font_checked and 'var(--t-btn)' not in size.replace(' ', ''):
        (W if re.search(r'\b42px\b', size) else E).append(f"font size '{size.strip() or 'missing'}' — use var(--t-btn) (42px)")
    if 'padding' in decl and re.sub(r'\s+', ' ', decl['padding']) != '22px 40px':
        W.append(f"padding '{decl['padding']}' — recipe is 22px 40px")
    sh = decl.get('box-shadow')
    if sh and sh.strip().lower() != 'none' and sh.replace(' ', '') != 'var(--glow-gold)':
        bad = check_shadow(sh, props)
        E.append(bad[0] if bad else f"button box-shadow '{sh}' — use exactly var(--glow-gold) or none")
    return E, W

def main(argv):
    args = argv[1:]; tokens = DEFAULT_TOKENS
    if '--tokens' in args:
        i = args.index('--tokens'); tokens = pathlib.Path(args[i + 1]); del args[i:i + 2]
    if len(args) != 1:
        print(__doc__.strip().split('\n\n')[1]); return 2
    try:
        css = sys.stdin.read() if args[0] == '-' else open(args[0], encoding='utf-8').read()
        base = open(tokens, encoding='utf-8').read() if tokens.exists() else ''
    except OSError as e:
        print(f'FAIL cannot read: {e}'); return 2
    props = {**custom_props(base), **custom_props(css)}
    name = '<stdin>' if args[0] == '-' else args[0]
    fails = warns = n = 0
    for line, sel, decls, nested in rules(css):
        n += 1; d = dict(decls); where = f"{name}:{line} {sel}"
        for k, v in decls:
            if k == 'box-shadow' or (k.startswith('--') and 'shadow' in k):
                for e in check_shadow(v, props): print(f"FAIL {where}: {k}: {e}"); fails += 1
            if k in ('filter', 'backdrop-filter'):
                for ds in re.findall(r'drop-shadow\(((?:[^()]|\([^()]*\))*)\)', v):
                    for e in check_shadow(ds, props): print(f"FAIL {where}: {k}: {e}"); fails += 1
        if is_button(sel, d):
            E, W = check_button(d, props, partial=nested or ':' in sel)
            for e in E: print(f"FAIL {where}: CTA button: {e}"); fails += 1
            for w in W: print(f"WARN {where}: CTA button: {w}"); warns += 1
    print(f"{'PASS' if not fails else 'FAIL'} {n} rule(s) checked, {fails} failure(s), {warns} warning(s)")
    return 1 if fails else 0

if __name__ == '__main__':
    sys.exit(main(sys.argv))
