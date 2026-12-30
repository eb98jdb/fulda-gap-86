// ---------------------------------------------------------------------------
// BLOCK MODELS, soldiers in motion (23 Dec 2026). The same men as 02y_men.js, in the poses that 08f_anim.js picks from:
// six steps of a walk, six of a run, standing and kneeling to aim and fire, changing a magazine, crouching; and, as a
// second, larger set, being hit, going down and lying still.
// ---------------------------------------------------------------------------
const POSE = { walk: 0, run: 6, aim: 12, fire: 13, kneel: 14, kfire: 15, load: 16, load2: 17, crouch: 18, n: 19 };
/* everything a pose needs: boot positions fore and aft, how far the body leans and sinks, where the weapon points */
function manPose(k) {
  if (k < 6) { const a = k / 6 * TAU; return { l: Math.sin(a) * .86, r: -Math.sin(a) * .86, ll: Math.max(0, Math.cos(a)) * .3, rl: Math.max(0, -Math.cos(a)) * .3, sway: Math.sin(a) * .1, gun: .25 + Math.sin(a) * .13, lean: .06 }; }
  if (k < 12) { const a = (k - 6) / 6 * TAU; return { l: Math.sin(a) * 1.2, r: -Math.sin(a) * 1.2, ll: Math.max(0, Math.cos(a)) * .7, rl: Math.max(0, -Math.cos(a)) * .7, sway: Math.sin(a) * .16, gun: .55 + Math.sin(a) * .2, lean: .3 }; }
  if (k === 12) return { l: .28, r: -.38, lean: .04, gun: 0 }; if (k === 13) return { l: .28, r: -.42, lean: -.06, gun: 0, kick: .2 };
  if (k === 14) return { l: .62, r: -.95, lean: .02, gun: 0, down: .5, knee: true }; if (k === 15) return { l: .62, r: -.95, lean: -.1, gun: 0, down: .5, knee: true, kick: .2 };
  if (k === 16) return { l: .5, r: -.8, lean: .05, gun: -.5, down: .5, knee: true, load: 0 }; if (k === 17) return { l: .5, r: -.8, lean: .1, gun: -.4, down: .5, knee: true, load: 1 };
  return { l: .5, r: -.6, lean: .32, gun: .8, down: .7, knee: true };
}
function vxPose(o, k) {
  const P = manPose(k), L = o.len || 1.8, V = new Vox(-1.75 - (o.reach || 0), L + .35 + (o.reach || 0), -1.3 - (o.reach || 0), 1.3 + (o.reach || 0), 3.2 + (o.reach || 0) * .5), d = P.down || 0, bx = P.lean, sw = P.sway || 0;
  const cam = typeof o.b === 'number' ? o.b : vxCamo(o.b, 1.1, o.seed || 5, o.w), dk = typeof o.b === 'number' ? cdark(o.b, .3) : cdark(o.b[0], .3);
  const limb = (x0, y0, x1, y1, r, z0, z1, col) => V.fill(Math.min(x0, x1) - r, Math.max(x0, x1) + r, Math.min(y0, y1) - r, Math.max(y0, y1) + r, z0, z1, (x, y) => { const dx = x1 - x0, dy = y1 - y0, t = clamp(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - x0 - dx * t, y - y0 - dy * t) <= r; }, col);
  for (const [s, f, up] of [[-1, P.l, P.ll || 0], [1, P.r, P.rl || 0]]) {   // a leg to each boot; the one behind shows its sole as it lifts
    limb(bx * .3 - .05, s * .34, f * .85, s * .38, .23, 0, (P.knee && f > 0 ? 1.2 : .9) + up * .3, dk); V.box(f - .16, f + .26, s * .38 - .2, s * .38 + .2, up * .8, .6 + up * .8, up > .25 && f < 0 ? cdark(MAN.boot, .2) : MAN.boot); if (P.knee && f > 0) V.dome(f * .8, s * .38, .26, .25, .24, .5, 1.3, cdark(dk, .1));
  }
  const z = v => v - d, tx = bx - .05; V.dome(tx, sw, .52, .55, .92, .4, z(1.9), 2.3, cam);
  if (o.pack) { const [w, q, col] = o.pack; V.box(tx - .45 - q, tx - .35, sw - w, sw + w, z(.8), z(1.9), col); V.box(tx - .35 - q, tx - .35, sw - w + .2, sw + w - .2, z(1.9), z(2), clight(col, .12)); V.box(tx - .45 - q, tx - .35, sw - .1, sw + .1, z(1.9), z(2.1), cdark(col, .35)); }
  if (o.web) for (const s of [-1, 1]) V.box(tx - .35, tx + .45, sw + s * .5 - .1, sw + s * .5 + .1, z(1.5), z(1.95), o.web);
  manKit(V, o, tx, sw, z);
  if (o.tool) { V.box(tx - .95, tx + .35, .7, .9, z(1), z(1.5), MAN.shovel); V.box(tx - 1.15, tx - .75, .6, 1, z(1), z(1.6), MAN.steel); }
  /* the weapon: gun is how far it swings across his chest, kick how far it jumps back */
  const g = -P.gun * .9, cg = Math.cos(g), sg = Math.sin(g), wx = bx + .1 - (P.kick || 0), wy = .22 + (P.gun > .3 ? .2 : 0), at = (u, v = 0) => [wx + cg * u - sg * v, wy + sg * u + cg * v], wood = o.wood || VXC.black, bar = (u0, u1, r, z0, z1, col) => { const [a, b] = at(u0), [c, e] = at(u1); limb(a, b, c, e, r, z(z0), z(z1), col); };
  if (o.len !== 0 && vxClose()) manRifle(V, o, at, z, L); else if (o.len !== 0) { bar(0, .55, .15, 1.5, 2.1, wood); bar(.55, L - .6, .15, 1.6, 2.14, MAN.gun); bar(L - .85, L - .55, .16, 1.6, 2.16, wood); bar(L - .55, L - .1, .1, 1.7, 2.12, MAN.gun); }
  if (vxClose()) { } else if (o.mag && P.load !== 0) { const [a, b] = at(.85, .25); V.box(a - .1, a + .1, b - .1, b + .15, z(1.4), z(2), MAN.gun); } if (o.scope) { const [a, b] = at(.75, -.05); V.box(a - .25, a + .25, b - .12, b + .12, z(2.1), z(2.4), MAN.scope); }
  /* hands: the right on the grip, the left under the barrel, or at his belt for a full magazine */
  const [rx, ry] = at(.45, .1), [lx, ly] = P.load === 0 ? [bx - .1, -.75] : P.load === 1 ? at(.85, -.2) : at(1.0, 0);
  limb(tx + .05, sw + .75, rx, ry, .2, z(1.2), z(1.9), cam); limb(tx + .05, sw - .75, lx, ly, .2, z(1.2), z(1.9), cam); if (vxClose()) { manHand(V, rx, ry, g, z, 1); manHand(V, lx, ly, P.load === 0 ? 0 : g, z, -1); if (P.load !== 0 && o.len !== 0) manMag(V, o, at, z); } else for (const [a, b] of [[rx, ry], [lx, ly]]) V.box(a - .1, a + .15, b - .15, b + .15, z(1.4), z(2.05), MAN.hand); if (P.load === 1) V.box(lx + .1, lx + .35, ly - .1, ly + .15, z(1.6), z(2.1), MAN.gun);
  if (o.collar) V.box(tx + .4, tx + .65, sw - .2, sw + .2, z(1.6), z(2), o.collar); manHead(V, o, bx + .08 + (P.lean > .2 ? .15 : 0), sw * .5 + (P.gun === 0 ? .06 : 0), d); return V;
}
function manHead(V, o, hx, hy, d) {
  const h = o.h, z = v => v - d; if (o.rim) V.cyl('z', hx, hy, 0, o.rim, z(1.9), z(2.2), cdark(h, .25));
  if (o.hat === 'cap') { V.cyl('z', hx, hy, 0, .42, z(1.9), z(2.5), h); V.box(hx + .3, hx + .6, hy - .3, hy + .3, z(2), z(2.3), cdark(h, .3)); }
  else if (o.hat === 'beret') { V.cyl('z', hx, hy, 0, .42, z(1.8), z(2.3), MAN.hand); V.dome(hx - .04, hy + .06, .44, .48, .5, z(2), z(2.7), 2, h); V.box(hx + .3, hx + .5, hy - .2, hy, z(2.2), z(2.6), o.badge || VXC.metal); }
  else if (o.hat === 'pad') { V.dome(hx, hy, .46, .46, .46, z(1.9), z(2.8), 2.2, h); for (const s of [-.28, 0, .28]) V.box(hx - .4, hx + .35, hy + s - .06, hy + s + .06, z(2.5), z(2.9), clight(h, .14)); }
  else V.dome(hx, hy, .48, .5, .46, z(1.9), z(2.95), 2.2, o.cover ? vxCamo(o.cover, 1.6, 9, o.w) : h);
  V.top3 = d; manHat(V, o, hx, hy);
}
/* 0 hit: arms thrown out, knees going; 1 on his side, half down; 2 lying, the weapon beside him; 3 the same lying the other way */
function vxFallen(o, k) {
  const V = new Vox(-3, 2.6, -2, 2, 3.2), cam = typeof o.b === 'number' ? o.b : vxCamo(o.b, 1.1, o.seed || 5, o.w), dk = typeof o.b === 'number' ? cdark(o.b, .3) : cdark(o.b[0], .3), L = o.len || 1.8, wood = o.wood || VXC.black, m = k === 3 ? -1 : 1;
  const limb = (x0, y0, x1, y1, r, z0, z1, col) => V.fill(Math.min(x0, x1) - r, Math.max(x0, x1) + r, Math.min(y0 * m, y1 * m) - r, Math.max(y0 * m, y1 * m) + r, z0, z1, (x, y) => { const dx = x1 - x0, dy = (y1 - y0) * m, t = clamp(((x - x0) * dx + (y - y0 * m) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - x0 - dx * t, y - y0 * m - dy * t) <= r; }, col);
  const gun = (x, y, a, z) => { if (o.len === 0) return; const ca = Math.cos(a), sa = Math.sin(a), q = (u0, u1, r, col) => limb(x + ca * u0, y + sa * u0, x + ca * u1, y + sa * u1, r, z, z + .5, col); q(0, .5, .15, wood); q(.5, L - .6, .14, MAN.gun); q(L - .6, L - .1, .1, MAN.gun); };
  const boot = (x, y, z) => V.box(x - .22, x + .22, y * m - .2, y * m + .2, z, z + .5, MAN.boot), hand = (x, y, z) => V.box(x - .12, x + .12, y * m - .12, y * m + .12, z, z + .4, MAN.hand);
  if (k === 0) { limb(-.3, -.35, .2, -.5, .23, 0, .9, dk); limb(-.4, .35, -.9, .5, .23, 0, .8, dk); boot(.3, -.5, 0); boot(-1, .5, 0); V.dome(-.35, 0, .55, .55, .7, .2, 1.8, 2.3, cam); limb(-.3, -.7, .5, -1.4, .2, 1, 1.7, cam); hand(.6, -1.45, 1.2); limb(-.3, .7, .3, 1.2, .2, 1, 1.7, cam); hand(.4, 1.25, 1.2); gun(.4, 1.1, .7, 1); manHead(V, o, -.5, .05, .3); return V; }
  if (k === 1) { limb(-.6, -.3, -1.3, -.75, .24, 0, .8, dk); limb(-.6, .3, -1.5, .2, .24, 0, .8, dk); boot(-1.45, -.85, 0); boot(-1.7, .2, 0); V.dome(-.2, 0, .8, .56, .5, 0, 1.3, 2.3, cam); limb(.1, -.5, .8, -1.1, .2, .3, 1, cam); hand(.9, -1.15, .4); limb(.1, .5, .9, .7, .2, .3, 1, cam); hand(1, .75, .4); gun(.6, 1.1, .35, .2); if (o.pack) V.box(-.7, 0, -.4, .4, .9, 1.4, o.pack[2]); manHead(V, o, .65, 0, 1.1); return V; }
  limb(-.8, -.25, -1.9, -.55, .24, 0, .6, dk); limb(-.8, .28, -1.5, .75, .24, 0, .6, dk); limb(-1.5, .75, -2.1, .45, .22, 0, .55, dk); boot(-2.15, -.62, 0); boot(-2.3, .42, 0); V.dome(-.15, 0, .95, .58, .4, 0, .9, 2.4, cam);
  if (o.pack) { V.box(-.75, .1, -.42, .42, .6, 1.1, o.pack[2]); V.box(-.75, .1, -.08, .08, 1.1, 1.2, cdark(o.pack[2], .35)); } if (o.web) for (const s of [-1, 1]) V.box(-.7, .4, s * .5 - .1, s * .5 + .1, .6, .95, o.web);
  limb(.35, -.45, 1.15, -1, .2, 0, .55, cam); hand(1.28, -1.1, 0); limb(.35, .5, .1, 1.15, .2, 0, .55, cam); hand(.05, 1.3, 0); gun(.35, 1.35, -.25 * 1, 0); manHead(V, o, .98, .04, 1.65); return V;
}
/* a sapper at work. 0 to 3 digging: poised, blade driven in, a load lifted, thrown aside. 4 to 6 a sledgehammer: over his shoulder,
   coming over, struck home. 7 and 8 on one knee, both hands on what he is setting in the ground */
const WORK = { dig: 0, swing: 4, set: 7, n: 9 };
function vxWork(o, k) {
  const V = vxPose({ ...o, len: 0, reach: 1.3 }, k === 1 || k === 6 || k >= 7 ? POSE.crouch : POSE.aim), wood = MAN.shovel;
  /* a pole from one place to another, each given as x, y, height */
  const pole = (a, b, r, col) => V.fill(Math.min(a[0], b[0]) - r, Math.max(a[0], b[0]) + r, Math.min(a[1], b[1]) - r, Math.max(a[1], b[1]) + r, Math.min(a[2], b[2]) - r, Math.max(a[2], b[2]) + r, (x, y, z) => { const u = b.map((v, i) => v - a[i]), q = [x - a[0], y - a[1], z - a[2]], t = clamp((q[0] * u[0] + q[1] * u[1] + q[2] * u[2]) / (u[0] ** 2 + u[1] ** 2 + u[2] ** 2 || 1), 0, 1); return Math.hypot(...q.map((v, i) => v - u[i] * t)) <= r; }, col);
  if (k < 4) {
    const [a, b] = [[[.1, .5, 2], [2.1, 0, 1]], [[.3, .4, 1.9], [1.9, 0, .4]], [[.3, .3, 1.7], [2, -.7, 1.7]], [[.3, .1, 1.8], [.9, -1.8, 2.2]]][k], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], e = [b[0] + u[0] * .3, b[1] + u[1] * .3]; pole(a, b, .11, wood);
    V.fill(e[0] - .6, e[0] + .6, e[1] - .6, e[1] + .6, Math.max(0, b[2] - .1), b[2] + .15, (x, y) => { const p = (x - e[0]) * u[0] + (y - e[1]) * u[1], q = -(x - e[0]) * u[1] + (y - e[1]) * u[0]; return Math.abs(p) < .4 && Math.abs(q) < .3 - Math.max(0, p) * .3; }, MAN.steel); if (k === 2) V.dome(e[0], e[1], .4, .4, .32, b[2], b[2] + .5, 2, rgba(96, 72, 46));
  } else if (k < 7) {
    const [a, b] = [[[.3, .35, 2.2], [-.9, .55, 3.3]], [[.5, .3, 2.4], [1.5, .2, 3.3]], [[.6, .2, 1.7], [2, 0, 1.1]]][k - 4]; pole(a, b, .11, wood); V.box(b[0] - .2, b[0] + .2, b[1] - .4, b[1] + .4, b[2] - .2, b[2] + .25, MAN.steel);
  } else { V.box(1.15, 1.55, -.3 + (k - 7) * .2, .3 + (k - 7) * .1, .1, .5 - (k - 7) * .2, rgba(70, 74, 52)); }
  return V;
}
const workSet = o => vxSet(p => vxWork(o, Math.round(p * WORK.n)), WORK.n, { shadowA: 80 });
/* all the poses of one kind of man as sprite sets: the walk set, with the fallen ones hung on it */
function menSet(o) {
  const s = vxSet(p => vxPose(o, Math.round(p * POSE.n)), POSE.n, { shadowA: 80 }); s.men = true; s.down = vxSet(p => vxFallen(o, Math.round(p * 4)), 4, { shadowA: 70 }); return s;
}
/* tank crews: black padded helmets and overalls on one side, olive suits and CVC helmets on the other */
Object.assign(MEN, { crewS: { b: rgba(74, 76, 80), h: rgba(40, 40, 42), hat: 'pad', len: 0 }, crewN: { b: rgba(92, 102, 68), h: rgba(72, 78, 58), hat: 'pad', len: 0 },
  /* airmen who have ejected: no rifle, a white flying helmet; sage green and a survival vest on our side, blue-grey with an orange life jacket on theirs */
  pilotN: { b: rgba(98, 112, 78), h: rgba(222, 222, 212), web: rgba(58, 62, 44), len: 0 }, pilotS: { b: rgba(88, 104, 130), h: rgba(226, 226, 220), web: rgba(214, 112, 44), collar: rgba(214, 112, 44), len: 0 } });
