"""Soviet sappers bridge the river (James, 18 Dec: "What's the best map to test Soviet bridge building?" Answer: none,
the old rule never found a site on any map, so no pontoon was ever built).

Checks, for every mission from 8 on that has sappers and a river, in three map layouts each:
  - a crossing is found, in under 250 ms (it is planned mid-mission, when the first sapper moves);
  - it is a track to the bank, a pontoon across, a track to a road on the far side: only the pontoon is on water, it
    is well away from every road bridge, and no part runs through a house or a position.
At least 90% of layouts must have one (a few river stretches have no road close enough).
Then plays Weser Bridges and Werra Crossings, three battles each with fixed dice (29 Dec: one battle with loose dice was luck), with guns on the road bridges until the sappers build, and checks that
traffic uses the pontoon.        python3 test/bridges.py   prints PASS or FAIL
"""
import json, os, sys
from playwright.sync_api import sync_playwright
PAGE = 'file://' + os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'out', 'fulda-gap-86.html')

SURVEY = r"""(() => { const out = [];
  for (let li = 7; li < LEVELS.length; li++) { loadLevel(li, 1); if (!RIVERP || !feat('engineers')) continue;
    for (let seed = 1; seed <= 3; seed++) { loadLevel(li, seed); G.towers = []; const t0 = performance.now(), S = typeof findBridgeSite === 'function' ? findBridgeSite() : null, ms = performance.now() - t0;
      const r = { m: li + 1, seed, ms: Math.round(ms), site: !!S, bad: [] };
      if (S && S.via) { const X = roadCrossings(), V = S.via;
        for (let k = 1; k < V.length; k++) { const p = V[k - 1], q = V[k], n = Math.ceil(dist(p[0], p[1], q[0], q[1]) / 4);
          for (let m = 1; m < n; m++) { const x = lerp(p[0], q[0], m / n), y = lerp(p[1], q[1], m / n), wet = riverD(x, y) < 7;
            if (wet && k !== 2) r.bad.push('track in the water'); if (wet && X.some(c => dist(c[0], c[1], x, y) < 100)) r.bad.push('pontoon by a road bridge');
            if (nearHouse(x, y, 14)) r.bad.push('through a house'); if (inPosition(x, y, 8)) r.bad.push('through a position'); } }
        r.bad = [...new Set(r.bad)]; }
      else if (S) r.bad.push('no track and pontoon');
      out.push(r); } }
  return JSON.stringify(out); })()"""

PLAY = r"""((li, sd) => { Math.random = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; }; loadLevel(li, 1); newGame(); SCREEN = 'play'; HINTS_OFF = true; G.hintQ = [];
  for (const c of roadCrossings()) { const sl = SLOTS.map((s, i) => [dist(s[0], s[1], c[0], c[1]), i]).sort((p, q) => p[0] - q[0]).slice(0, 2); G.supply = 1e5; for (const [, i] of sl) build(i, 'trench'); }
  let used = 0, seen = new Set(), built = -1, t = 0;
  while (G.wave < WAVES.length && t < 30 * 60 * 15) { if (!G.spawning && !G.enemies.length) startWave(); G.lives = 99; G.supply = Math.max(G.supply, 500); update(1 / 30); t++;
    if (G.bsite && G.bsite.done) { if (built < 0) built = G.wave; for (const e of G.enemies) if (e.path === G.bsite.idx && !seen.has(e)) { seen.add(e); used++; } if (used >= 8) break; } }
  return JSON.stringify({ built, used }); })"""

ok = True
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.goto(PAGE + '?test'); pg.wait_for_timeout(1500)
    rows = json.loads(pg.evaluate('(js) => __TD.ev(js)', SURVEY))
    found = sum(r['site'] for r in rows); slow = [r for r in rows if r['ms'] > 250]; bad = [r for r in rows if r['bad']]
    by = {}
    for r in rows: by.setdefault(r['m'], []).append('Y' if r['site'] else '.')
    print('  sites by mission: ' + '  '.join(f"m{m}:{''.join(v)}" for m, v in by.items()))
    print(f"  {found}/{len(rows)} layouts have a crossing, slowest search {max(r['ms'] for r in rows)} ms")
    for r in bad: print(f"  FAIL  m{r['m']} seed {r['seed']}: {', '.join(r['bad'])}")
    for r in slow: print(f"  FAIL  m{r['m']} seed {r['seed']}: search took {r['ms']} ms")
    ok = found >= .9 * len(rows) and not bad and not slow
    if found < .9 * len(rows): print('  FAIL  too few crossings')
    for li, name in ((21, 'Weser Bridges'), (19, 'Werra Crossings')):
        R = [json.loads(pg.evaluate('([js, li, sd]) => __TD.ev("(" + js + ")(" + li + "," + sd + ")")', [PLAY, li, sd])) for sd in (11, 12, 13)]
        good = sum(r['built'] >= 0 for r in R) >= 2 and max(r['used'] for r in R) >= 8
        print(f"  {'ok  ' if good else 'FAIL'}  {name}: pontoon open in wave {[r['built'] for r in R]}, vehicles that used it {[r['used'] for r in R]}"); ok = ok and good
    if errs: print('  FAIL  page errors', errs[:2]); ok = False
    b.close()
print('PASS' if ok else 'FAIL'); sys.exit(0 if ok else 1)
