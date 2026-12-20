// ---------------------------------------------------------------------------
// HEAVY STRIKES: B-52 Arc Light carpet bombing, B-1B tactical nuclear strike,
// AC-130H Spectre gunship orbit
// ---------------------------------------------------------------------------
/* a strike line: down the nearest road when one is within snapD, unless the player has turned it (G.aimAng, set by
   the turn handle on a touch screen or Q / E on a keyboard: James, 20 Dec) */
function strikeLine(x, y, snapD) {
  const nr = nearestRoad(x, y); let cx = x, cy = y, ux = 1, uy = 0;
  if (nr.d <= snapD) { cx = nr.x; cy = nr.y; ux = Math.cos(nr.ang + Math.PI); uy = Math.sin(nr.ang + Math.PI); }
  if (typeof G !== 'undefined' && G && G.aimAng != null) { ux = Math.cos(G.aimAng); uy = Math.sin(G.aimAng); }
  return { cx, cy, ux, uy };
}
function stripAt(x, y, len) {
  const { cx, cy, ux, uy } = strikeLine(x, y, 60);
  return { cx, cy, ux, uy, nx: -uy, ny: ux, len };
}
// friendly units inside a box or circle, for danger-close warnings
function friendliesInStrip(S, w) { return G.towers.filter(t => { const dx = t.x - S.cx, dy = t.y - S.cy, al = dx * S.ux + dy * S.uy, pe = dx * S.nx + dy * S.ny; return Math.abs(al) <= S.len / 2 + 20 && Math.abs(pe) <= w / 2 + 30; }); }
function friendlyFire(x, y, r, dmg) {
  hurtFriendly(x, y, r * 1.1, dmg * .5);
  for (const t of G.towers) if (!t.lifted && dist(t.x, t.y, x, y) < r + 18) suppressTower(t, 3, pick(['Friendly bombs on our position!', 'Check fire, check fire! Those are ours!', 'We are getting hit by our own bombs!']), 0);
}
function castArcLight(x, y) {
  const A = abil('a10'), S = Object.assign(stripAt(x, y, A.len), { k: 'b52', kills: 0 }), danger = friendliesInStrip(S, A.w).length;
  for (let i = 0; i < A.planes; i++) G.air.push({ k: 'b52', S, off: (i - 1) * 22, p: -1500 - i * 300, spd: 260, bombs: A.bombs, next: 0, dmg: A.dmg, w: A.w, i, last: i === A.planes - 1 });
  G.abil.a10 = A.cd; AU.jet(S.cx - S.ux * 900, S.cx + S.ux * 900, 6);
  RADIO.say('ARC LIGHT', pick(['Arc Light cell, three BUFFs at thirty thousand. Bombs in sixty seconds... make that twenty.', 'Cell of three inbound on your box. Keep your heads down.']), { col: '#d0c090', pri: 2 });
  if (danger) RADIO.say('cmd', `Danger close! ${danger} of our positions are inside the Arc Light box!`, { col: '#ff8a6a', pri: 2 });
  return true;
}
function updB52(a, dt) {
  const S = a.S; a.p += a.spd * dt;
  a.x = S.cx + S.ux * a.p + S.nx * a.off; a.y = S.cy + S.uy * a.p + S.ny * a.off; a.ang = Math.atan2(S.uy, S.ux);
  // light grey smoke trail from the eight water-injected J57s
  if (a.x > -120 && a.x < WW + 120 && a.y > -120 && a.y < WH + 120) for (const sd of [-1, 1]) for (const s of B52_PODS) { if (Math.random() > dt * 14) continue;
    const le = 40 - (s - 3) * 22 / 34, fw = (le - 7 - 33) * 2, lat = sd * s * 2 + rand(-2, 2);
    FX.blob(a.x + S.ux * fw - S.uy * lat, a.y + S.uy * fw + S.ux * lat, RAMP.smokeL, 1.5, rand(4, 7), rand(2.2, 3.2), { vx: -S.ux * 25, vy: -S.uy * 25, a: .5, drag: 1 }); }
  const lead = a.spd * 1.6;
  while (a.next < a.bombs) {
    const s = -S.len / 2 + a.next * S.len / (a.bombs - 1); if (a.p + lead < s) break;
    const w = rand(-a.w / 2, a.w / 2) * .7, tx = S.cx + S.ux * s + S.nx * (a.off + w), ty = S.cy + S.uy * s + S.ny * (a.off + w);
    G.proj.push({ k: 'bomb', x0: a.x, y0: a.y, x1: tx, y1: ty, t: 0, T: 1.6, z0: 140, dmg: a.dmg, splash: 34, src: 'b52', p: .95, ff: true, owner: { strike: S } }); a.next++;
  }
  if (a.p > S.len / 2 + 1500) { if (a.last) RADIO.say('ARC LIGHT', S.kills ? `Cell is off target. Bomb damage assessment: ${S.kills} destroyed.` : 'Bombs away. No confirmed kills in the box.', { col: '#d0c090', pri: 1 }); return false; }
  return true;
}
// --------------------------------- B-1B / B61 --------------------------------
function castNuke(x, y) {
  if (G.nukeUsed) { RADIO.say('cmd', 'Negative. National Command Authority has authorised one release only. There will not be another.', { key: 'nk2', gap: 6, pri: 1 }); return false; }
  G.nukeUsed = true; G.atomUsed = true;
  const A = abil('f111'), a = (Math.random() < .5 ? 0 : Math.PI) + rand(-.3, .3);
  G.air.push({ k: 'b1', tx: x, ty: y, ux: Math.cos(a), uy: Math.sin(a), p: -1600, spd: 820, dropped: false });
  G.abil.f111 = A.cd; AU.jet(x - Math.cos(a) * 900, x + Math.cos(a) * 900, 2.4);
  RADIO.say('BONE 1', 'Bone One-One, weapon is armed. Release in fifteen seconds. Recommend all friendly units take cover.', { col: '#d0d0d8', pri: 2 });
  RADIO.say('cmd', `All stations, all stations: nuclear strike ${placeName(x, y)}. Get into your holes, NOW.`, { col: '#ff8a6a', pri: 2 });
  return true;
}
function updB1(a, dt) {
  a.p += a.spd * dt; a.x = a.tx + a.ux * a.p; a.y = a.ty + a.uy * a.p; a.ang = Math.atan2(a.uy, a.ux);
  if (!a.dropped && a.p >= -a.spd * .5) { a.dropped = true; G.proj.push({ k: 'nuke', x0: a.x, y0: a.y, x1: a.tx, y1: a.ty, t: 0, T: 2.4, z0: 70, x: a.x, y: a.y, z: 70 }); }
  return a.p < 1600;
}
function updNukeProj(p, dt) {
  p.t += dt; const f = Math.min(1, p.t / p.T), e = 1 - Math.pow(1 - f, 2.2);
  p.x = lerp(p.x0, p.x1, e); p.y = lerp(p.y0, p.y1, e); p.z = p.z0 * (1 - f);
  if (f < 1) return true;
  detonateNuke(p.x1, p.y1); return false;
}
function detonateNuke(x, y) {
  const A = ABIL_LV.f111.st.find(s => s.nuke);
  G.flash = 1.4; G.shake = 40;
  G.lives = Math.max(0, G.lives - 5); G.breachT = 1.5;   // a nuclear strike on a West German town: 5 lives
  if (G.lives <= 0) { G.nukeDeath = true; setTimeoutG(1.2, () => RADIO.say('DELTA 6', "It's been a miserable freakin' war. Delta Six out.", { col: '#ff8a6a', pri: 3 })); } floater(70, 175, '-5', '#ff4a3a', 2, 30); floater(x, y - 120, '5 LIVES: CIVILIAN CASUALTIES', '#ffb0a0', 3.5, 22); G.nukes = G.nukes || []; G.nukes.push({ x, y, t: 0, shock: 0, R2: A.r2, swept: new Set() });
  LASTBY = { strike: { k: 'b1', noBonus: true } }; // nuclear kills pay bounties but no strike bonus
  for (const e of G.enemies) { if (!e.alive) continue; const d = dist(e.x, e.y, x, y); if (d <= A.r) hurt(e, 1e6, 'AT', 'nuke'); else if (d <= A.r2) hurt(e, 700 * (1 - (d - A.r) / (A.r2 - A.r)) + 60, 'AT', 'nuke'); }
  LASTBY = null;
  for (const a of G.air) if (a.k === 'an12' && !a.down && dist(a.x, a.y, x, y) < A.r2) hurtPlane(a, 1e6);
  // our own people
  let lost = 0, hit = 0;
  for (const so of friendlySoldiers()) if (dist(so.x, so.y, x, y) < A.r2) killSoldier(so);
  for (const t of G.towers.slice()) {
    const d = dist(t.x, t.y, x, y);
    if (d < 120) { lost++; for (const so of t.soldiers) if (so.target && so.target.blocker === so) so.target.blocker = null; G.towers = G.towers.filter(o => o !== t); G.wrecks.push({ x: t.x, y: t.y, ang: t.hullAng || 0, set: SPR.bmp.wreck, t: 0, big: 1.6 }); if (G.menu && G.menu.tower === t) G.menu = null; }
    else if (d < A.r2) { hit++; t.supT = Math.max(t.supT || 0, 18); }
  }
  // the blast itself
  FX.explode(x, y, 4, { metal: false }); setTimeoutG(.1, () => FX.explode(x + rand(-40, 40), y + rand(-30, 30), 3));
  FX.light(x, y, 900, 2.5, 'hot', 1); FX.light(x, y, 600, 5, 'warm', 1);
  FX.add({ k: 'rg', x, y, r0: 20, r1: A.r2 * 1.5, life: 1.4, col: '#fff6d8', layer: 0 }); FX.add({ k: 'rg', x, y, r0: 10, r1: A.r * 1.2, life: .8, col: '#ffffff', layer: 0 });
  FX.scorch(x, y, 95); FX.debris(x, y, 60, { pow: 2.6, burnP: .8 });
  for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * A.r; TF.ignite(x + Math.cos(a) * r, y + Math.sin(a) * r, 2); }
  AMB.scare(x, y, 8, true);
  AU.explosion(x, 3); AU.explosion(x, 3); if (AU.ctx) { AU.noiseHit({ x, buf: AU.brown, type: 'lowpass', f: 140, dec: 6, gain: 2.2, pri: true, rev: .8 }); AU.noiseHit({ x, buf: AU.brown, type: 'lowpass', f: 60, dec: 9, gain: 1.6, pri: true, delay: .4, rev: .9 }); }
  setTimeoutG(2.5, () => RADIO.say('cmd', lost ? `Detonation confirmed. We lost ${lost} position${lost > 1 ? 's' : ''} near ground zero. God help us.` : 'Detonation confirmed. Ground zero is... gone. Nothing is moving out there.', { col: '#ff8a6a', pri: 2 }));
  if (hit) setTimeoutG(4, () => RADIO.say('scout', 'We are blind and deaf out here. Give us a minute to get the guns back up.', { pri: 1 }));
}
function updNukes(dt) {
  if (G.flash > 0) G.flash = Math.max(0, G.flash - dt * .9);
  if (!G.nukes) return;
  for (const n of G.nukes) {
    n.t += dt; const S = n.s || 1; // 1 for the B61; the Green Light SADM is far smaller
    // the shockwave: races out across the ground, flattening trees, flinging wrecks and kicking up a wall of dust
    if (n.t < 1.6) {
      const prev = n.shock; n.shock = 30 + Math.pow(n.t / 1.6, .7) * n.R2 * 2.1;
      for (const tr of TF.near(n.x, n.y, n.shock)) { const d = dist(tr.x, tr.y, n.x, n.y); if (d < prev || n.swept.has(tr)) continue; n.swept.add(tr); if (!tr.burnt && d < n.R2 * 1.6) { tr.burnt = true; tr.burn = 0; TF.char(tr); FX.blob(tr.x, tr.y, RAMP.dust, 2, rand(6, 10), rand(1, 2), { vx: (tr.x - n.x) / d * 90, vy: (tr.y - n.y) / d * 60, drag: 1.4, a: .7 }); } }
      for (const w of G.wrecks) { const d = dist(w.x, w.y, n.x, n.y); if (d > prev && d <= n.shock && d < n.R2 * 2 && !n.swept.has(w)) { n.swept.add(w); w.ang += rand(-1.2, 1.2); w.x += (w.x - n.x) / d * rand(8, 18); w.y += (w.y - n.y) / d * rand(6, 14); FX.debris(w.x, w.y, 4, { pow: .8 }); } }
      for (let i = 0; i < 8; i++) { const a = Math.random() * TAU; FX.blob(n.x + Math.cos(a) * n.shock, n.y + Math.sin(a) * n.shock * .85, RAMP.dust, rand(4, 7), rand(12, 20), rand(1.6, 2.8), { vx: Math.cos(a) * 160, vy: Math.sin(a) * 120, drag: 1.6, a: .65 * (1 - n.t / 1.6) }); }
    }
    if (n.t < 9 * Math.sqrt(S)) {
      // stem
      if (Math.random() < dt * 12) FX.blob(n.x + rand(-14, 14) * S, n.y + rand(-8, 8) * S, n.t < 2 ? RAMP.fire : RAMP.smoke, rand(6, 10) * S, rand(14, 22) * S, rand(4, 7), { vz: rand(60, 90) * S, drag: .1, a: .5, layer: 1, z: n.t * 10 * S });
      // rolling cap
      const capZ = Math.min(170, 40 + n.t * 26) * S;
      if (Math.random() < dt * 7) { const a = Math.random() * TAU, r = rand(40, 70 + n.t * 8) * S; FX.blob(n.x + Math.cos(a) * r, n.y + Math.sin(a) * r * .6, n.t < 3 ? RAMP.fire : RAMP.smoke, rand(8, 12) * S, rand(20, 30) * S, rand(3, 5), { z: capZ, vz: rand(4, 12), vx: Math.cos(a) * 14 + 6, vy: Math.sin(a) * 8, drag: .2, a: .5, layer: 1 }); }
      // base surge
      if (n.t < 3 && Math.random() < dt * 50) { const a = Math.random() * TAU; FX.blob(n.x + Math.cos(a) * 30 * S, n.y + Math.sin(a) * 20 * S, RAMP.dust, rand(6, 10) * S, rand(16, 26) * S, rand(3, 5), { vx: Math.cos(a) * rand(120, 200) * S, vy: Math.sin(a) * rand(80, 140) * S, drag: 1.2, a: .8 }); }
      if (n.t < 4 && Math.random() < dt * 20) FX.light(n.x, n.y, 300 * S, .3, 'warm', .8, 60);
    }
    // fallout: anything walking through the hot zone sickens
    if (n.t < 45) for (const e of G.enemies) if (e.alive && !e.air && e.arm === 0 && dist(e.x, e.y, n.x, n.y) < 150 * S) hurt(e, 8 * dt, 'HE', 'nuke');
  }
  G.nukes = G.nukes.filter(n => n.t < 45);
}
// ------------------------------- AC-130 Spectre ------------------------------
// the gunship's work drawn over the map: the kill zone ring, and the infrared 'sparkle' pointer the
// ground team shines on the target for the crew, with brackets on whatever the 105 is engaging
function drawSpectreOverlay() {
  for (const a of G.air) {
    if (a.k !== 'ac130' || a.st === 'out') continue;
    const t = G.t, on = a.st === 'orbit';
    ctx.save(); ctx.globalAlpha = on ? .9 : .5; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -t * 30;
    ctx.strokeStyle = 'rgba(0,20,0,.55)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(a.cx, a.cy, a.r, a.r, 0, 0, TAU); ctx.stroke();
    ctx.strokeStyle = '#b8ffc8'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(a.cx, a.cy, a.r, a.r, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    if (on) T('SPECTRE', a.cx, a.cy - a.r - 12, 15, '#c8ffd0', 'center', FH, 2);
    const src = G.towers.length ? G.towers.reduce((b, q) => dist(q.x, q.y, a.cx, a.cy) < dist(b.x, b.y, a.cx, a.cy) ? q : b) : null, tg = a.lastTg && a.lastTg.alive ? a.lastTg : null;
    if (src && on && Math.floor(t * 12) % 3) { const tx = tg ? tg.x : a.cx, ty = tg ? tg.y : a.cy; ctx.globalAlpha = .45; ctx.strokeStyle = '#b0ffc0'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(src.x, src.y - 8); ctx.lineTo(tx, ty); ctx.stroke(); ctx.fillStyle = '#e0ffe8'; ctx.fillRect(tx - 2, ty - 2, 4, 4); }
    if (tg && on) { const k = 14 + Math.sin(t * 8) * 2; ctx.globalAlpha = .8; ctx.strokeStyle = '#9affb0'; ctx.lineWidth = 2; for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.beginPath(); ctx.moveTo(tg.x + sx * k, tg.y + sy * (k - 6)); ctx.lineTo(tg.x + sx * k, tg.y + sy * k); ctx.lineTo(tg.x + sx * (k - 6), tg.y + sy * k); ctx.stroke(); } }
    ctx.restore();
  }
}
function castSpectre(x, y) {
  if (!wx().para) { RADIO.say('SPECTRE', 'Negative, Spectre cannot work in this weather.', { col: '#c0c8d0', key: 'gnd_sp', gap: 6 }); return false; }
  const A = abil('para'), th = Math.atan2(y - WH / 2, x - (-200));
  G.air.push({ k: 'ac130', cx: x, cy: y, R: A.orbit, th: th + Math.PI, x: -200, y: WH / 2, st: 'in', dur: A.dur, r: A.r, c105: 1.5, c40: .5, c20: 0, ang: 0, kills: 0 });
  G.abil.para = A.cd; AU.jet(-200, x, 5);
  RADIO.say('SPECTRE', pick(['Spectre is inbound, will be in orbit in one minute... make it thirty seconds. Sparkle your target.', 'Spectre two-one checking in. We see your hot spots. Rolling in to the orbit.']), { col: '#c0c8d0', pri: 2 });
  return true;
}
function updSpectre(a, dt) {
  const ox = a.cx + Math.cos(a.th) * a.R, oy = a.cy + Math.sin(a.th) * a.R * .8;
  if (a.st === 'in') {
    const d = dist(a.x, a.y, ox, oy), ang = Math.atan2(oy - a.y, ox - a.x); a.ang = turnTo(a.ang, ang, 1.5 * dt);
    a.x += Math.cos(a.ang) * 220 * dt; a.y += Math.sin(a.ang) * 220 * dt; if (d < 30) a.st = 'orbit';
    return true;
  }
  if (a.st === 'orbit') {
    a.th -= dt * 220 / a.R; const nx = a.cx + Math.cos(a.th) * a.R, ny = a.cy + Math.sin(a.th) * a.R * .8;
    a.ang = Math.atan2(ny - a.y, nx - a.x); a.x = nx; a.y = ny; a.dur -= dt;
    const tg = G.enemies.filter(e => e.alive && e.vis !== false && dist(e.x, e.y, a.cx, a.cy) <= a.r);
    LASTBY = { strike: a };
    a.c105 -= dt; a.c40 -= dt; a.c20 -= dt; a.flareT = (a.flareT ?? 2) - dt;
    // the guns poke out of the left side, so every shot leaves from the flank facing the centre of the orbit
    const gl = Math.hypot(a.cx - a.x, a.cy - a.y) || 1, gx = a.x + (a.cx - a.x) / gl * 12, gy = a.y + (a.cy - a.y) / gl * 12;
    // decoy flares popping out of the tail in pairs, drifting down
    if (a.flareT <= 0) { a.flareT = rand(2.2, 3.4); for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1; FX.add({ k: 'c', x: a.x - Math.cos(a.ang) * 18, y: a.y - Math.sin(a.ang) * 18, z: 60, vx: -Math.cos(a.ang) * 40 - Math.sin(a.ang) * s * rand(40, 70), vy: -Math.sin(a.ang) * 40 + Math.cos(a.ang) * s * rand(40, 70), vz: rand(-5, 15), g: 22, life: rand(1.6, 2.2), ramp: RAMP.ember, s: 2, layer: 1 }); } FX.light(a.x, a.y, 90, .5, 'warm', .6, 60); }
    if (tg.length) {
      const heavy = tg.filter(e => e.arm >= 2 && !e.air), soft = tg.filter(e => e.arm < 2 && !e.air), air = tg.filter(e => e.air);
      const shoot = (e, dmg, sp, T, p, col, big) => { const ex = e.x + rand(-6, 6), ey = e.y + rand(-6, 6); FX.tracer(gx, gy, ex, ey, col); FX.muzzle(gx, gy, Math.atan2(ey - gy, ex - gx), big ? 2.2 : .8); if (big) { FX.light(gx, gy, 70, .15, 'hot', .9, 60); for (let k = 0; k < 4; k++) FX.blob(gx, gy, RAMP.smokeL, 2, rand(4, 7), rand(.6, 1), { z: 60, vx: -Math.cos(a.ang) * 60 + rand(-10, 10), vy: -Math.sin(a.ang) * 60 + rand(-10, 10), a: .6, layer: 1 }); } G.proj.push({ k: 'bomb', x0: gx, y0: gy, x1: ex, y1: ey, t: 0, T, z0: 60, dmg, splash: sp, src: 'ac130', big, p, owner: { strike: a } }); a.lastTg = e; };
      if (a.c105 <= 0) { a.c105 = 2.4; const e = pick(heavy.length ? heavy : soft.length ? soft : tg); if (!e.air) { shoot(e, 230, 38, .55, 1, trNB(), true); AU.tankgun(a.x); } }
      // 40mm Bofors in clips: four quick thumps, then a pause to reload
      if (a.c40 <= 0) { a.clip = (a.clip ?? 4) - 1; if (a.clip > 0) a.c40 = .2; else { a.clip = 4; a.c40 = 1.1; } const e = pick(soft.length ? soft : heavy.length ? heavy : tg); if (!e.air) { shoot(e, 55, 18, .35, .4, trN()); AU.autocannon(a.x, true); } }
      if (a.c20 <= 0) { a.c20 = .06; const e = pick(air.length ? air : soft.length ? soft : tg); const ex = e.x + rand(-5, 5), ey = e.y - (e.air ? e.z : 0) + rand(-5, 5); FX.tracer(gx, gy, ex, ey, trN()); hurt(e, 9, 'AP', 'gun'); if (!e.air) FX.puffDust(ex, ey, 1, .4); if (Math.random() < .3) AU.autocannon(a.x, false); }
    }
    LASTBY = null;
    if (a.dur <= 0) { a.st = 'out'; RADIO.say('SPECTRE', `Spectre is Winchester, ${a.kills || 0} confirmed. Heading home.`, { col: '#c0c8d0', pri: 1 }); }
    return true;
  }
  a.ang = turnTo(a.ang, Math.PI, dt); a.x += Math.cos(a.ang) * 240 * dt; a.y += Math.sin(a.ang) * 240 * dt;
  return a.x > -250 && a.x < WW + 250 && a.y > -250 && a.y < WH + 250;
}
HINT_TXT.arclight = ['B-52 Arc Light', 'The A-10 call-in can now be upgraded (the + button, level III) to an Arc Light strike: three B-52s carpet-bomb a long strip along the road. Keep your own positions out of the box.'];
HINT_TXT.spectre = ['AC-130 Spectre', 'The paratrooper call-in can now be upgraded to an AC-130 gunship that circles a point for 20 seconds, firing 105mm, 40mm and 20mm into the ring.'];
HINT_TXT.nuke = ['Nuclear release', 'Release authority for tactical nuclear weapons has come down. The F-19 Ghostrider call-in can be upgraded to a B-1B with a B61. It destroys everything within the inner ring, including your own positions close to ground zero.'];

