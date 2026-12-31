"""Fast unit checks (about 1.5 minutes): core maths, the seeded random numbers, the unlock schedule, the economy,
damage and targeting. Each check runs inside the built page through plain function calls, with no rendering,
and returns a list of problems. Prints one line per check, then PASS or FAIL.

    python3 test/unit.py            (build first: ./build.sh)

Add a check whenever a bug is fixed: write it so it fails on the old code, then fix the code.
"""
from fgpaths import ROOT, CHROME
import json, os, re, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = 'file://' + os.path.join(ROOT, 'out', 'fulda-gap-86.html')
CHROME = '/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None

# Each check: name -> JS arrow returning an array of failure strings (empty = pass).
CHECKS = {}

CHECKS['maths helpers'] = r"""() => { const F = [];
  if (clamp(5, 0, 3) !== 3 || clamp(-1, 0, 3) !== 0 || clamp(2, 0, 3) !== 2) F.push('clamp');
  if (lerp(10, 20, .25) !== 12.5) F.push('lerp');
  for (const [a, b] of [[0, 3], [3, -3], [-3, 3], [0.1, 6.2], [6, -6]]) { const d = angDiff(a, b); if (d < -Math.PI - 1e-9 || d > Math.PI + 1e-9) F.push('angDiff out of range ' + a + ',' + b); }
  if (Math.abs(turnTo(0, 1, .2) - .2) > 1e-9 || turnTo(0, .1, .2) !== .1) F.push('turnTo');
  if (Math.abs(dist(0, 0, 3, 4) - 5) > 1e-12) F.push('dist');
  return F; }"""

CHECKS['seeded random numbers'] = r"""() => { const F = [];
  const a = mulberry(42), b = mulberry(42), c = mulberry(43), A = [], B = [], C = [];
  for (let i = 0; i < 1000; i++) { A.push(a()); B.push(b()); C.push(c()); }
  if (A.some((v, i) => v !== B[i])) F.push('same seed gives different numbers');
  if (A.every((v, i) => v === C[i])) F.push('different seeds give the same numbers');
  if (A.some(v => v < 0 || v >= 1)) F.push('mulberry outside [0, 1)');
  const m = A.reduce((s, v) => s + v, 0) / A.length; if (m < .45 || m > .55) F.push('mulberry mean ' + m.toFixed(3));
  for (let i = 0; i < 500; i++) { const r = rand(3, 7), k = randi(2, 4); if (r < 3 || r >= 7) F.push('rand ' + r); if (k < 2 || k > 4 || k % 1) F.push('randi ' + k); }
  return F.slice(0, 5); }"""

CHECKS['mission tables line up'] = r"""() => { const F = [], n = LEVELS.length;
  for (const [k, v] of [['UNLOCKS', UNLOCKS], ['LVLHP', LVLHP], ['LVLSUPPLY', LVLSUPPLY], ['LVLWAVES', LVLWAVES]]) if (v.length !== n) F.push(k + ' has ' + v.length + ' entries for ' + n + ' missions');
  if (LAST !== n - 1) F.push('LAST ' + LAST);
  { const was = PROGRESS.diff; PROGRESS.diff = 'regular'; startEndless(5); if (Math.abs(DIFF.hpLevel - 1.25) > 1e-6) F.push('endless mode follows mission 10, so its scores no longer compare: ' + DIFF.hpLevel); PROGRESS.diff = was; ENDLESS = false; loadLevel(0); newGame(); }
  LVLHP.forEach((v, i) => { if (!(v > .3 && v < 3)) F.push('LVLHP m' + (i + 1) + ' = ' + v); });
  LVLSUPPLY.forEach((v, i) => { if (!(v >= 100 && v <= 1000)) F.push('LVLSUPPLY m' + (i + 1) + ' = ' + v); });
  return F; }"""

# The design rule (James): new units arrive gradually, a few missions apart; Op Alpha's air support is A-10s only.
CHECKS['unlock schedule is gradual'] = r"""() => { const F = [], seen = {}, KINDS = ['towers', 'branches', 'abil', 'feat', 'enemies'];
  UNLOCKS.forEach((u, i) => { let n = 0;   /* mission 1 is the starting set; after that at most 4 at a time */ for (const k of KINDS) for (const v of (u[k] || [])) { if (k !== 'branches' && k !== 'feat') n++; const key = k + ':' + v; if (seen[key] !== undefined) F.push(key + ' unlocked twice (m' + (seen[key] + 1) + ', m' + (i + 1) + ')'); seen[key] = i; }
    if (i > 0 && n > 4) F.push('m' + (i + 1) + ' introduces ' + n + ' new positions, call-ins and enemy types at once (limit 4)'); });
  for (let i = 1; i < UNLOCKS.length; i++) { const a = unlockedAt(i - 1), b = unlockedAt(i);
    for (const k of KINDS) for (const v of a[k]) if (!b[k].has(v)) F.push(k + ':' + v + ' lost at m' + (i + 1));
    if (b.maxLv < a.maxLv) F.push('maxLv falls at m' + (i + 1)); }
  const m1 = unlockedAt(0); if (m1.abil.size) F.push('mission 1 has call-ins: ' + [...m1.abil]);
  if ([...m1.towers].sort().join() !== 'ce,trench') F.push('mission 1 positions: ' + [...m1.towers]);
  for (const a of ABIL_ORDER) if (firstLevelWith('abil', a) === 99) F.push('call-in ' + a + ' never unlocked');
  return F; }"""

# Nail, the forward air controller, may only call what the mission has reached. First mission (1-based) per aircraft:
FAC_FIRST = {'a10': 1, 'f111': 6, 'f4': 10, 'f19': 11, 'arc': 14, 'f104': 23}
CHECKS['air support release schedule'] = r"""() => { const F = [], first = %s;
  /* each mission is loaded once and every aircraft checked there (20 Dec: per aircraft it took over two minutes) */
  const got = {}; for (let li = 0; li < LEVELS.length && Object.keys(got).length < Object.keys(first).length; li++) { loadLevel(li, 1); for (const k in first) if (!got[k] && facCan(k)) got[k] = li + 1; }
  for (const k in first) if ((got[k] || 0) !== first[k]) F.push(k + ' first at mission ' + (got[k] || 0) + ', expected ' + first[k]);
  loadLevel(0, 1); const m1 = Object.keys(first).filter(k => facCan(k)); if (m1.join() !== 'a10') F.push('mission 1 air support: ' + m1.join() + ' (A-10 only)');
  return F; }""" % json.dumps(FAC_FIRST)

CHECKS['build, upgrade and sell'] = r"""() => { const F = [];
  loadLevel(0, 7); newGame(); G.supply = 1000;
  const c1 = towerCost('trench', 1), t = build(0, 'trench');
  if (!t) return ['could not build a trench on slot 0'];
  if (G.supply !== 1000 - c1) F.push('build cost: supply ' + G.supply + ', expected ' + (1000 - c1));
  if (build(0, 'trench')) F.push('built twice on one slot');
  const s0 = G.supply, c2 = towerCost('trench', 2); if (!upgrade(t) || t.level !== 2 || G.supply !== s0 - c2) F.push('upgrade to level 2');
  if (upgrade(t)) F.push('level 3 allowed on mission 1 (maxLv 2)');
  G.supply = 0; if (build(1, 'trench')) F.push('built with no supply');
  G.supply = 0; const spent = t.spent; t.thp = t.tmax; sell(t);
  if (G.supply !== Math.round(spent * .6)) F.push('undamaged refund ' + G.supply + ', expected ' + Math.round(spent * .6));
  if (G.towers.includes(t)) F.push('sold position still listed');
  const u = build(2, 'ce'); if (u && u.tmax) { u.thp = u.tmax / 2; const v = sellValue(u); if (v !== Math.round(u.spent * .6 * .75)) F.push('half-damaged refund ' + v); }
  return F; }"""

CHECKS['damage follows the armour table'] = r"""() => { const F = [];
  loadLevel(4, 7); newGame(); G.supply = 0; LASTBY = null;
  const types = Object.keys(ARMOUR); if (!types.length) return ['ARMOUR table empty'];
  for (const ty of types) for (const arm in ARMOUR[ty]) { const m = ARMOUR[ty][arm]; if (!(m >= 0 && m <= 5)) F.push('ARMOUR.' + ty + '[' + arm + '] = ' + m); }
  const e = spawnEnemy('t72', 0, 50), hp = e.hp, ty = types[0], m = ARMOUR[ty][e.arm];
  hurt(e, 10, ty); const want = hp - 10 * m; if (Math.abs(e.hp - want) > 1e-6) F.push('hurt: hp ' + e.hp + ', expected ' + want);
  hurt(e, 1e7, ty); if (m > 0 && e.alive) F.push('enemy survives overwhelming damage');
  return F; }"""

CHECKS['the Bear draws the Eagles'] = r"""() => { const F = [];
  /* 20 Dec: the Bear should come down about one time in four, like the AWACS to the Foxbat; the bot never shot it down before */
  loadLevel(25, 7); newGame(); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true; G.wave = 1;
  if (!feat('f15')) return ['F-15s not available on mission 26'];
  G.f15cd = 80; launchBear(true); const B = G.air.find(a => a.k === 'tu95');
  if (!B) return ['no Bear launched'];
  if (!(G.f15cd <= BEAR.scramble)) F.push('Bear launch left the Eagles on an ' + G.f15cd + ' s cooldown');
  B.x = WW * .5; B.y = WH * .5;
  const h = spawnEnemy('hind', 0, 200); h.vis = true;
  const E = { k: 'f15', x: h.x - 30, y: h.y, ang: 0, spd: 430, t: 0, msl: 4, mcd: 0, i: 1, cs: 'EAGLE' }; G.air.push(E);
  const n0 = G.proj.length; updF15(E, 1 / 30); const m = G.proj.slice(n0).find(q => q.k === 'missile');
  if (Math.hypot(B.x - E.x, B.y - E.y) < 420) { if (!m) F.push('no missile fired'); else if (m.tg !== B) F.push('Eagle fired at a ' + (m.tg.k || m.tg.type) + ' with the Bear in range'); }
  else { const want = Math.atan2(B.y - E.y, B.x - E.x); if (m && m.tg !== B) F.push('Eagle fired at a ' + (m.tg.k || m.tg.type) + ', not the Bear'); if (Math.abs(angDiff(E.ang, want)) > Math.abs(angDiff(0, want)) + 1e-9) F.push('Eagle did not turn towards the Bear'); }
  const hp = B.hp; LASTBY = { strike: E }; hurtPlane(B, 100); LASTBY = null;
  if (Math.abs((hp - B.hp) - 100 * BEAR.f15) > 1e-6) F.push('an Eagle missile took ' + (hp - B.hp) + ' from the Bear, expected ' + 100 * BEAR.f15);
  return F; }"""

CHECKS['the Bear has every crash ending'] = r"""() => { const F = [];
  /* 20 Dec: the Bear can now be shot down, so it must break up as many ways as the other jets */
  loadLevel(25, 7); newGame(); G.wave = 1; const got = {};
  for (const v of [.1, .3, .5, .8]) { launchBear(true); const a = G.air.filter(o => o.k === 'tu95' && !o.down).pop(); const r = Math.random; Math.random = () => v; hurtPlane(a, 1e6); Math.random = r;
    got[a.mode] = a.pieces.length; for (let k = 0; k < 200 && G.air.includes(a); k++) if (!updBear(a, 1 / 30)) break; if (!isFinite(a.x) || !isFinite(a.y)) F.push(a.mode + ' crash left the wreck at NaN'); }
  for (const [m, n] of [['wing', 1], ['wings', 2], ['tail', 1], ['tumble', 0]]) if (got[m] !== n) F.push('ending ' + m + ': ' + (got[m] === undefined ? 'never chosen' : got[m] + ' pieces, expected ' + n));
  return F; }"""

CHECKS['artillery shells use their own armour row'] = r"""() => { const F = [];
  /* 20 Dec: artillery dearer but more effective; its shells and rockets hit armour through ARMOUR.ARTY, every other HE source keeps HE */
  if (!ARMOUR.ARTY) return ['no ARMOUR.ARTY row'];
  if (!(ARMOUR.ARTY[3] > ARMOUR.HE[3])) F.push('ARTY no better than HE against heavy armour');
  loadLevel(29, 11); newGame(); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true; G.supply = 1e5; G.civ = []; LASTBY = null;
  const e = spawnEnemy('t72', 0, 80); e.spd = e.cs = 0; const hp0 = e.hp;
  G.proj.push({ k: 'shell', x0: e.x, y0: e.y, x1: e.x, y1: e.y, t: 0, T: .01, H: 1, dmg: 100, splash: 50, p: 1, art: true });
  updProj(.05); const want = 100 * ARMOUR.ARTY[e.arm];
  if (Math.abs((hp0 - e.hp) - want) > .5) F.push('an artillery shell took ' + (hp0 - e.hp).toFixed(1) + ' from a T-72, expected ' + want.toFixed(1));
  let best = null; SLOTS.forEach((s, i) => PATHS.forEach((p, pi) => { for (let d = 0; d < p.len; d += 10) { const q = pathAt(p, d), dd = Math.hypot(q.x - s[0], q.y - s[1]); if (!best || dd < best.dd) best = { i, pi, d, dd }; } }));
  for (const br of [null, 'B']) {
    loadLevel(29, 11); newGame(); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true; G.supply = 1e5;
    const t = build(best.i, 'arty'); if (!t) { F.push('could not build artillery'); break; }
    if (br) { upgrade(t); upgrade(t); upgrade(t, br); }
    const f = spawnEnemy('t72', best.pi, Math.max(0, best.d - 40)); let seen = false;
    for (let k = 0; k < 30 * 15 && !seen; k++) { f.spd = f.cs = 0; f.hp = f.max; update(1 / 30); seen = G.proj.some(q => (q.k === 'shell' || q.k === 'rocket') && q.art); }
    if (!seen) F.push((br ? 'MLRS' : 'M109') + ' fired nothing marked as artillery');
  }
  return F; }"""

CHECKS['MLRS fire plans suit the target'] = r"""() => { const F = [];
  /* 20 Dec: the MLRS lays its rockets along the road and picks a plan and munition for the target, and says so on the net */
  if (typeof mlrsPlan !== 'function') return ['no MLRS fire plans'];
  loadLevel(29, 11); newGame(); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true; G.supply = 1e5; G.civ = [];
  const P0 = PATHS[0], d0 = P0.len * .5, at = pathAt(P0, d0);
  const put = (k, dd) => { const e = spawnEnemy(k, 0, d0 + dd); e.spd = e.cs = 0; return e; };
  for (let i = 0; i < 5; i++) put('inf', i * 6 - 12);
  if (mlrsPlan(at.x, at.y) !== 'area') F.push('riflemen: ' + mlrsPlan(at.x, at.y) + ', expected area');
  G.enemies = []; put('t72', 0); put('t80', 20);
  if (mlrsPlan(at.x, at.y) !== 'point') F.push('tanks: ' + mlrsPlan(at.x, at.y) + ', expected point');
  G.enemies = []; put('bmp', 0); put('brdm', 20); put('brdm', 40); put('inf', 10); put('inf', -10);
  const mix = mlrsPlan(at.x, at.y); if (mix !== 'linear') F.push('mixed column: ' + mix + ', expected linear');
  /* stickiness: just past the line for point fire, a battery already on a linear sheaf keeps it; a fresh one goes to point */
  G.enemies = []; put('bmp', 0); put('brdm', 20); { const k = spawnEnemy('t72', 0, d0 + 10); k.spd = k.cs = 0; let soft = 0, hard = 0; for (const q of G.enemies) if (q.arm >= 2) hard += q.hp; else soft += q.hp; k.hp = Math.max(1, (MLRS.hard + .05) / (1 - MLRS.hard - .05) * soft - (hard - k.hp)); }
  if (mlrsPlan(at.x, at.y) !== 'point') F.push('just over the armour line: ' + mlrsPlan(at.x, at.y) + ', expected point');
  if (mlrsPlan(at.x, at.y, 'linear') !== 'linear') F.push('a battery on a linear sheaf switched for a small change in the mix');
  /* rockets land along the road through the target, not in a circle */
  G.enemies = []; const e = put('t72', 0), [ax, ay] = mlrsAxis(e, { x: 0, y: 0 }), sv = { plan: 'linear', px: e.x, py: e.y, ax, ay };
  let worst = 0; for (let i = 0; i < 6; i++) { const [x, y] = mlrsPoint(sv, i, 6), along = (x - e.x) * ax + (y - e.y) * ay, across = Math.abs(-(x - e.x) * ay + (y - e.y) * ax); worst = Math.max(worst, across); if (along < MLRS.plans.linear.along[0] - 7 || along > MLRS.plans.linear.along[1] + 7) F.push('rocket ' + i + ' lands ' + along.toFixed(0) + ' along the road'); }
  if (worst > MLRS.plans.linear.across + .01) F.push('rocket lands ' + worst.toFixed(1) + ' off the road line');
  const a0 = mlrsPoint(sv, 0, 6), a5 = mlrsPoint(sv, 5, 6); if ((a5[0] - a0[0]) * ax + (a5[1] - a0[1]) * ay <= 0) F.push('linear sheaf does not walk forward along the road');
  /* a real battery: builds, picks a plan, fires the plan's munition, calls the change; Full Ripple splits between two targets */
  let best = null; SLOTS.forEach((s, i) => PATHS.forEach((p, pi) => { for (let d = 0; d < p.len; d += 10) { const q = pathAt(p, d), dd = Math.hypot(q.x - s[0], q.y - s[1]); if (!best || dd < best.dd) best = { i, pi, d, dd }; } }));
  for (const lv of [4, 5]) {
    loadLevel(29, 11); newGame(); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true; G.supply = 1e5; G.civ = [];
    const t = build(best.i, 'arty'); for (let L = 1; L < lv; L++) upgrade(t, L === 3 ? 'B' : t.branch);
    if (t.branch !== 'B' || t.level !== lv) { F.push('could not build an MLRS at level ' + lv); continue; }
    const said = [], ts = tsay; tsay = (tw, tx, o) => { if (tw === t && o && o.k === 'plan') said.push(tx); return ts(tw, tx, o); };
    const tk = []; for (let i = 0; i < 2; i++) { const f = spawnEnemy('t72', best.pi, Math.max(0, best.d - 40 - i * 90)); f.spd = f.cs = 0; f.max = f.hp = 300; tk.push(f); }   /* worn tanks: since the salvo is sized to the target, a full-strength mission-29 T-72 (806 hp) takes all twelve rockets and leaves none for a second target */
    const tg = new Set(); let at2 = 0, rk = 0;
    for (let k = 0; k < 30 * 12; k++) { for (const f of tk) { f.spd = f.cs = 0; f.hp = f.max; } update(1 / 30); if (t.salvo && t.salvo.e) tg.add(t.salvo.e); for (const q of G.proj) if (q.k === 'rocket' && !q.seen) { q.seen = 1; rk++; if (q.ty === 'AT') at2++; } }
    tsay = ts;
    if (!rk) { F.push('level ' + lv + ' MLRS fired nothing'); continue; }
    if (t.plan !== 'point' || at2 < rk * .9) F.push('level ' + lv + ' on two tanks: plan ' + t.plan + ', ' + at2 + ' of ' + rk + ' rockets anti-tank');
    if (!said.some(x => MLRS.say.point.includes(x))) F.push('level ' + lv + ' did not call the converged sheaf');
    if (lv === 5 && tg.size < 2) F.push('Full Ripple kept one target for the whole salvo');
  }
  return F; }"""

CHECKS['MLRS sizes its salvo to the target'] = r"""() => { const F = [];
  /* James, 20 Dec: the MLRS fires 1 to 6 rockets (Full Ripple 1 to 12), enough to kill what is there, reloads per rocket
     fired, and calls a full salvo on the net */
  if (typeof mlrsSize !== 'function') return ['no salvo sizing'];
  loadLevel(29, 11);   /* the site is chosen on the map the test uses, whichever check ran before it */
  let best = null; SLOTS.forEach((s, i) => PATHS.forEach((p, pi) => { for (let d = 0; d < p.len; d += 10) { const q = pathAt(p, d), dd = Math.hypot(q.x - s[0], q.y - s[1]); if (!best || dd < best.dd) best = { i, pi, d, dd }; } }));
  const run = (lv, kinds, gap) => {
    loadLevel(29, 11); DIFF.hpLevel = 1.55; /* sizes are counted at one enemy strength, whatever the mission table says */ newGame(); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true; G.supply = 1e5; G.civ = [];
    const t = build(best.i, 'arty'); for (let L = 1; L < lv; L++) upgrade(t, L === 3 ? 'B' : t.branch);
    const said = [], ts = tsay; tsay = (tw, tx, o) => { if (tw === t && o && o.k === 'full') said.push(tx); return ts(tw, tx, o); };
    const es = kinds.map((k, i) => { const e = spawnEnemy(k, best.pi, Math.max(0, best.d - 30 - i * gap)); e.spd = e.cs = 0; return e; });
    let sv = null, cd = 0;
    for (let k = 0; k < 30 * 8 && !(sv && !t.salvo); k++) { for (const e of es) e.spd = e.cs = 0; update(1 / 30); if (t.salvo && !sv) sv = t.salvo; if (sv && !t.salvo) cd = t.cd; }
    tsay = ts; return { N: sv ? sv.N : 0, cd, said, t };
  };
  const one = run(4, ['inf'], 0);
  if (one.N !== 1) F.push('one rifleman: ' + one.N + ' rockets, expected 1');
  if (one.N === 1 && !(one.cd < one.t.st.reload * .5)) F.push('one rocket fired but reload ' + one.cd.toFixed(2) + ' s of ' + one.t.st.reload);
  if (one.said.length) F.push('called a full salvo for one rocket');
  const bmp = run(4, ['brdm'], 0);
  if (!(bmp.N >= 2 && bmp.N < 6)) F.push('one BRDM: ' + bmp.N + ' rockets, expected 2 to 5');
  const col = run(4, ['t72', 't72', 't80', 't72', 't80', 't72'], 14);
  if (col.N !== 6) F.push('tank column: ' + col.N + ' rockets, expected the full 6');
  if (!col.said.some(x => MLRS_FULL[6].includes(x))) F.push('no full-salvo call for six rockets');
  const rip = run(5, ['t72', 't72', 't80', 't72', 't80', 't72', 't80', 't72', 't80', 't72'], 12);
  if (rip.N !== 12) F.push('Full Ripple on a big column: ' + rip.N + ' rockets, expected 12');
  if (!rip.said.some(x => MLRS_FULL[12].includes(x))) F.push('no full-ripple call for twelve rockets');
  return F; }"""

CHECKS['civilians shelter with a squad and are flown out'] = r"""() => { const F = [];
  /* James, 20 Dec: fleeing villagers run to the nearest rifle squad; at 3+ it calls a helicopter by itself, sized to the
     head count (Huey 3-8, Black Hawk 9-11, Chinook 12+), which lifts them out */
  if (typeof evacTake !== 'function') return ['no civilian evacuation'];
  const run = n => {
    loadLevel(5, 11); newGame(); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true; G.supply = 1e5; G.enemies = []; G.spawnQ = []; G.wx = 'clear';
    const i = SLOTS.findIndex((s, k) => k > 2); const t = build(i, 'trench'); for (let k = 0; k < 30; k++) update(1 / 30);
    for (let k = 0; k < n; k++) CIV.villager(t.x + 120 + (k % 4) * 6, t.y + 40, 1, 0);
    const took = CIV.V.filter(p => p.sq === t).length; let kind = null, saved0 = G.civSaved || 0, helis = 0;
    for (let k = 0; k < 30 * 90; k++) { G.enemies = []; update(1 / 30); const H = G.air.filter(a => a.evac); if (H.length && !kind) { kind = H[0].k; helis = H.length; } if (kind && !H.length) break; }
    return { took, kind, helis, saved: (G.civSaved || 0) - saved0, t };
  };
  const fl0 = EVAC.flight; EVAC.flight = 0;
  try {
    const two = run(2); if (two.took !== 2) F.push('2 villagers: ' + two.took + ' went to the squad'); if (two.kind) F.push('called ' + two.kind + ' for only 2 civilians');
    const r3 = run(3); if (r3.kind !== 'huey') F.push('3 civilians: ' + r3.kind + ', expected huey'); if (r3.saved !== 3) F.push('3 civilians: ' + r3.saved + ' evacuated');
    const r9 = run(9); if (r9.kind !== 'uh60') F.push('9 civilians: ' + r9.kind + ', expected uh60'); if (r9.saved !== 9) F.push('9 civilians: ' + r9.saved + ' evacuated');
    const r12 = run(12); if (r12.kind !== 'chinook') F.push('12 civilians: ' + r12.kind + ', expected chinook'); if (r12.saved !== 12) F.push('12 civilians: ' + r12.saved + ' evacuated');
    if (G.civDead) F.push(G.civDead + ' civilians killed in a quiet evacuation');
    /* a big group can get a flight of Hueys instead (James, 20 Dec) */
    EVAC.flight = 1; const fl = run(12); if (fl.kind !== 'huey' || fl.helis !== 2) F.push('flight for 12: ' + fl.helis + ' x ' + fl.kind + ', expected 2 x huey'); if (fl.saved !== 12) F.push('flight for 12: ' + fl.saved + ' evacuated');
    EVAC.flight = 1; const sm = run(5); if (sm.helis !== 1) F.push('a flight sent for only 5 civilians');
    /* a squad that is wiped out lets its civilians run on */
    loadLevel(5, 11); newGame(); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true; G.supply = 1e5; G.enemies = []; G.spawnQ = [];
    G.wx = 'clear'; const t = build(SLOTS.findIndex((s, k) => k > 2), 'trench'); CIV.villager(t.x + 100, t.y, 1, 0); const p = CIV.V[CIV.V.length - 1];
    for (const so of t.soldiers) { so.alive = false; so.deadT = 1e9; } t.st = Object.assign({}, t.st, { respawn: 1e9 }); update(1 / 30);
    if (p.sq) F.push('villager stayed with a dead squad');
  } finally { EVAC.flight = fl0; }
  return F; }"""

CHECKS['snipers drop in: US team picks targets, Soviet marksman shoots'] = r"""() => { const F = [];
  /* James, 20 Dec: neither side's snipers are player call-ins. A Little Bird puts a US team into a hide; it shoots
     sappers and enemy snipers before plain riflemen and slows a tank by hitting its commander; one Soviet rifleman
     in nine carries a Dragunov and stops to shoot our men */
  if (typeof snipInsert !== 'function') return ['no snipers'];
  if (firstLevelWith('feat', 'sniper') !== 10) F.push('US snipers unlock at mission ' + (firstLevelWith('feat', 'sniper') + 1));
  if (firstLevelWith('enemies', 'svd') !== 13) F.push('Soviet snipers unlock at mission ' + (firstLevelWith('enemies', 'svd') + 1));
  loadLevel(13, 11); newGame(); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true; G.supply = 1e5; G.wx = 'clear'; G.wave = 2; G.spawning = true;
  const keep = () => { G.spawnQ = []; G.spawning = true; };
  let s = null; for (let k = 0; k < 30 * 40 && !(s && s.st === 'hide'); k++) { keep(); update(1 / 30); s = (G.snipers || [])[0]; }
  if (!s) return ['no sniper team inserted by wave 2'];
  if (s.st !== 'hide') return ['sniper team never reached its hide (' + s.st + ')'];
  if (G.ops && G.ops.length) F.push('the team counted as a player operator');
  /* targets: a rifleman and a sapper at work at the same distance: the sapper goes first */
  let best = null; for (const [pi, P] of PATHS.entries()) for (let d = 0; d < P.len; d += 10) { const q = pathAt(P, d), dd = dist(q.x, q.y, s.hide.x, s.hide.y); if (dd < SNIP.range - 40 && !BLD.blocks(s.hide.x, s.hide.y, q.x, q.y) && (!best || dd > best.dd)) best = { pi, d, dd }; }
  if (!best) return F.concat(['hide has no road in reach']);
  G.enemies = []; const rf = spawnEnemy('inf', best.pi, best.d), sp = spawnEnemy('eng', best.pi, best.d + 4); for (const e of [rf, sp]) { e.spd = e.cs = 0; e.svd = false; }
  /* 29 Dec: a sapper on the march is left alone, or no pontoon is ever built; one at work goes first, as James asked on 20 Dec */
  if (snipWorth(sp, s) !== 0) F.push('a sapper on the march is a target'); sp.task = { kind: 'mine', m: null, x: sp.x, y: sp.y, t: 99 };
  s.cd = 0; s.heat = 0; for (let k = 0; k < 30 * 2 && sp.alive; k++) { keep(); for (const e of G.enemies) e.spd = e.cs = 0; update(1 / 30); }
  if (sp.alive) F.push('sapper at work in reach not shot'); else if (!rf.alive) F.push('rifleman shot before the sapper');
  /* a tank's commander: the tank slows */
  G.enemies = []; const tk = spawnEnemy('t72', best.pi, best.d); s.cd = 0; s.heat = 0;
  for (let k = 0; k < 30 * 2 && !tk.buttoned; k++) { keep(); update(1 / 30); }
  if (!tk.buttoned || !(tk.slowT > 0)) F.push('tank commander not hit'); if (tk.hp < tk.max * .99) F.push('sniper damaged a tank');
  /* a blown hide: searching fire, and the team moves */
  G.enemies = []; const nb = spawnEnemy('bmp', best.pi, best.d); nb.spd = nb.cs = 0; const h0 = s.hide; s.heat = SNIP.heat + 1;
  keep(); update(1 / 30); if (s.st !== 'move' || s.hide === h0) F.push('blown hide: team did not move (' + s.st + ')');
  /* Soviet snipers: one in nine riflemen, and he stops to shoot at a squad in reach */
  G.enemies = []; G.svdC = 0; const R = []; for (let i = 0; i < 18; i++) R.push(spawnEnemy('inf', 0, 20 + i * 4));
  const n = R.filter(e => e.svd).length; if (n !== 2) F.push(n + ' snipers in 18 riflemen, expected 2');
  const sv = R.find(e => e.svd); G.enemies = [sv]; sv.svdCd = 0;
  const t = build(SLOTS.findIndex((p, i) => i > 1), 'trench'); for (let k = 0; k < 20; k++) update(1 / 30);
  const so = t.soldiers.find(o => o.alive); sv.x = so.x + 150; sv.y = so.y; G.towers.forEach(tw => { if (tw !== t) tw.soldiers.forEach(o => { o.alive = false; o.deadT = 1e9; }); });
  const hp0 = t.soldiers.reduce((a, o) => a + (o.alive ? o.hp : 0), 0), d0 = sv.d;
  let shots0 = G.svdShots || 0; for (let k = 0; k < 30 * 6; k++) { G.snipers = []; const p = pathAt(sv.P, sv.d); updSVD(sv, 1 / 30); TIMERS.length = 0; }
  if ((G.svdShots || 0) - shots0 < 1) F.push('Soviet sniper in reach of a squad did not shoot');
  const hp1 = t.soldiers.reduce((a, o) => a + (o.alive ? o.hp : 0), 0); if (!(hp1 < hp0)) F.push('Soviet sniper hit nobody');
  return F; }"""

CHECKS['sniper team: no hide means a pause, not a search every frame'] = r"""() => { const F = [];
  /* ChatGPT review FG-04 (21 Dec): with no hide on the map, snipInsert returned without a delay and updSnipers searched again on every frame */
  loadLevel(13, 11); newGame(); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true; G.wx = 'clear'; G.wave = 2;
  const h0 = snipHide; let n = 0; snipHide = () => { n++; return null; };
  try { for (let k = 0; k < 30 * 10; k++) { G.spawnQ = []; update(1 / 30); } } finally { snipHide = h0; }
  if (n > 2) F.push(n + ' hide searches in 10 s with no hide to find');
  if (n < 1) F.push('no hide search at all');
  return F; }"""

CHECKS['helicopters reach their spot instead of circling it'] = r"""() => { const F = [];
  /* pass 3 combined test (21 Dec): a Cobra 50 px from its hover spot, nose 90 degrees off, flew round it for 4+ minutes:
     at that range its speed over its turn rate made a circle of exactly 50 px */
  if (typeof approach !== 'function') return ['no approach helper'];
  for (const [base, k, turn, mx] of [[50, 1.6, 2.6, 280], [40, 1.4, 2, 240]]) for (const d0 of [30, 50, 66, 90, 150]) {
    const a = { x: 400, y: 300 + d0, ang: 0 }; let n = 0; while (n < 30 * 20 && approach(a, 400, 300, 1 / 30, mx, base, k, turn) >= 8) n++;
    if (n >= 30 * 20) F.push(`${d0} px out (speed ${base} + ${k}d, turn ${turn}): never arrived`); }
  return F; }"""

CHECKS['commander reads effective defence; battle log names only relevant losses'] = r"""() => { const F = [];
  /* ChatGPT review FG-01 and FG-14 (21 Dec): the commander counted money spent, whatever became of the position; the
     turning-point line named any position lost before the first breakthrough, as if it were the cause */
  if (typeof adEffective !== 'function') return ['no effective defence profile'];
  loadLevel(19, 11); newGame(); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true; G.supply = 1e5;
  const t = build(SLOTS.findIndex((s, i) => i > 0), 'trench'); const all = new Set(PATHS.map((P, i) => i)), mine = new Set(towerRoads(t));
  let k = adEffective(t, all); if (k[1] !== 1) F.push('a full crew in reach counts ' + k[1]);
  t.soldiers.slice(0, Math.floor(t.soldiers.length / 2)).forEach(s => { s.alive = false; }); k = adEffective(t, all);
  if (!(k[1] > .3 && k[1] < .7)) F.push('half a crew counts ' + k[1].toFixed(2));
  t.soldiers.forEach(s => { s.alive = true; }); const other = new Set([...all].filter(i => !mine.has(i)));
  if (other.size) { k = adEffective(t, other); if (Math.abs(k[1] - ADAPT.offRoad) > .01) F.push('out of reach of the next wave counts ' + k[1].toFixed(2)); if (k[2] !== 1) F.push('air defence out of reach of the roads was cut'); }
  t.doomed = true; if (adEffective(t, all).some(v => v)) F.push('a position being lost still counts'); t.doomed = false;
  /* battle log */
  G.waveLog = [{ livesStart: 20 }, { livesStart: 12 }]; G.lives = 12;
  G.ev = [{ k: 'lost', w: 1, t: 10, call: 'NEAR', roads: [0] }, { k: 'lost', w: 1, t: 12, call: 'FAR', roads: [1] }, { k: 'leak', w: 1, t: 20, type: 't72', lives: 4, road: 0 }, { k: 'leak', w: 1, t: 30, type: 't72', lives: 4, road: 0 }];
  const tx = aarTurn().text;
  if (!/NEAR/.test(tx)) F.push('the position on the breakers\u2019 road was not named: ' + tx);
  if (/FAR/.test(tx)) F.push('a position on another road was named as if it mattered: ' + tx);
  return F; }"""

