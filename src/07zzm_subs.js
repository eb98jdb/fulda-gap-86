// ---------------------------------------------------------------------------
// SUBMARINES (James, 30 Dec: "Come up with a plan for bringing in submarines", then "Everything in the plan"). They come on the
// coast missions through xsovPlan (07zzj_xsov.js), like the other rare units.
//   juliett  Project 651 (K-24, K-81 and K-85 served in the Baltic). It has to surface to shoot: it comes up at the seaward edge of the
//            map, tilts its launchers, swings its radar out of the front of the sail and fires two P-6 missiles at ships or positions, dives,
//            and comes up somewhere else for the other two. The real drill took about five minutes; here it takes half a minute.
//            The boat's P-6 was an anti-ship missile (the P-5 against land had gone by the 1970s): firing it ashore is a liberty.
// A submerged boat (e.sub.d above SUB.deep) cannot be seen or hit by anything but a torpedo. The destroyer pings for it: sonar draws a
// circle that closes in with every echo, and once it is small enough her ASROC drops a homing torpedo into it. On the surface guns,
// artillery and aircraft can hit it. Models 02wzc_subs.js, sounds 05t_subfx.js, voices common24, test/subs.py.
// ---------------------------------------------------------------------------
const SUB = { deep: .7, hull: Object.fromEntries(['juliett', 'whiskey', 'osa', 'u206', 'la'].map(k => [k, { L: TRUE[k].L * SHIP_PX, W: TRUE[k].W * SHIP_PX }])),   // on the map: half its length, and its width in art pixels
 
  juliett: { spd: 62, slow: 5, visits: 2, pair: 2, rise: 5.5, raise: 15, gap: 2.6, lower: 5, dive: 5.5, between: [9, 15], flee: .4 },
  sonar: { gap: 5, r0: 170, step: 34, min: 46, hold: 26 }, asroc: { r: 100, cd: 13, n: 8, T: 2.3, H: 210, reach: 1500 },
  torp: { v: 74, turn: 1.9, seek: 105, life: 13, dmg: 330, hit: 9 }, guns: 46 };
/* P-6: a thousand kilos of warhead, but slower than a Moskit, so a Phalanx has longer to stop it */
const P6 = { v0: 60, acc: 190, max: 330, turn: 1.7, dmg: 120, cap: .5, splash: 76, near: .4, men: 90, sup: 7, life: 14, ship: 250, ciws: .15, hawk: .65, z: 24, spr: 'p6', boost: 1.5 };
/* recorded in voice/common24.js: change a word and it needs recording again (tools/voice/extra_subs.py, test/subs.py) */
const SUBSAY = {
  ping: 'Sonar contact! We have a submarine out there.', near: 'We have a good fix on it. Standing by with ASROC.', asroc: 'ASROC away! Torpedo in the water!', torpHit: 'Underwater explosion! We hit it!', torpMiss: 'No joy. The torpedo has run out.',
  up: 'Submarine on the surface! It is raising missile launchers!', fire: 'Missile launch from the submarine!', dive: 'It is diving! We are losing it!', crash: 'It is hurt and it is diving!',
  home: 'The submarine has fired its missiles. It is leaving.', dead: 'The submarine is finished! It is going down!', deadDeep: 'Oil and wreckage on the surface! We got the submarine!',
  see: 'Submarine on the surface! Firing!', kill: 'We hit a submarine! Nobody will ever believe it.' };
XSOV.kinds.push('juliett'); XSOV.odds.juliett = .55;
Object.assign(EDEF, { juliett: { name: 'Juliett-class submarine', hp: 420, spd: SUB.juliett.spd, arm: 1, bounty: 180, lives: 0, block: 'no', dps: 0, r: 30 } });
Object.assign(THREAT, { juliett: 'Missile submarine. It must surface to fire: two heavy missiles, twice. Hit it with artillery, naval guns or aircraft while it is up. A destroyer can find and torpedo it under water.' });
Object.assign(NAME1, { juliett: 'a submarine' }); Object.assign(SHORT, { juliett: 'submarine' }); Object.assign(PLURAL, { juliett: 'Juliett-class submarines' }); Object.assign(INTEL_SHORT, { juliett: 'JULIETT' });
Object.assign(ENEMY_INFO, { juliett: { title: 'Project 651 "Juliett" missile submarine', weap: '4 × P-6 anti-ship missiles, 10 torpedo tubes', weak: 'It lies still on the surface for half a minute to fire. Artillery, air strikes and naval guns reach it then. Under water only the destroyer can.' } });
const SIGHT2 = { juliett: 'There is something coming up out of the sea. It is a submarine!' };   // said when it comes up, not when it sets out
HINT_TXT.juliett = ['Missile submarine', 'The Juliett cannot fire from under water. It surfaces far out, raises its launchers and swings out its radar: that is your half a minute to hit it with artillery, naval guns, F-111s or A-10s. It fires two missiles, dives, and comes up again somewhere else for two more. If a destroyer is there, the blue circle is where her sonar thinks it is, and she attacks it with torpedoes.'];
AIM_MORE.juliett = 50; MAV_PRI.juliett = 6;

