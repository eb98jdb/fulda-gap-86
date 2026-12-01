import asyncio, sys, json
from playwright.async_api import async_playwright
JS=open('/home/claude/fg/test/auto.js').read()
async def main():
    lv=[int(x) for x in sys.argv[1].split(',')] if len(sys.argv)>1 else range(1,16)
    skill=float(sys.argv[2]) if len(sys.argv)>2 else 1
    seeds=[int(x) for x in sys.argv[3].split(',')] if len(sys.argv)>3 else [7]
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await b.new_page(viewport={'width':640,'height':360})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/fg/out/fulda-gap-86.html?level=1'); await pg.wait_for_timeout(1200)
        await pg.evaluate("()=>{AU.setOn&&AU.setOn(false); window.requestAnimationFrame=()=>0;}")
        for li in lv:
            for sd in seeds:
                r = await pg.evaluate(JS, [li-1, sd, skill]); print(json.dumps(r), flush=True)
        print('ERRS', errs[:5])
        await b.close()
asyncio.run(main())
