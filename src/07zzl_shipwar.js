// ---------------------------------------------------------------------------
// SHIPS THAT CAN BE HURT (James, 30 Dec: "add hit points to nato ships - they should be able to be attacked by lun and other Soviet
// naval vessels"). Each NATO ship has a strength. The Lun may spend its second and third runs on one; an Aist hovercraft opens up with
// its 30 mm guns as it passes. The ships shoot back: Phalanx at missiles that come near, Sea Sparrows at the Lun, and the destroyer's
// and battleship's guns at hovercraft. A ship below SHIPW.burn burns, and her guns work more slowly; below SHIPW.limp she leaves; at
// nothing she goes down by the stern. The Iowa was armoured against sixteen-inch shells: she burns and leaves, but never sinks.
// The ships themselves: 07zb_navy.js. Lines recorded in voice/common23.js (tools/voice/extra_ships.py). Test: test/shipwar.py.
// ---------------------------------------------------------------------------
const SHIPW = { hp: { dd: 600, lst: 550, lha: 1300, bb: 3200 }, burn: .7, limp: .25, moskit: 260, near: .35, odds: .55,   // odds: that a run after the first goes for a ship
  ciws: { dd: .35, bb: .4, lha: .3, lst: .3 }, pass: .12, see: 230, stop: 66,       // Phalanx (lst: her 3-inch guns): chance to stop a missile meant for her, and one only passing by
  sam: { dd: [-35.5, 0], lha: [-44, 6] }, samN: 8, samR: 470, samDmg: 130, samCd: 6,
  reply: { dd: { k: 'dd5', r: 330, dmg: 70, cd: 2.4 }, bb: { k: 'bb5', r: 300, dmg: 55, cd: 1.2 } },
  aist: { r: 190, gap: .12, burst: [.9, 1.5], rest: [1.4, 2.4], dmg: 1.7 }, sink: 26, raft: 70 };
/* where the Phalanx mounts stand on each model (02zb_ships.js), in art pixels */
const CIWS_AT = { dd: [[-15, -3], [11.6, 3.2]], bb: [[-8.6, -3.7], [-8.6, 3.7], [7.9, -3.1], [7.9, 3.1]], lha: [[-17.3, 5.4]], lst: [[-23, -4.6], [-23, 4.6]] };
const SHIPSAY = {
  inb: 'Vampire, vampire! Missile inbound!', got: 'Got it! Splash one missile!', hit: 'We are hit! Damage control parties to the fire!', bbHit: 'We took a hit. The armour held.',
  limp: 'We are badly hurt. We have to pull off the line.', out: 'The fires are out. We are still here.', sam: 'Sea Sparrow away!', deck: 'We have lost our deck. We are diverting.',
  lst: 'The landing ship is going down! Boats in the water!', dd: 'The Caron is going down! Boats in the water!', lha: 'The Nassau is going down! Boats in the water!',
  swing: 'It is turning in! It is going for the ships!', fire: 'Missiles off the water! They are after the ships!' };
HINT_TXT.shipHit = ['Ships can be lost', 'NATO ships have a strength of their own: click one to see it. A ship on fire works her guns more slowly, a crippled one leaves, and one that takes too many missiles sinks with everything aboard. Her Phalanx guns stop some missiles. Bringing down the Lun is the surest way to save her.'];
const seaDisc = (c, x, y, r, col) => { c.fillStyle = col; hdDisc(c, x, y, r); };
const isShip = o => !!(o && NAVY[o.k] && o.tur);
const shipStrong = S => { if (S.max === undefined) S.hp = S.max = SHIPW.hp[S.k]; return S.hp / S.max; };
const shipSpot = (S, u, v = 0) => { const [x, y] = bent(S.k, u, v); return shipAt(S, x * 2, y * 2); };
const shipUp = S => !S.gone && S.st !== 'sink';
/* every so often it goes for a ship: the one it can hurt most, never one it cannot get at because she is on the beach */
function lunShip(e) {
  if (e.lun.run < 1 || Math.random() > SHIPW.odds) return null;
  const C = (G.ships || []).filter(S => shipUp(S) && (S.st === 'station' || S.st === 'in') && S.x > 330 && S.x < WW - 330); if (!C.length) return null;
  return C.map(S => [S, (S.k === 'bb' ? .5 : 1) + (1 - shipStrong(S)) * .8 + Math.random() * .6]).sort((a, b) => b[1] - a[1])[0][0];
}

