from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width':1280,'height':720})
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(600)
        print(await pg.evaluate("""()=>{const T=__TD;T.G.supply=5000; const a=T.build(11,'arty');T.upgrade(a);T.upgrade(a);T.upgrade(a,'A');
          const e=spawnEnemy('t72',0,1100); const out=[]; for(let i=0;i<300;i++){T.update(1/60); if(i%60==0) out.push([Math.round(e.x),Math.round(e.y),Math.round(dist(a.x,a.y,e.x,e.y)), a.st.range, +a.cd.toFixed(2), G.proj.length, e.hp]);} return out;}"""))
        await b.close()
asyncio.run(main())
