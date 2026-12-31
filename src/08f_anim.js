// ---------------------------------------------------------------------------
// ANIMATION (23 Dec 2026, nights 9 to 12). Everything here is worked out while drawing, from what can be seen: how far a
// man or vehicle moved since the last picture, a muzzle flash next to him, a unit that was there and is now dead. The
// battle never reads any of it, and nothing here uses the dice, so battles run exactly as they did.
// ---------------------------------------------------------------------------
const ANIM = { frame: 0, g: null, t: -1, dt: 0, U: new Map(), shots: [], down: [], crew: [], silk: [], chutes: new Map(), bld: new WeakMap(), bits: [], W: new WeakMap() };
function animReset() { ANIM.g = G; ANIM.t = -1; ANIM.U.clear(); ANIM.chutes.clear(); ANIM.shots.length = ANIM.down.length = ANIM.crew.length = ANIM.silk.length = ANIM.bits.length = 0; ANIM.W = new WeakMap(); ANIM.bld = new WeakMap(); }
/* called by FX.muzzle: somebody fired at x, y along ang */
function animShot(x, y, ang) { const S = ANIM.shots; S.push(x, y, ang); if (S.length > 180) S.splice(0, 3); }
/* what is known of one unit: v speed, d distance covered, shot time of its last shot and n shots since it changed magazines, stop and go when it last stopped or
   set off, moved how long it has been moving */
