from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        for lv in (1, 9):
            await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level={lv}'); await pg.wait_for_timeout(900)
            print(lv, await pg.evaluate("()=>__TD.ev(`G.hintQ=[]; AMB.trainT=0; update(1/30); AMB.train.x = WW*0.6; for(let i=0;i<10;i++) update(1/30); setZoom(2); camCentre(AMB.train.x+120, railY(Math.floor(AMB.train.x/2))*2); AMB.train.load.join()`)"))
            await pg.wait_for_timeout(300); await pg.screenshot(path=f'test/train{lv}.png')
        print(errs); await b.close()
asyncio.run(main())
