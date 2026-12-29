// ============================================================================
// THE SUPPORT UNITS (James, 28 Dec 2026: "5 new powerful units to be released from level 20 or so ... expensive and their
// role should be to enhance other units in some way", then "Add these new units inc the radar", and "I don't think these
// things need an additional special ability", so none of them has a button). Not one of them fires a shot.
//   ammo  Ammunition Point (mission 20)        positions within reach reload faster. Goes up with a bang
//   rap   Regimental Aid Post (21; James, 29 Dec: "help people heal and return to the battle quicker", "call it a RAP with authentic uk
//                                              unit designation"). Men within reach heal, trenches get their replacements three times as fast, and
//                                              three in four men of a dropped-in squad who fall there come back. The rules are at the end of this file
//   ffr   Firefinder Radar (22)                whole map: shells are corrected on to the target and do more, Soviet barrages do half the
//                                              damage, and counter-battery fire hits harder
//   awr   Air-Warning Radar (24)               whole map: air defence reaches further at aircraft, and warned crews take less harm from the air
//   cp    Regimental Command Post (26)         positions within reach hit harder, see further, and lose half as much to weather. Losing it shakes them
//   farp  Helicopter Refuelling Point (28)     gunships land, rearm and attack once more; call-ins are ready sooner
// Each takes a building site. One of each and two in all per battle, no upgrade levels. One that is suppressed, wrecked or
// still being set up gives no help. The block models and the drawing are in 07zzf_supportart.js.
// ============================================================================
const SUP = {
  max: 2, reach: 250,
  ammo: { rate: 1.2, blast: 130, dmg: 90 },
  rap: { reach: 400, heal: .1, back: 3, lost: 4, wait: 10 },   // reach: its ambulances go further than the others' lorries; share of a man's strength that comes back each second, how much faster replacements come, one in how many dropped-in men is past helping, seconds a wounded man is treated before he walks back
  ffr: { dmg: 1.25, shift: 34, slew: 60, soften: .5, cb: 1.5 },   // artillery damage, how far a shell can be moved, how fast (metres on the map a second), what is left of a barrage's damage, counter-battery
  awr: { reach: 1.15, soften: .67 },
  cp: { dmg: 1.15, see: 1.12, shock: 5 },
  farp: { charge: 1.25, fill: 7, again: .7, wait: 45, blast: 100, dmg: 70 },   // call-ins recharge this much faster; seconds on the ground; how long the second visit lasts against the first; how long a crew waits on the pad for a target
};
const SUP_TYPES = ['ammo', 'rap', 'ffr', 'awr', 'cp', 'farp'], isSup = t => !!t && SUP_TYPES.includes(t.type), supReach = k => k === 'rap' ? SUP.rap.reach : k === 'ammo' || k === 'cp' ? SUP.reach : 0;
Object.assign(TDEF, {
  ammo: { name: 'Ammunition Point', names: ['Ammunition Point'], cost: [450], maxLv: 1, br: {}, sup: true, desc: 'An armoured ammunition carrier, stacked shells and lorries running rounds out to the guns. Every position in reach reloads faster. If it is destroyed it blows up, and the positions beside it suffer.' },
  rap: { name: 'RAP', names: ['RAP'], cost: [350], maxLv: 1, br: {}, sup: true, desc: 'The Regimental Aid Post of the 3rd Battalion, The Royal Anglian Regiment: a doctor, his medics and an armoured ambulance. Men in reach recover while they fight, trenches fill up again sooner, and most paratroopers and Marines who fall nearby are sent back. It does nothing for guns or vehicles.' },
  ffr: { name: 'Firefinder Radar', names: ['Firefinder Radar'], cost: [500], maxLv: 1, br: {}, sup: true, desc: 'A radar that follows shells in flight. Your artillery positions correct their fire while it is still in the air, positions are warned before a Soviet barrage lands, and the guns that fired it are hit harder. Men in the open are not protected. Soviet artillery will want it gone.' },
  awr: { name: 'Air-Warning Radar', names: ['Air-Warning Radar'], cost: [500], maxLv: 1, br: {}, sup: true, desc: 'A turning radar that sees low-flying aircraft before anyone else does. Air defence opens fire sooner, and positions are ready when the rockets and bombs come down. Men in the open are not protected. It does nothing against tanks or artillery.' },
  cp: { name: 'Regimental Command Post', names: ['Regimental Command Post'], cost: [600], maxLv: 1, br: {}, sup: true, desc: 'Three command carriers back to back under one tent. The positions in reach share what they see and hit the targets that matter, even at night and in fog. If it is destroyed they are pinned down until they sort themselves out.' },
  farp: { name: 'Helicopter Refuelling Point', names: ['Helicopter Refuelling Point'], cost: [650], maxLv: 1, br: {}, sup: true, desc: 'Fuel lorries and stacked rockets in a field. Cobras, Apaches and Gazelles land here, fill up and go back for a second attack, and all your call-ins are ready sooner. Hinds will come looking for it.' },
});
const SUP_LINES = {
  ammo: [`Positions within ${SUP.reach} reload ${Math.round((SUP.ammo.rate - 1) * 100)}% faster`, 'Explodes if destroyed'],
  rap: [`Men within ${SUP.rap.reach} recover ${Math.round(SUP.rap.heal * 100)}% of their strength a second`, 'Trenches in reach get replacements three times as fast', 'Three in four dropped-in men who fall in reach come back'],
  ffr: [`Whole map: artillery positions do ${Math.round((SUP.ffr.dmg - 1) * 100)}% more damage`, `Soviet barrages do ${Math.round((1 - SUP.ffr.soften) * 100)}% less damage to positions`, `Counter-battery fire ${Math.round((SUP.ffr.cb - 1) * 100)}% stronger`],
  awr: [`Whole map: air defence reaches ${Math.round((SUP.awr.reach - 1) * 100)}% further at aircraft`, 'Jets and helicopters do a third less damage to positions'],
  cp: [`Positions within ${SUP.reach} do ${Math.round((SUP.cp.dmg - 1) * 100)}% more damage`, 'They see further, and weather costs them half as much range', `If it is lost they are pinned for ${SUP.cp.shock} seconds`],
  farp: ['Gunships land, rearm and make a second attack', `All call-ins ready ${Math.round((SUP.farp.charge - 1) * 100)}% faster`, 'Burns if destroyed'],
};
Object.assign(HINT_TXT, {
  ammo: ['Ammunition Point', 'Support units are new: open SUPPORT on a building site. They never fire, but they make other positions better. An Ammunition Point makes everything within reach reload 20% faster, so put it among your guns. You can have two support units, one of each kind.'],
  rap: ['Regimental Aid Post', 'The British have lent you a RAP. Build it from SUPPORT, close behind your trenches. Men in reach heal as they fight, replacements come up three times as fast, and most paratroopers who fall there return. It does nothing for guns or vehicles.'],
  ffr: ['Firefinder Radar', 'Works across the whole map, so put it on a quiet site. It corrects shells in the air, so your artillery positions do a quarter more damage, and Soviet barrages do half as much to your positions.'],
  awr: ['Air-Warning Radar', 'Works across the whole map. Air defence reaches further, and jets and helicopters do a third less damage to your positions. Worth having where Hinds come in numbers.'],
  cp: ['Regimental Command Post', 'Positions within reach hit 15% harder and weather costs them half as much range. Keep it safe: if it is destroyed they are all pinned for a few seconds.'],
  farp: ['Helicopter Refuelling Point', 'Cobras, Apaches and Gazelles land here to rearm and attack a second time, and your call-ins are ready sooner. Guard it with air defence.'],
});
Object.assign(CALLNAME, { ammo: 'POWDER', /* the British Army's radio name for a medical officer */ rap: 'STARLIGHT', ffr: 'TRACER', awr: 'LOOKOUT', cp: 'PALADIN', farp: 'PITSTOP' });
for (const k of SUP_TYPES) CALLCOL[k] = '#e8d8a0';
Object.assign(THP, { ammo: 260, rap: 260, ffr: 240, awr: 240, cp: 340, farp: 260 });
Object.assign(SOV_W.armour, { ammo: 1, rap: .5, ffr: .8, awr: .8, cp: 1.2, farp: .9 }); Object.assign(SOV_W.air, { ammo: 1.3, rap: .5, ffr: 1.1, awr: 1.6, cp: 1.3, farp: 3 });
Object.assign(SOV_W.atgm, { ammo: 1.2, rap: .4, ffr: 1, awr: 1, cp: 1.4, farp: 1.2 }); Object.assign(SOV_W.arty, { ammo: 2, rap: .5, ffr: 3.1, awr: 1.6, cp: 2.2, farp: 1.8 });
/* 3 R ANGLIAN were in Elizabeth Barracks, Minden, from January 1984 to February 1989, and the riflemen the Hueys bring are Royal Anglians too */
const SUP_UNIT = { ammo: 'Support Squadron, 11th ACR', rap: '3rd Battalion, The Royal Anglian Regiment', ffr: 'Target acquisition battery, V Corps Artillery', awr: 'Air Defense Battery, 11th ACR', cp: 'Headquarters Troop, 11th ACR', farp: '4th Squadron, 11th ACR (aviation)' };
const RAP_DOCTOR = 'Capt. Fraser, RAMC';   // the regimental medical officer: a doctor of the Royal Army Medical Corps who lives with the battalion
const SUP_SAY = {
  build: {
    ammo: ['Ammunition point is open. Come and get it.', 'Rounds are stacked and the trucks are rolling.'],
    rap: ['Aid post is open. Send us your wounded.', 'Stretchers are out and the kettle is on.'],
    ffr: ['Firefinder is up. We will see every shell they fire.', 'Radar is level and radiating. Sending corrections to the guns.'],
    awr: ['Air-warning radar is turning. Nothing sneaks in under this.', 'Scope is clear for now. We will shout when it is not.'],
    cp: ['Regimental command post is set up. All stations, report to us.', 'Maps are up and the radios are warm. Send your traffic.'],
    farp: ['Refuelling point is open. Fuel, rockets and coffee.', 'Pads are marked and the pumps are primed. Send them in.'],
  },
  pinned: ['We are under cover. You are on your own for a moment.', 'Heads down here. Nothing is moving until this stops.'],
  lost: { ammo: 'The ammunition point has gone up! Get away from it!', rap: 'We have lost the aid post. The wounded are on their own.', ffr: 'We have lost the Firefinder. Watch for their artillery.', awr: 'The air-warning radar is down. We will not see the next ones coming.', cp: 'The command post is gone. All stations, hold where you are.', farp: 'The refuelling point is burning. Helicopters, stay clear.' },
  shells: ['Shells in the air, tracked. Everybody down!', 'We have their guns. Take cover, then hit back.'],
  fit: ['Patched up and on his way back to you.', 'This one is fit to fight. Sending him forward.'],
  raid: ['Aircraft low and fast. Everybody under cover!', 'Hinds on the scope. Air defence, stand by.'],
};
/* is it giving any help at the moment? */
const supWorks = t => t.built >= BUILDUP && !(t.supT > 0) && !t.lifted && !t.doomed;
const supOn = k => !!(G.supOn && G.supOn[k]), supAt = k => supOn(k) && G.towers.find(t => t.type === k) || null;
const supCount = () => G.towers.reduce((n, t) => n + (isSup(t) ? 1 : 0), 0);
/* why one more of this kind cannot be built, or null */
const supFull = k => G.towers.some(t => t.type === k) ? 'You have one already' : supCount() >= SUP.max ? `You can have ${SUP.max} support units at a time` : null;
const supHelps = (k, o) => !isSup(o) && !o.lifted && (k === 'ammo' ? o.type !== 'dz' : k === 'cp' ? o.type !== 'dz' : k === 'rap' ? o.type === 'trench' : k === 'ffr' ? o.type === 'arty' : k === 'awr' ? o.type === 'aa' : false);
const supInReach = (k, x, y, o) => !supReach(k) || dist(x, y, o.x, o.y) <= supReach(k);
function updSupport(dt) {
  if ((G.supT = (G.supT || 0) - dt) > 0) return; G.supT = .25;
  const S = G.towers.filter(isSup), had = G.supOn, on = {}; if (!S.length && !had) return;
  for (const t of S) if (supWorks(t)) on[t.type] = true; G.supOn = S.length ? on : null;
  const A = S.filter(t => t.type === 'ammo' && on.ammo), C = S.filter(t => t.type === 'cp' && on.cp), M = S.filter(t => t.type === 'rap' && on.rap);
  for (const t of G.towers) { t.sAmmo = A.some(a => supHelps('ammo', t) && dist(a.x, a.y, t.x, t.y) <= SUP.reach); t.sCp = C.some(a => supHelps('cp', t) && dist(a.x, a.y, t.x, t.y) <= SUP.reach); t.sRap = M.some(a => supHelps('rap', t) && dist(a.x, a.y, t.x, t.y) <= SUP.rap.reach); }
  /* the radar calls out a raid: once for each lot of aircraft */
  if (on.awr) { const n = G.enemies.some(e => e.alive && e.air) || G.air.some(a => SOVJET[a.k]); if (n && !G.supRaid) tsay(supAt('awr'), pick(SUP_SAY.raid), { k: 'raid', gap: 40, pri: 1 }); G.supRaid = n; }
}
const supRate = t => t.sAmmo ? SUP.ammo.rate : 1;
const airReach = r => supOn('awr') ? r * SUP.awr.reach : r;
/* a command post halves what the weather takes */
const cpWx = (t, m) => t.sCp && m < 1 ? 1 - (1 - m) / 2 : m;
/* Firefinder: the shell's aim follows what its target has done since it was fired (stopped, sped up, turned off), up to a limit */
function ffrSteer(p, dt) {
  const e = p.at; if (!e.alive || p.T - p.t < .05) return; const [x, y] = predict(e, p.T - p.t);
  if (!p.ff0) { p.ff0 = [x, y]; p.ffx = 0; p.ffy = 0; return; }
  let dx = x - p.ff0[0], dy = y - p.ff0[1]; const d = Math.hypot(dx, dy); if (d > SUP.ffr.shift) { dx *= SUP.ffr.shift / d; dy *= SUP.ffr.shift / d; }
  let mx = dx - p.ffx, my = dy - p.ffy; const m = Math.hypot(mx, my), k = SUP.ffr.slew * dt; if (m < .01) return; if (m > k) { mx *= k / m; my *= k / m; } p.ffx += mx; p.ffy += my; p.x1 += mx; p.y1 += my; p.ffT = G.t;
}
/* harm done to positions from the air and by Soviet artillery, after a warning */
const warnAir = () => supOn('awr') ? SUP.awr.soften : 1, warnArt = () => supOn('ffr') ? SUP.ffr.soften : 1;
function ffrCall() { const t = supAt('ffr'); if (t) tsay(t, pick(SUP_SAY.shells), { k: 'shells', gap: 25, pri: 1 }); }
/* what losing one does to its neighbours. Called once it has gone from G.towers */
function supLost(t) {
  if (G.supOn) G.supOn[t.type] = false; G.supT = 0; const near = r => G.towers.filter(o => !o.lifted && dist(o.x, o.y, t.x, t.y) < r);
  if (t.type === 'ammo' || t.type === 'farp') {
    const S = SUP[t.type]; for (const o of near(S.blast)) damageTower(o, S.dmg * (1 - dist(o.x, o.y, t.x, t.y) / S.blast * .6));
    hurtFriendly(t.x, t.y, S.blast * .6, 60); LASTBY = null; splash(t.x, t.y, S.blast, t.type === 'ammo' ? 260 : 160, 'HE'); supBurn(t);
  }
  if (t.type === 'rap') for (const q of sqAll()) for (const so of q.soldiers) so.rapT = 0;   /* the men on its stretchers are lost with it */
  if (t.type === 'cp') for (const o of near(SUP.reach)) if (supHelps('cp', o)) { o.supT = Math.max(o.supT || 0, SUP.cp.shock); }
  supWrecks(t); RADIO.say('cmd', SUP_SAY.lost[t.type], { col: '#ff8a6a', pri: 2, gap: 0 });
}
/* the burnt-out vehicle lies where it stood, not in the middle of the site; a command post leaves all three carriers */
function supWrecks(t) {
  const w = G.wrecks[G.wrecks.length - 1], P = SUP_PLAN[t.type]; if (!w || w.x !== t.x || w.y !== t.y) return; [w.x, w.y] = svAt(t, P.own[0], P.own[1]);
  for (const [n, f, r, q] of P.parts) if (n === 'm577') { const [x, y] = svAt(t, f, r); G.wrecks.push({ x, y, ang: t.hullAng + q, set: SPR.veh.m577.wreck, t: 0, big: 1 }); }
}
/* the shells or the fuel going off, over the next few seconds */
function supBurn(t) {
  const am = t.type === 'ammo'; if (!am) AU.fuelUp(t.x, t.y); FX.explode(t.x, t.y, am ? 2.6 : 2.2, { metal: true, kind: am ? undefined : 'cluster' }); FX.crater(t.x, t.y, am ? 20 : 12); G.shake = Math.min(16, G.shake + 8);
  for (let i = 0; i < (am ? 14 : 9); i++) setTimeoutG(.15 + i * (am ? .22 : .3) + rand(0, .15), () => {
    const a = rand(0, TAU), r = rand(4, am ? 46 : 34), x = t.x + Math.cos(a) * r, y = t.y + Math.sin(a) * r * .8; FX.explode(x, y, rand(.4, am ? 1 : .8), { noShake: true, noCrater: true });
    if (am && Math.random() < .6) for (let k = 0; k < 3; k++) FX.add({ k: 'b', x, y, z: 6, vx: rand(-130, 130), vy: rand(-110, 110), vz: rand(60, 170), g: 260, drag: .6, ramp: RAMP.ember, r0: 2, r1: 1, life: rand(.7, 1.4), trail: .04, trailRamp: RAMP.smokeL });
    if (!am) for (let k = 0; k < 5; k++) FX.blob(x + rand(-6, 6), y + rand(-4, 4), RAMP.smoke, 3, rand(8, 14), rand(2.5, 4.5), { vz: rand(24, 46), vx: 8, a: .9, fadeIn: true });
  });
}
// ---- helicopters at the refuelling point ----
/* two places to land beside it: off the road, off the building sites, out of the water and the houses */
function farpPads(t) {
  if (t.pads) return t.pads; const C = [];
  for (let i = 0; i < 24; i++) for (const r of [84, 98]) {
    const a = i / 24 * TAU, x = t.x + Math.cos(a) * r, y = t.y + Math.sin(a) * r * .9; if (x < 50 || y < 60 || x > WW - 50 || y > WH - 50) continue; const nr = nearestRoad(x, y);
    let s = Math.min(0, dist(nr.x, nr.y, x, y) - 52) * 3 - (r - 84) * .3; for (const q of SLOTS) { const d = dist(q[0], q[1], x, y); if (d < 58) s -= (58 - d) * 3; } if (nearHouse(x, y, 34)) s -= 120; if (RIVERP && riverD(x, y) < 60 || inSea(x, y, 40)) s -= 400; C.push({ x, y, s, a });
  }
  C.sort((a, b) => b.s - a.s || a.a - b.a); const one = C[0] || { x: t.x, y: t.y + 70 }, two = C.find(c => dist(c.x, c.y, one.x, one.y) > 88) || one; return t.pads = [one, two];
}
/* a gunship out of missiles or time: true when it will land and rearm instead of going home. Once each */
function farpTurn(a) {
  const t = a.hp > 0 && !a.filled && supAt('farp'); if (!t) return false;
  const P = farpPads(t), busy = i => G.air.some(b => b !== a && b.farp === t && b.pad === i), i = !busy(0) ? 0 : !busy(1) ? 1 : -1; if (i < 0) return false;
  a.filled = true; a.farp = t; a.pad = i; a.st = 'farp'; a.dur = 0; if (!a.i) RADIO.say(gunCall(a), a.k === 'gazelle' ? 'Vautour is out of missiles. We land to rearm, and then we come back.' : 'Winchester. Going down to rearm, back in a moment.', { col: gunCol(a), pri: 1, gap: 0 });
  return true;
}
const gunCall = a => a.k === 'gazelle' ? GAZELLE.call : a.ah64 ? AH64.call : 'SNAKE 6', gunCol = a => a.k === 'gazelle' ? GAZELLE.col : a.ah64 ? '#b8e0ff' : '#9ad0ff';
/* somewhere to hover for the second attack: short of the nearest armour to an exit, on our side of it */
function farpTask(a) {
  const E = G.enemies.filter(e => e.alive && !e.air && e.vis !== false && e.x > 60 && e.x < WW - 30), T = E.filter(e => e.arm >= 2), e = firstOf(T.length ? T : a.k === 'gazelle' ? [] : E); if (!e) return null;
  const r = a.k === 'gazelle' ? 280 : 150; return [clamp(e.x - r, 60, WW - 60), clamp(e.y + (a.i ? 44 : -30), 50, WH - 40)];
}
function farpRun(a, dt) {
  const t = a.farp, gone = !G.towers.includes(t) || !supWorks(t) && a.st === 'farp', P = farpPads(t)[a.pad]; a.wire = false;
  if (gone) { a.z = Math.min(34, (a.z || 0) + dt * 20); if (a.z > 14 || a.st === 'farp') { a.st = 'out'; a.farp = null; } return true; }
  if (a.st === 'farp') {
    const d = approach(a, P.x, P.y, dt, 220, 50, 1.6, 2.6); if (d < 90) a.z += (3 - a.z) * Math.min(1, dt * 1.4);
    if (d < 6) { a.st = 'pad'; a.padT = 0; a.x = P.x; a.y = P.y; FX.puffDust(P.x, P.y, 10, 1.6); } return true;
  }
  if (supWorks(t) || a.padT > SUP.farp.fill) a.padT += dt; const up = a.padT > SUP.farp.fill;   /* under fire nobody pumps: the filling stops until they can work again. One that is full may leave */ a.x = P.x; a.y = P.y;
  if (!up || !(a.task = a.task || farpTask(a))) { a.z = Math.max(0, a.z - dt * 8); if (a.padT > SUP.farp.fill + SUP.farp.wait) { a.st = 'out'; a.farp = null; } if (Math.random() < dt * 3) FX.puffDust(P.x + rand(-30, 30), P.y + rand(-24, 24), 1, .8); return true; }
  a.z += dt * 16; if (a.z < 26) return true;
  [a.hx, a.hy] = a.task; a.task = null; a.st = 'in'; a.via = null; a.farp = null; a.hp = 1; a.again = true; a.age = Math.min(a.age || 0, 40); a.mcd = 1;
  a.dur = (a.dur0 || 20) * SUP.farp.again; if (a.ah64) { a.hf = AH64.hf; a.hyd = AH64.hy; } if (a.k === 'gazelle') a.hot = GAZELLE.hot; G.stats && (G.stats.rearm = (G.stats.rearm || 0) + 1);
  if (!a.i) RADIO.say(gunCall(a), a.k === 'gazelle' ? 'Vautour is full again. Allez, back to the tanks.' : 'Full tanks, full racks. Going back in.', { col: gunCol(a), pri: 1, gap: 0 });
  return true;
}
// ---- the menus ----
/* what a support unit would do from this place, for the panel beside its button */
function supWho(k, x, y) {
  if (k === 'farp') return []; const L = G.towers.filter(o => supHelps(k, o) && supInReach(k, x, y, o)); if (!L.length) return [k === 'ammo' || k === 'cp' ? 'No positions in reach yet' : k === 'rap' ? 'No trenches in reach yet: it still helps squads there' : k === 'ffr' ? 'You have no artillery yet: it still softens barrages' : 'You have no air defence yet: it still warns the crews'];
  const n = {}; for (const o of L) { const s = LOCK_SHORT[o.type + (o.branch || '')] || towerName(o); n[s] = (n[s] || 0) + 1; } return [`Would help ${plu(L.length, 'position')} now: ${Object.entries(n).map(([s, c]) => c > 1 ? `${s} ×${c}` : s).join(', ')}`];
}
const supAny = () => SUP_TYPES.some(k => has('towers', k));
/* the ring behind the SUPPORT button */
function supItems(m) {
  const [cx, cy] = SLOTS[m.slot], items = [], N = SUP_TYPES.length;
  SUP_TYPES.forEach((k, i) => {
    const a = (-90 + i * 360 / N) * Math.PI / 180, dx = Math.cos(a) * BUILD_R, dy = Math.sin(a) * BUILD_R, D = TDEF[k], cost = D.cost[0];
    if (!has('towers', k)) { items.push(lockItem(dx, dy, 'b_' + k, D.name, 'Support unit', firstLevelWith('towers', k), D.desc)); return; }
    const full = supFull(k), info = { title: D.name, sub: full || `Support unit  ·  ${supCount()} of ${SUP.max} built`, lines: SUP_LINES[k].concat(supWho(k, cx, cy)), desc: D.desc, cost, range: supReach(k), wxm: 1, sup: k };
    items.push(full ? { dx, dy, img: UI.icon[k], label: G.towers.some(t => t.type === k) ? 'BUILT' : 'LIMIT', ok: false, max: true, grey: true, fn: () => { }, info, id: 'b_' + k } : { dx, dy, img: UI.icon[k], cost, ok: G.supply >= cost, fn: () => { if (build(m.slot, k)) G.menu = null; }, info, id: 'b_' + k });
  });
  items.push({ dx: 0, dy: 0, img: UI.icon.supBack, isc: 2, label: 'BACK', ok: true, fn: () => { m.sup = false; UI.armed = null; }, info: { title: 'Back', sub: 'To the fighting positions', lines: [] }, id: 'supback' });
  return { cx, cy, items, build: true };
}
function supButton(m, dx, dy) { return { dx, dy, img: UI.icon.support, label: 'SUPPORT', ok: true, fn: () => { m.sup = true; UI.armed = null; }, info: { title: 'Support units', sub: `${supCount()} of ${SUP.max} built`, lines: ['They never fire. They make your other positions better.', 'One of each kind, two in all'], desc: 'Each takes a building site.' }, id: 'b_support' }; }
/* the panel for one that is built */
function supInfo(t) {
  const L = G.towers.filter(o => supHelps(t.type, o) && supInReach(t.type, t.x, t.y, o)).length, w = t.built < BUILDUP ? 'Setting up' : t.supT > 0 ? 'Under cover: giving no help' : t.type === 'farp' ? `Working  ·  ${plu(G.stats && G.stats.rearm || 0, 'helicopter')} rearmed` : t.type === 'rap' && G.stats && G.stats.rapBack ? `Working  ·  ${plu(G.stats.rapBack, 'man', 'men')} sent back` : `Working  ·  helping ${plu(L, 'position')}`;
  return { title: towerName(t), sub: t.unit || TDEF[t.type].name, lines: [`${towerCall(t)}  ·  ${t.cmdr || ''}`, `Condition ${Math.ceil(t.thp ?? 0)} / ${t.tmax || 0}`, w].concat(SUP_LINES[t.type]), desc: TDEF[t.type].desc };
}
/* lines on the panel of a position that is being helped */
const supGiven = t => [t.sRap && 'RAP: men heal, replacements three times as fast', t.sAmmo && `Ammunition Point: reloads ${Math.round((SUP.ammo.rate - 1) * 100)}% faster`, t.sCp && `Command Post: ${Math.round((SUP.cp.dmg - 1) * 100)}% more damage`, t.type === 'arty' && supOn('ffr') && `Firefinder: ${Math.round((SUP.ffr.dmg - 1) * 100)}% more damage`, t.type === 'aa' && supOn('awr') && `Air-warning radar: ${Math.round((SUP.awr.reach - 1) * 100)}% more reach`].filter(Boolean);
/* on the map: the reach, and a ring round everything in it */
function supOverlay() {
  if (!G.menu) return; const I = UI.hover && UI.hover.info, t = G.menu.kind === 'tower' ? G.menu.tower : null, k = t ? isSup(t) && t.type : G.menu.kind === 'build' && G.menu.sup && I && I.sup; if (!k) return;
  const [x, y] = t ? [t.x, t.y] : SLOTS[G.menu.slot]; if (t && supReach(k)) rangeCircle(x, y, supReach(k));
  ctx.save(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(168,224,112,.9)'; ctx.setLineDash([6, 5]); for (const o of G.towers) if (supHelps(k, o) && supInReach(k, x, y, o)) { ctx.beginPath(); ctx.arc(o.x, o.y, 30, 0, TAU); ctx.stroke(); } ctx.restore();
}
// ---- the Regimental Aid Post ----
/* a man of a dropped-in squad (paratroopers, Marines, a jeep's crew) has fallen: three in four of those in reach of a working aid post are carried to it.
   A squad that has called final protective fire on itself is lost with everyone in it. Riflemen on loan (temp) and the men of a trench are not: a trench gets its replacements anyway */
function rapSave(so) {
  const q = so.tower, r = supAt('rap'); if (!r || !q || q.type !== 'para' || q.doomed || so.temp || dist(so.x, so.y, r.x, r.y) > SUP.rap.reach) return;
  G.rapN = (G.rapN || 0) + 1; if (G.rapN % SUP.rap.lost) so.rapT = SUP.rap.wait;
}
const rapHeld = so => so.rapT > 0;   // on a stretcher there: Dustoff leaves him, and his squad is not finished
function updRap(dt) {
  const r = supAt('rap');
  if (r) { const k = SUP.rap.heal * dt, mend = m => { if (m.hp < m.max && dist(m.x, m.y, r.x, r.y) <= SUP.rap.reach) m.hp = Math.min(m.max, m.hp + m.max * k); }; friendlySoldiers().forEach(mend); for (const en of G.engs || []) if (en.alive && !en.gone) mend(en); }
  if (!G.rapN) return; const home = r || G.towers.find(t => t.type === 'rap');
  for (const q of G.squads) for (const so of q.soldiers) {
    if (!rapHeld(so)) continue; if (home && !r) continue;   /* pinned: nobody is treated. Sold: they go back at once */
    if (home && (so.rapT -= dt) > 0) continue;
    so.rapT = 0; so.alive = true; so.away = false; so.hp = so.max; so.target = null; so.deadT = 0; if (home) { so.x = home.x + rand(-8, 8); so.y = home.y + 14; }
    if (G.stats) G.stats.rapBack = (G.stats.rapBack || 0) + 1; floater(so.x, so.y - 16, 'BACK IN THE FIGHT', '#a8e070', 1.8, 18); if (home) tsay(home, pick(SUP_SAY.fit), { k: 'fit', gap: 25 });
  }
}
