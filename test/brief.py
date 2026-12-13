from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html'); await pg.wait_for_timeout(1000)
        for li in range(15):
            await pg.evaluate(f"()=>{{ __TD.selectLevel({li}); }}"); await pg.wait_for_timeout(250)
            await pg.screenshot(path=f'test/brief{li+1}.png')
        print(errs); await b.close()
asyncio.run(main())
