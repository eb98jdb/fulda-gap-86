// ---------------------------------------------------------------------------
// BLOCK MODELS OF TWO TUPOLEV BOMBERS (30 Dec 2026; rules in 07zzm_backfire.js). Measured from the plan drawings James asked for
// first: every number here is in metres from the middle of the real aircraft, nose to the right. MET is how many of those metres go
// to one metre of blocks, so that a 54 m aircraft is not half a billion blocks; BOMB_UP brings the picture back to size.
//   Tu-22M3  42.46 m long; span 34.28 m at 20 degrees, 23.3 m at 65
//   Tu-160   54.1 m long; span 55.7 m at 20 degrees, 35.6 m at 65
//   Kh-22    11.3 m long, 3 m across the wings
// ---------------------------------------------------------------------------
const MET = 2.2, metAir = (w, h, top) => new Air(w, h, top, 99, 1, VX_PPM / MET);
const TUPC = { grey: rgba(170, 178, 182), dark: rgba(120, 128, 132), radome: rgba(206, 208, 202), white: rgba(228, 230, 226), shade: rgba(204, 208, 206), hot: rgba(104, 98, 92), hotD: rgba(64, 60, 58), kh: rgba(214, 216, 210), red: rgba(188, 48, 38) };
/* a wing panel turned about its pivot: given at the sweep it was measured at, wanted at another; the turn is in radians, tip going aft */
const swung = (P, [px, py], deg) => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return P.map(([x, y]) => [px + (x - px) * c - (y - py) * s, py + (x - px) * s + (y - py) * c]); };

/* a hatch or a panel: a thin line round it, on both sides */
const hatch = (A, x0, x1, y0, y1, q = .14) => { for (const s of [-1, 1]) A.paint(x0 - .1, x1 + .1, Math.min(s * y0, s * y1) - .1, Math.max(s * y0, s * y1) + .1, (x, y, k) => Math.min(Math.abs(x - x0), Math.abs(x - x1)) < .12 || Math.min(Math.abs(Math.abs(y) - y0), Math.abs(Math.abs(y) - y1)) < .1 ? cdark(k, q) : 0); return A; };

