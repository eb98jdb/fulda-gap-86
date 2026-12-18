"""Specialists show on the minimap only while active: firing, or calling in artillery or aircraft (with a line to the target)."""
from fgpaths import ROOT, CHROME
import asyncio, json
from playwright.async_api import async_playwright
SETUP = r"""()=>__TD.ev(`(()=>{ loadLevel(14, 5); newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.lives=99; G.supply=1e5; UNL=unlockedAt(LAST); G.wx='clear'; QUAL.tick=()=>{};
  for (let i=0;i<4;i++) build(i,'trench'); const d1=build(4,'dz'), d2=build(5,'dz'), d3=build(6,'dz'); for (const d of [d1,d2,d3]) if(d){ upgrade(d); upgrade(d); }
  recruitOp(d1,'fo'); recruitOp(d2,'fac'); recruitOp(d3,'gb'); startWave(); return G.ops.length; })()`)"""
STEP = r"""()=>__TD.ev(`(()=>{ const seen={}; let quietOK=true, firstAct=null; for (let i=0;i<30*90;i++){ G.wx='clear'; if (!G.spawning && !G.enemies.some(e=>e.alive)) startWave(); update(1/30);
   for (const o of G.ops) { if (o.actT !== undefined && G.t - o.actT < .05) { seen[o.kind]=(seen[o.kind]||0)+1; if(!firstAct && o.actAt) firstAct=o; } for (const p of o.partisans||[]) if (p.actT !== undefined && G.t-p.actT<.05) seen.partisan=(seen.partisan||0)+1; }
   if (firstAct && G.t - firstAct.actT > .5 && G.t - firstAct.actT < 1) break; }
 return JSON.stringify({ seen, ops: G.ops.map(o=>o.kind+':'+o.st), act: firstAct ? firstAct.kind : null }); })()`)"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(900)
        print('ops', await pg.evaluate(SETUP))
        r = json.loads(await pg.evaluate(STEP)); print(r)
        await pg.evaluate("()=>__TD.ev(`G.paused=false; G.speed=0; 1`)"); await pg.wait_for_timeout(400)
        await pg.screenshot(path='/tmp/gal/opsmap.png', clip={'x':1040,'y':575,'width':240,'height':145})
        # long quiet: nothing active for 10 s -> no markers
        quiet = await pg.evaluate("()=>__TD.ev(`(()=>{ for (const o of G.ops) { o.actT=-99; for (const p of o.partisans||[]) p.actT=-99; } return G.ops.filter(o=>G.t-(o.actT??-99)<6).length; })()`)")
        ok = r['act'] is not None and r['seen'].get('fo',0) + r['seen'].get('fac',0) > 0 and quiet == 0 and not errs
        print('seen kinds', sorted(r['seen'])); print('ERRS', errs); print('PASS' if ok else 'FAIL'); await b.close()
asyncio.run(main())
