"""The five heavy upgrades (07zza_heavy.js; James, 28 Dec): Milan Team, HAWK, Striker with Swingfire, Giant Viper and Lance.
Checks that each opens in its mission, does its one twist, and stays further-reaching, harder-hitting and slower than the
other two choices; and that the upgrade menu shows three buttons that fit on the screen.

    python3 test/heavy.py            (build first: ./build.sh)
"""
from fgpaths import ROOT, CHROME
import os, sys
from playwright.sync_api import sync_playwright

PAGE = 'file://' + os.path.join(ROOT, 'out', 'fulda-gap-86.html')
HELP = r"""window.H = {
  start(li) { loadLevel(li, 7); newGame(); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true; G.wx = 'clear'; G.countdown = 1e9; G.wave = 1; G.civ = []; G.supply = 1e5; },
  up(t, br, n = 4) { while (t.level < n) if (!upgrade(t, br)) return null; return t; },
  /* the building place nearest to a road, and where on that road */
  near(want = 0) { let b = null; SLOTS.forEach((s, i) => PATHS.forEach((P, pi) => { for (let d = 60; d < P.len - 200; d += 10) { const q = pathAt(P, d), dd = Math.abs(dist(q.x, q.y, s[0], s[1]) - want); if (!b || dd < b.dd) b = { i, pi, d, dd, s, P }; } })); return b; },
  make(type, want = 0) { const n = H.near(want), t = build(n.i, type); H.up(t, 'C'); for (const s of t.soldiers || []) s.hp = s.max = 1e9; return [t, n]; },
  foe(k, x, y, hp = 1e6) { const e = spawnEnemy(k, 0, 200); e.x = x; e.y = y; e.hp = e.max = hp; e.vis = true; H.pin(e, x, y); return e; },
  /* nailed to the spot: the road code would put a ground vehicle back on its road */
  pin(e, x, y) { e.stay = [x, y]; for (const [k, i] of [['x', 0], ['y', 1]]) Object.defineProperty(e, k, { get: () => e.stay[i], set() { }, configurable: true, enumerable: true }); },
  run(s, f) { for (let i = 0; i < s * 30; i++) { G.countdown = 1e9; G.lives = 20; G.spawning = false; for (const e of G.enemies) if (e.stay) e.spd = e.cs = 0; update(1 / 30); if (f && f()) return (i + 1) / 30; } return null; },
};"""
C = {}
C['each opens in its mission, and only then'] = r"""() => { const F = [];
  for (const [k, m] of [['trenchC', 16], ['aaC', 17], ['thC', 18], ['ceC', 19], ['artyC', 20]]) { if (firstLevelWith('branches', k) !== m - 1) F.push(k + ' opens in mission ' + (firstLevelWith('branches', k) + 1)); if (!UI.icon[k]) F.push(k + ' has no icon'); if (!ORDER[k]) F.push(k + ' has no hint'); if (!LOCK_SHORT[k]) F.push(k + ' has no short name'); if (!CALLNAME[k]) F.push(k + ' has no callsign'); }
  H.start(10); const t = build(0, 'trench'); H.up(t, 'A', 3); if (upgrade(t, 'C')) F.push('the Milan team can be bought in mission 11');
  H.start(19); for (const [i, k] of ['trench', 'aa', 'th', 'ce', 'arty'].entries()) { const o = build(i, k); if (!H.up(o, 'C', 5) || o.branch !== 'C' || o.level !== 5) F.push(k + ' did not reach level 5 of the heavy branch'); }
  return F; }"""
