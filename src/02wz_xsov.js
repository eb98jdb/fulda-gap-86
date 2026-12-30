// ---------------------------------------------------------------------------
// BLOCK MODELS OF THE SOVIET EXPERIMENTAL UNITS (29 Dec 2026, 07zzj_xsov.js), at true size. Metres, from the middle of the hull
// for the tracked ones; the V-80 is in aircraft units (2.9 to the metre), nose to the right.
//   Stilet  the GMZ minelayer's chassis, hull about 7.8 x 3.1 m; the laser house is drawn from the two photographs there are
//   T-55AD  hull 6.2 x 3.27 m, 9.0 m with the gun, Drozd launchers either side of the turret, its electronics box behind
//   TOS-1   T-72 hull (6.95 x 3.59 m), thirty 220 mm tubes, 9.5 m over all
//   V-80    15.0 m long without its rotors, two 14.5 m rotors on one mast, wings 7.34 m
// ---------------------------------------------------------------------------
const XC = { g: rgba(98, 112, 66), g2: rgba(80, 94, 54), lt: rgba(126, 138, 88), dk: rgba(50, 58, 36), seam: rgba(38, 44, 28), scope: rgba(48, 66, 70), lens: rgba(120, 60, 130), lensL: rgba(236, 150, 214), ring: rgba(150, 150, 138), tube: rgba(132, 140, 96), mouth: rgba(20, 20, 18), rocket: rgba(196, 186, 150), navT: rgba(134, 156, 124), nav: rgba(92, 112, 84), nav2: rgba(74, 94, 70), red: rgba(168, 62, 46), box: rgba(108, 118, 82) };
const STILET_TOX = -1.15, T55_TOX = .05, TOS_TOX = .25;
const xLink = (ph, p = .17) => x => ((x / p + ph) % 1 + 1) % 1 < .5 ? VXC.trk : VXC.trkL;
// ---- 1K11 Stilet ----
function vxSTILETHull(ph = 0) {
  const V = new Vox(-4.05, 4.05, -1.65, 1.65, 2.6), cam = vxCamo([XC.g, XC.g2], .33, 301, [.66, .34]), link = xLink(ph);
  for (const s of [-1, 1]) {
    V.fill(-3.8, 3.8, s < 0 ? -1.55 : 1.1, s < 0 ? -1.1 : 1.55, 0, .95, (x, y, z) => z <= .95 - Math.max(0, Math.abs(x) - 3.2) * 1.2, link);
    V.box(-3.7, 3.5, s < 0 ? -1.55 : 1.1, s < 0 ? -1.1 : 1.55, .98, 1.08, cam);   // fenders, with tool boxes
    for (const [a, b] of s > 0 ? [[-3.4, -2.3], [.6, 1.7]] : [[-3.4, -2.6], [-.2, .9], [1.1, 1.7]]) V.box(a, b, s < 0 ? -1.5 : 1.2, s < 0 ? -1.2 : 1.5, 1.05, 1.35, (x, y) => Math.abs(x - (a + b) / 2) > (b - a) / 2 - .06 ? XC.dk : cam(x, y));
  }
  V.box(-3.85, 2.3, -1.15, 1.15, .3, 1.75, cam); V.slope(2.2, 3.9, -1.15, 1.15, .4, 2.3, 1.75, 3.85, .95, cam);   // high box hull, short sloped nose
  V.box(3.2, 3.3, -1.1, 1.1, 1.2, 1.32, XC.dk);
  /* driver front left with two periscopes, the engine beside and behind on the right under louvres, its exhaust through the right side */
  V.cyl('z', 1.75, -.6, 0, .36, 1.7, 1.86, XC.dk); V.cyl('z', 1.75, -.6, 0, .26, 1.8, 1.92, XC.lt); for (const y of [-.85, -.55]) V.box(2.15, 2.3, y, y + .2, 1.7, 1.92, XC.scope);
  V.box(.85, 2.2, 0, 1.05, 1.7, 1.82, (x, y) => y < .08 || y > .97 || x > 2.12 || x < .93 ? XC.dk : (Math.floor(x * 10 + .01) % 2) ? VXC.black : XC.g2); V.cyl('z', 1.5, .52, 0, .3, 1.8, 1.9, VXC.metal);
  V.box(.7, 1.5, 1.05, 1.3, 1.35, 1.65, VXC.metal); KIT.stain(V, .8, -1.4, 1.3, .3, .8);
  for (const s of [-1, 1]) { V.box(3.05, 3.2, s * .95 - .12, s * .95 + .12, 1.15, 1.5, VXC.lamp); V.box(3.2, 3.3, s * .95 - .2, s * .95 + .2, 1.15, 1.55, VXC.black); }
  V.cyl('z', STILET_TOX, 0, 0, 1.12, 1.7, 1.85, XC.dk);   // the ring the laser house turns on
  /* cables and coolant pipes from the generator at the back, a hatch, stowage */
  V.box(-3.7, -2.7, -.95, .95, 1.75, 1.95, (x, y) => (Math.floor(y * 10 + 40.01) % 3) === 0 ? VXC.black : XC.g2); for (const y of [-.25, .1]) V.box(-2.8, -2.2, y, y + .15, 1.75, 1.9, KITC.ropeD);
  KIT.cable(V, [[-3.2, -1.05], [-.5, -1.08], [1.2, -1.05], [2.5, -.95]]); KIT.links(V, 2.75, -.5, .4, 1.35); KIT.roll(V, 'y', -.9, .1, -3.75, 1.85, .14); KIT.code(V, 3.45, -.4, .8); KIT.line(V, .4, -1.1, .4, 1.1, .3);
  return V;
}
function vxSTILETTur() {
  const V = new Vox(-2.2, 2.4, -1.75, 1.75, 4.0), cam = vxCamo([XC.g, XC.g2], .33, 302, [.66, .34]);
  /* a tall house with cut corners, its roof falling a little to the back */
  const P = [[1.45, -.8], [1.45, .8], [1.05, 1.28], [-1.35, 1.28], [-1.85, .85], [-1.85, -.85], [-1.35, -1.28], [1.05, -1.28]];
  V.fill(-1.9, 1.5, -1.3, 1.3, 1.85, 3.2, (x, y, z) => inPoly(x, y, P) && z <= 3.2 + Math.min(0, x + .3) * .14 && Math.abs(y) <= 1.3 - Math.max(0, z - 2.8) * .6, cam);
  /* the front: a square armoured frame round the great lens, its two shutters folded out to the sides, and two small sights */
  V.box(1.35, 1.7, -.72, .72, 2.0, 3.0, XC.dk); V.cyl('x', 0, 0, 2.5, .62, 1.6, 1.95, XC.ring); V.cyl('x', 0, 0, 2.5, .54, 1.9, 2.1, XC.ring); V.fill(2.0, 2.4, -.46, .46, 2.04, 2.96, (x, y, z) => x < 2.38 - (y * y + (z - 2.5) ** 2) * 1.5, (x, y) => y < -.08 && y > -.26 && x > 2.12 ? XC.lensL : XC.lens);
  for (const s of [-1, 1]) V.fill(1.6, 2.2, s < 0 ? -1.55 : .7, s < 0 ? -.7 : 1.55, 2.0, 3.0, (x, y) => Math.abs((x - 1.65) - (Math.abs(y) - .7) * .5) < .11, XC.lt);
  for (const s of [-1, 1]) { V.box(1.1, 1.6, s * 1.0 - .18, s * 1.0 + .18, 2.5, 2.95, XC.dk); V.box(1.6, 1.7, s * 1.0 - .12, s * 1.0 + .12, 2.6, 2.88, s > 0 ? XC.scope : VXC.lamp); }
  /* roof: mirror housing under a raised round cover, the operator's cupola to the left behind it, louvres of the cooler across the back */
  V.cyl('z', .55, .25, 0, .6, 3.15, 3.32, XC.dk); V.cyl('z', .55, .25, 0, .5, 3.25, 3.4, (x, y) => Math.abs(y - .25) < .06 || Math.abs(x - .55) < .06 ? XC.dk : XC.lt);
  V.cyl('z', -.35, -.72, 0, .36, 3.05, 3.38, XC.dk); V.cyl('z', -.35, -.72, 0, .27, 3.3, 3.44, XC.lt); V.box(0, .12, -.85, -.6, 3.1, 3.36, XC.scope);
  V.box(-1.65, -.85, -.9, .9, 3.0, 3.16, (x, y) => Math.abs(y) > .8 ? XC.dk : (Math.floor(x * 10 + 30.01) % 2) ? VXC.black : XC.g2);
  for (const s of [-1, 1]) { V.box(-1.2, .8, s * 1.32 - .06, s * 1.32 + .06, 2.2, 2.4, XC.dk); KIT.rail(V, -.9, .4, s * 1.02, 3.0, XC.lt); }
  V.box(-2.1, -1.8, -.6, .6, 2.1, 2.7, XC.box); KIT.whip(V, -1.4, 1.0, -.7, .3); KIT.line(V, 1.0, -1.1, 1.0, 1.1, .3); KIT.line(V, -.72, -1.1, -.72, 1.1, .3); KIT.stain(V, -1.0, -1.8, .4, .5, .5);
  return V;
}
// ---- T-55AD ----
function vxT55Hull(ph = 0) {
  const V = new Vox(-3.75, 3.4, -1.75, 1.75, 1.8), cam = vxCamo([XC.nav, XC.nav2], .35, 311, [.68, .32]), link = xLink(ph, .14);
  for (const s of [-1, 1]) {
    V.fill(-3.1, 3.1, s < 0 ? -1.63 : 1.05, s < 0 ? -1.05 : 1.63, 0, .85, (x, y, z) => z <= .85 - Math.max(0, Math.abs(x) - 2.55) * 1.3, link);   // 0.58 m tracks
    V.box(-3.0, 2.95, s < 0 ? -1.63 : 1.05, s < 0 ? -1.05 : 1.63, .9, 1.0, cam);
    /* flat fuel tanks and boxes on the fenders, the exhaust on the left one */
    for (const [a, b, h] of s > 0 ? [[-2.4, -1.45, 1.3], [-1.35, -.5, 1.3], [.1, .7, 1.2], [1.1, 2.1, 1.3]] : [[-2.8, -2.45, 1.2], [-2.35, -1.6, 1.25], [-1.0, .15, 1.25], [.8, 1.9, 1.3]]) V.box(a, b, s < 0 ? -1.58 : 1.18, s < 0 ? -1.18 : 1.58, 1, h, (x, y) => Math.abs(x - (a + b) / 2) > (b - a) / 2 - .06 || Math.abs(x - (a + b) / 2) < .04 ? XC.dk : cam(x, y));
  }
  V.box(-3.05, 1.9, -1.08, 1.08, .2, 1.3, cam); V.slope(1.85, 3.1, -1.08, 1.08, .2, 1.9, 1.3, 3.1, .62, cam);
  V.slope(2.1, 2.95, -1.0, 1.0, .5, 2.1, 1.32, 2.95, .84, (x, y) => Math.abs(y) < .06 || Math.abs(x - 2.5) < .06 ? XC.dk : cam(x, y));   // the extra glacis plate
  V.cyl('z', 1.55, -.6, 0, .32, 1.25, 1.4, XC.dk); V.cyl('z', 1.55, -.6, 0, .23, 1.35, 1.46, XC.lt); V.box(1.85, 1.95, -.8, -.35, 1.25, 1.44, XC.scope);
  /* engine deck: a pair of mesh grilles side by side, a narrower one behind them on the left, hatches in front */
  const mesh = (x, y) => (Math.floor(x * 10 + 40.01) + Math.floor(y * 10 + 40.01)) & 1 ? VXC.black : XC.dk;
  for (const s of [-1, 1]) { V.box(-2.15, -1.7, s < 0 ? -.9 : .1, s < 0 ? -.1 : .9, 1.25, 1.38, mesh); V.box(-1.6, -1.2, s < 0 ? -.85 : .25, s < 0 ? -.25 : .85, 1.25, 1.36, (x, y) => x < -1.54 || x > -1.28 || Math.abs(Math.abs(y) - .55) > .24 ? XC.dk : cam(x, y)); }
  V.box(-2.65, -2.35, -.9, 0, 1.25, 1.38, mesh); V.box(-2.7, -2.3, .1, .9, 1.25, 1.36, (x, y) => x < -2.64 || x > -2.38 ? XC.dk : cam(x, y));
  V.box(-1.55, -1.05, -1.63, -1.1, 1, 1.22, (x) => (Math.floor(x * 10 + 40.01) & 1) ? VXC.black : VXC.metal); KIT.stain(V, -1.4, -2.6, -1.45, .3, .8);
  for (const s of [-1, 1]) V.cyl('y', -3.35, 0, 1.05, .28, s < 0 ? -1.15 : .35, s < 0 ? -.35 : 1.15, VXC.drum); V.cyl('y', -3.2, 0, 1.45, .12, -1.45, 1.45, VXC.wood);   // drums and log
  V.box(2.5, 2.65, .72, .95, 1.0, 1.4, VXC.lamp); V.box(2.5, 2.65, .5, .68, 1.0, 1.35, VXC.black);
  KIT.cable(V, [[-2.6, 1.0], [-.8, 1.03], [1.1, 1.0], [2.3, .7]]); KIT.links(V, 2.2, -.6, .2, 1.1); KIT.line(V, 1.0, -1.05, 1.0, 1.05, .3); KIT.line(V, -1.0, -1.05, -1.0, 1.05, .3); KIT.code(V, 2.9, -.4, .8);
  return V;
}
function vxT55Tur() {
  const V = new Vox(-2.0, 5.95, -1.7, 1.7, 3.2), cam = vxCamo([XC.navT, XC.nav], .35, 312, [.68, .32]);
  V.dome(0, 0, 1.3, 1.35, 1.25, 0, 2.2, 2.1, cam);   // the round cast turret
  V.box(.95, 1.35, -.4, .4, 1.45, 1.85, XC.dk); V.cyl('x', 0, .02, 1.68, .1, 1.2, 5.85, VXC.metal); V.cyl('x', 0, .02, 1.68, .15, 5.15, 5.7, XC.dk); V.box(5.75, 5.85, -.05, .1, 1.6, 1.75, VXC.black);   // 100 mm gun, its fume extractor right at the muzzle
  /* Drozd: four launch tubes each side in two pairs, splayed out, the radar box above them */
  for (const s of [-1, 1]) {
    V.box(-.25, .55, s * 1.24 - .14, s * 1.24 + .14, 1.45, 1.8, XC.dk);
    for (const [q, a] of [[0, .22], [1, .5]]) for (const z of [1.52, 1.78]) { const ca = Math.cos(a), sa = Math.sin(a) * s, x0 = .1 - q * .28, y0 = s * (1.2 + q * .16); V.fill(x0 - .4, x0 + 1.1, y0 - .9, y0 + .9, z - .1, z + .12, (x, y, k) => { const u = (x - x0) * ca + (y - y0) * sa, w = -(x - x0) * sa + (y - y0) * ca; return u >= -.1 && u <= .82 && Math.abs(w) <= .11; }, (x, y) => (x - x0) * ca + (y - y0) * sa > .7 ? XC.mouth : (x - x0) * ca + (y - y0) * sa > .6 ? XC.lt : XC.tube); }
    V.box(.2, .5, s * .98 - .16, s * .98 + .16, 1.95, 2.35, XC.box); V.box(.5, .6, s * .98 - .12, s * .98 + .12, 2.02, 2.3, XC.rocket);   // the millimetre-wave radar: a pale window looking forward
  }
  V.box(-1.95, -1.3, -.75, .75, 1.55, 2.1, (x, y) => Math.abs(y) > .66 || x < -1.86 || Math.abs(y) < .04 ? XC.dk : XC.box);   // its electronics at the back
  V.cyl('z', -.35, -.53, 0, .4, 1.9, 2.32, XC.dk); V.cyl('z', -.35, -.53, 0, .29, 2.25, 2.38, XC.lt); V.cyl('z', -.35, .5, 0, .36, 1.9, 2.25, XC.dk); V.cyl('z', -.35, .5, 0, .26, 2.2, 2.3, VXC.metal); V.box(-.25, .7, .6, .72, 2.3, 2.42, VXC.black);   // cupola left, loader's hatch and DShK right
  V.box(1.0, 1.25, .5, .8, 1.75, 2.15, VXC.black); V.box(1.25, 1.35, .53, .77, 1.8, 2.1, VXC.lamp); V.box(1.0, 1.75, -.16, .2, 1.85, 2.02, XC.box);   // Luna searchlight, and the rangefinder over the gun
  V.box(.35, .6, -.6, -.4, 2.0, 2.3, XC.dk); V.box(.6, .7, -.58, -.42, 2.05, 2.26, XC.scope); V.cyl('z', -.85, .1, 0, .15, 2.0, 2.2, VXC.metal);
  KIT.whip(V, -1.1, .7, -.7, .4); KIT.stain(V, .9, .3, 0, .3, .3);
  KIT.man(V, -.35, -.53, 2.3, { r: .26, h: rgba(30, 32, 40), b: rgba(40, 44, 58), pad: true });   // Naval Infantry black
  return V;
}
// ---- TOS-1 ----
function vxTOSHull(ph = 0) {
  const V = new Vox(-3.95, 3.6, -1.85, 1.85, 1.9), cam = vxCamo([XC.g2, XC.g], .35, 321, [.6, .4]), link = xLink(ph);
  for (const s of [-1, 1]) {
    V.fill(-3.45, 3.45, s < 0 ? -1.73 : 1.15, s < 0 ? -1.15 : 1.73, 0, .82, (x, y, z) => z <= .82 - Math.max(0, Math.abs(x) - 2.85) * 1.2, link);
    V.box(-3.3, 3.35, s < 0 ? -1.79 : 1.2, s < 0 ? -1.2 : 1.79, .84, .92, cam); V.box(-3.1, 2.9, s < 0 ? -1.8 : 1.7, s < 0 ? -1.7 : 1.8, .5, .95, (x) => (((x + 3.1) / .75) % 1) < .13 ? VXC.black : VXC.rub);
    for (const [a, b] of [[-2.7, -1.5], [-1.3, -.2], [1.2, 2.3]]) V.box(a, b, s < 0 ? -1.72 : 1.28, s < 0 ? -1.28 : 1.72, .92, 1.25, (x, y) => Math.abs(x - (a + b) / 2) > (b - a) / 2 - .06 ? VXC.sovD : cam(x, y));
  }
  V.box(-3.3, 2.0, -1.2, 1.2, 0, 1.38, cam); V.slope(1.9, 3.48, -1.2, 1.2, 0, 2.0, 1.38, 3.45, .55, cam); V.slope(1.9, 3.48, -.12, .12, 1.0, 2.2, 1.44, 3.3, .78, VXC.sovD); V.box(3.3, 3.5, -1.5, 1.5, .3, .68, VXC.sovD);
  V.cyl('z', 2.1, 0, 0, .28, 1.2, 1.34, VXC.metal); V.cyl('z', 2.1, 0, 0, .2, 1.3, 1.4, XC.lt); V.box(2.4, 2.5, -.25, .25, 1.3, 1.5, XC.scope);
  V.cyl('z', TOS_TOX, 0, 0, 1.2, 1.35, 1.55, VXC.metal); V.box(-3.2, -1.9, -1.0, 1.0, 1.3, 1.5, (x, y) => Math.abs(y) < .06 ? VXC.sovD : (Math.floor(x * 10 + 40.01) & 1) ? VXC.black : VXC.sovD);
  for (const s of [-1, 1]) { V.box(-3.85, -3.3, s * .95 - .2, s * .95 + .2, .35, 1.2, VXC.steel); V.box(-3.9, -3.6, s * .95 - .3, s * .95 + .3, .2, .4, VXC.metal); V.box(2.75, 2.95, s - .15, s + .15, .8, 1.2, VXC.lamp); V.box(2.95, 3.05, s - .25, s + .25, .8, 1.25, VXC.black); }   // the two jacks that steady it when it fires
  V.box(-2.35, -1.75, -1.8, -1.6, .9, 1.2, VXC.metal); KIT.stain(V, -2.3, -3.4, -1.55, .35, .9); KIT.cable(V, [[-.2, 1.1], [.8, 1.15], [1.9, 1.05], [2.7, .55]]); KIT.links(V, 2.35, .3, .95, .95); KIT.code(V, 3.0, -.7, .5);
  return V;
}
function vxTOSTur(ph = 0, empty = false) {
  const V = new Vox(-2.1, 2.3, -1.6, 1.6, 3.5), cam = vxCamo([XC.g2, XC.g], .35, 322, [.6, .4]), w = .285, y0 = -1.14, n = 8;   // 3.5 by 2.3 m, eight tubes across: the plan drawings
  V.box(-1.2, 1.1, -1.2, 1.2, 1.55, 1.85, cam); for (const s of [-1, 1]) V.box(-1.3, .7, s * 1.24 - .1, s * 1.24 + .1, 1.5, 2.6, XC.dk);   // turntable and the cradle's cheeks
  V.box(.7, 1.3, 1.25, 1.55, 1.6, 2.1, XC.dk); V.box(1.3, 1.4, 1.3, 1.5, 1.75, 2.05, XC.scope);   // the sight, on the right
  V.box(-1.75, 1.65, y0, -y0, 1.85, 2.95, cam);   // the box of tubes, thirty in four rows
  /* the top row: rounded tubes with dark seams between, frames across them, the mouths with the rockets' noses showing */
  for (let q = 0; q < n; q++) { const c = y0 + (q + .5) * w; V.cyl('x', 0, c, 2.93, .14, -1.75, 1.75, XC.tube); if (q < n - 1) V.box(-1.75, 1.75, c + .09, c + .2, 2.9, 3.0, XC.seam); V.box(1.65, 1.75, c - .1, c + .1, 1.9, 3.05, XC.mouth); if (!empty) { V.cyl('x', 0, c, 2.92, .12, 1.65, 1.85, XC.rocket); V.cyl('x', 0, c, 2.92, .1, 1.85, 2.0, XC.red); } V.cyl('x', 0, c, 2.9, .13, -1.85, -1.7, empty ? XC.mouth : VXC.steel); }
  for (const x of [-1.55, -.5, .45, 1.35]) V.box(x, x + .15, y0 - .1, -y0 + .1, 2.0, 3.15, (X, y) => Math.abs(y) > -y0 ? XC.dk : XC.g2);
  for (const s of [-1, 1]) V.box(-1.7, 1.6, s * 1.21 - .07, s * 1.21 + .07, 2.0, 2.95, XC.box);   // armour plates down the sides
  if (empty) { KIT.stain(V, 1.7, -.9, 0, 1.1, .8); } KIT.stain(V, -1.7, -.9, 0, 1.0, .5);
  return V;
}
/* what is left of the launcher: a ragged hole blown through the middle rows, tubes bent up round it */
function vxTOSBurst() {
  const V = vxTOSTur(0, true), edge = (x, y) => Math.hypot((x + .1) / 1.1, (y - .15) / 1.0) + (hash2(Math.floor(x * 4 + 40), Math.floor((y + 1.14) / .285), 7) - .5) * .5;
  V.fill(-1.5, 1.4, -1.3, 1.3, 2.0, 3.3, (x, y) => edge(x, y) < .8, 0); V.fill(-1.5, 1.4, -1.3, 1.3, 1.9, 2.05, (x, y) => edge(x, y) < .8, VXC.black);
  return V;
}
// ---- Kamov V-80 ----
function airV80() {
  const k = 2.9, A = new Air(48, 25, 16).bend('v80'), base = airCamo([rgba(76, 86, 82), rgba(58, 66, 64), rgba(90, 100, 88)], [.42, .36, .22], .12, 331), d = (x, y) => cdark(base(x, y), .2), yel = rgba(226, 190, 60);
  /* a slim deep body, sharp in the nose, running back to an ordinary aeroplane's tail: 15.0 m with the probe on its nose, 13.5 without (BEND) */
  A.body([[-23.6, .3, 5, 6.2], [-18, .8, 3.8, 6], [-12, 1.5, 2.8, 6.2], [-3, 2.35, 1.2, 7], [6, 2.4, .9, 7.2], [9, 2, 1, 6.6], [14, 1.7, 1.1, 5.4], [18, 1.35, 1.6, 4.2], [20.2, .85, 2, 3.7], [21.4, .3, 2.5, 3.2]], base, 0, 2.6);
  /* two TV3 engines high on the shoulders, faired close against the body, exhausts turned out */
  A.pair(2.75, [[-2.8, .6, 5.4, 7.2], [-1, 1.05, 5, 7.9], [5.6, 1.1, 5, 8.1], [6.8, .95, 5.4, 7.8]], d, 2.6);
  for (const s of [-1, 1]) A.dome(7, s * 2.8, 1, .95, 5.5, 7.6, AIRC.steel).box(-2.8, -1, s * 3 - .7, s * 3 + .7, 5.6, 7.3, AIRC.burnD).box(-2.8, -1.9, s * 3.4 - .4, s * 3.4 + .4, 5.9, 7.4, AIRC.black);
  /* one seat: a flat-paned, armoured cockpit well forward; the false window painted behind it that the prototypes wore */
  A.dome(12.2, 0, 3.6, 1.8, 4.6, 7.9, (x, y) => Math.abs(x - 13.6) < .3 || Math.abs(x - 10.4) < .3 || Math.abs(Math.abs(y) - 1.35) < .16 ? d(x, y) : y < -.2 && y > -1 && x > 11 && x < 14.6 ? AIRC.glint : rgba(66, 98, 112)); A.crew(12, 0, .5);
  A.paint(7.4, 9.6, -2.4, 2.4, (x, y) => Math.abs(y) > 1.3 ? rgba(150, 156, 146) : 0);
  A.dome(18, 0, 1.1, .9, .8, 2.6, AIRC.glass).box(20, 24, -.18, .18, 2.6, 2.95, AIRC.dk);   // the laser and television window under the nose, the air-data boom
  A.box(2, 7.4, 2.2, 2.9, 1.6, 2.4, AIRC.dk).box(7.4, 11.8, 2.4, 2.7, 1.8, 2.15, AIRC.black);   // the 30 mm gun is on the right side of the body
  /* wings 7.34 m across: six Vikhr tubes in two rows outboard, a rocket pod inboard, a pod on each tip */
  A.wing([[4, 2], [3.7, 10], [1.4, 10], [-.6, 2]], 3.7, .9, base);
  for (const s of [-1, 1]) {
    A.body([[.1, .15, 4, 4.4], [1.6, .5, 3.5, 4.9], [4.2, .5, 3.5, 4.9], [4.9, .3, 3.8, 4.6]], d, s * 10.2);
    for (const o of [-.95, 0, .95]) for (const z of [1.2, 2.3]) A.body([[-2.4, .4, z, z + .85], [6.6, .4, z, z + .85]], AIRC.miss, s * 7.8 + o); A.box(-2, -1.4, s * 7.8 - 1.4, s * 7.8 + 1.4, 1.2, 3.3, AIRC.dk).box(4.8, 5.3, s * 7.8 - 1.4, s * 7.8 + 1.4, 1.2, 3.3, AIRC.dk).box(6.4, 6.8, s * 7.8 - 1.3, s * 7.8 + 1.3, 1.2, 3.2, AIRC.black);
    A.body([[-1.2, .5, 1.4, 2.7], [-.2, 1, 1, 3.1], [4.8, 1, 1, 3.1], [5.6, .85, 1.2, 2.9]], rgba(96, 102, 84), s * 5.4).box(5.4, 5.8, s * 5.4 - .6, s * 5.4 + .6, 1.4, 2.7, AIRC.black);
  }
  /* tail: one tall fin with its rudder, a tailplane with a small upright fin at each end; nothing turns back here */
  A.fin(-15.4, -22, -21, -24, 0, 5, 11.4, base, 0, .9).wing([[-11.8, .6], [-11.9, 4.5], [-14.8, 4.5], [-16.2, .6]], 5, .6, base).fins(-11.6, -15, -12.2, -15.2, 4.5, 3.6, 7.2, d, 0, .8); A.box(-23.2, -20.8, -.3, .3, 9.4, 10.6, AIRC.red);
  /* the mast that makes it: two rotor heads one above the other */
  A.body([[-6, .9, 6.6, 7.8], [0, 1.5, 7, 8.6], [4, 1.5, 7, 9], [7, 1.2, 6.8, 7.8]], d); A.dome(3.6, 0, 1.4, 1.3, 9, 10.6, AIRC.hub).box(2.8, 4.4, -.5, .5, 10, 14, AIRC.steel).dome(3.6, 0, 1.5, 1.3, 13, 14.8, AIRC.hub);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) A.paint(-1.6 + i * .9, -1.1 + i * .9, s > 0 ? .5 : -1.3, s > 0 ? 1.3 : -.5, () => AIRC.black);   // cooling grilles behind the mast
  A.soot(-3, -11, 2.8, 1.2, .8).door(-2, 1.4, 1.2, 2.2).seam(8.4, 0, 8.4, 2.2).seam(-4.6, 0, -4.6, 2.2).seam(-11, 0, -11, 1.6).seam(1, 3.8, 2.2, 9.6, .16).nav(3.4, 10.2);
  /* "010" in yellow on both sides of the boom, to be read from beside it */
  const G = { 0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7] };
  for (const s of [-1, 1]) A.paint(-11, -8, s < 0 ? -1.4 : .1, s < 0 ? -.1 : 1.4, (x, y) => { const u = s > 0 ? x + 11 : -8 - x, n = Math.floor(u / 1.02), q = Math.floor((u - n * 1.02) / .26), w = Math.floor((s > 0 ? y - .12 : -.12 - y) / .23); return n < 3 && q < 3 && w >= 0 && w < 5 && G['010'[n]][w] >> (2 - q) & 1 ? yel : 0; });
  return A.star(-5.6, 0, .9).V;
}
function xsovInstall() {
  const S = SPR, T = (hull, tur, dx, tip) => ({ hull: vxSet(hull, 3), tur: tip ? tipSet(tur, tip) : gunSet(tur), tox: dx * VX_PPM, wreck: ruinSet(() => vxJoin(hull(), tur(), dx), { kind: 'track', dx }), wreckTur: undefined });
  Object.assign(S.stilet, T(vxSTILETHull, vxSTILETTur, STILET_TOX));
  Object.assign(S.t55ad, T(vxT55Hull, vxT55Tur, T55_TOX), { wreck: ruinSet(vxT55Hull, { kind: 'track', ring: T55_TOX }), wreckTur: ruinSet(vxT55Tur, { kind: 'tur' }) });
  Object.assign(S.tos, T(vxTOSHull, vxTOSTur, TOS_TOX, .42)); Object.assign(S.tosE, S.tos, { tur: tipSet(() => vxTOSTur(0, true), .42) });
  S.tos.wreck = S.tosE.wreck = ruinSet(() => vxJoin(vxTOSHull(), vxTOSBurst(), TOS_TOX), { kind: 'track', dx: TOS_TOX });
  Object.assign(S.v80, { hull: bankSet(airV80, { soft: 2 }), wreck: ruinSet(airV80, { kind: 'heli' }) });
}
