import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg = await b.new_page(viewport={'width':1280,'height':720}); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/fg/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(1200)
        res = await pg.evaluate(open(sys.argv[1] if len(sys.argv)>1 else 'test/overlap.js').read())
        import re, collections
        print(len(res), 'issues')
        groups=collections.OrderedDict()
        for r in res:
            lab, msg = r.split(': ',1)
            groups.setdefault(msg, []).append(lab)
        for msg, labs in groups.items(): print(f'  [{len(labs)}x] {msg}   e.g. {labs[0]}')
        print('ERRS', errs[:5]); await b.close()
asyncio.run(main())