const subDeep = e => !!e.sub && (e.sub.d > SUB.deep || e.sub.st === 'away');   // away: a missile boat over the horizon
const subY = x => COAST ? clamp(laneY(x) - 92, 32, 62) : 40;
const subUp = () => G.enemies.some(e => e.type === 'juliett' && e.alive && e.sub.st !== 'run' && e.sub.st !== 'home');
const subLun = () => G.enemies.some(e => e.lun && e.alive && e.lun.st === 'run');
function subSpawn(e) {
  const dir = Math.random() < .5 ? 1 : -1; e.sub = { k: e.type, st: 'run', d: 1, t: 0, dir, n: e.type === 'whiskey' ? 6 : 4, visit: 0, lift: 0, rad: 0, box: [], oil: 0, vy: 0 };
  e.x = dir > 0 ? -120 : WW + 120; e.y = subY(0); e.ang = e.tang = dir > 0 ? 0 : Math.PI; e.vis = false; e.stopped = false; e.z = 0; if (e.type === 'osa') osaSpawn(e); else subPlace(e);
}
/* where it comes up next: clear of anything crossing out there, not under the ships' bows, and somewhere else than last time */
function subPlace(e) {
  if (e.sub.k === 'whiskey') return stalkPlace(e);
  const s = e.sub, V = seaVessels().filter(h => h.v !== e && !h.ship); let best = null, bs = -1e9;
  for (let i = 0; i < 24; i++) { const x = rand(.16, .84) * WW, v = Math.min(300, s.last === undefined ? 300 : Math.abs(x - s.last)) - V.reduce((a, h) => a + Math.max(0, 200 - Math.abs(h.x - x)) * 3, 0) - Math.abs(x - clamp(e.x, 0, WW)) * .12 + rand(0, 120); if (v > bs) { bs = v; best = x; } }
  s.tx = s.last = best; s.dir = best > e.x ? 1 : -1;
}
const subAt = (e, u, v = 0) => { const c = Math.cos(e.ang), s = Math.sin(e.ang), k = SHIP_PX * 2; return [e.x + (u * c - v * s) * k, e.y + (u * s + v * c) * k]; };   // a place on the boat, metres forward and to the right of its middle
const subWait = () => subLun() || !!LUN.wx[G.wx];
function updSub(e, dt) {
  const s = e.sub, K = SUB[s.k]; e.hitT -= dt; e.d = 0; e.bob = (e.bob || 0) + dt; s.t += dt; const was = s.d; e.stopped = false;
  if (s.k === 'osa') { updOsa(e, dt); e.vis = !subDeep(e); return; }
  if (s.st === 'scope' || s.st === 'shoot' || s.st === 'duck') updStalk(e, dt);
  else if (s.st === 'run' || s.st === 'home') {   // under water, on its way to where it will come up, or away
    const gx = s.st === 'home' ? (s.dir > 0 ? WW + 200 : -200) : s.tx, d = Math.abs(gx - e.x), want = s.dir > 0 ? 0 : Math.PI, v = s.st === 'home' ? K.spd : K.spd * clamp((gx - e.x) * s.dir / 90, .08, 1);   /* there early, it creeps until it is time */
    if (Math.abs(angDiff(e.ang, want)) > .02) e.ang = turnTo(e.ang, want, (s.t < 0 ? 1.4 : .5) * dt); s.v = (s.v ?? v) + (v * Math.max(.12, Math.cos(e.ang - want)) - (s.v ?? v)) * Math.min(1, dt);
    e.x += Math.cos(e.ang) * s.v * dt; e.y += (subY(clamp(e.x, 0, WW)) - e.y) * Math.min(1, dt * .4) + Math.sin(e.ang) * s.v * dt * .4;
    if (s.st === 'home') { if (e.x < -140 || e.x > WW + 140) { e.alive = false; e.left = true; } }
    else if ((d < 8 || (gx - e.x) * s.dir < 0) && s.t > 3 && Math.abs(angDiff(e.ang, want)) < .16 && (s.k === 'whiskey' || !subWait())) s.k === 'whiskey' ? stalkStart(e) : subRise(e);
  } else {
    s.v = lerp(s.v || 0, K.slow, Math.min(1, dt * .7)); e.x += Math.cos(e.ang) * s.v * dt; e.stopped = s.v < 8;
    if (s.st === 'rise') { s.d = Math.max(0, 1 - s.t / K.rise); if (s.d <= 0) subStep(e, 'raise'); }
    else if (s.st === 'raise') { s.lift = clamp((s.t - 1.5) / (K.raise * .5), 0, 1); s.rad = clamp((s.t - K.raise * .55) / (K.raise * .3), 0, 1); if (!s.tg || !lunLive(s.tg)) s.tg = subPrey(e); if (s.t > K.raise) { s.shot = 0; s.cd = 0; subStep(e, 'fire'); } }
    else if (s.st === 'fire') { if ((s.cd -= dt) <= 0) { if (s.shot >= K.pair || s.n <= 0) subStep(e, 'lower'); else { if (!s.tg || !lunLive(s.tg)) s.tg = subPrey(e); subFire(e, s.tg); s.cd = K.gap; } } }
    else if (s.st === 'lower') { s.lift = Math.max(0, s.lift - dt / K.lower * 1.3); s.rad = Math.max(0, s.rad - dt / K.lower * 1.3); if (s.lift <= 0 && s.rad <= 0) subDive(e); }
    else if (s.st === 'dive') { s.d = Math.min(1, s.t / K.dive); s.lift = Math.max(0, s.lift - dt); s.rad = Math.max(0, s.rad - dt); if (s.d >= 1) subGone(e); }
    if (s.st !== 'dive' && s.st !== 'rise' && e.hp < e.max * K.flee && !s.fled) { s.fled = true; s.n = 0; AU.subAlarm(e.x); subDive(e, SUBSAY.crash); }   // badly hurt: down, whatever state it is in
  }
  e.tang = e.ang; e.vis = !subDeep(e); subWater(e, dt, (s.d - was) / dt);
}
function subStep(e, st) { e.sub.st = st; e.sub.t = 0; }
function subRise(e) { subStep(e, 'rise'); e.sub.visit++; e.sub.tg = null; AU.subBlow(e.x); if (!G.subSeen) { G.subSeen = true; RADIO.say('scout', SIGHT2[e.type], { pri: 2, delay: 2 }); } else RADIO.say('scout', SUBSAY.up, { col: '#ff8a6a', pri: 2, delay: 3 }); }
function subDive(e, say) { subStep(e, 'dive'); AU.subBlow(e.x, true); RADIO.say('scout', say || SUBSAY.dive, { pri: 1, key: 'subD', gap: 6 }); }
function subGone(e) {
  const s = e.sub; s.lift = s.rad = 0; if (s.n <= 0 || s.visit >= SUB[s.k].visits) { s.dir = e.x > WW / 2 ? 1 : -1; subStep(e, 'home'); if (!s.fled) RADIO.say('scout', s.k === 'whiskey' ? SUBSAY.wHome : SUBSAY.home, { pri: 1, delay: 1 }); return; }
  subStep(e, 'run'); s.t = -rand(...SUB[s.k].between); subPlace(e);
}
/* ships first, the one it can hurt most; then what is worth most ashore */
function subPrey(e) {
  const C = (G.ships || []).filter(S => shipUp(S) && (S.st === 'station' || S.st === 'in') && S.x > 60 && S.x < WW - 60);
  const S = C.length && e.sub.visit === 1 + (e.sub.odd ?? (e.sub.odd = Math.random() < .5 ? 1 : 0)) ? C.map(S => [S, (S.k === 'bb' ? .4 : 1) + (1 - shipStrong(S)) * .6 + Math.random() * .7]).sort((a, b) => b[1] - a[1])[0][0] : null;   // one of its two salvoes goes to a ship
  return S || sovPick(G.towers.filter(t => !t.lifted), { cls: 'arty', x: e.x, y: e.y, r: 2600, dmg: P6.dmg, noise: 1.4 });
}
/* a missile leaves its container: out forward along the hull, both boosters roaring, the blast going away through the notches behind */
function subFire(e, t) {
  const s = e.sub; if (!t) { s.n = 0; return; } const i = 4 - s.n, [a, b] = JUL_BOX[i < 2 ? 0 : 1], v = i & 1 ? JUL_Y : -JUL_Y, [x, y] = subAt(e, b, v), [bx, by] = subAt(e, a - 2, v), ca = Math.cos(e.ang), sa = Math.sin(e.ang); s.n--; s.shot++; s.box.push(i);
  (G.moskits = G.moskits || []).push({ K: P6, alive: true, air: true, r: 12, x, y, z: 6, ang: e.ang, v: P6.v0, t: 0, tg: t, tx: t.x, ty: t.y, sm: 0, hu: isShip(t) ? rand(-24, 20) : 0 }); sovMark(t, P6.dmg * .6, 5);
  for (let k = 0; k < 26; k++) { const sd = Math.random() < .5 ? 1 : -1, an = e.ang + Math.PI + sd * rand(.2, 1.3), sp = rand(30, 130); FX.blob(bx + rand(-4, 4), by + rand(-4, 4), RAMP.smokeW, 2, rand(4, 11), rand(1.1, 2.6), { vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, vz: rand(4, 18), drag: 1.8, a: .85, fadeIn: true }); }
  for (let k = 0; k < 5; k++) FX.blob(bx, by, RAMP.fire, 3, rand(4, 8), rand(.2, .4), { vx: -ca * rand(40, 120), vy: -sa * rand(40, 120) + rand(-40, 40), a: 1 });
  FX.light(bx, by, 120, .4, 'hot', 1); AU.p6(x);
  if (s.shot === 1) { RADIO.say('scout', SUBSAY.fire, { col: '#ff6a4a', pri: 3, key: 'subF', gap: 8 }); if (isShip(t)) setTimeoutG(1.2, () => shipUp(t) && shipSay(t, SHIPSAY.inb, { pri: 3 })); }
}
/* vents blowing, and oil from a boat that is leaking */
function subWater(e, dt, dv) {
  const s = e.sub;   // the foam and the bubbles are drawn with the boat (drawSubBoat); only what stands up in the air is an effect
  if (s.k !== 'whiskey' && Math.abs(dv) > .01 && s.d < .5 && (s.fz = (s.fz || 0) + dt * 13) > 1) { s.fz = 0; const [x, y] = subAt(e, pick([31, 18, -4, -20, -31]), rand(-3, 3)); FX.blob(x, y, RAMP.smokeW, 1, rand(1.2, 2.6), rand(.35, .7), { vz: rand(30, 52), vx: rand(-4, 4), a: .45, fadeIn: true }); }   // thin spray from the ballast tank vents
  if (e.hp < e.max * .6 && (s.oil += dt) > .7 && e.x > 0 && e.x < WW) { s.oil = 0; subOil(e.x + rand(-9, 9), e.y + rand(-4, 4), 3 + (1 - e.hp / e.max) * 4, 16); }
  if (s.d < .4 && e.hp < e.max * .7 && Math.random() < dt * 8) { const [x, y] = subAt(e, rand(-14, 14), 0); FX.blob(x, y, RAMP.smokeO, 2, rand(4, 8), rand(1.4, 2.6), { vz: rand(14, 26), vx: rand(3, 12), a: .7, fadeIn: true }); }
}
const subOil = (x, y, r, life) => { (G.slicks = G.slicks || []).push({ x, y, r, t: 0, life, id: UID++ }); if (G.slicks.length > 60) G.slicks.shift(); };