CHECKS['a man put down in the river wades back to his own bank'] = r"""() => { const F = []; let n = 0;
  /* 22 Dec: walking on at 2.5 px a frame he beat the 2 px a frame that takes him back, and waded to the far bank */
  for (const li of [8, 19, 28]) { loadLevel(li, 1); newGame(); if (!RIVERP) continue;
    for (let d = 60; d < RIVERP.len - 60; d += 40) { const q = pathAt(RIVERP, d), sd = d % 80 ? 1 : -1, o = { x: q.x + q.nx * sd * 11.5 * RIVER_K, y: q.y + q.ny * sd * 11.5 * RIVER_K };
      if (!riverWet(o.x, o.y) || nearestRoad(o.x, o.y).d < 70 || o.x < 60 || o.y < 60 || o.x > WW - 60 || o.y > WH - 60) continue; n++;
      const side = () => { const r = nearestOnPath(RIVERP, o.x, o.y); return Math.sign(Math.cos(r.ang) * (o.y - r.y) - Math.sin(r.ang) * (o.x - r.x)); }, s0 = side();
      for (let k = 0; k < 20; k++) { o.x -= q.nx * sd * 2.5; o.y -= q.ny * sd * 2.5; riverKeep(o, true); }
      if (side() !== s0) F.push('mission ' + (li + 1) + ' at ' + d + ': crossed'); } }
  if (n < 10) F.push('only ' + n + ' places tried'); return F.slice(0, 5); }"""

CHECKS['pilots eject and are rescued, both sides'] = r"""() => { const F = [];
  /* James, 22 Dec: crews eject where the aircraft has seats, then a helicopter or friends on the ground bring them in; both sides */
  if (typeof pilotEject !== 'function') return ['no ejections'];
  const start = li => { loadLevel(li, 7); newGame(); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true; G.wx = 'clear'; G.countdown = 1e9; G.civ = []; G.towers = []; G.enemies = []; G.air = []; };
  const jet = k => { const a = { k, enemy: true, isPlane: true, x: WW * .6, y: WH * .5, sx: WW + 200, sy: WH * .5, ux: -1, uy: 0, ang: Math.PI, p: 0, spd: 300, hp: 10, max: 300, alive: true, air: true, r: 20, z: 0, arm: 1, n: 0, dropped: 0 }; G.air.push(a); return a; };
  const run = (s, f) => { for (let k = 0; k < s * 30; k++) { update(1 / 30); if (f && f(k / 30)) return k / 30; } return null; };
  const spz = p => { const e = spawnEnemy('spz', 0, 40); e.x = p.lx + 90; e.y = p.ly; e.spd = e.cs = 0; e.free = { t: null, sab: 0, done: 0, life: 200 }; e.hp = 1e6; return e; };
  for (const k of ['an12', 'tu95']) { start(21); pilotEject(jet(k)); if ((G.pilots || []).length) F.push(k + ' has no ejection seats but a pilot came out'); }
  /* Soviet, no friends about, Hips in the campaign: a Hip comes, and it can be shot down */
  start(21); hurtPlane(jet('su25'), 99); let p = (G.pilots || [])[0];
  if (!p || p.side !== 'sov') return ['a shot-down Su-25 gave no Soviet pilot'];
  const kills0 = G.kills, sup0 = G.supply;
  const t0 = run(90, () => !G.pilots.length); if (t0 === null) F.push('Soviet pilot never rescued, state ' + p.st);
  if (G.enemies.some(e => e.type === 'hip' && e.alive)) run(20); if (G.enemies.some(e => e.type === 'hip' && e.alive)) F.push('rescue Hip never left');
  if (p.how !== 'helo') F.push('Soviet pilot should have left by Hip, went by ' + p.how);
  if (G.kills !== kills0 || G.supply > sup0 + 1e-6 + 60) F.push('a rescue changed kills or supply');
  start(21); hurtPlane(jet('mig23'), 99); p = G.pilots[0]; run(40, () => p.helo); const h = p.helo; if (!h || h.type !== 'hip') F.push('no Hip came for the MiG-23 pilot'); else { hurt(h, 1e6, 'HE'); if (h.alive) F.push('the rescue Hip cannot be shot down'); run(1); if (p.st !== 'down') F.push('pilot not back to waiting after his Hip was lost: ' + p.st); }
  /* Soviet, Spetsnaz nearby */
  start(21); hurtPlane(jet('su22'), 99); p = G.pilots[0]; spz(p); run(60, () => !G.pilots.length); if (p.how !== 'link') F.push('Soviet pilot did not join the Spetsnaz: ' + (p.how || p.st));
  /* before mission 16 there are no Hips: he has to find infantry or walk */
  start(12); hurtPlane(jet('su25'), 99); p = G.pilots[0]; run(200, () => !G.pilots.length); if (G.seen.hip) F.push('a Hip flew before mission 16'); if (p.how !== 'walk') F.push('alone in mission 13 he should walk, ' + (p.how || p.st));
  /* NATO: a jet hit twice by SAMs goes down after its run, and hurts nobody */
  for (const id of ['a10', 'f111', 'f104']) { start(22); const q = pathAt(PATHS[0], PATHS[0].len * .5); if (id === 'f104') launchF104(q.x, q.y, 1); else { G.abilLv[id] = 1; G.abil[id] = 0; cast(id, q.x, q.y); }
    for (const a of G.air) a.samHit = 2; run(14, () => (G.pilots || []).length); p = (G.pilots || [])[0]; if (!p) { F.push(id + ': no ejection after two SAM hits'); continue; }
    if (p.side !== 'nato') F.push(id + ' pilot on the wrong side'); if (p.crew !== (id === 'f111' ? 2 : 1)) F.push(id + ' crew ' + p.crew);
    if (run(90, () => !G.pilots.length) === null) F.push(id + ' pilot never rescued: ' + p.st); else if (p.how !== 'helo') F.push(id + ' pilot should have left by helicopter, went by ' + p.how);
    run(15); if (G.air.some(a => a.csar)) F.push('rescue helicopter never left'); if (G.air.some(a => a.lost)) F.push('wreck of the ' + id + ' never came down'); }
  start(22); G.abilLv.a10 = 1; G.abil.a10 = 0; { const q = pathAt(PATHS[0], PATHS[0].len * .5); cast('a10', q.x, q.y); run(14); if ((G.pilots || []).length || G.jetsLost) F.push('an A-10 with no SAM hit was lost'); }
  /* NATO, Green Berets nearby */
  start(22); { const a = jet('a10'); a.enemy = false; pilotEject(a); p = G.pilots[0]; G.ops = [{ kind: 'gb', home: { x: 60, y: 60 }, x: p.lx + 120, y: p.ly, ang: 0, walk: 0, hp: 1e6, max: 1e6, st: 'train', trainT: 1e6, alive: true, cd: 1e6, num: 1, heat: 0, name: 'X', law: 0, m203: 0, partisans: [], call: 'DAGGER 1', site: { x: p.lx + 120, y: p.ly, path: 0, d: 0 } }]; G.air = []; run(60, () => !G.pilots.length); if (p.how !== 'link') F.push('NATO pilot did not join the Green Berets: ' + (p.how || p.st)); }
  /* no flying weather: he waits and then walks out */
  start(22); G.wx = 'storm'; { const a = jet('f104'); a.enemy = false; pilotEject(a); G.air = []; p = G.pilots[0]; run(25); if (p.helo) F.push('a rescue helicopter flew in a storm'); }
  return F; }"""

CHECKS['F-104: one fast pass, bombs down the road'] = r"""() => { const F = [];
  /* James, 22 Dec: a West German Starfighter strike: sooner than an A-10, good on soft columns, poor on tanks, little bothered by Shilkas */
  if (typeof facF104 !== 'function') return ['no F-104'];
  if (ABIL.f104 || ABIL_ORDER.includes('f104')) F.push('the F-104 still has its own button: only the forward air controller calls it');
  const fly = (id, lv, types, aura) => { loadLevel(22, 7); newGame(); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true; G.wx = 'clear'; G.countdown = 1e9; G.civ = []; G.abilLv.a10 = lv; G.abil.a10 = 0;
    const P = PATHS[0], E = types.map((k, i) => { const e = spawnEnemy(k, 0, P.len * .45 + (i - types.length / 2) * 34, 0, P); e.hp = e.max = 1e5; return e; }), q = pathAt(P, P.len * .45);
    if (id === 'f104') launchF104(q.x, q.y, lv); else cast(id, q.x, q.y); const n = G.air.filter(a => a.k === id).length; let first = null, far = 0;
    for (let k = 0; k < 30 * 9; k++) { for (const e of E) { e.spd = e.cs = 0; } if (aura) for (const e of E) e.aura = true; update(1 / 30); for (const p of G.proj) if (p.src === 'f104') far = Math.max(far, dist(p.x1, p.y1, q.x, q.y)); if (first === null && E.some(e => e.hp < e.max)) first = k / 30; }
    return { n, first, far, left: G.air.filter(a => a.k === id).length, dmg: E.map(e => e.max - e.hp) }; };
  const sum = r => r.dmg.reduce((a, b) => a + b, 0), avg = f => { let t = 0; for (let i = 0; i < 6; i++) t += sum(f()); return t / 6; }, soft = Array(8).fill('bmp'), tanks = Array(8).fill('t72');
  const A = fly('f104', 1, soft), H = fly('a10', 1, soft), B = fly('f104', 2, soft);
  if (A.n !== 1 || B.n !== 2) F.push('aircraft sent for one and two: ' + A.n + ', ' + B.n);
  if (A.left || B.left) F.push('an F-104 never left');
  if (!(A.first < H.first)) F.push('first hit after ' + A.first + ' s, the A-10 takes ' + H.first);
  if (A.far > F104.len / 2 + 60) F.push('a bomb landed ' + Math.round(A.far) + ' from the mark');
  if (!(sum(A) > 0)) F.push('no damage to a column on the road');
  const ft = avg(() => fly('f104', 1, tanks)), fs = avg(() => fly('f104', 1, soft)), at = sum(fly('a10', 1, tanks)), fa = avg(() => fly('f104', 1, soft, true));
  if (!(ft < at * .75)) F.push('against tanks ' + Math.round(ft) + ', the A-10 ' + Math.round(at) + ': the A-10 must stay the tank killer');
  if (!(ft < fs)) F.push('does no less to tanks (' + Math.round(ft) + ') than to BMPs (' + Math.round(fs) + ')');
  if (!(fa > fs * .6)) F.push('Shilka cover cut the damage from ' + Math.round(fs) + ' to ' + Math.round(fa));
  /* Nail picks it at random, for soft targets in good weather, from mission 23 */
  const nail = (li, wxk, kind, tries) => { loadLevel(li, 7); newGame(); SCREEN = 'play'; HINTS_OFF = true; G.countdown = 1e9; const got = {}, P = PATHS[0], q = pathAt(P, P.len * .45);
    for (let i = 0; i < 8; i++) { const e = spawnEnemy(kind, 0, P.len * .45 + i * 12, 0, P); e.vis = true; }
    for (let i = 0; i < tries; i++) { G.air = []; G.wx = wxk; const o = { kind: 'fac', call: 'NAIL 1', x: q.x + 60, y: q.y + 60, cd: 0, heat: 0, home: { level: 1 }, alive: true }; updFAC(o, .1); for (const k of new Set(G.air.map(a => a.k))) got[k] = (got[k] || 0) + 1; } return got; };
  const s23 = nail(22, 'clear', 'bmp', 240);   /* the same one in five as 12 of 60, but 60 calls fell short by chance about one run in 50 */
  if (!(s23.f104 >= 48)) F.push('240 calls on BMPs brought F-104s ' + (s23.f104 || 0) + ' times'); if (!((s23.f4 || 0) + (s23.a10 || 0) >= 48)) F.push('Nail hardly calls anything but F-104s: ' + JSON.stringify(s23));
  for (const [n, r] of [['tanks', nail(22, 'clear', 't72', 40)], ['fog', nail(22, 'fog', 'bmp', 40)], ['night', nail(22, 'night', 'bmp', 40)], ['mission 22', nail(21, 'clear', 'bmp', 40)]]) if (r.f104) F.push('F-104 called for ' + n);
  return F; }"""

CHECKS['level-2 Hogs: one gun run, one Maverick run'] = r"""() => { const F = [];
  /* James, 20 Dec: at level 2 the wingman carries AGM-65 Mavericks for the most dangerous armour near the run */
  if (typeof mavStep !== 'function') return ['no Maverick run'];
  const setup = foes => { loadLevel(25, 7); newGame(); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true; G.wx = 'clear'; G.countdown = 1e9; G.civ = []; G.abilLv.a10 = 2; G.abil.a10 = 0;
    const P = PATHS[0], E = foes.map((k, i) => { const e = spawnEnemy(k, 0, P.len * .45 + i * 18); e.spd = e.cs = 0; e.hp = e.max = 1e5; return e; });
    const q = pathAt(P, P.len * .45 + 40); const said = [], rs = RADIO.say; RADIO.say = function (f, t, o) { said.push(f + '|' + t); return rs.apply(this, arguments); };
    const ok = cast('a10', q.x, q.y); const hogs = G.air.filter(a => a.k === 'a10'); const hits = new Map(); let mav = 0;
    for (let k = 0; k < 30 * 12 && G.air.some(a => a.k === 'a10'); k++) { for (const e of E) { e.spd = e.cs = 0; } update(1 / 30); for (const p of G.proj) if (p.mav && !p.seen) { p.seen = 1; mav++; hits.set(p.tg, (hits.get(p.tg) || 0) + 1); } }
    RADIO.say = rs; return { ok, hogs, E, hits, mav, said }; };
  const A = setup(['inf', 't72', 'shilka', 'bmp', 'inf', 't80']);
  if (!A.ok) return ['A-10 cast refused'];
  if (A.hogs.length !== 2 || A.hogs.filter(h => h.mav).length !== 1 || !A.hogs[1].mav) F.push('expected the wingman (only) to carry Mavericks: ' + A.hogs.map(h => !!h.mav));
  if (A.mav !== MAV.n) F.push('fired ' + A.mav + ' Mavericks, expected ' + MAV.n);
  const tg = [...A.hits.keys()].map(e => e.type); if (tg.some(t => !['t72', 'shilka', 'bmp', 't80'].includes(t))) F.push('Maverick at an unarmoured target: ' + tg);
  if (!tg.includes('shilka') || !tg.includes('t80')) F.push('the Shilka and the T-80 should be first on the list: ' + tg);
  if (A.hogs[1].hit.size) F.push('the Maverick Hog also strafed');
  if (!A.hogs[0].hit.size) F.push('the lead did not strafe');
  if (!A.said.some(x => x.startsWith('HOG 1-2|') && MAV.say.rifle.includes(x.slice(8)))) F.push('no "Rifle" call from Hog One-Two');
  if (!A.said.some(x => MAV.say.cast.includes(x.split('|')[1]))) F.push('the check-in does not mention the Mavericks');
  const B = setup(['inf', 'inf', 'inf', 'brdm']);
  if (B.mav) F.push('fired Mavericks at a column with no armour');
  if (!B.hogs[1].hit.size) F.push('with no armour about the wingman should strafe');
  return F; }"""

CHECKS['positions engage enemies in range'] = r"""() => { const F = [];
  for (const [li, kind, foe] of [[3, 'th', 't72'], [0, 'trench', 'inf'], [3, 'aa', 'hind']]) {
    loadLevel(li, 11); newGame(); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true; G.supply = 1e4;
    let best = null; SLOTS.forEach((s, i) => PATHS.forEach((p, pi) => { for (let d = 0; d < p.len; d += 10) { const q = pathAt(p, d), dd = Math.hypot(q.x - s[0], q.y - s[1]); if (!best || dd < best.dd) best = { i, pi, d, dd }; } }));
    const t = build(best.i, kind); if (!t) { F.push('could not build ' + kind); continue; }
    const e = spawnEnemy(foe, best.pi, Math.max(0, best.d - 60)); e.spd = e.cs = 0; const hp0 = e.hp;
    for (let k = 0; k < 30 * 25 && e.alive; k++) { e.spd = e.cs = 0; update(1 / 30); }
    if (e.alive && e.hp >= hp0) F.push(kind + ' did not damage a ' + foe + ' ' + Math.round(best.dd) + ' px from it');
  }
  return F; }"""

# 28 Dec (James: "Remove the different targeting modes ... they should just use intelligent targeting"): replaces the check of the six modes
CHECKS['every position picks the target its fire does most to, and keeps to it'] = r"""() => { const F = [];
  loadLevel(20, 5); newGame(); G.supply = 1e5; G.enemies = []; const mk = (type, d) => { const e = spawnEnemy(type, 0, d); e.vis = true; return e; };
  const tw = (type, lv, br) => { const i = SLOTS.findIndex((_, j) => !G.towers.some(t => t.slot === j)); const t = build(i, type); while (t && t.level < Math.min(lv, 3)) upgrade(t); if (t && lv > 3) upgrade(t, br); return t; };
  const best = (t, l) => { G.enemies = l; return pickT(t, l); }, name = e => e ? e.type : 'nothing';
  const T = { m60: tw('trench', 4, 'B'), dragon: tw('trench', 4, 'A'), itv: tw('th', 3), abrams: tw('th', 4, 'A'), gun: tw('arty', 3), vulcan: tw('aa', 3) }; for (const k in T) if (!T[k]) return ['could not build ' + k];
  const inf = mk('inf', 300), tank = mk('t72', 300), shilka = mk('shilka', 300), bmp = mk('bmp', 300);
  for (const k of ['m60', 'vulcan']) if (best(T[k], [tank, inf]) !== inf) F.push(k + ' shoots at a tank with riflemen in reach');
  for (const k of ['dragon', 'itv', 'abrams']) if (best(T[k], [inf, tank]) !== tank) F.push(k + ' wastes a missile on ' + name(best(T[k], [inf, tank])));
  if (best(T.itv, [bmp, shilka]) !== shilka) F.push('the ITV leaves the Shilka for a BMP');
  /* the one nearer the exit, when they are otherwise the same */
  const a = mk('t72', 100), b = mk('t72', PATHS[0].len - 80); if (best(T.itv, [a, b]) !== b) F.push('the tank about to get through is left alone');
  /* no second missile at one that is as good as dead */
  const c = mk('t72', 300), d = mk('t72', 299); c.hp = 60; G.enemies = [c, d]; if (pickT(T.itv, [c, d]) !== c) F.push('a tank one hit from death is not finished off'); G.proj = [{ k: 'missile', tg: c, dmg: 170, type: 'AT' }]; if (pickT(T.itv, [c, d]) !== d) F.push('two missiles at a tank that needs one'); G.proj = [];
  /* guns: the crowd, not the straggler */
  const far = mk('inf', 700), men = [0, 1, 2, 3, 4].map(i => mk('inf', 300 + i * 8)); if (!men.includes(best(T.gun, [far, ...men]))) F.push('the howitzer picks a straggler, not the group');
  /* it stays on a target: like for like is not a reason to change, and a better one waits two seconds */
  const t = T.itv, e1 = mk('t72', 300), e2 = mk('t72', 340); G.enemies = [e1]; t.lock = null; t.lookT = 0; if (holdT(t, [e1]) !== e1) F.push('nothing picked'); G.enemies = [e1, e2]; for (let i = 0; i < 200; i++) { G.t += 1 / 30; if (holdT(t, [e1, e2]) !== e1) { F.push('it changed to a tank no better'); break; } }
  e1.alive = false; if (holdT(t, [e2]) !== e2) F.push('it stays on a dead one');
  const v = mk('bmp', 300), s2 = mk('t80', PATHS[0].len - 60); s2.hp = 150; G.enemies = [v, s2]; t.lock = v; t.lockT = G.t; t.lookT = 0; if (holdT(t, [v, s2]) !== v) F.push('it changed at once'); G.t += 2.5; if (holdT(t, [v, s2]) !== s2) F.push('it never changes to a much better target');
  /* nothing left to set: no button in the menu, no line in the panel */
  for (const k in T) { G.menu = { kind: 'tower', tower: T[k] }; const M = menuItems(); if (M.items.some(i => i.id === 'tgt' || /target/i.test((i.info && i.info.title) || ''))) F.push(k + ' still has a targeting button'); if (/Targeting/.test(towerInfo0(T[k]).lines.join())) F.push(k + ' still lists a targeting mode'); } G.menu = null; newGame();
  return F; }"""

CHECKS['battle log and turning point'] = r"""() => { const F = [];
  loadLevel(9, 5); newGame(); G.supply = 1e4; window.__QUIETADAPT = true;
  const t = build(0, 'trench'); if (!t) return ['no trench'];
  G.wave = 1; G.waveLog.push({ wave: 1, livesStart: G.lives, killsStart: 0 }); cast('a10', 500, 400);
  G.wave = 2; G.waveLog.push({ wave: 2, livesStart: G.lives, killsStart: 0 }); G.t = 100;
  destroyTower(t); G.t = 110; for (let i = 0; i < 3; i++) breach(spawnEnemy('t72', 0, 100));
  const E = G.ev || [];
  if (E.filter(e => e.k === 'leak' && e.w === 2).length !== 3) F.push('three T-72 breaches should be logged in wave 2');
  if (!E.some(e => e.k === 'lost' && e.w === 2)) F.push('the lost trench is not logged');
  if (!E.some(e => e.k === 'call' && e.w === 1 && e.id === 'a10')) F.push('the A-10 call-in is not logged');
  const tp = aarTurn(); if (!tp || tp.w !== 2) F.push('turning point should be wave 2, got ' + JSON.stringify(tp));
  else if (!/3 T-72/.test(tp.text) || !/after .* was destroyed/.test(tp.text)) F.push('turning point text: ' + tp.text);
  if (!evWave(2).some(s => /broke through/.test(s))) F.push('the wave card misses the breakthrough');
  if (evName('inf', 2) !== 'Motor Riflemen') F.push('plural of Motor Rifleman: ' + evName('inf', 2));
  return F; }"""
CHECKS['adaptive commander keeps to the rules'] = r"""() => { const F = []; window.__QUIETADAPT = true;
  const pts = w => w.reduce((a, g) => a + (THREAT_PTS[g[1]] || 0) * g[2], 0), sig = W => JSON.stringify(W);
  let changed = 0;
  for (const [li, prof] of [[12, 'AT'], [28, 'SOFT']].map(([l, k]) => [l, k === 'AT' ? ['th', 'th', 'th', 'trench'] : ['trench', 'trench', 'arty', 'th']])) {   /* two missions: loadLevel is slow (CI runs the unit script in under 420 s) */
    loadLevel(li, 7); newGame(); const before = sig(WAVES.src); const fresh = UNLOCKS[li].enemies || [];
    G.towers = prof.map((type, i) => ({ type, branch: null, spent: 400, x: 0, y: 0, id: 900 + i }));
    for (let wi = 0; wi < WAVES.length; wi++) {
      const p0 = pts(WAVES[wi]), types0 = new Set(WAVES[wi].map(g => g[1])); G.wave = wi; adaptWave(wi);
      const w = WAVES[wi]; if (pts(w) > p0 + 1e-6) F.push('m' + (li + 1) + ' w' + (wi + 1) + ' grew from ' + p0 + ' to ' + pts(w));
      for (const g of w) {
        if (!(g[2] >= 1)) F.push('m' + (li + 1) + ' w' + (wi + 1) + ' empty group ' + g[1]);
        if (!types0.has(g[1])) { changed++; if (!UNL.enemies.has(g[1])) F.push('m' + (li + 1) + ' uses ' + g[1] + ' before it is unlocked'); if (fresh.includes(g[1]) && wi < Math.floor(WAVES.length * .35)) F.push('m' + (li + 1) + ' brings the new ' + g[1] + ' in early, wave ' + (wi + 1)); }
      }
      const h = w.filter(g => g[1] === 'hind').reduce((a, g) => a + g[2], 0); if (h > adCap('hind') && h > [...WAVES.src[wi]].filter(g => g[1] === 'hind').reduce((a, g) => a + g[2], 0)) F.push('m' + (li + 1) + ' w' + (wi + 1) + ' too many Hinds: ' + h);
      if (wi < ADAPT.from - 1 && sig(w) !== sig(WAVES.src[wi])) F.push('m' + (li + 1) + ' re-tasked wave ' + (wi + 1) + ', before wave ' + ADAPT.from);
    }
    if (sig(WAVES.src) !== before) F.push('m' + (li + 1) + ' the original wave list was edited');
    newGame(); if (sig(WAVES) !== before) F.push('m' + (li + 1) + ' a restart does not restore the planned waves');
  }
  if (!changed) F.push('the commander never re-tasked anything');
  loadLevel(19, 7); newGame(); G.towers = [{ type: 'th', branch: null, spent: 2000 }]; window.__NOADAPT = true; const s0 = sig(WAVES[6]); adaptWave(6); if (sig(WAVES[6]) !== s0) F.push('__NOADAPT did not switch it off'); window.__NOADAPT = false;
  return F.slice(0, 8); }"""

CHECKS['the reinforced platoon jumps with a Stinger gunner'] = r"""() => { const F = [];
  /* James, 20 Dec: the Stinger comes with the level-2 upgrade (reinforced platoon), not with every stick; the platoon keeps its LAWs */
  loadLevel(9, 3); newGame(); G.countdown = 1e9;
  const drop = f => { G.abil.para = 0; const P = PATHS[0], q = pathAt(P, P.len * f); if (!cast('para', q.x, q.y)) return null; const sq = G.squads[G.squads.length - 1]; for (let i = 0; i < 900 && !(sq.landed && sq.soldiers.length === sq.n && sq.soldiers.every(s => !(s.z > 0))); i++) update(1 / 30); return sq; };
  if (!feat('stingerCall')) return ['Stinger teams not on call on mission 10'];
  const s1 = drop(.5); if (!s1) return ['no drop on mission 10'];
  if (s1.stingers || s1.soldiers.some(s => s.organic)) F.push('a four-man stick (level 1) should have no Stinger gunner');
  G.abilLv.para = 2; const sq = drop(.3); if (!sq) return F.concat(['no reinforced platoon drop']);
  UNL.feat.delete('stingerCall'); { const x = drop(.7); if (x && x.stingers) F.push('a reinforced platoon without Stinger teams on call should have no Stinger'); } UNL.feat.add('stingerCall');
  const g = sq.soldiers.filter(s => s.organic), rest = sq.soldiers.filter(s => !s.organic);
  if (g.length !== 1 || g[0].stinger !== 3) F.push('the reinforced platoon should have one gunner with 3 missiles, got ' + JSON.stringify(g.map(s => s.stinger)));
  if (g.length && g[0].law !== 1) F.push('the gunner should carry one LAW, has ' + g[0].law);
  if (rest.length !== 5 || rest.some(s => s.law !== 3)) F.push('the other five should keep 3 LAWs each: ' + JSON.stringify(rest.map(s => s.law)));
  if (g.length === 1) { /* with no helicopter about he fights as a rifleman: he takes a ground target like the rest of the platoon (he stood idle before, 20 Dec) */
    const so = g[0]; let tg = false; for (let i = 0; i < 8; i++) { const e = spawnEnemy('inf', 0, 0); e.x = so.x + 30 + i * 6; e.y = so.y + 4; e.hp = 1e6; }
    for (let i = 0; i < 150 && !tg; i++) { update(1 / 30); tg = !!so.target || so.cd < 0; } if (!tg) F.push('the Stinger gunner never took a ground target'); if (so.stinger !== 3) F.push('he fired Stingers with no helicopter about');
    for (const e of G.enemies) e.alive = false; G.enemies = [];
    const h = spawnEnemy('hind', 0, 0); h.x = so.x + 120; h.y = so.y; h.z = 40; h.hp = 1e6; so.stCd = 0; for (let i = 0; i < 400 && so.stinger !== undefined; i++) { h.x = so.x + 120; h.y = so.y; so.stCd = Math.min(so.stCd, 0); stingerSoldier(sq, so, 1 / 30); }
    if (so.stinger !== undefined || so.organic) F.push('the gunner should become a rifleman after his missiles');
    if (G.proj.filter(p => p.k === 'missile' && p.tg === h).length < 3) F.push('the gunner did not fire all three missiles at the Hind'); }
  return F; }"""


CHECKS['tracers: rifles one in three, Apache gun none'] = r"""() => { const F = [];
  /* rifle ammunition was mostly ball and the Apache's 30mm HEDP has no tracer (James, 20 Dec) */
  loadLevel(8, 5); newGame(); SCREEN = 'play'; HINTS_OFF = true;
  let n = 0; const t0 = FX.tracer; FX.tracer = function () { n++; return t0.apply(this, arguments); };
  try {
    const e = spawnEnemy('inf', 0, 300), b = { alive: true, x: e.x + 4, y: e.y, hp: 1e9, tower: null }; b.target = e; e.blocker = b; e.stopped = true; e.aim = 0;
    const CB = CHAT.blocking; CHAT.blocking = () => {};
    let shots = 0; const R = AU.rifle; AU.rifle = function () { shots++; };
    for (let i = 0; i < 400; i++) { e.blocker = b; b.target = e; e.fireT = Math.min(e.fireT, 0); updEnemy(e, 1 / 30); }
    AU.rifle = R; CHAT.blocking = CB;
    if (shots < 30) F.push('rifleman fired only ' + shots + ' shots');
    else if (n > shots * .45 || n < shots * .2) F.push('rifle tracers ' + n + ' for ' + shots + ' shots, want about a third');
    n = 0; G.enemies.length = 0; const tk = spawnEnemy('t72', 0, 300);
    const a = { ah64: true, wow: true, i: 1, x: tk.x - 150, y: tk.y, ang: 0, hf: 0, mcd: 99, gcd: 0, hcd: 99, q: null };
    let fired = 0; const H = hurt; hurt = function () { fired++; return H.apply(this, arguments); };
    for (let i = 0; i < 60; i++) { tk.hp = 1e9; ah64Weapons(a, 1 / 30); }
    hurt = H;
    if (!fired) F.push('Apache gun never fired'); else if (n) F.push('Apache gun drew ' + n + ' tracers for ' + fired + ' hits');
  } catch (ex) { F.push('exception ' + ex); }
  FX.tracer = t0; return F; }"""

CHECKS['visual effects never use the gameplay dice'] = r"""() => { const F = [];
  /* how busy the particle pool is must not change how many gameplay random numbers are drawn (20 Dec: a tracer change moved the replays) */
  const R = Math.random; let n = 0; Math.random = function () { n++; return R(); };
  const count = full => { const P = FX.P; FX.P = []; if (full) for (let i = 0; i < FX.cap() * .95; i++) FX.P.push(Object.assign(fxParticle(), { k: 'b', life: 9, ramp: RAMP.smokeL }));
    n = 0; for (let i = 0; i < 60; i++) FX.blob(100, 100, RAMP.smokeL, 2, 5, 1); const c = n; FX.P = P; return c; };
  try { const a = count(false), b = count(true); if (a !== b) F.push('60 smoke puffs drew ' + a + ' random numbers with an empty pool but ' + b + ' with a full one'); }
  catch (ex) { F.push('exception ' + ex); }
  Math.random = R; return F; }"""

# Tracers leave the end of the barrel (James, 20 Dec). Real fights: a Gepard and an M163 against a Hind, a Bradley
# against a BMP (which shoots back), an M60 trench against riflemen. Every tracer fired by a position or a turreted
# vehicle must start on its drawn gun, at the muzzle end. The old guesses (barrel lengths by hand, e.r + 6, the M60
# lifted 4 px) started tracers beside or inside the gun.
CHECKS['tracers start at the barrel tip'] = r"""() => { const F = [];
  const c = mkCanvas(PW, PH), x = c.getContext('2d');
  const on = (px, py) => { const d = x.getImageData(Math.round(px) - 2, Math.round(py) - 2, 5, 5).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) n++; return n; };
  for (const [kind, br, foe] of [['aa', 'B', 'hind'], ['aa', null, 'hind'], ['th', 'B', 'bmp'], ['trench', 'B', 'inf']]) {
    loadLevel(29, 11); newGame(); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true; G.supply = 1e5;
    let best = null; SLOTS.forEach((s, i) => PATHS.forEach((p, pi) => { for (let d = 0; d < p.len; d += 10) { const q = pathAt(p, d), dd = Math.hypot(q.x - s[0], q.y - s[1]); if (!best || dd < best.dd) best = { i, pi, d, dd }; } }));
    const t = build(best.i, kind); if (!t) { F.push('could not build ' + kind); continue; }
    for (let k = 0; k < 3; k++) upgrade(t); if (br) upgrade(t, br);
    const e = spawnEnemy(foe, best.pi, Math.max(0, best.d - 70)), k = vehKey(t), v = SPR.veh[k], S = SPR[e.type];
    let n = 0, bad = 0, worst = 0; const tr = FX.tracer;
    /* each gun drawn alone; the muzzle is its drawn pixel furthest along the way it points */
    const lone = (draw, px, py, a) => { x.clearRect(0, 0, PW, PH); draw(); const X0 = Math.max(0, Math.round(px) - 40), Y0 = Math.max(0, Math.round(py) - 40), d = x.getImageData(X0, Y0, 80, 80).data; let m = -1e9;
      for (let yy = 0; yy < 80; yy++) for (let xx = 0; xx < 80; xx++) if (d[(yy * 80 + xx) * 4 + 3] > 40) m = Math.max(m, (X0 + xx + .5 - px) * Math.cos(a) + (Y0 + yy + .5 - py) * Math.sin(a));
      return { px, py, a, m, draw }; };
    FX.tracer = function (x0, y0) {
      /* the turret alone, placed as drawVehicle places it (the hull can poke out further than a gun laid across it) */
      const tur = (V, X, Y, ha, ta) => { const px = X / 2 + Math.cos(ha) * (V.tox || 0), py = Y / 2 + Math.sin(ha) * (V.tox || 0); return lone(() => drawRot(x, V.tur, px, py, ta), px, py, rotIndex(V.tur, ta) / V.tur.n * TAU); };   /* measured along the heading the sprite is drawn at */
      const guns = [kind === 'trench' ? tur(v, t.x, t.y, 0, t.ang) : tur(v, t.x, t.y - 4, t.hullAng, t.ang)];
      if (S && S.tur && !e.air && e.alive) guns.push(tur(S, e.x, e.y, e.ang, e.tang));
      const rifle = (t.soldiers || []).some(so => so.alive && Math.hypot(so.x - x0, so.y - y0) < 10) || (!S.tur && Math.hypot(e.x - x0, e.y - y0) < 10);   /* riflemen fire from where they stand */
      const g = guns.sort((a, b) => Math.hypot(a.px - x0 / 2, a.py - y0 / 2) - Math.hypot(b.px - x0 / 2, b.py - y0 / 2))[0];
      if (!rifle && Math.hypot(g.px - x0 / 2, g.py - y0 / 2) < 30) { n++; x.clearRect(0, 0, PW, PH); g.draw();
        const short = g.m - ((x0 / 2 - g.px) * Math.cos(g.a) + (y0 / 2 - g.py) * Math.sin(g.a)); worst = Math.max(worst, Math.abs(short));
        if (!on(x0 / 2, y0 / 2) || Math.abs(short) > 1.5) bad++; }
      return tr.apply(this, arguments); };
    try { for (let q = 0; q < 30 * 10 && n < 12; q++) { e.spd = e.cs = 0; e.hp = e.max; update(1 / 30); } } finally { FX.tracer = tr; }
    if (n < 4) F.push(k + ' fired only ' + n + ' tracers'); else if (bad) F.push(k + ': ' + bad + ' of ' + n + ' tracers did not start at a barrel tip (worst ' + worst.toFixed(1) + ' px)');
  }
  return F; }"""

