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
HINT_TXT.skyhook = ['Skyhook extraction', 'A specialist in trouble can call a Fulton extraction: a balloon goes up on a line, an MC-130 Combat Talon snatches him off the ground and later drops him back over his drop zone to start again. Until the aircraft arrives he is still exposed. Each specialist can be pulled out twice per mission, and not in weather that grounds the C-130s.'];

function updSkyhookCalls(o) {
  if (!o.alive || o.xt || opGone(o) || o.st === 'out' || (o.xtN || 0) >= SKY.max) return;
  const hunters = G.enemies.some(e => e.alive && e.hunter && dist(e.x, e.y, o.x, o.y) < 220);
  const need = o.hp < o.max * .5 || hunters || ((o.fixes || 0) >= 2 && o.heat >= 60);
  if (!need) return;
  if (!wx().para) { if (!o.xtNoFly) { o.xtNoFly = true; RADIO.say(o.call, 'I need out, but nothing can fly in this. Holding on.', { col: OPS[o.kind].col, pri: 1 }); } return; }
  o.xtNoFly = false; o.xtN = (o.xtN || 0) + 1; o.st = 'xwait'; o.xt = { t: rand(SKY.wait[0], SKY.wait[1]), balloon: 0 };
  RADIO.say(o.call, pick([`Request Fulton extraction ${placeName(o.x, o.y)}. Balloon kit ready.`, 'They are closing on me. Requesting skyhook pickup.']), { col: OPS[o.kind].col, pri: 2 });
  setTimeoutG(2, () => { if (o.alive) RADIO.say(SKY.call, `${SKY.call}, Combat Talon out of Rhein-Main. Inbound for your pickup, about ${Math.round(o.xt ? o.xt.t : 20)} seconds. Get that balloon up when you hear us.`, { col: SKY.col, pri: 2 }); });
  if (o.kind === 'gb' && o.partisans.some(p => p.alive)) setTimeoutG(1, () => RADIO.say(o.call, 'Telling the Wolverines to go to ground. They will keep their heads down till I am back.', { col: OPS[o.kind].col, pri: 1 }));
  HINTS.add('skyhook', 2);
}
// called from updOps while a specialist is waiting, airborne, away or coming back down; returns true if it handled him
function updSkyhook(o, dt) {
  const X = o.xt; if (!X) return false;
  if (o.st === 'xwait') {
    X.t -= dt;
    if (X.t < 9 && !X.plane) { // launch the Talon to arrive on time, and get the balloon up
      const [x0, y0] = rearEntry(o.x, o.y), ang = Math.atan2(o.y - y0, o.x - x0);
      X.plane = { k: 'mc130', spr: 'mc130', id: 'skyhook', skyhook: o, mode: 'pick', x: x0, y: y0, ang, z: 0, spd: SKY.speed, alive: true, isPlane: true };
      G.air.push(X.plane);
    }
    if (X.plane) X.balloon = Math.min(1, X.balloon + dt * .35);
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
      o.home = home; const [x0, y0] = rearEntry(home.x, home.y);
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
      pline(c, o.x / 2, o.y / 2, bx, by + 4, 'rgba(34,32,24,.85)');
      c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(Math.round(o.x / 2 + 10 * b) - 3, Math.round(o.y / 2 + 4), 7, 3);   // its shadow on the ground
      const X0 = Math.round(bx) - 4, Y0 = Math.round(by) - 5;   // an olive-drab balloon with a dark outline, readable on grass or snow
      c.fillStyle = '#14140e'; c.fillRect(X0, Y0 + 1, 9, 7); c.fillRect(X0 + 1, Y0, 7, 9);
      c.fillStyle = '#5c6440'; c.fillRect(X0 + 1, Y0 + 1, 7, 7); c.fillStyle = '#7c8658'; c.fillRect(X0 + 2, Y0 + 1, 3, 2); c.fillStyle = '#3e4428'; c.fillRect(X0 + 1, Y0 + 6, 7, 1);
    }
    if (o.st === 'xlift') { const a = o.xt.plane; if (a) { const f = clamp((G.t - (o.xt.liftT || 0)) / .6, 0, 1), L = SKY_NOSE * (1 - 2 * f); pline(c, (a.x + Math.cos(a.ang) * L) / 2, (a.y + Math.sin(a.ang) * L) / 2, o.x / 2, o.y / 2, 'rgba(34,32,24,.85)'); }   /* the line is in the nose yoke, then slides back to the winch at the tail */ drawRot(c, SPR.sol, o.x / 2, o.y / 2, a ? a.ang + Math.PI / 2 : 0); }
    if (o.st === 'xpara') { const px = o.x / 2, py = (o.y - o.z) / 2, f = o.z / 120;
      c.fillStyle = `rgba(0,0,0,${(.35 - f * .2).toFixed(2)})`; c.fillRect(Math.round(o.x / 2 + 4 * f) - 2, Math.round(o.y / 2 + 6 * f), 5, 2);
      c.drawImage(SPR.canopy, Math.round(px - 7.5 + Math.sin(o.sway || 0) * 1.5), Math.round(py - 15)); drawRot(c, SPR.sol, px, py, -Math.PI / 2); }
  }
}
