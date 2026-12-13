from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=4'); await pg.wait_for_timeout(1000)
        r = await pg.evaluate("""()=>__TD.ev(`(()=>{
          SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.lives=99; G.supply=9999; startWave(); for(let i=0;i<30*25;i++) update(1/30);
          const P=PATHS[0], q=pathAt(P,P.len*.5); const j=spawnJeep(q.x+60,q.y+40,300);
          for(let i=0;i<30*2;i++) update(1/30);
          const log=[]; const rs=RADIO.say.bind(RADIO); RADIO.say=(w,t,o)=>{ log.push(w+': '+t); return rs(w,t,o); };
          // force two stalls on the same unreachable goal, the way the watchdog sees it
          const T={x:j.x+260,y:j.y+10}; const jt=jeepThink; jeepThink=()=>({x:T.x,y:T.y,task:'test'}); j.think=0;
          const px=j.x, py=j.y; let t=0;
          for(let i=0;i<30*12;i++){ update(1/30); t+=1/30; if(j.bogT!==undefined) break; j.x=px; j.y=py; }
          jeepThink=jt; const tBog=t.toFixed(1);
          const bog=j.bogT!==undefined, crew=G.squads.find(q=>q.crew);
          const x0=crew&&crew.soldiers[0].x, y0=crew&&crew.soldiers[0].y, jx=j.x, jy=j.y;
          for(let i=0;i<30*5;i++) update(1/30);
          const moved=crew?Math.round(dist(crew.soldiers[0].x,crew.soldiers[0].y,jx,jy)):-1;
          const card=crew?squadCard(crew):null;
          // the cap on airborne sticks ignores crews
          const capOk = G.squads.filter(q=>q.type==='para'&&!q.crew).length===0;
          // all crew dead -> squad cleared
          const rally=crew?Math.round(dist(crew.rx,crew.ry,jx,jy)):-1, near=G.enemies.filter(e=>e.alive&&!e.air&&dist(e.x,e.y,jx,jy)<200).length, tgt=crew?crew.soldiers.filter(s=>s.target).length:0;
          if(crew){ for(const so of crew.soldiers) killSoldier(so); } for(let i=0;i<5;i++) update(1/30);
          return {tBog, bog, jeepAlive:j.alive, wreck:G.wrecks.some(w=>Math.abs(w.x-jx)<1&&Math.abs(w.y-jy)<1), crewN:crew&&crew.soldiers.length, crewCall:crew&&crew.call, moved, card:card&&(card.title+' | '+card.sub), capOk, crewCleared:!G.squads.includes(crew), rally, near, tgt, log:log.filter(l=>/MUSTANG/.test(l))};
        })()`)""")
        for k,v in r.items(): print(k, v)
        await pg.evaluate("()=>__TD.ev('draw()')"); await pg.screenshot(path='/tmp/bog.png')
        print('ERRS', errs); await b.close()
asyncio.run(main())