// mushroom cloud drawn straight into the pixel buffer. In order: a fireball that swells and boils, the
// shockwave ring racing outwards, a column climbing out of the fireball with a cap that rolls in on itself
// like a doughnut, a condensation ring round the stem, and colours cooling from white-hot to grey-brown.
function nukeCol(heat, shade) {
  // heat 1 = white hot ... 0 = cold smoke; shade 0 = lit top ... 1 = underside
  const ramp = [[255, 252, 230], [255, 220, 120], [255, 150, 50], [210, 80, 40], [120, 70, 50], [150, 136, 118]];
  const f = (1 - clamp(heat, 0, 1)) * (ramp.length - 1), i = Math.min(ramp.length - 2, Math.floor(f)), k = f - i;
  let r = lerp(ramp[i][0], ramp[i + 1][0], k), g = lerp(ramp[i][1], ramp[i + 1][1], k), b = lerp(ramp[i][2], ramp[i + 1][2], k);
  const d = shade * (heat > .4 ? .25 : .45); r *= 1 - d; g *= 1 - d; b *= 1 - d * .8;
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}
function drawNukes(c) {
  if (!G.nukes) return;
  for (const n of G.nukes) {
    const t = n.t; if (t > 40) continue; c.save(); if (n.s) { c.translate(n.x / 2, n.y / 2); c.scale(n.s, n.s); c.translate(-n.x / 2, -n.y / 2); }
    const fade = t < 18 ? 1 : clamp(1 - (t - 18) / 22, 0, 1), x = n.x / 2, gy = n.y / 2, seed = (n.x * 7 + n.y) | 0;
    // shockwave ring on the ground
    if (n.shock && t < 1.7) { const a = clamp(1 - t / 1.7, 0, 1); c.globalAlpha = a * .8; c.strokeStyle = '#fff8e0'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, gy, n.shock / 2, n.shock / 2 * .85, 0, 0, TAU); c.stroke(); c.globalAlpha = a * .35; c.strokeStyle = '#c8b090'; c.lineWidth = 5; c.beginPath(); c.ellipse(x, gy, n.shock / 2 - 5, (n.shock / 2 - 5) * .85, 0, 0, TAU); c.stroke(); }
    // scorched ground glow
    c.globalAlpha = clamp(1 - t / 12, 0, 1) * .55; c.fillStyle = '#ff8a30'; c.beginPath(); c.ellipse(x, gy, 34, 15, 0, 0, TAU); c.fill();
    const heat = clamp(1 - t / 7, 0, 1);
    // the fireball: swelling and boiling, then lifting off to become the cap
    if (t < 3) {
      const fr = Math.min(34, 6 + t * 60) * (t < 2 ? 1 : 1 - (t - 2) * .4), lift = Math.max(0, t - .8) * 22;
      for (let i = 0; i < 22; i++) { const a = i / 22 * TAU + t * 3, rr = fr * (.55 + .3 * Math.sin(i * 1.7 + t * 9)), r = fr * (.35 + .15 * Math.sin(i * 2.3 + t * 7)); c.globalAlpha = fade; c.fillStyle = nukeCol(1 - t / 3.5 + .15 * Math.sin(i + t * 10), Math.sin(a) > 0 ? .6 : 0); c.beginPath(); c.arc(x + Math.cos(a) * rr * .6, gy - lift - fr * .5 + Math.sin(a) * rr * .45, r, 0, TAU); c.fill(); }
      c.globalAlpha = fade * clamp(1 - t / 2.2, 0, 1); c.fillStyle = '#fffbe8'; c.beginPath(); c.arc(x, gy - lift - fr * .5, fr * .45, 0, TAU); c.fill();
    }
    if (t < .6) { c.globalAlpha = 1; c.restore(); continue; }
    // the column and cap
    const tt = t - .6, capH = Math.min(100, 20 + tt * 15), capR = Math.min(48, 12 + tt * 6), stemW = Math.min(12, 5 + tt * 1.5), cy = gy - capH;
    c.globalAlpha = .92 * fade;
    for (let y = Math.round(cy + capR * .35); y < gy; y++) {
      const k = (y - cy) / (gy - cy), w = stemW * (1 + .7 * k * k) * (1 + .15 * Math.sin(y * .7 + t * 2)), up = ((y * 3 + t * 40) % 9) < 2;
      c.fillStyle = nukeCol(heat * (1.2 - k) * 1.1, up ? .35 : .55); c.fillRect(Math.round(x - w / 2), y, Math.round(w), 1);
      if (heat > .1 && hash2(y, Math.floor(t * 12), seed) < heat * .4) { c.fillStyle = '#ffd070'; c.fillRect(Math.round(x - w / 4), y, Math.max(1, Math.round(w / 2)), 1); }
    }
    // condensation ring round the stem (the 'Wilson cloud'), a pale ring that billows out then evaporates
    if (t > 1.2 && t < 7) { const k = (t - 1.2) / 5.8, rr = 8 + k * 26; c.globalAlpha = (k < .2 ? k / .2 : 1 - (k - .2) / .8) * .55 * fade; c.strokeStyle = '#f4f8ff'; c.lineWidth = 3; c.beginPath(); c.ellipse(x, gy - capH * .45, rr, rr * .3, 0, 0, TAU); c.stroke(); }
    // toroidal cap: a ring of billows, each rolling up the outside, inward over the top and down the middle
    c.globalAlpha = .95 * fade;
    const N = 30, roll = t * 1.3, lumps = [];
    for (let i = 0; i < N; i++) {
      const a = i / N * TAU + seed * .01, ph = roll + i * .9 + hash2(i, 1, seed) * 3, tr = capR * .32;
      const ring = capR * .62 + Math.cos(ph) * tr, h = Math.sin(ph) * tr;
      const lx = x + Math.cos(a) * ring, ly = cy + Math.sin(a) * ring * .36 - h * .7, r = capR * (.24 + .08 * hash2(i, 5, seed));
      lumps.push({ lx, ly, r, front: Math.sin(a), top: Math.sin(ph) });
    }
    lumps.sort((p, q) => p.front - q.front);   // back of the ring first
    for (const L of lumps) { c.fillStyle = nukeCol(heat * (.8 + .4 * L.top), L.top > 0 ? 0 : .7); c.beginPath(); c.arc(L.lx, L.ly, L.r, 0, TAU); c.fill(); }
    // the cap's crown, and the fireball still glowing in its belly
    c.fillStyle = nukeCol(heat * .9, .1); c.beginPath(); c.ellipse(x, cy - capR * .16, capR * .5, capR * .26, 0, 0, TAU); c.fill();
    const glow = clamp(1 - t / 11, 0, 1); if (glow > 0) { c.globalAlpha = glow * .85 * fade; c.fillStyle = nukeCol(.75 * glow + .1, 0); c.beginPath(); c.ellipse(x, cy + capR * .12, capR * .32, capR * .14, 0, 0, TAU); c.fill(); }
    c.globalAlpha = 1; c.restore();
  }
}

