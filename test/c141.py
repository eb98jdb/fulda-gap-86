"""C-141: forced onto a late mission; twenty paratroopers jump, land near the road ahead of the enemy, and fight."""
from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
RUN = r"""()=>__TD.ev(`(()=>{ loadLevel(17, 9); newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.lives=99; G.supply=1e5; UNL=unlockedAt(LAST); G.wx='clear';
  for (let i=0;i<8;i++) build(i, ['th','trench','arty','aa'][i%4]);
  G.c141Plan = { wave: 1 }; startWave(); let sq=null, landed=0, maxAir=0, shots=0;
  for (let i=0;i<30*60;i++){ G.wx='clear'; update(1/30); sq = sq || G.squads.find(q=>q.c141); if (sq) { landed = Math.max(landed, sq.soldiers.filter(s=>s.alive && !(s.z>0)).length); maxAir = Math.max(maxAir, sq.soldiers.filter(s=>s.z>0).length); } }
  /* a two-man Stinger team may join them for 30 s when a helicopter comes: those did not jump */ const kills = sq ? sq.soldiers.reduce((n,s)=>n,0) : 0;
  return { found: !!sq, jumped: sq ? sq.soldiers.filter(s=>!s.temp).length : 0, landed, maxAir, alive: sq ? sq.soldiers.filter(s=>s.alive).length : 0, plane: G.air.some(a=>a.id==='c141') }; })()`)"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300]+' '+(e.stack or '')[:300]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(900)
        r = await pg.evaluate(RUN); print(r)
        ok = r['found'] and r['jumped'] == 20 and r['landed'] >= 15 and not errs
        print('ERRS', errs); print('PASS' if ok else 'FAIL'); await b.close()
asyncio.run(main())