C['further, harder, slower than the other two'] = r"""() => { const F = [], S = (k, b, l = 4) => towerStats(k, l, b);
  for (const l of [4, 5]) { const m = S('trench', 'C', l).milan, d = S('trench', 'A', l).milan; if (!(m.range > d.range * 1.2 && m.dmg > d.dmg * 1.5 && m.cd > d.cd * 1.5)) F.push('Milan against Dragon ' + JSON.stringify([m, d]));
    for (const [k, o] of [['aa', 'A'], ['th', 'A']]) { const a = S(k, 'C', l), b = S(k, o, l); if (!(a.range > b.range * 1.1 && a.dmg > b.dmg && a.reload > (b.reload || b.cd || 0))) F.push(k + ' ' + JSON.stringify([a, b])); }
    const a = S('arty', 'C', l), b = S('arty', 'A', l); if (!(a.dmg > b.dmg && a.reload > b.reload * 2)) F.push('Lance ' + JSON.stringify([a, b])); }
  return F; }"""
C['Milan keeps its range at night and in a storm'] = r"""() => { const F = [];
  for (const wx of ['clear', 'night', 'storm']) { H.start(19); const [t] = H.make('trench'); G.wx = wx; FOW.tick = 0; const r = t.st.milan.range - 12; let e = null; for (let a = 0; a < TAU && !e; a += .1) { const x = t.x + Math.cos(a) * r, y = t.y + Math.sin(a) * r; if (x > 20 && y > 20 && x < WW - 20 && y < WH - 20 && !BLD.blocks(t.x, t.y, x, y)) e = H.foe('t72', x, y); }
    if (!e) return ['no clear line of sight']; if (H.run(15, () => e.hp < e.max) === null) F.push(wx + ': no hit at ' + Math.round(r)); }
  return F; }"""
C['HAWK reaches far, not near, and takes the transport first'] = r"""() => { const F = []; let t, n;
  H.start(19); [t] = H.make('aa'); const at = (r) => { const a = Math.atan2(WH / 2 - t.y, WW / 2 - t.x); return H.foe('hind', t.x + Math.cos(a) * r, t.y + Math.sin(a) * r); };
  let e = at(t.st.min - 40); H.run(12); if (e.hp < e.max) F.push('it fired at a Hind inside its dead zone'); e.alive = false; G.enemies = [];
  e = at(t.st.range - 40); if (H.run(90, () => e.hp < e.max) === null)   /* long enough that chaff cannot fool every shot */ F.push('no hit on a Hind near the end of its range'); G.enemies = []; H.run(6);
  e = at(250); const plane = { k: 'an12', x: e.x + 60, y: e.y, ang: 0, spd: 0, hp: 1e6, max: 1e6, enemy: true, t: 0 }, seen = []; const push = G.proj.push; G.air = [plane]; t.cd = 0; const ang = Math.atan2(plane.y - t.y, plane.x - t.x); t.ang = ang;
  for (let i = 0; i < 60 && !seen.length; i++) { updHawk(t, 1 / 30, 1 / 30); for (const p of G.proj) if (p.heavy) seen.push(p.tg); } if (seen[0] !== plane) F.push('it did not take the An-12 first'); G.air = [];
  return F; }"""
C['Striker is out of sight until tanks are close, and steers on when its target dies'] = r"""() => { const F = [];
  H.start(19); const [t] = H.make('th'); if (!heavyHidden(t, t.x + HEAVY.hide + 20, t.y) || heavyHidden(t, t.x + HEAVY.hide - 20, t.y)) F.push('hiding distance');
  const a = Math.atan2(WH / 2 - t.y, WW / 2 - t.x), spot = (r, o = 0) => [t.x + Math.cos(a) * r - Math.sin(a) * o, t.y + Math.sin(a) * r + Math.cos(a) * o], hp0 = t.thp;
  const far = [0, 1, 2].map(i => H.foe('t80', ...spot(200, i * 30 - 30))); H.run(20); if (t.thp !== hp0) F.push('tanks 200 away hit a Striker behind cover'); if (!far.some(e => e.hp < e.max)) F.push('it did not hit tanks at 200');
  G.enemies = []; G.proj = []; H.run(2); for (const i of [0, 1, 2]) H.foe('t80', ...spot(100, i * 24 - 24)); H.run(25); if (!(t.thp < hp0)) F.push('tanks 100 away never hit it'); t.thp = hp0; t.supT = 0;
  G.enemies = []; G.proj = []; H.run(8); const e = H.foe('t80', ...spot(260)), b = H.foe('t80', ...spot(260, 60)); let p = null; H.run(12, () => p = G.proj.find(q => q.steer && q.tg)); if (!p) return F.concat('no missile'); const hit = p.tg, other = hit === e ? b : e; hit.alive = false; G.enemies = [other]; t.cd = 99; other.hp = other.max; H.run(6); if (!(other.hp < other.max)) F.push('the missile was not steered on to the second tank');
  return F; }"""
