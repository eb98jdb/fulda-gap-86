from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=15'); await pg.wait_for_timeout(1000)
        await pg.evaluate("()=>__TD.ev('startFinale()')"); await pg.wait_for_timeout(4000); await pg.screenshot(path='shots/finale_a.png')
        await pg.wait_for_timeout(6500); await pg.screenshot(path='shots/finale_b.png')
        await pg.mouse.click(640,360); await pg.wait_for_timeout(9000); await pg.screenshot(path='shots/credits_a.png')
        await pg.evaluate("()=>__TD.ev('FIN.ct=40')"); await pg.wait_for_timeout(300); await pg.screenshot(path='shots/credits_b.png')
        print(await pg.evaluate("()=>__TD.screen"), errs); await b.close()
asyncio.run(main())
