"""Submarines and missile boats (James, 30 Dec: "Everything in the plan"): the Juliett and the destroyer's sonar and ASROC (src/07zzm_subs.js), the
Whiskey, its torpedoes and the Seasprite (07zzn_whiskey.js), the Osas, U 23 and the Tomahawks (07zzo_osa.js).

    python3 test/subs.py [part of a name | voices]           (build first: ./build.sh)
"""
import sys
import lun
from scenlib import run

SCEN = {}
SEA = lun.START + r"""
  const ship = k => { const S = spawnShip(k); S.x = S.stX = WW * .5; S.y = laneY(S.x); S.st = 'station'; S.stT = 0; return S; };
  const sea = (li, k, s = 7) => { start(li, s); G.hoverPlan = null; G.xsov = null; G.navyPlan = { gun: null, amphib: null }; G.ships = []; G.f15cd = 1e9; G.u206 = false; G.laN = 9; G.sonar = null; const N = SLOTS.map((q, i) => [i, q[1] - coastY(q[0])]).sort((a, b) => a[1] - b[1]).slice(0, 5); N.forEach(([i]) => build(i, 'dz')); return k ? ship(k) : null; };
  const boat = (k, hp) => { const e = spawnEnemy(k, 0, 0); if (hp) e.hp = e.max = hp; return e; };
  const heal = S => { if (S) { S.hp = S.max = 1e5; S.burns = []; S.stT = 0; } for (const t of G.towers) { syncTowerHp(t); t.thp = t.tmax; } };
  const stay = S => { if (S) S.stT = 0; };
"""

SCEN['they come on the right missions, where there is sea'] = '() => { ' + SEA + r"""
  for (let li = 0; li < LEVELS.length; li++) { loadLevel(li, 7); UNL = unlockedAt(li); const c = !!COAST; for (const [k, m] of [['juliett', 26], ['whiskey', 24], ['osa', 28]]) { const w = c && li >= m && !(k === 'juliett' && MAP.navy === 'bb'); ok(xsovCan(k) === w, k + ' on mission ' + (li + 1) + ': ' + xsovCan(k)); } }
  for (const [li, L] of [[24, ['t55ad', 'whiskey']], [26, ['lun', 'juliett']], [28, ['osa']]]) { start(li); for (let i = 0; i < 10; i++) { G.xsov = undefined; const P = (xsovPlan() || []).map(p => p.k); for (const k of L) ok(P.includes(k), 'mission ' + (li + 1) + ' without ' + k); } }
  return F; }"""

SCEN['the Juliett comes up twice, fires four missiles and leaves; under water nothing ashore can touch it'] = '() => { ' + SEA + r"""
  for (let s = 2; s < 6; s++) { sea(26, null, s); const e = boat('juliett', 1e7); let up = 0, was = 'run', fired = 0, land = 0, n = e.sub.n;
    run(240, () => { heal(); if (e.sub.st === 'rise' && was !== 'rise') up++; was = e.sub.st; if (e.sub.n < n) { fired += n - e.sub.n; n = e.sub.n; ok(e.sub.d < .05 && e.sub.lift > .95 && e.sub.rad > .95, 'fires before it is ready'); } if (e.x > 0 && e.x < WW && e.y > coastY(e.x) - 40) land++; ok(!(subDeep(e) && e.vis), 'seen under water');
      if (subDeep(e) && !e.t1 && e.x > 100) { e.t1 = 1; const h = e.hp; hurt(e, 500, 'HE'); splash(e.x, e.y, 90, 500, 'HE'); ok(e.hp === h, 'hurt under water by a shell'); ok(outOfReach(e), 'can be aimed at under water'); } if (e.sub.st === 'raise' && !e.t2) { e.t2 = 1; const h = e.hp; hurt(e, 100, 'HE'); ok(e.hp < h, 'cannot be hurt on the surface'); } return !e.alive; });
    ok(!e.alive && e.left, 'it never left'); ok(up === 2, 'surfaced ' + up); ok(fired === 4, 'fired ' + fired); ok(!land, 'too near the beach'); }
  sea(26); const e = boat('juliett', 400); run(90, () => { heal(); return e.sub.st === 'raise'; }); hurt(e, 1e5, 'HE'); run(2); ok(!e.alive && G.subWrecks.length === 1, 'not sunk'); run(60); ok(!G.subWrecks.length, 'the wreck stays for ever');
  return F; }"""

