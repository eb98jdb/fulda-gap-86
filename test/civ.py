from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=2'); await pg.wait_for_timeout(900)
        await pg.evaluate("()=>__TD.ev(`G.hintQ=[]; for(let i=0;i<900;i++) update(1/30); const c=CIV.L.find(c=>c.k==='car')||CIV.L[0]; setZoom(2); camCentre(c.x,c.y);`)"); await pg.wait_for_timeout(300)
        print(await pg.evaluate("()=>__TD.ev('CIV.L.map(c=>c.k).join()')"))
        await pg.screenshot(path='test/civ.png'); print(errs); await b.close()
asyncio.run(main())
