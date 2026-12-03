#!/usr/bin/env python3
"""Keep the WSM CTA-button recipe and the gold-glow token consistent everywhere they are written down:
SKILL.md's recipe block, `.wsm-cta-btn` and `--glow-gold` in colors_and_type.css, tokens.json, and the
CtaCard button in wsm-react-overlays/assets/overlays.tsx. Also runs check_css.py on the recipe.
usage: python3 tests/check_design_recipe.py [root=repo]      exit 0 = consistent, 1 = drift (one line per problem)"""
import json, re, subprocess, sys, pathlib
R = pathlib.Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parent.parent
DS = R / 'wsm-design-system'
skill = (DS / 'SKILL.md').read_text(encoding='utf-8')
css = (DS / 'assets' / 'colors_and_type.css').read_text(encoding='utf-8')
tokens = json.loads((DS / 'assets' / 'tokens.json').read_text(encoding='utf-8'))
tsx = (R / 'wsm-react-overlays' / 'assets' / 'overlays.tsx').read_text(encoding='utf-8')
errs = []

def decls(block):
    block = re.sub(r'/\*.*?\*/', '', block, flags=re.S)
    return {k.strip(): re.sub(r'\s+', ' ', v.strip()) for k, v in (d.split(':', 1) for d in block.split(';') if ':' in d)}
def tok(group, name):
    items = tokens[group]['tokens'] if 'tokens' in tokens[group] else []
    return next((t['value'] for t in items if t['name'] == name), None)
def cssvar(name):
    m = re.search(rf'--{re.escape(name)}:\s*([^;]+);', css); return m and m.group(1).strip()

m = re.search(r'## CTA button recipe.*?```css\n(.*?)```', skill, re.S)
recipe_src = m.group(1) if m else ''
if not m: errs.append('SKILL.md has no "## CTA button recipe" css block')
rm = re.search(r'\.wsm-cta-btn\s*\{([^}]*)\}', recipe_src); cm = re.search(r'\.wsm-cta-btn\s*\{([^}]*)\}', css)
if not rm: errs.append('SKILL.md recipe block does not define .wsm-cta-btn')
if not cm: errs.append('colors_and_type.css does not define .wsm-cta-btn')
if rm and cm and decls(rm.group(1)) != decls(cm.group(1)):
    a, b = decls(rm.group(1)), decls(cm.group(1))
    for k in sorted(set(a) | set(b)):
        if a.get(k) != b.get(k): errs.append(f".wsm-cta-btn {k}: SKILL.md '{a.get(k)}' != colors_and_type.css '{b.get(k)}'")
if rm:
    d = decls(rm.group(1))
    if d.get('box-shadow') not in ('none', 'var(--glow-gold)'): errs.append(f"recipe box-shadow '{d.get('box-shadow')}' is not none / var(--glow-gold)")

for name, group in (('gold', 'color'), ('ink-on-gold', 'color'), ('r-pill', 'radius'), ('glow-gold', 'shadow')):
    a, b = cssvar(name), tok(group, name)
    if a is None: errs.append(f'colors_and_type.css has no --{name}')
    elif b is None: errs.append(f'tokens.json has no {group} token {name}')
    elif a.lower() != b.lower(): errs.append(f"--{name}: colors_and_type.css '{a}' != tokens.json '{b}'")
if (cssvar('t-btn') or '') != '42px': errs.append(f"--t-btn is '{cssvar('t-btn')}', expected 42px")
if not re.search(r'#e3b448', cssvar('glow-gold') or '', re.I): errs.append('--glow-gold is not a gold glow')

btn = next((l for l in tsx.splitlines() if 'color.onGold' in l and 'type.btn' in l), '')
if not btn: errs.append('overlays.tsx: CtaCard button line not found')
else:
    for want, label in ((r"padding: '22px 40px'", 'padding 22px 40px'), (r'borderRadius: 60', 'radius 60'),
                        (r'background: color\.gold', 'gold background'), (r'fontWeight: 700', 'weight 700')):
        if not re.search(want, btn): errs.append(f'overlays.tsx CtaCard button: expected {label}')
    if 'boxShadow' in btn and 'glow' not in btn: errs.append('overlays.tsx CtaCard button has a non-glow boxShadow')

out = subprocess.run([sys.executable, str(DS / 'scripts' / 'check_css.py'), '-'], input=recipe_src,
                     capture_output=True, text=True).stdout
if not re.search(r'^PASS .* 0 failure\(s\), 0 warning\(s\)', out, re.M): errs.append('check_css.py on the recipe: ' + out.strip().replace('\n', ' | '))

for e in errs: print('FAIL', e)
print(f'{len(errs)} problem(s)'); sys.exit(1 if errs else 0)