# Civilian cars (James, 20 Dec): drawn to the same scale as the armour, and destructible. The cars left on the verges
# are live objects now, not paint on the map: a shell wrecks them (no life lost, nobody inside), a tank flattens them,
# and a car with a family in it is never crushed.
CHECKS['civilian cars: true size and destructible'] = r"""() => { const F = [];
  const len = set => { if (set.vox) { const B = vxBaked(set, 0); let a = 1e9, b = -1; B.Hm.forEach((h, i) => { if (h >= 0) { a = Math.min(a, i % B.nx); b = Math.max(b, i % B.nx); } }); return (b - a + 1) * VX_RES * VX_PPM; }   /* a block model */
    const d = set.src[0]; let a = 1e9, b = -1; for (let y = 0; y < set.h; y++) for (let x = 0; x < set.w; x++) if (cA(d[y * set.w + x]) > 8) { a = Math.min(a, x); b = Math.max(b, x); } return b - a + 1; };
  const S = CIV.sprites(), car = len(S.car[0]), tr = len(S.tr[0]), bmp = len(SPR.bmp.hull), t72 = len(SPR.t72.hull);
  /* a saloon about 4.5 m, a tractor about 4 m, a BMP-1 6.7 m, a T-72 hull 6.9 m */
  if (car / t72 < .55 || car / t72 > .8) F.push('car ' + car + ' px against a T-72 ' + t72 + ' px');
  if (tr / t72 < .45 || tr / t72 > .75) F.push('tractor ' + tr + ' px against a T-72 ' + t72 + ' px');
  if (car / bmp < .55 || car / bmp > .85) F.push('car ' + car + ' px against a BMP ' + bmp + ' px');
  loadLevel(0, 11); newGame(); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true;
  const P = CIV.P || []; if (P.length < 3) return F.concat(['only ' + P.length + ' cars on the verges']);
  const L0 = G.lives, a = P[0]; FX.explode(a.x + 4, a.y, 1); if (a.st !== 'wreck') F.push('a shell beside a parked car left it ' + a.st); if (G.lives !== L0) F.push('an empty car cost a life');
  const b = P[1], e = spawnEnemy('t72', 0, 0); e.x = b.x; e.y = b.y; CIV.update(1 / 30); if (!b.flat) F.push('a T-72 drove over a parked car without crushing it');
  const c = { k: 'car', P: PATHS[0], d: 300, lane: -7, spd: 0, pal: 1, st: 'drive' }; CIV.L.push(c); CIV.update(1 / 30); const q = pathAt(PATHS[0], 300);
  const d0 = G.civDead || 0; e.x = c.x; e.y = c.y; CIV.update(1 / 30); if (c.flat || (G.civDead || 0) > d0) F.push('a tank crushed a car with a family in it');
  return F; }"""


# Buildings (James, 20 Dec): true scale beside the armour, laid out clear of roads and positions, and wrecked by
# blasts: damaged, then rubble, counted for the newspaper. Neither side aims at them.
CHECKS['buildings: true scale and destructible'] = r"""() => { const F = [];
  const len = set => { if (set.vox) { const B = vxBaked(set, 0); let a = 1e9, b = -1; B.Hm.forEach((h, i) => { if (h >= 0) { a = Math.min(a, i % B.nx); b = Math.max(b, i % B.nx); } }); return (b - a + 1) * VX_RES * VX_PPM; }   /* a block model */
    const d = set.src[0]; let a = 1e9, b = -1; for (let y = 0; y < set.h; y++) for (let x = 0; x < set.w; x++) if (cA(d[y * set.w + x]) > 8) { a = Math.min(a, x); b = Math.max(b, x); } return b - a + 1; };
  const t72 = len(SPR.t72.hull);
  for (const li of [0, 3, 5, 12, 20, 23, 29]) {   /* country, railway industry and town maps (the full sweep of 30 is too slow for the fast gate) */
    loadLevel(li, 11);
    const L = BLD.list(), H = L.filter(b => b.kind === 'house');
    if (H.length < 8) F.push('m' + (li + 1) + ': only ' + H.length + ' houses');
    for (const b of H) if (Math.max(b.W, b.D) < t72 * 1.0 || Math.min(b.W, b.D) < t72 * .7) { F.push('m' + (li + 1) + ': a ' + b.W + 'x' + b.D + ' px house beside a ' + t72 + ' px T-72'); break; }
    /* every drawn pixel (roof, front wall, shadow) off the road surface (roadD < 10 px is road), and no two overlapping */
    const box = b => { const img = BLD.sprite(b), x = Math.round(b.x / 2 - img.width / 2), y = Math.round(b.y / 2 - (img.height - 5) / 2); return [x, y, x + img.width + 4, y + img.height + 2]; };
    let onRoad = 0, over = 0, onPos = 0; const B = L.map(box);
    for (const [x0, y0, x1, y1] of B) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (x >= 0 && y >= 0 && x < PW && y < PH && TERRAIN.roadD[y * PW + x] < 10) { onRoad++; y = y1; break; }
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) if (B[i][0] < B[j][2] && B[j][0] < B[i][2] && B[i][1] < B[j][3] && B[j][1] < B[i][3]) over++;
    for (const b of L) if (SLOTS.some(s => Math.abs(s[0] - b.x) < b.W + 30 && Math.abs(s[1] - b.y) < b.D + 24)) onPos++;
    if (onRoad) F.push('m' + (li + 1) + ': ' + onRoad + ' buildings over a road'); if (over) F.push('m' + (li + 1) + ': ' + over + ' pairs of buildings overlap'); if (onPos) F.push('m' + (li + 1) + ': ' + onPos + ' buildings on a position');
  }
  loadLevel(0, 11); newGame(); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true;
  const b = BLD.list().find(b => b.kind === 'house'), L0 = G.lives;
  FX.explode(b.x + b.W + 12, b.y, .8); if (b.st !== 'dmg') F.push('a shell beside a house left it ' + b.st + ' (' + Math.round(b.hp) + ' hp)');
  FX.explode(b.x, b.y, 2); FX.explode(b.x, b.y, 2); if (b.st !== 'rubble') F.push('two bombs on a house left it ' + b.st);
  if (G.bldLost !== 1) F.push('bldLost ' + G.bldLost); if (G.lives !== L0) F.push('a house cost a life');
  if (BLD.sprite(b).width < b.W) F.push('rubble drawn smaller than the house');
  return F.slice(0, 6); }"""


# What buildings do in a fight (James, 20 Dec): they block Soviet direct fire, give the position beside them cover
# until they fall, and a collapse beside a road spills rubble that slows armour.
CHECKS['buildings: block fire, give cover, rubble slows armour'] = r"""() => { const F = [];
  loadLevel(20, 11); newGame(); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true; G.supply = 1e5;
  const L = BLD.list().filter(b => b.kind === 'house');
  /* a house with clear ground just north of it (a town is crowded): a line through it is blocked, one past it is not */
  const b = L.find(h => !BLD.blocks(h.x - h.W - 40, h.y - h.D - 30, h.x + h.W + 40, h.y - h.D - 30)); if (!b) return ['no house with open ground beside it'];
  if (!BLD.blocks(b.x - b.W - 40, b.y, b.x + b.W + 40, b.y)) F.push('a line straight through a house is not blocked');
  // a position whose nearest building is within cover range, and a T-72 with that building between them
  let s = -1, cb = null; SLOTS.forEach((p, i) => { if (s >= 0) return; const c = BLD.coverOf({ x: p[0], y: p[1] }); if (c && c.kind !== 'petrol') { s = i; cb = c; } });
  if (s < 0) return F.concat(['no position beside a building on m21']);
  const t = build(s, 'th'); if (!t) return F.concat(['could not build']);
  if (!(BLD.coverK(t) < .7)) F.push('cover factor ' + BLD.coverK(t));
  const ux = cb.x - t.x, uy = cb.y - t.y, ul = Math.hypot(ux, uy), e = spawnEnemy('t72', 0, 0); e.x = cb.x + ux / ul * (Math.max(cb.W, cb.D) + 40); e.y = cb.y + uy / ul * (Math.max(cb.W, cb.D) + 40); e.spd = e.cs = 0;
  if (!BLD.blocks(e.x, e.y, t.x, t.y)) F.push('test set-up: the house is not between them');
  syncTowerHp(t); const h0 = t.thp; e.tfCd = 0; for (let k = 0; k < 400; k++) { e.tfCd = Math.min(e.tfCd, .01); updArmourFire(1 / 30); }
  if (t.thp < h0) F.push('a T-72 hit a position through a house');
  cb.hp = 1; BLD.hurt(cb, 5); if (cb.st !== 'rubble') F.push('house did not fall'); if (BLD.coverK(t) !== 1 && BLD.coverOf(t) === cb) F.push('cover kept after the house fell');
  // rubble across a road
  G.rubble = []; const nb = L.slice(1).find(h => h.st !== 'rubble' && nearestRoad(h.x, h.y).d - Math.max(h.W, h.D) < 30);
  if (!nb) return F.concat(['no house near a road on m21']);
  nb.hp = 1; BLD.hurt(nb, 5); if (!(G.rubble || []).length) return F.concat(['a house beside a road fell without spilling rubble']);
  const z = G.rubble[0], tk = spawnEnemy('t72', 0, 0); tk.x = z.x; tk.y = z.y; BLD.update(1 / 30); if (!(tk.slowT > 0 && tk.slowF >= .4)) F.push('a tank in rubble is not slowed (' + tk.slowF + ')');
  return F; }"""


# Partisans blow roadside trees down across the road (James, 20 Dec): the tree leaves its place, its trunk lies
# across the road as an obstacle that slows armour, and no tree is felled onto Soviet vehicles already there.
CHECKS['partisans fell trees across the road'] = r"""() => { const F = [];
  loadLevel(9, 11); newGame(); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true;
  let f = null; for (let d = 200; d < PATHS[0].len && !f; d += 40) { const q = pathAt(PATHS[0], d); f = fellTarget(q.x, q.y); }
  if (!f) return ['no roadside tree within reach on m10'];
  const e0 = spawnEnemy('bmp', 0, 0); e0.x = f.nr.x; e0.y = f.nr.y; if (fellTarget(f.t.x, f.t.y) && fellTarget(f.t.x, f.t.y).t === f.t) F.push('would fell a tree onto a BMP on the road'); e0.alive = false; G.enemies = [];
  if (!pgFellTree({}, { x: f.t.x, y: f.t.y }, PGROUP.forst)) return F.concat(['the foresters did not fell it']);
  for (let k = 0; k < 200; k++) updFelling(1 / 30);
  const o = (G.obst || []).find(o => o.fell); if (!o) return F.concat(['no tree across the road']);
  if (!f.t.felled) F.push('the tree is still standing');
  if (nearestRoad(o.fell.ex, o.fell.ey).d > 30) F.push('the crown did not land on the road');
  const e = spawnEnemy('t72', 0, 0); e.x = o.x; e.y = o.y; if (!(obstSlow(e) <= .4)) F.push('a T-72 at the fallen tree is not slowed (' + obstSlow(e) + ')');
  const g = fellTarget(f.t.x, f.t.y); if (g && g.t === f.t) F.push('the same tree can be felled twice');
  return F; }"""


# Credits and licences (James, 20 Dec): the notices the font and voice licences ask for are on the ABOUT screen and in
# the end credits, and the screen opens from the title and draws without errors.
CHECKS['credits and licences screen'] = r"""() => { const F = [], txt = JSON.stringify(ABOUT), roll = JSON.stringify(CREDITS);
  for (const k of ['VT323', 'Peter Hull', 'Black Ops One', 'Sorkin Type Co', 'SIL Open Font License', 'Kokoro-82M', 'hexgrad', 'Apache License', 'James Brown']) if (!txt.includes(k)) F.push('ABOUT lacks ' + k);
  for (const k of ['VT323', 'Black Ops One', 'Kokoro-82M', 'James Brown']) if (!roll.includes(k)) F.push('the credits roll lacks ' + k);
  SCREEN = 'title'; startAbout(); if (SCREEN !== 'about') F.push('ABOUT did not open'); try { drawAbout(); } catch (e) { F.push('drawAbout: ' + e.message); }
  titleInit('title'); return F; }"""


# The credits and licences screen (James, 23 Dec): its last two lines were printed over each other and the text had shrunk
# to 15 px. Nothing drawn on any page may overlap anything else or leave the panel, no text is under 18 px, and the pages hold all of it.
CHECKS['credits and licences layout'] = r"""() => { const F = [], T0 = T, all = []; let R = [];
  T = (s, x, y, size, col, align = 'left', font = FU, sh) => { ctx.font = `${size}px ${font}`; const w = ctx.measureText(s).width, x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x; R.push([s, x0, y - size * .4, x0 + w, y + size * .4, size]); T0(s, x, y, size, col, align, font, sh); };
  try { startAbout(); let n = 0;
    for (;;) { R = []; UI.hits = []; drawAbout(); n++; all.push(...R.map(r => r[0]));
      const hits = UI.hits.map(h => [h.id, h.x, h.y, h.x + h.w, h.y + h.h]), cross = (a, b) => a[1] < b[3] && b[1] < a[3] && a[2] < b[4] && b[2] < a[4];
      for (const a of R) { if (a[5] < 18) F.push('tiny text: ' + a[0].slice(0, 30)); if (a[1] < 150 || a[3] > 1130 || a[2] < 30 || a[4] > 690) F.push('outside the panel: ' + a[0].slice(0, 30));
        for (const b of R) if (a !== b && cross(a, b)) F.push(`page ${n}: "${a[0].slice(0, 24)}" over "${b[0].slice(0, 24)}"`);
        if (!['BACK', 'NEXT', 'PREVIOUS'].includes(a[0])) for (const h of hits) if (cross(a, h)) F.push(`page ${n}: "${a[0].slice(0, 24)}" under ${h[0]}`); }
      const nx = UI.hits.find(h => h.id === 'ab_next'); if (!nx || n > 12) break; nx.fn(); }
    if (!UI.hits.some(h => h.id === 'ab_back')) F.push('no BACK on the last page');
    const words = all.join(' '); for (const [h, ps] of ABOUT) for (const w of [h, ...ps].join(' ').split(' ')) if (!words.includes(w)) F.push('not shown: ' + w);
  } finally { T = T0; titleInit('title'); } return F.slice(0, 8); }"""


# FINALE and CREDITS on the title (James, 23 Dec): only once every mission is won, and UNLOCK ALL does not count.
CHECKS['the credits wait for every mission'] = r"""() => { const F = [], st = PROGRESS.stars, all = PROGRESS.all;
  const see = () => { UI.hits = []; titleInit('title'); drawTitle(); return ['t_fin', 't_cred', 't_about'].map(id => +UI.hits.some(h => h.id === id)).join(''); };
  try { const n = LEVELS.length, full = Array(n).fill(1);
    for (const [name, s, a, want] of [['new game', Array(n).fill(0), false, '001'], ['unlock all', Array(n).fill(0), true, '001'], ['only the last won', full.map((_, i) => +(i === n - 1)), true, '001'], ['one missed', full.map((_, i) => +(i !== 6)), false, '001'], ['every mission won', full, false, '111']]) {
      PROGRESS.stars = s; PROGRESS.all = a; const g = see(); if (g !== want) F.push(`${name}: finale, credits, about ${g}, want ${want}`); }
  } finally { PROGRESS.stars = st; PROGRESS.all = all; titleInit('title'); } return F; }"""


# Building sounds (James, 20 Dec): a collapse plays the rumble (scaled to the building), a fire on screen crackles,
# and a fire off screen does not.
CHECKS['buildings sound when they fall and burn'] = r"""() => { const F = [], calls = { c: [], b: 0 }, c0 = AU.collapse, b0 = AU.burn, ctx0 = AU.ctx, on0 = AU.on;
  try {
    AU.collapse = (x, big) => calls.c.push(big); AU.burn = () => calls.b++;
    loadLevel(5, 11); newGame(); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true;
    const L = BLD.list(), h = L.find(b => b.kind === 'house'), ch = L.find(b => b.kind === 'church');
    h.hp = 1; BLD.hurt(h, 5); if (calls.c.length !== 1) F.push('a house fell with ' + calls.c.length + ' collapse sounds');
    if (ch) { ch.hp = 1; BLD.hurt(ch, 5); if (!(calls.c[1] > calls.c[0])) F.push('the church rumble is no bigger than a house (' + calls.c.join(', ') + ')'); }
    AU.ctx = {}; AU.on = true; camCentre(h.x, h.y); for (let k = 0; k < 90; k++) BLD.update(1 / 30);
    if (calls.b < 2) F.push('a burning ruin on screen crackled ' + calls.b + ' times in 3 s');
    const n = calls.b; camCentre(h.x > WW / 2 ? 0 : WW, h.y > WH / 2 ? 0 : WH); if (Math.abs(sX(h.x) - LW / 2) > LW) { for (let k = 0; k < 90; k++) BLD.update(1 / 30); if (calls.b !== n) F.push('a fire off screen crackled'); }
  } finally { AU.collapse = c0; AU.burn = b0; AU.ctx = ctx0; AU.on = on0; }
  return F; }"""


# Village life (James, 20 Dec): lit windows at night that go out under threat; villagers who run from their houses
# (spared by the shell that sends them, gone to ground after a few seconds); sappers who cut up a fallen tree and
# shovel rubble off the road; and a rifle squad that makes a house by its trench its base, by itself.
CHECKS['village life: lights, villagers, sappers, garrison'] = r"""() => { const F = [];
  loadLevel(20, 11); newGame(); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true; G.supply = 1e5;
  const H = BLD.list().filter(b => b.kind === 'house');
  // 1. lights
  setWeather('night', true); for (let k = 0; k < 120; k++) { wxUpdate(.1); updNight(.1); }
  const lit = H.filter(b => BLD.lights(b)); if (!lit.length) F.push('no lit windows at night');
  const a = lit[0]; if (a) { const e = spawnEnemy('t72', 0, 0); e.x = a.x + 150; e.y = a.y; if (BLD.lights(a)) F.push('lights stayed on with a T-72 150 away'); e.alive = false; G.enemies = []; }
  // 2. villagers: a shell beside occupied houses
  const occ = H.filter(b => hash2(Math.round(b.x), Math.round(b.y), 77) >= .45 && !b.fled && b.st === 'ok');
  if (!occ.length) F.push('no occupied houses'); else {
    const b = occ[0], n0 = CIV.V.length, d0 = G.civDead || 0, L0 = G.lives; FX.explode(b.x + b.W + 40, b.y, .6);
    if (CIV.V.length <= n0) F.push('nobody ran from a shelled house'); if ((G.civDead || 0) > d0 || G.lives < L0) F.push('the shell that sent them running killed them');
    for (let k = 0; k < 240; k++) CIV.update(1 / 30); if (CIV.V.length) F.push(CIV.V.length + ' villagers still out after 8 s');
  }
  // 3. sappers clear a fallen tree and rubble
  let f = null; for (let d = 300; d < PATHS[0].len - 200 && !f; d += 40) { const q = pathAt(PATHS[0], d); f = fellTarget(q.x, q.y); }
  if (!f) F.push('no tree to fell on m21'); else {
    pgFellTree({}, { x: f.t.x, y: f.t.y }, PGROUP.wolv); for (let k = 0; k < 200; k++) updFelling(1 / 30);
    const o = G.obst.find(o => o.fell); const s = spawnEnemy('eng', f.nr.path, Math.max(0, f.nr.s - 50)); s.ang = PATHS[f.nr.path] ? pathAt(PATHS[f.nr.path], f.nr.s).ang : 0;
    s.x = o.x - Math.cos(s.ang) * 40; s.y = o.y - Math.sin(s.ang) * 40; s.scan = 0;
    let k = 0; for (; k < 600 && G.obst.includes(o); k++) updEngineer(s, 1 / 30);
    if (G.obst.includes(o)) F.push('a sapper beside a fallen tree did not clear it in 20 s'); else if (k < 200) F.push('the tree was cleared in ' + (k / 30).toFixed(1) + ' s');
    G.rubble = [{ x: s.x + Math.cos(s.ang) * 30, y: s.y + Math.sin(s.ang) * 30, r: 24 }]; s.task = null; s.scan = 0; for (k = 0; k < 400 && G.rubble.length; k++) updEngineer(s, 1 / 30);
    if (G.rubble.length) F.push('a sapper at rubble did not clear it');
  }
  // 4. garrison
  let si = -1, hb = null; SLOTS.forEach((p, i) => { if (si < 0) { const b = garHouse({ x: p[0], y: p[1] }); if (b && b.kind !== 'church') { si = i; hb = b; } } });
  if (si < 0) return F.concat(['no position beside a house on m21']);
  const t = build(si, 'trench'); for (let k = 0; k < 150; k++) updTrench(t, 1 / 30);
  if (!t.gar) return F.concat(['the squad did not take a house by itself']); hb = t.gar;
  const ins = t.soldiers.filter(so => so.alive && so.inB); if (ins.length < t.soldiers.length) F.push(ins.length + ' of ' + t.soldiers.length + ' men inside after 5 s');
  { const d0 = drawRot, seen = []; drawRot = function (c, set, x, y) { if (set === SPR.sol || set === SPR.solGB) seen.push([x, y]); return d0.apply(this, arguments); };   /* men inside their house are not drawn (James, 21 Dec) */
    try { renderWorld(); } finally { drawRot = d0; }
    const shown = ins.filter(so => seen.some(([x, y]) => Math.abs(x - so.x / 2) < .01 && Math.abs(y - so.y / 2) < .01)).length; if (shown) F.push(shown + ' of ' + ins.length + ' men inside the house drawn on the map'); }
  const so = ins[0]; if (so) { const h0 = so.hp; hurtFriendly(so.x, so.y, 10, 20); if (Math.abs((h0 - so.hp) - 10) > .5) F.push('a man inside took ' + (h0 - so.hp) + ' of 20 at the blast centre'); }
  hb.hp = 1; BLD.hurt(hb, 5); if (t.gar) F.push('still garrisoned after the house fell'); if (ins.some(s => s.inB)) F.push('men still inside the ruins');
  return F; }"""


CHECKS['nobody walks round the mouth of a river through the sea'] = r"""() => { const F = []; let n = 0;
  /* 30 Dec: on the Elbe a jeep's crew went round the end of the river by way of the sea */
  for (const sd of [1, 2, 3]) { loadLevel(28, sd); newGame(); if (!RIVERP || !COAST) return ['mission 29 has no river or no coast'];
    const m = RIVERP.pts ? pathAt(RIVERP, pathAt(RIVERP, 0).y < pathAt(RIVERP, RIVERP.len).y ? 0 : RIVERP.len) : null, x = m.x;
    for (const w of [90, 150, 220]) for (const dy of [30, 80, 150]) { const a = [x - w, coastY(clamp(x - w, 0, WW)) + dy], b = [x + w, coastY(clamp(x + w, 0, WW)) + dy]; if (a[0] < 20 || b[0] > WW - 20 || riverWet(...a) || riverWet(...b)) continue;
      const R = riverRoute(...a, ...b); if (!R) continue; n++; let at = a; for (const q of R) { for (let k = 0; k <= 20; k++) { const X = lerp(at[0], q[0], k / 20), Y = lerp(at[1], q[1], k / 20); if (Y < coastY(clamp(X, 0, WW)) - 8) { F.push(`seed ${sd}: through the sea at ${X | 0}, ${Y | 0}`); break; } } at = q; } } }
  if (n < 5) F.push('only ' + n + ' routes tried'); return F.slice(0, 4); }"""

CHECKS['rivers: ground units cross only at bridges'] = r"""() => { const F = [];
  /* James, 21 Dec: tanks crossed frozen rivers on cross-country runs, and engineers, paratroopers, partisans and
     civilians walked straight through the water. */
  for (const li of [15]) for (const sd of [1]) { loadLevel(li, sd); if (!RIVERP) continue;   /* mission 16 (frozen) only: test/rivers.py checks every mission */
    for (const f of FLANKS) for (let s = 0; s < f.P.len; s += 6) { const q = pathAt(f.P, s); if (riverD(q.x, q.y) < 13 && nearestRoad(q.x, q.y).d > 20) { F.push(`m${li + 1} seed ${sd}: a cross-country run fords the river`); s = 1e9; } } }
  loadLevel(8, 1); newGame(); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true;
  const X = riverCrossings(); if (!X.length) F.push('no crossings found on mission 9');
  // a tank on a bridge with a wide lane stays on the deck
  { const c = X[0], P = PATHS[c.pi], n = nearestOnPath(P, c.cx, c.cy), e = spawnEnemy('t72', c.pi, Math.max(0, n.s - 30)); e.lane = 18; e.laneGoal = 18;
    for (let k = 0; k < 40; k++) { updEnemy(e, 1 / 30); if (riverWet(e.x, e.y)) { F.push('a tank with lane 18 drove off the bridge deck into the water'); break; } } e.alive = false; G.enemies = []; }
  // a man walking straight at the far bank goes round by a bridge and never gets his feet wet
  { let best = null; for (let s = 40; s < RIVERP.len - 40; s += 10) { const q = pathAt(RIVERP, s); if (q.x < 120 || q.y < 120 || q.x > WW - 120 || q.y > WH - 120) continue; const far = Math.min(...X.map(c => dist(c.cx, c.cy, q.x, q.y))); if (far > 220 && far < 420 && (!best || far > best.far)) best = { q, far }; }
    if (!best) F.push('no stretch of river away from the bridges'); else {
      const q = best.q, o = { x: q.x + q.nx * 60, y: q.y + q.ny * 60 }, gx = q.x - q.nx * 60, gy = q.y - q.ny * 60; let wet = 0, t = 0, byBridge = false;
      if (riverWet(o.x, o.y) || riverWet(gx, gy)) F.push('test points in the water');
      for (; t < 90 && dist(o.x, o.y, gx, gy) > 6; t += 1 / 30) { const d = dist(o.x, o.y, gx, gy), k = Math.min(1, 40 / 30 / d); o.x += (gx - o.x) * k; o.y += (gy - o.y) * k; riverKeep(o); if (riverWet(o.x, o.y)) wet++; if (X.some(c => onDeck(o.x, o.y, c))) byBridge = true; }
      if (wet) F.push(`walker in the water for ${wet} frames`); if (dist(o.x, o.y, gx, gy) > 6) F.push(`walker never reached the far bank (${Math.round(dist(o.x, o.y, gx, gy))} px short after 90 s)`); if (!byBridge) F.push('walker did not use a bridge');
      // a civilian running at the water stops at the bank instead
      const r = { x: q.x + q.nx * 30, y: q.y + q.ny * 30, vx: -q.nx * 50, vy: -q.ny * 50 }; for (let k = 0; k < 60; k++) { r.x += r.vx / 30; r.y += r.vy / 30; riverKeep(r, true); if (riverWet(r.x, r.y)) { F.push('runner went into the water'); break; } } } }
  return F; }"""

CHECKS['a tap on a hover-only zone does nothing'] = r"""() => { const F = [], s0 = SCREEN, p0 = UI.prev;
  /* 21 Dec: tapping a wave column in the after-action report threw "h.fn is not a function" (its hit is hover-only) */
  try {
    SCREEN = 'win'; UI.prev = [{ x: 100, y: 100, w: 50, h: 50, fn: null, info: null, id: 'aarw1' }];
    try { onClick(120, 120); } catch (e) { F.push('a click on a hover-only zone threw: ' + e.message); }
    let hit = 0; UI.prev = [{ x: 100, y: 100, w: 50, h: 50, fn: () => hit++, id: 'b' }]; onClick(120, 120); if (hit !== 1) F.push('a real button no longer fires');
  } finally { SCREEN = s0; UI.prev = p0; }
  return F; }"""


CHECKS['interface and radio sounds use the 1980s kit'] = r"""() => { const F = [], A = AU, keep = { ctx: A.ctx, on: A.on, tone: A.tone, noiseHit: A.noiseHit, last: A.last };
  /* 22 Dec: the menu, supply and radio sounds were square-wave beeps and a roger beep; now switches, latches and a squelch tail */
  const sb = SFX.buf; SFX.buf = {};   /* the synthesised voices: the recorded squelch tail is checked by test/sfx.py */
  try {
    let v = []; A.ctx = { currentTime: 100 }; A.on = true; A.tone = o => v.push(['t', o]); A.noiseHit = o => v.push(['n', o]);
    for (const k of ['click', 'coin', 'build', 'upgrade', 'sell', 'ptt', 'sqTail']) {
      v = []; A.last = {}; if (k === 'ptt') A.ptt(); else A[k](wX(LW / 2));
      if (v.length < 2) F.push(k + ' made ' + v.length + ' voices');
      if (v.some(([, o]) => o.wave === 'square')) F.push(k + ' still uses a square-wave beep');
      if (k === 'sqTail' && v.some(([w, o]) => w === 't')) F.push('the squelch tail has a roger beep');
      if (['build', 'upgrade', 'sell'].includes(k) && !v.some(([w, o]) => w === 'n' && o.q === 5)) F.push(k + ' has no latch');
      if (k !== 'ptt' && k !== 'sqTail') { const n = v.length; A[k](wX(LW / 2)); if (v.length !== n) F.push(k + ' is not rate-limited'); }
    }
    v = []; A.ptt(true); if (v.length) F.push('a faint call still clicks');
    const src = A._radio.toString() + A.chanClose.toString();
    if (!/this\.ptt\(/.test(src) || !/this\.sqTail\(/.test(src)) F.push('the radio does not use the handset click and squelch tail');
    if (/1250/.test(src)) F.push('the radio still has its roger beep');
  } finally { Object.assign(A, keep); SFX.buf = sb; }
  return F; }"""



CHECKS['RETRY starts with the routes as the map drew them'] = r"""() => { const F = [], snap = () => FLANKS.map(f => [!!f.locked, !!f.ditched, !!f.cutting, f.felled || 0, f.used].join('/')).join(' ');
  /* 21 Dec: lanes the Soviet engineers had cut were still open after RETRY, and ditched routes stayed closed */
  loadLevel(19, 55); newGame(); const a = snap(); if (!FLANKS.some(f => f.locked)) F.push('no lane to cut on this map: pick another seed');
  for (const f of FLANKS) { if (f.locked) { f.locked = false; f.cutting = true; f.cutT = 30; f.order = f.trees; f.felled = f.trees.length; } else { f.ditched = {}; f.dx = 1; f.dy = 1; } f.used = 3; }
  restartMission(); if (snap() !== a) F.push('routes before: ' + a + ', after RETRY: ' + snap());
  return F; }"""

CHECKS['cross-country radio calls are spaced out'] = r"""() => { const F = [], r0 = Math.random, say = RADIO.say, X = JSON.stringify(1); let n = 0;
  /* 21 Dec: the 45 second gap read a clock that does not exist, so every vehicle leaving the road made a call */
  loadLevel(19, 55); newGame(); const f = FLANKS.find(q => !q.locked); if (!f) return ['no open route on this map: pick another seed'];
  try { Math.random = () => 0; RADIO.say = () => n++; G.t = 100; for (let i = 0; i < 5; i++) if (!pickFlank('t72', f.base)) F.push('no route taken'); if (n !== 1) F.push(n + ' calls for five tanks at once');
    G.t = 150; pickFlank('t72', f.base); if (n !== 2) F.push('no call 50 seconds later: ' + n);
  } finally { Math.random = r0; RADIO.say = say; }
  return F.slice(0, 3); }"""

CHECKS['the after-action report lists lost positions'] = r"""() => { const F = [], T0 = T; let txt = [];
  /* 21 Dec: destroyed positions were missing from the list, and a nuclear strike's own losses from the timeline too */
  loadLevel(19, 55); newGame(); G.supply = 5000; G.wave = 1; build(0, 'trench'); build(1, 'trench'); build(2, 'trench'); const [a, b, c] = G.towers; if (!c) return ['could not build three positions'];
  G.towers = [a, b, c]; b.x = a.x + 2000; destroyTower(a, false); detonateNuke(c.x, c.y);
  const lost = (G.ev || []).filter(e => e.k === 'lost').map(e => e.call); for (const t of [a, c]) if (!lost.includes(towerCall(t))) F.push(towerCall(t) + ' is missing from the battle log');
  if (!evWave(1).some(l => /our own nuclear strike/.test(l))) F.push('timeline does not name the nuclear strike: ' + evWave(1).join(' | '));
  try { T = (s, x, y) => { txt.push([String(s), y]); return 0; }; drawAAR(); } finally { T = T0; }
  for (const t of [a, c]) { const r = txt.find(q => q[0] === towerCall(t)); if (!r || !txt.some(q => q[0] === 'lost' && q[1] === r[1])) F.push(towerCall(t) + ' not listed as lost'); }   /* 23 Dec: "lost" is its own word on the row now, clear of the name */
  newGame(); return F; }"""


CHECKS['endless follows the difficulty and RETRY keeps its map'] = r"""() => { const F = [], d0 = PROGRESS.diff, S = {};
  /* 21 Dec: every difficulty started endless with the same supply, and RETRY rolled a different map */
  try { for (const d in DIFFS) { PROGRESS.diff = d; startEndless(77); S[d] = G.supply; }
    if (S.regular !== 340) F.push('Regular starts with ' + S.regular + ', not 340'); if (!(S.recruit > S.regular && S.veteran < S.regular)) F.push('starting supply ' + JSON.stringify(S));
    PROGRESS.diff = 'regular'; startEndless(); const m = MAPSEED; restartMission(); if (MAPSEED !== m) F.push('RETRY changed the map'); if (!G.endless || !ENDLESS) F.push('RETRY left endless');
  } finally { PROGRESS.diff = d0; loadLevel(0, 1); newGame(); }
  return F; }"""


CHECKS['the civilians warning is drawn round the aim point'] = r"""() => { const F = [], T0 = T, near = CIV.near, mx = UI.mx, my = UI.my; let at = null;
  /* 21 Dec: it used the pointer's screen position on the world layer, so on a scrolled map the ring was nowhere near the strike.
     23 Dec: the word is now drawn after the panels, in screen units, so it is turned back into a map position here */
  loadLevel(4, 1); newGame(); camCentre(WW - 300, WH - 300); UI.mx = 640; UI.my = 360; G.aim = 'a10';
  try { CIV.near = () => true; T = (s, x, y) => { if (s === 'CIVILIANS') at = [wX(x), wY(y)]; return 0; }; LAB.start(); drawAim(); LAB.drawAim(); } finally { CIV.near = near; T = T0; G.aim = null; }
  const x = wX(640), y = wY(360); if (!at) F.push('no warning drawn'); else if (Math.abs(at[0] - x) > 1 || Math.abs(at[1] - y) > 100) F.push('warning at ' + at.map(Math.round) + ', strike at ' + Math.round(x) + ',' + Math.round(y));
  UI.mx = mx; UI.my = my; return F; }"""


CHECKS['keys do not stick'] = r"""() => { const F = [], key = (t, k, o = {}) => window.dispatchEvent(new KeyboardEvent(t, Object.assign({ key: k }, o)));
  /* 21 Dec: a scroll key held while switching window, or + released after Shift, stayed down for the rest of the battle */
  loadLevel(0, 1); newGame();
  key('keydown', 'w'); if (!KEYS.w) F.push('W does nothing'); window.dispatchEvent(new Event('blur')); if (KEYS.w) F.push('W still down after switching window');
  G.paused = false; key('keydown', '+', { shiftKey: true }); if (!KEYS['+']) F.push('+ does nothing'); key('keyup', '='); if (KEYS['+']) F.push('+ still down after letting go of Shift first');
  key('keydown', 's', { ctrlKey: true }); if (KEYS.s) F.push('Ctrl+S scrolls the map'); const v = G.speed; key('keydown', 'f', { ctrlKey: true }); if (G.speed !== v) F.push('Ctrl+F changes the speed');
  for (const k in KEYS) KEYS[k] = false; return F; }"""