function animUnit(u, x, y, set, r = 4) {
  let M = ANIM.U.get(u); if (!M) ANIM.U.set(u, M = { x, y, at: G.t, born: G.t, v: 0, d: hash2(ANIM.U.size, 3, 7) * 9, shot: -99, sa: 0, n: 0, stop: -99, go: -99, id: ANIM.U.size * 7 + Math.floor(x + y), r });
  M.set = set; M.seen = G.t; if (M.at === G.t) return M;
  const dt = G.t - M.at, d = Math.hypot(x - M.x, y - M.y); M.at = G.t; M.x = x; M.y = y; if (dt <= 0 || dt > .6 || d > 40) { M.v = 0; return M; }
  const raw = d / dt, was = M.v > 9; M.v += (raw - M.v) * Math.min(1, dt * 11); M.d += d; const now = M.v > 9; if (was && !now) M.stop = G.t; else if (now && !was) M.go = G.t; return M;
}
const animGone = u => u.alive === false && !(u.hp > 0);
/* once per picture: match flashes to whoever fired, and see who has gone */
function animSee() {
  if (ANIM.g !== G) animReset(); ANIM.frame++; if (ANIM.t === G.t) return; ANIM.dt = clamp(G.t - ANIM.t, 0, .25); ANIM.t = G.t; const S = ANIM.shots;
  for (let i = 0; i < S.length; i += 3) { let b = null, bd = 1e9; for (const [u, M] of ANIM.U) { const dx = S[i] - M.x, dy = S[i + 1] - M.y, d = dx * dx + dy * dy, R = M.r * 3.4 + 8; if (d > R * R || d > bd) continue; if (Math.abs(angD(M.r > 6 && u.tang !== undefined ? u.tang : u.ang || 0, S[i + 2])) > .7) continue; bd = d; b = M; } if (b) { b.shot = G.t; b.sa = S[i + 2]; b.n++; } }
  S.length = 0;
  for (const [u, M] of ANIM.U) {
    if (animGone(u)) { ANIM.U.delete(u); if (G.t - M.seen < 1) animDied(u, M); }
    else if (G.t - M.seen > 2) ANIM.U.delete(u);
  }
  for (const [u, C] of ANIM.chutes) if (G.t - C.t > .01) { ANIM.chutes.delete(u); if (G.t - C.t < .5 && u.alive !== false && !(u.z > 1)) ANIM.silk.push({ x: u.x, y: u.y, t: G.t, life: 7, sov: C.sov }); }
  for (const w of G.wrecks) if (!ANIM.W.has(w)) animWreck(w);
  for (const k of ['down', 'crew', 'silk', 'bits']) if (ANIM[k].length) ANIM[k] = ANIM[k].filter(o => G.t - o.t < o.life);
}
function animDied(u, M) {
  if (M.set && M.set.down) { if (ANIM.down.length > 40) ANIM.down.shift(); const h = hash2(M.id, 1, 9); ANIM.down.push({ x: M.x, y: M.y, ang: (u.ang || 0) + (h - .5) * 1.4, set: M.set, t: G.t, life: 9 + h * 4, k: h > .5 ? 2 : 3, v: M.v > 9 ? 5 : 2 }); }
  else if (M.set && M.set.hull && M.r > 6) { ANIM.lost = ANIM.lost || []; ANIM.lost = ANIM.lost.filter(o => G.t - o.t < .5); ANIM.lost.push({ t: G.t, x: M.x, y: M.y, S: M.set, ang: u.ang || 0, tang: u.tang, id: M.id, over: (u.lastDmg || 0) > (u.max || 1) * 1.2 }); }
}
// ------------------------------ men ------------------------------
/* which pose: walking or running by the ground he covers, down on a knee when he halts to fire, a fresh magazine after a few bursts */
function manFrame(M, o = {}) {
  const t = G.t, s = t - M.shot;
  if (M.v > 9 && s > .16) { const run = M.v > 44, f = Math.floor(M.d / (run ? 30 : 21) * 6) % 6; return t - M.go < .12 && t - M.born > .3 ? POSE.crouch : (run ? POSE.run : POSE.walk) + f; }
  const kneel = o.kneel ?? hash2(M.id, 5, 3) < .7; if (s < .1) return kneel ? POSE.kfire : POSE.fire; if (o.low) return POSE.crouch; if (t - M.stop < .14) return POSE.crouch;
  if (M.n >= 5 && s > .28) { if (s < .72) return POSE.load; if (s < 1.05) return POSE.load2; M.n = 0; }
  if (o.work) return (Math.floor(t * 3 + M.id) & 1) ? POSE.load : POSE.load2;
  if (s < 3) return kneel ? POSE.kneel : POSE.aim; return hash2(M.id, Math.floor(t / 5 + M.id * .37), 8) < .35 ? POSE.kneel : POSE.walk;
}
/* a soldier and his shadow, at x, y in the world. o: low (keeping his head down), work, kneel */
function drawMan(c, set, u, x, y, ang, o) { const M = animUnit(u, x, y, set); drawRot(c, set, x / 2, y / 2, ang, manFrame(M, o)); }
function drawManSh(c, set, u, x, y, ang, o) { const M = animUnit(u, x, y, set); drawRotSh(c, set, x / 2 + 1, y / 2 + 1, ang, manFrame(M, o)); }
/* a man of the battle: soldiers of a position or squad, engineers, special forces */
const manLow = so => !!(so.tower && so.tower.supT > 0) || so.dodgeT > 0;
/* those who have been hit: he staggers, goes down, and lies there a while */
function drawFallen(c) {
  for (const f of ANIM.down) { const t = G.t - f.t, k = t < .13 ? 0 : t < .3 ? 1 : f.k, q = Math.min(1, t / .3) * f.v, a = clamp((f.life - t) / 2, 0, 1), x = (f.x - Math.cos(f.ang) * q * .5) / 2, y = (f.y - Math.sin(f.ang) * q * .5) / 2; c.globalAlpha = a; if (k < 2) drawRotSh(c, f.set.down, x + .75, y + .75, f.ang, k); drawRot(c, f.set.down, x, y, f.ang, k); } c.globalAlpha = 1;
}
/* a parachute that has come down: it spills its air downwind, then lies on the grass */
function animChute(u, sov) { const C = ANIM.chutes.get(u); if (C) C.t = G.t; else ANIM.chutes.set(u, { t: G.t, sov }); }
/* silk on the ground, four pixels to one: a loose, rumpled shape in lit folds with its gores just showing, the lines trailing back to the man */
function silkPic(sov, k, D) {
  const key = (sov ? 4 : 0) + k + '|' + D, P = ANIM.silkPics || (ANIM.silkPics = new Map()); if (P.has(key)) return P.get(key); const W = 26 * D, H = 15 * D, pm = new PM(W, H), a = sov ? hexc('#d0ccb8') : hexc('#62743c'), b = sov ? hexc('#a8a490') : hexc('#4a5a30'), q = 4 / D;
  const at = (x, y) => { const X = (x * q - 60) / 36, Y = (y * q - 30) / 21, r = Math.hypot(X, Y), n = Math.atan2(Y, X), e = .82 + .2 * Math.sin(n * 3 + k * .7 + 1) + .1 * Math.sin(n * 7 + k * 1.9); return r > e ? -1 : .5 + .32 * Math.sin(X * 5 + Math.sin(Y * 4 + k * 1.3) * 1.7) + .22 * vnoise(x * q * .16 + k * 3, y * q * .2, 61) - .4 * (r / e) ** 5; };
  for (let i = 0; i < 7; i++) for (let t = 0; t <= 60; t++) { const f = t / 60; pm.set(Math.round((4 + f * 26) / q), Math.round((34 + (i - 3) * f * 4.6 + Math.sin(f * 5 + i) * 1.6) / q), rgba(196, 190, 164, 120)); }
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const h = at(x, y); if (h < 0) continue; const l = (h - at(x + 1 / q, y + 1 / q)) * 2.2, g = Math.abs(((Math.atan2(y * q - 30, (x * q - 60) * .6) / TAU * 14) % 1 + 1) % 1 - .5) < .07; let c = cmix(b, a, clamp(h * 1.2, 0, 1)); if (g) c = cdark(c, .16); pm.set(x, y, l > 0 ? clight(c, Math.min(.3, l)) : cdark(c, Math.min(.42, -l))); }
  pm.outline(OUTLINE_C); const cv = pm.canvas(); cv.fine = true; P.set(key, cv); return cv;
}
function drawSilk(c) {
  const D = c === HD.c ? HD.d : 1;
  for (const s of ANIM.silk) {
    const t = G.t - s.t; c.globalAlpha = clamp((s.life - t) / 1.5, 0, 1);
    if (t < .55) { const q = t / .55, w = 16 * (1 + q * .15), h = 24 * (1 - q * .62), x = s.x / 2 + q * 9 - w / 2, y = s.y / 2 - 15 * (1 - q) - q * 5, r = v => Math.round(v * D) / D; c.fillStyle = 'rgba(0,0,0,.26)'; fleck(c, x + 2, y + h - 2, w - 3, 2); c.drawImage(s.sov ? SPR.canopyS : SPR.canopy, r(x), r(y), r(w), r(h)); }
    else { const k = t < 2.2 ? Math.floor(t * 7) & 3 : 0, x = Math.round((s.x / 2 - 1) * D) / D, y = Math.round((s.y / 2 - 8) * D) / D; c.drawImage(silkPic(s.sov, k, D), x, y, 26, 15); }
  } c.globalAlpha = 1;
}
// ------------------------------ vehicles ------------------------------
/* how far the hull has rocked, art pixels along [x, y]: back from its own shot, forward as it brakes */
function hullRock(M, heavy) {
  const s = G.t - M.shot, b = G.t - M.stop, g = G.t - M.go; let x = 0, y = 0;
  if (heavy && s < .7) { const a = -heavy * Math.exp(-5 * s) * Math.sin(Math.min(s, .7) * 15); x += Math.cos(M.sa) * a; y += Math.sin(M.sa) * a; }
  const h = M.h || 0; if (b < .8) { const a = .7 * Math.exp(-4.5 * b) * Math.sin(b * 12); x += Math.cos(h) * a; y += Math.sin(h) * a; } if (g < .6) { const a = -.6 * Math.exp(-5 * g) * Math.sin(g * 11); x += Math.cos(h) * a; y += Math.sin(h) * a; } return [x, y];
}
const gunFrame = (S, s, heavy) => S && S.rapid ? (s < .14 ? 1 + (Math.floor(G.t * 22) & 1) : 0) : S && S.gun ? s < (heavy ? .09 : .05) ? 2 : s < (heavy ? .3 : .1) ? 1 : 0 : 0;
/* an enemy on the ground: his men in their poses, his vehicles rocking on their tracks and their guns running back */
function drawEnemy(c, e, S) {
  if (S.hull.men) { const M = animUnit(e, e.x, e.y, S.hull), s = G.t - M.shot, a = s < 1.2 && M.v < 9 && e.tang !== undefined ? e.tang : e.ang; e.ph = manFrame(M, { low: e.supp > 0 }); drawRot(c, S.hull, e.x / 2, e.y / 2, a, e.ph); return; }
  const M = animUnit(e, e.x, e.y, S, e.def.r), nph = S.hull.fr.length, big = e.arm >= 3; M.h = e.ang; e.ph = ((Math.floor(e.d / 2.5) % nph) + nph) % nph;
  const [rx, ry] = hullRock(M, big ? 1.5 : 0); drawVehicle(c, S, e.x + rx * 2, e.y + ry * 2, e.ang, e.tang, e.ph, 0, S.tur && S.tur.tip ? Math.round((e.tip || 0) * (S.tur.fr.length - 1)) : gunFrame(S.tur, G.t - M.shot, big));
}
/* The missile men: each launcher remembers its own last shot. The kick, a moment watching it go, the empty tube off, a new one on */
function tubeFrame(M, q, t) {
  const T = M.tubes || (M.tubes = [-99, -99]); if (M.shot > T.at0 || T.at0 === undefined) { T.at0 = M.shot; T[M.n % 2 === 1 ? 0 : 1] = M.shot; } const s = G.t - T[q]; return s < .14 ? 1 : s < .75 ? 0 : s < 1.5 ? 2 : s < 2.2 && (t.cd === undefined || t.cd > .25) ? 3 : 0;
}
/* the TOW carrier's hammerhead jolts at each launch, and after every second one swings back to be loaded */
const itvFrame = (M, s, t) => s < .12 ? 1 : M.n % 2 === 0 && M.n > 0 && s > .9 && s < 2.6 && t.cd > .3 ? 2 : 0;
// ------------------------------ things being destroyed ------------------------------
/* a new wreck: what it looked like a moment ago, whether anyone got out, and where it will burn */
function animWreck(w) {
  const L = (ANIM.lost || []).find(o => Math.hypot(o.x - w.x, o.y - w.y) < 12), id = Math.floor(w.x * 3 + w.y * 7), W = { t0: G.t - w.t, live: null, id }; ANIM.W.set(w, W);
  if (w.fall > 0) { for (let i = 0; i < 6; i++) ANIM.bits.push({ x: w.x, y: w.y - w.z, z: 0, a: hash2(i, id, 1) * TAU, v: 40 + hash2(i, id, 2) * 60, sp: (hash2(i, id, 3) - .5) * 26, len: i < 4 ? 11 : 4, t: G.t, life: 2.4, fl: w.z || 30 }); return; }
  if (!L || w.t > .5) return; W.live = L; const nato = !L.S.wreck || L.nato, tossed = w.tur && w.tur.vz > 0; if (tossed || L.over || hash2(id, 4, 4) < .25) return;
  const n = 1 + Math.floor(hash2(id, 5, 4) * 2.6); for (let i = 0; i < n; i++) { const a = w.ang + Math.PI + (hash2(id, i, 6) - .5) * 1.7; ANIM.crew.push({ x: w.x + Math.cos(w.ang) * (i ? -6 : 3), y: w.y + Math.sin(w.ang) * (i ? -6 : 3), a, d0: .35 + i * .55, t: G.t, life: 4.6 + i * .5, set: nato ? SPR.crewN : SPR.crewS, w: 34 + hash2(id, i, 8) * 16, id: id + i }); }
}
/* men getting out of a burning vehicle: up through the hatch, down, and away at a run, then flat behind the first cover */
function drawBailed(c) {
  for (const m of ANIM.crew) { const t = G.t - m.t - m.d0; if (t < 0) continue; const d = Math.max(0, t - .35) * m.w * 1.35, D = Math.min(d, m.w * 3), x = (m.x + Math.cos(m.a) * D) / 2, y = (m.y + Math.sin(m.a) * D) / 2, k = t < .2 ? POSE.crouch : t < .35 ? POSE.aim : d < m.w * 3 ? POSE.run + Math.floor(D / 5) % 6 : POSE.crouch;
    c.globalAlpha = clamp((m.life - G.t + m.t) / .7, 0, 1) * clamp(t * 8, 0, 1); drawRotSh(c, m.set, x + 1, y + 1, m.a, k); drawRot(c, m.set, x, y, m.a, k); } c.globalAlpha = 1;
}
/* rotor blades and panels thrown off as a helicopter comes apart */
function drawBits(c) {
  for (const b of ANIM.bits) { const t = G.t - b.t, z = Math.max(0, b.fl + 40 * t - 60 * t * t), down = z <= 0, T = down ? Math.min(t, (40 + Math.sqrt(1600 + 240 * b.fl)) / 120) : t, x = (b.x + Math.cos(b.a) * b.v * T) / 2, y = (b.y + b.fl + Math.sin(b.a) * b.v * T * .7 - z) / 2, r = b.a + b.sp * T, l = b.len / 2; c.globalAlpha = clamp((b.life - t) * 2, 0, 1); pline(c, x - Math.cos(r) * l, y - Math.sin(r) * l, x + Math.cos(r) * l, y + Math.sin(r) * l, b.len > 6 ? '#26241f' : '#565a4c'); } c.globalAlpha = 1;
}
const FLAME = ['#fffbe0', '#ffe27a', '#ffb23a', '#f07420', '#b8401a'];
/* one tongue of flame: rows of pixels, white-hot low down, orange and ragged at the top, leaning with the wind */
function flame(c, x, y, h, w, seed) {
  const e = c === HD.c ? 1 / HD.d : 1, t = G.t * 11, n = Math.round(h / e); if (n < 1 || hdOut(c, x, y - h / 2, h + w * 2 + 2)) return; const X = Math.round(x / e) * e, Y = Math.round(y / e) * e;
  for (let i = 0; i < n; i++) { const f = i / n, lick = Math.sin(i * e * 1.25 - t + seed * 7) * .5 + Math.sin(i * e * .6 - t * .6 + seed * 3) * .5, W = w * (f < .18 ? .7 + f * 1.7 : (1 - f) ** .75 * 1.12) * (1 + lick * .22), ox = lick * f * w * .55 + f * f * h * .16; if (hash2(i, Math.floor(t * 1.4 + seed), 21) < f * f * .55) continue;
    for (const [q, col] of f < .4 ? [[1, f < .15 ? 2 : 3], [.72, 1], [.4, 0]] : f < .7 ? [[1, 3], [.62, 2], [.3, 1]] : [[1, 4], [.55, 3]]) { const ww = Math.round(W * q / e) * e; if (ww < e) continue; c.fillStyle = FLAME[col]; c.fillRect(Math.round((X + ox - ww / 2) / e) * e, Y - (i + 1) * e, ww, e); } }
}
/* a burning wreck: its paint blackens over the first seconds, a jet of fire leaves the hatches, flames settle in, a round inside goes off now and then */
function drawWreckFire(c, w) {
  const W = ANIM.W.get(w); if (!W || w.fall > 0) return; const t = w.t, big = Math.min(1.7, w.big || 1), ca = Math.cos(w.ang), sa = Math.sin(w.ang), x = w.x / 2, y = w.y / 2;
  if (W.live && t < 2.2) { const L = W.live, S = L.S; c.globalAlpha = clamp(1.15 - t / 1.9, 0, 1); if (S.hull) drawRot(c, S.hull, x, y, w.ang); if (S.tur && !(w.tur && w.tur.vz) && !(w.tur && w.tur.z > 0) && L.tang !== undefined) { const ox = S.tox || 0; drawRot(c, S.tur, x + ca * ox + (w.tur ? w.tur.ox / 2 : 0), y + sa * ox + (w.tur ? w.tur.oy / 2 : 0), w.tur ? w.tur.ang : L.tang); } c.globalAlpha = 1; }
  const k = t < .25 ? t * 4 : t < 7.5 ? 1 : clamp(1 - (t - 7.5) / 5.5, 0, 1); if (k <= 0) return;
  const P = [[-5 * big, 1.5], [1, -1], [4.5 * big, 2]]; for (let i = 0; i < 3; i++) { const [a, b] = P[i], q = k * (i === 1 ? 1 : .72) * (.85 + .2 * Math.sin(G.t * 5 + i * 2 + W.id)); if (t > 4 + i * 2.6 && i !== 1) continue; const jet = t < .55 ? 7 * (1 - t / .55) : 0; flame(c, x + ca * a - sa * b, y + sa * a + ca * b + 1, (6.5 * q + jet) * Math.sqrt(big), (3.4 * q + jet * .12) * Math.sqrt(big), W.id % 7 + i); }
  if (big >= 1.2) for (let j = 0; j < 3; j++) { const at = 1.2 + hash2(W.id, j, 31) * 5, d = t - at; if (d > 0 && d < .3) { flame(c, x + ca * 1, y + sa * 1, 15 * (1 - d / .3) * Math.sqrt(big), 3.4, j * 3 + 1); } }
}
/* a building on fire: a bed of embers and low flames along the rubble or out through the roof, each burning a few seconds in one place,
   sinking and coming up in another, all of them dying down together as the fire runs out */
