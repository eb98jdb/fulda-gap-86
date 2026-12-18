from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=1'); await pg.wait_for_timeout(1200)
        await pg.evaluate("()=>{const G=__TD.G; G.hintQ=[]; G.abil.mines=12;}")
        await pg.keyboard.type('idkfa'); await pg.wait_for_timeout(1500)
        print(await pg.evaluate("()=>[__TD.G.supply, __TD.G.speed, __TD.UNL.maxLv, [...__TD.UNL.abil].join(), __TD.G.radio.map(m=>m.text).join(' | ')]"))
        await pg.screenshot(path='test/cheat.png'); print(errs)
        await b.close()
asyncio.run(main())
