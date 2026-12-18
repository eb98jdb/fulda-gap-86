from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
from PIL import Image
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=10'); await pg.wait_for_timeout(1200)
        r = await pg.evaluate("""()=>{const T=__TD,G=T.G; G.supply=9999; G.hintQ=[]; FOW.on=false; const t=T.build(5,'trench'); camCentre(t.x,t.y);
          G.abil.chinook=0; const ok=T.cast('chinook', t.x, t.y); for(let i=0;i<60*10;i++){T.update(1/60); if(G.jeeps.length) break;} for(let i=0;i<30;i++)T.update(1/60);
          return [ok, G.jeeps.length, t.boost&&t.boost.w, t.soldiers.map(s=>s.law||0).join()]}""")
        print('chinook', r)
        await pg.wait_for_timeout(100); await pg.screenshot(path='test/j1.png')
        # select jeep by clicking it
        xy = await pg.evaluate("()=>{const j=__TD.G.jeeps[0]; return [j.x-camX(), j.y-camY()]}")
        await pg.mouse.click(*xy); await pg.wait_for_timeout(150)
        await pg.mouse.click(xy[0]+200, xy[1]-60); await pg.wait_for_timeout(150)
        r = await pg.evaluate("()=>{const j=__TD.G.jeeps[0]; return [!!__TD.G.jeepSel, Math.round(j.tx-j.x), Math.round(j.ty-j.y)]}")
        print('drive order', r)
        await pg.wait_for_timeout(600); await pg.screenshot(path='test/j2.png')
        r = await pg.evaluate("""()=>{const T=__TD,G=T.G; const t=G.towers[0]; for(let k=0;k<4;k++){const e=spawnEnemy('t72',0,10); const nr=nearestRoad(t.rx,t.ry); e.P=PATHS[nr.path]; e.path=nr.path; e.d=Math.max(0,nr.s-60-k*20);} 
           for(let i=0;i<60*3;i++)T.update(1/60); const req=!!G.apReq; return [req, G.radio.slice(-3).map(m=>m.text).join(' | ')]}""")
        print('apache request', r)
        await pg.keyboard.press('7'); await pg.wait_for_timeout(100)
        r = await pg.evaluate("()=>{const G=__TD.G; for(let i=0;i<60*8;i++)__TD.update(1/60); return [G.air.filter(a=>a.k==='apache').map(a=>a.st).join(), G.kills, G.jeeps.map(j=>j.kills+':'+Math.round(j.hp)).join()]}")
        print('apache', r)
        await pg.mouse.click(12+56, 620); await pg.wait_for_timeout(200); await pg.screenshot(path='test/j3.png')
        print('radioMin', await pg.evaluate("()=>UI.radioMin"), errs[:5])
        await b.close()
asyncio.run(main())
