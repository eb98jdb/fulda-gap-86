from fgpaths import ROOT, CHROME
import asyncio, sys
from playwright.async_api import async_playwright
LV = sys.argv[1] if len(sys.argv)>1 else '12'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level={LV}'); await pg.wait_for_timeout(1500)
        print(await pg.evaluate("()=>__TD.ev('[WW,WH,MS,SLOTS.length,PATHS.length, PATHS.map(p=>Math.round(p.len)).join()]')"))
        await pg.evaluate("()=>__TD.ev('G.hintQ=[]; UNL=unlockedAt(14); setZoom(0)')"); await pg.wait_for_timeout(400)
        await pg.screenshot(path='test/zoom_out.png')
        await pg.mouse.move(640,360); 
        for i in range(8): await pg.mouse.wheel(0,-120); await pg.wait_for_timeout(30)
        await pg.wait_for_timeout(300); print(await pg.evaluate("()=>__TD.ev('[ZOOM, camX(), camY()]')"))
        await pg.screenshot(path='test/zoom_in.png')
        # click a slot while zoomed: open build menu
        s = await pg.evaluate("()=>__TD.ev('const s=SLOTS.find(s=>sX(s[0])>200&&sX(s[0])<1080&&sY(s[1])>150&&sY(s[1])<600); s?[sX(s[0]),sY(s[1])]:null')")
        print('slot', s)
        if s: await pg.mouse.click(s[0], s[1]); await pg.wait_for_timeout(300); print(await pg.evaluate("()=>__TD.ev('G.menu && G.menu.kind')"))
        await pg.screenshot(path='test/zoom_menu.png'); print(errs)
        await b.close()
asyncio.run(main())
