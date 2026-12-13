from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=14'); await pg.wait_for_timeout(1000)
        await pg.evaluate("()=>__TD.ev(`G.hintQ=[]; KILL_ORDER.forEach((k,i)=>G.killsBy[k]=10+i*7); G.kills=400; G.stars=2; G.bonus=809; G.bestStrike=21; SCREEN='win';`)")
        await pg.wait_for_timeout(300); await pg.mouse.move(658, 425); await pg.wait_for_timeout(300)
        print(await pg.evaluate("()=>__TD.ev('[UI.mx,UI.my, UI.hover && UI.hover.id, UI.prev.filter(h=>h.id && String(h.id).startsWith(\"kr_\")).length]')")); await pg.screenshot(path='test/endrow.png'); print(errs); await b.close()
asyncio.run(main())
