"""Wave titles name only what the wave really contains (build 115), and the met report mentions only aircraft on call."""
from fgpaths import ROOT, CHROME
import asyncio, json, os, sys
from playwright.async_api import async_playwright
HTML = sys.argv[1] if len(sys.argv) > 1 else 'out/fulda-gap-86.html'
JS = r"""()=>__TD.ev(`(()=>{ const NEED={'Hinds overhead':['hind'],'Shilkas cover the armour':['shilka'],'T-80s identified':['t80'],'Paratroopers in the air':['vdv','bmd'],'Air assault':['hip'],'GUARDS COMMAND TANK SIGHTED':['boss'],'COMMAND GROUP SIGHTED':['bossCmd'],'ARTILLERY SPOTTER SIGHTED':['bossSpot'],'BMPs moving up':['bmp','btr70'],'Scout cars probing the gap':['brdm']};
  const bad=[], seen={}, met=[];
  for (let lv=0; lv<LEVELS.length; lv++) { loadLevel(lv, 5); newGame(); UNL=unlockedAt(lv);
    for (let n=1;n<=WAVES.length;n++) { const s=waveSub(n), ty=new Set(WAVES[n-1].map(g=>g[1])); seen[s]=(seen[s]||0)+1; if (NEED[s] && !NEED[s].some(t=>ty.has(t))) bad.push(lv+1+'/'+n+' '+s); if (!s) bad.push(lv+1+'/'+n+' empty'); }
    const A=wxAir(); for (const k of ['clear','overcast','rain','fog','storm','night','snow','blizzard']) { const m=wxMet(k); if (!A.bomb && /bomb/i.test(m)) met.push(lv+1+' '+k+': '+m); if (!A.a10 && /Hogs/.test(m)) met.push(lv+1+' '+k+': '+m); if (!(A.a10||A.bomb||A.c130||A.heli) && /aircraft/.test(m)) met.push(lv+1+' '+k+': '+m); const e=wxEff(k).join(' | '); if (!A.bomb && /F-111/.test(e)) met.push(lv+1+' eff '+k+': '+e); }
  }
  return JSON.stringify({bad, seen, met, m2: (loadLevel(1,5), newGame(), UNL=unlockedAt(1), ['clear','overcast','rain'].map(wxMet)), m6: (loadLevel(5,5), newGame(), UNL=unlockedAt(5), ['storm','fog'].map(wxMet).concat(wxEff('storm'))) }); })()`)"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page()
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await pg.goto('file://' + os.path.abspath(HTML) + '?test'); await pg.wait_for_timeout(900)
        r = json.loads(await pg.evaluate(JS))
        print('titles', json.dumps(r['seen'], indent=0)); print('mission 2', r['m2']); print('mission 6', r['m6'])
        print('BAD', r['bad']); print('MET', r['met'][:10]); print('ERRS', errs)
        print('PASS' if not r['bad'] and not r['met'] and not errs else 'FAIL'); await b.close()
asyncio.run(main())
