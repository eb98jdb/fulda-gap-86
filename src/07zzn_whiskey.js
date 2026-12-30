// ---------------------------------------------------------------------------
// THE WHISKEY, TORPEDOES AND THE DESTROYER'S HELICOPTER (30 Dec, with 07zzm_subs.js).
//   whiskey  Project 613, a torpedo boat of the 1950s of which the Baltic Fleet still had a good few. It stalks one NATO ship. The water
//            is so shallow that its tower breaks the surface while it takes aim: that is the time to hit it. Then two torpedoes, whose
//            tracks can be seen; the ship works up speed to get out of their way, and her towed noisemaker takes one now and then.
//   sh2      the SH-2F Seasprite of USS Caron (HSL-34 sailed in her in 1985). It flies to the sonar's circle, drops buoys that close it
//            in, then its own torpedoes, and goes back to her deck for two more.
// ---------------------------------------------------------------------------
Object.assign(SUB, {
  whiskey: { spd: 56, slow: 9, visits: 3, pair: 2, scope: 2.2, aim: 7.5, gap: 1.5, duck: 3, show: .6, between: [7, 12], flee: .35, r: [190, 330] },
  mk53: { v: 62, dmg: 230, life: 14, decoy: .3, dodge: 5 },   // its torpedoes; decoy: chance that the noisemaker a warship tows takes one
  sh2: { spd: 95, z: 40, hover: 5, mk46: 2, rest: 26 } });
Object.assign(SUBSAY, { scope: 'Periscope! There is a submarine right in front of us!', tracks: 'Torpedoes in the water! Hard over!', decoy: 'It went for the decoy!', torpGot: 'We are hit below the waterline!', torpBeach: 'A torpedo has run up the beach!', wHome: 'The submarine is slipping away.',
  fly: 'Gray Checker is airborne. Going after the submarine.', buoy: 'Sonobuoys away. I have it. It is right below us.', drop: 'Torpedo away! Torpedo away!' });
XSOV.kinds.push('whiskey'); XSOV.odds.whiskey = .6;
Object.assign(EDEF, { whiskey: { name: 'Whiskey-class submarine', hp: 300, spd: SUB.whiskey.spd, arm: 1, bounty: 110, lives: 0, block: 'no', dps: 0, r: 24 } });
Object.assign(THREAT, { whiskey: 'Old torpedo submarine that hunts your ships. Its tower shows for a few seconds while it takes aim: artillery and naval guns can hit it then. The destroyer and her helicopter hunt it under water.' });
Object.assign(NAME1, { whiskey: 'a submarine' }); Object.assign(SHORT, { whiskey: 'submarine' }); Object.assign(PLURAL, { whiskey: 'Whiskey-class submarines' }); Object.assign(INTEL_SHORT, { whiskey: 'WHISKEY' });
Object.assign(ENEMY_INFO, { whiskey: { title: 'Project 613 "Whiskey" torpedo submarine', weap: '4 bow and 2 stern tubes, 12 torpedoes', weak: 'Slow and thirty years old. The sea here is too shallow to hide it while it aims. It cannot harm anything ashore.' } });
HINT_TXT.whiskey = ['Torpedo submarine', 'The Whiskey comes for your ships. Before it fires, its tower breaks the surface for a few seconds: artillery and naval guns can hit it then. Torpedoes leave a track of bubbles, and a ship tries to get out of the way. The destroyer finds it with sonar (the blue circle) and sends torpedoes and her helicopter after it.'];
AIM_MORE.whiskey = 34; MAV_PRI.whiskey = 5; SUB_SAIL.whiskey = 3.9;
Object.assign(AIR_ID, { sh2: ['SH-2F Seasprite', 'HSL-34 "Gray Checkers", US Navy, aboard USS Caron, with sonobuoys and Mk 46 torpedoes'] }); Object.assign(AIR_HELI, { sh2: 1 });

