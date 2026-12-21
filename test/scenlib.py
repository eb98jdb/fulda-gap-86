"""Shared runner for scenario tests (stability plan pass 3, 21 Dec): each scenario is a JS arrow function run in
a fresh browser context with the game's frame loop off; it returns a list of failures. Page errors fail too.
Helpers available inside scenarios (defined in PRE): setup(li), tick(seconds, each), alive(), stuck checks."""
import sys
from fgpaths import ROOT, CHROME
from playwright.sync_api import sync_playwright
PAGE = f'file://{ROOT}/out/fulda-gap-86.html'
PRE = r"""
window.S = {
  setup(li, wxName) { loadLevel(li, 11); newGame(); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true; G.supply = 1e5; G.wx = wxName || 'clear'; return G; },
  tick(sec, each) { const n = Math.round(sec * 30); for (let k = 0; k < n; k++) { update(1 / 30); if (each && each(k / 30) === true) return k / 30; } return sec; },
  slot(minI) { return SLOTS.findIndex((s, i) => i >= (minI || 0) && !G.towers.some(t => t.slot === i)); },
  road(x, y) { let b = null; PATHS.forEach((P, pi) => { for (let d = 0; d < P.len; d += 8) { const q = pathAt(P, d), dd = Math.hypot(q.x - x, q.y - y); if (!b || dd < b.dd) b = { pi, d, dd, x: q.x, y: q.y }; } }); return b; },
};"""
def run(title, SCEN, timeout_ms=240000):
    F = []
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME)
        for name, js in SCEN.items():
            c = b.new_context(viewport={'width': 1280, 'height': 720}); c.add_init_script('window.requestAnimationFrame = () => 0;')
            pg = c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
            pg.set_default_timeout(timeout_ms)
            pg.goto(PAGE); pg.wait_for_timeout(700)
            pg.evaluate('(s) => __TD.ev(s)', PRE)
            try: r = pg.evaluate('(s) => __TD.ev(s)', '(' + js + ')()')
            except Exception as ex: r = ['threw: ' + str(ex)[:200]]
            r = list(r or []) + ['page error: ' + e for e in errs]
            print(('  ok    ' if not r else '  FAIL  ') + name + ('' if not r else ': ' + '; '.join(map(str, r))), flush=True)
            F += [f'{name}: {x}' for x in r]; c.close()
        b.close()
    print(title + ': ' + ('PASS' if not F else 'FAIL')); print('PASS' if not F else 'FAIL'); sys.exit(1 if F else 0)
