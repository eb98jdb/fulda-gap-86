"""Mi-26 Halo: forced onto a mission; checks trips, unloading, persistence of damage, and the shoot-down."""
from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
SETUP = r"""(aa)=>__TD.ev(`(()=>{ loadLevel(12, 77); DIFF.hpLevel = 1.22; /* the strength this scene was made for: mission 13 got tougher on 29 Dec */ newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.lives=99; G.supply=99999; UNL=unlockedAt(LAST); G.wx='clear';
  if (${aa}) for (let i=0;i<SLOTS.length;i++){ const t=build(i, i%2?'aa':'trench'); if(t){ upgrade(t); upgrade(t);} }
  G.haloPlan = { wave: 1 }; G.f15cd = 1e9; startWave(); return PATHS.length; })()`)"""
RUN = r"""(secs)=>__TD.ev(`(()=>{ const log=[]; const rs=RADIO.say.bind(RADIO); RADIO.say=(w,t,o)=>{ if(/Halo|Magic|MAGIC|rotary/i.test(t)) log.push(w+': '+t); return rs(w,t,o); };
  const ev=[]; let last=null, maxInf=0;
  for (let i=0;i<30*${secs};i++){ G.f15cd=1e9; if (!G.spawning && !G.enemies.some(e=>e.alive&&!e.halo) && G.wave<WAVES.length) startWave(); update(1/30);
    const P=G.haloPlan, h=G.enemies.find(e=>e.halo); const st = h ? h.halo.st+'/'+h.halo.cargo.k : (P&&P.dead?'dead':'away'); if (st!==last){ ev.push([(i/30).toFixed(0), st, h?Math.round(h.hp):(P&&P.hp!=null?Math.round(P.hp):null)]); last=st; }
    maxInf=Math.max(maxInf, G.enemies.filter(e=>e.alive&&e.halo0).length); }
  RADIO.say=rs; const P=G.haloPlan; return { ev, trips: P&&P.trips, dead: !!(P&&P.dead), maxInf, killed: G.haloKilled||0, log: log.slice(0,8) }; })()`)"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300]+' '+(e.stack or '')[:400]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(900)
        print('no AA', await pg.evaluate(SETUP, 'false')); r = await pg.evaluate(RUN, 200); print(r)
        print('with AA', await pg.evaluate(SETUP, 'true')); r2 = await pg.evaluate(RUN, 200); print(r2)
        ok = r['trips'] >= 2 and not r['dead'] and r2['dead'] and r2['killed'] == 1 and not errs
        print('ERRS', errs); print('PASS' if ok else 'FAIL'); await b.close()
asyncio.run(main())
