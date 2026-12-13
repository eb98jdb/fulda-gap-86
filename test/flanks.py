from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=1'); await pg.wait_for_timeout(1000)
        for l in range(15):
            print(l+1, await pg.evaluate(f"()=>__TD.ev('loadLevel({l}); [BASE_PATHS, FLANKS.length, FLANKS.map(f=>Math.round(f.b.d-f.a.d)+\"/\"+Math.round(dist(f.a.x,f.a.y,f.b.x,f.b.y))).join(\" \")]')"))
        print(errs); await b.close()
asyncio.run(main())
