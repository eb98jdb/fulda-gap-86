"""Turret steadiness (build 118): log a Shilka's turret angle every frame while it drives past soldiers and positions; report the biggest single-frame jumps and how often the turret swings direction."""
from fgpaths import ROOT, CHROME
import asyncio, json, os, sys
from playwright.async_api import async_playwright
HTML = sys.argv[1] if len(sys.argv) > 1 else 'out/fulda-gap-86.html'
JS = r"""()=>__TD.ev(`(()=>{ loadLevel(7, 5); newGame(); SCREEN='play'; G.supply=1e5; G.lives=99; UNL=unlockedAt(29); QUAL.tick=()=>{};
  SLOTS.forEach((s,k)=>{ if (k % 2 === 0) build(k, k % 4 ? 'trench' : 'th'); });
  for (const t of G.towers) for (const so of (t.soldiers||[])) so.hp = so.max = 1e6;
  const e = spawnEnemy('shilka', 0, 30); e.hp = e.maxHp = 1e7; const log = [];
  for (let i = 0; i < 30 * 40 && e.alive; i++) { const a0 = e.tang; update(1/30); log.push(angDiff(a0, e.tang)); }
  const big = log.filter(d => Math.abs(d) > .25).length, maxJ = Math.max(...log.map(Math.abs)); let rev = 0;
  for (let i = 1; i < log.length; i++) if (Math.abs(log[i]) > .01 && Math.abs(log[i-1]) > .01 && Math.sign(log[i]) !== Math.sign(log[i-1])) rev++;
  return JSON.stringify({ frames: log.length, maxJumpRad: +maxJ.toFixed(3), jumpsOver14deg: big, directionFlips: rev }); })()`)"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await pg.goto('file://' + os.path.abspath(HTML) + '?test'); await pg.wait_for_timeout(900)
        r = json.loads(await pg.evaluate(JS)); print(r, errs[:1])
        print('PASS' if r['maxJumpRad'] < .2 and not errs else 'FAIL'); await b.close()
asyncio.run(main())
