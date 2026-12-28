// ---------------------------------------------------------------------------
// FULTON SKYHOOK: a specialist in trouble (badly hurt, or a Spetsnaz team
// closing in) calls for extraction. An MC-130E Combat Talon out of Rhein-Main
// comes in low; he sends a balloon up on a line, the aircraft snags it with
// the yoke on its nose and he is whisked away. Later he parachutes back in
// over his drop zone, patched up, and sets off on a fresh mission.
// While he waits for the aircraft he is still on the ground and still exposed.
// ---------------------------------------------------------------------------
AIR_ID.skyhook = ['MC-130E Combat Talon', '7th Special Operations Squadron, Rhein-Main: Fulton STARS pickup'];
const SKY = { call: 'TALON 3-1', col: '#b0c8e8', wait: [18, 26], back: [25, 40], max: 2, speed: 210 };
const opGone = o => !!o.para || o.st === 'xlift' || o.st === 'xaway' || o.st === 'xpara';
HINT_TXT.skyhook = ['Skyhook extraction', 'A specialist in trouble has called for a pick-up. He sends a balloon up on a line, and an MC-130 Combat Talon snatches him off the ground. Until it comes he can still be hit. Later he is flown back to start again. Each man can be pulled out twice a mission.'];
HINT_TXT.skyhelo = ['Helicopter pick-up', 'A specialist in trouble has called a Black Hawk to fly him out. Until it lands he can still be hit. Later he is flown back to his drop zone to start again. Each man can be pulled out twice a mission.'];

