"""The pause menu's graphics options live in one GRAPHICS submenu (James, 18 Dec). Pauses mission 1, opens GRAPHICS,
switches Flashes and the frame meter from their rows, and checks RESUME closes the panel.   prints PASS or FAIL"""
import os, sys
from playwright.sync_api import sync_playwright
PAGE = 'file://' + os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'out', 'fulda-gap-86.html')
ok = True
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1280, 'height': 720}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(PAGE); pg.wait_for_timeout(1500)
    pg.evaluate('__TD.ev("selectLevel(0)")'); pg.evaluate('__TD.newGame()'); pg.evaluate('__TD.ev("G.paused = true; UI.gfxOpen = false")'); pg.wait_for_timeout(400)
    ev = lambda js: pg.evaluate('__TD.ev(%r)' % js)
    pg.mouse.click(640, 562); pg.wait_for_timeout(300); opened = ev('!!UI.gfxOpen')
    c0 = ev('CALM'); pg.mouse.click(380, 254); pg.wait_for_timeout(300); c1 = ev('CALM')
    p0 = ev('PERF.on'); pg.mouse.click(380, 288); pg.wait_for_timeout(300); p1 = ev('PERF.on')
    pg.mouse.click(380, 254); pg.wait_for_timeout(200)   # put Flashes back as it was
    pg.mouse.click(640, 323); pg.wait_for_timeout(300); closed = not ev('!!UI.gfxOpen') and not ev('G.paused')
    for name, good in [('GRAPHICS opens the panel', opened), ('Flashes switches', c0 != c1), ('Frame meter switches', p0 != p1), ('RESUME closes it', closed), ('no page errors', not errs)]:
        print(('  ok    ' if good else '  FAIL  ') + name); ok = ok and good
    b.close()
print('PASS' if ok else 'FAIL'); sys.exit(0 if ok else 1)
