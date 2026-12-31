// ---------------------------------------------------------------------------
// TWO TUPOLEV BOMBERS (James, 30 Dec: "Let's do backfire as a regular and blackjack as a single one off experiment")
//   tu22m  Tu-22M3 "Backfire-C", in service since 1983. From mission 26, once a battle at most. With NATO ships on station off a coast it
//          comes in over the sea, lets go two Kh-22 missiles at one of them from the edge of the map and turns for home. Inland it makes
//          one low, very fast bombing run through the most valuable cluster of positions. Hurt badly enough before it gets there, it
//          breaks off. The Kh-22 is far too fast for a HAWK: only a ship's own Phalanx can stop one.
//   tu160  Tu-160 "Blackjack". The prototype first flew on 18 December 1981; the first two for a regiment arrived in April 1987. So in
//          January 1986 one could only be on trial. Mission 28, once: it flies over and nothing can reach it.
//   kh15   the one missile it lets go (James, 31 Dec: "Let's give the blackjack a tactical nuke missile"): climbs out of sight, then dives on
//          the best cluster of positions 13 seconds later. The real one had 300 kilotons and came down at Mach 5: the blast here is made small
//          enough for the map, and a HAWK that can stop it is a liberty, since nothing in Germany could in 1986.
// Models 02zda_bombers.js, sounds 05v_bomberfx.js, voices common31, test/backfire.py.
// ---------------------------------------------------------------------------
const BACKFIRE = {
  hp: 1100, bounty: 180, odds: .65, waves: [.45, .8], f15: .55,       // odds: that it comes at all in a battle after the one that introduces it
  in: 330, run: 430, out: 560, hold: 6.5, quit: .5,                     // hold: seconds from the radio's warning until it crosses the edge; quit: the part of its strength at which it breaks off
  bombs: 18, len: 360, half: 34, splash: 56, dmg: 34, cap: .5, sup: 3.4, fall: .75,   // cap: the most one run can take off any one position
  see: 1500, ship: [620, 1000], pair: .9, min: 300 };                  // see: how far off the map fighters can already be sent at it; ship: launches within the first distance, and never from beyond the second
/* Kh-22: drops, lights its rocket, climbs, and comes down on the ship at several times the speed of sound */
const KH22 = { v0: 300, acc: 420, max: 760, turn: 2.4, dmg: 150, cap: .5, splash: 84, near: .4, men: 100, sup: 7, life: 9, ship: 285, ciws: .02, z: 88, dive: 260, spr: 'kh22', light: .55 };
const JACK = { spd: 250, out: 620, boom: .47, at: .35, drop: .24 };   // at: the part of the battle's waves after which it comes, well before the Bear; drop: how far across it lets go of its missile
/* T: seconds from release to the blast; see: how long before that it comes back into sight, and a HAWK can fire; top, back: how high and how far off it is then */
const KH15 = { nuke: true, k: 'kh15', T: 13, light: .55, up: 3.3, see: 5, top: 560, back: 420, acc: 760, max: 900, turn: 1.7, hawk: .6, spr: 'kh15', r1: 95, r2: 215, s: .9, flash: 1.3, shake: 34, crater: false };
STRIKE_N.kh15 = 'Soviet nuclear missile';
/* recorded in voice/common33.js (tools/voice/extra_kh15.py) */
const KH15_SAY = {
  intel: ['All stations: the Soviets may use a nuclear missile today. A HAWK battery is the only thing here that can stop one.'],
  drop: ['Something has dropped out of the white bomber! It is a missile! It is going straight up!'], cmd: ['Nuclear missile in the air! All stations, take cover! Take cover!'],
  back: ['It is coming back down! Get in your holes!'], got: ['The missile is down! It broke up high over the hills and did not go off!'] };
