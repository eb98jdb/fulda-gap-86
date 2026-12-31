"""The Blackjack's one nuclear missile (James, 31 Dec: "Let's give the blackjack a tactical nuke missile"; src/07zzp_backfire.js):

    python3 test/kh15.py [word]     only the scenarios with that word in their name; "voices" checks the recordings
"""
import sys
from fgpaths import ROOT, CHROME
from playwright.sync_api import sync_playwright
from scenlib import run
SCEN = {}
START = r"""const F = [], ok = (c, m) => { if (!c) F.push(m); }, say = [];
  const start = (li, s = 7) => { loadLevel(li, s); newGame(); UNL = unlockedAt(li); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true; G.wx = 'clear'; G.forecast = G.forecast.map(() => 'clear'); G.civ = []; G.supply = 1e6; G.wave = 1; G.towers = []; G.enemies = []; G.xsov = null; G.hoverPlan = null; G.spawning = true; G.f15cd = 1e9; G.sairT = 1e9; G.bearN = 9; G.ramx = { on: false }; G.lives = 99; say.length = 0; };
  const _say = RADIO.say.bind(RADIO); RADIO.say = (f, x, o) => { say.push(x); return _say(f, x, o); };
  const run = (s, f) => { for (let i = 0; i < s * 30; i++) { G.spawning = true; G.f15cd = Math.max(G.f15cd, 1e8); update(1 / 30); if (f && f(i / 30)) return i / 30; } return -1; };
  const fill = (K, n = SLOTS.length) => { for (let i = 0; i < n && i < SLOTS.length; i++) { const t = build(i, K[i % K.length]); if (t) { upgrade(t); upgrade(t); } } for (const t of G.towers) { syncTowerHp(t); t.thp = t.tmax; } };
  const kh = () => (G.moskits || []).find(m => m.K === KH15), fire = () => { launchBlackjack(); return run(12, () => kh()); };
  const bf = () => G.air.find(a => a.k === 'tu22m'), jack = () => G.air.find(a => a.k === 'tu160');
  const station = (k, x) => { G.navyPlan = { gun: null, amphib: null }; G.ships = []; const S = spawnShip(k); S.x = S.stX = x; S.y = laneY(x); S.st = 'station'; S.stT = 0; return S; };
"""

SCEN['one missile, let go over the map, and nothing else is hurt until it lands'] = '() => { ' + START + r"""
  start(27); fill(['th', 'arty', 'trench', 'ce']); launchBlackjack(); let n = 0, was = null, on = false, gone = false; const t = run(12, () => { const m = kh(); if (m && m.z > 5e3) gone = true; if (m && m !== was) { n++; was = m; on = m.x > 0 && m.x < WW && m.y > 0 && m.y < WH; } return n && G.towers.some(q => q.thp < q.tmax); }); ok(n === 1, n + ' missiles'); ok(on, 'let go off the map'); ok(t < 0, 'hurt before it landed');
  const m = kh(), N = G.towers.length, at = [m.tx, m.ty]; ok(G.towers.some(q => dist(q.x, q.y, ...at) < KH15.r1), 'aimed at nothing'); const L = G.lives, inn = G.towers.filter(q => dist(q.x, q.y, ...at) < KH15.r1), mid = G.towers.filter(q => { const d = dist(q.x, q.y, ...at); return d >= KH15.r1 && d < KH15.r2; }), out = G.towers.filter(q => dist(q.x, q.y, ...at) >= KH15.r2);
  run(14, () => !kh()); ok(gone, 'it never went out of sight'); ok(!kh(), 'still there'); ok(inn.every(q => !G.towers.includes(q)), 'one in the inner ring stands'); ok(mid.every(q => G.towers.includes(q) && q.thp < q.tmax * .8), 'outer ring: ' + mid.map(q => Math.round(q.thp / q.tmax * 100)).join()); ok(out.every(q => G.towers.includes(q) && q.thp > q.tmax * .9), 'one outside was hurt');
  ok(G.kh15Res && G.kh15Res.lost === inn.length && G.kh15Res.hit === mid.length, 'count ' + JSON.stringify(G.kh15Res)); ok(!G.tsarRes, 'taken for the Bear'); ok(G.lives === L, 'cost lives'); ok(!(G.obst || []).some(o => o.crater && o.big), 'a crater from an air burst'); ok(newsEvents('win').some(p => /nuclear missile/.test(p.text || p)) || JSON.stringify(newsEvents('win')).includes('nuclear missile'), 'not in the newspaper'); return F; }"""
