// ---------------------------------------------------------------------------
// THE MISSILE BOATS AND OUR OWN SUBMARINES (30 Dec, the last three of James's "Everything in the plan").
//   osa   two Project 205U missile boats, Osa II to NATO: 40 knots, four P-15U each. They run in, fire two at a ship (or, with no ship
//         there, at a position: Indian Osas burned Karachi's oil tanks with them in 1971), race away and come back for the other two.
//         They are boats of the e.sub kind that never dive, so everything that can hit a surfaced submarine can hit them.
//   u206  a German Type 206, U 13 to U 30: comes by itself when Soviet boats are about, only its tower ever showing, and steers its torpedoes
//         down a wire. One visit a battle.
//   la    a Los Angeles, with Tomahawks: comes up just far enough to fire one or two at the thickest column, uncalled, then goes.
//         A Tomahawk needed its target planned hours ahead, so hitting a column on the move is a liberty.
// Models 02wzd_osa.js, sounds 05t_subfx.js, voices common24, test/subs.py.
// ---------------------------------------------------------------------------
Object.assign(SUB_SAIL, { u206: 1.6, la: 21 });
Object.assign(SUB, {
  osa: { spd: 108, slow: 34, turn: 1.15, visits: 2, pair: 2, gap: 1.8, away: [10, 17], r: [300, 420], flee: .3 },
  u206: { spd: 44, n: 4, cd: 9, r: 250, v: 96, wait: 14, odds: .6, d: .74 },
  la: { spd: 14, n: [1, 2], gap: 2.4, need: 5, first: 70, cd: 95, most: 2, d: .72 } });
const P15 = { v0: 50, acc: 170, max: 260, turn: 1.9, dmg: 80, cap: .36, splash: 62, near: .4, men: 70, sup: 5, life: 14, ship: 100, ciws: .3, hawk: .75, z: 20, spr: 'p15', boost: 1.3 };
const TLAM = { v0: 30, acc: 60, max: 165, turn: 1.6, z: 44, r: 96, dmg: 420, life: 22, boost: 1.2 };
const OSASAY = {
  see: 'Fast missile boats, coming in from the sea!', fire: 'Missiles away from those boats!', back: 'They are turning back. They will come again.', home: 'The missile boats are out of missiles. They are running for home.', dead: 'Missile boat destroyed!', shoot: 'Missile boat! Firing!', kill: 'That boat is finished!',
  uHere: 'This is U 23. We have the contact. Keep your ships clear.', uFire: 'Torpedo running. Wire is good.', uHit: 'Hit! Target is breaking up!', uMiss: 'Torpedo has missed. Reloading.', uHome: 'U 23, breaking off. Good hunting.',
  la: 'Tomahawks away. Look to the sea.', laHit: 'Tomahawk on target.' };
XSOV.kinds.push('osa'); XSOV.odds.osa = .6; XSOV.n.osa = 2;
Object.assign(EDEF, { osa: { name: 'Osa-class missile boat', hp: 170, spd: SUB.osa.spd, arm: 1, bounty: 70, lives: 0, block: 'no', dps: 0, r: 16 } });
Object.assign(THREAT, { osa: 'Fast missile boat. It runs in, fires two heavy missiles at your ships or positions, races away and comes back with two more. Thin-skinned: any hit hurts it.' });
Object.assign(NAME1, { osa: 'a missile boat' }); Object.assign(SHORT, { osa: 'missile boat' }); Object.assign(PLURAL, { osa: 'Osa-class missile boats' }); Object.assign(INTEL_SHORT, { osa: 'OSA' });
Object.assign(ENEMY_INFO, { osa: { title: 'Project 205U "Osa II" missile boat', weap: '4 × P-15U missiles, two twin 30mm AK-230', weak: 'Speed is its only protection. Naval guns, helicopters, aircraft and artillery all sink it, best while it slows down to fire.' } });
HINT_TXT.osa = ['Missile boats', 'Osas come in pairs at forty knots. They slow down to fire two missiles each, then race out to sea and come back for one more try. Hit them while they are slow. The ships\' Phalanx guns stop some of the missiles, and so can a HAWK battery.'];
AIM_MORE.osa = 20; MAV_PRI.osa = 6; SIGHT2.osa = OSASAY.see;
HINT_TXT.u206 = ['German submarine', 'A small German submarine may slip into your waters when Soviet boats are about. It hunts them with wire-guided torpedoes. You do not call it.'];
HINT_TXT.la = ['Tomahawks from the sea', 'An American submarine off the coast fires a Tomahawk cruise missile or two at the thickest column on the road. You do not call it.'];
ORDER.u206 = ['The Navy', 'German submarine', 'The German Navy has a small submarine off this coast. When Soviet submarines or missile boats come, it may slip in and hunt them with wire-guided torpedoes. You do not call it.'];
ORDER.la = ['The Navy', 'Tomahawks from the sea', 'An American submarine has been put at your disposal. When a thick column is on the road it may come up and fire one or two Tomahawk cruise missiles at it. You do not call it.'];
Object.assign(STRIKE_N, { u206: 'Type 206 submarine (West Germany)', la: 'Tomahawk missiles (US Navy)' });