function drawFire(c, b) {
  if (!inShot(c, b.x / 2, b.y / 2, Math.max(b.W, b.D) + 12)) return;
  const W = b.W / 2, H = b.D / 2, low = b.st === 'rubble', k = clamp(b.fire / 9, .25, 1), n = clamp(Math.round(W * H / 26), 3, 11), id = Math.round(b.x * 3 + b.y * 5), X = b.x / 2, Y = b.y / 2, F = [];
  if (low) for (let i = 0; i < n * 3; i++) { const g = .5 + .5 * Math.sin(G.t * (2 + hash2(i, id, 51) * 3) + i * 2.1); c.fillStyle = `rgba(255,${Math.round(90 + g * 90)},30,${(.25 + g * .5) * k})`; fleck(c, X + (hash2(i, id, 52) - .5) * W * 1.6, Y + (hash2(i, id, 53) - .5) * H * 1.5, 1, 1); }
  for (let i = 0; i < n; i++) {
    const T = 2.2 + hash2(i, id, 54) * 2.4, u = G.t / T + hash2(i, id, 55), m = Math.floor(u), f = u - m, up = Math.min(1, f * 5, (1 - f) * 4) * k * (.6 + .4 * hash2(m, i + id, 56)); if (up < .12) continue;
    F.push([X + (hash2(m * 7 + i, id, 57) - .5) * W * 1.5, Y + (hash2(m * 5 + i, id, 58) - .5) * H * (low ? 1.4 : 1) - (low ? 0 : H * .2), up, i]);
  }
  F.sort((p, q) => p[1] - q[1]); for (const [x, y, up, i] of F) { c.fillStyle = `rgba(255,140,40,${.13 * up})`; const w = Math.round(5 * up) + 2; c.fillRect(Math.round(x) - w, Math.round(y) - 1, w * 2, 2); flame(c, x, y + 1, (3 + hash2(i, id, 59) * 3.2) * up * (low ? 1 : 1.35), (2.2 + hash2(i, id, 60) * 1.4) * Math.sqrt(up), i + id % 7); }
}
/* A building coming down. What it looked like is remembered while it stands; when it falls, the roof drops into the walls column by column and the
   dust rolls out, over the rubble that is already there. Returns true once there is nothing left to show */
