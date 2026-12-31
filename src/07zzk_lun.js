// ---------------------------------------------------------------------------
// THE LUN (James, 30 Dec: "Add a lun class ekranoplan primarily for firing from sea to shore, manoeuvring at speed"). Project 903,
// MD-160: a 380-ton flying ship, half aeroplane and half missile boat, that rides on the air trapped between its wing and the sea at
// 450 km/h. One was built. Here it comes on the coast missions from 27: it runs in along the sea, swings toward the shore,
// fires a pair of Moskits at one position, breaks away seaward and turns round beyond the edge of the map. Three passes, six missiles,
// then home. It never crosses the beach and costs no lives. Air defence and fighters can hit it (from the nearest positions only missiles and a level 5 Gepard reach that far); nothing else can lead it.
// When it comes: xsovPlan (07zzj_xsov.js), as one of the experimental units. Model 02wzb_lun.js, sounds 05s_lunfx.js, test/lun.py.
// ---------------------------------------------------------------------------
const LUN = { spd: 205, slow: 160, turn: .62, passes: 3, pair: 2, gap: .7, away: [5, 8], sea: 212, close: 100, swing: 270, lead: 200, early: 210, half: 24, len: 39, reach: 760, wx: { storm: 1, blizzard: 1 },
  gun: { r: 215, gap: .11, burst: [1.1, 1.8], rest: [1.6, 2.6], dmg: 1.3 } };
/* Moskit: 300 kg of warhead at more than twice the speed of sound. cap: the most of a position's strength that one of them takes */
const MOSKIT0 = { v0: 110, acc: 620, max: 620, turn: 3.4, dmg: 95, cap: .4, splash: 62, near: .4, men: 70, sup: 6, life: 7 };
/* the lines below are recorded in voice/common22.js: change a word and it needs recording again (tools/voice/extra_lun.py, test/lun.py) */
XSOV.kinds.push('lun'); XSOV.odds.lun = .6;
Object.assign(XSOV.say, {
  lunSwing: ['It is turning in! It is lining up on the shore!'],
  lunFire: ['Missiles off the water! Big ones, coming ashore!'],
  lunAway: ['It has broken off. It will be back for another run.'],
  lunHome: ['It has fired everything it had. It is running for home.'],
  lunDead: ['It is down! It went into the sea like a falling building!'],
});
/* Stinger teams see eight hot engines over open water from far off: they fire at it from LUN_HOT beyond their ordinary reach */
const LUN_HOT = 110;
function stingAir(t, R) { return inRange(t.x, t.y, R + LUN_HOT, e => e.air && (e.lun || dist(t.x, t.y, e.x, e.y) <= R + e.r * .5) && airSeen(t, e, R)); }
Object.assign(EDEF, { lun: { name: 'Lun-class ekranoplan', hp: 1000, spd: LUN.spd, arm: 1, bounty: 200, lives: 0, block: 'no', dps: 0, r: 40, air: true } });
Object.assign(THREAT, { lun: 'Flying ship. It races along the sea and fires heavy missiles at positions ashore, two on each run. Stingers, HAWKs and fighters can reach it.' });
Object.assign(NAME1, { lun: 'an ekranoplan' }); Object.assign(SHORT, { lun: 'ekranoplan' }); Object.assign(PLURAL, { lun: 'Lun-class ekranoplans' }); Object.assign(INTEL_SHORT, { lun: 'LUN' });
Object.assign(ENEMY_INFO, { lun: { title: 'Project 903 "Lun" missile ekranoplan, MD-160', weap: '6 × 3M80 Moskit missiles, 2 × twin 23mm turrets', weak: 'Huge, and it always comes along the sea. Stingers, HAWKs and fighters reach it; Vulcans only from the beach. Smoke does not hide you from its radar.' } });
Object.assign(SIGHT, { lun: 'What on earth is that? A ship with wings, eight engines, skimming over the waves!' });
HINT_TXT.lun = ['Lun ekranoplan', 'A flying ship that rides just above the sea. On each run it swings toward the shore and fires two heavy missiles at the position marked with a red ring, then turns round beyond the map and comes again. Six missiles in all. Stingers, HAWKs and fighters can bring it down, best from the positions nearest the coast.'];
AIM_MORE.lun = 60;