// ------------------------------------ one ship at a time ------------------------------------
const subShips = () => (G.ships || []).filter(S => shipUp(S) && (S.st === 'station' || S.st === 'in') && S.x > 120 && S.x < WW - 120);
/* somewhere off her bow or quarter to shoot from, on the side with more room */
function stalkPlace(e) {
  const s = e.sub, C = subShips(); if (!C.length) { s.tg = null; s.tx = s.dir > 0 ? WW * .7 : WW * .3; return; }
  const S = s.tg = C.map(q => [q, 1 + (1 - shipStrong(q)) * .7 + Math.random() - (q.k === 'bb' ? .4 : 0)]).sort((a, b) => b[1] - a[1])[0][0], r = rand(...SUB.whiskey.r) + NAVY[S.k].len * .3;
  let sd = Math.random() < .5 ? 1 : -1; if (S.x + sd * r < 90 || S.x + sd * r > WW - 90) sd = -sd; s.tx = clamp(S.x + sd * r, 60, WW - 60); s.dir = s.tx > e.x ? 1 : -1;
}
function stalkStart(e) {
  const s = e.sub; if (!s.tg || !subShips().includes(s.tg)) { if (s.visit >= SUB.whiskey.visits || !subShips().length) { s.n = 0; subGone(e); } else stalkPlace(e); return; }
  subStep(e, 'scope'); s.visit++; HINTS.add('whiskey', 3); RADIO.say('scout', SUBSAY.scope, { col: '#ff8a6a', pri: 2, key: 'subP', gap: 10, delay: 1 });
}
function updStalk(e, dt) {
  const s = e.sub, K = SUB.whiskey, S = s.tg, ok = S && subShips().includes(S), at = ok ? Math.atan2(S.y - e.y, S.x - e.x) : e.ang; s.v = lerp(s.v || 0, K.slow, Math.min(1, dt * .8)); e.stopped = true;
  if (s.st !== 'duck') e.ang = turnTo(e.ang, at, .55 * dt); e.x += Math.cos(e.ang) * s.v * dt; e.y = clamp(e.y + Math.sin(e.ang) * s.v * dt, 24, Math.max(40, laneY(e.x) - 60));
  if (s.st === 'scope') { s.d = Math.max(K.show, 1 - (1 - K.show) * s.t / K.scope); if (!ok) { subDuck(e); return; } if (s.t > K.aim && Math.abs(angDiff(e.ang, at)) < .3) { subStep(e, 'shoot'); s.shot = 0; s.cd = 0; } }
  else if (s.st === 'shoot') { if ((s.cd -= dt) <= 0) { if (s.shot >= K.pair || s.n <= 0 || !ok) { subDuck(e); return; } mk53Fire(e, S); s.cd = K.gap; } }
  else { s.d = Math.min(1, s.d + dt * (1 - K.show) / K.duck); if (s.d >= 1) subGone(e); }
  if (s.st !== 'duck' && e.hp < e.max * K.flee && !s.fled) { s.fled = true; s.n = 0; subDuck(e, SUBSAY.crash); }
}
function subDuck(e, say) { subStep(e, 'duck'); if (say) { AU.subAlarm(e.x); RADIO.say('scout', say, { pri: 1, key: 'subD', gap: 6 }); } }
/* aimed at a place along her side; she has the time it takes to run to do something about it */
function mk53Fire(e, S) {
  const s = e.sub, off = (s.shot ? 1 : -1) * rand(.05, .34) * NAVY[S.k].len, [tx, ty] = shipAt(S, off, 0), [x, y] = subAt(e, 37); s.shot++; s.n--; (G.torps = G.torps || []).push({ by: 'sov', x, y, ang: Math.atan2(ty - y, tx - x), v: SUB.mk53.v, t: 0, tr: [], tg: S });
  for (let i = 0; i < 7; i++) FX.blob(x + rand(-4, 4), y + rand(-3, 3), RAMP.smokeW, 1, rand(2, 5), rand(.4, .9), { vx: Math.cos(e.ang) * rand(5, 30), vy: Math.sin(e.ang) * rand(5, 30), a: .6 }); AU.torpGo(x);
  if (s.shot === 1) setTimeoutG(1, () => { if (shipUp(S)) { shipSay(S, SUBSAY.tracks, { pri: 3 }); S.dodge = SUB.mk53.dodge; } });
}
const torpTrail = (p, dt) => { if ((p.trT = (p.trT || 0) - dt) <= 0) { p.trT = .06; p.tr.push([p.x, p.y, p.t]); } while (p.tr.length && p.t - p.tr[0][2] > 2.4) p.tr.shift(); };
function updMk53(p, dt) {
  const T = SUB.mk53; p.t += dt; p.x += Math.cos(p.ang) * p.v * dt; p.y += Math.sin(p.ang) * p.v * dt; torpTrail(p, dt);
  for (const S of G.ships || []) {
    const L = NAVY[S.k].len; if (!shipUp(S) || dist(p.x, p.y, S.x, S.y) > L * .7 + 60) continue; const h = seaHull(S);
    if (p.dq === undefined && S === p.tg) p.dq = Math.random() < T.decoy;   // every warship here towed a noisemaker (Nixie)
    if (p.dq && S === p.tg && dist(p.x, p.y, S.x, S.y) < L * .5 + 34) { subDome(p.x, p.y, .8); AU.depthBoom(p.x); shipSay(S, SUBSAY.decoy, { key: 'nixie', gap: 5, pri: 2 }); return false; }
    if (hullPts(h).some(q => dist(q[0], q[1], p.x, p.y) < h.W + 4)) { const c = Math.cos(S.ang), s = Math.sin(S.ang), dx = p.x - S.x, dy = p.y - S.y, u = (dx * c + dy * s) / 2, v = (-dx * s + dy * c) / 2, H = HULLS[S.k];
      subDome(p.x, p.y, 1.1); AU.depthBoom(p.x); G.shake = Math.min(20, G.shake + 6); if (S.hp > T.dmg || S.max === undefined) shipSay(S, SUBSAY.torpGot, { key: 'torpGot' + S.id, gap: 4, pri: 3 }); hurtShip(S, T.dmg, clamp(u, H[0] + 8, H[1] - 16), clamp(v, -H[2] * .7, H[2] * .7)); return false; }
  }
  if (p.y > coastY(clamp(p.x, 0, WW)) - 4) {
    if (p.x > 0 && p.x < WW) { FX.explode(p.x, p.y, 1.3, {}); subDome(p.x, p.y - 8, .5); RADIO.say('scout', SUBSAY.torpBeach, { key: 'torpB', gap: 20, pri: 1 }); for (const t of G.towers.slice()) if (!t.lifted && dist(t.x, t.y, p.x, p.y) < 40) { syncTowerHp(t); damageTower(t, 20); } } return false; }
  return p.t < T.life;
}