C['Giant Viper: one blast a wave, the length of the hose, and none near refugees'] = r"""() => { const F = [];
  const go = civ => { H.start(19); const [t, n] = H.make('ce'), E = []; for (let i = 0; i < 6; i++) { const e = spawnEnemy('bmp', n.pi, clamp(n.d - 60 + i * 28, 0, n.P.len)); e.hp = e.max = 1e5; e.vis = true; E.push(e); const q = pathAt(e.P, e.d); H.pin(e, q.x, q.y); } if (civ) CIV.near = () => true; let shots = 0; const seen = new Set(), look = () => { for (const p of G.proj) if (p.k === 'viper' && !seen.has(p)) { seen.add(p); shots++; } }; H.run(45, look); const one = shots, hit = E.filter(e => e.hp < e.max).length; G.wave++; H.run(45, look); return { one, two: shots, hit }; };
  const r = go(false); if (r.one !== 1) F.push(r.one + ' blasts in one wave'); if (r.two !== 2) F.push(r.two + ' after a second wave'); if (r.hit < 4) F.push('only ' + r.hit + ' of 6 vehicles hit');
  const near = CIV.near; try { const c = go(true); if (c.one) F.push('it fired with refugees on the road'); } finally { CIV.near = near; }
  return F; }"""
C['Lance reaches the whole map and goes for the thickest group'] = r"""() => { const F = [];
  H.start(19); const [t] = H.make('arty'); const P = PATHS[0], far = [0, P.len * .5].map(d => pathAt(P, clamp(d, 80, P.len))).sort((a, b) => dist(b.x, b.y, t.x, t.y) - dist(a.x, a.y, t.x, t.y))[0];
  G.satT = 1e9; const lone = H.foe('t72', clamp(t.x + 200, 40, WW - 40), t.y), G6 = [0, 1, 2, 3, 4, 5].map(i => H.foe('t72', clamp(far.x + (i % 3) * 24, 30, WW - 30), clamp(far.y + (i / 3 | 0) * 24, 30, WH - 30))); if (dist(lone.x, lone.y, far.x, far.y) < 250) lone.stay = [clamp(t.x - 200, 40, WW - 40), t.y];
  let p = null, n = 0; const seen = new Set(); H.run(50, () => { for (const q of G.proj) if (q.k === 'lance' && !seen.has(q)) { seen.add(q); n++; p = p || q; } }); if (!p) return ['never fired']; if (dist(p.x1, p.y1, far.x + 24, far.y + 12) > 70) F.push('aimed ' + Math.round(dist(p.x1, p.y1, far.x, far.y)) + ' from the group'); if (G6.filter(e => e.hp < e.max).length < 5) F.push('the group was not hit'); if (n > 2) F.push(n + ' missiles in 50 seconds');
  G.enemies = []; G.satT = 0; H.run(40); const hid = H.foe('t72', far.x, far.y); let fired = false; G.proj = []; for (let i = 0; i < 30 * 40; i++) { hid.vis = false; updLance(t, 1 / 30, 1 / 30); if (G.proj.some(q => q.k === 'lance')) fired = true; } if (fired) F.push('it fired at something nobody can see');
  return F; }"""
