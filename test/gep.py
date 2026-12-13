from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=10'); await pg.wait_for_timeout(1200)
        r = await pg.evaluate("""()=>{const T=__TD,G=T.G; G.supply=99999; G.hintQ=[]; const t=T.build(5,'aa'); T.upgrade(t);T.upgrade(t);T.upgrade(t,'B');
          const nr=nearestRoad(t.x,t.y); const e=spawnEnemy('hind',nr.path,nr.s); e.hp=e.max=99999; const seq=[]; let last=t.gb;
          for(let i=0;i<60*3;i++){T.update(1/60); if(t.gb!==last){seq.push(t.gb); last=t.gb;}} return [seq.slice(0,10).join(','), seq.length]}""")
        print(r, errs)
        await b.close()
asyncio.run(main())
