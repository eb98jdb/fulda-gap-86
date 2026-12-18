from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=4'); await pg.wait_for_timeout(1200)
        await pg.evaluate("()=>{const G=__TD.G; G.hintQ=[]; G.supply=12; G.kills=9}")
        x=1280-12-48-3*56+24
        await pg.mouse.click(x,36); await pg.wait_for_timeout(200); await pg.screenshot(path='test/rst1.png')
        print(await pg.evaluate("()=>[__TD.G.supply]"))
        await pg.mouse.click(x,36); await pg.wait_for_timeout(200)
        print(await pg.evaluate("()=>[__TD.G.supply, __TD.G.kills, __TD.LV]"), errs)
        await b.close()
asyncio.run(main())