C['three buttons, clear of each other and of the screen edge'] = r"""() => { const F = []; H.start(19);
  for (const type of ['trench', 'aa', 'th', 'ce', 'arty']) for (const i of [0, SLOTS.length >> 1, SLOTS.length - 1]) { if (G.towers.length) for (const t of G.towers.slice()) { G.towers = []; } for (const s of SLOTS) s.tower = null; const t = build(i, type); if (!t) continue; H.up(t, 'A', 3); G.menu = { kind: 'tower', tower: t }; const M = menuItems(), L = M.items, [mx, my] = menuPos(M); for (const q of L) if (mx + q.dx < 26 || mx + q.dx > LW - 26 || my + q.dy < 26 || my + q.dy > LH - 26) F.push(type + ': ' + q.id + ' off the screen'); 
    const br = L.filter(q => /^br[ABC]$/.test(q.id || '')); if (br.length !== 3) { F.push(type + ': ' + br.length + ' choices: ' + L.map(q => q.id)); continue; }
    for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) if (Math.hypot(L[a].dx - L[b].dx, L[a].dy - L[b].dy) < 44) F.push(type + ': ' + L[a].id + ' over ' + L[b].id); }
  return [...new Set(F)].slice(0, 6); }"""
C['the review of build 191 (28 Dec): firepower in the menu, patience, the Bear, and no firing on the move'] = r"""() => { const F = [];
  for (const [k, b] of [['aa', 'C'], ['th', 'C'], ['arty', 'C'], ['trench', 'C']]) for (const l of [4, 5]) { const m = towerMetrics(k, l, b); if (!(m.dps > 0)) F.push(k + ' firepower ' + m.dps); }
  H.start(19); { const [t] = H.make('ce'); G.proj = []; H.run(5); t.hvT = 0; t.lookT = 0; t.vpW = undefined; const best = viperBest; try { viperBest = () => ({ v: 0, P: PATHS[0], d0: 0 }); for (let i = 0; i < 300; i++) updViper(t, 1 / 30); } finally { viperBest = best; } if (t.hvT < 8.5 || t.hvT > 11.5) F.push('ten seconds of waiting counted as ' + t.hvT.toFixed(1)); }
  for (const [k, want] of [['an12', 1], ['tu95', 0]]) { H.start(19); const [t] = H.make('aa'); H.run(5); const a = Math.atan2(WH / 2 - t.y, WW / 2 - t.x), pl = { k, x: t.x + Math.cos(a) * 250, y: t.y + Math.sin(a) * 250, ang: 0, spd: 0, hp: 1e6, max: 1e6, enemy: true, t: 0 }; G.air = [pl]; t.cd = 0; t.ang = a; let said = 0; const rs = RADIO.say; RADIO.say = (f, x) => { if (/Transport/.test(x)) said++; }; try { for (let i = 0; i < 60; i++) updHawk(t, 1 / 30, 1 / 30); } finally { RADIO.say = rs; G.air = []; } if (!pl.engaged) F.push('no shot at the ' + k); if (said !== want) F.push(k + ' called a transport ' + said + ' times'); }
  for (const k of ['arty', 'th', 'ce']) { H.start(19); G.satT = 1e9; const n = H.near(150), t = build(n.i, k); H.up(t, 'C'); for (let i = 0; i < 6; i++) H.foe('t72', clamp(n.s[0] + 150 + i * 5, 30, WW - 30), n.s[1]); let bad = false; H.run(3, () => { if (builtK(t) < 1 && G.proj.some(p => p.k === 'lance' || p.k === 'viper' || p.steer)) bad = true; }); if (bad) F.push(k + ' fired while still rolling in'); }
  return F; }"""
C['chaff pulls off about half of the HAWK missiles, and nothing else changes'] = r"""() => { const F = []; H.start(19); const [t] = H.make('aa'), e = H.foe('hind', t.x + 200, t.y);
  const share = q => { let n = 0; for (let i = 0; i < 600; i++) if (cmCheckOurMissile({ k: 'missile', x: e.x, y: e.y - (e.z || 0), ...q }, e)) n++; return n / 600; };
  const h = share({ heavy: true, chaff: HEAVY.chaff }), off = share({ heavy: true, chaff: 0 }), tow = share({ wire: true }); if (Math.abs(h - HEAVY.chaff) > .08) F.push('chaff worked on ' + h); if (off || tow) F.push('missiles without a seeker decoyed: ' + off + ', ' + tow);
  H.run(6); t.cd = 0; let m = null; H.run(10, () => m = G.proj.find(p => p.heavy)); if (!m || m.chaff !== HEAVY.chaff) F.push('the HAWK missile does not carry the setting'); G.floaters = []; return F; }"""
