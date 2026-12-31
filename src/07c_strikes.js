// ---------------------------------------------------------------------------
// HEAVY STRIKES: B-52 Arc Light carpet bombing, B-1B tactical nuclear strike,
// AC-130H Spectre gunship orbit
// ---------------------------------------------------------------------------
/* a strike line: down the nearest road when one is within snapD, otherwise straight across the map, west to east */
function strikeLine(x, y, snapD) {
  const nr = nearestRoad(x, y); let cx = x, cy = y, ux = 1, uy = 0;
  if (nr.d <= snapD) { cx = nr.x; cy = nr.y; ux = Math.cos(nr.ang + Math.PI); uy = Math.sin(nr.ang + Math.PI); }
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
  RADIO.say('ARC LIGHT', pick(['Arc Light cell, three BUFFs at thirty thousand. Bombs in sixty seconds... make that twenty.', 'Cell of three inbound on your box.']), { col: '#d0c090', pri: 2 });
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
  RADIO.say('BONE 1', 'Bone One-One, weapon is armed and we are on the run in. Impact in seconds. All friendly units, take cover.', { col: '#d0d0d8', pri: 2 });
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
/* everyone of ours who is not in a position: specialists, sniper teams, the howitzer, jeeps and engineers on the road die like the infantry */
function atomOurs(x, y, r) {
  opBlast(x, y, r, 1e5); snipBlast(x, y, r, 1e5); lynxBlast(x, y, r, 1e5); howBlast(x, y, r, 1e5);
  for (const j of G.jeeps || []) if (j.alive && dist(j.x, j.y, x, y) < r) killJeep(j);
  for (const en of G.engs || []) if (en.alive && !en.gone && dist(en.x, en.y, x, y) < r) { en.alive = false; en.gone = true; if (en.home) { en.home.engLost = (en.home.engLost || 0) + 1; en.home.engCd = Math.max(en.home.engCd || 0, 12); } }
}
function detonateNuke(x, y) {
  const A = ABIL_LV.f111.st.find(s => s.nuke);
  G.flash = 1.4; G.shake = 40; if (AU.nuke) AU.nuke(x, y);
  G.lives = Math.max(0, G.lives - 5); G.breachT = 1.5;   // a nuclear strike on a West German town: 5 lives
  if (G.lives <= 0) { G.nukeDeath = true; setTimeoutG(1.2, () => RADIO.say('DELTA 6', "It's been a miserable freakin' war. Delta Six out.", { col: '#ff8a6a', pri: 3 })); } livesFloater(5, 2); floater(x, y - 120, '5 LIVES: CIVILIAN CASUALTIES', '#ffb0a0', 3.5, 22); G.nukes = G.nukes || []; G.nukes.push({ x, y, t: 0, shock: 0, R2: A.r2, swept: new Set() });
  LASTBY = { strike: { k: 'b1', noBonus: true } }; // nuclear kills pay bounties but no strike bonus
  for (const e of G.enemies) { if (!e.alive) continue; const d = dist(e.x, e.y, x, y); if (d <= A.r) hurt(e, 1e6, 'AT', 'nuke'); else if (d <= A.r2) hurt(e, 700 * (1 - (d - A.r) / (A.r2 - A.r)) + 60, 'AT', 'nuke'); }
  LASTBY = null;
  for (const a of G.air) if (a.k === 'an12' && !a.down && dist(a.x, a.y, x, y) < A.r2) hurtPlane(a, 1e6);
  // our own people
  let lost = 0, hit = 0;
  for (const so of friendlySoldiers()) if (dist(so.x, so.y, x, y) < A.r2) killSoldier(so);
  atomOurs(x, y, A.r2);
  const was = G.towers.slice();
  for (const t of G.towers.slice()) {
    const d = dist(t.x, t.y, x, y);
    if (d < 120) { lost++; blastTower(t, 'our own nuclear strike', 1.6); }
    else if (d < A.r2) { hit++; t.supT = Math.max(t.supT || 0, 18); }
  }
  hotSites(was);
  // the blast itself
  FX.explode(x, y, 4, { metal: false }); setTimeoutG(.1, () => FX.explode(x + rand(-40, 40), y + rand(-30, 30), 3));
  FX.light(x, y, 900, 2.5, 'hot', 1); FX.light(x, y, 600, 5, 'warm', 1);
  FX.add({ k: 'rg', x, y, r0: 20, r1: A.r2 * 1.5, life: 1.4, col: '#fff6d8', layer: 0 }); FX.add({ k: 'rg', x, y, r0: 10, r1: A.r * 1.2, life: .8, col: '#ffffff', layer: 0 });
  FX.scorch(x, y, 95); FX.debris(x, y, 60, { pow: 2.6, burnP: .8 });
  for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * A.r; TF.ignite(x + Math.cos(a) * r, y + Math.sin(a) * r, 2); }
  AMB.scare(x, y, 8, true);
  AU.explosion(x, 3); AU.explosion(x, 3); if (AU.ctx) { AU.noiseHit({ x, buf: AU.brown, type: 'lowpass', f: 140, dec: 6, gain: 2.2, pri: true, rev: .8 }); AU.noiseHit({ x, buf: AU.brown, type: 'lowpass', f: 60, dec: 9, gain: 1.6, pri: true, delay: .4, rev: .9 }); }
  setTimeoutG(2.5, () => RADIO.say('cmd', lost ? `Detonation confirmed. We lost ${lost} position${lost > 1 ? 's' : ''} near ground zero.` : 'Detonation confirmed. Ground zero is... gone. Nothing is moving out there.', { col: '#ff8a6a', pri: 2 }));
  if (hit) setTimeoutG(4, () => RADIO.say('scout', 'We are blind and deaf out here. Give us a minute to get the guns back up.', { pri: 1 }));
}
function updNukes(dt) {
  if (G.flash > 0) G.flash = Math.max(0, G.flash - dt * 2.8);   // white for a moment, clear within half a second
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
    if (on) LAB.map('SPECTRE', a.cx, a.cy - a.r - 12, 15, '#c8ffd0', FH, 2);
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
  G.abil.para = A.cd; AU.prop(-200, x, 5);
  RADIO.say('SPECTRE', pick(['Spectre is inbound, on station in thirty seconds. Mark your target.', 'Spectre two-one checking in. We see your hot spots. Rolling in to the orbit.']), { col: '#c0c8d0', pri: 2 });
  return true;
}
function updSpectre(a, dt) {
  const ox = a.cx + Math.cos(a.th) * a.R, oy = a.cy + Math.sin(a.th) * a.R * .8;
  if (a.st === 'in') {
    const d = dist(a.x, a.y, ox, oy), ang = Math.atan2(oy - a.y, ox - a.x); if (d > 300) a.nearT = 0; else a.nearT = (a.nearT || 0) + dt;
    a.ang = turnTo(a.ang, ang, (a.nearT > 3 ? 9 : 1.5) * dt);   // called in by the map's edge, it could circle the start of its orbit for ever and never fire (found 29 Dec): after three seconds close by, turn in hard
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
      if (a.c20 <= 0) { a.c20 = .06; const e = pick(air.length ? air : soft.length ? soft : tg); const ex = e.x + rand(-5, 5), ey = e.y - (e.air ? e.z : 0) + rand(-5, 5); FX.tracer(gx, gy, ex, ey, trN()); hurt(e, 9, 'AP', 'gun'); if (!e.air) FX.puffDust(ex, ey, 1, .4); Math.random(); /* keeps the battle's dice where they were */ AU.buzzOn('ac20', a.x); }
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

// ---- the mushroom cloud: shaded billows on one rolling ring. It is worked out from n.t alone, so it never touches the
// game's dice. The cloud is painted on its own canvas about 12 times a second (faster while the fireball grows), a slice
// a frame when zoomed in, and copied from there; the light on the ground and the shock front are drawn live. ----
const NKC = [
  ['#ffc860', '#ffe08a', '#fff0b8', '#fffae0', '#ffffff'], ['#e8781e', '#ffa030', '#ffc650', '#ffe28a', '#fff6d0'],
  ['#a8381a', '#d85c22', '#f88a30', '#ffb44c', '#ffd880'], ['#5c241a', '#8a3820', '#b8562a', '#dc7c3c', '#f0a45c'],
  ['#3e2622', '#5c382e', '#7e4e3a', '#a06c4e', '#c0906c'], ['#3c342e', '#564a40', '#746556', '#968470', '#b8a68c'],
  ['#46403a', '#625850', '#82766a', '#a49686', '#c8baa6'], ['#5a4232', '#7a5c44', '#9c7a5a', '#be9a74', '#dcbc94']].map(r => r.map(h => hexc(h)));   // white-hot to grey-brown; the last is lifted earth
const NK = { puffs: new Map(), shapes: new Map(), bytes: 0, pics: new WeakMap(), clear() { this.puffs.clear(); this.shapes.clear(); this.bytes = 0; this.pics = new WeakMap(); } };
const nkSize = R => R <= 6 ? Math.max(1, Math.round(R)) : Math.round(6 * Math.pow(1.13, Math.round(Math.log(R / 6) / Math.log(1.13))));   // billows come in steps of an eighth, so few have to be made
const nkS = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
/* one billow, lit from the upper left, in five flat tones with a dithered step between them. h is the colour row, dark 0 to 1.5 */
function nkPuff(h, R, v, dark) {
  const key = ((R * 8 + h) * 4 + v) * 4 + dark * 2; let cv = NK.puffs.get(key); if (cv) return cv;
  const S = R * 2 + 3, o = R + 1, sk = R * 4 + v; let L = NK.shapes.get(sk);
  if (!L) {
    L = new Float32Array(S * S).fill(NaN);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const dx = (x - o) / R, dy = (y - o) / R, a = Math.atan2(dy, dx), d = Math.hypot(dx, dy) / (.9 + .07 * Math.sin(a * 5 + v * 2.1) + .05 * Math.sin(a * 9 + v * 4.7)); if (d > 1) continue;
      L[y * S + x] = (-dx * .5 - dy * .62 + Math.sqrt(1 - d * d) * .6 + (R > 5 ? .16 * Math.sin(dx * 6 + v * 3) * Math.sin(dy * 6.5 + v * 5) : 0)) * 2.3 + 1.75 + ((x + y) & 1 ? .22 : -.22);
    }
    NK.shapes.set(sk, L); NK.bytes += S * S * 4;
  }
  const pm = new PM(S, S), C = NKC[h]; for (let k = 0; k < L.length; k++) if (L[k] === L[k]) pm.d[k] = C[clamp(Math.floor(L[k] - dark * 1.15), 0, 4)];
  cv = pm.canvas(); NK.puffs.set(key, cv); NK.bytes += S * S * 4; return cv;
}
/* a pale ring of vapour, dithered: half -1 is the back of it, 1 the front, 0 all the way round */
function nkVapour(c, D, cx, cy, rx, ry, a, half) {
  const x0 = Math.floor((cx - rx) * D), y0 = Math.floor((cy - ry) * D), W = Math.ceil(rx * 2 * D) + 2, H = Math.ceil(ry * 2 * D) + 2, pm = new PM(W, H), col = hexc('#f2f6fc');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (x + x0 + .5) / D - cx, dy = (y + y0 + .5) / D - cy; if (half * dy > ry * .15) continue; const w = (1 - Math.hypot(dx / rx, dy / ry)) * rx; if (w < 0 || w > 5) continue;
    if ((((x + x0) * 7 + (y + y0) * 13) % 16 + 16) % 16 / 16 < a * .4 * (1 - w / 5)) pm.d[y * W + x] = col;
  }
  c.drawImage(pm.canvas(), x0 / D, y0 / D, W / D, H / D);
}
const nkRise = t => 14.85 * (1 - Math.exp(-t * 4.2)) + 92 * (1 - Math.exp(-Math.max(0, t - .7) / 2.7));   // height of the middle of the cap, art pixels
const nkOpen = (S, t) => Math.max(1 / 30, (t < 1.6 ? .04 : 1 / 12) * Math.sqrt(S));   // how long one picture of the cloud is shown
/* every billow of the cloud at time t: { x, y, r, h, k, d }, d being the order they are drawn in. Art pixels, from the burst */
function nkCloud(n, S, t) {
  const seed = (n.x * 7 + n.y) | 0, H = (i, k) => hash2(i, k, seed), L = [], gone = nkS(9, 27, t), blow = Math.pow(Math.max(0, t - 5), 1.25) * .012, old = t > 11 ? 6 : 5;
  const put = (x, y, z, r, h, k, d) => { if (r * S > .8) L.push({ x: x * S, y: (y - z) * S, r: r * S, h, k, d }); };
  /* base surge: the dirty skirt that rolls out along the ground */
  if (t > .7 && t < 15) {
    const k = nkS(.7, 8, t), th = 1 - nkS(7, 15, t);
    for (let i = 0; i < 64; i++) { const q = i / 64 * TAU + H(i, 6) * .3, lay = i % 3, rr = 16 + (38 + 14 * H(i, 7)) * Math.sqrt(k) - lay * 6, y = Math.sin(q) * rr * .55; put(Math.cos(q) * rr, y, 2 + lay * 3 + 2 * Math.sin(t * 2 + i), (4 + 5 * H(i, 8)) * nkS(.7, 2, t) * th, t < 2.2 ? 4 : 7, Math.sin(q) < 0 ? 1 : Math.round(1 - Math.cos(q)) / 2, y); }
  }
  /* one ring of billows: at first it has no hole, so it is the fireball; then it opens, lifts and rolls */
  const open = nkS(1, 4.2, t), fr = 27 * (1 - Math.exp(-t * 4.2)), sp = 1 + .22 * nkS(4, 20, t), maj = open * 30 * sp, min = lerp(fr, 16.5 * sp, open), cz = nkRise(t), cool = t < .8 ? 0 : (t - .8) / 1.55, roll = 2.72 * Math.log(1 + t), NA = 22, NB = 9;
  for (let i = 0; i < NA; i++) for (let j = 0; j < NB; j++) {
    const id = i * NB + j, q = (i + (j % 2) * .5) / NA * TAU + H(id, 1) * .2, p = j / NB * TAU - roll + H(id, 2) * .5, cp = Math.cos(p), sn = Math.sin(p), rad = maj * (1 + .2 * Math.sin(q * 3 + seed) * open + .12 * (H(id, 9) - .5)) + cp * min, zz = cz + sn * min * lerp(1, .82, open), y = Math.sin(q) * rad * .42;
    const heat = cool - (1 - cp) * .75 * open - (1 - sn) * .35 * open + (H(id, 10) - .5) * 1.1, die = clamp(1.25 - gone * (1.25 + .9 * H(id, 11)), 0, 1);
    put(Math.cos(q) * rad + blow * zz, y, zz, min * (.42 + .16 * H(id, 12)) * die, clamp(Math.round(heat), 0, old), Math.round(clamp(.55 * (1 - sn) + .55 * Math.cos(q) * rad / (maj + min) - .35 + .3 * open, 0, 1.5) * nkS(.6, 3, t) * 2) / 2, y + sn * min * .5 + 6);
  }
  /* the crown, so the ring reads as a dome from above */
  if (t > 1.6) for (let i = 0; i < 20; i++) { const q = i * 2.4, rr = Math.sqrt(i / 20) * maj * .95, z = cz + min * (.62 - .25 * i / 20) + Math.sin(t + i), die = clamp(1.25 - gone * (1.3 + .8 * H(i, 13)), 0, 1); put(Math.cos(q) * rr + blow * z, Math.sin(q) * rr * .42, z, 11 * nkS(1.6, 3.6, t) * sp * (.8 + .4 * H(i, 14)) * die, clamp(Math.round(cool - .4 + H(i, 15)), 0, old), 0, 14 + Math.sin(q) * 8); }
  /* the stem: earth and fire sucked up into the cap */
  if (t > .9) {
    const top = cz - min * .4, gr = nkS(.9, 2.4, t), th = 1 - nkS(8, 20, t);
    for (let i = 0; i < 58; i++) { const k = (i / 58 + .825 * Math.log(1 + t)) % 1, z = k * top * gr, w = (6.5 + 11 * Math.pow(1 - k, 3) + 6 * Math.pow(k, 4)) * (.55 + .45 * nkS(1, 5, t)), q = i * 2.4 + t * .7; put(Math.cos(q) * w * .62 + blow * z, Math.sin(q) * w * .25, z, w * (.52 + .22 * H(i, 16)) * th, clamp(Math.round(cool * .95 + (1 - k) * .9 - .5 + (H(i, 17) - .5) * 1.4), 0, k < .35 && t > 5 ? 7 : 5), Math.cos(q) > .3 || Math.sin(q) < 0 ? 1 : 0, Math.sin(q) * 2 + (k > .85 ? -6 : 0)); }
  }
  return { L: L.sort((a, b) => a.d - b.d), cz: cz * S, top: (cz + min * .55) * S, rx: (min + maj + 6) * S, ry: (min * .9 + 5) * S };
}
/* paints one picture of the cloud, pausing often enough to be spread over several frames */
function* nkPaint(n, S, t, P, view) {
  const D = P.D, c = P.cx, C = nkCloud(n, S, t), X = n.x / 2, Y = n.y / 2; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, P.cv.width, P.cv.height); c.setTransform(D, 0, 0, D, -P.x * D, -P.y * D); c.imageSmoothingEnabled = false;
  const vc = nkS(1.1, 1.6, t) * (1 - nkS(2.4, 4, t)), vs = nkS(2.4, 3.2, t) * (1 - nkS(5, 8, t)), collar = half => nkVapour(c, D, X, Y - C.cz * .52, (16 + (t - 2.4) * 5) * S, (5 + (t - 2.4) * 1.5) * S, vs, half);
  if (vs > .02) collar(1); yield;
  let i = 0; for (const p of C.L) {
    const R = nkSize(p.r * D), r = R / D, x = X + p.x, y = Y + p.y; if (view && (x + r < view[0] || x - r > view[2] || y + r < view[1] || y - r > view[3])) continue;
    const q = nkPuff(p.h, R, (p.r * 97 | 0) % 3, p.k), W = R * 2 + 3; c.drawImage(q, Math.round(x * D - R - 1) / D, Math.round(y * D - R - 1) / D, W / D, W / D); if ((++i & 15) === 0) yield;
  }
  if (vs > .02) collar(-1); if (vc > .02) nkVapour(c, D, X, Y - C.top, C.rx, C.ry, vc, 1);
}
function drawNukes(c) {
  if (!G.nukes) return;
  const fine = c === HD.c, D = fine ? HD.d : 1; c.globalAlpha = 1;
  for (const n of G.nukes) {
    const S = n.s || 1, t = n.t / Math.sqrt(S), X = n.x / 2, Y = n.y / 2; if (t > 28) continue;
    /* the light it throws on the ground, in flat steps */
    const glow = Math.exp(-t / 3.2) * nkS(0, .15, t);
    if (glow > .03) { c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 5; i > 0; i--) { const r = i * S * (.7 + .3 * glow); c.globalAlpha = glow * .16; c.fillStyle = i > 3 ? '#a03c10' : i > 1 ? '#e07020' : '#ffd080'; c.beginPath(); c.ellipse(X, Y, 34 * r, 25 * r, 0, 0, TAU); c.fill(); } c.restore(); }
    /* the shock front: a bright edge with a rolling wall of dust behind it */
    if (n.shock && n.t < 1.6) {
      const a = 1 - n.t / 1.6, R = n.shock / 2, N = Math.min(90, Math.round(R * 1.1)), seed = (n.x * 7 + n.y) | 0;
      c.globalAlpha = a * .9; c.strokeStyle = '#fffdf0'; c.lineWidth = 1 + a; c.beginPath(); c.ellipse(X, Y, R, R * .85, 0, 0, TAU); c.stroke(); c.globalAlpha = a * .3; c.fillStyle = '#fff4d8'; c.beginPath(); c.ellipse(X, Y, R, R * .85, 0, 0, TAU); c.ellipse(X, Y, R * .86, R * .73, 0, 0, TAU); c.fill('evenodd'); c.globalAlpha = 1;
      for (let i = 0; i < N; i++) { const q = (i + hash2(i, 3, seed) * .8) / N * TAU, rr = R - 5 - hash2(i, 4, seed) * 9, r = nkSize((2 + hash2(i, 5, seed) * 4) * (.4 + a * .7) * Math.sqrt(S) * D), p = nkPuff(7, r, i % 3, 1), w = (r * 2 + 3) / D; p.fine = true; c.drawImage(p, hdSnap(X + Math.cos(q) * rr - w / 2), hdSnap(Y + Math.sin(q) * rr * .85 - 2 - w / 2), w, w); }
    }
    /* the cloud: b.now is the picture on show, b.next the one being painted */
    let b = NK.pics.get(n); if (!b) NK.pics.set(n, b = { now: null, next: null, job: null });
    if (b.job && b.next.D !== D) b.job = null;
    if (!b.job && (!b.now || b.now.D !== D || t < b.now.t || t - b.now.t >= nkOpen(S, t))) {
      const P = b.next && b.next.D === D ? b.next : (() => { const x = Math.floor(X - 78 * S), y = Math.floor(Y - 150 * S), cv = mkCanvas(Math.ceil(200 * S) * D, Math.ceil(196 * S) * D); cv.fine = true; return { cv, cx: cv.getContext('2d'), x, y, D }; })();
      if (NK.bytes > 16e6) { NK.puffs.clear(); NK.shapes.clear(); NK.bytes = 0; }
      P.t = t; b.next = P; const V = fine && HD.cur; b.job = nkPaint(n, S, t, P, V ? [V.x0 - 20, V.y0 - 20, V.x0 + V.w + 20, V.y0 + V.h + 20] : null);
    }
    if (b.job) { const end = b.now && fine ? performance.now() + 4 : Infinity; let r; do r = b.job.next(); while (!r.done && performance.now() < end); if (r.done) { const o = b.now; b.now = b.next; b.next = o; b.job = null; } }
    if (b.now) { const P = b.now; c.drawImage(P.cv, P.x, P.y, P.cv.width / P.D, P.cv.height / P.D); }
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
