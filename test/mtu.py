"""The MTU-20 bridging tank (James, 30 Dec: "Should the Soviets have a bridging tank?", "Add it"; src/07zzl_mtu.js): one a battle from
mission 18, in place of another vehicle, bridges a narrow river or a ditch, and no bridge if it dies first.

    python3 test/mtu.py            (build first: ./build.sh)
"""
import json, os, sys
from fgpaths import ROOT, CHROME
from playwright.sync_api import sync_playwright
from scenlib import run

SCEN = {}
START = r"""Math.random = mulberry(Number('SEED'));   // the same battle every time
  const F = [], ok = (c, m) => { if (!c) F.push(m); }, say = [];
  const start = (li, s = 7) => { loadLevel(li, s); newGame(); UNL = unlockedAt(li); SCREEN = 'play'; WAVES.forEach(g => g.length = 0); G.hintQ = []; HINTS_OFF = true; G.wx = 'clear'; G.forecast = G.forecast.map(() => 'clear'); G.civ = []; G.supply = 1e6; G.wave = 9; G.towers = []; G.enemies = []; G.xsov = null; G.mtu = null; G.spawning = true; };
  const _say = RADIO.say.bind(RADIO); RADIO.say = (f, x, o) => { say.push(x); return _say(f, x, o); };
  const at = (k, d, pi = 0) => { const e = spawnEnemy(k, pi, 0); e.d = d; update(1 / 30); return e; };
  const run = (s, f) => { for (let i = 0; i < s * 30; i++) { update(1 / 30); if (f && f(i / 30)) return i / 30; } return -1; };
  /* a bridging tank on a map with room for it: it stands at the turn-off, and nothing can hurt it unless the test does */
  const S_ = {}, laid = (li, s = 7, tough = true) => { for (let k = s; k < s + 12; k++) { start(li, k); for (let r = 0; r < BASE_PATHS; r++) if (mtuRiver(r, 160)) { G.mtu = { site: null, ditch: false }; const e = spawnEnemy('mtu', r, 0); if (!e.mtu.S) continue; if (tough) e.hp = e.max = 1e7; e.d = e.mtu.S.from; e.shown = 1e9; return e; } } return null; };
  /* the slot nearest a road point, or nearest to a wanted distance from it */
  const mid = () => PATHS[0].len * .5, slotAt = (x, y, want = 0, not = []) => { let b = -1, bd = 1e9; SLOTS.forEach((s, i) => { if (not.includes(i) || G.towers.some(t => t.slot === i)) return; const q = Math.abs(dist(s[0], s[1], x, y) - want); if (q < bd) { bd = q; b = i; } }); return b; };
"""


START = START.replace('SEED', os.environ.get('MTU_SEED', '5'))

SCEN['the plan: one, in place of another vehicle, from mission 18, only on narrow rivers, no battle dice'] = '() => { ' + START + r'''
  const cnt = W => W.reduce((n, w) => n + w.reduce((m, g) => m + (g[0] === null ? 0 : g[2]), 0), 0), kinds = W => W.flatMap(w => w.filter(g => g[1] === 'mtu'));
  let with18 = 0; for (const li of [5, 16, 17, 19, 21, 25]) for (const s of [3, 7]) { loadLevel(li, s); newGame(); const M = kinds(WAVES), src = WAVES.src || null;
    if (li < 17 || RIVER_K > MTU.wide) ok(!M.length && !G.mtu, 'mission ' + (li + 1) + ' has one'); else { ok(M.length <= 1, M.length + ' in one battle'); if (M.length) { if (li === 17) with18++; ok(M[0][2] === 1, M[0][2] + ' in the group'); if (src) ok(cnt(WAVES) === cnt(src), 'the battle grew from ' + cnt(src) + ' to ' + cnt(WAVES)); const w = G.mtu.wave / WAVES.length; ok(w > .25 && w < .8, 'it comes in wave ' + G.mtu.wave + ' of ' + WAVES.length); } } }
  ok(with18 > 0, 'mission 18 never had one');
  loadLevel(17, 7); newGame(); const r0 = Math.random; let dice = 0; Math.random = () => { dice++; return r0(); }; mtuPlan(); Math.random = r0; ok(!dice, dice + ' battle dice thrown'); return F; }'''