const GHOST = { ramx: 1, tu160: 1 };   // nothing can lock on to these two, and nothing hurts them
/* recorded in voice/common31.js: change a word and it needs recording again (tools/voice/extra_bombers.py) */
const BOMBER_SAY = {
  sea: ['Backfire off the coast! It is going for the ships!'], land: ['Big swing-wing bomber, coming in low and very fast!', 'That is a Backfire! Get your heads down!'],
  away: ['Missiles away from the bomber! They are as big as fighters!'], quit: ['It has broken off! It is running for home!'], bombs: ['Bombs! Get down! Get down!'],
  awacs: ['Magic, early warning: a Backfire bomber, low and very fast. Eagles are on their way.'],
  jack: ['You are not going to believe this! A huge white bomber, as big as an airliner!'], jack2: ['Four engines, swing wings, all white. Somebody get a photograph!'],
  jackCmd: ['All stations: that aircraft is not in any recognition book. Report everything you saw.'], jackAwacs: ['Magic, unknown heavy, very high and very fast. It is not on any list we have.'] };
Object.assign(SOVJET, {
  tu22m: { name: 'Tu-22M3 "Backfire-C"', unit: 'Heavy bomber regiment, Long Range Aviation', hp: BACKFIRE.hp, spd: BACKFIRE.in, bounty: BACKFIRE.bounty, attack: 'heavy' },
  tu160: { name: 'Tu-160 "Blackjack"', unit: 'Prototype on trials, Zhukovsky test centre', hp: 1, spd: JACK.spd, bounty: 0, attack: 'none' } });
for (const k of ['tu22m', 'tu160']) AIR_ID[k] = [SOVJET[k].name + (k === 'tu22m' ? ' (enemy)' : ''), SOVJET[k].unit];
PLANE_NAME.tu22m = 'Tu-22M Backfire'; WINGCUT.tu22m = { x0: 45, x1: 79, hw: 8 }; PILOT.jets.tu22m = 4;
HINT_TXT.backfire = ['Tu-22M Backfire', 'A big, fast Soviet bomber. Off a coast it fires two huge missiles at a NATO ship. Inland it bombs a marked strip through your best cluster of positions. It comes once, and turns back if it is hurt badly enough on the way in: Air Defence, HAWK and fighters can all do that.'];
HINT_TXT.blackjack = ['Tu-160 Blackjack', 'The largest supersonic bomber ever built. In January 1986 only prototypes were flying, and nobody in the West had seen one from the ground. This one is on trial. Nothing you have can reach it, but it carries one nuclear missile.'];
HINT_TXT.kh15in = ['Nuclear missile', 'It climbs out of sight, then dives on the circle. Positions inside the inner ring will be destroyed, and those inside the outer ring damaged. Only a HAWK battery (Air Defence, heavy upgrade) can shoot it down: each battery fires at it once, as it comes back down.'];
HINT_TXT.kh15 = ['Nuclear blast', 'Every position inside the inner circle was destroyed, and those in the outer circle are damaged. Engineers can repair the damaged ones. The ground where the others stood is irradiated: nothing can be built there.'];