C['every heading of the new block models draws'] = r"""() => { const F = [], V = SPR.veh; const all = []; for (const k of ['milanDe', 'hawk', 'striker', 'viper', 'lance', 'hawkRadar']) for (const q of ['hull', 'tur', 'wreck']) all.push([k, q, V[k] && V[k][q]]); for (const k of ['milanStack', 'hawkLoader', 'hawkShot', 'viperShot', 'lanceLoader', 'lanceShot']) all.push([k, 'model', V[k]]);
  for (const [k, q, s] of all) { if (!s) { if (!(k === 'milanDe' && q !== 'tur') && !(q === 'tur' && k === 'viper') && !(q === 'wreck' && k === 'hawkRadar')) F.push(k + ' has no ' + q); continue; } if (!s.vox) { F.push(k + ' ' + q + ' is not a block model'); continue; }
    for (let h = 0; h < s.n; h += 4) { const f = vxFrame(vxBaked(s, 0), h / s.n * TAU, s.S * 2, VX_PPM * 2, s.shc)[0]; let n = 0; for (let i = 0; i < f.d.length; i++) if (f.d[i]) n++; if (n < 60) { F.push(k + ' ' + q + ': ' + n + ' pixels at heading ' + h); break; } } }
  return F; }"""


C['launchers empty as they fire and are filled again before the next shot'] = r"""() => { const F = [], V = SPR.veh;
  const at = (k, shots, f, R = 10) => heavyLeft({ shots, shotAt: G.t - f * R, cd: Math.max(0, (1 - f) * R), st: { reload: R } }, k).gone; H.start(19);
  for (const [k, n] of [['hawk', 3], ['striker', 5]]) { for (let i = 0; i < n; i++) if (at(k, i, .5) !== i) F.push(k + ' after ' + i + ' shots: ' + at(k, i, .5) + ' gone'); if (at(k, n, .05) !== n) F.push(k + ' does not look empty after its last shot'); const mid = at(k, n, .65); if (!(mid > 0 && mid < n)) F.push(k + ' is not refilled one at a time: ' + mid); if (at(k, n, 1) !== 0) F.push(k + ' is ready to fire but looks part empty'); }
  if (at('lance', 1, .1) !== 1 || at('lance', 1, .99) !== 0) F.push('Lance rail');
  const look = (s, f) => { const B = vxBaked(s, f); return B.Hm.join() + B.Cm.join(); }; for (const [k, n] of [['hawk', 4], ['striker', 6], ['lance', 2]]) { const S = V[k].tur; if (new Set(Array.from({ length: n }, (_, g) => look(S, g * HV_TIPS))).size !== n) F.push(k + ' looks the same with a missile gone'); if (look(S, 0) === look(S, HV_TIPS - 1)) F.push(k + ' does not rise to fire'); }
  return F; }"""
C['crews: the right uniforms, and nobody standing on the vehicle or its trailer'] = r"""() => { const F = []; H.start(19);
  for (const [type, want] of [['trench', 'solDE'], ['aa', 'sol'], ['th', 'solGB'], ['ce', 'solGB'], ['arty', 'sol']]) if (heavyMen({ type, branch: 'C' }) !== SPR[want]) F.push(type + ' uniform');
  if (heavyMen({ type: 'th', branch: 'B' }) !== SPR.sol || heavyMen(null) !== SPR.sol) F.push('the other units changed uniform');
  for (const type of ['aa', 'th', 'ce', 'arty']) for (let a = 0; a < TAU; a += .3) { const t = { x: 500, y: 500, type, branch: 'C', hullAng: a }, L = HV_FOOT[vehKey(t)], S = VX_PPM * 2; for (let dx = -40; dx <= 40; dx += 8) for (let dy = -40; dy <= 40; dy += 8) { const [x, y] = heavyClear(t, 500 + dx, 500 + dy), u = ((x - 500) * Math.cos(a) + (y - 496) * Math.sin(a)) / S, v = ((y - 496) * Math.cos(a) - (x - 500) * Math.sin(a)) / S; if (u > L[0] && u < L[1] && Math.abs(v) < L[2]) { F.push(type + ': a man on the vehicle'); dx = dy = 99; a = 99; } } }
  return F; }"""
