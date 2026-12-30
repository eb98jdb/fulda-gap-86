// ---------------------------------------------------------------------------
// MORE SOVIET UNITS: the BRDM-2 AT-5 Spandrel carrier (halts out of range and
// fires wire-guided missiles at your positions), the BMD-1 airborne fighting
// vehicle dropped by An-12 under clusters of parachutes, FROG-7 and Scud-B
// tactical missile strikes with a ten-second warning, and Soviet naval infantry
// landed from Aist hovercraft on the Baltic coast.
// ---------------------------------------------------------------------------
Object.assign(EDEF, {
  at5: { name: 'BRDM-2 AT-5 Spandrel', hp: 150, spd: 58, arm: 1, bounty: 22, lives: 1, block: 'yes', dps: 3, r: 11 },
  bmd: { name: 'BMD-1 Airborne IFV', hp: 170, spd: 54, arm: 1, bounty: 18, lives: 1, block: 'yes', dps: 9, r: 10 },
  aist: { name: 'Aist hovercraft', hp: 900, spd: 70, arm: 1, bounty: 60, lives: 0, block: 'no', dps: 0, r: 24 },
});
Object.assign(THREAT, {
  at5: 'Tank-destroyer scout car. It halts well outside your range and fires five wire-guided Spandrel missiles at your positions. Smoke spoils them.',
  bmd: 'Airborne fighting vehicle, dropped by An-12 under a cluster of parachutes behind your line. Shoot it down on the way or meet it on the road.',
  aist: 'Air-cushion landing craft. It runs up the beach and puts PT-76s and naval infantry ashore behind your line, then goes back to sea.',
});
Object.assign(NAME1, { at5: 'a Spandrel carrier', bmd: 'a BMD', aist: 'a hovercraft' });
Object.assign(SHORT, { at5: 'AT-5', bmd: 'BMD-1', aist: 'Aist' });
Object.assign(PLURAL, { at5: 'Spandrel carriers', bmd: 'BMDs', aist: 'hovercraft' });
Object.assign(INTEL_SHORT, { at5: 'AT-5', bmd: 'BMD', aist: 'HOVER' });
Object.assign(ENEMY_INFO, {
  at5: { title: '9P148 Konkurs (BRDM-2 with AT-5 Spandrel)', weap: '5 × 9M113 wire-guided missiles, range 4 km', weak: 'Thin armour, wheeled. Anything hurts it. Smoke makes its missiles miss.' },
  bmd: { title: 'BMD-1 airborne fighting vehicle', weap: '73mm 2A28 Grom, AT-3 Sagger, 7.62mm PKT, 4 paratroopers', weak: 'Aluminium armour. Easy to kill, and easiest of all under its parachutes.' },
  aist: { title: 'Project 1232.1 "Aist" air-cushion landing craft', weap: '2 × twin 30mm AK-230, carries 2 PT-76s and a naval infantry platoon', weak: 'Big and slow on the beach. Artillery and Tank-Hunters can reach it while it unloads.' },
});
Object.assign(SIGHT, {
  at5: 'BRDMs with missile rails up top! Spandrel carriers, they will stand off and shoot!',
  bmd: 'Vehicles under parachutes! They are dropping armour!',
  aist: 'Hovercraft coming in off the sea! Naval infantry!',
});
Object.assign(JFIRE, { at5: { r: 120, cd: [.8, 1.1], dmg: 5, mg: true }, bmd: { r: 170, cd: [2, 2.6], dmg: 40, gun: true } });
Object.assign(TFIRE, { bmd: { r: 170, dmg: 7, gun: 1 } });
Object.assign(WHEELED, { at5: 1 });
Object.assign(TRACKED, { bmd: 1 });
Object.assign(THREAT_PTS, { at5: 6 }); Object.assign(SPACING, { at5: [2.5, 3.6] });
HINT_TXT.at5 = ['AT-5 Spandrel', 'Spandrel carriers halt beyond your range and fire wire-guided missiles at your positions, five each. Smoke makes them miss; artillery and air strikes can reach them where they stand.'];
HINT_TXT.bmd = ['Air-dropped armour', 'An-12s are dropping BMD-1 fighting vehicles behind your line. Air defence can kill them under their parachutes; on the ground they are thin-skinned.'];
HINT_TXT.frogIntro = ['Soviet missiles', 'From now on the Soviets can fire a tactical missile at one of your positions. A red ring will show where, ten seconds before it lands. You cannot sell a position it is about to hit: ride it out and repair.'];
HINT_TXT.frog = ['Missile strike', 'A Soviet tactical missile is inbound on one of your positions: the red ring shows where. You have ten seconds. You cannot sell a position it is about to hit: ride it out and repair.'];
HINT_TXT.hover = ['Hovercraft landing', 'Soviet naval infantry are coming ashore from Aist hovercraft behind your line. The PT-76s and riflemen head for the nearest road. Hit the hovercraft on the beach while it unloads.'];