// ---------------------------------- when they come ----------------------------------
function updBombers(dt) {
  if (G.tut || !G.wave || !(G.spawning || G.enemies.length)) return;
  if (feat('backfire')) {
    const now = !G.endless && ((UNLOCKS[LV] || {}).feat || []).includes('backfire'), B = G.bf || (G.bf = { n: 0, w: 0, on: G.endless || now || Math.random() < BACKFIRE.odds, wave: G.endless ? 0 : Math.max(3, Math.round(WAVES.length * rand(...BACKFIRE.waves))), cd: rand(9, 16) });
    if (G.endless ? G.wave >= 18 && G.wave % 12 === 6 && B.w !== G.wave : B.on && !B.n && G.wave >= B.wave) { if ((B.cd -= dt) <= 0 && wx().para && G.towers.length) { B.n++; B.w = G.wave; B.cd = rand(9, 16); launchBackfire(); } }
  }
  if (!G.endless && feat('blackjack') && ((UNLOCKS[LV] || {}).feat || []).includes('blackjack')) {
    const J = G.jack || (G.jack = { n: 0, cd: 14 }), at = Math.max(3, Math.ceil(WAVES.length * JACK.at)); if (!J.told && G.wave >= at - 2) { J.told = true; RADIO.say('cmd', KH15_SAY.intel[0], { col: '#ff8a6a', pri: 3 }); }   /* time to put up a HAWK */
    if (!J.n && G.wave >= at && wx().para && !G.tsar && G.towers.length && !G.air.some(a => a.k === 'tu22m' || a.k === 'tu95') && (J.cd -= dt) <= 0) { J.n = 1; launchBlackjack(); }
  }
}
/* a ship it can reach: on station or coming on to it, and not so far east that the bomber would have to fire backwards */
const bfShip = () => COAST && (G.ships || []).filter(S => shipUp(S) && (S.st === 'station' || S.st === 'in') && S.x > 150 && S.x < WW - BACKFIRE.min).sort((a, b) => (NAVY[b.k].len || 0) - (NAVY[a.k].len || 0))[0] || null;
/* the run that catches the most: each position as the middle of the strip, from five directions */
function bfRun() {
  let best = null, bs = -1;
  for (const t of G.towers) { if (t.lifted) continue; for (let i = -2; i <= 2; i++) {
    const y0 = clamp(t.y + i * 170, 60, WH - 60), x0 = WW + 240, ang = Math.atan2(t.y - y0, t.x - x0), ux = Math.cos(ang), uy = Math.sin(ang); let s = 0;
    for (const o of G.towers) if (!o.lifted) { const u = (o.x - t.x) * ux + (o.y - t.y) * uy, v = Math.abs((o.y - t.y) * ux - (o.x - t.x) * uy); if (Math.abs(u) < BACKFIRE.len / 2 && v < BACKFIRE.half + 24) s += (o.spent || 100) * (1 - v / 160); }
    s *= rand(.9, 1.1); if (s > bs) { bs = s; best = { x: t.x, y: t.y, x0, y0, ang, ux, uy }; } } }
  return best;
}
function launchBackfire() {
  const S = bfShip(), R = S ? null : bfRun(); if (!S && !R) return;
  const far = BACKFIRE.in * BACKFIRE.hold, D = S ? { x: WW + far, y: rand(40, 110) } : { x: R.x0 - R.ux * far, y: R.y0 - R.uy * far }, hp = Math.round(BACKFIRE.hp * DIFF.hpLevel);
  const a = { k: 'tu22m', spr: S ? 'tu22m2' : 'tu22m', enemy: true, isPlane: true, x: D.x, y: D.y, ang: S ? Math.PI : R.ang, ux: S ? -1 : R.ux, uy: S ? 0 : R.uy, p: 0, spd: BACKFIRE.in, hp, max: hp, alive: true, air: true, r: 34, z: 0, arm: 1, st: 'in', t: 0, ship: null, sea: S, run: R, n: S ? 2 : 0, cd: 0, dry: true, tgt: S || R };
  fallArt({ k: 'tu22m', spr: 'tu22m' }); G.air.push(a); if (feat('f15')) G.f15cd = Math.min(G.f15cd || 0, 1);   // the radar line saw it cross the border: the fighters are already off the ground
  const up = G.awacsT > 0;
  if (up) RADIO.say('MAGIC', BOMBER_SAY.awacs[0], { col: '#d0c0ff', pri: 3 });
  if (S) RADIO.say('cmd', BOMBER_SAY.sea[0], { col: '#ff8a6a', pri: 3 }); else RADIO.say('scout', BOMBER_SAY.land[0], { col: '#ff8a6a', pri: 3 });
  floater(WW - 190, clamp(S ? 120 : R.y0, 90, WH - 90), 'BACKFIRE INBOUND', '#ff6a4a', 3, 26); HINTS.add('backfire', 2);
}
function launchBlackjack() {
  const y = WH * rand(.3, .42);
  G.air.push({ k: 'tu160', spr: 'tu160a', enemy: true, isPlane: true, x: WW + 420, y, ang: Math.PI - .16, ux: -1, uy: 0, p: 0, spd: JACK.spd, hp: 1, max: 1, alive: true, air: true, r: 44, z: 0, arm: 1, hi: 34, t: 0, dry: true });
  if (G.awacsT > 0) RADIO.say('MAGIC', BOMBER_SAY.jackAwacs[0], { col: '#d0c0ff', pri: 3 }); AU.bomberPass(WW, 9, true);
}

