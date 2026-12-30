"""iPhone play (James, 20 Dec): the Add to Home Screen card in iPhone Safari (once, not when already installed), the
game kept inside the safe area, the turn-sideways screen that pauses the battle, a closer starting zoom on a phone,
and touches that land beside a control picking the nearest one. Chromium with an iPhone's screen, touch and user agent."""
import sys
from fgpaths import ROOT, CHROME
from playwright.sync_api import sync_playwright
PAGE = f'file://{ROOT}/out/fulda-gap-86.html'
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
F = []


def phone(b, w=844, h=390, init='', ua=UA, touch=True):
    c = b.new_context(viewport={'width': w, 'height': h}, screen={'width': min(w, h), 'height': max(w, h)}, is_mobile=touch, has_touch=touch, user_agent=ua, device_scale_factor=3 if touch else 1)
    if init: c.add_init_script(init)
    pg = c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
    pg.goto(PAGE); pg.wait_for_timeout(900)
    return c, pg, errs


def on(pg, el): return pg.evaluate(f"() => document.getElementById('{el}').classList.contains('on')")


with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME)
    # 1. iPhone Safari: the card shows once, GOT IT puts it away for good, and the title keeps a FULL SCREEN button
    c, pg, errs = phone(b)
    if not pg.evaluate("() => !!document.getElementById('fg-inst')"): F.append('no Add to Home Screen card')
    else:
        if not on(pg, 'fg-inst'): F.append('card not shown in iPhone Safari')
        pg.click('#fg-inst-ok'); pg.wait_for_timeout(100)
        if on(pg, 'fg-inst'): F.append('GOT IT did not close the card')
        pg.reload(); pg.wait_for_timeout(900)
        if on(pg, 'fg-inst'): F.append('card shown again after GOT IT')
        if not pg.evaluate("() => __TD.ev(`UI.prev.some(h => h.id === 't_inst')`)"): F.append('no FULL SCREEN button on the title')
    F.extend('page error: ' + e for e in errs); c.close()
    # 2. opened from the Home Screen: no card, no button
    c, pg, errs = phone(b, init="Object.defineProperty(navigator, 'standalone', { get: () => true });")
    if pg.evaluate("() => { const e = document.getElementById('fg-inst'); return !!e && e.classList.contains('on'); }"): F.append('card shown when running from the Home Screen')
    if pg.evaluate("() => __TD.ev(`UI.prev.some(h => h.id === 't_inst')`)"): F.append('FULL SCREEN button shown when running from the Home Screen')
    c.close()
    # 3. safe area: the game is laid out clear of a 47 px cutout each side and a 21 px home bar
    c, pg, errs = phone(b, init="window.__INSETS = { t: 0, r: 47, b: 21, l: 47 };")
    v = pg.evaluate("() => __TD.ev(`(()=>{ resize(); return { ox: VIEW.ox, oy: VIEW.oy, s: VIEW.s, w: VIEW.w, h: VIEW.h }; })()`)")
    if v['ox'] < 47 - .01 or v['ox'] + 1280 * v['s'] > v['w'] - 47 + .01: F.append(f"game under the side cutouts: x {v['ox']:.1f} to {v['ox'] + 1280 * v['s']:.1f} of {v['w']}")
    if v['oy'] + 720 * v['s'] > v['h'] - 21 + .01: F.append(f"game under the home bar: bottom {v['oy'] + 720 * v['s']:.1f} of {v['h']}")
    # 4. a phone starts a mission zoomed in; a tap just beside a button still finds it
    z = pg.evaluate("() => __TD.ev(`(()=>{ loadLevel(0, 11); newGame(); SCREEN = 'play'; return ZOOM; })()`)")
    if z < 1.29: F.append(f'phone mission starts at zoom {z}')
    near = pg.evaluate("""() => __TD.ev(`(()=>{ UI.touch = true; UI.prev = [{ x: 100, y: 100, w: 60, h: 30, id: 'a' }, { cx: 300, cy: 300, r: 13, id: 'b' }, { cx: 330, cy: 300, r: 13, id: 'c' }];
      return [hitAt(170, 110) && hitAt(170, 110).id, hitAt(300, 322) && hitAt(300, 322).id, hitAt(318, 300) && hitAt(318, 300).id, hitAt(400, 400)]; })()`)""")
    if near[0] != 'a': F.append(f'tap 10 px right of a button found {near[0]}')
    if near[1] != 'b': F.append(f'tap 9 px below a round button found {near[1]}')
    if near[2] != 'c': F.append(f'tap between two buttons found {near[2]}, expected the nearer')
    if near[3]: F.append('a tap far from any control found one')
    c.close()
    # 5. upright: the turn-sideways screen, and the battle pauses
    c, pg, errs = phone(b, w=390, h=844)
    if not on(pg, 'fg-rot'): F.append('no turn-sideways screen in portrait')
    pd = pg.evaluate("() => __TD.ev(`(()=>{ loadLevel(0, 11); newGame(); SCREEN = 'play'; G.paused = false; rotCheck(); return G.paused; })()`)")
    if not pd: F.append('battle not paused in portrait')
    pg.set_viewport_size({'width': 844, 'height': 390}); pg.wait_for_timeout(300)
    if on(pg, 'fg-rot'): F.append('turn-sideways screen still up in landscape')
    c.close()
    # 6. a desktop browser: none of it
    c, pg, errs = phone(b, w=1280, h=720, ua='Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36', touch=False)
    if on(pg, 'fg-inst') or on(pg, 'fg-rot'): F.append('phone screens shown on a desktop')
    z = pg.evaluate("() => __TD.ev(`(()=>{ loadLevel(0, 11); newGame(); return ZOOM; })()`)")
    if z != 1: F.append(f'desktop mission starts at zoom {z}')
    # 30 Dec: cards, radio messages and the briefing are larger on a phone, and their buttons are where they are drawn
    r = pg_big = None
    for small in (True, False):
        q = b.new_context(viewport={'width': 844, 'height': 390} if small else {'width': 1180, 'height': 820}, screen={'width': 844, 'height': 390} if small else {'width': 1180, 'height': 820}, has_touch=True); q.add_init_script('window.requestAnimationFrame=()=>0;'); g = q.new_page(); g.goto(f'file://{ROOT}/out/fulda-gap-86.html'); g.wait_for_timeout(700)
        r = g.evaluate("s=>__TD.ev(s)", """(()=>{ UI.touch = true; selectLevel(21); draw(); const fs = UI.briefFs, end = UI.briefEnd; newGame(); SCREEN = 'play'; G.hintQ = []; G.radio = []; HINTS.add('stilet'); RADIO.say('cmd', 'All stations, be ready.', { pri: 2, at: [600, 300] }); threatCard('bmp');
          G.hintQ[0].held = true; G.hintQ[0].t = .5; for (let i = 0; i < 60; i++) { HINTS.update(1 / 30); RADIO.update(1 / 30); draw(); } const h = id => { const q = UI.hits.find(h => h.id === id); return q ? [q.x, q.y, q.x + q.w, q.y + q.h] : null; };
          let closed = 0; const hint = h('hint'), rad = h('rad0'), x = UI.hits.find(q => q.id === 'hintx'); if (x) { x.fn(); closed = G.hintQ.length === 0 ? 1 : 0; } for (let i = 0; i < 40; i++) { HINTS.update(1 / 30); draw(); }   /* a threat card waits under the field manual's when both do not fit */ return JSON.stringify({ k: PHONE.k, fs, end, hint, rad, card: h('card0'), closed, W: LW, H: LH }); })()""")
        import json; r = json.loads(r); q.close()
        if small != (r['k'] > 1.2): F.append(f'size {r["k"]} on ' + ('a phone' if small else 'an iPad'))
        if small and r['fs'] < 22: F.append(f'briefing letters {r["fs"]} on a phone')
        if r['end'] > 590: F.append('the briefing runs into its buttons')
        for n in ('hint', 'rad', 'card'):
            if not r[n]: F.append(n + ' not on the screen'); continue
            x0, y0, x1, y1 = r[n]
            if x0 < 0 or y0 < 0 or x1 > r['W'] or y1 > r['H'] - 100: F.append(f'{n} runs off the screen: {r[n]}')
            if abs((x1 - x0) - 330 * r['k']) > 2: F.append(f'{n} is {x1 - x0:.0f} wide')
        if not r['closed']: F.append('the X does not close the card')
    c.close(); b.close()
for f in F: print('  -', f)
print('PASS' if not F else 'FAIL'); sys.exit(1 if F else 0)