// ------------------------------------ Osa ------------------------------------
const OSA_GAP = 34, osaMates = e => G.enemies.filter(q => q.type === 'osa' && q.alive && q !== e);
function osaSpawn(e) {
  const m = osaMates(e)[0], s = e.sub; s.slot = m ? 1 - m.sub.slot : 0; if (m) s.dir = m.sub.dir; s.st = 'in'; s.d = 0; osaIn(e);
  if (!m) { RADIO.say('scout', OSASAY.see, { pri: 2, col: '#ff8a6a', delay: 2, key: 'osaS', gap: 30 }); HINTS.add('osa', 3); }
}
function osaIn(e) {
  const s = e.sub, K = SUB.osa, tg = s.tg = osaPrey(e), tx = tg ? tg.x : WW / 2; if (s.visit === 0 && !s.set) s.set = 1; else { const m = osaMates(e).find(q => q.sub.st === 'in'); s.dir = m ? m.sub.dir : -s.dir; }
  s.tx = clamp(tx - s.dir * (rand(...K.r) + s.slot * 60), 90, WW - 90); e.x = s.dir > 0 ? -60 - s.slot * 70 : WW + 60 + s.slot * 70; e.y = 46 + s.slot * 40; e.ang = e.tang = s.dir > 0 ? 0 : Math.PI; s.st = 'in'; s.t = 0; s.v = K.spd; s.visit++; s.trail = [];
}
const osaPrey = e => { const C = subShips(); return C.length ? C.map(S => [S, (S.k === 'bb' ? .4 : 1) + Math.random()]).sort((a, b) => b[1] - a[1])[0][0] : sovPick(G.towers.filter(t => !t.lifted), { cls: 'arty', x: e.x, y: e.y, r: 2600, dmg: P15.dmg, noise: 1.4 }); };
function updOsa(e, dt) {
  const s = e.sub, K = SUB.osa; if (s.st === 'away') { if ((s.wait -= dt) <= 0) osaIn(e); return; }
  let want, v = K.spd; const lane = clamp(46 + s.slot * 40 + Math.sin(s.t * .8 + s.slot * 2) * 12, 26, Math.max(40, laneY(clamp(e.x, 0, WW)) - 44));
  if (s.st === 'in') { want = Math.atan2(lane - e.y, s.dir * 130); if ((s.tx - e.x) * s.dir < 30) { s.st = 'shoot'; s.t = 0; s.shot = 0; s.cd = .6; } }
  else if (s.st === 'shoot') {
    if (!s.tg || !lunLive(s.tg)) s.tg = osaPrey(e); v = K.slow; want = s.tg ? Math.atan2(s.tg.y - e.y, s.tg.x - e.x) : e.ang; const c = Math.cos(want); if (Math.abs(want - Math.PI / 2) < .9) want = Math.PI / 2 - .9 * (Math.sign(c) || s.dir);   // never straight at the beach
    if (!s.tg || s.n <= 0 || s.t > 14) osaOut(e); else if (Math.abs(angDiff(e.ang, want)) < .16 && (s.cd -= dt) <= 0) { if (s.shot >= K.pair) osaOut(e); else { osaFire(e, s.tg); s.cd = K.gap; } }
  } else { want = Math.atan2(lane - 8 - e.y, -s.dir * 130); if (s.dir > 0 ? e.x < -80 : e.x > WW + 80) { if (s.n <= 0 || s.fled || s.visit >= K.visits) { e.alive = false; e.left = true; if (!osaMates(e).length) RADIO.say('scout', OSASAY.home, { pri: 1, key: 'osaH', gap: 30 }); } else { s.st = 'away'; s.wait = rand(...K.away); } return; } }
  e.ang = turnTo(e.ang, want, K.turn * dt); s.v += (v - s.v) * Math.min(1, dt * (v < s.v ? .9 : .7)); e.x += Math.cos(e.ang) * s.v * dt; e.y = clamp(e.y + Math.sin(e.ang) * s.v * dt, 22, Math.max(40, laneY(clamp(e.x, 0, WW)) - 30)); e.stopped = false; e.tang = e.ang; e.cs = s.v;
  for (const m of osaMates(e)) if (m.sub.st !== 'away') { const dx = e.x - m.x, dy = e.y - m.y, d = Math.hypot(dx, dy) || 1, k = (OSA_GAP - d) * Math.min(1, dt * 5); if (k > 0) { e.x += (dx / d || s.slot * 2 - 1) * k; e.y = clamp(e.y + dy / d * k, 22, Math.max(40, laneY(clamp(e.x, 0, WW)) - 30)); } }   // they keep a boat's length apart, also when the lane is narrow
  if (!s.fled && e.hp < e.max * K.flee) { s.fled = true; osaOut(e); }
  /* the wake: two furrows from the bow, a boiling white patch behind the three screws */
  if ((s.trT = (s.trT || 0) - dt) <= 0) { s.trT = .05; const [x, y] = subAt(e, -18); s.trail.push({ x, y, ang: e.ang, t: 0, v: s.v }); } for (const p of s.trail) p.t += dt; while (s.trail.length && s.trail[0].t > 3) s.trail.shift();
  s.fz = (s.fz || 0) + dt * s.v * .22; while (s.fz >= 1) { s.fz--; const sd = Math.random() < .5 ? 1 : -1, [x, y] = subAt(e, rand(8, 17), sd * rand(1, 3)), q = e.ang + sd * 1.1; FX.blob(x, y, RAMP.smokeW, 1, rand(1.4, 3), rand(.25, .55), { vx: Math.cos(q) * s.v * .35, vy: Math.sin(q) * s.v * .35, a: .55 }); }
  if (e.hp < e.max * .7 && Math.random() < dt * 14) { const [x, y] = subAt(e, rand(-9, 2)); FX.blob(x, y, RAMP.smokeO, 2, rand(4, 8), rand(1.4, 2.4), { vz: rand(14, 26), a: .7, fadeIn: true }); }
}
function osaOut(e) { const s = e.sub; s.st = 'out'; s.t = 0; if (s.n > 0 && !s.fled && s.visit < SUB.osa.visits) RADIO.say('scout', OSASAY.back, { pri: 1, key: 'osaB', gap: 20 }); }
function osaFire(e, t) {
  const s = e.sub, i = 4 - s.n, T = OSA_TUBE[i >> 1], v = (i & 1 ? 1 : -1) * T[2], [x, y] = subAt(e, T[1], v), [bx, by] = subAt(e, T[0] - 1, v); s.n--; s.shot++;
  (G.moskits = G.moskits || []).push({ K: P15, alive: true, air: true, r: 11, x, y, z: 6, ang: e.ang, v: P15.v0, t: 0, tg: t, tx: t.x, ty: t.y, sm: 0, hu: isShip(t) ? rand(-24, 20) : 0 }); sovMark(t, P15.dmg * .6, 5);
  for (let k = 0; k < 14; k++) { const a = e.ang + Math.PI + rand(-.5, .5), q = rand(30, 110); FX.blob(bx, by, RAMP.smokeW, 2, rand(3, 8), rand(.8, 2), { vx: Math.cos(a) * q, vy: Math.sin(a) * q, vz: rand(2, 12), drag: 1.8, a: .8, fadeIn: true }); } FX.light(bx, by, 90, .3, 'hot', .9); AU.p15(x);
  if (s.shot === 1) { RADIO.say('scout', OSASAY.fire, { col: '#ff6a4a', pri: 3, key: 'osaF', gap: 10 }); if (isShip(t)) setTimeoutG(1.2, () => shipUp(t) && shipSay(t, SHIPSAY.inb, { pri: 3, key: 'inbO', gap: 10 })); }
}
function drawWake(c, s) {
  const fine = c === HD.c; for (const p of s.trail || []) { const f = 1 - p.t / 3, k = p.t * 5 * (p.v / 100), ca = Math.cos(p.ang), sa = Math.sin(p.ang); if (f <= 0) continue; for (let i = 0; i < (fine ? 7 : 2); i++) { const h = hash2(i, Math.round(p.x * 3), 331) * 2 - 1, u = hash2(i, Math.round(p.y * 3), 332) * 4 - 2, v = i < 4 ? h * (1.6 + p.t) : Math.sign(h || 1) * (2 + k); c.fillStyle = `rgba(226,240,244,${(f * (i < 4 ? .5 : .3)).toFixed(2)})`; fleck(c, p.x / 2 + ca * u - sa * v, p.y / 2 + sa * u + ca * v, fine ? .5 + f * .5 : 1, fine ? .45 : 1); } }
}

