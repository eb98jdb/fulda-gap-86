"""The status panel, top left, is kept as a picture and painted again only when something on it changes (28 Dec, performance). Checks that
the picture on screen is the panel as painted straight onto the screen, at several window sizes; that a changed number, a changed bar,
the pointer over a line, an alarm and a graphics reset each repaint it; and that nothing is repainted while nothing changes. Prints PASS or FAIL."""
from fgpaths import ROOT, CHROME
import json
from playwright.sync_api import sync_playwright
JS = r"""__TD.ev(`(() => { loadLevel(27, 7); newGame(); SCREEN = 'play'; HINTS_OFF = true; G.hintQ = []; G.wave = 3; G.countdown = 1e9; G.breachT = 0; for (let i = 0; i < 30; i++) { G.countdown = 1e9; update(1 / 30); }
  performance.now = () => 141.3716694115407;   /* no flicker: the sine is at its middle, the blink is off */
  UI.mx = UI.my = -99; UI.hover = null; draw(); draw(); let n = 0, last = null; const o = crtPaint; crtPaint = (c, ...a) => { n++; last = a; o(c, ...a); };
  const out = [];
  const same = () => { ctx.save(); const s = VIEW.s * VIEW.dpr; ctx.setTransform(s, 0, 0, s, VIEW.ox * VIEW.dpr, VIEW.oy * VIEW.dpr); CRT.pic.key = ''; const X = Math.ceil(12 * s + VIEW.ox * VIEW.dpr) + 1, Y = Math.ceil(12 * s + VIEW.oy * VIEW.dpr) + 1, w = Math.floor(330 * s) - 3, h = Math.floor((UI.crtR[3] - 12) * s) - 3;
    drawStatusCRT(); const A = ctx.getImageData(X, Y, w, h).data; o(ctx, ...last); ctx.fillStyle = 'rgba(125,255,154,' + (.015 + .01 * Math.sin(performance.now() / 90)) + ')'; ctx.fillRect(21, 21, 312, UI.crtR[3] - 30); const B = ctx.getImageData(X, Y, w, h).data; ctx.restore();
    let bad = 0, max = 0; for (let i = 0; i < A.length; i++) { const d = Math.abs(A[i] - B[i]); if (d > 3) bad++; if (d > max) max = d; } return [bad / A.length, max]; };
  const step = f => { n = 0; f(); draw(); return n; };
  draw(); out.push(['still', step(() => { }) + step(() => { }), 0], ['supply', step(() => { G.supply += 7; }), 1], ['kills', step(() => { G.kills++; }), 1], ['pointer', step(() => { UI.mx = 60; UI.my = 90; UI.hover = { id: 'wx' }; }), 1], ['pointer gone', step(() => { UI.mx = UI.my = -99; UI.hover = null; }), 1], ['few lives', step(() => { G.lives = 3; }), 1], ['pictures lost', step(() => { CANVAS_GUARD.last = -1e9; CANVAS_GUARD.rebuild('test'); }), 1]);
  const p = same(); crtPaint = o; return JSON.stringify([out, p]); })()`)"""
ok = True
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME)
    for w, h, d in ((1280, 720, 1), (1180, 820, 2), (1000, 500, 1.5)):
        c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=d); pg = c.new_page(); E = []; pg.on('pageerror', lambda e: E.append(str(e)))
        pg.add_init_script('window.requestAnimationFrame = () => 0'); pg.goto(f'file://{ROOT}/out/fulda-gap-86.html'); pg.wait_for_timeout(1200)
        out, (bad, mx) = json.loads(pg.evaluate(JS)); wrong = [x for x in out if x[1] != x[2]]
        if wrong or bad > .002 or E: ok = False
        print(f'{w}x{h} at {d}: {bad * 100:.3f}% of the values differ (most {mx}); repaints {out}', E or ''); c.close()
    b.close()
print('PASS' if ok else 'FAIL')
