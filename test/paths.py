from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=12'); await pg.wait_for_timeout(1200)
        for (ab, lv) in [('a10',1),('a10',2),('a10',3),('f111',1),('f111',2),('f111',3)]:
            r = await pg.evaluate(f"""()=>{{const T=__TD; T.newGame(); const G=T.G; G.hintQ=[]; FOW.on=false; for(let i=0;i<12;i++) spawnEnemy(i%3?'bmp':'t72', 0, 300+i*20); for(let i=0;i<30;i++)T.update(1/60); const e=G.enemies[5];
              G.abilLv.{ab}={lv}; G.abil.{ab}=0; const k0=G.kills; const ok=T.cast('{ab}', e.x, e.y); for(let i=0;i<60*10;i++)T.update(1/60); return [abName('{ab}'), ok, G.kills-k0, G.air.map(a=>a.k).join()]}}""")
            print(ab, lv, r)
        await pg.evaluate("()=>{__TD.G.abilLv.a10=2; __TD.G.abilLv.f111=1}"); await pg.mouse.move(50-27, 666-23); await pg.wait_for_timeout(250); await pg.screenshot(path='test/paths1.png')
        print(errs[:5])
        await b.close()
asyncio.run(main())
