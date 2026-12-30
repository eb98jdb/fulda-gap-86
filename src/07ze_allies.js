// ============================================================================
// ALLIES: support that arrives on its own when the fight calls for it.
//  CF-18 HORNETS: 409 "Nighthawk" Squadron, 1 Canadian Air Group, Baden-Söllingen. When an armoured column
//    bunches up on a road, a pair of Hornets makes a low pass: CRV-7 rocket salvoes and the 20 mm gun.
//  GAZELLES: French Army Aviation, 4e Division Aéromobile of the Force d'Action Rapide, sent forward to help
//    hold the Central Front. When tanks reach the line, a pair of SA 342M Gazelles pops up behind the trees
//    and fires wire-guided HOT missiles, four each, then slips away.
// ============================================================================
const HORNET = { call: 'NIGHTHAWK 1-1', col: '#ffb0a8', cd: [95, 125], first: 30, spd: 520, rockets: 16, rDmg: 62, rR: 26, gunDmg: 22, minGroup: 4 };
const GAZELLE = { call: 'VAUTOUR 1', col: '#a8c0ff', cd: [110, 140], first: 40, hot: 4, hotDmg: 560, hotRange: 520, spd: 210, dur: 45 };
HINT_TXT.hornet = ['Canadian Hornets', 'When an armoured column bunches up, a pair of Canadian CF-18s makes a rocket and gun pass on it. You do not call them: keep the column on the road where they can find it.'];
HINT_TXT.gazelle = ['French Gazelles', 'When tanks reach your line, two French Gazelle helicopters fire wire-guided HOT missiles from behind the trees, four each. Shilkas and SAMs drive them away.'];
Object.assign(AIR_ID, { cf18: ['CF-18 Hornet', '409 "Nighthawk" Squadron, 1 Canadian Air Group, Baden-Söllingen'], gazelle: ['SA 342M Gazelle', 'French Army Aviation, Force d\'Action Rapide, with HOT missiles'] });
Object.assign(STRIKE_N, { cf18: 'CF-18 Hornets (Canada)', gazelle: 'Gazelle HOT (France)' });
Object.assign(LOW_AIR, { cf18: 1, gazelle: 1 }); Object.assign(SAM_FLARE, { cf18: .45, gazelle: .3 }); Object.assign(HELI_K, { gazelle: 1 });

