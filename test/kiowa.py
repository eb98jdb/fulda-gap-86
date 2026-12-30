"""The OH-58D Kiowa and the helicopters' missile ranges (30 Dec 2026, 07zzq_kiowa.js).
    python3 test/kiowa.py [word]     only the scenarios with that word in their name
    python3 test/kiowa.py voices     only the check that every radio line is recorded
"""
import json, sys
from fgpaths import ROOT, CHROME
from playwright.sync_api import sync_playwright
from scenlib import run
SCEN = {}
START = r"""const F = [], ok = (c, m) => { if (!c) F.push(m); }, say = [], _say = RADIO.say.bind(RADIO); RADIO.say = (f, x, o) => { say.push(x); return _say(f, x, o); };
  const start = (li, s = 7) => { loadLevel(li, s); newGame(); UNL = unlockedAt(li); for (const f of ['fow', 'f15', 'hornet', 'gazelle', 'lynx', 'huey', 'navy', 'iowa', 'spectre', 'fpf', 'jeep', 'f104', 'sniper']) UNL.feat.delete(f); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true; G.wx = 'clear'; G.forecast = G.forecast.map(() => 'clear'); G.civ = []; G.supply = 1e6; G.wave = 1; G.towers = []; G.enemies = []; G.xsov = null; G.hoverPlan = null; G.sairT = 1e9; G.bearN = 9; G.ramx = { on: false }; G.lives = 99; say.length = 0; };
  const run = (s, f) => { for (let i = 0; i < s * 30; i++) { G.spawning = true; G.f15cd = 1e8; update(1 / 30); if (f && f(i / 30)) return i / 30; } return -1; };
  const still = (k, x, y, hp = 1e6) => { const e = spawnEnemy(k, 0, 300, 0); e.hp = e.max = hp; e.pin = [x, y]; e.x = x; e.y = y; return e; }, hold = () => { for (const e of G.enemies) if (e.pin) { [e.x, e.y] = e.pin; e.stopped = true; e.vis = true; } };
  { const K = updKiowa, A = updApache; updKiowa = (a, dt) => { hold(); return K(a, dt); }; updApache = (a, dt) => { hold(); return A(a, dt); }; }   // a vehicle's place is worked out from its road in every step: put it back before the helicopters look
  const q0 = () => ({ type: 'trench', rx: 500, ry: 450, x: 500, y: 450 }), flight = (ah, q) => { const C = AH64.chance; AH64.chance = ah ? 2 : -1; G.ah64Last = false; const t = q || build(0, 'trench'); castApache(t.x, t.y, t); AH64.chance = C; return G.air.filter(a => a.k === 'apache'); }, kio = () => G.air.find(a => a.k === 'kiowa');
"""
SCEN['comes with Apaches from mission 19, never with Cobras, one at a time, and no dice before that'] = '() => { ' + START + r"""
  for (const li of [8, 17, 18, 25, 29]) { start(li); let n = 0; const R = Math.random; flight(true); ok(!!kio() === (li >= 18), 'mission ' + (li + 1) + ': ' + !!kio()); if (li < 18) { Math.random = () => { n++; return .5; }; try { kiowaWith(G.air); } finally { Math.random = R; } ok(!n, 'dice on mission ' + (li + 1)); } }
  start(20); flight(false); ok(!kio(), 'came with Cobras'); start(20); const f = flight(true); kiowaWith(f); ok(G.air.filter(a => a.k === 'kiowa').length === 1, 'two of them'); return F; }"""
SCEN['Hellfires reach a lased tank from far off; without the Kiowa they do not'] = '() => { ' + START + r"""
  for (const on of [true, false]) { start(20); if (!on) UNL.feat.delete('kiowa'); const f = flight(true); for (const a of f) { a.hx = 400 + a.i * 50; a.hy = 450; a.dur = 60; } const e = still('t72', 1000, 460), hp = e.hp; let far = 0; run(30, () => { hold(); for (const p of G.proj) if (p.hf && !p.seen) { p.seen = 1; far = Math.max(far, dist(p.x, p.y, e.x, e.y)); } });
    ok(on ? far > AH64.hfRange + 60 && far <= KIOWA.reach + 20 : far === 0, (on ? 'with' : 'without') + ' the Kiowa: fired from ' + Math.round(far)); ok(on ? hp - e.hp > 300 : hp === e.hp, (on ? 'with' : 'without') + ': damage ' + (hp - e.hp)); if (on) ok(KIOWA_SAY.lase.some(t => say.includes(t)), 'no word on the radio'); }
  return F; }"""
