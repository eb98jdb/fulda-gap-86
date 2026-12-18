from fgpaths import ROOT, CHROME
import asyncio, sys
from playwright.async_api import async_playwright
URL=f'file://{ROOT}/out/fulda-gap-86.html'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        pg.on('pageerror', lambda e: errs.append('PAGEERROR: '+str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(1500)
        await pg.screenshot(path='test/c_title.png')
        await pg.mouse.click(640,536); await pg.wait_for_timeout(400)
        await pg.screenshot(path='test/c_select.png')
        await pg.evaluate("()=>{__TD.PROGRESS.all=true}")
        await pg.mouse.click(126+9*0+208*4+90, 100+172+80); await pg.wait_for_timeout(600)
        await pg.screenshot(path='test/c_brief.png')
        for li in range(15):
            r = await pg.evaluate(f"""()=>{{const T=__TD; T.selectLevel({li}); T.newGame(); const G=T.G; G.supply=99999;
              const S=T.SLOTS; return [S.length, T.PATHS.length, T.WAVES.length, T.WAVES.map(w=>w.reduce((a,g)=>a+g[2],0)).join(',')]}}""")
            print(li+1, r)
            await pg.wait_for_timeout(300)
            await pg.screenshot(path=f'test/c_l{li+1}.png')
        print('ERRS', errs[:10])
        await b.close()
asyncio.run(main())