SCEN['thirteen seconds of warning, a word two waves before, and never beside the Bear'] = '() => { ' + START + r"""
  start(27); fill(['th']); const ff = fire(); ok(ff >= 0, 'no missile'); const t = run(20, () => !kh()); ok(Math.abs(t - KH15.T) < .3, 'landed after ' + t.toFixed(1) + ' s'); for (const k of ['drop', 'cmd', 'back']) ok(say.includes(KH15_SAY[k][0]), 'no radio: ' + k);
  start(27); build(0, 'trench'); const at = Math.max(3, Math.ceil(WAVES.length * JACK.at)), bear = Math.ceil(WAVES.length * .55); ok(bear - at >= 2, 'wave ' + at + ', the Bear in ' + bear); G.wave = at - 2; updBombers(.1); ok(say.includes(KH15_SAY.intel[0]), 'no word before'); G.wave = at; G.tsar = { x: 1, y: 1 }; for (let i = 0; i < 900; i++) updBombers(1 / 30); ok(!jack(), 'came while the Tsar Bomba was falling'); G.tsar = null; for (let i = 0; i < 900 && !jack(); i++) updBombers(1 / 30); ok(jack(), 'never came'); return F; }"""
SCEN['a HAWK stops six in ten: each battery fires at it once, ordinary Air Defence never'] = '() => { ' + START + r"""
  /* the dice of the hit alone are set: just under the odds every shot that arrives must stop it, just over none may (31 Dec: counting lucky battles failed on GitHub) */
  let roll = 0; const h0 = hurt; hurt = (e, ...q) => { if (e.K !== KH15) return h0(e, ...q); const r = Math.random; Math.random = () => roll; try { return h0(e, ...q); } finally { Math.random = r; } };
  const go = (s, hawk, v) => { roll = v; start(27, s); fill(['trench'], 6); const T = bearTarget(), S = SLOTS.map((q, i) => [i, dist(q[0], q[1], T.x, T.y)]).filter(([i, d]) => d > 110 && d < 330 && !G.towers.some(t => t.slot === i)).sort((a, b) => a[1] - b[1]).slice(0, 2);
    for (const [i] of S) { const t = build(i, 'aa'); while (t.level < 3) upgrade(t); if (hawk) upgrade(t, 'C'); t.built = 99; syncTowerHp(t); t.thp = t.tmax; } if (hawk && !G.towers.some(t => t.st.hawk)) { F.push('no HAWK built'); return {}; }
    fire(); G.kh15Got = false; const m = kh(); let n = 0, left = 0; const P = new Set(); run(16, () => { for (const p of G.proj) if (p.tg === m && !P.has(p)) { P.add(p); if (!n++) left = KH15.T - m.t; } return !kh(); }); return { got: G.kh15Got, n, left, by: m.hks.size, all: G.towers.filter(t => t.st.hawk).length }; };
  try { ok(KH15.hawk === .6, 'odds ' + KH15.hawk); let early = 0, pair = 0;
    for (let s = 1; s <= 8; s++) { const a = go(s, 1, KH15.hawk - .01), b = go(s, 1, KH15.hawk + .01), c = go(s, 0, 0); if (a.left > 2) { early++; ok(a.got, 'battle ' + s + ': a hit with ' + a.left.toFixed(1) + ' s left did not stop it'); } ok(!b.got, 'battle ' + s + ': a miss stopped it'); ok(b.n === b.by, 'battle ' + s + ': ' + b.by + ' batteries fired ' + b.n + ' times'); if (b.by === 2) pair++; ok(!c.got && !c.n, 'battle ' + s + ': ordinary Air Defence fired at it'); }
    ok(early >= 5, 'only ' + early + ' of 8 fired in good time'); ok(pair >= 1, 'two batteries never both fired'); } finally { hurt = h0; } return F; }"""