// ------------------------------------ sprites ------------------------------------
function hullAT5(ph) { // BRDM-2 with the 9P148 launcher: no turret, a raised box of five missile tubes wider than the hull
  const L = 16, W = 7, m = 2, pm = new PM(L + 4, W + 6), B = PAL.ol2, o = 1;
  const wl = (x, y) => { pm.rect(x, y, 3, 1, ((x + ph) & 1) ? PAL.wheel : PAL.trk2); pm.set(x + 1, y, PAL.trk3); };
  wl(m + 2, m + o); wl(m + 10, m + o); wl(m + 2, m + o + W - 1); wl(m + 10, m + o + W - 1);
  pm.poly([[m + .5, m + o + 1], [m + L - 5, m + o + 1], [m + L - .2, m + o + 2.4], [m + L - .2, m + o + W - 2.4], [m + L - 5, m + o + W - 1], [m + .5, m + o + W - 1]], camoSov(41, B));
  pm.rect(m + L - 3, m + o + 2, 2, 1, PAL.glass); pm.rect(m + L - 3, m + o + W - 3, 2, 1, PAL.glass);
  for (let x = m + 1; x < m + 4; x += 2) pm.rect(x, m + o + 2, 1, W - 4, PAL.old);
  // the launcher box overhangs both sides; five tubes, their muzzles pale against the dark rack
  pm.rect(m + 4, m - 1 + o, 9, W + 2, hexc('#2e3420'));
  for (let i = 0; i < 5; i++) { const y = m + o + i * 1.6 - .2, yy = Math.round(y); pm.line(m + 5, yy, m + 12, yy, i % 2 ? hexc('#6e7c4a') : hexc('#82905a')); pm.set(m + 13, yy, hexc('#d8d4b0')); pm.set(m + 5, yy, hexc('#3a4228')); }
  pm.set(m + L - 1, m + o + 2, hexc('#d8d4b0')); pm.set(m + L - 1, m + o + W - 3, hexc('#d8d4b0'));
  return finish(pm);
}
function hullBMD(ph) { // BMD-1: small, low, the VDV's lighter green, a sharp wedge bow and the turret well forward
  const L = 14, W = 8, m = 2, pm = new PM(L + 4, W + 4), B = hexc('#5e6e3a');
  tracks(pm, m, m + L - 2, m, 2, ph); tracks(pm, m, m + L - 2, m + W - 2, 2, ph);
  pm.poly([[m + .5, m + 1.5], [m + L - 4, m + 1.5], [m + L, m + W / 2], [m + L - 4, m + W - 1.5], [m + .5, m + W - 1.5]], camoSov(43, B));
  pm.line(m + L - 4, m + 2, m + L - 1, m + W / 2, clight(B, .2));                                          // the wedge's lit edge
  for (let x = m + 1; x < m + 5; x += 2) pm.rect(x, m + 3, 1, W - 6, PAL.old);
  pm.rect(m + 4, m + 2, 2, 1, hexc('#2a2e20')); pm.rect(m + 4, m + W - 3, 2, 1, hexc('#2a2e20'));            // troop hatches
  pm.set(m + L - 2, m + 3, hexc('#d8d4b0')); pm.set(m + L - 2, m + W - 4, hexc('#d8d4b0'));
  return finish(pm);
}
function turretBMD() { // the BMP-1's cone turret: 73mm Grom with a Sagger rail above it
  const R = 11, pm = new PM(2 * R + 1, 2 * R + 1), c = R + .5, B = PAL.ol2;
  pm.ell(c, c, 3.2, 3, camoSov(45, B)); pm.ell(c + .6, c - .4, 1.6, 1.4, clight(B, .1));
  for (let x = R + 3; x <= R + 8; x++) pm.set(x, R, PAL.gun); pm.set(R + 8, R, PAL.gunN);
  pm.line(R + 1, R - 2, R + 5, R - 2, hexc('#5e6a44')); pm.set(R + 5, R - 2, PAL.blk);
  return finish(pm);
}
function aistSprite(fr = 0) { // Aist: long hull on a black rubber skirt, two big ducted propellers and twin fins aft, bow ramp, guns fore and aft
  const L = 54, W = 24, cy = 12, pm = new PM(L + 2, W + 2), sk = hexc('#16181a'), skL = hexc('#2c3032'), dk = hexc('#6a7276'), dkL = hexc('#8e969a'), dkD = hexc('#4c5458'), sup = hexc('#b4bcc0'), supD = hexc('#8a9296');
  pm.rect(3, cy - 10, L - 9, 21, sk); pm.ell(L - 6, cy + .5, 6, 10.5, sk); pm.ell(4, cy + .5, 3, 10.5, sk);                 // skirt
  pm.rect(4, cy - 9, L - 10, 19, skL); pm.ell(L - 6, cy + .5, 5, 9.5, skL);
  pm.rect(5, cy - 7, L - 13, 15, dk); pm.rect(5, cy - 7, L - 13, 1, dkL); pm.poly([[L - 8, cy - 7], [L - 2, cy - 3], [L - 2, cy + 4], [L - 8, cy + 8]], dk);   // hull
  pm.rect(L - 6, cy - 2, 4, 5, dkD); for (let y = cy - 1; y <= cy + 2; y++) pm.set(L - 3, y, hexc('#2a2e30'));                 // bow ramp
  pm.rect(18, cy - 3, 16, 7, dkD); for (let x = 20; x < 33; x += 3) pm.line(x, cy - 2, x, cy + 3, hexc('#3a4044'));             // vehicle deck hatch
  pm.rect(34, cy - 6, 9, 13, sup); pm.rect(34, cy - 6, 9, 1, clight(sup, .2)); pm.rect(34, cy + 6, 9, 1, supD); pm.line(42, cy - 5, 42, cy + 5, hexc('#1e2a34'));   // bridge, windows forward
  pm.line(38, cy - 9, 38, cy + 9, hexc('#2a2e30')); pm.rect(37, cy - 2, 3, 2, hexc('#5a6066'));                               // mast and radar
  for (const sd of [-1, 1]) {   // the two great ducted propellers and their rudder fins
    const yc = cy + .5 + sd * 5.5; pm.ell(9, yc, 5, 5, hexc('#2a2e30')); pm.ell(9, yc, 4, 4, hexc('#9aa2a6')); pm.ell(9, yc, 3, 3, hexc('#3a4044'));
    if (fr) { pm.line(7, yc - 2, 11, yc + 2, hexc('#c8ccce')); pm.line(7, yc + 2, 11, yc - 2, hexc('#c8ccce')); } else { pm.line(6, yc, 12, yc, hexc('#c8ccce')); pm.line(9, yc - 3, 9, yc + 3, hexc('#c8ccce')); } pm.set(9, Math.round(yc), hexc('#e8eaea'));
    pm.rect(3, Math.round(yc) - 1, 2, 3, supD);
  }
  for (const [x, y] of [[46, cy - 4], [15, cy - 5]]) { pm.ell(x, y, 1.6, 1.6, hexc('#7e868a')); pm.line(x + 1, y, x + 4, y, PAL.gun); }   // AK-630 mounts
  pm.rect(26, cy + 5, 6, 2, hexc('#e8e4d8')); pm.set(27, cy + 5, hexc('#c83a2a')); pm.set(29, cy + 5, hexc('#c83a2a'));         // pennant number on the side
  pm.set(44, cy - 6, hexc('#c83a2a')); pm.set(44, cy + 7, hexc('#3aa84a'));                                                    // running lights
  return finish(pm, .15, .25);
}
function sov2Sprites(charr) {
  SPR.at5 = { hull: rotSet([hullAT5(0), hullAT5(1)]), wreck: rotSet(charr(hullAT5(0))) };
  SPR.bmd = { hull: rotSet([0, 1, 2].map(hullBMD)), tur: rotSet(turretBMD()), tox: 2, wreck: rotSet(charr(hullBMD(0))), wreckTur: rotSet(charr(turretBMD())) };
  SPR.aist = { hull: rotSet([aistSprite(0), aistSprite(1)], 48), wreck: rotSet(charr(aistSprite()), 48) };
}

