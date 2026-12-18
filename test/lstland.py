"""An LST always gets its jeeps ashore (18 Dec night test: 3 LSTs in 12 sat offshore all mission behind a battleship
that had drifted along the coast onto their line; the LST had chosen a beach clear of the battleship's station, not of
where it actually was, and the two pushed against each other for ever). Plays the landing 20 times on Hamburg Harbour
with the Iowa on station and three hovercraft coming in; every LST must reach the beach within 200 s.
    python3 test/lstland.py   prints PASS or FAIL"""
import json, os, sys
from playwright.sync_api import sync_playwright
PAGE = 'file://' + os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'out', 'fulda-gap-86.html')
JS = r"""(() => { const out = [];
  for (let k = 0; k < 20; k++) { loadLevel(28, 5); newGame(); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true; G.lives = 999; G.supply = 1e5; G.wx = 'clear'; G.ships = []; G.navyPlan = { gun: null, amphib: null };
    const S = spawnShip('bb'); S.st = 'station'; S.x = WW * .45; S.y = laneY(S.x); launchAmphib('lst'); const L = G.ships[G.ships.length - 1];
    for (let i = 0; i < 3; i++) { const s = hoverSpot() || { x: WW / 2, y: coastY(WW / 2) + 6 }; const e = spawnEnemy('aist', 0, 0); e.aist = { st: 'in', bx: s.x, by: s.y, sx: s.x, q: ['pt76', 'inf', 'inf'], ut: 0 }; e.x = S.x + (i - 1) * 60; e.y = -70; e.ang = e.tang = Math.atan2(s.y - e.y, s.x - e.x); }
    let t = 0; for (; t < 30 * 200; t++) { G.lives = 999; update(1 / 30); if (L.st === 'ramp' || L.st === 'out' || L.gone) break; }
    out.push(t < 30 * 200 ? 'ok' : `stuck ${L.st} at ${Math.round(L.x)},${Math.round(L.y)}`); }
  return JSON.stringify(out); })()"""
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.goto(PAGE + '?test'); pg.wait_for_timeout(1500)
    r = json.loads(pg.evaluate('(js) => __TD.ev(js)', JS)); b.close()
landed = r.count('ok'); print(f'  {landed} of {len(r)} LSTs landed' + ''.join(f'\n  FAIL  {x}' for x in r if x != 'ok') + (f'\n  FAIL  errors {errs[:2]}' if errs else ''))
ok = landed == len(r) and not errs; print('PASS' if ok else 'FAIL'); sys.exit(0 if ok else 1)