function drawCollapse(c, b, img, x, y) {
  const B = ANIM.bld; let M = B.get(b); if (b.st !== 'rubble') { if (!M) B.set(b, M = {}); M.img = img; M.x = x; M.y = y; M.t = G ? G.t : 0; return; }
  if (!M || !M.img || !G) return; if (!M.fell) M.fell = G.t - M.t < 1 ? M.t : -99; const t = G.t - M.fell, T = 1.15; if (t > 2.6) { M.img = null; return; }
  const o = M.img, W = o.width, H = o.height, n = Math.max(4, Math.round(W / 4)), e = c === HD.c ? 1 / HD.d : 1;
  if (t < T) for (let i = 0; i < n; i++) { const x0 = Math.round(i * W / n), x1 = Math.round((i + 1) * W / n), q = clamp((t - hash2(i, Math.round(b.x), 7) * .3) / (T - .3), 0, 1), d = Math.round(q * q * H / e) * e; if (d >= H) continue; c.save(); c.beginPath(); c.rect(M.x + x0, M.y, x1 - x0, H); c.clip(); c.drawImage(o, M.x, M.y + d); c.restore(); }
  for (let i = 0; i < 26; i++) { const a = hash2(i, 1, 8) * TAU, f = clamp((t - .15 - hash2(i, 2, 8) * .7) / 1.5, 0, 1); if (f <= 0 || f >= 1) continue; const g = 1 - (1 - f) ** 2; animPuff(c, b.x / 2 + Math.cos(a) * W * (.3 + g * .55), b.y / 2 + Math.sin(a) * H * (.28 + g * .4) - g * 5, 2.4 + g * 5 + hash2(i, 3, 8) * 2, (1 - f) * .5, i % 3 ? '176,160,136' : '206,194,172'); }
}
/* the ground layer: under the men and vehicles still in the fight */
function animGround(c) { drawSilk(c); drawFallen(c); drawBailed(c); }
// ------------------------------ positions ------------------------------
const CREWS = new WeakMap(), CREWPOST = [[[-16, 10], [-19, 1], [-11, 15]], [[15, 12], [19, 3], [10, 16]]];
/* a puff that works in both pictures: r art pixels, a how solid */
function animPuff(c, x, y, r, a, rgb) { if (a < .03) return; if (c === HD.c) { trailPuff(c, x, y, r, a, rgb); return; } c.fillStyle = `rgba(${rgb},${a.toFixed(2)})`; const R = Math.max(1, Math.round(r)), X = Math.round(x), Y = Math.round(y); if (R < 2) { c.fillRect(X - 1, Y - 1, 2, 2); return; } c.fillRect(X - R + 1, Y - R, 2 * R - 2, 2 * R); c.fillRect(X - R, Y - R + 1, 2 * R, 2 * R - 2); }
/* smoke going up from a fire, worked out from the clock alone: no dice, and it stands still while the game is paused */
function driftSmoke(c, x, y, seed, o = {}) {
  const n = o.n || 9, a = o.a ?? .5; for (let i = 0; i < n; i++) { const u = G.t / (o.life || 1.8) + i / n, f = u % 1, k = Math.floor(u) * n + i, h = hash2(k, seed, 81) - .5; animPuff(c, x + h * (o.w || 8) + f * (3 + h * 5), y + (hash2(k, seed, 82) - .5) * (o.h || 3) - f * (o.up || 16), (o.r || 2) * (.6 + f * 1.5), (1 - f) * Math.min(1, f * 6) * a, o.rgb || '58,54,50'); }
}
/* a coin tossed many times a second by the clock, for things that flicker */
const flicker = (seed, p = .5, hz = 30) => hash2(Math.floor(G.t * hz), seed, 83) < p;
/* the blast out of the back of a missile tube: a tongue of flame, then a fan of dust */
function backblast(c, x, y, a, s, k) {
  if (s > 1.1) return; const B = a + Math.PI, f = s / 1.1; if (s < .09) for (let i = 0; i < 3; i++) glowOrDot(c, x + Math.cos(B) * (2 + i * 2) * k, y + Math.sin(B) * (2 + i * 2) * k, (1.6 - i * .4) * k);
  for (let i = 0; i < 9; i++) { const q = hash2(i, 3, 12), w = B + (hash2(i, 4, 12) - .5) * (.5 + f * .5), d = (3 + (6 + q * 13) * (1 - (1 - f) ** 3)) * k; animPuff(c, x + Math.cos(w) * d, y + Math.sin(w) * d - f * 2, (1 + f * 2.2 + q) * k * .8, (1 - f) * .55, i % 3 ? '188,172,136' : '214,206,188'); }
}
function glowOrDot(c, x, y, r) { if (c === HD.c) glowPoint(c, x, y, r * 1.8, 1, '255,190,90'); else { c.fillStyle = '#ffd070'; c.fillRect(Math.round(x - r / 2), Math.round(y - r / 2), Math.max(1, Math.round(r)), Math.max(1, Math.round(r))); } }
/* The two men who serve a gun. With the howitzers one of them carries: across to the ammunition, picks up a round, back to the breech, rams it,
   timed by the gun's own reload; the other lays the gun and ducks from the blast. Elsewhere they move between posts, watch and kneel */
