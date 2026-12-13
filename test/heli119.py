"""Build 119: a Hind steers away from Vulcan cover ahead; a Cobra moves its hover spot out of Shilka cover; a Chinook routes round it."""
from fgpaths import ROOT, CHROME
import asyncio, json, os, sys
from playwright.async_api import async_playwright
HTML = sys.argv[1] if len(sys.argv) > 1 else 'out/fulda-gap-86.html'
JS = r"""()=>__TD.ev(`(()=>{ const r = {}; loadLevel(7, 5); newGame(); SCREEN='play'; G.supply=1e5; G.lives=99; UNL=unlockedAt(29); QUAL.tick=()=>{}; G.hintQ=[]; HINTS_OFF=true;
  const P = PATHS[0], q = pathAt(P, P.len * .45);
  let best = -1, bd = 1e9; SLOTS.forEach((s, k) => { const d = Math.abs(dist(s[0], s[1], q.x, q.y) - 150); if (d < bd) { bd = d; best = k; } }); const aa = build(best, 'aa'); aa.soldiers && aa.soldiers.forEach(s => s.hp = s.max = 1e6);
  const fly = aware => { const e = spawnEnemy('hind', 0, P.len * .2); e.hp = e.maxHp = 1e7; if (e.pack) { e.pack.P.m = e.pack.P.m.filter(x => x !== e); e.pack = null; } e.aaAware = aware; let inCov = 0, maxShift = 0;
    for (let i = 0; i < 30 * 30 && e.alive && e.d < P.len * .7; i++) { update(1/30); if (aaCover(e.x, e.y) > 0) inCov++; maxShift = Math.max(maxShift, Math.abs(e.lane - (e.lane0 ?? e.lane))); }
    e.alive = false; G.enemies = G.enemies.filter(x => x !== e); return [inCov, Math.round(maxShift)]; };
  [r.unawareFramesInCover] = fly(false); [r.hindFramesInCover, r.hindLaneShift] = fly(true);
  const sh = spawnEnemy('shilka', 0, P.len * .5); sh.hp = sh.maxHp = 1e7;
  const a = { k: 'apache', hx: sh.x + 40, hy: sh.y + 20, x: sh.x - 300, y: sh.y, st: 'in', i: 0, ang: 0, rot: 0, sway: 0, dur: 30, hp: 1, mcd: 0, gcd: 0 };
  heliLookout(a, 3, 'SNAKE 6', '#fff'); r.cobraMoved = !!a.moved; r.cobraCoverBefore = zsuCover(sh.x + 40, sh.y + 20); r.cobraCoverAfter = zsuCover(a.hx, a.hy);
  const c = { x: sh.x - 400, y: sh.y }; const R = heliRoute(c, sh.x + 400, sh.y); r.chinookVia = !!c.via;
  return JSON.stringify(r); })()`)"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await pg.goto('file://' + os.path.abspath(HTML) + '?test'); await pg.wait_for_timeout(900)
        r = json.loads(await pg.evaluate(JS)); print(r, errs[:1])
        ok = r['cobraMoved'] and r['cobraCoverAfter'] < r['cobraCoverBefore'] and r['chinookVia'] and r['hindLaneShift'] > 20 and r['hindFramesInCover'] < r['unawareFramesInCover'] and not errs
        print('PASS' if ok else 'FAIL'); await b.close()
asyncio.run(main())
