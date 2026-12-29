// ---------------------------------------------------------------------------
// POSITION DAMAGE AND ENGINEER REPAIRS
// Every position has a condition. Tank main guns, ATGMs, Hind rockets, artillery,
// Grad salvoes and Spetsnaz satchels wear it down; at zero the position is destroyed.
// Crews patch up slowly once the shooting stops, but the real repairs come from the
// combat engineers: each engineer position fields a repair team that walks to the
// worst-damaged position in reach and works on it. Teams stack: two engineer
// positions on one wreck fix it twice as fast. A damaged position's menu can send
// every team to it, and badly hit positions call a Huey in with extra engineers.
// ---------------------------------------------------------------------------
const THP = { dz: 200, trench: 300, th: 340, arty: 280, aa: 260, ce: 320 };
const ENG_N = [2, 2, 3, 3, 4];               // engineers per engineer position, by level
const ENG_RATE = 8;                          // condition points each engineer restores per second
const ENG_REACH = 560;                       // how far a team walks from its own position
const CREW_RATE = 1.75, CREW_WAIT = 7;        // crews patch up slowly once nothing has hit them for a while
const towerMaxHp = t => Math.round((THP[t.type] || 300) * (1 + .18 * (t.level - 1)));
// keep condition in step with the level: an upgrade adds the extra condition, it does not heal the damage
function syncTowerHp(t) {
  const m = towerMaxHp(t);
  if (t.tmax === undefined) { t.tmax = m; t.thp = m; } else if (t.tmax !== m) { t.thp = Math.max(1, t.thp + (m - t.tmax)); t.tmax = m; }
}
function damageTower(t, dmg, why) {
  if (!t || !(dmg > 0) || t.lifted || !G.towers.includes(t)) return;
  syncTowerHp(t); t.thp -= dmg; t.hitT = G.t; if (dmg > 0 && dmg < 1e8) HINTS.add('underFire', 2);
  if (t.thp <= 0) { destroyTower(t, why); return; }
  if (why === false) return;
  const f = t.thp / t.tmax;
  if (f < .5 && !t.halfSaid) { t.halfSaid = true; tsay(t, pick(['Position is badly damaged! We need engineers!', 'We are falling apart up here, get the engineers over!', 'Half our gear is wrecked. Requesting engineers!']), { k: 'dmg', gap: 20, pri: 1 }); }
  if (f > .75) t.halfSaid = false;
}
function noteLost(t, why) {   /* for the after-action report: the timeline entry, and the position itself for the list of positions */
  evLog({ k: 'lost', call: towerCall(t), name: towerName(t), place: placeName(t.x, t.y), by: why ? [] : evNear(t.x, t.y), why, roads: towerRoads(t) });
  (G.lostPos || (G.lostPos = [])).push(t);
}
/* a position caught by one of our own nuclear weapons: gone with no radio call of its own (the detonation report counts them) */
function blastTower(t, why, big) {
  noteLost(t, why);
  for (const so of t.soldiers) if (so.target && so.target.blocker === so) so.target.blocker = null;
  G.towers = G.towers.filter(o => o !== t); G.wrecks.push({ x: t.x, y: t.y, ang: t.hullAng || 0, set: towerWreck(t), t: 0, big });
  if (G.menu && G.menu.tower === t) G.menu = null; if (G.sel && G.sel.ref === t) G.sel = null; if (G.repPri === t) G.repPri = null;
}
function destroyTower(t, why) {
  noteLost(t);
  for (const s of t.soldiers) { if (s.target && s.target.blocker === s) s.target.blocker = null; }
  G.towers = G.towers.filter(x => x !== t);
  G.wrecks.push({ x: t.x, y: t.y, ang: t.hullAng || 0, set: towerWreck(t), t: 0, big: 1.3 });
  FX.explode(t.x, t.y, 1.6, { metal: true }); FX.scorch(t.x, t.y, 16); AU.explosion(t.x, 1.6, t.y, 'cookoff');
  floater(t.x, t.y - 30, 'POSITION DESTROYED', '#ff4a3a', 2.4, 22);
  if (G.menu && G.menu.tower === t) G.menu = null;
  if (G.sel && G.sel.ref === t) G.sel = null;
  if (G.repPri === t) G.repPri = null;
  G.lostTowers = (G.lostTowers || 0) + 1;
  // the engineers of a destroyed engineer position go back with the survivors
  if (t.type === 'ce') G.engs = (G.engs || []).filter(en => en.home !== t);
  if (why !== false && !isSup(t)) RADIO.say('cmd', why || `${towerCall(t)} is gone. Position destroyed ${placeName(t.x, t.y)}.`, { col: '#ff8a6a', pri: 2 });
  HINTS.add('towerLost', 2); if (isSup(t)) supLost(t);
}
const damagedTowers = () => G.towers.filter(t => !t.lifted && t.tmax && t.thp < t.tmax - .5);
// armour in range of a position puts rounds into it: tanks hit hard, IFV cannon chips away
const TFIRE = { t72: { r: 230, dmg: 15, gun: 1 }, t80: { r: 240, dmg: 18, gun: 1 }, t64: { r: 230, dmg: 16, gun: 1 }, pt76: { r: 190, dmg: 10, gun: 1 }, bmp: { r: 180, dmg: 6 }, shilka: { r: 160, dmg: 5 }, btr70: { r: 150, dmg: 4 }, brdm: { r: 140, dmg: 3 } };
function updArmourFire(dt) {
  for (const e of G.enemies) {
    const W = TFIRE[e.type]; if (!W || !e.alive || e.air || e.vis === false) continue;
    e.tfCd = (e.tfCd ?? rand(3, 8)) - dt; if (e.tfCd > 0) continue;
    const nm = G.wx === 'night' ? .7 : 1, inR = o => !o.lifted && dist(o.x, o.y, e.x, e.y) < (nm < 1 && towerLit(o) ? W.r : W.r * nm) && !BLD.blocks(e.x, e.y, o.x, o.y) && !heavyHidden(o, e.x, e.y);   /* no shot through a building (20 Dec) */
    let t = e.tfT && G.towers.includes(e.tfT) && inR(e.tfT) ? e.tfT : null;   // keep the target while the gun comes round
    if (!t) { t = sovPick(G.towers.filter(inR), { cls: 'armour', x: e.x, y: e.y, r: W.r, dmg: W.dmg }); e.tfT = t; }   /* the most effective target, not just the nearest (build 118) */
    if (!t) { e.tfCd = 1; continue; }
    aimAt(e, t.x, t.y, 2, 2); if (!onAim(e, t.x, t.y)) { e.tfCd = .15; continue; }
    e.tfT = null; e.tfCd = rand(10, 15) * (W.gun ? 1 : .6);   // the round hits at once: thp already shows it, so no incoming mark (review, 7 Dec)
    const [mx, my] = gunTip(e);
    if (W.gun) { FX.muzzle(mx, my, e.tang, 2); AU.tankgun(e.x, e.y); } else { FX.muzzle(mx, my, e.tang, .7); if (Math.random() < .5) AU.autocannon(e.x, e.type !== 'brdm'); }
    if (smokeCovers(t)) { const ex = t.x + rand(-60, 60), ey = t.y + rand(-50, 50); FX.tracer(mx, my, ex, ey, trSB()); if (W.gun) FX.explode(ex, ey, .6, { silent: true, noShake: true }); continue; }
    FX.tracer(mx, my, t.x + rand(-6, 6), t.y + rand(-5, 5), W.gun ? trSB() : trS());
    if (W.gun) FX.explode(t.x + rand(-8, 8), t.y + rand(-6, 6), .7, { silent: true, noShake: true }); else FX.add({ k: 'sp', x: t.x + rand(-6, 6), y: t.y + rand(-5, 5), vx: rand(-60, 60), vy: rand(-60, 60), vz: rand(20, 50), drag: 4, life: .2, ramp: RAMP.spark });
    damageTower(t, W.dmg * (DIFF.hpLevel > 1.3 ? 1.15 : 1) * (towerLit(t) ? 1.15 : 1) * BLD.coverK(t));   /* less through cover (20 Dec) */
    if (W.gun && G.towers.includes(t) && Math.random() < .3) tsay(t, pick(['Main-gun round on our position!', 'Tank is shelling us!', 'Direct hit, we are taking damage!']), { k: 'tfire', gap: 18 });
  }
}
// the engineers: little figures that walk out from their engineer position and work on the damage
function newEngineer(x, y, home, temp) {
  return { x: x + rand(-8, 8), y: y + rand(-6, 6), ang: rand(0, TAU), walk: 0, home, temp, tgt: null, st: 'idle', ox: rand(-16, 16), oy: rand(10, 22), eng: true, alive: true, hp: 60, max: 60 };   // engineers out working are men in the open: a Shilka can cut them down
}
function engTarget(en) {
  const ok = t => t && G.towers.includes(t) && !t.lifted && t.thp < t.tmax - .5;
  if (ok(G.repPri)) return G.repPri;                            // the player sent everyone here
  if (en.temp && ok(en.call)) return en.call;                    // flown in for this position
  const from = en.home || en, reach = en.home ? ENG_REACH : 1e9;
  let best = null, bs = -1;
  for (const t of damagedTowers()) {
    const d = dist(t.x, t.y, from.x, from.y); if (d > reach) continue;
    const s = (1 - t.thp / t.tmax) * 2 + (G.t - (t.hitT || -99) < 6 ? .4 : 0) - d / 2000; // worst damage first, under fire next, nearest after
    if (s > bs) { bs = s; best = t; }
  }
  return best;
}
function updRepairs(dt) {
  G.engs = G.engs || [];
  // keep each engineer position's team up to strength
  for (const t of G.towers) if (t.type === 'ce' && !t.lifted) {
    const want = ENG_N[clamp(t.level, 1, 5) - 1], have = G.engs.filter(en => en.home === t).length;
    t.engCd = Math.max(0, (t.engCd || 0) - dt);   // a lost engineer is replaced after a while, not at once
    for (let i = have; i < want && !(t.engCd > 0); i++) { G.engs.push(newEngineer(t.x, t.y + 12, t, 0)); if (t.engLost) { t.engLost--; t.engCd = t.engLost ? 12 : 0; } }
  }
  // positions being lifted by a Chinook take their team with them
  G.engs = G.engs.filter(en => !en.home || (G.towers.includes(en.home) && !en.home.lifted));
  if (G.repPri && !(G.towers.includes(G.repPri) && G.repPri.thp < G.repPri.tmax - .5)) { if (G.repPri && G.towers.includes(G.repPri)) tsay(G.repPri, pick(['Engineers are done. We are back to full strength!', 'Repairs complete. Thanks, sappers!']), { k: 'fixed', gap: 10 }); G.repPri = null; }
  const working = new Map();
  for (const en of G.engs) {
    if (en.temp) { en.temp -= dt; if (en.temp <= 0) { en.gone = true; FX.puffDust(en.x, en.y, 3, .5); continue; } }
    if (en.dodgeT > 0) continue;   // diving clear of a tank: the crush code is moving him
    en.think = (en.think || 0) - dt;
    if (en.think <= 0) { en.think = .5 + Math.random() * .3; const t = engTarget(en); if (t !== en.tgt) { en.tgt = t; en.ox = rand(-18, 18); en.oy = rand(12, 24) * (Math.random() < .5 ? -1 : 1); } }
    const t = en.tgt && G.towers.includes(en.tgt) ? en.tgt : null;
    let gx, gy;
    if (t) { gx = t.x + en.ox; gy = t.y + en.oy; } else if (en.home) { gx = en.home.x + en.ox * .8; gy = en.home.y + Math.abs(en.oy); } else { gx = en.x; gy = en.y; }
    const d = dist(en.x, en.y, gx, gy);
    if (d > 3) { en._goal = [gx, gy]; const sp = 44, k = Math.min(1, sp * dt / d); en.x += (gx - en.x) * k; en.y += (gy - en.y) * k; en.ang = Math.atan2(gy - en.y, gx - en.x); en.walk += sp * dt; en.st = t ? 'go' : 'idle'; }
    else if (t) { en.st = 'work'; en.ang = Math.atan2(t.y - en.y, t.x - en.x); working.set(t, (working.get(t) || 0) + 1); if (Math.random() < dt * 5) FX.add({ k: 'sp', x: en.x + Math.cos(en.ang) * 5, y: en.y + Math.sin(en.ang) * 5, vx: rand(-40, 40), vy: rand(-40, 40), vz: rand(10, 40), drag: 4, life: .2, ramp: RAMP.spark }); }
    else en.st = 'idle';
    en.x = clamp(en.x, 10, WW - 10); en.y = clamp(en.y, 10, WH - 10);
  }
  G.engs = G.engs.filter(en => !en.gone);
  // the work itself: every engineer on site adds to the rate
  for (const [t, n] of working) {
    const was = t.thp; t.thp = Math.min(t.tmax, t.thp + n * ENG_RATE * dt); G.repairedHp = (G.repairedHp || 0) + (t.thp - was);
    if (Math.random() < dt * 1.5) floater(t.x + rand(-8, 8), t.y - 22, '+' + Math.max(1, Math.round(n * ENG_RATE)), '#8adf6a', .7, 15);
    if (was < t.tmax && t.thp >= t.tmax) floater(t.x, t.y - 30, 'REPAIRED', '#a8e070', 1.6, 18);
    t.engOn = G.t;
  }
  // crews patch what they can themselves, slowly, once nothing has hit them for a while
  for (const t of G.towers) { syncTowerHp(t); if (t.thp < t.tmax && G.t - (t.hitT || -99) > CREW_WAIT) t.thp = Math.min(t.tmax, t.thp + CREW_RATE * dt); }
  updEngineerCalls(dt); updArmourFire(dt);
  updDamageFx(dt);
}
// what damage looks like: wisps of smoke when scratched, a thick column when badly hit,
// and black smoke with flames and sparks when the position is close to going up
function updDamageFx(dt) {
  for (const t of G.towers) {
    if (t.lifted || !t.tmax) continue; const f = t.thp / t.tmax; if (f >= .9) continue;
    const x = t.x + rand(-9, 9), y = t.y + rand(-6, 6), w = wx().wind || 0;
    if (f >= .6) { if (Math.random() < dt * 3) FX.blob(x, y, RAMP.smokeL, 1, rand(3, 5), rand(1.4, 2.2), { vz: rand(10, 16), vx: 6 + w * 10, a: .45 }); continue; }
    if (Math.random() < dt * (f < .35 ? 20 : 12)) FX.blob(x, y, f < .35 ? RAMP.smoke : RAMP.smokeL, 2, rand(6, 11), rand(2.2, 3.4), { vz: rand(16, 26), vx: 8 + w * 14, a: f < .35 ? .85 : .65 });
    if (f < .35) {
      if (Math.random() < dt * 10) FX.blob(t.x + rand(-7, 7), t.y + rand(-5, 5), RAMP.fire, 1, rand(1.5, 3), rand(.35, .6), { vz: rand(14, 24), a: .95 });
      if (Math.random() < dt * (f < .15 ? 9 : 4)) FX.add({ k: 'sp', x: t.x + rand(-6, 6), y: t.y + rand(-4, 4), vx: rand(-70, 70), vy: rand(-70, 70), vz: rand(30, 80), drag: 3, life: .3, ramp: RAMP.spark });
      if (Math.random() < dt * 3) FX.light(t.x, t.y, rand(26, 40), .35, 'warm', .7);
      if (f < .15 && Math.random() < dt * .5) { FX.explode(t.x + rand(-8, 8), t.y + rand(-6, 6), .35, { silent: true, noShake: true, noCrater: true }); AU.noiseHit && AU.ctx && AU.noiseHit({ x: t.x, y: t.y, buf: AU.brown, type: 'lowpass', f: 600, dec: .15, gain: .12 }); } // ammunition cooking off
    }
  }
}
// badly damaged positions with no engineers coming call a Huey in with a team
function updEngineerCalls(dt) {
  G.engHueyCd = Math.max(0, (G.engHueyCd || 0) - dt);
  G.engCallScan = (G.engCallScan || 0) - dt; if (G.engCallScan > 0) return; G.engCallScan = 1;
  for (const t of damagedTowers()) {
    if (t.thp > t.tmax * .5 || G.t - (t.engCallT || -99) < 40 || t.doomed) continue;
    // a team in reach will get round to it: only call the Huey when nobody can
    const coming = G.engs.some(en => en.tgt === t || (en.home && dist(en.home.x, en.home.y, t.x, t.y) <= ENG_REACH)) || G.air.some(a => a.k === 'huey' && a.mission === 'eng' && a.tgt === t);
    if (coming) continue;
    t.engCallT = G.t;
    const canFly = feat('huey') && wx().para && G.engHueyCd <= 0 && !G.air.some(a => a.k === 'huey' && a.mission === 'eng');
    tsay(t, canFly ? pick(['Requesting engineers by air! The position is coming apart!', 'We need sappers up here now. Can you fly some in?']) : pick(['No engineers in reach! We are patching it with tape and prayers.', 'Any engineers out there? This position will not take much more.']), { k: 'engcall', gap: 0, pri: 1 });
    if (canFly) { G.engHueyCd = 45; setTimeoutG(1.4, () => { if (G.towers.includes(t)) launchHuey(t, 'eng'); }); }
    break;
  }
}
// the damaged position's menu: send every engineer team to it, or call one in by air
function sendEngineers(t) {
  G.repPri = t; G.menu = null;
  const teams = G.engs.filter(en => en.home || en.temp).length;
  if (teams) { floater(t.x, t.y - 30, `${teams} ENGINEER${teams > 1 ? 'S' : ''} ON THE WAY`, '#a8e070', 1.8, 18); RADIO.say('SAPPER 4', pick([`All teams moving to ${towerCall(t)}. Have the kettle on.`, `Engineers re-tasked to ${towerCall(t)}. On our way.`]), { col: '#d8c890', pri: 1 }); return true; }
  if (feat('huey') && wx().para && !G.air.some(a => a.k === 'huey' && a.mission === 'eng')) { G.engHueyCd = 45; t.engCallT = G.t; launchHuey(t, 'eng'); return true; }
  floater(t.x, t.y - 30, 'NO ENGINEERS AVAILABLE', '#ff6a4a', 1.6, 18); return false;
}
function hueyEngineers(a) {
  const t = a.tgt, n = Math.random() < .35 ? 3 : 2;
  for (let i = 0; i < n; i++) { const en = newEngineer(a.hx, a.hy + 16, null, 75); en.call = t; G.engs.push(en); }
  FX.puffDust(a.hx, a.hy + 16, 12, 1.2); floater(a.hx, a.hy - 20, `ENGINEERS +${n}`, '#a8e070', 2.2, 18);
  RADIO.say(a.call, `${n} engineers on the ground with tools and timber. They are yours for a while.`, { col: a.col, pri: 1 });
}
function drawTowerDamage(c) {
  for (const t of G.towers) {
    if (!t.tmax || t.thp >= t.tmax - .5 || t.lifted) continue;
    hpBar(c, t.x / 2, t.y / 2 - 16, 18, t.thp / t.tmax);
  }
}
HINT_TXT.towerLost = ['Position destroyed', 'You can build on the same ground again. To save the next one, repair it in time: engineers mend positions in their reach, and REPAIR on a damaged position sends every team to it.'];