// ---------------------------------- the Backfire ----------------------------------
function updBackfire(a, dt) {
  if (a.down) return updPlaneCrash(a, dt);
  a.t += dt; a.cd -= dt; const top = a.st === 'out' ? BACKFIRE.out : a.sea ? BACKFIRE.in : a.x < WW + 700 ? BACKFIRE.run : BACKFIRE.in; a.spd += clamp(top - a.spd, -120 * dt, 190 * dt);
  if (!a.pass && a.x < WW + 1100) { a.pass = true; AU.bomberPass(WW, 5.2); }
  if (!a.sea && a.x < WW + 700) a.dry = false; a.st === 'out' ? bfHome(a, dt) : a.sea ? bfSea(a, dt) : bfBomb(a, dt);
  a.ux = Math.cos(a.ang); a.uy = Math.sin(a.ang); a.x += a.ux * a.spd * dt; a.y += a.uy * a.spd * dt;
  planeAA(a, dt); if (a.down) return true;
  if (a.st === 'in' && a.hp < a.max * BACKFIRE.quit && (a.sea ? a.n === 2 : !a.next)) { a.quit = true; bfLeave(a); RADIO.say('scout', BOMBER_SAY.quit[0], { col: '#ff8a6a', pri: 3 }); floater(clamp(a.x, 120, WW - 120), a.y - 50, 'BOMBER TURNED BACK', '#ffd84a', 2, 22); }
  return a.st === 'in' || (a.x > -300 && a.x < WW + 300 && a.y > -260 && a.y < WH + 300);
}
function bfLeave(a) { a.st = 'out'; a.dry = false; a.turnTo = a.sea ? -.35 : a.quit ? (a.y < WH / 2 ? -.45 : .45) : null; a.side = a.sea || a.y < WH / 2 ? 1 : -1; }
/* turning away it goes round the short way over the sea, or over the nearer edge of the map; after its bombs it just keeps going west */
function bfHome(a, dt) {
  if (a.turnTo !== null) { const d = a.turnTo - a.ang, w = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(w) > .04) a.ang += a.side * Math.min(Math.abs(w), 1.15 * dt); }
  a.swp = (a.swp || 0) + dt; if (a.sea) a.spr = a.n ? a.n > 1 ? 'tu22m2' : 'tu22m1' : a.swp < 1.4 ? 'tu22m0' : 'tu22m';
}
function bfSea(a, dt) {
  let S = a.sea; if (!shipUp(S) || S.st === 'out') { const N = bfShip(); if (N) S = a.sea = N; else { if (a.x < WW - 200 || a.n < 2) bfLeave(a); return; } }
  const d = dist(a.x, a.y, S.x, S.y), want = Math.atan2(S.y - a.y, S.x - a.x); a.ang = turnTo(a.ang, want, .5 * dt); a.tgt = S;
  if (a.cd > 0 || a.x > WW - 60 || d > BACKFIRE.ship[1] || d > BACKFIRE.ship[0] && a.x > WW - 260) return;
  a.cd = BACKFIRE.pair; const s = a.n === 2 ? 1 : -1, x = a.x - a.uy * s * -13, y = a.y + a.ux * s * -13; a.n--; a.spr = a.n ? 'tu22m1' : 'tu22m0';
  G.moskits = G.moskits || []; G.moskits.push({ K: KH22, x, y, z: 20, ang: a.ang, v: a.spd, t: 0, tg: S, tx: S.x, ty: S.y, sm: 0, hu: rand(-24, 20) }); AU.kh22(x);
  if (a.n) { RADIO.say('scout', BOMBER_SAY.away[0], { col: '#ff8a6a', pri: 3 }); shipSay(S, SHIPSAY.inb, { pri: 3, key: 'inb', gap: 6, delay: 1 }); } else bfLeave(a);
}
function bfBomb(a, dt) {
  const R = a.run, B = BACKFIRE, u = (a.x - R.x) * R.ux + (a.y - R.y) * R.uy, lead = B.run * B.fall * .55;
  if (!a.said && a.x < WW + 500) { a.said = true; RADIO.say('scout', BOMBER_SAY.land[1], { col: '#ff8a6a', pri: 3 }); }
  a.next = a.next || 0; if (u + lead < -B.len / 2) return;
  if (!a.next) { a.hurt = new Map(); AU.bombStick(R.x); const t = G.towers.find(q => dist(q.x, q.y, R.x, R.y) < 30); if (t) tsay(t, BOMBER_SAY.bombs[0], { k: 'sovjet', gap: 0, pri: 2 }); }
  while (a.next < B.bombs && u + lead >= -B.len / 2 + a.next * B.len / (B.bombs - 1)) { const f = -B.len / 2 + a.next * B.len / (B.bombs - 1), v = (a.next & 1 ? 1 : -1) * rand(4, 26), x1 = R.x + R.ux * f - R.uy * v, y1 = R.y + R.uy * f + R.ux * v;
    G.proj.push({ k: 'hrocket', bomb: true, heavyBomb: a, x0: a.x - a.uy * v * .3, y0: a.y + a.ux * v * .3, z0: 34, x1, y1, t: 0, T: B.fall, x: a.x, y: a.y, z: 34, tt: 0, salvo: {} }); a.next++; }
  if (a.next >= B.bombs) bfLeave(a);
}
/* one bomb of the stick has landed. However many hit it, a position loses no more than its share of one run */
function bfBombHit(p) {
  const a = p.heavyBomb, B = BACKFIRE; G.shake = Math.min(14, G.shake + 2.2);
  for (const t of G.towers.slice()) { const d = dist(p.x, p.y, t.x, t.y); if (t.lifted || d > B.splash) continue; syncTowerHp(t); const got = a.hurt.get(t) || 0, dm = Math.min(B.dmg * (1 - .5 * d / B.splash), t.tmax * B.cap - got); if (dm <= 0) continue; a.hurt.set(t, got + dm); if (!got) suppressTower(t, B.sup * warnAir(), null, 0); if (G.towers.includes(t)) damageTower(t, dm); }
}

