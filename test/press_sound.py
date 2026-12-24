"""Real mouse and real sound. A button is pressed only when the press and the release are both on it (dragging a volume
slider and letting go over MISSIONS used to quit the battle), the Effects slider stays where it is put after a radio
message, and with every slider at zero the game is silent, rain and wind included.

    python3 test/press_sound.py     (build first: ./build.sh)
"""
from fgpaths import ROOT, CHROME
import os, sys
from playwright.sync_api import sync_playwright

PAGE = 'file://' + os.path.join(ROOT, 'out', 'fulda-gap-86.html')
START = "() => { AU.init(); PROGRESS.all = true; loadLevel(9, 1234); newGame(); G.paused = %s; }"
SPOT = """id => { const h = UI.hits.find(q => q.id === id), r = cvs.getBoundingClientRect();
  return [r.left + VIEW.ox + (h.x + h.w / 2) * VIEW.s, r.top + VIEW.oy + (h.y + h.h / 2) * VIEW.s]; }"""
WAIT = "const w = ms => new Promise(r => setTimeout(r, ms));"


def main():
    F = []
    with sync_playwright() as p:
        kw = {'args': ['--autoplay-policy=no-user-gesture-required']}
        if CHROME: kw['executable_path'] = CHROME
        b = p.chromium.launch(**kw); pg = b.new_page(viewport={'width': 1280, 'height': 720}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200])); pg.goto(PAGE); pg.wait_for_timeout(1200)

        pg.evaluate(START % 'true'); pg.wait_for_timeout(800)
        a, q = pg.evaluate(SPOT, 'vol_music'), pg.evaluate(SPOT, 'p_quit')
        pg.mouse.move(*a); pg.wait_for_timeout(200); pg.mouse.down(); pg.mouse.move(*q, steps=8); pg.wait_for_timeout(200); pg.mouse.up(); pg.wait_for_timeout(300)
        if pg.evaluate('() => SCREEN') != 'play': F.append('letting go of a slider over MISSIONS left the battle')
        if pg.evaluate('() => AU.vol.music') > .01: F.append('the slider did not follow the drag')
        pg.evaluate(START % 'true'); pg.wait_for_timeout(500); pg.mouse.move(*pg.evaluate(SPOT, 'p_quit')); pg.wait_for_timeout(200); pg.mouse.down(); pg.wait_for_timeout(100); pg.mouse.up(); pg.wait_for_timeout(300)
        if pg.evaluate('() => SCREEN') != 'select': F.append('a plain click on MISSIONS no longer works')

        pg.evaluate(START % 'false'); pg.evaluate("() => AU.setVol('fx', .8)"); pg.wait_for_timeout(500)
        g = pg.evaluate("async () => { " + WAIT + " AU.radio(40); await w(200); AU.setVol('fx', 0); await w(4500); return AU.gFx.gain.value; }")
        if g > .01: F.append('Effects at zero came back to %.2f after a radio message' % g)

        m = pg.evaluate("async () => { " + WAIT + """ for (const k of ['music', 'fx', 'radio', 'animal']) AU.setVol(k, 0); AU.weather(1, 1); await w(3500);
            const an = AU.ctx.createAnalyser(), d = new Float32Array(2048); an.fftSize = 2048; AU.master.connect(an);
            const peak = async n => { let m = 0; for (let i = 0; i < n; i++) { AU.weather(1, 1); an.getFloatTimeDomainData(d); for (const v of d) m = Math.max(m, Math.abs(v)); await w(20); } return m; };
            const quiet = await peak(50); AU.setVol('fx', .8); await w(600); return [quiet, await peak(50)]; }""")
        if m[0] > .002: F.append('every slider at zero, yet the peak is %.3f' % m[0])
        if m[1] < .01: F.append('no rain with Effects up: the check proves nothing (%.3f)' % m[1])
        b.close()
    print('peaks', [round(x, 4) for x in m]); print('ERRS', errs[:3])
    for f in F: print('  ' + f)
    print('PASS' if not F and not errs else 'FAIL'); sys.exit(1 if F or errs else 0)


if __name__ == '__main__':
    main()