function lunSpawn(e) {
  e.lun = { st: 'away', t: .5, dir: Math.random() < .5 ? 1 : -1, run: 0, n: 6, w: 0, q: [], gun: 0, gcd: 1, trail: [], trT: 0, v: LUN.spd }; e.x = e.lun.dir > 0 ? -400 : WW + 400; e.y = COAST ? coastY(0) - LUN.sea : 0; e.z = 5; e.ang = e.tang = e.lun.dir > 0 ? 0 : Math.PI; HINTS.add('lun', 3);
}
/* how far out it wants to be at x: well out to sea, closer in where it fires, and clear of anything afloat: on its seaward side, unless there is no room there */
function lunLane(e, x) {
  const L = e.lun, c = coastY(clamp(x, 0, WW)), u = L.tg ? (x - L.fx) * L.dir : 1e9, k = Math.exp(-((u / LUN.swing) ** 2)); let y = c - lerp(LUN.sea, LUN.close, k);
  for (const h of seaVessels()) {
    if (h.v === e) continue; const s = Math.abs(Math.sin(h.ang)), o = Math.abs(Math.cos(h.ang)), turn = h.v.st === 'out' && h.v.k ? 1 : 0;   /* a ship leaving comes about: allow her the room */
    const hx = h.L * Math.max(o, turn) + h.W * s, hy = h.L * Math.max(s, turn) + h.W * o, far = Math.abs(x - h.x) - hx - LUN.len; if (far > 620) continue;
    const up = h.y - hy - LUN.half - 24, dn = h.y + hy + LUN.half + 24, id = h.v.id, f = 1 - clamp((far - 260) / 360, 0, 1);   /* begun early: fresh from a firing run close in, it needs a third of the map to get out round her */
    if (!(id in L.pass)) L.pass[id] = up < 20 && dn < c - LUN.half - 6;   /* seaward or landward of her, settled once: it can't change sides close in */
    const to = L.pass[id] ? dn : up;
    if (L.pass[id] ? y < to : y > to) y = lerp(y, to, f * f * (3 - 2 * f));
  }
  return y;
}
/* its radar sees everything ashore: the most valuable position within reach of the sea, guns that fire back over the horizon first. It is seen from anywhere on the coast too (06g_fow.js) */
const lunPrey = e => sovPick(G.towers.filter(t => !t.lifted && t.y - coastY(t.x) < LUN.reach), { cls: 'arty', x: WW / 2, y: 0, r: 2400, dmg: MOSKIT0.dmg, noise: 1.2 });
const lunBlocked = () => (G.ships || []).some(S => S.k === 'lst' && (S.st === 'approach' || S.st === 'ramp' || S.st === 'retract' || S.st === 'back')) || subUp() || !!LUN.wx[G.wx];
const lunLive = t => G.towers.includes(t) || isShip(t) && shipUp(t) && G.ships.includes(t);
function lunBegin(e) {
  const L = e.lun, t = lunShip(e) || lunPrey(e); L.st = 'run'; L.pass = {}; L.run++; L.t = 0; L.shot = 0; L.said = false; L.tg = t || null; L.fx = t ? clamp(t.x - L.dir * LUN.lead, 260, WW - 260) : WW / 2;
  L.dir = L.run === 1 ? L.dir : -L.dir; if (t) L.fx = clamp(t.x - L.dir * LUN.lead, 260, WW - 260);
  e.x = L.dir > 0 ? -190 : WW + 190; e.y = lunLane(e, e.x); e.ang = e.tang = L.dir > 0 ? 0 : Math.PI; L.w = 0; L.v = LUN.spd; L.trail = [];
}
function updLun(e, dt) {
  const L = e.lun; e.hitT -= dt; e.d = 0; e.stopped = false;
  if (L.st === 'away') {   // out beyond the map, turning round: it needs miles of sea for that
    if ((L.t -= dt) > 0 || lunBlocked()) return;
    if (L.n <= 0 || L.run >= LUN.passes || L.home) { e.alive = false; e.left = true; return; }
    lunBegin(e); return;
  }
  /* steering: toward a place on its lane ahead, never faster round than a craft of that size could turn, slowing as it heels */
  const ax = e.x + L.dir * 190, want = Math.atan2(lunLane(e, ax) - e.y, ax - e.x), w = clamp(angDiff(e.ang, want) * 2.2, -LUN.turn, LUN.turn);
  L.w += clamp(w - L.w, -1.5 * dt, 1.5 * dt); e.ang += L.w * dt; e.tang = e.ang; L.v += (lerp(LUN.spd, LUN.slow, Math.min(1, Math.abs(L.w) / LUN.turn)) - L.v) * Math.min(1, dt * 1.2); e.cs = L.v;
  e.x += Math.cos(e.ang) * L.v * dt; e.y += Math.sin(e.ang) * L.v * dt; e.bob += dt; e.z = 5 + Math.sin(e.bob * 1.7) * .8 + Math.abs(L.w) * 5;
  { const lim = coastY(clamp(e.x, 0, WW)) - 30 - 40 * Math.abs(Math.cos(e.ang)); if (e.y > lim) e.y = lim; }   // it never comes over the beach
  lunSpray(e, dt); lunGuns(e, dt); for (const g of ['f0', 'f1']) L[g] = Math.max(0, (L[g] || 0) - dt * 12);
  const u = (e.x - L.fx) * L.dir;
  if (L.tg && !lunLive(L.tg) && !L.shot) L.tg = lunPrey(e);   // lost before the missiles were away: another, if it can still be fired at from here
  if (L.tg && !L.said && u > -560 && e.x > 0 && e.x < WW) { L.said = true; RADIO.say('scout', isShip(L.tg) ? SHIPSAY.swing : XSOV.say.lunSwing[0], { col: '#ff8a6a', pri: 2, key: 'lunS', gap: 20 }); }
  if (L.tg && L.n > 0 && L.shot < LUN.pair && u > L.shot * LUN.gap * L.v - LUN.early && e.x > 40 && e.x < WW - 40) lunFire(e, L.tg);
  if (L.dir > 0 ? e.x > WW + 190 : e.x < -190) {
    const last = L.n <= 0 || L.run >= LUN.passes; L.st = 'away'; L.t = rand(...LUN.away); L.tg = null;
    if (last && !L.home) { L.home = true; RADIO.say('scout', XSOV.say.lunHome[0], { pri: 1 }); } else if (L.run === 1) RADIO.say('scout', XSOV.say.lunAway[0], { pri: 1, key: 'lunA', gap: 20 });
  }
}
/* a place on the craft, metres forward and to the right of its middle, on the map */
const lunAt = (e, u, v) => { const c = Math.cos(e.ang), s = Math.sin(e.ang); return [e.x + (u * c - v * s) * 2 * SHIP_PX, e.y - e.z + (u * s + v * c) * 2 * SHIP_PX]; };
function lunFire(e, t) {
  const L = e.lun, i = 6 - L.n, b = LUN_BOX[i >> 1], v = i & 1 ? 1.22 : -1.22, [x, y] = lunAt(e, b[1], v), [bx, by] = lunAt(e, b[0] - 2, v); L.n--; L.shot++;
  (G.moskits = G.moskits || []).push({ x, y, z: 26, ang: e.ang, v: MOSKIT0.v0 + L.v, t: 0, tg: t, tx: t.x, ty: t.y, sm: 0, hu: isShip(t) ? rand(-24, 20) : 0 }); sovMark(t, MOSKIT0.dmg * .6, 4);
  /* the boosters blast back over the scorched plates and down both sides of the hull */
  for (let k = 0; k < 24; k++) { const s = Math.random() < .5 ? 1 : -1, a = e.ang + Math.PI + s * rand(0, .9) ** 1.6, sp = rand(30, 150); FX.blob(bx + rand(-7, 7), by + rand(-7, 7), RAMP.smokeW, 2, rand(5, 13), rand(1.1, 2.6), { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: rand(4, 16), drag: 1.8, a: .85, fadeIn: true }); }
  for (let k = 0; k < 5; k++) FX.blob(bx, by, RAMP.fire, 3, rand(6, 11), rand(.2, .4), { vx: -Math.cos(e.ang) * rand(60, 160), vy: -Math.sin(e.ang) * rand(60, 160), a: 1 });
  FX.light(bx, by, 130, .35, 'hot', 1); AU.moskit(x);
  if (L.shot === 1 && isShip(t)) setTimeoutG(.8, () => shipUp(t) && shipSay(t, SHIPSAY.inb, { pri: 3 }));
  if (L.shot === 1) RADIO.say('scout', isShip(t) ? SHIPSAY.fire : XSOV.say.lunFire[0], { col: '#ff6a4a', pri: 3, key: 'lunF', gap: 8 });
}
/* m.K: another missile that flies the same way (P-6, 07zzm_subs.js) with its own numbers */
function updMoskits(dt) {
  const M = G.moskits; if (!M || !M.length) return;
  G.moskits = M.filter(m => {
    if (m.K && m.K.nuke) return kh15Fly(m, dt); const MOSKIT = m.K || MOSKIT0; m.t += dt; if (G.towers.includes(m.tg) && !m.tg.lifted) { m.tx = m.tg.x; m.ty = m.tg.y; } else if (isShip(m.tg) && shipUp(m.tg)) [m.tx, m.ty] = shipSpot(m.tg, m.hu);
    if (m.dead) { FX.explode(m.x, m.y - m.z, 1.4, { air: true, metal: true, noCrater: true }); m.alive = false; floater(m.x, m.y - 30, 'MISSILE SHOT DOWN', '#ffd84a', 1.6, 18); return false; }
    if (shipsStop(m)) return (m.alive = false);
    const d = dist(m.x, m.y, m.tx, m.ty); m.v = Math.min(MOSKIT.max, m.v + MOSKIT.acc * dt);
    if (m.t > .35) m.ang = turnTo(m.ang, Math.atan2(m.ty - m.y, m.tx - m.x), MOSKIT.turn * (d < 160 ? 3 : 1) * dt);   // straight out of its container, then round onto the target
    const st = m.v * dt; m.x += Math.cos(m.ang) * st; m.y += Math.sin(m.ang) * st; m.z = MOSKIT.z ? m.z + (MOSKIT.z - m.z) * Math.min(1, dt * 1.6) : m.t < .5 ? 26 + m.t * 40 : Math.max(9, m.z - 34 * dt); if (m.z < 14 && MOSKIT.z && d < 150) m.z = Math.max(9, m.z - 20 * dt);
    if (MOSKIT.dive) kh22Fly(m, d, dt);
    if (MOSKIT.boost && m.t > MOSKIT.boost && !m.dropped) { m.dropped = true; p6Drop(m); }
    for (m.sm += MOSKIT.dive && !m.lit ? 0 : st; m.sm > 0; m.sm -= m.t < .8 ? 6 : 8) { const bk = (MOSKIT.dive ? kh22Tail(m) * 2 : 10) + m.sm; FX.blob(m.x - Math.cos(m.ang) * bk + rand(-1, 1), m.y - m.z - Math.sin(m.ang) * bk + rand(-1, 1), RAMP.smokeW, 1, m.t < .8 ? rand(4, 7) : rand(2, 3.4), m.t < .8 ? rand(1.4, 2) : rand(.6, 1), { a: m.t < .8 ? .7 : .4, vz: 3 }); }
    if (d <= st + 8 || m.t > MOSKIT.life) { moskitHit(m); return (m.alive = false); } return true;
  });
}
function moskitHit(m) {
  const x = m.x, y = m.y, MOSKIT = m.K || MOSKIT0; FX.explode(x, y, 2.3, { metal: true, noCrater: y < coastY(clamp(x, 0, WW)) }); G.shake = Math.min(20, G.shake + 8); AU.moskitHit(x); if (isShip(m.tg)) { if (shipUp(m.tg) && dist(x, y, m.tx, m.ty) < 30) shipStruck(m); return; }
  hurtFriendly(x, y, MOSKIT.splash, MOSKIT.men);
  for (const t of G.towers.slice()) { const d = dist(x, y, t.x, t.y); if (t.lifted || d > MOSKIT.splash) continue; syncTowerHp(t); damageTower(t, Math.min(MOSKIT.dmg, t.tmax * MOSKIT.cap) * (t === m.tg && d < 26 ? 1 : MOSKIT.near)); if (G.towers.includes(t)) suppressTower(t, MOSKIT.sup * warnArt(), 'Direct hit! Get those fires out!', 0); }
}
/* the two 23 mm turrets rake whatever is nearest on the shore as it goes by */
function lunGuns(e, dt) {
  const L = e.lun, R = LUN.gun; L.gcd -= dt;
  if (L.gun <= 0) { if (L.gcd > 0) return; const c = G.towers.filter(t => !t.lifted && dist(t.x, t.y, e.x, e.y) < R.r).sort((a, b) => dist(a.x, a.y, e.x, e.y) - dist(b.x, b.y, e.x, e.y))[0]; if (!c) { L.gcd = .3; return; } L.gt = c; L.gun = rand(...R.burst); L.gs = 0; }
  L.gun -= dt; if (L.gun <= 0 || !G.towers.includes(L.gt) || dist(L.gt.x, L.gt.y, e.x, e.y) > R.r * 1.2) { L.gun = 0; L.gcd = rand(...R.rest); return; }
  if ((L.gs -= dt) > 0) return; L.gs += R.gap; const fwd = ((L.gt.x - e.x) * Math.cos(e.ang) + (L.gt.y - e.y) * Math.sin(e.ang)) > 0 ? 0 : 1, [gx, gy] = lunAt(e, ...LUN_GUN[fwd]), tx = L.gt.x + rand(-14, 14), ty = L.gt.y + rand(-12, 12);
  L['f' + fwd] = 1; FX.tracer(gx, gy, tx, ty, trSB()); FX.hit(tx, ty, 1, false); damageTower(L.gt, R.dmg, false); hurtFriendly(tx, ty, 9, 6); AU.gunRun(e.id + '.' + fwd, gx, 'gsh23', { hold: .2, gain: .8 });
}
/* what lifts it blows the sea about: a cushion of spray round the wing, a white furrow behind, two jets of mist off the wing tips */
function lunSpray(e, dt) {
  const L = e.lun, ca = Math.cos(e.ang), sa = Math.sin(e.ang); L.trT -= dt; if (L.trT <= 0) { L.trT = .05; L.trail.push({ x: e.x - ca * 14, y: e.y - sa * 14, ang: e.ang, t: 0, w: L.w }); } for (const p of L.trail) p.t += dt; while (L.trail.length && L.trail[0].t > 3.4) L.trail.shift();
  L.sp = (L.sp || 0) + dt * 50;
  while (L.sp >= 1) { L.sp--; const s = Math.random() < .5 ? 1 : -1, u = rand(-14, 0), v = s * rand(8, 21), [x, y] = lunAt(e, u, v); FX.blob(x, y + e.z, RAMP.smokeW, 1, rand(1.6, 3.8), rand(.35, .8), { vx: -ca * rand(10, 50) - sa * s * rand(10, 46), vy: -sa * rand(10, 50) + ca * s * rand(10, 46), drag: 2.4, a: .4 }); }
}
/* shot down: it strikes the water at speed, slews round in a wall of spray, burns and goes under */
function lunDown(e) {
  RADIO.say('scout', XSOV.say.lunDead[0], { pri: 3 }); floater(e.x, e.y - 50, 'EKRANOPLAN DESTROYED', '#ff8a4a', 2.6, 26); FX.explode(e.x, e.y - 5, 2.2, { metal: true, noCrater: true }); AU.lunCrash(e.x); G.shake = Math.min(20, G.shake + 10);
  (G.lunWrecks = G.lunWrecks || []).push({ x: e.x, y: e.y, ang: e.ang, v: e.lun.v, w: (Math.random() < .5 ? -1 : 1) * rand(.35, .7), t: 0, n: e.lun.n, trail: e.lun.trail });
}
const LUN_SINK = 16;
function updLunWrecks(dt) {
  const W = G.lunWrecks; if (!W || !W.length) return;
  for (const w of W) {
    w.t += dt; w.v *= Math.exp(-dt * 1.25); w.ang += w.w * Math.min(1, w.v / 90) * dt; w.x += Math.cos(w.ang) * w.v * dt; w.y = Math.min(w.y + Math.sin(w.ang) * w.v * dt, coastY(clamp(w.x, 0, WW)) - 46); for (const p of w.trail) p.t += dt; w.trail = w.trail.filter(p => p.t < 3.4);
    const ca = Math.cos(w.ang), sa = Math.sin(w.ang);
    if (w.v > 12) for (let i = 0; i < 3; i++) { const s = Math.random() < .5 ? 1 : -1, u = rand(-16, 35), v = s * rand(4, 14); FX.blob(w.x + ca * u - sa * v, w.y + sa * u + ca * v, RAMP.smokeW, 2, rand(4, 9) * (.4 + w.v / 200), rand(.6, 1.3), { vx: -sa * s * rand(20, 80), vy: ca * s * rand(20, 80), vz: rand(20, 70), drag: 1.6, a: .75 }); }
    if (w.t < LUN_SINK * .75 && Math.random() < dt * 16) { const u = rand(-11, 19), v = rand(-4, 4), x = w.x + ca * u - sa * v, y = w.y + sa * u + ca * v; FX.blob(x, y, RAMP.fire, 2, rand(4, 9), rand(.3, .6), { vz: 24, a: .95 }); FX.blob(x, y, RAMP.smoke, 3, rand(6, 11), rand(2, 3.6), { vz: rand(18, 32), vx: rand(2, 12), a: .8, fadeIn: true }); }
    if (w.t > LUN_SINK * .5 && Math.random() < dt * 10) FX.blob(w.x + rand(-28, 28), w.y + rand(-12, 12), RAMP.smokeW, 1, rand(3, 6), .9, { a: .55 });
    if (w.n > 0 && w.t > 1.4 && !w.cook) { w.cook = true; for (let i = 0; i < w.n; i++) setTimeoutG(i * .3, () => { FX.explode(w.x + rand(-16, 22), w.y + rand(-6, 6), 1.5, { noCrater: true, metal: true }); AU.moskitHit(w.x); }); }   // the missiles still aboard
  }
  G.lunWrecks = W.filter(w => w.t < LUN_SINK);
}
function updLunSea(dt) { updMoskits(dt); updLunWrecks(dt); }

