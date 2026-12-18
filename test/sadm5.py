from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300])); pg.on('console', lambda m: m.type=='error' and errs.append('console: '+m.text[:200]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=14'); await pg.wait_for_timeout(1000)
        r = await pg.evaluate("""()=>{ window.requestAnimationFrame=()=>0; return __TD.ev(`AU.init(); newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.lives=20; G.supply=9999; G.abilLv.mines=3;
          SLOTS.slice(0,3).forEach((s,i)=>build(i,'trench'));
          const q0=pathAt(PATHS[0], PATHS[0].len*.5); G.abil.mines=0; cast('mines', q0.x, q0.y);
          const log=[]; let ph='', shot=0, shot2=0;
          for(let i=0;i<30*120;i++){ if(i%(30*6)===0 && i>30*10) for(let k=0;k<5;k++) spawnEnemy(['t72','bmp','btr70','inf','inf'][k], 0, 20+k*18);
            update(1/30); if(G.radio.some(m=>m.t>=0 && /Requesting exfil/.test(m.text))) window.__ex=1; const s=(G.sf?G.sf.ph:'-')+'/'+(G.sadmDev?G.sadmDev.mode:'-')+'/'+G.air.filter(a=>a.k==='mh6').map(a=>a.st).join('');
            if(s!==ph){ ph=s; const D=G.sadmDev; log.push(Math.round(i/30)+'s '+s+(D&&D.score?' score '+D.score.inR.toFixed(1)+'/'+D.score.need:'')+' enemies '+G.enemies.length); }
            if(!shot && G.sadmDev && G.sadmDev.score && G.sadmDev.score.inR>0){ shot=1; setZoom(1.3); camCentre(G.sadmDev.x, G.sadmDev.y); draw(); window.__a=1; }
            const h=G.air.find(a=>a.k==='mh6'&&a.st==='land'); if(h && !shot2){ shot2=1; window.__b={x:h.x,y:h.y}; }
            if(i===30*119) break; }
          log.push('cd after use '+Math.round(G.abil.mines)); const m0=G.mines.length; const q1=pathAt(PATHS[0], PATHS[0].len*.6); log.push('cast during cd: '+cast('mines', q1.x, q1.y)+' mines laid '+(G.mines.length-m0)); G.abil.mines=0; log.push('cast after recharge: '+cast('mines', q1.x, q1.y)+' team '+!!G.sf+' mines laid '+(G.mines.length-m0)); G.abilLv.f111=1; G.abil.f111=40; G.supply=9999; upgradeAbil('f111'); log.push('upgrade resets cd: '+G.abil.f111); log.join(' | ')`) }""")
        print(r.replace(' | ','\n')); print('ERRS', errs); await b.close()
asyncio.run(main())
