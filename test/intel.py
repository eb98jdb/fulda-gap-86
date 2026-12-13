from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=9'); await pg.wait_for_timeout(1000)
        await pg.evaluate("""()=>{ window.requestAnimationFrame=()=>0; return __TD.ev(`G.hintQ=[]; HINTS_OFF=true; G.lives=99; G.forecast=G.forecast.map(()=>'clear'); UNL=unlockedAt(LAST); G.supply=9999; SLOTS.slice(0,8).forEach((s,i)=>build(i,'th')); G.wave=5; startWave(); for(let i=0;i<500;i++) update(1/30);
          G.abilLv.sat=3; G.abilLv.therm=3; cast('sat'); cast('therm'); for(let i=0;i<150;i++) update(1/30); const e=G.enemies.find(e=>e.arm>=3)||G.enemies[0]; camCentre(e.x,e.y); draw();`) }""")
        await pg.wait_for_timeout(300); await pg.screenshot(path='test/intel.png'); print(errs); await b.close()
asyncio.run(main())