SCEN['the destroyer finds it, closes in and torpedoes it; without her nobody does'] = '() => { ' + SEA + r"""
  let dead = 0, hits = 0; for (let s = 1; s < 9; s++) { const S = sea(26, 'dd', s); S.sh2 = 1; const e = boat('juliett', 3000); let r0 = 1e9, n = 0; run(150, () => { heal(S); const N = G.sonar; if (N && N.e === e && N.n !== n) { ok(N.n === 1 || N.r <= r0 + .1, 'the circle grows'); r0 = N.r; n = N.n; } return !e.alive; }); if (e.hp < e.max) hits++; if (!e.alive && !e.left) dead++; }
  ok(hits >= 5, 'hit in ' + hits + ' of 8'); sea(26, 'bb'); const e = boat('juliett', 3000); let any = 0; run(60, () => { if (G.sonar || (G.torps || []).length) any++; return !e.alive; }); ok(!any, 'sonar with no destroyer'); return F; }"""

SCEN['the Whiskey hunts ships: pairs of torpedoes, a warning, decoys; without a ship it goes home'] = '() => { ' + SEA + r"""
  let fired = 0, hits = 0, decoy = 0, seen = 0, near = 0; for (let s = 1; s < 11; s++) { const S = sea(24, 'lha', s), e = boat('whiskey', 1e7); let p = new Set(), up = 0; const h0 = hurtShip; hurtShip = (...a) => { hits++; return h0(...a); }; try {
    run(200, () => { heal(); S.stT = 0; S.hp = S.max = 1e6; S.burns = []; for (const t of G.torps || []) if (t.by === 'sov' && !p.has(t)) { p.add(t); ok(!subDeep(e), 'fires unseen'); if (dist(t.x, t.y, S.x, S.y) < 130) near++; } if (!subDeep(e)) up += 1 / 30; for (const t of p) { if (t.dq && !t.c) { t.c = 1; decoy++; } } return !e.alive; }); } finally { hurtShip = h0; }
    ok(!e.alive && e.left, 'it never left'); ok(p.size <= 6, 'torpedoes: ' + p.size); fired += p.size; if (p.size) ok(up > 6, 'only up for ' + up.toFixed(0) + ' s'); }
  ok(fired >= 24, 'fired ' + fired); ok(hits >= fired * .25 && hits <= fired * .85, hits + ' hits of ' + fired); ok(decoy > 2 && decoy < fired * .5, 'decoys ' + decoy); ok(!near, 'fired from on top of her');
  sea(24); const e = boat('whiskey'); run(90, () => !e.alive); ok(!e.alive && !(G.torps || []).length, 'stays with nothing to hunt'); G.xsov = [{ k: 'whiskey', wave: 1, t: 0, sent: 0 }]; G.enemies.push(spawnEnemy('bmp', 0, 0)); run(3); ok(!G.xsov[0].sent, 'sent with no ship'); ship('dd'); run(3); ok(G.xsov[0].sent, 'not sent with a ship'); return F; }"""

SCEN['the Seasprite goes out to the sonar contact, drops its torpedoes and lands again; she goes down, it leaves'] = '() => { ' + SEA + r"""
  let drops = 0, back = 0; for (let s = 1; s < 5; s++) { const S = sea(26, 'dd', s); S.asn = 0; const e = boat('juliett', 1e7); let a, far = 0, mk = 2; run(200, () => { heal(S); a = G.air.find(q => q.k === 'sh2') || a; if (a) { if (a.z > 30) far = Math.max(far, dist(a.x, a.y, S.x, S.y)); if (a.mk < mk) drops += mk - a.mk; mk = a.mk; if (far && a.st === 'deck') back++; } return far && a.st === 'deck' || false; }); ok(a, 'no helicopter'); ok(far > 60, 'never left the ship'); }
  ok(drops >= 3, 'torpedoes ' + drops); ok(back >= 3, 'landed ' + back); const S = sea(26, 'dd'); S.asn = 0; boat('juliett', 1e7); run(60, () => { heal(S); return G.air.some(q => q.k === 'sh2' && q.z > 30); }); shipStrong(S); hurtShip(S, 1e9); run(50); ok(!G.air.some(q => q.k === 'sh2'), 'still there with no deck'); return F; }"""

