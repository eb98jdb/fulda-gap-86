"""Engineer siting (alongRoad is coarse, for information): one click lays a whole obstacle belt (mines, wire, teeth) in that order along the road; bad spots are refused; at the limit the oldest belt moves."""
from fgpaths import ROOT, CHROME
import asyncio, json
from playwright.async_api import async_playwright
JS = r"""()=>{ loadLevel(4, 5); newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.lives=99; G.supply=1e5; G.wx='clear'; UNL=unlockedAt(LAST);
  for (let i=0;i<30;i++) update(1/30);
  let t=null; for (let s=0;s<SLOTS.length && !t;s++) t=build(s,'ce');
  const pts=[]; for (const P of PATHS) for (let d=120; d<P.len-40; d+=12){ const q=pathAt(P,d); if (ceBelt(t,q.x,q.y).ok) pts.push(q); }
  const bad = ceBelt(t, t.x+700, t.y).why;
  const p1 = pts[0], ok1 = cePlaceBelt(t, p1.x, p1.y);
  for (let i=0;i<30*30;i++) update(1/30);
  const B = ceBelt(t, p1.x, p1.y);   // where the parts should be
  const built = B.parts.map(pt => { const L = pt.k==='teeth'? G.obst : pt.k==='wire'? G.wire : G.apm; return pt.k + ':' + L.some(o=>o.t===t && o.user && dist(o.x,o.y,pt.p.x,pt.p.y)<6); });
  const P0 = PATHS.find(P=>dist(pathAt(P,pathNear(P,p1.x,p1.y)).x,pathAt(P,pathNear(P,p1.x,p1.y)).y,p1.x,p1.y)<5) || PATHS[0];
  const order = ['apm','wire','teeth'].map(k=>{ const L = k==='teeth'? G.obst : k==='wire'? G.wire : G.apm; const o=L.find(o=>o.t===t && o.user); if (!o) return null; let bs=0, bd=1e9; for (let s=0;s<P0.len;s+=2){ const q=pathAt(P0,s), d=dist(q.x,q.y,o.x,o.y); if (d<bd){bd=d;bs=s;} } return bs; });
  const far = pts.find(q=>dist(q.x,q.y,p1.x,p1.y)>200); const ok2 = far ? cePlaceBelt(t, far.x, far.y) : null;
  for (let i=0;i<30*30;i++) update(1/30);
  const counts = { teeth: ceHave(t,'teeth').length, wire: ceHave(t,'wire').length, apm: ceHave(t,'apm').length }, belts = ceBelts(t);
  return { cands: pts.length, bad, ok1, built, alongRoad: order, ok2, counts, belts, queue: (t.userQ||[]).length };
}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME); pg=await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html'); await pg.wait_for_timeout(800)
        r = await pg.evaluate(JS); print(json.dumps(r))
        o = r['alongRoad']; ok = r['ok1'] and all(x.endswith('true') for x in r['built']) and r['ok2'] and r['counts'] == {'teeth': 1, 'wire': 1, 'apm': 1} and r['bad'] and not errs
        print('ERRS', errs[:3]); print('PASS' if ok else 'FAIL'); await b.close()
asyncio.run(main())
