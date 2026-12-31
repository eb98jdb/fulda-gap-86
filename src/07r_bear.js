// ---------------------------------------------------------------------------
// TU-95V "BEAR" AND THE TSAR BOMBA
// From mission 20 the Soviets commit Long Range Aviation. A single Tu-95V, the
// aircraft that dropped the real AN602 "Tsar Bomba" over Novaya Zemlya in 1961,
// lumbers in at low speed straight for the thickest knot of your positions.
// It is slow and enormous, and soaks up a great deal of fire: air defence and the
// F-15s can bring it down before it reaches the release point. If it gets there,
// the bomb comes down under a huge parachute and every position near ground
// zero is destroyed. (The real weapon was 50 megatons and would have erased the
// whole map; this is a game-sized one.)
// ---------------------------------------------------------------------------
/* shootable about one time in four, like the Foxbat downing the AWACS (James, 20 Dec): before, the bot never brought it down in 40 tries.
   hp was 2600; f15 is the share of an Eagle missile's damage that counts against it (was .3) */
const BEAR = { blast: { k: 'tsar', s: 1.5, flash: 1.6, shake: 46, r1: 150, r2: 300, crater: true }, hp: 1900, spd: 64, r1: 150, r2: 300, bounty: 500, fall: 7, f15: .6, scramble: 4 };
PLANE_NAME.tu95 = 'Tu-95 Bear'; WINGCUT.tu95 = { x0: 20, x1: 55, hw: 4 };
// where it is going: the spot that would destroy the most of your investment
function bearTarget() {
  let best = null, bs = -1;
  for (const t of G.towers) {
    if (t.lifted) continue; let s = 0; for (const o of G.towers) if (!o.lifted && dist(o.x, o.y, t.x, t.y) < BEAR.r1 * .9) s += o.spent || 100;
    if (s > bs) { bs = s; best = t; }
  }
  if (!best) return { x: WW * .45, y: WH * .5 };
  // centre on the cluster, not the single position
  const C = G.towers.filter(o => !o.lifted && dist(o.x, o.y, best.x, best.y) < BEAR.r1 * .9);
  return { x: clamp(C.reduce((s, o) => s + o.x, 0) / C.length, 80, WW - 80), y: clamp(C.reduce((s, o) => s + o.y, 0) / C.length, 80, WH - 80) };
}
// mission 20 onwards: once, a little past halfway; endless every twelfth wave
function updBearSchedule() {
  if (!G.wave || G.air.some(a => a.k === 'tu95' && !a.down) || G.tsar) return;
  if (!G.spawning) { if (!G.endless && LV >= 19) { const at = (LV === LAST ? [.6] : [.55]).map(f => Math.max(2, Math.ceil(WAVES.length * f))), n = G.bearN || 0; if (n < at.length && G.wave === at[n] - 1) bearHeadsUp(at[n]); } return; }
  if (G.endless) { if (G.wave >= 12 && G.wave % 12 === 0 && G.bearW !== G.wave) { G.bearW = G.wave; launchBear(); } return; }
  if (LV < 19) return;
  const at = (LV === LAST ? [.6] : [.55]).map(f => Math.max(2, Math.ceil(WAVES.length * f)));
  const n = G.bearN || 0; if (n < at.length && G.wave === at[n] - 1) bearHeadsUp(at[n]); // a wave ahead, if an E-3 is up
  if (n < at.length && G.wave >= at[n]) { G.bearN = n + 1; launchBear(); }
}
function launchBear(warned) {
  if (!warned) { const T0 = bearTarget(); if (awacsWarn('tu95', T0.x, T0.y, () => launchBear(true))) return; }
  const T = bearTarget(), y0 = clamp(T.y + rand(-240, 240), 60, WH - 60), x0 = WW + 320, ang = Math.atan2(T.y - y0, T.x - x0);
  const hp = Math.round(BEAR.hp * DIFF.hpLevel);
  G.air.push({ k: 'tu95', spr: 'tu95', enemy: true, isPlane: true, alive: true, air: true, x: x0, y: y0, sx: x0, sy: y0, tx: T.x, ty: T.y, ux: Math.cos(ang), uy: Math.sin(ang), ang, p: 0, spd: BEAR.spd, hp, max: hp, r: 40, z: 0, arm: 2, st: 'in', rot: 0 });
  G.bearAim = { x: T.x, y: T.y };
  if (feat('f15')) G.f15cd = Math.min(G.f15cd || 0, BEAR.scramble);   // NATO scrambles Eagles for the Bear: the cooldown from the last flight is cut short
  AU.prop(WW, T.x, 9, true);
  RADIO.say('scout', 'Strategic bomber over the border! Tu-95 Bear, four turboprops, coming in slow and low from the east!', { col: '#ff8a6a', pri: 3 });
  setTimeoutG(2.5, () => RADIO.say('cmd', `All stations: intelligence says the Bear is carrying a special weapon. It is heading for our positions ${placeName(T.x, T.y)}. Air defence, bring it down!`, { col: '#ff8a6a', pri: 3 }));
  floater(Math.min(T.x, WW - 200), T.y - 60, 'TU-95 BEAR INBOUND', '#ff6a4a', 3, 26);
  HINTS.add('bear', 2);
}
function updBear(a, dt) {
  a.rot += dt * 30;
  if (a.down) { const k = updPlaneCrash(a, dt); if (!k && G.bearAim && !G.tsar && !G.air.some(o => o.k === 'tu95' && !o.down && o !== a)) G.bearAim = null; return k; }
  a.x = a.sx + a.ux * a.p; a.y = a.sy + a.uy * a.p; a.ang = Math.atan2(a.uy, a.ux);
  planeAA(a, dt);
  if (a.down) {
    if (a.st === 'in') { G.bearAim = null; RADIO.say('cmd', 'The Bear is down! The special weapon went in with it, unarmed. Outstanding shooting!', { col: '#ff8a6a', pri: 3 }); }
    else RADIO.say('cmd', G.tsar ? 'The Bear is down, but its bomb is already falling! Everybody near it, get out!' : 'The Bear is down, too late to stop its bomb.', { col: '#ff8a6a', pri: 3 });   /* shot down on its way home */
    return true;
  }
  if (a.st === 'in') {
    const d = dist(a.x, a.y, a.tx, a.ty);
    if (d < 60 && !a.warned) { a.warned = true; RADIO.say('scout', 'Bomb doors open on the Bear!', { col: '#ff8a6a', pri: 3 }); }
    if (d < 10 || a.p > dist(a.sx, a.sy, a.tx, a.ty)) {
      a.st = 'out'; G.tsar = { x: a.tx, y: a.ty, z: 130, t: 0, T: BEAR.fall, vx: rand(-6, 6) };
      RADIO.say('cmd', `Weapon release! One big parachute ${placeName(a.tx, a.ty)}! Everybody near it, get out!`, { col: '#ff4a3a', pri: 3 });
      AU.tone({ x: a.tx, y: a.ty, wave: 'sawtooth', f: 520, dec: 1.2, gain: .08, rev: .4, pri: true });
    }
  } else if (a.x < -360 || a.y < -360 || a.y > WH + 360 || a.x > WW + 400) return false;
  return true;
}
function updTsar(dt) {
  updBearSchedule();
  const B = G.tsar; if (!B) return;
  const k = Math.ceil(BEAR.fall - B.t); B.t += dt; B.z = 130 * Math.max(0, 1 - B.t / B.T); B.x = clamp(B.x + B.vx * dt, 40, WW - 40);
  if (Math.ceil(BEAR.fall - B.t) !== k && B.t < B.T) { floater(B.x, B.y - 40, String(Math.max(0, Math.ceil(B.T - B.t))), '#ff4a3a', .8, 26); AU.tone({ x: B.x, y: B.y, wave: 'square', f: 900, dec: .08, gain: .05, rev: 0, pri: true }); }
  if (B.t >= B.T) { G.tsar = null; G.bearAim = null; detonateTsar(B.x, B.y); }
}
/* the bomb, or the Blackjack's missile (KH15 in 07zzp_backfire.js) */
function detonateTsar(x, y, N = BEAR.blast) {
  const { r1, r2 } = N;
  G.flash = N.flash; G.shake = N.shake; G.breachT = 1.5;
  G.nukes = G.nukes || []; G.nukes.push({ x, y, t: 0, shock: 0, R2: r2, swept: new Set(), s: N.s });
  LASTBY = { strike: { k: N.k, noBonus: true } };
  for (const e of G.enemies) { if (!e.alive) continue; const d = dist(e.x, e.y, x, y); if (d <= r1) hurt(e, 1e6, 'AT', 'nuke'); else if (d <= r2) hurt(e, 600 * (1 - (d - r1) / (r2 - r1)) + 60, 'AT', 'nuke'); }
  LASTBY = null;
  for (const so of friendlySoldiers()) { const d = dist(so.x, so.y, x, y); if (d < r1) killSoldier(so); else if (d < r2) { so.hp -= so.max * .6; if (so.hp <= 0) killSoldier(so); } }
  G.engs = (G.engs || []).filter(en => dist(en.x, en.y, x, y) >= r1);
  for (const j of G.jeeps || []) if (j.alive && dist(j.x, j.y, x, y) < r1) killJeep(j);
  let lost = 0, hit = 0;
  const was = G.towers.slice();
  for (const t of G.towers.slice()) {
    if (t.lifted) continue; const d = dist(t.x, t.y, x, y);
    if (d < r1) { lost++; destroyTower(t, false); }
    else if (d < r2) { hit++; damageTower(t, t.tmax * (.75 - .45 * (d - r1) / (r2 - r1)), false); if (G.towers.includes(t)) t.supT = Math.max(t.supT || 0, 15); }
  }
  hotSites(was);
  G[N.k + 'Res'] = { lost, hit };
  G.obst = G.obst || []; if (N.crater) G.obst.push({ x, y, ang: 0, r: 80, slow: .3, crater: true, big: true });
  FX.explode(x, y, 3.4, { metal: false, silent: true }); FX.light(x, y, 700, 2.2, 'hot', 1); FX.light(x, y, 460, 4, 'warm', 1);
  FX.add({ k: 'rg', x, y, r0: 16, r1: r2 * 1.6, life: 1.3, col: '#fff6d8', layer: 0 });
  FX.scorch(x, y, 90); if (N.crater) FX.crater(x, y, 34); FX.debris(x, y, 44, { pow: 2.2, burnP: .8 });
  for (let i = 0; i < 18; i++) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * r1 * 1.3; TF.ignite(x + Math.cos(a) * r, y + Math.sin(a) * r, 2); }
  AMB.scare(x, y, 8, true);
  AU.explosion(x, 3, y, 'shell'); if (AU.ctx) { AU.noiseHit({ x, y, buf: AU.brown, type: 'lowpass', f: 140, dec: 5, gain: 1.8, pri: true, rev: .9 }); AU.noiseHit({ x, y, buf: AU.brown, type: 'lowpass', f: 60, dec: 7, gain: 1.2, pri: true, delay: .4, rev: .9 }); }
  setTimeoutG(2.4, () => RADIO.say('cmd', lost ? `Detonation. We lost ${lost} position${lost > 1 ? 's' : ''} at ground zero${hit ? ` and ${hit} more ${hit > 1 ? 'are' : 'is'} badly damaged. Get the engineers on them` : ''}. God help us.` : hit ? `Detonation. Nothing at ground zero, but ${hit} position${hit > 1 ? 's are' : ' is'} badly damaged. Engineers, get moving.` : 'Detonation. It missed everything we have. Lucky.', { col: '#ff8a6a', pri: 3 }));
  HINTS.add(N.k, 2);
}
// the bomb under its parachute, and the circle it will flatten
function drawTsar(c) {
  const B = G.tsar; if (!B) return;
  const x = Math.round(B.x / 2), y = Math.round((B.y - B.z) / 2), sw = Math.sin(G.t * 1.6) * 1.2;
  c.fillStyle = 'rgba(0,0,0,.25)'; fleck(c, B.x / 2 - 4, B.y / 2 - 1, 8, 2); // shadow on the ground
  if (c === HD.c) { chuteBombFine(c, B.x / 2, (B.y - B.z) / 2, true); return; }
  for (const [dx] of [[-8], [-4], [0], [4], [8]]) pline(c, x + dx * .9 + sw, y - 13, x, y - 2, 'rgba(50,46,40,.8)');
  for (let i = -9; i <= 9; i++) { const h = Math.round(Math.sqrt(Math.max(0, 81 - i * i)) * .55); c.fillStyle = (Math.floor((i + 9) / 3) % 2) ? '#e8e2d2' : '#d0602a'; c.fillRect(x + i + Math.round(sw), y - 14 - h, 1, h + 2); }
  c.fillStyle = '#4a4a44'; c.fillRect(x - 2, y - 3, 5, 7); c.fillStyle = '#6a6a62'; c.fillRect(x - 1, y - 3, 2, 6); c.fillStyle = '#2a2a26'; c.fillRect(x - 3, y + 3, 7, 2);
}
function drawTsarRing() {
  const A = G.tsar || G.bearAim; if (!A) return;
  ctx.save(); ctx.strokeStyle = G.tsar ? 'rgba(255,60,40,.85)' : 'rgba(255,120,60,.45)'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -performance.now() / 50;
  ctx.beginPath(); ctx.arc(A.x, A.y, BEAR.r1, 0, TAU); ctx.stroke();
  ctx.lineWidth = 1.5; ctx.strokeStyle = G.tsar ? 'rgba(255,140,60,.55)' : 'rgba(255,160,80,.25)'; ctx.beginPath(); ctx.arc(A.x, A.y, BEAR.r2, 0, TAU); ctx.stroke(); ctx.restore();
  LAB.map(G.tsar ? `TSAR BOMBA  ${Math.max(0, Math.ceil(G.tsar.T - G.tsar.t))}` : A.early ? 'BEAR EXPECTED (AWACS)' : 'BEAR TARGET', A.x, A.y - BEAR.r1 - 12, 18, G.tsar ? '#ff4a3a' : '#ffa060');
}
HINT_TXT.bear = ['Tu-95 Bear', 'A strategic bomber with a special weapon. It flies slowly straight for the biggest cluster of your positions. Air defence and fighters can shoot it down before it reaches the circle.'];
HINT_TXT.tsar = ['Tsar Bomba', 'Every position inside the inner circle was destroyed, and those in the outer circle are badly damaged. Engineers can repair the damaged ones. The ground where the others stood is irradiated: nothing can be built there.'];