SCEN['two Osas run in, fire two each, come back once more; guns sink them'] = '() => { ' + SEA + r"""
  for (const k of ['dd', null]) { const S = sea(24, k, 3); xsovSend('osa'); const E = G.enemies.filter(e => e.type === 'osa'); ok(E.length === 2, 'boats: ' + E.length); const seen = new Set(); let top = 0, close = 1e9; E.forEach(e => { e.hp = e.max = 1e7; });
    run(150, () => { heal(S); for (const m of G.moskits || []) if (m.K === P15) seen.add(m); for (const e of E) if (e.alive) { top = Math.max(top, e.cs || 0); if (e.x > 0 && e.x < WW) ok(e.y < coastY(e.x) - 30, 'ashore'); } if (E.every(e => e.alive && e.sub.st !== 'away')) close = Math.min(close, dist(E[0].x, E[0].y, E[1].x, E[1].y)); return E.every(e => !e.alive); });
    ok(E.every(e => !e.alive && e.left), 'they never left'); ok(seen.size === 8, 'missiles: ' + seen.size); ok(top > 90, 'slow: ' + top); ok(close > 14, 'they ran into each other: ' + close.toFixed(0)); }
  const S = sea(24, 'dd', 4); const e = boat('osa'); run(40, () => { heal(S); return e.sub.st === 'shoot'; }); hurt(e, 1e5, 'HE'); run(1); ok(!e.alive && G.subWrecks.length, 'not sunk'); return F; }"""

SCEN['a HAWK battery shoots down some of the cruise missiles'] = '() => { ' + SEA + r"""
  start(26); G.ships = []; G.navyPlan = { gun: null, amphib: null }; G.hoverPlan = null; const N = SLOTS.map((q, i) => [i, q[1] - coastY(q[0])]).sort((a, b) => a[1] - b[1]); build(N[0][0], 'aa'); const t = G.towers[0]; upgrade(t); upgrade(t); upgrade(t, 'C'); ok(t.branch === 'C', 'no HAWK'); build(N[1][0], 'arty'); const q = G.towers[1]; let down = 0;
  for (let i = 0; i < 24; i++) { G.moskits = []; t.cd = 0; t.ammo = 9; const m = { K: P6, alive: true, air: true, r: 12, x: clamp(t.x + 500, 60, WW - 60), y: 40, z: 20, ang: Math.PI, v: 200, t: .5, tg: q, tx: q.x, ty: q.y, sm: 0, hu: 0 }; G.moskits.push(m); let last; run(9, () => { syncTowerHp(q); q.thp = q.tmax; last = m.dead; return !m.alive; }); if (m.dead) down++; }
  ok(down >= 4 && down <= 22, 'shot down ' + down + ' of 24'); return F; }"""

SCEN['U 23 comes only for Soviet boats, once, and its torpedoes hit'] = '() => { ' + SEA + r"""
  sea(26); G.u206 = undefined; at('bmp', mid()); run(40); ok(!G.uboat, 'comes with nothing to hunt'); let hit = 0, came = 0; for (let s = 1; s < 7; s++) { const S = sea(26, 'bb', s); G.u206 = undefined; const e = boat('juliett', 1e6), seen = new Set(); let in1 = 0; run(230, () => { heal(S); if (G.uboat && !in1) in1 = 1; if (G.uboat && G.uboat.x > 0 && G.uboat.x < WW) ok(G.uboat.y < coastY(G.uboat.x) - 20, 'aground'); for (const p of G.torps || []) if (p.u) seen.add(p); return in1 && !G.uboat; }); came += in1; ok(seen.size <= SUB.u206.n, 'torpedoes ' + seen.size); if (e.hp < e.max - 200) hit++; ok(!G.uboat, 'never leaves'); }
  ok(came === 6, 'came ' + came + ' of 6 on its first mission'); ok(hit >= 4, 'hit in ' + hit); loadLevel(24, 7); UNL = unlockedAt(24); ok(!feat('u206'), 'too early'); return F; }"""

SCEN['Tomahawks go for the thickest column, twice a battle at most'] = '() => { ' + SEA + r"""
  sea(28); G.laN = 0; G.laT = 0; run(10); ok(!G.la, 'comes for nothing'); let seen = new Set(), visits = 0, was = null; const E = []; const put = () => { for (let i = 0; i < 8; i++) { const e = at('bmp', mid() + i * 24); e.hp = e.max = 900; e.vis = true; e.shown = 1e9; E.push(e); } }; put(); const hold = E.map(e => [e, e.d]);
  run(330, () => { for (const e of E) { e.vis = true; e.shown = 1e9; } if (E.filter(e => e.alive && e.y < WH - 60).length < 6 && !E.busy) put(); for (const m of G.tlams || []) seen.add(m); if (G.la && G.la !== was) { visits++; ok(G.la.y < coastY(G.la.x) - 60, 'on the beach'); } was = G.la; return visits >= 2 && !G.la && !(G.tlams || []).length; });
  ok(visits === 2, 'visits ' + visits); ok(seen.size >= 2 && seen.size <= 4, 'missiles ' + seen.size); ok(E.some(e => e.hp < e.max - 150 || !e.alive), 'nothing was hurt'); return F; }"""