function updSkyhookCalls(o) {
  if (!o.alive || o.xt || opGone(o) || o.st === 'out' || (o.xtN || 0) >= SKY.max) return;
  const hunters = G.enemies.some(e => e.alive && e.hunter && dist(e.x, e.y, o.x, o.y) < 220);
  const need = o.hp < o.max * .5 || hunters || ((o.fixes || 0) >= 2 && o.heat >= 60);
  if (!need) return;
  const how = extractBy(o);
  if (!how) { if (!o.xtNoFly) { o.xtNoFly = true; RADIO.say(o.call, 'I need out, but nothing can fly in this. Holding on.', { col: OPS[o.kind].col, pri: 1 }); } return; }
  o.xtNoFly = false; o.xtN = (o.xtN || 0) + 1; o.st = 'xwait'; o.xt = { t: how === 'helo' ? rand(HELO_X.wait[0], HELO_X.wait[1]) : rand(SKY.wait[0], SKY.wait[1]), balloon: 0, helo: how === 'helo' };
  if (how === 'helo') {
    const why = !wx().para ? 'wx' : o.hp < o.max * .35 ? 'hurt' : 'near';
    RADIO.say(o.call, why === 'wx' ? `The Talon cannot fly in this. Request helicopter extraction ${placeName(o.x, o.y)}.` : why === 'hurt' ? `I am hit bad. Request helicopter extraction ${placeName(o.x, o.y)}.` : 'I am close to our lines and they are on me. Request a helicopter pickup.', { col: OPS[o.kind].col, pri: 2 });
    setTimeoutG(2, () => { if (o.alive) RADIO.say(LIFT_CALL, pick(['Black Hawk inbound for your pickup. Pop smoke when you hear us.', 'Black Hawk coming in low for you. Be ready to run for the door.']), { col: LIFT_COL, pri: 2 }); });
  } else
  setTimeoutG(2, () => { if (o.alive) RADIO.say(SKY.call, `${SKY.call}, Combat Talon out of Rhein-Main. Inbound for your pickup, about ${Math.round(o.xt ? o.xt.t : 20)} seconds. Get that balloon up when you hear us.`, { col: SKY.col, pri: 2 }); });
  if (how !== 'helo') RADIO.say(o.call, pick([`Request Fulton extraction ${placeName(o.x, o.y)}. Balloon kit ready.`, 'They are closing on me. Requesting skyhook pickup.']), { col: OPS[o.kind].col, pri: 2 });
  if (o.kind === 'gb' && o.partisans.some(p => p.alive)) setTimeoutG(1, () => RADIO.say(o.call, pgOf(o).hide, { col: OPS[o.kind].col, pri: 1 }));
  HINTS.add(how === 'helo' ? 'skyhelo' : 'skyhook', 2);
}
// called from updOps while a specialist is waiting, airborne, away or coming back down; returns true if it handled him
function updSkyhook(o, dt) {
  const X = o.xt; if (!X) return false;
  if (o.st === 'xwait') {
    X.t -= dt;
    if (X.helo && X.t < 7 && !X.plane) { const [x0, y0] = rearEntry(o.x, o.y); X.plane = { k: 'uh60', helo: true, skyhook: o, mode: 'pick', x: x0, y: y0, ang: Math.atan2(o.y - y0, o.x - x0), z: 40, rot: 0, hov: 0 }; G.air.push(X.plane); }
    if (!X.helo && X.t < 9 && !X.plane) { // launch the Talon to arrive on time, and get the balloon up
      const [x0, y0] = rearEntry(o.x, o.y), ang = Math.atan2(o.y - y0, o.x - x0);
      X.plane = { k: 'mc130', spr: 'mc130', id: 'skyhook', skyhook: o, mode: 'pick', x: x0, y: y0, ang, z: 0, spd: SKY.speed, alive: true, isPlane: true };
      G.air.push(X.plane);
    }
    if (X.plane && !X.helo) X.balloon = Math.min(1, X.balloon + dt * .35);
    if (o.kind === 'gb') for (const p of o.partisans) if (p.alive) { p.hidden = true; }
    opSpotted(o, dt); opDefend(o, dt);
    return true;
  }
  if (o.st === 'xlift') { const a = X.plane; if (a && G.air.includes(a)) { o.x = a.x - Math.cos(a.ang) * 40; o.y = a.y - Math.sin(a.ang) * 40; } return true; }
  if (o.st === 'xaway') {
    X.t -= dt;
    if (X.t <= 0 && !X.drop) { // back over the drop zone
      const home = G.towers.includes(o.home) ? o.home : G.towers.find(t => t.type === 'dz') || G.towers[0];
      if (!home) { o.alive = false; G.ops = G.ops.filter(p => p !== o); RADIO.say('cmd', `${o.call} has been flown out to the rear. No drop zone left to bring him back to.`, { pri: 1 }); return true; }
      o.home = home; if (home.type === 'dz') o.dz = home; const [x0, y0] = rearEntry(home.x, home.y);
      if (X.helo) { X.drop = { k: 'uh60', helo: true, skyhook: o, mode: 'drop', x: x0, y: y0, ang: Math.atan2(home.y - y0, home.x - x0), z: 40, rot: 0, hov: 0, tx: home.x + 26, ty: home.y + 6 }; G.air.push(X.drop); return true; }
      X.drop = { k: 'mc130', spr: 'mc130', id: 'skyhook', skyhook: o, mode: 'drop', x: x0, y: y0, ang: Math.atan2(home.y - y0, home.x - x0), z: 0, spd: SKY.speed * 1.1, alive: true, isPlane: true, tx: home.x, ty: home.y };
      G.air.push(X.drop);
    }
    return true;
  }
  if (o.st === 'xpara') {
    o.z = Math.max(0, o.z - dt * 34); o.sway = (o.sway || 0) + dt * 2.2; o.x += Math.sin(o.sway) * 6 * dt;
    if (o.z <= 0) {
      o.st = 'out'; o.xt = null; o.hp = o.max; o.heat = 0; o.fixes = 0; o.site = opSite(o); o.cd = 2;
      for (const p of o.partisans) p.hidden = false;
      RADIO.say(o.call, pick(['Back on the ground and patched up. Moving out again.', 'Down at the DZ. Heading back out for another go.']), { col: OPS[o.kind].col, pri: 1 });
    }
    return true;
  }
  return false;
}
// the Talon: low and straight; a pickup run snags the line as it passes over him, a drop run puts him out over the DZ
function updSkyhookPlane(a, dt) {
  if (a.helo) return updSkyHelo(a, dt);
  const o = a.skyhook, X = o && o.xt;
  a.x += Math.cos(a.ang) * a.spd * dt; a.y += Math.sin(a.ang) * a.spd * dt;
  if (a.mode === 'pick' && X && o.st === 'xwait' && o.alive) {
    const B = skyBalloon(o), nx = a.x + Math.cos(a.ang) * SKY_NOSE, ny = a.y + Math.sin(a.ang) * SKY_NOSE;
    a.ang = turnTo(a.ang, Math.atan2(B.y - a.y, B.x - a.x), .5 * dt);   // fly the nose at the balloon, not the man
    if (dist(nx, ny, B.x, B.y) < 22 || (dist(a.x, a.y, B.x, B.y) < SKY_NOSE && Math.cos(Math.atan2(B.y - a.y, B.x - a.x) - a.ang) < 0)) {
      X.liftT = G.t;
      o.st = 'xlift'; X.balloon = 0; FX.puffDust(o.x, o.y, 4, .8); AU.jet && AU.jet(a.x - 200, a.x + 200, 1.8);
      RADIO.say(SKY.call, 'Contact! Line is in the yoke, we have him. Reeling in.', { col: SKY.col, pri: 2 });
      for (const e of G.enemies) if (e.alive && e.free && e.free.hunt === o) e.free.hunt = null;   // the hunters have lost him
      setTimeoutG(3.5, () => { if (o.st === 'xlift') { o.st = 'xaway'; X.t = rand(SKY.back[0], SKY.back[1]); } });
    }
  }
  if (a.mode === 'pick' && (!o.alive || (o.st === 'xwait' && X && X.t < -12))) { // he died waiting, or the run was missed: go round once more
    if (!o.alive) { a.mode = 'leave'; } else { X.t = 6; X.plane = null; a.mode = 'leave'; }
  }
  if (a.mode === 'drop' && !a.dropped && dist(a.x, a.y, a.tx, a.ty) < 26) {
    a.dropped = true; o.st = 'xpara'; o.x = a.x; o.y = a.y; o.z = 120; o.sway = 0;
    RADIO.say(SKY.call, `Jumper away over the DZ. ${SKY.call} heading home.`, { col: SKY.col, pri: 1 });
  }
  const out = a.x < -320 || a.x > WW + 320 || a.y < -320 || a.y > WH + 320;
  if (out && (a.mode !== 'pick' || o.st !== 'xwait')) { if (a.mode === 'pick' && X && X.plane === a) X.plane = null; return false; }
  if (out && a.mode === 'pick') { a.ang = turnTo(a.ang, Math.atan2(o.y - a.y, o.x - a.x), 2.5 * dt); }   // overshot: come round again
  return true;
}
// where the balloon is, in the world: up its line above the man, swaying a little. The Talon's nose yoke has to meet it.
const SKY_NOSE = 56;   // world px from the MC-130's centre to the yoke on its nose
function skyBalloon(o) { const b = o.xt ? o.xt.balloon : 0; return { x: o.x + Math.sin(G.t * 1.3) * 4 * b, y: o.y - 56 * b }; }
function drawSkyhook(c) {
  for (const o of G.ops || []) {
    if (!o.alive || !o.xt) continue;
    if (o.st === 'xwait' && o.xt.balloon > 0) { // the balloon on its line, swaying
      const b = o.xt.balloon, B = skyBalloon(o), bx = B.x / 2, by = B.y / 2;
      const lean = .25 + Math.sin(G.t * .8) * .12; pline(c, o.x / 2, o.y / 2, bx, by + 2, 'rgba(34,32,24,.85)');
      for (const q of [.55, .68, .81]) { const fx = lerp(o.x / 2, bx, q), fy = lerp(o.y / 2, by, q); if (b > .6) { c.fillStyle = '#e0702c'; fleck(c, fx + (Math.sin(G.t * 9 + q * 20) > 0 ? 0 : .5), fy - 1, 3, 1.5); } }   // the marker flags the pilot aims between
      c.fillStyle = 'rgba(0,0,0,.22)'; fleck(c, o.x / 2 + 10 * b - 5, o.y / 2 + 4, 11 * b, 4 * b);   // its shadow on the ground
      drawRot(c, SPR.balloon, bx, by, lean + Math.PI, Math.min(3, Math.floor(b * 4)));   // fills out as it goes up, nose to the wind
    }
    if (o.st === 'xlift') { const a = o.xt.plane; if (a) { const f = clamp((G.t - (o.xt.liftT || 0)) / .6, 0, 1), L = SKY_NOSE * (1 - 2 * f); pline(c, (a.x + Math.cos(a.ang) * L) / 2, (a.y + Math.sin(a.ang) * L) / 2, o.x / 2, o.y / 2, 'rgba(34,32,24,.85)'); }   /* the line is in the nose yoke, then slides back to the winch at the tail */ drawRot(c, SPR.sol, o.x / 2, o.y / 2, a ? a.ang + Math.PI / 2 : 0); }
    if (o.st === 'xpara') { const px = o.x / 2, py = (o.y - o.z) / 2, f = o.z / 120;
      c.fillStyle = `rgba(0,0,0,${(.35 - f * .2).toFixed(2)})`; fleck(c, o.x / 2 + 4 * f - 2, o.y / 2 + 6 * f, 5, 2);
      c.drawImage(SPR.canopy, Math.round(px - 7.5 + Math.sin(o.sway || 0) * 1.5), Math.round(py - 15)); drawRot(c, SPR.sol, px, py, -Math.PI / 2); }
  }
}

