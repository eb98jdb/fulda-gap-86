"""The Tu-22M Backfire and the one-off Tu-160 Blackjack (James, 30 Dec: "Let's do backfire as a regular and blackjack as a single one off
experiment"; src/07zzp_backfire.js): missiles at ships off a coast, one bombing run inland, and a flypast that nothing can touch.

    python3 test/backfire.py            (build first: ./build.sh)
    python3 test/backfire.py voices     only the check that every radio line is recorded
"""
import json, sys
from fgpaths import ROOT, CHROME
from playwright.sync_api import sync_playwright
from scenlib import run
SCEN = {}
START = r"""const F = [], ok = (c, m) => { if (!c) F.push(m); }, say = [];
  const start = (li, s = 7) => { loadLevel(li, s); newGame(); UNL = unlockedAt(li); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true; G.wx = 'clear'; G.forecast = G.forecast.map(() => 'clear'); G.civ = []; G.supply = 1e6; G.wave = 1; G.towers = []; G.enemies = []; G.xsov = null; G.hoverPlan = null; G.spawning = true; G.f15cd = 1e9; G.sairT = 1e9; G.bearN = 9; G.ramx = { on: false }; G.lives = 99; say.length = 0; };
  const _say = RADIO.say.bind(RADIO); RADIO.say = (f, x, o) => { say.push(x); return _say(f, x, o); };
  const run = (s, f) => { for (let i = 0; i < s * 30; i++) { G.spawning = true; G.f15cd = Math.max(G.f15cd, 1e8); update(1 / 30); if (f && f(i / 30)) return i / 30; } return -1; };
  const fill = (K, n = SLOTS.length) => { for (let i = 0; i < n && i < SLOTS.length; i++) { const t = build(i, K[i % K.length]); if (t) { upgrade(t); upgrade(t); } } for (const t of G.towers) { syncTowerHp(t); t.thp = t.tmax; } };
  const bf = () => G.air.find(a => a.k === 'tu22m'), jack = () => G.air.find(a => a.k === 'tu160');
  const station = (k, x) => { G.navyPlan = { gun: null, amphib: null }; G.ships = []; const S = spawnShip(k); S.x = S.stX = x; S.y = laneY(x); S.st = 'station'; S.stT = 0; return S; };
"""
SCEN['comes from mission 26, once a battle; the Blackjack on mission 28 alone; nothing is drawn by lot before that'] = '() => { ' + START + r"""
  for (let li = 0; li < LEVELS.length; li++) { start(li); let n = 0, j = 0, dice = 0; const R = Math.random, L = [launchBackfire, launchBlackjack]; launchBackfire = () => { n++; }; launchBlackjack = () => { j++; }; build(0, 'trench');
    Math.random = () => { dice++; return .3; }; try { for (G.wave = 1; G.wave <= WAVES.length; G.wave++) for (let i = 0; i < 30 * 25; i++) updBombers(1 / 30); } finally { Math.random = R; [launchBackfire, launchBlackjack] = L; }
    ok(n === (li >= 25 ? 1 : 0), 'mission ' + (li + 1) + ': ' + n + ' Backfires'); ok(j === (li === 27 ? 1 : 0), 'mission ' + (li + 1) + ': ' + j + ' Blackjacks'); if (li < 25) ok(!dice, 'mission ' + (li + 1) + ' threw dice'); }
  return F; }"""
SCEN['off a coast: two missiles, and both together cripple a destroyer without sinking her'] = '() => { ' + START + r"""
  for (const [li, x] of [[26, 700], [28, 1100]]) { start(li); const S = station('dd', x); const stop = shipsStop; let n = 0, mx = 0, onMap = true; shipsStop = () => false; launchBackfire(); const a = bf(); ok(a && a.sea === S, 'not after the ship'); let left;
    try { left = run(30, () => { const M = (G.moskits || []).length; mx = Math.max(mx, M); if (M && !n) { n = 1; onMap = a.x < WW; } for (const m of G.moskits || []) if (!(m.y < coastY(clamp(m.x, 0, WW)) + 30)) F.push('a missile over the land'); return !G.air.includes(a) && !M; }); } finally { shipsStop = stop; }
    ok(left > 0, 'it never left'); ok(mx === 2, mx + ' missiles in the air'); ok(onMap, 'fired from off the map'); ok(S.st !== 'sink' && S.hp > 0 && S.hp < S.max * .25, 'she has ' + Math.round(S.hp) + ' of ' + S.max); ok(say.includes(BOMBER_SAY.sea[0]) && say.includes(BOMBER_SAY.away[0]), 'radio'); }
  return [...new Set(F)]; }"""
