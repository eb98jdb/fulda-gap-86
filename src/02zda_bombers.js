// ---------------------------------------------------------------------------
// BLOCK MODELS OF TWO TUPOLEV BOMBERS (30 Dec 2026; rules in 07zzp_backfire.js). Measured from the plan drawings James asked for
// first: every number here is in metres from the middle of the real aircraft, nose to the right, in the same scale as every other
// aircraft (MET: 1 is true size).
//   Tu-22M3  42.46 m long; span 34.28 m at 20 degrees, 23.3 m at 65
//   Tu-160   54.1 m long; span 55.7 m at 20 degrees, 35.6 m at 65
//   Kh-22    11.3 m long, 3 m across the wings
//   Kh-15    4.78 m long, .455 m thick; three tail fins, .92 m over their tips and .8 m seen from above (31 Dec)
// ---------------------------------------------------------------------------
const MET = 1, metAir = (w, h, top) => new Air(w, h, top, 99, 1, VX_PPM / MET);
const TUPC = { grey: rgba(170, 178, 182), dark: rgba(120, 128, 132), radome: rgba(206, 208, 202), white: rgba(206, 209, 207), shade: rgba(204, 208, 206), hot: rgba(104, 98, 92), hotD: rgba(64, 60, 58), kh: rgba(214, 216, 210), red: rgba(188, 48, 38) };
/* a wing panel turned about its pivot: given at the sweep it was measured at, wanted at another; the turn is in radians, tip going aft */
const swung = (P, [px, py], deg) => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return P.map(([x, y]) => [px + (x - px) * c - (y - py) * s, py + (x - px) * s + (y - py) * c]); };

/* a hatch or a panel: a thin line round it, on both sides */
/* seams as narrow as the real ones from close to, and one dot wide from further off; wing-tip lamps the same; a row of cockpit panes */
const tupSeams = A => { const seam = A.seam; A.seam = function (x0, y0, x1, y1, q = .2) { return seam.call(this, x0, y0, x1, y1, vxClose() ? q * 1.25 : q, vxClose() ? .02 : .16); }; return A; };
const tupNav = (A, x, y) => { const r = vxClose() ? .17 : .22; for (const s of [-1, 1]) A.paint(x - r * 1.8, x + r * 1.8, s * y - r, s * y + r, (X, Y) => Math.hypot((X - x) / 1.8, Y - s * y) <= r ? s < 0 ? rgba(214, 62, 50) : rgba(66, 176, 110) : 0); return A; };
const panes = (A, x0, x1, hw, rake, cuts, fr) => A.paint(x0 - rake * hw, x1, -hw, hw, (x, y) => { const v = Math.abs(y), a = x0 - rake * v, b = x1 - rake * v; if (x < a || x > b) return 0; const e = vxClose() ? .05 : .11; return cuts.some(q => Math.abs(v - q) < e) || x - a < e || b - x < e ? fr : y < -.1 && y > -hw * .55 && x > (a + b) / 2 ? AIRC.glint : AIRC.glass; });
const hatch = (A, x0, x1, y0, y1, q = .14) => { for (const s of [-1, 1]) A.paint(x0 - .1, x1 + .1, Math.min(s * y0, s * y1) - .1, Math.max(s * y0, s * y1) + .1, (x, y, k) => Math.min(Math.abs(x - x0), Math.abs(x - x1)) < .12 || Math.min(Math.abs(Math.abs(y) - y0), Math.abs(Math.abs(y) - y1)) < .1 ? cdark(k, q) : 0); return A; };