// ------------------------------------ the Seasprite ------------------------------------
const SH2_PAD = -26;   // the middle of the landing circle on the destroyer's model
function sh2Plan(dt) {
  if (G.buoys && G.buoys.length) { for (const b of G.buoys) b.t += dt; G.buoys = G.buoys.filter(b => b.t < 30); }
  const D = subHunter(); let a = G.air.find(q => q.k === 'sh2'); if (!D) return;
  if (!a && D.st === 'station' && !D.sh2) { D.sh2 = 1; const [x, y] = shipSpot(D, SH2_PAD); a = { k: 'sh2', id: 'sh2', ship: D, st: 'deck', x, y, z: 0, ang: D.ang, rot: 0, rpm: 0, hp: 1, cd: 6, mk: SUB.sh2.mk46, call: 'GRAY CHECKER' }; G.air.push(a); }
  const N = G.sonar; if (a && a.st === 'deck' && (a.cd -= dt) <= 0 && N && N.n > 1 && N.e.x > 40 && N.e.x < WW - 40 && wx().heli > .5) { a.st = 'spool'; a.t = 0; }
}
function updSH2(a, dt) {
  const K = SUB.sh2, D = a.ship, up = shipUp(D) && G.ships.includes(D), N = G.sonar; a.t = (a.t || 0) + dt; a.rpm = clamp(a.rpm + (a.st === 'deck' ? -dt * .3 : dt * .45), 0, 1); a.rot += dt * 26 * a.rpm;
  if (a.st === 'deck' || a.st === 'spool') {
    if (!up) return false; [a.x, a.y] = shipSpot(D, SH2_PAD); a.ang = D.ang; a.z = 0;
    if (a.st === 'spool' && a.rpm >= 1) { a.st = 'go'; a.t = 0; RADIO.say(a.call, SUBSAY.fly, { col: NAVY.dd.col, pri: 1, key: 'sh2', gap: 30 }); } return true;
  }
  if (a.st === 'go' && (!N || a.mk <= 0 || a.t > 90)) a.st = 'back'; if (!up) a.noShip = true; const home = a.st === 'back'; let gx, gy;
  if (a.noShip) { gx = -500; gy = a.y; if (a.x < -200) return false; }   // no deck to go home to: it makes for Denmark
  else if (home) [gx, gy] = shipSpot(D, SH2_PAD); else { gx = N.e.x + (D.x > N.e.x ? 30 : -30); gy = N.e.y + 26; }
  const d = dist(a.x, a.y, gx, gy), sp = Math.min(K.spd, 6 + d * 1.1), m = Math.min(d, sp * dt) / (d || 1); a.z += ((home && !a.noShip && d < 30 ? 0 : K.z) - a.z) * Math.min(1, dt * 1.1);
  if (d > 14) a.ang = turnTo(a.ang, Math.atan2(gy - a.y, gx - a.x), 1.9 * dt); else if (home) a.ang = turnTo(a.ang, D.ang, 1.4 * dt); a.x += (gx - a.x) * m; a.y += (gy - a.y) * m;
  if (home && !a.noShip && d < 5 && a.z < 3) { a.st = 'deck'; a.cd = K.rest; a.mk = K.mk46; a.hov = 0; a.buoy = false; return true; }
  if (!home && !a.noShip && d < 26) {
    a.hov = (a.hov || 0) + dt; if (!a.buoy) { a.buoy = true; RADIO.say(a.call, SUBSAY.buoy, { col: NAVY.dd.col, pri: 1, key: 'sh2b', gap: 20 }); for (let i = 0; i < 4; i++) (G.buoys = G.buoys || []).push({ x: a.x + rand(-60, 60), y: clamp(a.y + rand(-26, 34), 22, 170), t: -i * .4 }); }
    N.r = Math.max(SUB.sonar.min * .6, N.r - dt * 30); N.x += (N.e.x - N.x) * Math.min(1, dt); N.y += (N.e.y - N.y) * Math.min(1, dt); N.t = Math.min(N.t, 2);
    if (a.hov > K.hover && !(G.torps || []).some(t => t.by === 'nato')) { a.mk--; a.hov = K.hover - 9; RADIO.say(a.call, SUBSAY.drop, { col: NAVY.dd.col, pri: 2, key: 'sh2d', gap: 4 }); (G.asrocs = G.asrocs || []).push({ x0: a.x, y0: a.y, x1: a.x + (N.e.x - a.x) * .5, y1: a.y + (N.e.y - a.y) * .5, t: SUB.asroc.T + .7, sm: 0, z0: 26 }); }
  }
  return true;
}
/* ships are drawn at under a fifth of the aircraft's scale, so on her deck it is small enough for the landing circle, and grows as it climbs */
const ON_DECK = { sh2: { k: .25, z: 40 }, ch53: { k: .32, z: 38, st: { deck: 1, lift: 1, land: 1 } }, harrier: { k: .34, z: 34, st: { deck: 1, lift: 1, land: 1 } } };
const deckScale = a => { const D = ON_DECK[a.k]; return !D || !a.ship || D.st && !D.st[a.st] ? 1 : D.k + (1 - D.k) * clamp(a.z / D.z, 0, 1); };
function deckScaled(c, a, x, y, f) { const k = deckScale(a); if (k > .99) return f(); c.save(); c.translate(x, y); c.scale(k, k); c.translate(-x, -y); f(); c.restore(); }
function drawBuoys(c) {
  for (const b of G.buoys || []) if (b.t > 0) { const x = b.x / 2, y = b.y / 2 + Math.sin(G.t * 2 + b.x) * .4; c.save(); c.globalAlpha = clamp((30 - b.t) / 3, 0, 1); if (c === HD.c) { seaDisc(c, x, y + .3, .9, 'rgba(230,242,246,.5)'); seaDisc(c, x, y, .55, '#e0762e'); hdRod(c, x, y - 1, -Math.PI / 2, 1.6, .16, '#d8dcd8'); } else { c.fillStyle = '#e0762e'; fleck(c, x, y, 1, 1); } c.restore(); }
}
