"""M198: forced onto a mission; checks the lift, setup, firing, resupply by Huey and Chinook, and destruction.
Also checks the nuke life costs (B-1 5, SADM 2) and that a crashing plane damages a tower under it."""
from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
RUN = r"""()=>__TD.ev(`(()=>{ loadLevel(10, 5); newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.lives=99; G.supply=1e5; UNL=unlockedAt(LAST); G.wx='clear'; UNL.feat.delete('hornet'); UNL.feat.delete('gazelle');   /* the allied air support would take the howitzer's targets */
  for (let i=0;i<6;i++) build(i, 'trench');
  G.howPlan = { wave: 1 }; HOW.low = 36; window.__gain=0; window.__lifts={};  startWave(); const log=[]; const rs=RADIO.say.bind(RADIO); RADIO.say=(w,t,o)=>{ if(/King|KING|Hook|HOOK|Huey|rounds/i.test(w+t)) log.push(w+': '+t); return rs(w,t,o); };
  const ev=[]; let last='', maxS=0;
  for (let i=0;i<30*240;i++){ if (!G.spawning && !G.enemies.some(e=>e.alive) && G.wave<WAVES.length) startWave(); update(1/30); const H=G.how; const st=H?H.st+(H.resup?'/'+H.resup:''):'none'; if(st!==last){ ev.push([Math.round(i/30), st, H?H.shells:null]); last=st; } if (H) { if (H.shells > (window.__ps ?? H.shells)) window.__gain++; window.__ps = H.shells; maxS=Math.max(maxS,H.shells); } for (const a of G.air) if (a.howLift==='ammo') __lifts[a.k]=1; }
  RADIO.say=rs; const H=G.how; return { ev, fired: H&&H.fired, shells: H&&H.shells, gains: __gain, lifts: __lifts, log: log.filter(l=>/KING|HOOK 2: Hook Two inbound to King|DUSTOFF/.test(l)).slice(0,10) }; })()`)"""
CHECKS = r"""()=>__TD.ev(`(()=>{ const out={};
  loadLevel(20, 5); newGame(); SCREEN='play'; G.lives=20; detonateNuke(WW/2, WH/2); out.nuke = 20 - G.lives;
  loadLevel(20, 5); newGame(); SCREEN='play'; G.lives=20; detonateSADM(WW/2, WH/2); out.sadm = 20 - G.lives;
  loadLevel(12, 5); newGame(); SCREEN='play'; G.lives=99; G.supply=1e5; const t=build(3,'th'); syncTowerHp(t); const before=t.thp; crashImpact(t.x+10, t.y, 1); out.crashTower = Math.round(before - (G.towers.includes(t) ? t.thp : 0));
  G.how = { x: 500, y: 500, ang: 0, st: 'ready', shells: 20, hp: HOW.hp, max: HOW.hp, cd: 0, crew: [] }; for (let i=0;i<4;i++) hurtFriendly(505, 500, 60, 120); out.howAfterBlasts = G.how.st;
  loadLevel(10, 5); newGame(); SCREEN='play'; G.lives=99; startWave(); G.how = { x: 600, y: 400, ang: 0, st: 'ready', shells: 3, hp: HOW.hp, max: HOW.hp, cd: 0, resup: null, resupT: null, crew: [] }; let ck=0; for (let i=0;i<30*70;i++){ update(1/30); if (G.air.some(a=>a.howLift==='ammo'&&a.k==='chinook')) ck=1; } out.chinookRounds = G.how.shells; out.chinookSeen = ck;
  return out; })()`)"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300]+' '+(e.stack or '')[:300]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(900)
        r = await pg.evaluate(RUN); print(r)
        c = await pg.evaluate(CHECKS); print(c)
        ev = [e[1] for e in r['ev']]
        ok = 'ready' in ev and r['fired'] >= 3 and r['gains'] >= 1 and len(r['lifts']) >= 1 and c['nuke'] == 5 and c['sadm'] == 2 and c['crashTower'] > 30 and c['howAfterBlasts'] == 'dead' and c['chinookSeen'] == 1 and c['chinookRounds'] >= 24 and not errs
        print('ERRS', errs); print('PASS' if ok else 'FAIL'); await b.close()
asyncio.run(main())