SCEN['a ship can stop some of them with her Phalanx, a HAWK none'] = '() => { ' + START + r"""
  let got = 0, all = 0; for (let s = 1; s <= 14; s++) { start(26, s); const S = station('dd', 800); launchBackfire(); run(30, () => !bf() && !(G.moskits || []).length); got += Math.round((S.max - S.hp) / KH22.ship); all += 2; if (S.hp > S.max * .9) got += 0; }
  ok(got > all * .3 && got < all * .95, got + ' of ' + all + ' got through'); start(26); station('dd', 800); launchBackfire(); run(30, () => (G.moskits || []).length); ok(G.moskits.length && !G.moskits[0].air, 'a HAWK can lock on to it'); return F; }"""
SCEN['shot down over the sea before it fires: no missiles, a kill and four parachutes'] = '() => { ' + START + r"""
  start(26); const S = station('dd', 700); launchBackfire(); const a = bf(); run(12, () => a.x < WW - 5); const n = G.kills; hurtPlane(a, 1e5); ok(a.down && G.kills === n + 1 && G.killsBy.tu22m === 1, 'no kill'); ok((G.pilots || []).filter(p => p.side !== 'nato').length === 4 || (G.pilots || []).some(p => p.crew === 4), 'crew: ' + JSON.stringify((G.pilots || []).map(p => p.crew))); run(8); ok(!(G.moskits || []).length && S.hp === S.max, 'it still fired'); ok(!bf(), 'still there'); return F; }"""
SCEN['inland: one marked strip, no position loses more than its share, and it goes straight on'] = '() => { ' + START + r"""
  for (const li of [25, 27, 29]) { start(li, li); fill(['th', 'arty', 'trench', 'ce']); const N = G.towers.length; launchBackfire(); const a = bf(), R = a.run; ok(a && !a.sea, 'after a ship'); const t0 = run(20, () => a.next > 0); ok(t0 > BACKFIRE.hold * .8, 'only ' + t0.toFixed(1) + ' s of warning'); run(20, () => !G.air.includes(a) && !G.proj.length); ok(a.next === BACKFIRE.bombs, a.next + ' bombs');
    ok(G.towers.length === N, 'it destroyed a sound position'); const H = G.towers.filter(t => t.thp < t.tmax * .97); ok(H.length > 0, 'hit nothing'); for (const t of a.hurt.keys()) { ok(a.hurt.get(t) <= t.tmax * BACKFIRE.cap + .1, 'too much on one'); const v = Math.abs((t.y - R.y) * R.ux - (t.x - R.x) * R.uy); ok(v < BACKFIRE.half + BACKFIRE.splash + 6, 'hit one ' + Math.round(v) + ' off the line'); } }
  return F; }"""
SCEN['hurt badly on the way in, it breaks off without bombing'] = '() => { ' + START + r"""
  start(25); fill(['th', 'arty']); launchBackfire(); const a = bf(); run(12, () => a.x < WW - 60); hurtPlane(a, a.max * .55); const gone = run(15, () => !G.air.includes(a)); ok(gone > 0, 'it stayed'); ok(!a.next, 'it bombed'); ok(say.includes(BOMBER_SAY.quit[0]), 'no radio'); return F; }"""
SCEN['Air Defence and HAWK hit the Backfire; fighters go for it; nothing touches the Blackjack'] = '() => { ' + START + r"""
  start(25); fill(['aa']); launchBackfire(); let a = bf(); run(20, () => !G.air.includes(a) || a.down); ok(a.hp < a.max, 'Air Defence never hit it');
  start(25); G.f15cd = 0; build(0, 'trench'); launchBackfire(); a = bf(); let f = 0, saw = 0; for (let i = 0; i < 30 * 14 && a.hp >= a.max; i++) { update(1 / 30); if (airThreats().includes(a) && a.x > WW + 300) saw = 1; if (G.air.some(q => q.k === 'f15')) f = 1; } ok(saw, 'fighters cannot see it before it crosses the edge'); ok(f, 'no fighters came'); ok(a.hp < a.max, 'fighters never hit it');
  start(27); fill(['aa', 'aa', 'aa', 'th']); G.f15cd = 0; launchBlackjack(); a = jack(); let near = 0; for (let i = 0; i < 30 * 25 && G.air.includes(a); i++) { G.spawning = true; update(1 / 30); if (G.proj.some(p => p.tg === a)) near = 1; if (G.air.some(q => q.k === 'f15')) near = 2; } ok(!G.air.includes(a), 'it never left'); ok(!near, near === 2 ? 'fighters were sent' : 'something locked on to it'); hurtPlane(a, 1e6); ok(!a.down && a.hp === 1, 'it can be hurt'); ok(G.towers.every(t => t.thp === undefined || t.thp >= t.tmax * .99), 'it hurt somebody itself'); run(25);   /* its missile lands and headquarters speaks after that: test/kh15.py */ for (const k of ['jack', 'jack2', 'jackCmd']) ok(say.includes(BOMBER_SAY[k][0]), 'no radio: ' + k); return F; }"""
