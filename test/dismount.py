from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=1'); await pg.wait_for_timeout(1000)
        for li in [19, 5]:
            r = await pg.evaluate("""(li)=>{ window.requestAnimationFrame=()=>0; return __TD.ev(`loadLevel(${li}, 777); newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.lives=99; G.supply=9999; SLOTS.slice(0,6).forEach((s,i)=>build(i,'trench'));
              for(let i=0;i<6;i++){ const e=spawnEnemy(i%2?'btr70':'bmp', i%PATHS.length, 20+i*30); e.dis={at:e.P.len*(.25+i*.05), n:3}; }
              let shot=0, out=[]; for(let i=0;i<30*40;i++){ update(1/30); if(!shot && G.footRoutes && G.footRoutes.length>=2){ shot=1; const f=G.footRoutes[0].pts; setZoom(1.4); camCentre(f[0][0],f[0][1]); draw(); } }
              const inf=G.killsBy.inf||0; 'L'+(${li}+1)+' routes='+(G.footRoutes?G.footRoutes.length:0)+' dismounted='+G.enemies.filter(e=>e.dismounted).length+' infKilled='+inf+' breaches='+(G.breaches||[]).join(',')+' lives='+G.lives`) }""", li)
            print(r)
        await pg.evaluate("""()=>__TD.ev(`loadLevel(19, 777); newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; for(let i=0;i<4;i++){ const e=spawnEnemy('bmp', i%PATHS.length, 60+i*40); e.dis={at:e.P.len*.3, n:3}; } for(let i=0;i<30*14;i++){ update(1/30); if(G.footRoutes&&G.footRoutes.length>=2) break; } for(let i=0;i<20;i++) update(1/30); const f=G.footRoutes[0].pts; setZoom(1.3); camCentre(f[0][0]-60,f[0][1]); draw();`)""")
        await pg.screenshot(path='test/dismount.png'); print('ERRS', errs); await b.close()
asyncio.run(main())
