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
    'run_all', 'fgpaths', 'scenlib', 'perf_stress', 'balance_table', 'covwrap', 'jack', 'soak', 'soak2', 'soak3', 'soak4', 'invsoak', 'coverage', 'cuts', 'sim', 'person_tune', 'unit_table', 'true_list',
}
# The fast gate (13 Dec): unit checks, golden replays, the smoke test with real rendering, plus quick existing
# scripts that cover mission 1, the quality settings, touch input and the offline package. Keep it under ~5 minutes
# so it is never worth skipping; everything else runs in the full suite before an itch.io release.
FAST = ['unit', 'soundload', 'heavy', 'lynx', 'support', 'dzcredit', 'dagger', 'xsov', 'mtu', 'lun', 'shipwar', 'subs', 'backfire', 'kh15', 'hot', 'kiowa', 'orders', 'crtcache', 'wash', 'lessons', 'silent', 'wavesub', 'replay', 'smoke', 'opalpha', 'quality', 'smooth', 'touch', 'touchflow', 'touchaim', 'rallytouch', 'radiolog', 'hudreach', 'textover', 'pwa', 'pwaerror', 'phone', 'site', 'reviewpack', 'sfx', 'loudness', 'soundback', 'gfx', 'detail', 'drawcost', 'anim', 'swsite', 'xmas', 'xmasvoice', 'visits']
ARGS = {'regress': ['1,10,25'], 'specfreq': ['10'], 'waves': ['1,10,25']}
TIMEOUT = 420
LONG = {'subs': 900, 'bridges': 900, 'rivers': 1200, 'unit': 900, 'touchflow': 900, 'combined_world': 3000, 'evac_edges': 1500, 'tree_obstacles': 1200, 'sniper_edges': 900, 'mlrs_moving': 900}   # pass 3 scenario tests (21 Dec)   # unit and touchflow take 150 s each locally but over 400 s on a slow CI runner (20 Dec)
# the browser or machine could not run the test at all: reported as BLOCKED, not as a game failure (ChatGPT review, 19 Dec)
INFRA = r"Executable doesn't exist[^\n]*|ERR_BLOCKED_BY_ADMINISTRATOR|Host system is missing dependencies|BrowserType\.launch: [^\n]*|playwright install[^\n]*"
# scripts too long for one job, cut into this many run side by side: unit.py alone took 480 to 900 s on GitHub and was stopped at 900 s (28 Dec)
PARTS = {'unit': 4, 'detail': 3}   # detail.py ran past 420 s there on 29 Dec
SAYS_PASS = lambda name: "'PASS'" in open(os.path.join(ROOT, 'test', name + '.py')).read() or '"PASS"' in open(os.path.join(ROOT, 'test', name + '.py')).read()   # scripts that legitimately need longer (bridges plays two whole river missions)
# How long each script took last time (written after every full run). The slowest start first, so the run doesn't
# end with one long script going while the other workers sit idle.
TIMES = os.path.join(ROOT, 'test', 'timings.json')


def run(job):
    t0 = time.time(); name, _, part = job.partition(' '); args = [part] if part else ARGS.get(name, [])
    try:
        p = subprocess.run([sys.executable, f'test/{name}.py'] + args, cwd=ROOT, capture_output=True, text=True, timeout=LONG.get(name, TIMEOUT))
        out = (p.stdout or '') + (p.stderr or '')
        infra = re.search(INFRA, out)
        bad = p.returncode != 0 or re.search(r'\bFAIL', out) or re.search(r"ERRS \[[^\]]", out)
        why = '' if not bad else (f'exit {p.returncode}' if p.returncode else next((l for l in out.splitlines() if 'FAIL' in l or 'ERRS [' in l), 'see output'))
        # a script that reports PASS when it finishes must say so this time too: exiting cleanly part-way is not a pass
        if not bad and SAYS_PASS(name) and not re.search(r'^\s*PASS\b', out, re.M): bad, why = True, 'finished without its PASS line'
        if bad and infra: return job, 'blocked', time.time() - t0, ('browser/setup: ' + infra.group(0))[:110], out
    except subprocess.TimeoutExpired:
        bad, why, out = True, f'timed out after {LONG.get(name, TIMEOUT)}s', ''
    return job, not bad, time.time() - t0, why[:110], out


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
    names = [f'{n} {i + 1}/{PARTS[n]}' if n in PARTS else n for n in names for i in range(PARTS.get(n, 1))]
    names.sort(key=lambda n: -last.get(n, 60 if n.split()[0] not in PARTS else 1000))
    print(f'{len(names)} jobs, {jobs} at a time, {len(SKIP)} skipped'); print(env())
    res, took = [], {}
    with ThreadPoolExecutor(jobs) as ex:
        for name, ok, dt, why, out in ex.map(run, names):
            res.append((name, ok, why, out)); took[name] = dt; print(f"  {'BLOCKED' if ok == 'blocked' else 'PASS' if ok else 'FAIL'}  {name:<22} {dt:5.0f}s  {why}", flush=True)
    fails = [r for r in res if r[1] is False]; blocked = [r for r in res if r[1] == 'blocked']
    if not a and not fast: json.dump({n: round(t) for n, t in sorted(took.items())}, open(TIMES, 'w'), indent=0)
    os.makedirs('/tmp/run_all', exist_ok=True)
    for name, _, _, out in fails + blocked: open(f"/tmp/run_all/{name.replace(' ', '_').replace('/', '-')}.log", 'w').write(out)
    # name what went wrong in the log itself: the full output is a download on GitHub (28 Dec)
    for name, _, _, out in fails:
        for l in [l.strip() for l in out.splitlines() if re.search(r'\bFAIL\b.*\S|ERRS \[[^\]]|Error', l) and l.strip() != 'FAIL'][:8]: print(f'    {name}: {l[:400]}')
    print(f'\n{len(res) - len(fails) - len(blocked)} passed, {len(fails)} failed' + (f', {len(blocked)} blocked (the browser or machine could not run them: not a game result)' if blocked else '') + (' (full output in /tmp/run_all/)' if fails or blocked else ''))
    sys.exit(1 if fails or blocked else 0)


def env():
    """what this run happened on, so a timing failure can be read in context"""
    import platform
    try:
        from playwright.sync_api import sync_playwright
        with sync_playwright() as p:
            b = p.chromium.launch(); v = b.version; b.close()
        br = f'Chromium {v}'
    except Exception as e: br = f'Chromium unavailable ({str(e).splitlines()[0][:80]})'
    return f'on {platform.system()} {platform.release()}, Python {platform.python_version()}, {br}, {os.cpu_count()} CPUs'


if __name__ == '__main__':
    main()
