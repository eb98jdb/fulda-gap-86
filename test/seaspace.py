"""Ships and hovercraft never sail through each other (James, 18 Dec: "make sure the ships / hovercraft can't cross
over each other in the sea").

Before the fix every NATO ship used the same sailing lane, so a second ship arriving sailed straight through one on
station, ships on station drifted into each other, hovercraft ran in straight over any ship in their way, and two
hovercraft could pick the same landing spot. This plays the cases that did that and measures, every frame, how far
any two hulls overlap, with its own hull model (a line of circles a beam wide, as the ships' sprites are drawn), so
it does not trust the game's. It also checks the ships still reach station and the hovercraft still land their
troops and leave.

    python3 test/seaspace.py          (build first)   prints PASS or FAIL
"""
import json, os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = 'file://' + os.path.join(ROOT, 'out', 'fulda-gap-86.html')
CHROME = '/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None
TOL = 3   # logical pixels of overlap allowed (one frame's push-back)

MEASURE = r"""
window.__hull = v => v.aist ? { x: v.x, y: v.y, a: v.ang, L: 54, W: 20 } : { x: v.x, y: v.y, a: v.ang, L: NAVY[v.k].len / 2, W: { dd: 12, bb: 22, lha: 20, lst: 13 }[v.k] };
window.__pts = h => { const out = [], n = 9, c = Math.cos(h.a), s = Math.sin(h.a); for (let i = 0; i < n; i++) { const l = -(h.L - h.W) + (h.L - h.W) * 2 * i / (n - 1); out.push([h.x + c * l, h.y + s * l]); } return out; };
window.__worst = () => { const vv = (G.ships || []).filter(s => !s.gone && s.x > -NAVY[s.k].len / 2).concat(G.enemies.filter(e => e.alive && e.aist)), vs = vv.map(__hull); let w = 0; window.__pair = '';
  for (let i = 0; i < vs.length; i++) for (let j = i + 1; j < vs.length; j++) for (const p of __pts(vs[i])) for (const q of __pts(vs[j])) { const o = vs[i].W + vs[j].W - Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (o > w) { w = o; const nm = v => v.aist ? 'aist:' + v.aist.st + '@' + Math.round(v.x) + ',' + Math.round(v.y) + ' a' + v.ang.toFixed(2) : v.k + ':' + v.st + '@' + Math.round(v.x) + ',' + Math.round(v.y) + ' a' + v.ang.toFixed(2); window.__pair = nm(vv[i]) + ' x ' + nm(vv[j]); } }
  return w; };
window.__left = 0; window.__landed = 0; window.__seen = new Set();
"""

def setup(li):
    return r"""__TD.ev(`(() => { loadLevel(%d, 5); newGame(); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true; G.lives = 999; G.supply = 1e5; G.wx = 'clear';
  G.ships = []; G.navyPlan = { gun: null, amphib: null }; return COAST ? 1 : 0; })()`)""" % li

def run(secs, every=None):
    return r"""__TD.ev(`(() => { let worst = 0, at = ''; for (let i = 0; i < 30 * %d; i++) { G.lives = 999; %s update(1 / 30);
    for (const e of __seen) if (!G.enemies.includes(e) || !e.alive) { __seen.delete(e); if (e.left) __left++; }
    for (const e of G.enemies) if (e.alive && e.aist) { __seen.add(e); if (!e.aist.q.length && !e.__l) { e.__l = 1; __landed++; } }
    const w = __worst(); if (w > worst) { worst = w; at = __pair; } }
  return JSON.stringify({ worst: +worst.toFixed(1), at, ships: (G.ships || []).map(s => s.k + ':' + s.st), aist: G.enemies.filter(e => e.alive && e.aist).map(e => e.aist.st), left: __left, landed: __landed, jeeps: (G.jeeps || []).filter(j => j.marine).length }); })()`)""" % (secs, every or '')

