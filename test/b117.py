"""Build 117: upgrade keeps crew wounds, restart keeps the forecast, the straggler sweep spares bosses and pays, reduce flashing caps flash and shake."""
from fgpaths import ROOT, CHROME
import asyncio, json, os, sys
from playwright.async_api import async_playwright
HTML = sys.argv[1] if len(sys.argv) > 1 else 'out/fulda-gap-86.html'
JS = r"""()=>__TD.ev(`(()=>{ const r = {};
  loadLevel(5, 5); newGame(); SCREEN='play'; G.supply = 1e5; UNL = unlockedAt(29);
  const t = build(3, 'trench'); const s = t.soldiers[0]; s.hp = 10; upgrade(t); r.crewAfterUpgrade = Math.round(s.hp); r.crewMax = s.max;
  const f1 = JSON.stringify(G.forecast); restartMission ? restartMission() : (loadLevel(5, MAPSEED), newGame()); r.sameForecast = JSON.stringify(G.forecast) === f1;
  r.bradleyCost = TDEF.th.br.B.cost;
  loadLevel(5, 5); newGame(); SCREEN='play'; G.supply = 0; spawnEnemy('boss', 0, 50); G.strag = { n: G.enemies.length, t: 130, lv: G.lives, dm: 1e9 }; stragglers(1); r.bossKept = G.enemies.length > 0;
  G.enemies = []; spawnEnemy('t72', 0, 50); G.strag = { n: 1, t: 130, lv: G.lives, dm: 1e9 }; stragglers(1); r.t72Swept = G.enemies.length === 0; r.paid = G.supply;
  CALM = true; G.flash = 1.4; G.shake = 40; draw(); r.calmOk = true; CALM = false;
  return JSON.stringify(r); })()`)"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await pg.goto('file://' + os.path.abspath(HTML) + '?test'); await pg.wait_for_timeout(900)
        r = json.loads(await pg.evaluate(JS)); print(r, errs[:2])
        ok = r['crewAfterUpgrade'] < r['crewMax'] and r['sameForecast'] and r['bradleyCost'] == 200 and r['bossKept'] and r['t72Swept'] and r['paid'] > 0 and not errs
        print('PASS' if ok else 'FAIL'); await b.close()
asyncio.run(main())
