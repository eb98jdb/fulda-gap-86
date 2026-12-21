"""Ground units cross rivers only at bridges and pontoons (James, 21 Dec: "make sure all ground units are only able
to cross rivers via bridges or crossings"). Before the fix a 20-mission bot survey found tanks and BMPs fording
frozen rivers on cross-country runs, and engineers, paratroopers, Special Forces, partisans, snipers, Spetsnaz and
civilians walking straight across the water; riflemen and wide-laned vehicles also hung off the sides of bridges.

  - Survey: on every mission with a river, in two map layouts, no cross-country run (flank, cross track or cut lane)
    touches the water.
  - Play: bot games on four river missions (Kinzig 9, frozen 16 and 20, the Rhine 29). Every frame every ground unit
    of either side and every civilian is checked: none may stand well out in the water (more than 5 px in from the
    bank and off every bridge deck), and none may get from one bank to the other except over a bridge or pontoon.
    The PT-76 and the Aist hovercraft swim on purpose and are left out.
                                                   python3 test/rivers.py   prints PASS or FAIL"""
import asyncio, json, os, sys
from fgpaths import ROOT, CHROME
from playwright.async_api import async_playwright

PAGE = 'file://' + os.path.join(ROOT, 'out', 'fulda-gap-86.html')
BOT = open(os.path.join(ROOT, 'test', 'auto.js')).read()
QUIET = 'window.requestAnimationFrame = () => 0;'   # repeatable bot games (CLAUDE.md)

SURVEY = r"""(() => { const bad = []; let n = 0;
  for (let li = 0; li < LEVELS.length; li++) for (const sd of [1, 2]) { loadLevel(li, sd); if (!RIVERP) continue; n++;
    for (const f of FLANKS) for (let s = 0; s < f.P.len; s += 6) { const q = pathAt(f.P, s); if (riverD(q.x, q.y) < 13 && nearestRoad(q.x, q.y).d > 20) { bad.push(`m${li + 1} seed ${sd}`); break; } } }
  return JSON.stringify({ n, bad: [...new Set(bad)] }); })()"""

# Counted against the river and the roads directly, not with the game's own riverWet, so the test does not trust
# the code it is testing. 'deep': well out in the water (riverD < 8, more than 21 px from any road, which is past
# the bridge rails). 'over': changed banks while more than 30 px from every road.
HOOK = r"""(() => { window.__RV = { deep: {}, over: {} }; const u0 = update, SIDE = new WeakMap();
  const rec = (k, o) => { const n = nearestOnPath(RIVERP, o.x, o.y); if (n.d > 120) { SIDE.delete(o); return; }
    const sd = Math.sign(Math.cos(n.ang) * (o.y - n.y) - Math.sin(n.ang) * (o.x - n.x)), rd = n.d / RIVER_K, nr = nearestRoad(o.x, o.y).d, prev = SIDE.get(o); SIDE.set(o, sd);
    if (rd < 8 && nr > 21) __RV.deep[k] = (__RV.deep[k] || 0) + 1;
    if (prev !== undefined && prev !== sd && sd !== 0 && nr > 30) __RV.over[k] = (__RV.over[k] || 0) + 1; };
  update = function (dt) { u0(dt); if (!G || !RIVERP) return;
    for (const e of G.enemies) if (e.alive && !e.air && !e.para && !(e.z > 0) && e.type !== 'pt76' && e.type !== 'aist') rec('enemy ' + e.type, e);
    for (const so of friendlySoldiers()) rec('soldier', so);
    for (const en of G.engs || []) if (!en.gone) rec('engineer', en);
    for (const j of G.jeeps || []) if (j.alive) rec('jeep', j);
    for (const o of G.ops || []) { if (o.alive && !(o.z > 0)) rec('special forces', o); for (const p of o.partisans || []) if (p.alive) rec('partisan', p); }
    for (const s of G.snipers || []) if (s.st !== 'in') for (const m of s.men) if (m.alive) rec('sniper', m);
    for (const c of CIV.L) if (c.x !== undefined && c.st !== 'gone') rec('civilian', c); for (const c of CIV.V.concat(CIV.R)) rec('civilian', c);
  }; return 1; })()"""
GAMES = [9, 16, 20, 29]
DEEP_MAX = 60   # frames, all units together: a man knocked into the shallows by a blast, a paratrooper wading out


async def game(b, li):
    c = await b.new_context(viewport={'width': 1280, 'height': 720}); await c.add_init_script(QUIET)
    pg = await c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    try:
        await pg.goto(PAGE + '?level=1'); await pg.wait_for_timeout(600)
        await pg.evaluate('(s) => __TD.ev(s)', HOOK)
        r = await pg.evaluate(BOT, [li - 1, 1, 0.8])
        return li, r['end'], json.loads(await pg.evaluate('() => JSON.stringify(window.__RV)')), errs
    finally:
        await c.close()


async def main():
    ok = True
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME) if CHROME else await p.chromium.launch()
        pg = await b.new_page(); await pg.goto(PAGE + '?test'); await pg.wait_for_timeout(1200)
        r = json.loads(await pg.evaluate('(s) => __TD.ev(s)', SURVEY)); await pg.close()
        good = r['n'] > 20 and not r['bad']
        print(f"  {'ok  ' if good else 'FAIL'}  {r['n']} river layouts: " + ('no cross-country run fords a river' if not r['bad'] else 'runs through the water on ' + ', '.join(r['bad'][:8])), flush=True); ok &= good
        sem = asyncio.Semaphore(2)

        async def one(li):
            async with sem: return await game(b, li)
        for li, end, W, errs in await asyncio.gather(*(one(li) for li in GAMES)):
            deep, over = sum(W['deep'].values()), sum(W['over'].values())
            good = deep <= DEEP_MAX and not over and not errs
            print(f"  {'ok  ' if good else 'FAIL'}  mission {li} ({end}): {deep} unit-frames out in the water {W['deep'] or ''}, {over} crossings away from a bridge {W['over'] or ''}" + (f' page errors {errs[:2]}' if errs else ''), flush=True); ok &= good
        await b.close()
    print('PASS' if ok else 'FAIL'); sys.exit(0 if ok else 1)

asyncio.run(main())