/* Tu-22M3. sweep: 20 to 65; kh: how many Kh-22s still hang under the gloves (the right one goes first) */
const TU22_PIVOT = [-6, 6], TU22_WING = [[-4.3, 6.2], [-4.5, 6.9], [-8.1, 16.5], [-8.9, 17.1], [-9.85, 17.1], [-8.4, 5.2], [-6.6, 4.9]];
const airTu22m = (sweep, kh = 0) => () => {
  const A = tupSeams(metAir(45, 37, 12)), g = airGrey(TUPC.grey, 81, 2.6, 1.7), g2 = airGrey(rgba(158, 167, 172), 82, 3, 2), D = TUPC.dark, W = swung(TU22_WING, TU22_PIVOT, sweep - 20), at = (x, y) => swung([[x, y]], TU22_PIVOT, sweep - 20)[0];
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
  /* the cabin roof is metal: a raked windscreen across the front of it, and a side window by each of the four seats */
  A.dome(12.6, 0, 2.3, .86, 3.5, 4.3, g); panes(A, 13.9, 14.75, .82, .7, [0, .42], D);
  /* paint and plates */
  A.paint(17.4, 21.4, -1, 1, () => TUPC.radome).paint(-16.4, -11.8, -.7, .7, (x, y, k) => x < -12.2 && x > -14 ? cdark(k, .2) : 0);
  for (const [a, b] of [[9.6, 11], [11.4, 12.5]]) hatch(A, a, b, .1, .92, .16); hatch(A, 3, 4.4, 1.7, 2.5, .12); hatch(A, -12, -10.4, .9, 1.7, .1); hatch(A, -7.4, -6, 1.4, 2.2, .1);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) for (const y of [2, 2.4]) A.paint(-1.8 + i * .55, -1.45 + i * .55, s * y - .14, s * y + .14, () => D);   /* blow-in doors behind the intakes */
  A.seam(-9, 0, -9, 2.4, .16, .2).seam(-13, 0, -13, 2.2, .16, .2).seam(1.7, 0, 1.7, 2.7, .2, .2).seam(5, 1.5, 5, 2.7, .14, .16).seam(7, 0, 7, 1.2, .14, .16).seam(16, 0, 16, 1, .2, .18).seam(-5, .7, -5, 2.6, .12, .16).seam(-16, .5, -16, 1.8, .14, .16);
  A.seam(-4.2, 3, -5.6, 6.6, .16, .18).seam(-7.4, 2.6, -7.4, 5.2, .2, .2).seam(...at(-6.4, 6.6), ...at(-9, 16.6), .2, .2).seam(...at(-5.6, 7), ...at(-8.6, 16.4), .1, .16).seam(-15, 2.4, -19.9, 5.3, .16, .18);
  for (const y of [7.4, 9.6, 11.8, 14]) A.seam(...at(-6.6 - (y - 6) * .22, y), ...at(-8.5 - (y - 6) * .1, y), .16, .16);
  A.box(...(p => [p[0] - .7, p[0] + 1.6])([-5.4]), 6.3, 6.42, 2.4, 2.95, D).box(-6.1, -3.8, -6.42, -6.3, 2.4, 2.95, D);   /* the fence at the knuckle */
  tupNav(A, ...at(-8.75, 16.8));
  for (const s of [-1, 1]) for (const x of [11.9, 13.1]) A.paint(x - .3, x + .3, s * .86 - .13, s * .86 + .13, () => AIRC.glass);
  A.soot(-18, -14.6, .86, .95, .42).soot(-19.4, -21, 0, .5, .6).stars(...at(-7.6, 12), .95).star(-19, 4, .5);
  A.V.pipes = A.V.pipes.map(TUPP); return A.V;
};
/* Kh-22: a small swept-wing aircraft without a pilot; x and y of its middle, z of its belly */
function khShape(A, x, y, z) {
  const c = TUPC.kh, f = (P) => { for (const s of [-1, 1]) { const Q = P.map(([u, v]) => [x + u, y + v * s]), xs = Q.map(q => q[0]), ys = Q.map(q => q[1]); A.fill(Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys), z + .4, z + .62, (a, b) => inPoly(a, b, Q), c); } };
  A.body([[x - 5.65, .34, z + .1, z + .84], [x - 4.6, .46, z, z + .94], [x + 3, .46, z, z + .94], [x + 4.6, .3, z + .16, z + .78], [x + 5.65, .03, z + .4, z + .5]], (u) => u > x + 3.9 ? rgba(120, 124, 118) : c, y);
  f([[1.6, .4], [-2.4, 1.5], [-3.1, 1.5], [-3.1, .4]]); f([[-4.1, .4], [-5.2, 1.05], [-5.7, 1.05], [-5.6, .4]]);
  return A.fill(x - 5.8, x - 4, y - .12, y + .12, z + .8, z + 1.9, (u, v, w) => u < x - 4 - (w - z - .8) * 1.1, c);
}
const airKh22 = () => { const A = metAir(12.4, 4, 3); khShape(A, 0, 0, .4); (A.V.pipes = A.V.pipes || []).push([-5.7, 0, .4]); return A.paint(-1, -.7, -.6, .6, () => TUPC.red).paint(2.2, 2.4, -.6, .6, () => TUPC.red).seam(-3.6, 0, -3.6, .5, .3, .16).V; };

