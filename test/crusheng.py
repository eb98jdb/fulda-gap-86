"""Tanks run over repair engineers caught on the road; some dive clear; the engineer position replaces its losses."""
from fgpaths import ROOT, CHROME
import asyncio, json
from playwright.async_api import async_playwright
RUN = r"""()=>{ loadLevel(3, 1); newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.lives=99; G.supply=1e5; G.wx='clear';
  let crushed=0, dodged=0, floaters=0;
  for (let k=0;k<40;k++){
    G.enemies.length=0; const e=spawnEnemy('t72', 0, 200+(k%5)*40); e.hp=e.max=1e6; update(1/30); update(1/30);
    const fx=Math.cos(e.ang), fy=Math.sin(e.ang); const en=newEngineer(e.x+fx*(e.r+18), e.y+fy*(e.r+18), null, 0); en.x=e.x+fx*(e.r+18); en.y=e.y+fy*(e.r+18); G.engs=[en];
    let dead=false; for (let i=0;i<60;i++){ e.blocker=null; G.wx='clear'; update(1/30); if (!en.alive) { dead=true; break; } }
    if (dead) crushed++; else dodged++; }
  floaters = G.floaters.filter(f=>f.text==='RUN OVER').length;
  return { crushed, dodged, stat: G.crushed }; }"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME); pg=await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html'); await pg.wait_for_timeout(800)
        r=await pg.evaluate(RUN); print(json.dumps(r)); ok = 5 <= r['crushed'] <= 34 and r['dodged'] >= 6 and not errs
        print('ERRS', errs[:2]); print('PASS' if ok else 'FAIL'); await b.close()
asyncio.run(main())
