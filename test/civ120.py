"""Build 120: civilians are never targets, artillery splash and Soviet fire each cost a life (one a wave at most in missions 1 to 4, 24 Dec), hit cars stop and their people run."""
from fgpaths import ROOT, CHROME
import asyncio, json, os, sys
from playwright.async_api import async_playwright
HTML = sys.argv[1] if len(sys.argv) > 1 else 'out/fulda-gap-86.html'
JS = r"""()=>__TD.ev(`(()=>{ const r = {}; loadLevel(1, 5); newGame(); SCREEN='play'; G.supply=1e5; G.lives=20; UNL=unlockedAt(1); G.hintQ=[]; HINTS_OFF=true; QUAL.tick=()=>{};
  CIV.reset(); const P = PATHS[0];
  for (let i = 0; i < 6; i++) CIV.L.push({ k: 'walk', P, d: P.len * .3 + i * 12, lane: 15, spd: 0, ph: 0, pal: 0 });
  CIV.L.push({ k: 'car', P, d: P.len * .5, lane: -7, spd: 0, pal: 1, st: 'drive' });
  CIV.update(1/30); const w = CIV.L[0], car = CIV.L[6];
  // nothing that picks targets ever sees them: they are in no target list
  const lists = [G.enemies, friendlySoldiers(), zsuTargets().map(v => v.u), G.towers];
  r.inTargetLists = lists.some(l => l.some(x => CIV.L.includes(x) || CIV.R.includes(x)));
  const l0 = G.lives; FX.explode(w.x, w.y, 1.2); r.livesLostArty = l0 - G.lives; G.wave = 2;   // a NATO shell lands among them
  const l1 = G.lives; const t = spawnEnemy('t72', 0, 0); const live = CIV.L.find(c => c.k === 'walk' && c.st !== 'gone') || CIV.R[0]; if (live) { t.x = live.x; t.y = live.y; } CIV.update(1/30); r.livesLostCrush = l1 - G.lives;
  const n0 = CIV.R.length, d0 = G.civDead || 0; FX.explode(car.x + 4, car.y, .8); r.carStopped = car.st === 'wreck'; r.runners = CIV.R.length - n0 + (G.civDead || 0) - d0;
  r.civDead = G.civDead; r.amber = CIV.near(car.x, car.y, 80);
  return JSON.stringify(r); })()`)"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await pg.goto('file://' + os.path.abspath(HTML) + '?test'); await pg.wait_for_timeout(900)
        r = json.loads(await pg.evaluate(JS)); print(r, errs[:1])
        ok = not r['inTargetLists'] and r['livesLostArty'] >= 1 and r['livesLostCrush'] >= 1 and r['carStopped'] and r['runners'] >= 1 and not errs
        print('PASS' if ok else 'FAIL'); await b.close()
asyncio.run(main())