function hurtShip(S, d, u = 0, v = 0) {
  if (!shipUp(S)) return; shipStrong(S); const was = S.hp / S.max; S.hp = Math.max(S.k === 'bb' ? 1 : 0, S.hp - d); S.quiet = 0; const f = S.hp / S.max;
  if (d > 60) { HINTS.add('shipHit', 2); (S.burns = S.burns || []).push({ u, v, r: S.k === 'bb' ? 3.4 : 4.6, sd: (S.burns.length * 7 + S.id) % 97 }); if (S.burns.length > 5) S.burns.shift(); }
  if (S.hp <= 0) { shipSink(S); return; }
  if (f < SHIPW.limp && !S.limp) { S.limp = true; shipLeave(S); shipSay(S, SHIPSAY.limp, { pri: 3 }); }
  else if (d > 60 || (was >= SHIPW.burn && f < SHIPW.burn)) shipSay(S, S.k === 'bb' ? SHIPSAY.bbHit : SHIPSAY.hit, { pri: 2, key: 'shipHit' + S.id, gap: 6 });
}
function shipLeave(S) {
  S.queue = []; S.busy = 0; S.aimT = 0; if (S.st === 'station' || S.st === 'in' || S.st === 'approach') { S.st = 'out'; S.outT = 0; }   // on the beach she first has to back off it, as always
}
function shipSink(S) {
  S.st = 'sink'; S.sinkT = 0; S.queue = []; S.tur.forEach(t => { t.flash = 0; }); S.vNow = 0; (G.shipsLost = G.shipsLost || []).push(S.k);
  RADIO.say('cmd', SHIPSAY[S.k], { col: '#ff8a6a', pri: 3 }); floater(S.x, S.y - 60, NAVY[S.k].name.replace(/ \(.*/, '').toUpperCase() + ' LOST', '#ff6a4a', 3, 26);
  FX.explode(...shipSpot(S, -20), 2.4, { metal: true, noCrater: true }); AU.moskitHit(S.x); AU.shipGroan(S.x);
  /* aircraft on her deck go with her; those in the air make for Denmark, off the edge of the map */
  const mine = (G.air || []).filter(a => a.ship === S); if (mine.length) { const gone = { k: 'lha', id: S.id, x: -500, y: laneY(0) - 40, ang: 0, st: 'out', tur: [] };
    G.air = G.air.filter(a => a.ship !== S || a.st !== 'deck' && a.st !== 'land'); const up = G.air.filter(a => a.ship === S); for (const a of up) { a.ship = gone; a.sorties = 0; a.trips = 0; } if (up.length) RADIO.say(up[0].call, SHIPSAY.deck, { col: MARINES.col, pri: 2 }); }
  G.rafts = G.rafts || []; for (let i = 0; i < 7; i++) { const [x, y] = shipSpot(S, -34 + i * 11 + rand(-3, 3), (i & 1 ? 1 : -1) * 7); G.rafts.push({ x, y, t: -3 - i * 1.3, vx: rand(-3, 3), a: rand(0, TAU), boat: i % 3 === 2 }); }
}

function updShipwar(dt) {
  if (G.rafts && G.rafts.length) { for (const r of G.rafts) { r.t += dt; if (r.t > 0) { const lim = coastY(clamp(r.x, 0, WW)) - 9; r.x += r.vx * dt; if (r.y < lim) r.y += 5 * dt; r.a += .06 * dt; } } G.rafts = G.rafts.filter(r => r.t < SHIPW.raft); }
  for (const S of G.ships || []) {
    const f = shipStrong(S); S.quiet = (S.quiet || 0) + dt;
    if (S.st === 'sink') { S.sinkT += dt; shipSinking(S, dt); if (S.sinkT > SHIPW.sink) S.gone = true; continue; }
    if (f < SHIPW.burn) {
      S.cd += dt * .4; shipSmoke(S, dt, f);
      if (S.quiet > 14) { S.hp = Math.min(S.max * SHIPW.burn, S.hp + S.max * .008 * dt); if (S.hp >= S.max * SHIPW.burn) shipSay(S, SHIPSAY.out, { pri: 1 }); }   // the damage control parties get on top of it
    }
    shipGuns(S, dt);
  }
}
/* smoke from every hole in her, blown aft and drifting off */
function shipSmoke(S, dt, f) {
  const w0 = S.st === 'sink' ? sinkLine(S) : -1e9; for (const b of S.burns || []) { if (b.u < w0) continue; b.sm = (b.sm || 0) + dt * (9 + 10 * (1 - f)); while (b.sm >= 1) { b.sm--; const [x, y] = shipSpot(S, b.u + rand(-2, 2), b.v + rand(-1.4, 1.4)); FX.blob(x, y - 4, RAMP.smokeO, 2, rand(5, 10), rand(1.8, 3.4), { vz: rand(16, 30), vx: rand(4, 14), vy: rand(-3, 3), a: .7, fadeIn: true }); if (Math.random() < .2) FX.light(x, y, 46, .12, 'hot', .5); } }
}
function shipSinking(S, dt) {
  for (const p of S.trail) p.t += dt; S.trail = S.trail.filter(p => p.t < 6);
  const T = SHIPW.sink, k = S.sinkT / T; S.x += Math.cos(S.ang) * 3 * (1 - k) * dt;
  if (k < .62) shipSmoke(S, dt, 0);
  const n = (S.fz = (S.fz || 0) + dt * 34); S.fz = n % 1; for (let i = 0; i < Math.floor(n); i++) { const [x, y] = shipSpot(S, sinkLine(S) + rand(-9, 3), rand(-7, 7)); FX.blob(x, y, RAMP.smokeW, 1, rand(3, 7), rand(.5, 1.3), { vx: rand(-14, 14), vy: rand(-14, 14), a: .6 }); }
  for (const [i, at] of [.16, .37].entries()) if (k > at && !(S.cook > i)) { S.cook = i + 1; const [x, y] = shipSpot(S, rand(-14, 24), rand(-3, 3)); FX.explode(x, y, 1.7, { metal: true, noCrater: true }); AU.moskitHit(x); }
  if (k > .5 && !S.groan) { S.groan = true; AU.shipGroan(S.x); }
}
/* how far along her the water has come, in art pixels: from the stern to the bow */
const sinkLine = S => { const H = HULLS[S.k], k = clamp(S.sinkT / SHIPW.sink, 0, 1); return H[0] - 4 + (H[1] - H[0] + 10) * Math.pow(k, 1.35); };

// ------------------------------------ her own weapons ------------------------------------
function shipGuns(S, dt) {
  /* the Phalanx follows the missile it has taken on, whether it stops it or not */
  const C = S.ciws; if (C) { C.t -= dt; const alive = (G.moskits || []).includes(C.m); if (C.t <= 0 || !alive) S.ciws = null; else { const slow = S.k === 'lst'; if (!slow) AU.buzzOn('ciws' + S.id, S.x); C.g = (C.g || 0) + dt; const gap = slow ? .32 : .035; while (C.g > gap) { C.g -= gap; if (slow) AU.autocannon(S.x, true);   /* Barnstable County has 3-inch guns: slow thumps */ const [gx, gy] = shipSpot(S, ...CIWS_AT[S.k][C.i]); C.a = Math.atan2(C.m.y - C.m.z - gy, C.m.x - gx); FX.tracer(gx, gy, C.m.x + rand(-9, 9), C.m.y - C.m.z + rand(-9, 9), trN()); } } }
  const L = SHIPW.sam[S.k] && S.sams !== 0 ? G.enemies.find(e => e.lun && e.alive && e.lun.st === 'run' && e.x > 20 && e.x < WW - 20 && dist(e.x, e.y, S.x, S.y) < SHIPW.samR && (e.lun.n < 6 || isShip(e.lun.tg))) : null; S.samT = (S.samT ?? 1) - dt;
  if (L && S.samT <= 0) { S.samT = SHIPW.samCd; S.sams = (S.sams ?? SHIPW.samN) - 1; const [x, y] = shipSpot(S, ...SHIPW.sam[S.k]);
    G.proj.push({ k: 'missile', x, y: y - 6, ang: Math.atan2(L.y - y, L.x - x), spd: 90, acc: 900, max: 620, turn: 5, tg: L, dmg: SHIPW.samDmg, type: 'AP', life: 4, light: true, owner: { strike: { k: 'navy', noBonus: true, ship: S } } }); for (let i = 0; i < 5; i++) FX.blob(x + rand(-5, 5), y + rand(-4, 4), RAMP.smokeW, 1, rand(4, 8), rand(.7, 1.4), { a: .7 }); FX.light(x, y, 50, .15, 'hot', .8); AU.missile(x); shipSay(S, SHIPSAY.sam, { key: 'sam' + S.id, gap: 20 }); }
  const R = SHIPW.reply[S.k]; if (!R || S.busy > 0 || S.st !== 'station' && S.st !== 'in') return;
  const e = G.enemies.find(q => q.alive && (q.aist && q.aist.st === 'in' && dist(q.x, q.y, S.x, S.y) < R.r || q.sub && !subDeep(q) && dist(q.x, q.y, S.x, S.y) < R.r * (q.type === 'osa' ? 2 : 1.5))); if (!e) return; S.aim = [e.x, e.y]; S.aimT = G.t + .4; if ((S.rcd = (S.rcd ?? 1) - dt) > 0) return;
  const t = S.tur.filter(q => q.k === R.k && q.err < .12)[0]; if (!t) { S.rcd = .15; return; } S.rcd = R.cd;
  const a = S.ang + t.rel, [px, py] = shipAt(S, t.lx, t.ly), K = GUNK[t.k], mx = px + Math.cos(a) * (K.front + K.L) * 2, my = py + Math.sin(a) * (K.front + K.L) * 2; t.recoil = t.flash = 1; AU.howitzer(mx, false); FX.light(mx, my, 30, .07, 'hot', .7); FX.tracer(mx, my, e.x + rand(-6, 6), e.y + rand(-6, 6), trN());
  LASTBY = { strike: { k: 'navy', noBonus: true, ship: S } }; hurt(e, e.sub ? SUB.guns : R.dmg, 'AP', 'gun'); LASTBY = null; FX.explode(e.x + rand(-10, 10), e.y + rand(-8, 8), .55, { metal: true, noCrater: true });
}
/* called for each Moskit in the air: true when a Phalanx has torn it apart */
function shipsStop(m) {
  for (const S of G.ships || []) {
    if (!shipUp(S)) continue; const d = dist(m.x, m.y, S.x, S.y), mine = m.tg === S; if (d > SHIPW.see) continue; m.cw = m.cw || {};
    if (m.cw[S.id] === undefined && m.t > .5) { m.cw[S.id] = Math.random() < (mine ? SHIPW.ciws[S.k] : SHIPW.pass) + (m.K ? m.K.ciws : 0); if (!S.ciws) { const M = CIWS_AT[S.k]; let i = 0, b = 1e9; M.forEach((q, j) => { const [x, y] = shipSpot(S, ...q), r = dist(x, y, m.x, m.y); if (r < b) { b = r; i = j; } }); S.ciws = { m, i, t: 1.4 }; } }
    if (m.cw[S.id] && (mine ? d < SHIPW.stop + NAVY[S.k].len * .3 : d < SHIPW.see * .75)) { FX.explode(m.x, m.y - m.z, 1.3, { air: true, metal: true, noCrater: true }); AU.explode && AU.explode(m.x, .8); shipSay(S, SHIPSAY.got, { key: 'got' + S.id, gap: 5, pri: 2 }); return true; }
  }
  return false;
}
/* a Moskit has reached her */
function shipStruck(m) {
  const S = m.tg, c = Math.cos(-S.ang), s = Math.sin(-S.ang), dx = m.x - S.x, dy = m.y - S.y, u = (dx * c - dy * s) / 2, v = (dx * s + dy * c) / 2, H = HULLS[S.k];
  hurtShip(S, m.K ? m.K.ship : SHIPW.moskit, clamp(m.hu ?? u, H[0] + 8, H[1] - 16), clamp(v, -H[2] * .55, H[2] * .55));
}
/* an Aist's two twin 30 mm mounts, at any ship it passes close to */
function aistGuns(e, dt) {
  const A = e.aist, R = SHIPW.aist; if (A.st === 'unload') return; A.gc = (A.gc ?? 1) - dt;
  if (!(A.gb > 0)) { if (A.gc > 0) return; const S = (G.ships || []).filter(q => shipUp(q) && dist(q.x, q.y, e.x, e.y) < R.r + NAVY[q.k].len * .3)[0]; if (!S) { A.gc = .4; return; } A.gt = S; A.gb = rand(...R.burst); A.gs = 0; }
  A.gb -= dt; if (A.gb <= 0 || !shipUp(A.gt)) { A.gb = 0; A.gc = rand(...R.rest); return; } if ((A.gs -= dt) > 0) return; A.gs += R.gap;
  const S = A.gt, H = HULLS[S.k], u = clamp(((e.x - S.x) * Math.cos(S.ang) + (e.y - S.y) * Math.sin(S.ang)) / 2, H[0] + 6, H[1] - 14), [tx, ty] = shipSpot(S, u + rand(-7, 7), rand(-4, 4)), gx = e.x + Math.cos(e.ang) * 13, gy = e.y + Math.sin(e.ang) * 13;
  FX.tracer(gx, gy, tx, ty, trSB()); FX.hit(tx, ty, 3, false); hurtShip(S, R.dmg); AU.gunRun(e.id, gx, 'ak230', { hold: .22, gain: .8 });
}

// ------------------------------------ on the map ------------------------------------
/* a place on her as drawn: her picture is turned in steps, so anything painted on it must be too */
function onShip(S, u, v) { const [x, y] = bent(S.k, u, v), q = Math.round(S.ang / TAU * 64) / 64 * TAU, ca = Math.cos(q), sa = Math.sin(q); return [S.x / 2 + ca * x - sa * y, S.y / 2 + sa * x + ca * y]; }
/* where she was struck: scorched plating round a torn hole, frames bent up at its edge, fire inside it while she burns */
function drawShipHurt(c, S) {
  if (!S.burns || !S.burns.length) return; const fine = c === HD.c, on = S.hp < S.max * SHIPW.burn || S.st === 'sink', w0 = S.st === 'sink' ? sinkLine(S) : -1e9;
  for (const b of S.burns) {
    if (b.u < w0) continue; const [x, y] = onShip(S, b.u, b.v), r = b.r;
    if (!fine) { c.fillStyle = 'rgba(24,20,18,.6)'; fleck(c, x, y, r * 1.6, r * 1.1); c.fillStyle = '#0c0a09'; fleck(c, x, y, r * .8, r * .6); }
    else {
      for (let i = 0; i < 90; i++) { const a = hash2(i, b.sd, 301) * TAU, q = Math.sqrt(hash2(i, b.sd, 302)) * r * 1.25; c.fillStyle = `rgba(22,18,16,${(.55 * (1 - q / (r * 1.4))).toFixed(2)})`; const z = .35 + hash2(i, b.sd, 303) * .8; c.fillRect(hdSnap(x + Math.cos(a) * q - z / 2), hdSnap(y + Math.sin(a) * q * .75 - z / 2), z, z); }
      hdChip(c, x, y, r * 1.5, .3, 9, b.sd, '#3a322c', 1.2); hdChip(c, x, y, r * 1.2, .3, 9, b.sd, '#0b0908', 1.2);
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + hash2(i, b.sd, 304), q = r * (.5 + hash2(i, b.sd, 305) * .22); hdRod(c, x + Math.cos(a) * q, y + Math.sin(a) * q * .8, a, .8 + hash2(i, b.sd, 306) * 1.1, .28, i % 3 ? '#8b9298' : '#5c5046'); }
    }
    if (on) for (let i = 0; i < 4; i++) { const g = .7 + .3 * Math.sin(G.t * (4 + i) + b.sd + i * 2); flame(c, x + (hash2(i, b.sd, 307) - .5) * r * 1.5, y + (hash2(i, b.sd, 308) - .5) * r * .8 + .6, (3.4 + 3 * hash2(i, b.sd, 309)) * g, 1.6 + hash2(i, b.sd, 310) * 1.3, b.sd + i); }
  }
}
/* a ship going under: what is above water is drawn as it is, what is below shows pale through it, with foam where the two meet */
function drawShipSinking(c, S, draw) {
  const q = Math.round(S.ang / TAU * 64) / 64 * TAU, H = HULLS[S.k], l = bent(S.k, sinkLine(S), 0)[0], half = (a, b) => { c.beginPath(); const ca = Math.cos(q), sa = Math.sin(q), P = (u, v) => [S.x / 2 + ca * u - sa * v, S.y / 2 + sa * u + ca * v]; c.moveTo(...P(a, -70)); c.lineTo(...P(b, -70)); c.lineTo(...P(b, 70)); c.lineTo(...P(a, 70)); c.closePath(); c.clip(); };
  const k = S.sinkT / SHIPW.sink, fade = 1 - clamp((k - .55) / .42, 0, 1);
  c.save(); half(-150, l); c.globalAlpha = .34 * fade; draw(); c.restore();
  c.save(); half(l, 150); draw(); c.restore();
  const fine = c === HD.c, n = fine ? 120 : 26, a0 = clamp((1 - k) * 4, 0, 1); for (let i = 0; i < n; i++) { const h = hash2(i, S.id & 63, 311), g = hash2(i, Math.floor(G.t * 7 + i * .37), 312), v = (h - .5) * 2 * (H[2] + 2.5), [x, y] = onShip(S, sinkLine(S) + (g - .5) * (3 + 9 * hash2(i, 9, 315) ** 2), v); c.fillStyle = `rgba(236,244,246,${(a0 * (.35 + g * .5)).toFixed(2)})`; fleck(c, x, y, fine ? .5 + g : 1, fine ? .4 : 1); }
}
/* what she leaves: oil, then her people in rafts and boats, which drift in to the beach */
const oilPuff = (c, x, y, r, a) => { c.fillStyle = `rgba(18,20,26,${a.toFixed(3)})`; hdDisc2(c, x, y, r); };
const hdDisc2 = (c, x, y, r) => { c.beginPath(); c.ellipse(x, y, r, r * .55, 0, 0, TAU); c.fill(); };
function drawRafts(c) {
  const fine = c === HD.c;
  for (const S of G.ships || []) if (S.st === 'sink') { const k = clamp(S.sinkT / SHIPW.sink, 0, 1); for (let i = 0; i < 5; i++) { const [x, y] = onShip(S, -30 + i * 14, (hash2(i, 3, 313) - .5) * 14); oilPuff(c, x, y, 4 + k * 22 * (.6 + hash2(i, 4, 314) * .6), .13 * Math.min(1, k * 3)); } }
  for (const r of G.rafts || []) {
    if (r.t <= 0) continue; const x = r.x / 2, y = r.y / 2 + Math.sin(G.t * 1.7 + r.a * 3) * .4, al = clamp((SHIPW.raft - r.t) / 5, 0, 1) * clamp(r.t * 2, 0, 1); c.save(); c.globalAlpha = al;
    if (!fine) { c.fillStyle = r.boat ? '#e8e4da' : '#e07a28'; fleck(c, x, y, r.boat ? 5 : 3, 2); c.fillStyle = '#3c2a1c'; fleck(c, x, y, 1, 1); c.restore(); continue; }
    c.fillStyle = 'rgba(8,20,24,.3)'; hdDisc2(c, x + .6, y + .7, r.boat ? 3.4 : 2.3);
    if (r.boat) { hdRod(c, x, y, r.a, 6.2, 2.3, '#6e6a62'); hdRod(c, x, y - .15, r.a, 5.8, 1.9, '#ece8dc'); hdRod(c, x, y - .1, r.a, 4.6, 1.2, '#7a5a3a'); for (let i = -2; i < 3; i++) { const X = x + Math.cos(r.a) * i * .95, Y = y + Math.sin(r.a) * i * .95 - .3; seaDisc(c, X, Y + .1, .5, '#e8862c'); seaDisc(c, X, Y - .25, .32, i & 1 ? '#c89a78' : '#3a4450'); } }
    else {
      seaDisc(c, x, y, 2.3, '#1c2024'); seaDisc(c, x, y - .15, 2.05, '#454b51'); seaDisc(c, x, y - .3, 1.7, '#c4621c'); seaDisc(c, x - .15, y - .5, 1.45, '#e07a28'); seaDisc(c, x - .4, y - .8, .85, '#f6a452');
      for (let i = 0; i < 6; i++) { const a = r.a + i / 6 * TAU; hdRod(c, x + Math.cos(a) * .85, y - .4 + Math.sin(a) * .8, a, 1.5, .14, '#a8500f'); }
      const X = x + Math.cos(r.a) * 1.35, Y = y - .3 + Math.sin(r.a) * 1.2; seaDisc(c, X, Y, .55, '#2a1c12'); seaDisc(c, X, Y, .28, '#d0a07c');   // someone looking out
    }
    c.restore();
  }
}
/* the ring round a ship the Lun is after, and her strength once she has been hurt */
function shipBars(c) { for (const S of G.ships || []) if (S.max && S.hp < S.max && S.st !== 'sink') hpBar(c, S.x / 2, S.y / 2 - Math.abs(Math.sin(S.ang)) * NAVY[S.k].len / 4 - 17, 34, S.hp / S.max); }
const shipState = S => { const f = shipStrong(S); return S.st === 'sink' ? 'Sinking' : f >= 1 ? 'Undamaged' : `Strength ${Math.ceil(f * 100)}%${f < SHIPW.limp ? ', crippled' : f < SHIPW.burn ? ', on fire' : ''}`; };