// ------------------------------------ on the map ------------------------------------
/* the furrow it leaves: a broad pale track that spreads and fades, whiter where it was turning */
function lunWake(c, T) {
  const fine = c === HD.c, r = fine ? .5 : 1;
  for (const p of T) { const f = 1 - p.t / 3.4, w = 4 + p.t * 5, nx = -Math.sin(p.ang), ny = Math.cos(p.ang), a = f * f * .8 * (1 + Math.min(1, Math.abs(p.w)) * .3), id = Math.round(p.x * 3 + p.y); if (a < .02 || fine && HD.cur && hdOut(c, p.x / 2, p.y / 2, w + 8)) continue;
    /* flecks of foam: thick along both edges where the cushion spills out, and down the middle where the hull's step nearly touches */
    for (let k = 0, n = fine ? 34 : 9; k < n; k++) { const h = hash2(id, k, 81), g = hash2(id, k, 82), mid = k % 4 === 0, q = mid ? (h - .5) * (3 + p.t * 3) : (k & 1 ? 1 : -1) * w * (.72 + (h - .5) * (.3 + p.t * .22)), z = r * (g > .8 ? 2 : g > .4 ? 1.5 : 1), l = (g - .5) * 11, x = p.x / 2 + nx * q + ny * l, y = p.y / 2 + ny * q - nx * l;
      if (hash2(id, k, 83) > f * 1.15) continue; c.fillStyle = `rgba(232,242,245,${(a * (.35 + .65 * h)).toFixed(3)})`; fleck(c, x, y, z * (mid ? 1.4 : 1), z); } }
}
function drawLun(c) {
  for (const w of G.lunWrecks || []) {
    lunWake(c, w.trail); const k = clamp((w.t - LUN_SINK * .45) / (LUN_SINK * .5), 0, 1); c.save(); c.globalAlpha = 1 - k; drawRot(c, SPR.lun.wreck, w.x / 2, w.y / 2 + k * 3, w.ang); c.restore();
  }
  for (const e of G.enemies) {
    if (!e.lun || !e.alive || e.lun.st !== 'run' || e.vis === false) continue; const L = e.lun, S = SPR.lun.hull, x = e.x / 2, y = (e.y - e.z) / 2, B = animBank(e, e.x, e.y, e.ang, S), qa = Math.round(e.ang / TAU * 64) / 64 * TAU, ca = Math.cos(qa), sa = Math.sin(qa);   // qa: the heading its picture is drawn at
    lunWake(c, L.trail); lunCushion(c, x, e.y / 2, ca, sa);
    drawRotSh(c, S, x + 1, e.y / 2 + 1.6, e.ang); drawRot(c, S, x, y, e.ang, B);
    /* the containers it has fired from stand open: a black mouth where the pale lid was */
    for (let i = 0; i < 6 - L.n; i++) { const u = (LUN_BOX[i >> 1][1] - .7) * SHIP_PX, v = (i & 1 ? 1.22 : -1.22) * SHIP_PX, X = x + ca * u - sa * v, Y = y + sa * u + ca * v; if (c === HD.c) { hdRod(c, X, Y, qa + Math.PI / 2, 1.15, .62, '#6a7074'); hdRod(c, X, Y, qa + Math.PI / 2, 1.3 * .66, .45, '#0c0d0e'); } else { c.fillStyle = '#141618'; fleck(c, X, Y, 1, 1); } }
    /* the jets blur the air behind them */
    if (S.pipes) for (const [px, py] of S.pipes) for (let i = 0; i < 4; i++) { const d = i * .8 - .2; c.fillStyle = `rgba(255,${226 - i * 22},${170 - i * 26},${((.36 - i * .085) * (.8 + .2 * Math.sin(G.t * 60 + py * 3 + i))).toFixed(3)})`; hdRodOr(c, x + ca * (px - d) - sa * py, y + sa * (px - d) + ca * py, qa, .85, .3); }
    for (const k of [0, 1]) if (L['f' + k] > 0 && L.gt) { const [gx, gy] = lunAt(e, ...LUN_GUN[k]), a = Math.atan2(L.gt.y - gy, L.gt.x - gx); if (c === HD.c) gunFlashFine(c, gx / 2, gy / 2, a, 1, .7); else { c.fillStyle = '#ffd060'; fleck(c, gx / 2, gy / 2, 2, 2); } }
  }
}
const hdRodOr = (c, x, y, a, l, w) => { if (c === HD.c) hdRod(c, x, y, a, l, w, c.fillStyle); else fleck(c, x, y, 1, 1); };
/* the sea pressed flat and white under the wing: flecks of foam racing outward and back from where the engines blow */
function lunCushion(c, x, y, ca, sa) {
  const fine = c === HD.c, T = G.t * 1.6;
  for (let i = 0, n = fine ? 170 : 40; i < n; i++) { const h = hash2(i, 5, 84), g = hash2(i, 6, 84), f = (T + h * 7) % 1, s = i & 1 ? 1 : -1, u = 7 - f * 17 + (g - .5) * 5, v = s * (1.6 + g * 7 + f * 5), k = Math.sin(Math.PI * f); c.fillStyle = `rgba(234,244,247,${(k * (.25 + .5 * h)).toFixed(3)})`; fleck(c, x + ca * u - sa * v, y + sa * u + ca * v, fine ? .5 + g * 1.4 : 1, fine ? .5 : 1); }
}
function drawMoskits(c) {
  for (const m of G.moskits || []) {
    if (m.K && m.K.nuke) { drawKh15(c, m); continue; } const x = m.x / 2, y = (m.y - m.z) / 2, S = SPR[m.K ? m.K.spr : 'moskit'], ph = m.K ? (m.dropped ? 0 : 1) : 0; if (m.K && m.K.dive) { drawKh22(c, m, x, y, S); continue; }
    const ca = Math.cos(m.ang), sa = Math.sin(m.ang); drawRotSh(c, S, x + 2, m.y / 2 + 2, m.ang, ph);
    if (c === HD.c) motorFine(c, x - ca * 5, y - sa * 5, m.ang, m.t < .8 ? 3.4 : 1.8, true); else { c.fillStyle = '#ffd060'; fleck(c, x - ca * 6, y - sa * 6, 2, 2); } drawRot(c, S, x, y, m.ang, ph);
  }
}
/* which position it is after, as soon as it turns in, until the missiles have landed */
function drawLunAim() {
  const T = new Set((G.moskits || []).filter(m => m.tg).map(m => m.tg)); for (const e of G.enemies) if (e.lun && e.alive && e.lun.st === 'run' && e.lun.tg && e.lun.said && e.lun.shot < LUN.pair) T.add(e.lun.tg);
  for (const t of T) { if (!lunLive(t)) continue; const r = (isShip(t) ? 74 : 40) + Math.sin(performance.now() / 120) * 4; ctx.save(); ctx.strokeStyle = 'rgba(255,80,40,.85)'; ctx.lineWidth = 2.5; ctx.setLineDash([9, 7]); ctx.lineDashOffset = -performance.now() / 40; ctx.beginPath(); ctx.arc(t.x, t.y, r, 0, TAU); ctx.stroke(); ctx.restore(); LAB.map('MISSILE TARGET', t.x, t.y - r - 12, 16, '#ff8a4a'); }
}