// ------------------------------------ when it is hit ------------------------------------
function subDown(e) {
  const s = e.sub, deep = subDeep(e), osa = s.k === 'osa', ours = s.torp === 'u'; RADIO.say(ours ? 'U 23' : deep ? 'CARON' : 'scout', ours ? OSASAY.uHit : deep ? SUBSAY.deadDeep : osa ? OSASAY.dead : SUBSAY.dead, { pri: 3, col: ours ? U_COL : deep ? NAVY.dd.col : undefined }); floater(e.x, e.y - 40 + 60 * (e.y < 60), osa ? 'MISSILE BOAT SUNK' : 'SUBMARINE SUNK', '#ffd84a', 2.6, 26);
  (G.subWrecks = G.subWrecks || []).push({ k: s.k, x: e.x, y: e.y, ang: e.ang, lift: s.lift, rad: s.rad, box: s.box, deep, t: 0, id: UID++ }); G.shake = Math.min(20, G.shake + 7); subDome(e.x, e.y, deep ? 1.5 : 1); AU.depthBoom(e.x);
  if (!deep) { FX.explode(...subAt(e, 6), 2, { metal: true, noCrater: true }); AU.moskitHit(e.x); AU.shipGroan(e.x); for (let i = 0; i < 4; i++) (G.rafts = G.rafts || []).push({ x: e.x + rand(-30, 30), y: e.y + rand(8, 18), t: -2 - i * 1.4, vx: rand(-3, 3), a: rand(0, TAU), boat: false }); }
}
/* a charge going off under water: the surface whitens, domes and falls back */
function subDome(x, y, k) {
  for (let i = 0; i < 46 * k; i++) { const a = rand(0, TAU), r = rand(0, 26) * k; FX.blob(x + Math.cos(a) * r, y + Math.sin(a) * r * .7, RAMP.smokeW, 2, rand(6, 14) * k, rand(.9, 2), { vx: Math.cos(a) * rand(4, 26), vy: Math.sin(a) * rand(4, 18), vz: rand(20, 90) * k, drag: 1.2, a: .85 }); }
  FX.light(x, y, 70 * k, .12, 'hot', .4);
}
const SUB_SINK = 15;
function updSubSea(dt) {
  if (G.slicks && G.slicks.length) { for (const o of G.slicks) o.t += dt; G.slicks = G.slicks.filter(o => o.t < o.life); }
  if (G.subWrecks && G.subWrecks.length) {
    for (const w of G.subWrecks) {
      w.t += dt; const k = w.t / SUB_SINK; if (Math.random() < dt * 26 * (1 - k)) { const r = rand(-34, 34); FX.blob(w.x + Math.cos(w.ang) * r, w.y + rand(-9, 9), RAMP.smokeW, 1, rand(1.2, 3), rand(.4, .9), { a: .5 }); }
      if (!w.deep && k < .5 && Math.random() < dt * 14) FX.blob(w.x + rand(-10, 16), w.y + rand(-4, 4), RAMP.smokeO, 3, rand(6, 12), rand(2, 3.4), { vz: rand(16, 30), vx: rand(3, 12), a: .75, fadeIn: true });
      if ((w.o = (w.o || 0) + dt) > .8 && w.t < SUB_SINK * .8) { w.o = 0; subOil(w.x + rand(-24, 24), w.y + rand(-8, 8), rand(6, 12), 45); }
    }
    G.subWrecks = G.subWrecks.filter(w => w.t < SUB_SINK + 30);
  }
  updSonar(dt); updTorps(dt); sh2Plan(dt); updU206(dt); updLA(dt);
}

