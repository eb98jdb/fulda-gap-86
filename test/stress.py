from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:400])); pg.on('console', lambda m: m.type=='error' and errs.append('console: '+m.text[:200]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=1'); await pg.wait_for_timeout(1000)
        r = await pg.evaluate("""()=>{ window.requestAnimationFrame=()=>0; return __TD.ev(`startEndless(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.lives=9999; G.supply=99999; SLOTS.forEach((s,i)=>build(i,['th','arty','trench','aa','ce'][i%5]));
          const seen={}; const ab=['a10','f111','para','apache','mines','sat','therm','chinook'];
          for(let w=0;w<22;w++){ if (waveReady()) startWave(); for(let i=0;i<700;i++){ update(1/30); if(i%40===0) draw(); if(i%90===0){ const e=G.enemies.find(e=>!e.air); if(e){ const k=ab[(i/90+w)%ab.length|0]; G.abil[k]=0; try{ cast(k,e.x,e.y);}catch(err){ throw err; } } } for(const e of G.enemies) seen[e.type]=1; } }
          'wave '+G.wave+' seen '+Object.keys(seen).join(',')`) }""")
        print(r); print('ERRS', errs[:8]); await b.close()
asyncio.run(main())
