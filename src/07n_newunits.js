// ---------------------------------------------------------------------------
// NEW SOVIET UNITS: T-64B (Kobra gun-launched ATGM), PT-76 (swims rivers),
// BM-21 Grad (one rocket salvo), SA-8 Gecko and SA-13 Gopher (mobile SAMs
// that engage your aircraft), R-145BM command vehicle (rallies nearby units),
// Mi-8 Hip carrying a Spetsnaz team that sabotages your positions.
// ---------------------------------------------------------------------------
Object.assign(EDEF, {
  t64: { name: 'T-64BV MBT', hp: 640, spd: 32, arm: 3, bounty: 49, lives: 2, block: 'at', dps: 18, r: 13 },
  pt76: { name: 'PT-76 Light Tank', hp: 220, spd: 46, arm: 2, bounty: 18, lives: 1, block: 'yes', dps: 12, r: 12 },
  grad: { name: 'BM-21 Grad', hp: 170, spd: 42, arm: 1, bounty: 30, lives: 1, block: 'yes', dps: 4, r: 11 },
  sa8: { name: 'SA-8 Gecko', hp: 260, spd: 40, arm: 1, bounty: 35, lives: 1, block: 'yes', dps: 5, r: 11 },
  sa13: { name: 'SA-13 Gopher', hp: 240, spd: 38, arm: 2, bounty: 28, lives: 1, block: 'yes', dps: 6, r: 11 },
  r145: { name: 'R-145BM Command Vehicle', hp: 300, spd: 40, arm: 1, bounty: 40, lives: 1, block: 'yes', dps: 5, r: 11 },
  btr70: { name: 'BTR-70 APC', hp: 180, spd: 58, arm: 1, bounty: 14, lives: 1, block: 'yes', dps: 8, r: 11 },
  hip: { name: 'Mi-8 Hip', hp: 260, spd: 70, arm: 1, bounty: 30, lives: 1, block: 'no', dps: 0, r: 16, air: true },
  spz: { name: 'Spetsnaz', hp: 75, spd: 46, arm: 0, bounty: 12, lives: 1, block: 'yes', dps: 9, r: 6 },
});
Object.assign(THREAT, {
  t64: 'Stops and fires a Kobra missile down its gun barrel at your positions from beyond their range. Smoke spoils the missile.',
  pt76: 'Light amphibious tank. On river maps it swims across beside the bridge, dodging mines and blockers on the road.',
  grad: 'Rocket launcher truck. Once it is in range it stops and ripples 40 rockets into your positions. Kill it before it fires.',
  sa8: 'Radar SAM. Fires missiles at your A-10s, F-111s, Spectre, Cobras and helicopters within its long range. Damaged aircraft do far less.',
  sa13: 'Heat-seeking SAM on a tracked carrier. Shorter range than the SA-8, but it never shows on radar.',
  r145: 'Command vehicle. Units near it move 15% faster and take 15% less damage. Killing it throws them into confusion.',
  btr70: 'Fast wheeled troop carrier, road-bound. Usually stops to drop four riflemen who take another route on foot; three bail out if it is destroyed first.',
  hip: 'Transport helicopter. Flies past your line and lands a Spetsnaz team next to one of your positions.',
  spz: 'Special forces. They go for a position, set charges and knock it out, then move on to the next one.',
});
Object.assign(NAME1, { btr70: 'a BTR', t64: 'a T-64', pt76: 'a PT-76', grad: 'a Grad', sa8: 'a Gecko', sa13: 'a Gopher', r145: 'a command vehicle', hip: 'a Hip', spz: 'Spetsnaz' });
Object.assign(SHORT, { btr70: 'BTR-70', t64: 'T-64', pt76: 'PT-76', grad: 'Grad', sa8: 'SA-8', sa13: 'SA-13', r145: 'R-145', hip: 'Hip', spz: 'Spetsnaz' });
Object.assign(PLURAL, { btr70: 'BTR-70s', t64: 'T-64s', pt76: 'PT-76s', grad: 'Grad launchers', sa8: 'SA-8 Geckos', sa13: 'SA-13 Gophers', r145: 'command vehicles', hip: 'Hips', spz: 'Spetsnaz' });
Object.assign(INTEL_SHORT, { btr70: 'BTR', t64: 'T-64', pt76: 'PT-76', grad: 'GRAD', sa8: 'SA-8', sa13: 'SA-13', r145: 'COMMAND', hip: 'HIP', spz: 'SPETSNAZ' });
Object.assign(ENEMY_INFO, {
  t64: { title: 'T-64BV', weap: '125mm 2A46 with 9M112 Kobra ATGM, Kontakt-1 reactive armour', weak: 'Tank-Hunters, Abrams, mines. Smoke makes its missiles miss.' },
  pt76: { title: 'PT-76B amphibious light tank', weap: '76mm D-56T, 7.62mm coaxial MG', weak: 'Thin armour: Tank-Hunters, Bradleys and artillery all hurt it.' },
  grad: { title: 'BM-21 Grad on a Ural-375D', weap: '40 × 122mm rockets in 20 seconds', weak: 'Soft truck. Anything kills it, but it has to die before it reaches firing range.' },
  sa8: { title: '9K33 Osa (SA-8 Gecko)', weap: '6 × 9M33 radar-guided missiles, Land Roll radar', weak: 'Lightly armoured. Kill it before calling in the air.' },
  sa13: { title: '9K35 Strela-10 (SA-13 Gopher)', weap: '4 × 9M37 infrared missiles on an MT-LB', weak: 'Light armour. Ground fire and artillery.' },
  r145: { title: 'R-145BM "Chaika" command vehicle', weap: 'Radios, 7.62mm MG', weak: 'Lightly armoured. Units inside its ring move 15% faster and take 15% less damage.' },
  btr70: { title: 'BTR-70 armoured personnel carrier', weap: '14.5mm KPVT, 7.62mm PKT, 7 riflemen', weak: 'Thin armour: almost anything hurts it. Kill it before it unloads.' },
  hip: { title: 'Mi-8T Hip transport helicopter', weap: 'Unarmed, carries a Spetsnaz team', weak: 'Vulcans, Stingers, Gepards, Bradleys. Kill it before it lands.' },
  spz: { title: 'GRU Spetsnaz', weap: 'AKS-74, RPG-18, demolition charges', weak: 'Infantry fire. Trench riflemen block and fight them.' },
});
Object.assign(SIGHT, {
  t64: 'T-64s, reactive armour bricks all over them. They can fire missiles through the gun!',
  pt76: 'PT-76 light tanks. They will swim the river if they have to.',
  grad: 'Grad launcher trucks in the column! Forty rockets each. Kill them before they deploy!',
  sa8: 'SA-8 Gecko moving with the column. That is a radar SAM. Warn the fast movers!',
  sa13: 'Gopher SAM carriers. Heat-seekers, watch the Hogs.',
  r145: 'Command vehicle with a forest of whip aerials. That is a regimental CP.',
  btr70: 'BTRs coming up the road fast, eight-wheelers full of infantry!',
  hip: 'Hips coming in low! Transport helicopters, they are carrying troops!',
  spz: 'Spetsnaz on the ground! They are heading for our positions!',
});
HINT_TXT.grad = ['BM-21 Grad', 'A Grad stops once it is in range and ripples forty rockets into your most crowded group of positions. Kill it on the move.'];
HINT_TXT.sam = ['Enemy SAMs', 'A missile launcher has arrived. It fires at your aircraft and helicopters: one that is hit does half damage or goes home early. Kill the launcher first, or call strikes outside its ring.'];
HINT_TXT.spz = ['Spetsnaz', 'A Hip has landed special forces next to one of your positions. They set charges and knock it out for a while, then go for the next. Trench riflemen can block and kill them.'];
HINT_TXT.kobra = ['Kobra missile', 'The T-64 can fire a radio-guided missile through its gun from beyond your range. Smoke makes it miss.'];
HINT_TXT.swim = ['Amphibious tanks', 'PT-76s leave the bridge and swim across beside it, so mines and blockers on the bridge do not stop them. Cover the far bank.'];
Object.assign(JFIRE, {
  t64: { r: 210, cd: [3.5, 4.5], dmg: 115, gun: true }, pt76: { r: 180, cd: [2.6, 3.4], dmg: 70, gun: true },
  btr70: { r: 160, cd: [.5, .7], dmg: 10, mg: true }, grad: { r: 120, cd: [.7, 1], dmg: 6, mg: true }, sa8: { r: 120, cd: [.7, 1], dmg: 6, mg: true }, sa13: { r: 140, cd: [.6, .9], dmg: 8, mg: true }, r145: { r: 140, cd: [.6, .9], dmg: 8, mg: true },
  spz: { r: 120, cd: [1, 1.5], dmg: 9, rpg: { cd: 6, dmg: 100 } },
});
Object.assign(TRACKED, { t64: 1, pt76: 1, sa13: 1 });
const SAM_KINDS = { sa8: { r: 360, low: false, n: 6, cd: [5, 7], spd: 380 }, sa13: { r: 240, low: true, n: 4, cd: [6, 8], spd: 300 } };
const SAM_FLARE = { a10: .4, ac130: .5, apache: .3, harrier: .5, ch53: .3 };
const LOW_AIR = { a10: 1, apache: 1, huey: 1, chinook: 1, c130: 1, ac130: 0, f111: 1, harrier: 1, ch53: 1 };   // the F-111 and Tornado attack at low level

