from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=10'); await pg.wait_for_timeout(1200)
        r = await pg.evaluate("""()=>{const T=__TD,G=T.G; G.hintQ=[]; for(let i=0;i<10;i++){const e=spawnEnemy(i<8?'inf':'bmp',0,500+i*3, (i%3-1)*4);} for(let i=0;i<10;i++)T.update(1/60);
          const e=G.enemies[2]; const s0=G.supply; G.abil.f111=0; T.cast('f111',e.x,e.y); camCentre(e.x,e.y);
          for(let i=0;i<60*6;i++){T.update(1/60); if(G.bonus&&!window.__s){window.__s=1; break;}} return [G.kills, G.supply-s0, G.bonus, G.bestStrike]}""")
        print(r); await pg.wait_for_timeout(100); await pg.screenshot(path='test/multi.png')
        await pg.evaluate("()=>{const G=__TD.G; G.stars=2; Object.assign(G.killsBy,{t72:3}); endGame('win')}"); await pg.wait_for_timeout(300); await pg.screenshot(path='test/multi_end.png')
        print(errs)
        await b.close()
asyncio.run(main())
