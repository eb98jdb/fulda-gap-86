import asyncio, json
from playwright.async_api import async_playwright
JS=open('/home/claude/fg/test/auto.js').read()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/fg/out/fulda-gap-86.html?level=1'); await pg.wait_for_timeout(1200)
        r = await pg.evaluate(JS, [6, 7, 1]); print(json.dumps(r)[:120])
        print(await pg.evaluate("()=>__TD.ev('[SCREEN, !!G.paper, G.paper && G.paper.head, (G.newMedals||[]).map(m=>m.name).join(), missionCode()]')"))
        await pg.wait_for_timeout(1500); await pg.screenshot(path='test/paper.png')
        await pg.evaluate("()=>__TD.ev(`G.paper.closed=true; FIN.fromFinale=false; SCREEN='report'; UI.medals=true;`)"); await pg.wait_for_timeout(500); await pg.screenshot(path='test/medals.png')
        await pg.evaluate("()=>__TD.ev(`UI.medals=false; loadLevel(4, parseInt('K3F9',36)); const a=SLOTS.map(s=>s.join()).join(); loadLevel(4, parseInt('K3F9',36)); window.__same = a===SLOTS.map(s=>s.join()).join(); titleInit('brief');`)"); await pg.wait_for_timeout(500)
        print('same layout from code:', await pg.evaluate("()=>__TD.ev('[window.__same, missionCode()]')")); await pg.screenshot(path='test/brief_code.png')
        print(errs); await b.close()
asyncio.run(main())