/* Kh-15: a pointed tube with no wings. A cable duct runs down its back to the upper fin; the other two fins stand out and down */
const airKh15 = () => {
  const A = metAir(5.6, 1.8, 1.5), g = airGrey(TUPC.kh, 85, 3, 2), z = .5, r = .228, F = [[-1.72, .2], [-1.88, .3], [-1.98, .4], [-2.24, .4], [-2.26, .2]];
  for (const s of [-1, 1]) A.fill(-2.3, -1.7, Math.min(s * .15, s * .42), Math.max(s * .15, s * .42), .2, .5, (x, y, k) => inPoly(x, Math.abs(y), F) && Math.abs(k - (.46 - Math.abs(y) * .5)) < .09, TUPC.dark);
  A.body([[-2.39, .19, z - .19, z + .19], [-2.2, r, z - r, z + r], [1.05, r, z - r, z + r], [1.44, .21, z - .21, z + .21], [1.8, .175, z - .17, z + .17], [2.1, .13, z - .12, z + .12], [2.3, .09, z - .08, z + .08], [2.45, .05, z - .05, z + .05]], g);
  A.fill(-2.36, 1.06, -.08, .08, z + .16, z + .31, null, TUPC.shade).fill(-2.27, -1.75, -.05, .05, z + .2, z + .69, (x, y, k) => x < -1.72 - (k - z - .2) * .55, TUPC.dark);
  A.paint(1.44, 2.6, -.3, .3, () => rgba(92, 90, 84)); for (const x of [.16, -.86]) A.paint(x - .05, x + .05, -.3, .3, (u, v, k) => cdark(k, .16)); A.paint(1.0, 1.1, -.3, .3, () => TUPC.red);
  (A.V.pipes = A.V.pipes || []).push([-2.4, 0, .19]); return A.V;
};

