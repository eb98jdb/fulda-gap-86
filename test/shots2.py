from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=1'); await pg.wait_for_timeout(1000)
        J = lambda s: pg.evaluate("()=>{ window.requestAnimationFrame=()=>0; return __TD.ev(`"+s+"`) }")
        await J("loadLevel(20, 4242); SCREEN='brief'; draw();"); await pg.screenshot(path='test/s_brief21.png')
        await J("newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; const e=spawnEnemy('btr70',0,400); e.vis=true; camCentre(e.x,e.y); G.cards=[{type:'btr70',t:9},{type:'hip',t:9},{type:'sa8',t:9}]; G.sel={kind:'enemy',ref:e}; draw();"); await pg.screenshot(path='test/s_card.png')
        await J("const g=G; g.kills=0; g.killsBy={}; for(const k of KILL_ORDER){ g.killsBy[k]=3; g.kills+=3; } g.stars=2; g.lives=12; SCREEN='win'; makePaper('win'); draw();"); await pg.screenshot(path='test/s_paper.png')
        await J("G.paper.closed=true; draw();"); await pg.screenshot(path='test/s_win.png')
        print('ERRS', errs); await b.close()
asyncio.run(main())