// --------------------------------- spawning ---------------------------------
function newUnitSpawn(e) {
  const T = e.type;
  if (T === 't64') e.kobraCd = rand(4, 8); xsovSpawn(e);
  if (T === 'at5') at5Spawn(e);
  if (T === 'grad') e.grad = { at: e.P.len * rand(.24, .4), st: 'drive', t: 0 };
  if (SAM_KINDS[T]) { e.sam = { n: SAM_KINDS[T].n, cd: rand(1, 3) }; HINTS.add('sam', 2); }
  if (T === 'bmp' && feat('flank') && !G.tut && Math.random() < .5) e.dis = { at: e.P.len * rand(.28, .6), n: 3 + (LV >= 10 ? 1 : 0) };
  if (T === 'btr70' && feat('flank') && !G.tut && Math.random() < .8) e.dis = { at: e.P.len * rand(.22, .5), n: 4 };
  if (T === 'hip' && !G.tut && !PILOT.hipCall && Math.random() < AN2.share && (G.endless || LV >= AN2.from)) return an2Convert(e);   /* sometimes the team comes in a Colt instead */
  if (T === 'hip') { e.zt = 30; e.hip = { st: 'path', at: e.P.len * rand(.3, .5) }; }
  if (T === 'pt76') { e.lane0 = e.lane; e.side = Math.random() < .5 ? -1 : 1; }
}
// ------------------------------ per-unit update ------------------------------
// returns true when the unit is busy and should not move along its path this frame
function updNewUnit(e, dt, stopped) {
  const T = e.type;
  if (T === 'bmp' || T === 'btr70') return updDismount(e, dt, stopped);
  if (T === 't64') return updT64(e, dt, stopped);
  if (e.las || e.tosS) return updXsovUnit(e, dt, stopped);
  if (T === 'at5') return updAT5(e, dt, stopped);
  if (T === 'grad') return updGrad(e, dt, stopped);
  if (SAM_KINDS[T]) { updSAM(e, dt); return false; }
  if (T === 'pt76' && RIVERP) { // leaves the bridge and swims alongside it, out of reach of mines and blockers on the road
    const q = pathAt(e.P, e.d + 30), w = clamp(1 - (riverD(q.x, q.y) * RIVER_K - 14 * RIVER_K) / 60, 0, 1);
    // swim on whichever side of the bridge is clear of your positions, and closer in if both sides are tight
    const off = 30 + 16 * RIVER_K, ahead = pathAt(e.P, e.d + 16), clearAt = l => !inPosition(ahead.x + ahead.nx * l, ahead.y + ahead.ny * l, 10, G.towers);
    let lane = lerp(e.lane0, e.side * off, w);
    if (!clearAt(lane)) { const alt = lerp(e.lane0, -e.side * off, w); if (clearAt(alt)) { e.side = -e.side; lane = alt; } else for (let f = .8; f > 0 && !clearAt(lane); f -= .2) lane = lerp(e.lane0, e.side * off, w * f); }
    e.lane = lane; e.swimW = RIVERP && riverD(e.x, e.y) < 12 ? 1 : 0;
    if (w > .6 && !G.swimSaid) { G.swimSaid = true; RADIO.say('scout', `PT-76 is in the water ${placeName(e.x, e.y)}! It is swimming the river beside the bridge!`, { col: '#ff8a6a', pri: 1 }); HINTS.add('swim', 2); }
  }
  if (T === 'pt76') { if (RIVERP && riverD(e.x, e.y) < 11 && Math.random() < dt * 30) { const bx = e.x + Math.cos(e.ang) * 10, by = e.y + Math.sin(e.ang) * 10; FX.blob(bx + rand(-4, 4), by + rand(-4, 4), RAMP.smokeW, 1, rand(2, 4), rand(.4, .8), { vx: -Math.cos(e.ang) * 20 + rand(-10, 10), vy: -Math.sin(e.ang) * 20 + rand(-10, 10), layer: 0, a: .55 }); } return false; }
  return false;
}
function updT64(e, dt, stopped) {
  e.kobraCd -= dt;
  if (e.aimT > 0) {
    const t = e.kobraT; e.aimT -= dt;
    if (!G.towers.includes(t)) { e.aimT = 0; return false; }
    aimAt(e, t.x, t.y, .5, 3);
    if (e.aimT <= 0 && !onAim(e, t.x, t.y, .12)) e.aimT = .05;
    if (e.aimT <= 0) {
      const L = e.r + 14, mx = e.x + Math.cos(e.tang) * L, my = e.y + Math.sin(e.tang) * L;
      FX.muzzle(mx, my, e.tang, 2); AU.tankgun(e.x); AU.missile(e.x, 'kobra');
      G.proj.push({ k: 'shturm', x: mx, y: my, ang: e.tang, spd: 160, acc: 320, max: 340, turn: 3, tw: t, life: 5 }); sovMark(t, 24, 4);
      if (canSmoke(t) && (t.smokeCd || 0) <= 0 && !smokeCovers(t)) popSmoke(t, true);
      else tsay(t, pick(['Missile from that T-64! It came out of the gun barrel!', 'Gun-launched missile inbound, brace!']), { k: 'kobra', gap: 10, pri: 1 });
      HINTS.add('kobra', 2); e.kobraCd = rand(16, 22);
    }
    return true;
  }
  if (stopped || e.kobraCd > 0) return false;
  const t = sovPick(G.towers.filter(t => !t.lifted && !heavyHidden(t, e.x, e.y) && dist(t.x, t.y, e.x, e.y) < 380 && dist(t.x, t.y, e.x, e.y) > 150), { cls: 'atgm', x: e.x, y: e.y, r: 380, dmg: 24 });
  if (!t) { e.kobraCd = 1; return false; }
  e.kobraT = t; e.aimT = 2; return true;
}
function gradTarget() {
  let best = null, bs = 0;
  for (const t of G.towers) { if (t.lifted) continue; let s = 0, sx = 0, sy = 0; for (const o of G.towers) if (!o.lifted && dist(o.x, o.y, t.x, t.y) < 130) { s += 1 + o.level * .3; sx += o.x; sy += o.y; } const n = G.towers.filter(o => !o.lifted && dist(o.x, o.y, t.x, t.y) < 130).length; if (s > bs) { bs = s; best = { x: sx / n, y: sy / n, t }; } }
  return best;
}
function updGrad(e, dt, stopped) {
  const g = e.grad;
  if (g.st === 'drive') {
    if (e.d < g.at || stopped) return false;
    const tg = gradTarget(); if (!tg) { g.st = 'done'; return false; }
    g.st = 'aim'; g.t = 3.2; g.tg = tg; g.n = 0; g.dt = 0;
    RADIO.say('scout', `Grad deploying ${placeName(e.x, e.y)}! Launcher is elevating!`, { col: '#ff8a6a', pri: 2 }); HINTS.add('grad', 2);
    return true;
  }
  if (g.st === 'aim') { g.t -= dt; e.tang = turnTo(e.tang, Math.atan2(g.tg.y - e.y, g.tg.x - e.x), 2 * dt); if (g.t <= 0) { g.st = 'fire'; RADIO.say('cmd', `Rocket launch! Grad salvo inbound on ${towerCall(g.tg.t)}! Take cover!`, { col: '#ff6a4a', pri: 2 }); } return true; }
  if (g.st === 'fire') {
    g.dt -= dt;
    while (g.dt <= 0 && g.n < 40) {
      g.dt += .11; g.n++;
      const mx = e.x + Math.cos(e.tang) * 8, my = e.y + Math.sin(e.tang) * 8, x1 = g.tg.x + rand(-80, 80), y1 = g.tg.y + rand(-65, 65), D = dist(mx, my, x1, y1);
      G.proj.push({ k: 'grad', x0: mx, y0: my, x1, y1, t: 0, T: .8 + D / 520, H: 40 + D * .22, x: mx, y: my, z: 0, tt: 0 });
      FX.blob(mx - Math.cos(e.tang) * 10, my - Math.sin(e.tang) * 10, RAMP.smokeL, 2, rand(6, 10), rand(1.5, 2.5), { vz: 10, a: .8, fadeIn: true });
      FX.light(mx, my, 50, .1, 'hot', .9); if (g.n % 3 === 0) AU.missile(e.x, 'grad');
    }
    if (g.n >= 40) { g.st = 'done'; e.empty = true; }
    return true;
  }
  return false;
}
function updGradRocket(p, dt) {
  p.t += dt; const f = Math.min(1, p.t / p.T);
  p.x = lerp(p.x0, p.x1, f); p.y = lerp(p.y0, p.y1, f); p.z = 4 * p.H * f * (1 - f);
  p.tt -= dt; if (p.tt <= 0) { p.tt = .03; FX.blob(p.x, p.y, RAMP.smokeL, 1, rand(2, 4), rand(.8, 1.4), { z: p.z, a: .6 }); }
  if (!p.wh && p.T - p.t < .6) { p.wh = true; if (Math.random() < .25) AU.whistle(p.x1, .6); }
  if (f < 1) return true;
  if (p.tos) { tosImpact(p); return false; }
  FX.explode(p.x1, p.y1, .75, { noShake: Math.random() < .6 }); hurtFriendly(p.x1, p.y1, 30, 26);
  for (const t of G.towers) if (!t.lifted && dist(p.x1, p.y1, t.x, t.y) < 36) suppressTower(t, 3.5 * warnArt(), pick(['Rockets everywhere! We are pinned!', 'Grad is walking right across us!']));
  return false;
}

