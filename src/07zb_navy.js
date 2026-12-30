// ============================================================================
// THE NAVY: on coastal missions a warship stands off the beach. Naval gunfire only comes through a forward
// observer (from the Special Forces Drop Zone): a destroyer's two 5-inch mounts on the earlier coasts, the
// battleship Iowa's nine 16-inch guns later. Now and then an amphibious group turns up as well, in one of three
// forms: an LHA flying two AV-8B Harriers, an LHA with two CH-53E Super Stallions carrying Marine rifle squads,
// or a Newport-class tank landing ship that runs up to the beach and puts three Marine jeeps ashore.
// ============================================================================
const NAVY = {
  dd: { name: 'USS Caron (DD-970)', sub: 'Spruance-class destroyer · two 5-inch/54 guns', call: 'CARON', col: '#a8c8e8', spr: 'dd', len: 180, spd: 55, arrive: 1, rounds: 8, gap: .55, T: 2.6, H: 320, dmg: 125, splash: 46, p: 1.15, cd: [14, 18],
    tur: [{ lx: 54, ly: 0, home: 0, k: 'dd5' }, { lx: -74, ly: 0, home: Math.PI, k: 'dd5' }] },
  bb: { name: 'USS Iowa (BB-61)', sub: 'Iowa-class battleship · nine 16-inch/50 guns', call: 'IOWA', col: '#c8d8f0', spr: 'bb', len: 284, spd: 40, arrive: 2, salvos: 2, salvoGap: 3, ripple: .06, T: 4.2, H: 620, dmg: 500, splash: 96, p: 2.6, cd: [32, 38], spread: [100, 70], missions: 3, lead: 200,
    tur: [{ lx: 62, ly: 0, home: 0, k: 'bb16' }, { lx: 41, ly: 0, home: 0, k: 'bb16' }, { lx: -67, ly: 0, home: Math.PI, k: 'bb16' }].concat([[-20.4, 14], [6, 14], [15, 9.9]].flatMap(([lx, w]) => [-1, 1].map(sd => ({ lx, ly: sd * w, home: sd * Math.PI / 2, rest: lx < -10 ? Math.PI - sd * .12 : sd * .12, k: 'bb5' })))) },
  lha: { name: 'USS Nassau (LHA-4)', sub: 'Tarawa-class amphibious assault ship · US Marines', call: 'NASSAU', col: '#e8c070', spr: 'lha', len: 268, spd: 45, decks: [[-81, -7.5], [60, -7.5]] },
  lst: { name: 'USS Barnstable County (LST-1197)', sub: 'Newport-class tank landing ship · Marine jeeps', call: 'BARNSTABLE', col: '#e8c070', spr: 'lst', len: 180, spd: 42 },
};
// gun mounts: barrels per mount, spacing, where the barrels leave the housing, barrel length and thickness (pixel-buffer units), training speed and arc
const GUNK = { dd5: { n: 1, sp: 0, front: 2.2, L: 6.5, w: 1, spr: 'ddT', bar: 'ddB', rate: 1.1, arc: 2.6, flash: 3 }, bb16: { n: 3, sp: 1.56, front: 3.6, L: 9, w: 1, spr: 'bbT', bar: 'bbB', rate: .55, arc: 2.5, flash: 4 }, bb5: { n: 2, sp: 1, front: 1.4, L: 3.6, w: .7, spr: 'bb5T', bar: 'bb5B', rate: 1.3, arc: 1.6, flash: 2 } };
const angD = (a, b) => ((b - a + Math.PI * 3) % TAU) - Math.PI;
const MARINES = { col: '#e8c070', squadN: 8, hp: 90, jeepHp: 150, sorties: 3, ACT: 'NAVAL GUNFIRE' };
const laneY = x => { const c = coastY(clamp(x, 0, WW)); return Math.max(46, c - Math.min(130, c * .5)); };
const shipAt = (S, lx, ly) => { const c = Math.cos(S.ang), s = Math.sin(S.ang); return [S.x + c * lx - s * ly, S.y + s * lx + c * ly]; };
const onStation = k => (G.ships || []).find(S => S.k === k && S.st === 'station');
function shipSay(S, text, o = {}) { const N = NAVY[S.k]; RADIO.say(N.call, text, Object.assign({ col: N.col, pri: 1 }, o)); }
function spawnShip(k, extra = {}) {
  const N = NAVY[k], others = G.ships.map(s => s.stX); let stX = WW * (k === 'dd' || k === 'bb' ? rand(.3, .45) : rand(.55, .7));
  for (let i = 0; i < 6 && others.some(o => Math.abs(o - stX) < N.len + 60); i++) stX = WW * rand(.22, .78);
  const S = Object.assign({ k, x: -N.len, y: laneY(0), ang: 0, st: 'in', stX, v: N.spd, trail: [], trT: 0, cd: 6, busy: 0, fired: 0, id: UID++, tur: (N.tur || []).map(t => Object.assign({ rel: t.rest ?? t.home, recoil: 0, flash: 0, err: 9 }, t)) }, extra);
  G.ships.push(S); return S;
}
function updNavy(dt) {
  if (!G || G.tut || !COAST) return;
  if (!G.ships) {
    G.ships = [];
    G.navyPlan = { gun: MAP.navy ? { k: MAP.navy, wave: NAVY[MAP.navy].arrive } : null,
      amphib: !G.endless && MAP.marines && Math.random() < MAP.marines ? { kind: pick(['harrier', 'stallion', 'lst']), wave: Math.max(2, Math.round(WAVES.length * rand(.3, .55))) } : null };
  }
  const P = G.navyPlan;
  if (P.gun && !P.gun.done && G.wave >= P.gun.wave) { P.gun.done = true; const S = spawnShip(P.gun.k); S.gun = true;
    shipSay(S, S.k === 'bb' ? 'This is Iowa. We are coming in close, and our sixteen-inch is at your disposal. All we need is an observer.' : `Caron, coming onto the gun line ${placeName(S.stX, laneY(S.stX) + 120).replace(/^(near|at|on) /, 'off ')}. Two five-inch mounts ready. Give us an observer and we will do the rest.`, { pri: 2 });
    if (!G.ops || !G.ops.some(o => o.alive && o.kind === 'fo')) setTimeoutG(6, () => RADIO.say('cmd', 'Naval gunfire needs a forward observer. Recruit one from a Special Forces Drop Zone.', { pri: 1, key: 'navyFO', gap: 60 }));
    HINTS.add && HINTS.add('navy'); }
  if (P.amphib && !P.amphib.done && G.wave >= P.amphib.wave && G.spawning) { P.amphib.done = true; launchAmphib(P.amphib.kind); }
  for (const S of G.ships) updShip(S, dt);
  updShipwar(dt);
  G.ships = G.ships.filter(S => !S.gone);
  seaSeparate(dt);
}
function launchAmphib(kind) {
  if (kind === 'lst') { const S = spawnShip('lst'); S.jeepsLeft = 3; S.bx = clamp(WW * rand(.3, .6), 200, WW - 200);
    /* it swings in to the beach across the lane, so it lands clear of every ship already on the gun line */
    /* how much sea there is to spare beside a beach: clear of where each ship is as well as of her station. No clear beach in 30 tries: the roomiest of
       them, along the whole coast (29 Dec: it used to keep the last one tried, and she backed into a destroyer) */
    const room = x => Math.min(...G.ships.map(o => o === S ? 1e9 : Math.min(Math.abs(o.stX - x), Math.abs(o.x - x)) - (NAVY[o.k].len + NAVY.lst.len) / 2 - 140));
    let best = room(S.bx); for (let i = 0; i < 30 && best <= 0; i++) { const x = clamp(WW * rand(.1, .9), 200, WW - 200), r = room(x); if (r > best) { best = r; S.bx = x; } }
    shipSay(S, 'Barnstable County, closing the beach. Three Marine jeeps aboard with TOWs and sixties. Ramp down in two minutes or less.', { pri: 2 }); return; }
  const S = spawnShip('lha'); S.variant = kind;
  NAVY.lha.decks.forEach(([lx, ly], i) => {
    const [x, y] = shipAt(S, lx, ly);
    if (kind === 'harrier') G.air.push({ k: 'harrier', id: 'harrier', ship: S, slot: i, st: 'deck', x, y, z: 0, ang: 0, v: 0, cd: 4 + i * 7, sorties: MARINES.sorties, hp: 1, call: `SPADES 1-${i + 1}`, kills: 0 });
    else G.air.push({ k: 'ch53', id: 'ch53', ship: S, slot: i, st: 'deck', x, y, z: 0, ang: 0, rot: 0, cd: 3 + i * 5, trips: 1, hp: 1, call: `SWIFT ${i + 1}`, sq: i + 1 });
  });
  shipSay(S, kind === 'harrier' ? 'Nassau on station with two Harriers on deck. They are yours as soon as we are in position.' : 'Nassau on station. Two Super Stallions are spinning up with a rifle platoon of Marines.', { pri: 2 });
}
// ships stay in the water: if any part of the hull has crossed the shoreline, it is pushed back out to sea
function keepAfloat(S, N) {
  let push = 0; for (const f of [-.5, -.25, 0, .25, .5]) for (const sd of [-1, 1]) { const [x, y] = shipAt(S, N.len * f, sd * (BEAM[S.k] || 14)); push = Math.max(push, y - (coastY(clamp(x, 0, WW)) - 10)); }
  if (push > 0) S.y -= push;
}
// ---- vessels at sea never sail through each other (James, 18 Dec) ----
// Every ship and hovercraft afloat has a hull: a line of circles down its length, as wide as its beam. Ships passing
// another keep to the seaward side of it, a ship on station stops drifting when it would close on the next one, a
// hovercraft steers round anything in its way, and if two hulls still touch they are pushed apart. A beached LST (ramp down) or a
// hovercraft unloading on the beach stands firm and the other gives way.
const LST_RAMP = { x: 18, run: 76 };   // where the middle of her ramp lies when stowed, and how far it runs out
const BEAM = { dd: 10, bb: 18, lha: 22, lst: 12 }, AIST_HULL = { L: 26, W: 11 }, SEA_CLEAR = 16;
function seaHull(v) {
  if (v.aist) return { v, x: v.x, y: v.y, ang: v.ang, L: AIST_HULL.L, W: AIST_HULL.W, fixed: v.aist.st === 'unload', ship: false };
  if (v.sub) return { v, x: v.x, y: v.y, ang: v.ang, L: SUB.hull[v.sub.k].L, W: SUB.hull[v.sub.k].W + 4, fixed: true, ship: false };
  const N = NAVY[v.k]; return { v, x: v.x, y: v.y, ang: v.ang, L: N.len / 2, W: BEAM[v.k] || 14, fixed: v.st === 'ramp' || v.st === 'retract', ship: true };
}
function seaVessels() {
  const out = (G.ships || []).filter(S => !S.gone).map(seaHull);
  for (const e of G.enemies) if (e.alive && (e.aist || e.sub && !subDeep(e))) out.push(seaHull(e));
  return out;
}
function hullPts(h) {   // circle centres along the hull, a beam apart, ends a half-beam in from bow and stern
  const n = Math.max(2, Math.ceil((h.L - h.W) * 2 / h.W) + 1), c = Math.cos(h.ang), s = Math.sin(h.ang), pts = [];
  for (let i = 0; i < n; i++) { const l = -(h.L - h.W) + (h.L - h.W) * 2 * i / (n - 1); pts.push([h.x + c * l, h.y + s * l]); }
  return pts;
}
// deepest overlap between two hulls: [depth, unit vector pushing a away from b]
function hullOverlap(a, b, pad = 0) {
  if (Math.abs(a.x - b.x) > a.L + b.L + pad || Math.abs(a.y - b.y) > a.L + b.L + pad) return null;
  let best = null; const R = a.W + b.W + pad;
  for (const [ax, ay] of hullPts(a)) for (const [bx, by] of hullPts(b)) {
    const dx = ax - bx, dy = ay - by, d = Math.hypot(dx, dy); if (d >= R) continue;
    if (!best || R - d > best[0]) best = d > .01 ? [R - d, dx / d, dy / d] : [R - d, 0, -1];
  }
  return best;
}
// how far seaward (negative y) a moving ship must sail to pass clear of the others near its track
function shipOffGoal(S, h, all) {
  if (S.st !== 'in' && S.st !== 'out') return 0;
  const dir = S.st === 'out' ? -1 : 1, base = laneY(clamp(S.x, 0, WW)); let off = 0;
  for (const o of all) {
    if (o.v === S) continue;
    const ahead = (o.x - S.x) * dir; if (ahead < -(h.L + o.L) || ahead > h.L + o.L + 260) continue;   // alongside, or coming up ahead
    if (o.v.sub) continue;   // a submarine lies far out, seaward of the ships' track
    if (!o.ship && o.v.aist.st !== 'unload' && o.y < base - 60) continue;   // a hovercraft well out to sea steers round us itself
    off = Math.min(off, o.y - base - (h.W + o.W + SEA_CLEAR) - o.W * .5);
  }
  return off;
}
function seaSeparate(dt) {
  const all = seaVessels(); if (all.length < 2) { for (const h of all) if (h.ship) h.v.off = lerp(h.v.off || 0, 0, Math.min(1, dt)); return; }
  for (const h of all) if (h.ship) { const S = h.v, goal = shipOffGoal(S, h, all); S.off = (S.off || 0) + clamp(goal - (S.off || 0), -30 * dt, 30 * dt); }
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = all[i], b = all[j]; if (a.fixed && b.fixed) continue;
      const o = hullOverlap(a, b); if (!o) continue;
      const give = h => h.fixed ? 0 : 1 / (h.L * h.W * (h.ship && h.v.st === 'approach' ? 10 : 1));   // the smaller hull gives way more; an LST running in to the beach has right of way
      const ma = give(a), mb = give(b), k = (o[0] + 2) / (ma + mb);
      for (const [h, m, sg] of [[a, ma, 1], [b, mb, -1]]) {
        if (!m) continue; let px = o[1] * sg, py = o[2] * sg;
        if (h.ship && py > 0 && coastY(clamp(h.x, 0, WW)) - h.y < h.W + 30) { px = px >= 0 ? 1 : -1; py = 0; }   // no room inshore: a ship gives way along the coast instead
        h.v.x += px * k * m; h.v.y += py * k * m; h.x = h.v.x; h.y = h.v.y;
      }
    }
  }
  for (const h of all) if (h.ship && !h.fixed && h.v.st !== 'approach') keepAfloat(h.v, NAVY[h.v.k]);   /* (an LST running in is meant to touch the beach) */
}
// another vessel close ahead of a ship on station, so it should not drift any nearer
function blockedAhead(S, all) {
  const h = seaHull(S); return all.some(o => o.v !== S && o.x > S.x && o.x - S.x < h.L + o.L + SEA_CLEAR * 2 && Math.abs(o.y - S.y) < h.W + o.W + SEA_CLEAR);
}
function updShip(S, dt) {
  const N = NAVY[S.k]; if (S.st === 'sink') return;   // going down: 07zzl_shipwar.js
  if (S.st !== 'approach' && S.st !== 'ramp' && S.st !== 'retract') keepAfloat(S, N);
  S.cd -= dt; S.busy -= dt; if (S.dodge > 0) { S.dodge -= dt; if (S.st === 'station') { const [bx] = shipAt(S, N.len / 2, 0); if (bx < WW - 40 && !blockedAhead(S, seaVessels())) { S.x += Math.cos(S.ang) * 13 * dt; S.vNow = 13; } } }   // torpedoes: she works up speed
  const steer = (tx, ty, sp, rate = .5) => { S.ang = turnTo(S.ang, Math.atan2(ty - S.y, tx - S.x), rate * dt); S.x += Math.cos(S.ang) * sp * dt; S.y += Math.sin(S.ang) * sp * dt; };
  if (S.st === 'in') {
    const goal = S.k === 'lst' ? S.bx - 220 : S.stX, d = goal - S.x, sp = N.spd * clamp(d / 220, .12, 1);
    steer(S.x + 40, laneY(S.x + 40) + (S.off || 0), sp); S.vNow = sp;
    if (d < 3) { S.st = S.k === 'lst' ? 'approach' : 'station'; S.stT = 0; AU.shipHorn(S.x, S.k === 'bb' || S.k === 'lha'); }
  } else if (S.st === 'station') {
    const drift = blockedAhead(S, seaVessels()) || S.x > S.stX + 60 ? 0 : 1.2;   // holds position rather than drift into the next ship, and stays near its station
    S.stT += dt; S.ang = turnTo(S.ang, Math.atan2(laneY(S.x + 20) - laneY(S.x - 20), 40), .3 * dt); S.x += drift * dt; S.y = lerp(S.y, laneY(S.x) + (S.off || 0), dt * .5); S.vNow = drift;
  } else if (S.st === 'approach') {   // the LST swings in and runs its bow up the beach
    const bowL = N.len / 2, [bx, by] = shipAt(S, bowL, 0), gy = coastY(S.bx) + 8;
    /* no headway for ten seconds (another ship in the way): pick a beach clear of every ship and run in again
       (18 Dec night test: 3 LSTs in 12 sat offshore all mission behind a battleship that had drifted onto their line) */
    if (!S.prog || by > S.prog.by + 4) S.prog = { by, t: 0 }; else if ((S.prog.t += dt) > 10) {
      const far = x => G.ships.every(o => o === S || Math.abs(o.x - x) > (NAVY[o.k].len + N.len) / 2 + 140);
      for (let i = 0; i < 30; i++) { const x = clamp(WW * rand(.2, .85), 200, WW - 200); if (far(x)) { S.bx = x; break; } }
      S.st = 'in'; S.prog = null; return;
    }
    S.ang = turnTo(S.ang, Math.atan2(gy - by, S.bx - bx), .5 * dt); const sp = clamp((gy - by) * .6, 8, 26); S.x += Math.cos(S.ang) * sp * dt; S.y += Math.sin(S.ang) * sp * dt; S.vNow = sp;
    if (by >= coastY(bx) + 2) { S.st = 'ramp'; S.rampT = 0; S.unT = 1.5; FX.puffDust(bx, by + 6, 10, 1); for (let i = 0; i < 8; i++) FX.blob(bx + rand(-16, 16), by + rand(-4, 6), RAMP.smokeW, 1, rand(3, 6), 1, { a: .5 }); }
  } else if (S.st === 'ramp') {
    S.vNow = 0; S.rampT = Math.min(1, S.rampT + dt / 2); if (S.rampT < 1) return;
    S.unT -= dt;
    if (S.jeepsLeft > 0 && S.unT <= 0) { S.unT = 2.4; S.jeepsLeft--; const [bx, by] = shipAt(S, N.len / 2 + 22, 0); const j = spawnJeep(bx, Math.max(by, coastY(bx) + 26), MARINES.jeepHp);
      Object.assign(j, { marine: true, ang: S.ang, unit: 'Weapons Company, 2nd Battalion, 2nd Marines', cmdr: pick(NATO_NAMES) }); j.tx = j.x; j.ty = j.y + 60; FX.puffDust(j.x, j.y, 8, .8);
      if (S.jeepsLeft === 2) RADIO.say(`${CALLNAME.jeep} ${j.num}`, pick(['Marines on the beach! Moving inland, search and destroy.', 'Feet dry! Marine jeeps rolling, looking for armour.']), { col: MARINES.col, pri: 2 });
      if (S.jeepsLeft === 0) { S.st = 'retract'; S.wait = 3; marineWow(j.x, j.y); } }
  } else if (S.st === 'retract') {
    S.wait -= dt; if (S.wait <= 0) { S.rampT = Math.max(0, S.rampT - dt / 2); if (S.rampT <= 0) { S.st = 'back'; S.backT = 4; } }
  } else if (S.st === 'back') {
    // go astern until the bow is well clear of the beach, then come about in deep water
    S.ang = turnTo(S.ang, Math.PI / 2, .22 * dt);   // straight out to sea, not slantwise into the ship on station next door (29 Dec)
    S.backT -= dt; S.x -= Math.cos(S.ang) * 18 * dt; S.y -= Math.sin(S.ang) * 18 * dt; S.vNow = 10;
    const [bx, by] = shipAt(S, N.len / 2, 0); if (S.backT <= 0 && coastY(bx) - by > 70) S.st = 'out';
  } else if (S.st === 'out') {
    S.outT = (S.outT || 0) + dt; const sp = N.spd * clamp(S.outT / 8, .25, 1) * (S.limp ? .55 : 1);   // gather way slowly while turning out to sea
    steer(-N.len * 2, laneY(Math.max(0, S.x - 200)) - 30 + (S.off || 0), sp, .35); S.vNow = sp; if (S.x < -N.len) S.gone = true;
  }
  // the guns train on the target while a mission is on, then go back to their stowed bearings
  const aim = S.aimT > G.t ? S.aim : null;
  for (const t of S.tur) { const K = GUNK[t.k], [px, py] = shipAt(S, t.lx, t.ly); let want = aim ? angD(0, Math.atan2(aim[1] - py, aim[0] - px) - S.ang) : (t.rest ?? t.home); const off = angD(t.home, want); if (Math.abs(off) > K.arc) want = t.home + Math.sign(off) * K.arc;
    const d = angD(t.rel, want); t.rel += clamp(d, -K.rate * dt, K.rate * dt); t.err = Math.abs(angD(t.rel, want)); t.recoil = Math.max(0, t.recoil - dt * 2.2); t.flash = Math.max(0, t.flash - dt * 9); if (t.bR) for (let b = 0; b < t.bR.length; b++) { t.bR[b] = Math.max(0, (t.bR[b] || 0) - dt * 2.2); t.bF[b] = Math.max(0, (t.bF[b] || 0) - dt * 9); } }
  // wake
  S.trT -= dt; if (S.trT <= 0 && (S.vNow || 0) > 4) { S.trT = .12; const [sx, sy] = shipAt(S, -N.len / 2, 0); S.trail.push({ x: sx, y: sy, ang: S.ang, t: 0, v: S.vNow }); }
  for (const p of S.trail) p.t += dt; S.trail = S.trail.filter(p => p.t < 6);
  // queued gunfire
  if (S.queue) { for (const q of S.queue) q.t -= dt; const due = S.queue.filter(q => q.t <= 0); S.queue = S.queue.filter(q => q.t > 0); for (const q of due) q.fn(); }
}
// ---- naval gunfire, called by a forward observer. Returns true when a ship took the mission ----
function navalCall(o, q) {
  // the Iowa has a ration of fire missions for this sector; when it is spent she leaves the gun line to the destroyer
  const bb = onStation('bb'), S = bb && (bb.missions || 0) < NAVY.bb.missions ? bb : onStation('dd'); if (!S || S.cd > 0 || S.busy > 0) return false;
  const N = NAVY[S.k], big = S.k === 'bb', shots = []; S.queue = S.queue || [];
  RADIO.say(o.call, big ? `Iowa, this is ${o.call}. Fire mission, armour and troops ${placeName(q.x, q.y)}. Request sixteen-inch. Over.` : `Naval gunfire, this is ${o.call}. Fire mission, troops and vehicles ${placeName(q.x, q.y)}. Over.`, { col: OPS.fo.col, key: 'fo' + o.num, gap: 0, pri: 1 });
  setTimeoutG(1.4, () => shipSay(S, big ? pick(['Iowa. Shot, over. Full broadside, nine guns, sixteen-inch. Keep your heads down.', `Iowa. Shot, over. ${N.salvos > 1 ? (['', '', 'Two', 'Three', 'Four'][N.salvos] || N.salvos) + ' broadsides' : 'One broadside'} on the way. Stand clear.`]) : pick(['Caron, roger. Shot, over.', 'Caron. Shot, over. Eight rounds, five-inch.'])));
  S.aim = [q.x, q.y]; S.aimT = G.t + 30;
  // the Iowa fires full nine-gun broadsides: every 16-inch turret that bears is laid on the target first, then the
  // guns go off in a ripple, A1 A2 A3 B1 ... C3, sixty milliseconds apart (as the real ship fired, to keep the
  // shells from disturbing each other in flight). The destroyer works her two mounts in turn.
  if (big) for (let k = 0; k < N.salvos; k++) shots.push({ t: 1.8 + k * N.salvoGap, broadside: true, lead: k > 0, q });
  else for (let i = 0; i < N.rounds; i++) shots.push({ t: 1.6 + i * N.gap, ti: i % 2 });
  const bears = t => { const [px, py] = shipAt(S, t.lx, t.ly), want = angD(0, Math.atan2(q.y - py, q.x - px) - S.ang); return Math.abs(angD(t.home, want)) <= GUNK[t.k].arc; };
  const gun = (t, b, aq) => {   // one barrel
    const K = GUNK[t.k], a = S.ang + t.rel, [px, py] = shipAt(S, t.lx, t.ly), ca = Math.cos(a), sa = Math.sin(a), reach = (K.front + K.L) * 2;
    t.bR = t.bR || []; t.bF = t.bF || []; t.bR[b] = 1; t.bF[b] = 1;
    const off = (b - (K.n - 1) / 2) * K.sp * 2, mx = px + ca * reach - sa * off, my = py + sa * reach + ca * off;
    const sp = N.spread || [45, 34], tx = aq.x + rand(-1, 1) * sp[0], ty = aq.y + rand(-1, 1) * sp[1];
    G.proj.push({ k: 'shell', x0: mx, y0: my, x1: tx, y1: ty, t: 0, T: N.T, H: N.H, p: N.p, dmg: N.dmg, splash: N.splash, owner: { strike: { k: 'navy', noBonus: true, ship: S, dz: o.dz } }, navy: S.k, wh: true });   // no small-shell whistle: the sixteen-inch has its freight train, the five-inch arrives unannounced
    S.fired++; FX.light(mx, my, big ? 54 : 30, big ? .1 : .07, 'hot', big ? .9 : .7);
    for (let i = 0; i < (big ? 3 : 1); i++) { const r = (big ? 18 : 8) + i * 14; FX.blob(mx + ca * r, my + sa * r, RAMP.smokeW, 1, big ? rand(8, 12) : rand(4, 6), big ? 2.2 : 1, { vx: ca * (big ? 46 : 24) + rand(-6, 6), vy: sa * (big ? 46 : 24) - 6, drag: 1.5, a: big ? .55 : .45 }); }
    if (big) { for (let i = 0; i < 3; i++) { const r = rand(30, 64), an = a + rand(-.45, .45); FX.blob(px + Math.cos(an) * r, py + Math.sin(an) * r, RAMP.smokeW, 1, rand(2, 4), .8, { a: .5 }); } const first = !(G.t - (S.b16T ?? -9) < 1.5); S.b16T = G.t; AU.big16(px, first); G.shake = Math.min(12, G.shake + 1.2); }
    else AU.howitzer(px, false);
  };
  const fire = (sh, tries) => {
    if (sh.broadside) {
      if (sh.lead && !tries) {   // walk the later broadsides down the road: aim where the column will be when the shells land
        const near = G.enemies.filter(e => e.alive && !e.air && e.vis !== false && dist(e.x, e.y, q.x, q.y) < 170);
        if (near.length) { let ax = 0, ay = 0; for (const e of near) { const [px, py] = predict(e, N.T + .6); ax += px; ay += py; } ax /= near.length; ay /= near.length;
          const d = dist(q.x, q.y, ax, ay), k = d > N.lead ? N.lead / d : 1; sh.q = { x: q.x + (ax - q.x) * k, y: q.y + (ay - q.y) * k }; S.aim = [sh.q.x, sh.q.y]; S.aimT = G.t + 30;
          if (d > 40) RADIO.say(o.call, pick(['Iowa, column is moving. Adjust fire, walk it down the road.', 'Iowa, they are driving out of it. Add two hundred, fire for effect.', 'Adjust fire! Lead them, Iowa, they are still rolling.']), { col: OPS.fo.col, key: 'fo' + o.num, gap: 0, pri: 1 }); } }
      let tur = S.tur.filter(t => t.k === 'bb16' && bears(t)); if (!tur.length) tur = S.tur.filter(t => t.k === 'bb16');
      if (tur.some(t => t.err > .1) && tries < 40) { S.queue.push({ t: .12, fn: () => fire(sh, tries + 1) }); return; }   // wait until every gun that bears is on target
      const aq0 = sh.q || q; S.queue.push({ t: Math.max(.3, N.T - 2.5), fn: () => AU.freight(S.x, aq0.x, 2.4) });
      let n = 0; for (const t of tur) for (let b = 0; b < GUNK[t.k].n; b++) { const tt = t, bn = b, aq = sh.q; S.queue.push({ t: n++ * N.ripple, fn: () => gun(tt, bn, aq) }); }
      return;
    }
    const t = S.tur[sh.ti], K = GUNK[t.k];
    if (t.err > .1 && tries < 40) { S.queue.push({ t: .12, fn: () => fire(sh, tries + 1) }); return; }   // still training round: wait for the gun to come on target
    for (let b = 0; b < K.n; b++) gun(t, b, q);
  };
  for (const sh of shots) S.queue.push({ t: sh.t, fn: () => fire(sh, 0) });
  if (big) S.queue.push({ t: 1.8 + N.T + .2, fn: () => { if (!G.iowaWow) { G.iowaWow = true; const t = G.towers.filter(t => t.soldiers && t.soldiers.length).sort((a, b) => dist(a.x, a.y, q.x, q.y) - dist(b.x, b.y, q.x, q.y))[0];
    if (t) tsay(t, pick(["What the hell was THAT?! That's the Iowa! Sixteen-inch, they're throwing Volkswagens!", 'The ground is shaking! The battleship is firing, the Iowa is firing!', 'Sixteen-inch! There is nothing left where those landed!']), { gap: 0, pri: 2 }); } } });
  S.cd = rand(N.cd[0], N.cd[1]); S.busy = shots[shots.length - 1].t + 1;
  if (big) { S.missions = (S.missions || 0) + 1; const left = N.missions - S.missions, end = shots[shots.length - 1].t + N.T + 2.5;
    if (left === 1) S.queue.push({ t: end, fn: () => shipSay(S, 'Iowa. Be advised, Fleet wants us elsewhere soon. One more sixteen-inch mission, then we have to go. Make it count.', { pri: 1 }) });
    if (!left) S.queue.push({ t: end, fn: () => { shipSay(S, pick(['Iowa. Be advised, we have been re-tasked. Second Fleet needs our guns further up the coast. Leaving the gun line now. Good hunting.', 'Iowa. New orders from Second Fleet, we are wanted elsewhere. Coming off the line. Hold them, gentlemen.', 'Iowa. Sorry, Blackhorse, we are being pulled north. Someone else needs sixteen-inch more than you do. Iowa, out.']), { pri: 2 }); S.st = 'out'; S.aimT = 0; } }); }
  return true;
}
function marineWow(x, y) { const t = G.towers.filter(t => t.soldiers && t.soldiers.length).sort((a, b) => dist(a.x, a.y, x, y) - dist(b.x, b.y, x, y))[0]; if (t && !G.marineWow) { G.marineWow = true; tsay(t, pick(['Marines? Where did the Marines come from?', 'Is that the Marine Corps? Somebody up there likes us!']), { gap: 0, pri: 1 }); } }
// ---- AV-8B Harriers from the LHA: vertical take-off, Rockeye cluster bombs and a 25 mm gun pod ----
function harrierTarget(a) {
  let best = null, bn = 3;
  for (const e of G.enemies) { if (!e.alive || e.air || e.vis === false) continue; let n = 0; for (const f of G.enemies) if (f.alive && !f.air && dist(f.x, f.y, e.x, e.y) < 60) n += f.arm >= 2 ? 2 : 1; if (n > bn) { bn = n; best = e; } }
  return best;
}
function updHarrier(a, dt) {
  const S = a.ship, deck = () => shipAt(S, NAVY.lha.decks[a.slot][0], NAVY.lha.decks[a.slot][1]);
  if (a.st === 'deck') {
    [a.x, a.y] = deck(); a.ang = S.ang; a.z = 0; a.cd -= dt;
    if (S.st === 'station' && a.cd <= 0 && a.sorties > 0 && wx().para !== false) { const t = harrierTarget(a); if (t) { a.st = 'lift'; a.tg = t; AU.jet(a.x - 1, a.x + 1, 2.6);
      if (!G.harrierSaid) { G.harrierSaid = true; RADIO.say(a.call, 'Spades flight, two Harriers lifting off the deck. Rockeyes and twenty-five mike-mike. Clear us a target.', { col: MARINES.col, pri: 2 }); } } else a.cd = 2; }
  } else if (a.st === 'lift') {
    [a.x, a.y] = deck(); a.z = Math.min(36, a.z + 14 * dt); if (Math.random() < dt * 20) FX.blob(a.x + rand(-14, 14), a.y + rand(-8, 8), RAMP.smokeW, 1, rand(3, 6), .6, { a: .5 });
    if (a.tg && a.tg.alive) a.ang = turnTo(a.ang, Math.atan2(a.tg.y - a.y, a.tg.x - a.x), .8 * dt);
    if (a.z >= 36) { a.st = 'go'; a.v = 20; a.dropped = false; a.runT = 0; }
  } else if (a.st === 'go') {
    if (!a.tg || !a.tg.alive) a.tg = harrierTarget(a);
    if (!a.tg) { a.st = 'back'; return true; }
    a.v = Math.min(270, a.v + 150 * dt); a.ang = turnTo(a.ang, Math.atan2(a.tg.y - a.y, a.tg.x - a.x), 1.6 * dt); a.x += Math.cos(a.ang) * a.v * dt; a.y += Math.sin(a.ang) * a.v * dt;
    const d = dist(a.x, a.y, a.tg.x, a.tg.y);
    a.gcd = (a.gcd || 0) - dt;
    if (d < 240 && d > 60 && a.gcd <= 0) { a.gcd = .1 + carry(a.gcd, dt); const e = a.tg, ex = e.x + rand(-8, 8), ey = e.y + rand(-8, 8); LASTBY = { strike: a }; { const [gx, gy] = airGun(a); FX.tracer(gx, gy, ex, ey, trN()); } hurt(e, 12, 'AP', 'gun'); LASTBY = null; FX.hit(ex, ey, e.arm || 1, false); AU.buzzOn('hr' + (a.id || a.slot || 0), a.x); }
    a.runT = (a.runT || 0) + dt; const ahead = Math.abs(((Math.atan2(a.tg.y - a.y, a.tg.x - a.x) - a.ang + Math.PI * 3) % TAU) - Math.PI) < .5;
    if (!a.dropped && ((d < 120 && ahead) || (a.runT > 10 && d < 200))) { a.dropped = true; a.outT = 1.2; a.runT = 0; a.sorties--;
      for (let i = 0; i < 6; i++) { const s = (i - 2.5) * 20, px = -Math.sin(a.ang), py = Math.cos(a.ang); G.proj.push({ k: 'bomb', x0: a.x, y0: a.y, x1: a.tg.x + Math.cos(a.ang) * rand(0, 40) + px * s, y1: a.tg.y + Math.sin(a.ang) * rand(0, 40) + py * s, t: 0, T: rand(.45, .7), z0: 36, dmg: 70, splash: 40, src: 'air', p: .7, owner: { strike: a } }); }
      AU.jet(a.x - Math.cos(a.ang) * 400, a.x + Math.cos(a.ang) * 400, 2); }
    if (a.dropped) { a.outT -= dt; if (a.outT <= 0) a.st = 'back'; }
  } else if (a.st === 'back') {
    const [dx, dy] = deck(), d = dist(a.x, a.y, dx, dy); a.v = d < 160 ? Math.max(24, d * 1.4) : Math.min(260, a.v + 120 * dt);
    a.ang = turnTo(a.ang, Math.atan2(dy - a.y, dx - a.x), 1.8 * dt); a.x += Math.cos(a.ang) * a.v * dt; a.y += Math.sin(a.ang) * a.v * dt;
    if (d < 6) { a.st = 'land'; a.x = dx; a.y = dy; }
  } else if (a.st === 'land') {
    [a.x, a.y] = deck(); a.ang = turnTo(a.ang, S.ang, 1.5 * dt); a.z = Math.max(0, a.z - 12 * dt); if (Math.random() < dt * 20) FX.blob(a.x + rand(-14, 14), a.y + rand(-8, 8), RAMP.smokeW, 1, rand(3, 6), .6, { a: .5 });
    if (a.z <= 0) { a.st = 'deck'; a.cd = rand(14, 20); if (a.sorties === 0 && a.slot === 0) RADIO.say(a.call, `Spades flight back aboard, ${a.kills || 0} confirmed. Out of Rockeyes for today.`, { col: MARINES.col, pri: 1 }); }
  }
  if (a.hp <= 0 && a.st !== 'deck' && a.st !== 'land' && a.st !== 'back') { a.st = 'back'; a.sorties = 0; }
  return true;
}
// ---- CH-53E Super Stallions: each lands a Marine rifle squad near the fighting, then goes back aboard ----
function stallionLZ(i) {
  const lead = G.enemies.filter(e => e.alive && !e.air && !e.free && e.P).sort((a, b) => b.d / b.P.len - a.d / a.P.len)[0];
  const P = lead ? lead.P : PATHS[0], d0 = lead ? Math.min(P.len * .9, lead.d + 260) : P.len * .5, at = k => pathAt(P, clamp(d0 + i * 60 + k, 0, P.len)), q = at([0, 80, 160, 240, -80].reduce((b, k) => zsuCover(at(k).x, at(k).y) < zsuCover(at(b).x, at(b).y) ? k : b, 0)), sd = i ? -1 : 1;   // out of Shilka and SAM cover if it can
  let x = clamp(q.x + q.nx * 60 * sd, 70, WW - 70), y = clamp(q.y + q.ny * 60 * sd, 70, WH - 70);
  if (wetD(x, y) < 40) { x = clamp(q.x - q.nx * 60 * sd, 70, WW - 70); y = clamp(q.y - q.ny * 60 * sd, 70, WH - 70); }
  return { x, y };
}
function updCH53(a, dt) {
  const S = a.ship, deck = () => shipAt(S, NAVY.lha.decks[a.slot][0], NAVY.lha.decks[a.slot][1]);
  a.rot = (a.rot || 0) + dt * 30;
  const fly = (x, y, maxS) => { const R = heliRoute(a, x, y), d = dist(a.x, a.y, R[0], R[1]), sp = Math.min(maxS, 30 + Math.max(d, a.via ? 200 : 0) * 1.4); a.ang = turnTo(a.ang, Math.atan2(R[1] - a.y, R[0] - a.x), 2 * dt); a.x += Math.cos(a.ang) * sp * dt; a.y += Math.sin(a.ang) * sp * dt; return a.via ? 99 : d; };
  if (a.st === 'deck') { [a.x, a.y] = deck(); a.ang = S.ang; a.z = 0; a.cd -= dt; if (S.st === 'station' && a.cd <= 0 && a.trips > 0 && wx().para !== false) { a.st = 'lift'; a.lz = stallionLZ(a.slot); } }
  else if (a.st === 'lift') { [a.x, a.y] = deck(); a.z = Math.min(40, a.z + 16 * dt); dustDown(a, dt); if (a.z >= 40) a.st = 'fly';
    if (a.slot === 0 && !G.ch53Said) { G.ch53Said = true; RADIO.say(a.call, `Swift flight, two Super Stallions off the deck. Sixteen Marines inbound ${placeName(a.lz.x, a.lz.y)}.`, { col: MARINES.col, pri: 2 }); } }
  else if (a.st === 'fly') { if (fly(a.lz.x, a.lz.y - 10, 250) < 8) { a.st = 'drop'; a.hov = 2.6; a.dropped = false; } }
  else if (a.st === 'drop') {
    a.hov -= dt; a.z = Math.max(12, a.z - 22 * dt); dustDown(a, dt);
    if (a.hov <= 1.2 && !a.dropped) { a.dropped = true; a.trips--; landMarines(a.lz.x, a.lz.y, a.sq); }
    if (a.hov <= 0) a.st = 'back';
  } else if (a.st === 'back') { a.z = Math.min(40, a.z + 16 * dt); const [dx, dy] = deck(); if (fly(dx, dy, 250) < 6) { a.st = 'land'; } }
  else if (a.st === 'land') { [a.x, a.y] = deck(); a.ang = turnTo(a.ang, S.ang, 1.5 * dt); a.z = Math.max(0, a.z - 14 * dt); dustDown(a, dt); if (a.z <= 0) { a.st = 'deck'; a.cd = 1e9; } }
  return true;
}
function landMarines(x, y, n) {
  const N = MARINES.squadN, call = `BULLDOG ${n}`, ofs = [];
  for (let i = 0; i < N; i++) ofs.push([((i % 4) - 1.5) * 12, (Math.floor(i / 4) - .5) * 14]);
  const q = { type: 'para', marines: true, call, callCol: MARINES.col, x, y, rx: x, ry: y + 10, branch: null, soldiers: [], st: { soldiers: N, hp: MARINES.hp, dmg: 11, rate: .9, respawn: 1e9, leash: 110, shoot: 110 }, life: 200, landed: true, n: N, law: 2 };
  ofs.forEach(([ox, oy], i) => q.soldiers.push({ x: x + rand(-8, 8), y: y + 16 + rand(-4, 4), alive: true, hp: MARINES.hp, max: MARINES.hp, deadT: 0, target: null, cd: Math.random(), ang: 0, walk: 0, i, tower: q, law: i < 2 ? 1 : 0, ox, oy, name: pick(NATO_NAMES) }));
  G.squads.push(q); FX.puffDust(x, y + 16, 12, 1.2); floater(x, y - 20, 'MARINES', MARINES.col, 2, 18);
  paraSay(q, pick(['Marines on the deck! Moving to contact!', 'Bulldog is down! Ooh-rah, let us go find them!']), { pri: 1 });
  if (n === 1) marineWow(x, y);
}
// ---- drawing: ships and their wakes, in the ground layer under the aircraft ----
function drawNavy(c) {
  if (!G.ships || !G.ships.length && !(G.rafts && G.rafts.length)) return; drawRafts(c);
  for (const S of G.ships) {
    const N = NAVY[S.k];
    if (c === HD.c) wakeFine(c, S); else for (const p of S.trail) { const a = clamp(1 - p.t / 6, 0, 1) * clamp(p.v / 30, .25, 1) * .55, w = 3 + p.t * 7, nx = -Math.sin(p.ang), ny = Math.cos(p.ang); c.fillStyle = `rgba(232,240,242,${a.toFixed(3)})`;
      for (const sd of [-1, 1]) fleck(c, (p.x + nx * w * sd) / 2, (p.y + ny * w * sd) / 2, 2, 1); if (p.t < 1.5) fleck(c, p.x / 2 - 1, p.y / 2, 2, 1); }
    // bow wave
    if (c === HD.c) bowFine(c, S); else if ((S.vNow || 0) > 6) { const [bx, by] = shipAt(S, N.len / 2, 0); c.fillStyle = 'rgba(236,242,244,.55)'; for (const sd of [-1, 1]) { const [px, py] = shipAt(S, N.len / 2 - 8, sd * 9); fleck(c, px / 2, py / 2, 2, 1); } fleck(c, bx / 2, by / 2, 1, 1); }
    if (S.st !== 'sink') drawRotSh(c, SPR[N.spr], S.x / 2 + 2, S.y / 2 + 3, S.ang);
    if (c !== HD.c && (S.vNow || 0) > 3) { const k = clamp(S.vNow / 40, .3, 1); c.fillStyle = `rgba(236,242,244,${(.5 * k).toFixed(2)})`; for (let f = -.45; f <= .35; f += .1) for (const sd of [-1, 1]) { const [px, py] = shipAt(S, N.len * f, sd * BEAM[S.k]); if (hash2(Math.floor(G.t * 8), Math.round(f * 10) * sd, 95) < .8) fleck(c, px / 2, py / 2, 1, 1); } }
    if (S.st === 'sink') drawShipSinking(c, S, () => drawShipBody(c, S, N)); else drawShipBody(c, S, N);
  }
}
/* the ship herself, with everything that turns on her */
function drawShipBody(c, S, N) {
  drawRot(c, SPR[N.spr], S.x / 2, S.y / 2, S.ang);
  drawShipHurt(c, S);
  for (const t of S.tur.slice().sort((a, b) => (a.k === 'bb5' ? 0 : 1) - (b.k === 'bb5' ? 0 : 1))) drawMount(c, S, t);
  if (S.k === 'lst') {   // the ramp lies along the deck and runs out between the derrick arms onto the beach
    const [rx, ry] = shipAt(S, LST_RAMP.x + (S.rampT || 0) * LST_RAMP.run, 0); drawRotSh(c, SPR.lstRamp, rx / 2 + 1, ry / 2 + 1.5, S.ang); drawRot(c, SPR.lstRamp, rx / 2, ry / 2, S.ang); drawRot(c, SPR.lstBow, S.x / 2, S.y / 2, S.ang);
  }
  for (const [ax, ay, pic, w] of SHIP_AERIALS[S.k]) { const [u, v] = bent(S.k, ax, ay), [px, py] = shipAt(S, u * 2, v * 2), a = G.t * w + S.id; drawRotSh(c, SPR[pic], px / 2 + 1, py / 2 + 1.5, a); drawRot(c, SPR[pic], px / 2, py / 2, a); }
}
// one gun mount: a model for each barrel, so that they recoil one by one, and flash, the armoured housing over them
function drawMount(c, S, t) {
  const K = GUNK[t.k], [px, py] = shipAt(S, t.lx, t.ly), a = S.ang + t.rel, fire = [], fine = c === HD.c, q = Math.round(a / TAU * 64) / 64 * TAU, ca = Math.cos(q), sa = Math.sin(q);   // q: the bearing the pictures are drawn at
  if (!fine) { c.save(); c.translate(px / 2, py / 2); c.rotate(a); }
  for (let b = 0; b < K.n; b++) {
    const by = (b - (K.n - 1) / 2) * K.sp, rc = Math.max(t.recoil, t.bR ? t.bR[b] || 0 : 0) * K.L * .35, fl = Math.max(t.flash, t.bF ? t.bF[b] || 0 : 0), x0 = K.front - rc;
    if (fine) { drawRot(c, SPR[K.bar], px / 2 - ca * rc - sa * by, py / 2 - sa * rc + ca * by, q); if (fl > 0) { const x1 = x0 + K.L; fire.push([px / 2 + ca * x1 - sa * by, py / 2 + sa * x1 + ca * by, K.flash * (.45 + fl * .5), fl]); } continue; }
    c.fillStyle = '#3c4146'; c.fillRect(x0, by - K.w / 2, K.L, K.w); c.fillStyle = '#6e757c'; c.fillRect(x0, by - K.w / 2, K.L, Math.min(.6, K.w / 2)); c.fillStyle = '#16181a'; c.fillRect(x0 + K.L - .8, by - K.w / 2, .8, K.w);
    if (fl > 0) { const r = K.flash * (.6 + fl * .8), fx = x0 + K.L + r * .6; c.fillStyle = `rgba(255,170,60,${(fl * .7).toFixed(2)})`; c.beginPath(); c.arc(fx, by, r, 0, TAU); c.fill(); c.fillStyle = `rgba(255,248,210,${fl.toFixed(2)})`; c.beginPath(); c.arc(fx - r * .2, by, r * .55, 0, TAU); c.fill(); }
  }
  if (!fine) c.restore();
  drawRot(c, SPR[K.spr], px / 2, py / 2, a); for (const [x, y, r, k] of fire) gunFlashFine(c, x, y, a, r, k);
}
function drawNavyMinimap(x, y, k) { for (const S of G.ships || []) { const L = NAVY[S.k].len * k; ctx.save(); ctx.translate(x + S.x * k, y + S.y * k); ctx.rotate(S.ang); ctx.fillStyle = '#0c1014'; ctx.fillRect(-L / 2 - 1, -2, L + 2, 4); ctx.fillStyle = '#d0d8e0'; ctx.fillRect(-L / 2, -1, L, 2); ctx.restore(); } }
function shipCard(S) {
  const N = NAVY[S.k], doing = S.st === 'in' ? 'Steaming in to her station' : S.st === 'station' ? (S.k === 'lha' ? (S.variant === 'harrier' ? 'On station, flying Harrier sorties' : 'On station, landing Marines by helicopter') : S.busy > 0 ? 'Firing a mission' : 'On the gun line, waiting for an observer') : S.st === 'approach' ? 'Running in to the beach' : S.st === 'ramp' ? 'Beached, ramp down' : S.st === 'sink' ? 'Going down by the stern' : S.limp ? 'Damaged, pulling off the line' : 'Leaving';
  return { title: N.name, sub: N.sub, lines: [doing, `${shipState(S)}  ·  ${S.k === 'lst' ? 'two twin 3-inch guns' : 'Phalanx'}${SHIPW.sam[S.k] ? `, ${S.sams ?? SHIPW.samN} Sea Sparrows` : ''}`].concat(S.gun ? [`${plu(S.fired, 'round')} fired${S.cd > 0 && S.st === 'station' ? `  ·  ready in ${Math.ceil(S.cd)}s` : ''}`].concat(N.missions ? [`Fire missions left: ${N.missions - (S.missions || 0)} of ${N.missions}`] : []) : S.k === 'lst' ? [`${plu(S.jeepsLeft, 'jeep')} still aboard`] : []), desc: S.gun ? (N.missions ? `Only a forward observer can call her guns: recruit one from a Special Forces Drop Zone. She can fire ${N.missions} missions before the Fleet calls her away.` : 'Only a forward observer can call her guns: recruit one from a Special Forces Drop Zone.') : 'US Marines from the amphibious group offshore.' };
}