def hover(n, spread):
    """n hovercraft at once, all heading for the same stretch of beach where the ships are (as a wave can send them)."""
    return r"""__TD.ev(`(() => { const ship = G.ships[0]; for (let i = 0; i < %d; i++) { const s = hoverSpot() || { x: WW / 2, y: coastY(WW / 2) + 6 };
    const e = spawnEnemy('aist', 0, 0); e.aist = { st: 'in', bx: s.x, by: s.y, sx: s.x, q: ['pt76', 'inf', 'inf'], ut: 0 };
    e.x = (ship ? ship.x : s.x) + (i - (%d - 1) / 2) * %d; e.y = -70; e.ang = e.tang = Math.atan2(s.y - e.y, s.x - e.x); } return 1; })()`)""" % (n, n, spread)

ok = True
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME)
    def case(name, li, steps):
        global ok
        c = b.new_context(viewport={'width': 1280, 'height': 720}); pg = c.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        pg.goto(PAGE + '?test'); pg.wait_for_timeout(900); pg.evaluate('__TD.ev(%s)' % json.dumps(MEASURE + '1'))
        if not pg.evaluate(setup(li)): print(f'{name}: mission {li + 1} has no coast'); ok = False; c.close(); return
        res = None
        for js in steps: res = json.loads(pg.evaluate(js)) if 'JSON' in js else pg.evaluate(js)
        good = res['worst'] <= TOL and not errs
        print(f"{name}: worst overlap {res['worst']} px  jeeps {res['jeeps']}  ships {res['ships']}  hovercraft afloat {res['aist']} landed {res['landed']} left {res['left']}" + ('' if good else f"\n   at {res['at']}  {errs[:2]}"))
        ok = ok and good; c.close(); return res
    # 1. the Iowa on station, then the Nassau sails in along the same lane, and a destroyer behind it
    r = case('ships passing', 28, [r"""__TD.ev(`(() => { const S = spawnShip('bb'); S.stX = WW * .5; S.x = WW * .5 - 3; return 1; })()`)""", run(5),
        r"""__TD.ev(`(() => { const A = spawnShip('lha'); A.stX = WW * .8; const D = spawnShip('dd'); D.stX = WW * .9; D.x -= 260; return 1; })()`)""", run(200)])
    ok = ok and r and r['ships'].count('lha:station') == 1 and r['ships'].count('dd:station') == 1 and r['ships'].count('bb:station') == 1
    # 2. two ships on station close together for ten minutes: the one astern must not drift into the other
    r = case('ships on station', 28, [r"""__TD.ev(`(() => { const a = spawnShip('dd'); a.st = 'station'; a.stT = 0; a.x = WW * .4; a.y = laneY(a.x);
        const b = spawnShip('bb'); b.st = 'station'; b.stT = 0; b.x = WW * .4 + 90 + 142 + 40; b.y = laneY(b.x); return 1; })()`)""", run(600)])
    # 3. three hovercraft at once, coming in over the ships, landing and going back to sea
    r = case('hovercraft', 28, [r"""__TD.ev(`(() => { const S = spawnShip('bb'); S.st = 'station'; S.x = WW * .45; S.y = laneY(S.x); launchAmphib('lst'); return 1; })()`)""",
        hover(3, 60), run(200)])
    ok = ok and r and r['landed'] == 3 and r['left'] == 3 and r['jeeps'] == 3
    # 4. the game's own LST landing with a destroyer and the Iowa on the gun line: it picks a clear beach and lands its jeeps
    r = case('LST landing', 28, [r"""__TD.ev(`(() => { for (const [k, f] of [['dd', .35], ['bb', .62]]) { const S = spawnShip(k); S.st = 'station'; S.x = S.stX = WW * f; S.y = laneY(S.x); } launchAmphib('lst'); return 1; })()`)""", run(200)])
    ok = ok and r and r['jeeps'] == 3
print('PASS' if ok else 'FAIL'); sys.exit(0 if ok else 1)
