from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=10'); await pg.wait_for_timeout(1000)
        r = await pg.evaluate("""()=>{ window.requestAnimationFrame=()=>0; return __TD.ev(`newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.lives=99; G.wave=1; G.forecast=G.forecast.map(()=>'clear'); setWeather('clear');
          const q=pathAt(PATHS[0], PATHS[0].len*.4); const j=spawnJeep(q.x+60, q.y+40, 300); for(let i=0;i<6;i++){ const e=spawnEnemy('inf',0,PATHS[0].len*.38+i*8); }
          const log=[]; for(let i=0;i<30*20;i++){ update(1/30); const a=G.air.find(a=>a.enemy); if(a && !log.length) log.push(Math.round(i/30)+'s jet '+a.k+' targets jeep '+(a.tgt===j)); }
          log.push('jeep alive '+j.alive+' hp '+Math.round(j.hp)+' radio: '+G.radio.slice(-3).map(m=>m.from+': '+m.text).join(' / ')); draw(); log.join(' | ')`) }""")
        print(r); print(errs); await b.close()
asyncio.run(main())
