from fgpaths import ROOT, CHROME
import asyncio, base64, sys
from playwright.async_api import async_playwright
URL=f'file://{ROOT}/out/fulda-gap-86.html?level=11'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        await pg.goto(URL); await pg.wait_for_timeout(1500)
        for li in [int(a) for a in sys.argv[1:]]:
            d = await pg.evaluate(f"()=>{{__TD.loadLevel({li-1}); return TERRAIN.canvas.toDataURL()}}")
            open(f'test/terr{li}.png','wb').write(base64.b64decode(d.split(',')[1]))
        await b.close()
asyncio.run(main())