// ------------------------------------ the destroyer hunts it ------------------------------------
const subHunter = () => (G.ships || []).find(S => S.k === 'dd' && shipUp(S) && !S.limp && (S.st === 'station' || S.st === 'in') && S.x > 0);
function updSonar(dt) {
  const N = G.sonar, D = subHunter(), e = D && G.enemies.find(q => q.sub && q.alive && subDeep(q) && q.x > -40 && q.x < WW + 40), Q = SUB.sonar;
  if (N) { N.t += dt; N.ring += dt; if (!e || N.e !== e && N.t > 1) { if (N.t > Q.hold || !D || (N.e && !N.e.alive)) G.sonar = null; } }
  if (!e) return; const M = G.sonar && G.sonar.e === e ? G.sonar : null;
  if ((D.png = (D.png ?? 1.5) - dt) <= 0) {   // one ping: the circle moves to where the echo came from, and is a little smaller than the last
    D.png = Q.gap; const r = M ? Math.max(e.hp < e.max * .6 ? Q.min * .7 : Q.min, M.r - Q.step) : Q.r0, a = rand(0, TAU), q = Math.sqrt(Math.random()) * r * .55, [px, py] = shipSpot(D, 40);
    G.sonar = { e, x: clamp(e.x + Math.cos(a) * q, 0, WW), y: clamp(e.y + Math.sin(a) * q * .6, 24, 150), r, t: 0, ring: 0, from: [px, py], n: M ? M.n + 1 : 1, near: M && M.near }; AU.sonar(D.x);
    if (!M && !D.sonarSaid) { D.sonarSaid = true; shipSay(D, SUBSAY.ping, { pri: 2 }); HINTS.add(e.type, 2); }
    if (r <= SUB.asroc.r && !G.sonar.near) { G.sonar.near = true; shipSay(D, SUBSAY.near, { key: 'subN', gap: 40 }); }
  }
  D.ascd = (D.ascd ?? 0) - dt; const N2 = G.sonar;
  if (N2 && N2.e === e && N2.r <= SUB.asroc.r && N2.t < 1.5 && D.ascd <= 0 && (D.asn ?? SUB.asroc.n) > 0 && D.busy <= 0 && !(G.torps || []).some(t => t.by === 'nato')) asrocFire(D, N2);
}
const ASROC_AT = [21.2, 0];   // the eight-cell launcher ahead of her bridge (02zb_ships.js)
function asrocFire(D, N) {
  D.asn = (D.asn ?? SUB.asroc.n) - 1; D.ascd = SUB.asroc.cd; const [x, y] = shipSpot(D, ...ASROC_AT); shipSay(D, SUBSAY.asroc, { pri: 2, key: 'asroc', gap: 9 });
  (G.asrocs = G.asrocs || []).push({ x0: x, y0: y, x1: N.x, y1: N.y, t: 0, sm: 0 }); for (let i = 0; i < 16; i++) FX.blob(x + rand(-5, 5), y + rand(-4, 4), RAMP.smokeW, 2, rand(4, 10), rand(.9, 2), { vx: rand(-40, 40), vy: rand(-20, 30), drag: 2, a: .8, fadeIn: true }); FX.light(x, y, 80, .3, 'hot', .9); AU.asroc(x);
}
/* the rocket's arc, then the torpedo on its parachute: height above the water at t */
const asrocAt = q => { if (q.z0) return [q.x1, q.y1, q.z0 * (1 - (q.t - SUB.asroc.T - .7) / 1.5)]; const T = SUB.asroc.T, k = clamp(q.t / T, 0, 1); return [lerp(q.x0, q.x1, k), lerp(q.y0, q.y1, k), k < 1 ? Math.sin(Math.PI * Math.min(1, k * .78 + .02)) * SUB.asroc.H : SUB.asroc.H * Math.sin(Math.PI * .8) * (1 - (q.t - T) / 2.2)]; };
function updTorps(dt) {
  if (G.asrocs && G.asrocs.length) G.asrocs = G.asrocs.filter(q => {
    q.t += dt; const [x, y, z] = asrocAt(q); if (q.t < .9) { q.sm += dt * 60; while (q.sm > 1) { q.sm--; FX.blob(x + rand(-2, 2), y - z + rand(-2, 2), RAMP.smokeW, 1, rand(2.5, 5), rand(.8, 1.7), { a: .7, vz: 2 }); } }
    if (q.t < SUB.asroc.T + 2.2) return true;
    for (let i = 0; i < 9; i++) FX.blob(x + rand(-3, 3), y + rand(-2, 2), RAMP.smokeW, 1, rand(2, 5), rand(.4, .9), { vz: rand(20, 50), a: .8 }); AU.splash && AU.splash(x); (G.torps = G.torps || []).push({ by: 'nato', x, y, ang: rand(0, TAU), v: SUB.torp.v, t: 0, tr: [], w: Math.random() < .5 ? 1 : -1 }); return false;
  });
  if (!G.torps || !G.torps.length) return;
  G.torps = G.torps.filter(p => {
    if (p.by === 'sov') return updMk53(p, dt); p.t += dt; const T = SUB.torp, e = p.t > .8 && p.u && p.tg.alive && p.tg.sub.st !== 'away' ? p.tg : p.t > .8 && G.enemies.find(q => q.sub && q.alive && dist(q.x, q.y, p.x, p.y) < T.seek + (q.sub.d < SUB.deep ? 60 : 0));
    p.ang = e ? turnTo(p.ang, Math.atan2(e.y - p.y, e.x - p.x), T.turn * dt) : p.ang + p.w * 1.1 * dt;   // it swims in a circle until it hears something
    p.x += Math.cos(p.ang) * p.v * dt; p.y += Math.sin(p.ang) * p.v * dt; torpTrail(p, dt);
    if (e) { const c = Math.cos(e.ang), s = Math.sin(e.ang), dx = p.x - e.x, dy = p.y - e.y, u = dx * c + dy * s, v = -dx * s + dy * c; if (Math.abs(u) < SUB.hull[e.sub.k].L && Math.abs(v) < T.hit) { torpHit(p, e); return false; } }
    if (p.t < T.life && p.y < coastY(clamp(p.x, 0, WW)) - 4) return true; if (p.u) uSay(OSASAY.uMiss, { pri: 1, key: 'uM', gap: 12 }); else if (e || G.sonar) RADIO.say('CARON', SUBSAY.torpMiss, { col: NAVY.dd.col, pri: 1, key: 'torpM', gap: 12 }); return false;
  });
}
function torpHit(p, e) {
  const D = subHunter(); subDome(p.x, p.y, 1); AU.depthBoom(p.x); G.shake = Math.min(20, G.shake + 5); for (let i = 0; i < 4; i++) subOil(p.x + rand(-12, 12), p.y + rand(-7, 7), rand(5, 9), 30);
  if (e.hp > SUB.torp.dmg) { if (p.u) uSay(SUBSAY.torpHit); else RADIO.say('CARON', SUBSAY.torpHit, { col: NAVY.dd.col, pri: 2 }); } e.sub.torp = p.u ? 'u' : true; LASTBY = { strike: p.u ? { k: 'u206', noBonus: true } : { k: 'navy', noBonus: true, ship: D } }; hurt(e, SUB.torp.dmg / ARMOUR.AP[e.arm], 'AP', 'torp'); LASTBY = null; e.sub.torp = false;
}

