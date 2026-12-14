// ---------------------------------------------------------------------------
// THE INNER GERMAN BORDER at Point Alpha (mission 1)
// ---------------------------------------------------------------------------
// The whole border system runs down the east edge: striped DDR posts on the line, the vehicle
// ditch, the slab patrol road, the raked control strip, the mesh fence and the signal fence.
// East German BT-11 watchtowers stand along the patrol road with machine gunners in their cabs:
// they rake anything of ours in reach. Artillery, bombs and rockets bring them down, and OP Alpha's
// battery goes for any tower that opens fire. When the first wave is called, Soviet sappers run
// up the road and blow the gate in the fence; nothing else comes through until it goes.
const IGB = { hp: 520, mgR: 250, mgDmg: 9, burst: [1.8, 2.6], plant: 5, fallback: 30, line: 94, track: 136 };
function igbInit() {
  if (!G || !MAP.igb || G.tut || G.endless) { if (G) G.igb = null; return; }
  const fx = WW - IGB.line, cross = PATHS.map((P, pi) => { let b = null; for (let s = 0; s < P.len; s += 3) { const q = pathAt(P, s); if (!b || Math.abs(q.x - fx) < Math.abs(b.x - fx)) b = { x: q.x, y: q.y, s, pi }; } return { ...b, breached: false, t: 0, team: [] }; });
  const tx = WW - IGB.track, towers = [];
  for (let y = 110; y < WH - 90; y += 14) {
    if (cross.some(c => Math.abs(c.y - y) < 90) || nearestRoad(tx, y).d < 46 || nearestRoad(tx, y - 50).d < 40 || nearestRoad(tx, y - 90).d < 40 || towers.some(T => Math.abs(T.y - y) < 230)) continue;
    towers.push({ x: tx, y, hp: IGB.hp, max: IGB.hp, alive: true, cd: rand(2, 5), aim: Math.PI, fireT: -99, lit: rand(0, 6), shake: 0 });
  }
  G.igb = { cross, towers: towers.slice(0, 3), st: 'wait', hold: true, t: 0, said: 0 };
  { const c = cross[0]; camCentre(c.x - vw() * .3, c.y); }   // open on the wire, so the breach is seen
  HINTS.add('igb', 4);
}
// sappers: run to the gate, plant the charges, and the column comes through the hole
function updSapper(e, dt) {
  const C = e.sapper; if (C.breached) { e.sapper = null; return false; }
  if (e.d < C.s - 18) return false;
  e.plant = (e.plant || 0) + dt; e.tang = 0;
  if (Math.random() < dt * 3) FX.spark && FX.spark(C.x + rand(-6, 6), C.y + rand(-8, 8));
  if (e.plant > IGB.plant && C.team.every(s => !s.alive || s.plant > IGB.plant * .6)) igbBreach(C, 'sappers');
  return true;
}
function igbBreach(C, how) {
  if (C.breached) return; C.breached = true;
  FX.explode(C.x, C.y, 1.8, { metal: true }); setTimeoutG(.25, () => FX.explode(C.x + 6, C.y - 10, 1.1)); setTimeoutG(.4, () => FX.explode(C.x - 4, C.y + 12, 1));
  G.shake = Math.min(14, (G.shake || 0) + 8); FX.crater(C.x - 6, C.y, 9);
  for (let i = 0; i < 14; i++) FX.add && FX.add({ k: 'deb', x: C.x, y: C.y, vx: rand(-90, 40), vy: rand(-80, 80), z: 3, vz: rand(60, 160), g: 420, drag: .4, rot: Math.random() * TAU, spin: rand(-16, 16), len: randi(2, 4), life: rand(5, 7), col: pick(['#9a9ea2', '#c8c0a8', '#5a5e62']), col2: '#a8a890' });
  floater(C.x - 30, C.y - 40, how === 'sappers' ? 'WIRE BLOWN' : 'GATE RAMMED', '#ff8a6a', 2.5, 26);
  if (!G.igb.said++) {
    /* the two lines of the breach are always spoken: Alpha cuts across whatever is on the net, Six answers straight after */
    RADIO.say('ALPHA', 'Oh man, here comes Ivan!', { col: '#ff8a6a', pri: 3, must: 'cut' });
    setTimeoutG(2.2, () => RADIO.say('cmd', 'Cut the chatter, Alpha. This is what we trained to do.', { pri: 3, must: 'queue' }));
    setTimeoutG(6.5, () => RADIO.say('ALPHA', how === 'sappers' ? 'Sappers have blown the fence at the crossing. Armour is coming through the gap.' : 'A BMP has rammed the gate. They are through the wire.', { col: '#c8e0ff', pri: 2 }));
  }
  if (G.igb.cross.every(c => c.breached)) G.igb.hold = false;
}
function updIgb(dt) {
  const B = G.igb; if (!B) return;
  B.t += dt;
  if (B.st === 'wait' && G.spawning && G.wave >= 1) {   // the first wave is called: the sappers go first
    B.st = 'sap'; B.t = 0;
    for (const C of B.cross) for (let i = 0; i < 3; i++) setTimeoutG(i * .7, () => { const e = spawnEnemy('eng', C.pi, 0); e.sapper = C; C.team.push(e); });
    setTimeoutG(4, () => RADIO.say('ALPHA', 'Movement at the wire! Sappers on the road at the crossing, they are going to blow the fence.', { col: '#c8e0ff', pri: 2 }));
  }
  if (B.st === 'sap') {
    for (const C of B.cross) if (!C.breached && (B.t > IGB.fallback || (C.team.length && C.team.every(s => !s.alive) && B.t > 12))) igbBreach(C, 'rammed');
    if (!B.hold) B.st = 'open';
  }
  // the guard towers' machine guns
  for (const T of B.towers) {
    if (!T.alive) continue;
    T.lit += dt; T.shake = Math.max(0, T.shake - dt);
    T.cd -= dt; if (T.cd > 0) continue;
    const tg = igbTarget(T); if (!tg) { T.cd = .8; continue; }
    T.cd = rand(...IGB.burst); T.fireT = G.t; T.aim = Math.atan2(tg.y - T.y, tg.x - T.x);
    const mx = T.x + Math.cos(T.aim) * 18, my = T.y - 80;
    for (let k = 0; k < 5; k++) setTimeoutG(k * .08, () => { if (!T.alive) return; FX.tracer(mx, my, tg.x + rand(-7, 7), tg.y + rand(-5, 5), '#ffd890'); });
    AU.mg && AU.mg(T.x);
    if (tg.k === 'so') { tg.u.hp -= IGB.mgDmg; if (tg.u.hp <= 0) killSoldier(tg.u); }
    else if (tg.k === 'eng') zsuHit({ k: 'eng', u: tg.u }, IGB.mgDmg * 1.5);
    else if (tg.k === 'op') opHit(tg.u, tg.u, IGB.mgDmg, 'mg');
    else if (tg.k === 'jeep') { tg.u.hp -= IGB.mgDmg * 2; tg.u.underFire = G.t; if (tg.u.hp <= 0 && tg.u.alive) killJeep(tg.u); }
    else if (tg.k === 'opa') opaHit(6, 'mg');
    if (!B.mgSaid) { B.mgSaid = 1; RADIO.say('ALPHA', 'The East German towers have opened up with machine guns! Get the battery on them.', { col: '#c8e0ff', pri: 2 }); }
    // OP Alpha's battery answers a tower that fires
    const O = G.opa; if (O && !O.dead && !T.called && O.batT < 6) { T.called = true; O.batT = rand(...OPA.bat); setTimeoutG(1.5, () => igbFireMission(T)); }
  }
}
function igbTarget(T) {
  let best = null, bd = IGB.mgR;
  const consider = (x, y, k, u) => { const d = dist(x, y, T.x, T.y); if (d < bd) { bd = d; best = { x, y, k, u }; } };
  for (const so of friendlySoldiers()) consider(so.x, so.y, 'so', so);
  for (const en of G.engs || []) if (en.alive && !en.gone) consider(en.x, en.y, 'eng', en);
  for (const o of G.ops || []) if (o.alive && opShown(o) && !opGone(o)) consider(o.x, o.y, 'op', o);
  for (const j of G.jeeps || []) if (j.alive) consider(j.x, j.y, 'jeep', j);
  if (!best && G.opa && !G.opa.dead && dist(G.opa.x, G.opa.y, T.x, T.y) < IGB.mgR * 1.3) best = { x: G.opa.x, y: G.opa.y - 60, k: 'opa' };
  return best;
}
function igbFireMission(T) {
  if (!T.alive || !G.opa || G.opa.dead) return;
  RADIO.say('ALPHA', pick(['Fire mission, East German watchtower on the border. Fire for effect.', 'Battery, target the guard tower at the wire. Fire for effect.']), { col: '#c8e0ff', key: 'igbfm', gap: 8, pri: 1 });
  for (let i = 0; i < 4; i++) setTimeoutG(1 + i * .35, () => G.proj.push({ k: 'shell', x0: -60, y0: T.y + rand(-200, 200), x1: T.x + rand(-22, 22), y1: T.y + rand(-16, 16), t: 0, T: 1.6, H: 260, p: 1, dmg: OPA.dmg, splash: OPA.splash, owner: { strike: { k: 'opa', noBonus: true } } }));
  setTimeoutG(12, () => { T.called = false; });
}
// explosions from our side: artillery, bombs, rockets. Rifle fire does nothing to reinforced concrete.
function igbBlast(x, y, r, amt) {
  if (amt < 40) return;
  for (const T of G.igb.towers) {
    if (!T.alive) continue; const d = dist(x, y, T.x, T.y); if (d > r + 16) continue;
    T.hp -= amt * (1 - .5 * clamp(d / (r + 16), 0, 1)); T.shake = .4;
    if (T.hp <= 0) igbTowerDown(T);
  }
}
function igbTowerDown(T) {
  T.alive = false; T.downT = G.t; T.shake = 0;   /* the wreck lies still (dead towers are no longer updated, so a shake left on would never wear off) */
  FX.explode(T.x, T.y - 30, 1.4, { metal: true }); setTimeoutG(.3, () => FX.explode(T.x + 6, T.y - 8, 1.1)); FX.crater(T.x, T.y, 10);
  for (let i = 0; i < 10; i++) FX.add && FX.add({ k: 'deb', x: T.x, y: T.y - 20, vx: rand(-70, 70), vy: rand(-60, 60), z: 3, vz: rand(50, 140), g: 420, drag: .4, rot: Math.random() * TAU, spin: rand(-16, 16), len: randi(2, 5), life: rand(5, 7), col: pick(['#a8a49a', '#7a766c', '#3a3a32']), col2: '#a8a890' });
  floater(T.x - 20, T.y - 60, 'WATCHTOWER DOWN', '#a8e070', 2.2, 22); G.supply += 40; floater(T.x - 20, T.y - 36, '+40', '#ffd84a', 1.6, 20);
  RADIO.say('ALPHA', pick(['Good hits! That tower is coming down.', 'Watchtower destroyed. No more machine gun from there.']), { col: '#a8e070', key: 'igbdown', gap: 4, pri: 1 });
}
// ------------------------------- drawing -------------------------------------
// BT-11: a slim square concrete shaft with an octagonal glazed cab, a searchlight on the roof
function drawGuardTower(c, T) {
  const x = Math.round(T.x / 2 + (T.alive && T.shake ? rand(-1, 1) : 0)), y = Math.round(T.y / 2), H = 34, night = G.wx === 'night';
  const fr = (x0, y0, w, h, col) => { c.fillStyle = col; c.fillRect(x0, y0, w, h); };
  /* HD: the Blender BT-9 (tools/blender/towers.py) stands in for the drawn shaft and cab; the guard, searchlight,
     muzzle flash, damage and night lights are still drawn over it */
  const img = HDS && HDA.units && HDA.units.img[T.alive ? 'gt' : 'gt_stump'], S = img ? () => { } : fr;
  const hdImg = (im, ox = 0, oy = 0) => { const w = im.width / HDA.units.hk, h = im.height / HDA.units.hk; c.imageSmoothingEnabled = true; c.drawImage(im, ox - w / 2, oy - h, w, h); c.imageSmoothingEnabled = false; };
  if (!T.alive) {   /* it topples away from the shells, then lies broken across the strip */
    const dir = T.fallDir || (T.fallDir = (T.y % 2 ? 1 : -1)), ft = clamp((G.t - T.downT) / .9, 0, 1), ang = dir * (Math.PI / 2) * ft * ft;
    const up = HDS && HDA.units && HDA.units.img.gt;
    if (up) {   /* HD: the Blender tower itself falls, broken off above the stump, and the stump stays */
      c.save(); c.translate(x, y - 6); c.rotate(ang); const w = up.width / HDA.units.hk, h = up.height / HDA.units.hk;
      c.imageSmoothingEnabled = true; c.beginPath(); c.rect(-w, -h - 8, w * 2, h + 1); c.clip(); c.drawImage(up, -w / 2, -h + 7, w, h);
      if (ft >= 1) { c.globalAlpha = .25; c.fillStyle = '#1a1612'; c.fillRect(-w * .4, -h + 7 + h * .12, w * .8, h * .14); c.globalAlpha = 1; }   /* smashed, sooty glazing */
      c.restore(); hdImg(img, x, y + 1);
      if (ft >= 1) { c.fillStyle = '#8a867c'; for (const [dx, dy, r] of [[-9, 0, 1.6], [6, 1, 2], [-6, 3, 1.3], [9, -2, 1.3], [-12, -2, 1], [3, 3, 1]]) { c.beginPath(); c.ellipse(x + dx, y + dy, r * 1.3, r * .8, dx, 0, TAU); c.fill(); } }
    } else {
    fr(x - 4, y - 1, 9, 2, '#6a665c');   /* plinth */
    c.save(); c.translate(x, y - 4); c.rotate(ang);
    fr(-3, -H + 4, 6, H - 4, '#a8a498'); fr(-3, -H + 4, 1, H - 4, '#cac6ba'); fr(2, -H + 4, 1, H - 4, '#7e7a70');
    for (let k = 8; k < H; k += 5) fr(-3, -k, 6, 1, '#8e8a80');
    fr(-8, -H - 5, 16, 8, '#6e6a60'); fr(-7, -H - 3, 14, 3, '#1a1e22'); fr(-9, -H - 6, 18, 2, '#3e3c36');
    if (ft >= 1) { fr(-7, -H - 3, 14, 3, '#2a2622'); for (const q of [-5, -1, 4]) fr(q, -H - 2, 1, 1, '#9ab8cc'); }   /* smashed glazing */
    c.restore();
    fr(x - 3, y - 7, 7, 6, '#9a968c'); fr(x - 3, y - 7, 1, 6, '#c2beb2'); fr(x - 2, y - 8, 2, 1, '#9a968c'); fr(x + 1, y - 9, 2, 2, '#9a968c');   /* jagged stump */
    pline(c, x - 1, y - 8, x - 3, y - 11, '#5a3a2a'); pline(c, x + 2, y - 9, x + 3, y - 12, '#5a3a2a');   /* rebar */
    }
    if (!up && ft >= 1) for (const [dx, dy, w, col] of [[-9, 0, 4, '#8a867c'], [6, 1, 5, '#7a766c'], [-6, 3, 3, '#a09c90'], [9, -2, 3, '#8a867c'], [-12, -2, 2, '#6a665c'], [3, 3, 2, '#b0aca0']]) { fr(x + dx, y + dy, w, 2, col); fr(x + dx, y + dy + 1, w, 1, '#4a4840'); }
    if (G.t - T.downT < 30 && Math.random() < .25) FX.blob(T.x + rand(-6, 6), T.y - 8, RAMP.smoke, 1, rand(4, 7), rand(1.4, 2.2), { a: .55 });
    if (G.t - T.downT < 1.2 && Math.random() < .6) FX.blob(T.x + dir * rand(10, 60), T.y + rand(-4, 4), RAMP.dust || RAMP.smoke, 1, rand(5, 9), rand(1.5, 2.5), { a: .5 });
    return;
  }
  c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.moveTo(x - 3, y + 1); c.lineTo(x + 4, y + 1); c.lineTo(x + 4 + H * .55, y + 1 + H * .28); c.lineTo(x - 3 + H * .55, y + 1 + H * .28); c.fill();   /* long shadow */
  c.beginPath(); c.moveTo(x - 9 + H * .55, y + H * .28 - 3); c.lineTo(x + 10 + H * .55, y + H * .28 - 3); c.lineTo(x + 14 + H * .55, y + H * .28 + 3); c.lineTo(x - 5 + H * .55, y + H * .28 + 3); c.fill();   /* the cab's shadow */
  if (img) hdImg(img, x, y + 1);
  S(x - 4, y - 1, 9, 2, '#6a665c'); S(x - 4, y - 1, 9, 1, '#8a867c');   /* plinth */
  S(x - 3, y - H, 7, H, '#b4b0a4'); S(x - 3, y - H, 1, H, '#dcd8cc'); S(x + 2, y - H, 1, H, '#908c82'); S(x + 3, y - H, 1, H, '#7a766c');   /* square concrete shaft, lit from the left */
  for (let k = 4; k < H; k += 5) { S(x - 3, y - k, 7, 1, '#96928a'); S(x - 2, y - k + 1, 4, 1, '#c4c0b4'); }   /* the cast sections */
  c.globalAlpha = img ? 1 : .45; S(x + 1, y - H, 1, 9, '#7a5a3e'); S(x - 1, y - H, 1, 5, '#7a5a3e'); S(x - 3, y - 4, 7, 3, '#5a5040'); c.globalAlpha = 1;   /* rust from the cab and mud at the foot */
  S(x - 2, y - 5, 3, 4, '#4e4a42'); S(x - 2, y - 5, 3, 1, '#2a2824'); S(x, y - 3, 1, 1, '#c8b070');   /* steel door */
  S(x, y - 20, 2, 2, '#22262a');   /* stair slit */
  const cy = y - H - 10;
  S(x - 6, cy + 10, 13, 1, '#8a867c'); S(x - 5, cy + 11, 11, 1, '#9a968c');   /* corbel under the cab */
  S(x - 9, cy, 19, 10, '#8e8a80'); S(x - 9, cy, 1, 10, '#b8b4a8'); S(x + 9, cy, 1, 10, '#6a665c');   /* cab walls */
  S(x - 8, cy + 2, 17, 5, night ? '#3a3420' : '#1a242e');   /* glazing band, lit from inside at night */
  if (night) { c.globalAlpha = .55 + .1 * Math.sin(G.t * 3 + T.lit); fr(x - 7, cy + 3, 15, 3, '#d8c070'); c.globalAlpha = 1; }
  if (Math.sin(G.t * .7 + T.lit) > -.3) { const gx = x - 3 + Math.round(Math.sin(G.t * .4 + T.lit) * 4); fr(gx, cy + 3, 2, 2, '#0a0c0e'); fr(gx - 1, cy + 5, 4, 2, '#0a0c0e'); fr(gx, cy + 2, 2, 1, '#3a4a2a'); }   /* a guard in his steel helmet */
  for (let k = -8; k <= 9; k += 4) S(x + k, cy + 2, 1, 5, '#5e5a52');   /* window frames */
  if (!night) for (let k = -7; k < 8; k += 4) { S(x + k, cy + 2, 2, 1, '#8ab0c8'); S(x + k, cy + 3, 1, 1, '#5a7890'); }   /* sky in the glass */
  S(x - 9, cy + 7, 19, 1, '#a8a498'); S(x - 9, cy + 8, 19, 2, '#7a766c');
  S(x - 10, cy - 2, 21, 2, '#4a4840'); S(x - 10, cy - 2, 21, 1, '#6e6a60');   /* flat roof slab */
  for (let k = -10; k <= 10; k += 4) S(x + k, cy - 4, 1, 2, '#3a3a34'); S(x - 10, cy - 5, 21, 1, '#4a4a42');   /* walkway railing */
  const sa = Math.PI + Math.sin(G.t * .45 + T.lit) * .7, sx = Math.round(x + 1 + Math.cos(sa) * 2);
  S(x - 1, cy - 6, 4, 4, '#2a2a24'); S(x - 1, cy - 6, 4, 1, '#4a4a42'); fr(sx, cy - 5, 2, 2, night ? '#fffbe0' : '#c8c0a0');   /* searchlight */
  if (!img) pline(c, x + 7, cy - 2, x + 7, cy - 11, '#5a5850'); if (night && Math.floor(G.t * 1.5 + T.lit) % 2) fr(x + 7, cy - 11, 1, 1, '#ff3a2a');   /* aerial, red lamp at night */
  S(x - 9, cy + 4, 2, 2, '#c8c040'); S(x - 9, cy + 4, 2, 1, '#2a2a2a');   /* the DDR emblem plate */
  const ff = G.t - T.fireT; if (ff < .45 && Math.floor(G.t * 20) % 2) { const a = T.aim, mx = x + Math.cos(a) * 9, my = cy + 4 + Math.sin(a) * 2; fr(Math.round(mx) - 1, Math.round(my), 3, 2, '#ffe890'); fr(Math.round(mx), Math.round(my), 1, 1, '#fff8d0'); }   /* muzzle flash at the window */
  if (T.hp < T.max * .75) { fr(x - 6, cy + 7, 3, 2, '#3a3630'); pline(c, x - 1, y - 14, x + 1, y - 19, '#5a564e'); }   /* chipped */
  if (T.hp < T.max * .5) { fr(x + 2, cy + 1, 4, 5, '#2a2622'); fr(x + 3, cy + 2, 1, 1, '#ff9a40'); fr(x - 3, y - 26, 2, 2, '#6a665c'); if (Math.random() < .2) FX.blob(T.x + 6, T.y - (H + 8) * 2, RAMP.smoke, 1, rand(3, 5), rand(1, 1.6), { a: .5 }); }
  { const w = 18, f = clamp(T.hp / T.max, 0, 1); if (f < 1) { c.fillStyle = 'rgba(10,12,8,.8)'; c.fillRect(x - w / 2 - 1, cy - 14, w + 2, 3); c.fillStyle = f > .5 ? '#ffb070' : '#ff6a4a'; c.fillRect(x - w / 2, cy - 13, Math.round(w * f), 1); } }
}
// the hole in the fence once it is blown
function drawBreaches(c) {
  for (const C of G.igb.cross) {
    if (!C.breached) continue; const x = Math.round((WW - IGB.line) / 2), y = Math.round(C.y / 2);
    c.fillStyle = '#3a3226'; c.fillRect(x - 3, y - 12, 6, 24);
    for (const [dx, dy] of [[-4, -12], [2, -13], [-5, 11], [3, 12], [-2, -9], [1, 9]]) { c.fillStyle = '#9a9ea2'; c.fillRect(x + dx, y + dy, 2, 1); c.fillStyle = '#5a5e62'; c.fillRect(x + dx + 1, y + dy + 1, 1, 1); }   // torn mesh and bent posts
  }
}
// hover a watchtower to see what it is; click to send OP Alpha's battery onto it
function drawIgbHits() {
  const B = G && G.igb; if (!B || SCREEN !== 'play') return;
  for (const T of B.towers) {
    if (!T.alive) continue; const sx = sX(T.x), sy = sY(T.y - 50), r = 30 * ZOOM;
    const O = G.opa, can = O && !O.dead;
    hitR(sx - r / 2, sy - r, r, r * 2, () => { if (!can) return; if (T.called) { floater(T.x, T.y - 70, 'ALREADY CALLED', '#ffb070', 1, 16); return; } T.called = true; O.batT = Math.max(O.batT, rand(...OPA.bat)); igbFireMission(T); AU.click(); },
      { title: 'East German watchtower (BT-11)', sub: `${Math.ceil(T.hp)} / ${T.max} · machine gun post`, lines: ['Rakes our troops within about 240 m', 'Rifles cannot hurt it: artillery, bombs and rockets can', can ? 'Click: call OP Alpha\'s battery onto it' : 'OP Alpha is gone: no battery to call'] }, { id: 'igbt' + B.towers.indexOf(T) });
  }
}
HINT_TXT.igb = ['The inner German border', 'Watch the crossing: Soviet sappers blow the fence before the armour comes through. The East German watchtowers have machine guns. Rifles cannot touch them: click a tower to send OP Alpha\'s battery onto it.'];
