"""Run every test script and print one PASS / FAIL table (build 123, ChatGPT review: "one command for the whole suite").

    python3 test/run_all.py              # everything, two at a time
    python3 test/run_all.py heli civ     # only scripts whose names contain one of these words
    python3 test/run_all.py -j 1         # one at a time (slower, steadier timings)
    python3 test/run_all.py --fast       # the quick gate only (about 4 minutes): what CI runs on every push

Run it from anywhere: it changes to the repo root first, because the scripts open out/fulda-gap-86.html by a
relative path. Build first (./build.sh). A script FAILS if it exits non-zero, times out, prints FAIL, or reports
page errors (an 'ERRS [...]' line that is not empty). Scripts that only take screenshots and long soaks are
skipped; scripts that need arguments get the defaults below.
"""
import os, re, subprocess, sys, time
import json
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP = {
    # screenshots only, nothing to check
    'art', 'badges', 'branch', 'fx', 'play', 'raw', 'terr', 'tips',
    # tools, wrappers and long soaks: run these by hand
    'run_all', 'fgpaths', 'balance_table', 'covwrap', 'jack', 'soak', 'soak2', 'soak3', 'soak4', 'invsoak', 'coverage', 'cuts', 'sim',
}
# The fast gate (13 Dec): unit checks, golden replays, the smoke test with real rendering, plus quick existing
# scripts that cover mission 1, the quality settings, touch input and the offline package. Keep it under ~5 minutes
# so it is never worth skipping; everything else runs in the full suite before an itch.io release.
FAST = ['unit', 'replay', 'smoke', 'opalpha', 'quality', 'touch', 'pwa']
ARGS = {'regress': ['1,10,25'], 'specfreq': ['10'], 'waves': ['1,10,25']}
TIMEOUT = 420
LONG = {'bridges': 900}   # scripts that legitimately need longer (bridges plays two whole river missions)
# How long each script took last time (written after every full run). The slowest start first, so the run doesn't
# end with one long script going while the other workers sit idle.
TIMES = os.path.join(ROOT, 'test', 'timings.json')


def run(name):
    t0 = time.time()
    try:
        p = subprocess.run([sys.executable, f'test/{name}.py'] + ARGS.get(name, []), cwd=ROOT, capture_output=True, text=True, timeout=LONG.get(name, TIMEOUT))
        out = (p.stdout or '') + (p.stderr or '')
        bad = p.returncode != 0 or re.search(r'\bFAIL', out) or re.search(r"ERRS \[[^\]]", out)
        why = '' if not bad else (f'exit {p.returncode}' if p.returncode else next((l for l in out.splitlines() if 'FAIL' in l or 'ERRS [' in l), 'see output'))
    except subprocess.TimeoutExpired:
        bad, why, out = True, f'timed out after {LONG.get(name, TIMEOUT)}s', ''
    return name, not bad, time.time() - t0, why[:110], out


def main():
    a = sys.argv[1:]; jobs = max(2, os.cpu_count() or 2)
    fast = '--fast' in a
    if fast: a.remove('--fast')
    if '-j' in a: i = a.index('-j'); jobs = int(a[i + 1]); del a[i:i + 2]
    if not os.path.exists(os.path.join(ROOT, 'out', 'fulda-gap-86.html')): sys.exit('Build first: ./build.sh')
    names = sorted(f[:-3] for f in os.listdir(os.path.join(ROOT, 'test')) if f.endswith('.py') and f[:-3] not in SKIP)
    if fast: names = [n for n in FAST if n in names]
    if a: names = [n for n in names if any(w in n for w in a)]
    try: last = json.load(open(TIMES))
    except Exception: last = {}
    names.sort(key=lambda n: -last.get(n, 60))
    print(f'{len(names)} scripts, {jobs} at a time, {len(SKIP)} skipped')
    res, took = [], {}
    with ThreadPoolExecutor(jobs) as ex:
        for name, ok, dt, why, out in ex.map(run, names):
            res.append((name, ok, why, out)); took[name] = dt; print(f"  {'PASS' if ok else 'FAIL'}  {name:<22} {dt:5.0f}s  {why}", flush=True)
    fails = [r for r in res if not r[1]]
    if not a and not fast: json.dump({n: round(t) for n, t in sorted(took.items())}, open(TIMES, 'w'), indent=0)
    os.makedirs('/tmp/run_all', exist_ok=True)
    for name, _, _, out in fails: open(f'/tmp/run_all/{name}.log', 'w').write(out)
    print(f'\n{len(res) - len(fails)} passed, {len(fails)} failed' + (' (full output in /tmp/run_all/)' if fails else ''))
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
