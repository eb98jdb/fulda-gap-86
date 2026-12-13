from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=6'); await pg.wait_for_timeout(1000)
        await pg.evaluate("""()=>{ window.requestAnimationFrame=()=>0; return __TD.ev(`G.hintQ=[]; HINTS_OFF=true; G.lives=99; G.forecast=G.forecast.map(()=>'clear'); UNL=unlockedAt(LAST); G.supply=9999; SLOTS.slice(0,8).forEach((s,i)=>build(i,['th','trench'][i%2])); G.wave=5; startWave(); for(let i=0;i<500;i++) update(1/30); const e=G.enemies.find(e=>e.arm>=2)||G.enemies[0]; setZoom(2); camCentre(e.x,e.y); UPS.off=true; draw();`) }""")
        await pg.screenshot(path='test/zq_off.png')
        t = await pg.evaluate("()=>__TD.ev('UPS.off=false; const t0=performance.now(); for(let i=0;i<20;i++) draw(); (performance.now()-t0)/20')")
        await pg.screenshot(path='test/zq_on.png'); print('ms per frame', t, errs); await b.close()
asyncio.run(main())
