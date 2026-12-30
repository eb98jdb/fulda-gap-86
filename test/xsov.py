"""The four Soviet experimental units (James, 29 Dec: "Build 1,2,4,5"; src/07zzj_xsov.js): Stilet laser vehicle, T-55AD with Drozd,
Kamov V-80 prototype and TOS-1 rocket tank. Rare, late, and each beaten in its own way.

    python3 test/xsov.py            (build first: ./build.sh)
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

SCEN['rare: at most two kinds a battle, never before mission 22, always in the mission that brings them'] = '() => { ' + START + r"""
  const plan = (li, n) => { const C = {}; let most = 0, none = 0; start(li, 1); for (let i = 0; i < n; i++) { G.xsov = undefined; const P = xsovPlan() || []; most = Math.max(most, P.length); if (!P.length) none++; for (const p of P) { C[p.k] = (C[p.k] || 0) + 1; ok(p.wave >= 3 && p.wave <= WAVES.length, 'planned for wave ' + p.wave + ' of ' + WAVES.length); } ok(new Set(P.map(p => p.wave)).size === P.length, 'two in one wave'); } return { C, most, none }; };
  start(20); G.xsov = undefined; const r0 = Math.random; let dice = 0; Math.random = () => { dice++; return r0(); }; ok(xsovPlan() === null && dice === 0, 'dice or a plan before mission 22'); Math.random = r0;
  for (const [li, k] of [[21, 'stilet'], [22, 'v80'], [24, 't55ad'], [25, 'tos']]) { const r = plan(li, 12); ok(r.C[k] === 12, k + ' came ' + (r.C[k] || 0) + ' times of 12 in its first mission'); ok(r.most <= 2, r.most + ' kinds in one battle'); }
  const r = plan(29, 60); ok(r.most <= 2, r.most + ' kinds in one battle'); ok(r.none > 0, 'every last battle had one'); for (const k of ['stilet', 'v80', 'tos']) ok(r.C[k] > 6 && r.C[k] < 45, k + ' in ' + r.C[k] + ' of 60');
  for (let li = 0; li < LEVELS.length; li++) { loadLevel(li, 7); UNL = unlockedAt(li); if (!COAST) ok(!xsovCan('t55ad'), 'Naval Infantry inland, mission ' + (li + 1)); }
  return [...new Set(F)]; }"""

SCEN['a planned one really comes, once'] = '() => { ' + START + r"""
  start(25); G.xsov = [{ k: 'tos', wave: 9, t: 1, sent: 0 }]; let n = 0; const o = spawnEnemy; for (let i = 0; i < 300; i++) { updXsov(1 / 30); } n = G.enemies.filter(e => e.type === 'tos').length; ok(n === 1, n + ' came');
  start(24); G.xsov = [{ k: 't55ad', wave: 9, t: 1, sent: 0 }]; for (let i = 0; i < 300; i++) updXsov(1 / 30); n = G.enemies.filter(e => e.type === 't55ad').length; ok(n === 2, n + ' T-55ADs'); return F; }"""

SCEN['Stilet: blinds one position, which cannot fire; smoke or its death ends it'] = '() => { ' + START + r"""
  start(21); const q = pathAt(PATHS[0], mid()), a = slotAt(q.x, q.y, 120); build(a, 'th'); const b = slotAt(q.x, q.y, 150); build(b, 'th'); const c = slotAt(q.x, q.y, 100); build(c, 'arty');
  const e = at('stilet', mid()); e.hp = e.max = 1e7; const blind = () => G.towers.filter(lasBlind); let most = 0, art = 0; G.towers.forEach(t => { t.smokeCd = 1e9; });
  const t0 = run(20, () => blind().length); ok(t0 >= 0, 'nobody was blinded'); if (t0 < 0) return F; const v = blind()[0], d0 = e.d; ok(v.type === 'th', 'it blinded a ' + v.type);
  let shots = 0; run(8, () => { most = Math.max(most, blind().length); if (G.proj.some(p => p.src === v && !p.old)) shots++; }); const cd0 = v.shots; ok(most === 1, most + ' blinded at once'); ok(Math.abs(e.d - d0) < 2, 'it drove on with the beam up'); ok(blind()[0] === v, 'the beam let go early');
  v.level = 4; v.branch = 'A'; refreshTower(v); v.smokeCd = 0; ok(popSmoke(v, true), 'no smoke'); run(3); ok(!lasBlind(v), 'smoke did not break the beam');
  start(21); build(a, 'th'); const e2 = at('stilet', mid()); e2.hp = 5000; G.towers[0].smokeCd = 1e9; run(20, () => blind().length); hurt(e2, 1e6, 'AP'); run(1); ok(!blind().length, 'still blind after it died'); return F; }"""

SCEN['Stilet: a blinded position holds its fire'] = '() => { ' + START + r"""
  const go = on => { start(21); const q = pathAt(PATHS[0], mid()), a = slotAt(q.x, q.y, 110); build(a, 'th'); const t = G.towers[0]; if (on) t.blindU = G.t + 1; const e = at('t72', mid()); e.hp = e.max = 1e7; e.spd = 0; e.cs = 0; let n = 0, seen = new Set(); run(14, () => { t.supp = 0; if (on) t.blindU = G.t + .5; e.d = mid(); for (const p of G.proj) if (!seen.has(p) && p.tg === e) { seen.add(p); n++; } }); return n; };
  const free = go(false), held = go(true); ok(free > 0, 'the free position never fired'); ok(held === 0, 'the blinded one fired ' + held + ' times'); return F; }"""

SCEN['Drozd: stops missiles from the front until its eight charges are gone; not from the side'] = '() => { ' + START + r"""
  const shoot = (side, o = {}) => { let hit = 0, n = 0; start(24, 5); const e = at('t55ad', mid()); e.hp = e.max = 1e7; e.tang = 0; for (let i = 0; i < 40; i++) { G.t += 1; const a = side, p = { x: e.x + Math.cos(a) * 30, y: e.y + Math.sin(a) * 30, k: 'tow', ...o }; if (drozdStops(p, e)) n++; } return { n, left: e.drozd.n }; };
  const f = shoot(0); ok(f.n >= 4 && f.n <= 8, 'it stopped ' + f.n + ' of 40 from the front'); ok(f.left === 0, f.left + ' charges left'); const s = shoot(Math.PI / 2); ok(s.n === 0 && s.left === 8, 'it stopped ' + s.n + ' from the side'); ok(shoot(Math.PI).n === 0, 'it stopped one from behind');
  ok(shoot(0, { mav: true }).n === 0 && shoot(0, { hf: true }).n === 0, 'it stopped a Maverick or a Hellfire');
  start(24); const q = pathAt(PATHS[0], mid()); build(slotAt(q.x, q.y, 110), 'th'); G.towers[0].smokeCd = 1e9; const e = at('t55ad', mid()); e.hp = e.max = 1e6; let used = 0; run(40, () => { G.towers[0].supp = 0; G.towers[0].thp = G.towers[0].tmax; e.d = Math.min(e.d, mid() + 5); used = DROZD.n - e.drozd.n; return used > 1; }); ok(used > 0, 'in play it never fired at a real missile'); ok(say.includes(XSOV.say.drozd[0]), 'nobody said so'); return F; }"""

SCEN['V-80: stands off, flies on with one engine, goes home, costs no lives'] = '() => { ' + START + r"""
  start(22); const q = pathAt(PATHS[0], mid()); build(slotAt(q.x, q.y, 80), 'trench'); build(slotAt(q.x, q.y, 120), 'arty'); G.towers.forEach(t => { t.smokeCd = 1e9; }); const L = G.lives, e = at('v80', 0); let shots = 0, near = 1e9; const f0 = v80Fire; v80Fire = (a, t) => { if (a === e) { shots++; near = Math.min(near, dist(e.x, e.y, t.x, t.y)); } return f0(a, t); };
  const end = run(260, () => { G.towers.forEach(t => { t.thp = t.tmax; }); e.hp = e.max; return !G.enemies.includes(e) || !e.alive; });
  ok(end > 0, 'it never left'); ok(shots === V80.n, shots + ' missiles'); ok(near > 230, 'it fired from ' + Math.round(near)); ok(G.lives === L || G.civDead, 'it cost ' + (L - G.lives) + ' lives');
  start(22); build(0, 'arty'); const f = at('v80', 0), K = G.kills; hurt(f, f.max * 9, 'HE'); ok(f.alive && f.eng1, 'one hit killed it'); run(1); ok(f.alive, 'it fell anyway'); hurt(f, 1e5, 'HE'); ok(!f.alive || f.down, 'the second did not kill it'); ok(G.kills === K + 1, 'kills ' + (G.kills - K)); return F; }"""

SCEN['TOS-1: halts, thirty rockets once, never takes a sound position in one salvo'] = '() => { ' + START + r"""
  start(25); const q = pathAt(PATHS[0], mid()); for (const w of [110, 130, 150]) build(slotAt(q.x, q.y, w), 'arty'); const e = at('tos', mid() - 60); e.hp = e.max = 1e7; let n = 0, seen = new Set(), low = 1; const H = G.towers.slice();
  run(60, () => { for (const p of G.proj) if (p.tos && !seen.has(p)) { seen.add(p); n++; } for (const t of H) { ok(G.towers.includes(t), 'a position was wiped out'); low = Math.min(low, t.thp / t.tmax); } return F.length || (e.empty && !G.proj.some(p => p.tos)); });
  ok(n === 30, n + ' rockets'); ok(low < .85, 'worst hit position still at ' + Math.round(low * 100) + '%'); ok(low > .2, 'a position fell to ' + Math.round(low * 100) + '%'); const d = e.d; run(8); ok(e.d > d + 40, 'it did not drive on'); run(20, () => { for (const p of G.proj) if (p.tos && !seen.has(p)) n++; }); ok(n === 30, 'it fired again'); return F; }"""

SCEN['TOS-1: killed with rockets aboard, it wrecks its own column; empty, it does not'] = '() => { ' + START + r"""
  const go = empty => { start(25); const e = at('tos', mid()), b = at('bmp', mid() + 40); b.hp = b.max = 1e5; if (empty) { e.empty = true; e.tosS.n = 30; } hurt(e, 1e6, 'AP'); run(2); return b.max - b.hp; }; const f = go(false), n = go(true); ok(f > 100, 'the blast did ' + f); ok(n < f / 3, 'empty it did ' + n); return F; }"""

LINES = r"""(() => { const L = [], W = XSOV.say, line = (who, t) => L.push([who, t]);
  for (const k in CALLNAME) { const ty = ['trench', 'arty', 'th', 'aa'].find(x => k.startsWith(x)); if (!ty) continue; const who = CALLNAME[k] + ' 1'; line(who, W.see[ty]); line(who, 'Rockets everywhere! We are pinned!'); if (!HEAVY_KILL[k]) W.kill.forEach(t => line(who, t)); if (ty === 'th' || ty === 'aa') W.blind.forEach(t => line(who, t)); }
  for (const k of ['laser', 'drozdCmd', 'tosFire']) line('BLACKHORSE 6', W[k][0]); for (const k of ['clear', 'drozd', 'drozdOut', 'v80fire', 'v80hit', 'v80home', 'v80dead', 'tosAim', 'tosCook']) line('SABRE 3', W[k][0]);
  for (const k of XSOV.kinds) { const see = SIGHT[k] || (typeof SIGHT2 === 'undefined' ? 0 : SIGHT2[k]); if (see) line('SABRE 3', see);   /* a Whiskey is never seen first: her torpedoes are */ if (EDEF[k].lives) line('BLACKHORSE 6', cap(NAME1[k]) + ' broke through! Plug that gap!'); if (!EDEF[k].air && !(typeof SUB !== 'undefined' && SUB[k])) {   /* no mines at sea */ line('SAPPER 1', 'Boom! Mine got ' + NAME1[k] + ' on the road.'); line('SAPPER 1', cap(NAME1[k]) + ' is burning.'); } }
  return L.filter(([w, t]) => { const v = VOX.voiceFor(w); if (!v) return true; if (t.startsWith('Boom!')) return !VOX.bank[VOX.key(v, 'Mine got ' + t.split('Mine got ')[1].replace(' on the road.', ''))]; return !VOX.plan(t, v); }).map(([w, t]) => [VOX.voiceFor(w) || w, t]); })()"""


def silent():
    """Lines the new units bring that nobody has recorded: they come from tables, so test/silent.py does not see them."""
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
    run('xsov', {k: v for k, v in SCEN.items() if part in k})
