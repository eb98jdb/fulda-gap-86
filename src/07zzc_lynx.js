// ============================================================================
// THE LYNX (James, 28 Dec 2026: "Lynx?", then "Add it, do three passes on the model"). British Army Lynx AH.1 of 3 Regiment
// Army Air Corps, Soest. Like the Gazelles it comes on its own, from mission 21, but it is one helicopter with a job on the ground:
//   it lands a two-man Milan team beside the road ahead of the tanks, pulls back behind the trees and fires TOW over their heads,
//   then goes back for them when their missiles are gone or the tanks are nearly on them.
// If a Shilka or a SAM drives it off, the team is on its own: it fights on, and the Lynx comes back for whoever is left.
// The model is airLynx (02z_air.js); rotors and doors are in 08h_moving.js.
// ============================================================================
const LYNX = {
  call: 'KINGFISHER 1', col: '#c8e0a8', team: 'BUGLE 2', first: 35, cd: [130, 160],
  spd: 250, tow: 8, dmg: 430, range: 480, gap: [2.6, 3.4], dur: 50, land: 1.5,
  ahead: [340, 660], off: [106, 178],                // how far in front of the leading tank it lands the team, and how far from the road
  milan: { n: 4, dmg: 330, range: 260, cd: 5 }, hp: 150,
  close: 95, weak: .55,                               // the nearest an enemy may come, and the share of its strength the team may be down to, before the Lynx goes back in
  shot: 150, hurt: .35,                              // enemies this close shoot at the team, with this share of their usual fire
  again: 20,                                         // seconds before it tries again after being driven off
};
HINT_TXT.lynx = ['British Lynx', 'When tanks are on the road, a British Lynx lands two men with a Milan missile launcher ahead of them, then fires TOW missiles from behind the trees and goes back to pick the men up. You do not call it. Shilkas and SAMs drive it away, and then the team must hold out alone.'];
Object.assign(AIR_ID, { lynx: ['Lynx AH.1', '3 Regiment Army Air Corps, Soest, with TOW missiles'] });
Object.assign(STRIKE_N, { lynx: 'Lynx and Milan team (UK)' });
LOW_AIR.lynx = 1; SAM_FLARE.lynx = .3; HELI_K.lynx = 1; AIR_HELI.lynx = 1; CM.lynx = null;