// ------------------------------- SAM launchers -------------------------------
const HELI_K = { huey: 1, apache: 1, chinook: 1, harrier: 1, ch53: 1 };
function airPos(a) { return { x: a.x, y: HELI_K[a.k] ? a.y - (a.z || 0) * .3 : a.y }; } // where the aircraft is drawn
function samCall(a) { return { a10: 'hog', f111: a.spr === 'tornado' ? 'BLACKBIRD 2' : 'pig', apache: a.ah64 ? AH64.call : 'SNAKE 6', harrier: a.call, ch53: a.call, ac130: 'SPECTRE', huey: a.call || 'EAGLE 5', chinook: 'HOOK 2', c130: 'para', uh60: 'SUPER 6-1', mh6: 'NIGHT STALKER 2-1', cf18: 'NIGHTHAWK 1-1', gazelle: 'VAUTOUR 1', lynx: LYNX.call, kiowa: KIOWA.call, puma: STK.call, f104: F104.call }[a.k]; }
function samTargets(e, K) {
  return G.air.filter(a => !a.enemy && a.x !== undefined && LOW_AIR[a.k] !== undefined && (!K.low || LOW_AIR[a.k]) && a.x > -40 && a.x < WW + 40 && dist(a.x, a.y, e.x, e.y) < K.r && !(a.samT > G.t));
}
function updSAM(e, dt) {
  const K = SAM_KINDS[e.type], s = e.sam; s.cd -= dt;
  const tg = samTargets(e, K)[0];
  if (tg) e.tang = turnTo(e.tang, Math.atan2(tg.y - e.y, tg.x - e.x), 4 * dt);
  if (!tg || s.cd > 0 || s.n <= 0) return;
  s.n--; s.cd = rand(K.cd[0], K.cd[1]); tg.samT = G.t + 3.5;
  G.proj.push({ k: 'sam', x: e.x, y: e.y, z: 4, ang: e.tang, spd: 90, acc: 700, max: K.spd * 1.6, tg, life: 4.5, ir: e.type === 'sa13', from: e.type });
  FX.blob(e.x, e.y, RAMP.smokeW, 3, rand(7, 11), rand(1.6, 2.4), { vz: 12, a: .85, fadeIn: true }); FX.light(e.x, e.y, 60, .15, 'hot', 1); AU.missile(e.x, e.type === 'sa8' ? 'sam8' : 'sam13');
  const c = samCall(tg); if (c) RADIO.say(c, pick(tg.k === 'kiowa' ? KIOWA_SAY.sam : e.type === 'sa8' ? ['SAM launch! SA-8 at my six, breaking!', 'Missile in the air, radar guided! Chaff, chaff!', 'Gecko launch, defending!'] : ['Heat-seeker! Gopher launch, flares!', 'SA-13 off the rail, breaking hard!', 'Missile launch, IR! Flares, flares!']), { pri: 2, key: 'sam' + tg.k, gap: 4 });
  if (!G.samSaid) { G.samSaid = true; RADIO.say('cmd', 'They have SAMs with that column. Kill the launchers before you call in more air.', { pri: 1 }); }
}
function updSamMissile(p, dt) {
  if (p.post) return updRamxShot(p, dt);   // aimed at a position, not an aircraft
  const a = p.tg, live = G.air.includes(a); p.life -= dt; p.spd = Math.min(p.max, p.spd + p.acc * dt);
  const q = live ? airPos(a) : { x: p.x + Math.cos(p.ang) * 100, y: p.y + Math.sin(p.ang) * 100 };
  if (!p.decoy) p.ang = turnTo(p.ang, Math.atan2(q.y - p.y, q.x - p.x), 5 * dt); p.x += Math.cos(p.ang) * p.spd * dt; p.y += Math.sin(p.ang) * p.spd * dt;
  p.tt = (p.tt || 0) - dt; if (p.tt <= 0) { p.tt = .02; FX.blob(p.x, p.y, RAMP.smokeW, 1, rand(2, 4), rand(.9, 1.6), { a: .65 }); FX.light(p.x, p.y, 24, .05, 'hot', .7); }
  if (!live || p.life <= 0) { FX.explode(p.x, p.y, .4, { air: true, z: 0, noCrater: true, noShake: true }); return false; }
  const c = samCall(a), dq = dist(p.x, p.y, q.x, q.y);
  /* the last second: the aircraft pops flares (against the heat-seeking SA-13) or chaff (against the radar SA-8) if it carries them */
  if (!p.cmDone && dq < 60) { p.cmDone = true; if (cmTry(a, p.ir, q.x, q.y, Math.cos(a.ang || 0), Math.sin(a.ang || 0))) { p.decoy = { x: q.x - Math.cos(a.ang || 0) * 40 + rand(-12, 12), y: q.y - Math.sin(a.ang || 0) * 40 + rand(10, 24) };
    const C = cmOf(a); if (c) RADIO.say(c, C && C.f && p.ir ? 'Missile went for the flares! Still in the fight.' : 'Defeated the missile, continuing.', { pri: 1, key: 'samok' + a.k, gap: 6 }); } }
  if (p.decoy) { const d = dist(p.x, p.y, p.decoy.x, p.decoy.y); p.ang = Math.atan2(p.decoy.y - p.y, p.decoy.x - p.x); if (d > 10) return true; FX.explode(p.x, p.y, .5, { air: true, z: 0, noCrater: true, noShake: true }); return false; }
  if (dq > 10) return true;
  FX.explode(q.x + rand(-10, 10), q.y + rand(-10, 10), .6, { air: true, z: 0, noCrater: true });
  a.samHit = (a.samHit || 0) + 1; a.smoking = true; if (p.from === 'ramx') ramxHit(a);
  if (a.k === 'a10' || a.k === 'f111' || a.k === 'f104') { a.dmg = Math.round(a.dmg * .5); if (a.r) a.r *= 1.3; }
  if (a.k === 'ac130') a.dur = Math.min(a.dur, 3);
  if (a.k === 'apache' || a.k === 'harrier' || a.k === 'gazelle' || a.k === 'lynx' || a.k === 'kiowa') a.hp = (a.hp ?? 1) - .6;
  if (c) RADIO.say(c, pick(a.k === 'kiowa' ? KIOWA_SAY.samHit : a.k === 'apache' ? ['I am hit! Losing hydraulics, breaking off!', 'Missile hit, we are smoking. Pulling back!'] : a.k === 'ac130' ? ['Spectre is hit! Number three engine on fire, we are going home!'] : ['I am hit, I am hit! Pressing on but she is barely flying!', 'Took a SAM, half my systems are out. Dropping what I can!', 'Hit! Hydraulics going, I will do what I can!']), { pri: 2, key: 'samhit' + a.k, gap: 3 });
  return false;
}
function samSmoke(dt) { for (const a of G.air) if (a.smoking && a.x !== undefined && Math.random() < dt * 30) { const q = airPos(a); FX.blob(q.x - Math.cos(a.ang || 0) * 12, q.y - Math.sin(a.ang || 0) * 12, RAMP.smoke, 1, rand(3, 5), rand(1, 1.6), { a: .7 }); } }

