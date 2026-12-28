"""Hind packs hunting units off the roads: what they pick, whether they leave the road to get it, what they kill."""
from fgpaths import ROOT, CHROME
import asyncio, json, sys
from playwright.async_api import async_playwright
JS = r"""(seed)=>{ loadLevel(12, seed); newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.lives=99; G.supply=1e5; G.wx='clear';
  UNL=unlockedAt(LAST); for (const f of ['fow','f15','hornet','gazelle','lynx','stingerCall','huey','navy','iowa','spectre','fpf']) UNL.feat.delete(f);
  for (let i=0;i<30;i++) update(1/30);
  for (let s=0;s<SLOTS.length && G.towers.length<4;s++) build(s, s%2?'trench':'th');
  // units out in the fields, well away from any road: a para squad, a jeep, an engineer team
  const far = []; for (let k=0;k<400 && far.length<3;k++){ const x=rand(120,WW-120), y=rand(120,WH-120); if (nearestRoad(x,y).d>120 && !inPosition(x,y,40) && wetD(x,y)>30 && far.every(p=>dist(p.x,p.y,x,y)>220)) far.push({x,y}); }
  cast0('para', far[0].x, far[0].y); for (let i=0;i<30*12;i++) update(1/30);
  const j = spawnJeep(far[1].x, far[1].y); j.goal = null;
  const en = newEngineer(far[2].x, far[2].y, null, 0); G.engs=(G.engs||[]).concat([en]);
  const kinds = {}, off = [], picks = []; let solK=0, jeepHit=0; const ks=killSoldier; window.killSoldier=function(so){ solK++; return ks(so); };
  startWave(); G.spawns=[]; const H=[]; for (let k=0;k<3;k++){ const e=spawnEnemy('hind',0,0); if (!e.pack){ e.drop=null; packJoin(e);} H.push(e); for (let i=0;i<30*2;i++) update(1/30); }
  let lastTg=null;
  for (let i=0;i<30*120;i++){ G.lives=99; update(1/30); if (j.alive) { j.x=far[1].x; j.y=far[1].y; }
    for (const P of G.packs||[]) if (P.tg && P.tg.o!==lastTg){ lastTg=P.tg.o; const o=P.tg.o; const k = G.towers.includes(o)? 'tower:'+o.type : o===j? 'jeep' : o===en? 'engineer' : (o.soldiers? 'squad' : 'other'); picks.push(k+'@'+Math.round(nearestRoad(P.tg.x,P.tg.y).d)+'px off road'); }
    if (i%15===0) for (const e of H) if (e.alive) off.push(nearestRoad(e.x,e.y).d);
    if (!H.some(e=>e.alive)) break; }
  return { far: far.map(p=>Math.round(nearestRoad(p.x,p.y).d)), picks, soldiersKilled: solK, jeep: j.alive ? Math.round(j.hp) : 'destroyed', engineer: en.alive ? 'alive '+Math.round(en.hp) : 'killed', maxOffRoad: Math.round(Math.max(...off)), avgOffRoad: Math.round(off.reduce((a,b)=>a+b,0)/off.length), hindsLeft: H.filter(e=>e.alive).length };
}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME); pg=await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html'); await pg.wait_for_timeout(800)
        for s in (3, 5, 7): print(json.dumps(await pg.evaluate(JS, s)))
        print('ERRS', errs[:3]); await b.close()
asyncio.run(main())