SCEN['it bridges the river, opens a route, and later traffic uses it, over dry land and bridges only'] = '() => { ' + START + r'''
  for (const li of [17, 19, 22]) { const e = laid(li); if (!e) { ok(0, 'no site in mission ' + (li + 1)); continue; } const S = e.mtu.S, n0 = PATHS.length, d0 = S.s - MTU.reach;
    const t = run(60, () => e.mtu.st !== 'drive'); ok(t >= 0, 'it never stopped'); const t1 = run(40, () => { ok(e.mtu.st === 'back' || S.done || Math.abs(e.d - d0) < 1, 'it crept while laying'); return S.done; }); ok(t1 > 8 && t1 < 16, 'laying took ' + t1 + ' s'); ok(PATHS.length === n0 + 1, 'no new route'); ok(say.includes(MTU.say.layR[0]) && say.includes(MTU.say.open[0]), 'nobody said so');
    const wet = []; let over = false; run(40, () => { const dry = riverD(e.x, e.y) >= RIVX.wet; if (!dry) { over = true; if (dist(e.x, e.y, S.x, S.y) > MTU.span / 2) wet.push(Math.round(e.x)); } return e.d > S.s + 150; }); ok(over, 'it did not cross'); ok(!wet.length, 'wheels in the water at ' + wet[0]); ok(e.alive, 'it was lost');
    let took = 0, road = 0; const N = 160; const G0 = G.enemies; for (let i = 0; i < N; i++) { const q = spawnEnemy('bmp', S.path, 0); if (q.P === S.P) { took++; ok(q.path === S.idx, 'wrong road number'); } else if (q.P === PATHS[S.path]) road++; } ok(took > (took + road) * .3 && took < (took + road) * .8, took + ' took the bridge, ' + road + ' kept to the road'); for (const k of ['mi26', 'hip', 'hind', 'an2']) for (let i = 0; i < 8; i++) ok(spawnEnemy(k, S.path, 0).P !== S.P, k + ' was sent over the bridge');
    const q = G.enemies.find(q => q.P === S.P && q !== e && q.type === 'bmp'); q.d = S.s; q.lane = 9; q.hp = q.max = 1e7; update(1 / 30); ok(Math.abs(q.lane) < 9 ? true : Math.hypot(q.x - pathAt(S.P, q.d).x, q.y - pathAt(S.P, q.d).y) < 3, 'it drives beside the treadway'); }
  return [...new Set(F)]; }'''

SCEN['killed before the bridge is down: no bridge; killed after: the bridge stays'] = '() => { ' + START + r'''
  for (const [st, broken] of [['drive', false], ['unfold', false], ['launch', true], ['lower', true]]) { const e = laid(19); const n0 = PATHS.length; run(80, () => e.mtu.st === st && e.mtu.t > .4 || st === 'drive' && e.d > e.mtu.S.from + 20); ok(e.mtu.st === st, 'it was at ' + e.mtu.st + ', not ' + st); say.length = 0; hurt(e, 1e9, 'HE'); run(3); ok(!e.alive, 'alive'); ok(PATHS.length === n0, st + ': a route opened'); ok(!G.mtu.site, st + ': the site is still there'); ok(!!G.mtu.broken === broken, st + ': wreck of the bridge ' + !!G.mtu.broken); ok(say.includes(MTU.say.dead[0]), st + ': nobody said it was dead'); G.mtu.broken = null; }
  const e = laid(19), S = e.mtu.S; run(90, () => S.done); hurt(e, 1e9, 'HE'); run(1); ok(S.done && G.mtu.site === S, 'the bridge went with it'); const n = PATHS.length; ok(PATHS[S.idx] === S.P, 'the route went with it'); return F; }'''

SCEN['one bridge a battle; none in the way of the sappers; a map without room, and it drives on'] = '() => { ' + START + r'''
  const e = laid(19), S = e.mtu.S, f = spawnEnemy('mtu', 0, 0); ok(!f.mtu.S, 'a second one has a site too'); const d = f.d; run(5); ok(f.d > d, 'the second one stands still');
  ok(mtuSites().length === 1, 'the sappers do not know of it'); const B = findBridgeSite(null, 200); if (B) { const mx = (B.via[1][0] + B.via[2][0]) / 2, my = (B.via[1][1] + B.via[2][1]) / 2; ok(dist(mx, my, S.x, S.y) >= BR.fromBridges - 12, 'the pontoon would be ' + Math.round(dist(mx, my, S.x, S.y)) + ' away'); }
  return F; }'''

SCEN['it bridges a ditch your engineers dug, and the route is open again'] = '() => { ' + START + r'''
  let done = false; for (let s = 3; s < 20 && !done; s++) { start(19, s); const f = FLANKS.find(f => !f.locked && f.a.d > 170); if (!f) continue; const [x, y] = qb(f.a, f.b, f.c, .5); f.ditched = {}; f.dx = x; f.dy = y; const D = mtuDitch(f.base, 160); if (!D) continue; done = true;
    G.mtu = { site: null, ditch: true }; const e = spawnEnemy('mtu', f.base, 0); ok(e.mtu.S && e.mtu.S.ditch === f, 'it did not choose the ditch'); if (!e.mtu.S) return F; e.hp = e.max = 1e7; e.d = e.mtu.S.from; const n = PATHS.length; run(90, () => e.mtu.S.done); ok(!f.ditched && f.spanned, 'the ditch still stops them'); ok(PATHS.length === n, 'a road was added'); ok(say.includes(MTU.say.layD[0]), 'nobody said so'); const d = e.d; run(12); ok(e.d > d + 100, 'it did not drive over its own bridge'); }
  ok(done, 'no ditch to try'); return F; }'''