function drawCrew(c, t, k) {
  let K = CREWS.get(t); if (!K) CREWS.set(t, K = [{ ang: 0 }, { ang: 0 }]); const arty = k === 'm109' || k === 'm110', M = ANIM.U.get(t), s = M ? G.t - M.shot : 99, low = t.supT > 0;
  for (let i = 0; i < 2; i++) {
    const u = K[i], S = heavyMen(t); let x, y, a, work = false, carry = false, duck = low || s < (arty ? .55 : .25);
    if (arty && i === 0 && !low) {
      const full = Math.max(1, t.st && t.st.reload || 4), f = clamp(1 - (t.cd || 0) / full, 0, 1), P = [t.x - 17, t.y + 13], B = [t.x - Math.cos(t.ang) * 17, t.y - 4 - Math.sin(t.ang) * 17], q = f < .12 ? 0 : f < .34 ? (f - .12) / .22 : f < .46 ? 1 : f < .72 ? 1 - (f - .46) / .26 : 0;
      x = lerp(B[0], P[0], q); y = lerp(B[1], P[1], q); carry = f >= .44 && f < .8; work = f >= .34 && f < .46 || f >= .74 && f < .86; a = q > 0 && q < 1 ? (f < .4 ? Math.atan2(P[1] - B[1], P[0] - B[0]) : Math.atan2(B[1] - P[1], B[0] - P[0])) : q === 1 ? 2.4 : t.ang; if (f < .12 && s < .6) duck = true;
    } else {
      const T = 8 + i * 3, p = (G.t + t.id * 2.7 + i * 4) / T, n = Math.floor(p), f = p - n, W = CREWPOST[i], A = W[n % 3], Z = W[(n + 1) % 3], q = low ? 0 : clamp((f - .8) / .2, 0, 1), L = Math.hypot(Z[0] - A[0], Z[1] - A[1]); x = t.x + lerp(A[0], Z[0], q); y = t.y + lerp(A[1], Z[1], q);
      a = q > 0 && q < 1 && L ? Math.atan2(Z[1] - A[1], Z[0] - A[0]) : low ? t.ang + Math.PI : hash2(n, i, t.id) < .55 ? t.ang + Math.sin(G.t * .5 + i * 2) * .35 : Math.atan2(t.y - y, t.x - x); work = !low && q === 0 && hash2(n, i + 5, t.id) < .4;
    }
    if (t.built < BUILDUP + SETTLE) { const [sx, sy] = bagSpot(t, i), q = ease01((t.built - BUILDUP) / SETTLE); if (q < 1) { a = q > 0 ? Math.atan2(y - sy, x - sx) : a; x = lerp(sx, x, q); y = lerp(sy, y, q); work = carry = duck = false; } }   /* the men who laid the bags stand up and walk to their posts */
    if (t.branch === 'C' && t.built >= BUILDUP + SETTLE) ({ x, y, a, work, carry, duck } = heavyCrew(t, k, i, u, { x, y, a, work, carry, duck }));
    u.ang += angD(u.ang, a) * Math.min(1, ANIM.dt * 9); const C = animUnit(u, x, y, S), fr = C.v > 6 ? POSE.walk + Math.floor(C.d / 21 * 6) % 6 : duck ? POSE.crouch : work ? (Math.floor(G.t * 2.4 + i) & 1 ? POSE.load : POSE.load2) : POSE.walk;
    drawRotSh(c, S, x / 2 + 1, y / 2 + 1, u.ang, fr); drawRot(c, S, x / 2, y / 2, u.ang, fr);
    if (carry) { const X = x / 2 + Math.cos(u.ang) * 2.6, Y = y / 2 + Math.sin(u.ang) * 2.6, px = -Math.sin(u.ang), py = Math.cos(u.ang), l = k === 'm110' ? 2.6 : 2.1; if (c === HD.c) { hdRod(c, X, Y, u.ang + Math.PI / 2, l * 2, 1.4, '#23241c'); hdRod(c, X, Y, u.ang + Math.PI / 2, l * 2 - .5, .9, '#7c7a48'); hdRod(c, X + px * l * .7, Y + py * l * .7, u.ang + Math.PI / 2, l * .5, .9, '#c0a030'); } else pline(c, X - px * l, Y - py * l, X + px * l, Y + py * l, '#8a8650'); }
  }
}
/* a new position goes up in stages over its first second and a half: two men dig the earth out from the middle, then kneel on opposite
   sides and lay the sandbags outwards from where they kneel while the vehicle rolls in between them. Then they stand up and walk to their
   posts, or down into the trench. (James, 23 Dec: at first they ran a lap round it in a second, which looked mad.) */
