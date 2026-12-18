from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--autoplay-policy=user-gesture-required'])
        ctx = await b.new_context(viewport={'width':1180,'height':820}, has_touch=True, is_mobile=True, user_agent='Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1')
        pg = await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html'); await pg.wait_for_timeout(800)
        print('before', await pg.evaluate("()=>__TD.ev('AU.ctx && AU.ctx.state')"))
        await pg.touchscreen.tap(300, 300); await pg.wait_for_timeout(600)
        print('after', await pg.evaluate("()=>__TD.ev('[AU.ctx && AU.ctx.state, AU.LITE, AU.MAXV, AU.rev.buffer.duration]')"), errs)
        await b.close()
asyncio.run(main())