SCEN['shot down it does no harm, and says so'] = '() => { ' + START + r"""
  start(27); fill(['th', 'arty']); fire(); const N = G.towers.length; ok(run(12, () => kh() && kh().air) > 0, 'never came back down'); kh().dead = true; run(3); ok(!kh() && !G.nukes?.length, 'it still went off'); ok(G.towers.length === N && G.towers.every(t => t.thp > t.tmax * .95), 'it hurt somebody'); ok(say.includes(KH15_SAY.got[0]), 'no radio'); run(9); ok(say.includes(BOMBER_SAY.jackCmd[0]), 'headquarters says nothing of the bomber'); return F; }"""
SCEN['a position in the red ring cannot be sold while it falls; one outside can'] = '() => { ' + START + r"""
  start(27); fill(['th', 'arty', 'trench', 'ce']); fire(); run(1); const m = kh(), d = t => dist(t.x, t.y, m.tx, m.ty), a = G.towers.find(t => d(t) < KH15.r1), b = G.towers.find(t => d(t) > KH15.r2); ok(a && b, 'no position to try'); ok(sellLock(a), 'one in the ring can be sold'); ok(!sellLock(b), 'one outside is locked: ' + sellLock(b)); run(14, () => !kh()); return F; }"""
SCEN['draws at every zoom without dice'] = '() => { ' + START + r"""
  start(27); fill(['th']); fire(); const see = () => { const m = kh(); QUAL.lv = 0; for (const z of [.6, 1, 2, 8]) { setZoom(z); camCentre(m.x, Math.max(60, m.y - Math.min(m.z, 900))); const r = Math.random, a = drawBombers, b = drawMoskits; let n = 0, k = 0; const w = f => c => { k++; Math.random = () => { n++; return r(); }; try { f(c); } finally { Math.random = r; } }; drawBombers = w(a); drawMoskits = w(b); try { renderWorld(); HD.flush(); drawBombers(); } finally { drawBombers = a; drawMoskits = b; } ok(!n, n + ' dice at zoom ' + z); ok(k >= 2, 'not drawn at zoom ' + z); } };
  run(1); see(); run(4); see(); run(12, () => KH15.T - kh().t < 2); see(); const V = SPR.kh15.make(0); ok(V.nx * VX_RES < 6.5, 'model ' + (V.nx * VX_RES).toFixed(1) + ' m'); return F; }"""

LINES = r"""(() => { const L = [], S = KH15_SAY; for (const k of ['drop', 'back']) L.push(['SABRE 3', S[k][0]]); for (const k of ['intel', 'cmd', 'got']) L.push(['BLACKHORSE 6', S[k][0]]);
  return L.filter(([w, t]) => { const v = VOX.voiceFor(w); return !v || !VOX.plan(t, v); }).map(([w, t]) => [VOX.voiceFor(w), t]); })()"""

def silent():
    """Lines the missile brings that nobody has recorded: they come from tables, so test/silent.py does not see them."""
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME); pg = b.new_page(); pg.add_init_script('window.requestAnimationFrame = () => 0;')
        pg.goto(f'file://{ROOT}/out/voices/index.html'); pg.wait_for_timeout(600)
        n = pg.evaluate("() => __TD.ev(`(() => { const C = VOX_PACKS.filter(p => p.startsWith('common')); for (const p of C) VOX.load(p); return C.length; })()`)")
        for _ in range(150):
            pg.wait_for_timeout(100)
            if pg.evaluate("() => __TD.ev(`VOX_PACKS.filter(p => p.startsWith('common') && VOX.packs[p] === 1).length`)") == n: break
        pg.wait_for_timeout(1500); L = pg.evaluate('(s) => __TD.ev(s)', LINES); b.close(); return L


if __name__ == '__main__':
    part = sys.argv[1] if len(sys.argv) > 1 else ''
    bad = silent() if part in ('', 'voices') else []
    if part == 'voices' and '--json' in sys.argv: print(json.dumps(sorted({tuple(x) for x in bad}), ensure_ascii=False)); sys.exit()
    for x in bad: print('  FAIL  not recorded:', *x)
    if part == 'voices' or bad: print('PASS' if not bad else 'FAIL'); sys.exit(1 if bad else 0)
    run('kh15', {k: v for k, v in SCEN.items() if part in k})