const BUILDUP = 1.5, SETTLE = .9, builtK = t => t.built < BUILDUP ? clamp(t.built / BUILDUP, 0, 1) : 1, ease01 = q => { q = clamp(q, 0, 1); return q * q * (3 - 2 * q); };
/* where man i kneels: across the vehicle's path, man 0 always the left-hand one, k how far out he has got */
function bagSpot(t, i, k = 1) { const img = towerBase(t), h = t.hullAng || 0, s = (Math.sin(h) >= 0 ? 1 : -1) * (i ? -1 : 1), R = (.3 + 1.1 * k) / 2; return [t.x - Math.sin(h) * s * img.width * R, t.y + Math.cos(h) * s * img.height * R]; }
function drawBuilders(c, t, crewed) {
  const b = t.built; if (b >= BUILDUP && (crewed || b >= BUILDUP + SETTLE)) return; let K = CREWS.get(t); if (!K) CREWS.set(t, K = [{ ang: 0 }, { ang: 0 }]);
  for (let i = 0; i < 2; i++) {
    const u = K[i], q = ease01((b - BUILDUP) / SETTLE), [ox, oy] = bagSpot(t, i, ease01(b / (BUILDUP * .4))), x = lerp(ox, t.x, q * .8), y = lerp(oy, t.y, q * .8), out = Math.atan2(oy - t.y, ox - t.x), a = q > 0 ? out + Math.PI : out; if (b < .1) u.ang = out;
    u.ang += angD(u.ang, a) * Math.min(1, ANIM.dt * 9); const C = animUnit(u, x, y, heavyMen(t)), lay = b >= BUILDUP * .4 && b < BUILDUP, beat = Math.floor(b * 5 + i * .5) & 1, fr = lay ? (beat ? POSE.crouch : POSE.kneel) : POSE.walk + Math.floor(C.d / 21 * 6) % 6;
    c.save(); if (b > BUILDUP) c.globalAlpha *= clamp((BUILDUP + SETTLE - b) / .3, 0, 1);   /* stepping down into the trench */
    drawRotSh(c, heavyMen(t), x / 2 + 1, y / 2 + 1, u.ang, fr); drawRot(c, heavyMen(t), x / 2, y / 2, u.ang, fr);
    if (lay && !beat) { const X = x / 2 + Math.cos(u.ang) * 3.2, Y = y / 2 + Math.sin(u.ang) * 3.2; if (c === HD.c) { hdRod(c, X, Y, u.ang + Math.PI / 2, 3.4, 1.9, '#5a4c34'); hdRod(c, X, Y, u.ang + Math.PI / 2, 2.9, 1.3, '#b09a70'); } else { c.fillStyle = '#b09a70'; c.fillRect(Math.round(X) - 1, Math.round(Y) - 1, 2, 2); } }
    c.restore();
  }
}
function drawBase(c, t) {
  const f = builtK(t), img = towerBase(t); if (f >= 1) { drawImgC(c, img, t.x, t.y); return; } const e = c === HD.c ? 1 / HD.d : 1, x = Math.round(t.x / 2), y = Math.round(t.y / 2), W = img.width / 2, H = img.height / 2, dig = clamp(f / .4, 0, 1), a = clamp((f - .4) / .55, 0, 1) * Math.PI / 2, k = .3 + .42 * dig;
  c.save(); c.beginPath();   /* the hole: rows of whole pixels with a ragged edge, so it stays pixel art while it grows */
  for (let j = -Math.floor(H * k / e); j <= H * k / e; j++) { const v = j * e / (H * k), w0 = W * k * Math.sqrt(Math.max(0, 1 - v * v)), rag = s => (vnoise(j * e * .9 + 40, t.id * 3 + s, 5) - .5) * 5 * (1 - dig * .5), w = w0 + (hash2(j + 99, t.id, 5) - .5) * 3 * (1 - dig * .5); if (e < .5) { const l = w0 + rag(0), r = w0 + rag(9); if (l + r > 0) c.rect(hdSnap(x - l), y + j * e, hdSnap(l + r), e); } else if (w > 0) c.rect(x - Math.round(w / e) * e, y + j * e, Math.round(w / e) * 2 * e, e); }
  if (a > 0) for (let m = 0; m < 2; m++) { const [sx, sy] = bagSpot(t, m), o = Math.atan2(sy - t.y, sx - t.x), n = Math.ceil(a / .16) * 2, R = Math.max(W, H) * 1.5; c.moveTo(x, y); for (let i = 0; i <= n; i++) { const q = o + (a + .02) * (i / n * 2 - 1); c.lineTo(x + Math.cos(q) * R, y + Math.sin(q) * R); } c.closePath(); }   /* the wall grows both ways from each man */
  c.clip(); drawImgC(c, img, t.x, t.y); c.restore();
  for (let i = 0; i < 7; i++) { const q = hash2(i, t.id, 6) * TAU, g = clamp(f * 2.2 - i * .12, 0, 1); if (g > 0 && g < 1) animPuff(c, t.x / 2 + Math.cos(q) * W * (.4 + g * .5), t.y / 2 + Math.sin(q) * H * (.4 + g * .5) - g * 3, 1.5 + g * 3, (1 - g) * .55, '150,124,88'); }
}
/* where the vehicle is while it rolls in from behind its position: art pixels back along its heading, and its track phase */
function rollIn(t) { const f = clamp((builtK(t) - .3) / .7, 0, 1), b = (1 - f) ** 2 * 26; return b; }
/* a launcher that rises to fire: up while it has a target or has just fired, down again when things are quiet */
function tipFrame(S, u, M, up) { if (!S || !S.tip) return 0; M.tip = clamp((M.tip || 0) + (up ? 1 : -1) * ANIM.dt * 1.6, 0, 1); return Math.round(M.tip * (S.fr.length - 1)); }
// ------------------------------ in the air ------------------------------
/* how hard an aircraft is turning, as a frame of its banked set: it leans in and comes level again smoothly */
function animBank(a, x, y, ang, set) {
  if (!set || !set.bank) return 0; let M = ANIM.U.get(a); if (!M || M.ang === undefined) { M = animUnit(a, x, y, set, 12); M.ang = ang; M.w = 0; M.av = G.t; return 0; }
  M.seen = G.t; if (M.av !== G.t) { const dt = G.t - M.av, r = dt > 0 && dt < .4 ? angD(M.ang, ang) / dt : 0; M.w += (clamp(r, -2, 2) - M.w) * Math.min(1, Math.max(0, dt) * 5); M.av = G.t; M.ang = ang; }
  const w = Math.abs(M.w); return w < .16 ? 0 : (w < .45 ? 1 : 2) + (M.w < 0 ? 2 : 0);
}
/* jets on reheat: a short flame from each pipe, with its bright knots; len by type, art pixels */
const REHEAT = { f111: 8, phantom: 7, f4: 6, f15: 8, f14: 8, cf18: 6, tornado: 6, f104: 8, b1: 7, sr71: 13, mig23: 9, su22: 8, mig25: 12, ramx: 15, tu22m: 30, tu22m0: 30, tu22m1: 30, tu22m2: 30, tu160: 28, tu160a: 28, tu160b: 28 };
/* J79 jets smoke in dry thrust and light up only once the bombs are gone; the smoke then thins */
const dryRun = a => a.dry ? true : a.k === 'f4' ? a.dropped < F4.bombs : a.k === 'f104' ? a.next < a.bombs : false;
function drawReheat(c, a, set, k) {
  const L = REHEAT[k] * (AIR_UP[k] || 1) * (dryRun(a) ? 0 : 1); if (!(L > 0) || !set.pipes || a.down || (k === 'ramx' && a.st === 'in' && a.spd < RAMX.in * .8)) return;   /* the stealth fighter turns in dry thrust */ const e = c === HD.c ? 1 / HD.d : 1, h = set.n ? rotIndex(set, a.ang) / set.n * TAU : a.ang /* the body is drawn at the nearest of its headings, so the flames follow that, not the exact course (James, 31 Dec) */, ca = Math.cos(h), sa = Math.sin(h), t = Math.floor(G.t * 30), n = Math.round(L / e * 1.5);
  for (const [px, py, r] of set.pipes) { const l = L * (.8 + hash2(t, py * 9 | 0, 4) * .35);
    for (let i = n - 1; i >= 0; i--) { const f = i / n, d = f * l, knot = .75 + .3 * Math.abs(Math.sin(f * 8 + 1)), w = Math.max(e, r * 1.5 * (1 - f ** 1.4 * .8) * knot), x = a.x / 2 + ca * (px - d) - sa * py, y = a.y / 2 + sa * (px - d) + ca * py; c.globalAlpha = (1 - f) ** .7; c.fillStyle = f < .18 ? '#fffbe8' : f < .4 ? '#ffe690' : f < .7 ? '#ffb040' : '#f0702a'; if (e < 1) hdDisc(c, x, y, w / 2); else c.fillRect(Math.round(x), Math.round(y), 1, 1); } }
  c.globalAlpha = 1;
}
// ------------------------------ trees in the wind ------------------------------
/* Close up, crowns stir as gusts cross the map: the leaves inside a crown move a pixel or two downwind and back, its outline stays put. The
   moving part leaves out whatever a nearer tree covers. Worked out once per tree and kept with its crown */
