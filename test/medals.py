"""Medals: a medal earned mid-mission is awarded at once and announced with what it was for; it also appears in the mission's medal list."""
from fgpaths import ROOT, CHROME
import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300])); pg.on('console', lambda m: errs.append(m.text[:200]) if m.type=='error' else None)
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(900)
        r = json.loads(await pg.evaluate("""()=>__TD.ev(`(()=>{ PROGRESS.medals={}; loadLevel(6, 2); newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; for (let i=0;i<30;i++) update(1/30);
          G.bestStrike=12; for (let i=0;i<30;i++) update(1/30); return JSON.stringify({ won: Object.keys(PROGRESS.medals), pop: (G.medalPop||[]).map(p=>p.M.id), live: (G.liveMedals||[]).map(m=>m.id) }); })()`)"""))
        await pg.wait_for_timeout(900); await pg.screenshot(path='/tmp/gal/medal.png')
        r2 = json.loads(await pg.evaluate("""()=>__TD.ev(`(()=>{ for (let i=0;i<30;i++) update(1/30); const got = awardMedals('win'); return JSON.stringify({ all: got.map(m=>m.id) }); })()`)"""))
        print(r, r2)
        ok = r['won'] == ['devastator'] and r['pop'] == ['devastator'] and 'devastator' in r2['all'] and not errs
        print('ERRS', errs); print('PASS' if ok else 'FAIL'); await b.close()
asyncio.run(main())
