// ---------------------------------------------------------------------------
// INFANTRY CALL-INS: CH-47 heavy weapons drop (pallet + M151 jeeps whose
// crews drive themselves) and AH-1F Cobras requested by infantry facing heavy armour
// ---------------------------------------------------------------------------
Object.assign(ABIL.chinook, { name: 'CH-47 Weapons Drop', auto: true, desc: 'Called in by your infantry, not by you. When a trench or paratrooper squad is under heavy pressure and a Chinook is available, they radio for it: it brings a heavy weapons pallet (M60s, grenade launchers, extra LAWs) and sling-loads an M151 jeep with an M60 and a TOW launcher. The jeep crews drive themselves to wherever they are needed most.' });
Object.assign(ABIL.apache, { name: 'AH-1F Cobra Support', auto: true, desc: 'Called in by your infantry, not by you. When riflemen or paratroopers face tanks and the gunships are available, they radio for them: two Cobras take up a battle position over them and kill armour with TOWs and 20mm cannon. Now and then the two brand-new AH-64 Apaches of the evaluation detachment in Germany answer instead, with Hellfires, Hydra rockets and a 30mm chain gun.' });
// called by the infantry: no player cooldown button or upgrade tree, one fixed loadout
Object.assign(ABIL_LV.chinook, { cost: [], up: [], st: [{ cd: 60, jeeps: 1, hp: 320, dur: 50 }] });
Object.assign(ABIL_LV.apache, { cost: [], up: [], st: [{ n: 2, dur: 20, cd: 90 }] });
RESUP_W.mega = ['HEAVY WEAPONS', 'M60s, M203s and LAWs for every rifleman'];
CALLNAME.jeep = 'MUSTANG'; CALLCOL.jeep = '#d8c890';
AIR_ID.chinook = ['CH-47C Chinook', 'Company B, 159th Aviation Battalion (Medium Helicopter)'];
HINT_TXT.jeep = ['Jeeps', 'The Chinook has dropped an M151 jeep with an M60 and a TOW launcher. Its crew drives to wherever the fighting is worst: TOW standoff against tanks, machine gun against infantry. They pull back to a trench to patch up when badly hit.'];
const MAXJEEPS = 3;
function infantryAt(x, y) {
  let best = null, bd = 46;
  for (const t of G.towers) if (t.type === 'trench' && !t.lifted) { const d = Math.min(dist(t.x, t.y, x, y), dist(t.rx, t.ry, x, y)); if (d < bd) { bd = d; best = t; } }
  for (const q of G.squads) if (q.landed && !q.gone) for (const so of q.soldiers) if (so.alive && dist(so.x, so.y, x, y) < bd) { bd = dist(so.x, so.y, x, y); best = q; }
  return best;
}
const unitLabel = q => q.type === 'para' ? (q.call || 'ALL AMERICAN 2-6') : towerCall(q);
// ------------------------------- Chinook ------------------------------------
function castChinook(x, y, qq) {
  if (!wx().para) { RADIO.say('HOOK 2', 'Negative, Hooks are grounded in this weather.', { col: '#c8e090', key: 'gnd_ch', gap: 6 }); return false; }
  const q = qq || infantryAt(x, y); if (!q) return false;
  const C = abil('chinook'), hx = q.rx + (q.x !== undefined ? (q.x - q.rx) * .5 : 30), hy = q.ry + (q.y !== undefined ? (q.y - q.ry) * .5 : 30);
  G.air.push({ k: 'chinook', q, hx, hy, x: -120, y: clamp(hy + rand(-160, 160), 40, WH - 40), st: 'in', z: 50, rot: 0, hov: 0, ang: 0, cargo: true, C });
  G.abil.chinook = C.cd;
  if (q.type === 'para') paraSay(q, 'Requesting heavy drop. Hook is inbound.', { pri: 1 }); else tsay(q, pick(['Requesting heavy drop, we need firepower up here!', 'Ask for the Hook. We need the big stuff.']), { gap: 0, pri: 1 });
  RADIO.say('HOOK 2', `Hook Two inbound ${placeName(hx, hy)} with a pallet and a jeep under the belly.`, { col: '#c8e090', pri: 1, delay: 1.5 });
  return true;
}
function updChinook(a, dt) {
  a.rot += dt * 24;
  const goTo = (tx, ty) => { const d = dist(a.x, a.y, tx, ty), sp = Math.min(240, 40 + d * 1.4); a.ang = turnTo(a.ang, Math.atan2(ty - a.y, tx - a.x), 2 * dt); a.x += Math.cos(a.ang) * sp * dt; a.y += Math.sin(a.ang) * sp * dt; return d < 8; };
  if (a.st === 'in') { if (goTo(a.hx, a.hy - 20)) { a.st = 'drop'; a.hov = 2.2; } return true; }
  if (a.st === 'drop') {
    a.hov -= dt; if (Math.random() < dt * 22) FX.puffDust(a.hx + rand(-34, 34), a.hy + rand(-22, 22), 1, 1.1);
    if (a.hov <= 0) { a.st = 'out'; a.cargo = false; chinookDelivers(a); }
    return true;
  }
  a.ang = turnTo(a.ang, Math.PI, 1.6 * dt); a.x += Math.cos(a.ang) * 220 * dt; a.y += Math.sin(a.ang) * 220 * dt;
  return a.x > -140;
}
function chinookDelivers(a) {
  const q = a.q, C = a.C, alive = q.type === 'para' ? !q.gone : G.towers.includes(q);
  FX.puffDust(a.hx, a.hy, 14, 1.5); AU.build(a.hx);
  if (alive) {
    q.boost = { w: 'mega', t: C.dur }; for (const so of q.soldiers) if (so.alive && !so.away) so.law = (so.law || 0) + 2;
    floater(a.hx, a.hy - 30, 'HEAVY WEAPONS DROP', '#a8e070', 2.2, 20);
  }
  const n = Math.min(C.jeeps, MAXJEEPS - G.jeeps.filter(j => j.alive).length);
  for (let i = 0; i < n; i++) spawnJeep(a.hx + (i ? 24 : -10), a.hy + (i ? 6 : 10), C.hp);
  if (n < C.jeeps) { G.supply += 60; floater(a.hx, a.hy - 50, '+60 (motor pool full)', '#ffd84a', 1.8, 18); }
  if (alive) { if (q.type === 'para') paraSay(q, 'Pallet is down. Everybody grab a sixty!', { pri: 1 }); else tsay(q, pick(['Pallet is down! Sixties and grenades for everyone!', 'Hook delivered. Now we have some teeth.']), { gap: 0, pri: 1 }); }
  HINTS.add('jeep', 1);
}
// -------------------------------- jeeps -------------------------------------
function spawnJeep(x, y, hp) {
  G.jeepN = (G.jeepN || 0) + 1;
  const j = { id: UID++, type: 'jeep', num: G.jeepN, x, y, ang: rand(0, TAU), tx: x, ty: y, hp, max: hp, mgCd: 0, towCd: 1, kills: 0, alive: true, walk: 0, cmdr: pick(NATO_NAMES), unit: `Scout Platoon, HHT, ${ord(1 + G.jeepN % 3)} Squadron, 11th Armored Cavalry Regiment` };
  j.rx = x; j.ry = y; G.jeeps.push(j); return j;
}
// crossing points of the roads over the river, for routing round the water
function bridgePoints() { if (!RIVERP) return []; if (G.bridgesAt) return G.bridgesAt; const out = []; for (const P of PATHS) { let inW = false; for (const p of P.pts) { const w = riverD(p[0], p[1]) < 14; if (w && !inW) out.push([p[0], p[1]]); inW = w; } } return (G.bridgesAt = out); }
function crossesRiver(x0, y0, x1, y1) { if (!RIVERP) return false; for (let k = 1; k < 10; k++) { const x = lerp(x0, x1, k / 10), y = lerp(y0, y1, k / 10); if (riverD(x, y) < 12 && nearestRoad(x, y).d > 18) return true; } return false; }
function jeepThink(j) {
  // badly hurt: back to the nearest trench to patch up
  const trenches = G.towers.filter(t => t.type === 'trench');
  if (j.hp < j.max * .35 && trenches.length) { const t = trenches.sort((a, b) => dist(a.x, a.y, j.x, j.y) - dist(b.x, b.y, j.x, j.y))[0]; return { x: t.x + 22, y: t.y + 18, task: `falling back to ${towerCall(t)} to patch up`, home: t }; }
  // otherwise the most dangerous enemy: furthest along the road, armour counts double
  const foes = G.enemies.filter(e => e.alive && !e.air && !e.para && e.vis !== false);
  if (foes.length) {
    let best = null, bs = -1e9; for (const e of foes) { const s = e.d / e.P.len * 100 + (e.arm >= 2 ? 40 : 0) + (e.def.boss ? 60 : 0) - dist(e.x, e.y, j.x, j.y) * .04; if (s > bs) { bs = s; best = e; } }
    const e = best, armour = e.arm >= 2, ahead = pathAt(e.P, Math.min(e.P.len, e.d + (armour ? 110 : 90))), off = armour ? (e.def.boss ? 225 : 205) : 95; // TOW (260) outranges their guns
    const side = ((j.x - ahead.x) * ahead.nx + (j.y - ahead.y) * ahead.ny) >= 0 ? 1 : -1;
    let x = ahead.x + ahead.nx * off * side, y = ahead.y + ahead.ny * off * side;
    if (wetD(x, y) < 24) { x = ahead.x - ahead.nx * off * side; y = ahead.y - ahead.ny * off * side; }
    return { x: clamp(x, 30, WW - 30), y: clamp(y, 30, WH - 30), task: armour ? `TOW standoff against ${SHORT[e.type]} ${placeName(e.x, e.y)}` : `cutting off infantry ${placeName(e.x, e.y)}`, foe: e };
  }
  // quiet: wait in ambush two-thirds of the way down the road
  const P = PATHS[j.num % Math.min(PATHS.length, BASE_PATHS || PATHS.length)], q = pathAt(P, P.len * .68), sd = j.num % 2 ? 1 : -1;
  return { x: q.x + q.nx * 110 * sd, y: q.y + q.ny * 110 * sd, task: `waiting in ambush ${placeName(q.x, q.y)}` };
}
// Soviet units shoot at jeeps in range with their own weapons
const JFIRE = {
  inf: { r: 110, cd: [1.2, 1.8], dmg: 7, rpg: { cd: 7, dmg: 90 } }, vdv: { r: 110, cd: [1.2, 1.8], dmg: 7, rpg: { cd: 7, dmg: 90 } }, eng: { r: 100, cd: [1.4, 2], dmg: 6 },
  brdm: { r: 150, cd: [.6, .8], dmg: 8, mg: true }, bmp: { r: 175, cd: [.7, .9], dmg: 12, mg: true }, shilka: { r: 190, cd: [.5, .6], dmg: 14, mg: true },
  t72: { r: 210, cd: [3.5, 4.5], dmg: 110, gun: true }, t80: { r: 220, cd: [3.2, 4], dmg: 120, gun: true }, boss: { r: 240, cd: [3, 3.5], dmg: 150, gun: true },
  bossCmd: { r: 160, cd: [.5, .7], dmg: 14, mg: true }, bossSpot: { r: 160, cd: [.5, .7], dmg: 14, mg: true },
};
function sovietFireAtJeeps(dt) {
  const J = G.jeeps.filter(j => j.alive); if (!J.length) return;
  for (const e of G.enemies) {
    const W = JFIRE[e.type]; if (!W || !e.alive || e.air || e.para) continue;
    let j = null, bd = W.r; for (const q of J) { const d = dist(q.x, q.y, e.x, e.y); if (d < bd) { bd = d; j = q; } }
    if (e.jcd === undefined) e.jcd = rand(1.5, 3); // time to spot and lay on the jeep
    e.jcd -= dt; if (W.rpg) e.rpgCd = (e.rpgCd ?? rand(2, W.rpg.cd)) - dt;
    if (!j || e.jcd > 0) continue;
    e.jcd = rand(W.cd[0], W.cd[1]); j.underFire = G.t;
    const moving = dist(j.x, j.y, j.tx, j.ty) > 8, hitP = W.gun ? (moving ? .35 : .7) : (moving ? .55 : .8), hit = Math.random() < hitP;
    const ix = j.x + (hit ? rand(-3, 3) : rand(-28, 28)), iy = j.y + (hit ? rand(-3, 3) : rand(-22, 22));
    e.tang = Math.atan2(j.y - e.y, j.x - e.x);
    if (W.gun) { const L = e.r + 10, mx = e.x + Math.cos(e.tang) * L, my = e.y + Math.sin(e.tang) * L; FX.muzzle(mx, my, e.tang, 1.6); FX.tracer(mx, my, ix, iy, '#ffe8b0'); FX.explode(ix, iy, .6, { silent: true, noShake: true }); AU.tankgun(e.x); }
    else if (W.mg) { for (let k = 0; k < 3; k++) setTimeoutG(k * .06, () => { if (e.alive) FX.tracer(e.x, e.y, ix + rand(-5, 5), iy + rand(-4, 4), '#ffb060'); }); if (Math.random() < .4) AU.autocannon(e.x, e.type !== 'brdm'); }
    else FX.tracer(e.x, e.y, ix, iy, '#ffb060');
    if (hit) j.hp -= W.dmg; else if (W.gun) hurtFriendly(ix, iy, 16, 30);
    if (W.rpg && e.rpgCd <= 0 && bd < 100) { e.rpgCd = W.rpg.cd; const a = Math.atan2(j.y - e.y, j.x - e.x); FX.muzzle(e.x, e.y, a, .9); FX.blob(e.x - Math.cos(a) * 6, e.y - Math.sin(a) * 6, RAMP.smokeL, 2, 5, 1, { a: .8 }); FX.tracer(e.x, e.y, j.x, j.y, '#ffd070'); if (Math.random() < .7) { j.hp -= W.rpg.dmg; FX.explode(j.x, j.y, .45, { silent: true, noShake: true }); } AU.missile(e.x); }
    if (j.hp <= 0 && j.alive) killJeep(j);
    else if (hit && W.gun && Math.random() < .5) RADIO.say(CALLNAME.jeep + ' ' + j.num, pick(['Tank round just missed us! Moving!', 'We are taking main-gun fire!', 'That was close, the T-72 has us!']), { col: CALLCOL.jeep, key: 'jhit' + j.id, gap: 12, pri: 1, at: [j.x, j.y] });
  }
}
function updJeeps(dt) {
  sovietFireAtJeeps(dt);
  if (G.jeeps.length > 6) G.jeeps = G.jeeps.filter(j => j.alive || G.t - (j.deadAt ??= G.t) < 8 || (G.sel && G.sel.ref === j));
  for (const j of G.jeeps) {
    if (!j.alive) continue;
    if (j.bogT !== undefined) { j.bogT -= dt; if (Math.random() < dt * 4) FX.puffDust(j.x + rand(-6, 6), j.y + rand(-4, 4), 1, .5); if (j.bogT <= 0) demoJeep(j); continue; }
    j.think = (j.think || 0) - dt * (j.underFire && G.t - j.underFire < 1 ? 3 : 1);
    if (j.think <= 0) {
      j.think = rand(1.6, 2.4); const o = jeepThink(j), changed = !j.goal || dist(o.x, o.y, j.goal.x, j.goal.y) > 90;
      j.goal = o; j.task = o.task;
      // route through a bridge if the river is in the way
      if (crossesRiver(j.x, j.y, o.x, o.y)) { const B = bridgePoints().sort((a, b) => (dist(a[0], a[1], j.x, j.y) + dist(a[0], a[1], o.x, o.y)) - (dist(b[0], b[1], j.x, j.y) + dist(b[0], b[1], o.x, o.y)))[0]; j.wp = B ? [[B[0], B[1]], [o.x, o.y]] : [[o.x, o.y]]; }
      else j.wp = [[o.x, o.y]];
      if (changed && G.t - (j.said || -99) > 25) { j.said = G.t; RADIO.say(CALLNAME.jeep + ' ' + j.num, o.task.charAt(0).toUpperCase() + o.task.slice(1) + '.', { col: CALLCOL.jeep, pri: 0, key: 'jeep' + j.id, gap: 20, at: [o.x, o.y] }); }
    }
    if (j.wp && j.wp.length) { j.tx = j.wp[0][0]; j.ty = j.wp[0][1]; if (dist(j.x, j.y, j.tx, j.ty) < 10 && j.wp.length > 1) j.wp.shift(); }
    // patch up beside a trench
    if (j.goal && j.goal.home && dist(j.x, j.y, j.goal.home.x, j.goal.home.y) < 50) j.hp = Math.min(j.max, j.hp + 18 * dt);
    // drive
    const d = dist(j.x, j.y, j.tx, j.ty);
    // progress watchdog: a jeep that has not closed on its goal for a few seconds (circling it, or nosing at
    // something it cannot get round) treats the goal as reached and plans again, instead of driving in circles
    if (j.tgK !== j.tx + ',' + j.ty) { j.tgK = j.tx + ',' + j.ty; j.bestD = d; j.stallT = 0; }
    if (d < j.bestD - 6) { j.bestD = d; j.stallT = 0; } else j.stallT += dt;
    if (d > 10 && j.stallT > 2.5) {
      // a second stall on the same spot means it cannot be reached: park and fight from here for a while
      const g = j.goal; if (g && j.failAt && dist(g.x, g.y, j.failAt.x, j.failAt.y) < 60) { bogDown(j); continue; } j.failAt = g ? { x: g.x, y: g.y } : null;
      j.tx = j.x; j.ty = j.y; j.wp = []; j.think = Math.min(j.think, .3); j.stallT = 0; j.bestD = 0; j.tgK = j.tx + ',' + j.ty;
    }
    if (dist(j.x, j.y, j.tx, j.ty) > 10) {
      // steer round trees, houses and positions rather than through them
      let wx = (j.tx - j.x) / d, wy = (j.ty - j.y) / d;
      for (const [ox, oy, r] of obstaclesNear(j.x, j.y, 40)) { const od = dist(j.x, j.y, ox, oy), R = r + 22; if (od < R && od > .1 && dist(ox, oy, j.tx, j.ty) > r) { const k = (R - od) / R * 2.2; wx += (j.x - ox) / od * k; wy += (j.y - oy) / od * k; } }
      const want = Math.atan2(wy, wx); j.ang = turnTo(j.ang, want, 4 * dt);
      // slow right down to turn when the goal is close or behind, so the turning circle never orbits it
      const road = nearestRoad(j.x, j.y).d < 26, off = Math.abs(angDiff(j.ang, want)), near = clamp(d / 60, .3, 1);
      const sp = (road ? 105 : 62) * (off < .6 ? 1 : off < 1.4 ? .35 : .12) * (off > .3 ? near : 1);
      { const nx = j.x + Math.cos(j.ang) * sp * dt, ny = j.y + Math.sin(j.ang) * sp * dt; if (!blockedAt(nx, ny) || blockedAt(j.x, j.y)) { j.x = nx; j.y = ny; } else { j.ang += (j.dodge || (j.dodge = Math.random() < .5 ? 1 : -1)) * .5; } } j.walk += sp * dt;
      j.dustT = (j.dustT || 0) - dt; if (j.dustT <= 0) { j.dustT = road ? .14 : .08; FX.blob(j.x - Math.cos(j.ang) * 8, j.y - Math.sin(j.ang) * 8, RAMP.dust, 1, rand(2, 4), rand(.5, .9), { a: .5 }); }
      if (wetD(j.x, j.y) < 14 && nearestRoad(j.x, j.y).d > 20) {
        // slide along the bank toward the goal (usually the bridge) instead of bouncing straight back off it
        const e = 3, gx = wetD(j.x + e, j.y) - wetD(j.x - e, j.y), gy = wetD(j.x, j.y + e) - wetD(j.x, j.y - e), gl = Math.hypot(gx, gy);
        if (gl > 1e-6) {
          const nx = gx / gl, ny = gy / gl, push = 14.5 - wetD(j.x, j.y); j.x += nx * push; j.y += ny * push;
          const tx = -ny, ty = nx, want = Math.atan2(j.ty - j.y, j.tx - j.x), s1 = Math.cos(want) * tx + Math.sin(want) * ty;
          j.ang = Math.atan2(ty * Math.sign(s1 || 1), tx * Math.sign(s1 || 1));
        } else { j.x -= Math.cos(j.ang) * sp * dt * 1.2; j.y -= Math.sin(j.ang) * sp * dt * 1.2; }
        j.think = Math.min(j.think, .5);
        // nosing at the bank again and again: it is in the mud
        if (G.t - (j.bankT || -99) > .5) { j.bankN = G.t - (j.bankT || -99) < 4 ? (j.bankN || 0) + 1 : 1; j.bankT = G.t; }
        if (j.bankN >= 10) { bogDown(j, 'bank'); continue; }
      }
      j.x = clamp(j.x, 20, WW - 20); j.y = clamp(j.y, 20, WH - 20);
    }
    j.rx = j.x; j.ry = j.y;
    LASTBY = j;
    // M60 at soft targets
    j.mgCd -= dt;
    if (j.mgCd <= 0) { const e = firstOf(inRange(j.x, j.y, 150, e => !e.air && e.arm <= 1)); if (e) { j.mgCd = .14; j.gun = Math.atan2(e.y - j.y, e.x - j.x); hurt(e, 8, 'SA', 'gun'); FX.tracer(j.x, j.y - 3, e.x + rand(-4, 4), e.y + rand(-4, 4), '#ffe080'); if (Math.random() < .3) AU.rifle(j.x); } else j.mgCd = .3; }
    // TOW at armour
    j.towCd -= dt;
    if (j.towCd <= 0) { const e = armourOf(inRange(j.x, j.y, 260, e => !e.air && e.arm >= 2)); if (e) { j.towCd = 5; const a = Math.atan2(e.y - j.y, e.x - j.x); G.proj.push({ k: 'missile', x: j.x, y: j.y - 3, ox: j.x, oy: j.y - 3, ang: a, spd: 140, acc: 600, max: 360, turn: 5, tg: e, dmg: 260, type: 'AT', life: 4, wire: true, owner: j }); FX.muzzle(j.x, j.y, a, 1.1); FX.blob(j.x - Math.cos(a) * 8, j.y - Math.sin(a) * 8, RAMP.smokeL, 2, 6, 1.2, { a: .8 }); AU.missile(j.x, 'tow'); } else j.towCd = .5; }
    LASTBY = null;
    if (j.hp <= 0) killJeep(j);
    else if (j.hp < j.max * .35 && Math.random() < dt * 8) FX.blob(j.x, j.y, RAMP.smoke, 1, 3, 1.2, { vz: 14, a: .6 });
  }
  if (G.jeepSel && !G.jeepSel.alive) G.jeepSel = null;
}
// stuck fast: the crew calls it in, takes the M60 and the TOW off, and leaves a charge so the Soviets cannot have it
function bogDown(j, why) {
  G.boggedN = (G.boggedN || 0) + 1;
  const call = CALLNAME.jeep + ' ' + j.num;
  j.bogT = 4; j.wp = []; j.tx = j.x; j.ty = j.y;
  RADIO.say(call, why === 'bank' ? pick(["We're bogged down in the riverbank mud! Blowing the jeep, continuing on foot.", "Stuck in the river mud, she's not coming out. Rigging the jeep, we're going on foot."]) : pick(["We're bogged down! She won't move. Blowing the jeep and continuing on foot.", "Bogged down to the axles! Rigging the jeep, we're going on foot.", "We're stuck fast. Charge set on the jeep, crew is dismounting."]), { col: CALLCOL.jeep, pri: 2, at: [j.x, j.y] });
  // the crew: commander, driver, gunner. They fight like the airborne do: push to the nearest fight, or call a lift
  const hp = 60, ofs = [[-10, -6], [10, -6], [0, 8]];
  const q = { type: 'para', crew: j.unit, call, callCol: CALLCOL.jeep, x: j.x, y: j.y, rx: j.x, ry: j.y, branch: null, soldiers: [], st: { soldiers: 3, hp, dmg: 8, rate: .9, respawn: 1e9, leash: 95, shoot: 100 }, landed: true, n: 3, law: 0 };
  ofs.forEach(([ox, oy], i) => q.soldiers.push({ x: j.x + rand(-4, 4), y: j.y + rand(-4, 4), alive: true, hp, max: hp, deadT: 0, target: null, cd: Math.random(), ang: j.ang, walk: 0, i, tower: q, law: i === 2 ? 1 : 0, ox, oy, name: i === 0 ? j.cmdr : pick(NATO_NAMES) }));
  // move off the bogged spot, towards the nearest enemy on a road, or back to the nearest road
  const foe = G.enemies.filter(e => e.alive && !e.air && !e.para && e.P && dist(e.x, e.y, j.x, j.y) < 420).sort((a, b) => dist(a.x, a.y, j.x, j.y) - dist(b.x, b.y, j.x, j.y))[0];
  let to = null;
  if (foe) { const p = pathAt(foe.P, Math.min(foe.P.len - 60, foe.d + 120)); to = { x: p.x + p.nx * 30, y: p.y + p.ny * 30 }; }
  else { const nr = nearestRoad(j.x, j.y), P = PATHS[nr.path], p = pathAt(P, nr.s); to = { x: p.x + p.nx * 30, y: p.y + p.ny * 30 }; }
  // only a short walk: anything further and the squad's own logic calls in a UH-60 lift
  const d = dist(j.x, j.y, to.x, to.y), k = Math.min(1, 160 / Math.max(1, d));
  q.rx = clamp(j.x + (to.x - j.x) * k, 40, WW - 40); q.ry = clamp(j.y + (to.y - j.y) * k, 40, WH - 40);
  if (wetD(q.rx, q.ry) < 20) { q.rx = j.x; q.ry = j.y; }
  q.x = q.rx; q.y = q.ry;
  G.squads.push(q);
  floater(j.x, j.y - 18, 'BOGGED DOWN', '#ffd84a', 2, 18);
}
function demoJeep(j) {
  j.alive = false; FX.explode(j.x, j.y, 1, { metal: true }); FX.scorch(j.x, j.y, 9);
  G.wrecks.push({ x: j.x, y: j.y, ang: j.ang, set: SPR.jeep.wreck, t: 0, big: .7 });
  setTimeoutG(.6, () => RADIO.say(CALLNAME.jeep + ' ' + j.num, pick(['Jeep is gone. Nothing left for Ivan.', 'Charge blown. Crew is fighting on foot.']), { col: CALLCOL.jeep, pri: 1, key: 'jdemo' + j.id, at: [j.x, j.y] }));
}
function killJeep(j) {
  j.alive = false; FX.explode(j.x, j.y, .9, { metal: true }); FX.scorch(j.x, j.y, 8);
  G.wrecks.push({ x: j.x, y: j.y, ang: j.ang, set: SPR.jeep.wreck, t: 0, big: .7 });
  if (j.bogT === undefined) RADIO.say(CALLNAME.jeep + ' ' + j.num, pick(['Jeep is hit! We are bailing out!', 'Mustang is burning, crew is out on foot!']), { col: CALLCOL.jeep, pri: 1, at: [j.x, j.y] });
}
function jeepCard(j) {
  return { title: `M151A2 jeep  ·  ${CALLNAME.jeep} ${j.num}`, sub: j.unit, lines: [`HP ${Math.ceil(Math.max(0, j.hp))} / ${j.max}  ·  commander ${j.cmdr}  ·  ${plu(j.kills || 0, 'kill')}`, 'M60 machine gun (soft targets, short range)  ·  TOW launcher (armour, long range)', `Orders: ${j.task || 'holding'}`], desc: 'The crew picks its own fights: TOW standoff against armour, M60 against infantry, and back to a trench to patch up when badly hit.' };
}
function drawJeepOverlay() {
  for (const j of G.jeeps) {
    if (!j.alive) continue;
    if (G.jeepSel === j) { ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(j.x, j.y, 16, 0, TAU); ctx.stroke(); if (dist(j.x, j.y, j.tx, j.ty) > 6) { ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(j.x, j.y); ctx.lineTo(j.tx, j.ty); ctx.stroke(); ctx.setLineDash([]); } }
  }
}
// ------------------------------- Cobras ------------------------------------
function castApache(x, y, qq) {
  if (!wx().para) { RADIO.say('SNAKE 6', 'Negative, weather is below minimums for the gunships.', { col: '#9ad0ff', key: 'gnd_ap', gap: 6 }); return false; }
  const q = qq || infantryAt(x, y);
  if (!q) { floater(x, y - 10, 'Click one of your infantry positions', '#ffb070', 1.4, 18); return false; }
  const A = abil('apache'), bx = q.rx, by = q.ry;
  for (let i = 0; i < A.n; i++) { const hx = bx + (i - (A.n - 1) / 2) * 50 + (q.x !== undefined ? (q.x - q.rx) * .4 : 0), hy = by + (i % 2 ? 26 : -14) + (q.y !== undefined ? (q.y - q.ry) * .4 : 0), sx = -80, sy = clamp(hy + rand(-120, 120), 40, WH - 40); G.air.push({ k: 'apache', x: sx, y: sy, hx, hy, ang: Math.atan2(hy - sy, hx - sx), st: 'in', z: 34, dur: A.dur, hp: 1, mcd: rand(.5, 1.5), gcd: 0, rot: rand(0, TAU), kills: 0, i, sway: rand(0, TAU) }); }
  G.abil.apache = A.cd; G.apReq = null; AU.jet(-60, bx, 4);
  if (ah64Answer(q, A.n)) return true;
  RADIO.say('SNAKE 6', `Snake flight inbound to ${unitLabel(q)}. TOWs ready, mark the armour.`, { col: '#9ad0ff', pri: 2 });
  return true;
}
// the infantry decide when to call the helicopters
function infantryUnits() { return G.towers.filter(t => t.type === 'trench' && !t.lifted && !t.doomed).concat(G.squads.filter(q => q.landed && !q.gone && !q.doomed)); }
function threatAt(q, r) { let s = 0, tanks = 0; for (const e of G.enemies) { if (!e.alive || e.air || e.vis === false || e.para) continue; if (dist(e.x, e.y, q.rx, q.ry) > r) continue; s += e.arm >= 3 ? 4 : e.arm === 2 ? 3 : e.arm === 1 ? 2 : 1; if (e.arm >= 3) tanks++; } return { s, tanks }; }
function updApacheRequests(dt) {
  G.apScan = (G.apScan || 0) - dt; if (G.apScan > 0) return; G.apScan = .5;
  const say = (q, msg) => { if (q.type === 'para') paraSay(q, msg, { pri: 2, at: [q.rx, q.ry] }); else tsay(q, msg, { gap: 0, pri: 2 }); };
  // Cobras: riflemen facing tanks
  if (has('abil', 'apache') && G.abil.apache <= 0 && wx().para) {
    let best = null; for (const q of infantryUnits()) { const T = threatAt(q, 180); if (T.tanks && (!best || T.tanks > best.T.tanks)) best = { q, T }; }
    if (best) { say(best.q, pick([`Tanks on top of us! ${best.T.tanks} of them! Requesting Cobras!`, 'Heavy armour at our position, we cannot hold them with rifles! Need gunships!'])); castApache(undefined, undefined, best.q); HINTS.add('apAuto'); }
  }
  // Chinook: a position under heavy pressure or bleeding casualties asks for the heavy drop
  if (has('abil', 'chinook') && G.abil.chinook <= 0 && wx().para && (G.spawning || G.enemies.length)) {
    let best = null; for (const q of infantryUnits()) { const T = threatAt(q, 170), cas = q.soldiers.filter(s => !s.alive && !s.away).length, sc = T.s + cas * 3; if ((sc >= 9 || cas >= 2) && (!best || sc > best.sc)) best = { q, sc }; }
    if (best) { castChinook(undefined, undefined, best.q); HINTS.add('chAuto'); }
  }
}
HINT_TXT.apAuto = ['Cobras on call', 'Your riflemen call the Cobras themselves when tanks reach them. Keep trenches where the armour will come.'];
HINT_TXT.chAuto = ['Chinook heavy drop', 'A trench under heavy pressure has called the Chinook. Its riflemen get heavy weapons, and a jeep is dropped whose crew goes wherever they are needed.'];
HINT_TXT.apReq = ['Cobras requested', 'Infantry facing tanks are asking for Cobras. The Cobra button is flashing: press it or 7 to send the gunships straight to them.'];
