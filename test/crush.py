"""Tank tracks: soldiers placed in the path of a moving T-72 either dive clear or are run over; a stopped tank crushes nobody."""
from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
RUN = r"""()=>__TD.ev(`(()=>{ loadLevel(3, 1); newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.lives=99; G.supply=1e5; G.wx='clear';
  GAR.reach = 0;   /* a squad by a house garrisons it and stands back from the road (village life, 20 Dec): this test needs one in the open */
  build(0,'trench'); const t = G.towers[0]; let crushed=0, dodged=0, trials=0, stoppedKills=0;
  for (let k=0;k<60;k++){
    G.enemies.length=0; const e = spawnEnemy('t72', 0, 200 + (k%5)*40); e.hp=e.max=1e6;
    update(1/30); update(1/30);
    const so = t.soldiers[0]; so.alive=true; so.hp=so.max=1e7; so.target=null; so.dodgeT=0; so.crushRoll=null; so.holdE=null;
    const fx=Math.cos(e.ang), fy=Math.sin(e.ang); so.x = e.x + fx*(e.r+20); so.y = e.y + fy*(e.r+20);
    t.rx = so.x; t.ry = so.y; so.ox = 0; so.oy = 0; // rally point in the road: he will want to stand there
    trials++; let dead=false;
    let dg=0; for (let i=0;i<60;i++){ G.wx='clear'; e.blocker=null; update(1/30); if (so.holdE) dg=1; if (!so.alive) { dead=true; break; } } (G.dbg=G.dbg||[]).push(dg+(dead?'x':'o'));
    if (dead) crushed++; else dodged++;
  }
  // stopped tank
  G.enemies.length=0; const e2 = spawnEnemy('t72', 0, 300); e2.hp=e2.max=1e6; update(1/30);
  const so = t.soldiers[1]; so.alive=true; so.hp=1e6; so.max=1e6; so.dodgeT=0; so.crushRoll=null; so.holdE=null;
  for (let i=0;i<60;i++){ e2.stopped=true; e2.slowT=5; e2.slowF=1; so.x=e2.x+Math.cos(e2.ang)*3; so.y=e2.y+Math.sin(e2.ang)*3; const a=e2.d; updCrush(1/30); if(!so.alive) stoppedKills++; }
  return { trials, crushed, dodged, stoppedKills, stat: G.crushed, dbg: (G.dbg||[]).join(' ') }; })()`)"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300]+' '+(e.stack or '')[:300]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(900)
        r = await pg.evaluate(RUN); print(r)
        ok = 5 <= r['crushed'] <= 35 and r['dodged'] >= 25 and r['stoppedKills'] == 0 and not errs
        print('ERRS', errs); print('PASS' if ok else 'FAIL'); await b.close()
asyncio.run(main())
