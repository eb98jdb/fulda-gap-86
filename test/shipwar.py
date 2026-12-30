"""NATO ships can be hurt (James, 30 Dec: "add hit points to nato ships - they should be able to be attacked by lun and other Soviet
naval vessels"; src/07zzl_shipwar.js): strength, fires, leaving, sinking, their own guns, and who attacks them.

    python3 test/shipwar.py            (build first: ./build.sh)
"""
import json, sys
import lun
from scenlib import run

SCEN = {}
SEA = lun.START + r"""
  const sea = (li, k, s = 7) => { start(li, s); G.hoverPlan = null; G.xsov = null; G.navyPlan = { gun: null, amphib: null }; G.ships = []; return k ? ship(k) : null; };
  const ship = k => { const S = spawnShip(k); S.x = S.stX = WW * .5; S.y = laneY(S.x); S.st = 'station'; S.stT = 0; return S; };
  const shoot = (S, up = 0) => { const t = { x: S.x, y: S.y - 220 }; (G.moskits = G.moskits || []).push({ x: t.x, y: t.y, z: 26, ang: Math.PI / 2, v: 300, t: up, tg: S, tx: S.x, ty: S.y, sm: 0, hu: 5 }); };
  const odds = f => { const r = Math.random; Math.random = f; return () => { Math.random = r; }; };
"""

SCEN['a missile sets a ship on fire, more of them drive her off and sink her; the battleship never sinks'] = '() => { ' + SEA + r"""
  for (const k of ['dd', 'lst', 'lha']) { const S = sea(26, k), n0 = SHIPW.ciws[k]; SHIPW.ciws[k] = 0; shoot(S); run(4); ok(S.hp < S.max && S.burns.length === 1, k + ' was not hurt'); let n = 1, left = false;
    while (S.st !== 'sink' && n < 12) { shoot(S); run(2); left = left || S.limp; n++; } SHIPW.ciws[k] = n0; ok(S.st === 'sink', k + ' never sank'); ok(n >= 3, k + ' sank after ' + n + ' missiles'); ok(left, k + ' never tried to leave'); ok(G.rafts.length > 3, 'no rafts'); run(SHIPW.sink + 1); ok(!G.ships.includes(S), k + ' is still there');
    run(SHIPW.raft + 5); ok(!G.rafts.length, 'rafts for ever'); ok(newsEvents({}).some(t => t.includes(NAVY[k].name.split(' (')[0])), 'the paper does not know'); }
  const B = sea(28, 'bb'); SHIPW.ciws.bb = 0; for (let i = 0; i < 16; i++) { shoot(B); run(1.6); } ok(B.st !== 'sink' && B.limp, 'the Iowa: ' + B.st + ' ' + B.limp); SHIPW.ciws.bb = .4; run(90); ok(!G.ships.includes(B), 'the Iowa did not leave'); return F; }"""

SCEN['Phalanx stops some missiles, and only some'] = '() => { ' + SEA + r"""
  for (const k of ['dd', 'bb']) { const S = sea(26, k); let hit = 0, N = 60; for (let i = 0; i < N; i++) { S.hp = S.max = 1e6; S.burns = []; S.st = 'station'; shoot(S, .6); run(2.5); hit += S.burns.length; } const f = 1 - hit / N; ok(Math.abs(f - SHIPW.ciws[k]) < .2, k + ' stopped ' + f.toFixed(2)); } return F; }"""

SCEN['a burning ship fires more slowly and puts her fires out'] = '() => { ' + SEA + r"""
  const S = sea(26, 'dd'); S.cd = 100; run(10); const a = 100 - S.cd; hurtShip(S, S.max * .5, 4, 0); S.cd = 100; run(10); const b = 100 - S.cd; ok(b < a * .75, 'guns ' + a.toFixed(1) + ' against ' + b.toFixed(1)); run(60); ok(S.hp >= S.max * SHIPW.burn - 1, 'still burning at ' + (S.hp / S.max).toFixed(2)); run(30); ok(S.hp < S.max * .75, 'repaired like new'); return F; }"""

SCEN['the Lun goes for a ship now and then, never on its first run, and the destroyer fires back'] = '() => { ' + SEA + r"""
  let first = 0, later = 0, hurt0 = 0, sam = 0, shore = 0; for (let s = 2; s < 10; s++) { const S = sea(26, 'dd', s); SLOTS.forEach((q, i) => { if (i < 5) build(i, 'arty'); }); const e = spawnEnemy('lun', 0, 0); e.hp = e.max = 1e7; let r = 0;
    run(110, () => { for (const t of G.towers) { syncTowerHp(t); t.thp = t.tmax; } if (e.lun.st === 'run' && e.lun.run !== r) { r = e.lun.run; if (isShip(e.lun.tg)) { if (r === 1) first++; else later++; } else shore++; } return !e.alive; }); ok(!e.alive, 'it never went home'); if (S.hp < S.max) hurt0++; if (e.hp < 1e7) sam++; }
  ok(!first, 'a ship on its first run'); ok(later >= 3, 'ships: ' + later); ok(shore > later, 'more at ships than at the shore: ' + later + ' against ' + shore); ok(hurt0 >= 2, 'ships hurt: ' + hurt0); ok(sam >= 2, 'Sea Sparrows hit it in ' + sam); return F; }"""

