"""Worst-case frame times (ChatGPT review FG-06 and FG-13; stability plan pass 4, 21 Dec). The busiest scene the
game can make: mission 29 at 1024x768, eight positions including an MLRS, a 40-vehicle column with infantry and
Hinds, 12 buildings burning or collapsed, felled trees, a sniper team, villagers and an evacuation flight, snow.
Measures update and draw time per frame (median, 95th and 99th percentile, longest), at zoom 1 and 2, and counts
building line-of-sight and cover checks per frame. Fails if the 99th percentile frame is over 33 ms.
usage: python3 test/perf_stress.py [--report]   (--report prints the numbers and never fails)"""
import sys, json
from fgpaths import ROOT, CHROME
from playwright.sync_api import sync_playwright
SETUP = r"""() => __TD.ev(`(()=>{ loadLevel(28, 11); newGame(); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true; G.supply = 1e6; G.wx = 'snow'; G.wave = 6;
  const T = ['trench', 'th', 'arty', 'aa', 'trench', 'th', 'trench', 'aa']; SLOTS.slice(0, 8).forEach((s, i) => { try { const t = build(i, T[i]); for (let L = 1; L < 4; L++) upgrade(t, L === 3 ? 'B' : t.branch); } catch (e) {} });
  const K = ['t72', 'bmp', 'inf', 'inf', 't80', 'btr70', 'inf', 'shilka', 'bmp', 'inf'];
  for (let i = 0; i < 40; i++) spawnEnemy(K[i % K.length], i % PATHS.length, 40 + Math.floor(i / PATHS.length) * 22);
  for (let i = 0; i < 4; i++) spawnEnemy('hind', i % PATHS.length, 30 + i * 40);
  const B = BLD.list().slice(0, 12); for (const b of B) { FX.explode(b.x, b.y, 2); FX.explode(b.x, b.y, 2); b.fire = 1e4; }
  for (const P of PATHS) { const q = pathAt(P, P.len * .45); pgFellTree(null, { x: q.x, y: q.y }, { call: 'STRESS' }); }
  if (typeof snipInsert === 'function') snipInsert();
  const tr = G.towers.find(t => t.type === 'trench'); if (tr) for (let k = 0; k < 12; k++) CIV.villager(tr.x + 90 + k * 4, tr.y + 30, 1, 0);
  for (let k = 0; k < 90; k++) update(1 / 30);
  window.__PERF = { blocks: 0, cover: 0 }; const b0 = BLD.blocks, c0 = BLD.coverOf;
  BLD.blocks = function () { window.__PERF.blocks++; return b0.apply(this, arguments); }; if (c0) BLD.coverOf = function () { window.__PERF.cover++; return c0.apply(this, arguments); };
  return { enemies: G.enemies.filter(e => e.alive).length, air: G.air.length, burning: BLD.list().filter(b => b.fire > 0).length, trees: (G.obst || []).filter(o => o.tree).length + (G.felling || []).length, civ: CIV.V.length, fx: FX.P.length }; })()`)"""
MEASURE = r"""(z) => __TD.ev(`(()=>{ setZoom(${z}); const e = G.enemies.find(x => x.alive && !x.air); if (e) camCentre(e.x, e.y);
  const U = [], D = [], N = 300; window.__PERF.blocks = 0; window.__PERF.cover = 0;
  for (let k = 0; k < N; k++) { G.lives = 20; const a = performance.now(); update(1 / 30); const b = performance.now(); draw(); const c = performance.now(); U.push(b - a); D.push(c - b); }
  const q = (A, p) => { const s = A.slice().sort((x, y) => x - y); return Math.round(s[Math.min(s.length - 1, Math.floor(p * s.length))] * 10) / 10; };
  const T = U.map((u, i) => u + D[i]);
  return { zoom: ${z}, update: { p50: q(U, .5), p95: q(U, .95), p99: q(U, .99) }, draw: { p50: q(D, .5), p95: q(D, .95), p99: q(D, .99) }, frame: { p50: q(T, .5), p95: q(T, .95), p99: q(T, .99), max: q(T, 1) },
    blocksPerFrame: Math.round(window.__PERF.blocks / N), coverPerFrame: Math.round(window.__PERF.cover / N), enemies: G.enemies.filter(x => x.alive).length, fx: FX.P.length }; })()`)"""
F = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME)
    c = b.new_context(viewport={'width': 1024, 'height': 768}); c.add_init_script('window.requestAnimationFrame = () => 0;')
    pg = c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.goto(f'file://{ROOT}/out/fulda-gap-86.html'); pg.wait_for_timeout(1000)
    scene = pg.evaluate(SETUP); print('scene', json.dumps(scene))
    for z in (1, 2):
        r = pg.evaluate(MEASURE, z); print(json.dumps(r))
        if r['frame']['p99'] > 33: F.append(f"zoom {z}: 99th percentile frame {r['frame']['p99']} ms (limit 33)")
    F += ['page error: ' + e for e in errs]; b.close()
for f in F: print('  -', f)
if '--report' in sys.argv: print('PASS (report only)'); sys.exit(0)
print('PASS' if not F else 'FAIL'); sys.exit(1 if F else 0)
