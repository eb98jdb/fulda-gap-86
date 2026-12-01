import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/fg/out/fulda-gap-86.html?level=1'); await pg.wait_for_timeout(1000)
        await pg.evaluate("()=>__TD.ev(`titleInit('select')`)"); await pg.wait_for_timeout(500); await pg.screenshot(path='test/sel.png')
        for l in range(16,21):
            await pg.goto(f'file:///home/claude/fg/out/fulda-gap-86.html?level={l}'); await pg.wait_for_timeout(900)
            await pg.evaluate("()=>__TD.ev(`G.hintQ=[]; setZoom(0)`)"); await pg.wait_for_timeout(400); await pg.screenshot(path=f'test/new{l}.png')
            print(l, await pg.evaluate("()=>__TD.ev('[LEVELS[LV].name, WW, PATHS.length, SLOTS.length, FLANKS.length, WAVES.length]')"))
        print(errs); await b.close()
asyncio.run(main())
