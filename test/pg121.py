"""Build 121: each partisan group raises its own cell, fights and does its own road work (mines, felled trees, heavy charges)."""
from fgpaths import ROOT, CHROME
import asyncio, json, os, sys
from playwright.async_api import async_playwright
HTML = sys.argv[1] if len(sys.argv) > 1 else 'out/fulda-gap-86.html'
JS = r"""()=>__TD.ev(`(()=>{ const out = {};
  for (const k of Object.keys(PGROUP)) {
    loadLevel(12, 5); newGame(); SCREEN='play'; G.supply=1e5; G.lives=99; UNL=unlockedAt(29); G.hintQ=[]; HINTS_OFF=true; QUAL.tick=()=>{};
    const dz = build(SLOTS.findIndex((s,i)=>!slotTower(i)), 'dz'); upgrade(dz); recruitOp(dz, 'gb'); const o = G.ops.find(x=>x.kind==='gb'); o.pg = k;
    const nr = pathAt(PATHS[0], PATHS[0].len*.5); o.x = nr.x + 60; o.y = nr.y; o.tx = o.x; o.ty = o.y; o.st = 'train'; o.trainT = 0.01; o.hp = o.max = 1e6;
    for (let i = 0; i < 30 * 50; i++) { update(1/30); o.x = nr.x + 60; o.y = nr.y; for (const p of o.partisans) { p.hp = Math.max(p.hp, 1); } }
    out[k] = { pg: o.pg, n: o.partisans.length, apm: (G.apm||[]).filter(f=>f.partisan).length, trees: (G.obst||[]).filter(f=>f.tree).length, charges: G.mines.filter(m=>m.pg).length };
  }
  return JSON.stringify(out); })()`)"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await pg.goto('file://' + os.path.abspath(HTML) + '?test'); await pg.wait_for_timeout(900)
        r = json.loads(await pg.evaluate(JS)); print(r, errs[:1])
        ok = r['wolv']['apm'] > 0 and r['forst']['trees'] > 0 and r['rail']['charges'] > 0 and r['heim']['apm'] > 0 and all(v['n'] >= 3 for v in r.values()) and not errs
        print('PASS' if ok else 'FAIL'); await b.close()
asyncio.run(main())
