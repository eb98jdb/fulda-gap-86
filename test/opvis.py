"""Specialists and partisans: hidden while quiet in their hides, shown (with what they are doing) while active, and on the minimap."""
from fgpaths import ROOT, CHROME
import asyncio, json
from playwright.async_api import async_playwright
SETUP = r"""()=>__TD.ev(`(()=>{ loadLevel(12, 5); newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.lives=99; G.supply=1e5; UNL=unlockedAt(LAST); G.wx='clear'; QUAL.tick=()=>{};
  for (let i=0;i<5;i++){ const t=build(i, ['trench','th','arty','aa','trench'][i]); if(t) upgrade(t); }
  const ds=[]; for (let i=5;i<8;i++){ const d=build(i,'dz'); if(d){ upgrade(d); upgrade(d); ds.push(d);} }
  recruitOp(ds[0],'fo'); recruitOp(ds[1],'fac'); recruitOp(ds[2]||ds[0],'gb'); return G.ops.length; })()`)"""
STEP = r"""(n)=>__TD.ev(`(()=>{ const seen={}; let quietHidden=0, quietShown=0, activeShown=0, activeHidden=0;
  for (let i=0;i<${n};i++){ G.wx='clear'; if (!G.spawning && !G.enemies.some(e=>e.alive)) startWave(); update(1/30);
    const items=[]; opItems(items); const shown=new Set(items.map(it=>it.sol||it.op));
    for (const o of G.ops) { if (!o.alive || opGone(o)) continue; const act=opActive(o); if (act) { seen[o.kind+':'+(o.actK||'?')]=1; shown.has(o)?activeShown++:activeHidden++; } else if (['op','train','ambush'].includes(o.st) && !(G.t-(o.hitT??-99)<4) && G.sel?.ref!==o) { shown.has(o)?quietShown++:quietHidden++; } }
    for (const o of G.ops) for (const p of o.partisans) if (p.alive && !p.hidden) { if (opActive(p)) seen['partisan']=1; } }
  return JSON.stringify({ seen, quietHidden, quietShown, activeShown, activeHidden, st: G.ops.map(o=>o.kind+':'+o.st) }); })()`)"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(900)
        print('ops', await pg.evaluate(SETUP))
        tot = {'seen': {}, 'quietHidden':0,'quietShown':0,'activeShown':0,'activeHidden':0}
        for k in range(6):
            r = json.loads(await pg.evaluate(STEP, 30*25)); print(r)
            for kk in ('quietHidden','quietShown','activeShown','activeHidden'): tot[kk]+=r[kk]
            tot['seen'].update(r['seen'])
            # look at the most interesting active one
            await pg.evaluate("""()=>__TD.ev(`(()=>{ const o=G.ops.filter(o=>o.alive&&!opGone(o)&&opActive(o)).sort((a,b)=>b.actT-a.actT)[0] || G.ops.find(o=>o.partisans.some(p=>p.alive&&opActive(p))); if(o){ camCentre(o.x,o.y); } return 1; })()`)""")
            await pg.wait_for_timeout(400); await pg.screenshot(path=f'/tmp/gal/opvis{k}.png')
        print(tot)
        ok = tot['quietShown']==0 and tot['activeHidden']==0 and tot['quietHidden']>0 and tot['activeShown']>0 and len(tot['seen'])>=3 and not errs
        print('ERRS', errs); print('PASS' if ok else 'FAIL'); await b.close()
asyncio.run(main())