// ------------------------------------ U 23 ------------------------------------
const U_COL = '#c8d8a8', uSay = (t, o) => RADIO.say('U 23', t, Object.assign({ col: U_COL, pri: 2 }, o));
const uGame = () => G.enemies.filter(e => e.sub && e.alive && e.x > 30 && e.x < WW - 30 && e.sub.st !== 'away');
const u206New = () => LV === firstLevelWith('feat', 'u206') + 1;   // the first coast mission after its orders (mission 27)
function updU206(dt) {
  let B = G.uboat; const K = SUB.u206;
  if (!B) { if (G.u206 === false || !COAST || !feat('u206') || G.endless && G.wave < 4) return; const E = uGame(); if (!E.length) { G.uT = 0; return; } if ((G.uT = (G.uT || 0) + dt) < K.wait) return; if (G.u206 === undefined && !(G.u206 = u206New() || Math.random() < K.odds)) return; G.u206 = false;
    const e = E[0], dir = e.x > WW / 2 ? 1 : -1; B = G.uboat = { x: dir > 0 ? -60 : WW + 60, y: 70, ang: dir > 0 ? 0 : Math.PI, dir, d: 1, st: 'in', n: K.n, cd: 2, t: 0, id: UID++, idle: 0 }; return; }
  B.t += dt; const E = uGame(), T = B.tg && E.includes(B.tg) ? B.tg : (B.tg = E.sort((a, b) => dist(a.x, a.y, B.x, B.y) - dist(b.x, b.y, B.x, B.y))[0]), run = (G.torps || []).some(p => p.u);
  let want = B.ang, v = K.spd; const ly = clamp(laneY(clamp(B.x, 0, WW)) - 50, 40, 130), side = x => Math.atan2(clamp(ly - B.y, -40, 40), (x - B.x) || 1);
  if (B.st === 'in') {
    if (T) { B.idle = 0; const d = dist(T.x, T.y, B.x, B.y); want = d > K.r * .7 ? side(T.x) : B.ang; if (d < K.r) v = 12; } else { v = 14; if (!run && (B.idle += dt) > 9) B.st = 'out'; }
    if (B.x > 40 && B.x < WW - 40 && !B.said) { B.said = true; uSay(OSASAY.uHere); }
    if (T && B.said && (B.cd -= dt) <= 0 && B.n > 0 && !run && dist(T.x, T.y, B.x, B.y) < K.r * 1.2) uFire(B, T); if (B.n <= 0 && !run) B.st = 'out';
  } else { if (!B.bye) { B.bye = true; uSay(OSASAY.uHome, { pri: 1 }); B.dir = B.x > WW / 2 ? 1 : -1; } want = side(B.dir > 0 ? WW + 300 : -300); if (B.x < -90 || B.x > WW + 90) { G.uboat = null; return; } }
  B.ang = turnTo(B.ang, want, .5 * dt); B.v = lerp(B.v ?? v, v, Math.min(1, dt * .8)); B.x += Math.cos(B.ang) * B.v * dt; B.y = clamp(B.y + Math.sin(B.ang) * B.v * dt, 30, Math.max(44, laneY(clamp(B.x, 0, WW)) - 34));
  const up = B.st === 'in' && T && dist(T.x, T.y, B.x, B.y) < K.r * 1.4 ? K.d : .95; B.d += clamp(up - B.d, -.12 * dt, .12 * dt);
  for (const h of seaVessels()) { const o = hullOverlap({ x: B.x, y: B.y, ang: B.ang, L: SUB.hull.u206.L, W: 8, v: B }, h); if (o) { B.x += o[1] * o[0]; B.y += o[2] * o[0]; } }
}
function uFire(B, T) {
  const K = SUB.u206, c = Math.cos(B.ang), s = Math.sin(B.ang), a = Math.atan2(T.y - B.y, T.x - B.x); if (Math.abs(angDiff(B.ang, a)) > 1.2) { B.ang = turnTo(B.ang, a, .02); return; }
  B.n--; B.cd = K.cd; const x = B.x + c * 28, y = B.y + s * 28; (G.torps = G.torps || []).push({ by: 'nato', u: B, tg: T, x, y, ang: B.ang, v: K.v, t: 0, tr: [], w: 1 }); AU.torpGo(x); uSay(OSASAY.uFire, { key: 'uF', gap: 6 });
  for (let i = 0; i < 6; i++) FX.blob(x + rand(-4, 4), y + rand(-3, 3), RAMP.smokeW, 1, rand(2, 4.5), rand(.4, .9), { a: .6 });
}