// ---- the moving sea: surf rolling up the beach and a slow swell, drawn each frame over the painted water ----
const SEA = { pts: null };
function drawSea(c) {
  if (!COAST) return;
  const t = G ? G.t : performance.now() / 1000, x0 = Math.max(0, Math.floor(camX() / 2) - 4), x1 = Math.min(PW, Math.ceil((camX() + vw()) / 2) + 4);
  if (c === HD.c) surfFine(c, t);
  else for (let g = x0; g < x1;) {   // eight pixels of shore share one wave: drawn as runs at the same height, not dot by dot
    const n = hash2(g >> 3, 0, 77), S = []; let e = g; for (; e < x1 && e >> 3 === g >> 3; e += 2) S.push(coastY(e * 2 + 1) / 2);
    for (const off of [0, .5]) {
      const ph = (t * .28 + n + off) % 1, a = Math.sin(ph * Math.PI) * .55; if (a < .05) continue; c.fillStyle = `rgba(236,244,246,${a.toFixed(2)})`;
      for (let i = 0; i < S.length;) { const y = Math.round(S[i] - (1 - ph) * 7); let j = i + 1; while (j < S.length && Math.round(S[j] - (1 - ph) * 7) === y) j++; c.fillRect(g + i * 2, y, (j - i) * 2, 1); i = j; }
    }
    g = e;
  }
  if (!SEA.pts || SEA.w !== WW) { SEA.w = WW; SEA.pts = []; const r = mulberry(55 + MAPSEED); for (let i = 0; i < WW / 5; i++) SEA.pts.push([r() * WW, r(), .5 + r()]); }
  c.fillStyle = 'rgba(220,236,244,.12)';
  for (const [x, f, sp] of SEA.pts) { const lx = (x + t * 6 * sp) % WW, cy = coastY(lx), y = f * (cy - 30); if (y < 4) continue; if (c === HD.c) foamFine(c, lx / 2, y / 2, 3, .22, '220,236,244'); else c.fillRect(Math.round(lx / 2), Math.round(y / 2), 3, 1); }
  // whitecaps when the weather is up: short white streaks that break and fade across the open water
  const rough = clamp(WXV.storm + WXV.rain * .6 + (WXV.snow || 0) * .4 + (G && (G.wx === 'overcast' || G.wx === 'blizzard') ? .3 : 0), 0, 1);
  if (rough > .05) for (let i = 0; i < SEA.pts.length; i++) { if (i % 3 && rough < .6) continue; const [x, f, sp] = SEA.pts[i], a = Math.sin(t * (1 + sp * .6) + i * 2.3); if (a < .55) continue;
    const lx = (x * 1.7 + t * 10 * sp) % WW, cy = coastY(lx), y = ((f * 7.3) % 1) * (cy - 40); if (y < 6) continue; if (c === HD.c) { foamFine(c, lx / 2, y / 2, 2 + (i % 3), (a - .55) * 1.8 * rough); continue; } c.fillStyle = `rgba(240,246,248,${((a - .55) * 1.6 * rough).toFixed(2)})`; c.fillRect(Math.round(lx / 2), Math.round(y / 2), 2 + (i % 3), 1); }
  if (TERRAIN.lighthouse && (MAP.night || (typeof todGrade === 'function' && todGrade().dark > .3))) { const [lx, ly] = TERRAIN.lighthouse, a = t * .8; c.fillStyle = 'rgba(255,236,170,.10)'; c.beginPath(); c.moveTo(lx / 2, ly / 2); c.arc(lx / 2, ly / 2, 90, a, a + .25); c.fill(); }
}