SCEN['the Apache cannon does not follow the laser'] = '() => { ' + START + r"""
  start(20); const f = flight(true); for (const a of f) { a.hx = 400 + a.i * 50; a.hy = 450; a.dur = 60; } const e = still('t72', 1000, 460); let gun = 0; const h = hurt; hurt = function (t, d, ty, src) { if (src === 'gun' && t === e) gun++; return h.apply(this, arguments); }; try { run(25, () => { hold(); }); } finally { hurt = h; } ok(!gun, gun + ' cannon rounds at 600'); return F; }"""
SCEN['with nothing for the Hellfires it guides two Copperheads; a lost laser is a miss'] = '() => { ' + START + r"""
  start(20); let f = flight(true); for (const a of f) { a.hx = 200; a.hy = 450; a.dur = 90; a.hf = 0; a.hyd = 1; } let k = kio(); k.hx = 700; k.hy = 450; let e = still('t72', 1050, 460); const hp = e.hp; let shells = 0; run(45, () => { hold(); for (const a of f) { a.dur = Math.max(a.dur, 9); a.hyd = 1; } for (const p of G.proj) if (p.k === 'shell' && p.owner && p.owner.strike.k === 'kiowa' && !p.seen) { p.seen = 1; shells++; } });
  ok(shells === 2, shells + ' shells'); ok(hp - e.hp >= KIOWA.cphDmg * 1.5, 'damage ' + (hp - e.hp));
  start(20); f = flight(true); for (const a of f) { a.hx = 200; a.hy = 450; a.dur = 90; a.hf = 0; a.hyd = 1; } k = kio(); k.hx = 700; k.hy = 450; e = still('t72', 1050, 460); const h2 = e.hp; run(40, () => { hold(); for (const a of f) { a.dur = Math.max(a.dur, 9); a.hyd = 1; } return k.shellT > G.t; }); ok(k.shellT > G.t, 'no shell'); k.hp = 0; run(6, hold); ok(h2 - e.hp < 60, 'the shell hit without its laser: ' + (h2 - e.hp)); return F; }"""
SCEN['a Shilka or a SAM drives it off, and it goes home when the Apaches do'] = '() => { ' + START + r"""
  start(20); let f = flight(true), k = kio(); for (const a of f) a.dur = 90; run(12, () => { hold(); return k.st === 'hover'; }); k.moved = 9; still('shilka', k.x + 120, k.y); const t = run(15, () => { hold(); return k.st === 'out'; }); ok(t > 1, 'stayed by the Shilka: ' + t); ok(say.includes(KIOWA_SAY.shilka[0]), 'said nothing'); ok(run(20, () => { hold(); return !G.air.includes(k); }) > 0, 'never left the map');
  start(20); f = flight(true); k = kio(); run(12, () => k.st === 'hover'); G.proj.push({ k: 'sam', x: k.x + 60, y: k.y, z: 4, ang: Math.PI, spd: 300, acc: 700, max: 500, tg: k, life: 4, cmDone: true, from: 'sa8' }); run(2); ok(k.samHit === 1 && k.hp < .5, 'the missile did nothing'); ok(say.includes(KIOWA_SAY.samHit[0]), 'no word of the hit');
  start(20); f = flight(true); k = kio(); run(12, () => k.st === 'hover'); for (const a of f) a.dur = .1; ok(run(6, () => k.st === 'out') >= 0, 'stayed behind'); ok(run(20, () => !G.air.includes(k)) > 0, 'never left'); return F; }"""
SCEN['it picks a place out of reach of a Shilka, with the tanks in sight'] = '() => { ' + START + r"""
  for (const li of [20, 23, 28]) for (const s of [3, 8]) { start(li, s); const P = PATHS[0], a = pathAt(P, P.len * .4, {}), T = still('t72', a.x, a.y), Z = still('shilka', a.x + 30, a.y + 20); const [x, y] = kiowaSpot(a.x - 330, a.y), d = dist(x, y, T.x, T.y); ok(zsuCover(x, y) === 0, `mission ${li + 1}: under the Shilka`); ok(d < KIOWA.see, `mission ${li + 1}: ${Math.round(d)} from the tank`); }
  return [...new Set(F)]; }"""
