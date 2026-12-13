from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width':1280,'height':720}); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(600)
        await pg.evaluate("""()=>{const T=__TD;T.G.supply=5000; const a=T.build(11,'arty');T.upgrade(a);T.upgrade(a);T.upgrade(a,'A'); const b=T.build(7,'arty');
          camCentre(SLOTS[11][0]+120,SLOTS[11][1]); spawnEnemy('t72',0,1450); spawnEnemy('bmp',1,1400);
          let n=0; while(n<600 && !(a.recoil>0.85)){T.update(1/60);n++;} for(let i=0;i<4;i++)T.update(1/60); T.draw();}""")
        await pg.screenshot(path='test/arty.png'); print(errs); await b.close()
asyncio.run(main())
