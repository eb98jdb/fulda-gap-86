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