function crownCore(t, D) {
  const e = hdTree(t, D, HD.SN); if (e.core) return e.core; const { tp, S } = e, pm = new PM(S, S), R = t.r / 2 * D, near = HD.trees.filter(o => o !== t && !o.stump && o.y >= t.y && Math.hypot(o.x - t.x, o.y - t.y) < (o.r + t.r) * 1.1);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const dx = x + .5 - S / 2, dy = y + .5 - S / 2; if (Math.hypot(dx, dy) > R * (.68 + hash2(x >> 1, y >> 1, 77) * .12)) continue; if (near.some(o => Math.hypot(t.x / 2 + dx / D - o.x / 2, t.y / 2 + dy / D - o.y / 2) < o.r / 2 + 1)) continue; pm.d[y * S + x] = tp.d[y * S + x]; }
  return (e.core = pm.canvas());
}
function drawTreeWind(c) {
  const V = HD.cur; if (c !== HD.c || !V || !G || QUAL.lv || !HD.trees) return; const D = HD.d, [wx, wy] = windXY(), wl = Math.hypot(wx, wy) || 1, ux = wx / wl, uy = wy / wl, s = clamp(wl / 14, .7, 2.2), t = G.t, x0 = V.x0 * 2, y0 = V.y0 * 2, x1 = x0 + V.w * 2, y1 = y0 + V.h * 2; let made = 0;
  for (const T of HD.trees) {
    if (T.x < x0 - 20 || T.x > x1 + 20 || T.y < y0 - 20 || T.y > y1 + 20 || T.stump || T.felled || T.burn > 0 || T.burnt || T.bare) continue; const q = (T.x * ux + T.y * uy) * .013, id = hash2(T.x | 0, T.y | 0, 41), g = (Math.sin(t * 1.15 - q) + .55 * Math.sin(t * 2.9 - q * 2 + id * 6) - .35) * s * (T.conifer ? .6 : 1), n = Math.round(clamp(g, 0, 2.6) * D / 4);
    if (n > 0) { const key = HD.crowns.get(D + '_' + T.x + '_' + T.y); if ((key && key.core) || made++ < 3) { const m = crownCore(T, D); c.drawImage(m, Math.round(T.x / 2 * D - m.width / 2 + ux * n) / D, Math.round(T.y / 2 * D - m.height / 2 + uy * n) / D, m.width / D, m.height / D); } }
    if (!T.conifer && !HD.SN && id < .3) { const P = 7 + id * 20, f = (t / P + id * 13) % 1 * P / 3.4; if (f < 1) { const X = T.x / 2 + ux * f * 16 + Math.sin(f * 15 + id * 9) * 1.6, Y = T.y / 2 + uy * f * 10 + f * 6; c.fillStyle = pcol(T.pal[2]); c.globalAlpha = Math.min(1, (1 - f) * 4); c.fillRect(hdSnap(X), hdSnap(Y), Math.sin(f * 30) > 0 ? .5 : .25, .25 + (Math.sin(f * 30) > 0 ? 0 : .25)); c.globalAlpha = 1; } }   // now and then a leaf comes away
  }
}
const pcol = v => `rgb(${v & 255},${v >>> 8 & 255},${v >>> 16 & 255})`;
/* people on foot: six steps for one swing of the counter that used to pick between two */
const civStep = ph => ((Math.floor(ph / TAU * 6) % 6) + 6) % 6;
