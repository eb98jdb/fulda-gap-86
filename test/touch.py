from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        ctx = await b.new_context(viewport={'width':1280,'height':720}, has_touch=True, is_mobile=False)
        pg = await ctx.new_page()
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=10'); await pg.wait_for_timeout(1200)
        xy = await pg.evaluate("()=>{const G=__TD.G; G.hintQ=[]; const s=__TD.SLOTS[2]; camCentre(s[0],s[1]); return [s[0]-camX(), s[1]-camY()]}")
        await pg.wait_for_timeout(100)
        await pg.touchscreen.tap(*xy); await pg.wait_for_timeout(200)
        print('menu', await pg.evaluate("()=>__TD.G.menu&&__TD.G.menu.kind"))
        await pg.touchscreen.tap(xy[0]-46, xy[1]-46); await pg.wait_for_timeout(300)
        await pg.screenshot(path='test/touch1.png')
        print('after 1 tap towers', await pg.evaluate("()=>__TD.G.towers.length"))
        await pg.touchscreen.tap(xy[0]-46, xy[1]-46); await pg.wait_for_timeout(200)
        print('after 2 taps towers', await pg.evaluate("()=>__TD.G.towers.length"))
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(200)
        await pg.touchscreen.tap(840+132+148*0.25, 196+58); await pg.wait_for_timeout(200)
        print('music vol', await pg.evaluate("()=>AU.vol.music"))
        await pg.screenshot(path='test/touch_pause.png')
        print(errs)
        await b.close()
asyncio.run(main())
