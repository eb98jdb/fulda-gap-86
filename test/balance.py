# balance survey: the bot plays each mission with several seeds; prints result, lives left, positions lost
import asyncio, sys, json
from playwright.async_api import async_playwright
JS = open('/home/claude/fg/test/auto.js').read()
async def main():
    levels = [int(x) for x in sys.argv[1].split(',')]; seeds = [int(x) for x in (sys.argv[2] if len(sys.argv) > 2 else '3,7').split(',')]
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg = await b.new_page(viewport={'width': 1280, 'height': 720})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await pg.goto('file:///home/claude/fg/out/fulda-gap-86.html?level=1'); await pg.wait_for_timeout(1000)
        for li in levels:
            row = []
            for sd in seeds:
                if len(sys.argv) > 3 and sys.argv[3] == 'halo': await pg.evaluate("()=>__TD.ev('HALO.chance = 1')")
                r = await pg.evaluate(JS, [li - 1, sd, 1]); row.append(f"{'W' if r['end'] == 'win' else 'L'}{r['lives']:>2}/{r.get('lost', 0)}")
            print(li, ' '.join(row), flush=True)
        print('ERRS', errs[:3])
asyncio.run(main())