CHECKS['no two buttons share a place on the menus'] = r"""() => { const F = [], s0 = SCREEN, st = PROGRESS.stars.slice(), cs = PROGRESS.cs, h0 = UI.hits;
  /* 21 Dec: once the campaign was won, REPORT was drawn on top of FINALE on the title screen, so the finale could not be opened */
  try { PROGRESS.stars = PROGRESS.stars.map(() => 3); campaignStats().played = 30;
    for (const [n, f] of [['title', drawTitle], ['select', drawSelect], ['brief', drawBrief]]) { SCREEN = n; UI.hits = []; f(); const B = UI.hits.filter(h => h.fn && h.w && h.w < 400 && h.h < 100 && h.id);
      for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j], ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y); if (ox > 4 && oy > 4) F.push(n + ': ' + a.id + ' and ' + b.id); } }
  } finally { PROGRESS.stars = st; PROGRESS.cs = cs; SCREEN = s0; UI.hits = h0; }
  return F; }"""


CHECKS['paratroopers in a house use their own call sign'] = r"""() => { const F = [], say = RADIO.say, from = [];
  /* 21 Dec: a para squad that took over a house came up on the radio as "undefined 1" */
  loadLevel(8, 1); newGame(); const b = BLD.list().find(b => GAR.kinds[b.kind] && b.st !== 'rubble'); if (!b) return ['no house on this map: pick another seed'];
  try { RADIO.say = f => { from.push(String(f)); }; garIn({ type: 'para', x: b.x, y: b.y, soldiers: [] }); garIn({ type: 'trench', num: 2, x: b.x, y: b.y, soldiers: [] }); } finally { RADIO.say = say; }
  if (from.length !== 2) F.push('expected two calls, got ' + from); if (/undefined/.test(from[0])) F.push('paratroopers call as "' + from[0] + '"'); if (from[1] !== 'RIFLES 2') F.push('the trench calls as ' + from[1]);
  return F; }"""


CHECKS['rivers: anyone with a goal on the far bank gets there'] = r"""() => { const F = [];
  /* 21 Dec: with only the nearest crossing in a straight line to go by, one walk in seven across a river ended at the water's
     edge, and sniper teams, engineers and Green Berets stood there for the rest of the battle */
  for (const li of [5, 11]) { loadLevel(li, 2); newGame(); const r = mulberry(li), pt = () => { for (;;) { const x = 80 + r() * (WW - 160), y = 80 + r() * (WH - 160); if (riverD(x, y) > 30) return [x, y]; } };
    let n = 0, bad = 0, wet = 0, at = '';
    while (n < 12) { const a = pt(), b = pt(); if (dist(a[0], a[1], b[0], b[1]) > 600) continue; let over = false; for (let k = 0; k <= 60; k++) if (riverD(lerp(a[0], b[0], k / 60), lerp(a[1], b[1], k / 60)) < 5) over = true; if (!over) continue;
      n++; const o = { x: a[0], y: a[1], ang: 0, walk: 0 }; let there = false; G.t = 1000;
      for (let k = 0; k < 15 * 120 && !there; k++) { G.t += 1 / 15; there = opMove(o, b[0], b[1], 44, 1 / 15); riverKeep(o); if (riverWet(o.x, o.y)) wet++; }
      if (!there) { bad++; at = Math.round(o.x) + ',' + Math.round(o.y); } }
    if (bad) F.push('m' + (li + 1) + ': ' + bad + ' of ' + n + ' never arrived, one stood at ' + at); if (wet) F.push('m' + (li + 1) + ': ' + wet + ' frames in the water'); }
  newGame(); return F; }"""


CHECKS['pontoon: a road with no crossing of its own does not search for one every frame'] = r"""() => { const F = [];
  /* 21 Dec: mission 26 ran at half speed or worse with sappers about. Their own road had nowhere to bridge, so they took another road's site, dropped it
     because it was not theirs, and ran the whole search again on every frame */
  loadLevel(25, 4); newGame(); const real = findBridgeSite; let n = 0;
  try {
    findBridgeSite = (p, d) => { n++; return p === null ? { path: 1, pathB: 1, i: 40, j: 60, s1: PATHS[1].cum[40], gain: 1, dodge: 0, score: 1, a: PATHS[1].pts[40], b: PATHS[1].pts[60], via: [PATHS[1].pts[40], PATHS[1].pts[60]] } : null; };
    G.bplan = true; spawnEnemy('eng', 0, 200); const e = G.enemies[G.enemies.length - 1]; if (e.type !== 'eng') F.push('no sapper to test with');
    for (let k = 0; k < 60; k++) updEngineer(e, 1 / 60);
  } finally { findBridgeSite = real; }
  if (!n) F.push('never searched at all'); if (n > 4) F.push(n + ' searches in 60 frames'); newGame(); return F; }"""


CHECKS['rivers: Spetsnaz on their way home get off the map'] = r"""() => { const F = [];
  /* 21 Dec: in the long soak a Spetsnaz man stood at the bank on mission 29 for a minute with his team long gone */
  for (const li of [3, 22]) { loadLevel(li, 2); newGame(); const r = mulberry(li + 40), late = [];
    for (let n = 0; n < 14; n++) { let x, y; do { x = 80 + r() * (WW * .6); y = 80 + r() * (WH - 160); } while (riverD(x, y) < 30);
      G.enemies = []; spawnEnemy('spz', 0, 200); const e = G.enemies[0]; e.x = x; e.y = y; e.free = { t: null, life: -1, done: 2 }; let t = 0; G.t = 100;
      for (; t < 150 && !e.left; t += 1 / 15) { G.t += 1 / 15; updSpetsnaz(e, 1 / 15, false); if (!e.left) riverKeep(e); }
      if (!e.left) late.push(Math.round(e.x) + ',' + Math.round(e.y)); }
    if (late.length) F.push('m' + (li + 1) + ': ' + late.length + ' of 14 never left, at ' + late.slice(0, 3).join(' ')); }
  newGame(); return F; }"""


CHECKS['the radio says C-130 as "see one-thirty"'] = r"""() => { const F = [];
  /* 22 Dec (James): the voices read "C-130s" as "see one hundred thirty z" */
  for (const [t, want] of [['C-130s grounded.', 'C one-thirties grounded.'], ['the C-130 drops', 'the C one-thirty drops'], ['AC-130 Spectre', 'A-C one-thirty Spectre'], ['an MC-130 Combat Talon', 'an M-C one-thirty Combat Talon']]) {
    const c = TTS.clean(t), n = typeof VOX !== 'undefined' ? VOX.norm(t, 'MET') : want; if (c !== want) F.push('spoken as "' + c + '"'); if (n !== want) F.push('recorded as "' + n + '"'); }
  return F; }"""

CHECKS['pontoon: a half-built one whose sappers are dead is given up'] = r"""() => { const F = [];
  /* 22 Dec: it stayed half-built for the rest of the battle, and sappers on the other roads could never plan another */
  const site = () => ({ path: 1, pathB: 1, i: 40, j: 60, s1: PATHS[1].cum[40], a: PATHS[1].pts[40], b: PATHS[1].pts[60], via: [PATHS[1].pts[40], PATHS[1].pts[60]], started: true, prog: .5, done: false, idx: -1 });
  const real = findBridgeSite; let n = 0;
  const go = prep => { loadLevel(25, 4); newGame(); n = 0; G.enemies = []; G.spawns = []; G.bplan = false; const B = G.bsite = site(); spawnEnemy('eng', 0, 200); prep(B); updEngineer(G.enemies[0], 1 / 60); return G.bsite === B; };
  try {
    findBridgeSite = () => { n++; return Object.assign(site(), { path: 0, pathB: 0 }); };
    if (go(() => { })) F.push('kept with nobody left to finish it'); if (!n) F.push('no new site was looked for');
    if (!go(() => spawnEnemy('eng', 1, 200))) F.push('dropped with a sapper still on its road');
    if (!go(() => G.spawns.push({ t: 9, type: 'eng', path: 1 }))) F.push('dropped with more sappers on the way to it');
    if (!go(B => { B.done = true; })) F.push('dropped a finished bridge');
  } finally { findBridgeSite = real; }
  newGame(); return F; }"""

CHECKS['routes: an upgraded position makes its road look stronger'] = r"""() => { const F = [];
  /* 22 Dec: the sum read t.lv, which nothing sets, so a level 5 position counted the same as a level 1 */
  loadLevel(25, 4); newGame(); const q = pathAt(PATHS[0], PATHS[0].len / 2, {}), t = { x: q.x, y: q.y, st: { range: 200 }, level: 1 }; G.towers = [t];
  const a = pathStrength(0); t.level = 4; const b = pathStrength(0); if (!(a > 0)) F.push('no strength at level 1'); if (Math.abs(b - 4 * a) > 1e-6) F.push('level 1 gives ' + a.toFixed(2) + ', level 4 ' + b.toFixed(2)); newGame(); return F; }"""

CHECKS['medals: twenty, and Good Shepherd goes on the tenth civilian flown out'] = r"""() => { const F = [], old = PROGRESS.medals;
  /* James, 23 Dec: "Create an extra medal so there is 20" */
  if (MEDALS.length !== 20) F.push(MEDALS.length + ' medals'); if (new Set(MEDALS.map(m => m.id)).size !== MEDALS.length) F.push('two medals share an id');
  if (new Set(MEDALS.map(m => m.rib.join())).size !== MEDALS.length) F.push('two medals share a ribbon');
  try { loadLevel(5, 11); newGame(); SCREEN = 'play'; PROGRESS.medals = {}; const has10 = n => { G.civSaved = n; awardMedals('live'); return !!PROGRESS.medals.shepherd; };
    if (has10(0)) F.push('awarded for nobody'); if (has10(9)) F.push('awarded at 9'); if (!has10(10)) F.push('not awarded at 10');
  } finally { PROGRESS.medals = old; newGame(); }
  return F; }"""

# James, 23 Dec: "the game is sometimes hanging when you come in and select a mission". The map maker asked every pixel about every
# field (tens of millions of sines and cosines), and every aircraft and ship was made again when the season changed.
CHECKS['a mission opens without needless work'] = r"""() => { const F = [], cos = Math.cos; let n = 0;
  loadLevel(3, 5); const a10 = SPR.a10, dd = SPR.dd, art = SPR.art.a10, hip = SPR.hip.hull, t72 = SPR.t72.hull;
  Math.cos = v => { n++; return cos(v); }; try { loadLevel(3, 6); } finally { Math.cos = cos; }
  if (n > 5e6) F.push('making one map took ' + (n / 1e6).toFixed(1) + ' million cosines');
  loadLevel(10, 5); if (!WINTER) F.push('mission 11 is not winter');
  if (SPR.a10 !== a10 || SPR.dd !== dd || SPR.art.a10 !== art || SPR.hip.hull !== hip) F.push('aircraft or ships made again for the snow');
  if (SPR.t72.hull === t72) F.push('the T-72 did not get its winter paint');
  CANVAS_GUARD.last = -1e9; CANVAS_GUARD.rebuild('unit test'); if (SPR.a10 === a10 || SPR.art.a10 === art) F.push('lost pictures of aircraft not made again');
  loadLevel(3, 5); return F; }"""

CHECKS['fields cover the right ground'] = r"""() => { const F = [], rng = mulberry(12);
  for (let q = 0; q < 40; q++) { const f = { x: rng() * (WW + 20) - 10, y: rng() * (WH + 20) - 10, w: 70 + rng() * 170, h: 50 + rng() * 120, a: (rng() - .5) * 1.1 }, fid = new Int16Array(PW * PH).fill(-1); paintField(fid, f, 3);
    const ca = Math.cos(f.a), sa = Math.sin(f.a); let bad = 0;
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { const dx = x * 2 + 1 - f.x, dy = y * 2 + 1 - f.y, inside = Math.abs(dx * ca + dy * sa) < f.w / 2 && Math.abs(-dx * sa + dy * ca) < f.h / 2; if (inside !== (fid[y * PW + x] === 3)) bad++; }
    if (bad) F.push('field ' + q + ': ' + bad + ' pixels wrong'); }
  return F; }"""

CHECKS['field manual and NEW THREAT text stays inside its box'] = r"""() => { const F = [], T0 = T, P0 = panel; let B = null, L = [];
  /* James, 23 Dec: "there's a big overhang": long titles were wrapped by the width of the narrow font and drawn in the wide one */
  loadLevel(23, 5); newGame(); SCREEN = 'play'; HINTS_OFF = false; UI.infoB = UI.menuB = null;
  try {
    panel = (x, y, w, h, a) => { B = [x, y, x + w, y + h]; }; T = (s, x, y, size, col, al = 'left', font = FU) => { ctx.font = `${size}px ${font}`; const w = ctx.measureText(String(s)).width; L.push([s, al === 'right' ? x - w : x, al === 'right' ? x : x + w, y - size / 2, y + size / 2]); return w; };
    const look = (what, f) => { B = null; L = []; f(); if (!B) return F.push(what + ': not drawn'); for (const [s, x0, x1, y0, y1] of L) if (x0 < B[0] + 4 || x1 > B[2] - 4 || y0 < B[1] || y1 > B[3]) F.push(what + ': "' + s + '" sticks out by ' + Math.round(Math.max(B[0] + 4 - x0, x1 - B[2] + 4, B[1] - y0, y1 - B[3]))); if (B[3] > LH - 8) F.push(what + ': runs off the bottom'); };
    G.cards = []; for (const k in HINT_TXT) look('manual ' + k, () => { G.hintSeen = {}; G.hintQ = []; HINTS.add(k); G.hintQ[0].held = true; G.hintQ[0].t = 1; HINTS.draw(); });
    G.hintQ = []; for (const k in THREAT) if (EDEF[k]) look('threat ' + k, () => { G.cards = [{ type: k, t: 9, age: 0 }]; drawCards(); });
  } finally { T = T0; panel = P0; newGame(); }
  return F; }"""

CHECKS['the stealth fighter note waits until the fighter has been seen'] = r"""() => { const F = [], has = () => !!(G.hintSeen && G.hintSeen.ramx);
  /* James, 23 Dec: "That box should only appear after the fighter appears"; it came up as mission 24 opened */
  loadLevel(23, 5); newGame(); SCREEN = 'play'; HINTS_OFF = false; G.enemies = []; G.spawnQ = [];
  HINTS.missionStart(); if (has()) F.push('shown as the mission opens'); build(0, 'aa'); const t = G.towers[0]; camCentre(t.x, t.y);
  launchRamx(t); const a = G.air.find(q => q.k === 'ramx'); if (has()) F.push('shown while it is still off the map');
  let seen = false; for (let i = 0; i < 900 && G.air.includes(a); i++) { const before = has(); G.enemies = []; update(1 / 30); if (has() && !before) { seen = true; if (!a.shots && (a.x > WW || sX(a.x) < 0 || sX(a.x) > LW || sY(a.y) < 0 || sY(a.y) > LH)) F.push('shown before it was on the screen'); } }
  if (!seen) F.push('never shown'); newGame(); return F; }"""

CHECKS['the battle log names the aircraft that really came'] = r"""() => { const F = [], cast0_ = cast0, rnd = Math.random;
  /* James, 23 Dec: "sometimes it's saying f111 when I think it's f19": every level of a button had the first level's name */
  loadLevel(LAST, 5); newGame(); SCREEN = 'play'; G.wx = 'clear'; G.supply = 1e6; const want = { a10: ['A-10', 'A-10 pair', 'B-52'], f111: ['F-111', 'F-19', 'B-1B'], mines: ['mines', 'mines', 'Green Light team'], para: ['paratroopers', 'paratroopers', 'AC-130 Spectre'], sat: ['SR-71', 'KH-11 satellite', 'KH-11 satellite'], apache: ['Cobra team', 'Cobra team', 'Cobra team'] };
  try { cast0 = () => true; for (const id in want) for (let l = 1; l <= 3; l++) { G.ev = []; G.wave = 1; G.abilLv[id] = l; cast(id, 500, 400); G.abilLv[id] = 1; const s = evWave(1).find(x => /^Called in/.test(x)); if (s !== 'Called in: ' + want[id][l - 1]) F.push(id + ' ' + l + ': ' + s); } } finally { cast0 = cast0_; }
  G.ev = []; G.abilLv.f111 = 1; G.abil.f111 = 0; try { Math.random = () => .1; cast('f111', 500, 400); } finally { Math.random = rnd; } if (!evWave(1).some(x => /RAF Tornado/.test(x))) F.push('a Tornado is called ' + evWave(1).join());
  { const q = spawnEnemy('t72', 0, 300); q.hp = Math.min(q.hp, 500); }   /* the check is about the name, not whether one bomb is enough */ G.ev = []; G.abilLv.f111 = 2; G.abil.f111 = 0; if (!cast('f111', 0, 0)) F.push('the F-19 did not fly'); else { if (!evWave(1).some(x => /F-19/.test(x))) F.push('the F-19 is called ' + evWave(1).join()); G.killsW = {}; for (let k = 0; k < 300 && !Object.keys(G.killsW).length; k++) update(1 / 30); if (!G.killsW['F-19 Ghostrider']) F.push('F-19 kills went to ' + Object.keys(G.killsW).join()); }
  newGame(); return F; }"""

CHECKS['damage is counted by weapon, position and enemy'] = r"""() => { const F = [];
  /* James, 23 Dec: "a toggle to switch between total kills and total damage" */
  loadLevel(9, 5); newGame(); G.supply = 1e4; const t = build(0, 'th'), e = spawnEnemy('t72', 0, 300), hp = e.hp; t.dzB = null; t.rank = 0;
  LASTBY = t; hurt(e, 10, 'AT', 'th'); const d1 = hp - e.hp; if (!(d1 > 0) || Math.abs((t.dealt || 0) - d1) > 1e-6 || Math.abs(G.dmgAll - d1) > 1e-6) F.push('first hit took ' + d1 + ', counted ' + t.dealt + ' and ' + G.dmgAll);
  hurt(e, 1e6, 'AT', 'th'); LASTBY = null; if (Math.abs(G.dmgAll - hp) > 1e-6 || Math.abs(t.dealt - hp) > 1e-6) F.push('killing it counted ' + G.dmgAll + ', it had ' + hp); if (Math.abs((G.dmgBy.t72 || 0) - hp) > 1e-6) F.push('T-72 damage ' + G.dmgBy.t72);
  const p = { k: 'su25', x: 500, y: 300, hp: 100, max: 100, isPlane: true, enemy: true, ang: 0 }; LASTBY = { strike: { k: 'f15' } }; hurtPlane(p, 40); LASTBY = null; if (G.dmgW['Fighter cover'] !== 40) F.push('Eagle damage ' + JSON.stringify(G.dmgW));
  const cs = PROGRESS.cs, sv = saveProgress; try { saveProgress = () => {}; PROGRESS.cs = { played: 1, won: 1, lost: 0, kills: 5, killsBy: {}, killsW: {}, built: {}, abil: {}, combos: 0, comboKills: 0, best: null, livesLost: 0, secs: 0, nukes: 0, fav: [], missions: {} }; statRecord('win'); const C = PROGRESS.cs; if (C.dmg !== Math.round(hp + 40) || C.dmgN !== 1 || C.favD.length !== 1) F.push('an older save took ' + C.dmg + ', ' + C.dmgN + ', ' + C.favD.length); } finally { PROGRESS.cs = cs; saveProgress = sv; }
  newGame(); return F; }"""

CHECKS['a call-in that cannot go says why beside the buttons, not behind them'] = r"""() => { const F = [];
  /* James, 23 Dec: "When trying to select stealth fighter red text appears behind that I couldn't read" */
  loadLevel(LAST, 5); newGame(); SCREEN = 'play'; HINTS_OFF = true; G.hintQ = []; G.wx = 'clear'; G.enemies = []; UI.touch = false; UI.mx = -1; UI.radioLog = false; for (let i = 0; i < 4; i++) RADIO.say('cmd', 'Message ' + i + ' that is long enough to need the whole width of the radio panel.', { pri: 2 }); for (let i = 0; i < 60; i++) update(1 / 30); G.enemies = []; for (let i = 0; i < 3; i++) draw();
  const h = UI.prev.find(q => q.id === 'ab_f111'); if (!h) return ['no F-111 button']; const T0 = T; let at = null;
  for (const why of ['no targets', 'not ready', 'no targets, pointing at it']) { G.floaters = []; G.callNote = null; G.abilLv.f111 = 2; G.abil.f111 = why === 'not ready' ? 30 : 0; UI.mx = h.cx; UI.my = h.cy; toggleAim('f111'); if (G.floaters.length) F.push(why + ': still a message on the map behind the buttons');
    at = null; try { T = (s, x, y, size, c, al, font) => { if (/F-19/.test(s) && size === 18) { ctx.font = `${size}px ${font || FU}`; const w = ctx.measureText(s).width / 2; at = [x - w, y - 9, x + w, y + 9]; } return T0(s, x, y, size, c, al, font); }; if (!/pointing/.test(why)) UI.mx = -1; for (let i = 0; i < 3; i++) { if (UI.mx >= 0) refreshHover(); at = null; draw(); } } finally { T = T0; }
    if (!at) F.push(why + ': no message'); else for (const q of UI.prev) if (/^ab_/.test(q.id || '') && at[0] < q.cx + q.r && at[2] > q.cx - q.r && at[1] < q.cy + q.r && at[3] > q.cy - q.r) { F.push(why + ': the message is on top of ' + q.id); break; } }
  newGame(); return F; }"""


# 23 Dec (James: "the game sometimes speeds up midway"): a frame counted for at most 50 ms, so under 20 fps the battle ran in
# slow motion and jumped back to full speed when the frame rate recovered.
CHECKS['the battle keeps to the clock when frames are slow'] = r"""() => { const F = [], d0 = draw, u0 = update, l0 = lastT, q0 = QUAL.lv, r0 = window.requestAnimationFrame; let big = 0;
  loadLevel(3, 11);
  const run = (ms, speed, secs) => { newGame(); SCREEN = 'play'; G.speed = speed; const T0 = G.t, n = Math.round(secs * 1000 / ms); let t = lastT; for (let i = 0; i < n; i++) { t += ms; frame(t); } return (G.t - T0) / (n * ms / 1000); };
  window.requestAnimationFrame = () => 0;   /* each frame() called here would start another endless loop, about 1,000 in all, and slow every later check */
  draw = () => {}; update = dt => { big = Math.max(big, dt); u0(dt); };
  try {
    for (const ms of [8, 16.7, 33, 50, 70, 100, 200]) for (const sp of [1, 2]) { const r = run(ms, sp, 2); if (Math.abs(r - sp) > .01) F.push(Math.round(1000 / ms) + ' fps at x' + sp + ': runs at x' + r.toFixed(2)); }
    if (big > .0501) F.push('a step of ' + big.toFixed(3) + ' s');
    const r = run(5000, 1, 5) * 5; if (r > .26) F.push('a 5 s freeze skips the battle on by ' + r.toFixed(2) + ' s');
    newGame(); SCREEN = 'play'; G.paused = true; const T = G.t; frame(lastT + 200); if (G.t !== T) F.push('runs while paused');
  } finally { window.requestAnimationFrame = r0; draw = d0; update = u0; lastT = l0; QUAL.set(q0, 'unit test'); G.paused = false; }
  return F; }"""


# 23 Dec (review of build 174): five faults a player could meet. The offline copy has its own test, test/pwaerror.py.
CHECKS['a key held down is one press'] = r"""() => { const F = [];
  const key = (k, repeat) => window.dispatchEvent(new KeyboardEvent('keydown', { key: k, repeat: !!repeat, cancelable: true })), up = k => window.dispatchEvent(new KeyboardEvent('keyup', { key: k }));
  loadLevel(3, 11); newGame(); SCREEN = 'play'; const g = G;
  key('r'); key('r', true); if (G !== g) F.push('holding R restarted the mission'); up('r');
  G.speed = 1; key('f'); key('f', true); if (G.speed !== 2) F.push('holding F: speed ' + G.speed); up('f'); G.speed = 1;
  G.paused = false; key(' '); key(' ', true); if (!G.paused) F.push('holding Space undid the pause'); up(' '); G.paused = false;
  key('d'); key('d', true); if (!KEYS.d) F.push('holding D no longer moves the map'); up('d');
  RST = 0; key('r'); key('r'); if (G === g) F.push('R twice no longer restarts'); up('r'); RST = 0; newGame(); return F; }"""

CHECKS['every enemy that can be killed is in the reports'] = r"""() => { const F = [];
  for (const k of [...Object.keys(EDEF), ...Object.keys(PLANE_NAME)]) if (k !== 'svd' && !KILL_ORDER.includes(k)) F.push(k + ' is not listed');
  for (const k of KILL_ORDER) if (!(PLANE_NAME[k] ? UI.icon[k] : UI.icon.enemy[k])) F.push(k + ' has no icon');
  loadLevel(LAST, 5); newGame(); G.wave = 3; for (let i = 0; i < SNIP.svdEvery; i++) spawnEnemy('inf', 0); const s = G.enemies.find(e => e.svd);
  if (!s) F.push('no sniper to check'); else if (!KILL_ORDER.includes(s.type)) F.push('a sniper counts as ' + s.type);
  newGame(); return F; }"""

CHECKS['a tap between the speed button and WAVE does not send the wave'] = r"""() => { const F = [], t0 = UI.touch;
  loadLevel(3, 11); newGame(); SCREEN = 'play'; HINTS_OFF = true; G.hintQ = [];
  try { UI.touch = true; draw(); UI.prev = UI.hits.length ? UI.hits : UI.prev;
    const w = UI.prev.find(h => h.id === 'waveBtn'), sp = UI.prev.find(h => h.id === 'speed'); if (!w || !sp) return ['buttons not drawn'];
    for (let y = sp.y + sp.h + 1; y < w.y; y++) { const h = hitAt(sp.x + sp.w / 2, y); if (h && h.id === 'waveBtn') { F.push('a tap ' + (w.y - y) + ' px above WAVE sends it'); break; } }
    const on = hitAt(w.x + w.w / 2, w.y + 3), under = hitAt(w.x + w.w / 2, w.y + w.h + 4); if (!on || on.id !== 'waveBtn') F.push('a tap on WAVE misses it'); if (!under || under.id !== 'waveBtn') F.push('a tap just below WAVE no longer counts');
  } finally { UI.touch = t0; } newGame(); return F; }"""

CHECKS['the newspaper agrees with the lives lost'] = r"""() => { const F = [];
  loadLevel(8, 5); newGame(); G.wave = WAVES.length; G.kills = 100; G.killsBy = { t72: 1 };
  const all = lives => { G.lives = lives; const S = new Set(); for (let i = 0; i < 25; i++) { makePaper('win'); S.add(G.paper.sub + ' | ' + G.paper.body[0]); } return [...S].join(' '); };
  const one = all(19), two = all(18), none = all(20);
  if (/Not one broke/.test(one)) F.push('"Not one broke through" after a life was lost'); if (/breakthroughs/.test(one) || !/1 life lost/.test(one)) F.push('one life lost reads wrongly'); if (!/2 lives lost/.test(two)) F.push('two lives lost reads wrongly');
  if (!/Not one broke/.test(none) || !/not one vehicle got through/.test(none)) F.push('a perfect win no longer says so');
  newGame(); return F; }"""


# 23 Dec, second pass of the review: more faults a player could meet.
CHECKS['the briefing shows the map you will fight on'] = r"""() => { const F = [];
  const sum = () => { const c = UI.briefMap.cv, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = 0; for (let i = 0; i < d.length; i += 4) s = (s * 31 + d[i] + d[i + 1] * 3) % 1e9; return s; };
  loadLevel(6, 1); titleInit('brief'); draw(); loadLevel(6, 2); titleInit('brief'); draw(); const shown = sum(); UI.briefMap = null; draw();
  if (shown !== sum()) F.push('picking the mission again shows the last map'); newGame(); return F; }"""

CHECKS['choosing a difficulty does not rebuild the map'] = r"""() => { const F = [], d0 = PROGRESS.diff;
  loadLevel(3, 11); titleInit('select'); UI.sp = null; UI.medals = false; draw(); const s = MAPSEED, T0 = TERRAIN, h = (UI.hits.length ? UI.hits : UI.prev).find(h => h.id === 'df_veteran'); if (!h) return ['button not drawn'];
  h.fn(); if (PROGRESS.diff !== 'veteran') F.push('difficulty not set'); if (MAPSEED !== s) F.push('the map was made again');
  selectLevel(3); const v = DIFF.hpLevel; PROGRESS.diff = 'regular'; selectLevel(3); if (!(v > DIFF.hpLevel)) F.push('the mission does not use the difficulty chosen'); PROGRESS.diff = d0; saveProgress(PROGRESS); newGame(); return F; }"""

CHECKS['no win with no lives left'] = r"""() => { const F = [];
  loadLevel(3, 11); newGame(); G.wave = WAVES.length; G.spawning = false; G.spawns = []; G.lives = 3; update(1 / 30); if (G.result !== 'win') return ['the mission did not end'];
  G.lives = 0; for (let i = 0; i < 90 && SCREEN === 'play'; i++) update(1 / 30); if (SCREEN !== 'lose') F.push('ended as ' + SCREEN + ' with 0 lives'); newGame(); return F; }"""

CHECKS['medals: Foxbats, Long Watch and Not One Landed'] = r"""() => { const F = [], M = id => MEDALS.find(m => m.id === id), keep = PROGRESS.medals;
  newGame(); G.killsBy = { mig25: 5 }; if (!M('skies').test('win')) F.push('MiG-25s do not count for Clear Skies');
  G.endless = true; G.wave = 20; G.spawning = true; if (M('endless').test('live')) F.push('Long Watch is given as wave 20 starts'); G.spawning = false; G.enemies = []; if (!M('endless').test('live')) F.push('Long Watch is not given once wave 20 is beaten'); G.wave = 21; G.spawning = true; if (!M('endless').test('live')) F.push('Long Watch is not given at wave 21');
  newGame(); PROGRESS.medals = {}; checkStick({ a: { tx: 300, ty: 300, down: true }, n: 4, air: 4 }); if (!(G.liveMedals || []).some(m => m.id === 'canopy')) F.push('Not One Landed is left out of the mission\'s medals'); PROGRESS.medals = keep; newGame(); return F; }"""

CHECKS['endless never gives mission stars'] = r"""() => { const F = [], st = PROGRESS.stars.slice(), en = PROGRESS.endless;
  startEndless(5); PROGRESS.stars[9] = 0; G.wave = WAVES.length; endGame('win'); if (PROGRESS.stars[9]) F.push('mission 10 got ' + PROGRESS.stars[9] + ' stars');
  if (G.paper) G.paper.closed = true; draw(); if ((UI.hits.length ? UI.hits : UI.prev).length === 0) F.push('end screen not drawn');
  PROGRESS.stars = st; PROGRESS.endless = en; saveProgress(PROGRESS); loadLevel(3, 11); newGame(); return F; }"""

CHECKS['a Huey does not land men at a position that has gone'] = r"""() => { const F = [];
  loadLevel(3, 11); newGame(); G.supply = 9999; build(0, 'trench'); const t = G.towers[0]; if (!t) return ['no trench'];
  const a = { mission: 'troops', tgt: t, hx: t.x, hy: t.y, x: t.x, y: t.y, z: 16, call: 'EAGLE 5', col: '#fff', trip: 1, aboard: [] }, n = t.soldiers.length;
  hueyHover(a); if (t.soldiers.length <= n) F.push('no men landed at a live trench'); sell(t); const m = t.soldiers.length; hueyHover(a); if (t.soldiers.length !== m || G.floaters.filter(f => /REINFORCE|BRITISH/.test(f.txt || f.text || f.s || '')).length > 1) F.push('men landed at a sold trench'); newGame(); return F; }"""

CHECKS['nuclear markers say what they cost'] = r"""() => { const F = [], A = ABIL_LV.f111.st.findIndex(s => s.nuke) + 1, o = LAB.aim, seen = []; LAB.aim = (s, ...r) => { seen.push(s); return o.call(LAB, s, ...r); };
  loadLevel(LAST, 5); newGame(); SCREEN = 'play'; UI.mx = 640; UI.my = 300; UI.touch = false;
  try { G.abilLv.f111 = A; G.aim = 'f111'; G.lives = 9; draw(); if (!seen.some(s => /costs 5 lives/.test(s))) F.push('the B-1B marker does not give the lives'); seen.length = 0; G.lives = 5; draw(); if (!seen.some(s => /LOSES THE MISSION/.test(s))) F.push('no warning at 5 lives'); } finally { LAB.aim = o; UI.mx = -1; UI.my = -1; } newGame(); return F; }"""

CHECKS['a save that fails is reported'] = r"""() => { const F = [], P = Storage.prototype, o = P.setItem; try { P.setItem = () => { throw new Error('full'); }; saveProgress(PROGRESS); if (typeof SAVE_BAD === 'undefined' || !SAVE_BAD) F.push('nothing notices'); } finally { P.setItem = o; } saveProgress(PROGRESS); if (typeof SAVE_BAD !== 'undefined' && SAVE_BAD) F.push('the warning stays after a good save'); return F; }"""

CHECKS['destroyed positions keep their place in the campaign record'] = r"""() => { const F = [], keep = PROGRESS.cs; PROGRESS.cs = undefined; loadLevel(3, 11); newGame(); G.supply = 9999; build(0, 'arty'); const t = G.towers[0]; t.kills = 40; t.dealt = 900; destroyTower(t); statRecord('win');
  if (!PROGRESS.cs.fav.some(f => f.kills === 40)) F.push('its 40 kills are missing'); PROGRESS.cs = keep; saveProgress(PROGRESS); newGame(); return F; }"""

CHECKS['two open tabs keep each other\'s progress'] = r"""() => { const F = [], keep = JSON.stringify(PROGRESS), old = localStorage.getItem(SAVE_KEY);
  saveProgress(PROGRESS); PROGRESS.stars[0] = 1; PROGRESS.stars[1] = 3; const o = JSON.parse(keep); o.stars[0] = 3; o.stars[1] = 0; o.medals = { iron: { m: 1 } }; o.roster = { arty7: { kills: 90, cmdr: 'Sgt. Miller', missions: 1 } }; o.endless = [{ score: 987654, waves: 9, kills: 9, date: 'x', diff: 'regular' }];
  localStorage.setItem(SAVE_KEY, JSON.stringify(o)); saveProgress(PROGRESS); const s = JSON.parse(localStorage.getItem(SAVE_KEY));
  if (s.stars[0] !== 3) F.push('the other tab\'s stars are lost'); if (s.stars[1] !== 3) F.push('this tab\'s stars are lost'); if (!s.medals || !s.medals.iron) F.push('medal lost'); if (!s.roster.arty7) F.push('crew lost'); if (!(s.endless || []).some(e => e.score === 987654)) F.push('high score lost');
  o.stars[2] = 2; const t = JSON.stringify(o); localStorage.setItem(SAVE_KEY, t); window.dispatchEvent(new StorageEvent('storage', { key: SAVE_KEY, newValue: t })); if (PROGRESS.stars[2] !== 2) F.push('a win in the other tab does not open the next mission here');
  localStorage.removeItem(SAVE_KEY); for (const k in PROGRESS) delete PROGRESS[k]; Object.assign(PROGRESS, JSON.parse(keep)); saveProgress(PROGRESS); return F; }"""

