from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=10'); await pg.wait_for_timeout(1200)
        for lv in [1,2,3]:
            r = await pg.evaluate(f"""()=>{{const T=__TD; T.newGame(); const G=T.G; G.abilLv.mines={lv}; const q=pathAt(PATHS[0], 600); T.cast('mines', q.x, q.y); const n=G.mines.length; const e=spawnEnemy('t72',0,300); const t80=spawnEnemy('t80',0,240);
               for(let i=0;i<60*12;i++)T.update(1/60); return [n, G.mines.length, e.alive, Math.round(e.hp), t80.alive, Math.round(t80.hp)]}}""")
            print('lv', lv, r)
        print(errs)
        await b.close()
asyncio.run(main())