// ------------------------------------ on the map ------------------------------------
/* A boat at any depth, o.d from 0 (on the surface) to 1 (gone). Going down: the deck floods from the edges inwards, the sail goes under at SUB.deep
   (so what you can see is what you can hit), then only a dark shape is left, softer and bluer with depth, with a periscope's feather over it. */
const SUB_FORM = {};
/* the hull seen from above, off the model itself: half its width at 49 places from stern to bow, in art pixels */
function subForm(k) {
  if (SUB_FORM[k]) return SUB_FORM[k]; const B = vxBaked(SPR[k].hull, 0), n = 48, L = SUB.hull[k].L / 2, W = new Array(n + 1).fill(0);
  for (let i = 0; i < B.nx; i++) { const q = Math.round(((B.x0 + (i + .5) * B.r) * VX_PPM / L + 1) / 2 * n); if (q < 0 || q > n) continue; for (let j = 0; j < B.ny; j++) if (B.Hm[j * B.nx + i] >= 0) W[q] = Math.max(W[q], Math.abs(B.y0 + (j + .5) * B.r) * VX_PPM); }
  return SUB_FORM[k] = { n, L, W: W.map((w, i) => Math.max(.35, ((W[i - 1] ?? w) + w * 2 + (W[i + 1] ?? w)) / 4)) };
}
/* its outline as a path: g wider all round, k of its width (the deck floods from the sides), bent by the swell by up to b */
function subPath(c, F, P, g, k, b) {
  const { n, L, W } = F, t = G.t; c.beginPath();
  for (let i = 0; i <= n * 2 + 1; i++) { const s = i <= n ? 1 : -1, j = i <= n ? i : n * 2 + 1 - i, u = (j / n * 2 - 1) * (L * (.55 + .45 * k) + g), e = g > .5 ? g * Math.sqrt(Math.max(0, 1 - Math.abs(j / n * 2 - 1) ** 5)) : g, w = b * Math.sin(u * .55 + t * 1.5 + s) * .6 + b * Math.sin(u * .21 - t * .9) * .5; c.lineTo(...P(u, s * (W[j] * k + e) + w)); }
  c.closePath();
}
const subLap = (F, u) => F.W[clamp(Math.round((u / F.L + 1) / 2 * F.n), 0, F.n)];
function drawSubBoat(c, o) {
  const S = SPR[o.k], x = o.x / 2, y = o.y / 2 + Math.sin(G.t * 1.1 + (o.id || 0)) * .25 * (1 - o.d), F = subForm(o.k), K = SHIP_PX, q = Math.round(o.ang / TAU * 64) / 64 * TAU, ca = Math.cos(q), sa = Math.sin(q), P = (u, v) => [x + ca * u - sa * v, y + sa * u + ca * v], fine = c === HD.c, d = o.d, t = G.t;
  const hp = Math.round((o.lift || 0) * (S.hull.fr.length - 1)), sp = S.sail ? Math.round((o.rad || 0) * (S.sail.fr.length - 1)) : 0, su = (SUB_SAIL[o.k] || 0) * K, [sx, sy] = P(su, 0), v = o.v || 0, up = o.st === 'rise', mv = up || o.st === 'dive' ? 1 : 0;
  const deck = clamp((.56 - d) / .42, 0, 1), sail = clamp((SUB.deep + .02 - d) / .1, 0, 1), dark = clamp((1 - d) * 4.2, 0, 1);
  if (deck < 1 && dark > .02) {   // what is still under water
    c.save(); for (let i = 0, m = fine ? 9 : 4; i < m; i++) { const g = (1 - i / (m - 1)) * (2.1 + d * 1.6) - .3, a = (.08 + .1 * i / m) * 4 / m; c.fillStyle = `rgba(5,27,38,${(a * dark).toFixed(3)})`; subPath(c, F, P, g, 1, .25 + d * .7); c.fill(); }
    const see = clamp((.86 - d) / .3, 0, 1) * .8; if (see > .02) { subPath(c, F, P, -.05, 1, .2); c.clip(); c.globalAlpha = see; drawRot(c, S.hull, x, y, o.ang, hp); if (S.sail && sail < 1) drawRot(c, S.sail, sx, sy, o.ang, sp); c.globalAlpha = 1; c.fillStyle = `rgba(18,68,82,${(.1 + d * .5).toFixed(2)})`; subPath(c, F, P, .4, 1, 0); c.fill(); }
    else if (S.sail) { c.fillStyle = `rgba(4,20,30,${(.2 * dark).toFixed(2)})`; c.beginPath(); c.ellipse(sx, sy, 3.4, 1.3, q, 0, TAU); c.fill(); }
    c.restore();
    for (let i = 0, n = fine ? 26 : 9; i < n; i++) { const h = hash2(i, 5, 331), g = hash2(i, 6, 331), a = Math.sin(t * (.7 + g * .6) + h * TAU); if (a < .2) continue; const u = (h * 2 - 1) * F.L * .94, w = subLap(F, u), [X, Y] = P(u, (g * 2 - 1) * w * .9); c.fillStyle = `rgba(150,206,208,${((a - .2) * .2 * dark).toFixed(3)})`; fleck(c, X + Math.sin(t * .8 + i) * .6, Y, fine ? 1 + g * 1.8 : 2, fine ? .3 : 1); }   // light moving over it
  }
  if (deck > 0) {   // the part of the deck that is out of the water
    c.save(); if (deck < 1) { subPath(c, F, P, 0, deck, .25); c.clip(); } else drawRotSh(c, S.hull, x + 1, y + 1.4, o.ang, hp); drawRot(c, S.hull, x, y, o.ang, hp); c.restore();
  }
  if (mv && d > .3) for (let i = 0, n = fine ? 240 : 18; i < n; i++) {   // air out of the tanks: pale rings of bubbles that come up and spread
    const h = hash2(i, 7, 333), T = t * .8 + h * 9, k = T % 1, g = hash2(i, Math.floor(T), 334), e = hash2(i, Math.floor(T), 335), a = Math.sin(k * Math.PI) * clamp((1 - d) * 5, 0, 1) * clamp((d - .3) * 5, 0, 1); if (a < .05) continue;
    const u = (g * 2 - 1) * F.L * .92, [X, Y] = P(u, (e * 2 - 1) * (subLap(F, u) + 1 + k)); c.fillStyle = `rgba(176,222,224,${(a * (.2 + h * .3)).toFixed(3)})`; if (fine) hdDisc(c, X, Y, .12 + k * h * .32); else fleck(c, X, Y, 1, 1);
  }
  if (deck > 0) for (let i = 0, n = Math.round((fine ? 190 : 46) * F.L / 24 * (.5 + .5 * deck)); i < n; i++) {   // the edge of the water, lapping: broader while it is coming up or going down, and never on the deck
    const h = hash2(i, 3, 321), g = hash2(i, Math.floor(t * (mv ? 5 : 2.4) + h * 5), 322), z = .55 + .45 * deck, u = (h * 2 - 1) * (F.L * z + .5), s = i & 1 ? 1 : -1, w = subLap(F, u / z) * deck, r = g * g * (mv ? 2.2 : .9), [X, Y] = P(u, s * (w + .15 + r));
    c.fillStyle = `rgba(228,240,244,${(clamp(deck * 4, 0, 1) * (mv ? .85 : .55) * (1 - g * .6)).toFixed(2)})`; fleck(c, X, Y, fine ? .5 + (1 - g) * (mv ? 1.1 : .7) : 1, fine ? .25 + (1 - g) * .25 : 1);
  }
  if (up && deck > .05 && d > .02) for (let i = 0, n = fine ? 70 : 14; i < n; i++) {   // water running off the deck
    const h = hash2(i, 8, 336), k = (t * 1.6 + h * 7) % 1, u = (hash2(i, 9, 336) * 2 - 1) * F.L * .86, s = i & 1 ? 1 : -1, w = subLap(F, u) * deck, [X, Y] = P(u, s * w * (.35 + k * .7)); c.fillStyle = `rgba(214,234,240,${(.5 * (1 - k) * Math.min(1, d * 6)).toFixed(2)})`; if (fine) hdRod(c, X, Y, q + Math.PI / 2, .5 + h * .6, .25, c.fillStyle); else if (i & 2) fleck(c, X, Y, 1, 1);
  }
  if (deck > 0) for (const i of o.box || []) { const [, b] = JUL_BOX[i < 2 ? 0 : 1], [X, Y] = P((b - .3) * K, (i & 1 ? JUL_Y : -JUL_Y) * K); c.globalAlpha = deck; if (fine) { hdRod(c, X, Y, q + Math.PI / 2, 1.25, .9, '#191a1b'); hdRod(c, X + ca * .3, Y + sa * .3, q + Math.PI / 2, .9, .5, '#050506'); } else { c.fillStyle = '#0a0b0c'; fleck(c, X, Y, 1, 1); } c.globalAlpha = 1; }   // an empty container: its lid gone, the mouth black
  if (sail > 0 && S.sail) {
    c.save(); c.globalAlpha = sail; if (deck > .6) drawRotSh(c, S.sail, sx + 1.4, sy + 2, o.ang, sp); else { c.globalAlpha = sail * .5; drawRotSh(c, S.sail, sx + .7, sy + 1, o.ang, sp); c.globalAlpha = sail; } drawRot(c, S.sail, sx, sy, o.ang, sp); c.restore();
    if (deck < .5) subFeather(c, P, su + (o.k === 'juliett' ? 5 : 2.2), .9, Math.max(v, 6), sail * (1 - deck * 2), fine, 1);   // the sea parting round it
  }
  if (o.k in SUB_MAST && d > .5 && d < .9) {   // the periscope, and the feather of white behind it
    const a = clamp((.9 - d) / .08, 0, 1), m = su + SUB_MAST[o.k]; if (sail <= 0) subFeather(c, P, m, .3, Math.max(v, 5), a, fine, 0); const [X, Y] = P(m, 0); c.save(); c.globalAlpha = a;
    if (fine) { c.fillStyle = 'rgba(4,16,22,.5)'; hdRod(c, X + .6, Y + .7, .85, 1.5, .25, 'rgba(4,16,22,.4)'); seaDisc(c, X, Y, .55, '#20262a'); seaDisc(c, X - .12, Y - .16, .28, '#7d888c'); } else { c.fillStyle = '#20262a'; fleck(c, X, Y, 1, 1); } c.restore();
  }
  if (v > 8 && d < .5) for (let i = 0, n = fine ? 40 : 10; i < n; i++) { const h = hash2(i, 11, 337), k = (t * .5 + h) % 1, g = hash2(i, 12, 337) * 2 - 1, [X, Y] = P(-F.L - k * v * .5, g * (.8 + k * 2.6)); c.fillStyle = `rgba(220,236,242,${((1 - k) * .5 * (1 - d * 2)).toFixed(2)})`; fleck(c, X, Y, fine ? 1.2 - k * .6 : 1, fine ? .3 : 1); }   // its screws' wash
}
const SUB_MAST = { whiskey: .6, u206: .5, la: 0 };   // the periscope, art pixels forward of the middle of the sail
/* a V of white water behind something sticking out of the sea at u, r wide */
function subFeather(c, P, u, r, v, a, fine, big) {
  const L = 3 + v * (big ? .42 : .34), n = fine ? big ? 64 : 34 : big ? 14 : 7; if (a <= .02) return;
  for (let i = 0; i < n; i++) { const h = hash2(i, 13, 338), k = (h + G.t * (.5 + v * .012)) % 1, g = hash2(i, Math.floor(h + G.t * (.5 + v * .012)), 339), s = i % 5 < 2 ? 1 : i % 5 < 4 ? -1 : 0, [X, Y] = P(u - k * L * (s ? 1 : 1.3), s * (r + k * L * .26) + (g - .5) * (.3 + k * (s ? .6 : 1)));
    c.fillStyle = `rgba(232,243,246,${(a * (1 - k) * (s ? .8 : .5)).toFixed(2)})`; fleck(c, X, Y, fine ? .5 + (1 - k) * .7 : 1, fine ? .25 + (1 - k) * .2 : 1); }
}
const SUB_SAIL = { juliett: 5 };   // where the middle of the sail stands, metres forward of the hull's
function drawSubs(c) {
  drawBuoys(c);
  for (const o of G.slicks || []) { const a = Math.min(1, o.t * .8) * clamp((o.life - o.t) / 6, 0, 1); for (let i = 0; i < 3; i++) oilPuff(c, o.x / 2 + (hash2(i, o.id & 1023, 323) - .5) * o.r * 1.4, o.y / 2 + (hash2(i, o.id & 1023, 324) - .5) * o.r * .7, o.r * (.5 + .5 * Math.min(1, o.t / 8)), .15 * a); }
  drawOurSubs(c); for (const p of G.torps || []) drawTorp(c, p); for (const e of G.enemies) if (e.type === 'osa' && e.alive) drawWake(c, e.sub);
  for (const w of G.subWrecks || []) { if (w.deep) drawFlotsam(c, w); else { const k = clamp(w.t / SUB_SINK, 0, 1); if (k < 1) drawSubBoat(c, Object.assign({}, w, { d: k, st: 'dive', y: w.y - k * 4 })); if (k > .4) drawFlotsam(c, w); } }
  for (const e of G.enemies) if (e.sub && e.alive && e.sub.d < 1) drawSubBoat(c, { k: e.sub.k, x: e.x, y: e.y, ang: e.ang, d: e.sub.d, st: e.sub.st, lift: e.sub.lift, rad: e.sub.rad, box: e.sub.box, id: e.id, v: e.sub.v });
}
/* planks, a cap, a lifebuoy: what comes up when a boat does not */
function drawFlotsam(c, w) {
  const a = clamp((w.t - (w.deep ? 1.5 : SUB_SINK * .4)) / 2, 0, 1) * clamp((SUB_SINK + 30 - w.t) / 6, 0, 1), fine = c === HD.c; if (a <= 0) return; c.save(); c.globalAlpha = a;
  for (let i = 0; i < 9; i++) { const h = hash2(i, w.id & 1023, 325), g = hash2(i, w.id & 1023, 326), x = w.x / 2 + (h - .5) * (22 + w.t * .4), y = w.y / 2 + (g - .5) * 13 + Math.sin(G.t * 1.6 + i) * .3, an = h * TAU + G.t * .05; if (!fine) { c.fillStyle = i % 4 === 3 ? '#d86a2a' : '#5a4a36'; fleck(c, x, y, 2, 1); continue; } if (i % 4 === 3) { seaDisc(c, x, y, .95, '#e0762e'); seaDisc(c, x, y, .5, '#22343c'); } else { hdRod(c, x + .15, y + .25, an, 1.6 + g * 1.8, .7, '#1a2a30'); hdRod(c, x, y, an, 1.6 + g * 1.8, .5, i % 3 ? '#8a7252' : '#4a5054'); } }
  c.restore();
}
/* a torpedo is a line of bubbles with something pale at the front of it */
function drawTorp(c, p) {
  const fine = c === HD.c; if (!p.u) for (const [x, y, t] of p.tr) {   /* U 23's run on batteries and leave no bubbles */ const f = 1 - (p.t - t) / 2.4, id = Math.round(t * 50); if (f <= 0) continue; for (let i = 0; i < (fine ? 4 : 1); i++) { const h = hash2(id, i, 327) - .5, g = hash2(id, i, 328) - .5; c.fillStyle = `rgba(214,234,238,${(f * .6).toFixed(2)})`; fleck(c, x / 2 + h * (1.4 + (1 - f) * 4), y / 2 + g * (1.4 + (1 - f) * 3), fine ? .4 + f * .5 : 1, fine ? .4 : 1); } }
  c.save(); c.globalAlpha = .55; drawRot(c, SPR.torp, p.x / 2, p.y / 2, p.ang); c.restore();
}
/* rockets in the air, over everything else: the ASROC on its arc, then its torpedo under a parachute */
function drawAsrocs(c) {
  drawTlams(c);
  for (const q of G.asrocs || []) { const [x, y, z] = asrocAt(q), n = asrocAt({ ...q, t: q.t + .05 }), X = x / 2, Y = (y - z) / 2; drawRotSh(c, q.t < SUB.asroc.T ? SPR.asroc : SPR.torp, X, y / 2, Math.atan2(q.y1 - q.y0, q.x1 - q.x0));
    if (q.t < SUB.asroc.T) { const a = Math.atan2(n[1] - n[2] - y + z, n[0] - x); drawRot(c, SPR.asroc, X, Y, a); if (q.t < .9) { if (c === HD.c) motorFine(c, X - Math.cos(a) * 2.4, Y - Math.sin(a) * 2.4, a, 2, true); else { c.fillStyle = '#ffd060'; fleck(c, X - Math.cos(a) * 3, Y - Math.sin(a) * 3, 2, 2); } } }
    else { const r = 3.6 * Math.min(1, (q.t - SUB.asroc.T) * 4); drawRot(c, SPR.torp, X, Y, Math.PI / 2); if (c === HD.c) { for (const s of [-1, 0, 1]) { c.strokeStyle = 'rgba(220,220,210,.7)'; c.lineWidth = .15; c.beginPath(); c.moveTo(X, Y - 3); c.lineTo(X + s * r * .85, Y - 7); c.stroke(); } seaDisc(c, X, Y - 8, r, '#b8641e'); seaDisc(c, X - .3, Y - 8.3, r * .86, '#e08a34'); seaDisc(c, X - .5, Y - 8.6, r * .4, '#f2b060'); } else { c.fillStyle = '#e08a34'; fleck(c, X, Y - 8, 6, 4); } } }
}
/* the sonar's circle: where the last echo came from, and how sure she is of it */
function drawSonar() {
  const N = G.sonar; if (!N || !N.e.alive || !subDeep(N.e)) return; const a = clamp(1.3 - N.t / SUB.sonar.hold, .25, 1); ctx.save(); ctx.lineWidth = 2; ctx.strokeStyle = `rgba(120,200,235,${(.75 * a).toFixed(2)})`; ctx.setLineDash([7, 8]); ctx.lineDashOffset = -G.t * 9; ctx.beginPath(); ctx.ellipse(N.x, N.y, N.r, N.r * .62, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
  if (N.ring < 1.8) { const k = N.ring / 1.8; ctx.strokeStyle = `rgba(150,220,245,${(.5 * (1 - k)).toFixed(2)})`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(N.from[0], N.from[1], 20 + k * 420, 0, TAU); ctx.stroke(); }
  ctx.restore(); LAB.map('SONAR CONTACT', N.x, N.y + N.r * .62 + 16, 15, '#8fd4f0');
}
/* its two boosters burn out and fall away, and the wings open */
function p6Drop(m) { for (const s of [-1, 1]) { const a = m.ang + Math.PI + s * .5; for (let i = 0; i < 4; i++) FX.blob(m.x + Math.cos(a) * 8, m.y - m.z + Math.sin(a) * 8, RAMP.smokeL, 1, rand(3, 5), rand(.6, 1.2), { vx: Math.cos(a) * rand(20, 60), vy: Math.sin(a) * rand(20, 60), a: .6 }); } }