/* Tu-22M3. sweep: 20 to 65; kh: how many Kh-22s still hang under the gloves (the right one goes first) */
const TU22_PIVOT = [-6, 6], TU22_WING = [[-4.3, 6.2], [-4.5, 6.9], [-8.1, 16.5], [-8.9, 17.1], [-9.85, 17.1], [-8.4, 5.2], [-6.6, 4.9]];
const airTu22m = (sweep, kh = 0) => () => {
  const A = metAir(45, 37, 12), g = airGrey(TUPC.grey, 81, 2.6, 1.7), g2 = airGrey(rgba(158, 167, 172), 82, 3, 2), D = TUPC.dark, W = swung(TU22_WING, TU22_PIVOT, sweep - 20), at = (x, y) => swung([[x, y]], TU22_PIVOT, sweep - 20)[0];
  if (kh) for (const s of kh > 1 ? [-1, 1] : [-1]) { khShape(A, -.6, s * 4.1, .2); A.box(-5, .6, s * 4.1 - .16, s * 4.1 + .16, 1.1, 2, D); }
  /* tailplane, glove and the panel that swings */
  A.wing([[-12.9, 2], [-18, 5.3], [-18.9, 5.62], [-21.1, 5.62], [-18.2, 1.6]], 2.3, .4, g2);
  A.wing([[1.7, 2.4], [-4.4, 6.7], [-5.4, 6.95], [-7.6, 5.5], [-8.9, 4.6], [-8.9, 2.2]], 1.9, .55, g).wing(W, 2, .36, g2);
  /* the flat-sided body round the two engines, the long fuselage ahead of it, intakes standing off its sides */
  A.body([[-18, 1.68, 1.3, 3.75], [-13, 2.24, 1.1, 3.9], [-9, 2.45, 1, 3.95], [-2, 2.7, 1, 3.95], [1.7, 2.74, 1, 3.9]], g, 0, 5);
  A.body([[-2, 1.5, 1, 4.1], [9.6, 1.28, 1, 4.1], [14.1, 1.12, 1.1, 3.75], [16.9, 1, 1.25, 3.2], [18.9, .72, 1.5, 2.75], [21.3, .06, 1.95, 2.15]], g, 0, 2.3);
  for (const s of [-1, 1]) { A.box(1.4, 7.6, Math.min(s * 1.5, s * 2.76), Math.max(s * 1.5, s * 2.76), 1.1, 3.75, g).box(7.6, 7.85, Math.min(s * 1.62, s * 2.66), Math.max(s * 1.62, s * 2.66), 1.3, 3.6, AIRC.black).box(7.3, 7.86, Math.min(s * 1.5, s * 2.76), Math.max(s * 1.5, s * 2.76), 3.6, 3.8, D); }
  /* dorsal fairing growing into the fin, the gun under its foot */
  A.body([[-19.7, .42, 3.4, 5.3], [-12.5, .62, 3.4, 5.6], [-7, .48, 3.4, 4.9], [-1.4, .08, 3.4, 4.1]], g, 0, 2.2).fin(-12.6, -19.6, -18.9, -21.2, 0, 5, 10.1, g2, 0, .42);
  A.body([[-20.1, .34, 3.7, 4.6], [-19, .46, 3.5, 5]], D).box(-21, -20, -.12, .12, 4, 4.24, AIRC.black);
  airPipe(A, -17.7, .86, 2.5, .76, 1.1);
  A.dome(13.5, 0, .85, .8, 3.4, 4.35, (x, y) => Math.abs(y) < .1 || Math.abs(x - 13.5) < .09 ? D : x > 13.3 ? AIRC.glass : g(x, y));
  /* paint and plates */
  A.paint(17.4, 21.4, -1, 1, () => TUPC.radome).paint(-16.4, -11.8, -.7, .7, (x, y, k) => x < -12.2 && x > -14 ? cdark(k, .2) : 0);
  for (const [a, b] of [[9.6, 11], [11.4, 12.5]]) hatch(A, a, b, .1, .92, .16); hatch(A, 3, 4.4, 1.7, 2.5, .12); hatch(A, -12, -10.4, .9, 1.7, .1); hatch(A, -7.4, -6, 1.4, 2.2, .1);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) for (const y of [2, 2.4]) A.paint(-1.8 + i * .55, -1.45 + i * .55, s * y - .14, s * y + .14, () => D);   /* blow-in doors behind the intakes */
  A.seam(-9, 0, -9, 2.4, .16, .2).seam(-13, 0, -13, 2.2, .16, .2).seam(1.7, 0, 1.7, 2.7, .2, .2).seam(5, 1.5, 5, 2.7, .14, .16).seam(7, 0, 7, 1.2, .14, .16).seam(16, 0, 16, 1, .2, .18).seam(-5, .7, -5, 2.6, .12, .16).seam(-16, .5, -16, 1.8, .14, .16);
  A.seam(-4.2, 3, -5.6, 6.6, .16, .18).seam(-7.4, 2.6, -7.4, 5.2, .2, .2).seam(...at(-6.4, 6.6), ...at(-9, 16.6), .2, .2).seam(...at(-5.6, 7), ...at(-8.6, 16.4), .1, .16).seam(-15, 2.4, -19.9, 5.3, .16, .18);
  for (const y of [7.4, 9.6, 11.8, 14]) A.seam(...at(-6.6 - (y - 6) * .22, y), ...at(-8.5 - (y - 6) * .1, y), .16, .16);
  A.box(...(p => [p[0] - .7, p[0] + 1.6])([-5.4]), 6.3, 6.42, 2.4, 2.95, D).box(-6.1, -3.8, -6.42, -6.3, 2.4, 2.95, D);   /* the fence at the knuckle */
  A.soot(-15, -18, .86, .8, .7).soot(-19.4, -21, 0, .5, .6).nav(...at(-8.8, 16.7)).dash(-7.6, 3, -7.6, 5, rgba(170, 70, 56)).stars(...at(-7.6, 12), .95).star(-19, 4, .5);
  return A.V;
};
/* Kh-22: a small swept-wing aircraft without a pilot; x and y of its middle, z of its belly */
function khShape(A, x, y, z) {
  const c = TUPC.kh, f = (P) => { for (const s of [-1, 1]) { const Q = P.map(([u, v]) => [x + u, y + v * s]), xs = Q.map(q => q[0]), ys = Q.map(q => q[1]); A.fill(Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys), z + .4, z + .62, (a, b) => inPoly(a, b, Q), c); } };
  A.body([[x - 5.65, .34, z + .1, z + .84], [x - 4.6, .46, z, z + .94], [x + 3, .46, z, z + .94], [x + 4.6, .3, z + .16, z + .78], [x + 5.65, .03, z + .4, z + .5]], (u) => u > x + 3.9 ? rgba(120, 124, 118) : c, y);
  f([[1.6, .4], [-2.4, 1.5], [-3.1, 1.5], [-3.1, .4]]); f([[-4.1, .4], [-5.2, 1.05], [-5.7, 1.05], [-5.6, .4]]);
  return A.fill(x - 5.8, x - 4, y - .12, y + .12, z + .8, z + 1.9, (u, v, w) => u < x - 4 - (w - z - .8) * 1.1, c);
}
const airKh22 = () => { const A = metAir(12.4, 4, 3); khShape(A, 0, 0, .4); (A.V.pipes = A.V.pipes || []).push([-5.7, 0, .4]); return A.paint(-1, -.7, -.6, .6, () => TUPC.red).paint(2.2, 2.4, -.6, .6, () => TUPC.red).seam(-3.6, 0, -3.6, .5, .3, .16).V; };

