from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300])); pg.on('console', lambda m: m.type=='error' and errs.append('console: '+m.text[:200]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=14'); await pg.wait_for_timeout(1000)
        r = await pg.evaluate("""()=>{ window.requestAnimationFrame=()=>0; return __TD.ev(`AU.init(); TTS.mode=2; newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.lives=20; G.supply=9999; G.abilLv.mines=3;
          const q0=pathAt(PATHS[0], PATHS[0].len*.45); G.abil.mines=0; const ok=cast('mines', q0.x, q0.y);
          for(let i=0;i<10;i++) spawnEnemy(i%2?'t72':'bmp', 0, PATHS[0].len*.3+i*25);
          const log=['cast '+ok]; let shot=0, ph='';
          for(let i=0;i<30*70;i++){ update(1/30); const s=G.sf?G.sf.ph:'-', d=G.sadmDev?Math.ceil(G.sadmDev.t):'-'; const k=s+'/'+d; if(k!==ph && (s!==ph.split('/')[0])){ ph=k; log.push(Math.round(i/30)+'s '+k+' live '+(G.sf?G.sf.soldiers.filter(x=>x.alive).length:0)); } else ph=k;
            if(G.nukes && G.nukes.length && !shot && G.nukes[0].t>2.2){ shot=1; setZoom(1.2); camCentre(G.nukes[0].x, G.nukes[0].y-60); draw(); window.__s=1; break; } }
          log.push('lives '+G.lives+' obst '+(G.obst||[]).filter(o=>o.big).length+' kills '+G.kills+' sadmUsed '+G.sadmUsed); log.join(' | ')`) }""")
        print(r.replace(' | ','\n')); await pg.screenshot(path='test/sadm.png')
        r2 = await pg.evaluate("""()=>__TD.ev(`G.abil.mines=0; const q=pathAt(PATHS[0], PATHS[0].len*.6); const n0=G.mines.length; cast('mines', q.x, q.y); 'after use: mines laid '+(G.mines.length-n0)`)""")
        print(r2); print('ERRS', errs); await b.close()
asyncio.run(main())
