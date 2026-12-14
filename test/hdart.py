"""HD art never changes a battle (bug of 14 Dec: the Blender M109's turret pivot moved where shells left the gun, and
golden replay m4 changed). Plays the same mission twice, classic art and HD art with hd/units.js loaded, and checks
every gun position fires from the same muzzle point, and that the HD units and mission 1 map actually loaded.

    python3 test/hdart.py          (build first; skips with PASS if this build has no hd/ folder)
"""
from fgpaths import ROOT, CHROME
import os, sys
from playwright.sync_api import sync_playwright

GAME = os.path.join(ROOT, 'out', 'fulda-gap-86.html')
PROBE = r"""() => { loadLevel(0, 5); newGame(); G.supply = 1e5; for (const k of ['arty', 'th', 'aa', 'ce']) UNL.towers.add(k);
  const out = []; ['arty', 'th', 'ce', 'aa', 'trench'].forEach((k, i) => { const t = build(i, k); if (t) { t.ang = 1.1; t.hullAng = .4; out.push(k + ':' + muzzle(t).map(v => v.toFixed(3)).join(',')); } });
  return out.join(' '); }"""

if not os.path.isdir(os.path.join(ROOT, 'out', 'hd')):
    print('no hd/ in this build: nothing to check'); print('PASS'); sys.exit(0)
ok = True
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--allow-file-access-from-files'])
    res = {}
    for q in ('?classic', ''):
        c = b.new_context(); pg = c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto('file://' + GAME + q); pg.wait_for_timeout(800)
        if not q:
            for _ in range(80):
                if pg.evaluate('__TD.ev("!!HDA.units")'): break
                pg.wait_for_timeout(250)
            if not pg.evaluate('__TD.ev("!!HDA.units")'): print('FAIL: hd/units.js never loaded'); ok = False
            pg.evaluate('__TD.ev("selectLevel(0)")')
            for _ in range(80):
                if pg.evaluate('__TD.ev("!!TERRAIN.hd")'): break
                pg.wait_for_timeout(250)
            if not pg.evaluate('__TD.ev("!!TERRAIN.hd")'): print('FAIL: the mission 1 HD map never loaded'); ok = False
        res[q] = pg.evaluate('__TD.ev(' + repr('(' + PROBE + ')()') + ')')
        if errs: print('FAIL: page errors', errs[:3]); ok = False
        c.close()
    b.close()
print('classic:', res['?classic']); print('hd:     ', res[''])
if res['?classic'] != res['']: print('FAIL: muzzles differ between classic and HD art'); ok = False
print('PASS' if ok else 'FAIL'); sys.exit(0 if ok else 1)