C['a battery that has been firing for ten minutes and becomes a Lance fires within a minute (it used to wait as long as the battle had lasted)'] = r"""() => { const F = [];
  H.start(26); const n = H.near(120), t = build(n.i, 'arty'); H.up(t, 'C', 3); G.t = 600; const e = H.foe('t72', n.P ? pathAt(n.P, n.d).x : 640, pathAt(n.P, n.d).y); H.run(4); if (!(t.lookT > 600)) F.push('the battery never picked a target');
  H.up(t, 'C'); if (t.branch !== 'C') return ['no Lance']; let s = null; for (let i = 0; i < 30 * 60 && s === null; i++) { G.countdown = 1e9; G.lives = 20; for (const q of G.enemies) if (q.stay) q.spd = q.cs = 0; update(1 / 30); if (G.proj.some(q => q.k === 'lance')) s = i / 30; }
  if (s === null) F.push('no missile in a minute'); return F; }"""
C['HAWK, Lance and Giant Viper launch with their own recorded sounds'] = r"""() => { const F = [], own = { hawkLaunch: 0, lanceLaunch: 0, viperLaunch: 0 }, old = {}, was = [];
  for (const k of Object.keys(own)) { old[k] = AU[k]; if (typeof AU[k] !== 'function') return ['no AU.' + k]; AU[k] = () => { own[k]++; }; } for (const k of ['missile', 'rocket']) { old[k] = AU[k]; AU[k] = (x, v) => { was.push(k + ' ' + v); }; }
  try { H.start(19); let [t] = H.make('aa'); const a = Math.atan2(WH / 2 - t.y, WW / 2 - t.x); H.foe('hind', t.x + Math.cos(a) * 250, t.y + Math.sin(a) * 250); H.run(30, () => own.hawkLaunch);
    H.start(19); [t] = H.make('arty'); G.satT = 1e9; for (let i = 0; i < 6; i++) H.foe('t72', clamp(WW / 2 + i % 3 * 24, 30, WW - 30), WH / 2 + (i / 3 | 0) * 24); H.run(50, () => own.lanceLaunch);
    H.start(19); const [v, n] = H.make('ce'); for (let i = 0; i < 6; i++) { const e = spawnEnemy('bmp', n.pi, clamp(n.d - 60 + i * 28, 0, n.P.len)); e.hp = e.max = 1e5; e.vis = true; const q = pathAt(e.P, e.d); H.pin(e, q.x, q.y); } H.run(40, () => own.viperLaunch);
  } finally { Object.assign(AU, old); }
  for (const k in own) if (own[k] !== 1) F.push(k + ' heard ' + own[k] + ' times'); if (was.length) F.push('still the old sounds: ' + was); return F; }"""
C['drawing them never touches the dice of the battle'] = r"""() => { const F = [], R = Math.random; H.start(19); FOW.on = false; const T = ['aa', 'th', 'ce', 'arty', 'trench'].map((k, i) => H.up(build(i, k), 'C')); H.run(4); const t = T[3];
  G.proj.push({ k: 'lance', x0: t.x, y0: t.y, x1: t.x + 200, y1: t.y, x: t.x + 50, y: t.y, z: 80, t: .5, T: 2, H: 200, a0: 0 }, { k: 'viper', x: 0, y: 0, x0: t.x, y0: t.y, t: .8, tt: 0, pts: [0, 1, 2, 3, 4].map(i => [t.x + 60 + i * 14, t.y + 40]) }, { k: 'missile', heavy: true, x: t.x, y: t.y, ang: 1, spd: 100 });
  let n = 0; try { for (const f of [.05, .3, .5, .6, .7, .77, .83, .95]) for (const o of T) { o.shots = o.type === 'aa' ? 3 : o.type === 'th' ? 5 : 1; o.shotAt = G.t - f * (o.st.reload || 1); o.cd = (1 - f) * (o.st.reload || 1); for (const z of [1, 4]) { setZoom(z); camCentre(o.x, o.y); HD.flush(); Math.random = () => { n++; return R(); }; renderWorld(); Math.random = R; } } } finally { Math.random = R; }
  if (n) F.push(n + ' rolls while drawing'); return F; }"""


