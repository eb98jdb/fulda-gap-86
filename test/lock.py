from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=1'); await pg.wait_for_timeout(1200)
        xy = await pg.evaluate("()=>{const G=__TD.G; G.hintQ=[]; const s=__TD.SLOTS[2]; camCentre(s[0],s[1]); return [s[0]-camX(), s[1]-camY()]}")
        await pg.wait_for_timeout(100)
        await pg.mouse.click(*xy); await pg.wait_for_timeout(200)
        await pg.mouse.move(xy[0]+46, xy[1]+46); await pg.wait_for_timeout(200)
        await pg.screenshot(path='test/l_build.png')
        await pg.evaluate("()=>{const G=__TD.G; G.supply=999; const t=__TD.build(2,'trench'); __TD.upgrade(t); G.menu={kind:'tower',tower:t}}")
        await pg.mouse.move(xy[0], xy[1]-64); await pg.wait_for_timeout(200)
        await pg.screenshot(path='test/l_tower.png')
        print(errs)
        await b.close()
asyncio.run(main())
