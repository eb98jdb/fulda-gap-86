"""Tracers by side (James, 18 Dec: "the tracer colours should be the red and green options"): NATO red, Warsaw Pact
green. Plays a battle on mission 9 with positions built, records every tracer drawn, and checks each is one of the
red or green shades (none of the old yellow-orange) and that both sides fire.   python3 test/tracers.py  PASS/FAIL"""
import json, os, sys
from playwright.sync_api import sync_playwright
PAGE = 'file://' + os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'out', 'fulda-gap-86.html')
JS = r"""(() => { loadLevel(8, 7); newGame(); SCREEN = 'play'; HINTS_OFF = true; G.hintQ = []; G.supply = 1e5;
  for (let i = 0; i < SLOTS.length; i += 2) build(i, ['trench', 'ce', 'th', 'aa'][i % 4] || 'trench');
  const seen = {}; const t0 = FX.tracer; FX.tracer = function (x0, y0, x1, y1, col) { const c = col === undefined ? '(default)' : col; seen[c] = (seen[c] || 0) + 1; return t0.apply(this, arguments); };
  for (let t = 0; t < 30 * 200; t++) { if (!G.spawning && !G.enemies.length) startWave(); G.lives = 99; G.supply = Math.max(G.supply, 300); update(1 / 30); }
  FX.tracer = t0; return JSON.stringify({ seen, nato: TRC.nato.concat([trNB()]), sov: TRC.sov.concat([trSB()]) }); })()"""
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1280, 'height': 720}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.goto(PAGE + '?test'); pg.wait_for_timeout(1500)
    r = json.loads(pg.evaluate('(js) => __TD.ev(js)', JS))
    red = sum(n for c, n in r['seen'].items() if c in r['nato'] or c == '(default)'); green = sum(n for c, n in r['seen'].items() if c in r['sov'])
    other = {c: n for c, n in r['seen'].items() if c not in r['nato'] and c not in r['sov'] and c != '(default)'}
    ok = red > 20 and green > 20 and not other and not errs
    print(f"  red (NATO) tracers {red}, green (Warsaw Pact) {green}" + (f"  FAIL other colours {other}" if other else '') + (f"  errors {errs[:2]}" if errs else ''))
    if len(sys.argv) > 1: pg.evaluate('__TD.ev("(() => { window.requestAnimationFrame = () => 0; setZoom(1.4); const e = G.enemies.find(e => e.alive && !e.air) || G.towers[0]; camCentre(e.x, e.y); for (let i = 0; i < 6; i++) update(1 / 30); draw(); })()")'); pg.screenshot(path=sys.argv[1])
    b.close()
print('PASS' if ok else 'FAIL'); sys.exit(0 if ok else 1)
