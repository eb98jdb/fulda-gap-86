"""Fast unit checks (about 1.5 minutes): core maths, the seeded random numbers, the unlock schedule, the economy,
damage and targeting. Each check runs inside the built page through plain function calls, with no rendering,
and returns a list of problems. Prints one line per check, then PASS or FAIL.

    python3 test/unit.py            (build first: ./build.sh)

Add a check whenever a bug is fixed: write it so it fails on the old code, then fix the code.
"""
from fgpaths import ROOT, CHROME
import json, os, sys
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
FAC_FIRST = {'a10': 1, 'f111': 6, 'f4': 10, 'f19': 11, 'arc': 14}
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
    const tk = []; for (let i = 0; i < 2; i++) { const f = spawnEnemy('t72', best.pi, Math.max(0, best.d - 40 - i * 90)); f.spd = f.cs = 0; tk.push(f); }
    const tg = new Set(); let at2 = 0, rk = 0;
    for (let k = 0; k < 30 * 12; k++) { for (const f of tk) { f.spd = f.cs = 0; f.hp = f.max; } update(1 / 30); if (t.salvo && t.salvo.e) tg.add(t.salvo.e); for (const q of G.proj) if (q.k === 'rocket' && !q.seen) { q.seen = 1; rk++; if (q.ty === 'AT') at2++; } }
    tsay = ts;
    if (!rk) { F.push('level ' + lv + ' MLRS fired nothing'); continue; }
    if (t.plan !== 'point' || at2 < rk * .9) F.push('level ' + lv + ' on two tanks: plan ' + t.plan + ', ' + at2 + ' of ' + rk + ' rockets anti-tank');
    if (!said.some(x => MLRS.say.point.includes(x))) F.push('level ' + lv + ' did not call the converged sheaf');
    if (lv === 5 && tg.size < 2) F.push('Full Ripple kept one target for the whole salvo');
  }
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

CHECKS['targeting modes'] = r"""() => { const F = [];
  loadLevel(0, 5); newGame(); G.supply = 1e4; const t = build(0, 'trench'); if (!t) return ['no trench'];
  const a = spawnEnemy('inf', 0, 100), b = spawnEnemy('inf', 0, 400); b.hp = b.max * .3;
  for (const m of TMODES) { t.mode = m; const p = pickT(t, [a, b]); if (p !== a && p !== b) F.push('mode ' + m + ' picked nothing'); }
  t.mode = 'weak'; if (pickT(t, [a, b]) !== b) F.push('weak should pick the wounded one');
  t.mode = 'strong'; if (pickT(t, [a, b]) !== a) F.push('strong should pick the healthy one');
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

def main():
    if not os.path.exists(PAGE[7:]): sys.exit('Build first: ./build.sh')
    fails = 0
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME) if CHROME else p.chromium.launch()
        pg = b.new_page(viewport={'width': 1280, 'height': 720}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        pg.goto(PAGE); pg.wait_for_timeout(800)
        for name, js in CHECKS.items():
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
