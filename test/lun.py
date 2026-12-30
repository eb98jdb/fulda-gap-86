"""The Lun ekranoplan (James, 30 Dec: "primarily for firing from sea to shore, manoeuvring at speed"; src/07zzk_lun.js): three fast runs
along the coast, two missiles on each, always over the sea and clear of everything afloat.

    python3 test/lun.py            (build first: ./build.sh)
"""
import json, sys
from fgpaths import ROOT, CHROME
from playwright.sync_api import sync_playwright
from scenlib import run

SCEN = {}
START = r"""const F = [], ok = (c, m) => { if (!c) F.push(m); }, say = [];
  const start = (li, s = 7) => { loadLevel(li, s); newGame(); UNL = unlockedAt(li); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true; G.wx = 'clear'; G.forecast = G.forecast.map(() => 'clear'); G.civ = []; G.supply = 1e6; G.wave = 9; G.towers = []; G.enemies = []; G.xsov = null; G.spawning = true; };
  const _say = RADIO.say.bind(RADIO); RADIO.say = (f, x, o) => { say.push(x); return _say(f, x, o); };
  const at = (k, d, pi = 0) => { const e = spawnEnemy(k, pi, 0); e.d = d; update(1 / 30); return e; };
  const run = (s, f) => { for (let i = 0; i < s * 30; i++) { update(1 / 30); if (f && f(i / 30)) return i / 30; } return -1; };
  /* the slot nearest a road point, or nearest to a wanted distance from it */
  const mid = () => PATHS[0].len * .5, slotAt = (x, y, want = 0, not = []) => { let b = -1, bd = 1e9; SLOTS.forEach((s, i) => { if (not.includes(i) || G.towers.some(t => t.slot === i)) return; const q = Math.abs(dist(s[0], s[1], x, y) - want); if (q < bd) { bd = q; b = i; } }); return b; };
"""


SEA = START + r"""
  const lun = (li, s) => { start(li, s); G.hoverPlan = null; G.xsov = null; G.navyPlan = { gun: null, amphib: null }; G.ships = []; G.f15cd = 1e9; const N = SLOTS.map((s, i) => [i, s[1] - coastY(s[0])]).sort((a, b) => a[1] - b[1]).slice(0, 6); N.forEach(([i], k) => build(i, ['arty', 'th', 'trench', 'arty', 'dz', 'th'][k]));
    const e = spawnEnemy('lun', 0, 0); e.hp = e.max = 1e7; return e; };
  const heal = () => { for (const t of G.towers) { syncTowerHp(t); t.thp = t.tmax; } };
"""

SCEN['comes in mission 27 and only where there is sea'] = '() => { ' + START + r"""
  start(26, 1); for (let i = 0; i < 12; i++) { G.xsov = undefined; ok((xsovPlan() || []).some(p => p.k === 'lun'), 'no Lun planned in mission 27'); }
  for (let li = 0; li < LEVELS.length; li++) { loadLevel(li, 7); UNL = unlockedAt(li); ok(xsovCan('lun') === (!!COAST && li >= 26), 'mission ' + (li + 1) + ': ' + xsovCan('lun')); }
  start(26); G.xsov = [{ k: 'lun', wave: 9, t: 1, sent: 0 }]; G.wx = 'storm'; for (let i = 0; i < 90; i++) updXsov(1 / 30); ok(!G.enemies.some(e => e.lun), 'it flew in a storm'); G.wx = 'clear'; for (let i = 0; i < 90; i++) updXsov(1 / 30); ok(G.enemies.filter(e => e.lun).length === 1, 'the planned one did not come');
  return [...new Set(F)]; }"""

SCEN['three runs, six missiles, fast, over the sea all the way, then home without costing a life'] = '() => { ' + SEA + r"""
  for (const li of [26, 28]) { const e = lun(li, 5), L = G.lives; let shots = 0, runs = 0, fast = 0, turn = 0, a0 = e.ang, far = -1e9, near = 1e9, was = ''; const f0 = lunFire; lunFire = (q, t) => { shots++; near = Math.min(near, coastY(q.x) - q.y); f0(q, t); };
    let left = -1; try { left = run(150, () => { heal(); G.enemies = G.enemies.filter(q => q === e);   /* only the Lun: a Hind that slips through is not its doing */ if (e.lun.st === 'run') { if (was === 'run') { turn = Math.max(turn, Math.abs(angDiff(a0, e.ang)) * 30); fast = Math.max(fast, e.cs); } if (e.x > 0 && e.x < WW) far = Math.max(far, e.y - coastY(e.x)); } a0 = e.ang; if (was !== 'run' && e.lun.st === 'run') runs++; was = e.lun.st; return !e.alive; }); } finally { lunFire = f0; }
    ok(left > 0, 'it never left'); ok(runs === 3, runs + ' runs'); ok(shots === 6, shots + ' missiles'); ok(fast > 190, 'top speed ' + Math.round(fast)); ok(turn <= LUN.turn + .02, 'it turned at ' + turn.toFixed(2)); ok(far < -40, 'it came within ' + Math.round(-far) + ' of the beach'); ok(G.lives === L || G.civDead, 'it cost ' + (L - G.lives) + ' lives'); ok(!G.enemies.includes(e) || !e.alive, 'still there'); }
  return F; }"""

