// ---------------------------------------------------------------------------
// M198 155mm TOWED HOWITZER: now and then a V Corps Artillery gun is flown in
// under a CH-47D, set down behind the line and left to fire with what it was
// given. When it runs low it calls for more: a Huey brings a top-up, a
// Chinook a full load. It never moves; if the position is hit hard enough the
// gun is lost.
// ---------------------------------------------------------------------------
const HOW = {
  from: 15,               // first mission (index) it can be sent to: mission 16
  chance: .35,            // chance a mission gets one
  shells: 30,             // rounds it arrives with
  huey: 8, chinook: 24,   // rounds a Huey or a Chinook brings
  low: 12,                // calls for resupply at this many rounds
  range: 680, reload: 6.5, dmg: 100, splash: 40,   // toned down: in testing it was taking 17% of all kills for free
  hp: 260,
  call: 'KING 6', col: '#e8c890',
};
AIR_ID.howlift = ['CH-47D Chinook', 'Sling-loading an M198 howitzer for V Corps Artillery'];
AIR_ID.ammolift = ['CH-47D Chinook', 'Bringing two dozen rounds of 155mm to the M198'];
AIR_ID.ammohuey = ['UH-1H Iroquois', 'Bringing eight rounds of 155mm to the M198'];
HINT_TXT.m198 = ['M198 howitzer', 'A 155mm gun from V Corps Artillery has been flown in behind the line. It picks its own targets at long range, preferring bunched-up enemy, but only has the shells it was given. When it runs low it calls for more: a Huey brings eight rounds, a Chinook two dozen. Click it to see its ammunition.'];

