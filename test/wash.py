"""The even washes of colour (overcast, winter, rain, morning and evening light) are laid on the battlefield picture before it is enlarged,
which costs less than on the screen (28 Dec, performance). Checks that the screen comes out the same as when they are laid on the screen,
over seasons, hours, weather and zoom, and that a change of detail level never washes a picture twice. Prints PASS or FAIL."""
from fgpaths import ROOT, CHROME
import json
from playwright.sync_api import sync_playwright
JS = r"""([lv, wx, wave, zoom]) => __TD.ev(`(() => { performance.now = () => 141371.6694; loadLevel(${lv}, 7); newGame(); SCREEN = 'play'; HINTS_OFF = true; G.hintQ = []; FOW.on = false; G.wave = ${wave}; G.wx = '${wx}'; for (let i = 0; i < 90; i++) { G.countdown = 1e9; update(1 / 30); } G.shake = 0;
  UI.mx = UI.my = -99; UI.hover = null; QUAL.lv = 0; setZoom(${zoom}); camCentre(WW / 2, WH / 2); ANIM.dt = 0; const M = Math.random; const shot = () => { let s = 9; Math.random = () => { s = s * 16807 % 2147483647; return (s - 1) / 2147483646; }; HD.old = null; draw(); Math.random = M; return ctx.getImageData(0, 0, cvs.width, cvs.height).data; };
  for (let i = 0; i < 12; i++) shot(); const diff = (a, b) => { let n = 0, m = 0; for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - b[i]); if (d > 4) n++; if (d > m) m = d; } return [+(n / a.length * 100).toFixed(3), m]; };
  const A = shot(), used = WXV.pre, o = wxPre; wxPre = () => { WXV.pre = false; (HD.cur || pbuf).washed = false; }; const B = shot(), B2 = shot(); wxPre = () => { WXV.pre = true; }; const N = shot(); wxPre = o;
  /* a change of level: the fading picture is washed exactly once. Compared halfway through with the washes on the screen */
  HD.step = () => HD.level();   /* change level at once: the clock is stopped here, so the wait for the next level's pictures would never end */
  const fade = pre => { let s = 9; Math.random = () => { s = s * 16807 % 2147483647; return (s - 1) / 2147483646; }; wxPre = pre ? o : () => { WXV.pre = false; (HD.cur || pbuf).washed = false; }; HD.old = null; setZoom(1); camCentre(WW / 2, WH / 2); draw(); setZoom(2.4); camCentre(WW / 2, WH / 2); draw(); draw(); const f = !!HD.old, d = ctx.getImageData(0, 0, cvs.width, cvs.height).data; HD.old = null; Math.random = M; return [d, f]; };
  const F1 = fade(true), F2 = fade(false); wxPre = o;
  return JSON.stringify({ used, D: HD.cur ? HD.cur.D : 1, same: diff(A, B), again: diff(B, B2), without: diff(N, B), fade: diff(F1[0], F2[0]), fading: F1[1] }); })()`)"""
CASES = [[13, 'clear', 1, 1], [13, 'clear', 14, 2.4], [22, 'rain', 1, 1], [27, 'clear', 14, 1.1]]
ok = True; washed = 0
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME); E = []
    for a in CASES:
        c = b.new_context(viewport={'width': 1280, 'height': 720}); pg = c.new_page(); pg.on('pageerror', lambda e: E.append(str(e)))
        pg.add_init_script('window.requestAnimationFrame = () => 0'); pg.goto(f'file://{ROOT}/out/fulda-gap-86.html'); pg.wait_for_timeout(1000)
        r = json.loads(pg.evaluate(JS, a)); print(a, r); c.close(); washed += r['without'][0] > 1
        if not r['used'] or r['same'][0] > .1 or r['fade'][0] > .5: ok = False
    b.close()
if E or washed < 3: ok = False
print(f'{washed} of {len(CASES)} cases have a wash to compare', E or ''); print('PASS' if ok else 'FAIL')