/* Tu-160, the prototype. One white shape from nose to engines: the fuselage swells into the wing without a line between them */
const TU160_PIVOT = [-1.1, 7.17], TU160_WING = [[.5, 7.2], [.8, 8.5], [-10.5, 25], [-12, 25.6], [-13.42, 25.3], [-5.25, 6.5], [-2.4, 6]];   // as drawn, at 35 degrees
const airTu160 = sweep => () => {
  const A = tupSeams(metAir(56, 58, 13)), w = airGrey(TUPC.white, 83, 3.4, 2.2), w2 = airGrey(rgba(194, 198, 197), 84, 4, 2.4), D = rgba(150, 154, 152), W = swung(TU160_WING, TU160_PIVOT, sweep - 35), at = (x, y) => swung([[x, y]], TU160_PIVOT, sweep - 35)[0];
  A.wing(W, 2, .4, w2);
  /* the fixed wing, swelling smoothly into the body: its edge at each x, and a height that falls away toward it */
  const G = [[18, .9], [15.9, 1.15], [10.56, 2.65], [7.4, 4.3], [4.22, 6.3], [.8, 8.45], [-1.2, 8.3], [-2.2, 7.6], [-5.2, 6.4]], edge = x => { let i = 0; while (i < G.length - 2 && x < G[i + 1][0]) i++; const [p, q] = [G[i], G[i + 1]]; return lerp(p[1], q[1], clamp((x - p[0]) / (q[0] - p[0]), 0, 1)); };
  A.fill(-5.2, 18, -8.5, 8.5, 1.5, 4.6, (x, y, z) => { const e = edge(x), f = Math.abs(y) / e; if (f > 1) return false; const q = 1 - f, t = clamp((x + 5.4) / 3, .35, 1); return z <= 2.35 + 2.1 * t * q ** 1.25 && z >= 1.5 + .4 * f; }, w);
  A.body([[-27.05, .08, 3, 3.4], [-23.6, .5, 2.7, 4.1], [-18.4, 1.29, 2.2, 4.5], [-9, 2.85, 1.5, 4.6], [-3, 2.5, 1.3, 4.7], [6, 1.6, 1.2, 4.8], [14, 1.3, 1.2, 4.8], [18.6, 1.2, 1.2, 4.7], [20.6, 1.02, 1.3, 4], [23.6, .7, 1.5, 3.1], [26.3, .05, 2, 2.2]], w, 0, 2.2);
  /* two engines side by side in a box under each wing root, their petals bare metal */
  A.pair(4.83, [[-10.1, 1.66, .5, 2.5], [-5, 1.72, .3, 2.7], [3.4, 1.72, .3, 2.4]], w2, 6); for (const y of [3.98, 5.68]) airPipe(A, -10.9, y, 1.5, .8, 1.1); for (const s of [-1, 1]) A.pair(4.83 + s * .85, [[-11, .82, .7, 2.3], [-10, .84, .6, 2.4]], (x, y) => (Math.floor((y + 40) * 4) & 1) ? TUPC.hot : TUPC.hotD, 3).pair(2.95, [[-8.4, .05, 2, 2.6], [-5, .42, 2, 3.4], [-1.8, .05, 2, 2.8]], w2);
  A.body([[-19, .34, 4.2, 6.6], [-17.4, .36, 4.2, 6.2], [-7.2, .06, 4.2, 4.75]], w, 0, 2).fin(-17.1, -23.5, -22, -23.6, 0, 4, 11.8, w2, 0, .42);
  A.wing([[-17.6, .1], [-23.9, 6.55], [-25, 6.75], [-25.6, 6.6], [-23.5, .2]], 6.2, .42, w2).body([[-25.8, .06, 6.2, 6.5], [-22, .34, 6, 6.8], [-17.2, .1, 6.1, 6.6]], w2);
  if (sweep > 55) for (const s of [-1, 1]) A.fin(-2.6, -5.4, -4.2, -5.6, s * 6.35, 2.2, 4, w2, 0, .16);   /* swept right back, the inner flap stands up as a fence */
  A.dome(19.4, 0, 2.2, .84, 3.9, 4.75, w); panes(A, 20.3, 21.2, .86, .75, [0, .32, .64], D); A.paint(23.8, 27.2, -1, 1, (x, y, k) => cdark(k, .09)).paint(26.9, 27.3, -.2, .2, () => AIRC.dk);
  hatch(A, 14.2, 15.4, .4, 1, .1); hatch(A, 9.4, 11, .4, 1.1, .08); hatch(A, -13, -10.6, .5, 1.5, .08); hatch(A, 1, 3, 2.4, 4, .07);
  A.seam(18.6, 0, 18.6, 1.2, .14, .18).seam(12, 0, 12, 2.2, .12, .18).seam(4.2, 0, 4.2, 6, .1, .18).seam(-3.4, 1, -3.4, 7, .14, .2).seam(-9, 0, -9, 2.6, .14, .2).seam(-14, 0, -14, 2, .12, .18).seam(-18.8, .5, -18.8, 1.2, .14, .18).seam(10, 2.2, 1.2, 7.6, .1, .18).seam(-8, 3.2, -8, 6.4, .12, .18);
  A.seam(...at(-3.4, 8), ...at(-12.6, 24.6), .16, .2).seam(...at(-.6, 9), ...at(-11.2, 24.6), .1, .16); for (const y of [11, 14.4, 17.8, 21.2]) A.seam(...at(-1.7 - (y - 8) * .56, y), ...at(-5.6 - (y - 7) * .42, y), .12, .16);
  A.seam(-21.6, .5, -24.8, 6.2, .12, .18); for (const x of [16, 12.8, 7, -1]) A.dome(x, 0, .3, .3, 4.6, 5.1, D);
  tupNav(A, ...at(-11.8, 25.1));
  A.soot(-8, -10, 4.83, 1.6, .35).stars(...at(-7.6, 16.6), 1.25).box(26.1, 27.05, -.05, .05, 2.05, 2.15, AIRC.dk);
  A.V.pipes = A.V.pipes.map(TUPP); return A.V;
};
/* ext: how far each model reaches from its middle, given here so that none has to be built while the game starts */
const TUPP = p => p.map(v => v * VX_PPM);   /* metres to picture dots, as the flames are drawn */
function bomberInstall() {
  const K = KEPT.tup = KEPT.tup || { sets: { tu22m: bankSet(airTu22m(65), { shadowA: 70, soft: 3, ext: 29.13 }), tu22m2: bankSet(airTu22m(30, 2), { shadowA: 70, soft: 3, ext: 29.13 }), tu22m1: bankSet(airTu22m(30, 1), { shadowA: 70, soft: 3, ext: 29.13 }), tu22m0: bankSet(airTu22m(45), { shadowA: 70, soft: 3, ext: 29.13 }), tu160: bankSet(airTu160(65), { shadowA: 60, soft: 3, ext: 40.32 }), tu160a: bankSet(airTu160(35), { shadowA: 60, soft: 3, ext: 40.32 }), tu160b: bankSet(airTu160(50), { shadowA: 60, soft: 3, ext: 40.32 }), kh22: vxSet(airKh22, 1, { fin: 'air' }), kh15: vxSet(airKh15, 1, { fin: 'air' }) } };
  for (const k in K.sets) if (!k.startsWith('kh')) K.sets[k].pipes = k.startsWith('tu160') ? [[-12, -3.98, .8], [-12, 3.98, .8], [-12, -5.68, .8], [-12, 5.68, .8]].map(TUPP) : [[-18.8, -.86, .76], [-18.8, .86, .76]].map(TUPP);   /* where the flames start: known before a level picture is made, since both are first seen in a turn */
  Object.assign(SPR, K.sets);
}