// the densest group of visible ground vehicles: { x, y, n, armour }
function columnAt(minArm) {
  let best = null;
  const E = G.enemies.filter(e => e.alive && !e.air && !e.para && e.vis !== false && e.arm >= minArm && e.x > 40 && e.x < WW - 40);
  for (const e of E) {
    let n = 0, sx = 0, sy = 0, arm = 0;
    for (const f of E) if (dist(f.x, f.y, e.x, e.y) < 150) { n++; sx += f.x; sy += f.y; if (f.arm >= 3) arm++; }
    if (!best || n > best.n) best = { x: sx / n, y: sy / n, n, armour: arm };
  }
  return best;
}
function alliesActive() { return G.spawning || G.enemies.some(e => e.alive); }
function updAllies(dt) {
  if (!G || G.tut) return;
  G.allyScan = (G.allyScan || 0) - dt; if (G.allyScan > 0) return; G.allyScan = .5;
  if (!alliesActive() || G.wave < 2 || !wx().para) return;
  // Hornets: a bunched-up column of four or more vehicles
  if (feat('hornet') && G.t > (G.hornetT ?? HORNET.first) && !G.air.some(a => a.k === 'cf18')) {
    const C = columnAt(1);
    if (C && C.n >= HORNET.minGroup) { G.hornetT = G.t + rand(HORNET.cd[0], HORNET.cd[1]); launchHornets(C); }
  }
  // Gazelles: tanks within reach of one of your positions
  if (feat('gazelle') && G.t > (G.gazelleT ?? GAZELLE.first) && !G.air.some(a => a.k === 'gazelle')) {
    const tanks = G.enemies.filter(e => e.alive && !e.air && e.vis !== false && e.arm >= 3 && G.towers.some(t => !t.lifted && dist(t.x, t.y, e.x, e.y) < 260));
    if (tanks.length >= 2) { G.gazelleT = G.t + rand(GAZELLE.cd[0], GAZELLE.cd[1]); launchGazelles(tanks); }
  }
}
// ------------------------------- CF-18 Hornets -------------------------------
function launchHornets(C) {
  for (let i = 0; i < 2; i++) {
    const ty = clamp(C.y + (i ? 26 : -18), 30, WH - 30), y0 = clamp(ty + rand(-180, 180), 30, WH - 30), x0 = -220 - i * 150;
    G.air.push({ k: 'cf18', spr: 'cf18', id: 'cf18', isAlly: true, x: x0, y: y0, ang: Math.atan2(ty - y0, C.x - x0), tx: C.x + rand(-20, 20), ty, spd: HORNET.spd, t: 0, i, fired: 0, gun: 0, kills: 0 });
  }
  AU.jet(-120, C.x, 3.4);
  RADIO.say(HORNET.call, pick(['Nighthawk One-One, pair of Hornets out of Baden-Söllingen. We have your column, rolling in. Sorry we are late, eh.',
    'Nighthawk flight, two CF-18s from the Canadian Air Group. Tally the armour, in about thirty seconds.',
    'Nighthawk One-One checking in. Heard you could use a hand, so we came out to help. CRV-7s and the gun.']), { col: HORNET.col, pri: 2 });
  HINTS.add('hornet', 2); G.stats && (G.stats.hornet = (G.stats.hornet || 0) + 1);
}
function updHornet(a, dt) {
  a.t += dt;
  const d = dist(a.x, a.y, a.tx, a.ty);
  // until the salvo goes, the flight lead's pod keeps the aim on the moving column (re-checked twice a second)
  if (!a.fired && (a.rescan = (a.rescan || 0) - dt) <= 0) { a.rescan = .5; const C = columnAt(1); if (C && dist(C.x, C.y, a.tx, a.ty) < 260) { a.tx = C.x + (a.i ? 14 : -10); a.ty = clamp(C.y + (a.i ? 14 : -10), 30, WH - 30); } }
  if (!a.fired) a.ang = turnTo(a.ang, Math.atan2(a.ty - a.y, a.tx - a.x), 1.6 * dt);
  a.x += Math.cos(a.ang) * a.spd * dt; a.y += Math.sin(a.ang) * a.spd * dt;
  // rocket salvo at slant range, then the gun as the target slides under the nose
  if (!a.fired && (d < 300 || a.t > 12)) {
    a.fired = 1; LASTBY = { strike: a };
    for (let i = 0; i < HORNET.rockets; i++) G.proj.push({ k: 'hydra', crv: true, x0: a.x, y0: a.y, z0: 46, x1: a.tx + rand(-34, 34), y1: a.ty + rand(-26, 26), t: -i * .045, T: .5, x: a.x, y: a.y, z: 46, tt: 0, owner: { strike: a } });
    LASTBY = null; AU.missile(a.x, 'rockets'); FX.light(a.x, a.y, 70, .2, 'hot', .9);
    if (a.i === 0) RADIO.say(HORNET.call, pick(['Rockets away! Guns, guns!', 'Nighthawk One-One, rockets rippled. Two, you are cleared in hot.', 'Lead is off, two is in. Give it to them!']), { col: HORNET.col, pri: 1, key: 'hornetfire', gap: 10 });
    a.gun = .55;
  }
  if (a.gun > 0) {
    a.gun -= dt; a.gcd = (a.gcd || 0) - dt;
    const tg = firstOf(inRange(a.x + Math.cos(a.ang) * 120, a.y + Math.sin(a.ang) * 120, 110, e => !e.air));
    if (tg && a.gcd <= 0) {
      a.gcd = .05 + carry(a.gcd, dt); const ex = tg.x + rand(-8, 8), ey = tg.y + rand(-8, 8);
      { const [gx, gy] = airGun(a); FX.tracer(gx, gy, ex, ey, trN()); }
      LASTBY = { strike: a }; hurt(tg, HORNET.gunDmg, 'AP', 'gun'); LASTBY = null; FX.hit(ex, ey, tg.arm || 1, false); FX.puffDust(ex, ey, 2, .4);
      Math.random(); /* keeps the battle's dice where they were */ AU.buzzOn('cf18' + a.id, a.x);
    }
  }
  if (a.x > WW + 260 || a.x < -600 || a.y < -260 || a.y > WH + 260 || a.t > 30) {
    if (a.i === 0) { const k = G.air.filter(b => b.k === 'cf18').reduce((s, b) => s + (b.kills || 0), 0); RADIO.say(HORNET.call, k ? pick([`Nighthawk flight off target, ${k} confirmed. Heading back to Baden.`, `That is ${k} for the Canadian Air Group. We will be out and about if you need us again.`]) : 'Nighthawk flight off target. Sorry, we did not get much, they had their heads down.', { col: HORNET.col, pri: 1 }); }
    return false;
  }
  return true;
}
// ------------------------------- Gazelles -------------------------------
function launchGazelles(tanks) {
  const cx = tanks.reduce((s, e) => s + e.x, 0) / tanks.length, cy = tanks.reduce((s, e) => s + e.y, 0) / tanks.length;
  // hover behind your own line, to the west of the tanks, at the edge of HOT range
  const hx = clamp(cx - 300, 70, WW - 70);
  for (let i = 0; i < 2; i++) {
    const hy = clamp(cy + (i ? 46 : -46), 40, WH - 40), sy = clamp(hy + rand(-140, 140), 40, WH - 40);
    G.air.push({ k: 'gazelle', id: 'gazelle', isAlly: true, st: 'in', x: -90 - i * 50, y: sy, z: 16, ang: Math.atan2(hy - sy, hx + 90), hx: hx + (i ? -26 : 0), hy, rot: rand(0, TAU), sway: rand(0, 6), hot: GAZELLE.hot, mcd: rand(1.5, 2.5), dur: GAZELLE.dur, hp: 1, i, kills: 0 });
  }
  RADIO.say(GAZELLE.call, pick(['Bonjour Blackhorse, Vautour One. Two Gazelles of the Force d\'Action Rapide, with HOT missiles. Show us the tanks!',
    'Vautour flight, French Army Aviation. We have come a long way for this. Where are the chars? The tanks?',
    'Vautour One, two Gazelles inbound, very low. Allez, allez, we take the tanks.']), { col: GAZELLE.col, pri: 2 });
  HINTS.add('gazelle', 2); G.stats && (G.stats.gazelle = (G.stats.gazelle || 0) + 1);
}
function updGazelle(a, dt) {
  a.rot += dt * 34; a.sway += dt; a.age = (a.age || 0) + dt; if (a.farp) return farpRun(a, dt); a.dur0 = a.dur0 || a.dur;
  if (a.age > 110 && a.st !== 'out') a.st = 'out';
  if (a.st === 'in' || a.st === 'hover') heliLookout(a, dt, GAZELLE.call, GAZELLE.col);   /* look for Shilkas and SAMs before settling (build 119) */
  if (a.st === 'in') {
    const d = dist(a.x, a.y, a.hx, a.hy), sp = Math.min(GAZELLE.spd, 50 + d * 1.5);
    const R = heliRoute(a, a.hx, a.hy); a.ang = turnTo(a.ang, Math.atan2(R[1] - a.y, R[0] - a.x), 2.8 * dt); a.x += Math.cos(a.ang) * sp * dt; a.y += Math.sin(a.ang) * sp * dt;
    if (d < 8) a.st = 'hover';
    return true;
  }
  if (a.st === 'hover') {
    a.dur -= dt; a.x = a.hx + Math.sin(a.sway * 1.4) * 2.5; a.y = a.hy + Math.cos(a.sway * 1.1) * 2;
    // pop up to fire, sink back behind the trees between shots
    a.z += ((a.wire ? 30 : 16) - a.z) * Math.min(1, dt * 2.5);
    const cand = a.hot > 0 ? inRange(a.x, a.y, GAZELLE.hotRange, e => !e.air && e.arm >= 2 && e.vis !== false) : [];
    const free = cand.filter(e => !G.proj.some(p => p.hot && p.tg === e));
    const sc = e => zsuCover(e.x, e.y) * 600 + e.hp, tg = (free.length ? free : cand).reduce((b, e) => !b || sc(e) < sc(b) ? e : b, null);   // weakest armour, preferring targets outside the Shilka umbrella
    if (tg) a.ang = turnTo(a.ang, Math.atan2(tg.y - a.y, tg.x - a.x), 2.4 * dt);
    a.mcd -= dt;
    // wire-guided: the gunner must keep the sight on the target until it hits, so one missile at a time
    const flying = G.proj.some(p => p.k === 'missile' && p.owner && p.owner.strike === a && p.life > 0);
    a.wire = flying;
    if (tg && !flying && a.mcd <= 0 && Math.abs(angDiff(a.ang, Math.atan2(tg.y - a.y, tg.x - a.x))) < .25) {
      a.mcd = rand(2.2, 3); a.hot--;
      const side = a.hot % 2 ? -1 : 1, ox = a.x + Math.cos(a.ang + side * 1.4) * 6, oy = a.y - a.z * .3 + Math.sin(a.ang + side * 1.4) * 6;
      G.proj.push({ k: 'missile', x: ox, y: oy, ox, oy, wire: true, ang: a.ang, spd: 120, acc: 320, max: 290, turn: 4, tg, dmg: GAZELLE.hotDmg, type: 'AT', life: 5, owner: { strike: a }, hot: true });
      FX.blob(ox, oy, RAMP.smokeL, 3, 6, 1.2, { a: .85 }); FX.light(ox, oy, 40, .12, 'hot', .8); AU.missile(a.x, 'tow');
      if (a.i === 0 && a.hot === GAZELLE.hot - 1) RADIO.say(GAZELLE.call, pick(['Feu! HOT away, guiding.', 'Tir! Missile away, I keep the sight on him.', 'HOT away. Steady... steady...']), { col: GAZELLE.col, pri: 1, key: 'gazfire', gap: 8 });
    }
    // Shilkas drive them off, as they do the Cobras
    const zsu = G.enemies.find(e => e.alive && e.type === 'shilka' && dist(e.x, e.y, a.x, a.y) < 220);
    if (zsu) { a.hp -= dt * .28; if (Math.random() < dt * 8) { zsu.gb = (zsu.gb || 0) + 1; const [zx, zy] = gunTip(zsu, zsu.gb); FX.tracer(zx, zy, a.x + rand(-8, 8), airDrawY(a) + rand(-6, 6), trS()); } }
    if (a.hot <= 0 && !flying && a.dur > 3) a.dur = 3;
    if (a.dur <= 0 && !flying && farpTurn(a)) return true;
    if (a.hp <= 0 || a.dur <= 0) {
      a.st = 'out';
      if (a.i === 0) { const k = G.air.filter(b => b.k === 'gazelle').reduce((s, b) => s + (b.kills || 0), 0); RADIO.say(GAZELLE.call, a.hp <= 0 ? 'Vautour is taking fire from a Shilka, we break away! Kill that Shilka!' : k ? pick([`Vautour flight, no more missiles. ${plu(k, 'tank')} for France. Merci, Blackhorse, au revoir!`, `Vautour leaving, Winchester. ${k} destroyed. Bonne chance, mes amis.`]) : 'Vautour leaving, no more missiles. Bonne chance, mes amis.', { col: GAZELLE.col, pri: 1 }); }
    }
    return true;
  }
  a.ang = turnTo(a.ang, awayAng(a), 2.2 * dt); a.x += Math.cos(a.ang) * GAZELLE.spd * dt; a.y += Math.sin(a.ang) * GAZELLE.spd * dt;
  return a.x > -120;
}
// a HOT kill gets a word from the crew now and then
function gazelleKill(a, e) {
  if (!a || a.k !== 'gazelle' || !e || e.arm < 2) return;
  if (!(G.t - (G.gazSaid ?? -99) < 12)) { G.gazSaid = G.t; RADIO.say(GAZELLE.call, pick(['Touché! One tank burning.', 'Magnifique! Another one for France.', 'Direct hit. The turret is gone!']), { col: GAZELLE.col, pri: 1 }); }
}
// ------------------------------- sprites -------------------------------
function cf18Sprite() { // CF-18 Hornet: long leading-edge root extensions, trapezoid wing with wingtip rails, twin fins canted out
  const pm = new PM(42, 38), cy = 19, g = (x, y) => vnoise(x * .22, y * .22, 21) > .62 ? hexc('#7a838a') : hexc('#8e979d'), dk = hexc('#3c4248'), red = hexc('#c8281e');
  pm.poly([[2, cy - 2.5], [12, cy - 3.5], [24, cy - 3.5], [33, cy - 2], [38, cy - 1], [41, cy], [38, cy + 1], [33, cy + 2], [24, cy + 3.5], [12, cy + 3.5], [2, cy + 2.5]], g);
  pm.poly([[31, cy - 2], [22, cy - 6], [20, cy - 3.5]], g); pm.poly([[31, cy + 2], [22, cy + 6], [20, cy + 3.5]], g);   // root extensions
  pm.poly([[22, cy - 4], [15, cy - 16], [12, cy - 16], [11, cy - 4]], g); pm.poly([[22, cy + 4], [15, cy + 16], [12, cy + 16], [11, cy + 4]], g);
  pm.poly([[8, cy - 3], [4, cy - 3], [2, cy - 9], [4, cy - 9]], g); pm.poly([[8, cy + 3], [4, cy + 3], [2, cy + 9], [4, cy + 9]], g);   // tailplanes
  pm.line(5, cy - 3, 11, cy - 5, dk); pm.line(5, cy + 3, 11, cy + 5, dk);   // fins, canted outwards
  pm.ell(32, cy, 2.6, 1.1, PAL.glass); pm.set(33, cy - 1, PAL.glassL);
  pm.set(2, cy - 1, PAL.blk); pm.set(2, cy + 1, PAL.blk);
  for (const sd of [-1, 1]) { pm.rect(11, cy + sd * 16, 6, 1, hexc('#e8e8e0')); pm.set(17, cy + sd * 16, hexc('#9aa098')); }   // Sidewinders on the tips
  for (const sd of [-1, 1]) { const y = cy + sd * 10; pm.set(15, y, red); pm.set(16, y, red); pm.set(14, y, red); pm.set(15, y - 1, red); pm.set(15, y + 1, red); }   // maple leaf roundels
  return finish(pm, .2, .3);
}
function gazelleSprite() { // SA 342M Gazelle: glazed teardrop cabin, slim boom ending in the round fenestron, four HOT tubes on outriggers
  const pm = new PM(32, 24), cy = 12, B = (x, y) => vnoise(x * .3, y * .3, 33) > .58 ? hexc('#3e4a2c') : hexc('#56603e'), dk = hexc('#262a1e');
  pm.line(5, cy, 15, cy, B); pm.line(6, cy + 1, 14, cy + 1, dk);   // boom
  pm.ell(3.5, cy, 2.4, 2.4, B); pm.ell(3.5, cy, 1.2, 1.2, dk);   // fenestron
  pm.rect(7, cy - 4, 1, 9, B); pm.set(7, cy - 4, dk); pm.set(7, cy + 4, dk);   // tailplane with end plates
  pm.ell(20, cy, 6.5, 4.6, B); pm.ell(24, cy, 3.4, 3.8, PAL.glass); pm.set(25, cy - 2, PAL.glassL); pm.set(26, cy - 1, PAL.glassL);   // cabin and glazing
  for (const sd of [-1, 1]) {   // HOT launchers: an outrigger each side carrying two tubes, white caps forward
    pm.line(19, cy + sd * 4, 19, cy + sd * 6, hexc('#3a4030'));
    for (const r of [6, 7]) { pm.line(15, cy + sd * r, 22, cy + sd * r, r === 6 ? hexc('#7a8058') : hexc('#5e6644')); pm.set(23, cy + sd * r, hexc('#e0e0d4')); }
  }
  for (const sd of [-1, 1]) pm.line(16, cy + sd * 4, 23, cy + sd * 4, hexc('#2e3226'));   // skids
  pm.set(10, cy - 1, hexc('#2a40a0')); pm.set(11, cy - 1, hexc('#e8e8e0')); pm.set(12, cy - 1, hexc('#c8281e'));   // French roundel on the boom
  return finish(pm, .2, .3);
}
