"""OP Alpha special operation: setup, battery fire, Soviet pressure, observer loss and parachute replacement, the tower falling."""
import asyncio, json
from playwright.async_api import async_playwright
JS = r"""async (mode)=>{ startOpAlpha(); G.hintQ=[]; HINTS_OFF=true; G.supply=1e4;
  const O=G.opa, info={ site:[Math.round(O.x),Math.round(O.y)], roads: PATHS.length, waves: WAVES.length, ops: G.ops.map(o=>o.call) };
  for (let s=0;s<SLOTS.length;s++){ const k=['trench','th','arty','aa','trench','th'][s%6]; const t=build(s,k); if (t && mode==='strong'){ upgrade(t); upgrade(t);} }
  let killedFO=false, sawPara=false, sawHide=0, batKills=0; const ke=killEnemy; window.killEnemy=function(e){ if (e.by&&e.by.strike&&e.by.strike.k==='opa') batKills++; return ke(e); };
  const hp=[]; let n=0;
  for (let i=0;i<30*900 && SCREEN==='play';i++){ if (!G.spawning && !G.enemies.some(e=>e.alive) && G.wave<WAVES.length) startWave(); update(1/30);
    if (i===30*60 && mode==='kill'){ const f=G.ops.find(o=>o.kind==='fo'); if (f){ opHit(f,f,9999,'test'); killedFO=true; } }
    if (G.ops.some(o=>o.para)) sawPara=true; if (G.ops.some(o=>o.st==='op')) sawHide++;
    if (i%(30*30)===0) hp.push(Math.round(O.hp)); }
  return { ...info, mode, end: SCREEN, wave: G.wave, lives: G.lives, opHp: Math.round(O.hp), dead: O.dead, hp: hp.join(' '), batKills, killedFO, sawPara, hideFrames: sawHide, used: O.used, opsNow: G.ops.filter(o=>o.alive).map(o=>o.call+(o.para?'(para)':'')), stars: G.stars };
}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg=await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await pg.goto('file:///home/claude/fg/out/fulda-gap-86.html'); await pg.wait_for_timeout(800)
        await pg.add_script_tag(content=open('/home/claude/fg/test/invariants.js').read())
        for m in ('kill','strong','weak'):
            print(json.dumps(await pg.evaluate(JS, m)))
        print('INV', await pg.evaluate("()=>JSON.stringify(window.__INV && {fails:__INV.fails, log:(__INV.log||[]).slice(0,3)})"))
        print('ERRS', errs[:3]); await b.close()
asyncio.run(main())