// ------------------------------ guns that recoil, launchers that rise ------------------------------
/* A turret with its gun at rest, half way back and right back. The gun is whatever sticks out narrow ahead of the turret; recoiling, it slides
   back into it. Missile launchers, clusters of tubes and very short guns have nothing to slide and keep their one picture */
function gunSet(make) {
  const G = gunRoot(make), M = { 1: G }; if (!G) return vxSet(make);
  const s = vxSet(p => { const V = make(0); if (!p) return V; const { nx, ny, nz } = V, { back, root } = M[vxK()] || (M[vxK()] = gunRoot(make) || { back: 0, root: 0 }), q = Math.round(p * 3 / 2 * back); if (!q) return V; for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) { const o = (k * ny + j) * nx; for (let x = root; x < nx; x++) V.c[o + x] = x + q < nx ? V.c[o + x + q] : 0; } return V; }, 3); s.gun = true; return s;
}
/* where the gun leaves the turret, and how far it runs back, in blocks of the size in use; nothing when there is no gun to slide */
function gunRoot(make) {
  const u = vxK(), V = make(0), { nx, ny, nz, c } = V, wide = i => { let a = ny, b = -1; for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) if (c[(k * ny + j) * nx + i]) { a = Math.min(a, j); b = Math.max(b, j); break; } return b < 0 ? 0 : b - a + 1; };
  let i = nx - 1; while (i > 0 && !wide(i)) i--; const tip = i; while (i > 0 && wide(i) <= (tip - i < 10 * u ? 10 * u : 5 * u)) i--; const L = (tip - i) * VX_RES; if (L < 1.4) return null;
  return { back: Math.round(clamp(L * .16, .2, .6) / VX_RES), root: i + 1 };
}
/* a gun with several barrels: at rest, then those on the left run back, then those on the right. Barrels start at x0 and lie beyond y0 of the middle */
function rapidSet(make, x0, y0 = 0) {
  const s = vxSet(p => { const V = make(0), f = Math.round(p * 3), { nx, ny, nz, c } = V; if (!f) return V; const i0 = Math.round((x0 - V.x0) / VX_RES), q = 3 * vxK();
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) { const y = V.y0 + (j + .5) * VX_RES; if (Math.abs(y) < y0 || (y < 0) !== (f === 1)) continue; const o = (k * ny + j) * nx; for (let i = i0; i < nx; i++) c[o + i] = i + q < nx ? c[o + i + q] : 0; } return V; }, 3); s.rapid = true; return s;
}
const stepSet = (make, n) => vxSet(p => make(Math.round(p * n)), n);   // a model made at n numbered stages
/* a launcher box level, and in steps up to a (radians) */
function tipSet(make, a, n = 5) { const Ks = {}; const s = vxSet(p => { const q = Math.round(p * n); if (!q) return make(0); const g = vxK(); let K = Ks[g]; if (!K) { K = Ks[g] = vxSkin(vxWorn(make(0), 'veh')); K.cz = 12 * g; } return vxTip(K, q / (n - 1) * a); }, n); s.tip = true; return s; }
/* what is left of a position with no vehicle: a burnt tripod, split crates, a tube and tins thrown about */
function vxCampWreck() {
  const V = new Vox(-2.2, 2.2, -2, 2, 1.2), A = VXC.olive, W = VXC.wood;
  V.box(-1.6, -.7, -1.2, -.5, 0, .5, W).box(-1.5, -.8, -1.1, -.6, .4, .6, 0).box(.5, 1.4, .8, 1.4, 0, .4, A).box(-.4, .3, 1.2, 1.7, 0, .3, W).box(1.2, 1.7, -1.3, -.9, 0, .4, A);
  V.fill(-1.2, 1.5, -.6, .8, 0, .5, (x, y, z) => Math.abs(y - .1 - x * .4) < .16 && z < .35, VXC.metal); V.fill(-.8, .9, -1.1, .9, 0, .4, (x, y, z) => Math.abs(y + x * .9) < .1 && z < .3, VXC.steel); return V;
}
const towerWreck = t => { const k = vehKey(t), v = SPR.veh[k === 'abrams' && t.level >= 5 ? 'abramsA1' : k]; return t.type !== 'trench' && v && v.wreck || SPR.campW; };
