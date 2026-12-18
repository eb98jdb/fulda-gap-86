"""Dead specialist: clicking the skull asks to confirm, a second click sends a replacement from his DZ (build 113)."""
from fgpaths import ROOT, CHROME
import asyncio, json, sys
from playwright.async_api import async_playwright
HTML = sys.argv[1] if len(sys.argv) > 1 else 'out/fulda-gap-86.html'
SETUP = r"""()=>__TD.ev(`(()=>{ loadLevel(12, 5); newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.lives=99; G.supply=1e5; UNL=unlockedAt(LAST); G.wx='clear'; QUAL.tick=()=>{};
  const d=build(5,'dz'); upgrade(d); recruitOp(d,'fo'); recruitOp(d,'gb'); opLost(G.ops.find(o=>o.kind==='fo')); return JSON.stringify({ops:G.ops.map(o=>o.kind), dead:G.opDead.length}); })()`)"""
STATE = r"""()=>__TD.ev(`JSON.stringify({ops:G.ops.filter(o=>o.alive).map(o=>o.kind), dead:(G.opDead||[]).length, supply:G.supply, armed:!!(G.opArm&&opArmed(G.opArm.d))})`)"""
CLICK = r"""()=>__TD.ev(`(()=>{ const h=UI.hits.find(h=>h.id==='ops1'); if(!h) return 'nohit'; h.fn(); return 'ok'; })()`)"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        import os; await pg.goto('file://' + os.path.abspath(HTML) + '?test'); await pg.wait_for_timeout(900)
        print('setup', await pg.evaluate(SETUP)); await pg.wait_for_timeout(300)
        s0 = json.loads(await pg.evaluate(STATE)); print('before', s0)
        print(await pg.evaluate(CLICK)); await pg.wait_for_timeout(300)
        s1 = json.loads(await pg.evaluate(STATE)); print('one click', s1); await pg.screenshot(path='/tmp/gal/opreplace_armed.png')
        print(await pg.evaluate(CLICK)); await pg.wait_for_timeout(300)
        s2 = json.loads(await pg.evaluate(STATE)); print('two clicks', s2); await pg.screenshot(path='/tmp/gal/opreplace_done.png')
        ok = s0['dead']==1 and s1['dead']==1 and s1['armed'] and 'fo' not in s1['ops'] and s2['dead']==0 and 'fo' in s2['ops'] and s2['supply']<s1['supply'] and not errs
        print('ERRS', errs); print('PASS' if ok else 'FAIL'); await b.close()
asyncio.run(main())
