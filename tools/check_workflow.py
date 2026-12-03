#!/usr/bin/env python3
"""Lightweight local lint for GitHub Actions workflows, so a bad trigger or step is caught before pushing.
usage: python3 tools/check_workflow.py [workflow.yml ...]    (default: .github/workflows/*.yml)
Checks: valid YAML; `on` has only known events and includes pull_request; every job has runs-on and a
non-empty steps list; each step has exactly one of `uses`/`run`; `uses` is owner/repo@ref (or ./ or
docker://); `with` only on `uses` steps; step keys are known; `run` blocks pass `bash -n`; repo files a
`run` block calls (bash/python3/node <path>) exist; needs: points at real jobs. Needs PyYAML."""
import sys, re, glob, pathlib, subprocess
import yaml

EVENTS = {'branch_protection_rule','check_run','check_suite','create','delete','deployment','deployment_status',
  'discussion','discussion_comment','fork','gollum','issue_comment','issues','label','merge_group','milestone',
  'page_build','public','pull_request','pull_request_review','pull_request_review_comment','pull_request_target',
  'push','registry_package','release','repository_dispatch','schedule','status','watch','workflow_call',
  'workflow_dispatch','workflow_run'}
JOB_KEYS = {'name','runs-on','needs','if','steps','env','defaults','timeout-minutes','strategy','continue-on-error',
  'container','services','permissions','concurrency','outputs','environment','uses','with','secrets'}
STEP_KEYS = {'id','name','if','uses','run','with','env','shell','working-directory','continue-on-error','timeout-minutes'}
root = pathlib.Path(__file__).resolve().parent.parent

def check(path):
    E = []; p = pathlib.Path(path)
    try: wf = yaml.safe_load(p.read_text())
    except yaml.YAMLError as e: return [f"not valid YAML: {e}"]
    if not isinstance(wf, dict): return ["top level is not a mapping"]
    on = wf.get('on', wf.get(True))            # YAML 1.1 reads a bare `on:` key as boolean True
    if on is None: E.append("no `on:` triggers")
    else:
        ev = [on] if isinstance(on, str) else list(on) if isinstance(on, (list, dict)) else []
        for e in ev:
            if e not in EVENTS: E.append(f"unknown trigger event '{e}'")
        if 'pull_request' not in ev: E.append("workflow does not run on pull_request")
        if isinstance(on, dict):
            for e, cfg in on.items():
                if cfg is not None and not isinstance(cfg, (dict, list)): E.append(f"trigger '{e}' config must be a mapping")
    jobs = wf.get('jobs')
    if not isinstance(jobs, dict) or not jobs: return E + ["no jobs"]
    for jid, job in jobs.items():
        J = f"job '{jid}'"
        if not isinstance(job, dict): E.append(f"{J} is not a mapping"); continue
        for k in job:
            if k not in JOB_KEYS: E.append(f"{J}: unknown key '{k}'")
        if 'uses' in job: continue             # reusable workflow call
        if 'runs-on' not in job: E.append(f"{J}: missing runs-on")
        needs = job.get('needs', [])
        for nd in ([needs] if isinstance(needs, str) else needs):
            if nd not in jobs: E.append(f"{J}: needs unknown job '{nd}'")
        steps = job.get('steps')
        if not isinstance(steps, list) or not steps: E.append(f"{J}: missing or empty steps"); continue
        for i, s in enumerate(steps, 1):
            S = f"{J} step {i}" + (f" ({s.get('name')})" if isinstance(s, dict) and s.get('name') else '')
            if not isinstance(s, dict): E.append(f"{S}: not a mapping"); continue
            for k in s:
                if k not in STEP_KEYS: E.append(f"{S}: unknown key '{k}'")
            has_u, has_r = 'uses' in s, 'run' in s
            if has_u == has_r: E.append(f"{S}: needs exactly one of `uses` or `run`"); continue
            if has_u:
                u = str(s['uses'])
                if not (u.startswith(('./', 'docker://')) or re.fullmatch(r'[\w.-]+/[\w./-]+@[\w.\-/]+', u)):
                    E.append(f"{S}: `uses: {u}` should be owner/repo@ref")
            else:
                if 'with' in s: E.append(f"{S}: `with` only applies to `uses` steps")
                r = s['run']
                if not isinstance(r, str) or not r.strip(): E.append(f"{S}: empty run"); continue
                chk = subprocess.run(['bash', '-n'], input=r, capture_output=True, text=True)
                if chk.returncode: E.append(f"{S}: shell syntax error: {chk.stderr.strip()}")
                for f in re.findall(r'(?:^|[\s;&|])(?:bash|sh|python3?|node)\s+((?:tools|tests|[\w-]+/scripts)/[^\s;&|]+)', r):
                    if not (root / f).exists(): E.append(f"{S}: runs {f}, which does not exist")
    return E

files = sys.argv[1:] or sorted(glob.glob(str(root / '.github/workflows/*.y*ml')))
if not files: print("FAIL no workflow files found"); sys.exit(1)
bad = 0
for f in files:
    E = check(f); bad += len(E)
    rel = pathlib.Path(f).resolve(); rel = rel.relative_to(root) if rel.is_relative_to(root) else f
    for e in E: print(f"FAIL {rel}: {e}")
    if not E: print(f"ok   {rel}")
sys.exit(1 if bad else 0)