// ---------------------------------- the Blackjack ----------------------------------
function updBlackjack(a, dt) {
  a.t += dt; const f = 1 - a.x / WW; a.ang += (f < .62 ? .05 : .11) * dt * (a.spd / 300);   /* a slow curve to the north, away over the hills */
  a.dry = f < JACK.boom - .06; a.spd += ((a.dry ? JACK.spd : JACK.out) - a.spd) * Math.min(1, dt * (a.dry ? 1 : .55)); a.spr = f < .2 ? 'tu160a' : f < .38 ? 'tu160b' : 'tu160';
  a.ux = Math.cos(a.ang); a.uy = Math.sin(a.ang); a.x += a.ux * a.spd * dt; a.y += a.uy * a.spd * dt;
  if (!a.seen && a.x < WW - 60) { a.seen = true; (G.jack = G.jack || { n: 1 }).seen = true; RADIO.say('scout', BOMBER_SAY.jack[0], { col: '#e8e4f8', pri: 3 }); HINTS.add('blackjack', 3); floater(WW - 260, a.y - 70, 'UNKNOWN AIRCRAFT', '#e8e4f8', 3, 26); }
  if (!a.said && f > .3) { a.said = true; RADIO.say('scout', BOMBER_SAY.jack2[0], { col: '#e8e4f8', pri: 2 }); }
  if (!a.shot && f > JACK.drop) { a.shot = true; launchKh15(a); }
  if (!a.boom && f > .8) { a.boom = true; AU.sonicBoom(a.x); G.shake = Math.min(12, G.shake + 7); }
  if (a.x > -420 && a.y > -420 && a.y < WH + 420) return true; return false;
}
/* ---- its missile ---- */
function launchKh15(a) {
  const T = bearTarget(); (G.moskits = G.moskits || []).push({ K: KH15, alive: true, air: false, r: 14, x: a.x, y: a.y, z: 0, ang: a.ang, v: a.spd, t: 0, tx: T.x, ty: T.y, sm: 0, hks: new Set(), sx: a.x, sy: a.y });
  AU.kh15(a.x); setTimeoutG(.6, () => { RADIO.say('scout', KH15_SAY.drop[0], { col: '#ff8a6a', pri: 3 }); }); setTimeoutG(2.6, () => { AU.siren(); RADIO.say('cmd', KH15_SAY.cmd[0], { col: '#ff4a3a', pri: 3 }); }); HINTS.add('kh15in', 3);
}
function kh15Fly(m, dt) {
  const K = KH15, was = Math.ceil(K.T - m.t); m.t += dt; const left = K.T - m.t;
  if (m.dead) { m.alive = false; const y = m.y - m.z; FX.explode(m.x, y, 1.7, { air: true, metal: true, noCrater: true }); FX.debris(m.x, y, 14, { pow: 1.4, burnP: .5 }); floater(m.x, Math.max(60, y - 34), 'NUCLEAR MISSILE SHOT DOWN', '#ffd84a', 3, 24); RADIO.say('cmd', KH15_SAY.got[0], { col: '#ffd84a', pri: 3 }); G.kh15Got = true; kh15After(); return false; }
  if (Math.ceil(left) !== was && left > 0 && left < 10) { floater(m.tx, m.ty - 40, String(Math.ceil(left)), '#ff4a3a', .8, 26); AU.tone({ x: m.tx, y: m.ty, wave: 'square', f: 900, dec: .08, gain: .05, rev: 0, pri: true }); }
  if (left <= 0) { m.alive = false; if (AU.nuke) AU.nuke(m.tx, m.ty); detonateTsar(m.tx, m.ty, K); kh15After(); return false; }
  if (m.t < K.up) {
    if (m.t > K.light) {   /* clear of the bomber its rocket lights, and it goes up out of sight on a white column of smoke */
      if (!m.lit) { m.lit = true; FX.light(m.x, m.y, 110, .4, 'hot', 1); FX.blob(m.x, m.y, RAMP.fire, 2, 12, .35, { a: .9 }); }
      m.v = Math.min(K.max, m.v + K.acc * dt); m.ang = turnTo(m.ang, Math.atan2(m.ty - m.y, m.tx - m.x), K.turn * dt); m.z = K.top * ((m.t - K.light) / (K.up - K.light)) ** 1.8;
    }
    const st = m.v * dt; m.x += Math.cos(m.ang) * st; m.y += Math.sin(m.ang) * st; if (m.lit) kh15Smoke(m, st, 1); return true;
  }
  if (left > K.see) { m.z = 1e4; return true; }
  if (!m.air) { m.air = true; const d = dist(m.sx, m.sy, m.tx, m.ty) || 1; m.ux = (m.tx - m.sx) / d; m.uy = (m.ty - m.sy) / d; m.sm = 0; RADIO.say('scout', KH15_SAY.back[0], { col: '#ff4a3a', pri: 3 }); }
  const q = left / K.see, oy = m.y - m.z, ox = m.x; m.x = m.tx - m.ux * K.back * q; m.y = m.ty - m.uy * K.back * q; m.z = K.top * q; m.ang = Math.atan2(m.uy * K.back + K.top, m.ux * K.back); if (oy > -5e3) kh15Smoke(m, Math.hypot(m.x - ox, m.y - m.z - oy), .45); return true;
}
/* the smoke it leaves: thick and white behind the rocket, a thin trail coming down */
function kh15Smoke(m, st, k) {
  const x = m.x, y = m.y - m.z, ca = Math.cos(m.ang), sa = Math.sin(m.ang); if (y < -80) return;
  for (m.sm += st; m.sm > 0; m.sm -= 7) { const b = 16 + m.sm; FX.blob(x - ca * b + rand(-1.5, 1.5), y - sa * b + rand(-1.5, 1.5), RAMP.smokeW, 1, rand(3, 6) * k, rand(1.6, 3) * k, { a: .75 * k + .1, vz: 3 }); }
}
/* what headquarters makes of the bomber, once the blast or the escape has sunk in */
const kh15After = () => setTimeoutG(9, () => RADIO.say('cmd', BOMBER_SAY.jackCmd[0], { pri: 2 }));

