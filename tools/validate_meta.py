#!/usr/bin/env python3
"""Check SKILL.md frontmatter and eval JSON under a repo root, with one clear error line per problem.
usage: python3 tools/validate_meta.py [root=.]      exit 0 = ok, 1 = problems found
Frontmatter rules: file starts with '---', has a closing '---', parses as a YAML mapping, has a
non-empty string `name` equal to the folder name (lowercase letters, digits, hyphens) and a
non-empty string `description`."""
import sys, json, re, pathlib
try:
    import yaml
except ImportError:
    yaml = None
root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '.').resolve()
errs = []; n = 0
def err(p, msg): errs.append(f"FAIL {p.relative_to(root)}: {msg}")

def parse_frontmatter(text):
    lines = text.splitlines()
    if not lines or lines[0].strip() != '---': return None, "does not start with a '---' frontmatter line"
    try: end = next(i for i in range(1, len(lines)) if lines[i].strip() == '---')
    except StopIteration: return None, "frontmatter has no closing '---' line"
    block = '\n'.join(lines[1:end])
    if yaml:
        try: data = yaml.safe_load(block)
        except yaml.YAMLError as e:
            m = getattr(e, 'problem_mark', None)
            return None, f"frontmatter is not valid YAML (line {m.line + 2 if m else '?'}: {getattr(e, 'problem', e)})"
    else:  # minimal fallback: top-level `key: value` lines
        data = {}
        for ln in lines[1:end]:
            mm = re.match(r'^([A-Za-z_][\w-]*):\s*(.*)$', ln)
            if mm: data[mm.group(1)] = mm.group(2).strip()
    if not isinstance(data, dict): return None, "frontmatter is not a key: value mapping"
    return data, None

for f in sorted(root.glob('*/SKILL.md')):
    n += 1; folder = f.parent.name
    data, problem = parse_frontmatter(f.read_text(encoding='utf-8', errors='replace'))
    if problem: err(f, problem); continue
    name, desc = data.get('name'), data.get('description')
    if not isinstance(name, str) or not name.strip(): err(f, "frontmatter is missing `name`")
    elif name != folder: err(f, f"frontmatter name '{name}' does not match folder '{folder}'")
    elif not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*', name): err(f, f"name '{name}' must be lowercase letters, digits and hyphens")
    if not isinstance(desc, str) or not desc.strip(): err(f, "frontmatter is missing `description`")

for f in sorted(root.glob('*/evals/**/*.json')):
    n += 1
    try: json.loads(f.read_text(encoding='utf-8'))
    except UnicodeDecodeError as e: err(f, f"not UTF-8 ({e.reason})")
    except json.JSONDecodeError as e: err(f, f"invalid JSON at line {e.lineno}, column {e.colno}: {e.msg}")

if errs: print('\n'.join(errs))
print(f"{n} skill/eval files checked, {len(errs)} problem(s)")
sys.exit(1 if errs else 0)
