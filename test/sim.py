from fgpaths import ROOT, CHROME
import asyncio, sys
from playwright.async_api import async_playwright
LV=sys.argv[1]; SECS=int(sys.argv[2]); ZM=sys.argv[3] if len(sys.argv)>3 else '1'; EXTRA=sys.argv[4] if len(sys.argv)>4 else ''
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level={LV}'); await pg.wait_for_timeout(1200)
        await pg.evaluate("()=>__TD.ev(`G.hintQ=[]; G.lives=999; G.supply=0; "+EXTRA+"`)")
        for w in range(SECS//15):
            await pg.evaluate("()=>__TD.ev(`if (waveReady()) startWave(); for(let i=0;i<450;i++) update(1/30);`)")
        await pg.evaluate(f"()=>__TD.ev('setZoom({ZM}); camCentre(WW/2,WH/2)')"); await pg.wait_for_timeout(500)
        await pg.screenshot(path=f'test/sim{LV}.png')
        print(await pg.evaluate("()=>__TD.ev('[G.wave, G.enemies.length, G.lives, FLANKS.map(f=>f.used).join(), G.diverted||0, FOW.on]')"), errs[:3])
        await b.close()
asyncio.run(main())