// ------------------------------ Mi-8 and Spetsnaz ------------------------------
function updHip(e, dt) { // returns true while the Hip has left its road
  const H = e.hip; if (H.st === 'csar') return updHipCsar(e, dt);   // come for a pilot (07zz_eject.js)
  if (H.st === 'path') {
    if (e.d < H.at) return false;
    const S = hipSpot(e); if (!S) { H.st = 'none'; return false; }
    const T = H.t = S.t; H.lx = S.x; H.ly = S.y; H.st = 'fly';
    RADIO.say('scout', `Hip is turning off the road toward ${towerCall(T)}! It is going to land troops!`, { col: '#ff8a6a', pri: 2 });
  }
  if (H.st === 'none') return false;
  if (H.st === 'fly') {
    /* near the landing point it slows right down and turns hard: at the old 30 px/s and 2.2 rad/s its turning circle was
       wider than the 10 px it had to hit, so a Hip could circle its landing spot for ever and the mission never ended */
    const d = dist(e.x, e.y, H.lx, H.ly), sp = Math.min(e.cs, 6 + d * 1.1), tr = d < 80 ? 7 : 2.2; H.ft = (H.ft || 0) + dt;
    const R = hindRoute(e, H.lx, H.ly); e.ang = turnTo(e.ang, Math.atan2(R[1] - e.y, R[0] - e.x), tr * dt); e.x += Math.cos(e.ang) * sp * dt; e.y += Math.sin(e.ang) * sp * dt;
    if (d < 14 || H.ft > 45) { H.st = 'land'; H.k = 0; H.dt = 1.2; H.n = randi(4, 6); }
  } else if (H.st === 'land') {
    e.zt = Math.max(4, (e.zt ?? 30) - dt * 24); H.dt -= dt;
    if (Math.random() < dt * 30) FX.puffDust(e.x + rand(-28, 28), e.y + rand(-20, 20), 1, 1.2);
    if (H.dt <= 0 && H.k < H.n) { H.dt = .3; H.k++; const s = spawnEnemy('spz', e.path, e.d, 0, e.P); s.x = e.x - Math.cos(e.ang) * 12 + rand(-6, 6); s.y = e.y - Math.sin(e.ang) * 12 + rand(-6, 6); s.free = { t: H.t, sab: 0, done: 0, life: 50 }; FX.puffDust(s.x, s.y, 2, .6); if (H.k === 1) HINTS.add('spz', 2); }
    if (H.k >= H.n && H.dt <= 0) H.st = 'out';
  } else if (H.st === 'out') {
    e.zt = Math.min(34, (e.zt ?? 4) + dt * 20); e.ang = turnTo(e.ang, awayAng(e, WW + 160, hindRoute, aaCover), 1.6 * dt); e.x += Math.cos(e.ang) * e.cs * 1.3 * dt; e.y += Math.sin(e.ang) * e.cs * 1.3 * dt;
    if (e.x > WW + 60 || e.y < -60 || e.y > WH + 60) { e.alive = false; e.left = true; }
  }
  e.bob += dt * 2; e.z = (e.zt ?? 34) + Math.sin(e.bob) * (e.zt < 20 ? 1 : 3);
  return true;
}
function updSpetsnaz(e, dt, stopped) {
  const F = e.free; if (F.hunt !== undefined && F.done !== 9) return updHunter(e, F, dt, stopped); F.life -= dt;
  if (stopped) return;
  let t = F.t;
  if (F.ride && (F.done >= 1 || F.life <= 0) && an2Return(e, F, dt)) return;   /* a Colt team runs back to its aircraft */
  if (F.done >= 2 || F.life <= 0) { // exfiltrate east
    const sp = e.cs; e._goal = [WW - 10, F.outY ??= clamp(e.y, 20, WH - 20)]; e.ang = turnTo(e.ang, 0, 4 * dt); e.x += sp * dt; e.tang = e.ang; e.d += sp * dt * .2;
    if (e.x > WW + 20) { e.alive = false; e.left = true; } return;
  }
  if (!t || !G.towers.includes(t) || t.lifted || (t.blownT || 0) > G.t) { t = F.t = G.towers.filter(o => !o.lifted && !((o.blownT || 0) > G.t)).sort((a, b) => dist(a.x, a.y, e.x, e.y) - dist(b.x, b.y, e.x, e.y))[0]; F.sab = 0; if (!t) { F.done = 9; return; } }
  const d = dist(e.x, e.y, t.x, t.y);
  if (d > 20) { e._goal = [t.x, t.y]; const a = Math.atan2(t.y - e.y, t.x - e.x); e.ang = turnTo(e.ang, a, 6 * dt); e.tang = e.ang; e.x += Math.cos(a) * e.cs * dt; e.y += Math.sin(a) * e.cs * dt; e.d += e.cs * dt * .2; return; }
  F.sab += dt * (1 + G.enemies.filter(o => o !== e && o.alive && o.free && o.free.t === t && o.free.sab > 0).length * .25); // more hands, faster charges
  if (F.sab > .1 && !F.said) { F.said = true; tsay(t, pick(['Spetsnaz in our position! They are setting charges!', 'Enemy special forces on the wire! Hand to hand!']), { k: 'spz', gap: 0, pri: 2 }); }
  if (F.sab >= 7) {
    FX.explode(t.x + rand(-8, 8), t.y + rand(-6, 6), 1.1); hurtFriendly(t.x, t.y, 34, 40);
    suppressTower(t, 14, pick(['Satchel charge! We are knocked out!', 'They blew our position! Getting back in action!'])); t.blownT = G.t + 20;
    G.shake = Math.min(14, G.shake + 6);
    for (const o of G.enemies) if (o.free && o.free.t === t) { o.free.done++; o.free.t = null; o.free.sab = 0; o.free.said = false; }
  }
}
function confuse(e) { for (const o of G.enemies) if (o.alive && !o.air && o !== e && dist(o.x, o.y, e.x, e.y) < 120) { o.slowT = Math.max(o.slowT, 4); o.slowF = Math.max(o.slowF, .45); } RADIO.say('cmd', 'Their command vehicle is burning! The column is milling about, hit them now!', { pri: 2 }); }

