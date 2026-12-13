from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300])); pg.on('console', lambda m: m.type=='error' and errs.append('console: '+m.text[:200]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=1'); await pg.wait_for_timeout(1000)
        for li in range(25):
            r = await pg.evaluate("""(li)=>{ window.requestAnimationFrame=()=>0; return __TD.ev(`selectLevel(${li}); newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.lives=999; G.supply=99999; UNL=unlockedAt(LAST); SLOTS.forEach((s,i)=>build(i,['th','arty','trench','aa','ce'][i%5]));
              G.wave=Math.max(0,WAVES.length-4); for(let w=0;w<3;w++){ startWave(); for(let i=0;i<600;i++){ update(1/30); if(i%60===0) draw(); } } 'L'+(${li}+1)+' w'+G.wave+' e'+G.enemies.length`) }""", li)
            print(r, flush=True)
        print('ERRS', errs[:8]); await b.close()
asyncio.run(main())
