// ---------------------------------------------------------------------------
// RECONNAISSANCE FLIGHTS, SPECIAL FORCES, NIGHT MISSIONS
// TR-1A (RAF Alconbury) passes that map the Soviet armour; E-3A Sentry orbits that
// give early warning of Soviet air; a Special Forces drop zone that sends out single
// specialists (artillery observer, forward air controller, Green Beret); and night
// missions lit by flare ships from both sides.
// ---------------------------------------------------------------------------
// ======================= TR-1 and E-3: random flights =======================
const TR1_FROM = 11, E3_FROM = 5;
function roadLabel(i) { return BASE_PATHS > 1 ? (ROADN[i] || 'Road ' + (i + 1)) : 'The road'; }
function updReconFlights(dt) {
  if (G.tut || !G.wave) return;
  const busy = G.spawning || G.enemies.length;
  // TR-1: from mission 12, every few minutes, a slow high pass that maps every enemy vehicle
  if (G.endless || LV >= TR1_FROM) {
    G.tr1Cd = (G.tr1Cd ?? rand(80, 150)) - dt;
    // a rarer rhythm than the E-3's, and never within a minute of it, so the two do not keep arriving together
    if (G.tr1Cd <= 0 && busy && !G.air.some(a => a.k === 'tr1')) { if (G.t - (G.e3At ?? -999) < 60) G.tr1Cd = rand(40, 70); else { G.tr1Cd = rand(210, 330); G.tr1At = G.t; launchTR1(); } }
  }
  // E-3: from mission 6, an orbit of a minute or so with early warning of Soviet air
  if ((G.endless || LV >= E3_FROM) && !G.e3Down) {   /* shot down: no more early warning today */
    G.e3Cd = (G.e3Cd ?? rand(40, 90)) - dt;
    if (G.e3Cd <= 0 && busy && !G.air.some(a => a.k === 'e3')) { if (G.t - (G.tr1At ?? -999) < 60) G.e3Cd = rand(40, 70); else { G.e3Cd = rand(150, 240); G.e3At = G.t; launchE3(); } }
  }
  G.tr1T = Math.max(0, (G.tr1T || 0) - dt); G.awacsT = Math.max(0, (G.awacsT || 0) - dt);
}
function launchTR1() {
  const y = rand(.25, .75) * WH;
  G.air.push({ k: 'tr1', spr: 'tr1', x: -120, y, ang: 0, spd: (WW + 240) / 26, p: 0 });
  G.tr1T = 26;
  RADIO.say('SNOOPY 41', pick(['TR-1 out of Alconbury, seventy thousand feet over your sector. Radar is mapping their armour.', 'Snoopy Four-One on station, high and slow. Side-looking radar is up.']), { col: '#b8c0d0', pri: 1 });
  setTimeoutG(9, tr1Report);
}
function tr1Report() {
  const veh = G.enemies.filter(e => e.alive && !e.air && e.def.r > 6);
  if (!veh.length) { RADIO.say('SNOOPY 41', 'Radar picture is clean. No enemy vehicles moving in your sector.', { col: '#b8c0d0', pri: 1 }); return; }
  const by = {}; for (const e of veh) { const r = by[e.path] = by[e.path] || {}; r[e.type] = (r[e.type] || 0) + 1; }
  const parts = Object.entries(by).map(([p, o]) => `${roadLabel(+p)}: ${Object.entries(o).sort((a, b) => (EDEF[b[0]].hp * b[1]) - (EDEF[a[0]].hp * a[1])).map(([k, n]) => nOf(k, n)).join(', ')}`);
  RADIO.say('SNOOPY 41', `Radar picture: ${parts.join('. ')}.`, { col: '#b8c0d0', pri: 2 });
  const tanks = veh.filter(e => e.arm >= 3).length; if (tanks >= 6) setTimeoutG(3, () => RADIO.say('cmd', `${tanks} tanks in the sector. Get the anti-armour positions ready.`, { pri: 1 }));
}
function launchE3() {
  const cx = rand(.2, .45) * WW, cy = rand(.3, .7) * WH;
  const R = Math.min(WW, WH) * .42, a0 = rand(0, TAU), sy = clamp(cy + Math.sin(a0) * R * .6, 60, WH - 60);
  G.air.push({ k: 'e3', spr: 'e3', cx, cy, R, a0, t: 0, life: 70, x: -220, y: sy, ang: 0, dome: 0, p: 0, inbound: true }); // flies in from the west to join its orbit
  G.awacsT = 70;
  RADIO.say('MAGIC', pick(['Magic is on station, NATO Sentry out of Geilenkirchen. We will call any air coming your way.', 'Magic, AWACS, on station. Picture is clear for now. We have eyes on everything that flies east of you.']), { col: '#d0c0ff', pri: 1 });
}
function updReconPlane(a, dt) {
  if (a.down) return updE3Down(a, dt);   /* the Sentry shot down by a Foxbat */
  if (a.k === 'tr1') { a.x += a.spd * dt; return a.x < WW + 260; }
  a.dome += dt * TAU / 10;
  if (a.inbound) { // run in to the orbit's entry point, then pick the orbit up there
    const ex = clamp(a.cx + Math.cos(a.a0) * a.R * .5, WW * .3, WW * .55), ey = clamp(a.cy + Math.sin(a.a0) * a.R * .4, WH * .35, WH * .65), d = dist(a.x, a.y, ex, ey);
    a.ang = turnTo(a.ang, Math.atan2(ey - a.y, ex - a.x), 1.2 * dt); a.x += Math.cos(a.ang) * 170 * dt; a.y += Math.sin(a.ang) * 170 * dt;
    if (d < 14) { // bank towards whichever side keeps the whole circle on the map
      a.inbound = false; a.t = 0; a.R = Math.min(WW, WH) * .24;
      const side = [-1, 1].map(sd => { const cx = a.x - Math.sin(a.ang) * sd * a.R, cy = a.y + Math.cos(a.ang) * sd * a.R; return { sd, cx, cy, d: Math.max(0, a.R + 40 - cx) + Math.max(0, cx + a.R + 40 - WW) + Math.max(0, a.R + 40 - cy) + Math.max(0, cy + a.R + 40 - WH) + dist(cx, cy, WW / 2, WH / 2) * .05 }; }).sort((p, q) => p.d - q.d)[0];
      a.turn = side.sd;
    }
    return true;
  }
  a.t += dt;
  if (a.t <= a.life) { // the orbit: a constant gentle bank at constant speed, so the nose always leads
    const v = 120, om = v / a.R * (a.turn || 1); a.ang += om * dt; a.x += Math.cos(a.ang) * v * dt; a.y += Math.sin(a.ang) * v * dt;
    return true;
  }
  // off station: straight on along its heading, easing round to the west, until it is off the map
  if (!a.bye) { a.bye = true; RADIO.say('MAGIC', 'Magic is off station, relief in an hour. Good luck.', { col: '#d0c0ff', pri: 0 }); }
  a.ang = turnTo(a.ang, Math.PI, .35 * dt); a.x += Math.cos(a.ang) * 150 * dt; a.y += Math.sin(a.ang) * 150 * dt;
  return a.x > -320 && a.x < WW + 320 && a.y > -320 && a.y < WH + 320;
}
// the Bear is a big, slow target on radar: with an E-3 up, Magic sees it forming up a wave ahead
function bearHeadsUp(atWave) {
  if (!(G.awacsT > 0) || G.bearWarned === atWave || !G.air.some(a => a.k === 'e3' && a.t <= a.life)) return;
  G.bearWarned = atWave; const T = bearTarget(); G.bearAim = { x: T.x, y: T.y, early: true };
  RADIO.say('MAGIC', `Magic, long-range contact: a heavy, Tu-95 Bear, climbing out of East Germany on a westerly heading. Projected track ${placeName(T.x, T.y)}. Expect it with their next push.`, { col: '#d0c0ff', pri: 3 });
  setTimeoutG(3, () => RADIO.say('cmd', 'All stations: get air defence under that track before it arrives. Engineers, be ready.', { pri: 2 }));
  floater(Math.min(T.x, WW - 220), T.y - 60, 'AWACS: BEAR EXPECTED', '#d0c0ff', 3.5, 24);
}
// the E-3's early warning: Soviet air is called before it arrives, and arrives a little later
function awacsWarn(kind, x, y, launch) {
  if (!(G.awacsT > 0)) return false; const W = G.awacsSaid || (G.awacsSaid = {}), again = G.t - (W[kind] ?? -99) < 8; W[kind] = G.t;   /* a pair is one warning */
  const what = { su25: 'a Frogfoot', su22: 'a Fitter', mig23: 'a Flogger', an12: 'transports, An-12s, paratroop drop likely', mig25: 'a Foxbat, very high and very fast, a photo run', tu95: 'a heavy, a Tu-95 Bear, very slow, very big' }[kind] || 'fast movers';
  if (again) { /* said already */ }
  else if (kind === 'mig25') RADIO.say('MAGIC', 'Magic, early warning: a Foxbat, very high and very fast. Looks like a photo run. Ten seconds.', { col: '#d0c0ff', pri: 3 });   /* it crosses the whole sector, so no place */
  else RADIO.say('MAGIC', `Magic, early warning: ${what}, crossing the border. Expect it ${placeName(x, y)}. ${kind === 'tu95' ? 'Fifteen' : 'Ten'} seconds.`, { col: '#d0c0ff', pri: 3 });
  if (!again) floater(WW - 120, clamp(y, 80, WH - 80), 'AWACS: AIR INBOUND', '#d0c0ff', 3, 20);
  setTimeoutG(kind === 'tu95' ? 15 : 10, launch); return true;
}
// ======================= the Special Forces drop zone =======================
// a cleared field with a T of marker panels; from here single specialists go out
const OPS = {
  fo: { name: 'Artillery Forward Observer', short: 'FO', cost: 140, hp: 160, call: 'STEEL', col: '#ffb070', desc: 'Walks out to an observation post overlooking the enemy road and calls in extra artillery: HE on their columns, and smoke to screen positions under tank fire. He plots the Soviet guns for counter-battery fire: our batteries hit them harder and keep them quiet for longer. From a level 2 base he has three Copperhead laser-guided shells for tanks; from level 3, MLRS rocket ripples.' },
  fac: { name: 'Forward Air Controller', short: 'FAC', cost: 180, hp: 160, call: 'NAIL', col: '#9ad0ff', desc: 'A USAF forward air controller from the Tactical Air Control Party. From his post he talks A-10s onto armour, F-4 Phantoms with firebombs onto bunched infantry and trucks, F-111s at night or in bad weather, and late in the campaign now and then West German F-104 Starfighters onto light vehicles. From a level 2 base he can lase for the F-19 at night; from level 3 he can call a B-52 Arc Light on a big column (never over our own positions). While he is out, your own A-10 strikes hit 25% harder.' },
  gb: { name: 'Green Beret', short: 'SF', cost: 150, hp: 200, call: 'GRIZZLY', col: '#a8d070', desc: 'A 10th Special Forces sergeant with M16 and M203, an M60 and two LAWs. He raises a partisan cell behind the lines, lays small mines, and springs ambushes on infantry and light vehicles, and his LAWs can catch a tank from behind. Sabotage slows the Soviet columns near him. Depending on the area the cell is the Wolverines, the Rhön Foresters, the Kinzig Railwaymen or the Cut-off Reservists, and it grows as volunteers turn up and pick up RPGs from the dead, and once a trip he blows a bridge in front of a column.' },
};
/* DZ rework (James, 1 Dec): dearer, tougher and stronger. Operators take half damage from blast and cannon fire (dug in), set up further off the road, and the base itself lends towers near it a spotting bonus while it has a man out */
const FAC_CD = [20, 24], FO_CD = [8, 11], FAC_R = 550, FO_R = 420, DZ_SPOT = { r: 220, dmg: 1.1 };
const dzOps = t => (G.ops || []).filter(o => o.home === t).length;
/* one man comes with a new Drop Zone, and nobody chooses which (James, 29 Dec: "more expensive but include one random special forces person").
   He is worth DZ_GIFT of its price, so that much is not paid back when it is sold. If you have filled the place yourself by the time he
   lands, you get it as supply instead */