SCEN['a pair hurts one position badly and never takes a sound one'] = '() => { ' + SEA + r"""
  for (const s of [3, 4, 5]) { const e = lun(26, s); heal(); const n = G.towers.length; let hit = null; run(40, () => { for (const t of G.towers) if (t.thp < t.tmax * .6) hit = t; return e.lun.shot >= 2 && !(G.moskits || []).length; }); run(1); ok(G.towers.length === n, 'a sound position was lost to one pair'); ok(hit, 'nothing was badly hurt'); if (hit) ok(hit.thp > hit.tmax * .1, 'left with ' + Math.round(hit.thp / hit.tmax * 100) + '%'); }
  return F; }"""

# 30 Dec: it came off a firing run close in and began to go round USS Nassau too late, and flew through her bow
SCEN['goes round a ship lying where it fires'] = '() => { ' + SEA + r"""
  for (const dir of [1, -1]) for (const dx of [-420, -300, -180, -60, 60, 180, 300, 420]) { const e = lun(28, 3), S = spawnShip('lha'), L = e.lun; S.x = S.stX = 1230; S.y = laneY(S.x); S.st = 'station'; S.stT = 0; lunBegin(e); L.dir = dir; L.pass = {}; L.tg = G.towers[0]; L.fx = S.x + dx; e.x = dir > 0 ? -190 : WW + 190; e.y = lunLane(e, e.x); e.ang = dir > 0 ? 0 : Math.PI; L.w = 0;
    let worst = -1e9; run(16, () => { heal(); if (L.st !== 'run') return true; const c = Math.cos(e.ang), q = Math.sin(e.ang); for (const [px, py] of hullPts(seaHull(S))) for (const [u, v] of [[37, 0], [0, 0], [-37, 0], [0, 22], [0, -22], [21, 13], [21, -13], [-36, 15], [-36, -15]]) worst = Math.max(worst, seaHull(S).W - dist(e.x + c * u - q * v, e.y + q * u + c * v, px, py)); });
    ok(worst < -15, 'flying ' + (dir > 0 ? 'east' : 'west') + ', firing ' + dx + ' from her: ' + worst.toFixed(1)); }
  return F; }"""

SCEN['keeps clear of ships and hovercraft'] = '() => { ' + SEA + r"""
  for (const [k, st] of [['dd', 'station'], ['bb', 'station'], ['lha', 'station'], ['dd+lha', 'station']]) for (const s of [2, 3]) { const e = lun(s === 2 ? 26 : 28, s); for (const q of k.split('+')) { const S = spawnShip(q); S.x = S.stX; S.y = laneY(S.x); S.st = st; S.stT = 0; }
    let worst = 0; run(60, () => { heal(); if (e.lun.st !== 'run' || e.x < 0 || e.x > WW) return !e.alive; const c = Math.cos(e.ang), q = Math.sin(e.ang); for (const h of seaVessels()) for (const [px, py] of hullPts(h)) for (const [u, v] of [[37, 0], [0, 0], [-37, 0], [0, 22], [0, -22], [21, 13], [21, -13], [-36, 15], [-36, -15]]) worst = Math.max(worst, h.W - dist(e.x + c * u - q * v, e.y + q * u + c * v, px, py)); return !e.alive; });
    ok(worst <= 0, k + ': it touched a ship, ' + worst.toFixed(1) + ' deep'); }
  const e = lun(26, 4), S = spawnShip('lst'); S.st = 'ramp'; S.jeepsLeft = 0; S.x = 900; S.y = 120; const e0 = run(12, () => { S.st = 'ramp'; return e.lun.st === 'run'; }); ok(e0 < 0, 'it ran in across a landing ship on the beach'); return F; }"""

