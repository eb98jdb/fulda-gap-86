from fgpaths import ROOT, CHROME
import sys, asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]
        pg.on('console', lambda m: errs.append(m.type+': '+m.text) if m.type in ('error','warning') else None)
        pg.on('pageerror', lambda e: errs.append('PAGEERROR: '+str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html')
        await pg.wait_for_timeout(2500)
        await pg.screenshot(path='test/title.png')
        print('\n'.join(errs[:20]))
        await b.close()
asyncio.run(main())
