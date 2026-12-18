from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=15'); await pg.wait_for_timeout(1000)
        await pg.mouse.click(640,360); await pg.wait_for_timeout(300)
        await pg.evaluate("()=>__TD.ev('AU.init(); startFinale()')"); await pg.wait_for_timeout(3000)
        print(await pg.evaluate("()=>__TD.ev('[SYNTHW.playing, MUSIC.playing, SYNTHW.step, AU.ctx.state]')"))
        await pg.evaluate("()=>__TD.ev('startCredits(); SYNTHW.step=16*40')"); await pg.wait_for_timeout(4000)
        print(await pg.evaluate("()=>__TD.ev('[SYNTHW.playing, SYNTHW.step]')"))
        await pg.evaluate("()=>__TD.ev(\"titleInit('title')\")"); await pg.wait_for_timeout(3500)
        print(await pg.evaluate("()=>__TD.ev('[SYNTHW.playing, MUSIC.playing]')"), errs); await b.close()
asyncio.run(main())