// ---------------------------------- drawing ----------------------------------
/* a search aerial on a turret of its own accord: `back` metres behind the turret's middle, facing a */
function drawAerial(c, set, e, tox, back, a) {
  const x = e.x / 2 + Math.cos(e.ang) * tox - Math.cos(e.tang) * back * VX_PPM, y = e.y / 2 + Math.sin(e.ang) * tox - Math.sin(e.tang) * back * VX_PPM; drawRotSh(c, set, x + 1, y + 1, a); drawRot(c, set, x, y, a);
}
function drawNewUnitExtra(c, e, x, y) {
  if (e.type === 'r145') { for (const [ox, oy, h] of [[-5, -2, 12], [-1, 2, 10], [3, -2, 14]]) { const a = e.ang, rx = x + Math.cos(a) * ox - Math.sin(a) * oy, ry = y + Math.sin(a) * ox + Math.cos(a) * oy; pline(c, rx, ry, rx - Math.cos(a) * 3 + 1, ry - h, 'rgba(20,20,16,.85)'); } }
  if (e.type === 'sa8') drawAerial(c, SPR.sa8Radar, e, SPR.sa8.tox, SA8_AERIAL, G.t * 3.5);
}
function drawSamRings() {
  drawFootRoutes();
  for (const e of G.enemies) if (e.alive && SAM_KINDS[e.type] && e.vis !== false && e.sam.n > 0) { ctx.save(); ctx.strokeStyle = 'rgba(255,200,60,.35)'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 9]); ctx.lineDashOffset = performance.now() / 80; ctx.beginPath(); ctx.arc(e.x, e.y, SAM_KINDS[e.type].r, 0, TAU); ctx.stroke(); ctx.restore(); }
  for (const e of G.enemies) if (e.alive && e.type === 'r145' && e.vis !== false) { ctx.save(); ctx.strokeStyle = 'rgba(255,110,60,.4)'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 8]); ctx.lineDashOffset = -performance.now() / 60; ctx.beginPath(); ctx.arc(e.x, e.y, 100, 0, TAU); ctx.stroke(); ctx.restore(); }
}

