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
  for (const k in first) { let got = 0; for (let li = 0; li < LEVELS.length; li++) { loadLevel(li, 1); if (facCan(k)) { got = li + 1; break; } }
    if (got !== first[k]) F.push(k + ' first at mission ' + got + ', expected ' + first[k]); }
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
  const len = set => { const d = set.src[0]; let a = 1e9, b = -1; for (let y = 0; y < set.h; y++) for (let x = 0; x < set.w; x++) if (cA(d[y * set.w + x]) > 8) { a = Math.min(a, x); b = Math.max(b, x); } return b - a + 1; };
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
  const len = set => { const d = set.src[0]; let a = 1e9, b = -1; for (let y = 0; y < set.h; y++) for (let x = 0; x < set.w; x++) if (cA(d[y * set.w + x]) > 8) { a = Math.min(a, x); b = Math.max(b, x); } return b - a + 1; };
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
