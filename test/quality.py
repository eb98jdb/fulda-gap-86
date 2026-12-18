"""Automatic graphics quality: steps down on slow frames, ignores a 30 fps low-power cap on tablets (but not on PCs), steps back up with headroom, caps canvas density."""
from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
RUN = r"""()=>__TD.ev(`(()=>{ const R={}; const run=(sec, iv, work)=>{ for (let t=0;t<sec*1000;t+=iv) QUAL.tick(iv, work, true); return QUAL.lv; };
 const reset=()=>{ QUAL.lv=0; QUAL.iv=16.7; QUAL.work=5; QUAL.jit=0; QUAL.prev=16.7; QUAL.bad=QUAL.good=0; QUAL.warm=0; QUAL.noUp=false; QUAL.lastDown=QUAL.lastUp=-1e9; resize(); };
 reset(); R.fast = run(30, 16.7, 4);
 reset(); UI.touch=true; R.lowPower = run(30, 33.4, 3);
 reset(); UI.touch=false; R.desk30 = run(30, 33.4, 3);
 reset(); R.slow3s = run(3.5, 34, 20); R.slow20s = run(20, 34, 20);
 R.dprAt3 = VIEW.dpr;
 R.recover = run(120, 16.7, 3);
 reset(); R.verySlow = run(4, 60, 4);
 reset(); { let t=0, i=0; while (t<20000) { const iv = i++ % 2 ? 33.4 : 16.7; QUAL.tick(iv, 3, true); t+=iv; } R.gpuBound = QUAL.lv; }
 reset(); UI.touch=true; { for (let t=0;t<30000;t+=33.4) QUAL.tick(33.4 + (Math.random()-.5)*1.5, 3, true); R.lowPowerJitter = QUAL.lv; } UI.touch=false;
 R.saved = localStorage.getItem('fuldagap86_q'); reset();
 return JSON.stringify(R); })()`)"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width':1180,'height':820}, device_scale_factor=2)
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(900)
        import json; r = json.loads(await pg.evaluate(RUN)); print(r)
        ok = r['fast']==0 and r['lowPower']==0 and r['desk30']>=1 and r['slow3s']==1 and r['slow20s']==3 and r['dprAt3']==1 and r['recover']<3 and r['verySlow']>=1 and r['gpuBound']>=1 and r['lowPowerJitter']==0 and not errs
        print('ERRS', errs); print('PASS' if ok else 'FAIL'); await b.close()
asyncio.run(main())
