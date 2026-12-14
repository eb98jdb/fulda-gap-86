"""Screenshots of the HD build: python3 tools/blender/hd_shots.py OUTDIR MISSION [MISSION ...]   (missions 1-based)
For each mission: the whole battlefield at zoom 1, and close-ups at zoom 2.5 and 5, after a few seconds of play."""
import os, sys, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'test'))
from fgpaths import ROOT, CHROME
from playwright.sync_api import sync_playwright

OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
PAGE = 'file://' + os.path.join(ROOT, 'out', 'fulda-gap-86.html')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--allow-file-access-from-files'])
    for m in map(int, sys.argv[2:]):
        pg = b.new_page(viewport={'width': 1280, 'height': 720}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(PAGE); pg.wait_for_timeout(1500)
        pg.evaluate(f'__TD.ev("selectLevel({m - 1})")')
        for _ in range(60):
            if pg.evaluate('__TD.ev("!!(TERRAIN.hd && HDA.units)")'): break
            pg.wait_for_timeout(250)
        print(f'm{m}: map', pg.evaluate('__TD.ev("!!TERRAIN.hd")'), 'units', pg.evaluate('__TD.ev("!!HDA.units")'))
        pg.evaluate('__TD.newGame()'); pg.wait_for_timeout(300)
        pg.evaluate('''__TD.ev(`(() => { const s = SLOTS.slice(0, 6); const k = ['trench', 'ce', 'trench', 'arty', 'th', 'trench'];
            s.forEach((sl, i) => { G.supply = 9999; try { build(i, UNL.towers.has(k[i]) ? k[i] : 'trench'); } catch (e) {} }); })()`)''')
        if m == 3: pg.evaluate('__TD.ev("setWeather(\'rain\', true)")')   # mission 3 brings rain
        pg.evaluate('__TD.startWave()'); pg.wait_for_timeout(9000)
        pg.screenshot(path=f'{OUT}/m{m}_z1.png')
        tgt = pg.evaluate('__TD.ev("(() => { const e = G.enemies.find(e => e.hp > 0) || SLOTS[0]; return [e.x || e[0], e.y || e[1]]; })()")')
        for z in (2.5, 5):
            pg.evaluate(f'__TD.ev("(() => {{ ZOOM = {z}; CAM.x = {tgt[0]} - vw() / 2; CAM.y = {tgt[1]} - vh() / 2; }})()")')
            pg.wait_for_timeout(400); pg.screenshot(path=f'{OUT}/m{m}_z{z}.png')
        print(f'm{m}: errors', errs[:3]); pg.close()
    b.close()