// ------------------------------------ AT-5 ------------------------------------
function at5Spawn(e) { e.at5 = { n: 5, cd: rand(2, 5), hold: 0 }; }
function updAT5(e, dt, stopped) {
  const A = e.at5;
  if (e.aimT > 0) {   // laying the launcher on the target
    const t = e.kobraT; e.aimT -= dt;
    if (!G.towers.includes(t)) { e.aimT = 0; return false; }
    if (e.aimT <= 0) {
      const a = Math.atan2(t.y - e.y, t.x - e.x), mx = e.x + Math.cos(a) * 8, my = e.y + Math.sin(a) * 8;
      FX.muzzle(mx, my, a, 1.2); for (let i = 0; i < 5; i++) FX.blob(e.x - Math.cos(a) * 10, e.y - Math.sin(a) * 10, RAMP.smokeL, 2, 5, rand(1, 2), { vx: rand(-20, 20), vy: rand(-20, 20), a: .7 });
      AU.missile(e.x, 'kobra');
      G.proj.push({ k: 'shturm', x: mx, y: my, ox: mx, oy: my, ang: a, spd: 110, acc: 220, max: 230, turn: 2.4, tw: t, life: 7, wire: true }); sovMark(t, 24, 6);   // the guidance wire trails back to the launcher   // slow and wire-guided
      A.n--; A.hold = A.n > 0 ? rand(4, 5.5) : 0; A.cd = A.n > 0 ? 0 : 99;
      if (canSmoke(t) && (t.smokeCd || 0) <= 0 && !smokeCovers(t)) popSmoke(t, true);
      else tsay(t, pick(['Missile launch from that BRDM! Spandrel inbound!', 'ATGM coming at us from way out there!', 'Wire-guided missile, it is tracking us!']), { k: 'at5', gap: 8, pri: 1 });
      HINTS.add('at5', 2);
    }
    return true;
  }
  if (A.hold > 0) { A.hold -= dt; if (A.hold > 0 || A.n <= 0) return A.hold > 0; }
  if (stopped || A.n <= 0 || (A.cd -= dt) > 0) return false;
  const t = sovPick(G.towers.filter(t => !t.lifted && !heavyHidden(t, e.x, e.y) && dist(t.x, t.y, e.x, e.y) < 430 && dist(t.x, t.y, e.x, e.y) > 170), { cls: 'atgm', x: e.x, y: e.y, r: 430, dmg: 24 });
  if (!t) { A.cd = .8; return false; }
  e.kobraT = t; e.aimT = 2.2; return true;
}