// ------------------------------ F-19 Ghostrider ------------------------------
// how dangerous a ground unit is: bosses first, then heavy armour, Shilkas (they shield the column from air
// strikes), anything close to breaking through, and the toughest survivors
function f19Danger(e) {
  const prog = e.P ? e.d / e.P.len : 0;
  return (e.def.boss ? 9e4 : 0) + e.arm * 900 + (e.type === 'shilka' || SAM_KINDS[e.type] ? 1200 : e.type === 'grad' && !e.empty ? 1400 : e.type === 'r145' ? 900 : 0) + e.hp * .8 + prog * 1500;
}
function f19Targets(n, skip = []) {
  return G.enemies.filter(e => e.alive && !e.air && !e.para && e.vis !== false && !skip.includes(e)).sort((a, b) => f19Danger(b) - f19Danger(a)).slice(0, n);
}
// Ghost One needs no aiming: it picks the four most dangerous ground units anywhere on the map,
// flies a line over them and puts one laser-guided bomb on each
function castF19() {
  const A = abil('f111'), tg = f19Targets(A.bombs);
  if (!tg.length) { RADIO.say('GHOST 1', 'Ghost One. Nothing down there worth the bombs. Call us when the heavy stuff shows.', { col: '#a0a8b8', pri: 1, key: 'f19none', gap: 8 }); return false; }
  const cx = tg.reduce((s, e) => s + e.x, 0) / tg.length, cy = tg.reduce((s, e) => s + e.y, 0) / tg.length, a = (Math.random() < .5 ? 0 : Math.PI) + rand(-.4, .4);
  G.air.push({ k: 'f19', tx: cx, ty: cy, ux: Math.cos(a), uy: Math.sin(a), p: -1300, spd: 560, dropped: false, A, kills: 0, tgs: tg });
  G.abil.f111 = A.cd; AU.jet(cx - Math.cos(a) * 600, cx + Math.cos(a) * 600, 1.4); // barely heard
  const nm = tg.map(e => e.def.boss ? 'the command tank' : EDEF[e.type].name.split(' ')[0]);
  RADIO.say('GHOST 1', pick([`Ghost One. You did not hear from me. Lasing your four worst problems: ${nm.join(', ')}.`, `Ghost One is in the area. Targets picked: ${nm.join(', ')}. Nobody will see us come or go.`]), { col: '#a0a8b8', pri: 2 });
  for (const e of tg) floater(e.x, e.y - 26, 'LASED', '#ff4a3a', 2.4, 16);
  return true;
}
function updF19(a, dt) {
  a.p += a.spd * dt; a.x = a.tx + a.ux * a.p; a.y = a.ty + a.uy * a.p; a.ang = Math.atan2(a.uy, a.ux);
  if (!a.dropped && a.p >= -a.spd * 1.1) {
    a.dropped = true; const poor = ['fog', 'storm', 'blizzard', 'rain', 'snow'].includes(G.wx);
    let tg = a.tgs.filter(e => e.alive); tg = tg.concat(f19Targets(a.A.bombs - tg.length, tg));   // anything already dead is swapped for the next worst
    for (let i = 0; i < Math.min(a.A.bombs, tg.length); i++) {
      const e = tg[i], miss = poor && Math.random() < (G.wx === 'rain' || G.wx === 'snow' ? .15 : .4), d = dist(a.x, a.y, e.x, e.y);
      G.proj.push({ k: 'lgb', x0: a.x + rand(-4, 4), y0: a.y, x: a.x, y: a.y, z: 60, t: -i * .25, T: 1.3 + d / 650, tg: e, x1: e.x, y1: e.y, miss, dmg: a.A.dmg, lx: a.x, ly: a.y, owner: { strike: a } });
    }
    if (poor) RADIO.say('GHOST 1', 'Laser is struggling through this muck. Some of these will go long.', { col: '#a0a8b8', pri: 1 });
  }
  if (a.p > 1300) { RADIO.say('GHOST 1', a.kills ? `Ghost One egressing. ${a.kills} destroyed. This conversation never happened.` : 'Ghost One egressing. No confirmed kills.', { col: '#a0a8b8', pri: 1 }); return false; }
  return true;
}
function updLGB(p, dt) {
  p.t += dt; if (p.t < 0) { p.x0 = p.x; p.y0 = p.y; return true; }
  if (p.tg && p.tg.alive && !p.miss) { p.x1 = p.tg.x; p.y1 = p.tg.y; }
  if (p.miss && !p.mo) { p.mo = true; const a = Math.random() * TAU; p.x1 += Math.cos(a) * rand(30, 55); p.y1 += Math.sin(a) * rand(25, 45); }
  const f = Math.min(1, p.t / p.T), e = f * f; p.x = lerp(p.x0, p.x1, f); p.y = lerp(p.y0, p.y1, f); p.z = 60 * (1 - e);
  if (f < 1) return true;
  LASTBY = p.owner;
  if (p.tg && p.tg.alive && !p.miss) hurt(p.tg, p.dmg, 'AT', 'f19');
  splash(p.x1, p.y1, 32, 220, 'HE', 'f19');
  LASTBY = null;
  FX.explode(p.x1, p.y1, 1.35, { metal: true });
  return false;
}
HINT_TXT.stealth = ['F-19 Ghostrider', 'The F-111 call-in can now be upgraded (the + button) to the F-19 Ghostrider: no aiming needed. It finds the four most dangerous ground units anywhere on the map and puts a laser-guided bomb on each, ignoring Shilka cover.'];