const DZ_GIFT = 120;
function dzGift(t) {
  setTimeoutG(2.5, () => {
    if (!G.towers.includes(t)) return; t.gift = DZ_GIFT; const out = k => (G.ops || []).some(o => o.alive && o.home === t && o.kind === k), L = Object.keys(OPS).filter(k => !out(k) && (k !== 'sas' || feat('sas')));
    if (!L.length || dzOps(t) >= t.st.ops) { G.supply += DZ_GIFT; floater(t.x, t.y - 30, '+' + DZ_GIFT, '#ffd84a', 1.6, 20); return; }
    const k = pick(L); if (recruitOp(t, k, true)) floater(t.x, t.y - 40, OPS[k].name.toUpperCase(), OPS[k].col, 2.4, 20);
  });
}
function recruitOp(t, kind, free) {
  const D = free ? Object.assign({}, OPS[kind], { cost: 0 }) : OPS[kind], cap = t.st.ops;
  if ((G.ops || []).some(o => o.alive && o.home === t && o.kind === kind)) { floater(t.x, t.y - 30, `${D.short} ALREADY OUT`, '#ff6a4a', 1.4, 18); return false; }
  if (dzOps(t) >= cap) { floater(t.x, t.y - 30, `DZ FULL: ${cap} OPERATOR${cap > 1 ? 'S' : ''} OUT`, '#ff6a4a', 1.6, 18); return false; }
  if (G.supply < D.cost) { floater(t.x, t.y - 30, 'Not enough supply', '#ff6a4a', 1.2, 18); return false; }
  G.supply -= D.cost; G.opN = G.opN || {}; G.opN[kind] = (G.opN[kind] || 0) + 1;
  const o = { kind, home: t, x: t.x + rand(-6, 6), y: t.y + 8, ang: 0, walk: 0, hp: D.hp, max: D.hp, st: 'out', alive: true, cd: 1, num: G.opN[kind], heat: 0, name: pick(NATO_NAMES), law: kind === 'gb' ? 3 : 0, m203: 0, partisans: [], dz: t };   /* dz: the base his kills and damage count for (07l_stats.js) */
  o.call = `${D.call} ${o.num}`; o.site = opSite(o);
  (G.ops = G.ops || []).push(o); if (!free) { AU.click(); G.menu = null; }
  if (G.opDead) { const i = G.opDead.findIndex(d => d.kind === kind && d.home === t), j = i >= 0 ? i : G.opDead.findIndex(d => d.kind === kind); if (j >= 0) G.opDead.splice(j, 1); }   // the replacement fills the gap
  RADIO.say(o.call, { fo: 'Forward observer moving out. I will set up an OP overlooking their road.', fac: 'TACP moving forward. Find me a hill and I will find you targets.', gb: 'Moving out. I will find some locals who want to fight and make the Soviets\' lives difficult.', sas: kind === 'sas' ? pick(SAS_SAY.go) : '' }[kind], { col: D.col, pri: 1 });
  return true;
}
// where an operator goes: off the enemy's road, well forward of our positions, in cover if there is any
function opSite(o) {
  let best = null, bs = -1e9;
  const fwd = o.kind === 'gb' ? [.18, .45] : o.kind === 'fo' ? [.25, .5] : o.kind === 'sas' ? [.2, .48] : [.35, .6];
  for (let pi = 0; pi < PATHS.length; pi++) { const P = PATHS[pi]; for (let k = 0; k < 10; k++) {
    const d = P.len * rand(fwd[0], fwd[1]), q = pathAt(P, d), sd = Math.random() < .5 ? -1 : 1, off = o.kind === 'gb' ? rand(75, 105) : rand(95, 135);
    const x = q.x + q.nx * sd * off, y = q.y + q.ny * sd * off; if (x < 40 || y < 40 || x > WW - 40 || y > WH - 40 || wetD(x, y) < 20 || blockedAt(x, y)) continue;
    const trees = TF.near ? TF.near(x, y, 50).length : 0, taken = (G.ops || []).some(p => p !== o && p.site && dist(p.site.x, p.site.y, x, y) < 120);
    const s = trees * 2 - (taken ? 50 : 0) - dist(x, y, o.home.x, o.home.y) / 400 + Math.random();
    if (s > bs) { bs = s; best = { x, y, path: pi, d }; }
  } }
  return best || { x: o.home.x + 60, y: o.home.y, path: 0, d: 0 };
}
function opSpotted(o, dt) {
  // a man alone is hard to see; a man who has just fired, or a crowd of partisans, much less so
  const hot = G.t - (o.firedT || -99) < 4, r = o.st === 'op' && !hot ? 38 : hot ? 110 : 60;
  let dmg = 0; for (const e of G.enemies) { if (!e.alive || e.air || e.para || e.hunter) continue; const d = dist(e.x, e.y, o.x, o.y), inf = e.def.r <= 6; if (d < (inf ? r : Math.min(r, 50))) dmg += (e.def.dps || 5) * (inf ? .4 : .2); }
  if (dmg <= 0) return;
  const group = [o].concat(o.partisans.filter(p => p.alive && !p.hidden)), v = pick(group); v.hp -= dmg * dt; v.hitT = G.t;
  if (v.hp <= 0) { v.alive = false; FX.puffDust(v.x, v.y, 4, .6); if (v === o) { o.deathBy = 'spotted'; opLost(o); } else { RADIO.say(o.call, pick([`Lost one of ${pgOf(o).name}.`, `They got one of ${pgOf(o).name}.`]), { col: OPS[o.kind].col, key: 'pdn' + o.num, gap: 10, pri: 0 }); } }
}
function opLost(o) {
  o.alive = false; G.ops = G.ops.filter(p => p !== o); opaLost(o);
  /* make a loss obvious (James, 2 Dec): a KIA marker where he fell, and a greyed, pulsing icon in the specialist strip until he is replaced */
  (G.kia = G.kia || []).push({ x: o.x, y: o.y, call: o.call, t: G.t });
  if (!o.opa && o.home && o.home.type === 'dz') (G.opDead = G.opDead || []).push({ kind: o.kind, call: o.call, home: o.home, t: G.t });
  for (const p of o.partisans) if (p.alive) { p.alive = false; FX.puffDust(p.x, p.y, 3, .5); }
  RADIO.say('cmd', `We have lost contact with ${o.call}, ${OPS[o.kind].name.toLowerCase()}. Presumed killed.`, { pri: 2 });
}
const opMove = (o, x, y, sp, dt) => { o._goal = [x, y]; const d = dist(o.x, o.y, x, y); if (d < 2) return true; const k = Math.min(1, sp * dt / d); o.x += (x - o.x) * k; o.y += (y - o.y) * k; o.ang = Math.atan2(y - o.y, x - o.x); o.walk += sp * dt; return false; };
function updOps(dt) {
  updDZSpot(dt);
  if (!G.ops) return;
  for (const o of G.ops.slice()) {
    if (!o.alive) continue;
    if (o.para) { opaDrop(o, dt); continue; }
    if (o.kind === 'sas') sasSupply(o, dt);
    if (!G.towers.includes(o.home) && !o.xt) o.home = { x: o.x, y: o.y }; // DZ lost: they carry on alone
    if (o.xt && updSkyhook(o, dt)) continue;   // waiting for, riding with, or dropping back from a Fulton pickup
    if (o.st === 'out') { if (opMove(o, o.site.x, o.site.y, 40, dt)) { o.st = o.kind === 'gb' ? 'train' : 'op'; o.trainT = 22; RADIO.say(o.call, { fo: `OP established ${placeName(o.x, o.y)}. Eyes on the road.`, fac: `In position ${placeName(o.x, o.y)}. Good view. Send me some aircraft.`, gb: `In the woods ${placeName(o.x, o.y)}. Making contact with the locals.`, sas: o.kind === 'sas' ? pick(SAS_SAY.set) : '' }[o.kind], { col: OPS[o.kind].col, pri: 1 }); } }
    else if (o.kind === 'fo') updFO(o, dt);
    else if (o.kind === 'fac') updFAC(o, dt);
    else if (o.kind === 'sas') updSAS(o, dt);
    else updGB(o, dt);
    if (o.alive) { opSpotted(o, dt); opDefend(o, dt); o.heat = Math.max(0, o.heat - .8 * dt); updSkyhookCalls(o); }
  }
  updHunters(dt);
}
// ---- the artillery forward observer ----
function updFO(o, dt) {
  o.cd -= dt; if (o.cd > 0) return;
  // a position under tank fire gets a smoke screen first
  const shot = G.towers.find(t => !t.lifted && G.t - (t.hitT || -99) < 4 && dist(t.x, t.y, o.x, o.y) < 600 && !smokeCovers(t) && G.enemies.some(e => e.alive && e.arm >= 2 && dist(e.x, e.y, t.x, t.y) < 260));
  if (shot && (o.smokeCd || 0) <= G.t) {
    o.cd = 9; o.smokeCd = G.t + 35; const nr = nearestRoad(shot.x, shot.y), cx = lerp(shot.x, nr.x, .6), cy = lerp(shot.y, nr.y, .6);
    RADIO.say(o.call, `Fire mission, smoke, ${placeName(cx, cy)}. Screen ${towerCall(shot)}.`, { col: OPS.fo.col, pri: 2 });
    o.heat += 15; o.actT = G.t; o.actAt = [cx, cy]; o.actK = 'smoke';
    for (let i = 0; i < 4; i++) setTimeoutG(2.5 + i * .3, () => { G.smokes.push({ x: cx + rand(-30, 30), y: cy + rand(-20, 20), r: 70, t: 0, life: 18, emit: 0 }); FX.puffDust(cx, cy, 6, 1); AU.noiseHit({ x: cx, f: 700, dec: .1, gain: .25 }); });
    return;
  }
  if (Math.random() < .5 && foCopperhead(o)) return;
  // HE on the densest knot of enemy he can see
  let best = null, bn = 0;
  for (const e of G.enemies) { if (!e.alive || e.air || dist(e.x, e.y, o.x, o.y) > FO_R) continue; let n = 0; for (const f of G.enemies) if (f.alive && !f.air && dist(f.x, f.y, e.x, e.y) < 55) n += f.arm >= 2 ? 2 : 1; if (n > bn) { bn = n; best = e; } }
  if (!best || bn < 3) { o.cd = 2; return; }
  o.cd = rand(FO_CD[0], FO_CD[1]);
  const q = pathAt(best.P, Math.min(best.P.len, best.d + 30)), n = 8;
  if (o.home && o.home.level >= 3 && (o.fm = (o.fm || 0) + 1) % 3 === 0) { foMLRS(o, q); return; }   // every third mission from a level 3 base is a rocket ripple
  if (navalCall(o, q)) { o.firedT = G.t - 2; o.actT = G.t; o.actAt = [q.x, q.y]; o.actK = 'navy'; o.heat += 30; return; }   // a warship on the gun line takes the mission
  RADIO.say(o.call, pick([`Fire mission. Troops and vehicles in the open ${placeName(q.x, q.y)}. Battery, six rounds, fire for effect.`, `Adjust fire... on target. Fire for effect, ${placeName(q.x, q.y)}.`]), { col: OPS.fo.col, key: 'fo' + o.num, gap: 0, pri: 1 });
  for (let i = 0; i < n; i++) setTimeoutG(1.2 + i * .35, () => G.proj.push({ k: 'shell', x0: -60, y0: q.y + rand(-200, 200), x1: q.x + rand(-40, 40), y1: q.y + rand(-30, 30), t: 0, T: 1.6, H: 260, p: 1, dmg: 110, splash: 42, owner: { strike: { k: 'fo', noBonus: true, dz: o.dz } } }));
  o.firedT = G.t - 2; o.actT = G.t; o.actAt = [q.x, q.y]; o.actK = 'arty'; o.heat += 30; // the guns are miles away; he is only exposed by his radio
}
// the observer works on the Soviet guns too: he plots their flashes, our batteries hit them harder and they stay quiet for longer
const foOut = () => (G.ops || []).some(o => o.alive && o.kind === 'fo' && !opGone(o) && o.st === 'op');
function foSpotBattery(A) {
  const o = (G.ops || []).find(p => p.alive && p.kind === 'fo' && !opGone(p) && p.st === 'op'); if (!o) return;
  A.located = 22;
  for (let k = 0; k < 4; k++) { const y0 = rand(200, WH - 200); G.proj.push({ k: 'cbshell', x0: -80, y0, x1: WW + 80, y1: y0 + rand(-60, 60), t: -(1.5 + k * .25), T: 2.6, H: 320, x: -80, y: y0, z: 0, dmg: 5 }); }
  RADIO.say(o.call, pick(['Counter-battery. I have their gun flashes. Sending the grid now.', 'I can see the muzzle flashes from here. Grid follows. Hit them.']), { col: OPS.fo.col, key: 'focb' + o.num, gap: 40, pri: 1 });
}
// Copperhead: a laser-guided 155mm shell on the worst tank he can see. Three a trip from a level 2 base
function foCopperhead(o) {
  if (!o.home || (o.home.level || 1) < 2) return false;
  if (o.cph === undefined) o.cph = 3; if (o.cph <= 0) return false;
  const tg = G.enemies.filter(e => e.alive && !e.air && e.arm >= 2 && dist(e.x, e.y, o.x, o.y) < FO_R).sort((a, b) => f19Danger(b) - f19Danger(a))[0];
  if (!tg) return false;
  o.cph--; o.cd = rand(FO_CD[0], FO_CD[1]);
  RADIO.say(o.call, pick(['Fire mission, Copperhead. I am lasing the lead tank.', 'Copperhead, Copperhead. Laser on. Shot, over.']), { col: OPS.fo.col, key: 'fo' + o.num, gap: 0, pri: 2 });
  const fl = 2.4, [px, py] = predict(tg, fl + 1.2);
  setTimeoutG(1.2, () => G.proj.push({ k: 'shell', x0: -60, y0: py + rand(-200, 200), x1: px, y1: py, t: 0, T: fl, H: 300, p: .6, dmg: 1, splash: 1, owner: { strike: { k: 'fo', how: 'copperhead', noBonus: true, dz: o.dz } } }));
  setTimeoutG(1.2 + fl, () => { if (!tg.alive) return; FX.explode(tg.x, tg.y, 1.3); LASTBY = { strike: { k: 'fo', how: 'copperhead', noBonus: true, dz: o.dz } }; hurt(tg, 700, 'AT', 'arty'); LASTBY = null; });
  floater(tg.x, tg.y - 26, 'LASED', '#ff4a3a', 3.6, 16);
  o.firedT = G.t - 2; o.actT = G.t; o.actAt = [tg.x, tg.y]; o.actK = 'arty'; o.heat += 25;
  return true;
}
// the Green Beret's demolition: a culvert or small bridge goes up in front of the column, which stops and bunches behind it
function gbDemo(o, P, dP, q) {
  FX.explode(q.x, q.y, 2.2); FX.crater(q.x, q.y, 14); FX.scorch(q.x, q.y, 16); G.shake = Math.max(G.shake || 0, 10);
  for (let k = 0; k < 10; k++) FX.puffDust(q.x + rand(-20, 20), q.y + rand(-14, 14), 3, 1.2);
  for (const e of G.enemies) if (e.alive && !e.air && e.P === P && e.d < dP && e.d > dP - 420) { e.slowT = Math.max(e.slowT, 15); e.slowF = Math.max(e.slowF, .9); }
  RADIO.say(o.call, pick([`Bridge is down ${placeName(q.x, q.y)}! Their column is stuck behind it.`, `Culvert blown ${placeName(q.x, q.y)}. They are backed up on the road. Hit them while they are bunched.`]), { col: OPS.gb.col, pri: 2 });
  o.firedT = G.t; o.heat += 20;
}
// a level 3 base can get the corps MLRS battery: twelve rockets rippled onto the knot from off the map
function foMLRS(o, q) {
  RADIO.say(o.call, pick([`Fire mission, rockets. Troops and armour ${placeName(q.x, q.y)}. One launcher, ripple, fire for effect.`, `Rocket mission ${placeName(q.x, q.y)}. Ripple twelve. Fire for effect.`]), { col: OPS.fo.col, key: 'fo' + o.num, gap: 0, pri: 2 });
  for (let i = 0; i < 12; i++) setTimeoutG(2 + i * .12, () => { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 70, tx = q.x + Math.cos(a) * r, ty = q.y + Math.sin(a) * r, x0 = -80, y0 = q.y + rand(-260, 260); G.proj.push({ k: 'rocket', x0, y0, x1: tx, y1: ty, t: 0, T: 1.4, H: 160, dmg: 95, splash: 40, tt: 0, owner: { strike: { k: 'fo', how: 'mlrs', noBonus: true, dz: o.dz } } }); });
  o.firedT = G.t - 2; o.actT = G.t; o.actAt = [q.x, q.y]; o.actK = 'arty'; o.heat += 30;
}
// the base itself: while it has a man out, towers near it get his target reports (checked once a second)
function updDZSpot(dt) {
  if ((G.dzSpotT = (G.dzSpotT || 0) - dt) > 0) return; G.dzSpotT = 1;
  const live = G.towers.filter(t => t.type === 'dz' && dzOps(t) > 0);
  for (const t of G.towers) t.dzB = t.type !== 'dz' && live.some(d => dist(d.x, d.y, t.x, t.y) < DZ_SPOT.r);
  G.facOut = (G.ops || []).some(o => o.alive && o.kind === 'fac' && !opGone(o) && o.st === 'op');
}
/* what Nail can call on grows with the campaign, so new aircraft keep arriving one at a time (James, 1 Dec: Op Alpha's
   air strikes should be just A-10s). A-10s always; the F-111 for night and bad weather once the F-111 strike is in the
   game (mission 6); F-4 firebombs from the mission after the DZ arrives (10); the F-19 once stealth is (11); Arc Light once the
   B-52s are (14). Endless mode has everything */
