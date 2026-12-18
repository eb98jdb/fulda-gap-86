from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=1'); await pg.wait_for_timeout(1000)
        r = await pg.evaluate("""()=>__TD.ev(`startEndless(); SCREEN='play'; G.hintQ=[]; G.supply=9999; SLOTS.slice(0,6).forEach((s,i)=>build(i,'th')); G.abilLv.f111=3; G.nukeUsed=true; toggleAim('f111'); const a1=G.aim;
          G.abil.mines=0; toggleAim('mines'); const a2=G.aim; const t=G.towers[0]; onClick(sX(t.x), sY(t.y)); [a1, a2, G.aim, G.menu && G.menu.kind]`)""")
        print(r, errs)
        await pg.evaluate("()=>__TD.ev(`G.menu=null; toggleAim('mines'); draw();`)"); await pg.wait_for_timeout(300); await pg.screenshot(path='test/aim.png'); await b.close()
asyncio.run(main())