SCEN['missile ranges: the Cobra as far as the Lynx, the Hind further than before, the V-80 furthest of the Soviets; guns as they were'] = '() => { ' + START + r"""
  ok(COBRA.tow === LYNX.range, 'Cobra ' + COBRA.tow + ', Lynx ' + LYNX.range); ok(SHTURM_R > 300 && V80.r[1] > SHTURM_R, 'Hind ' + SHTURM_R + ', V-80 ' + V80.r); ok(KIOWA.reach > GAZELLE.hotRange && GAZELLE.hotRange > COBRA.tow, 'order of the Western missiles');
  start(20); UNL.feat.delete('kiowa'); const f = flight(false); for (const a of f) { a.hx = 300 + a.i * 30; a.hy = 450; a.dur = 40; } const e = still('t72', 730, 460); let gun = 0, far = 0; const h = hurt; hurt = function (t, d, ty, src) { if (src === 'gun' && t === e) gun++; return h.apply(this, arguments); }; try { run(20, () => { hold(); for (const p of G.proj) if (p.k === 'missile' && p.owner && p.owner.strike && p.owner.strike.k === 'apache') far = 1; }); } finally { hurt = h; } ok(far, 'no TOW at 400'); ok(!gun, 'the cannon reached 400'); return F; }"""
SCEN['draws at every zoom without dice, and its card and its size are right'] = '() => { ' + START + r"""
  start(20); const f = flight(true); for (const a of f) { a.hx = 400; a.hy = 450; a.dur = 60; } still('t72', 1000, 460); const k = kio(); run(20, () => { hold(); return k.lase && k.st === 'hover'; }); ok(k.lase, 'no laser'); QUAL.lv = 0; let n = 0, m = 0; const R = Math.random, a = drawMastSight, b = drawKiowaLaser, w = g => function (...x) { m++; Math.random = () => { n++; return R(); }; try { return g(...x); } finally { Math.random = R; } }; drawMastSight = w(a); drawKiowaLaser = w(b);
  try { for (const z of [.6, 1, 2, 8]) { setZoom(z); camCentre(k.x, k.y); HD.flush(); draw(); } } finally { drawMastSight = a; drawKiowaLaser = b; } ok(m >= 8, 'drawn ' + m + ' times'); ok(!n, n + ' dice'); const C = airCard(k); ok(/laser on a tank/.test(C.lines[0]) && /Copperhead 2/.test(C.lines[1]), C.lines.join('|'));
  const s = SPR.kiowa, V = s.make(0), e = Math.hypot(Math.max(-V.x0, V.x0 + V.nx * VX_RES), Math.max(-V.y0, V.y0 + V.ny * VX_RES)), need = Math.ceil(e * 2 * VX_PPM) + 4; ok(s.S >= need && s.S <= need + 1, `picture ${s.S}, needs ${need}`); return F; }"""

SCEN['heard as a real OH-58D; without that recording, as a rotor beating as fast as its four blades do'] = '() => { ' + START + r"""
  start(20); const has = SFX.has; let got; const no = { setTargetAtTime() { } }, L = () => ({ g: { gain: no }, off: true, o: { frequency: no }, lfo: { frequency: no } }), S = Object.create(AU);
  Object.assign(S, { ctx: { currentTime: 0 }, on: true, loops: { track: L(), wheel: L(), wind: L(), rotS: L(), rotN: { g: { gain: no }, lfo: { frequency: { setTargetAtTime: v => got = v } } } }, setLoop() { }, extraTick: null, sceneTick() { } });
  const hear = clip => { got = undefined; G.air = [{ k: 'kiowa', x: WW / 2, y: WH / 2, st: 'hover' }]; S._lpAcc = 1; SFX.has = k => k === 'kioR' ? clip : has.call(SFX, k); try { S.loopTick(.1); } finally { SFX.has = has; G.air = []; } return got; };
  const beat = hear(false); ok(Math.abs(beat - 395 * 4 / 60) < .5, 'beats ' + beat + ' times a second'); ok(hear(true) === undefined, 'the shared rotor beat plays on top of its own recording');
  ok(typeof SFX_DATA.kioR === 'object', 'no recording in the game'); return F; }"""

LINES = r"""(() => { const L = [], S = KIOWA_SAY; for (const k in S) for (const t of S[k]) L.push([KIOWA.call, t]); return L.filter(([w, t]) => { const v = VOX.voiceFor(w); return !v || !VOX.plan(t, v); }); })()"""

def silent():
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
    for x in bad: print('  FAIL  not recorded:', *x)
    if part == 'voices' or bad: print('PASS' if not bad else 'FAIL'); sys.exit(1 if bad else 0)
    run('kiowa', {k: v for k, v in SCEN.items() if part in k})