// ------------------------------------ Tomahawks ------------------------------------
/* the thickest knot of vehicles on the road */
function laPrey(need = SUB.la.need) {
  const E = G.enemies.filter(e => e.alive && !e.air && !e.sub && !e.lun && !e.aist && e.vis !== false && !outOfReach(e) && e.y > coastY(clamp(e.x, 0, WW)) + 60 && e.y < WH - 30); let b = null, bn = need - 1;
  for (const e of E) { let n = 0; for (const q of E) if (dist(e.x, e.y, q.x, q.y) < TLAM.r) n += q.arm > 0 ? 1.2 : .6; if (n > bn) { bn = n; b = e; } } return b;
}
function updLA(dt) {
  updTlams(dt); const K = SUB.la; let B = G.la;
  if (!B) {
    if (!COAST || !feat('la') || (G.laN || 0) >= K.most || G.wave < 2 || (G.laT = (G.laT ?? K.first) - dt) > 0) return; if ((G.laS = (G.laS || 0) - dt) > 0) return; G.laS = .8; const e = laPrey(); if (!e) return;
    const V = seaVessels(); let x = 0, bs = -1e9; for (let i = 0; i < 20; i++) { const q = rand(.12, .88) * WW, m = Math.min(400, ...V.map(h => Math.abs(h.x - q) - h.L)); if (m + rand(0, 60) > bs) { bs = m; x = q; } } if (bs < 90) return;
    G.laN = (G.laN || 0) + 1; G.la = { x, y: 34, ang: Math.random() < .5 ? .04 : Math.PI - .04, d: 1, st: 'up', t: 0, n: randi(...K.n), cd: 0, id: UID++ }; return;
  }
  B.t += dt; B.x += Math.cos(B.ang) * K.spd * dt;
  if (B.st === 'up') { B.d = Math.max(K.d, 1 - (1 - K.d) * B.t / 3); if (B.t > 4 && (B.cd -= dt) <= 0) { const e = B.n > 0 && laPrey(3); if (!e) { if (B.n <= 0 || B.t > 16) { B.st = 'down'; B.t = 0; } else B.cd = .5; } else { B.n--; B.cd = K.gap; tlamFire(B, e); } } }
  else { B.d = Math.min(1, B.d + dt * .06); if (B.d >= 1) { G.la = null; G.laT = K.cd; } }
}
function tlamFire(B, e) {
  const [x, y] = [B.x + Math.cos(B.ang) * 60, B.y + 10]; (G.tlams = G.tlams || []).push({ x, y, z: 0, ang: Math.PI / 2, v: TLAM.v0, t: 0, tg: e, tx: e.x, ty: e.y, sm: 0 });
  for (let i = 0; i < 30; i++) FX.blob(x + rand(-7, 7), y + rand(-5, 5), RAMP.smokeW, 2, rand(4, 10), rand(.7, 1.8), { vx: rand(-26, 26), vy: rand(-12, 16), vz: rand(20, 120), drag: 1.4, a: .85 }); FX.light(x, y, 110, .5, 'hot', 1); AU.splash(x); AU.tlam(x);
  if (!B.said) { B.said = true; RADIO.say('PROVIDENCE', OSASAY.la, { col: NAVY.dd.col, pri: 2 }); }
}
function updTlams(dt) {
  if (!G.tlams || !G.tlams.length) return;
  G.tlams = G.tlams.filter(m => {
    m.t += dt; if (!m.tg.alive || outOfReach(m.tg)) { const n = m.t < TLAM.life && G.enemies.filter(e => e.alive && !e.air && !e.sub && !e.lun && !e.aist && !outOfReach(e) && dist(e.x, e.y, m.tx, m.ty) < 260).sort((a, b) => dist(a.x, a.y, m.tx, m.ty) - dist(b.x, b.y, m.tx, m.ty))[0]; if (n) m.tg = n; } if (m.tg.alive) { m.tx = m.tg.x; m.ty = m.tg.y; }
    const d = dist(m.x, m.y, m.tx, m.ty); m.v = Math.min(TLAM.max, m.v + TLAM.acc * dt); if (m.t > .8) m.ang = turnTo(m.ang, Math.atan2(m.ty - m.y, m.tx - m.x), TLAM.turn * (d < 170 ? 3 : 1) * dt);
    const st = m.v * dt; m.x += Math.cos(m.ang) * st; m.y += Math.sin(m.ang) * st; m.z = d < 120 ? Math.min(m.z, 6 + d * .34) : m.t < TLAM.boost ? m.z + 62 * dt : m.z + (TLAM.z - m.z) * Math.min(1, dt);
    if (!m.dropped && m.t > TLAM.boost) { m.dropped = true; p6Drop(m); }
    if (!m.dropped) for (m.sm += st; m.sm > 0; m.sm -= 3) FX.blob(m.x + rand(-2, 2), m.y - m.z + rand(-1, 3), RAMP.smokeW, 2, rand(4, 7), rand(1.2, 2.2), { a: .75, vz: 3 });
    if (d > st + 8 && m.t < TLAM.life) return true;
    FX.explode(m.x, m.y, 2.5, { metal: true }); G.shake = Math.min(20, G.shake + 9); AU.moskitHit(m.x); LASTBY = { strike: { k: 'la', noBonus: true } }; splash(m.x, m.y, TLAM.r, TLAM.dmg, 'HE'); LASTBY = null; hurtFriendly(m.x, m.y, TLAM.r * .6, 40); RADIO.say('PROVIDENCE', OSASAY.laHit, { col: NAVY.dd.col, pri: 1, key: 'laH', gap: 15 }); return false;
  });
}
function drawOurSubs(c) {
  if (G.uboat && G.uboat.d < 1) drawSubBoat(c, Object.assign({ k: 'u206', st: 'in' }, G.uboat)); if (G.la && G.la.d < 1) drawSubBoat(c, Object.assign({}, G.la, { k: 'la', v: SUB.la.spd }));
  /* the wire behind a guided torpedo */
  for (const p of G.torps || []) if (p.u && c === HD.c) { c.save(); c.strokeStyle = 'rgba(200,220,190,.28)'; c.lineWidth = .12; c.beginPath(); c.moveTo(p.u.x / 2, p.u.y / 2); c.quadraticCurveTo((p.u.x + p.x) / 4, (p.u.y + p.y) / 4 + 6, p.x / 2, p.y / 2); c.stroke(); c.restore(); }
}
function drawTlams(c) {
  for (const m of G.tlams || []) { const x = m.x / 2, y = (m.y - m.z) / 2, up = m.t < TLAM.boost, a = up ? lerp(-Math.PI / 2, m.ang, clamp(m.t / TLAM.boost, 0, 1) ** 2) : m.ang; drawRotSh(c, SPR.tlam, x + 2 + m.z * .1, m.y / 2 + 2, m.ang, up ? 1 : 0); if (up && c === HD.c) motorFine(c, x - Math.cos(a) * 6, y - Math.sin(a) * 6, a, 2.4, true); drawRot(c, SPR.tlam, x, y, a, up ? 1 : 0); }
}