SCEN['armoured: rifle fire does not stop it, missiles and tanks do; no gun'] = '() => { ' + START + r'''
  const e = laid(19, 7, false), h = e.hp; for (let i = 0; i < 40; i++) hurt(e, 4, 'SA'); ok(e.hp > h * .8, 'rifle fire took ' + Math.round(h - e.hp) + ' of ' + h); ok(EDEF.mtu.dps === 0 && EDEF.mtu.arm === EDEF.t55ad.arm, 'numbers'); ok(dangerous(e), 'not on the list of threats'); ok(CRUSH.tanks.mtu, 'men in its way are safe'); return F; }'''

SCEN['the drawing throws no dice, and every stage draws close up and far away'] = '() => { ' + START + r'''
  QUAL.lv = 0; HD.on = true; const e = laid(19), S = e.mtu.S, r0 = Math.random; const see = () => { let n = 0; for (const z of [1, 4]) { setZoom(z); camCentre(e.x, e.y); Math.random = () => { n++; return r0(); }; try { drawMtuGround(pc); drawMtuLaying(pc, e); } finally { Math.random = r0; } renderWorld(true); } return n; };
  const st = {}; run(100, () => { if (!st[e.mtu.st] || (Math.round(G.t * 30) % 25 === 0 && !S.done)) { st[e.mtu.st] = 1; ok(!see(), 'dice in the drawing at ' + e.mtu.st); } return e.mtu.st === 'gone' && see() === 0; }); for (const k of ['drive', 'halt', 'unfold', 'launch', 'lower', 'back', 'gone']) ok(st[k], 'never seen at ' + k); G.mtu.broken = { x: S.x, y: S.y, ang: 0 }; ok(!see(), 'dice for the broken bridge'); setZoom(1); return F; }'''

SCEN['its sounds play, and only its own'] = '() => { ' + START + r'''
  const got = [], keep = {}; for (const k of ['mtuRam', 'mtuSlide', 'mtuDown']) { keep[k] = AU[k]; AU[k] = function () { got.push(k); }; } const e = laid(19); run(90, () => e.mtu.S.done); Object.assign(AU, keep); ok(got.join() === 'mtuRam,mtuSlide,mtuDown', 'heard ' + got.join()); return F; }'''

LINES = r'''(() => { const L = [], W = MTU.say, line = (who, t) => L.push([who, t]);
  for (const k in CALLNAME) { const ty = ['trench', 'arty', 'th', 'aa'].find(x => k.startsWith(x)); if (!ty) continue; const who = CALLNAME[k] + ' 1'; line(who, W.see[ty]); if (!HEAVY_KILL[k]) W.kill.forEach(t => line(who, t)); }
  line('BLACKHORSE 6', W.cmd[0]); for (const k of ['layR', 'layD', 'open', 'dead']) line('SABRE 3', W[k][0]); line('SABRE 3', SIGHT.mtu); for (const who of ['SABRE 3', 'KEYHOLE', 'SNOOPY 41']) line(who, 'Third road: ' + nOf('mtu', 1) + '.'); line('BLACKHORSE 6', 'A bridging tank broke through! Plug that gap!'); line('SAPPER 1', 'Boom! Mine got a bridging tank on the road.'); line('SAPPER 1', 'A bridging tank is burning.');
  return L.filter(([w, t]) => { const v = VOX.voiceFor(w); if (!v) return true; if (t.startsWith('Boom!')) return !VOX.bank[VOX.key(v, 'Mine got ' + t.split('Mine got ')[1].replace(' on the road.', ''))]; return !VOX.plan(t, v); }).map(([w, t]) => [VOX.voiceFor(w) || w, t]); })()'''


def silent():
    """Lines the new units bring that nobody has recorded: they come from tables, so test/silent.py does not see them."""
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME); pg = b.new_page(); pg.add_init_script('window.requestAnimationFrame = () => 0;')
        pg.goto(f'file://{ROOT}/out/voices/index.html'); pg.wait_for_timeout(600)
        n = pg.evaluate("() => __TD.ev(`(() => { const C = VOX_PACKS.filter(p => p.startsWith('common')); for (const p of C) VOX.load(p); return C.length; })()`)")
        for _ in range(600):   # a busy machine takes its time over the packs
            pg.wait_for_timeout(100)
            if pg.evaluate("() => __TD.ev(`VOX_PACKS.filter(p => p.startsWith('common') && VOX.packs[p] === 1).length`)") == n: break
        pg.wait_for_timeout(1500); L = pg.evaluate('(s) => __TD.ev(s)', LINES); b.close(); return L


if __name__ == '__main__':
    part = sys.argv[1] if len(sys.argv) > 1 else ''
    bad = silent() if part in ('', 'voices') else []
    if part == 'voices' and '--json' in sys.argv: print(json.dumps(sorted({tuple(x) for x in bad}), ensure_ascii=False)); sys.exit()
    for x in bad: print('  FAIL  not recorded:', *x)
    if part == 'voices' or bad: print('PASS' if not bad else 'FAIL'); sys.exit(1 if bad else 0)
    run('mtu', {k: v for k, v in SCEN.items() if part in k})