SCEN['draws in every state at every zoom without dice'] = '() => { ' + SEA + r"""
  const S = sea(28, 'dd'); QUAL.lv = 0; const T = { x: 500, y: 60 }; for (const k of ['juliett', 'whiskey', 'osa']) { const e = boat(k); for (const st of ['run', 'rise', 'fire', 'dive']) { e.x = 600; e.y = 60; e.sub.st = k === 'osa' ? 'in' : st; e.sub.d = k === 'osa' ? 0 : { run: 1, rise: .5, fire: 0, dive: .4 }[st]; e.sub.lift = e.sub.rad = st === 'fire' ? 1 : 0; e.sub.box = [0, 1]; e.sub.trail = [{ x: 560, y: 60, ang: 0, t: .5, v: 90 }]; e.vis = true;
      G.uboat = { x: 700, y: 60, ang: .1, d: .7, id: 3 }; G.la = { x: 900, y: 34, ang: 0, d: .7, id: 4 }; G.buoys = [{ x: 640, y: 80, t: 3 }]; G.slicks = [{ x: 610, y: 66, r: 8, t: 3, life: 20, id: 5 }]; G.subWrecks = [{ k, x: 400, y: 60, ang: 0, lift: 0, rad: 0, box: [], deep: false, t: 5, id: 6 }, { k, x: 300, y: 60, ang: 0, box: [], deep: true, t: 6, id: 7 }];
      G.torps = [{ by: 'nato', u: G.uboat, x: 720, y: 66, ang: 0, t: 1, tr: [[712, 65, .5]] }, { by: 'sov', x: 520, y: 66, ang: 0, t: 1, tr: [[512, 65, .5]] }]; G.asrocs = [{ x0: 500, y0: 90, x1: 600, y1: 60, t: 1 }, { x0: 500, y0: 90, x1: 600, y1: 60, t: 3 }]; G.tlams = [{ x: 800, y: 60, z: 20, ang: 1.5, t: .5 }, { x: 820, y: 200, z: 44, ang: 1.5, t: 3 }]; G.moskits = [P6, P15].map(K => ({ K, x: 650, y: 90, z: 20, ang: 1, t: 1, tg: S, tx: S.x, ty: S.y }));
      for (const z of [.6, 1, 2, 4, 8]) { setZoom(z); camCentre(600, 80); const c = HD.on && HD.c || ctx, r = Math.random; let n = 0; Math.random = () => { n++; return r(); }; try { drawSubs(c); drawAsrocs(c); } finally { Math.random = r; } ok(!n, k + ' ' + st + ' at ' + z + ': ' + n + ' dice'); } } }
  for (const k of ['juliett', 'whiskey']) ok(SPR[k].hull && SPR[k].sail, k); for (const k of ['osa', 'u206', 'la']) ok(SPR[k].hull, k); return F; }"""

LINES = r"""(() => { const L = [], T = SUBSAY, O = OSASAY, add = (w, ...x) => x.forEach(t => L.push([w, t]));
  add('CARON', T.ping, T.near, T.asroc, T.torpHit, T.torpMiss, T.deadDeep); add('SABRE 3', SIGHT2.juliett, T.up, T.fire, T.dive, T.crash, T.home, T.dead, T.scope, T.torpBeach, T.wHome, O.see, O.fire, O.back, O.home, O.dead); add('GRAY CHECKER', T.fly, T.buoy, T.drop);
  add('U 23', O.uHere, O.uFire, O.uHit, O.uMiss, O.uHome, T.torpHit); add('PROVIDENCE', O.la, O.laHit); for (const k in NAVY) add(NAVY[k].call, T.tracks, T.decoy, T.torpGot);
  for (const k in CALLNAME) if (['trench', 'arty', 'th', 'aa'].some(x => k.startsWith(x))) add(CALLNAME[k] + ' 1', T.see, T.kill, O.shoot, O.kill);
  return L.filter(([w, t]) => { const v = VOX.voiceFor(w); return !v || !VOX.plan(t, v); }).map(([w, t]) => [VOX.voiceFor(w) || w, t]); })()"""

if __name__ == '__main__':
    part = sys.argv[1] if len(sys.argv) > 1 else ''
    lun.LINES = LINES; bad = lun.silent() if part in ('', 'voices') else []
    for x in bad: print('  FAIL  not recorded:', *x)
    if part == 'voices' or bad: print('PASS' if not bad else 'FAIL'); sys.exit(1 if bad else 0)
    run('subs', {k: v for k, v in SCEN.items() if part in k})