// M198 in plan: a long tube with its muzzle brake, the cradle and recuperator, two road wheels, split trails spread behind
function m198Sprite() {
  // the whole gun, as it hangs under a Chinook or lies wrecked: split trails closed up behind, tube forward
  const pm = new PM(40, 20), cy = 10, od = hexc('#4a5230'), odL = hexc('#6a7448'), odD = hexc('#363c22'), dk = hexc('#22261a');
  for (const sd of [-1, 1]) { pm.line(14, cy + sd * 2, 2, cy + sd * 7, od); pm.line(14, cy + sd * 1, 3, cy + sd * 6, odL); pm.line(13, cy + sd * 3, 2, cy + sd * 8, odD); pm.rect(0, cy + sd * 7 - 1, 3, 3, dk); }
  for (const sd of [-1, 1]) { const y = cy + sd * 6 - 1; pm.rect(12, y, 6, 3, hexc('#1a1a14')); pm.rect(13, y + 1, 4, 1, hexc('#3a3a30')); pm.set(15, y + 1, hexc('#6a6a5a')); }
  pm.rect(11, cy - 3, 9, 7, od); pm.rect(11, cy - 3, 9, 1, odL); pm.rect(12, cy - 2, 2, 5, odD); pm.set(17, cy - 2, hexc('#9aa070'));
  pm.rect(19, cy - 1, 16, 2, hexc('#3c4028')); pm.line(19, cy - 1, 34, cy - 1, hexc('#5c6240')); pm.rect(20, cy - 2, 6, 1, odD); pm.rect(20, cy + 1, 6, 1, odD);
  pm.rect(35, cy - 2, 4, 4, dk); pm.set(36, cy - 2, hexc('#4a4a3a')); pm.set(36, cy + 1, hexc('#4a4a3a')); pm.set(38, cy, hexc('#0a0a08'));
  return finish(pm, .2, .3);
}
// the gun in action, in two parts: the carriage dug in on its firing base, and the top carriage that traverses on it.
// The tube itself is drawn live so it can elevate, recoil and flash.
function m198CarSprite() {
  const pm = new PM(34, 26), cx = 17, cy = 13, od = hexc('#4a5230'), odL = hexc('#6a7448'), odD = hexc('#363c22'), dk = hexc('#22261a'), earth = hexc('#5a4a30');
  pm.ell(cx, cy, 6.5, 6.5, hexc('#2e2a20')); pm.ring(cx, cy, 5, 6.5, hexc('#3c3a2c'));                    // the firing base, lowered to the ground
  for (const sd of [-1, 1]) {                                                                              // trails spread wide, spades dug in
    pm.line(cx - 2, cy + sd * 2, 3, cy + sd * 10, od); pm.line(cx - 2, cy + sd * 1, 4, cy + sd * 9, odL); pm.line(cx - 3, cy + sd * 3, 3, cy + sd * 11, odD);
    pm.rect(1, cy + sd * 10 - 1, 3, 3, dk); pm.rect(0, cy + sd * 10 - 2, 2, 5, earth); pm.set(5, cy + sd * 9 - (sd < 0 ? 0 : 0), hexc('#8a8a70'));
    pm.line(7, cy + sd * 7, 9, cy + sd * 8, odD);                                                           // trail handles
  }
  for (const sd of [-1, 1]) { const y = cy + sd * 7 - 1; pm.rect(cx - 3, y, 7, 3, hexc('#1a1a14')); pm.rect(cx - 2, y + 1, 5, 1, hexc('#34342a')); pm.set(cx, y + 1, hexc('#707060')); }   // wheels raised clear
  pm.rect(cx - 1, cy - 6, 2, 12, odD);                                                                     // axle
  return finish(pm, .2, .3);
}
function m198TopSprite() {
  const pm = new PM(20, 12), cx = 10, cy = 6, od = hexc('#4e5634'), odL = hexc('#727c4e'), odD = hexc('#363c22'), dk = hexc('#22261a');
  pm.rect(cx - 5, cy - 3, 10, 7, od); pm.rect(cx - 5, cy - 3, 10, 1, odL);                                // top carriage and cradle
  pm.rect(cx - 8, cy - 2, 4, 5, odD); pm.rect(cx - 9, cy - 1, 2, 3, dk); pm.set(cx - 8, cy, hexc('#8a8a70'));   // breech ring and block
  for (const sd of [-1, 1]) { pm.line(cx - 4, cy + sd * 4, cx + 3, cy + sd * 2, odL); pm.set(cx - 4, cy + sd * 4, dk); }   // equilibrators
  pm.rect(cx + 1, cy - 2, 8, 1, odD); pm.rect(cx + 1, cy + 2, 8, 1, odD);                                  // recuperator cylinders
  pm.rect(cx - 3, cy - 5, 3, 2, hexc('#2e3420')); pm.set(cx - 2, cy - 5, hexc('#a8c0c8'));                 // sight
  return finish(pm, .25, .3);
}
const M198T = { trav: .9, slew: .3, arc: .5, L: 22, aimTol: .05 };
// crew in the carriage's frame (x forward along the trails' line); the gunner and his assistant ride the top carriage
const M198CREW = [{ r: 'chief', x: -20, y: -4 }, { r: 'gunner', x: -1, y: -9, top: 1 }, { r: 'asst', x: -1, y: 9, top: 1 }, { r: 'load', x: 0, y: 0 }, { r: 'load', x: 0, y: 0, lag: .18 }];
const M198AMMO = [-3, 17];

