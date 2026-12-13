from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        for args in [[], ['--enable-gpu-rasterization','--ignore-gpu-blocklist']]:
            b = await p.chromium.launch(executable_path=CHROME, args=args)
            pg = await b.new_page(viewport={'width':1280,'height':720})
            await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=10'); await pg.wait_for_timeout(1000)
            t = await pg.evaluate("""()=>{const G=__TD.G; const m=()=>{let t0=performance.now(); for(let i=0;i<40;i++) __TD.draw(); return +((performance.now()-t0)/40).toFixed(2)};
              const base=m(); G.thermT=20; THERM.mode='comp'; const gpu=m(); THERM.mode='lut'; const cpu=m(); THERM.mode='comp'; return {base,gpu,cpu}}""")
            print(args, t)
            await b.close()
asyncio.run(main())
