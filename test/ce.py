from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=10'); await pg.wait_for_timeout(1000)
        r = await pg.evaluate("""()=>{ window.requestAnimationFrame=()=>0; return __TD.ev(`G.hintQ=[]; HINTS_OFF=true; G.lives=99; UNL=unlockedAt(LAST); G.supply=9999; G.forecast=G.forecast.map(()=>'clear');
          for (let i=0;i<4;i++) build(i,'ce'); const t=G.towers[0]; upgrade(t); upgrade(t); upgrade(t,'A'); const t2=G.towers[1]; upgrade(t2); upgrade(t2); upgrade(t2,'B');
          G.wave=4; startWave(); for(let i=0;i<900;i++) update(1/30);
          camCentre(t.x,t.y); setZoom(1.4); draw(); [G.towers.map(t=>t.type+t.level+(t.branch||'')).join(), (G.obst||[]).length, FLANKS.filter(f=>f.ditched).length+'/'+FLANKS.length, G.mines.filter(m=>m.ce).length, JSON.stringify(G.killsW)]`) }""")
        print(r); await pg.screenshot(path='test/ce.png'); print(errs); await b.close()
asyncio.run(main())
