// ---------------------------------------------------------------------------
// GREEN LIGHT: a 10th Special Forces Group team from Bad Tölz jumps from an
// MC-130E Combat Talon, runs to the road, emplaces a W54 Special Atomic
// Demolition Munition, gets clear, and the device fires. Sub-kiloton: a small
// mushroom next to the B61's, but it craters the road for the rest of the mission.
// ---------------------------------------------------------------------------
const GL_CALL = 'GREEN LIGHT', GL_COL = '#c8e0a0';
STRIKE_N.sadm = 'Green Light SADM';
Object.assign(LOW_AIR, { mh6: 1 }); HELI_K.mh6 = 1;
const sqAll = () => G.sf ? G.squads.concat([G.sf]) : G.squads;
function castSADM(x, y) {
  const nr = nearestRoad(x, y); if (nr.d > 90) { floater(x, y - 10, 'The device goes on a road', '#ff6a4a', 1.2, 20); return false; }
  if (G.sf || G.sadmDev) { floater(x, y - 10, 'Green Light team already in the field', '#ff6a4a', 1.2, 20); return false; }
  if (!wx().para) { RADIO.say(GL_CALL, 'Negative, Combat Talon cannot drop in this storm. Standing by.', { col: GL_COL, key: 'glgnd', gap: 6 }); return false; }
  const P = PATHS[nr.path], tg = pathAt(P, nr.s), dz0 = pathAt(P, Math.min(P.len - 60, nr.s + 230)), side = Math.random() < .5 ? -1 : 1;
  const dz = { x: clamp(dz0.x + dz0.nx * side * 45, 60, WW - 60), y: clamp(dz0.y + dz0.ny * side * 45, 60, WH - 60) };
  const ofs = [[-8, -6], [8, -6], [-8, 6], [8, 6]], A = abil('mines');
  const q = { type: 'sf', x: dz.x, y: dz.y, rx: dz.x, ry: dz.y, soldiers: [], st: { soldiers: A.n, hp: A.hp, dmg: 14, rate: .8, respawn: 1e9 }, n: A.n, law: 0, landed: false, ph: 'drop', tx: tg.x, ty: tg.y, ang: tg.ang, path: nr.path, s: nr.s };
  G.sf = q; G.abil.mines = A.cd; G.sadmDone = false;
  const a = Math.random() < .5 ? rand(-.4, .4) : Math.PI + rand(-.4, .4), ux = Math.cos(a), uy = Math.sin(a);
  G.air.push({ k: 'c130', spr: 'mc130', tx: dz.x, ty: dz.y, ux, uy, p: -1100, spd: 300, dropped: 0, dropT: 0, sq: q, ofs });
  AU.prop(dz.x - ux * 900, dz.x + ux * 900, 4.2);
  RADIO.say(GL_CALL, 'Green Light, 10th Special Forces out of Bad Tölz. Combat Talon is inbound. One package aboard.', { col: GL_COL, pri: 2 });
  RADIO.say('cmd', `All stations: special weapon release authorised. Atomic demolition ${placeName(tg.x, tg.y)}. Stay clear of that road.`, { col: '#ff8a6a', pri: 2 });
  return true;
}
const EX_CALL = 'NIGHT STALKER 2-1', EX_COL = '#b0c8e8';
// how many of them are in the kill zone, against how many are on the map: armour counts double, a command vehicle settles it
function sadmScore(x, y) {
  const A = ABIL_LV.mines.st.find(s => s.sadm); let inR = 0, all = 0, boss = false;
  for (const e of G.enemies) { if (!e.alive || e.air || e.para) continue; const w = e.def.boss ? 4 : e.arm >= 3 ? 2 : e.arm >= 1 ? 1.2 : .5; all += w; if (dist(e.x, e.y, x, y) < A.r * .95) { inR += w; if (e.def.boss) boss = true; } }
  return { inR, all, need: clamp(Math.ceil(all * .22), 3, 7), boss };
}
function updSADM(dt) {
  const q = G.sf, D = G.sadmDev;
  if (q) updSF(q, dt);
  if (!D) return;
  if (D.mode === 'wait') {
    D.chk = (D.chk || 0) - dt; if (D.chk > 0) return; D.chk = .25;
    const S = sadmScore(D.x, D.y); D.score = S;
    // fire when enough are on it, or when a worthwhile group has peaked and is starting to drive out of the zone
    const leaving = D.peak >= Math.max(3, S.need * .6) && S.inR < D.peak * .7; D.peak = Math.max(D.peak || 0, S.inR) * (S.inR ? 1 : 0);
    if (S.boss || (S.inR >= S.need && S.inR > 0) || leaving) {
      D.mode = 'fuse'; D.t = 1.6;
      RADIO.say(GL_CALL, pick(['Fire in the hole! Fire in the hole!', 'They are right on top of it. Fire in the hole!']), { col: GL_COL, pri: 3 });
    } else if (!D.said && S.inR > 0) { D.said = true; RADIO.say(GL_CALL, 'Lead elements at the device. Not enough of them yet. Waiting for the main body.', { col: GL_COL, pri: 1 }); }
    return;
  }
  const k = Math.ceil(D.t); D.t -= dt;
  if (D.mode === 'backup' && Math.ceil(D.t) !== k && D.t > 0) { floater(D.x, D.y - 26, String(Math.ceil(D.t)), '#ffd84a', .8, 22); if (D.t < 4) AU.tone({ x: D.x, y: D.y, wave: 'square', f: 1600, dec: .05, gain: .05, rev: 0, pri: true }); }
  if (D.t <= 0) { G.sadmDev = null; G.sadmDone = true; detonateSADM(D.x, D.y); }
}
// a hide outside the blast, off the side of the road that has fewer enemies on it
function sfHide(q) {
  const A = ABIL_LV.mines.st.find(s => s.sadm), d = A.r2 + 55, nx = -Math.sin(q.ang), ny = Math.cos(q.ang);
  let best = null;
  for (const sd of [-1, 1]) for (const back of [60, 0, 120]) {
    const bx = q.tx + nx * sd * d - Math.cos(q.ang) * -back, by = q.ty + ny * sd * d - Math.sin(q.ang) * -back;
    if (bx < 40 || by < 40 || bx > WW - 40 || by > WH - 40 || wetD(bx, by) < 18) continue;
    const sc = G.enemies.filter(e => e.alive && dist(e.x, e.y, bx, by) < 140).length * 3 + (nearestRoad(bx, by).d < 50 ? 2 : 0) + back / 120;
    if (!best || sc < best.sc) best = { x: bx, y: by, sc };
  }
  return best || { x: clamp(q.tx + nx * d, 40, WW - 40), y: clamp(q.ty + ny * d, 40, WH - 40) };
}
// friendly lines: the nearest of our positions to the west of the device, or back along the road
function sfFriendly(q) {
  const T = G.towers.filter(t => !t.lifted).sort((a, b) => dist(a.x, a.y, q.hx, q.hy) - dist(b.x, b.y, q.hx, q.hy))[0];
  if (T) return { x: T.x + rand(-30, 30), y: T.y + 40 };
  const p = pathAt(PATHS[q.path], Math.min(PATHS[q.path].len - 60, q.s + 520)); return { x: p.x + p.nx * 50, y: p.y + p.ny * 50 };
}
function updSF(q, dt) {
  // parachutes first: the same descent as the paratroopers
  for (const so of q.soldiers) if (so.z > 0) {
    so.z = Math.max(0, so.z - 34 * dt); so.sway += dt * 2.5;
    so.x = lerp(so.x, so.lx, Math.min(1, dt * 1.2)) + Math.sin(so.sway) * .3; so.y = lerp(so.y, so.ly, Math.min(1, dt * 1.2));
    if (so.z === 0) { FX.puffDust(so.x, so.y, 5, .8); if (!q.landed) { q.landed = true; q.ph = 'move'; RADIO.say(GL_CALL, pick(['On the ground. Moving to the target, package intact.', 'Team down and moving. Keep them off our backs.']), { col: GL_COL, pri: 1 }); } }
  }
  if (!q.landed || q.ph === 'aboard') return;
  const live = q.soldiers.filter(s => s.alive && !(s.z > 0));
  if (!live.length && q.soldiers.some(s => s.alive && s.z > 0)) return; // the rest are still under canopy
  if (!live.length) {
    if (q.ph === 'drop' || q.ph === 'move' || q.ph === 'arm') { RADIO.say(GL_CALL, 'Green Light is down... device not emplaced.', { col: GL_COL, pri: 2 }); RADIO.say('cmd', 'We lost the Green Light team. The package never reached the road. Another team can go in thirty seconds.', { pri: 2 }); G.abil.mines = Math.min(G.abil.mines, 30); }
    else if (G.sadmDev && G.sadmDev.mode === 'wait') { G.sadmDev.mode = 'backup'; G.sadmDev.t = 20; RADIO.say('cmd', 'Green Light is down, but the device is armed. Backup timer: twenty seconds.', { col: '#ff8a6a', pri: 2 }); }
    G.sf = null; return;
  }
  const run = (so, x, y, sp) => { so._goal = [x, y]; const d = dist(so.x, so.y, x, y); if (d < 1.5) return true; const k = Math.min(1, sp * dt / d); so.x += (x - so.x) * k; so.y += (y - so.y) * k; so.ang = Math.atan2(y - so.y, x - so.x); so.walk = (so.walk || 0) + sp * dt; return false; };
  const group = (x, y, sp) => { let all = true; live.forEach((so, i) => { if (!run(so, x + (i % 2 ? 8 : -8), y + (i < 2 ? -6 : 6), sp)) all = false; }); return all; };
  // they shoot back at anything close
  for (const so of live) { so.cd = (so.cd || 0) - dt; if (so.cd > 0) continue; const e = firstOf(inRange(so.x, so.y, 105, e => !outOfReach(e))); if (!e) continue; so.cd = rand(.7, 1); LASTBY = { strike: { k: 'sadm', noBonus: true } }; hurt(e, q.st.dmg, 'SA', 'sol'); LASTBY = null; FX.tracer(so.x, so.y, e.x + rand(-3, 3), e.y + rand(-3, 3), trN()); AU.rifle(so.x); }
  if (q.ph === 'move') {
    if (group(q.tx, q.ty, 62) || live.some(so => dist(so.x, so.y, q.tx, q.ty) < 10)) { q.ph = 'arm'; q.t = 7; RADIO.say(GL_CALL, 'At the target. Emplacing the device.', { col: GL_COL, pri: 2 }); }
  } else if (q.ph === 'arm') {
    q.t -= dt; for (const so of live) so.ang = Math.atan2(q.ty - so.y, q.tx - so.x);
    if (Math.random() < dt * 3) FX.puffDust(q.tx + rand(-4, 4), q.ty + rand(-3, 3), 1, .4);
    if (q.t <= 0) {
      const H = sfHide(q); q.ph = 'withdraw'; q.hx = H.x; q.hy = H.y; G.sadmDev = { x: q.tx, y: q.ty, mode: 'wait' };
      RADIO.say(GL_CALL, 'Device is in and armed. Pulling back to the hide. We will fire it when the main body is on top of it.', { col: GL_COL, pri: 2 });
      RADIO.say('cmd', 'All stations: atomic demolition armed on the road. Keep clear of it. Green Light has the trigger.', { col: '#ff8a6a', pri: 2 });
    }
  } else if (q.ph === 'withdraw') {
    if (group(q.hx, q.hy, 74)) { q.ph = 'hide'; RADIO.say(GL_CALL, 'In the hide. Eyes on the device.', { col: GL_COL, pri: 1 }); }
  } else if (q.ph === 'hide') {
    for (const so of live) if (G.sadmDev) so.ang = Math.atan2(q.ty - so.y, q.tx - so.x);
    if (!G.sadmDev && G.sadmDone) { const F = sfFriendly(q); q.fx = F.x; q.fy = F.y; q.ph = 'home'; setTimeoutG(2.5, () => RADIO.say(GL_CALL, 'Good effect. Green Light moving back to friendly lines.', { col: GL_COL, pri: 2 })); }
  } else if (q.ph === 'home') {
    if (group(q.fx, q.fy, 70)) {
      q.ph = 'pickup'; const sy = clamp(q.fy + rand(-140, 140), 40, WH - 40);
      G.air.push({ k: 'mh6', q, st: 'in', x: -80, y: sy, ang: Math.atan2(q.fy - 8 - sy, q.fx + 80), hx: q.fx, hy: q.fy - 8, z: 30, rot: 0 });
      RADIO.say(GL_CALL, `Green Light at friendly lines ${placeName(q.fx, q.fy)}. Requesting exfil, over.`, { col: GL_COL, pri: 3 });
      setTimeoutG(1.8, () => RADIO.say(EX_CALL, 'Night Stalker Two-One, Little Bird inbound for your pickup. Thirty seconds out. Be ready to run.', { col: EX_COL, pri: 2 }));
    }
  }
}
function updMH6(a, dt) {
  a.rot += dt * 40; const q = a.q;
  const fly = (x, y, sp) => { const d = dist(a.x, a.y, x, y), v = Math.min(sp, 40 + d * 1.8); a.ang = turnTo(a.ang, Math.atan2(y - a.y, x - a.x), 3.2 * dt); a.x += Math.cos(a.ang) * v * dt; a.y += Math.sin(a.ang) * v * dt; return d; };
  if (a.st === 'in') {
    if (!q || G.sf !== q) { a.st = 'out'; return true; }
    const R = heliRoute(a, a.hx, a.hy); if (fly(R[0], R[1], 320) < 6 && !a.via) { a.st = 'land'; a.t = 2.6; }
  } else if (a.st === 'land') {
    a.t -= dt; a.z = Math.max(6, a.z - 30 * dt);
    if (Math.random() < dt * 18) FX.puffDust(a.x + rand(-18, 18), a.y + 10 + rand(-10, 10), 1, .9);
    const live = q.soldiers.filter(s => s.alive);
    for (const so of live) { const k = Math.min(1, dt * 2); so.x = lerp(so.x, a.hx, k); so.y = lerp(so.y, a.hy + 8, k); so.ang = Math.atan2(a.hy - so.y, a.hx - so.x); so.walk = (so.walk || 0) + dt * 70; }
    if (a.t <= 0) { a.loaded = live.length; q.ph = 'aboard'; q.soldiers = []; G.sf = null; a.st = 'out'; RADIO.say(EX_CALL, `${a.loaded} aboard on the pods. Night Stalker is lifting.`, { col: EX_COL, pri: 2 }); }
  } else {
    a.z = Math.min(30, a.z + 24 * dt); a.ang = turnTo(a.ang, awayAng(a), 2.4 * dt); a.x += Math.cos(a.ang) * 300 * dt; a.y += Math.sin(a.ang) * 300 * dt;
    if (a.x < -120 || a.y < -120 || a.y > WH + 120) { if (a.loaded) { G.sfOut = true; } if (a.loaded) RADIO.say(GL_CALL, 'Green Light is out. Thanks for the ride, Night Stalkers.', { col: GL_COL, pri: 2 }); return false; }
  }
  return true;
}
function detonateSADM(x, y) {
  G.atomUsed = true;   /* a nuclear release for medals, stats and the newspaper (the B-1B's once-only rule still uses G.nukeUsed) */
  G.sadmAt = placeName(x, y);
  const A = ABIL_LV.mines.st.find(s => s.sadm);
  G.flash = .8; G.shake = 26; G.lives = Math.max(0, G.lives - 2); G.breachT = 1;   // the SADM: 2 lives
  livesFloater(2, 2); floater(x, y - 90, '2 LIVES: CIVILIAN CASUALTIES', '#ffb0a0', 3, 20);
  if (G.lives <= 0) { G.nukeDeath = true; setTimeoutG(1.2, () => RADIO.say('DELTA 6', "It's been a miserable freakin' war. Delta Six out.", { col: '#ff8a6a', pri: 3 })); }
  G.nukes = G.nukes || []; G.nukes.push({ x, y, t: 0, shock: 0, R2: A.r2, swept: new Set(), s: .45 });
  LASTBY = { strike: { k: 'sadm', noBonus: true } };
  for (const e of G.enemies) { if (!e.alive || e.air) continue; const d = dist(e.x, e.y, x, y); if (d <= A.r) hurt(e, 1e6, 'AT', 'nuke'); else if (d <= A.r2) hurt(e, 500 * (1 - (d - A.r) / (A.r2 - A.r)) + 40, 'AT', 'nuke'); }
  for (const e of G.enemies) if (e.alive && e.air && dist(e.x, e.y, x, y) < A.r) hurt(e, 1e6, 'AT', 'nuke');
  LASTBY = null;
  for (const so of friendlySoldiers()) if (dist(so.x, so.y, x, y) < A.r) killSoldier(so);
  atomOurs(x, y, A.r);
  let lost = 0;
  const was = G.towers.slice();
  for (const t of G.towers.slice()) {
    const d = dist(t.x, t.y, x, y);
    if (d < 70) { lost++; blastTower(t, 'our own demolition charge', 1.4); }
    else if (d < A.r2) t.supT = Math.max(t.supT || 0, 10);
  }
  hotSites(was);
  // the crater: the whole point of an atomic demolition is to cut the road
  G.obst = G.obst || []; G.obst.push({ x, y, ang: 0, r: 62, slow: .3, crater: true, big: true });
  FX.explode(x, y, 3, { metal: false, silent: true }); FX.light(x, y, 500, 1.8, 'hot', 1); FX.light(x, y, 320, 3.5, 'warm', 1);
  FX.add({ k: 'rg', x, y, r0: 12, r1: A.r2 * 1.4, life: 1.1, col: '#fff6d8', layer: 0 });
  FX.scorch(x, y, 60); FX.crater(x, y, 26); FX.debris(x, y, 36, { pow: 2, burnP: .7 });
  for (let i = 0; i < 12; i++) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * A.r; TF.ignite(x + Math.cos(a) * r, y + Math.sin(a) * r, 2); }
  AMB.scare(x, y, 6, true);
  AU.explosion(x, 3, y, 'shell'); if (AU.ctx) { AU.noiseHit({ x, y, buf: AU.brown, type: 'lowpass', f: 160, dec: 4, gain: 1.6, pri: true, rev: .8 }); AU.noiseHit({ x, y, buf: AU.brown, type: 'lowpass', f: 70, dec: 6, gain: 1.1, pri: true, delay: .3, rev: .9 }); }
  setTimeoutG(2.2, () => RADIO.say('cmd', lost ? `Detonation. Sub-kiloton. We lost ${lost} position${lost > 1 ? 's' : ''} too close to it. The road is gone.` : 'Detonation confirmed. Sub-kiloton, right on the road. There is a crater you could lose a battalion in.', { col: '#ff8a6a', pri: 2 }));
  HINTS.add('sadm', 2);
}
function drawSADM(c) {
  const D = G && G.sadmDev, q = G && G.sf;
  const P = D || (q && q.ph === 'arm' ? { x: q.tx, y: q.ty } : null); if (!P) return;
  if (D && D.mode === 'wait' && D.score && D.score.inR > 0 && typeof ctx !== 'undefined') { /* kill-zone ring is drawn in world space by drawSadmRing */ }
  const x = Math.round(P.x / 2), y = Math.round(P.y / 2);
  if (!sadmFine(c, x, y)) { c.fillStyle = '#2a2a20'; c.fillRect(x - 3, y - 2, 6, 5); c.fillStyle = '#5a6236'; c.fillRect(x - 2, y - 2, 4, 4); c.fillStyle = '#e8c838'; c.fillRect(x - 1, y - 1, 2, 2); }
  if (Math.floor(G.t * (D && D.mode !== 'wait' ? 8 : 2)) % 2) { c.fillStyle = '#ff3a2a'; c.fillRect(x + 2, y - 3, 1, 1); }
}
HINT_TXT.sadmIntro = ['Atomic demolition', 'The mines call-in can be upgraded to a Green Light team with a W54 atomic charge. They jump in, set it on a road and get clear before it fires. It destroys anything near ground zero and craters the road. Each detonation costs 2 lives, counted as civilian casualties.'];
HINT_TXT.sadm = ['Atomic demolition', 'The Green Light team\'s W54 has cratered the road. Vehicles crawl through it for the rest of the mission, and anything near ground zero is destroyed. Each detonation costs 2 lives, counted as civilian casualties.'];

// the device's kill zone, and how close the Green Light team is to firing it
function drawSadmRing() {
  const D = G && G.sadmDev; if (!D) return; const A = ABIL_LV.mines.st.find(s => s.sadm), S = D.score;
  ctx.save(); ctx.strokeStyle = D.mode === 'wait' ? 'rgba(255,210,60,.5)' : 'rgba(255,70,40,.8)'; ctx.lineWidth = 2; ctx.setLineDash([5, 7]); ctx.lineDashOffset = performance.now() / 70;
  ctx.beginPath(); ctx.arc(D.x, D.y, A.r, 0, TAU); ctx.stroke(); ctx.restore();
  if (D.mode === 'wait' && S) LAB.map(`SADM ${Math.round(Math.min(S.inR, S.need))}/${S.need}`, D.x, D.y - A.r - 10, 16, '#ffd84a');
}
