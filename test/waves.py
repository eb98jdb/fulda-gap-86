import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await b.new_page(viewport={'width':640,'height':360})
        await pg.goto('file:///home/claude/fg/out/fulda-gap-86.html?level=1'); await pg.wait_for_timeout(1200)
        for li in [int(x) for x in sys.argv[1].split(',')]:
            r = await pg.evaluate(f"()=>{{__TD.loadLevel({li-1}); return __TD.WAVES.map(w=>w.map(g=>g[2]+g[1]).join('+')).join(' | ')}}")
            print(li, r)
        await b.close()
asyncio.run(main())
