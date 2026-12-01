import asyncio, json
from playwright.async_api import async_playwright
JS=open('/home/claude/fg/test/auto.js').read()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/fg/out/fulda-gap-86.html?level=1'); await pg.wait_for_timeout(1200)
        for li in (8, 12):
            r = await pg.evaluate(JS, [li-1, 7, 1]); print(json.dumps(r)[:150])
        await pg.evaluate("()=>__TD.ev(`FIN.fromFinale=false; SCREEN='report';`)"); await pg.wait_for_timeout(600)
        await pg.screenshot(path='test/report.png'); print(errs); await b.close()
asyncio.run(main())
