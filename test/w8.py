from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=11'); await pg.wait_for_timeout(9000)
        print(await pg.evaluate("()=>[__TD.G.wx, JSON.stringify(WXV)]"))
        await pg.screenshot(path='test/w8.png'); print(errs)
        await b.close()
asyncio.run(main())
