// ---------------------------------------------------------------------------
// PILOTS EJECT AND ARE RESCUED (James, 22 Dec), for both sides. The crew of a fast jet that is shot down eject and come
// down by parachute; Bears, Cubs, the Sentry, the Spectre and helicopters have no ejection seats. On the ground:
//   NATO    joins a specialist nearby (a Green Beret and his partisans first), or a Jolly Green flies in for him
//   Soviet  joins a Spetsnaz team nearby, or an Mi-8 comes for him once Hips are in the campaign (it can be shot down
//           like any other), or the nearest motor riflemen take him in
// With none of those he walks home. A rescue is worth no supply and a loss costs nothing: it changes no balance numbers.
// NATO jets are lost this way too: one hit by a SAM finishes its run at half damage as before, then may not make it home.
// ---------------------------------------------------------------------------
const PILOT = {
  jets: { a10: 1, f111: 2, f104: 1, su25: 1, su22: 1, mig23: 1, mig25: 1 },   // seats: the F-111's two leave together in its capsule
  lost: .5,          // chance that a NATO jet with one SAM hit goes down after its run; two hits always bring it down
  top: 130, fall: 24, link: 420, inf: 260, giveUp: 45, walk: 34, tries: 2, hipFrom: 15,   // hipFrom: LV index, mission 16, where the Hip enters the campaign
  call: 'JOLLY 2-1', col: '#a8e0c0', sov: '#ff8a6a', hipCall: false,
  say: {
    mayday: ['Mayday, mayday! She is not going to make it home. Ejecting!', 'I have lost the controls. Punching out!', 'Engine fire, she is going in. Ejecting, ejecting!'],
    jolly: ['Jolly Two-One, we have a beacon. Inbound for your pilot.', 'Jolly Two-One, we see the parachute. Coming to get him.'],
    jollyOut: ['Pilot aboard. Jolly Two-One, heading home.', 'We have him, he is walking and talking. Heading west.'],
    link: ['We have found your pilot. He is staying with us.', 'Friendly pilot, he is safe with us. We will bring him out.'],
    linkS: ['Intercept: a downed Soviet pilot has met up with Spetsnaz.', 'Intercept: Spetsnaz report they have their pilot.'],
    linkI: ['Intercept: motor riflemen have picked up a downed pilot.', 'Intercept: their infantry have found the pilot.'],
    hip: ['Intercept: a Hip is on its way to pick up a downed pilot. Air defence, watch for it.', 'Soviet rescue helicopter inbound for their pilot!'],
    hipOut: ['The Hip has their pilot and is running for the border.', 'Their pilot is aboard the Hip.'],
  },
};
HINT_TXT.pilot = ['Pilots down', 'Pilots of jets that are shot down eject. Yours are met by a specialist nearby or flown out by a rescue helicopter. Soviet pilots look for Spetsnaz or their own infantry, and later in the campaign a Hip comes for them: Air Defence can shoot it down.'];
const pilotSide = a => a.enemy || SOVJET[a.k] ? 'sov' : 'nato';
function pilotEject(a) {
  let n = PILOT.jets[a.k]; if (!n || a.ejected) return; a.ejected = true; if (a.spr === 'tornado') n = 2;
  const side = pilotSide(a), s = pilotLZ(a.x + Math.cos(a.ang) * 50, a.y + Math.sin(a.ang) * 50);
  (G.pilots = G.pilots || []).push({ side, crew: n, capsule: a.k === 'f111' && a.spr !== 'tornado', x: a.x, y: a.y, x0: a.x, y0: a.y, lx: s[0], ly: s[1], z: 40, t: 0, st: 'seat', ang: a.ang, walk: 0, sway: erand(0, TAU), tries: 0, wait: 0 });
  G.pilotsOut = (G.pilotsOut || 0) + n; HINTS.add('pilot', 3); if (AU.eject) AU.eject(a.x, a.y);
  if (side === 'nato') { const c = samCall(a); if (c) RADIO.say(c, epick(PILOT.say.mayday), { pri: 2, key: 'mayday' }); }
}
// somewhere open to come down near (x, y): on the map, dry, clear of buildings and positions
function pilotLZ(x, y) {
  let best = [clamp(x, 40, WW - 40), clamp(y, 50, WH - 40)], bs = 1e9;
  for (let i = 0; i < 24; i++) {
    const an = erand(0, TAU), r = 20 + i * 7, px = clamp(x + Math.cos(an) * r, 40, WW - 40), py = clamp(y + Math.sin(an) * r, 50, WH - 40);
    if (wetD(px, py) < 20 || blockedAt(px, py)) continue;
    const s = r + ((TERRAIN.bld || []).some(b => dist(b.x, b.y, px, py) < 70) ? 200 : 0) + (G.towers.some(t => dist(t.x, t.y, px, py) < 60) ? 300 : 0) + (dist(nearestRoad(px, py).x, nearestRoad(px, py).y, px, py) < 40 ? 150 : 0);
    if (s < bs) { bs = s; best = [px, py]; }
  }
  return best;
}
// a NATO jet that has been hit by a SAM and has finished its run: does it go down? True while it is a falling wreck
function pilotLoss(a) {
  if (a.lost) return true;
  if (!a.samHit || !PILOT.jets[a.k] || a.enemy || a.x === undefined) return false;
  if (a.samHit !== a.judged) { a.judged = a.samHit; a.fated = a.samHit > 1 || fxRand() < PILOT.lost; }
  if (!a.fated) return false;
  const over = a.k === 'a10' ? a.p > a.len + 60 : a.k === 'f111' ? a.dropped >= a.n && a.p > 120 : a.next >= a.bombs;
  if (!over || a.x < 60 || a.y < 60 || a.x > WW - 60 || a.y > WH - 60) return false;
  a.lost = true; a.spd = Math.min(a.spd, 420);
  FX.explode(a.x, a.y, 1, { air: true, z: 0, metal: true, noCrater: true }); planeBreakUp(a); pilotEject(a); G.jetsLost = (G.jetsLost || 0) + 1;
  floater(a.x, a.y - 30, 'AIRCRAFT LOST', '#ff6a4a', 2, 20);
  return true;
}
function pilotSaved(p, how) {
  p.st = 'gone'; const k = p.side === 'nato' ? 'pilotsHome' : 'sovPilotsHome'; G[k] = (G[k] || 0) + p.crew; p.how = how;
  if (p.x > 0 && p.x < WW) floater(p.x, p.y - 20, p.side === 'nato' ? (p.crew > 1 ? 'CREW RESCUED' : 'PILOT RESCUED') : 'SOVIET PILOT RESCUED', p.side === 'nato' ? '#a8f0c0' : '#ff9a7a', 2.2, 18);
}
const pilotSay = (who, L, col, k) => RADIO.say(who, epick(PILOT.say[L]), { col, pri: 2, key: 'pilot' + k });
// friends on the ground he can reach: special forces first, then (Soviets only) ordinary infantry
function pilotFriend(p, inf) {
  let best = null, bd = inf ? PILOT.inf : PILOT.link;
  const L = p.side === 'nato' ? (inf ? [] : (G.ops || []).filter(o => o.alive && !o.para && o.st !== 'out' && !opGone(o))) : G.enemies.filter(e => e.alive && !e.para && !(e.z > 0) && e.type === (inf ? 'inf' : 'spz'));
  for (const o of L) { const d = dist(o.x, o.y, p.x, p.y) * (o.kind && o.kind !== 'gb' ? 1.5 : 1); if (d < bd) { bd = d; best = o; } }
  return best;
}
const pilotHips = () => G.endless || LV >= PILOT.hipFrom;
function pilotHelo(p) {
  if (p.tries >= PILOT.tries || !wx().para) return false;
  if (p.side === 'nato') {
    if (zsuCover(p.x, p.y) > 0) return false;   // not under a Shilka or a SAM: wait for it to move on
    const y = clamp(p.y + erand(-160, 160), 40, WH - 40);
    p.helo = { k: 'ch53', spr: 'hh53', id: 'jolly', csar: p, call: PILOT.call, x: -90, y, hx: p.x, hy: p.y - 16, ang: Math.atan2(p.y - 16 - y, p.x + 90), st: 'in', z: 40, rot: 0, hov: 0 };
    G.air.push(p.helo); pilotSay(PILOT.call, 'jolly', PILOT.col, 'heli');
  } else {
    if (!pilotHips()) return false;
    PILOT.hipCall = true; const e = spawnEnemy('hip', nearestRoad(p.x, p.y).path, 0); PILOT.hipCall = false;
    e.x = WW + 60; e.y = clamp(p.y + erand(-120, 120), 40, WH - 40); e.ang = e.tang = Math.PI; e.zt = 34; e.hip = { st: 'csar', p, leg: 'in', hov: 0, t: 0 }; p.helo = e;
    pilotSay('KEYHOLE', 'hip', '#90ffb0', 'hip');
  }
  p.tries++; p.st = 'wait'; return true;
}
function updPilots(dt) {
  if (!G.pilots || !G.pilots.length) return;
  for (const p of G.pilots) {
    p.t += dt; p.sway += dt * 2.2;
    if (p.st === 'seat') {   // the seat's rocket, then the canopy
      p.z += 150 * dt; FX.blob(p.x, p.y - p.z, RAMP.smokeW, 1, 2, .5, { a: .7 }); if (p.z >= PILOT.top) { p.z = PILOT.top; p.st = 'chute'; if (AU.chute) AU.chute(p.x, p.y); }
    } else if (p.st === 'chute') {
      p.z = Math.max(0, p.z - PILOT.fall * dt); const f = 1 - p.z / PILOT.top; p.x = lerp(p.x0, p.lx, f); p.y = lerp(p.y0, p.ly, f);
      if (p.z <= 0) { p.st = 'down'; p.next = p.t + 2; FX.puffDust(p.x, p.y, 3, .6); }
    } else if (p.st === 'down') {
      p.wait += dt; if (p.t < p.next) continue; p.next = p.t + 2;
      const o = pilotFriend(p); if (o) { p.st = 'join'; p.o = o; p.jt = 0; continue; }
      if (pilotHelo(p)) continue;
      const m = p.side === 'sov' && pilotFriend(p, true); if (m) { p.st = 'join'; p.o = m; p.jt = 0; continue; }
      if (p.wait > PILOT.giveUp) p.st = 'walk';
    } else if (p.st === 'join') {   // walks to them, then stays with them until they have passed him on
      const o = p.o; p.jt += dt;
      if (!o.alive || (p.side === 'nato' && opGone(o)) || (!p.met && p.jt > 40)) { if (o.left) { pilotSaved(p, 'link'); continue; } p.st = 'down'; p.o = null; p.met = false; p.next = p.t + 2; continue; }
      opMove(p, o.x - 9, o.y + 5, p.met ? 60 : 44, dt);
      if (!p.met && dist(p.x, p.y, o.x, o.y) < 16) { p.met = true; p.jt = 0; const s = p.side === 'nato'; pilotSay(s ? o.call : 'KEYHOLE', s ? 'link' : o.type === 'spz' ? 'linkS' : 'linkI', s ? OPS[o.kind].col : '#90ffb0', 'link'); floater(p.x, p.y - 20, 'LINKED UP', s ? '#a8f0c0' : '#ff9a7a', 2, 16); }
      else if (p.met && p.jt > 15) pilotSaved(p, 'link');
    } else if (p.st === 'wait') {
      const h = p.helo, live = p.side === 'nato' ? G.air.includes(h) : h.alive;
      if (!live) { p.helo = null; p.st = 'down'; p.wait = 0; p.next = p.t + 4; }
    } else if (p.st === 'walk') {
      const x = p.side === 'nato' ? -30 : WW + 30; opMove(p, x, p.y, PILOT.walk, dt); if (p.x < 0 || p.x > WW) pilotSaved(p, 'walk');
      else if ((p.wait += dt) > 200) pilotSaved(p, 'walk');   // cut off by water: he goes to ground and gets home later
    }
  }
  G.pilots = G.pilots.filter(p => p.st !== 'gone');
}
// at the pickup: he runs the last few steps; true once he is in
function pilotBoard(p, x, y, dt) { if (p.st !== 'wait') return true; if (opMove(p, x, y, 60, dt) || dist(p.x, p.y, x, y) < 6) { p.st = 'gone'; return true; } return false; }
function updJolly(a, dt) {
  const p = a.csar; a.rot += dt * 30;
  if (a.st === 'in') {
    const R = heliRoute(a, a.hx, a.hy), d = dist(a.x, a.y, a.hx, a.hy), sp = Math.min(260, 40 + Math.max(d, a.via ? 200 : 0) * 1.5);
    a.ang = turnTo(a.ang, Math.atan2(R[1] - a.y, R[0] - a.x), 3 * dt); a.x += Math.cos(a.ang) * sp * dt; a.y += Math.sin(a.ang) * sp * dt; a.fly = (a.fly || 0) + dt;
    if (d < 170 && !a.smoked) { a.smoked = true; for (let i = 0; i < 10; i++) FX.blob(p.x + erand(-5, 5), p.y + erand(-4, 4), RAMP.green, 2, erand(5, 8), erand(2.5, 4), { vz: erand(8, 16), vx: erand(4, 12), drag: .5, a: .8, fadeIn: true, delay: i * .08 }); }
    if (d < 9 || a.fly > 40) { a.st = 'hover'; a.hov = 2; }
  } else if (a.st === 'hover') {
    a.hov -= dt; a.z = Math.max(12, a.z - 22 * dt); a.x += (a.hx - a.x) * Math.min(1, 4 * dt); a.y += (a.hy - a.y) * Math.min(1, 4 * dt); if (fxRand() < dt * 22) FX.puffDust(a.x + erand(-26, 26), a.y + 16 + erand(-14, 14), 1, .8);
    if (a.hov <= 0 && (pilotBoard(p, a.hx, a.hy + 14, dt) || a.hov < -8)) { a.st = 'out'; if (p.st === 'wait' || p.st === 'gone') pilotSaved(p, 'helo'); pilotSay(a.call, 'jollyOut', PILOT.col, 'heliout'); }
  } else {
    a.z = Math.min(40, a.z + 20 * dt); a.ang = turnTo(a.ang, awayAng(a), 1.8 * dt); a.x += Math.cos(a.ang) * 240 * dt; a.y += Math.sin(a.ang) * 240 * dt;
    if (a.x < -120) return false;
  }
  return true;
}
// the Soviet rescue Hip: an ordinary enemy helicopter with its own errand (called from updHip)
function updHipCsar(e, dt) {
  const H = e.hip, p = H.p; H.t += dt; e.bob += dt * 2;
  if (H.leg === 'in') {
    const hx = p.x, hy = p.y - 14, d = dist(e.x, e.y, hx, hy), sp = Math.min(150, 14 + d * 1.2);
    const R = hindRoute(e, hx, hy); e.ang = turnTo(e.ang, Math.atan2(R[1] - e.y, R[0] - e.x), (d < 80 ? 7 : 2.6) * dt); e.x += Math.cos(e.ang) * sp * dt; e.y += Math.sin(e.ang) * sp * dt;
    if (d < 10 || H.t > 40) { H.leg = 'land'; H.hov = 2; }
  } else if (H.leg === 'land') {
    H.hov -= dt; e.zt = Math.max(6, e.zt - 24 * dt); if (fxRand() < dt * 25) FX.puffDust(e.x + erand(-26, 26), e.y + erand(-18, 18), 1, 1);
    if (H.hov <= 0 && (pilotBoard(p, e.x, e.y + 10, dt) || H.hov < -8)) { H.leg = 'out'; H.got = true; pilotSay('KEYHOLE', 'hipOut', '#90ffb0', 'hipout'); }
  } else {
    e.zt = Math.min(34, e.zt + 20 * dt); e.ang = turnTo(e.ang, awayAng(e, WW + 160, hindRoute, aaCover), 1.8 * dt); e.x += Math.cos(e.ang) * 170 * dt; e.y += Math.sin(e.ang) * 170 * dt;
    if (e.x > WW + 60) { e.alive = false; e.left = true; if (H.got) { pilotSaved(p, 'helo'); } }
  }
  e.tang = e.ang; e.z = e.zt + Math.sin(e.bob) * (e.zt < 20 ? 1 : 3);
  return true;
}
// drawing: on the ground with the soldiers, under his canopy with the aircraft, and a small rescue beacon blinking over him
const pilotSet = p => p.side === 'nato' ? SPR.pilotN : SPR.pilotS;
/* where the F-111's cockpit came down: it lies there while its crew wait beside it */
const CAPSULES = new WeakMap();
function pilotItems(items, c) {
  for (const p of G.pilots || []) if (p.z <= 0) items.push({ y: p.y, f: () => {
    if (p.capsule) { const L = CAPSULES.get(p) || CAPSULES.set(p, [p.x, p.y]).get(p); drawRotSh(c, SPR.capsule, L[0] / 2 + 7, L[1] / 2 - 5, -.5); drawRot(c, SPR.capsule, L[0] / 2 + 6, L[1] / 2 - 6, -.5); }
    const set = pilotSet(p), n = manFrame(animUnit(p, p.x, p.y, set), { kneel: true }), x = p.x / 2, y = p.y / 2; for (let i = 0; i < p.crew; i++) { drawRotSh(c, set, x + i * 5 + 1, y + 1, p.ang, n); drawRot(c, set, x + i * 5, y, p.ang, n); }
    if (p.t % 1 < .5) { c.fillStyle = p.side === 'nato' ? '#ffa030' : '#ff5a40'; c.fillRect(Math.round(x) - 1, Math.round(y) - 9, 2, 2); }
  } });
}
function drawPilotChutes(c) {
  for (const p of G.pilots || []) if (p.z > 0) {
    const f = p.z / 120, px = p.x / 2, py = (p.y - p.z) / 2;
    c.fillStyle = `rgba(0,0,0,${(.35 - f * .2).toFixed(2)})`; fleck(c, px + 4 * f - 2, p.y / 2 + 6 * f, 5, 2);
    if (p.capsule) {   // the F-111's whole cockpit comes down under one big canopy
      if (p.st === 'chute') c.drawImage(SPR.canopy, Math.round(px - 11 + Math.sin(p.sway) * 1.5), Math.round(py - 23), 23, 23 * SPR.canopy.height / SPR.canopy.width | 0);
      const sw = Math.sin(p.sway); for (const [q, w] of [[-3, -8], [3, 8], [-1, -3], [1, 3]]) cord(c, px + q, py - 1, px + w + sw * 1.5, py - 10, 'rgba(40,40,34,.6)'); drawRot(c, SPR.capsule, px, py, -.5 + sw * .12); animChute(p, false);
    } else for (let i = 0; i < p.crew; i++) {
      const x = px + i * 14, y = py - i * 8;
      if (p.st === 'chute') c.drawImage(p.side === 'nato' ? SPR.canopy : SPR.canopyS, Math.round(x - 7.5 + Math.sin(p.sway + i) * 1.5), Math.round(y - 15));
      drawRot(c, pilotSet(p), x, y, -Math.PI / 2); if (!i && p.st === 'chute') animChute(p, p.side !== 'nato');
    }
  }
}
AIR_ID.jolly = ['HH-53C "Super Jolly Green Giant"', '67th Aerospace Rescue and Recovery Squadron, RAF Woodbridge'];
Object.assign(WINGCUT, { a10: { x0: 18, x1: 30, hw: 4 }, f111: { x0: 14, x1: 30, hw: 4 }, f104: { x0: 11, x1: 24, hw: 3 } });
