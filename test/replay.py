"""Golden replays: the soak bot (test/auto.js) plays fixed missions with fixed seeds, headless. Each game is played
twice and must come out the same both times (the simulation is deterministic), and must match the result saved in
test/golden/replays.json. A change there means gameplay changed: if that was meant (a balance change, a new unit),
look at the difference and approve it with

    python3 test/replay.py --approve

Otherwise it is a regression. Build first (./build.sh).
"""
from fgpaths import ROOT, CHROME
import json, os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = 'file://' + os.path.join(ROOT, 'out', 'fulda-gap-86.html')
GOLD = os.path.join(ROOT, 'test', 'golden', 'replays.json')
CHROME = '/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None
GAMES = [(1, 3, 1.0), (4, 11, 0.8), (9, 7, 1.0)]   # (mission, seed, bot skill)
KEEP = ('end', 'lives', 'livesByWave', 'sup', 'lost')


# Two things make a bot game repeatable (found 13 Dec): a fresh browser profile for every game (saved progress
# and settings carry over otherwise), and no frame loop running before the bot starts (the title screen's
# frames change game state, and how many run depends on the machine). Without both, the same seed gives
# different results, so soak results also carry this noise.
QUIET = 'window.requestAnimationFrame = () => 0;'


def play(b, auto, li, seed, skill, errs):
    c = b.new_context(viewport={'width': 1280, 'height': 720}); c.add_init_script(QUIET)
    pg = c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.goto(PAGE); pg.wait_for_timeout(600)
    r = pg.evaluate(auto, [li - 1, seed, skill]); c.close()
    return {k: r.get(k) for k in KEEP}


def main():
    approve = '--approve' in sys.argv
    if not os.path.exists(PAGE[7:]): sys.exit('Build first: ./build.sh')
    auto = open(os.path.join(ROOT, 'test', 'auto.js')).read()
    gold = json.load(open(GOLD)) if os.path.exists(GOLD) else {}
    out, bad, errs = {}, [], []
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME) if CHROME else p.chromium.launch()
        for li, seed, sk in GAMES:
            key = f'm{li}_seed{seed}_skill{sk}'
            r1, r2 = play(b, auto, li, seed, sk, errs), play(b, auto, li, seed, sk, errs)
            out[key] = r1
            same = r1 == r2
            match = key in gold and gold[key] == r1
            if not same: bad.append(f'{key}: two runs differ ({r1["end"]} {r1["lives"]} lives vs {r2["end"]} {r2["lives"]})')
            elif not approve and not match: bad.append(f'{key}: differs from golden: now {json.dumps(r1)}, golden {json.dumps(gold.get(key))}')
            print(f"  {key:<22} {r1['end']:<8} lives {r1['lives']:<3} repeatable {'yes' if same else 'NO'}  golden {'approved' if approve else 'match' if match else 'DIFFERS'}", flush=True)
        b.close()
    if approve and not any('two runs differ' in x for x in bad):
        os.makedirs(os.path.dirname(GOLD), exist_ok=True); json.dump(out, open(GOLD, 'w'), indent=1); print('golden replays saved')
    for x in bad: print('  ', x)
    print('ERRS', errs[:3]); ok = not bad and not errs
    print('PASS' if ok else 'FAIL'); sys.exit(0 if ok else 1)


if __name__ == '__main__':
    main()