CHECKS['a damaged save loses only its damaged parts'] = r"""() => { const F = [], keep = PROGRESS, text = localStorage.getItem(SAVE_KEY), T0 = (n, f) => { try { f(); } catch (e) { F.push(n + ': ' + String(e).slice(0, 80)); } }, good = { stars: Array(30).fill(3), all: false, diff: 'regular', v25: true, v30: true };
  const bad = { cs: [{ played: 3 }, 'x', { fav: [null], killsBy: { inf: 2 }, killsW: null, built: { zzz: 1 } }], roster: [{ trench1: null, arty2: { kills: 40, cmdr: 'Sgt. Miller', missions: 1 } }, { zzz1: { kills: 5 }, trench: { kills: 9 } }], endless: [{}, 'a', [null, { score: 5, waves: 1, kills: 1, date: 'x', diff: 'regular' }]], medals: ['x', { iron: null }] };
  try { for (const k in bad) for (const v of bad[k]) { localStorage.setItem(SAVE_KEY, JSON.stringify(Object.assign({}, good, { [k]: v }))); PROGRESS = loadProgress(); if (PROGRESS.stars[5] !== 3) F.push(k + ': good stars lost'); PROGRESS.roster = PROGRESS.roster || {};
    if (k === 'roster' && v.arty2 && !PROGRESS.roster.arty2) F.push('good crew lost'); if (k === 'endless' && v.length === 2 && PROGRESS.endless.length !== 1) F.push('good score lost');
    PROGRESS.stars[3] = 0; loadLevel(3, 11); newGame(); G.wave = WAVES.length; T0(k + ' win', () => endGame('win')); if (JSON.parse(localStorage.getItem(SAVE_KEY)).stars[3] !== 3) F.push(k + ': win not saved');
    const c = ctx.getTransform(); T0(k + ' report', () => drawCampaignReport()); T0(k + ' roster', () => drawRoster(10, 10)); T0(k + ' scores', () => drawEndlessScores(10, 10)); ctx.setTransform(c); } }
  finally { PROGRESS = keep; localStorage.removeItem(SAVE_KEY); saveProgress(PROGRESS); loadLevel(3, 11); newGame(); } return F; }"""

CHECKS['a damaged volume setting falls back to the default'] = r"""() => { const F = [], v = readVol('{"music":"x","fx":null,"radio":50,"animal":0.3}'); if (v.music !== .8 || v.fx !== 1) F.push('bad values kept: ' + JSON.stringify(v)); if (v.radio !== 1) F.push('radio at ' + v.radio); if (v.animal !== .3) F.push('good value lost'); for (const t of [null, '', 'null', '[]', '{']) if (readVol(t).fx !== 1) F.push('no default for ' + t); return F; }"""

CHECKS['call-in descriptions match what the call-ins do'] = r"""() => { const F = [], d = (id, l) => (ABIL_LV[id].descs || [])[l] || ABIL[id].desc, wxs = [['fog', /fog/], ['storm', /storms/], ['blizzard', /blizzard/], ['night', /night/]];
  for (const [w, re] of wxs) { for (const l of [0, 1]) if (!WX[w].a10 && !re.test(d('a10', l))) F.push('A-10 level ' + (l + 1) + ' leaves out ' + w); if (!WX[w].para) { if (!re.test(d('para', 0))) F.push('Paratroopers leave out ' + w); if (!re.test(d('mines', 2))) F.push('Green Light leaves out ' + w); } }
  if (/third mine/.test(ABIL.mines.desc) && !ABIL_LV.mines.st.some(s => s.n === 3 && !s.sadm)) F.push('a third mine is promised'); if (/destroy a tank outright/.test(ABIL.mines.desc)) F.push('a mine does not destroy every tank outright');
  loadLevel(3, 11); newGame(); G.wx = 'night'; const q = pathAt(PATHS[0], 300); cast('a10', q.x, q.y); if (G.radio.some(m => /[Cc]eiling/.test(m.text))) F.push('the pilot blames cloud at night'); newGame(); return F; }"""

CHECKS['counts read properly when there are few enemies'] = r"""() => { const F = []; loadLevel(0, 11); newGame(); G.wave = 2; G.kills = 5; G.killsBy = { inf: 5 }; endGame('win'); const s = JSON.stringify(G.paper); if (/\b0 of them/.test(s)) F.push('the paper counts 0 tanks'); if (!/5 enemy destroyed/.test(s)) F.push('no kill count in the paper');
  loadLevel(12, 11); for (const [n, ty, re] of [[1, 'inf', /I count 1 enemy unit in the gap\./], [2, 'inf', /I count 2 enemy units in the gap\./], [1, 't72', /1 enemy unit in the gap, a tank\./]]) { newGame(); for (let i = 0; i < n; i++) spawnEnemy(ty, 0, 200); const said = [], o = RADIO.say; RADIO.say = (f, t, ...r) => { said.push(t); }; try { cast('sat', 0, 0); for (let i = 0; i < 60; i++) update(1 / 30); } finally { RADIO.say = o; } const t = said.find(x => /I count/.test(x)); if (!t || !re.test(t)) F.push('radio: ' + t); }
  newGame(); return F; }"""

CHECKS['a gun does its listed damage at any frame rate'] = r"""() => { const F = [];
  for (const [ty, br, lv, want] of [['aa', null, 3, 50], ['trench', 'B', 5, 100], ['th', 'B', 4, 71]]) { const got = [];
    for (const fps of [120, 60, 30, 20]) { loadLevel(3, 11); newGame(); G.supply = 99999; build(0, ty); const t = G.towers[0]; t.level = lv; t.branch = br; refreshTower(t); t.soldiers = []; t.rank = 0; t.ang = 0; const e = spawnEnemy('t72', 0, 200); G.enemies = [e]; e.arm = 0; e.x = t.x + 60; e.y = t.y; e.vis = true;
      e.hp = e.max = 1e7; let n = 0; const o = hurt; hurt = (q, a) => { n += a; }; try { for (let i = 0; i < 20 * fps; i++) { G.t += 1 / fps; updTower2(t, 1 / fps); } } finally { hurt = o; } got.push(n / 20); }
    if (got.some(g => Math.abs(g / want - 1) > .05)) F.push(ty + (br || '') + ' does ' + got.map(g => Math.round(g)).join(', ') + ' a second at 120, 60, 30 and 20 fps, listed ' + want); } newGame(); return F; }"""

CHECKS['Shoestring cannot be earned by selling at the end'] = r"""() => { const F = [], M = MEDALS.find(m => m.id === 'shoestring'); loadLevel(12, 11); newGame(); G.supply = 99999; for (let i = 0; i < 7; i++) build(i, 'aa'); if (!M.test('win')) F.push('7 positions do not earn it');
  for (let i = 7; i < 9; i++) build(i, 'aa'); if (G.towers.length !== 9) return ['could not build 9']; while (G.towers.length > 5) sell(G.towers[0]); if (M.test('win')) F.push('sold from 9 to 5 and still earned'); newGame(); return F; }"""

CHECKS['a mission is not won while paratroopers are on their way'] = r"""() => { const F = []; for (const awacs of [0, 60]) { loadLevel(12, 11); newGame(); G.lives = 20; G.wave = WAVES.length; G.spawning = false; G.enemies = []; G.awacsT = awacs; sovietDrop(4, 0); let jumped = 0;
  for (let i = 0; i < 30 * 40 && SCREEN === 'play' && !jumped; i++) { update(1 / 30); if (G.enemies.some(e => e.type === 'vdv')) jumped = 1; if (G.endT !== null) { F.push('won before they jumped, AWACS ' + awacs); break; } } if (!jumped && !F.length) F.push('nobody jumped');
  G.air = []; G.enemies = []; for (let i = 0; i < 30 * 12 && SCREEN === 'play'; i++) { G.enemies = []; update(1 / 30); } if (SCREEN !== 'win') F.push('the win never comes'); if (G.paper) G.paper.closed = true; } newGame(); return F; }"""

CHECKS['the Colt does not roll through a position'] = r"""() => { const F = []; loadLevel(25, 11); newGame(); G.supply = 99999; let n = 0, hit = 0; const t = { id: 1, type: 'arty', level: 1, x: 0, y: 0 };
  for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, x = WW / 2, y = WH / 2; t.x = x + Math.cos(a) * 58; t.y = y + Math.sin(a) * 58; G.towers = [t]; const e = { x, y, ang: k * 1.7, cs: 50, z: 0, air: false, id: 1, alive: true, an2: { st: 'wait', wait: 0, riders: [] } }; let near = 1e9;
    for (let i = 0; i < 400 && !e.air; i++) { updAn2(e, 1 / 40); near = Math.min(near, dist(e.x, e.y, t.x, t.y)); } n++; if (!e.air) F.push('never took off'); if (near < 32) hit++; }
  if (hit) F.push(hit + ' of ' + n + ' take-offs ran through a position'); G.towers = []; newGame(); return F; }"""

CHECKS['a click on a newspaper that has just gone does nothing'] = r"""() => { const F = []; loadLevel(3, 11); newGame(); G.wave = 2; endGame('win'); for (let i = 0; i < 40; i++) update(1 / 30); draw(); const h = UI.hits.concat(UI.prev).find(q => q.id === 'paper'); if (!h) return ['no newspaper on screen'];
  newGame(); try { h.fn(); } catch (e) { F.push(String(e).slice(0, 80)); } newGame(); return F; }"""

CHECKS['the Colt does not land where a position can be built'] = r"""() => { const F = []; let n = 0, on = 0; for (const [lv, sd] of [[24, 31], [21, 29], [28, 35]]) { loadLevel(lv, sd); newGame(); G.supply = 1e6;
  for (let i = 0; i < 6; i++) build(i, 'th'); for (const T of G.towers) for (let k = 0; k < 40; k++) { const f = an2Field(T, { x: WW, y: rand(0, WH) }); if (!f) continue; n++; if (SLOTS.some(q => dist(q[0], q[1], f.x, f.y) < 36)) on++; } }
  if (!n) F.push('no fields found'); if (on > n * .01) F.push(on + ' of ' + n + ' landings are on a building site'); newGame(); return F; }"""

CHECKS['a button pressed while aiming a call-in is a button, not a target'] = r"""() => { const F = []; loadLevel(9, 11); newGame(); G.supply = 99999; const ids = ['pause', 'speed', 'waveBtn'];
  for (const id of ids) { for (const k in G.abil) G.abil[k] = 0; G.paused = false; G.speed = 1; draw(); const h = UI.hits.find(q => q.id === id); if (!h) { F.push('no ' + id); continue; } UI.prev = UI.hits; G.aim = 'f111'; const w = G.wave;
    onClick(h.x + h.w / 2, h.y + h.h / 2); if (G.abil.f111 > 0) F.push(id + ' fired the strike'); if (!(id === 'pause' ? G.paused : id === 'speed' ? G.speed === 2 : G.wave > w)) F.push(id + ' did nothing'); }
  G.paused = false; G.aim = 'f111'; for (const k in G.abil) G.abil[k] = 0; UI.prev = []; onClick(640, 400); if (!(G.abil.f111 > 0)) F.push('a click on the map no longer strikes'); newGame(); return F; }"""

CHECKS['the number for lives lost is on the screen'] = r"""() => { const F = []; for (const [li, z] of [[0, 1], [9, 2], [20, 1], [29, 1.5]]) { loadLevel(li, 11); newGame(); ZOOM = z; camCentre(WW * .8, WH * .8); G.floaters = []; breach(spawnEnemy('bmp', 0, 300) || G.enemies[0]);
    const f = G.floaters.find(q => /^-\d/.test(q.text)); if (!f) { F.push('no number'); continue; } const x = sX(f.x), y = sY(f.y); if (x < 0 || x > LW || y < 0 || y > LH) F.push('mission ' + (li + 1) + ' at ' + Math.round(x) + ', ' + Math.round(y)); } ZOOM = 1; newGame(); return F; }"""

CHECKS['the boss bar goes to the next boss'] = r"""() => { const F = []; for (const how of ['kill', 'breach']) for (const [a, b] of [['boss', 'bossCmd'], ['bossSpot', 'boss']]) { loadLevel(23, 11); newGame(); G.enemies = []; spawnEnemy(a, 0, 300); spawnEnemy(b, 0, 200); const [A, B] = ['0', '1'].map(i => G.enemies.filter(e => e.def.boss)[i]); G.boss = A;
    if (how === 'kill') { hurt(A, 1e9, 'AT', 'x'); if (A.alive) hurt(A, 1e9, 'AT', 'x'); } else breach(A); if (G.boss !== B) F.push(how + ' ' + a + ': no bar for ' + b);
    if (how === 'kill') { hurt(B, 1e9, 'AT', 'x'); if (B.alive) hurt(B, 1e9, 'AT', 'x'); } else breach(B); if (G.boss) F.push(how + ': a bar with no boss left'); } newGame(); return F; }"""

CHECKS['no new AWACS after one is shot down'] = r"""() => { const F = []; for (const down of [false, true]) { loadLevel(24, 11); newGame(); G.wave = 1; G.spawning = true; G.e3Cd = 0; G.tr1Cd = 1e9; updReconFlights(.03); const E = G.air.find(a => a.k === 'e3'); if (!E) return ['no AWACS came'];
    if (down) { e3Hit(E); e3Hit(E); } G.air = []; let again = false; for (let i = 0; i < 3000 && !again; i++) { G.t += .1; updReconFlights(.1); again = G.air.some(a => a.k === 'e3'); } if (again === down) F.push(down ? 'another came after it was shot down' : 'it never came back after an ordinary flight'); } newGame(); return F; }"""

CHECKS['our own atomic weapons spare nobody at ground zero'] = r"""() => { const F = []; for (const [n, f] of [['B-61', detonateNuke], ['SADM', detonateSADM]]) { loadLevel(20, 11); newGame(); G.lives = 20; const X = 700, Y = 400, j = spawnJeep(X, Y, 60), far = spawnJeep(X, Y + 1e4, 60), en = newEngineer(X, Y, null, 0); G.engs = [en];
    G.how = { x: X, y: Y, hp: 100, st: 'fire', shells: 0 }; const o = { kind: 'fo', x: X, y: Y, hp: 80, max: 80, alive: true, call: 'X', st: 'op', partisans: [], heat: 0, cd: 9 }; G.ops = [o]; const m = { x: X, y: Y, hp: 50, alive: true }; G.snipers = [{ men: [m], st: 'op', call: 'Y' }];
    f(X, Y); for (const [k, up] of [['jeep', j.alive], ['engineer', en.alive], ['howitzer', G.how && G.how.st !== 'dead'], ['specialist', o.alive], ['sniper', m.alive]]) if (up) F.push(n + ': the ' + k + ' lives'); if (!far.alive) F.push(n + ' reached a jeep far away'); G.how = null; G.ops = []; G.snipers = []; } newGame(); return F; }"""

CHECKS['a paused game does not shake or stay white'] = r"""() => { const F = []; loadLevel(9, 11); newGame(); const o = drawWorldBuf, sh = []; drawWorldBuf = (a, b, x, y) => { sh.push(Math.abs(x) + Math.abs(y)); return o(a, b, x, y); };
  const px = () => { draw(); const d = ctx.getImageData(cvs.width * .2 | 0, cvs.height * .3 | 0, 40, 40).data; let s = 0; for (const v of d) s += v; return s / d.length; };
  try { G.paused = true; G.shake = 0; G.flash = 0; const base = px(); sh.length = 0; G.shake = 14; G.flash = 1; let m = 0; for (let i = 0; i < 6; i++) m = px(); if (sh.some(v => v > 0)) F.push('shakes while paused'); if (Math.abs(m - base) > 12) F.push('white while paused: ' + base.toFixed(0) + ' to ' + m.toFixed(0));
    G.paused = false; sh.length = 0; for (let i = 0; i < 12; i++) draw(); if (!sh.some(v => v > 0)) F.push('no shake in play either'); } finally { drawWorldBuf = o; } newGame(); return F; }"""

CHECKS['a Green Beret who comes back does not raise a second band'] = r"""() => { const F = []; for (const li of [16, 20, 24, 28]) for (const lost of [0, 3]) { loadLevel(li, 11); newGame(); const o = { kind: 'gb', x: 500, y: 400, hp: 80, max: 80, alive: true, call: 'X', st: 'train', trainT: 0, partisans: [], site: null }; updGB(o, .03);
    const n = o.partisans.length, mx = pgOf(o).max; if (n < 3) F.push('only ' + n + ' at first'); for (let i = 0; i < lost; i++) o.partisans[i].alive = false; o.st = 'train'; o.trainT = 0; updGB(o, .03); const live = o.partisans.filter(p => p.alive).length; if (live > mx) F.push(o.pg + ' has ' + live + ', limit ' + mx); if (live < n - lost) F.push('lost some'); } newGame(); return F; }"""

CHECKS['aircraft cards say what the aircraft is doing'] = r"""() => { const F = []; loadLevel(24, 11); newGame(); for (const a of [{ k: 'sr71' }, { k: 'tr1' }, { k: 'e3' }, { k: 'flareship' }, { k: 'c141' }, { k: 'mh6', id: 'snipdrop' }, { k: 'huey', id: 'civevac' }, { k: 'huey', mission: 'eng' }, { k: 'uh60' }, { k: 'a10' }]) { const c = airCard(Object.assign({ x: 1, y: 1, ang: 0 }, a)); if (!c.lines.length || c.lines.some(l => !l)) F.push((a.id || a.k) + ' has a blank line'); } return F; }"""

CHECKS['every man on an An-12 jumps, 3 to 17 of them, more on later missions and harder settings'] = r"""() => { const F = [], was = PROGRESS.diff, mean = {}, seen = new Set(); try {
  for (const df of ['recruit', 'regular', 'veteran']) for (const li of [6, 17, 29]) { PROGRESS.diff = df; const L = []; loadLevel(li, 5); newGame(); for (let sd = 1; sd <= 60; sd++) { MAPSEED = sd; setSticks(WAVES); for (const w of WAVES) for (const g of w) if (g[1] === 'vdv') L.push(g[2]); }
    if (L.some(n => n < 3 || n > 17)) F.push(df + ' mission ' + (li + 1) + ': ' + Math.min(...L) + ' to ' + Math.max(...L)); if (new Set(L).size < 3) F.push('no variety on mission ' + (li + 1)); L.forEach(n => seen.add(n)); mean[df + li] = L.reduce((a, b) => a + b, 0) / L.length; }
  if (!(mean.regular6 < mean.regular17 && mean.regular17 < mean.regular29)) F.push('later missions do not bring more'); for (const li of [6, 17]) if (!(mean['recruit' + li] <= mean['regular' + li] && mean['regular' + li] <= mean['veteran' + li])) F.push('harder settings do not bring more, mission ' + (li + 1));
  if (!(mean.recruit29 < mean.regular29)) F.push('Recruit is no easier on the last mission'); if (!seen.has(3) || !seen.has(17)) F.push('never the full 3 to 17'); PROGRESS.diff = 'regular';
  loadLevel(20, 5); newGame(); const c1 = JSON.stringify(WAVES); newGame(); if (JSON.stringify(WAVES) !== c1) F.push('the same battle brings other drops the second time');
  for (const [n, kind] of [[3, 'vdv'], [10, 'vdv'], [17, 'vdv'], [2, 'bmd'], [3, 'bmd']]) for (const fps of [20, 60]) { G.air = []; G.enemies = []; sovietDrop(n, 0, true, kind); const a = G.air.find(q => q.k === 'an12'); a.hp = a.max = 1e9; let g = 0; for (let i = 0; i < fps * 20 && G.air.includes(a); i++) { update(1 / fps); g = a.dropped; } if (g !== n) F.push(g + ' of ' + n + ' ' + kind + ' jumped at ' + fps + ' fps'); }
  } finally { PROGRESS.diff = was; } newGame(); return F; }"""

CHECKS['what Six says is true of the battle'] = r"""() => { const F = []; for (let lv = 0; lv < LEVELS.length; lv++) { loadLevel(lv, 11); newGame(); WAVES.forEach((w, i) => { const s = waveWord(i + 1, w) || '', at = 'm' + (lv + 1) + ' wave ' + (i + 1) + ': ' + s, has = (...k) => w.some(g => k.includes(g[1]));
    if (/Frankfurt/.test(s) && lv > 14) F.push(at); if (/Heavy armour/.test(s) && !has('t72', 't64', 't80', 'boss')) F.push(at); if (/last push/.test(s) !== (i === WAVES.length - 1)) F.push(at); if (/command tank/.test(s) && !has('boss')) F.push(at); if (/REFORGER/.test(s) && (lv < 7 || lv > 9)) F.push(at); });
    const said = [], o = RADIO.say; RADIO.say = (w, t) => said.push(t); try { WAVES.forEach((w, i) => { for (let k = 0; k < 6; k++) waveRadio(i); }); } finally { RADIO.say = o; }
    const all = said.join(' '); if (/at the border/.test(all) && !LEVELS[lv].border) F.push('m' + (lv + 1) + ' has no border'); if (BASE_PATHS === 1 && /North road/.test(all)) F.push('m' + (lv + 1) + ' has one road'); if (/\b1 (dismounts|sappers|[\w-]+s:?)[,.]/.test(all.replace(/BMP-?|T-/g, 'T'))) F.push('m' + (lv + 1) + ' plural of one: ' + all.match(/\b1 [^,.]+/)[0]); }
  loadLevel(3, 11); newGame(); return F; }"""

CHECKS['a defeat in the north does not lose the Rhine'] = r"""() => { const F = []; for (let lv = 24; lv < 30; lv++) { loadLevel(lv, 11); for (let k = 0; k < 8; k++) { newGame(); G.wave = 2; makePaper('lose'); const s = G.paper.head + ' ' + G.paper.body.join(' '), side = G.paper.side.join(' '); if ((lv < 29) === /RHINE|on the Rhine/.test(s)) F.push('m' + (lv + 1) + ': ' + G.paper.head); if (/FULDA SECTOR/.test(side)) F.push('m' + (lv + 1) + ': ' + side.slice(0, 80)); } }
  loadLevel(12, 11); newGame(); G.killsBy = { bossSpot: 1 }; if (/senior commander/.test(newsEvents('win').join(' '))) F.push('a spotter vehicle is a senior commander'); if (/attack helicopters/.test(LEVELS[2].brief)) F.push('mission 3 promises helicopters'); loadLevel(3, 11); newGame(); return F; }"""

CHECKS['radio lines count and name things properly'] = r"""() => { const F = [], hear = fn => { const said = [], o = RADIO.say; RADIO.say = (w, t) => said.push(t); try { fn(); } finally { RADIO.say = o; } return said.join(' '); };
  if (nOf('t80', 1) !== '1 T-80' || nOf('t72', 2) !== '2 T-72s' || nOf('inf', 1) !== '1 rifleman') F.push('nOf ' + nOf('t80', 1) + ', ' + nOf('t72', 2) + ', ' + nOf('inf', 1));
  loadLevel(12, 11); newGame(); G.awacsT = 60; for (const k of ['su25', 'su22', 'mig23']) { const s = hear(() => awacsWarn(k, 600, 300, () => 0)); if (/two|pair|Floggers|heading (near|at|on)/.test(s)) F.push(s); }
  for (let n = 0; n < 3; n++) { G.wrecks = Array.from({ length: n }, () => ({ t: 1 })); for (let i = 0; i < 30; i++) { const s = hear(() => CHAT.waveClear()); if (/count (1|several) burning hulks/.test(s)) { F.push(s); break; } } }
  newGame(); const e = { type: 'eng', def: EDEF.eng, x: 600, y: 300, by: { type: 'trench', num: 1, id: 1, x: 0, y: 0 } }; for (let i = 0; i < 40; i++) { const s = hear(() => CHAT.kill(Object.assign({}, e, { by: e.by }))); if (/brewing up|burning/.test(s)) { F.push(s); break; } }
  newGame(); return F; }"""

CHECKS['enemy units, names and villages are right for the place and the year'] = r"""() => { const F = [], REG = { '27th': [68, 243, 244, 28], '39th': [117, 120, 172, 15], '57th': [170, 174, 241], '79th': [17, 65, 211, 66], '47th': [245, 197], '20th': [19, 20, 21, 1], '15th': [29, 239, 244] }, lv0 = LV, M = Math.random;
  const draws = {}; try { for (const lv of [0, 9, 15, 24, 29]) { LV = lv; for (const k of ['inf', 'bmp', 't72', 't80', 'shilka', 'boss', 'r145', 'hind', 'sa8']) for (let i = 0; i < 40; i++) { let n = 0; Math.random = () => { n++; return M(); }; const u = sovUnit(k); Math.random = M; if ((draws[k] = draws[k] || n) !== n) F.push(k + ' draws ' + n + ' then ' + draws[k]);
    const r = /(\d+)\w\w Guards (Tank|Motor Rifle) Regiment, .*?(\d+\w\w) Guards/.exec(u.unit); if (r && !(REG[r[3]] || []).includes(+r[1])) F.push(u.unit); if (/undefined|NaN|\b0th/.test(u.unit)) F.push(u.unit); if (k === 't72' && !/Czechoslovakia/.test(u.unit)) F.push('T-72 from ' + u.unit); if (lv === 24 && /\b(27th|39th|57th|79th|8th) Guards/.test(u.unit)) F.push('at Lubeck: ' + u.unit);
    if (/Yazov|Rokhlin|Rodionov|Grachev|Lebed$|Varennikov/.test(u.cmd)) F.push(u.cmd); } } } finally { LV = lv0; Math.random = M; }
  if (/Hathcock|Mawhinney|Kyle|Plaster|Coughlin|Furlong/.test(SNIP_NAMES.join())) F.push('real snipers'); if (!/Su-17/.test(SOVJET.su22.name) || !/MiG-27/.test(SOVJET.mig23.name)) F.push('export versions of the jets');
  for (const L of LEVELS) { if (L.at && !L.names.includes(L.at)) F.push(L.name + ' has no ' + L.at); if (L.names && L.names.includes('Kassel')) F.push(L.name + ' has a Kassel'); }
  for (const lv of [0, 28]) { loadLevel(lv, 11); const at = n => PLACES.find(p => p[0] === 'near ' + n)[1]; if (lv === 0 ? at('Buttlar') < at('Rasdorf') : at('Neuhaus') < at('Cuxhaven')) F.push(LEVELS[lv].name + ' runs backwards'); newGame(); makePaper('win'); if (!G.paper.caption.includes(LEVELS[lv].at)) F.push(G.paper.caption); }
  for (const lv of [22, 23]) { loadLevel(lv, 11); newGame(); G.wave = 2; makePaper('lose'); if (!/line in Bavaria/.test(G.paper.body.join(' '))) F.push(LEVELS[lv].name + ' is not in Bavaria'); } loadLevel(3, 11); newGame(); return F; }"""

CHECKS['a fighter that is shot down can be seen falling'] = r"""() => { const F = []; loadLevel(23, 11); newGame(); for (const spr of ['f15', 'phantom', 'f14']) for (const sh of [false, true]) {
  const cv = mkCanvas(200, 200), c = cv.getContext('2d'); drawDowned(c, { k: 'f15', spr, x: 200, y: 200, ang: 0, fall: 0, pieces: [], mode: 'tumble' }, sh);
  const d = c.getImageData(0, 0, 200, 200).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; if (n < 200) F.push(spr + (sh ? ' shadow' : '') + ' draws ' + n + ' pixels'); } newGame(); return F; }"""

CHECKS['propellers on every Hercules and Cub, none on the Starlifter'] = r"""() => { const F = []; loadLevel(23, 11); newGame(); SCREEN = 'play'; const real = drawProps; let n = 0; drawProps = () => { n++; };
  try { for (const [k, spr, want] of [['c130', 'c130', 1], ['c130', undefined, 1], ['ac130', 'ac130', 1], ['an12', 'an12', 1], ['mc130', 'mc130', 1], ['flareship', 'c130', 1], ['flareship', 'an12', 1], ['c130', 'c141', 0], ['f15', 'f14', 0]]) {
    G.air = [{ k, spr, x: 700, y: 500, ang: 0, spd: 1, p: 0, z: 0, hp: 1, max: 1, alive: true, msl: [] }]; camCentre(700, 500); n = 0; draw(); if (!!n !== !!want) F.push(k + ' as ' + spr + (want ? ' has none' : ' has propellers')); } } finally { drawProps = real; } newGame(); return F; }"""

CHECKS['a broken AWACS keeps its rotodome whole'] = r"""() => { const F = [], M = Math.random; let n = 0; loadLevel(23, 11); newGame(); for (let i = 0; i < 40; i++) { const a = { k: 'e3', spr: 'e3', x: 500, y: 500, ang: 0, spd: 100 }; let first = true;
  Math.random = () => { if (first) { first = false; return .28 + i / 40 * .72; } return M(); }; try { planeBreakUp(a); } finally { Math.random = M; }
  for (const p of a.pieces) { n++; const r = p.rc, at = 22 + SPR.art.e3.in[0], dx = Math.max(r.x0 - at, 0, at - r.x1), dy = Math.max(r.y0, 0, -r.y1); if (Math.hypot(dx, dy) < 8.8) F.push(a.mode + ' cuts the dome'); } }
  if (!n) F.push('no pieces'); newGame(); return F; }"""

CHECKS['round buildings leave round ruins'] = r"""() => { const F = []; loadLevel(23, 11); newGame(); for (const kind of ['mill', 'silo', 'house']) { const b = { kind, x: 400, y: 400, W: 28, D: 28, holes: [], st: 'rubble', art: {}, c: null }, cv = BLD.draw0(b, 'rubble'), hd = cv.hd && cv.hd();
  for (const [nm, im] of [['plain', cv], ['fine', hd && (hd.canvas ? hd.canvas() : hd)]]) { if (!im) { F.push('no ' + nm + ' picture'); continue; } const s = im.width / 28, d = im.getContext('2d').getImageData(0, 0, im.width, im.height).data; let n = 0;
    for (const x of [0, 1, 2, 25, 26, 27]) for (const y of [0, 1, 2, 28, 29, 30]) { if (Math.hypot((x + .5 - 14) / 14, (y + .5 - 15.5) / 15.5) < 1.15) continue; if (d[(Math.floor((y + .5) * s) * im.width + Math.floor((x + .5) * s)) * 4 + 3] > 200) n++; }
    if (kind === 'house' ? !n : n) F.push(kind + ' ' + nm + ': ' + n + ' corner pixels'); } } newGame(); return F; }"""

CHECKS['the H on a ship is the right way up'] = r"""() => { const F = []; for (const [k, cx, w, t, m] of [['dd', -26, 1.1, 1.6, SHC.yel], ['bb', -58.6, 1.3, 1.9, SHC.white]].map(([k, x, ...r]) => [k, bent(k, x, 0)[0], ...r])) { const D = 4, S = SPR[k].S * D, f = vxFrame(vxBaked(SPR[k], 0), 0, S, VX_PPM * D, SPR[k].shc)[0];
  const lum = (x, y) => { const q = f.get(Math.round(S / 2 + x * D), Math.round(S / 2 + y * D)); return ((q & 255) + (q >> 8 & 255) + (q >> 16 & 255)) / 3; };
  const leg = lum(cx + w - .3, t * -.6), leg2 = lum(cx - w + .3, t * -.6), gap = lum(cx, t * -.75), bar = lum(cx, 0); if (Math.min(leg, leg2, bar) < gap + 25) F.push(k + ': legs ' + leg.toFixed() + ' and ' + leg2.toFixed() + ', bar ' + bar.toFixed() + ', gap ' + gap.toFixed()); } return F; }"""

# ---- the graphics jobs of 23 Dec ("Do all graphics and animation fixes") ----
CHECKS['rotors are as wide as on the real helicopters, and the tail rotor turns'] = r"""() => { const F = [], M = { huey: 14.6, apache: 13.4, ah64: 14.6, uh60: 16.4, mh6: 8.3, ch53: 24.1, hh53: 22, chinook: 18.3, gazelle: 10.5, lynx: 12.8, kiowa: 10.67, hind: 17.3, hip: 21.3, mi26: 32 };
  for (const k in M) { const r = ROTORS[k].main[0][1] / 2.9 * 2; if (Math.abs(r / M[k] - 1) > .05) F.push(k + ' rotor ' + r.toFixed(1) + ' m, real ' + M[k]); const T = ROTORS[k].tail; if (!T) { if (k !== 'chinook' && k !== 'gazelle') F.push(k + ' has no tail rotor'); continue; }
    const pic = rot => { const cv = mkCanvas(160, 160), c = cv.getContext('2d'); drawRotors(c, k, 80, 80, 0, rot); return c.getImageData(80 + Math.round(T[0] - T[2]), 80 + Math.round(T[1]), Math.round(T[2] * 2) + 1, 1).data.join(); }; if (new Set([0, .4, .8].map(pic)).size < 2) F.push(k + ' tail rotor stands still'); } return F; }"""

# James, 30 Dec: "Yes 1 and 2": how sure we are of each unit's shape stands beside its real size
CHECKS['every unit says what its shape was checked against'] = r"""() => { const F = [], A = { ...TRUE, ...TRUE_LAND }, at = k => k.split('.').reduce((o, q) => o && o[q], SPR);
  for (const k in A) { const T = A[k]; if (!TRUE_BY.includes(T.by)) F.push(k + ' has no tag'); if (T.by !== 'drawing' && !T.gap) F.push(k + ' does not say what is missing'); if (!at(k)) F.push(k + ' is not a unit in the game'); }
  /* every enemy, every aircraft and every vehicle must be there. The rest are men, parts, stores and second pictures of the same unit */
  const men = k => SPR[k].hull && SPR[k].hull.men; for (const k in EDEF) if (!men(k) && k !== 'eng' && !A[k]) F.push(k + ' is not in the table'); for (const k in ROTORS) if (k !== 'hh53' && !A[k]) F.push(k + ' is not in the table'); for (const k in NAVY) if (!A[k]) F.push(k + ' is not in the table');
  const same = ['f111', 'mc130', 'hueyMed', 'hueyBare', 'mh6L']; for (const k in AIR_UP) if (!A[k] && !same.includes(k) && !/^f111/.test(k) && !/^(tu22m|tu160)/.test(k)) F.push(k + ' is not in the table');
  for (const k in SPR.veh) { const v = SPR.veh[k]; if (v && v.hull && v.hull.vox && !A['veh.' + k]) F.push('veh.' + k + ' is not in the table'); } return F; }"""

