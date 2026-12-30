// ---------------------------------------------------------------------------
// SNIPERS (James, 20 Dec). Neither side's snipers are called in by the player: they drop in.
//  US sniper team (from mission 11): a marksman with an M21 and a spotter, put in by an MH-6 Little Bird at a hide
//   overlooking the enemy road from the second wave, and again ninety seconds after a team is lost. From the hide
//   they pick off what matters, not what is nearest: Soviet snipers first, then sappers at work (so felled trees,
//   rubble and mines hold the road longer), then infantry closing on your positions, and a tank commander in his
//   hatch (the tank slows while he is replaced). Useless against armour. A church tower or mill gives extra range;
//   if it falls, the team goes with it. Each shot makes the hide easier to find: past a point Soviet guns search
//   it and the team moves to another, not firing while they go.
//  Soviet snipers (from mission 14): one rifleman in every nine of a motor rifle column carries an SVD Dragunov.
//   When your men come in range he drops out of the column and shoots: specialists first, then Stinger gunners,
//   your sniper team, then riflemen. Buildings give cover from him. He moves on after a while.
// ---------------------------------------------------------------------------
const SNIP = {
  range: 300, tower: 60,          // reach from a hide; a church tower or mill adds this
  rate: 3.2, spot: .75,           // seconds between shots; with the spotter alive this much of it
  hp: 120, heat: 3.6, cool: .12,  // a man's hit points; hide heat that brings searching fire, and how fast it cools
  again: 90, retry: 20,            // ... and before another hide search after one found nothing                      // seconds before a lost team is replaced
  svdEvery: 9, svdRange: 240, svdRate: 4.5, svdDmg: 75, svdStay: 16, svdRest: 10,
};
const SNIP_NAMES = ['Sgt Hollis', 'SSgt Marsh', 'Sgt Keller', 'Sgt Pruitt', 'SSgt Conway', 'Sgt Farrow'];
// a place to shoot from: off the road and forward of our line, in trees or a building, with road in reach
function snipHide(not) {
  let best = null, bs = -1e9;
  const cands = [];
  for (const b of BLD.list()) if (b.st !== 'rubble') cands.push({ x: b.x, y: b.y + b.D + 6, b, tall: b.kind === 'church' || b.kind === 'mill' });
  for (let pi = 0; pi < PATHS.length; pi++) { const P = PATHS[pi]; for (let k = 0; k < 12; k++) { const q = pathAt(P, P.len * (.2 + .045 * k)), sd = k % 2 ? 1 : -1, off = 120 + (k % 3) * 22; cands.push({ x: q.x + q.nx * sd * off, y: q.y + q.ny * sd * off }); } }
  for (const c of cands) {
    if (c.x < 40 || c.y < 40 || c.x > WW - 40 || c.y > WH - 40 || wetD(c.x, c.y) < 20 || blockedAt(c.x, c.y)) continue;
    if (not && dist(c.x, c.y, not.x, not.y) < 120) continue;
    let near = 1e9, cover = 0; for (const P of PATHS) for (let d = 0; d < P.len; d += 40) { const q = pathAt(P, d), dd = dist(q.x, q.y, c.x, c.y); near = Math.min(near, dd); if (dd < SNIP.range + (c.tall ? SNIP.tower : 0)) cover++; }
    if (near < 80) continue;   // not on the road
    const trees = TF.near ? TF.near(c.x, c.y, 40).length : 0;
    const s = cover + trees * 1.5 + (c.b ? 4 : 0) + (c.tall ? 6 : 0) - zsuCover(c.x, c.y) * 3 - (G.towers.some(t => dist(t.x, t.y, c.x, c.y) < 70) ? 20 : 0);
    if (s > bs) { bs = s; best = c; }
  }
  return best;
}
function snipLive(s) { return s.men.filter(m => m.alive); }
// the insertion: a Little Bird with the team on its pods
function snipInsert() {
  const h = snipHide(); if (!h) { G.snipRetry = G.t + SNIP.retry; G.snipNoHide = (G.snipNoHide || 0) + 1; return; }   // no hide on this map: look again in 20 s, not every frame (review FG-04, 21 Dec)
  const sy = clamp(h.y + 120, 40, WH - 40), n = (G.snipN = (G.snipN || 0) + 1);
  const s = { n, call: `ARCHANGEL ${n}`, hide: h, st: 'in', heat: 0, cd: 2, men: [], moveT: 0 };
  for (let i = 0; i < 2; i++) s.men.push({ x: -100, y: sy, ang: 0, walk: 0, hp: SNIP.hp, max: SNIP.hp, alive: true, spotter: i === 1, name: SNIP_NAMES[(n * 2 + i) % SNIP_NAMES.length], snip: s });
  (G.snipers = G.snipers || []).push(s);
  G.air.push({ k: 'mh6', snip: s, loaded: 2, x: -100, y: sy, z: 40, ang: Math.atan2(h.y - sy, h.x + 100), hx: h.x, hy: h.y, st: 'in', rot: 0, t: 0, id: 'snipdrop' });
  RADIO.say('NIGHT STALKER 2-4', `Little Bird inbound with a sniper team. The hide is ${placeName(h.x, h.y)}. Two on the pods.`, { col: '#c8d8a0', pri: 1 });
  HINTS.add('sniper', 4);
}
function updSnipDrop(a, dt) {
  a.rot += dt * 40; const s = a.snip;
  const fly = (x, y, sp) => { const d = dist(a.x, a.y, x, y), v = Math.min(sp, 40 + d * 1.8); a.ang = turnTo(a.ang, Math.atan2(y - a.y, x - a.x), 3.2 * dt); a.x += Math.cos(a.ang) * v * dt; a.y += Math.sin(a.ang) * v * dt; return d; };
  if (a.st === 'in') { const R = heliRoute(a, a.hx, a.hy); fly(R[0], R[1], 300); if (dist(a.x, a.y, a.hx, a.hy) < 6) { a.st = 'land'; a.t = 1.6; } }
  else if (a.st === 'land') {
    a.t -= dt; a.z = Math.max(6, a.z - 30 * dt);
    if (fxRand() < dt * 18) FX.puffDust(a.x + (fxRand() - .5) * 36, a.y + 10 + (fxRand() - .5) * 20, 1, .9);
    if (a.t <= 0) {
      a.loaded = 0; a.st = 'out';
      s.men.forEach((m, i) => { m.x = a.hx + (i ? 6 : -6); m.y = a.hy + 8; });
      s.st = 'move'; s.to = s.hide;
      RADIO.say(s.call, pick(['Archangel on the ground. Moving into the hide.', 'On the ground. Will report when we have eyes on the road.']), { col: '#c8d8a0', pri: 1 });
    }
  } else { a.z = Math.min(40, a.z + 20 * dt); { const an = awayAng(a); fly(a.x + Math.cos(an) * 200, a.y + Math.sin(an) * 200, 320); } if (a.x < -120) return false; }
  return true;
}
// a target's worth to the team: snipers first, then sappers at work, infantry near our men, a tank commander
function snipWorth(e, s) {
  if (!e.alive || e.air || e.para || e.halo) return 0;
  if (e.svd) return 100;
  if (e.type === 'eng' && !e.task && !friendlySoldiers().some(so => dist(so.x, so.y, e.x, e.y) < 120)) return 0;   /* on the march, or carrying pontoons in the dead ground by the river, he is hard to tell from any other rifleman. Until 29 Dec the team shot every sapper it could see, one each two and a half seconds, so from mission 11 on hardly a pontoon was ever built */
  if (e.type === 'eng' && e.task) return 90;
  if (e.def.r <= 6) { const near = friendlySoldiers().some(so => dist(so.x, so.y, e.x, e.y) < 120) || G.towers.some(t => dist(t.x, t.y, e.x, e.y) < 110); return near ? 60 : 40; }
  if (e.arm >= 2 && !e.buttoned && !e.def.boss) return 30;
  return 0;
}
function snipShoot(s, m, e) {
  const sx = m.x, sy = m.y - 2; m.ang = Math.atan2(e.y - m.y, e.x - m.x); s.actT = G.t;
  FX.tracer(sx, sy, e.x, e.y, '#ffe8b0'); FX.muzzle(sx, sy, m.ang, .6, false); AU.rifle && AU.rifle(m.x);
  s.heat += 1; G.snipShots = (G.snipShots || 0) + 1;
  if (e.def.r <= 6) { LASTBY = { strike: { k: 'sniper', noBonus: true } }; hurt(e, e.hp + 1, 'SA', 'sniper'); LASTBY = null; FX.puffDust(e.x, e.y, 2, .5); if (!e.alive) G.snipKills = (G.snipKills || 0) + 1; }
  else { e.buttoned = true; e.slowT = Math.max(e.slowT, 6); e.slowF = Math.max(e.slowF, .25); floater(e.x, e.y - 22, 'COMMANDER HIT', '#ffe08a', 1.4, 16); G.snipCmd = (G.snipCmd || 0) + 1; }
  if (e.svd && !e.alive) RADIO.say(s.call, pick(['Enemy sniper down. You can breathe again.', 'Got their marksman. Dragunov is out of the fight.']), { col: '#c8d8a0', key: 'snipsvd', gap: 20 });
}
function updSniper(s, dt) {
  const live = snipLive(s); if (!live.length) { G.snipers = G.snipers.filter(x => x !== s); G.snipLost = G.t; RADIO.say('cmd', `Lost contact with ${s.call}, the sniper team. Another will be sent in.`, { pri: 1 }); return; }
  s.heat = Math.max(0, s.heat - SNIP.cool * dt);
  if (s.st === 'in') return;
  if (s.hide.b && s.hide.b.st === 'rubble' && !s.hide.fell) {   // the building came down on them
    s.hide.fell = true; for (const m of live) { m.hp -= 80; if (m.hp <= 0) m.alive = false; }
    RADIO.say(s.call, 'The building is down! We are dug out, finding another hide.', { col: '#c8d8a0', pri: 1 }); snipMove(s); return;
  }
  if (s.st === 'move') {
    let arrived = true;
    for (const [i, m] of live.entries()) { const tx = s.to.x + (i ? 7 : -7), ty = s.to.y, d = dist(m.x, m.y, tx, ty); if (d > 2) { arrived = false; m._goal = [tx, ty]; const v = Math.min(d, 34 * dt); m.ang = Math.atan2(ty - m.y, tx - m.x); m.x += Math.cos(m.ang) * v; m.y += Math.sin(m.ang) * v; m.walk += v; } }
    if (arrived) { s.st = 'hide'; s.cd = 2; if (!s.said) { s.said = true; RADIO.say(s.call, `In the hide ${placeName(s.hide.x, s.hide.y)}${s.hide.tall ? ', up the tower' : ''}. Eyes on the road.`, { col: '#c8d8a0', pri: 1 }); } }
    return;
  }
  // searching fire: the hide has given itself away
  if (s.heat > SNIP.heat && G.enemies.some(e => e.alive && !e.air && dist(e.x, e.y, s.hide.x, s.hide.y) < 420)) {
    s.heat = 0; G.snipSearched = (G.snipSearched || 0) + 1;
    RADIO.say(s.call, pick(['They have us spotted, rounds coming in! Moving.', 'Hide is blown, mortar fire on us. Displacing.']), { col: '#c8d8a0', pri: 1 });
    for (let i = 0; i < 3; i++) setTimeoutG(.8 + i * .7, () => { const x = s.hide.x + rand(-26, 26), y = s.hide.y + rand(-20, 20); FX.explode(x, y, .7); for (const m of snipLive(s)) { const d = dist(m.x, m.y, x, y); if (d < 36) { m.hp -= 55 * (1 - .5 * d / 36); if (m.hp <= 0) m.alive = false; } } });
    snipMove(s); return;
  }
  const shooter = live.find(m => !m.spotter) || live[0], spot = live.some(m => m.spotter) && live.length > 1;
  if ((s.cd -= dt) > 0) return;
  const R = SNIP.range + (s.hide.tall ? SNIP.tower : 0);
  let best = null, bw = 0;
  for (const e of G.enemies) { const w = snipWorth(e, s); if (w <= 0) continue; const d = dist(e.x, e.y, s.hide.x, s.hide.y); if (d > R || BLD.blocks(s.hide.x, s.hide.y, e.x, e.y)) continue; const sc = w - d / 30; if (sc > bw) { bw = sc; best = e; } }
  if (!best) { s.cd = .5; return; }
  s.cd = SNIP.rate * (spot ? SNIP.spot : 1);
  snipShoot(s, shooter, best);
}
function snipMove(s) { const h = snipHide(s.hide); if (h) { s.hide = h; } s.to = s.hide; s.st = 'move'; s.said = false; }
// each frame: insert a team when one is due, run the teams
function updSnipers(dt) {
  if (!G || !G.wave) return;
  if (feat('sniper') && G.wave >= 2 && !(G.snipers || []).length && !G.air.some(a => a.snip) && G.t - (G.snipLost ?? -1e9) > SNIP.again && G.t >= (G.snipRetry ?? -1e9) && wx().para) snipInsert();
  for (const s of (G.snipers || []).slice()) updSniper(s, dt);
}
// a blast near the team hurts it like anyone else (hurtFriendly)
function snipBlast(x, y, r, dmg) { for (const s of G.snipers || []) for (const m of s.men) { if (!m.alive) continue; const d = dist(m.x, m.y, x, y); if (d < r) { m.hp -= dmg * .5 * (1 - .5 * d / r); if (m.hp <= 0) m.alive = false; } } }
function sniperItems(items, c) {
  for (const s of G.snipers || []) { if (s.st === 'in') continue; const shown = s.st === 'move' || G.t - (s.actT ?? -99) < 6; for (const m of s.men) if (m.alive && shown) items.push({ y: m.y, sol: m }); }
  for (const e of G.enemies) if (e.svd && e.alive && e.svdAim > 0 && fxRand() < .5) items.push({ y: e.y + .1, f: () => { c.fillStyle = '#fff6c0'; c.fillRect(Math.round(e.x / 2 + Math.cos(e.tang) * 4), Math.round(e.y / 2 + Math.sin(e.tang) * 4) - 1, 1, 1); } });   // the scope glints while he aims
}
// ------------------------------ Soviet snipers ------------------------------
EDEF.svd = { name: 'Sniper (SVD Dragunov)', hp: 45, spd: 36, arm: 0, bounty: 9, lives: 1, block: 'yes', dps: 5, r: 6 };
THREAT.svd = 'A marksman with the motor riflemen. He drops out of the column to shoot your specialists, Stinger gunners and riflemen from long range. Buildings give cover; your sniper team hunts him first.';
// one rifleman in every nine carries the Dragunov (counted, not rolled, so the random numbers stay as they were)
function svdMaybe(e) {
  if (e.type !== 'inf' || !UNL || !UNL.enemies.has('svd') || G.wave < 2) return;
  G.svdC = (G.svdC || 0) + 1; if (G.svdC % SNIP.svdEvery) return;
  e.svd = true; e.def = Object.assign({}, EDEF.inf, { name: EDEF.svd.name, bounty: EDEF.svd.bounty }); e.svdCd = SNIP.svdRest * .5;
  if (!G.seen.svd) { G.seen.svd = true; G.cards.push({ type: 'svd', t: NOTE.hold + NOTE.fade + 6 }); RADIO.say('scout', 'Sniper with that rifle company. Long rifle, scope. Keep your heads down.'); HINTS.add('svd', 2); }
}
// targets for a Soviet sniper, most wanted first
function svdTargets() {
  const T = [];
  for (const o of G.ops || []) if (o.alive && !o.para && o.st !== 'out') T.push({ u: o, w: 4, k: 'op' });
  for (const s of G.snipers || []) if (s.st !== 'in') for (const m of s.men) if (m.alive) T.push({ u: m, w: 2.5, k: 'snip' });
  if (G.lynxTeam && lynxOut(G.lynxTeam)) for (const m of lynxMen(G.lynxTeam)) if (!m.in) T.push({ u: m, w: 2, k: 'lynx' });
  for (const so of friendlySoldiers()) T.push({ u: so, w: so.organic || (so.tower && so.tower.type === 'aa') ? 3 : 1, k: 'so' });
  return T;
}
function updSVD(e, dt) {
  e.svdCd -= dt; e.svdAim = Math.max(0, (e.svdAim || 0) - dt);
  if (e.svdSet) {
    e.svdSet -= dt; if (e.svdSet <= 0) { e.svdSet = 0; e.svdCd = SNIP.svdRest; return false; }   // moves on
    if ((e.svdFire -= dt) > 0) { e.svdAim = .4; return true; }
    let best = null, bs = 0;
    for (const T of svdTargets()) { const d = dist(T.u.x, T.u.y, e.x, e.y); if (d > SNIP.svdRange || BLD.blocks(e.x, e.y, T.u.x, T.u.y)) continue; const sc = T.w - d / 300; if (sc > bs) { bs = sc; best = T; } }
    if (!best) { e.svdFire = .6; if ((e.svdIdle = (e.svdIdle || 0) + .6) >= 3) { e.svdSet = 0; e.svdIdle = 0; e.svdCd = SNIP.svdRest; return false; } return true; }   // nothing left to shoot: back to the column after 3 s, not the full stay (pass 3, 21 Dec)
    e.svdIdle = 0;
    e.svdFire = SNIP.svdRate; const u = best.u; e.tang = Math.atan2(u.y - e.y, u.x - e.x);
    FX.tracer(e.x, e.y - 2, u.x, u.y, trS()); FX.muzzle(e.x, e.y - 2, e.tang, .5, false); AU.rifle && AU.rifle(e.x, true); G.svdShots = (G.svdShots || 0) + 1;
    const dmg = SNIP.svdDmg * (best.k === 'so' ? garCover(u) : 1);
    if (best.k === 'op') { u.hp -= dmg; u.hitT = G.t; if (u.hp <= 0) { u.deathBy = 'sniper'; opLost(u); } }
    else if (best.k === 'lynx') { u.hp -= dmg; if (u.hp <= 0 && G.lynxTeam) milanDown(G.lynxTeam, u); }
    else if (best.k === 'snip') { u.hp -= dmg; if (u.hp <= 0) u.alive = false; }
    else { u.hp -= dmg; if (u.hp <= 0) { killSoldier(u); G.svdKills = (G.svdKills || 0) + 1; } }
    if (!G.svdSaid) { G.svdSaid = true; RADIO.say('cmd', 'Sniper fire! Somebody find that Dragunov.', { pri: 1 }); }
    return true;
  }
  if (e.svdCd > 0) return false;
  for (const T of svdTargets()) if (dist(T.u.x, T.u.y, e.x, e.y) < SNIP.svdRange * .9 && !BLD.blocks(e.x, e.y, T.u.x, T.u.y)) { e.svdSet = SNIP.svdStay; e.svdFire = 1.4; e.svdAim = 1.4; return true; }   // drops out of the column and settles
  return false;
}
HINT_TXT.sniper = ['Sniper team', 'A Little Bird puts a US sniper team into a hide overlooking the road. They shoot enemy snipers, and sappers at work, first, then infantry near your positions and tank commanders. Too many shots give the hide away: they move when the Soviets search it. A lost team is replaced.'];
HINT_TXT.svd = ['Enemy sniper', 'Soviet snipers come with the motor riflemen. They stop to shoot your specialists, Stinger gunners and riflemen from long range. Squads in buildings take less from them, and your sniper team hunts them first.'];
