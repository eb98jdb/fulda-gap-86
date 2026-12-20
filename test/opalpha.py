"""OP Alpha special operation: setup, battery fire, Soviet pressure, observer loss and parachute replacement, the tower falling."""
from fgpaths import ROOT, CHROME
import asyncio, json
from playwright.async_api import async_playwright
JS = r"""async (mode)=>{ loadLevel(0); newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.supply=1e4;
  const O=G.opa, info={ site:[Math.round(O.x),Math.round(O.y)], roads: PATHS.length, waves: WAVES.length, ops: G.ops.map(o=>o.call) };
  for (let s=0;s<SLOTS.length;s++){ const k=['trench','th','arty','aa','trench','th'][s%6]; const t=build(s,k); if (t && mode==='strong'){ upgrade(t); upgrade(t);} }
  let killedFO=false, sawPara=false, sawHide=0, batKills=0; const ke=killEnemy; window.killEnemy=function(e){ if (e.by&&e.by.strike&&e.by.strike.k==='opa') batKills++; return ke(e); };
  const hp=[]; let n=0;
  for (let i=0;i<30*900 && SCREEN==='play';i++){ if (!G.spawning && !G.enemies.some(e=>e.alive) && G.wave<WAVES.length) startWave(); update(1/30);
    if (i>=30*60 && mode==='kill' && !killedFO){ const f=G.ops.find(o=>o.kind==='fo' && o.alive); if (f){ opHit(f,f,9999,'test'); killedFO=true; } }   /* from 60 s on, the first observer alive: the Soviets sometimes get him first, and then there was none to kill at exactly 60 s (1 run in 14, CI 20 Dec) */
    if (G.ops.some(o=>o.para)) sawPara=true; if (G.ops.some(o=>o.st==='op')) sawHide++;
    if (i%(30*30)===0) hp.push(Math.round(O.hp)); }
  return { ...info, mode, end: SCREEN, wave: G.wave, lives: G.lives, opHp: Math.round(O.hp), dead: O.dead, hp: hp.join(' '), batKills, killedFO, sawPara, hideFrames: sawHide, used: O.used, opsNow: G.ops.filter(o=>o.alive).map(o=>o.call+(o.para?'(para)':'')), stars: G.stars };
}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME); pg=await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html'); await pg.wait_for_timeout(800)
        await pg.add_script_tag(content=open(f'{ROOT}/test/invariants.js').read())
        R = {}
        for m in ('kill','strong','weak'):
            R[m] = await pg.evaluate(JS, m); print(json.dumps(R[m]))
        print('INV', await pg.evaluate("()=>JSON.stringify(window.__INV && {fails:__INV.fails, log:(__INV.log||[]).slice(0,3)})"))
        ok = R['kill']['killedFO'] and R['kill']['sawPara'] and all(r['batKills'] > 0 and r['end'] in ('win', 'lose', 'report', 'finale') for r in R.values()) and not errs
        print('ERRS', errs[:3]); print('PASS' if ok else 'FAIL'); await b.close()
asyncio.run(main())