# James, 30 Dec: at the zoom people play at, can you tell every unit's front and where its launcher points? (src/02ze_seen.js)
CHECKS['the front of every vehicle shows at ordinary zoom'] = r"""() => { const F = [], L = q => ((q & 255) + (q >> 8 & 255) + (q >> 16 & 255)) / 3, BG = 100;
  const pic = (s, k) => { rotFrame(s, 0, k); const d = s.fr[0][k].getContext('2d').getImageData(0, 0, s.S, s.S).data; return new Uint32Array(d.buffer); };
  /* the picture and the one facing the other way, turned round and laid over it: the sun cancels out, and what is left is the unit */
  const test = (n, s) => { const S = s.S, a = pic(s, 0), b = pic(s, s.n / 2), g = (x, y) => { const p = a[y * S + x], q = b[(S - 1 - y) * S + S - 1 - x]; return p >>> 24 || q >>> 24 ? ((p >>> 24 ? L(p) : BG) + (q >>> 24 ? L(q) : BG)) / 2 : null; };
    let x0 = S, x1 = 0; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (g(x, y) !== null) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
    let sum = 0, m = 0; const end = [0, 0], w = (x1 - x0) * .5; for (let y = 0; y < S; y++) for (let x = x0; x <= x1; x++) { const p = g(x, y), q = g(x0 + x1 - x, y); if (p === null && q === null) continue; sum += Math.abs((p ?? BG) - (q ?? BG)); m++; if (p !== null) { if (x > x1 - w) end[0] = Math.max(end[0], p); if (x < x0 + w) end[1] = Math.max(end[1], p); } }
    if (sum / m < 28 && Math.abs(end[0] - end[1]) < 35) F.push(n + ': its two ends look alike (' + (sum / m).toFixed(1) + ', brightest ' + end.map(v => v.toFixed()).join(' and ') + ')'); };
  const V = SPR.veh, H = { ...Object.fromEntries('brdm at5 btr70 bmp bmd pt76 t55ad t64 t72 t80 boss shilka sa8 sa13 grad stilet tos tosE mtu mtuE r145 bossSpot bossCmd jeep'.split(' ').map(k => [k, SPR[k]])), ...Object.fromEntries('abrams bradley itv m109 m110 mlrs m163 gepard ace hawk striker viper lance lanceLoader m992 q37 gama m577 m978 rapamb'.split(' ').map(k => ['veh.' + k, V[k]])), ...Object.fromEntries('m548 m548e rapRover box'.split(' ').map(k => ['veh.sup.' + k, V.sup[k]])) };
  for (const k in H) test(k, H[k].hull || H[k]);
  for (const k of ['pt76', 'shilka', 'sa8', 'sa13', 'grad', 'stilet', 'tos', 'veh.itv', 'veh.bradley', 'veh.m163', 'veh.gepard', 'veh.striker', 'veh.mlrs', 'veh.lance', 'veh.hawk']) test(k + ' turret or launcher', H[k].tur);
  /* two headlamps at every heading, and a mark never changes a shape */
  for (const n in SEEN) { const s = n.split('.').reduce((o, q) => o && o[q], SPR); if (!s) { F.push(n + ' is not a picture'); continue; } if (s.seen !== SEEN[n]) F.push(n + ' has not been given its marks');
    for (const D of [1, 2]) for (let k = 0; k < s.n; k += s.n / 16) { const B = vxBaked(s, 0), p = vxFrame(B, k / s.n * TAU, s.S * D, VX_PPM * D, s.shc)[0], was = p.d.slice(); seenPaint(p, B, k / s.n * TAU, s.S * D, VX_PPM * D, s.seen); let lamps = 0, moved = 0, any = 0; for (let o = 0; o < was.length; o++) { if (!was[o] !== !p.d[o] || (was[o] === OUTLINE_C) !== (p.d[o] === OUTLINE_C)) moved++; if (was[o] !== p.d[o]) { any++; if (p.d[o] === SEE.lamp) lamps++; } }
      if (moved) F.push(n + ' changes shape'); if (!any) F.push(n + ' has no mark at heading ' + k); if (s.seen.lamps && lamps < 2) F.push(n + ' shows ' + lamps + ' lamp at heading ' + k); } }
  /* a phone starts at zoom 1.3, on the next level: the marks have to be on that picture too */
  { const s = SPR.t72.hull, g = blockGen(s, 0, 0, 2); let q; do q = g.next(); while (!q.done); const c = q.value.v[0], d = new Uint32Array(c.getContext('2d').getImageData(0, 0, c.width, c.height).data.buffer); if (d.filter(v => v === SEE.lamp).length < 4) F.push('no headlamps at the zoom a phone starts at'); }
  return F; }"""

# James, 29 Dec: "the proportions of every unit should be accurate but can be scaled so things like ships or tanks can go on the same map"
# one scale for each kind (James, 30 Dec): land and air at VX_PPM, everything at sea at SHIP_PX
CHECKS['every aircraft, helicopter and ship has the real proportions'] = r"""() => { const F = [], near = (n, a, b, tol = .05) => { if (Math.abs(a / b - 1) > tol) F.push(n + ' ' + a.toFixed(2) + ', should be ' + b); };
  const size = s => { const B = vxBaked(s, 0), r = VX_RES; let a = 1e9, b = -1, c = 1e9, d = -1; for (let j = 0; j < B.ny; j++) for (let i = 0; i < B.nx; i++) if (B.Hm[j * B.nx + i] >= 0) { a = Math.min(a, i); b = Math.max(b, i); c = Math.min(c, j); d = Math.max(d, j); } return { L: (b - a + 1) * r, W: (d - c + 1) * r, nose: B.x0 + (b + 1) * r }; };
  for (const k in ROTORS) if (!TRUE[k]) F.push(k + ' has no real size to go by');
  for (const k in TRUE) { const T = TRUE[k], s = SPR[k].hull || SPR[k], m = size(s), R = ROTORS[k];
    if (T.as) near(k + ' length for its width', m.L / m.W, +(T.L / T.W).toFixed(3), Math.max(.05, VX_RES / m.W * 1.05));   else { near(k + ' length', m.L, T.L); if (T.W && k !== 'huey') near(k + ' width', m.W, T.W); }
    if (NAVY[k]) { near(k + ' scale of the ships', m.L * VX_PPM / T.L, SHIP_PX, .03); near(k + ' length the game uses', NAVY[k].len / 2, (T.over || T.L) * SHIP_PX, .04); near(k + ' beam the game uses', BEAM[k], m.W * VX_PPM, .15); }
    if (['lun', 'juliett', 'whiskey', 'osa', 'u206', 'la'].includes(k)) near(k + ' scale of everything at sea', m.L * VX_PPM / T.L, SHIP_PX, .04);
    if (R && T.tail) { if (R.tail) near(k + ' tail behind the rotor', (R.main[0][0] - R.tail[0] + R.tail[2]) / VX_PPM, T.tail, .02); if (T.nose) near(k + ' nose ahead of the rotor', m.nose - R.main[0][0] / VX_PPM, T.nose, .09);
      if (R.tail && k !== 'hind' && R.main[0][0] - R.main[0][1] < R.tail[0] + R.tail[2] - 1.5) F.push(k + ' main rotor sweeps over its tail rotor'); } }
  /* vehicles, at one scale: hull length and width */
  const V = SPR.veh, at = k => { const s = k.split('.').reduce((o, q) => o && o[q], SPR); return s && (s.hull || s); };
  /* hull length and width of everything on the ground, from TRUE_LAND */
  for (const k in TRUE_LAND) { const T = TRUE_LAND[k]; if (!T.L || T.sea) continue; const m = size(at(k)); near(k + ' length', m.L, T.fit || T.L, .09); if (T.W && k !== 'bossSpot' && k !== 'bossCmd') near(k + ' width', m.W, T.W, .09); }
  { const V = vxMTUBridge(MTU_BR.n - 1), W = vxBaked({ bk: [], fr: [1], make: () => V }, 0), on = []; for (let j = 0; j < W.ny; j++) for (let i = 0; i < W.nx; i++) if (W.Hm[j * W.nx + i] >= 0) on.push(i); near('the bridging tank\'s bridge', (Math.max(...on) - Math.min(...on) + 1) * VX_RES, 20, .02); let top = 0; const U = vxMTUBridge(0), n = U.nx * U.ny; U.c.forEach((c, o) => { if (c) top = Math.max(top, Math.floor(o / n) + 1); }); near('bridging tank height', top * VX_RES, 3.4, .04); }
  near('m992 width', size(V.m992.hull).W, 3.15); near('m198 on tow', size(SPR.m198).W, 2.79); { const a = size(SPR.aist.hull); near('aist length for its width', a.L / a.W, 2.66); near('aist scale of everything at sea', a.L * VX_PPM / 47.3, SHIP_PX, .04); } return F; }"""

CHECKS['the Lynx has a solid nose ahead of its windscreen, and launchers no wider than the real ones'] = r"""() => { const F = [], V = airLynx(), at = (i, j, k) => V.c[(k * V.ny + j) * V.nx + i]; let nose = -1, glass = -1, wide = 0;
  for (let k = 0; k < V.nz; k++) for (let j = 0; j < V.ny; j++) for (let i = 0; i < V.nx; i++) { const c = at(i, j, k); if (!c) continue; nose = Math.max(nose, i); if (c === AIRC.glass || c === AIRC.glint) glass = Math.max(glass, i); const x = V.x0 + i * VX_RES; if (x > 0 && x < 2) wide = Math.max(wide, Math.abs(V.y0 + (j + .5) * VX_RES)); }
  const solid = (nose - glass) * VX_RES; if (solid < 1 || solid > 1.7) F.push('solid nose ' + solid.toFixed(2) + ' m, should be about 1.3'); if (wide > 2) F.push('launchers reach ' + wide.toFixed(2) + ' m out'); return F; }"""

CHECKS['a model filled in a few parts at a time is the same as one made at once'] = r"""() => { const F = [], was = VX_RES, S = { huey: SPR.huey, su25: SPR.su25, c130: SPR.c130, striker: SPR.veh.striker.hull, jeep: SPR.jeep.hull };   // stretched, roundels and stars, slimmed
  for (const k in S) try { VX_RES = .05; VX_LATE = false; const a = S[k].make(0).c; VX_LATE = true; const V = S[k].make(0); VX_LATE = false; while (!V.settle(2)); const b = V.c; let n = a.length === b.length ? 0 : 1; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; if (n) F.push(k + ': ' + n + ' blocks differ'); } finally { VX_RES = was; VX_LATE = false; } return F; }"""

CHECKS['a landing ship picks a beach with room beside the ships on the gun line'] = r"""() => { const F = []; let low = 1e9; loadLevel(28, 5); newGame(); G.navyPlan = { gun: null, amphib: null };
  for (let n = 0; n < 40; n++) { G.ships = []; for (const [k, f] of [['dd', .35], ['bb', .62]]) { const S = spawnShip(k); S.st = 'station'; S.x = S.stX = WW * f; S.y = laneY(S.x); } launchAmphib('lst'); const L = G.ships[2]; for (const o of G.ships.slice(0, 2)) low = Math.min(low, Math.abs(o.x - L.bx) - (NAVY[o.k].len + NAVY.lst.len) / 2); }
  if (low < 80) F.push('only ' + Math.round(low) + ' to spare'); G.ships = []; return F; }"""

CHECKS['the F-111 sweeps its wings, and the span changes'] = r"""() => { const F = [], span = s => { const B = vxBaked(s, 0); let a = B.ny, b = 0; for (let j = 0; j < B.ny; j++) for (let i = 0; i < B.nx; i++) if (B.Hm[j * B.nx + i] >= 0) { a = Math.min(a, j); b = Math.max(b, j); } return b - a; };
  const at = p => f111Set({ k: 'f111', p }), far = span(at(-1500)), aim = span(at(0)), gone = span(at(1500)); if (aim < far * 1.3) F.push('spread ' + aim + ', swept ' + far); if (gone > aim * .8) F.push('does not sweep back to leave: ' + gone); return F; }"""

CHECKS['railway wagons meet without gaps or overlaps'] = r"""() => { const F = []; for (const k of ['box', 'flat']) { const B = vxBaked(SPR.train[k].hull || SPR.train[k], 0), L = B.nx * VX_RES * VX_PPM, gap = carX(0, 2) - carX(0, 1) - L; if (gap < -2 || gap > 4) F.push(k + ' gap ' + gap.toFixed(1)); if (L < 2.5 * B.ny * VX_RES * VX_PPM) F.push(k + ' is too short for its width'); } return F; }"""

CHECKS['doors open over the drop and shut again'] = r"""() => { const F = []; loadLevel(23, 11); newGame(); for (const [k, a, z] of [['c130', { k: 'c130', x: 0, y: 0, p: 0 }, { p: 900 }], ['uh60', { k: 'uh60', x: 0, y: 0, z: 10, st: 'hover' }, { z: 80 }], ['an12', { k: 'an12', x: 0, y: 0, tx: 0, ty: 0 }, { pastDZ: true }]]) {
    const run = () => { let f; for (let i = 0; i < 12; i++) { G.t += .2; f = doorFrame(k, a); } return f; }; const o = run(); Object.assign(a, z); const s = run(); if (o !== DOOR_N - 1) F.push(k + ' does not open: ' + o); if (s !== 0) F.push(k + ' does not shut: ' + s); } newGame(); return F; }"""

CHECKS['wrecks have three looks, and a wreck keeps its own'] = r"""() => { const F = [], look = (s, p) => { const B = vxBaked(s, p); return B.Hm.join() + B.Cm.join(); }; for (const [k, s] of [['t72', SPR.t72.wreck], ['bmp', SPR.bmp.wreck], ['brdm', SPR.brdm.wreck]]) if (s.fr.length < 3 || new Set([0, 1, 2].map(p => look(s, p))).size < 3) F.push(k + ' wrecks are alike');
  const n = new Set(); for (let i = 0; i < 60; i++) { const w = { x: 100 + i * 17.3, y: 200 + i * 9.1 }, a = wreckLook(w); w.x += 30; if (wreckLook(w) !== a) F.push('a wreck changed its look when it was pushed'); n.add(a); } if (n.size < 3) F.push('only ' + n.size + ' looks used'); return F; }"""

CHECKS['a falling aircraft turns over and shows its belly'] = r"""() => { const F = []; loadLevel(23, 11); newGame(); HD.live = false;   /* all of it at once; test/smooth.py watches it being shared out over frames */ for (const k of ['f15', 'an12', 'tu95']) { const a = { k, spr: k, x: 400, y: 400, ang: 0, spd: 60 }; planeBreakUp(a); let M = null; for (let i = 0; i < 5; i++) { ANIM.frame++; M = fallModel(a, a.art || mkCanvas(SPR[k].S, SPR[k].S)); } if (!M) { F.push(k + ' has no falling model'); continue; }
    const px = t => { const e = fallPic(M.body, t, 0, false, 1), p = e.f[0]; return p ? p.getContext('2d').getImageData(0, 0, p.width, p.height).data.join() : ''; }, A = px(0), B = px(Math.PI); if (!A || A === B) F.push(k + ' looks the same upside down'); } newGame(); return F; }"""

CHECKS['guns move when they fire'] = r"""() => { const F = [], V = SPR.veh, look = (s, p) => { const B = vxBaked(s, p); return B.Hm.join() + B.Cm.join(); }; for (const [k, s] of [['m60', V.m60.tur], ['milan', V.milan.tur], ['stinger', V.stinger.tur], ['itv', V.itv.tur], ['m163', V.m163.tur], ['gepard', V.gepard.tur], ['shilka', SPR.shilka.tur]]) { if (s.fr.length < 2) F.push(k + ' has one picture only'); else if (look(s, 0) === look(s, 1)) F.push(k + ' does not change'); }
  for (const k of ['m163', 'itv', 'abrams', 'bradley']) if (V[k] && V[k].hull.fr.length < 3) F.push(k + ' tracks do not turn'); return F; }"""

CHECKS['a burning ruin has low flames, not fireballs'] = r"""() => { const F = [], real = FX.blob; loadLevel(23, 11); newGame(); const B = BLD.list()[0]; B.st = 'rubble'; B.fire = 9; let big = 0, n = 0; FX.blob = (x, y, r, k, s) => { if (r === RAMP.fire) { n++; big = Math.max(big, s); } }; try { for (let i = 0; i < 200; i++) BLD.update(1 / 30); } finally { FX.blob = real; } if (!n) F.push('no fire at all'); if (big > 4) F.push('fireballs ' + big.toFixed(1) + ' across');
  const cv = mkCanvas(600, 600), c = cv.getContext('2d'); c.translate(300 - B.x / 2, 300 - B.y / 2); B.fire = 9; drawFire(c, B); const d = c.getImageData(0, 0, 600, 600).data; let m = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) m++; if (m < 30) F.push('flames draw ' + m + ' pixels'); newGame(); return F; }"""

CHECKS['the landing ship puts its ramp where the jeeps drive off'] = r"""() => { const F = [], R = vxBaked(SPR.lstRamp, 0), half = 9.1, tip = LST_RAMP.x / 2 + LST_RAMP.run / 2 + half, drop = NAVY.lst.len / 4 + 11, stow = LST_RAMP.x / 2 + half; if (Math.abs(tip - drop) > 2) F.push('ramp ends at ' + tip + ', jeeps at ' + drop); if (stow > HULLS.lst[1]) F.push('stowed ramp hangs over the bow'); if (R.nx * VX_RES * VX_PPM < 18) F.push('ramp too short');
  for (const k in NAVY) { if (!SHIP_AERIALS[k]) F.push(k + ' has no radar'); if (!HULLS[k]) F.push(k + ' has no bow wave'); } for (const k in GUNK) if (!SPR[GUNK[k].bar]) F.push(k + ' has no barrel model'); return F; }"""

CHECKS['drawing ships, fires and falling aircraft never rolls the dice'] = r"""() => { const F = [], M = Math.random; loadLevel(LEVELS.findIndex(l => l.coast), 11); newGame(); SCREEN = 'play'; G.supply = 1e6; const z = ZOOM; try {
  G.ships = []; for (const k in NAVY) { const S = spawnShip(k); S.x = 500; S.y = 160; S.vNow = 40; for (let i = 0; i < 20; i++) S.trail.push({ x: 400 - i * 6, y: 160, ang: 0, t: i * .2, v: 40 }); }
  for (const k of ['sa8', 'bossSpot', 'shilka', 't72']) { spawnEnemy(k, 0, 200); } build(0, 'aa'); for (const b of BLD.list().slice(0, 6)) { b.st = 'rubble'; b.fire = 8; }
  G.air = [{ k: 'f15', spr: 'f15', x: 600, y: 300, ang: 0, spd: 60, p: 0, z: 0, hp: 1, max: 1, alive: true, msl: [] }]; planeBreakUp(G.air[0]); let n = 0, at = '';
  for (const zm of [1, 4]) { setZoom(zm); camCentre(500, 260); Math.random = () => { const by = new Error().stack.split('\n').slice(2, 5).map(q => q.trim().split(' ')[1]).join(' < '); if (!by.startsWith('rand < draw <')) { n++; at = at || by; } return M(); };   /* the shake of the screen has always used two */
    for (let i = 0; i < 4; i++) { G.t += .03; draw(); } Math.random = M; } if (n) F.push(n + ' rolls, first ' + at); } finally { Math.random = M; setZoom(z); } newGame(); return F; }"""

CHECKS['a graphics reset repaints lights, the climbing Eagle and doors'] = r"""() => { const F = []; loadLevel(23, 11); newGame(); const L = lightSpr('1,2,3'), E = eaglePic(true, 0, 0), D = doorSets('c130').under; CANVAS_GUARD.last = -1e9; CANVAS_GUARD.rebuild('unit test'); if (lightSpr('1,2,3') === L) F.push('old light kept'); if (eaglePic(true, 0, 0) === E) F.push('old Eagle kept'); if (doorSets('c130').under === D) F.push('old doors kept'); newGame(); return F; }"""

CHECKS['shots are remembered whole in a big fight'] = r"""() => { const F = []; const S = ANIM.shots; S.length = 0; let bad = 0; for (let n = 0; n < 300; n++) { animShot(1000 + n, 2000 + n, 3); for (let i = 0; i < S.length; i += 3) if (!(S[i] >= 1000 && S[i] < 1300 && S[i + 1] === S[i] + 1000 && S[i + 2] === 3)) { bad++; break; } } if (bad) F.push(bad + ' of 300 times the list is out of step'); if (S.length > 180) F.push('list grows to ' + S.length); S.length = 0; return F; }"""

CHECKS['snow and rain cover the whole map whichever way the wind blows'] = r"""() => { const F = []; loadLevel(23, 11); newGame(); const real = windXY; try { for (const [wx0, dir] of [['snow', 14], ['snow', -14], ['storm', 0]]) { windXY = () => [dir, 0]; const key = WX[wx0] ? wx0 : Object.keys(WX).find(k => wx0 === 'snow' ? WX[k].snow : WX[k].storm > .6); G.wx = key; WXV.flakes.length = WXV.drops.length = 0; WXV.splash = []; WXV.rain = WXV.storm = WXV.snow = 0; const cells = new Array(5).fill(0); let corner = 0, out = 0;
  for (let i = 0; i < 1500; i++) { wxUpdate(1 / 30); if (i < 600) continue; if (wx0 === 'snow') { if (i % 50 === 0) for (const f of WXV.flakes) { if (f.x > PW + 8 || f.x < -8) out++; else cells[Math.min(4, Math.max(0, Math.floor(f.x / PW * 5)))]++; } } else for (const s of WXV.splash) if (s.t === 0 || s.t < .034) { if (s.y > PH * .8) { cells[Math.min(4, Math.max(0, Math.floor(s.x / PW * 5)))]++; } } }
  const sum = cells.reduce((a, b) => a + b, 0) / 5; if (sum < 20) F.push(wx0 + ' too little to judge: ' + sum); if (Math.min(...cells) < sum * .6) F.push(wx0 + ' wind ' + dir + ': ' + cells.join(' ')); if (out) F.push(out + ' flakes off the map'); } } finally { windXY = real; WXV.flakes.length = WXV.drops.length = 0; } newGame(); return F; }"""

CHECKS['brackets and heat sit on the helicopter, not under it'] = r"""() => { const F = []; loadLevel(23, 11); newGame(); for (const k of ['huey', 'uh60', 'mh6', 'ch53', 'gazelle', 'lynx', 'kiowa', 'harrier']) { const a = { k, x: 500, y: 500, z: 60, ang: 0 }; G.air = [a]; const p = selPos({ kind: 'air', ref: a }); if (Math.abs(p[1] - 482) > 1) F.push(k + ' brackets at ' + p[1]);
  const real = heat; let y = null; heat = (c, X, Y) => { if (X === 500) y = Y; }; try { G.enemies = []; G.towers = []; thermHeat(mkCanvas(10, 10).getContext('2d'), 1); } finally { heat = real; } if (y === null || Math.abs(y - 482) > 1) F.push(k + ' heat at ' + y); } newGame(); return F; }"""

CHECKS['a crush mark stays where the man was'] = r"""() => { const F = [], real = HD.mark; loadLevel(23, 11); newGame(); let fn = null; HD.mark = (x, y, r, f) => { if (r === 3) fn = f; }; const so = { x: 400, y: 300, alive: true, hp: 50, ang: 0 }; try { crushKill({ so }, { x: 400, y: 300, ang: 0, type: 't72', def: EDEF.t72 }); } catch (e) { if (!fn) F.push(String(e).slice(0, 90)); } finally { HD.mark = real; }
  if (fn) { const at = []; const c = { fillStyle: '', fillRect: (x, y) => at.push([x, y]) }; fn(c); so.x = 900; fn(c); if (at[0][0] !== at[1][0]) F.push('the mark moved from ' + at[0][0] + ' to ' + at[1][0]); } newGame(); return F; }"""

CHECKS['damaged towers make no smoke while the game is paused'] = r"""() => { const F = []; loadLevel(23, 11); newGame(); const real = FX.blob; let n = 0; FX.blob = () => { n++; }; const c = mkCanvas(400, 400).getContext('2d'); try { G.opa = { x: 300, y: 300, hp: 10, max: 100, alive: true, dead: false, repl: [], used: {}, hitT: -99, warn: 0 }; for (let i = 0; i < 100; i++) drawOpaTower(c); G.opa.dead = true; for (let i = 0; i < 100; i++) drawOpaTower(c); const T = { x: 300, y: 300, hp: 1, max: 10, alive: true, cd: 1, aim: 0, fireT: -9, lit: 0, shake: 0 }; for (let i = 0; i < 100; i++) drawGuardTower(c, T); T.alive = false; T.downT = G.t; for (let i = 0; i < 100; i++) drawGuardTower(c, T); } finally { FX.blob = real; } if (n) F.push(n + ' puffs from drawing alone'); newGame(); return F; }"""

CHECKS['a wreck is measured without being built, and cutting a model asks for its blocks once'] = r"""() => { const F = [], fill = Vox.prototype.fill, g = Object.getOwnPropertyDescriptor(Vox.prototype, 'c'); let done = 0, asked = 0;
  Vox.prototype.fill = function (...a) { if (!this.q) done++; return fill.apply(this, a); };
  try { for (const k of ['tu95', 'b52', 'f15']) { const was = SPR[k].burnt; SPR[k].burnt = null; done = 0; const R = planeRuin({ k, spr: k }); if (done) F.push(k + ': ' + done + ' parts filled in only to measure its wreck'); const B = vxBaked(R, 0), far = Math.hypot(Math.max(-B.x0, B.x0 + B.nx * B.r), Math.max(-B.y0, B.y0 + B.ny * B.r)) * 2 * VX_PPM; if (R.S < far) F.push(k + ': the picture is too small for its wreck'); SPR[k].burnt = was; } } finally { Vox.prototype.fill = fill; }
  const V = new Vox(-5, 5, -5, 5, 2).box(-5, 5, -5, 5, 0, 2, 7); Object.defineProperty(Vox.prototype, 'c', { configurable: true, get() { asked++; return g.get.call(this); } });
  try { voxCut(V, -2, 2, -2, 2); voxPart(V, -5, 0, -5, 5); } finally { Object.defineProperty(Vox.prototype, 'c', g); } if (asked > 4) F.push('asked for the blocks ' + asked + ' times'); return F; }"""
CHECKS['a crashed aircraft leaves its own wreck, not a BMP'] = r"""() => { const F = []; loadLevel(23, 11); newGame(); for (const k of ['f15', 'an12', 'tu95']) { G.wrecks = []; const a = { k, spr: k, x: 600, y: 400, ang: 0, spd: 60, lost: true, down: true }; planeBreakUp(a); for (let i = 0; i < 200 && !G.wrecks.length; i++) updPlaneCrash(a, 1 / 30); if (!G.wrecks.length) F.push(k + ' leaves nothing'); else if (G.wrecks[0].set === SPR.bmp.wreck) F.push(k + ' leaves a BMP'); else { let d = 1e9; for (let q = 0; q < 25 && d > 400; q++) { const S = G.wrecks[0].set; delete S.bk[0]; const t = performance.now(); vxBaked(S, 0); d = Math.min(d, performance.now() - t); } /* the best of up to 25 fresh builds: a slow moment on the test machine is not a slow wreck (James, 28 Dec) */ if (d > 400) F.push(k + ' wreck takes ' + d.toFixed() + ' ms, best of 25'); } } newGame(); return F; }"""


CHECKS['a strike that ends the battle still counts for medals and records'] = r"""() => { const F = [], keep = JSON.stringify(PROGRESS), old = localStorage.getItem(SAVE_KEY); try { loadLevel(4, 7); newGame(); PROGRESS.medals = {}; delete PROGRESS.cs; G.wave = WAVES.length; G.spawning = false; G.countdown = null;
  const by = { strike: { k: 'a10' } }, L = []; for (let i = 0; i < 12; i++) L.push(spawnEnemy('inf', 0, 600 + i * 5)); for (const e of L) { LASTBY = by; hurt(e, 9999, 'GAU', 'a10'); LASTBY = null; }
  for (let i = 0; i < 30 * 5 && SCREEN === 'play'; i++) update(1 / 30); if (SCREEN !== 'win') return ['the battle was not won']; if (G.bestStrike !== 12) F.push('best strike ' + G.bestStrike + ', not 12'); if (!PROGRESS.medals.devastator) F.push('no Devastator medal'); if (!PROGRESS.cs || PROGRESS.cs.combos !== 1) F.push('not in the campaign record');
  const b = G.bonus; for (let i = 0; i < 90; i++) update(1 / 30); if (G.bonus !== b) F.push('paid twice'); }
  finally { LASTBY = null; if (G.paper) G.paper.closed = true; for (const k in PROGRESS) delete PROGRESS[k]; Object.assign(PROGRESS, JSON.parse(keep)); if (old === null) localStorage.removeItem(SAVE_KEY); else localStorage.setItem(SAVE_KEY, old); SAVE_SEEN = old; newGame(); } return F; }"""
CHECKS['a hovercraft blocked on its way out does not hold up the mission'] = r"""() => { const F = []; for (const boxed of [true, false]) { loadLevel(28, 7); newGame(); G.wave = WAVES.length; G.spawning = false; G.countdown = null; G.spawns = []; G.haloPlan = null; G.hoverPlan = [];   /* no second landing */
  const e = spawnEnemy('aist', 0, 0); e.x = 640; e.y = 200; e.ang = -1.5; e.aist = { st: 'out', bx: 640, by: 300, q: [], ut: -2, ox: 640 }; const keep = [seaVessels, aistHeading, aistGiveWay];
  try { if (boxed) { aistHeading = () => 0; aistGiveWay = () => 0; } else e.spd = 0;   /* first a ship across its bow, then one that can never move */
    let i = 0; for (; i < 30 * 200 && SCREEN === 'play'; i++) { G.lives = 20; update(1 / 30); } if (SCREEN !== 'win') F.push((boxed ? 'blocked' : 'stuck fast') + ': the mission had not ended after 200 s'); }
  finally { [seaVessels, aistHeading, aistGiveWay] = keep; if (G.paper) G.paper.closed = true; } } newGame(); return F; }"""

CHECKS['troops landed by a hovercraft reach their road when a river is in the way'] = r"""() => { const F = []; loadLevel(28, 7); newGame(); G.hoverPlan = []; G.wave = 1; G.spawning = false; G.countdown = 1e9; G.haloPlan = null; let n = 0;
  if (!RIVERP) return ['no river on this map'];
  for (const c of riverCrossings().filter(c => c.pi < BASE_PATHS)) for (const side of [-1, 1]) { const P = PATHS[c.pi], q = pathAt(P, pathNear(P, c.cx, c.cy) - 70), far = pathAt(P, pathNear(P, c.cx, c.cy) + 70), x = q.x + q.nx * 110 * side, y = q.y + q.ny * 110 * side;
    if (x < 30 || y < 30 || x > WW - 30 || y > WH - 30 || rivNear(x, y) < 24) continue; const e = spawnEnemy('inf', c.pi, pathNear(P, c.cx, c.cy) + 70); e.x = x; e.y = y; e.join = true; e.naval = true; e.hp = e.max = 1e9; n++; }
  if (!n) return ['no landing to try']; const L = G.enemies.slice(); for (let i = 0; i < 30 * 90; i++) { G.lives = 20; update(1 / 30); }
  for (const e of L) if (e.alive && e.join) { const q = pathAt(e.P, e.d); F.push('still off the road after 90 s at ' + [e.x | 0, e.y | 0] + ', ' + Math.round(dist(e.x, e.y, q.x + q.nx * e.lane, q.y + q.ny * e.lane)) + ' px from it'); } newGame(); return F; }"""

CHECKS['helicopters plan a way round air defence'] = r"""() => { const F = []; loadLevel(7, 5); newGame(); UNL = unlockedAt(LAST); G.supply = 1e5; const k = SLOTS.map((s, i) => [i, dist(s[0], s[1], WW / 2, WH / 2)]).sort((a, b) => a[1] - b[1])[0][0], t = build(k, 'aa');
  const h = { aaAware: true, x: t.x + 420, y: t.y, ang: Math.PI }, R = hindRoute(h, t.x - 420, t.y); if (!h.via) F.push('a Hind flies straight over the Vulcan'); else if (aaCover(R[0], R[1]) > 0) F.push('the turning point is under the Vulcan');
  if (hindRoute({ aaAware: false, x: t.x + 420, y: t.y }, t.x - 420, t.y)[0] !== t.x - 420) F.push('an unaware crew went round'); G.towers = [];
  if (hindRoute({ aaAware: true, x: t.x + 420, y: t.y }, t.x - 420, t.y)[0] !== t.x - 420) F.push('went round nothing'); newGame(); return F; }"""

CHECKS['a field manual card clears when others are waiting'] = r"""() => { const F = [], off = HINTS_OFF; HINTS_OFF = false; try { loadLevel(4, 7); newGame(); G.cards = []; G.radio = []; G.hintQ = []; G.hintSeen = {}; UI.hover = null;
  HINTS.add('flank'); G.hintQ[0].held = true; for (let i = 0; i < 7 * 30; i++) HINTS.update(1 / 30);
  for (const k of ['night', 'fog', 'storm', 'snow']) HINTS.add(k); const first = G.hintQ[0]; if (G.hintQ.length !== 5) return ['only ' + G.hintQ.length + ' cards queued'];
  for (let i = 0; i < 3 * 30; i++) HINTS.update(1 / 30); if (G.hintQ[0] === first) F.push('the first card is still up 3 s after four more queued'); }
  finally { HINTS_OFF = off; newGame(); } return F; }"""

CHECKS['mission opening cards do not report a strike that has not happened'] = r"""() => { const F = [], off = HINTS_OFF; HINTS_OFF = false; try { let n = 0; for (let li = 0; li < UNLOCKS.length; li++) { if (!(UNLOCKS[li].feat || []).some(k => ['frog', 'sadm', 'f104'].includes(k))) continue; loadLevel(li, 7); newGame(); G.hintQ = []; G.hintSeen = {}; HINTS.missionStart();
    for (const k of ['frog', 'sadm', 'f104']) { if (!(UNLOCKS[li].feat || []).includes(k)) continue; n++; if (G.hintQ.some(q => q.text === HINT_TXT[k][1])) F.push('mission ' + (li + 1) + ' opens with the ' + k + ' alert'); if (!G.hintQ.some(q => q.title === HINT_TXT[k + 'Intro']?.[0])) F.push('mission ' + (li + 1) + ' does not introduce ' + k);
      G.hintQ = []; HINTS.add(k); if (G.hintQ.length !== 1) F.push('the ' + k + ' alert no longer shows when it happens'); } }
    if (n !== 3) F.push(n + ' of 3 found'); } finally { HINTS_OFF = off; newGame(); } return F; }"""

CHECKS['a Bear shot down after dropping its bomb is not reported as carrying it'] = r"""() => { const F = [], say = RADIO.say, pa = planeAA; try { for (const st of ['in', 'out']) { loadLevel(21, 77); newGame(); G.air = []; launchBear(true); const a = G.air.find(q => q.k === 'tu95'); let said = ''; RADIO.say = (w, t) => { said += t; };
    a.st = st; if (st === 'out') G.tsar = { x: a.tx, y: a.ty, z: 100, t: 1, T: BEAR.fall, vx: 0 }; planeAA = q => { q.down = true; }; updBear(a, 1 / 30); planeAA = pa; RADIO.say = say;
    if (!/Bear is down/.test(said)) F.push(st + ': nothing said'); if ((st === 'in') !== /went in with it/.test(said)) F.push(st + ': "' + said + '"'); if ((st === 'in') !== !G.bearAim) F.push(st + ': aim point ' + (G.bearAim ? 'kept' : 'cleared')); } }
  finally { RADIO.say = say; planeAA = pa; newGame(); } return F; }"""

CHECKS['a rerouting call names the road the column takes'] = r"""() => { const F = [], say = RADIO.say, rnd = Math.random, ps = pathStrength; let n = 0; try { for (const li of [11, 13, 19]) { loadLevel(li, 7); newGame(); if (!feat('divert') || BASE_PATHS < 2) continue; G.wave = 5;
    for (let weak = 0; weak < BASE_PATHS; weak++) for (const w of [0, 1]) { let said = ''; RADIO.say = (q, t) => { said += t; }; Math.random = () => w ? .55 : .1;   /* each of the two wordings */
      pathStrength = i => i === weak ? 0 : 100; const g = []; for (let i = 0; i < 40; i++) g.push([0, 't72', 1, 1, (weak + 1) % BASE_PATHS]);
      divertWave(g); Math.random = rnd; const want = ['north', 'south', 'third'][weak] || 'other', m = said.match(/(\w+?)(?:ern)? road/); n++; if (!m || m[1] !== want) F.push('mission ' + (li + 1) + ' road ' + (weak + 1) + ': "' + said + '"'); } } if (n < 12) F.push('only ' + n + ' calls checked'); }
  finally { RADIO.say = say; Math.random = rnd; pathStrength = ps; newGame(); } return F; }"""

CHECKS['the flames of a jet stay on its engines between two headings'] = r"""() => { const F = []; loadLevel(27, 7); newGame(); let n = 0;
  for (const k in REHEAT) { const set = SPR[k]; if (!set || !set.n || !set.pipes) continue; n++; const at = ang => { const L = []; drawReheat({ fillRect: (x, y) => L.push(x + ',' + y) }, { k, spr: k, x: 800, y: 500, ang, spd: 1e4, bombs: 0, next: 9, dropped: 99 }, set, k); return L.join(' '); };
    for (const i of [3, 16.45, 25.55]) { const a = i / set.n * TAU, d = Math.round(i) / set.n * TAU; const p = at(a); if (!p || p !== at(d)) { F.push(k + (p ? ': flames off the drawn body' : ': no flames')); break; } } }
  if (n < 8) F.push('only ' + n + ' jets looked at'); return F; }"""