// ------------------------------------ BMD drop ------------------------------------
// the An-12 drop code handles the aircraft; this draws a BMD under its cluster of parachutes
function drawBMDChutes(c, e, px, py) {
  for (const [ox, oy] of [[-7, -2], [7, -2], [0, -6]]) c.drawImage(SPR.canopy, Math.round(px - 9 + ox + Math.sin(e.para.sway + ox) * 1.2), Math.round(py - 22 + oy));
  c.strokeStyle = 'rgba(200,200,190,.6)'; c.lineWidth = .5; c.beginPath(); for (const ox of [-9, 0, 9]) { c.moveTo(px + ox, py - 12); c.lineTo(px, py - 2); } c.stroke();
  drawRot(c, SPR.bmd.hull, px, py, e.ang); drawRot(c, SPR.bmd.tur, px, py, e.ang);
}

// ------------------------------------ FROG-7 / Scud ------------------------------------
const FROG = { warn: 10, gap: [80, 115], first: [35, 55] };
function frogKind() { return LV >= 25 ? { name: 'Scud-B', r: 95, k: .62, pers: 150, call: 'Scud' } : { name: 'FROG-7', r: 75, k: .48, pers: 120, call: 'FROG' }; }
function updFrog(dt) {
  if (!G || G.tut || !feat('frog')) return;
  G.frogs = G.frogs || [];
  const active = G.spawning || G.enemies.some(e => e.alive);
  if (G.frogT === undefined) G.frogT = rand(FROG.first[0], FROG.first[1]);
  if (active && G.wave >= 2) G.frogT -= dt;
  if (G.frogT <= 0 && G.towers.length) {
    G.frogT = rand(FROG.gap[0], FROG.gap[1]);
    const blind = sovBlind(), cand = G.towers.filter(t => !t.lifted);
    const t = blind ? pick(cand) : sovPick(cand, { cls: 'arty', dmg: 120, noise: 1 }); if (t && !blind) sovMark(t, 120, FROG.warn + 2);
    if (t) { const K = frogKind(), o = blind ? blindOffset(60, 170) : [rand(-12, 12) * sovAimMul(), rand(-10, 10) * sovAimMul()]; G.frogs.push({ x: clamp(t.x + o[0], 10, WW - 10), y: clamp(t.y + o[1], 10, WH - 10), t: FROG.warn, K, tw: t, said: 0 });
      RADIO.say('KEYHOLE', blind ? `${K.name} launch detected! Without their satellite they are guessing. Impact in ten seconds, somewhere near ${towerCall(t)}!` : `${K.name} launch detected across the border! Impact in ten seconds on ${towerCall(t)}!`, { col: '#ff6a4a', pri: 3 }); AU.alarm(); HINTS.add('frog', 2);
      tsay(t, pick(['Missile inbound on us? Ten seconds? Move it!', 'They are throwing a rocket at us! Everybody down!']), { k: 'frogt', gap: 0, pri: 2 }); }
  }
  for (const f of G.frogs) {
    f.t -= dt;
    const s = Math.ceil(f.t); if (s !== f.said && s > 0 && s <= 5) { f.said = s; floater(f.x, f.y - 40, `IMPACT ${s}`, '#ff5a3a', .9, 20); }
    if (f.t <= 2.6 && !f.whist) { f.whist = true; if (AU.frogIn) AU.frogIn(f.x, 2.6); else AU.whistle(f.x, 1.1); }
    if (f.t <= 0 && !f.hit) {
      f.hit = true; const K = f.K;
      FX.explode(f.x, f.y, K.name === 'Scud-B' ? 3.4 : 2.8, { metal: true }); FX.scorch(f.x, f.y, K.r * .45); FX.light(f.x, f.y, 320, .5, 'hot', 1);
      for (let i = 0; i < 14; i++) { const a = rand(0, TAU), r = rand(10, K.r); FX.blob(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r * .8, RAMP.dust, rand(3, 6), rand(10, 18), rand(1.6, 2.8), { vx: Math.cos(a) * 80, vy: Math.sin(a) * 60, drag: 1.5, a: .75 }); }
      AU.explosion(f.x, 3.2); if (AU.impact16) AU.impact16(f.x, f.y); G.shake = Math.min(24, G.shake + 16);
      for (const t of G.towers.slice()) { const d = dist(t.x, t.y, f.x, f.y); if (d > K.r + 20) continue; syncTowerHp(t); damageTower(t, t.tmax * K.k * (1 - .5 * d / (K.r + 20)), `${K.call} strike`); }
      hurtFriendly(f.x, f.y, K.r, K.pers);
      const tw = f.tw; if (G.towers.includes(tw)) tsay(tw, pick(['We took the missile! Still here, but it is bad!', 'Direct hit! Get the engineers up here!']), { k: 'frogh', gap: 0, pri: 2 });
    }
  }
  G.frogs = G.frogs.filter(f => f.t > -1.5);
}
function drawFrog(c) {
  for (const f of G.frogs || []) {
    if (f.t > 0) {   // the target ring, pulsing faster as it closes
      const k = 1 + Math.floor((FROG.warn - f.t) * 1.2), on = Math.floor(G.t * (2 + k)) % 2 === 0, r = f.K.r / 2, cx = f.x / 2, cy = f.y / 2;
      c.save(); c.fillStyle = `rgba(255,40,20,${on ? .16 : .08})`; c.beginPath(); c.ellipse(cx, cy, r, r * .8, 0, 0, TAU); c.fill();
      c.strokeStyle = on ? 'rgba(255,60,40,.95)' : 'rgba(255,150,80,.7)'; c.lineWidth = 1.5; c.setLineDash([4, 3]); c.lineDashOffset = -G.t * 12; c.beginPath(); c.ellipse(cx, cy, r, r * .8, 0, 0, TAU); c.stroke(); c.setLineDash([]);
      c.fillStyle = 'rgba(255,60,40,.85)'; c.fillRect(Math.round(cx) - 5, Math.round(cy), 11, 1); c.fillRect(Math.round(cx), Math.round(cy) - 5, 1, 11); c.restore();
      if (f.t < 1.1) {   // the missile coming down out of the sky
        const z = f.t / 1.1 * 160, mx = f.x / 2 + z * .35, my = f.y / 2 - z;
        for (let i = 16; i > 0; i--) { const q = i / 16, w = Math.sin(i * 2.4 + f.x) * q * 1.6; animPuff(c, mx + i * 1.05 + 1 + w, my - i * 3 - 2, .8 + q * 2.6, .5 * (1 - q) + .05, '236,232,224'); }   // a thin trail that spreads and fades
        if (frogFine(c, mx, my)) continue;
        c.fillStyle = '#d8dcd4'; c.fillRect(Math.round(mx) - 1, Math.round(my) - 4, 2, 6); c.fillStyle = '#ffd070'; c.fillRect(Math.round(mx) - 1, Math.round(my) - 6, 2, 2);
      }
    }
  }
}

