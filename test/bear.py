from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
SETUP = r"""([aa,f15])=>__TD.ev(`(()=>{
  loadLevel(21, 77); newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.lives=99; G.supply=99999; UNL=unlockedAt(LAST); G.wx='clear';
  for (let i=0;i<SLOTS.length;i++) { const t = build(i, ${aa} ? ['aa','aa','th','trench','aa','arty'][i%6] : ['th','trench','arty'][i%3]); if (t) { upgrade(t); upgrade(t); } }
  for (let i=0;i<30;i++) update(1/30);
  G.wave = 1; if (!${f15}) { G.f15cd = 1e9; } launchBear(); const a = G.air.find(a=>a.k==='tu95');
  return { towers: G.towers.length, hp: a.hp, aim: [Math.round(G.bearAim.x), Math.round(G.bearAim.y)] };
})()`)"""
RUN = r"""(secs)=>__TD.ev(`(()=>{ const n0=G.towers.length; const log=[]; const rs=RADIO.say.bind(RADIO); RADIO.say=(w,t,o)=>{ log.push(w+': '+t); return rs(w,t,o); };
  let t=0, drop=null, down=null; for (let i=0;i<30*${secs};i++){ if (G.f15cd > 1e8) G.f15cd = 1e9; update(1/30); t+=1/30; if (G.tsar && drop===null) drop=t.toFixed(1); const a=G.air.find(a=>a.k==='tu95'); if (a && a.down && down===null) down=t.toFixed(1); }
  RADIO.say = rs; return { drop, down, towersBefore: n0, towersAfter: G.towers.length, damaged: G.towers.filter(t=>t.thp<t.tmax).length, log: log.filter(l=>/Bear|Detonation|release|weapon/i.test(l)).slice(0,5) }; })()`)"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300]+' '+(e.stack or '')[:300]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(1000)
        print('no AA', await pg.evaluate(SETUP, [False, False]))
        await pg.evaluate("()=>__TD.ev(`for(let i=0;i<30*8;i++) update(1/30); const a=G.air.find(a=>a.k==='tu95'); camCentre(a.x-200,a.y); setZoom(1); draw();`)"); await pg.screenshot(path='/tmp/bear1.png')
        print(await pg.evaluate(RUN, 1))
        await pg.evaluate("()=>__TD.ev(`for(let i=0;i<30*40 && !G.tsar;i++) update(1/30); for(let i=0;i<30*3;i++) update(1/30); camCentre(G.tsar.x,G.tsar.y); draw();`)"); await pg.screenshot(path='/tmp/bear2.png')
        print(await pg.evaluate(RUN, 12))
        await pg.evaluate("()=>__TD.ev(`for(let i=0;i<30*3;i++) update(1/30); draw();`)"); await pg.screenshot(path='/tmp/bear3.png')
        print('F-15 only', await pg.evaluate(SETUP, [False, True]))
        print(await pg.evaluate(RUN, 60))
        print('AA only', await pg.evaluate(SETUP, [True, False]))
        print(await pg.evaluate(RUN, 60))
        # scheduled appearance on mission 20
        print('sched', await pg.evaluate("()=>__TD.ev(`(()=>{ loadLevel(19,77); newGame(); SCREEN='play'; G.hintQ=[]; G.lives=99; let seen=null; for(let w=0; w<WAVES.length && seen===null; w++){ startWave(); for(let i=0;i<30*5;i++){ update(1/30); if (G.air.some(a=>a.k==='tu95')) { seen=G.wave; break; } } G.enemies.forEach(e=>e.alive=false); G.spawns=[]; G.spawning=false; } return [seen, WAVES.length]; })()`)"))
        print('ERRS', errs); await b.close()
asyncio.run(main())