CHECKS['the B-1B does not promise more warning than it gives'] = r"""() => { const F = [], say = RADIO.say; try { loadLevel(14, 7); newGame(); let said = '', t = 0; RADIO.say = (w, q) => { if (w === 'BONE 1') said += q; }; castNuke(900, 500); while (!(G.nukes || []).length && t < 30) { update(1 / 30); t += 1 / 30; }
  if (!said) F.push('nothing said'); if (t > 29) F.push('no detonation'); const W = { five: 5, ten: 10, fifteen: 15, twenty: 20, thirty: 30 }, m = said.match(/in (\w+) seconds/); if (m && W[m[1]] > t + 1) F.push('says ' + m[1] + ' seconds, lands after ' + t.toFixed(1)); }
  finally { RADIO.say = say; newGame(); } return F; }"""

CHECKS['a building site under a radio message can be picked'] = r"""() => { const F = [], sc = SCREEN; try { loadLevel(10, 7); newGame(); SCREEN = 'play'; G.paused = false; G.supply = 9999; G.hintQ = []; G.cards = []; UI.radioMin = false; UI.radioLog = false; UI.touch = false; UI.mx = UI.my = -99; UI.radioFade = 1; setZoom(1); let hit = null;
  const msg = () => { G.radio = [{ from: 'SABRE 3', src: 'scout', text: 'Column on the road, heading this way, and more behind them.', col: '#fff', t: 1, life: 99, started: true, at: [400, 400], pri: 1, slot: 1 }]; };
  const s = SLOTS[0]; msg(); draw(); draw(); const m = UI.prev.find(h => h.id === 'rad0'); if (!m) return ['no message on screen'];
  s[0] = wX(m.x + 100); s[1] = wY(m.y + m.h / 2); for (let i = 0; i < SLOTS.length; i++) if (i && dist(SLOTS[i][0], SLOTS[i][1], s[0], s[1]) < 200) SLOTS[i] = [-999, -999];
  onClick(sX(s[0]), sY(s[1])); if (!(G.menu && G.menu.kind === 'build' && G.menu.slot === 0)) F.push('the click did not open the site'); G.menu = null;
  const cx = CAM.x; onClick(m.x + 220, m.y + m.h / 2); if (G.menu) F.push('a click on the message away from the site opened it'); if (CAM.x === cx) F.push('the message no longer moves the map');
  } finally { SCREEN = sc; loadLevel(10, 7); newGame(); } return F; }"""

CHECKS['refugees on foot go round by the bridge'] = r"""() => { const F = []; let n = 0, over = 0; for (const li of [2, 3]) { loadLevel(li, 11); newGame(); if (!RIVERP) return ['no river in mission ' + (li + 1)];
    for (let k = 0; k < 12; k++) { CIV.reset(); CIV.t = 1e9; const q = pathAt(RIVERP, RIVERP.len * (.2 + k * .05)), y = q.y; let x = q.x; for (let d = 0; d < 200 && !(riverD(x, y) > 45); d += 4) { x = q.x + d; } if (riverWet(x, y) || y < 20 || y > WH - 20) continue;
      if (!riverCrossings().some(c => c.ends.some(e => dist(e[0], e[1], x, y) < 260))) continue; n++; CIV.R.push({ x, y, vx: -40, vy: 0, t: 0, ph: 0, pal: 0, ang: Math.PI }); let west = false; const p = CIV.R[0];
      for (let i = 0; i < 40 * 30 && !west; i++) { G.t += 1 / 30; CIV.update(1 / 30); riverGuard(); const r = nearestOnPath(RIVERP, p.x, p.y); if (riverWet(p.x, p.y)) { F.push('in the water'); break; } west = p.x < r.x - 24 || p.x < 0; } if (west) over++; } }
  if (n < 8) F.push('only ' + n + ' tried'); if (over < n * .8) F.push(over + ' of ' + n + ' got across'); CIV.reset(); newGame(); return F; }"""

CHECKS['fires, rotors and ships off the screen cost nothing close up'] = r"""() => { const F = []; loadLevel(LEVELS.findIndex(l => l.coast), 11); newGame(); const was = HD.cur, d0 = HD.d, c0 = HD.c, c = mkCanvas(400, 400).getContext('2d'); let n = 0; const real = c.fillRect; c.fillRect = function (...a) { n++; return real.apply(this, a); };
  try { HD.c = c; HD.d = 4; HD.cur = { cx: c, x0: 200, y0: 200, w: 100, h: 100 }; const at = x => { n = 0; drawFire(c, { x, y: 500, W: 30, D: 30, fire: 9, st: 'rubble' }); const f = n; n = 0; drawRotors(c, 'huey', x / 2, 250, 0, 1); const r = n; n = 0; bowFine(c, { k: 'dd', x, y: 500, ang: 0, vNow: 40 }); return [f, r, n]; };
    if (at(500).some(q => !q)) F.push('nothing drawn on the screen: ' + at(500)); if (at(1500).some(q => q)) F.push('drawn off the screen: ' + at(1500)); } finally { HD.cur = was; HD.d = d0; HD.c = c0; } newGame(); return F; }"""




CHECKS['refugees cost at most one life a wave in missions 1 to 4'] = r"""() => { const F = [], die = n => { for (let i = 0; i < n; i++) CIV.kill(null, 500, 500, 'crushed'); };
  for (const li of [0, 3, 4]) { loadLevel(li, 7); newGame(); const cap = li < 4, m = 'mission ' + (li + 1) + ' ', L = G.lives, lost = () => L - G.lives, want = (a, b, s) => { const w = cap ? a : b; if (lost() !== w) F.push(m + s + ': ' + lost() + ' lives lost, not ' + w); };
    G.wave = 0; die(2); G.wave = 1; die(2); want(1, 4, 'before and in wave 1'); G.wave = 2; die(3); want(2, 7, 'in wave 2'); if (G.civDead !== 7) F.push(m + 'counted ' + G.civDead + ' dead, not 7'); }
  loadLevel(0, 7); newGame(); if (G.civLifeWave !== undefined) F.push('the limit carries over to a new game'); return F; }"""

CHECKS['shells are aimed at men off the road, not at the road'] = r"""() => { const F = [], rnd = Math.random; try { let q = 5; Math.random = () => (q = q * 16807 % 2147483647) / 2147483647;
  loadLevel(15, 7); newGame(); G.supply = 1e6; for (let i = 0; i < SLOTS.length; i += 3) { const t = build(i, 'arty'); upgrade(t); upgrade(t); }
  const still = () => { G.spawns = []; G.spawning = false; G.countdown = 1e9; G.wave = 1; for (const t of G.towers) { t.thp = t.tmax; t.supT = 0; } }; still();
  for (let i = 0; i < 8; i++) spawnEnemy('hip', i % PATHS.length, 60 + i * 40);
  let n = 0, near = 0; const seen = new Set(); for (let i = 0; i < 90 * 30; i++) { update(1 / 30); still(); for (const p of G.proj) if (p.k === 'shell' && !seen.has(p)) { seen.add(p); n++; if (G.enemies.some(e => e.alive && !e.air && dist(p.x1, p.y1, e.x, e.y) < 60)) near++; } }
  if (n < 8) F.push('only ' + n + ' shells fired'); else if (near < n * .8) F.push('only ' + near + ' of ' + n + ' shells went near a man');
  /* walking across the fields: he is led, but not past the place he is going to */
  loadLevel(15, 7); newGame(); still(); const t = build(0, 'arty'), e = spawnEnemy('spz', 0, 200); e.x = t.x + 260; e.y = t.y; e.free = { t, sab: 0, done: 0, life: 50 }; for (let i = 0; i < 6; i++) update(1 / 30);
  const [ax, ay] = predict(e, 2); for (let i = 0; i < 60; i++) update(1 / 30); if (dist(ax, ay, e.x, e.y) > 25) F.push('two seconds ahead he is ' + Math.round(dist(ax, ay, e.x, e.y)) + ' px from where the guns expect him');
  const [bx, by] = predict(e, 60); if (dist(bx, by, t.x, t.y) > 40) F.push('led past the position he is walking to');
  const c = spawnEnemy('hip', 0, 60); an2Convert(c); c.an2.st = 'wait'; c.an2.wait = 99; c.an2.riders = [{ alive: true }]; c.air = false; c.x = t.x - 200; c.y = t.y; const [cx, cy] = predict(c, 2); if (dist(cx, cy, c.x, c.y) > 5) F.push('a Colt on the ground is missed by ' + Math.round(dist(cx, cy, c.x, c.y)) + ' px');
  const r = spawnEnemy('t72', 0, 300); update(1 / 30); const w = pathAt(r.P, r.d + r.cs * 2), ln = riverLane(w, r.lane), [rx, ry] = predict(r, 2); if (dist(rx, ry, w.x + w.nx * ln, w.y + w.ny * ln) > .01) F.push('a tank on the road is not led along it'); }
  finally { Math.random = rnd; newGame(); } return F; }"""

CHECKS['Dustoff does not leave a trench short of men for longer than usual'] = r"""() => { const F = [], rnd = Math.random; try { let q = 9; Math.random = () => (q = q * 16807 % 2147483647) / 2147483647;
  for (const hurtOnly of [false, true]) { loadLevel(8, 7); newGame(); G.supply = 1e6; G.wave = 1; const t = build(0, 'trench'), still = () => { G.spawns = []; G.spawning = false; G.countdown = 1e9; G.resupT = 1e9; }, run = s => { for (let i = 0; i < s * 30; i++) { update(1 / 30); still(); } }; still(); run(4);
    const so = t.soldiers[0], N = t.st.soldiers, m = hurtOnly ? 'wounded man: ' : 'dead man: '; launchHuey(t, 'dustoff'); const h = G.air.find(a => a.k === 'huey'); if (hurtOnly) so.hp = so.max * .3;
    let g = 0; while (h.st !== 'hover' && g++ < 900) { update(1 / 30); still(); } if (!hurtOnly) killSoldier(so); while (!h.aboard.length && g++ < 1200) { update(1 / 30); still(); }
    if (!h.aboard.includes(so)) { F.push(m + 'not taken aboard'); continue; }
    let s = 0; while (!so.alive && s < 60) { update(1 / 30); still(); s += 1 / 30; } if (s > t.st.respawn + .5) F.push(m + 'place empty for ' + s.toFixed(1) + ' s, normally ' + t.st.respawn);
    so.hp = so.max * .5; while (G.air.includes(h) && g++ < 3000) { update(1 / 30); still(); } if (t.soldiers.length !== N || t.soldiers.some(o => !o.alive || o.away)) F.push(m + 'the trench is not whole afterwards'); if (so.hp < so.max) F.push(m + 'the helicopter brought nobody fit back'); }
  /* a parachute squad gets no replacements: its men come back only by helicopter */
  loadLevel(8, 7); newGame(); G.wave = 1; const p = { type: 'para', st: { respawn: 1e9, soldiers: 1, hp: 80, dmg: 1, rate: 1, shoot: 1, leash: 1 }, x: 400, y: 400, rx: 400, ry: 400, soldiers: [] }; p.soldiers.push({ x: 400, y: 400, alive: false, away: true, hp: 0, max: 80, deadT: 1e9, target: null, cd: 1, ang: 0, walk: 0, i: 0, ox: 0, oy: 0, tower: p }); for (let i = 0; i < 900; i++) updTrench(p, 1 / 30); if (p.soldiers[0].alive) F.push('a paratrooper came back by himself'); }
  finally { Math.random = rnd; newGame(); } return F; }"""

CHECKS['the numbers stand still once the battle has ended'] = r"""() => { const F = [], sc = SCREEN, rnd = Math.random, P0 = JSON.stringify(PROGRESS); try { for (const r of ['lose', 'win']) { let q = 4; Math.random = () => (q = q * 16807 % 2147483647) / 2147483647;
    loadLevel(5, 7); newGame(); SCREEN = 'play'; G.supply = 1e5; for (let i = 0; i < 6; i++) build(i, ['th', 'trench', 'arty'][i % 3]); startWave(); for (let i = 0; i < 40 * 30; i++) update(1 / 30); G.lives = r === 'win' ? 20 : 0; G.endT = -1e9; endGame(r);
    const look = () => JSON.stringify([G.kills, G.killsBy, G.killsW, Math.round(G.dmgAll), G.supply, G.lives, G.wave, G.waveLog.length, G.civDead, G.lostTowers, (G.ev || []).length, G.towers.map(t => [t.kills, Math.round(t.dealt || 0), t.rank])]), a = look();
    for (let i = 0; i < 12; i++) spawnEnemy('inf', i % PATHS.length, 200 + i * 30); const spare = G.enemies.length; let died = 0; for (const e of G.enemies.slice(0, 3)) { hurt(e, 1e5, 'AP', 'x'); died++; }
    for (let i = 0; i < 40 * 30; i++) update(1 / 30); const b = look(); if (a !== b) F.push(r + ': ' + a.slice(0, 60) + ' became ' + b.slice(0, 60)); if (G.enemies.length >= spare) F.push(r + ': the battle behind the screen stopped'); }
    newGame(); const e = spawnEnemy('inf', 0, 200); hurt(e, 1e5, 'AP', 'x'); if (G.kills !== 1) F.push('a new battle does not count kills'); }
  finally { Math.random = rnd; SCREEN = sc; const o = JSON.parse(P0); for (const k in PROGRESS) if (!(k in o)) delete PROGRESS[k]; Object.assign(PROGRESS, o); saveProgress(PROGRESS); newGame(); } return F; }"""

CHECKS['a hovercraft going home finds the gap between the ships'] = r"""() => { const F = [], sc = SCREEN; try { for (const [li, ks, x] of [[28, [['bb', 971], ['lha', 1310]], 1036], [28, [['bb', 700]], 700], [26, [['dd', 700], ['lha', 1000], ['lst', 1300]], 1000]]) {
    loadLevel(li, 6); newGame(); SCREEN = 'play'; G.wave = 1; G.ships = []; G.navyPlan = {}; for (const [k, sx] of ks) spawnShip(k, { st: 'station', x: sx, stX: sx, y: laneY(sx) });
    const e = spawnEnemy('aist', 0, 0); e.x = x; e.y = coastY(x) + 6; e.ang = e.tang = -Math.PI / 2; e.hp = e.max = 1e9; e.aist = { st: 'out', bx: x, by: e.y, ox: x, q: [], ut: 0, t: 61 };
    let i = 0; for (; i < 90 * 30 && e.alive; i++) { update(1 / 30); G.spawns = []; G.spawning = false; G.countdown = 1e9; G.lives = 20; } if (e.alive) F.push('mission ' + (li + 1) + ': still there after 90 s at ' + Math.round(e.x) + ',' + Math.round(e.y)); } }
  finally { SCREEN = sc; newGame(); } return F; }"""

CHECKS['a position under its own fire, a missile or the Bear cannot be sold'] = r"""() => { const F = []; try { let t, far;
  const fresh = () => { loadLevel(20, 7); newGame(); G.sart = null; G.sairT = 1e9;   /* no strikes but the ones sent here */ G.supply = 1e6; G.wave = 3; t = build(0, 'aa'); far = null; for (let i = 1; i < SLOTS.length; i++) if (!far || dist(SLOTS[i][0], SLOTS[i][1], t.x, t.y) > dist(far.x, far.y, t.x, t.y)) { if (far) sell(far); far = build(i, 'trench'); } };
  const tryS = (x, name, want) => { const s0 = G.supply; G.menu = { tower: x }; const it = menuItems().items.find(i => i.id === 'sell'); if (it.ok !== want) F.push(name + ': the button says ' + (it.ok ? 'yes' : 'no')); sell(x); const sold = !G.towers.includes(x); if (sold !== want) F.push(name + (sold ? ': sold' : ': could not be sold')); if (!want && G.supply !== s0) F.push(name + ': money came back'); };
  fresh(); far.doomed = true; tryS(far, 'final protective fire', false); tryS(t, 'its neighbour', true);
  const frog = (x, y) => ({ x, y, t: 10, K: frogKind(), tw: t, said: 0 });
  fresh(); G.frogs = [frog(t.x + 10, t.y)]; tryS(far, 'a missile, far away', true); tryS(t, 'a missile', false); G.frogs[0].hit = true; tryS(t, 'the missile landed', true);
  fresh(); G.frogs = [frog(t.x + 160, t.y)]; tryS(t, 'a missile falling wide', true);
  for (const k of ['su25', 'su22', 'mig23']) { fresh(); launchSovJet(k, t, true); tryS(t, k, true); }   /* James: jets and artillery do not stop a sale */
  fresh(); G.awacsT = 0; G.bearAim = { x: t.x + 60, y: t.y }; tryS(t, 'the Bear', false); tryS(far, 'the Bear, far away', true); G.tsar = { x: t.x + 60, y: t.y, z: 130, t: 0, T: 7, vx: 0 }; G.bearAim = null; tryS(t, 'its bomb', false); G.tsar = null; tryS(t, 'the Bear gone', true);
  fresh(); launchRamx(t); tryS(t, 'the stealth fighter', true);
  fresh(); G.proj.push({ k: 'sshell', barrage: { t, hit: false } }); tryS(t, 'a barrage', true); G.proj = [];
  for (const k of ['frog', 'frogIntro']) if (/sell the position/i.test(HINT_TXT[k][1])) F.push('the field manual still says to sell'); }
  finally { newGame(); } return F; }"""

CHECKS['upgrading a call-in makes it ready at once'] = r"""() => { const F = []; try { loadLevel(20, 7); newGame(); for (const id in ABIL_LV) { G.supply = 1e6; if (!(id in G.abilLv)) continue; G.abil[id] = 50; if (upgradeAbil(id) && G.abil[id] !== 0) F.push(id + ' still has ' + G.abil[id] + ' s to wait'); } } finally { newGame(); } return F; }"""
CHECKS['the radio says what really killed a refugee: a mine, a vehicle blowing up, a shell or a tank'] = r"""() => { const F = [], say = RADIO.say, R = Math.random; let q = 0; const heard = [];
  try { RADIO.say = (f, t) => { if (/refugee|civilian|families/i.test(t)) heard.push(t); };
    const go = (how, act) => { for (const seat of ['foot', 'car']) for (q of [0, .4, .8]) { loadLevel(12, 7); newGame(); SCREEN = 'play'; G.wave = 1; G.enemies = []; G.mines = []; CIV.reset(); heard.length = 0; const P = PATHS[0], d = P.len * .4, c = pathAt(P, d);
        const e = spawnEnemy('t72', 0, d); e.x = c.x; e.y = c.y; if (seat === 'foot') CIV.R.push({ x: c.x + 24, y: c.y, vx: 0, vy: 0, t: 0, ph: 0, pal: 0, ang: 0 }); else CIV.L.push({ k: 'car', st: 'drive', x: c.x + 10, y: c.y, nx: 0, ny: 1, lane: 1 });
        Math.random = () => q; try { act(c, e); } finally { Math.random = R; } const t = heard[0]; if (!t) F.push(how + ', ' + seat + ': nothing said'); else if (!CIV.SAID[how].includes(t)) F.push(how + ', ' + seat + ': "' + t + '"'); } };
    go('mine', c => { G.mines.push({ x: c.x, y: c.y, t: 0, dmg: 680 }); updMines(1 / 30); });
    go('wreck', (c, e) => hurt(e, 1e6, 'AT', 'gun'));
    go('shell', c => { G.enemies = []; FX.explode(c.x, c.y, 1.6, {}); });
    if (CIV.SAID.mine.concat(CIV.SAID.wreck).some(t => /round|fire/i.test(t))) F.push('a mine or a wreck is called gunfire');
  } finally { RADIO.say = say; Math.random = R; } return F; }"""
CHECKS['pop-up cards fit what is happening, and the way you play'] = r"""() => { const F = [], off = HINTS_OFF, th = UI.touch, card = k => { G.hintQ = []; G.hintSeen = {}; HINTS.add(k); return G.hintQ[0] ? G.hintQ[0].title + ': ' + G.hintQ[0].text : ''; }; HINTS_OFF = false; try {
    loadLevel(2, 7); newGame(); if (!/one life/.test(card('civilians'))) F.push('mission 3 civilians: ' + card('civilians')); loadLevel(6, 7); newGame(); if (!/Every one killed/.test(card('civilians'))) F.push('mission 7 civilians: ' + card('civilians'));
    const bm = /mission (\d+)/i.exec(THREAT.bmp); if (bm && +bm[1] !== firstLevelWith('feat', 'flank') + 1 || !/drop their riflemen early/.test(THREAT.bmp)) F.push('the BMP card names the wrong mission');
    loadLevel(15, 7); newGame(); for (const [job, re] of [['recon', /photographing/], ['hunt', /Sentry/]]) { G.hintQ = []; G.hintSeen = {}; launchFoxbat(job, { x: 300, y: 300 }, true); const q = G.hintQ.find(h => /Foxbat/.test(h.title)); if (!q || !re.test(q.text)) F.push('Foxbat ' + job + ': ' + (q && q.text)); }
    for (const [k, re] of [['an2', /An-2/], ['spz', /Hip/], ['skyhelo', /Black Hawk/], ['skyhook', /balloon/], ['towerLost', /build on the same ground/]]) if (!re.test(card(k))) F.push(k + ': ' + card(k));
    for (const t of [true, false]) { UI.touch = t; for (const k in HINT_TXT) { const c = card(k); if (t && /\bclick\b|\(key \d/i.test(c)) F.push('on a touchscreen: ' + c.slice(0, 60)); } if (!t && !/key 3/.test(card('mines'))) F.push('the key is gone with a keyboard'); }
  } finally { HINTS_OFF = off; UI.touch = th; newGame(); } return F; }"""

# James, 28 Dec: a Hind setting down its squad can be hit by everything on the ground; in the air, only by air defence and Bradleys.
CHECKS['a Hind landing troops can be hit from the ground'] = r"""() => { const F = [], rnd = Math.random; try { let q = 5; Math.random = () => (q = q * 16807 % 2147483647) / 2147483647;
  const fight = (what, lands) => { loadLevel(9, 7); newGame(); for (const f of ['stingerCall', 'f15', 'hornet', 'fow']) UNL.feat.delete(f); G.hintQ = []; G.supply = 1e6; G.spawns = []; G.spawning = false; G.countdown = 1e9; G.wave = 1; const P = PATHS[0];
    let i = -1, bd = 1e9; SLOTS.forEach((s, k) => { const n = nearestRoad(s[0], s[1]); if (n.path === 0 && n.s > P.len * .2 && n.s < P.len * .75 && n.d < bd) { bd = n.d; i = k; } });
    const at = nearestRoad(SLOTS[i][0], SLOTS[i][1]).s;
    if (what !== 'shell' && what !== 'jeep') { const [type, br, lv] = what, t = build(i, type); t.level = lv; t.branch = br; refreshTower(t); if (type === 'trench') { const p = pathAt(P, at); t.rx = p.x; t.ry = p.y; for (const so of t.soldiers) { so.x = p.x; so.y = p.y; } } t.built = 99; }
    const e = spawnEnemy('hind', 0, at, 0, P); G.packs = []; e.pack = null; e.aaAware = false; e.hp = e.max = 1e5; e.fireT = e.atCd = e.rkCd = 1e9; e.drop = lands ? { at, n: 5, k: 0, dt: 0, t: -1 } : null;
    let low = 0, high = 0, shelled = false; for (let k = 0; k < 30 * 6; k++) { G.enemies = G.enemies.filter(o => o === e); if (!lands) e.d = at; const was = e.hp, z = e.zt ?? 34; update(1 / 30);
      if (what === 'shell' && !shelled && (!lands || (e.zt ?? 34) < 12)) { shelled = true; splash(e.x, e.y, 60, 100, 'HE', 'arty'); }
      const lost = was - e.hp; if (z < 20) low += lost; else high += lost; }
    return [low, high]; };
  for (const [name, w] of [['riflemen', ['trench', null, 1]], ['MILAN trench', ['trench', 'A', 4]], ['M60 trench', ['trench', 'B', 4]], ['TOW vehicle', ['th', null, 1]], ['Abrams', ['th', 'A', 4]], ['a shell burst', 'shell']]) {
    const [low] = fight(w, true), [a, b] = fight(w, false); if (!(low > 0)) F.push(name + ' cannot hit it while it lands'); if (a + b > 0) F.push(name + ' hits it in flight'); }
  const [v] = fight(['aa', null, 1], true); if (!(v > 0)) F.push('a Vulcan cannot hit it while it lands');
  } finally { Math.random = rnd; newGame(); } return F; }"""


# James, 29 Dec: "The dz should be more expensive but include one random special forces person"
CHECKS['a new Drop Zone costs 230 and one man, any of them, comes with it'] = r"""() => { const F = [], seen = new Set(), wait = s => { for (let i = 0; i < s * 30; i++) { G.countdown = 1e9; update(1 / 30); } };
  try { for (let i = 0; i < 24; i++) { loadLevel(12, 7); newGame(); SCREEN = 'play'; HINTS_OFF = true; G.countdown = 1e9; G.supply = 1000; const t = build(0, 'dz'), s0 = G.supply; if (s0 !== 770) return ['cost ' + (1000 - s0)]; G.menu = 'open'; wait(3); const o = G.ops || []; if (o.length !== 1 || o[0].home !== t) return [o.length + ' men came']; if (G.supply !== s0) return ['he was charged for']; if (G.menu !== 'open') return ['his landing shut the menu']; seen.add(o[0].kind); if (sellValue(t) > 66) return ['sells for ' + sellValue(t) + ': men on the cheap']; wait(3); if (G.ops.length !== 1) return ['a second man came']; }
    if (seen.size !== 3) F.push('only ever ' + [...seen]);
    newGame(); G.supply = 1000; G.countdown = 1e9; const t = build(0, 'dz'); recruitOp(t, 'gb'); const s1 = G.supply; wait(3); if (G.ops.length !== 1 || G.supply !== s1 + DZ_GIFT) F.push('a place already filled: ' + [G.ops.length, G.supply - s1]);
  } finally { newGame(); } return F; }"""


# James, 28 Dec: "credit it to the drop Zone". Every weapon a specialist fires or calls in, and his partisans', counts for the base that sent him
CHECKS['what the Special Forces do counts for their Drop Zone'] = r"""() => { const F = [], put = (k, x, y) => { const e = spawnEnemy(k, 0, 300); if (x !== undefined) { e.x = x; e.y = y; } return e; };
  try { loadLevel(22, 7); newGame(); SCREEN = 'play'; HINTS_OFF = true; G.supply = 1e6; const t = build(0, 'dz'); upgrade(t); upgrade(t); for (const k of ['fo', 'fac', 'gb']) recruitOp(t, k); const [fo, fac, gb] = G.ops;
    if (!fo || !fac || !gb) return ['three men did not go out']; const q = pathAt(PATHS[0], PATHS[0].len * .5), z0 = t.kills || 0;
    /* each order in turn: every shell, bomb and aircraft it sends must name the base */
    const who = o => { const s = o.strike || o; return s.dz || (s.S && s.S.dz); }, order = (name, f) => { TIMERS.length = 0; G.proj = []; G.air = []; f(); for (const T of TIMERS.splice(0)) T.fn(); const l = G.proj.filter(p => p.owner).map(p => p.owner).concat(G.air.filter(a => a.fac || a.S)); if (!l.length) F.push(name + ' sent nothing'); if (l.some(o => who(o) !== t)) F.push(name + ' is not counted'); };
    const mob = () => { G.enemies = []; for (let i = 0; i < 6; i++) put('bmp', q.x + i * 4, q.y); return put('t72', q.x, q.y); }; mob(); fo.x = fac.x = gb.x = q.x; fo.y = fac.y = gb.y = q.y + 90;
    order('rockets', () => foMLRS(fo, q)); order('Copperhead', () => { fo.cph = 3; mob(); foCopperhead(fo); }); order('guns', () => { const r = Math.random; Math.random = () => .9; try { fo.cd = 0; fo.fm = 0; mob(); updFO(fo, .1); } finally { Math.random = r; } });
    order('Phantoms', () => launchF4(fac, mob())); order('Starfighters', () => launchF104(q.x, q.y, 2, fac.dz)); order('Arc Light', () => { G.towers.forEach(p => { p.x = 60; p.y = 60; }); fac.x = fac.y = 900; facArcLight(fac, mob()); });
    /* the men themselves, their partisans and mines: real kills, on the base and in the record */
    const kill = (name, by) => { const e = put('inf'), k = t.kills || 0, d = t.dealt || 0; LASTBY = by; hurt(e, 1e4, 'SA', 'sol'); LASTBY = null; if ((t.kills || 0) !== k + 1 || !((t.dealt || 0) > d)) F.push(name + ' is not counted'); };
    kill('a Green Beret', { strike: { k: 'gb', dz: gb.dz } }); G.enemies = []; const p = { x: q.x, y: q.y + 20, cd: 0, rpg: 0, alive: true }, v = put('inf', q.x, q.y); v.hp = 1; let k = t.kills; for (let i = 0; i < 40 && v.alive; i++) { p.cd = 0; pgFight(gb, p, .1); } if (v.alive || t.kills !== k + 1) F.push('partisans are not counted');
    G.enemies = []; G.mines = [{ x: q.x, y: q.y, t: 0, dmg: 1e5, pg: true, dz: gb.dz }]; k = t.kills; put('bmp', q.x, q.y); updMines(.01); if (t.kills !== k + 1) F.push('a partisan charge is not counted');
    G.enemies = []; G.apm = [{ t: null, x: q.x, y: q.y, r: 18, n: 2, cd: 0, partisan: true, dz: gb.dz }]; k = t.kills; put('inf', q.x, q.y); updWireMines(.01); if (t.kills !== k + 1) F.push('partisan mines are not counted');
    /* but your own call-ins are not, and nor is the garrison of OP Alpha */
    k = t.kills; const e = put('inf'); LASTBY = { strike: { k: 'a10' } }; hurt(e, 1e4, 'SA', 'a10'); LASTBY = null; if (t.kills !== k) F.push('your own A-10 is counted for the Drop Zone'); if (!(G.killsW.Partisans > 0)) F.push('partisans are gone from the list of weapons');
    if (/faster/.test(towerInfo0(Object.assign({}, t, { rank: 2 })).lines.join())) F.push('the Drop Zone is promised faster fire');
  } finally { LASTBY = null; newGame(); } return F; }"""


CHECKS['A resupply Huey arriving from any side reaches its landing spot'] = r"""() => { loadLevel(25, 5); newGame(); G.supply = 1e6; const t = build(0, 'trench'), F = []; let stuck = 0; const ha = hueyArrive; hueyArrive = () => {};
  try { for (let r = 20; r <= 300; r += 40) for (let k = 0; k < 24; k++) { const a = { k: 'huey', x: t.x + r, y: t.y, hx: t.x, hy: t.y, ang: k / 24 * TAU, st: 'in', z: 40, rot: 0, trip: 1, aboard: [], tgt: t };
    for (let i = 0; i < 30 * 30 && a.st === 'in'; i++) { G.t += 1 / 30; updHuey(a, 1 / 30); } if (a.st === 'in') stuck++; }
  if (stuck) F.push(stuck + ' of 192 circle it for ever'); } finally { hueyArrive = ha; newGame(); } return F; }"""


CHECKS['An AC-130 called in anywhere on the map reaches its orbit'] = r"""() => { loadLevel(29, 5); newGame(); const bad = []; let n = 0;
  for (let x = 40; x < WW; x += 90) for (let y = 40; y < WH; y += 90) { G.air = []; G.wx = 'clear'; G.abilLv.para = 3; castSpectre(x, y); const a = G.air.find(a => a.k === 'ac130'); if (!a) return ['no AC-130 came']; n++;
    for (let i = 0; i < 30 * 40 && a.st === 'in'; i++) updSpectre(a, 1 / 30); if (a.st === 'in') bad.push(x + ',' + y); }
  newGame(); return bad.length ? [bad.length + ' of ' + n + ' never get there, such as ' + bad.slice(0, 3).join(' ')] : []; }"""

CHECKS['the radio does not say the road twice'] = r"""() => { const F = [], say = RADIO.say, rnd = Math.random; let n = 0; try { loadLevel(9, 7); newGame(); G.supply = 1e6; const P = PLACES.filter(p => /^on the /.test(p[0]));
  for (const ty of ['trench', 'arty']) { const t = build(ty === 'trench' ? 0 : 1, ty); for (const p of P) for (const r of [.01, .34, .5, .99]) { let said = ''; RADIO.say = (w, x) => { said += x; }; t.engWave = -1; t.said = {}; const e = spawnEnemy('inf', 0, 300); e.x = p[1]; e.y = p[2]; Math.random = () => r; CHAT.engage(t, e); Math.random = rnd; RADIO.say = say; if (said) n++; if (/the road on the/.test(said)) F.push(said); } }
  const one = roadOnce(['Your box is the road on the southern road.'])[0]; if (one !== 'Your box is on the southern road.') F.push(one); if (!P.length || n < 4) F.push('only ' + n + ' lines heard'); }
  finally { RADIO.say = say; Math.random = rnd; newGame(); } return F; }"""

CHECKS['every newspaper comes out the morning after its battle'] = r"""() => { const F = []; try { for (let li = 0; li < LEVELS.length; li++) { loadLevel(li, 7); newGame(); makePaper('win'); const d = +/^(\d+) /.exec(LEVELS[li].date)[1], m = /(\d+) \w+ \d{4}$/.exec(G.paper.date); if (!m || (+m[1] !== d + 1 && +m[1] !== 1)) F.push('mission ' + (li + 1) + ' fought ' + LEVELS[li].date + ', paper dated ' + G.paper.date); } } finally { G.paper = null; loadLevel(0, 7); newGame(); } return F; }"""

CHECKS['the card about columns switching roads waits for a map with two roads'] = r"""() => { const li = UNLOCKS.findIndex(u => (u.feat || []).includes('divert')); loadLevel(li, 7); const n = BASE_PATHS; loadLevel(0, 7); newGame(); return n > 1 ? [] : ['mission ' + (li + 1) + ' has ' + n + ' road']; }"""

CHECKS['the briefing is printed large enough to read'] = r"""() => { const F = [], sc = SCREEN; try { for (let li = 0; li < LEVELS.length; li++) { loadLevel(li, 7); newGame(); drawBrief(); const m = UI.briefFs; if (m < (li ? 15 : 18)) F.push('mission ' + (li + 1) + ': size ' + m); if (UI.briefEnd > 572) F.push('mission ' + (li + 1) + ' runs into the buttons'); } } finally { SCREEN = sc; loadLevel(0, 7); newGame(); } return F; }"""

CHECKS['weapon names in the resupply call are written properly'] = r"""() => Object.keys(RESUP_W).filter(k => !RESUP_SAY[k] || !/^(M\d|LAW|heavy w)/.test(RESUP_SAY[k]))"""

