"""Soviet armour can switch roads across country (James, 18 Dec: "there should be a greater ability for the Soviets
to move to a totally different road along a cross country track").
  - Survey: missions from 14 on with two or more roads get at least one track onto a different road in most layouts;
    each track keeps clear of every position and leads onward (the far road's remaining length is not longer).
  - Play: on Würzburg Hub and the Rhine Bridges with all the guns on one road, some tanks and BMPs from that road
    leave it for another road across country.        python3 test/crosstracks.py   prints PASS or FAIL"""
import json, os, sys
from playwright.sync_api import sync_playwright
PAGE = 'file://' + os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'out', 'fulda-gap-86.html')
SURVEY = r"""(() => { let lay = 0, withX = 0; const bad = [];
  for (let li = 13; li < LEVELS.length; li++) { loadLevel(li, 1); if (!feat('flank') || BASE_PATHS < 2) continue;
    for (let seed = 1; seed <= 2; seed++) { loadLevel(li, seed); lay++; const X = FLANKS.filter(f => f.cross); if (X.length) withX++;
      for (const f of X) { for (let k = 1; k < 30; k++) { const [x, y] = qb(f.a, f.b, f.c, k / 30); if (inPosition(x, y, 0)) { bad.push(`m${li + 1}: track through a position`); break; } }
        if (PATHS[f.to].len - f.b.d > PATHS[f.base].len - f.a.d + 150) bad.push(`m${li + 1}: track leads backwards`); } } }
  return JSON.stringify({ lay, withX, bad }); })()"""
PLAY = r"""((li) => { loadLevel(li, 1); newGame(); SCREEN = 'play'; HINTS_OFF = true; G.hintQ = []; G.wx = 'clear';
  const X = FLANKS.filter(f => f.cross); if (!X.length) return JSON.stringify({ tracked: 0, cross: 0 });
  const strong = X[0].base; G.supply = 1e5;
  const sl = SLOTS.map((s, i) => [nearestOnPath(PATHS[strong], s.x ?? s[0], s.y ?? s[1]).d, i]).sort((p, q) => p[0] - q[0]).slice(0, 6); for (const [, i] of sl) build(i, 'trench');
  const seen = new Set(); let tracked = 0, cross = 0, t = 0;
  while (G.wave < WAVES.length && t < 30 * 60 * 25) { if (!G.spawning && !G.enemies.length) startWave(); G.lives = 99; G.wx = 'clear'; G.supply = Math.max(G.supply, 500); update(1 / 30); t++;
    for (const e of G.enemies) if (!seen.has(e)) { seen.add(e); if (TRACKED[e.type] && e.path === strong) { tracked++; if (X.some(f => f.P === e.P)) cross++; } } }
  return JSON.stringify({ tracked, cross }); })"""
ok = True
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.goto(PAGE + '?test'); pg.wait_for_timeout(1500)
    r = json.loads(pg.evaluate('(js) => __TD.ev(js)', SURVEY)); good = r['withX'] >= .8 * r['lay'] and not r['bad']
    print(f"  {'ok  ' if good else 'FAIL'}  {r['withX']}/{r['lay']} layouts (missions 14-30) have a track onto another road" + ''.join('\n  FAIL  ' + x for x in r['bad'][:5])); ok = ok and good
    for li, name in ((23, 'Würzburg Hub'), (29, 'The Rhine Bridges')):
        r = json.loads(pg.evaluate('([js, li]) => __TD.ev("(" + js + ")(" + li + ")")', [PLAY, li])); good = r['cross'] >= 2
        print(f"  {'ok  ' if good else 'FAIL'}  {name}: {r['cross']} of {r['tracked']} tanks and BMPs on the fortified road switched roads across country"); ok = ok and good
    if errs: print('  FAIL  page errors', errs[:2]); ok = False
    b.close()
print('PASS' if ok else 'FAIL'); sys.exit(0 if ok else 1)