/* ---------------------------------------------------------------------------
   HELICOPTER EXTRACTION (build 124, James): when it suits better than the skyhook a specialist calls a Black Hawk instead.
   It suits when the Talon can't fly (blizzard, storm), or when he is close to our lines or badly hurt and no Shilka or SAM
   covers the pickup. Under air defence, or deep behind their lines, the fast Talon is the safer bet. The Black Hawk flies
   round known Shilka/SAM cover, lands, he runs for the door, and later it lands him back at his drop zone. If it is hit
   before he is aboard it turns back, and the next try is the Talon if the weather lets it fly.
   --------------------------------------------------------------------------- */
const HELO_X = { wait: [10, 15], near: 380 };
function extractBy(o) {
  const talon = !!wx().para && !o.xtTalonOff, heli = (wx().heli || 0) >= .8;
  if (!heli) return talon ? 'talon' : null;
  if (!talon) return 'helo';
  if (o.xtHeloFail) return 'talon';
  if (zsuCover(o.x, o.y) > 0) return 'talon';
  const near = G.towers.some(t => t.type !== 'dz' && dist(t.x, t.y, o.x, o.y) < HELO_X.near);
  return near || o.hp < o.max * .35 ? 'helo' : 'talon';
}
function updSkyHelo(a, dt) {
  const o = a.skyhook, X = o && o.xt; a.rot = (a.rot || 0) + dt * 32;
  const flyTo = (x, y, maxS) => { const R = heliRoute(a, x, y), d = dist(a.x, a.y, R[0], R[1]), sp = Math.min(maxS, 40 + Math.max(d, a.via ? 200 : 0) * 1.6); a.ang = turnTo(a.ang, Math.atan2(R[1] - a.y, R[0] - a.x), 2.6 * dt); a.x += Math.cos(a.ang) * sp * dt; a.y += Math.sin(a.ang) * sp * dt; return a.via ? 99 : d; };
  const leave = () => { a.mode = 'leave'; a.via = undefined; };
  if (a.mode === 'pick') {
    if (!o.alive || o.st !== 'xwait' || !X) { leave(); return true; }
    if (a.samHit) {   // hit on the way in: turn back, and the next try is the Talon if it can fly
      leave(); X.plane = null; o.xtHeloFail = true; X.helo = !wx().para; X.t = X.helo ? 12 : 9;
      RADIO.say(LIFT_CALL, 'We are hit! Aborting the pickup, sorry.', { col: LIFT_COL, pri: 2 });
      if (!X.helo) setTimeoutG(2, () => { if (o.alive && o.st === 'xwait') RADIO.say(SKY.call, `${SKY.call} will take the pickup. Get that balloon up when you hear us.`, { col: SKY.col, pri: 2 }); });
      return true;
    }
    a.z = Math.min(40, a.z + 20 * dt);
    if (flyTo(o.x + 18, o.y - 6, 280) < 8) { a.mode = 'land'; a.hov = 3.2; a.lx = o.x + 18; a.ly = o.y - 6; FX.puffDust(a.lx, a.ly + 16, 8, 1); }
    return true;
  }
  if (a.mode === 'land') {
    a.hov -= dt; a.z = Math.max(6, a.z - 26 * dt); dustDown(a, dt);
    if (!o.alive || o.st !== 'xwait') { leave(); return true; }
    if (a.hov < 2.2) { const k = Math.min(1, dt * 2.2); o.x = lerp(o.x, a.lx, k); o.y = lerp(o.y, a.ly + 10, k); }
    if (a.hov <= 0) {
      o.st = 'xaway'; X.t = rand(SKY.back[0], SKY.back[1]); X.plane = null; X.liftT = G.t; FX.puffDust(a.lx, a.ly + 16, 10, 1.2);
      for (const e of G.enemies) if (e.alive && e.free && e.free.hunt === o) e.free.hunt = null;   // the hunters have lost him
      RADIO.say(LIFT_CALL, pick(['He is aboard! Lifting.', 'Got him. Pulling pitch and heading home.']), { col: LIFT_COL, pri: 2 }); leave();
    }
    return true;
  }
  if (a.mode === 'drop') {
    if (!o.alive) { leave(); return true; }
    if (!a.landing) { a.z = Math.min(40, a.z + 20 * dt); if (flyTo(a.tx, a.ty, 280) < 8) { a.landing = true; a.hov = 2.6; } return true; }
    a.hov -= dt; a.z = Math.max(6, a.z - 26 * dt); dustDown(a, dt);
    if (a.hov <= 1.2 && !a.dropped) { a.dropped = true; o.x = a.tx; o.y = a.ty + 12; o.z = 0; o.st = 'xpara'; RADIO.say(LIFT_CALL, 'Your man is back at the drop zone. Black Hawk heading home.', { col: LIFT_COL, pri: 1 }); }
    if (a.hov <= 0) leave();
    return true;
  }
  // leaving: climb out the way we came
  a.z = Math.min(40, a.z + 20 * dt); const E = a.rearE ??= rearEntry(a.x, a.y), [ex, ey] = heliRoute(a, E[0], E[1]); a.ang = turnTo(a.ang, Math.atan2(ey - a.y, ex - a.x), 2 * dt); a.x += Math.cos(a.ang) * 260 * dt; a.y += Math.sin(a.ang) * 260 * dt;
  return !(a.x < -300 || a.x > WW + 300 || a.y < -300 || a.y > WH + 300);
}
