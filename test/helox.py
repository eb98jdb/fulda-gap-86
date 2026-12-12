"""Helicopter extraction (build 124): near our lines a wounded specialist gets a Black Hawk; under Shilka cover the Talon;
in a storm (Talon grounded) the Black Hawk even far out; a Black Hawk hit on the way in turns back and the Talon takes over."""
import asyncio
from playwright.async_api import async_playwright
RUN = r"""(mode)=>__TD.ev(`(()=>{ const M='${mode}'; loadLevel(12, 5); newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.lives=99; G.supply=1e5; UNL=unlockedAt(LAST); const W = M==='storm' ? 'storm' : 'clear'; G.wx=W;
  const dz = build(4, 'dz'); upgrade(dz); recruitOp(dz, 'fo'); startWave(); const o = G.ops[0];
  for (let i=0;i<30*40 && o.st==='out';i++) update(1/30);
  if (M!=='storm' && M!=='aa') { let best=null, bd=1e9; SLOTS.forEach((S,k)=>{ if (k===4) return; const d=dist(S[0],S[1],o.x,o.y); if (d<bd) { bd=d; best=k; } }); const t=build(best,'trench'); o.x=t.x+140; o.y=t.y+30; }
  let sh=null; if (M==='aa') { sh=spawnEnemy('shilka', 0, 60); sh.spd=0; update(1/30); o.x=sh.x+170; o.y=sh.y+50; }
  o.hp = o.max * .4; const ev=[]; let last=o.st, sawHelo=false, sawTalon=false, hit=false, landHp=null, landD=null;
  for (let i=0;i<30*170;i++){ G.wx=W; if (sh && o.st!=='xwait' && !o.xt) { o.x=sh.x+170; o.y=sh.y+50; } if (sh && o.st==='xwait') o.hp=Math.max(o.hp, o.max*.3);
    if (!G.spawning && !G.enemies.some(e=>e.alive && e.type!=='shilka') && G.wave<WAVES.length && M!=='aa') startWave(); update(1/30);
    for (const a of G.air) { if (a.helo) { sawHelo=true; if (M==='hit' && !hit && a.mode==='pick' && dist(a.x,a.y,o.x,o.y)<260) { a.samHit=1; hit=true; } } if (a.k==='mc130' && a.skyhook===o) sawTalon=true; }
    if (o.st!==last){ if (o.st==='out' && (last==='xaway'||last==='xpara')) { landHp=o.hp===o.max; landD=Math.round(dist(o.x,o.y,dz.x,dz.y)); } ev.push(o.st); last=o.st; } if (landHp!==null) break; }
  return { mode: M, seq: ev, sawHelo, sawTalon, hit, alive: o.alive, hpFull: landHp, home: landD }; })()`)"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300]+' '+(e.stack or '')[:300]))
        await pg.goto('file:///home/claude/fulda-gap-86/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(900)
        R = {}
        for m in ('near', 'aa', 'storm', 'hit'):
            R[m] = await pg.evaluate(RUN, m); print(R[m])
        back = lambda r: r['seq'][:2] == ['xwait', 'xaway'] and r['seq'][-1] == 'out' and r['hpFull'] and r['home'] < 90
        ok = (back(R['near']) and R['near']['sawHelo'] and not R['near']['sawTalon']
              and R['aa']['sawTalon'] and not R['aa']['sawHelo']
              and back(R['storm']) and R['storm']['sawHelo']
              and R['hit']['hit'] and R['hit']['sawTalon'] and 'xlift' in R['hit']['seq'] and not errs)
        print('ERRS', errs); print('PASS' if ok else 'FAIL'); await b.close()
asyncio.run(main())