// ------------------------------- BMP dismounts -------------------------------
// From mission 5 a BMP may stop, drop its rifle section and send it off on foot by a different route:
// across the fields to another road, or round the flank of a blocked stretch of its own road.
HINT_TXT.dismount = ['Dismounts', 'BMPs can stop and drop their riflemen, who set off on foot by another route: across the fields to a different road, or round the side of your blocking position. Watch for the dashed red lines.'];
function footClear(x0, y0, x1, y1) { const n = Math.ceil(dist(x0, y0, x1, y1) / 14); for (let k = 1; k <= n; k++) { /* the far end counts too: it may be the turning point of a flank walk */ const x = lerp(x0, x1, k / n), y = lerp(y0, y1, k / n); if (x < 20 || y < 20 || x > WW - 20 || y > WH - 20) return false; if (wetD(x, y) < 13) return false; if (inPosition(x, y, 12)) return false; } return true; }
function towersNear(x, y, r) { return G.towers.filter(t => !t.lifted && dist(t.x, t.y, x, y) < r).length; }
function footRoute(e) {
  const opts = [];
  // 1) strike across country to a different road, joining it somewhere still ahead of its exit
  PATHS.slice(0, BASE_PATHS || PATHS.length).forEach((P, pi) => {
    if (P === e.P || pi === e.path) return;
    for (let i = 0; i < P.pts.length; i += 3) {
      const q = P.pts[i], d = dist(e.x, e.y, q[0], q[1]), left = P.len - P.cum[i];
      if (d < 90 || d > 420 || left < 220 || left > e.P.len - e.d + 260) continue;
      if (!footClear(e.x, e.y, q[0], q[1])) continue;
      opts.push({ path: pi, P, i, score: towersNear(q[0], q[1], 200) * 3 + d / 120 + rand(0, 1.5), kind: 'road' });
    }
  });
  // 2) or swing wide round the flank of its own road and rejoin further on
  for (const side of [-1, 1]) {
    const q = pathAt(e.P, e.d + 280), mid = pathAt(e.P, e.d + 140), wx = mid.x + mid.nx * side * 95, wy = mid.y + mid.ny * side * 95;
    if (e.d + 300 > e.P.len) continue;
    if (!footClear(e.x, e.y, wx, wy) || !footClear(wx, wy, q.x, q.y)) continue;
    let i = 0; while (i < e.P.pts.length - 1 && e.P.cum[i] < e.d + 280) i++;
    opts.push({ path: e.path, P: e.P, i, via: [wx, wy], score: towersNear(wx, wy, 160) * 3 + 1.2 + rand(0, 1.5), kind: 'flank' });
  }
  if (!opts.length) return null;
  const o = opts.sort((a, b) => a.score - b.score)[0], pts = [[e.x, e.y]];
  const leg = (x0, y0, x1, y1) => { const n = Math.max(1, Math.ceil(dist(x0, y0, x1, y1) / 16)); for (let k = 1; k <= n; k++) { const x = lerp(x0, x1, k / n), y = lerp(y0, y1, k / n), j = k < n && !inPosition(x, y, 20) ? 4 : 0; pts.push([x + rand(-j, j), y + rand(-j, j)]); } };   // no wobble close to a position
  const tgt = o.P.pts[o.i];
  if (o.via) { leg(e.x, e.y, o.via[0], o.via[1]); leg(o.via[0], o.via[1], tgt[0], tgt[1]); } else leg(e.x, e.y, tgt[0], tgt[1]);
  for (const p of o.P.pts.slice(o.i + 1)) pts.push(p);
  return { P: rawPath(pts), path: o.path, kind: o.kind, foot: pts.slice(0, pts.length - (o.P.pts.length - o.i - 1)) };
}
function updDismount(e, dt, stopped) {
  const D = e.dis; if (!D || D.done) return false;
  if (!D.st) {
    D.blk = stopped ? (D.blk || 0) + dt : 0;
    if (!(e.d >= D.at || D.blk > 1.4)) return false;
    const R = footRoute(e); if (!R) { D.at = e.d + 120; D.blk = 0; if (e.d > e.P.len * .8) D.done = true; return false; }
    D.st = 'out'; D.t = 2.4; D.R = R; D.k = 0;
    G.footRoutes = (G.footRoutes || []).filter(f => G.t - f.t0 < 9); G.footRoutes.push({ pts: R.foot, t0: G.t });
    const vn = e.type === 'btr70' ? 'BTR' : 'BMP';
    RADIO.say('scout', R.kind === 'road' ? `${vn} dismounting ${placeName(e.x, e.y)}! Riflemen heading across the fields for ${ROADN[R.path] ? haloRoad(R.path) : 'the other road'}!` : `${vn} has stopped ${placeName(e.x, e.y)} and is dropping its section. They are working round our flank on foot!`, { col: '#ff8a6a', pri: 1, key: 'dismount', gap: 10 });
    HINTS.add('dismount', 2);
  }
  D.t -= dt; e.tang = turnTo(e.tang, Math.atan2(D.R.P.pts[Math.min(3, D.R.P.pts.length - 1)][1] - e.y, D.R.P.pts[Math.min(3, D.R.P.pts.length - 1)][0] - e.x), 3 * dt);
  if (D.t < 1.8 && D.k < D.n && (D.dt = (D.dt || 0) - dt) <= 0) {
    D.dt = .3; D.k++;
    const s = spawnEnemy('inf', D.R.path, 0, rand(-5, 5), D.R.P); s.x = e.x - Math.cos(e.ang) * 10 + rand(-4, 4); s.y = e.y - Math.sin(e.ang) * 10 + rand(-4, 4); FX.puffDust(s.x, s.y, 2, .6);
  }
  if (D.t <= 0) { D.done = true; e.dismounted = true; return false; }
  return true;
}
function drawFootRoutes() {
  const F = G && G.footRoutes; if (!F || !F.length) return;
  for (const f of F) {
    const age = G.t - f.t0, a = clamp(Math.min(age * 3, (9 - age) / 2), 0, .7); if (a <= 0) continue;
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#ff6a4a'; ctx.lineWidth = 2.5; ctx.setLineDash([6, 7]); ctx.lineDashOffset = -performance.now() / 50;
    ctx.beginPath(); f.pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
    const n = f.pts.length, [ex, ey] = f.pts[n - 1], [px, py] = f.pts[Math.max(0, n - 3)], an = Math.atan2(ey - py, ex - px);
    ctx.setLineDash([]); ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex - Math.cos(an - .5) * 12, ey - Math.sin(an - .5) * 12); ctx.moveTo(ex, ey); ctx.lineTo(ex - Math.cos(an + .5) * 12, ey - Math.sin(an + .5) * 12); ctx.stroke(); ctx.restore();
  }
  G.footRoutes = F.filter(f => G.t - f.t0 < 9);
}

THREAT.bmp = 'Medium armour. Two riflemen bail out when it is destroyed. Some crews drop their riflemen early, to go round by another route.';
ENEMY_INFO.bmp.weak = 'TOW, Bradleys, MLRS. Carries a rifle section that may dismount and take another route on foot.';
const WHEELED = { brdm: 1, btr70: 1, grad: 1, sa8: 1, r145: 1 };