SCEN['keeps clear of a destroyer that casts off while it is running past'] = '() => { ' + SEA + r"""
  /* she comes about across its way, starting when it is d away: it used to change its mind about which side to pass, and brush her */
  for (const [d, x, n] of [[1100, 900, 0], [1500, 900, 1], [1500, 650, 1], [1300, 650, 1]]) { const e = lun(26, 2), S = spawnShip('dd'); e.lun.run = n; if (n) e.lun.dir = -e.lun.dir; S.x = S.stX = x; S.y = laneY(S.x); S.st = 'station'; S.stT = 0; let worst = -1e9, left = false; run(8, () => e.lun.st === 'run');
    run(16, () => { heal(); S.hp = S.max || S.hp; if (!left && (S.x - e.x) * e.lun.dir < d) { left = true; S.st = 'out'; S.outT = 0; } if (e.lun.st !== 'run') return true; if (e.x < 0 || e.x > WW) return false; const c = Math.cos(e.ang), q = Math.sin(e.ang); for (const h of seaVessels()) for (const [px, py] of hullPts(h)) for (const [u, v] of [[37, 0], [0, 0], [-37, 0], [0, 22], [0, -22], [21, 13], [21, -13], [-36, 15], [-36, -15]]) worst = Math.max(worst, h.W - dist(e.x + c * u - q * v, e.y + q * u + c * v, px, py)); });
    ok(left && worst > -1e9, 'it never passed her'); ok(worst <= 0, 'leaving at ' + d + ', from ' + x + ': it touched her, ' + worst.toFixed(1) + ' deep'); }
  return F; }"""

SCEN['only air defence and fighters can hit it; shot down it goes under, and the battle can end'] = '() => { ' + SEA + r"""
  const e = lun(26, 6); run(20, () => e.lun.st === 'run' && e.x > 300 && e.x < WW - 300); const h = e.hp; splash(e.x, e.y, 90, 500, 'HE'); ok(e.hp === h, 'a shell burst hurt it'); ok(inRange(e.x, e.y, 60, q => q.air).includes(e), 'air defence cannot see it'); e.lun.n = 6; ok(!airThreats().includes(e), 'fighters came before it had fired'); e.lun.n = 4; ok(airThreats().includes(e), 'fighters do not see it');
  const K = G.kills, sup = G.supply; e.hp = 1; hurt(e, 1e6, 'AP'); ok(!e.alive && G.kills === K + 1 && G.supply >= sup + 200, 'no kill'); ok((G.lunWrecks || []).length === 1, 'no wreck'); run(LUN_SINK + 1); ok(!G.lunWrecks.length, 'the wreck never sank'); ok(!G.enemies.some(q => q.lun), 'it is still in the list');
  start(26); build(SLOTS.map((s, i) => [i, s[1] - coastY(s[0])]).sort((a, b) => a[1] - b[1])[0][0], 'aa'); const t = G.towers[0]; upgrade(t); upgrade(t); upgrade(t, 'A'); const g = spawnEnemy('lun', 0, 0); G.xsov = null; run(3); g.lun.st = 'run'; const s0 = g.hp; let hit = false; run(20, () => { g.x = t.x; g.y = coastY(t.x) - 75; g.lun.v = 0; return (hit = g.hp < s0); }); ok(hit, 'Stingers on the coast never hit it'); return F; }"""

SCEN['draws at every zoom without dice'] = '() => { ' + SEA + r"""
  const e = lun(26, 5); run(30, () => e.lun.shot >= 1); QUAL.lv = 0; for (const z of [.6, 1, 2, 4, 8]) { setZoom(z); camCentre(e.x, e.y); const r = Math.random, a = drawLun, b = drawMoskits; let n = 0, m = 0; const w = f => c => { m++; Math.random = () => { n++; return r(); }; try { f(c); } finally { Math.random = r; } }; drawLun = w(a); drawMoskits = w(b); try { renderWorld(); HD.flush(); w(drawLunAim)(); } finally { drawLun = a; drawMoskits = b; } ok(n === 0, n + ' dice at zoom ' + z); ok(m >= 3, 'not drawn at zoom ' + z); }
  return F; }"""

LINES = r"""(() => { const L = []; for (const k in XSOV.say) if (k.startsWith('lun')) XSOV.say[k].forEach(t => L.push(['SABRE 3', t])); L.push(['SABRE 3', SIGHT.lun]);
  for (const k in CALLNAME) if (['trench', 'arty', 'th', 'aa', 'ce'].some(x => k.startsWith(x))) L.push([CALLNAME[k] + ' 1', 'Direct hit! Get those fires out!']);
  return L.filter(([w, t]) => { const v = VOX.voiceFor(w); return !v || !VOX.plan(t, v); }).map(([w, t]) => [VOX.voiceFor(w), t]); })()"""

def silent():
    """Lines the Lun brings that nobody has recorded: they come from tables, so test/silent.py does not see them."""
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
    run('lun', {k: v for k, v in SCEN.items() if part in k})
