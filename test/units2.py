from fgpaths import ROOT, CHROME
import asyncio, sys
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else 'test/units.png'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=2'); await pg.wait_for_timeout(1000)
        await pg.evaluate("""()=>{ window.requestAnimationFrame=()=>0; return __TD.ev(`G.hintQ=[]; HINTS_OFF=true; G.lives=99; G.supply=9999; UNL=unlockedAt(LAST);
          const P=PATHS[0]; const ts=['t64','pt76','grad','sa8','sa13','r145','t64','pt76']; ts.forEach((t,i)=>{ const e=spawnEnemy(t,0,700-i*60,0,P); });
          const ns=['abrams','bradley','gepard','m109','mlrs']; let k=0; for(let i=0;i<SLOTS.length&&k<ns.length;i++){ const s=SLOTS[i]; if(Math.hypot(s.x-pathAt(P,140).x,s.y-pathAt(P,140).y)<420){ k++; } }
          for(let i=0;i<6;i++) update(1/30); const h=spawnEnemy('hip',0,500,0,P); h.x=G.enemies[2].x+40; h.y=G.enemies[2].y-60; const s=spawnEnemy('spz',0,500,0,P); s.x=G.enemies[4].x+30; s.y=G.enemies[4].y+30; s.free={t:null,sab:0,done:0,life:50}; const q=G.enemies[3]; setZoom(2); camCentre(q.x,q.y); draw();`) }""")
        await pg.screenshot(path=OUT); print(errs); await b.close()
asyncio.run(main())