const lynxMen = T => T.men.filter(m => m.alive);
const lynxOut = T => T.st !== 'aboard' && T.st !== 'done';
const lynxFoes = T => G.enemies.filter(e => e.alive && !e.air && !e.para && !e.halo && dist(e.x, e.y, T.x, T.y) < LYNX.milan.range);
/* a place to land: beside the road, well ahead of the leading tank, dry, clear, and out of reach of Shilkas and SAMs */
function lynxSpot() {
  let best = null;
  for (const P of PATHS) {
    const L = G.enemies.filter(e => e.alive && !e.air && !e.para && e.vis !== false && e.arm >= 3 && e.P === P && !offRoad(e) && e.x > 0 && e.x < WW); if (L.length < 2) continue;
    const lead = Math.max(...L.map(e => e.d));
    for (let a = LYNX.ahead[0]; a <= LYNX.ahead[1]; a += 40) {
      const d = lead + a; if (d > P.len - 120) break; const q = pathAt(P, d, {});
      for (const s of [-1, 1]) for (let o = LYNX.off[0]; o <= LYNX.off[1]; o += 24) {
        const x = q.x + q.nx * s * o, y = q.y + q.ny * s * o; if (x < 60 || y < 60 || x > WW - 60 || y > WH - 60 || wetD(x, y) < 26 || blockedAt(x, y) || TF.near(x, y, 16).length) continue;
        if (SLOTS.some(t => dist(t[0], t[1], x, y) < 60) || zsuCover(x, y, 20) > 0 || G.enemies.some(e => e.alive && !e.air && dist(e.x, e.y, x, y) < 210)) continue;
        let see = 0, near = 1e9; for (const R of PATHS) for (let k = 0; k < R.len; k += 40) { const r = pathAt(R, k, {}), dd = dist(r.x, r.y, x, y); near = Math.min(near, dd); if (R === P && k < d && dd < LYNX.milan.range && !BLD.blocks(x, y, r.x, r.y)) see++; }
        if (near < 66) continue; const v = see + TF.near(x, y, 46).length * .4 - a / 150 + L.length; if (!best || v > best.v) best = { v, x, y, P, d, s };
      }
    }
  }
  return best;
}
/* where the wheels, or rather the skids, go: open ground a short run from the firing post, on the side away from the tanks if it can be */
function lynxPad(x, y, face) {
  let best = [x - Math.cos(face) * 40, y - Math.sin(face) * 40], bv = -1e9;
  for (const r of [40, 52, 66]) for (let i = 0; i < 12; i++) {
    const a = face + Math.PI + i / 12 * TAU, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r; if (X < 40 || Y < 40 || X > WW - 40 || Y > WH - 40 || wetD(X, Y) < 18 || blockedAt(X, Y, 14) || [.2, .35, .5, .65, .8].some(t => wetD(x + (X - x) * t, y + (Y - y) * t) < 8)) continue;   /* no stream between the two: they would stand on the bank for ever (endless mode, 30 Dec) */
    const v = Math.cos(a - face - Math.PI) * 1.5 - TF.near(X, Y, 34).length * 2 - (blockedAt(X, Y, 26) ? 3 : 0) - r / 40; if (v > bv) { bv = v; best = [X, Y]; }
  } return best;
}
/* where it waits while the team fights: further down the same road, off to the side, still within TOW reach of where the tanks will be */
function lynxHover(S) {
  let best = null; for (const back of [90, 130, 170, 210]) for (const o of [60, 100, 140]) {
    const q = pathAt(S.P, Math.min(S.P.len, S.d + back), {}), x = clamp(q.x + q.nx * S.s * o, 40, WW - 40), y = clamp(q.y + q.ny * S.s * o, 40, WH - 40), d = dist(x, y, S.x, S.y); if (d > LYNX.range - LYNX.milan.range + 40) continue;
    const v = TF.near(x, y, 60).length * .5 - Math.abs(d - 130) / 40 - zsuCover(x, y, 20) * 6; if (!best || v > best.v) best = { v, x, y };
  }
  return best || { x: clamp(S.x - 110, 40, WW - 40), y: S.y };
}
function lynxLaunch(S) {
  const T = { k: 'lynx', st: 'aboard', x: S.x, y: S.y, ang: 0, n: LYNX.milan.n, cd: 2, kills: 0, noBonus: true, men: [] }, H = lynxHover(S), sy = clamp(H.y + rand(-140, 140), 40, WH - 40);
  const q = pathAt(S.P, Math.max(0, S.d - 160), {}); T.face = Math.atan2(q.y - S.y, q.x - S.x); [T.lx, T.ly] = lynxPad(S.x, S.y, T.face);
  for (let i = 0; i < 2; i++) T.men.push({ x: S.x, y: S.y, ang: 0, walk: 0, hp: LYNX.hp, max: LYNX.hp, alive: true, gb: true, i });
  G.lynxTeam = T;
  G.air.push({ k: 'lynx', id: 'lynx', isAlly: true, st: 'in', team: T, x: -90, y: sy, z: 26, ang: Math.atan2(S.y - sy, S.x + 90), lx: T.lx, ly: T.ly, hx: H.x, hy: H.y, rot: rand(0, TAU), sway: rand(0, 6), tow: LYNX.tow, mcd: 1.5, dur: LYNX.dur, hp: 1 });
  HINTS.add('lynx', 2); G.stats && (G.stats.lynx = (G.stats.lynx || 0) + 1);
  RADIO.say(LYNX.call, pick(['Kingfisher One, Lynx inbound with a Milan team. We will put them down ahead of the tanks.', 'Morning, Blackhorse. British Lynx, very low. We have two chaps with a Milan for you.', 'Kingfisher One, Army Air Corps. Dropping a Milan team, then we will cover them with TOW.']), { col: LYNX.col, pri: 2 });
}
/* each frame, from updAir's own round: send one when tanks are about, run the team, and send it back for men left behind */
function updLynxTeam(dt) {
  if (!G || G.tut) return; const T = G.lynxTeam;
  if (T) { updMilanPair(T, dt); if (T.st === 'done') G.lynxTeam = null; return; }
  if (!feat('lynx') || (G.lynxScan = (G.lynxScan || 0) - dt) > 0) return; G.lynxScan = .7;
  if (!alliesActive() || G.wave < 2 || !wx().para || G.t < (G.lynxT ?? LYNX.first) || G.air.some(a => a.k === 'lynx')) return;
  const S = lynxSpot(); if (!S) return; G.lynxT = G.t + rand(LYNX.cd[0], LYNX.cd[1]); lynxLaunch(S);
}
function updMilanPair(T, dt) {
  const live = lynxMen(T), H = G.air.find(a => a.k === 'lynx' && a.team === T);
  if (!live.length) { T.st = 'done'; RADIO.say('cmd', 'We have lost the British Milan team.', { pri: 1 }); return; }
  if (T.st === 'aboard') { if (!H) T.st = 'done'; return; }
  /* running between the helicopter and the firing post */
  if (T.st === 'run' || T.st === 'board') {
    const home = T.st === 'board' && H && H.st === 'wait'; let there = true;
    for (const m of live) {
      const s = m.i ? 1 : -1, [tx, ty] = home ? [H.x - Math.sin(H.ang) * 8 * s, H.y + Math.cos(H.ang) * 8 * s] : [T.x - Math.cos(T.face) * 3 - Math.sin(T.face) * 5 * s, T.y - Math.sin(T.face) * 3 + Math.cos(T.face) * 5 * s], d = dist(m.x, m.y, tx, ty);
      if (d > 3) { there = false; const v = Math.min(d, 52 * dt); m.ang = Math.atan2(ty - m.y, tx - m.x); m.x += Math.cos(m.ang) * v; m.y += Math.sin(m.ang) * v; m.walk += v; } else if (home) m.in = true;
    }
    if (T.st === 'run' && !there && (T.runT = (T.runT || 0) + dt) > 6) { T.x = live[0].x; T.y = live[0].y; there = true; }   /* cannot get there: they set up where they are */
    if (there && T.st === 'run') { T.st = 'set'; T.cd = 1.2; T.ang = T.face; RADIO.say(LYNX.team, pick(['Milan team set. We can see the road.', 'Bugle Two in position. Bring them on.']), { col: LYNX.col, pri: 1 }); }
    if (!home && T.st === 'board') T.st = 'set';   /* it had to leave without them: back to the launcher */
    if (T.st === 'board' && live.every(m => m.in)) { T.st = 'done'; H.got = live.length; }
    return milanUnderFire(T, live, dt);
  }
  T.cd -= dt; const F = lynxFoes(T).filter(e => e.arm >= 1 && e.vis !== false && !BLD.blocks(T.x, T.y, e.x, e.y)), mine = G.proj.some(p => p.milan === T);
  const free = F.filter(e => !G.proj.some(p => p.k === 'missile' && p.tg === e)), tg = (free.length ? free : F).reduce((b, e) => !b || e.arm > b.arm || e.arm === b.arm && dist(e.x, e.y, T.x, T.y) < dist(b.x, b.y, T.x, T.y) ? e : b, null);
  if (tg && T.n > 0 && !mine) {
    const a = Math.atan2(tg.y - T.y, tg.x - T.x); T.ang = turnTo(T.ang, a, 2.2 * dt);
    if (T.cd <= 0 && Math.abs(angDiff(T.ang, a)) < .12) {
      T.cd = LYNX.milan.cd * (live.length > 1 ? 1 : 1.7); T.n--; T.shotAt = G.t; const mx = T.x + Math.cos(a) * 9, my = T.y + Math.sin(a) * 9 - 3;   /* one man alone has to load as well */
      G.proj.push({ k: 'missile', x: mx, y: my, ox: mx, oy: my, ang: a, spd: 120, acc: 500, max: 330, turn: 5, tg, dmg: LYNX.milan.dmg, type: 'AT', life: 4, wire: true, owner: { strike: T }, milan: T });
      FX.muzzle(mx, my, a, .8); for (let i = 0; i < 4; i++) FX.blob(T.x - Math.cos(a) * 12, T.y - Math.sin(a) * 12, RAMP.smokeL, 1, rand(4, 7), rand(.8, 1.5), { vx: -Math.cos(a) * rand(15, 40), vy: -Math.sin(a) * rand(15, 40), a: .7 }); AU.missile(T.x, 'tow');
    }
  }
  /* left behind: it comes back for them once the coast is a little clearer */
  if (!H && G.t > (T.backAt ??= G.t + LYNX.again) && wx().para) {
    T.backAt = undefined; if (zsuCover(T.x, T.y, 20) > 0) { T.backAt = G.t + 6; return milanUnderFire(T, live, dt); }
    const sy = clamp(T.y + rand(-140, 140), 40, WH - 40); G.air.push({ k: 'lynx', id: 'lynx', isAlly: true, st: 'fetch', team: T, x: -90, y: sy, z: 26, ang: 0, lx: T.lx, ly: T.ly, hx: T.lx, hy: T.ly, rot: 0, sway: 0, tow: 0, mcd: 9, dur: 0, hp: 1 });
    RADIO.say(LYNX.call, 'Kingfisher is coming back for you. Hold on, chaps.', { col: LYNX.col, pri: 1 });
  }
  milanUnderFire(T, live, dt);
}
/* whoever gets close shoots at them; they are lying down, and spread the fire between them */
function milanUnderFire(T, live, dt) {
  const X = live[0], near = G.enemies.filter(e => e.alive && !outOfReach(e) && !e.para && dist(e.x, e.y, X.x, X.y) < LYNX.shot && !BLD.blocks(e.x, e.y, X.x, X.y)); if (!near.length) return;
  T.hitT = G.t; const dps = near.reduce((s, e) => s + Math.min(20, e.def.dps || 10), 0) * LYNX.hurt; for (const m of live) if (!m.in) { m.hp -= dps * dt / live.length; if (m.hp <= 0) milanDown(T, m); }
  if ((T.trT = (T.trT || 0) - dt) <= 0) { T.trT = rand(.12, .3); const e = pick(near), [x, y] = gunTip(e); FX.tracer(x, y, X.x + rand(-9, 9), X.y + rand(-7, 7), trS()); FX.puffDust(X.x + rand(-9, 9), X.y + rand(-7, 7), 1, .5); }
}
function milanDown(T, m) { if (!m.alive) return; m.alive = false; m.hp = 0; FX.puffDust(m.x, m.y, 6, .8); if (lynxMen(T).length) RADIO.say(LYNX.team, 'Man down! I am still on the launcher.', { col: LYNX.col, pri: 1 }); }
/* a blast near the team hurts it like anyone else (hurtFriendly) */
function lynxBlast(x, y, r, dmg) { const T = G.lynxTeam; if (!T || !lynxOut(T)) return; for (const m of T.men) { if (!m.alive || m.in) continue; const d = dist(m.x, m.y, x, y); if (d < r) { m.hp -= dmg * .6 * (1 - .5 * d / r); if (m.hp <= 0) milanDown(T, m); } } }