def main():
    if not os.path.exists(PAGE[7:]): sys.exit('Build first: ./build.sh')
    fails = 0
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME); pg = b.new_page(viewport={'width': 1280, 'height': 720}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200])); pg.add_init_script('window.requestAnimationFrame = () => 0;')
        pg.goto(PAGE); pg.wait_for_timeout(800); pg.evaluate('(s) => __TD.ev(s)', HELP)
        for name, js in C.items():
            try: r = pg.evaluate('(s) => __TD.ev(s)', '(' + js + ')()')
            except Exception as ex: r = ['exception: ' + str(ex)[:400]]
            fails += bool(r); print(f"  {'ok  ' if not r else 'FAIL'}  {name}" + ('' if not r else ': ' + '; '.join(map(str, r[:6]))), flush=True)
        # every fixed line the five can say is recorded (voices version, voice/common16.js)
        vp = b.new_page(); vp.goto(PAGE.replace('fulda-gap-86.html', 'voices/index.html')); vp.wait_for_timeout(800)
        r = vp.evaluate('(s) => __TD.ev(s)', '''(async () => { VOX.forMission(19); for (let i = 0; i < 100 && !(VOX.POOL.LUCHS && VOX.POOL.HAMMER && VOX.POOL.REDLEG); i++) await new Promise(r => setTimeout(r, 100)); await new Promise(r => setTimeout(r, 3000)); const F = [], rs = RADIO.say, said = new Map();
          RADIO.say = (f, t) => { said.set(f.replace(/ \\d+$/, '') + '|' + t, 1); }; const rnd = Math.random;
          loadLevel(19, 7); newGame(); SCREEN = 'play'; G.supply = 1e6; try { for (let q = 0; q < 12; q++) { Math.random = () => q / 12; for (const [i, k] of ['trench', 'aa', 'th', 'ce', 'arty'].entries()) { const t = G.towers.find(o => o.type === k) || build(i, k); t.level = 3; t.branch = null; upgrade(t, 'C'); const n = said.size; for (const [e, y] of [['t72', 0], ['hind', 1]]) if ((k === 'aa') === !!y) { t.engWave = -1; const o = spawnEnemy(e, 0, 300); CHAT.engage(t, o); if (k !== 'aa' && k !== 'arty') { o.by = t; CHAT.kill(o); } } if (k !== 'aa' && k !== 'arty') CHAT.suppressed(t); } } } finally { RADIO.say = rs; Math.random = rnd; }
          let n = 0; for (const x of said.keys()) { const [f, t] = x.split('|'); if (!['LUCHS', 'HAWKEYE', 'SCARLET', 'VIPER', 'LONGBOW'].includes(f)) continue; if (/^(In position|Set|Dug in|Fire mission|Adjusting) /.test(t)) continue; n++; if (!VOX.plan(t, VOX.voiceFor(f))) F.push(f + ': ' + t); } if (n < 25) F.push('only ' + n + ' lines heard'); return F; })()''')
        fails += bool(r); print(f"  {'ok  ' if not r else 'FAIL'}  their radio lines are recorded" + ('' if not r else ': ' + '; '.join(map(str, r[:8]))), flush=True)
        b.close()
    print('ERRS', errs[:3]); print('PASS' if not fails and not errs else 'FAIL'); sys.exit(1 if fails or errs else 0)


if __name__ == '__main__':
    main()
