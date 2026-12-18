from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=5'); await pg.wait_for_timeout(1000)
        await pg.evaluate("()=>__TD.ev(`G.hintQ=[]; HINTS_OFF=true; G.lives=20; G.forecast=G.forecast.map(()=>'clear'); G.wave=5; startWave(); for(let i=0;i<300;i++) update(1/30); camCentre(1000, 600); detonateNuke(1000, 640);`)")
        for i,tm in enumerate([0.3, 0.9, 1.6, 3, 6, 12]):
            await pg.evaluate(f"()=>__TD.ev(`while (G.nukes[0].t < {tm}) update(1/30); G.flash=0; draw();`)")
            await pg.screenshot(path=f'test/nk{i}.png')
        print(errs); await b.close()
asyncio.run(main())
