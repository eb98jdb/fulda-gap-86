"""Hind packs: off-road flight, bearings, targeting, AA avoidance, exit. Usage: hindpack.py [level]"""
from fgpaths import ROOT, CHROME
import asyncio, json, sys
from playwright.async_api import async_playwright
LI = int(sys.argv[1]) if len(sys.argv) > 1 else 12
CASE = r"""(aa)=>{ window.__aaB=0; if (window.__legacy) PACK.from=99; loadLevel(%d, 5); newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.lives=99; G.supply=1e5; UNL=unlockedAt(LAST); for (const f of ['fow','f15','hornet','gazelle','lynx','stingerCall','huey','navy','iowa','spectre','fpf']) UNL.feat.delete(f); G.wx='clear';
  for (let i=0;i<30;i++) update(1/30);
  const built=[]; for (let s=0;s<SLOTS.length && built.length<5;s++){ const t=build(s, built.length%%2?'trench':'th'); if (t) built.push(t); }
  if (aa) for (let s=0;s<SLOTS.length;s++){ if (G.towers.some(t=>t.slot===s)) continue; const t=build(s,'aa'); if (t){ window.__aaB=1; upgrade(t); upgrade(t); upgrade(t); break; } }
  window.__dm=0; if(!window.__dt0){ window.__dt0=damageTower; damageTower=function(t,d,...a){ window.__dm+=Math.min(d,t.hp||0); return window.__dt0(t,d,...a); }; } window.__aaB=window.__aaB&&aa?1:0; startWave(); G.spawns=[]; const H=[]; for (let k=0;k<3;k++){ const e=spawnEnemy('hind', 0, 0); if (!e.pack){ e.drop=null; packJoin(e); } H.push(e); for (let i=0;i<30*2.5;i++){ G.lives=99; update(1/30);} }
  let off=0, bear=new Set(), towHit=0, hp0=G.towers.reduce((s,t)=>s+(t.hp||0),0), packs=(G.packs||[]).length, tgt=(G.packs||[])[0]&&G.packs[0].tg&&(G.packs[0].tg.o.type), sts={};
  const lives0=99; let breaches=0; const l0=(G.breaches||[]).length;
  for (let i=0;i<30*150;i++){ G.lives=99; G.wx='clear'; update(1/30);
    if (i%%15===0) for (const e of H) if (e.alive){ const nr=nearestRoad(e.x,e.y); off=Math.max(off, nr.d); if (e.pack){ sts[e.pack.st]=(sts[e.pack.st]||0)+1; const P=e.pack.P; if (P.tg && e.pack.st==='run' && dist(e.x,e.y,P.tg.x,P.tg.y)<130) bear.add(Math.round(Math.atan2(e.y-P.tg.y,e.x-P.tg.x)/0.6)); } }
    if (!H.some(e=>e.alive)) break; }
  return { aaBuilt: window.__aaB, towerDmg: Math.round(window.__dm), sq: G.towers.reduce((s,t)=>s+t.soldiers.filter(x=>!x.alive).length,0), dbg: H.map(e=>[e.type,Math.round(e.x),Math.round(e.y),!!e.pack,e.hp|0,e.left?1:0]), aa, packs, tgt, offRoadMax: Math.round(off), bearings: bear.size, states: sts, alive: H.filter(e=>e.alive).length, killed: H.filter(e=>!e.alive && !e.left && e.hp<=0).length, breached: (G.breaches||[]).length-l0, t: Math.round(G.t), errs: (window.__INV||{}).fails||0 }; }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html'); await pg.wait_for_timeout(800)
        await pg.add_script_tag(content=open(f'{ROOT}/test/invariants.js').read())
        for leg in (0,1):
          await pg.evaluate('(l)=>{window.__legacy=l}', leg)
          for aa in (False, True):
            r = await pg.evaluate(CASE % LI, aa); r.pop('dbg'); r.pop('states'); print('legacy' if leg else 'pack  ', json.dumps(r))
        print('INV', json.dumps(await pg.evaluate("()=>window.__INV && {fails: window.__INV.fails, first: (window.__INV.log||[]).slice(0,4)}")))
        print('ERRS', errs[:3]); await b.close()
asyncio.run(main())