// ---------------------------------- on the map ----------------------------------
/* the strip its bombs will fall on, from the first warning until the last one has landed */
function drawBombers() {
  for (const m of G.moskits || []) if (m.K === KH15 && m.t > KH15.light) {
    const n = Math.max(0, Math.ceil(KH15.T - m.t)), p = performance.now(); ctx.save(); ctx.setLineDash([10, 8]); ctx.lineDashOffset = -p / 50; ctx.fillStyle = `rgba(255,60,40,${(.08 + .05 * Math.sin(p / 140)).toFixed(3)})`; ctx.strokeStyle = 'rgba(255,60,40,.85)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(m.tx, m.ty, KH15.r1, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,140,60,.55)'; ctx.beginPath(); ctx.arc(m.tx, m.ty, KH15.r2, 0, TAU); ctx.stroke(); ctx.restore(); LAB.map('NUCLEAR MISSILE  ' + n, m.tx, m.ty - KH15.r1 - 12, 18, '#ff4a3a');
  }
  for (const a of G.air) if (a.k === 'tu22m' && !a.down && a.st === 'in' && !a.next) {
    if (a.sea) { const S = a.sea, r = 74 + Math.sin(performance.now() / 120) * 4; if (!shipUp(S) || (G.moskits || []).some(m => m.tg === S)) continue; ctx.save(); ctx.strokeStyle = 'rgba(255,80,40,.7)'; ctx.lineWidth = 2; ctx.setLineDash([9, 7]); ctx.beginPath(); ctx.arc(S.x, S.y, r, 0, TAU); ctx.stroke(); ctx.restore(); LAB.map('BACKFIRE TARGET', S.x, S.y - r - 12, 16, '#ff8a4a'); continue; }
    const R = a.run, L = BACKFIRE.len / 2 + 30, w = BACKFIRE.half + 14; ctx.save(); ctx.translate(R.x, R.y); ctx.rotate(R.ang); ctx.fillStyle = `rgba(255,70,40,${(.09 + .04 * Math.sin(performance.now() / 160)).toFixed(3)})`; ctx.fillRect(-L, -w, L * 2, w * 2); ctx.strokeStyle = 'rgba(255,90,50,.8)'; ctx.lineWidth = 2.5; ctx.setLineDash([12, 8]); ctx.lineDashOffset = -performance.now() / 30; ctx.strokeRect(-L, -w, L * 2, w * 2); ctx.restore();
    LAB.map('BOMBING RUN', R.x, R.y - w - Math.abs(Math.sin(R.ang)) * L - 14, 18, '#ff8a4a');
  }
}
/* a Kh-22 on its way (called from updMoskits): it falls clear of the bomber before its rocket lights, climbs, and dives at the end */
function kh22Fly(m, d, dt) {
  if (m.t < KH22.light) { m.z = 20 - 14 * m.t; m.v = Math.min(m.v, KH22.v0); m.dropped = false; return; }
  if (!m.lit) { m.lit = true; FX.light(m.x, m.y - m.z, 60, .3, 'hot', 1); FX.blob(m.x, m.y - m.z, RAMP.fire, 2, 9, .3, { a: .9 }); }
  if (d < KH22.dive) m.z = Math.min(m.z, 8 + (KH22.z - 8) * d / KH22.dive);
}
/* let go beside the bomber it is at the aircraft's scale, bigger than a fighter; by the time it reaches a ship it is at the ship's */
const kh22Size = m => lerp(SHIP_PX / VX_PPM * 1.6, 1, clamp((dist(m.x, m.y, m.tx, m.ty) - 40) / 520, 0, 1)), kh22Tail = m => 5.7 * VX_PPM * kh22Size(m);
function drawKh22(c, m, x, y, S) {
  const k = kh22Size(m), ca = Math.cos(m.ang), sa = Math.sin(m.ang), t = kh22Tail(m), at = (X, Y, f) => { c.save(); c.translate(X, Y); c.scale(k, k); c.translate(-X, -Y); f(); c.restore(); };
  const sx = x + 2 + m.z * .16, sy = m.y / 2 + 2 + m.z * .1; at(sx, sy, () => drawRotSh(c, S, sx, sy, m.ang, 0));
  if (m.lit) { if (c === HD.c) motorFine(c, x - ca * t, y - sa * t, m.ang, 2.2 + 3.6 * k, true); else { c.fillStyle = '#ffd060'; fleck(c, x - ca * (t + 1), y - sa * (t + 1), 3, 3); } }
  at(x, y, () => drawRot(c, S, x, y, m.ang, 0));
}
/* under the bomber until its rocket lights; then climbing away, bigger as it comes nearer to the eye, and fading into the haze; last, white-hot at the nose, coming down */
function drawKh15(c, m) {
  const K = KH15, up = m.t < K.up, h = clamp(m.z / K.top, 0, 1), a = up ? 1 - clamp((h - .55) / .4, 0, 1) : clamp((K.T - m.t < K.see ? K.see - (K.T - m.t) : 0) / .6, 0, 1); if (a <= 0) return;
  const S = SPR.kh15, x = m.x / 2, y = (m.y - m.z) / 2, k = 1.25 + h * .7, ca = Math.cos(m.ang), sa = Math.sin(m.ang), t = 2.4 * VX_PPM * k, at = (X, Y, f) => { c.save(); c.translate(X, Y); c.scale(k, k); c.translate(-X, -Y); f(); c.restore(); };
  c.save(); c.globalAlpha *= a; if (h < .35 || !up) { c.globalAlpha *= 1 - h; const sx = x + 2 + m.z * .1, sy = m.y / 2 + 2; at(sx, sy, () => drawRotSh(c, S, sx, sy, m.ang, 0)); c.globalAlpha = a; }
  if (m.lit && up) { if (c === HD.c) motorFine(c, x - ca * t, y - sa * t, m.ang, 4.6 * k, true); else { c.fillStyle = '#ffd060'; fleck(c, x - ca * (t + 2), y - sa * (t + 2), 3, 3); } }
  at(x, y, () => drawRot(c, S, x, y, m.ang, 0));
  if (!up) { const g = 1 - h * .6; if (c === HD.c) { glowPoint(c, x + ca * t * .97, y + sa * t * .97, 1.7 * g, g * .8, '255,150,70'); } else { c.fillStyle = '#ffd8a0'; fleck(c, x + ca * t, y + sa * t, 2, 2); } }
  c.restore();
}
