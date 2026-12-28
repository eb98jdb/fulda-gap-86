"""Every helicopter that flies across country keeps away from air defence, on both sides (James, 24 Dec 2026).
Each case flies the same errand twice, once by crews who know where the air defence is and once by crews who do not, and
compares the time spent under it. Every helicopter must also finish its errand: going round must never leave one circling.
Usage: heliavoid.py [html]   Prints one line per case, then PASS or FAIL."""
from fgpaths import ROOT, CHROME
import asyncio, os, sys
from playwright.async_api import async_playwright
HTML = sys.argv[1] if len(sys.argv) > 1 else f'{ROOT}/out/fulda-gap-86.html'
SETUP = r"""window.__set = (li, seed) => { Math.random = mulberry(seed); loadLevel(li, 5); newGame(); SCREEN = 'play'; G.supply = 1e6; G.lives = 1e6; UNL = unlockedAt(LAST); QUAL.tick = () => {}; G.hintQ = []; HINTS_OFF = true; G.haloPlan = null; G.wx = 'clear';
  for (const f of ['fow', 'f15', 'hornet', 'gazelle', 'lynx', 'stingerCall', 'huey', 'navy', 'iowa', 'spectre', 'fpf', 'jeep']) UNL.feat.delete(f); G.countdown = 1e9; };
window.__cov0 = zsuCover; window.__N = 30 * 200;"""
# Soviet side: two Air Defence sites and four trenches. Returns [frames under cover on the way, finished, landings under cover, landings]
SOV = r"""([kind, aware, li, seed]) => { __set(li, seed); const mid = SLOTS.map((s, k) => [k, dist(s[0], s[1], ...(kind === 'halo' ? (q => [q.x, q.y])(pathAt(PATHS[0], PATHS[0].len * .27)) : [WW * .55, WH / 2]))]).sort((a, b) => a[1] - b[1]).map(a => a[0]);
  build(mid[0], 'aa'); build(mid[3], 'aa'); if (kind === 'halo') for (const t of G.towers) { upgrade(t); upgrade(t); } for (const k of mid.slice(4)) if (G.towers.length < 7) build(k, 'trench'); updTower = () => {};
  for (const t of G.towers) t.hp = t.max = 1e9;
  const E = []; let cov = 0, land = 0, landCov = 0, seen = new Set();
  if (kind === 'halo') { G.haloPlan = { wave: 1, on: true, next: 1e9, trips: 0 }; const c0 = aaCover; if (!aware) aaCover = () => 0; launchHalo(G.haloPlan); aaCover = c0; E.push(G.haloPlan.inflight); }
  else for (let k = 0; k < (kind === 'pack' ? 3 : 1); k++) { AN2.share = 0; const e = spawnEnemy(kind === 'hip' ? 'hip' : 'hind', 0, 0); if (kind === 'pack') { e.drop = null; if (!e.pack) packJoin(e); } if (kind === 'drop') { if (e.pack) { e.pack.P.dead = true; e.pack.P.m = []; e.pack = null; } e.drop = { at: e.P.len * .5, n: 4, k: 0, dt: 0, t: -1 }; } E.push(e); }
  for (const e of E) { e.hp = e.max = 1e9; e.aaAware = aware; }
  for (let i = 0; i < __N && E.some(e => e.alive); i++) { G.lives = 1e6; G.countdown = 1e9; update(1 / 30);
    for (const e of E) { if (!e.alive) continue; const c = aaCover(e.x, e.y) > 0, attack = e.pack && (e.pack.st === 'run' || e.pack.st === 'brk' || e.pack.st === 'out'); if (c && !attack) cov++;
      const down = e.halo ? e.halo.st === 'land' : e.hip ? e.hip.st === 'land' : e.drop && e.drop.t >= 0; if (down && !seen.has(e)) { seen.add(e); land++; if (c) landCov++; } } }
  return [cov, E.every(e => !e.alive), landCov, land]; }"""