function howPlan() {
  if (G.howPlan === undefined) G.howPlan = !G.tut && (LV >= HOW.from || G.endless) && Math.random() < HOW.chance ? { wave: randi(2, Math.max(2, WAVES.length - 2)) } : null;
  return G.howPlan;
}
// a spot behind the line: well back along a road, clear of the road itself and of every position
function howSpot() {
  let best = null, bs = -1;
  for (let i = 0; i < 60; i++) {
    const P = PATHS[randi(0, PATHS.length - 1)], q = pathAt(P, P.len * rand(.62, .86)), side = Math.random() < .5 ? -1 : 1, off = rand(80, 130);
    const x = clamp(q.x + q.nx * side * off, 70, WW - 70), y = clamp(q.y + q.ny * side * off, 70, WH - 70);
    let road = 1e9; for (const R of PATHS) for (let d = 0; d < R.len; d += 40) { const p = pathAt(R, d); road = Math.min(road, dist(x, y, p.x, p.y)); }
    let slot = 1e9; for (const [sx, sy] of SLOTS) slot = Math.min(slot, dist(x, y, sx, sy));
    // a gun crew wants a clearing: trees across the trails and barrel look wrong and would be wrong
    const trees = TF.near ? TF.near(x, y, 38).filter(t => !t.burnt).length : 0;
    const sc = Math.min(road, 140) + Math.min(slot, 120) - trees * 70;
    if (road > 55 && slot > 60 && sc > bs) { bs = sc; best = { x, y, face: Math.atan2(pathAt(P, P.len * .25).y - y, pathAt(P, P.len * .25).x - x) }; }
  }
  return best;
}
function rearEntry(tx, ty) {
  const P = PATHS[0], e = pathAt(P, P.len), s = pathAt(P, Math.max(0, P.len - 80)), a = Math.atan2(e.y - s.y, e.x - s.x);
  return [clamp(e.x + Math.cos(a) * 260, -260, WW + 260), clamp(e.y + Math.sin(a) * 260, -260, WH + 260)];
}
function updHowitzer(dt) {
  if (!G || G.tut) return;
  const P = howPlan(), active = G.spawning || G.enemies.length > 0;
  if (P && !P.sent && G.wave >= P.wave && active) {   // a gun already on the ground is looked after below whether or not one was planned
    const s = howSpot(); if (!s) { P.sent = true; return; }
    P.sent = true; const [x0, y0] = rearEntry(s.x, s.y);
    G.air.push({ k: 'chinook', howLift: 'gun', id: 'howlift', x: x0, y: y0, z: 60, ang: Math.atan2(s.y - y0, s.x - x0), tx: s.x, ty: s.y, face: s.face, st: 'in', t: 0, sx: x0, sy: y0, cargo: 'how' });
    RADIO.say(HOW.call, 'King Six, V Corps Artillery. We are bringing a one-five-five in under a Chinook. Somewhere quiet behind you, please.', { col: HOW.col, pri: 1 });
  }
  const H = G.how; if (!H || H.st === 'dead') return;
  if (H.st === 'setup') { H.t -= dt; if (H.t <= 0) { H.st = 'ready'; H.cd = 1.5; RADIO.say(HOW.call, `Gun is laid and ready. ${plu(H.shells, 'round')} on hand. Fire mission, any target in range.`, { col: HOW.col, pri: 1 }); HINTS.add('m198', 2); } return; }
  H.recoil = Math.max(0, (H.recoil || 0) - dt * 1.6); H.flash = Math.max(0, (H.flash || 0) - dt * 7); if (H.base === undefined) H.base = H.ang; if (H.elev === undefined) H.elev = .2;
  // call for ammunition: a Huey for a top-up, a Chinook when it is nearly dry (or now and then anyway)
  if (H.shells <= HOW.low && !H.resup) {
    const big = H.shells <= 4 || Math.random() < .35;
    H.resup = big ? 'chinook' : 'huey'; H.resupT = big ? rand(16, 24) : rand(7, 11);
    RADIO.say(HOW.call, H.shells ? `King Six, down to ${plu(H.shells, 'round')}. Request ${big ? 'a full load, send the Chinook' : 'a top-up by Huey'}.` : 'King Six is out of ammunition! We need a Chinook load, fast!', { col: HOW.col, pri: 2 });
  }
  if (H.resup && H.resupT !== null) { H.resupT -= dt; if (H.resupT <= 0) { H.resupT = null; const big = H.resup === 'chinook', [x0, y0] = rearEntry(H.x, H.y);
    G.air.push({ k: big ? 'chinook' : 'huey', howLift: 'ammo', id: big ? 'ammolift' : 'ammohuey', rounds: big ? HOW.chinook : HOW.huey, x: x0, y: y0, z: 50, ang: Math.atan2(H.y - y0, H.x - x0), tx: H.x - 30, ty: H.y + 26, st: 'in', t: 0, sx: x0, sy: y0, cargo: big ? 'ammo' : null, mission: 'ammo' });
    RADIO.say(big ? 'HOOK 2' : 'DUSTOFF 1-3', big ? 'Hook Two inbound to King Six with two dozen rounds under us.' : 'Huey inbound to the gun with eight rounds.', { col: '#b8d8a0', pri: 1 }); } }
  if (!H.shells) return;
  H.cd -= dt; if (!H.brk && H.cd < HOW.reload * .2 && H.cd > 0) { H.brk = true; AU.breech(H.x); }   // the loaders ram the round and the breech slams shut
  if (H.cd > 0) return;
  // pick the target with the most enemy around it: a 155 is wasted on a single rifleman
  if (!H.tg || !H.tg.alive || H.tg.vis === false || dist(H.x, H.y, H.tg.x, H.tg.y) > HOW.range) {
    H.tg = null; if ((H.pickT = (H.pickT || 0) - dt) > 0) return; H.pickT = .4;
    let bs = 0;
    for (const e of G.enemies) {
      if (!e.alive || e.air || e.vis === false || e.halo) continue; const d = dist(H.x, H.y, e.x, e.y); if (d > HOW.range || d < 90) continue;
      let n = 0; for (const o of G.enemies) if (o.alive && !o.air && dist(o.x, o.y, e.x, e.y) < 60) n += o.def.r > 6 ? 2 : 1;
      if (n > bs) { bs = n; H.tg = e; }
    }
    if (!H.tg) return;   // clusters first (the score above), a lone target if that is all there is
  }
  // lay the gun: the tube traverses on the top carriage, and when the target is outside its arc the crew heave the trails round
  const tg = H.tg, T = 1.4 + dist(H.x, H.y, tg.x, tg.y) / 420, [px, py] = predict(tg, T), want = Math.atan2(py - H.y, px - H.x);
  const off = angDiff(H.base, want); if (Math.abs(off) > M198T.arc) H.base = turnTo(H.base, want - Math.sign(off) * M198T.arc * .6, M198T.slew * dt);
  const lim = H.base + clamp(angDiff(H.base, want), -M198T.arc, M198T.arc); H.ang = turnTo(H.ang, lim, M198T.trav * dt);
  H.elev += (clamp(.2 + .75 * dist(H.x, H.y, px, py) / HOW.range, .2, .95) - H.elev) * Math.min(1, dt * 1.5);
  if (Math.abs(angDiff(H.ang, want)) > M198T.aimTol) return;
  const L = M198T.L * 2 * Math.cos(H.elev * .9), mx = H.x + Math.cos(H.ang) * L, my = H.y + Math.sin(H.ang) * L, d = dist(mx, my, px, py);
  G.proj.push({ k: 'shell', x0: mx, y0: my, x1: px, y1: py, t: 0, T, H: 90 + d * .4, dmg: HOW.dmg, splash: HOW.splash, p: 1.7, owner: { strike: { k: 'm198', noBonus: true } } });
  FX.muzzle(mx, my, H.ang, 3.4); FX.light(mx, my, 200, .4, 'hot', 1); FX.add({ k: 'rg', x: mx, y: my, r0: 6, r1: 90, life: .4, col: '#e8dcb0', layer: 0, a: .8 });
  for (let i = 0; i < 10; i++) FX.blob(mx + Math.cos(H.ang) * rand(0, 24), my + Math.sin(H.ang) * rand(0, 24), RAMP.gun, 3, rand(7, 11), rand(1.8, 3), { vx: Math.cos(H.ang) * rand(20, 60), vy: Math.sin(H.ang) * rand(20, 60), vz: 10, drag: 1.5, a: .75 });
  // the muzzle brake throws the blast out sideways, and the ground in front of the gun lifts in a cloud of dust
  for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { const a = H.ang + sd * rand(1.2, 1.9); FX.blob(mx, my, RAMP.gun, 2, rand(5, 8), rand(1.2, 2), { vx: Math.cos(a) * rand(40, 80), vy: Math.sin(a) * rand(40, 80), vz: 6, drag: 2, a: .6 }); }
  for (let i = 0; i < 4; i++) FX.blob(H.x + Math.cos(H.ang) * rand(20, 50) + rand(-10, 10), H.y + Math.sin(H.ang) * rand(20, 50) + rand(-10, 10), RAMP.dust, 1, rand(8, 12), rand(2, 3.5), { vx: rand(-10, 10), vy: rand(-10, 10), vz: 4, drag: 1, a: .35 });
  AU.howitzer(H.x, true); G.shake = Math.min(14, G.shake + 3.5);
  H.shells--; H.fired = (H.fired || 0) + 1; H.recoil = 1; H.flash = 1; H.cd = HOW.reload * rand(.9, 1.1); H.tg = null; H.pickT = 0; H.brk = false;
  if (typeof TTS !== 'undefined' && TTS.mode === 2 && H.fired % 3 === 1) TTS.speak('Fire!', { from: HOW.call, stress: 1 });   // with the whole radio net spoken, the section chief calls the shots
  if (!H.shells && !H.resup) H.cd = 0;
}
// the lifts: in from the rear, a hover over the spot, the load set down or handed over, then home
function updHowLift(a, dt) {
  a.t += dt; const d = dist(a.x, a.y, a.tx, a.ty), sp = a.k === 'chinook' ? 150 : 190;
  if (a.st === 'in') {
    a.ang = turnTo(a.ang, Math.atan2(a.ty - a.y, a.tx - a.x), 1.6 * dt); const v = Math.min(sp, 20 + d * 1.1); a.x += Math.cos(a.ang) * v * dt; a.y += Math.sin(a.ang) * v * dt;
    if (d < 10) { a.st = 'hover'; a.t = 0; }
  } else if (a.st === 'hover') {
    a.z = Math.max(a.howLift === 'gun' ? 16 : 8, a.z - dt * 24);
    if (Math.random() < dt * 40) FX.puffDust(a.x + rand(-40, 40), a.y + rand(-30, 30), 1, 1.2);
    if (a.t > 2.6 && !a.done) {
      a.done = true;
      if (a.howLift === 'gun') {
        G.how = { x: a.tx, y: a.ty + 14, ang: a.face, base: a.face, elev: .15, flash: 0, tg: null, st: 'setup', t: 7, shells: HOW.shells, hp: HOW.hp, max: HOW.hp, cd: 0, resup: null, resupT: null, crew: [0, 1, 2, 3, 4].map(i => ({ ox: rand(-22, 22), oy: rand(-14, 18), ph: rand(0, TAU) })) };
        a.cargo = null; FX.puffDust(a.tx, a.ty + 14, 8, 1.4);
        RADIO.say('HOOK 2', 'Gun is on the ground. Hook Two clear.', { col: '#b8d8a0', pri: 1 });
      } else if (G.how && G.how.st !== 'dead') {
        G.how.shells += a.rounds; G.how.resup = null; a.cargo = null;
        RADIO.say(HOW.call, `${a.rounds} rounds received. King Six back in business with ${G.how.shells} on hand.`, { col: HOW.col, pri: 1 });
      }
    }
    if (a.t > 3.6) { a.st = 'out'; a.t = 0; }
  } else {
    a.z = Math.min(60, a.z + dt * 20); a.ang = turnTo(a.ang, Math.atan2(a.sy - a.y, a.sx - a.x), 1.8 * dt); a.x += Math.cos(a.ang) * sp * dt; a.y += Math.sin(a.ang) * sp * dt;
    if (dist(a.x, a.y, a.sx, a.sy) < 30 || a.x < -300 || a.x > WW + 300 || a.y < -300 || a.y > WH + 300) return false;
  }
  return true;
}
// blast, shellfire and crashing aircraft (everything that goes through hurtFriendly) can wreck the gun
function howBlast(x, y, r, dmg) {
  const H = G && G.how; if (!H || H.st === 'dead') return; const d = dist(H.x, H.y, x, y); if (d > r + 16) return;
  H.hp -= dmg * .6 * (1 - .5 * Math.min(1, d / (r + 16)));
  if (H.hp <= 0) { H.st = 'dead'; FX.explode(H.x, H.y, 1.6, { metal: true }); FX.scorch(H.x, H.y, 14); if (H.shells) for (let i = 0; i < Math.min(4, H.shells); i++) setTimeoutG(.3 + i * .25, () => FX.explode(H.x + rand(-18, 18), H.y + rand(-14, 14), 1.1)); RADIO.say(HOW.call, 'King Six is hit! The gun is gone!', { col: '#ff8a6a', pri: 2 }); }
}
function drawHowitzer(c) {
  const H = G && G.how; if (!H) return;
  const px = H.x / 2, py = H.y / 2, B = H.base === undefined ? H.ang : H.base;
  if (H.st === 'dead') { drawRot(c, SPR.m198W, px, py, H.ang); return; }
  const cb = Math.cos(B), sb = Math.sin(B), ca = Math.cos(H.ang), sa = Math.sin(H.ang);
  const atB = (x, y) => [px + cb * x - sb * y, py + sb * x + cb * y];
  // ammunition stack behind the right trail: rounds and their charge canisters, getting smaller as it is used
  const [ax, ay] = atB(M198AMMO[0], M198AMMO[1]), n = Math.min(12, Math.ceil(H.shells / 3));
  c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(Math.round(ax) - 4, Math.round(ay) - 2, 10, 6);
  for (let i = 0; i < n; i++) { const x = Math.round(ax - 4 + (i % 4) * 2), y = Math.round(ay - 2 + Math.floor(i / 4) * 2); c.fillStyle = i % 3 === 2 ? '#5a6a3a' : '#8a7a46'; c.fillRect(x, y, 2, 1); c.fillStyle = '#b8a060'; c.fillRect(x + 1, y, 1, 1); }
  drawRotSh(c, SPR.m198C, px + 2, py + 2, B); drawRot(c, SPR.m198C, px, py, B);
  // the tube: elevates (so it looks shorter from above), recoils through the cradle, and flashes at the muzzle brake
  const sp = H.st === "setup" ? Math.max(0, H.t / 7) : 0, el = H.st === "setup" ? .05 + (1 - sp) * .15 : (H.elev || .2);
  const Lv = M198T.L * Math.cos(el * .9), r0 = 2 - (H.recoil > .7 ? (1 - (H.recoil - .7) / .3) * 5 : H.recoil / .7 * 5);
  c.save(); c.translate(px, py); c.rotate(H.ang);
  c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(r0 + 2, 2, Lv * (1 + el * .6), 3);                    // tube shadow, longer as the barrel climbs
  c.fillStyle = '#1a1c12'; c.fillRect(r0, -2, Lv, 4); c.fillStyle = '#4a5232'; c.fillRect(r0, -1.3, Lv, 2.6); c.fillStyle = '#7c865a'; c.fillRect(r0, -1.3, Lv, .9);
  c.fillStyle = '#2e3420'; c.fillRect(r0 + 2, -2.2, 6, 4.4); c.fillStyle = '#5a6440'; c.fillRect(r0 + 2, -2.2, 6, 1);                                            // the thicker chase near the cradle
  c.fillStyle = '#14160e'; c.fillRect(r0 + Lv - 1.5, -2.8, 4.5, 5.6); c.fillStyle = '#4e5236'; c.fillRect(r0 + Lv - .5, -2.3, 1, 4.6); c.fillRect(r0 + Lv + 1.5, -2.3, 1, 4.6); c.fillStyle = '#060604'; c.fillRect(r0 + Lv + 2.5, -.6, .9, 1.2);
  if (H.flash > 0) { const f = H.flash, mx = r0 + Lv + 3; c.fillStyle = `rgba(255,170,60,${(f * .75).toFixed(2)})`; c.beginPath(); c.arc(mx + 3 * f, 0, 5 * f + 2, 0, TAU); c.fill();
    c.fillStyle = `rgba(255,246,200,${f.toFixed(2)})`; c.beginPath(); c.arc(mx + 1, 0, 2.5 * f + 1, 0, TAU); c.fill(); for (const sd of [-1, 1]) { c.fillStyle = `rgba(255,200,110,${(f * .7).toFixed(2)})`; c.fillRect(mx - 1, sd > 0 ? 1.5 : -1.5 - 5 * f, 2, 5 * f); } }
  c.restore();
  drawRot(c, SPR.m198T, px, py, H.ang);
  // the crew: chief of section behind the trails, gunner and assistant on the sights, two loaders running rounds from the stack
  const pr = H.st === 'ready' && HOW.reload ? clamp(1 - H.cd / HOW.reload, 0, 1) : 0, duck = H.recoil > .55;
  M198CREW.forEach((m, i) => {
    let x, y, carry = false;
    if (m.r === 'load') {   // out to the stack, pick up a round, back to the breech with it
      const q = clamp(pr - (m.lag || 0), 0, 1), w = q < .35 ? q / .35 : q < .55 ? 1 : q < .85 ? 1 - (q - .55) / .3 : 0; carry = q >= .5 && q < .85;
      const bx = -13, by = i === 3 ? 4 : -4, sx = M198AMMO[0] - 2 + (i === 3 ? 0 : 4), sy = M198AMMO[1] - 4; x = bx + (sx - bx) * w; y = by + (sy - by) * w; }
    else { x = m.x; y = m.y; }
    if (H.st === 'setup') { x += Math.sin(G.t * 2 + i * 1.7) * 3; y += Math.cos(G.t * 1.6 + i) * 2; }
    const [wx, wy] = m.top ? [px + ca * x - sa * y, py + sa * x + ca * y] : atB(x, y), X = Math.round(wx), Y = Math.round(wy);
    // (body, helmet with a lit edge, a face when standing; crouched with hands over ears when the gun fires)
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(X, Y + 3, 5, 2);
    const hy = Y + (duck ? 1 : 0);
    if (!duck) { c.fillStyle = '#2a3420'; c.fillRect(X - 1, Y + 3, 5, 1); c.fillStyle = '#62764a'; c.fillRect(X - 1, Y + 1, 5, 2); }   // shoulders
    c.fillStyle = '#1c2414'; c.fillRect(X, hy - 1, 3, 1); c.fillStyle = '#2e3a1c'; c.fillRect(X, hy, 3, 3); c.fillStyle = '#4a5c2e'; c.fillRect(X, hy, 2, 2); c.fillStyle = '#8a9c5e'; c.fillRect(X, hy, 1, 1);   // helmet
    if (duck) { c.fillStyle = '#b08a64'; c.fillRect(X - 1, hy + 1, 1, 1); c.fillRect(X + 3, hy + 1, 1, 1); }                             // hands over ears
    if (carry) { c.fillStyle = '#1c1a10'; c.fillRect(X + 3, Y + 1, 5, 3); c.fillStyle = '#c8b070'; c.fillRect(X + 3, Y + 2, 4, 1); c.fillStyle = '#e8d8a0'; c.fillRect(X + 7, Y + 2, 1, 1); }
  });
}
// a sling load under a Chinook (the gun, or a pallet of shells)
function drawSlingLoad(c, a, hx, hy) {
  const cx = a.x / 2, cy = (a.y + 18) / 2;
  if (a.cargo === 'how') { drawRotSh(c, SPR.m198, cx + 6, cy + 8, a.ang); drawRot(c, SPR.m198, cx, cy, a.ang); }
  else { c.fillStyle = '#2a2418'; c.fillRect(Math.round(cx) - 6, Math.round(cy) - 4, 12, 9); c.fillStyle = '#7a6a3a'; c.fillRect(Math.round(cx) - 5, Math.round(cy) - 3, 10, 7); c.fillStyle = '#5a4c26'; for (let i = -4; i < 5; i += 3) c.fillRect(Math.round(cx) + i, Math.round(cy) - 3, 1, 7); }
  for (const sx of [-3, 3]) pline(c, hx, hy + 2, cx + sx, cy - 3, 'rgba(30,28,22,.9)');
}
function howCard(H) {
  return { title: 'M198 155mm Howitzer', sub: 'Attached from V Corps Artillery  ·  KING 6', lines: [H.st === 'setup' ? 'Setting up' : H.st === 'dead' ? 'Destroyed' : `${plu(H.shells, 'round')} on hand${H.resup ? `  ·  ${H.resup === 'chinook' ? 'Chinook' : 'Huey'} bringing more` : ''}`, `Condition ${Math.max(0, Math.ceil(H.hp))} / ${H.max}`, `Range ${HOW.range}  ·  fires on bunched-up enemy`, `${plu(H.fired || 0, 'round')} fired`], desc: 'A towed 155mm gun flown in under a Chinook. It picks its own targets and calls for more shells when it runs low: a Huey brings eight rounds, a Chinook two dozen. It is not ours to repair: damage stays, and if it is hit hard enough the gun is lost.' };
}