// ------------------------------ the helicopter ------------------------------
function updLynx(a, dt) {
  a.rot += dt * 32; a.sway += dt; a.age = (a.age || 0) + dt; const T = a.team, live = lynxMen(T), out = lynxOut(T) && live.length;
  const fly = (x, y, sp = LYNX.spd) => { const d = dist(a.x, a.y, x, y), R = heliRoute(a, x, y), v = Math.min(sp, 45 + d * 1.5); a.ang = turnTo(a.ang, Math.atan2(R[1] - a.y, R[0] - a.x), 3 * dt); a.x += Math.cos(a.ang) * v * dt; a.y += Math.sin(a.ang) * v * dt; return dist(a.x, a.y, x, y); };
  const rise = (z, k = 30) => { a.z += clamp(z - a.z, -k * dt, k * dt); }, dust = () => { if (a.z < 18 && fxRand() < dt * 18) FX.puffDust(a.x + (fxRand() - .5) * 40, a.y + 10 + (fxRand() - .5) * 22, 1, .9); };
  lynxFire(a, dt);
  if (a.hp <= 0 && a.st !== 'out' && a.st !== 'land' && a.st !== 'wait') {   /* driven off, unless it is already on the ground */
    if (T.st === 'aboard') T.st = 'done'; else if (out) { T.backAt = G.t + LYNX.again; RADIO.say(LYNX.team, 'The Lynx has gone! We are staying put and fighting on.', { col: LYNX.col, pri: 1 }); }
    a.st = 'out'; RADIO.say(LYNX.call, 'Kingfisher is hit, breaking off! Somebody deal with that air defence!', { col: LYNX.col, pri: 2 });
  }
  switch (a.st) {
    case 'in': {   /* with the team aboard; if tanks have reached the place already, take them home */
      if (G.enemies.some(e => e.alive && !e.air && dist(e.x, e.y, a.lx, a.ly) < LYNX.close) || a.age > 40) { T.st = 'done'; a.st = 'out'; RADIO.say(LYNX.call, 'Landing site is too hot. Kingfisher is taking them home.', { col: LYNX.col, pri: 1 }); break; }
      rise(24); if (fly(a.lx, a.ly) < 8) { a.st = 'land'; a.t = LYNX.land; } break;
    }
    case 'land': rise(5, 24); dust(); if (a.z < 8 && (a.t -= dt) <= 0) { a.st = 'cover'; T.st = 'run'; for (const m of live) { const s = m.i ? 1 : -1; m.x = a.x - Math.sin(a.ang) * 9 * s; m.y = a.y + Math.cos(a.ang) * 9 * s; } RADIO.say(LYNX.call, 'Team is out. Kingfisher is pulling back to cover them.', { col: LYNX.col, pri: 1 }); } break;
    case 'cover': {
      const d = dist(a.x, a.y, a.hx, a.hy); a.dur -= dt;
      if (a.near ? d > 20 : d > 9) { a.near = false; fly(a.hx, a.hy); rise(18); } else { a.near = true; a.x += (a.hx + Math.sin(a.sway * 1.4) * 2.5 - a.x) * Math.min(1, dt * 3); a.y += (a.hy + Math.cos(a.sway * 1.1) * 2 - a.y) * Math.min(1, dt * 3); rise(a.wire ? 32 : 16, 24); }
      if ((a.lkT = (a.lkT ?? 1) - dt) <= 0) { a.lkT = 2; if ((a.moved || 0) < 3 && safeHover(a, 300)) { a.near = false; RADIO.say(LYNX.call, 'Air defence over there. Kingfisher is moving round.', { col: LYNX.col, key: 'lynxShift', gap: 12, pri: 1 }); } }
      if (!out) { if (a.tow <= 0 || a.dur <= 0 || !alliesActive()) lynxHome(a, 0); break; }
      const F = lynxFoes(T), hot = F.some(e => dist(e.x, e.y, T.x, T.y) < LYNX.close) || live.reduce((s, m) => s + m.hp, 0) < LYNX.hp * 2 * LYNX.weak, idle = !F.length && !alliesActive();
      if (T.st === 'set' && (hot || idle || T.n <= 0 && !G.proj.some(p => p.milan === T) || a.dur <= 0)) { a.st = 'fetch'; RADIO.say(LYNX.call, hot ? 'It is getting too warm down there! Kingfisher is coming in now!' : 'Good shooting, Bugle. Kingfisher is coming in for you.', { col: LYNX.col, pri: 1 }); }
      break;
    }
    case 'fetch': if (!out) { lynxHome(a, 0); break; } if (fly(T.lx, T.ly) < 9) { a.st = 'wait'; a.t = 7; T.st = 'board'; } rise(dist(a.x, a.y, T.x, T.y) < 90 ? 10 : 20); break;
    case 'wait': rise(5, 26); dust(); a.t -= dt; if (T.st === 'done' || !live.length || a.t <= 0) lynxHome(a, a.got || 0); break;
    default: rise(30, 18); { const an = awayAng(a); a.ang = turnTo(a.ang, an, 2.4 * dt); const v = Math.min(LYNX.spd, a.ov = (a.ov || 60) + 110 * dt); a.x += Math.cos(a.ang) * v * dt; a.y += Math.sin(a.ang) * v * dt; } return a.x > -120;
  }
  return true;
}
function lynxHome(a, got) {
  a.st = 'out'; const k = a.team.kills, t = got === 2 ? 'Both men aboard.' : got === 1 ? 'One man aboard, and he needs a medic.' : ''; if (got) G.lynxSaved = (G.lynxSaved || 0) + got;
  RADIO.say(LYNX.call, (t ? t + ' ' : '') + (k ? pick(['Kingfisher is going home. That was rather good.', 'Kingfisher is off. Tanks burning on the road behind us.']) : 'Kingfisher is off. Good luck, Blackhorse.'), { col: LYNX.col, pri: 1 });
}
/* TOW, one at a time: the gunner keeps the sight on until it hits. It fires while it covers the team, and Shilkas shoot back wherever it is */
function lynxFire(a, dt) {
  const zsu = a.st !== 'out' && G.enemies.find(e => e.alive && e.type === 'shilka' && !e.empty && dist(e.x, e.y, a.x, a.y) < 220);
  if (zsu) { a.hp -= dt * .28; if (Math.random() < dt * 8) { zsu.gb = (zsu.gb || 0) + 1; const [zx, zy] = gunTip(zsu, zsu.gb); FX.tracer(zx, zy, a.x + rand(-8, 8), airDrawY(a) + rand(-6, 6), trS()); } }
  a.wire = G.proj.some(p => p.towBy === a && p.life > 0); if (a.st !== 'cover' || !a.near) return;
  a.mcd -= dt; const C = a.tow > 0 ? inRange(a.x, a.y, LYNX.range, e => !e.air && e.arm >= 2 && e.vis !== false) : [], free = C.filter(e => !G.proj.some(p => p.k === 'missile' && p.tg === e));
  const T = a.team, sc = e => zsuCover(e.x, e.y) * 500 + dist(e.x, e.y, T.x, T.y) - (e.arm >= 3 ? 120 : 0), tg = (free.length ? free : C).reduce((b, e) => !b || sc(e) < sc(b) ? e : b, null); if (!tg) return;   /* whatever threatens the team most */
  const w = Math.atan2(tg.y - a.y, tg.x - a.x); a.ang = turnTo(a.ang, w, 2.4 * dt); if (a.wire || a.mcd > 0 || a.z < 24 && (a.wire = true) || Math.abs(angDiff(a.ang, w)) > .2) return;   /* up over the trees first, then fire */
  a.mcd = rand(LYNX.gap[0], LYNX.gap[1]); a.tow--; const s = a.tow % 2 ? -1 : 1, ox = a.x + Math.cos(a.ang) * 6 - Math.sin(a.ang) * s * 11, oy = airDrawY(a) + Math.sin(a.ang) * 6 + Math.cos(a.ang) * s * 11;
  G.proj.push({ k: 'missile', x: ox, y: oy, ox, oy, wire: true, ang: a.ang, spd: 120, acc: 320, max: 290, turn: 4, tg, dmg: LYNX.dmg, type: 'AT', life: 5, owner: { strike: T }, hot: true, towBy: a });
  FX.blob(ox - Math.cos(a.ang) * 14, oy - Math.sin(a.ang) * 14, RAMP.smokeL, 3, 6, 1.2, { a: .85 }); FX.light(ox, oy, 40, .12, 'hot', .8); AU.missile(a.x, 'tow');
  if (!T.said) { T.said = true; RADIO.say(LYNX.call, pick(['TOW away. Steady.', 'Missile away, guiding.']), { col: LYNX.col, pri: 1 }); }
}
/* what the inspection card says */
function lynxCard(a) {
  const T = a.team, n = lynxMen(T).length, on = { in: 'Bringing a Milan team in low', land: 'Landing the Milan team', cover: a.wire ? 'Up over the trees, guiding a TOW missile' : 'Covering the team from behind the trees', fetch: 'Going back for the team', wait: 'Picking the team up', out: 'Heading home' }[a.st];
  return { title: AIR_ID.lynx[0], sub: AIR_ID.lynx[1], lines: [on, `TOW ${a.tow} left · ${plu(T.kills, 'kill')}`].concat(lynxOut(T) ? [`Team on the ground: ${plu(n, 'man', 'men')}, Milan ${T.n} left`] : []), desc: 'Works on its own. Shilkas and SAMs drive it away.' };
}