# NATO side: a parked Shilka and an SA-8 with no missiles left, on the straight line to the objective
NATO = r"""([kind, aware, li, seed]) => { __set(li, seed); zsuCover = aware ? __cov0 : () => 0; const P = PATHS[0], q = pathAt(P, P.len * .5), foe = (t, d) => { const e = spawnEnemy(t, 0, P.len * d); e.hp = e.max = 1e9; e.spd = 0; if (e.sam) e.sam.n = 0; return e; };
  const tank = foe('t72', .3), sh = foe('shilka', .5); updApache.x = 0; let hx = clamp(q.x + 330, 60, WW - 60), hy = clamp(q.y + rand(-60, 60), 60, WH - 60); if (hx - q.x < 230) sh.x0 = 1;
  sh.P = { ...P }; const fix = () => { sh.x = hx - 330; sh.y = hy; }; fix();
  const y = clamp(hy + rand(-60, 60), 40, WH - 40), A = { k: kind, x: -90, y, sx: -90, sy: y, hx, hy, tx: hx, ty: hy, st: 'in', z: 40, ang: 0, rot: 0, sway: 0, hov: 0, i: 1, hp: 1e9, mcd: 1e9, gcd: 1e9, dur: 1, hot: 2, cd: 0, t: 0, trips: 1 };
  if (kind === 'huey') Object.assign(A, { evac: true, tgt: {}, cap: 0, col: '#fff', aboard: 0 });
  if (kind === 'chinook') Object.assign(A, { howLift: 'ammo', rounds: 0 });
  if (kind === 'uh60') { A.q = { x: hx, y: hy, rx: hx, ry: hy + 10, soldiers: [{ alive: true, x: hx, y: hy, hp: 1, max: 1 }], type: 'para' }; A.st = 'fly'; A.cargo = A.q; }
  if (kind === 'mh6') { A.q = G.sf = { soldiers: [] }; }
  G.air = [A]; let cov = 0, i = 0; const f = { apache: updApache, gazelle: updGazelle, huey: updEvacHeli, chinook: updHowLift, uh60: updUH60, mh6: updMH6 }[kind]; let on = true;
  for (; i < 30 * 120 && on; i++) { G.t += 1 / 30; fix(); A.moved = 9; on = f(A, 1 / 30); if (A.st !== 'hover' && A.st !== 'land' && __cov0(A.x, A.y) > 0) cov++; }
  zsuCover = __cov0; return [cov, !on, 0, 0]; }"""
CASES = [('SOV', k, LI) for k in ('pack', 'drop', 'hip', 'halo') for LI in (7, 11, 18)] + [('NATO', k, LI) for k in ('apache', 'gazelle', 'huey', 'chinook', 'uh60', 'mh6') for LI in (7, 11)]
SEEDS = range(1, 7)

async def case(b, side, kind, li, out):
    c = await b.new_context(viewport={'width': 1280, 'height': 720}); await c.add_init_script('window.requestAnimationFrame = () => 0;')
    pg = await c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    await pg.goto('file://' + os.path.abspath(HTML) + '?test'); await pg.wait_for_timeout(500)
    await pg.evaluate(f'()=>{{{SETUP}}}')
    T = {True: [0, 0, 0, 0], False: [0, 0, 0, 0]}
    for aware in (True, False):
        for s in SEEDS:
            r = await pg.evaluate(SOV if side == 'SOV' else NATO, [kind, aware, li, s]); T[aware] = [x + int(y) for x, y in zip(T[aware], r)]
    a, u = T[True], T[False]; n = len(SEEDS); out.append((side, kind, li, a, u, n, errs[:1])); await c.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); out = []; sem = asyncio.Semaphore(3)
        async def go(c):
            async with sem: await case(b, *c, out)
        await asyncio.gather(*[go(c) for c in CASES]); await b.close()
    bad = 0; tot = {}
    for side, kind, li, a, u, n, errs in sorted(out, key=str):
        print(f"{side:4} {kind:8} m{li + 1:<2} seconds under cover: aware {a[0] / 30 / n:5.1f}, unaware {u[0] / 30 / n:5.1f}; finished {a[1]}/{n}; landings under cover: aware {a[2]}/{a[3]}, unaware {u[2]}/{u[3]}", errs or '')
        if a[1] < n or errs: bad += 1
        t = tot.setdefault(kind, [0, 0, 0, 0]); t[0] += a[0]; t[1] += u[0]; t[2] += a[2]; t[3] += u[2]
    for k, (a, u, la, lu) in tot.items():
        ok = u > 0 and a < u * .7 and la <= lu
        print(f"{'ok  ' if ok else 'BAD '} {k}: {a} frames under cover against {u}, {la} landings under cover against {lu}"); bad += not ok
    print('FAIL' if bad else 'PASS')
asyncio.run(main())