// ------------------------------------ hovercraft ------------------------------------
function hoverPlan() {
  if (G.hoverPlan === undefined) G.hoverPlan = !G.tut && feat('hover') && COAST ? Array.from({ length: LV >= 28 ? 2 : 1 }, (_, i) => ({ wave: randi(3 + i * 4, Math.max(3 + i * 4, WAVES.length - 2)), sent: false })) : null;
  return G.hoverPlan;
}
function hoverSpot() {
  let best = null, bs = 1e9;
  for (let k = 0; k < 40; k++) {
    const P = PATHS[randi(0, PATHS.length - 1)], d = P.len * rand(.42, .72), q = pathAt(P, d), by = coastY(q.x) + 6, gap = q.y - by;
    if (gap < 40 || q.x < 120 || q.x > WW - 120) continue;
    if (G.enemies.some(e => e.alive && e.aist && Math.abs(e.aist.bx - q.x) < AIST_HULL.L * 2 + 60)) continue;   // each hovercraft gets its own stretch of beach
    if (gap < bs) { bs = gap; best = { x: q.x, y: by }; }
  }
  return best;
}
function updHoverPlan() {
  const P = hoverPlan(); if (!P) return;
  for (const h of P) if (!h.sent && G.wave >= h.wave && (G.spawning || G.enemies.length)) {
    h.sent = true; const s = hoverSpot(); if (!s) continue;
    const e = spawnEnemy('aist', 0, 0); e.aist = { st: 'in', bx: s.x, by: s.y, sx: s.x + rand(-160, 160), q: ['pt76', 'pt76'].concat(Array(10).fill('inf')), ut: 0 };
    e.x = e.aist.sx; e.y = -70; e.ang = e.tang = Math.atan2(s.y - e.y, s.x - e.x);
    RADIO.say('scout', `Hovercraft off the coast ${placeName(s.x, s.y)}! Soviet naval infantry, they are coming ashore!`, { col: '#ff8a6a', pri: 2 }); HINTS.add('hover', 2);
  }
}
function updAist(e, dt) {
  aistGuns(e, dt);
  e.d += dt * 40;   // drives the propeller frames
  const A = e.aist, wake = (n) => { if (Math.random() < dt * n) FX.blob(e.x - Math.cos(e.ang) * 13 + rand(-4, 4), e.y - Math.sin(e.ang) * 13 + rand(-4, 4), RAMP.smokeW, 1, rand(2.5, 5), rand(.6, 1.2), { vx: -Math.cos(e.ang) * 40, vy: -Math.sin(e.ang) * 40, drag: 2, a: .6 }); };
  if (A.st === 'in') {
    const d = dist(e.x, e.y, A.bx, A.by), sp = Math.min(e.spd, 20 + d * .6) * aistGiveWay(e); e.ang = turnTo(e.ang, aistHeading(e, A.bx, A.by), 1.2 * dt); e.tang = e.ang;
    e.x += Math.cos(e.ang) * sp * dt; e.y += Math.sin(e.ang) * sp * dt; wake(30); skirtSpray(e, dt);
    if (d < 6) { A.st = 'unload'; A.ut = 1.2; FX.puffDust(e.x, e.y + 14, 14, 1.4); }
  } else if (A.st === 'unload') {
    if (Math.random() < dt * 8) FX.blob(e.x + rand(-13, 13), e.y + rand(4, 12), RAMP.dust, 1, rand(4, 8), rand(.6, 1), { vy: rand(10, 30), a: .5 });
    A.ut -= dt;
    if (A.ut <= 0 && A.q.length) {
      const type = A.q.shift(); A.ut = type === 'pt76' ? 2.2 : .35;
      const nr = nearestRoad(A.bx, A.by + 30), u = spawnEnemy(type, nr.path, Math.max(0, nr.s));
      u.x = e.x + Math.cos(e.ang) * 20 + rand(-6, 6); u.y = e.y + Math.sin(e.ang) * 20 + rand(-4, 4); u.join = true; u.naval = true;
      if (!A.said) { A.said = true; RADIO.say('scout', `They are ashore ${placeName(A.bx, A.by)}! PT-76s and naval infantry heading inland!`, { col: '#ff8a6a', pri: 1 }); }
    }
    if (!A.q.length && A.ut <= -1.5) { A.st = 'out'; A.ox = e.x + rand(-200, 200); }
  } else {
    const ty = -140, d = dist(e.x, e.y, A.ox, ty), stuck = (A.t || 0) > 60;   // a ship lying across its way out once held one there for 23 minutes, and the mission with it (24 Dec)
    e.ang = turnTo(e.ang, stuck ? aistWayOut(e, A) : aistHeading(e, A.ox, ty), .9 * dt); e.tang = e.ang;
    const sp = Math.min(stuck ? 40 : e.spd, 15 + (A.t = (A.t || 0) + dt) * 12) * (stuck ? 1 : aistGiveWay(e)); e.x += Math.cos(e.ang) * sp * dt; e.y += Math.sin(e.ang) * sp * dt; wake(25); skirtSpray(e, dt);
    if (e.y < -100 || d < 10) { e.alive = false; e.left = true; }
  }
}
// a hovercraft's course: straight for its goal, bent round any ship or hovercraft in the way (passing on the side
// it is already more to), so it never runs over another vessel
function aistHeading(e, tx, ty) {
  let ax = tx - e.x, ay = ty - e.y; const n0 = Math.hypot(ax, ay) || 1; ax /= n0; ay /= n0;
  const me = seaHull(e);
  for (const o of seaVessels()) {
    if (o.v === e) continue;
    let best = null; for (const [px, py] of hullPts(o)) { const d = Math.hypot(e.x - px, e.y - py); if (!best || d < best[0]) best = [d, px, py]; }
    const R = me.W + o.W + me.L * .6 + 50, [d, px, py] = best; if (d > R) continue;
    const ox = (e.x - px) / (d || 1), oy = (e.y - py) / (d || 1), w = (1 - d / R) * 2.4;
    ax += ox * w; ay += oy * w;
    if (ax * (px - e.x) + ay * (py - e.y) > 0) { const sd = (-ay * ox + ax * oy) >= 0 ? 1 : -1; ax += -oy * sd * w * .8; ay += ox * sd * w * .8; }   // round the side, not into it
  }
  return Math.atan2(ay, ax);
}
// held up for a minute on its way home: it goes along the beach to the nearest gap between the ships, then straight out through it.
// Steering straight for the open sea was not enough: with a battleship in the way the two hulls only pushed each other back for good (25 Dec)
function aistGapClear(e, x) { const L = AIST_HULL.W + 8; return !seaVessels().some(o => o.v !== e && hullPts(o).some(p => Math.abs(p[0] - x) < L + o.W)); }
function aistWayOut(e, A) {
  if (A.gx === undefined || !aistGapClear(e, A.gx)) {
    A.gx = undefined; A.up = false;
    for (let k = 0; k < WW / 10 && A.gx === undefined; k++) for (const x of [e.x + k * 10, e.x - k * 10]) if (x > 40 && x < WW - 40 && aistGapClear(e, x)) { A.gx = x; break; }
  }
  if (A.gx === undefined) return aistHeading(e, A.ox, -140);   // no gap at all just now: keep trying, the ships move
  const by = coastY(A.gx) + 24; if (Math.abs(e.x - A.gx) < 12) A.up = true; else if (Math.abs(e.x - A.gx) > 40) A.up = false;
  return A.up ? Math.atan2(-70, A.gx - e.x) : Math.atan2(by - e.y, A.gx - e.x);
}
// slow down when another hull is close across the bow
function aistGiveWay(e) {
  const me = seaHull(e), fx = Math.cos(e.ang), fy = Math.sin(e.ang); let k = 1;
  for (const o of seaVessels()) {
    if (o.v === e) continue; const ov = hullOverlap(me, o, 40); if (!ov) continue;
    if ((o.x - e.x) * fx + (o.y - e.y) * fy > 0) k = Math.min(k, .35);
  }
  return k;
}
// spray thrown out all round the skirt while it rides over water
function skirtSpray(e, dt) { if (e.y > coastY(e.x) - 4 || Math.random() > dt * 26) return; const a = rand(0, TAU); FX.blob(e.x + Math.cos(a) * 14, e.y + Math.sin(a) * 8, RAMP.smokeW, 1, rand(3, 6), rand(.4, .8), { vx: Math.cos(a) * 50, vy: Math.sin(a) * 30, vz: 10, drag: 2.2, a: .55 }); }
// units walking up from the beach (or anywhere off their road) close on the road before they follow it
function updJoin(e, dt) {
  const q = pathAt(e.P, e.d), lx = q.x + q.nx * e.lane, ly = q.y + q.ny * e.lane, d = dist(e.x, e.y, lx, ly);
  if (d < 4) { e.join = false; e._goal = null; return false; }
  e._goal = [lx, ly];   // if the river is in the way he goes round by the bridge (07zx_rivers.js): men from a hovercraft used to stand at the water's edge for good, and hold up the end of the mission (24 Dec)
  let ax = (lx - e.x) / d, ay = (ly - e.y) / d; const sp = e.spd * .8;
  for (const t of G.towers) {
    if (t.lifted) continue; const ox = e.x - t.x, oy = e.y - t.y, k = Math.hypot(ox / (POS_RX + 30), oy / (POS_RY + 30));
    if (k < 1 && k > .01) { const push = (1 - k) * 2.2, n = Math.hypot(ox, oy); ax += ox / n * push; ay += oy / n * push; if (ax * ox + ay * oy < 0) { ax += -oy / n * .8; ay += ox / n * .8; } }   // round the side, not into it
  }
  const a = Math.atan2(ay, ax);
  const tr = d < 40 ? 12 : 3;   /* at 3 he could circle his spot on the road for ever */ e.ang = turnTo(e.ang, a, tr * dt); e.tang = turnTo(e.tang, a, tr * dt); e.x += Math.cos(e.ang) * Math.min(d, sp * dt); e.y += Math.sin(e.ang) * Math.min(d, sp * dt);
  if (e.def.r > 6 && Math.random() < dt * 8) FX.blob(e.x - Math.cos(e.ang) * e.r, e.y - Math.sin(e.ang) * e.r, RAMP.dust, 1, rand(3, 5), .8, { a: .45 });
  return true;
}
function updSov2(dt) { if (!G || G.tut) return; updFrog(dt); updHoverPlan(); updXsov(dt); updLunSea(dt); updSubSea(dt); updAsat(dt); updAllies(dt); updLynxTeam(dt); updFPF(dt); updPacks(dt); updOpa(dt); updIgb(dt); }