/* Tu-160, the prototype. One white shape from nose to engines: the fuselage swells into the wing without a line between them */
const TU160_PIVOT = [-1.1, 7.17], TU160_WING = [[.5, 7.2], [.8, 8.5], [-10.5, 25], [-12, 25.6], [-13.42, 25.3], [-5.25, 6.5], [-2.4, 6]];   // as drawn, at 35 degrees
const airTu160 = sweep => () => {
  const A = metAir(56, 58, 13), w = airGrey(TUPC.white, 83, 3.4, 2.2), w2 = airGrey(rgba(216, 219, 216), 84, 4, 2.4), D = rgba(150, 154, 152), W = swung(TU160_WING, TU160_PIVOT, sweep - 35), at = (x, y) => swung([[x, y]], TU160_PIVOT, sweep - 35)[0];
  A.wing(W, 2, .4, w2);
  /* the fixed wing, swelling smoothly into the body: its edge at each x, and a height that falls away toward it */
  const G = [[18, .9], [15.9, 1.15], [10.56, 2.65], [7.4, 4.3], [4.22, 6.3], [.8, 8.45], [-1.2, 8.3], [-2.2, 7.6], [-5.2, 6.4]], edge = x => { let i = 0; while (i < G.length - 2 && x < G[i + 1][0]) i++; const [p, q] = [G[i], G[i + 1]]; return lerp(p[1], q[1], clamp((x - p[0]) / (q[0] - p[0]), 0, 1)); };
  A.fill(-5.2, 18, -8.5, 8.5, 1.5, 4.6, (x, y, z) => { const e = edge(x), f = Math.abs(y) / e; if (f > 1) return false; const q = 1 - f, t = clamp((x + 5.4) / 3, .35, 1); return z <= 2.35 + 2.1 * t * q ** 1.25 && z >= 1.5 + .4 * f; }, w);
  A.body([[-27.05, .08, 3, 3.4], [-23.6, .5, 2.7, 4.1], [-18.4, 1.29, 2.2, 4.5], [-9, 2.85, 1.5, 4.6], [-3, 2.5, 1.3, 4.7], [6, 1.6, 1.2, 4.8], [14, 1.3, 1.2, 4.8], [18.6, 1.2, 1.2, 4.7], [20.6, 1.02, 1.3, 4], [23.6, .7, 1.5, 3.1], [27.05, .05, 2, 2.2]], w, 0, 2.2);
  /* two engines side by side in a box under each wing root, their petals bare metal */
  A.pair(4.83, [[-10.1, 1.66, .5, 2.5], [-5, 1.72, .3, 2.7], [3.4, 1.72, .3, 2.4]], w2, 6); for (const y of [3.98, 5.68]) airPipe(A, -10.9, y, 1.5, .8, 1.1); for (const s of [-1, 1]) A.pair(4.83 + s * .85, [[-11, .82, .7, 2.3], [-10, .84, .6, 2.4]], (x, y) => (Math.floor((y + 40) * 4) & 1) ? TUPC.hot : TUPC.hotD, 3).pair(2.95, [[-8.4, .05, 2, 2.6], [-5, .42, 2, 3.4], [-1.8, .05, 2, 2.8]], w2);
  A.body([[-19, .34, 4.2, 6.6], [-17.4, .36, 4.2, 6.2], [-7.2, .06, 4.2, 4.75]], w, 0, 2).fin(-17.1, -23.5, -22, -23.6, 0, 4, 11.8, w2, 0, .42);
  A.wing([[-17.6, .1], [-23.9, 6.55], [-25, 6.75], [-25.6, 6.6], [-23.5, .2]], 6.2, .42, w2).body([[-25.8, .06, 6.2, 6.5], [-22, .34, 6, 6.8], [-17.2, .1, 6.1, 6.6]], w2);
  if (sweep > 55) for (const s of [-1, 1]) A.fin(-2.6, -5.4, -4.2, -5.6, s * 6.35, 2.2, 4, w2, 0, .16);   /* swept right back, the inner flap stands up as a fence */
  A.glass(18.9, 21, .8, 4, 4.75, .8, D).paint(23.8, 27.2, -1, 1, (x, y, k) => cdark(k, .09)).paint(26.9, 27.3, -.2, .2, () => AIRC.dk);
  hatch(A, 14.2, 15.4, .4, 1, .1); hatch(A, 9.4, 11, .4, 1.1, .08); hatch(A, -13, -10.6, .5, 1.5, .08); hatch(A, 1, 3, 2.4, 4, .07);
  A.seam(18.6, 0, 18.6, 1.2, .14, .18).seam(12, 0, 12, 2.2, .12, .18).seam(4.2, 0, 4.2, 6, .1, .18).seam(-3.4, 1, -3.4, 7, .14, .2).seam(-9, 0, -9, 2.6, .14, .2).seam(-14, 0, -14, 2, .12, .18).seam(-18.8, .5, -18.8, 1.2, .14, .18).seam(10, 2.2, 1.2, 7.6, .1, .18).seam(-8, 3.2, -8, 6.4, .12, .18);
  A.seam(...at(-3.4, 8), ...at(-12.6, 24.6), .16, .2).seam(...at(-.6, 9), ...at(-11.2, 24.6), .1, .16); for (const y of [11, 14.4, 17.8, 21.2]) A.seam(...at(-1.7 - (y - 8) * .56, y), ...at(-5.6 - (y - 7) * .42, y), .12, .16);
  A.seam(-21.6, .5, -24.8, 6.2, .12, .18); for (const x of [16, 12.8, 7, -1]) A.dome(x, 0, .3, .3, 4.6, 5.1, D);
  A.soot(-8, -10, 4.83, 1.6, .35).nav(...at(-11.8, 25)).stars(...at(-7.6, 16.6), 1.25).box(24.6, 27.8, -.05, .05, 2.05, 2.15, AIRC.dk);
  return A.V;
};
function bomberInstall() {
  const K = KEPT.tup = KEPT.tup || { sets: { tu22m: bankSet(airTu22m(65), { shadowA: 70, soft: 3 }), tu22m2: bankSet(airTu22m(30, 2), { shadowA: 70, soft: 3 }), tu22m1: bankSet(airTu22m(30, 1), { shadowA: 70, soft: 3 }), tu22m0: bankSet(airTu22m(45), { shadowA: 70, soft: 3 }), tu160: bankSet(airTu160(65), { shadowA: 60, soft: 3 }), tu160a: bankSet(airTu160(35), { shadowA: 60, soft: 3 }), tu160b: bankSet(airTu160(50), { shadowA: 60, soft: 3 }), kh22: vxSet(airKh22, 1, { fin: 'air' }) } };
  Object.assign(SPR, K.sets);
}