SCEN['a hovercraft and a destroyer fire at each other'] = '() => { ' + SEA + r"""
  const S = sea(26, 'dd'), e = spawnEnemy('aist', 0, 0); e.aist = { st: 'in', bx: S.x + 200, by: coastY(S.x + 200) + 6, sx: S.x + 200, q: ['inf'], ut: 0 }; e.x = S.x + 170; e.y = -70; e.ang = e.tang = 1.5; const h = e.hp; run(14, () => !e.alive || e.aist.st === 'unload'); ok(S.hp < S.max, 'the ship was not hit'); ok(S.hp > S.max * .6, 'one hovercraft took ' + (1 - S.hp / S.max).toFixed(2)); ok(e.hp < h, 'she did not fire back'); return F; }"""

SCEN['aircraft lose their deck and leave; a battle without ships goes on'] = '() => { ' + SEA + r"""
  start(26); G.hoverPlan = null; G.xsov = null; G.ships = []; G.navyPlan = { gun: null, amphib: null }; launchAmphib('harrier'); const S = G.ships[0]; S.st = 'station'; S.x = S.stX; const a = G.air.filter(q => q.ship === S); ok(a.length === 2, 'no Harriers'); a[0].st = 'back'; a[0].z = 36; a[0].v = 200; a[0].x = S.x; a[0].y = S.y + 300;
  shipStrong(S); hurtShip(S, 1e5); ok(!G.air.includes(a[1]) && G.air.includes(a[0]), 'the wrong aircraft were lost'); run(40); ok(a[0].x < -300, 'it is still over the map at ' + Math.round(a[0].x)); ok(!navalCall({ call: 'X', num: 1 }, { x: 500, y: 500 }), 'guns from the bottom of the sea'); shipCard(S); return F; }"""

SCEN['draws at every zoom without dice, whole, burning and sinking'] = '() => { ' + SEA + r"""
  for (const k of ['dd', 'bb', 'lha', 'lst']) { const S = sea(26, k); QUAL.lv = 0; for (const st of ['hurt', 'sink']) { if (st === 'hurt') hurtShip(S, S.max * .5, 6, 1); else if (k !== 'bb') { hurtShip(S, 1e6); run(9); } for (const z of [.6, 1, 2, 4, 8]) { setZoom(z); camCentre(S.x, S.y); const r = Math.random, a = drawNavy; let n = 0, m = 0; drawNavy = c => { m++; Math.random = () => { n++; return r(); }; try { a(c); } finally { Math.random = r; } }; renderWorld(); HD.flush(); drawNavy = a; ok(!n, k + ' ' + st + ' threw ' + n + ' dice at ' + z); ok(m, 'not drawn'); } } } return F; }"""

LINES = r"""(() => { const L = [], T = SHIPSAY; for (const k in NAVY) { const c = NAVY[k].call; for (const t of [T.inb, T.got, T.hit, T.limp, T.out]) L.push([c, t]); if (SHIPW.sam[k]) L.push([c, T.sam]); }
  L.push([NAVY.bb.call, T.bbHit], ['SPADES 1-1', T.deck], ['SWIFT 1', T.deck], ['scout', T.swing], ['scout', T.fire], ['cmd', T.lst], ['cmd', T.dd], ['cmd', T.lha]);
  const W = { scout: 'SABRE 3', cmd: 'BLACKHORSE 6' }; return L.map(([w, t]) => [W[w] || w, t]).filter(([w, t]) => { const v = VOX.voiceFor(w); return !v || !VOX.plan(t, v); }).map(([w, t]) => [VOX.voiceFor(w) || w, t]); })()"""

if __name__ == '__main__':
    part = sys.argv[1] if len(sys.argv) > 1 else ''
    lun.LINES = LINES; bad = lun.silent() if part in ('', 'voices') else []
    for x in bad: print('  FAIL  not recorded:', *x)
    if part == 'voices' or bad: print('PASS' if not bad else 'FAIL'); sys.exit(1 if bad else 0)
    run('shipwar', {k: v for k, v in SCEN.items() if part in k})
