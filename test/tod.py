from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        for lv, wave in [(1,0),(4,7),(7,8),(13,9)]:
            await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level={lv}'); await pg.wait_for_timeout(900)
            await pg.evaluate(f"()=>__TD.ev(`G.hintQ=[]; G.lives=999; G.wave={wave}; G.waveClock=60; WXV.night=0; for(let i=0;i<60;i++) update(1/30);`)"); await pg.wait_for_timeout(300)
            print(lv, await pg.evaluate("()=>__TD.ev('JSON.stringify(todGrade())')"))
            await pg.screenshot(path=f'test/tod{lv}.png')
        print(errs); await b.close()
asyncio.run(main())