// ------------------------------ the team, drawn ------------------------------
function lynxItems(items, c) {
  const T = G.lynxTeam; if (!T || !lynxOut(T)) return; const live = lynxMen(T).filter(m => !m.in);
  if (T.st !== 'set') { for (const m of live) items.push({ y: m.y, sol: m }); return; }
  items.push({ y: T.y, f: () => {
    const x = T.x / 2, y = T.y / 2, s = G.t - (T.shotAt ?? -99), f = s < .25 ? 1 : s < 1.6 ? 2 : s < 3.2 && T.n > 0 ? 3 : 0, S = live.length > 1 ? SPR.veh.milanGB : SPR.veh.milanGB1;
    drawRotSh(c, S.tur, x + 1, y + 1, T.ang, f); drawRot(c, S.tur, x, y, T.ang, f); for (const m of live) if (m.hp < m.max) hpBar(c, x + (m.i ? 5 : -5), y - 9, 6, m.hp / m.max);
  } });
}
/* the tubes it has fired from: open and black at the front, where a loaded one has its pale cover on. Left and right in turn */
function drawTowTubes(c, a, x, y) {
  const n = LYNX.tow - a.tow, ca = Math.cos(a.ang), sa = Math.sin(a.ang);
  for (const s of [-1, 1]) for (let i = 0; i < Math.min(2, (n + (s > 0 ? 0 : 1)) >> 1); i++) { const at = o => { const [u, v] = bent('lynx', o, s * LYNX_TUBE[i ? 0 : 1]); return [x + ca * u - sa * v, y + sa * u + ca * v]; }; for (const o of c === HD.c ? [4.6, 5, 5.3] : [5]) { c.fillStyle = '#12130f'; hdMouth(c, ...at(o)); } }
}
const hdMouth = (c, x, y) => c === HD.c ? hdDisc(c, x, y, .4) : fleck(c, x - .5, y - .5, 1, 1);
