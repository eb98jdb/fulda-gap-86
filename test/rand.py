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
            r = await pg.evaluate(f"()=>__TD.ev('const o=[]; for(let k=0;k<3;k++){{ loadLevel({l}); o.push(SLOTS.length+\"/\"+FLANKS.length+\"/\"+Math.round(PATHS[0].len)+\"/\"+WAVES[2].map(g=>g[1]+g[2]).join(\"+\")); }} o.join(\" | \")')")
            print(l+1, r)
        print(errs); await b.close()
asyncio.run(main())
