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
          const P=PATHS[0]; const ts=['brdm','bmp','t72','t80','shilka','t72','bmp','brdm']; ts.forEach((t,i)=>{ const e=spawnEnemy(t,0,700-i*60,0,P); });
          const ns=['abrams','bradley','gepard','m109','mlrs']; let k=0; for(let i=0;i<SLOTS.length&&k<ns.length;i++){ const s=SLOTS[i]; if(Math.hypot(s.x-pathAt(P,140).x,s.y-pathAt(P,140).y)<420){ build(i,['th','th','aa','arty','arty'][k]); k++; } }
          for(let i=0;i<6;i++) update(1/30); const q=G.enemies[3]; setZoom(2); camCentre(q.x,q.y); draw();`) }""")
        await pg.screenshot(path=OUT); print(errs); await b.close()
asyncio.run(main())
