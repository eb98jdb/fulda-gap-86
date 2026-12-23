"""Every control on the battle screen can be reached: a tap in its middle finds that control and not something on top of it
(23 Dec: the radio log covered its own close button, and a road's wave marker lay over the sound button in mission 21, so
pressing it sent the first wave). iPhone and desktop screens, at the start of a mission, in battle, and with the log open."""
import sys
from fgpaths import ROOT, CHROME
from playwright.sync_api import sync_playwright
START = "loadLevel(%d, 5); newGame(); SCREEN = 'play'; G.paused = false; G.supply = 9e4; G.hintQ = []; UI.radioLog = false; UNL = unlockedAt(%d);"
FIGHT = """const TY = [...UNL.towers]; SLOTS.forEach((s, i) => { try { build(i, TY[i % TY.length]); } catch (e) { } }); startWave(); for (let n = 0; n < 240; n++) { G.lives = 20; update(1 / 30); }"""
LOG = "G.radioLog = [{ t: 1, from: 'SABRE 3', col: '#fff', text: 'Contact', at: null, pri: 1 }]; UI.radioLog = true;"
# markers out on the map may be under a control (that is right); a control may not be under anything
MISS = r"""(() => { draw(); draw(); const out = []; for (const h of UI.prev) { if (!h.fn || !h.id || h.id === 'logpanel' || /^(wave|igbt)\d/.test(h.id)) continue; const x = h.r ? h.cx : h.x + h.w / 2, y = h.r ? h.cy : h.y + h.h / 2; if (x < 0 || y < 0 || x > LW || y > LH) continue; const g = hitAt(x, y); if (g !== h) out.push(h.id + ' is under ' + (g && g.id)); } return out; })()"""
F = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME)
    for name, w, h, touch in (('iPhone', 844, 390, True), ('desktop', 1280, 720, False)):
        c = b.new_context(viewport={'width': w, 'height': h}, screen={'width': min(w, h), 'height': max(w, h)} if touch else None, is_mobile=touch, has_touch=touch)
        c.add_init_script('window.requestAnimationFrame = () => 0;'); pg = c.new_page(); pg.on('pageerror', lambda e: F.append(f'{name}: page error {str(e)[:160]}'))
        pg.goto(f'file://{ROOT}/out/fulda-gap-86.html'); pg.wait_for_timeout(900)
        ev = lambda s: pg.evaluate('s => __TD.ev(s)', s); ev(f'UI.touch = {str(touch).lower()}; 1'); n = 0
        for li in (0, 20):
            for what, js in (('start', START % (li, li)), ('battle', FIGHT), ('log', LOG)):
                ev('(() => {' + js + ' return 1; })()'); F += [f'{name}, mission {li + 1} {what}: {m}' for m in ev(MISS)]; n += ev('UI.prev.length')
        if n < 60: F.append(f'{name}: only {n} controls seen, so this checked nothing')
        c.close()
    b.close()
for f in F: print('  -', f)
print('PASS' if not F else 'FAIL'); sys.exit(1 if F else 0)
