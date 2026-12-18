from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=12'); await pg.wait_for_timeout(1200)
        xy = await pg.evaluate("()=>{const G=__TD.G; G.hintQ=[]; G.supply=9999; const t=__TD.build(7,'arty'); __TD.upgrade(t); __TD.upgrade(t); const s=__TD.SLOTS[7]; camCentre(s[0]+200,s[1]); G.menu={kind:'tower',tower:t}; return [s[0]-camX(), s[1]-camY()]}")
        await pg.wait_for_timeout(200)
        pos = await pg.evaluate("()=>menuPos(menuItems())")
        await pg.mouse.move(pos[0]+46, pos[1]-72); await pg.wait_for_timeout(250); await pg.screenshot(path='test/upg1.png')
        await pg.evaluate("()=>{__TD.G.menu=null}"); await pg.mouse.move(50+76-27, 666-23); await pg.wait_for_timeout(250); await pg.screenshot(path='test/upg2.png')
        await pg.evaluate("()=>{__TD.G.abilLv.f111=2}"); await pg.wait_for_timeout(250); await pg.screenshot(path='test/upg3.png')
        print(errs)
        await b.close()
asyncio.run(main())
