// ---------------------------------------------------------------------------
// AN-2 COLT (James, 1 Dec): another way in for a Spetsnaz pair. The big Antonov biplane flies in low and
// slow, under the radar: our air defence only picks it up when it is close enough to see. It lands in a
// field near one of our positions, two operators get out and go for it, and the Colt sits with its engine
// running. When they come back (or it has waited long enough) it takes off and heads home. On the ground
// it is a sitting duck for anything that shoots.
// ---------------------------------------------------------------------------
const AN2 = { from: 18, share: .35,   /* from mission 19: the Hip arrives at 16, the Colt a few missions later (release-schedule audit, 1 Dec) */ team: 2, wait: 70, life: 45, low: 14, roll: 120, radar: .45, gap: 44 };
Object.assign(EDEF, { an2: { name: 'An-2 Colt', hp: 150, spd: 50, arm: 0, bounty: 26, lives: 1, block: 'no', dps: 0, r: 14, air: true } });
Object.assign(THREAT, { an2: 'Biplane transport. Flies low and slow, under the radar, lands in a field and lets out a Spetsnaz pair, then waits for them. Radar air defence only sees it close in; on the ground anything can hit it.' });
Object.assign(NAME1, { an2: 'a Colt' }); Object.assign(SHORT, { an2: 'An-2' }); Object.assign(PLURAL, { an2: 'An-2 Colts' }); Object.assign(INTEL_SHORT, { an2: 'COLT' });
Object.assign(ENEMY_INFO, { an2: { title: 'Antonov An-2 "Colt" utility biplane', weap: 'Unarmed, carries a Spetsnaz pair', weak: 'Hard to see on radar: Vulcans and missiles only pick it up close in. Once it lands, anything can shoot it.' } });
Object.assign(THREAT_PTS, { an2: 8 });
function an2Sprite() {
  // seen from above: the great fabric upper wing (18 m), fat fuselage, radial engine, wide tailplane, red stars on the wing
  const pm = new PM(34, 48), cy = 24, olive = (x, y) => vnoise(x * .3, y * .3, 92) > .58 ? hexc('#5e6a3c') : hexc('#6c7846'), dk = hexc('#3e4628'), ln = hexc('#56603a');
  pm.poly([[5, cy - 8], [2, cy - 8], [1, cy + 8], [5, cy + 8]], olive);   // tailplane
  pm.poly([[2, cy - 2], [27, cy - 2.6], [30, cy - 2], [31, cy], [30, cy + 2], [27, cy + 2.6], [2, cy + 2]], olive);   // fuselage
  pm.ell(31, cy, 2.4, 2.8, hexc('#3a3a34')); pm.set(32, cy - 1, hexc('#6a6a60'));   // radial engine cowling
  pm.rect(17, 2, 7, 44, olive); pm.set(17, 2, 0); pm.set(23, 2, 0); pm.set(17, 45, 0); pm.set(23, 45, 0);   // upper wing, rounded tips
  for (let y = 4; y < 45; y += 3) pm.line(18, y, 22, y, ln);   // fabric ribs
  pm.line(23, 3, 23, 44, hexc('#7c8854')); pm.line(17, 3, 17, 44, dk);   // leading edge catches the light, trailing edge in shade
  for (const s of [-1, 1]) { const y = cy + s * 15; pm.rect(19, y - 1, 3, 3, hexc('#e8e8e0')); pm.set(20, y, hexc('#c0302a')); pm.set(19, y, hexc('#c0302a')); pm.set(21, y, hexc('#c0302a')); pm.set(20, y - 1, hexc('#c0302a')); pm.set(20, y + 1, hexc('#c0302a')); }   // red stars
  pm.rect(25, cy - 1, 3, 2, PAL.glass); pm.set(26, cy - 1, PAL.glassL);   // cockpit glazing
  pm.line(1, cy, 6, cy, dk);   // fin
  for (const x of [8, 11, 14]) pm.set(x, cy - 2, PAL.glass);   // cabin windows
  return finish(pm, .2, .3);
}
// turn a Hip insertion into a Colt now and then (called from newUnitSpawn)
function an2Convert(e) {
  const k = e.hp / e.def.hp; e.type = 'an2'; e.def = EDEF.an2; e.hp = e.max = Math.round(EDEF.an2.hp * k); e.r = EDEF.an2.r; e.spd = e.cs = EDEF.an2.spd; e.arm = 0;
  e.unit = sovUnit('an2'); e.zt = AN2.low; e.z = AN2.low; e.lowRadar = true;
  e.an2 = { st: 'path', at: e.P.len * rand(.3, .5) };
}
// can this air-defence position see it? Radar has it only in the last part of its range: the gunners have to see it
function airSeen(t, e, R) { return !e.lowRadar || dist(t.x, t.y, e.x, e.y) < R * AN2.radar; }
/* on the ground the Colt keeps clear of every position: how close would this stretch bring it? */
const an2Gap = (x, y) => G.towers.reduce((m, t) => t.lifted ? m : Math.min(m, dist(t.x, t.y, x, y)), 1e9);
function an2RunGap(e, go) {   // the take-off run towards heading go, as 'roll' flies it, until the wheels are up
  let { x, y, ang } = e, v = 4, z = 0, m = 1e9; const dt = .05;
  for (let i = 0; i < 200 && z <= 3; i++) { ang = turnTo(ang, go, 1.2 * dt); v = Math.min(e.cs * 1.2, v + dt * 22); x += Math.cos(ang) * v * dt; y += Math.sin(ang) * v * dt; if (v > e.cs * .9) z += dt * 7; m = Math.min(m, an2Gap(x, y)); }
  return m;
}
function an2Heading(e) {   // east, the way home, if that is clear; otherwise the nearest heading that is
  let best = 0, bg = -1; for (let i = 0; i < 16; i++) { const go = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * TAU / 16, g = an2RunGap(e, go); if (g >= AN2.gap) return go; if (g > bg) { bg = g; best = go; } } return best;
}
function an2Field(T, from) {
  // a stretch of open ground near the position: try points round it, away from roads, inside the map
  let best = null, bs = -1e9;
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * TAU, r = rand(95, 140), x = T.x + Math.cos(a) * r, y = T.y + Math.sin(a) * r; if (x < 60 || x > WW - 60 || y < 60 || y > WH - 60) continue;
    const nr = nearestRoad(x, y), clear = Math.min(60, nr.d) - G.towers.filter(o => dist(o.x, o.y, x, y) < 50).length * 40;
    const la = Math.atan2(y - from.y, x - from.x); let lg = 1e9; for (let d = 0; d <= 80; d += 10) lg = Math.min(lg, an2Gap(x - Math.cos(la) * d, y - Math.sin(la) * d));   /* the landing run */
    const sg = SLOTS.reduce((m, q) => Math.min(m, dist(q[0], q[1], x, y)), 1e9);   /* and not beside an empty site: a position built there while it waits would be on top of it */
    const sc = clear - (lg < AN2.gap ? 200 : 0) - (sg < AN2.gap ? 100 : 0) - dist(x, y, from.x, from.y) * .05; if (sc > bs) { bs = sc; best = { x, y }; }
  }
  return best;
}
function updAn2(e, dt) {   // returns true while the Colt is off its road
  const H = e.an2, sp = (v) => { e.x += Math.cos(e.ang) * v * dt; e.y += Math.sin(e.ang) * v * dt; };
  if (H.st === 'path') {
    if (e.d < H.at) { e.z = AN2.low + Math.sin(G.t * 1.7 + e.id) * 1.2; return false; }
    const T = G.towers.filter(t => !t.lifted && t.type !== 'aa').sort((a, b) => dist(a.x, a.y, e.x, e.y) - dist(b.x, b.y, e.x, e.y))[0];
    const F = T && an2Field(T, e); if (!F) { H.st = 'none'; return false; }
    H.t = T; H.lx = F.x; H.ly = F.y; const a = Math.atan2(F.y - e.y, F.x - e.x); H.ax = F.x - Math.cos(a) * AN2.roll; H.ay = F.y - Math.sin(a) * AN2.roll; H.st = 'fly'; H.ft = 0;
    RADIO.say('scout', 'Low and slow contact! It is a Colt biplane, under the radar. It is going to land troops!', { col: '#ff8a6a', pri: 2 });
  }
  if (H.st === 'none') return false;
  if (H.st === 'fly') {   // line up for the field, then settle onto it
    H.ft += dt; const d = dist(e.x, e.y, H.ax, H.ay);
    e.ang = turnTo(e.ang, Math.atan2(H.ay - e.y, H.ax - e.x), 1.6 * dt); sp(e.cs); e.z = AN2.low;
    if (d < 18 || H.ft > 25) { H.st = 'land'; e.ang = Math.atan2(H.ly - e.y, H.lx - e.x); H.v = e.cs; }
  } else if (H.st === 'land') {   // touchdown and a short roll in the grass
    const d = dist(e.x, e.y, H.lx, H.ly); H.v = Math.max(6, Math.min(H.v, d * .9)); sp(H.v); e.z = Math.max(0, e.z - dt * 9);
    if (e.z <= 0 && Math.random() < dt * 14) FX.puffDust(e.x - Math.cos(e.ang) * 12, e.y - Math.sin(e.ang) * 12, 1, .9);
    if (d < 6 || (e.z <= 0 && H.v <= 6.5)) {
      H.st = 'drop'; e.air = false; e.z = 0; H.k = 0; H.dt = .6; H.wait = AN2.wait; H.riders = [];
      RADIO.say('scout', 'The Colt is down in the field! Troops getting out!', { col: '#ff8a6a', pri: 2 });
    }
  } else if (H.st === 'drop') {
    H.dt -= dt;
    if (H.dt <= 0 && H.k < AN2.team) {
      H.dt = .7; H.k++; const s = spawnEnemy('spz', e.path, e.d, 0, e.P);
      s.x = e.x - Math.cos(e.ang) * 6 + Math.sin(e.ang) * 7; s.y = e.y - Math.sin(e.ang) * 6 - Math.cos(e.ang) * 7; s.free = { t: H.t, sab: 0, done: 0, life: AN2.life, ride: e }; H.riders.push(s);
      FX.puffDust(s.x, s.y, 1, .5); if (H.k === 1) HINTS.add('an2', 1);
    }
    if (H.k >= AN2.team) H.st = 'wait';
  } else if (H.st === 'wait') {   // engine ticking over until the team is back aboard
    H.wait -= dt;
    if (!H.riders.some(s => s.alive) || H.wait <= 0) { H.st = 'roll'; H.v = 4; H.go = an2Heading(e);
      RADIO.say('scout', H.riders.some(s => s.boarded) ? 'The Colt is taking off with its team!' : 'The Colt is taking off empty!', { col: '#ff8a6a', pri: 1 }); }
  } else if (H.st === 'roll') {   // turn towards home (east) or the nearest clear heading, run and lift off
    e.ang = turnTo(e.ang, H.go, 1.2 * dt); H.v = Math.min(e.cs * 1.2, H.v + dt * 22); sp(H.v);
    if (Math.random() < dt * 16) FX.puffDust(e.x - Math.cos(e.ang) * 12, e.y - Math.sin(e.ang) * 12, 1, 1);
    if (H.v > e.cs * .9) { e.z = Math.min(AN2.low, e.z + dt * 7); if (e.z > 3) e.air = true; }
    if (e.z >= AN2.low) H.st = 'out';
  } else if (H.st === 'out') {
    e.ang = turnTo(e.ang, 0, 1 * dt); sp(e.cs * 1.15); e.z = AN2.low + Math.sin(G.t * 1.7 + e.id) * 1.2;
    if (e.x > WW + 60 || e.y < -60 || e.y > WH + 60) { e.alive = false; e.left = true; }
  }
  return true;
}
// called from updSpetsnaz: a Colt team goes back to its aircraft after one job, or when time runs out
function an2Return(e, F, dt) {
  const P = F.ride; if (!P || !P.alive || !P.an2 || (P.an2.st !== 'wait' && P.an2.st !== 'drop')) { F.ride = null; return false; }
  const d = dist(e.x, e.y, P.x, P.y); if (d < 9) { e.alive = false; e.left = true; e.boarded = true; return true; }
  e._goal = [P.x, P.y]; const a = Math.atan2(P.y - e.y, P.x - e.x); e.ang = turnTo(e.ang, a, 6 * dt); e.tang = e.ang; e.x += Math.cos(a) * e.cs * 1.1 * dt; e.y += Math.sin(a) * e.cs * 1.1 * dt; e.d += e.cs * dt * .2;
  return true;
}
HINT_TXT.an2 = ['Spetsnaz by biplane', 'An An-2 Colt has landed two Spetsnaz near one of your positions. They set charges that knock it out for a while, then run back to the plane. It waits for them on the ground, where anything can hit it.'];
// airborne Colts: shadow on the ground, the plane, and its propeller disc
function drawAn2Air(c) {
  for (const e of G.enemies) if (e.type === 'an2' && e.alive && e.air && e.vis !== false) {
    const f = clamp(e.z / 20, .1, 1); drawRotSh(c, SPR.an2.hull, e.x / 2 + 6 * f, e.y / 2 + 9 * f, e.ang);
    const px = e.x / 2, py = (e.y - e.z) / 2; drawRot(c, SPR.an2.hull, px, py, e.ang); an2Prop(c, e, px, py);
  }
}
/* the four blades seen edge-on: each goes long and short as it comes round */
function an2Prop(c, e, px, py) { edgeProp(c, px + Math.cos(e.ang) * 14.6, py + Math.sin(e.ang) * 14.6, e.ang, 4.8, G.t * 27 + e.id, 2); }