SCEN['the Blackjack flies over the middle of the battle, sweeping its wings, and out over the top'] = '() => { ' + START + r"""
  start(27); build(0, 'trench'); launchBlackjack(); const a = jack(), W = new Set(); let lo = 1e9, hi = -1e9, on = 0, top = 0; run(30, () => { if (a.x > 0 && a.x < WW && a.y > 0 && a.y < WH) { on += 1 / 30; lo = Math.min(lo, a.y); hi = Math.max(hi, a.y); W.add(a.spr); top = Math.max(top, a.spd); } return !G.air.includes(a); }); ok(on > 4 && on < 10, 'on the map for ' + on.toFixed(1) + ' s'); ok(W.size === 3, [...W].join()); ok(lo > 0 && hi < WH * .6, 'y ' + Math.round(lo) + ' to ' + Math.round(hi)); ok(top > 450, 'top speed ' + Math.round(top)); return F; }"""
SCEN['draws at every zoom without dice'] = '() => { ' + START + r"""
  const see = (x, y) => { QUAL.lv = 0; for (const z of [.6, 1, 2, 8]) { setZoom(z); camCentre(x, y); const r = Math.random, a = drawBombers, b = drawMoskits; let n = 0, m = 0; const w = f => c => { m++; Math.random = () => { n++; return r(); }; try { f(c); } finally { Math.random = r; } }; drawBombers = w(a); drawMoskits = w(b); try { renderWorld(); HD.flush(); drawBombers(); } finally { drawBombers = a; drawMoskits = b; } ok(!n, n + ' dice at zoom ' + z); ok(m >= 2, 'not drawn at zoom ' + z); } };
  start(26); station('dd', 800); launchBackfire(); let a = bf(); run(20, () => (G.moskits || []).length === 2); see(G.moskits[0].x, G.moskits[0].y); see(a.x, a.y); start(25); fill(['th']); launchBackfire(); a = bf(); run(20, () => a.x < WW - 100); see(a.x, a.y); start(27); launchBlackjack(); a = jack(); run(20, () => a.x < WW * .5); see(a.x, a.y); return F; }"""
SCEN['the size written down for each model is its real size, so none is built while the game starts'] = r"""() => { const F = []; S.setup(3);
  for (const k of ['tu22m', 'tu22m2', 'tu22m1', 'tu22m0', 'tu160', 'tu160a', 'tu160b']) { const s = SPR[k], V = s.make(0), e = Math.hypot(Math.max(-V.x0, V.x0 + V.nx * VX_RES), Math.max(-V.y0, V.y0 + V.ny * VX_RES)), need = Math.ceil(e * 2 * VX_PPM) + 4; if (s.S < need || s.S > need + 1) F.push(`${k}: ${s.S}, needs ${need}`); }
  return F; }"""

LINES = r"""(() => { const L = [], S = BOMBER_SAY; for (const k of ['land', 'away', 'quit', 'jack', 'jack2']) S[k].forEach(t => L.push(['SABRE 3', t])); for (const k of ['sea', 'jackCmd']) L.push(['BLACKHORSE 6', S[k][0]]); for (const k of ['awacs', 'jackAwacs']) L.push(['MAGIC', S[k][0]]);
  for (const k in CALLNAME) L.push([CALLNAME[k] + ' 1', S.bombs[0]]);
  for (const w of ['EAGLE FLIGHT', 'WOLFPACK', 'PHANTOM FLIGHT']) L.push([w, 'Fox two! Fox two on the Backfire!']); for (const w of ['EAGLE FLIGHT', 'WOLFPACK', 'COUGAR', 'SKYGUARD']) L.push([w, 'Splash one Backfire!']); L.push(['PHANTOM FLIGHT', 'Splash one Backfire! Good shooting.'], ['PHANTOM FLIGHT', 'Backfire down, burning in the trees.']);
  return L.filter(([w, t]) => { const v = VOX.voiceFor(w); return !v || !VOX.plan(t, v); }).map(([w, t]) => [VOX.voiceFor(w), t]); })()"""

def silent():
    """Lines the bombers bring that nobody has recorded: they come from tables, so test/silent.py does not see them."""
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
    run('backfire', {k: v for k, v in SCEN.items() if part in k})
