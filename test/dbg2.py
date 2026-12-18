from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=7'); await pg.wait_for_timeout(1500)
        r = await pg.evaluate("""()=>{const T=__TD,G=T.G; G.supply=99999; T.build(3,'trench'); const t=G.towers[0]; 
          const e=spawnEnemy('hind',0,10); const nr=nearestRoad(t.rx,t.ry); e.P=PATHS[nr.path]; e.d=nr.s; T.update(1/60);
          const out=[feat('stingerCall'), t.stCd, e.vis, dist(e.x,e.y,t.rx,t.ry), TIMERS.length, G.radio.length];
          for(let i=0;i<60*9;i++){ e.d=nr.s; e.hp=999; T.update(1/60);} out.push(t.soldiers.map(s=>s.stinger+'/'+s.temp).join(','));
          return out}""")
        print(r, errs)
        await b.close()
asyncio.run(main())
