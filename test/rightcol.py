"""Field manual card sits at the top of the right-hand column with NEW THREAT cards stacked under it (build 114)."""
from fgpaths import ROOT, CHROME
import asyncio, json, os, sys
from playwright.async_api import async_playwright
HTML = sys.argv[1] if len(sys.argv) > 1 else 'out/fulda-gap-86.html'
SETUP = r"""()=>__TD.ev(`(()=>{ loadLevel(12, 5); newGame(); SCREEN='play'; HINTS_OFF=false; G.hintQ=[]; G.hintSeen={}; G.lives=99; G.supply=1e5; G.wx='clear'; QUAL.tick=()=>{};
  HINTS.add('flank'); G.hintQ[0].t=1; G.hintQ[0].held=true; G.hintQ[0].life=999;
  for (const k of ['t72','hind']) { G.cards.push({type:k, t:99, age:0}); } return 1; })()`)"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await pg.goto('file://' + os.path.abspath(HTML) + '?test'); await pg.wait_for_timeout(900)
        await pg.evaluate(SETUP); await pg.wait_for_timeout(400)
        r = json.loads(await pg.evaluate(r"""()=>__TD.ev(`JSON.stringify({hint:HINTS.rect(), hits:UI.hits.filter(h=>/^(hint|card)/.test(h.id||'')).map(h=>[h.id,h.x,h.y,h.w,h.h])})`)"""))
        print(r); await pg.screenshot(path='/tmp/gal/rightcol.png')
        hr = r['hint']; cards = [h for h in r['hits'] if h[0].startswith('card') and not h[0].startswith('cardx')]
        ok = hr and hr[0] > 900 and cards and all(c[2] >= hr[3] for c in cards) and all(abs(c[1]-hr[0])<1 for c in cards) and not errs
        print('ERRS', errs); print('PASS' if ok else 'FAIL'); await b.close()
asyncio.run(main())