CHECKS['no card opens over the start of a battle because of where DEPLOY was pressed'] = r"""() => { const F = []; const t0 = UI.touch, sc = SCREEN; try { loadLevel(2, 7); newGame(); SCREEN = 'brief'; UI.mx = 1100; UI.my = 622; draw(); draw(); draw(); SCREEN = 'play'; draw(); draw(); draw(); if (!UI.hover || UI.hover.id !== 'mm') F.push('the overview map is no longer under DEPLOY'); if (UI.infoB) F.push('a card is open');
  UI.mx += 4; draw(); draw(); draw(); if (!UI.infoB) F.push('and none opens when the pointer moves'); const inf = UI.hover && UI.hover.info; UI.touch = true; draw(); draw(); draw(); const x = UI.hover && UI.hover.info; if (x && /mouse|WASD|Click/.test(JSON.stringify(x))) F.push('mouse and keys on a touch screen'); } finally { UI.touch = t0; UI.mx = UI.my = -1; UI.hover = null; SCREEN = sc; loadLevel(0, 7); newGame(); } return F; }"""

# 29 Dec: skirts, hatches and grilles thinner than a 10 cm block never drew at all on several models (T-72, M1, Hind)
# Shapes, not only sizes (James, 30 Dec: "Are there any other units with similar issues?", after the Bear): wing sweep and tail width against published figures
CHECKS['wings are swept, and tails as wide, as the real ones'] = r"""() => { const F = []; const at = (B, f, side, back) => { const j = Math.round(B.ny / 2 + side * f * B.ny / 2); for (let i = B.nx - 1; i >= 0; i--) if (B.Hm[j * B.nx + i] >= 0) return [i, j]; return null; };
  /* leading edge between two places along the half span clear of engines and tanks: C-141 25 degrees at the quarter chord, so about 28 in front; MiG-25 41 to 42.5; MiG-27 spread, 16; Tu-95 35 to 37 */
  for (const [k, want, a, b] of [['c141', 28, .66, .86], ['mig25', 42, .74, .92], ['mig23', 16, .5, .92], ['tu95', 36, .62, .85], ['b52', 36, .72, .8]]) { const B = trim(vxBaked(SPR[k], 0)); for (const s of [-1, 1]) { const p = at(B, a, s), q = at(B, b, s), g = Math.atan2(p[0] - q[0], Math.abs(q[1] - p[1])) * 180 / Math.PI; if (Math.abs(g - want) > 4) F.push(k + ' is swept ' + g.toFixed(0) + ' degrees, not ' + want); } }
  /* tailplane, metres */
  for (const [k, want] of [['b52', 16.95], ['e3', 13.92]]) { const B = trim(vxBaked(SPR[k], 0)); let lo = 1e9, hi = -1; for (let j = 0; j < B.ny; j++) for (let i = 0; i < B.nx * .1; i++) if (B.Hm[j * B.nx + i] >= 0) { lo = Math.min(lo, j); hi = Math.max(hi, j); } const m = (hi - lo + 1) * VX_RES; if (Math.abs(m / want - 1) > .05) F.push(k + ' has a tail ' + m.toFixed(1) + ' m wide, not ' + want); }
  /* the Sentry's dome is 9.1 m across, black, with a white band */
  { const B = trim(vxBaked(SPR.e3, 0)), top = B.Hm.reduce((a, h) => Math.max(a, h), 0), lum = c => ((c & 255) + (c >> 8 & 255) + (c >> 16 & 255)) / 3; let lo = 1e9, hi = -1, dark = 0, n = 0; const lim = top * .78; for (let j = 0; j < B.ny; j++) for (let i = Math.round(B.nx * .2); i < B.nx * .5; i++) if (B.Hm[j * B.nx + i] > lim) { lo = Math.min(lo, j); hi = Math.max(hi, j); n++; if (lum(B.Cm[j * B.nx + i]) < 90) dark++; } const m = (hi - lo + 1) * VX_RES; if (Math.abs(m - 9.14) > .6) F.push('the dome is ' + m.toFixed(1) + ' m across'); if (dark / n < .6 || dark / n > .95) F.push('dark part of the dome: ' + (dark / n).toFixed(2)); }
  function trim(B) { let a = 1e9, b = -1, c = 1e9, d = -1; for (let j = 0; j < B.ny; j++) for (let i = 0; i < B.nx; i++) if (B.Hm[j * B.nx + i] >= 0) { a = Math.min(a, i); b = Math.max(b, i); c = Math.min(c, j); d = Math.max(d, j); } const nx = b - a + 1, ny = d - c + 1, Hm = new Float32Array(nx * ny), Cm = new Uint32Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { Hm[j * nx + i] = B.Hm[(j + c) * B.nx + i + a]; Cm[j * nx + i] = B.Cm[(j + c) * B.nx + i + a]; } return { nx, ny, Hm, Cm }; }
  return F; }"""

# 30 Dec: the page took twice as long to open, because every aircraft was filled in block by block only to learn its size, and each wing asked its whole outline at every block
CHECKS['a model is only measured, not filled in, when the page opens; a wing outline worked out by rows is the same outline'] = r"""() => { const F = [], fill = Vox.prototype.fill; let done = 0;
  const P = [[-3.1, 0], [-3.1, 4.2], [.4, 9.7], [2.2, 9.7], [5.3, 1.1], [3, 0]], f = rowPoly(P); for (let y = -1; y < 11; y += .1) for (let x = -4; x < 6; x += .1) if (f(x, y) !== inPoly(x, y, P)) { F.push('outline differs at ' + x.toFixed(1) + ', ' + y.toFixed(1)); return F; }
  Vox.prototype.fill = function (...a) { if (!this.q) done++; return fill.apply(this, a); };
  try { for (const k of ['a10', 'b52', 'e3', 'tu95', 'lynx']) { done = 0; const s = vxSet(SPR[k].make); if (done) F.push(k + ': ' + done + ' parts filled in only to measure it'); const V = SPR[k].make(0), e = Math.hypot(Math.max(-V.x0, V.x0 + V.nx * VX_RES), Math.max(-V.y0, V.y0 + V.ny * VX_RES)); if (s.S !== Math.ceil(e * 2 * VX_PPM) + 4) F.push(k + ' measured wrong: ' + s.S); } } finally { Vox.prototype.fill = fill; } return F; }"""

CHECKS['every part of a model draws something'] = r"""() => { const F = new Set(), fill = Vox.prototype.fill, seen = new Set(); let cur = '';
  Vox.prototype.fill = function (a, b, c, d, e, f, t, col) { let h = 0; const r = fill.call(this, a, b, c, d, e, f, t, typeof col === 'function' ? (x, y, z) => { h++; return col(x, y, z); } : () => { h++; return col; });
    if (!h && Math.max(b - a, d - c, f - e) > .3) F.add(cur + ' ' + [a, b, c, d, e, f].map(v => +v.toFixed(2)).join(' ')); return r; };
  const walk = (v, p, n) => { if (!v || typeof v !== 'object' || n > 3 || seen.has(v)) return; seen.add(v);
    if (v.vox) { if (v.ruin || v.char) return; cur = p; try { v.make(0); } catch (e) { F.add(p + ' ' + e.message); } return; } for (const k in v) if (k !== 'art') walk(v[k], p + '.' + k, n + 1); };
  try { for (const k in SPR) walk(SPR[k], k, 0); } finally { Vox.prototype.fill = fill; } return [...F]; }"""

CHECKS['the shared finish and fittings'] = r"""() => { const F = [], src = vxFinish + '' + vxWorn + Object.values(KIT).filter(f => typeof f === 'function').join('') + manKit + manHat + shipHelo + shipRust;
  if (/Math\.random|fxRand|\brand\(|\brandi\(|\bpick\(/.test(src)) F.push('they use the game random numbers');
  const top = V => { let n = 0; for (const c of V.c) if (c) n++; return n; }, a = new Vox(-1, 1, -1, 1, 3), b = new Vox(-1, 1, -1, 1, 3); KIT.man(a, 0, 0, 1); KIT.bare = true; KIT.man(b, 0, 0, 1); KIT.bare = false;
  if (!top(a)) F.push('no crewman in an open hatch'); if (top(b)) F.push('a crewman stands in the hatch of a wreck');
  /* worn, not repainted: the shape stays, and the colour stays near the maker's */
  for (const kind of ['veh', 'air', 'sea']) { const V = SPR.t72.hull.make(0), W = vxWorn(SPR.t72.hull.make(0), kind); let d = 0, n = 0; for (let i = 0; i < V.c.length; i++) { if (!V.c[i] !== !W.c[i]) { F.push(kind + ' changes the shape'); break; } if (V.c[i]) { n++; d += Math.abs(lum(V.c[i]) - lum(W.c[i])); } } if (d / n > .1) F.push(kind + ' changes brightness by ' + (d / n).toFixed(2)); }
  for (const k of ['sol', 'crewN']) if (SPR[k].fin) F.push(k + ': men are not weathered like steel'); if (SPR.t72.hull.fin !== 'veh' || SPR.a10.fin !== 'air' || SPR.dd.fin !== 'sea') F.push('a model has the wrong finish'); return F; }"""


# James, 29 Dec: "Yes, Huey's should use door gunners but dust off shouldn't"
CHECKS['Huey door gunners shoot at soldiers, Dustoff does not'] = r"""() => { const F = []; loadLevel(8, 11);
  const go = (more, type, dx, dy, ang = 0) => { newGame(); FOW.on = false; G.enemies = []; G.towers = []; spawnEnemy(type, 0, 500); const e = G.enemies[0], a = Object.assign({ k: 'huey', x: e.x - dx, y: e.y - dy, ang, z: 16, rot: 0, st: 'hover', hov: 9 }, more); G.air = [a]; const h = e.hp; for (let i = 0; i < 180 && e.alive; i++) { G.t += 1 / 30; hueyGuns(a, 1 / 30); } return { lost: h - Math.max(0, e.alive ? e.hp : 0), a }; };
  for (const m of ['resup', 'troops', 'eng']) { const r = go({ mission: m }, 'inf', 0, 90); if (r.lost < 40) F.push(m + ' Huey: a rifleman lost only ' + r.lost); if (!r.a.kills) F.push(m + ' Huey: the kill is not counted'); }
  if (go({ mission: 'dustoff', med: true }, 'inf', 0, 90).lost) F.push('Dustoff opened fire'); if (go({ mission: 'ammo', howLift: 'ammo' }, 'inf', 0, 90).lost) F.push('Dustoff 1-3, with shells for the howitzer, opened fire'); if (go({ evac: true, med: true }, 'inf', 0, 90).lost) F.push('a Huey fetching civilians opened fire');
  if (!go({ mission: 'troops' }, 'inf', 0, -90).lost) F.push('the left-hand gun is silent'); if (go({ mission: 'troops' }, 'inf', 90, 0).lost) F.push('it fired through its own nose');
  if (go({ mission: 'troops' }, 'inf', 0, 190).lost) F.push('it fired too far'); if (go({ mission: 'troops' }, 't72', 0, 90).lost) F.push('it fired at a tank');
  loadLevel(8, 11); newGame(); G.wave = 1; const med = SPR.hueyMed.make(0), arm = SPR.huey.make(0), wide = V => { let m = 0; for (let j = 0; j < V.ny; j++) for (let i = 0; i < V.nx; i++) for (let k = 0; k < V.nz; k++) if (V.c[(k * V.ny + j) * V.nx + i]) { m = Math.max(m, Math.abs(V.y0 + (j + .5) * VX_RES)); break; } return m; }; if (wide(arm) < wide(med) + .5) F.push('no guns drawn on the armed Huey'); newGame(); return F; }"""


CHECKS['wounded men do not wade a river to their helicopter'] = r"""() => { const F = [];
  /* 29 Dec, test/rivers.py: riflemen ran straight through the Elbe to a Huey on the other bank */
  loadLevel(28, 1); newGame(); SCREEN = 'play'; G.supply = 1e5; const t = build(0, 'trench'), so = t.soldiers[0]; let at = null;
  for (let s = 200; s < RIVERP.len - 200 && !at; s += 20) { const r = pathAt(RIVERP, s), w = 8 * RIVER_K + 50, nx = -Math.sin(r.ang), ny = Math.cos(r.ang); if (nearestRoad(r.x, r.y).d > 130) at = [[r.x + nx * w, r.y + ny * w], [r.x - nx * w, r.y - ny * w]]; }
  if (!at) return ['no stretch of river to test'];
  const go = (hx, hy) => { for (const m of t.soldiers) { m.board = false; m.hp = m.max; } so.alive = true; so.away = false; so.hp = 1; so.x = at[0][0]; so.y = at[0][1]; hueyArrive({ tgt: t, med: true, trip: 1, hx, hy: hy - 16 }); return !!so.board; };
  if (go(...at[1])) F.push('he runs through the water'); if (!go(at[0][0] + 6, at[0][1])) F.push('he does not board on his own bank');
  newGame(); return F; }"""

# 29 Dec: the V-80's card said "Bort 011" with 010 painted on it, and long icons ran into each other in the kill list
CHECKS['V-80 number and kill-list icons'] = r"""() => { const F = []; loadLevel(22, 11); newGame();
  for (let i = 0; i < 12; i++) { const id = sovUnit('v80').id; if (id !== 'Bort 010') { F.push('the card says ' + id + ', the paint says 010'); break; } }
  G.killsBy = { t72: 1, v80: 1, hind: 1, bmp: 1, tos: 1 }; const real = ctx.drawImage, box = [];
  ctx.drawImage = function (im, x, y, w) { const m = ctx.getTransform(), W = w || im.width; box.push([m.e + x * m.a, m.e + (x + W) * m.a]); };
  try { drawKillRow(400); } finally { delete ctx.drawImage; if (ctx.drawImage !== real) ctx.drawImage = real; }
  const n = Object.keys(G.killsBy).length, b = box.slice(0, 99).filter(q => q[1] - q[0] > 8).sort((p, q) => p[0] - q[0]); if (b.length < n) F.push('only ' + b.length + ' icons drawn');
  for (let i = 1; i < b.length; i++) if (b[i][0] < b[i - 1][1] - .5) { F.push('kill icons overlap by ' + Math.round(b[i - 1][1] - b[i][0])); break; }
  return F; }"""


# 30 Dec, overnight review of build 210
CHECKS['the card on an enemy says what he is'] = r"""() => { const F = []; loadLevel(20, 1); newGame(); SCREEN = 'play'; G.wave = 5; let s = null; for (let i = 0; i < 30 && !(s && s.svd); i++) s = spawnEnemy('inf', 0, 300); if (!s.svd) return ['no sniper came'];
  const text = e => { const c = enemyCard(e); return [c.title, ...c.lines, c.desc].join(' | '); }; if (!/Sniper/.test(text(s)) || !/Dragunov/.test(text(s)) || /RPG/.test(text(s))) F.push('sniper: ' + text(s)); if (!/Motor Rifleman/.test(text(spawnEnemy('inf', 0, 300)))) F.push('a rifleman is no longer one');
  for (const k in EDEF) if (k !== 'svd') { const t = text(spawnEnemy(k, 0, 300)); if (/\b0 li|\b1 lives|undefined|NaN/.test(t)) F.push(k + ': ' + t); } newGame(); return F; }"""
CHECKS['every helicopter of ours has its own rotor beat'] = r"""() => { const F = []; loadLevel(20, 1); newGame(); SCREEN = 'play'; let got; const no = { setTargetAtTime() { } }, L = () => ({ g: { gain: no }, off: true, o: { frequency: no }, lfo: { frequency: no } }), S = Object.create(AU);
  Object.assign(S, { ctx: { currentTime: 0 }, on: true, loops: { track: L(), wheel: L(), wind: L(), rotS: L(), rotN: { g: { gain: no }, lfo: { frequency: { setTargetAtTime: v => got = v } } } }, setLoop() { }, extraTick: null, sceneTick() { } });
  const seen = {}; for (const k of ['huey', 'uh60', 'apache', 'mh6', 'ch53', 'gazelle', 'lynx', 'puma']) { got = undefined; G.air = [{ k, x: WW / 2, y: WH / 2, st: 'in' }]; S._lpAcc = 1; S.loopTick(.1); if (!(got > 0)) F.push(k + ' has none'); seen[k] = got; } G.air = []; return F; }"""

CHECKS['partisans and Green Berets are heard when they shoot; our helicopters do not arrive like jets'] = r"""() => { const F = []; loadLevel(20, 1); newGame(); SCREEN = 'play'; const said = [], was = {}; for (const k of ['rifle', 'missile', 'jet']) { was[k] = AU[k]; AU[k] = (x, a) => said.push(k + (typeof a === 'string' ? ':' + a : '')); }
  try { const q = pathAt(PATHS[0], 500), e = spawnEnemy('inf', 0, 500), o = { pg: 'heim', kind: 'gb', num: 1, heat: 0, dz: null }; e.x = q.x; e.y = q.y; e.vis = true; pgFight(o, { x: q.x + 20, y: q.y, cd: 0, rpg: 0 }, .1); if (!said.includes('rifle')) F.push('a silent rifle: ' + said);
    e.alive = false; G.enemies = []; const b = spawnEnemy('btr70', 0, 500); b.x = q.x; b.y = q.y; b.vis = true; pgFight(o, { x: q.x + 20, y: q.y, cd: 0, rpg: 1 }, .1); if (!said.includes('missile:law')) F.push('a silent Panzerfaust: ' + said);
    said.length = 0; const t = build(2, 'trench'); launchGazelles([b]); lynxLaunch({ P: PATHS[0], d: 500, s: 1, x: q.x, y: q.y }); castApache(0, 0, t); if (said.includes('jet')) F.push('a helicopter arrives like a jet'); } finally { Object.assign(AU, was); G = null; } return F; }"""

# James, 30 Dec: "Find top down plan diagrams of every unit and make a comparison with how they look in the game". In metres, read off the drawings:
# tail: widest place in the last fifth; nose: width a tenth of the way back; half: how far back the shape first reaches half its full width
CHECKS['tails, noses and wings stand where the plan drawings have them'] = r"""() => { const F = [], P = { a10: { tail: 6.3 }, f4: { tail: 5.1 }, su25: { tail: 4.5 }, b52: { tail: 17.1, half: 19.5 }, mig23: { tail: 5.7 }, su22: { tail: 5.2 }, tornado: { tail: 5.9 }, tu95: { tail: 14.8, half: 13.6 }, an12: { tail: 12 }, e3: { tail: 13.9 }, hip: { tail: 2.8 }, ch53: { tail: 4 }, f14: { nose: 1.2 }, f15: { nose: 1.3 }, cf18: { nose: 1 }, sr71: { nose: 2.5, half: 16.1 }, ah64: { nose: 1.6 }, c141: { half: 16.9 }, mig25: { half: 12 }, lun: { tail: 44 }, v80: { tail: 3.4 } };
  for (const k in P) { const B = vxBaked(SPR[k].hull || SPR[k], 0), T = TRUE[k], W = []; let a = -1, b = -1; for (let i = 0; i < B.nx; i++) { let c = 1e9, d = -1; for (let j = 0; j < B.ny; j++) if (B.Hm[j * B.nx + i] >= 0) { c = Math.min(c, j); d = j; } W[i] = d < 0 ? 0 : d - c + 1; if (d >= 0) { if (a < 0) a = i; b = i; } }
    const w = W.slice(a, b + 1).reverse(), n = w.length, m = T.L / n, got = { tail: Math.max(...w.slice(Math.floor(n * .8))) * m, nose: w[Math.round((n - 1) * .1)] * m, half: w.findIndex(x => x > Math.max(...w) / 2) * m };
    for (const q in P[k]) if (Math.abs(got[q] - P[k][q]) > Math.max(P[k][q] * .08, .16)) F.push(k + ' ' + q + ' ' + got[q].toFixed(1) + ' m, the drawing says ' + P[k][q]); } return F; }"""

# 30 Dec, plan drawings found in the second search: launchers had been drawn far too big, and the landing ship had a pointed bow
CHECKS['launchers are as big as on the plan drawings, and the landing ship has a blunt bow'] = r"""() => { const F = [], m = s => { const B = vxBaked(s, 0); let a = 1e9, b = -1, c = 1e9, d = -1; for (let j = 0; j < B.ny; j++) for (let i = 0; i < B.nx; i++) if (B.Hm[j * B.nx + i] >= 0) { a = Math.min(a, i); b = Math.max(b, i); c = Math.min(c, j); d = Math.max(d, j); } return [(b - a + 1) * VX_RES, (d - c + 1) * VX_RES]; };
  const P = { tos: [SPR.tos.tur, 3.9, 2.8], sa13: [SPR.sa13.tur, 2.3, 1.95], itv: [SPR.veh.itv.tur, 1.9, 1.5], striker: [SPR.veh.striker.tur, 1.6, 1.7] };   // length and width in metres
  for (const k in P) { const [l, w] = m(P[k][0]); if (Math.abs(l - P[k][1]) > .35 || Math.abs(w - P[k][2]) > .25) F.push(k + ' launcher ' + l.toFixed(1) + ' by ' + w.toFixed(1) + ' m, should be ' + P[k][1] + ' by ' + P[k][2]); }
  const B = vxBaked(SPR.lst, 0), W = i => { let n = 0; for (let j = 0; j < B.ny; j++) if (B.Hm[j * B.nx + i] >= 0) n++; return n; }; let x1 = B.nx - 1; while (!W(x1)) x1--; if (W(x1 - 3) < W(B.nx >> 1) * .3) F.push('her bow comes to a point'); return F; }"""

# 30 Dec, James: "How do subs appear under water, do three reviews for improvement". They were a faint grey hull with white specks all over it, no
# periscope, and a sail that stood out of the water when the boat could not be hit
CHECKS['a submarine under water is a dark shape with a periscope, and its sail shows only when it can be hit'] = r"""() => { const F = [], t0 = G.t; G.t = 20;   // the same moment every time: the white water moves
  const pic = (k, d, st) => { const c = mkCanvas(160, 60).getContext('2d'); drawSubBoat(c, { k, x: 160, y: 60, ang: 0, d, st, v: 10, id: 3, lift: 0, rad: 0, box: [] }); return c.getImageData(0, 0, 160, 60).data; }, at = (p, x, y) => { const o = (Math.round(y) * 160 + Math.round(x)) * 4; return [p[o], p[o + 1], p[o + 2], p[o + 3]]; };
  for (const [k, d, st] of [['u206', .74, 'in'], ['la', .72, 'up'], ['whiskey', .75, 'duck']]) { const p = pic(k, d, st), m = 80 + SUB_SAIL[k] * SHIP_PX + ({ whiskey: .6, u206: .5 }[k] || 0); let specks = 0, hull = 0, blue = 0;
    for (let y = 0; y < 60; y++) for (let x = 0; x < 160; x++) { const [r, g, b, a] = at(p, x, y); if (a > 60 && r > 170 && (x > m + 4 || x < m - 14)) specks++; if (a > 60 && Math.abs(x - m) > 5 && r < 110) { hull++; if (b > r + 8) blue++; } }
    if (specks) F.push(k + ': ' + specks + ' white specks over a hull under water'); if (hull < 25 || blue < hull * .9) F.push(k + ': the hull is not the colour of the sea, ' + blue + ' of ' + hull); if (at(p, m, 30)[3] < 200) F.push(k + ': no periscope'); }
  for (const k of ['juliett', 'whiskey', 'u206']) { const x = 80 + SUB_SAIL[k] * SHIP_PX - 2, q = d => at(pic(k, d, 'dive'), x, 30)[3]; if (q(SUB.deep - .1) < 225) F.push(k + ': its sail is hidden although it can be hit'); if (k !== 'juliett' && q(SUB.deep + .06) > 225) F.push(k + ': its sail stands out of the water although it cannot be hit'); }
  for (const k of ['juliett', 'whiskey', 'u206', 'la']) if (pic(k, 1, 'run').some((v, i) => i % 4 === 3 && v > 40)) F.push(k + ': gives itself away at full depth'); G.t = t0; return F; }"""

# 30 Dec, the look and sound research James asked for
CHECKS['rotors turn the right way round, and the Sentry\'s dome goes round every ten seconds'] = r"""() => { const F = [], LEFT = ['hh53', 'huey', 'apache', 'ah64', 'uh60', 'mh6', 'ch53', 'lynx', 'sh2', 'kiowa', 'chinook'];
  for (const k in ROTORS) { const d = ROTORS[k].main[0][2], w = LEFT.includes(k) ? -1 : 1; if (d !== w) F.push(k + ' turns ' + d); } if (ROTORS.chinook.main[1][2] !== 1) F.push('Chinook rear rotor');
  const a = { k: 'e3', dome: 0, inbound: false, cx: 500, cy: 500, R: 100, a0: 0, t: 1, x: 500, y: 500, ang: 0, life: 70 }; updReconPlane(a, .1); if (Math.abs(a.dome - TAU / 100) > .002) F.push('dome speed ' + (a.dome * 10).toFixed(2));
  const pic = dome => { const cv = mkCanvas(200, 200), c = cv.getContext('2d'); drawDome(c, { x: 200, y: 200, ang: 0, dome }); return c.getImageData(0, 0, 200, 200).data.reduce((s, v, i) => (s * 31 + v + i) % 1e9, 7); }; if (pic(0) === pic(1)) F.push('the dome is drawn the same wherever it points'); return F; }"""

CHECKS['fast guns, turbines, petrol engines and propellers are heard as what they are'] = r"""() => { const F = []; loadLevel(20, 1); newGame(); SCREEN = 'play'; const said = [], K = ['gunBurst', 'gunRun', 'buzzOn', 'autocannon', 'jet', 'prop', 'tankgun', 'mg'], was = {};
  for (const k of K) { was[k] = AU[k]; AU[k] = (...a) => said.push(k + ':' + (k === 'gunBurst' ? a[1] : k === 'gunRun' ? a[2] : '')); }
  try { const want = (n, w, no) => { if (!said.includes(w)) F.push(n + ' is heard as ' + (said.join(' ') || 'nothing')); if (no && said.some(q => q.startsWith(no))) F.push(n + ' still sounds like ' + no); said.length = 0; }, at = k => { const e = spawnEnemy(k, 0, 400); said.length = 0; return e; };
    shilkaBurst(at('shilka'), 500, 500); want('Shilka', 'gunBurst:shilka', 'autocannon'); for (const k of ['brdm', 'btr70']) { lightGun(at(k)); want(k, 'gunBurst:kpvt', 'autocannon'); } lightGun(at('bmp')); want('BMP-2', 'autocannon:'); { const e = at('pt76'); lightGun(e); want('PT-76', 'tankgun:'); lightGun(e); want('PT-76 between shots', 'mg:', 'tankgun'); } for (const k of ['grad', 'sa8', 'stilet']) { lightGun(at(k)); want(k, 'mg:', 'autocannon'); }
    launchBear(); want('Bear', 'prop:', 'jet'); } finally { for (const k of K) AU[k] = was[k]; G.enemies = []; G.air = []; newGame(); }
  for (const [k, lo, hi] of [['shilka', 55, 70], ['gepard', 17, 20], ['kpvt', 9, 11], ['yakb', 65, 85], ['m197', 11, 14], ['ak230', 33, 40]]) if (!(GUN_HZ[k] >= lo && GUN_HZ[k] <= hi)) F.push(k + ' ' + GUN_HZ[k] + ' rounds a second');
  if (!TURBINE_E.t80 || !TURBINE_E.boss || TURBINE_E.t72 || !PETROL_E.brdm || PETROL_E.sa8) F.push('engines mixed up'); return F; }"""

CHECKS['the ships carry what they carried in 1986, and U 23\'s torpedoes leave no bubbles'] = r"""() => { const F = []; loadLevel(28, 5); newGame(); if (CIWS_AT.lha.length !== 1) F.push('Nassau has ' + CIWS_AT.lha.length + ' Phalanx'); G.ships = []; G.navyPlan = { gun: null, amphib: null }; launchAmphib('lst'); const S = G.ships[0]; if (/Phalanx/.test(shipCard(S).lines.join())) F.push('Barnstable County has Phalanx on her card'); if (!/3-inch/.test(shipCard(S).lines.join())) F.push('no 3-inch guns on her card'); G.ships = [];
  const n = u => { const cv = mkCanvas(200, 200), c = cv.getContext('2d'); drawTorp(c, { x: 200, y: 200, ang: 0, t: 1, u, tr: [[60, 60, .9], [80, 60, .95]] }); const d = c.getImageData(0, 0, 60, 60).data; let q = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) q++; return q; }; if (n(true)) F.push('bubbles behind an electric torpedo'); if (!n(false)) F.push('no bubbles behind the others'); return F; }"""


# 30 Dec, James: "accuracy fixes across graphics and sound": the faults left over from the research reports
CHECKS['the rescue helicopter is an HH-53C and not the Marines\' CH-53E, and the M1A1 has a thicker gun than the M1'] = r"""() => { const F = []; loadLevel(23, 5); newGame(); G.wx = 'clear'; G.enemies = [];
  const p = { side: 'nato', x: 600, y: 500, tries: 0 }; if (!pilotHelo(p)) return ['no rescue helicopter came']; const h = p.helo; if (h.spr !== 'hh53' || airSet(h) !== SPR.hh53) F.push('it is drawn as ' + (h.spr || h.k)); if (ROTORS.hh53.n !== 6) F.push(ROTORS.hh53.n + ' blades'); if (airSet({ k: 'ch53' }) !== SPR.ch53) F.push('the Marines lost their CH-53E'); G.air = []; newGame();
  const wide = (s, x) => { const V = s.make(0), i = Math.floor((x - V.x0) / VX_RES); let n = 0; for (let k = 0; k < V.nz; k++) for (let j = 0; j < V.ny; j++) if (V.c[(k * V.ny + j) * V.nx + i]) n++; return n; }, was = VX_RES; VX_RES = .05; try { for (const [w, x] of [['barrel', 3.2], ['evacuator', 4.1]]) { const a = wide(SPR.veh.abrams.tur, x), b = wide(SPR.veh.abramsA1.tur, x); if (!(b > a * 1.4)) F.push(w + ': ' + a + ' blocks on the M1, ' + b + ' on the M1A1'); } } finally { VX_RES = was; }
  const M = {}, at = l => heavyVeh({ type: 'th', branch: 'A', level: l, ang: 0 }, 'abrams', M).v; if (at(4) !== SPR.veh.abrams || at(5) !== SPR.veh.abramsA1) F.push('the wrong gun for the level'); if (towerWreck({ type: 'th', branch: 'A', level: 5 }) !== SPR.veh.abramsA1.wreck) F.push('the M1A1 leaves an M1 wreck'); return F; }"""

CHECKS['each missile, and the destroyer\'s gun, is heard as itself'] = r"""() => { const F = []; loadLevel(28, 5); newGame(); SCREEN = 'play'; const said = [], K = ['missile', 'dragonPop', 'p6', 'p15', 'tlam', 'howitzer', 'mk45', 'sonicBoom', 'jet'], was = {}; for (const k of K) { was[k] = AU[k]; AU[k] = (...a) => said.push(k + (k === 'missile' ? ':' + a[1] : '')); }
  const want = (n, w, no) => { if (!said.includes(w)) F.push(n + ' is heard as ' + (said.join(' ') || 'nothing')); if (no && said.includes(no)) F.push(n + ' still has ' + no); said.length = 0; };
  try {
    for (const [b, w] of [['A', 'dragon'], ['C', 'milan']]) { G.towers = []; G.proj = []; const s = SLOTS[0]; build(0, 'trench'); const t = G.towers[0]; t.branch = b; t.level = 4; t.st = { ...t.st, m60: null, milan: { cd: 3, range: 400, dmg: 1 } }; t.built = 99; t.cd = 0; t.supT = 0; G.enemies = []; const e = spawnEnemy('t72', 0, 0); e.x = t.x + 150; e.y = t.y; e.hp = 1e6; e.vis = true; said.length = 0; updTower(t, .05); const m = said.find(q => q.startsWith('missile')); if (m !== 'missile:' + w) F.push(w + ' leaves as ' + m); said.length = 0;
      for (let i = 0; i < 12; i++) updProj(.05); const n = said.filter(q => q === 'dragonPop').length; if (b === 'A' ? n < 2 : n) F.push(w + ' pops ' + n + ' times in flight'); said.length = 0; }
    G.enemies = []; G.proj = []; const e = spawnEnemy('t72', 0, 0); tlamFire({ x: 500, y: 40, ang: 0 }, e); want('the Tomahawk', 'tlam', 'p6');
    launchFoxbat('recon', null, true); const a = G.air.find(q => q.k === 'mig25'); said.length = 0; for (let i = 0; i < 400 && !a.boom; i++) updFoxbat(a, .02); want('the Foxbat', 'sonicBoom');
  } finally { for (const k of K) AU[k] = was[k]; G.enemies = []; G.air = []; G.proj = []; newGame(); }
  if (!SFX_DATA.mk45 || SFX_DATA.mk45.hits.length < 4) F.push('no recording of the 5-inch gun'); return F; }"""


CHECKS['submarine recordings really play'] = r"""() => { const F = [], A = {}, pl = SFX.play, buf = SFX.buf, got = [];   /* the ballast tanks were silent up to build 216 */
  for (const k of ['ok', 'out']) A[k] = AU[k];
  try { SFX.buf = {}; for (const k of ['ping', 'ballast', 'torpL', 'depthC']) SFX.buf[k] = { duration: 30 };
    AU.ok = () => true; AU.out = () => ({}); SFX.play = k => { got.push(k); return {}; };
    for (const [m, k, ...a] of [['sonar', 'ping', 0], ['subBlow', 'ballast', 0, false], ['subBlow', 'ballast', 0, true], ['torpGo', 'torpL', 0], ['depthBoom', 'depthC', 0]]) {
      got.length = 0; AU[m](...a); if (!got.includes(k)) F.push(m + (a[1] ? ' (diving)' : '') + ' is silent'); }
  } finally { Object.assign(AU, A); SFX.play = pl; SFX.buf = buf; } return F; }"""

CHECKS['no crater and no burn mark on the sea, but on the shore as ever'] = r"""() => { const F = []; let n = 0; const s = FX.stamp;   /* torpedo hits left an earthy hole floating there up to build 216 */
  try { loadLevel(26, 7); newGame(); FX.stamp = () => { n++; }; const x = WW / 2, y = coastY(x);
    for (const [k, r] of [['crater', 9], ['scorch', 9]]) { n = 0; FX[k](x, y - 80, r); if (n) F.push(k + ' on the sea'); n = 0; FX[k](x, y + 120, r); if (!n) F.push('no ' + k + ' on land'); }
    n = 0; FX.explode(x, y - 80, 1.2, { silent: true }); if (n) F.push('an explosion marks the sea');
  } finally { FX.stamp = s; newGame(); } return F; }"""


def main():
    # 'python3 test/unit.py 2/4' runs the second quarter of the checks: run_all.py runs the quarters side by side
    part = re.fullmatch(r'(\d+)/(\d+)', sys.argv[1]) if len(sys.argv) > 1 else None
    checks = list(CHECKS.items())[int(part[1]) - 1::int(part[2])] if part else list(CHECKS.items())
    if not checks: sys.exit('no checks in part ' + sys.argv[1])
    if not os.path.exists(PAGE[7:]): sys.exit('Build first: ./build.sh')
    fails = 0
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME) if CHROME else p.chromium.launch()
        pg = b.new_page(viewport={'width': 1280, 'height': 720}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        pg.goto(PAGE); pg.wait_for_timeout(800)
        for name, js in checks:
            try: r = pg.evaluate('(s) => __TD.ev(s)', '(' + js + ')()')
            except Exception as ex: r = ['exception: ' + str(ex).splitlines()[0][:160]]
            fails += bool(r)
            print(f"  {'ok  ' if not r else 'FAIL'}  {name}" + ('' if not r else ': ' + '; '.join(map(str, r[:4]))), flush=True)
        b.close()
    print('ERRS', errs[:3])
    print('PASS' if not fails and not errs else 'FAIL')
    sys.exit(1 if fails or errs else 0)


if __name__ == '__main__':
    main()
