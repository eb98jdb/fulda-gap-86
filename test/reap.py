"""Real-time audio soak: plays busy missions with sound on and checks the node reaper.
Fails if a reaped (disconnected) node is ever connected again, if any long-lived node is reaped,
or if the pending list grows without bound."""
from fgpaths import ROOT, CHROME
import asyncio, sys
from playwright.async_api import async_playwright

PATCH = r"""()=>{ window.__bad=[]; const P=AudioNode.prototype, dc=P.disconnect, cn=P.connect;
  P.disconnect=function(...a){ if(!a.length && !window.__bed) this.__dead=true; return dc.apply(this,a); };
  P.connect=function(d,...a){ if(this.__dead||(d&&d.__dead)) window.__bad.push((this.constructor.name)+'->'+(d&&d.constructor?d.constructor.name:'?')+' '+(new Error().stack.split('\n')[2]||'').trim().slice(0,120)); return cn.call(this,d,...a); };
  /* silent background sounds unplug themselves and are plugged in again (05o_voices.js): only what the reaper unplugs is dead */
  __TD.ev(`for (const k of ['asleep', 'bed']) { const f = AU[k]; AU[k] = function (...a) { window.__bed = 1; try { return f.apply(this, a); } finally { window.__bed = 0; } }; }`); }"""
SETUP = r"""(lv)=>__TD.ev(`(()=>{ AU.init(); loadLevel(${lv}, 7); newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.lives=99; G.supply=99999; UNL=unlockedAt(LAST);
  for (let i=0;i<SLOTS.length;i++){ const t=build(i,['th','trench','arty','aa','ce','trench'][i%6]); if(t){upgrade(t);} }
  startWave(); G.speed=2; return AU.ctx.state; })()`)"""
CHECK = r"""()=>__TD.ev(`(()=>{ const keep=[AU.master,AU.comp,AU.lim,AU.post,AU.gFx,AU.gRadio,AU.gAnimal,AU.gMusic,AU.rev,AU.revG,...AU.bus,...(AU.busFar||[]),AU.rainG,AU.windG];
  if (AU.loops) for (const k in AU.loops) { keep.push(AU.loops[k].g); if (AU.loops[k].p) keep.push(AU.loops[k].p); }
  for (const M of [MUSIC,BATTLE,SYNTHW]) if (M.playing) keep.push(M.out, M.dl, M.fb, M.dlf);
  const dead = keep.filter(n=>n && n.__dead).length;
  if (G.wave < WAVES.length && !G.spawning && !G.enemies.length) startWave();
  return { state: AU.ctx.state, pend: AU._pend.length, reaped: AU.reaped, active: AU.active, deadKeep: dead, bad: window.__bad.length, wave: G.wave, foes: G.enemies.length, battle: BATTLE.playing }; })()`)"""

async def main():
    secs = int(sys.argv[1]) if len(sys.argv) > 1 else 30
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width': 1280, 'height': 720})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(800)
        await pg.evaluate(PATCH)
        fail = False
        for lv in (9, 21):
            print('mission', lv + 1, await pg.evaluate(SETUP, lv))
            last = None
            for i in range(secs // 5):
                await pg.wait_for_timeout(5000); last = await pg.evaluate(CHECK)
                print('  ', last)
            if last['deadKeep'] or last['bad'] or last['pend'] > 400 or last['reaped'] < 100: fail = True
        bad = await pg.evaluate("()=>window.__bad.slice(0,8)")
        print('bad samples', bad); print('ERRS', errs)
        print('FAIL' if fail or errs else 'PASS')
        await b.close()
asyncio.run(main())