const facCan = k => !UNL || G.endless || ({ a10: true, f111: has('abil', 'f111'), f4: LV >= firstLevelWith('towers', 'dz') + 1, f19: feat('stealth'), arc: feat('arclight'), f104: feat('f104') })[k];
// Nail's Arc Light: the same three BUFFs as the call-in, but he will not put the box over our own positions
function facArcLight(o, tg) {
  const A = ABIL_LV.a10.st[2], S = Object.assign(stripAt(tg.x, tg.y, A.len), { k: 'b52', kills: 0, fac: true, dz: o.dz });
  if (friendliesInStrip(S, A.w + 30).length) return false;
  for (let i = 0; i < A.planes; i++) G.air.push({ k: 'b52', S, off: (i - 1) * 22, p: -1500 - i * 300, spd: 260, bombs: A.bombs, next: 0, dmg: A.dmg, w: A.w, i, last: i === A.planes - 1 });
  AU.jet(S.cx - S.ux * 900, S.cx + S.ux * 900, 6);
  RADIO.say(o.call, pick(roadOnce([`Blackhorse, Nail. Big column on the road ${placeName(tg.x, tg.y)}. Requesting Arc Light. The box is clear of friendlies.`, `Arc Light, Nail. Your box is the road ${placeName(tg.x, tg.y)}. No friendlies inside. Cleared to drop.`])), { col: OPS.fac.col, pri: 2 });
  setTimeoutG(3, () => RADIO.say('ARC LIGHT', pick(['Arc Light cell, three BUFFs at thirty thousand. Bombs in sixty seconds... make that twenty.', 'Cell of three inbound on your box.']), { col: '#d0c090', pri: 2 }));
  o.arcCd = G.t + 150; o.cd = rand(FAC_CD[0], FAC_CD[1]); o.firedT = G.t - 2; o.actT = G.t; o.actAt = [tg.x, tg.y]; o.actK = 'air'; o.heat += 20;
  return true;
}
// Nail's Ghost One: lases the four worst tanks for the F-19 when the weather or the dark keeps the Hogs home
function facF19(o) {
  const A = Object.assign({}, ABIL_LV.f111.st[1], { bombs: 2 }), tg = f19Targets(A.bombs).filter(e => dist(e.x, e.y, o.x, o.y) < FAC_R);
  if (!tg.length) return false;
  const cx = tg.reduce((s, e) => s + e.x, 0) / tg.length, cy = tg.reduce((s, e) => s + e.y, 0) / tg.length, a = (Math.random() < .5 ? 0 : Math.PI) + rand(-.4, .4);
  G.air.push({ k: 'f19', tx: cx, ty: cy, ux: Math.cos(a), uy: Math.sin(a), p: -1300, spd: 560, dropped: false, A, kills: 0, tgs: tg, fac: true, dz: o.dz });
  AU.jet(cx - Math.cos(a) * 600, cx + Math.cos(a) * 600, 1.4);
  RADIO.say(o.call, `Ghost One, Nail. Night work for you. Heavy armour ${placeName(cx, cy)}. I am lasing.`, { col: OPS.fac.col, pri: 2 });
  for (const e of tg) floater(e.x, e.y - 26, 'LASED', '#ff4a3a', 2.4, 16);
  o.ghostCd = G.t + 150;   /* Nail's Ghost One: two bombs, a long wait (toned down 1 Dec: it was the strongest thing in the game at night) */ o.cd = rand(FAC_CD[0], FAC_CD[1]); o.firedT = G.t - 2; o.actT = G.t; o.actAt = [cx, cy]; o.actK = 'air'; o.heat += 25;   // the laser gives him away a little
  return true;
}
// ---- the forward air controller (TACP) ----
function updFAC(o, dt) {
  o.cd -= dt; if (o.cd > 0) return;
  const near = G.enemies.filter(e => e.alive && !e.air && dist(e.x, e.y, o.x, o.y) < FAC_R);
  let tg = firstOf(near.filter(e => e.arm >= 1));
  if (!tg) tg = near.find(e => near.filter(f => dist(f.x, f.y, e.x, e.y) < 50).length >= 5); // a big knot of infantry will do
  /* the heavies (James, 1 Dec): from a level 3 base Nail can get a B-52 Arc Light cell on a big column, and from level 2 the F-19 for
     the worst tanks at night or in bad weather. Each has its own long wait so the Hogs and Phantoms still do most of the work */
  const lv = o.home && o.home.level || 1;
  if (lv >= 3 && facCan('arc') && G.t >= (o.arcCd || 0)) {
    let col = null, cs = 0; for (const e of near) { if (e.arm < 1) continue; let n = 0; for (const f of near) if (dist(f.x, f.y, e.x, e.y) < 120) n += f.arm >= 2 ? 2 : 1; if (n > cs) { cs = n; col = e; } }
    if (col && cs >= 14 && facArcLight(o, col)) return;
  }
  if (lv >= 2 && facCan('f19') && !wx().a10 && !['fog', 'storm', 'blizzard', 'rain', 'snow'].includes(G.wx) && G.t >= (o.ghostCd || 0) && near.some(e => e.arm >= 3 || e.def.boss) && facF19(o)) return;
  /* a knot of soft targets (riflemen, trucks, BMPs) gets the Phantoms and their firebombs (James, 1 Dec) */
  let soft = null, ss = 0;
  for (const e of near) { if (e.arm > 1) continue; let n = 0; for (const f of near) if (f.arm <= 1 && dist(f.x, f.y, e.x, e.y) < 55) n += f.arm ? 1.5 : 1; if (n > ss) { ss = n; soft = e; } }
  const heavy = near.some(e => e.arm >= 2);
  /* now and then a West German Starfighter gets the job instead of the Phantoms or a Hog, on anything lighter than a tank (James, 22 Dec) */
  if (facCan('f104') && wx().a10 && (soft && ss >= 4 && (!heavy || ss >= 6) ? Math.random() < F104.share : tg && tg.arm <= 2 && Math.random() < F104.shareHog)) { facF104(o, soft && ss >= 4 ? soft : tg); return; }
  if (facCan('f4') && soft && ss >= 4 && (!heavy || ss >= 6 || !wx().a10)) {
    o.cd = rand(FAC_CD[0], FAC_CD[1]);
    RADIO.say(o.call, pick(roadOnce([`Panther Two-One, Nail. Troops and trucks in the open ${placeName(soft.x, soft.y)}. Phantoms with nape, cleared hot.`, `Panther flight, Nail. Soft vehicles bunched on the road ${placeName(soft.x, soft.y)}. Burn them. Cleared hot.`])), { col: OPS.fac.col, pri: 2 });
    setTimeoutG(2.5, () => RADIO.say('PANTHER', pick(['Panther Two-One, in hot with nape.', 'Panther, two ships, Mark Seventy-Sevens. Rolling in.']), { col: '#c8d0a0', pri: 1 }));
    launchF4(o, soft);
    FX.add({ k: 'c', x: o.x, y: o.y, z: 4, vx: (soft.x - o.x) * .8, vy: (soft.y - o.y) * .8, vz: 90, g: 300, life: 1, ramp: ['#e8e0d0', '#c8c0b0'], s: 1 });
    o.firedT = G.t - 2; o.actT = G.t; o.actAt = [soft.x, soft.y]; o.actK = 'air'; o.heat += 35;
    return;
  }
  if (!tg) { o.cd = 3; return; }
  o.cd = rand(FAC_CD[0], FAC_CD[1]);
  const nr = nearestRoad(tg.x, tg.y), ux = Math.cos(nr.ang + Math.PI), uy = Math.sin(nr.ang + Math.PI);
  if (wx().a10) {
    RADIO.say(o.call, pick(roadOnce([`Hog One-One, Nail. Target is armour on the road ${placeName(tg.x, tg.y)}. Run in from the west, cleared hot.`, `One Hog inbound. I am marking with smoke, armour fifty metres north of the mark. Cleared hot.`])), { col: OPS.fac.col, pri: 2 });
    /* a single Hog, as the radio now says (James, 1 Dec: two were called but the wingman, 520 m behind on the same line, read as one): one pass hits about as hard as the old pair */
    G.air.push({ k: 'a10', cx: nr.x, cy: nr.y, ux, uy, p: -880, spd: 400, hit: new Set(), fired: false, ip0: 0, len: 280, dmg: 260, wing: 0, fac: true, dz: o.dz });
    AU.jet(nr.x - ux * 600, nr.x + ux * 600, 3.2);
  } else if (!facCan('f111')) {
    o.cd = 20; if (!o.holdSaid) { o.holdSaid = true; RADIO.say(o.call, wx().night ? 'No Hogs at night. I will keep watching and call them in at first light.' : 'Weather is too bad for the Hogs. Holding until it lifts.', { col: OPS.fac.col, pri: 1 }); } return;
  } else {
    RADIO.say(o.call, `${wx().night ? 'No Hogs at night.' : 'Weather is too bad for the Hogs.'} Aardvark flight, target ${placeName(tg.x, tg.y)}, cleared hot.`, { col: OPS.fac.col, pri: 2 });
    const a = Math.random() < .5 ? 0 : Math.PI; G.air.push({ k: 'f111', tx: tg.x, ty: tg.y, ux: Math.cos(a), uy: Math.sin(a), p: -1000, spd: 720, dropped: 0, dropT: 0, n: 10, dmg: 70, r: 75, fac: true, dz: o.dz });
    AU.jet(tg.x - 800, tg.x + 800, 2.6);
  }
  FX.add({ k: 'c', x: o.x, y: o.y, z: 4, vx: (tg.x - o.x) * .8, vy: (tg.y - o.y) * .8, vz: 90, g: 300, life: 1, ramp: ['#e8e0d0', '#c8c0b0'], s: 1 }); // marking round
  o.firedT = G.t - 2; o.actT = G.t; o.actAt = [tg.x, tg.y]; o.actK = 'air'; o.heat += 35;
}
// ---- the Green Beret and his partisans ----
function updGB(o, dt) {
  const live = o.partisans.filter(p => p.alive);
  if (o.st === 'train') {
    o.trainT -= dt; if (Math.random() < dt * 2) FX.puffDust(o.x + rand(-8, 8), o.y + rand(-6, 6), 1, .4);
    if (o.trainT <= 0) {
      o.st = 'ambush'; o.pg = o.pg || pickPGroup(); const g = pgOf(o), n = Math.min(randi(g.n[0], g.n[1]), Math.max(0, g.max - live.length));   /* which partisans answer him depends on the ground (build 121) */
      for (let i = 0; i < n; i++) o.partisans.push({ x: o.x + rand(-14, 14), y: o.y + rand(-10, 10), ang: 0, walk: 0, hp: g.hp, max: g.hp, alive: true, cd: rand(.5, 1.5), mineCd: rand(10, 25), ox: rand(-22, 22), oy: rand(-18, 18), partisan: true, pg: o.pg, rpg: g.rpg });
      if (n) RADIO.say(o.call, g.raise(n), { col: OPS.gb.col, pri: 2 });   /* back from a skyhook with his partisans still there: only the gaps are filled */
      if (n) RADIO.say(g.call, g.shout, { col: g.col, pri: 2, delay: 1 }); G.wolverines = true; (G.pgs = G.pgs || {})[o.pg] = true;
      HINTS.add('pg_' + o.pg, 2);
    }
    return;
  }
  // partisans: keep near him, shoot what passes, and sneak small mines onto the road
  for (const p of live) {
    opMove(p, o.x + p.ox, o.y + p.oy, 36, dt);
    pgFight(o, p, dt); pgRoadWork(o, p, dt);   /* each group fights its own way (build 121) */
  }
  // the ambush: only infantry and light vehicles; tanks go by unmolested
  /* the partisan cell grows: word gets round the villages and another volunteer turns up every minute, up to eight (James, 1 Dec) */
  { const g = pgOf(o); if (g.grow) { o.growT = (o.growT ?? g.grow) - dt;
    if (o.growT <= 0) { o.growT = g.grow; if (live.length < g.max) { o.partisans.push({ x: o.x + rand(-14, 14), y: o.y + rand(-10, 10), ang: 0, walk: 0, hp: g.hp, max: g.hp, alive: true, cd: rand(.5, 1.5), mineCd: rand(10, 25), ox: rand(-24, 24), oy: rand(-20, 20), partisan: true, pg: o.pg, rpg: g.rpg }); if (g.grows.length) RADIO.say(o.call, pick(g.grows), { col: OPS.gb.col, pri: 1 }); } } } }
  /* blow the bridge: once a trip, he drops a culvert or small bridge in front of a column on his road. Everything behind it is stuck for a while and bunches up */
  if (!o.demoDone && o.site && PATHS[o.site.path]) {
    const P = PATHS[o.site.path], dP = Math.min(P.len - 40, o.site.d + 60), q = pathAt(P, dP);
    const queue = G.enemies.filter(e => e.alive && !e.air && e.P === P && e.d < dP && e.d > dP - 320);
    if (queue.length >= 5 && !G.enemies.some(e => e.alive && !e.air && e.P === P && Math.abs(e.d - dP) < 25)) { o.demoDone = true; gbDemo(o, P, dP, q); }
  }
  /* sabotage: cut wires, felled trees, signposts turned round. Columns near him crawl (James, 1 Dec) */
  for (const e of G.enemies) if (e.alive && !e.air && dist(e.x, e.y, o.x, o.y) < 220 && e.slowF <= .15) { e.slowT = Math.max(e.slowT, .3); e.slowF = .15; }
  o.cd -= dt; if (o.cd > 0) return;
  /* a LAW up the back of a tank that has driven past: the engine deck is thin */
  if (o.law > 0) { const t = inRange(o.x, o.y, 120, e => !e.air && e.arm >= 2 && !e.boss && Math.cos(e.ang - Math.atan2(o.y - e.y, o.x - e.x)) < -.3)[0];
    if (t) { o.law--; o.cd = 1.2; o.ang = Math.atan2(t.y - o.y, t.x - o.x); o.firedT = G.t; o.actT = G.t; o.actAt = [t.x, t.y]; o.actK = 'fire'; o.heat += 6; LASTBY = { strike: { k: 'gb', noBonus: true, dz: o.dz } }; G.proj.push({ k: 'missile', x: o.x, y: o.y - 3, ox: o.x, oy: o.y, ang: o.ang, spd: 160, acc: 500, max: 340, turn: 3, tg: t, dmg: 380, type: 'AT', life: 2.5, owner: LASTBY }); FX.muzzle(o.x, o.y, o.ang, 1, true); AU.missile(o.x, 'law'); LASTBY = null;
      if (!o.lawSaid) { o.lawSaid = true; RADIO.say(o.call, 'LAW in the back of a tank. Engine deck is paper thin.', { col: OPS.gb.col, pri: 1 }); } return; } }
  const soft = inRange(o.x, o.y, 160, e => !outOfReach(e) && e.arm <= 1);
  if (!soft.length) { o.cd = .4; return; }
  if (!o.sprung) { o.sprung = true; RADIO.say(o.call, pick(['Ambush, ambush! Initiate!', 'Here they come. Hit them!']), { col: OPS.gb.col, pri: 2 }); }
  const e = firstOf(soft); o.ang = Math.atan2(e.y - o.y, e.x - o.x); o.firedT = G.t; o.actT = G.t; o.actAt = [e.x, e.y]; o.actK = 'fire'; o.heat += 3;
  LASTBY = { strike: { k: 'gb', noBonus: true, dz: o.dz } };
  if (o.law > 0 && e.arm === 1 && e.def.r > 6) { o.law--; G.proj.push({ k: 'missile', x: o.x, y: o.y - 3, ox: o.x, oy: o.y, ang: o.ang, spd: 160, acc: 500, max: 340, turn: 3, tg: e, dmg: 260, type: 'AT', life: 2.5, owner: LASTBY }); FX.muzzle(o.x, o.y, o.ang, .9); AU.missile(o.x, 'law'); o.cd = 1.2; RADIO.say(o.call, 'LAW out!', { col: OPS.gb.col, key: 'law' + o.num, gap: 5, pri: 0 }); }
  else if ((o.m203 -= 1) <= 0) { o.m203 = 4; const tx = e.x + rand(-6, 6), ty = e.y + rand(-6, 6); G.proj.push({ k: 'bomb', x0: o.x, y0: o.y, x1: tx, y1: ty, t: 0, T: .55, z0: 20, dmg: 45, splash: 26, src: 'gb', p: .45, owner: LASTBY }); o.cd = .5; AU.m203(o.x); }
  else { const n = soft.length > 2 ? 3 : 1; for (let k = 0; k < n; k++) { const t2 = soft[k % soft.length]; hurt(t2, soft.length > 2 ? 10 : 14, 'SA', 'gun'); FX.tracer(o.x, o.y, t2.x + rand(-4, 4), t2.y + rand(-4, 4), trN()); } o.cd = soft.length > 2 ? .2 : .45; if (Math.random() < .4) soft.length > 2 ? AU.autocannon(o.x, false) : AU.rifle(o.x); }
  LASTBY = null;
}
// the drop zone itself: a field with a T of orange marker panels, a windsock and a tent
function drawDZ(c, t) {
  const x = Math.round(t.x / 2), y = Math.round(t.y / 2);
  const fine = dzFine(c, x, y);
  if (!fine) { c.fillStyle = 'rgba(90,110,60,.55)'; c.beginPath(); c.ellipse(x, y, 17, 12, 0, 0, TAU); c.fill();
  c.fillStyle = '#e8702a'; c.fillRect(x - 6, y - 5, 13, 2); c.fillRect(x, y - 5, 2, 10); c.fillStyle = '#ffa060'; c.fillRect(x - 6, y - 5, 13, 1);
  c.fillStyle = '#4a3a26'; c.fillRect(x + 11, y - 9, 1, 8);
  c.fillStyle = '#3e4630'; c.beginPath(); c.moveTo(x - 15, y + 7); c.lineTo(x - 10, y + 1); c.lineTo(x - 5, y + 7); c.fill(); c.fillStyle = '#2a2e22'; c.fillRect(x - 11, y + 4, 2, 3); }
  const sw = hdSnap(Math.sin(G.t * 1.6)); c.fillStyle = '#ff6a2a'; c.fillRect(x + 12, y - 9 + sw, 4, 2); c.fillStyle = '#f0e6c8'; c.fillRect(x + 14, y - 9 + sw, 1, 2);
  for (let i = 0; i < t.st.ops; i++) { c.fillStyle = i < dzOps(t) ? '#4a5a2a' : '#a8d070'; c.fillRect(x - 4 + i * 4, y + 8, 3, 2); } // a light per operator: dark when he is out
}
// operator posts: a scrim net over the OP; partisans and the men themselves drawn as soldiers
function drawOpPosts(c) {
  for (const o of G.ops || []) if (o.alive && !o.para && o.st !== 'out' && o.kind !== 'gb') drawHide(c, o);
}
// specialists and partisans are camouflaged: drawn only while they give themselves away (shooting, calling
// guns, aircraft or smoke), while on the move, or while the player has one selected
const ACT_SHOW = 8;
const opActive = v => G.t - (v.actT ?? -99) < ACT_SHOW;
const opShown = o => opActive(o) || o.st === 'out' || /^x/.test(o.st || '') || (G.sel && G.sel.ref === o) || G.t - (o.hitT ?? -99) < 4;
function opItems(items, c) { swBoxes(items, c); for (const o of G.ops || []) { if (!o.alive) continue; if (!opGone(o) && opShown(o)) { if (o.kind === 'sas' && o.st === 'op') sasItem(items, c, o); else items.push({ y: o.y, sol: o }); } for (const p of o.partisans) if (p.alive && !p.hidden && opActive(p)) { const set = pgSprites(p.pg || 'wolv'); items.push({ y: p.y, f: () => { drawManSh(c, set, p, p.x, p.y, p.ang); drawMan(c, set, p, p.x, p.y, p.ang); } }); } } }
const ACT_TXT = { navy: 'NAVAL GUNFIRE', arty: 'FIRE MISSION', air: 'CALLING AIR STRIKE', smoke: 'CALLING SMOKE', sam: 'STINGER AWAY', fire: 'ENGAGING' };
// what an active specialist is doing, drawn in world space: a pulse on him, a dashed line to what he is working on, and a tag
function drawOpActivity() {
  if (!G || !G.ops) return; const z = 1 / ZOOM, pulse = (performance.now() / 600) % 1;
  const tags = [];
  for (const o of G.ops) {
    if (!o.alive) continue; const col = (OPS[o.kind] && OPS[o.kind].col) || '#c0e080';
    if (!opGone(o) && opActive(o)) tags.push({ x: o.x, y: o.y, at: o.actAt, txt: ACT_TXT[o.actK] || 'ENGAGING', a: clamp((ACT_SHOW - (G.t - o.actT)) / 2, 0, 1), long: o.actK !== 'fire', col });
    const P = o.partisans.filter(p => p.alive && !p.hidden && opActive(p));
    if (P.length) { const cx = P.reduce((s, p) => s + p.x, 0) / P.length, cy = P.reduce((s, p) => s + p.y, 0) / P.length, last = Math.max(...P.map(p => p.actT)); tags.push({ x: cx, y: cy, at: P[0].actAt, txt: pgOf(o).tag, a: clamp((ACT_SHOW - (G.t - last)) / 2, 0, 1), long: false, col: '#d8d090' }); }
  }
  // a specialist under half health pulses red, so you can see who needs pulling out
  for (const o of G.ops) if (o.alive && !o.opa && !opGone(o) && o.hp < o.max * .5) { ctx.save(); ctx.strokeStyle = '#ff4a3a'; ctx.lineWidth = 2 * z; ctx.globalAlpha = .9 * (1 - pulse); ctx.beginPath(); ctx.arc(o.x, o.y - 4, (7 + pulse * 12) * z * 1.2, 0, TAU); ctx.stroke(); ctx.restore(); }
  // where a specialist fell: a red cross and his callsign for 20 seconds
  if (G.kia) { G.kia = G.kia.filter(k => G.t - k.t < 20); for (const k of G.kia) { const a = clamp((20 - (G.t - k.t)) / 5, 0, 1); ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#ff4a3a'; ctx.lineWidth = 3 * z; const r = 6 * z;
    ctx.beginPath(); ctx.moveTo(k.x - r, k.y - r); ctx.lineTo(k.x + r, k.y + r); ctx.moveTo(k.x + r, k.y - r); ctx.lineTo(k.x - r, k.y + r); ctx.stroke();
    const f = 12 * z; ctx.font = `${f}px ${FH}`; const s = k.call + ' KIA', w = ctx.measureText(s).width + 8 * z; if (LAB.spot(k.x, k.y - r - 12.5 * z, w, 15 * z, 0) === null) { ctx.restore(); continue; } ctx.fillStyle = 'rgba(10,12,8,.78)'; ctx.fillRect(k.x - w / 2, k.y - r - 20 * z, w, 15 * z);
    ctx.fillStyle = '#ff6a4a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, k.x, k.y - r - 12.5 * z); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.restore(); } }
  // tags that would sit on top of each other are stacked upwards instead
  const fs = 13 * z; ctx.font = `${fs}px ${FH}`;
  tags.sort((p, q) => q.y - p.y);
  for (const g of tags) { g.w = ctx.measureText(g.txt).width + 10 * z; g.ty = LAB.spot(g.x, g.y - 26 * z, g.w, 17 * z, 6); }
  {
    for (const g of tags) {
      const c = g.col; ctx.save(); ctx.globalAlpha = g.a;
      ctx.strokeStyle = c; ctx.lineWidth = 1.5 * z; ctx.beginPath(); ctx.arc(g.x, g.y - 4, (8 + pulse * 10) * z * 1.2, 0, TAU); ctx.globalAlpha = g.a * (1 - pulse) * .9; ctx.stroke(); ctx.globalAlpha = g.a;
      if (g.at && g.long) { ctx.setLineDash([5 * z, 4 * z]); ctx.lineWidth = 1.5 * z; ctx.beginPath(); ctx.moveTo(g.x, g.y - 4); ctx.lineTo(g.at[0], g.at[1]); ctx.stroke(); ctx.setLineDash([]);
        const r = 9 * z; ctx.beginPath(); ctx.arc(g.at[0], g.at[1], r, 0, TAU); ctx.moveTo(g.at[0] - r * 1.5, g.at[1]); ctx.lineTo(g.at[0] + r * 1.5, g.at[1]); ctx.moveTo(g.at[0], g.at[1] - r * 1.5); ctx.lineTo(g.at[0], g.at[1] + r * 1.5); ctx.stroke(); }
      if (g.ty === null) { ctx.restore(); continue; }   /* a panel is over it */
      ctx.font = `${fs}px ${FH}`; const w = g.w, ty = g.ty;
      ctx.fillStyle = 'rgba(10,12,8,.78)'; ctx.fillRect(g.x - w / 2, ty - 9 * z, w, 17 * z); ctx.fillStyle = c; ctx.fillRect(g.x - w / 2, ty - 9 * z, 2 * z, 17 * z);
      ctx.fillStyle = c; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(g.txt, g.x, ty + .5 * z); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.restore();
    }
  }
}
// the specialist lights beside the call-in buttons: a column of three (more columns if there are more), each flashing red while that
// specialist is under attack and showing a skull and crossbones once he is killed, until he is replaced (James, 2 Dec)
const opUnderFire = o => G.t - (o.hitT || -99) < 1.5 || G.t - (o.shelledT || -99) < 1.5 || G.enemies.some(e => e.alive && e.hunter && dist(e.x, e.y, o.x, o.y) < 150);
function drawSkull(x, y, s, col) {   // a little pixel skull and crossbones, s = pixel size
  const P = ['..XXXXX..', '.XXXXXXX.', '.X..X..X.', '.XXXXXXX.', '..XX.XX..', '...XXX...', 'X.......X', '.XX...XX.', '...XXX...', '.XX...XX.', 'X.......X'];
  ctx.fillStyle = col; P.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === 'X') ctx.fillRect(Math.round(x + (i - 4.5) * s), Math.round(y + (j - 5.5) * s), Math.ceil(s), Math.ceil(s)); });
}
function opReplaceBlock(d) {   // why a dead specialist cannot be replaced right now, or null
  if (!G.towers.includes(d.home)) return 'DZ lost';
  if ((G.ops || []).some(o => o.alive && o.home === d.home && o.kind === d.kind)) return 'one already out';
  if (dzOps(d.home) >= d.home.st.ops) return 'DZ full';
  if (G.supply < OPS[d.kind].cost) return 'not enough supply';
  return null;
}
const opArmed = d => G.opArm && G.opArm.d === d && performance.now() - G.opArm.t < 3000;
function opReplaceClick(d, x, y) {
  const why = opReplaceBlock(d);
  if (!opArmed(d)) { G.opArm = { d, t: performance.now() }; AU.click(); return; }
  G.opArm = null;
  if (why) { floater(wX(x), wY(y) - 24, why === 'DZ full' ? 'DZ FULL: UPGRADE IT OR WAIT' : why.toUpperCase(), '#ff6a4a', 1.4, 18); return; }
  const m = G.menu; if (recruitOp(d.home, d.kind)) (G.opMsgs = G.opMsgs || []).push({ s: `${OPS[d.kind].short} REPLACED`, wx: wX(x), wy: wY(y) - 24, t: performance.now() }); else G.menu = m;
}
function drawOpStrip() {
  UI.abR2 = 0; if (!G || SCREEN !== 'play') return;
  if (G.opDead) G.opDead = G.opDead.filter(d => G.towers.includes(d.home));   // a lost DZ cannot replace anyone
  const L = (G.ops || []).filter(o => o.alive && !o.opa).map(o => ({ o })).concat((G.opDead || []).map(d => ({ d }))).slice(0, 9);
  if (!L.length) return;
  const x0 = (UI.abR || 10) + 30, yTop = UI.hudLift ? 586 : 628, gap = UI.hudLift ? 44 : 30, r = UI.hudLift ? 16 : 12, blink = Math.floor(performance.now() / 250) % 2;
  L.forEach((it, i) => {
    const x = x0 + Math.floor(i / 3) * (r * 2 + 12), y = yTop + (i % 3) * gap, k = it.o ? it.o.kind : it.d.kind, D = OPS[k], col = D.col, id = 'ops' + i, hv = isHover(id);
    if (boxHit([x - r - 4, y - r - 4, x + r + 8, y + r + 4], UI.infoB)) return;   // the info panel is over this one
    ctx.fillStyle = 'rgba(10,12,8,.85)'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    if (it.o) {
      const o = it.o, f = clamp(o.hp / o.max, 0, 1), fire = opUnderFire(o);
      if (fire && blink) { ctx.fillStyle = 'rgba(255,60,40,.85)'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = fire ? '#ff4a3a' : col; ctx.lineWidth = hv ? 3 : 2; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
      T(D.short, x, y + 1, r > 13 ? 13 : 11, fire && blink ? '#fff2e0' : col, 'center', FH, 1);
      ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x + r + 3, y - r + 2, 3, r * 2 - 4); ctx.fillStyle = f > .5 ? '#a8e070' : f > .25 ? '#ffd84a' : '#ff4a3a'; const hh = Math.round((r * 2 - 4) * f); ctx.fillRect(x + r + 3, y + r - 2 - hh, 3, hh);   // health, as a thin upright bar
      const st = opGone(o) ? 'In the air: skyhook pickup' : o.xt ? 'Waiting for the skyhook' : fire ? 'UNDER ATTACK' : o.st === 'op' ? 'In position' : 'Moving';
      hitC(x, y, r + 2, () => camCentre(o.x, o.y), { title: `${o.call} · ${D.name}`, sub: st, lines: [`Health ${Math.ceil(o.hp)} / ${o.max}`, f < .5 ? 'Badly hurt: pull him out by skyhook from the DZ' : 'Tap to look'] }, { id });
    } else {
      const d = it.d;
      ctx.strokeStyle = '#7a2a20'; ctx.lineWidth = hv ? 3 : 2; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
      drawSkull(x, y, r > 13 ? 2.4 : 1.8, '#e8e0c8');
      /* click the skull to send a replacement from his DZ, with a second click to confirm (James, 3 Dec) */
      const why = opReplaceBlock(d), armed = opArmed(d);
      if (armed) { ctx.strokeStyle = why ? '#ff6a4a' : '#ffe08a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, r + 4 + Math.sin(performance.now() / 120) * 2, 0, TAU); ctx.stroke(); { const s = why ? why.toUpperCase() : `REPLACE? ${D.cost}`, cl = why ? '#ff6a4a' : '#ffe08a', lx = x - r, ly = y - r - 10; (UI.late = UI.late || []).push(() => { ctx.font = `13px ${FH}`; const w = ctx.measureText(s).width; ctx.fillStyle = 'rgba(10,12,8,.85)'; ctx.fillRect(lx - 4, ly - 9, w + 8, 18); T(s, lx, ly, 13, cl, 'left', FH, 1); }); } }   /* drawn on top of everything but the pause screen (build 122) */
      hitC(x, y, r + 2, () => opReplaceClick(d, x, y), { title: `${d.call} · ${D.name}`, sub: 'Killed in action', lines: why ? [`Replacement: ${D.cost} supply`, `Cannot replace: ${why}`] : armed ? ['Click again to confirm', `Sends a new ${D.name.toLowerCase()} from his DZ for ${D.cost} supply`] : [`Replacement: ${D.cost} supply`, 'Click to replace (asks to confirm)'] }, { id });
    }
  });
  UI.abR2 = x0 + (Math.floor((L.length - 1) / 3) + 1) * (r * 2 + 12);
}
// ======================= the hunt: Spetsnaz go after our specialists =======================
// every fire mission, air strike call and ambush puts a specialist on the air or in sight.
// Once the Soviets have a fix, a Spetsnaz team is tasked to hunt him down; its leader calls
// artillery and air onto him when they have eyes on, and the team finishes it with small arms.
function updHunters(dt) {
  for (const o of G.ops) {
    if (!o.alive || o.st === 'out' || opGone(o) || o.heat < 70 || G.t < (o.huntCd || 0)) continue;
    const team = G.enemies.filter(e => e.alive && e.free && e.free.hunt === o);
    if (team.length) continue;
    o.huntCd = G.t + 45; o.fixes = (o.fixes || 0) + 1;
    const n = o.kind === 'gb' ? 4 : 3, nr = nearestRoad(o.x, o.y), P = PATHS[nr.path], d0 = Math.max(0, nr.s - rand(240, 360));
    for (let i = 0; i < n; i++) { const e = spawnEnemy('spz', nr.path, Math.max(0, d0 - i * 10)); e.free = { hunt: o, life: 140, done: 0, callA: G.t + rand(6, 10), callAir: G.t + rand(14, 20) }; e.hunter = true; }
    RADIO.say('KEYHOLE', `Intercept: Soviet direction-finding has a fix on ${o.call}. A Spetsnaz team is being sent to hunt him.`, { col: '#90ffb0', pri: 2 });
    setTimeoutG(1.5, () => { if (o.alive) RADIO.say(o.call, pick(['Copy. I will keep my head down.', 'Understood. Let them come.']), { col: OPS[o.kind].col, pri: 1 }); });
  }
}
// called from updSpetsnaz for a hunter: close on the target, call fire on him, then shoot
function updHunter(e, F, dt, stopped) {
  let o = F.hunt;
  if (!o || !o.alive || opGone(o)) { o = F.hunt = (G.ops || []).filter(p => p.alive && !opGone(p) && p.heat >= 40).sort((a, b) => dist(a.x, a.y, e.x, e.y) - dist(b.x, b.y, e.x, e.y))[0]; if (!o) { F.hunt = null; F.done = 9; return; } }
  F.life -= dt; if (F.life <= 0) { F.hunt = null; F.done = 9; return; }
  const d = dist(e.x, e.y, o.x, o.y), lead = G.enemies.find(x => x.alive && x.free && x.free.hunt === o) === e;
  // the team leader calls artillery, then aircraft, once he has eyes on
  if (lead && d < 280) {
    if (G.t > F.callA) { F.callA = G.t + rand(18, 24); const n = 6; for (let i = 0; i < n; i++) { const x1 = o.x + rand(-38, 38), y1 = o.y + rand(-30, 30); G.proj.push({ k: 'sshell', x0: WW + 60, y0: clamp(y1 + rand(-160, 160), 0, WH), x1, y1, t: -i * .25 - .6, T: 1.8, H: 120, x: WW + 60, y: y1, z: 0, barrage: { t: o, hit: false } }); } setTimeoutG(1.2, () => { if (o.alive) RADIO.say(o.call, pick(['Incoming! They have my position!', 'Artillery on me! They know where I am!']), { col: OPS[o.kind].col, key: 'inc' + o.call, gap: 8, pri: 2 }); o.shelledT = G.t; }); }
    if (G.t > F.callAir && feat('sovAir') && wx().para) { F.callAir = G.t + rand(40, 50); launchSovJet('su25', o); }
  }
  if (stopped) return;
  if (d > 95) { e._goal = [o.x, o.y]; const a = Math.atan2(o.y - e.y, o.x - e.x); e.ang = turnTo(e.ang, a, 6 * dt); e.tang = e.ang; e.x += Math.cos(a) * e.cs * 1.15 * dt; e.y += Math.sin(a) * e.cs * 1.15 * dt; return; }
  // small arms
  e.tang = Math.atan2(o.y - e.y, o.x - e.x); F.shot = (F.shot || rand(.3, .8)) - dt; if (F.shot > 0) return; F.shot = rand(.6, .9);
  const group = [o].concat(o.partisans.filter(p => p.alive)), v = group.sort((a, b) => dist(a.x, a.y, e.x, e.y) - dist(b.x, b.y, e.x, e.y))[0];
  { const [gx, gy] = gunTip(e); FX.tracer(gx, gy, v.x + rand(-3, 3), v.y + rand(-3, 3), trS()); } if (Math.random() < .3) AU.rifle(e.x, true);
  opHit(v, o, 9, 'hunter');
}
function opHit(v, o, dmg, src) {
  if (!v.alive) return; if (src === 'blast' || src === 'shilka') dmg *= .5; if (o && o.xt) dmg *= .5;   /* lying low in cover for the Fulton pickup */ v.hp -= dmg; v.hitT = G.t;
  if (v === o && !o.opa && !o.warnHurt && v.hp > 0 && v.hp < v.max * .5) { o.warnHurt = true; RADIO.say(o.call, pick(['I am hit. Still working, but I will not last long out here.', 'Wounded and taking fire. Recommend you pull me out.']), { col: OPS[o.kind].col, pri: 2 }); }   // time to pull him out by skyhook
  if (v.hp > 0) return; v.alive = false; FX.puffDust(v.x, v.y, 4, .6);
  if (v === o) { o.deathBy = src; opLost(o); } else RADIO.say(o.call, pick([`Lost one of ${pgOf(o).name}.`, `They got one of ${pgOf(o).name}.`]), { col: OPS[o.kind].col, key: 'pdn' + o.call, gap: 10, pri: 0 });
}
// blast damage from Soviet shells, rockets and bombs reaches our specialists too (called from hurtFriendly)
function opBlast(x, y, r, dmg) { for (const o of (G && G.ops) || []) { if (!o.alive || opGone(o)) continue; for (const v of [o].concat(o.partisans)) { if (!v.alive) continue; const d = dist(v.x, v.y, x, y); if (d < r + 6) opHit(v, o, dmg * (1 - .5 * d / (r + 6)), 'blast'); } } }
// everyone shoots back at a Spetsnaz team; the observer and the air controller pull out to a new post when found
function opDefend(o, dt) {
  const hunters = G.enemies.filter(e => e.alive && e.hunter && dist(e.x, e.y, o.x, o.y) < 130);
  if (hunters.length && o.kind !== 'gb') { o.dcd = (o.dcd || 0) - dt; if (o.dcd <= 0) { o.dcd = rand(.5, .7); const e = hunters[0]; LASTBY = { strike: { k: o.kind, noBonus: true, dz: o.dz } }; hurt(e, 9, 'SA', 'sol'); LASTBY = null; FX.tracer(o.x, o.y, e.x, e.y, trN()); if (Math.random() < .4) AU.rifle(o.x); } }
  if (o.kind !== 'gb' && o.st === 'op' && (G.t - (o.shelledT || -99) < 1 || G.enemies.some(e => e.alive && e.hunter && dist(e.x, e.y, o.x, o.y) < 200))) {
    o.st = 'out'; o.site = opSite(o); o.heat = Math.max(0, o.heat - 30); o.cd = Math.max(o.cd, 8);
    RADIO.say(o.call, pick(['They are onto me. Displacing to a new OP.', 'Moving! Breaking contact, new position in ten.']), { col: OPS[o.kind].col, key: 'disp' + o.call, gap: 6, pri: 1 });
  }
}
// ======================= night missions and flare ships =======================
// every six or seven missions the fight goes on through the night
const NIGHT_LV = [5, 11, 18]; // missions 6, 12 and 19
const isNightMission = () => !G || G.endless ? false : NIGHT_LV.includes(LV);
for (const i of NIGHT_LV) LVLTOD[i] = [21, 28.5];
function updFlareShips(dt) {
  if (!isNightMission() || !G.wave) return;
  if (!G.nightSaid) { G.nightSaid = true; RADIO.say('cmd', 'All stations: this one is at night. Visibility is next to nothing. Flare ships will light the road; watch for theirs lighting us up.', { pri: 2 }); HINTS.add('night', 2); }
  const busy = G.spawning || G.enemies.length; if (!busy) return;
  // ours: a C-130 drops a string of parachute flares along the road ahead of their column
  G.natoFlareCd = (G.natoFlareCd ?? rand(8, 16)) - dt;
  if (G.natoFlareCd <= 0) {
    G.natoFlareCd = rand(20, 30); const e = firstOf(G.enemies.filter(e => e.alive && !e.air)); if (e) {
      const y = clamp(e.y + rand(-200, 200), 40, WH - 40);
      G.air.push({ k: 'flareship', spr: 'c130', side: 'nato', x: -140, y, ang: Math.atan2(e.y - y, e.x + 140), spd: 260, tx: e.x, ty: e.y, P: e.P, d: e.d, dropped: 0, p: 0 });
      RADIO.say('MOONSHINE', pick(['Moonshine flare ship inbound. Lighting up the road for you.', 'Flare ship on the run-in. Eyes down, it is about to be daylight.']), { col: '#f0e0a0', key: 'mshine', gap: 30, pri: 1 });
    }
  }
  // theirs: an An-12 drops flares over our positions, so their gunners can see us
  G.sovFlareCd = (G.sovFlareCd ?? rand(30, 50)) - dt;
  if (G.sovFlareCd <= 0 && G.towers.length) {
    G.sovFlareCd = rand(45, 65); const t = pick(G.towers), y = clamp(t.y + rand(-200, 200), 40, WH - 40);
    G.air.push({ k: 'flareship', spr: 'an12', side: 'sov', x: WW + 160, y, ang: Math.atan2(t.y - y, t.x - WW - 160), spd: 240, tx: t.x, ty: t.y, dropped: 0, p: 0 });
    RADIO.say('scout', 'Enemy flare ship over our lines! They are lighting us up for their gunners!', { col: '#ff8a6a', key: 'sovflare', gap: 30, pri: 1 });
  }
}
function updFlareShip(a, dt) {
  a.x += Math.cos(a.ang) * a.spd * dt; a.y += Math.sin(a.ang) * a.spd * dt;
  if (a.dropped < 4 && dist(a.x, a.y, a.tx, a.ty) < 130) {
    a.dropT = (a.dropT || 0) - dt;
    if (a.dropT <= 0) {
      a.dropT = .35; a.dropped++;
      let fx = a.x, fy = a.y; if (a.side === 'nato' && a.P) { const q = pathAt(a.P, Math.min(a.P.len, a.d + 40 + a.dropped * 70)); fx = q.x + rand(-20, 20); fy = q.y + rand(-15, 15); }
      G.flares.push({ x: fx, y: fy, z: 120, t: 0, big: true, sov: a.side === 'sov' });
      AU.noiseHit({ x: fx, f: 1800, dec: .1, gain: .2, rev: .4 });
    }
  }
  return a.x > -260 && a.x < WW + 260 && a.y > -260 && a.y < WH + 260;
}
// positions under a Soviet flare are lit up for their gunners
const towerLit = t => (G.flares || []).some(f => f.sov && dist(f.x, f.y, t.x, t.y) < 200);

/* the REPLACED confirmation goes on the top layer with a dark backing, like the REPLACE? prompt, so smoke, units and panels can't cover it (build 124) */
function drawOpMsgs() {
  if (!G.opMsgs || !G.opMsgs.length) return; const now = performance.now();
  G.opMsgs = G.opMsgs.filter(m => now - m.t < 1600);
  for (const m of G.opMsgs) { const a = (now - m.t) / 1600, x = sX(m.wx), y = sY(m.wy) - a * 24;
    (UI.late = UI.late || []).push(() => { ctx.save(); ctx.globalAlpha = a < .75 ? 1 : (1 - a) * 4; ctx.font = `16px ${FH}`; const w = ctx.measureText(m.s).width; ctx.fillStyle = 'rgba(10,12,8,.85)'; ctx.fillRect(x - w / 2 - 5, y - 11, w + 10, 22); T(m.s, x, y, 16, '#a8e070', 'center', FH, 1); ctx.restore(); }); }
}
