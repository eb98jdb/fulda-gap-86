from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=1'); await pg.wait_for_timeout(1000)
        r = await pg.evaluate("""()=>{ window.requestAnimationFrame=()=>0; return __TD.ev(`loadLevel(20, 99); newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.lives=99; UNL=unlockedAt(LAST);
          const q0=pathAt(PATHS[2], PATHS[2].len*.7); G.abil.para=0; cast('para', q0.x, q0.y);
          for(let i=0;i<8;i++) spawnEnemy(i%2?'t72':'bmp', 0, 10+i*40);
          const log=[]; let shot=false;
          for(let i=0;i<30*75;i++){ update(1/30); const h=G.air.find(a=>a.k==='uh60'); const q=G.squads.find(q=>q.type==='para');
            if(h && h.st==='load' && !shot){ shot=true; setZoom(1.6); camCentre(h.x,h.y); draw(); window.__shot=1; }
            if(i%(30*5)===0) log.push(Math.round(i/30)+'s sq='+(q?Math.round(q.rx)+','+Math.round(q.ry)+' alive '+q.soldiers.filter(s=>s.alive).length+' quiet '+(q.quietT||0).toFixed(1):'none')+' heli='+(h?h.st:'-'));
            if(shot && !window.__done){ window.__done=1; break; } }
          log.join(' | ')`) }""")
        print(r.replace(' | ','\n')); await pg.screenshot(path='test/lift.png')
        r2 = await pg.evaluate("""()=>__TD.ev(`for(let i=0;i<30*30;i++) update(1/30); const q=G.squads.find(q=>q.type==='para'); (q?'squad at '+Math.round(q.rx)+','+Math.round(q.ry)+' alive '+q.soldiers.filter(s=>s.alive).length:'no squad')+' kills '+(q&&q.kills||0)+' air '+G.air.map(a=>a.k+':'+a.st).join(',')`)""")
        print(r2); print('ERRS', errs); await b.close()
asyncio.run(main())
