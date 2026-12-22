// ---------------------------------------------------------------------------
// BLOCK MODELS, Soviet vehicles (nights 2 and 5 of the detail work, from 22 Dec 2026). The tools and the first four models are in
// 02v_voxel.js; vxInstall at the end of that file puts them into the game. x forward, y to the vehicle's right, z up, metres.
// ---------------------------------------------------------------------------
// ---- BRDM-2, 1986: hull 5.75 x 2.35 m over the tyres, 2.31 m high, boat-shaped amphibious scout car, BPU-1 turret with 14.5 mm KPVT ----
const BRDM2_G = rgba(117, 123, 79), BRDM2_G2 = rgba(103, 110, 70), BRDM2_LT = rgba(128, 134, 88), BRDM2_DK = rgba(62, 68, 44), BRDM2_SCOPE = rgba(48, 66, 70);   // a slightly greyer, yellower green than the BMP
const BRDM2_TOX = -.1;   // the turret sits in the middle of the hull
function vxBRDM2Hull(ph = 0) {
  const V = new Vox(-3.0, 3.0, -1.3, 1.3, 2.5), cam = vxCamo([BRDM2_G, BRDM2_G2], .35, 101, [.68, .32]);
  // four big tyres standing clear of the hull, wheelbase 3.1 m; the tread bars turn with ph
  const tread = (x) => ((x / .3 + ph) % 1 + 1) % 1 < .34 ? VXC.trkL : VXC.rub;
  for (const s of [-1, 1]) for (const a of [1.55, -1.55]) V.fill(a - .6, a + .6, s < 0 ? -1.2 : .8, s < 0 ? -.8 : 1.2, 0, 1.2, (x, y, z) => (x - a) ** 2 + (z - .6) ** 2 <= .37, x => tread(x));
  // lower boat hull between the wheels, narrow at the wheel wells
  V.box(-2.7, 2.5, -.8, .8, .35, 1.2, BRDM2_DK);
  // upper hull: pointed bow, full width between the wheels, pinched in above each wheel, narrowing to the stern
  const P = [[2.88, -.3], [2.88, .3], [2.25, .8], [1.0, .8], [.85, 1.12], [-.85, 1.12], [-1.0, .8], [-2.15, .8], [-2.3, .92], [-2.88, .7], [-2.88, -.7], [-2.3, -.92], [-2.15, -.8], [-1.0, -.8], [-.85, -1.12], [.85, -1.12], [1.0, -.8], [2.25, -.8]];
  V.fill(-2.9, 2.9, -1.15, 1.15, .8, 1.5, (x, y, z) => inPoly(x, y, P) && z <= 1.5 - Math.max(0, x - 1.6) * .38 - Math.max(0, -x - 2.45) * .9, cam);
  // raised crew compartment forward and the low roof behind it
  V.fill(-.8, 1.65, -.82, .82, 1.5, 1.8, (x, y, z) => x <= 1.65 - (z - 1.5) * 1.3 && Math.abs(y) <= .82 - (z - 1.5) * .3, cam);
  // two armoured windscreens in the sloped front face, with their shutters raised above
  for (const s of [-1, 1]) { V.box(1.4, 1.6, s < 0 ? -.65 : .15, s < 0 ? -.15 : .65, 1.5, 1.72, BRDM2_SCOPE); V.box(1.3, 1.4, s < 0 ? -.7 : .1, s < 0 ? -.1 : .7, 1.7, 1.86, BRDM2_LT); }
  // driver's hatch, left, and commander's, right: dark ring, lighter lid
  for (const s of [-1, 1]) { V.cyl('z', .85, s * .42, 0, .32, 1.7, 1.86, BRDM2_DK); V.cyl('z', .85, s * .42, 0, .22, 1.8, 1.9, BRDM2_LT); V.box(1.2, 1.3, s < 0 ? -.55 : .3, s < 0 ? -.3 : .55, 1.8, 1.88, BRDM2_SCOPE); }
  // engine deck at the rear: two rows of louvres beside a centre spine, and the exhaust at the right
  V.fill(-2.4, -1.1, -.65, .65, 1.45, 1.54, (x, y) => Math.abs(y) > .08, (x) => (Math.floor(x * 5 + 40.01) & 1) ? VXC.black : BRDM2_DK);
  V.box(-2.1, -1.4, .66, .8, 1.5, 1.6, VXC.metal);
  V.box(-.95, -.7, -.5, .5, 1.5, 1.66, BRDM2_DK);   // air intake behind the fighting compartment
  V.box(-2.9, -2.7, -.25, .25, .8, 1.3, VXC.black); V.box(-3.0, -2.85, -.2, .2, .9, 1.2, VXC.metal);   // water-jet cover at the stern
  V.slope(2.35, 2.75, -.45, .45, 1.0, 2.35, 1.32, 2.75, 1.16, BRDM2_DK);   // trim vane folded on the bow
  for (const s of [-1, 1]) V.box(2.0, 2.2, s < 0 ? -.75 : .55, s < 0 ? -.55 : .75, 1.2, 1.46, VXC.lamp);   // headlamps
  return V;
}
function vxBRDM2Tur() {
  const V = new Vox(-.9, 2.4, -.9, .9, 2.5), cam = vxCamo([BRDM2_G, BRDM2_G2], .35, 102, [.68, .32]);
  V.cyl('z', 0, 0, 0, .7, 1.8, 1.9, BRDM2_DK);   // turret ring
  V.fill(-.7, .7, -.7, .7, 1.9, 2.3, (x, y, z) => Math.hypot(x, y) <= .66 - (z - 1.9) * .6, cam);   // small cone, 1.3 m across
  V.box(.4, .7, -.2, .3, 1.9, 2.2, BRDM2_DK);   // mantlet
  V.box(.6, 2.2, 0, .2, 2.0, 2.16, VXC.steel); V.box(2.1, 2.3, 0, .2, 2.0, 2.16, VXC.black);   // 14.5 mm KPVT, one block off centre so it holds at 1x
  V.box(.6, 1.0, -.2, -.1, 2.0, 2.1, VXC.black);   // coaxial PKT, left
  V.box(0, .3, -.4, -.2, 2.2, 2.38, BRDM2_DK); V.box(.3, .4, -.4, -.2, 2.2, 2.36, BRDM2_SCOPE);   // PP-61 sight, left
  return V;
}
// ---- 9P148 Konkurs (AT-5), 1986: the BRDM-2 hull without its turret, five 9M113 tubes in a row on a roof launcher (needs BRDM2.js) ----
const AT5_TUBE = rgba(150, 146, 100), AT5_ARM = rgba(70, 78, 50);   // paler containers, darker launcher frame
const AT5_TOX = -.2;   // launcher pivot, about the middle of the roof
function vxAT5Hull(ph = 0) {
  const V = vxBRDM2Hull(ph);
  V.cyl('z', AT5_TOX, 0, 0, .62, 1.8, 1.9, BRDM2_DK); V.cyl('z', AT5_TOX, 0, 0, .4, 1.9, 2.0, AT5_ARM);   // launcher ring and pedestal
  V.box(.45, .75, .45, .75, 1.8, 2.2, BRDM2_DK); V.box(.75, .85, .5, .7, 1.95, 2.15, BRDM2_SCOPE);   // guidance sight, forward-right of the launcher
  V.box(-1.05, -.65, -.3, .3, 1.5, 1.72, BRDM2_DK); V.box(-1.0, -.7, -.2, .2, 1.7, 1.76, BRDM2_LT);   // reload hatch behind the launcher
  return V;
}
function vxAT5Tur() {
  const V = new Vox(-1.0, 1.1, -.9, .9, 2.7);
  V.box(-.2, .2, -.2, .2, 1.9, 2.3, AT5_ARM);   // elevating post
  V.box(-.3, .1, -.9, .9, 2.2, 2.3, AT5_ARM);   // cross-beam carrying the five tubes
  // five containers side by side, 1.6 m long, clear gaps between: muzzle caps in front, blast ends behind
  for (let q = -2; q <= 2; q++) {
    const y0 = q * .4 - .1, y1 = y0 + .2;
    V.box(-.6, 1.0, y0, y1, 2.35, 2.55, AT5_TUBE);
    V.box(.9, 1.0, y0, y1, 2.35, 2.56, VXC.black); V.box(-.7, -.6, y0, y1, 2.35, 2.55, VXC.black);
    V.box(-.3, .1, y0, y1, 2.3, 2.35, AT5_ARM);
  }
  return V;
}
// ---- BTR-70, 1986: hull 7.54 x 2.80 m, 2.32 m high, eight wheels, long boat hull, BPU-1 turret forward, two engines at the rear ----
const BTR70_G = rgba(94, 110, 68), BTR70_G2 = rgba(81, 96, 58), BTR70_LT = rgba(116, 132, 84), BTR70_DK = rgba(54, 66, 42), BTR70_SCOPE = rgba(48, 66, 70);   // a cooler, darker green
const BTR70_TOX = .95;   // turret forward of the middle, just behind the driver and commander
function vxBTR70Hull(ph = 0) {
  const V = new Vox(-3.9, 3.9, -1.5, 1.5, 2.2), cam = vxCamo([BTR70_G, BTR70_G2], .35, 111, [.68, .32]);
  // eight tyres in two pairs with a wider gap between axles two and three
  const tread = (x) => ((x / .3 + ph) % 1 + 1) % 1 < .34 ? VXC.trkL : VXC.rub;
  for (const s of [-1, 1]) for (const a of [2.35, 1.0, -.8, -2.15]) V.fill(a - .55, a + .55, s < 0 ? -1.4 : .95, s < 0 ? -.95 : 1.4, 0, 1.1, (x, y, z) => (x - a) ** 2 + (z - .55) ** 2 <= .31, x => tread(x));
  V.box(-3.5, 3.3, -.95, .95, .45, 1.2, BTR70_DK);   // lower hull between the wheels
  // long boat hull: narrow bow, straight sides that leave the outer part of each tyre showing, tapered stern
  const P = [[3.77, -.45], [3.77, .45], [2.9, 1.13], [-2.9, 1.13], [-3.77, .75], [-3.77, -.75], [-2.9, -1.13], [2.9, -1.13]];
  V.fill(-3.8, 3.8, -1.15, 1.15, 1.05, 1.85, (x, y, z) => inPoly(x, y, P) && z <= 1.85 - Math.max(0, x - 2.35) * .48 - Math.max(0, -x - 3.0) * .55 && Math.abs(y) <= 1.15 - Math.max(0, z - 1.45) * .55, cam);
  // low side doors between axles two and three
  for (const s of [-1, 1]) V.box(-.25, .45, s < 0 ? -1.2 : 1.0, s < 0 ? -1.0 : 1.2, .5, 1.5, BTR70_DK);
  // front: two windscreens with shutters, driver's hatch left and commander's right
  for (const s of [-1, 1]) {
    V.box(2.55, 2.75, s < 0 ? -.75 : .15, s < 0 ? -.15 : .75, 1.6, 1.8, BTR70_SCOPE); V.box(2.4, 2.55, s < 0 ? -.8 : .1, s < 0 ? -.1 : .8, 1.8, 1.9, BTR70_LT);
    V.cyl('z', 2.0, s * .5, 0, .34, 1.8, 1.9, BTR70_DK); V.cyl('z', 2.0, s * .5, 0, .23, 1.9, 1.96, BTR70_LT);
  }
  V.slope(3.15, 3.6, -.55, .55, 1.0, 3.15, 1.56, 3.6, 1.34, BTR70_DK);   // trim vane folded on the bow
  for (const s of [-1, 1]) V.box(3.0, 3.2, s < 0 ? -.85 : .65, s < 0 ? -.65 : .85, 1.4, 1.7, VXC.lamp);   // headlamps
  // troop compartment: two long roof hatches behind the turret, small periscopes along the edges
  for (const s of [-1, 1]) {
    V.box(-1.1, .1, s < 0 ? -.8 : .1, s < 0 ? -.1 : .8, 1.8, 1.9, BTR70_DK); V.box(-1.0, 0, s < 0 ? -.7 : .2, s < 0 ? -.2 : .7, 1.9, 2.0, BTR70_LT);
    for (const x of [-.8, .2, 1.5]) V.box(x, x + .2, s < 0 ? -.95 : .85, s < 0 ? -.85 : .95, 1.7, 1.9, BTR70_SCOPE);
  }
  // twin engines at the rear: two raised louvred covers side by side, an exhaust outboard of each
  for (const s of [-1, 1]) {
    V.box(-3.1, -1.55, s < 0 ? -.85 : .1, s < 0 ? -.1 : .85, 1.6, 1.94, BTR70_LT);
    V.fill(-3.0, -1.65, s < 0 ? -.75 : .2, s < 0 ? -.2 : .75, 1.9, 1.96, null, (x) => (Math.floor(x * 5 + 40.01) & 1) ? VXC.black : BTR70_DK);
    V.box(-3.2, -2.3, s < 0 ? -1.1 : .9, s < 0 ? -.9 : 1.1, 1.6, 1.9, VXC.metal); V.box(-3.3, -3.15, s < 0 ? -1.1 : .9, s < 0 ? -.9 : 1.1, 1.6, 1.9, VXC.black);
  }
  V.box(-3.8, -3.6, -.35, .35, 1.0, 1.45, VXC.black);   // water-jet cover at the stern
  return V;
}
function vxBTR70Tur() {
  const V = new Vox(-.9, 2.4, -.9, .9, 2.5), cam = vxCamo([BTR70_G, BTR70_G2], .35, 112, [.68, .32]);
  V.cyl('z', 0, 0, 0, .7, 1.85, 1.95, BTR70_DK);   // turret ring
  V.fill(-.7, .7, -.7, .7, 1.95, 2.35, (x, y, z) => Math.hypot(x, y) <= .66 - (z - 1.95) * .6, cam);   // the same small BPU-1 cone as the BRDM-2
  V.box(.4, .7, -.2, .3, 1.95, 2.25, BTR70_DK);   // mantlet
  V.box(.6, 2.2, 0, .2, 2.05, 2.21, VXC.steel); V.box(2.1, 2.3, 0, .2, 2.05, 2.21, VXC.black);   // 14.5 mm KPVT
  V.box(.6, 1.0, -.2, -.1, 2.05, 2.15, VXC.black);   // coaxial PKT, left
  V.cyl('z', -.25, 0, 0, .22, 2.2, 2.38, BTR70_DK); V.cyl('z', -.25, 0, 0, .15, 2.3, 2.42, BTR70_LT);   // turret hatch
  return V;
}
// ---- PT-76B, 1986: hull 6.91 x 3.14 m, 2.26 m high, 7.63 m with gun, flat amphibious boat hull, 76 mm D-56TS ----
const PT76_G = rgba(114, 116, 66), PT76_G2 = rgba(99, 102, 56), PT76_LT = rgba(134, 136, 82), PT76_DK = rgba(66, 70, 40), PT76_SCOPE = rgba(48, 66, 70);   // a warmer, browner olive
const PT76_TOX = .6;   // turret well forward, about 2.8 m back from the bow
function vxPT76Hull(ph = 0) {
  const V = new Vox(-3.6, 3.6, -1.65, 1.65, 2.0), cam = vxCamo([PT76_G, PT76_G2], .35, 121, [.68, .32]);
  // 0.36 m tracks, seen where they run out past the fenders; links every 0.17 m
  const link = (x) => ((x / .17 + ph) % 1 + 1) % 1 < .5 ? VXC.trk : VXC.trkL;
  for (const s of [-1, 1]) {
    V.fill(-3.3, 3.3, s < 0 ? -1.5 : 1.1, s < 0 ? -1.1 : 1.5, 0, .9, (x, y, z) => z <= .9 - Math.max(0, Math.abs(x) - 2.85) * 1.1, x => link(x));
    V.box(-2.9, 2.5, s < 0 ? -1.57 : 1.2, s < 0 ? -1.2 : 1.57, .92, 1.0, cam);   // flat fender
    V.box(-2.9, 2.5, s < 0 ? -1.57 : 1.5, s < 0 ? -1.5 : 1.57, .8, 1.0, PT76_DK);
    V.box(-2.7, -1.0, s < 0 ? -1.5 : 1.2, s < 0 ? -1.2 : 1.5, 1.0, 1.25, (x) => Math.abs(x + 1.85) < .06 || Math.abs(x + 1.85) > .78 ? PT76_DK : cam(x, s * 1.3));   // long flat fuel tanks on the rear fenders
    V.box(.3, 1.3, s < 0 ? -1.5 : 1.2, s < 0 ? -1.2 : 1.5, 1.0, 1.15, PT76_DK);   // stowage bin
  }
  // wide flat hull: broad wedge bow with cut corners, long shallow glacis, level deck
  const P = [[3.45, -.45], [3.45, .45], [2.6, 1.2], [-3.25, 1.2], [-3.25, -1.2], [2.6, -1.2]];
  V.fill(-3.3, 3.5, -1.45, 1.45, .4, 1.4, (x, y, z) => inPoly(x, y, P) && z <= 1.4 - Math.max(0, x - 1.9) * .33, cam);
  V.slope(2.55, 3.15, -1.0, 1.0, .7, 2.55, 1.28, 3.15, 1.08, PT76_DK); V.slope(2.65, 3.05, -.9, .9, .9, 2.65, 1.34, 3.05, 1.2, PT76_LT);   // trim vane folded on the glacis
  for (const s of [-1, 1]) V.box(2.3, 2.5, s < 0 ? -1.1 : .9, s < 0 ? -.9 : 1.1, 1.1, 1.4, VXC.lamp);   // headlamps
  V.cyl('z', 2.0, 0, 0, .34, 1.3, 1.48, PT76_DK); V.cyl('z', 2.0, 0, 0, .23, 1.4, 1.52, PT76_LT); V.box(2.3, 2.4, -.25, .25, 1.3, 1.46, PT76_SCOPE);   // driver's hatch and periscopes, centre front
  // rear: raised engine deck, a big round air intake, louvres either side of a spine, exhaust cover
  V.box(-3.0, -.8, -1.0, 1.0, 1.38, 1.52, cam);
  V.fill(-2.85, -1.75, -.85, .85, 1.45, 1.56, (x, y) => Math.abs(y) > .1, (x) => (Math.floor(x * 5 + 40.01) & 1) ? VXC.black : PT76_DK);
  V.cyl('z', -1.25, .45, 0, .34, 1.5, 1.6, PT76_DK); V.cyl('z', -1.25, .45, 0, .22, 1.5, 1.66, PT76_LT);
  V.box(-1.5, -1.0, -.8, -.25, 1.5, 1.6, VXC.metal);
  // twin water-jet outlets standing off the stern plate
  for (const s of [-1, 1]) { V.box(-3.55, -3.25, s < 0 ? -1.0 : .4, s < 0 ? -.4 : 1.0, .6, 1.2, VXC.metal); V.box(-3.55, -3.4, s < 0 ? -.9 : .5, s < 0 ? -.5 : .9, 1.1, 1.24, VXC.black); }
  return V;
}
function vxPT76Tur() {
  const V = new Vox(-1.3, 3.7, -1.3, 1.3, 2.5), cam = vxCamo([PT76_G, PT76_G2], .35, 122, [.68, .32]);
  V.cyl('z', 0, 0, 0, 1.08, 1.4, 1.5, PT76_DK);   // turret ring
  V.fill(-1.05, 1.05, -1.05, 1.05, 1.5, 2.1, (x, y, z) => Math.hypot(x, y) <= 1.03 - (z - 1.5) * .42, cam);   // round, flat-topped cast turret
  V.box(.8, 1.15, -.35, .35, 1.6, 1.95, PT76_DK);   // mantlet
  V.box(1.1, 3.3, -.1, .1, 1.7, 1.9, VXC.metal);   // 76 mm D-56TS
  V.box(2.45, 2.85, -.2, .2, 1.7, 1.9, PT76_DK);   // fume extractor
  V.box(3.2, 3.3, -.2, .2, 1.7, 1.9, VXC.black); V.box(3.3, 3.4, -.1, .1, 1.7, 1.9, VXC.metal); V.box(3.4, 3.55, -.2, .2, 1.7, 1.9, VXC.black);   // two-baffle muzzle brake
  V.cyl('z', -.2, -.4, 0, .34, 2.0, 2.18, PT76_DK); V.cyl('z', -.2, -.4, 0, .24, 2.1, 2.22, PT76_LT);   // commander's cupola, left
  V.cyl('z', -.2, .4, 0, .28, 2.0, 2.14, PT76_DK); V.cyl('z', -.2, .4, 0, .19, 2.1, 2.18, PT76_LT);   // loader's hatch, right
  V.box(.3, .55, -.45, -.2, 2.0, 2.26, PT76_DK); V.box(.55, .65, -.45, -.2, 2.0, 2.22, PT76_SCOPE);   // sight, left of the gun
  V.cyl('z', -.7, 0, 0, .16, 1.9, 2.2, VXC.metal);   // ventilator dome at the back
  return V;
}
// ---- T-64BV, 1986: hull 6.45 x 3.41 m, gun 9.22 m overall, compact cast turret under Kontakt-1 ----
const T64_G = rgba(76, 94, 52), T64_G2 = rgba(66, 82, 46), T64_ERA = rgba(104, 120, 70), T64_SEAM = rgba(38, 46, 28), T64_HUB = rgba(120, 126, 92), T64_SCOPE = rgba(48, 66, 70);
const T64_TOX = 0;   // the turret sits amidships
function vxT64Hull(ph = 0) {
  const V = new Vox(-3.5, 3.4, -1.75, 1.75, 1.8), cam = vxCamo([T64_G, T64_G2], .35, 101, [.7, .3]);
  // narrow tracks, links every 0.17 m
  const link = (x) => ((x / .17 + ph) % 1 + 1) % 1 < .5 ? VXC.trk : VXC.trkL;
  for (const s of [-1, 1]) {
    V.fill(-3.2, 3.2, s < 0 ? -1.6 : 1.1, s < 0 ? -1.1 : 1.6, 0, .8, (x, y, z) => z <= .8 - Math.max(0, Math.abs(x) - 2.6) * 1.0, x => link(x));
    V.box(-3.1, 3.05, s < 0 ? -1.5 : 1.1, s < 0 ? -1.1 : 1.5, .84, .9, cam);   // narrow fender, so the running gear shows beyond it
    // six small road wheels showing along each side, the T-64's trademark
    for (let q = 0; q < 6; q++) { const x = -2.3 + q * .7; V.cyl('y', x, 0, .42, .26, s < 0 ? -1.7 : 1.5, s < 0 ? -1.5 : 1.7, VXC.rub); V.box(x - .1, x + .1, s < 0 ? -1.7 : 1.5, s < 0 ? -1.5 : 1.7, .6, .7, T64_HUB); }
    // Kontakt-1 along the front half of the side
    V.box(.5, 2.9, s < 0 ? -1.7 : 1.4, s < 0 ? -1.4 : 1.7, .8, 1.1, (x) => ((x - .5) % .5) < .1 ? T64_SEAM : T64_ERA);
    // fender bins and fuel cells behind them
    for (const [a, b] of [[-2.9, -1.9], [-1.8, -.8], [-.7, .3]]) V.box(a, b, s < 0 ? -1.5 : 1.2, s < 0 ? -1.2 : 1.5, .9, 1.22, (x, y) => Math.abs(x - (a + b) / 2) > (b - a) / 2 - .06 ? T64_SEAM : cam(x, y));
  }
  // hull: flat roof, steep glacis, engine deck at the back
  V.box(-3.2, 1.9, -1.15, 1.15, 0, 1.3, cam);
  V.slope(1.8, 3.22, -1.15, 1.15, 0, 1.9, 1.3, 3.2, .65, cam);
  // rows of Kontakt-1 bricks across the glacis
  for (const [x, y0, y1] of [[2.35, -1.1, 1.1], [2.8, -.9, .9]]) { const z = 1.3 - (x - 1.9) * .5; V.box(x, x + .4, y0, y1, z - .2, z + .1, (px, py) => px > x + .3 || (((py + 2) / .4) % 1) < .25 ? T64_SEAM : T64_ERA); }
  for (const s of [-1, 1]) for (const x of [1.6, 1.95]) V.box(x, x + .3, s < 0 ? -1.1 : .5, s < 0 ? -.5 : 1.1, 1.1, 1.48 - (x - 1.6) * .3, T64_ERA);   // more bricks either side of the hatch
  // driver's hatch on the centre line, with his periscope
  V.cyl('z', 1.9, 0, 0, .35, 1.2, 1.46, T64_SEAM); V.cyl('z', 1.9, 0, 0, .25, 1.3, 1.52, T64_HUB); V.box(2.2, 2.3, -.2, .2, 1.2, 1.44, T64_SCOPE);
  // engine deck: long transverse grilles and the big cooling-air outlet across the stern
  V.box(-2.5, -1.5, -.9, .9, 1.2, 1.36, (x) => (Math.floor(x * 10 + .01) % 3) === 0 ? VXC.black : T64_G2);
  V.box(-3.1, -2.7, -1.0, 1.0, 1.2, 1.4, (x, y) => (Math.floor(y * 10 + 20.01) % 4) < 2 ? VXC.black : VXC.sovD);
  V.box(-3.3, -3.2, -1.0, 1.0, .5, 1.1, VXC.sovD);
  V.cyl('y', -3.35, 0, 1.2, .13, -1.45, 1.45, VXC.wood);   // unditching log
  return V;
}
function vxT64Tur() {
  const V = new Vox(-1.9, 6.1, -1.6, 1.6, 2.5), cam = vxCamo([T64_G, T64_G2], .35, 102, [.7, .3]);
  V.dome(0, 0, 1.15, 1.3, 1.25, 0, 2.15, 2.2, cam);   // compact cast turret
  // Kontakt-1 on the turret front: two wedges of separate bricks, swept back from the gun
  for (const s of [-1, 1]) V.fill(-.3, 1.6, s < 0 ? -1.55 : .2, s < 0 ? -.2 : 1.55, 1.4, 1.95, (x, y) => { const a = Math.atan2(Math.abs(y), x), d = Math.hypot(x, y * .93); return d > .95 && d < 1.45 && a < 1.75; },
    (x, y) => { const a = Math.atan2(Math.abs(y), x), d = Math.hypot(x, y * .93); return ((a + .1) / .46) % 1 < .2 || d < 1.05 ? T64_SEAM : T64_ERA; });
  for (const [x, y] of [[.35, -.55], [.35, .2], [.7, -.25]]) V.box(x, x + .3, y, y + .3, 1.9, 2.2, T64_ERA);   // a few tiles on the roof front
  V.box(.9, 1.5, -.25, .25, 1.5, 1.85, VXC.sovD);   // mantlet
  V.cyl('x', 0, 0, 1.68, .1, 1.4, 6.0, VXC.metal);   // 125 mm 2A46
  V.cyl('x', 0, 0, 1.68, .14, 3.2, 4.0, T64_SEAM);   // fume extractor
  V.box(1.0, 1.5, -.8, -.4, 1.85, 2.3, T64_SEAM); V.box(1.5, 1.6, -.75, -.45, 1.9, 2.25, VXC.lamp);   // Luna searchlight, LEFT of the gun
  V.cyl('z', -.35, .55, 0, .4, 1.9, 2.24, T64_SEAM); V.cyl('z', -.35, .55, 0, .3, 2.1, 2.3, VXC.sovG); V.box(-.2, .8, .7, .8, 2.3, 2.45, VXC.black);   // commander's cupola and NSVT, right
  V.cyl('z', -.35, -.55, 0, .35, 1.9, 2.2, T64_SEAM); V.cyl('z', -.35, -.55, 0, .25, 2.0, 2.26, VXC.sovG);   // gunner's hatch, left
  for (let q = 0; q < 4; q++) V.cyl('x', 0, -(1.3 - q * .02), 1.75 + (q & 1) * .1, .07, -.6 + q * .2, -.45 + q * .2, VXC.black);   // smoke dischargers, left side
  V.box(-1.6, -1.1, -.85, .85, 1.3, 1.75, VXC.sovD); V.cyl('y', -1.7, 0, 1.7, .13, -1.0, 1.0, T64_G2);   // stowage bin and snorkel tube on the back
  return V;
}
// ---- T-80BV, 1986: hull 6.98 x 3.58 m, gun 9.65 m overall, gas turbine, Kontakt-1 in two raked rows round the turret front ----
const T80_G = rgba(112, 120, 80), T80_G2 = rgba(98, 107, 70), T80_ERA = rgba(136, 142, 98), T80_SEAM = rgba(50, 54, 36), T80_LID = rgba(124, 130, 92), T80_SCOPE = rgba(48, 66, 70);
const T80_TOX = -.1;
function vxT80Hull(ph = 0) {
  const V = new Vox(-3.8, 3.7, -1.85, 1.85, 1.8), cam = vxCamo([T80_G, T80_G2], .35, 111, [.65, .35]);
  const link = (x) => ((x / .17 + ph) % 1 + 1) % 1 < .5 ? VXC.trk : VXC.trkL;
  for (const s of [-1, 1]) {
    V.fill(-3.5, 3.5, s < 0 ? -1.73 : 1.15, s < 0 ? -1.15 : 1.73, 0, .82, (x, y, z) => z <= .82 - Math.max(0, Math.abs(x) - 2.9) * 1.2, x => link(x));
    V.box(-3.3, 3.4, s < 0 ? -1.75 : 1.2, s < 0 ? -1.2 : 1.75, .84, .94, cam);
    V.box(-3.2, 3.2, s < 0 ? -1.85 : 1.7, s < 0 ? -1.7 : 1.85, .4, .94, (x) => (((x + 3.2) / .8) % 1) < .13 ? T80_SEAM : VXC.rub);   // long rubber skirts in panels
    V.box(.4, 3.1, s < 0 ? -1.8 : 1.5, s < 0 ? -1.5 : 1.8, .8, 1.1, (x) => ((x - .4) % .55) < .12 ? T80_SEAM : T80_ERA);   // Kontakt-1 along the front half
    for (const [a, b] of s > 0 ? [[-3.1, -2.0], [-1.9, -.9], [-.8, .2]] : [[-3.1, -1.7], [-1.6, -.2]]) V.box(a, b, s < 0 ? -1.65 : 1.25, s < 0 ? -1.25 : 1.65, .9, 1.26, (x, y) => Math.abs(x - (a + b) / 2) > (b - a) / 2 - .1 ? T80_SEAM : cam(x, y));   // fuel cells and bins
  }
  V.box(-3.4, 2.0, -1.2, 1.2, 0, 1.36, cam);
  V.slope(1.9, 3.55, -1.2, 1.2, 0, 2.0, 1.36, 3.5, .6, cam);
  for (const x of [2.45, 2.9]) { const z = 1.36 - (x - 2) * .5; V.box(x, x + .4, -1.1, 1.1, z - .2, z + .1, (px, py) => px > x + .3 || (((py + 2) / .45) % 1) < .22 ? T80_SEAM : T80_ERA); }   // two rows of bricks on the glacis
  V.cyl('z', 2.0, 0, 0, .34, 1.2, 1.46, T80_SEAM); V.cyl('z', 2.0, 0, 0, .24, 1.3, 1.52, T80_LID); V.box(2.3, 2.4, -.3, .3, 1.1, 1.42, T80_SCOPE);   // driver, centre front
  // turbine deck: two square air intakes behind the turret, then the wide exhaust box that fills the stern, the T-80's trademark
  for (const s of [-1, 1]) V.box(-2.3, -1.6, s < 0 ? -.95 : .15, s < 0 ? -.15 : .95, 1.3, 1.46, (x) => (Math.floor(x * 10 + .01) & 1) ? VXC.black : T80_G2);
  V.box(-2.9, -2.5, -1.0, 1.0, 1.3, 1.44, T80_LID);
  V.box(-3.7, -3.0, -.95, .95, .6, 1.52, T80_SEAM); V.box(-3.7, -3.1, -.8, .8, .8, 1.6, (x, y) => (Math.floor(y * 10 + 20.01) % 4) < 2 ? VXC.black : VXC.steel);
  for (const s of [-1, 1]) V.cyl('x', 0, s * 1.35, 1.12, .27, -3.75, -3.15, VXC.drum);   // fuel drums, one at each corner
  return V;
}
function vxT80Tur() {
  const V = new Vox(-2.2, 6.3, -1.85, 1.85, 2.6), cam = vxCamo([T80_G, T80_G2], .35, 112, [.65, .35]);
  V.dome(0, 0, 1.2, 1.45, 1.4, 0, 2.2, 2.3, cam);
  // Kontakt-1: a shallow V of bricks either side of the gun, an upper and a lower row, raked out over the hull sides
  for (const s of [-1, 1]) {
    const P = [[1.75, s * .3], [1.45, s * .95], [.75, s * 1.6], [-.2, s * 1.75], [-.2, s * 1.35], [.55, s * 1.2], [1.05, s * .75], [1.25, s * .3]];
    const seam = (x, y) => ((Math.atan2(Math.abs(y), x + .3) / .27) % 1) < .22;
    V.plate(P, 1.4, 1.75, (x, y) => seam(x, y) ? T80_SEAM : T80_ERA);
    V.fill(-.2, 1.5, s < 0 ? -1.5 : .3, s < 0 ? -.3 : 1.5, 1.75, 2.0, (x, y) => inPoly(x + .17, y + s * .13, P), (x, y) => seam(x, y) || inPoly(x + .3, y + s * .22, P) === false ? T80_SEAM : T80_ERA);
  }
  for (const [x, y] of [[.4, -.2], [.4, .2], [.75, -.2]]) V.box(x, x + .3, y, y + .3, 2.0, 2.28, T80_ERA);   // roof tiles
  V.box(1.0, 1.7, -.25, .25, 1.5, 1.9, VXC.sovD);
  V.box(1.6, 6.15, -.1, .2, 1.6, 1.8, VXC.metal); V.box(1.7, 3.0, -.1, .2, 1.55, 1.85, T80_G2); V.box(3.2, 4.1, -.1, .2, 1.5, 1.9, VXC.sovD);   // 125 mm 2A46M: thermal sleeve, fume extractor
  V.box(1.1, 1.5, -.85, -.45, 1.9, 2.3, T80_SEAM); V.box(1.5, 1.6, -.8, -.5, 1.95, 2.28, VXC.lamp);   // Luna searchlight, LEFT of the gun
  V.cyl('z', -.3, .6, 0, .42, 1.9, 2.3, T80_SEAM); V.cyl('z', -.3, .6, 0, .3, 2.1, 2.38, T80_LID); V.box(-.2, .9, .8, 1.0, 2.3, 2.5, VXC.black);   // commander's cupola and NSVT, right
  V.cyl('z', -.4, -.6, 0, .36, 1.9, 2.24, T80_SEAM); V.cyl('z', -.4, -.6, 0, .26, 2.0, 2.3, T80_LID); V.box(.1, .4, -.7, -.45, 2.0, 2.36, T80_SCOPE);   // gunner's hatch and sight, left
  V.box(-1.8, -1.3, -.9, .9, 1.3, 1.8, VXC.sovD); V.cyl('y', -1.95, 0, 1.75, .17, -1.35, 1.35, rgba(142, 140, 108)); V.box(-2.1, -1.8, -.1, .1, 1.5, 1.95, T80_SEAM);   // stowage bin, and the pale snorkel tubes across the back
  for (const s of [-1, 1]) for (let q = 0; q < 3; q++) V.cyl('x', 0, s * 1.5, 1.7 + q * .1, .08, -.8 + q * .2, -.6 + q * .2, VXC.black);   // 902B smoke dischargers
  return V;
}
// ---- ZSU-23-4 Shilka, 1986: hull 6.54 x 3.13 m, huge flat turret, four 23 mm 2A7, RPK-2 radar raised ----
const SHILKA_G = rgba(98, 112, 72), SHILKA_G2 = rgba(86, 100, 64), SHILKA_D = rgba(54, 62, 40), SHILKA_LT = rgba(122, 134, 90), SHILKA_DISH = rgba(134, 144, 108), SHILKA_GUN = rgba(48, 50, 46), SHILKA_SCOPE = rgba(48, 66, 70);
const SHILKA_TOX = -.3;   // turret a little behind the middle
function vxSHILKAHull(ph = 0) {
  const V = new Vox(-3.4, 3.4, -1.6, 1.6, 1.7), cam = vxCamo([SHILKA_G, SHILKA_G2], .35, 111, [.68, .32]);
  const link = (x) => ((x / .17 + ph) % 1 + 1) % 1 < .5 ? VXC.trk : VXC.trkL;
  for (const s of [-1, 1]) {
    V.fill(-3.25, 3.25, s < 0 ? -1.5 : 1.14, s < 0 ? -1.14 : 1.5, 0, .85, (x, y, z) => z <= .85 - Math.max(0, Math.abs(x) - 2.7) * 1.0, x => link(x));
    V.box(-3.0, 2.9, s < 0 ? -1.6 : 1.1, s < 0 ? -1.1 : 1.6, .9, 1.0, cam);   // flat fender
    for (const [a, b] of [[-2.9, -1.9], [1.5, 2.5]]) V.box(a, b, s < 0 ? -1.55 : 1.2, s < 0 ? -1.2 : 1.55, .9, 1.2, (x, y) => Math.abs(x - (a + b) / 2) > (b - a) / 2 - .1 ? SHILKA_D : cam(x, y));
  }
  // hull: PT-76 family, a flat box with a long shallow bow
  V.box(-3.2, 2.0, -1.2, 1.2, .4, 1.45, cam);
  V.slope(1.9, 3.27, -1.2, 1.2, .4, 2.0, 1.45, 3.27, .85, cam);
  // driver's hatch and periscopes, front left
  V.cyl('z', 1.75, -.6, 0, .35, 1.3, 1.54, SHILKA_D); V.cyl('z', 1.75, -.6, 0, .25, 1.4, 1.6, SHILKA_LT); V.box(2.1, 2.2, -.8, -.4, 1.3, 1.52, SHILKA_SCOPE);
  V.box(2.4, 2.5, -1.15, 1.15, 1.2, 1.32, SHILKA_D);   // splash board across the bow
  for (const s of [-1, 1]) V.box(2.8, 3.0, s < 0 ? -1.1 : .9, s < 0 ? -.9 : 1.1, .9, 1.25, VXC.lamp);
  // engine deck and grilles at the back
  V.box(-3.1, -2.1, -1.0, 1.0, 1.3, 1.52, (x) => (Math.floor(x * 10 + .01) % 3) === 0 ? VXC.black : SHILKA_D);
  V.box(-3.1, -2.1, -.1, .1, 1.4, 1.54, SHILKA_G);
  return V;
}
function vxSHILKATur() {
  const V = new Vox(-2.4, 3.8, -1.65, 1.65, 3.6), cam = vxCamo([SHILKA_G, SHILKA_G2], .35, 112, [.68, .32]);
  // very wide flat box, its corners cut
  const P = [[1.35, -1.1], [1.35, 1.1], [.95, 1.55], [-1.3, 1.55], [-1.6, 1.25], [-1.6, -1.25], [-1.3, -1.55], [.95, -1.55]];
  V.plate(P, 1.45, 2.25, cam);
  for (const s of [-1, 1]) {
    V.box(-1.3, .9, s < 0 ? -1.55 : 1.4, s < 0 ? -1.4 : 1.55, 2.2, 2.34, SHILKA_LT);   // raised side bins
    V.box(-1.3, .9, s < 0 ? -1.4 : 1.3, s < 0 ? -1.3 : 1.4, 2.2, 2.27, SHILKA_D);
  }
  // gun bay at the front centre, and four barrels in two pairs
  V.box(.55, 1.4, -.8, .8, 2.2, 2.28, SHILKA_D);
  V.box(1.0, 1.6, -.75, .75, 1.7, 2.15, SHILKA_D);
  for (const y of [-.7, -.4, .2, .5]) {
    V.box(1.5, 2.5, y, y + .2, 1.9, 2.1, SHILKA_GUN);   // water jackets
    V.box(2.5, 3.5, y, y + .2, 1.9, 2.1, VXC.metal); V.box(3.5, 3.8, y, y + .2, 1.9, 2.1, VXC.black);   // flash hiders
  }
  // commander's cupola left, two more hatches behind the guns
  V.cyl('z', -.05, -.85, 0, .4, 2.2, 2.42, SHILKA_D); V.cyl('z', -.05, -.85, 0, .28, 2.3, 2.5, SHILKA_LT); V.box(.4, .5, -1.0, -.7, 2.2, 2.45, SHILKA_SCOPE);
  for (const [x, y] of [[-.45, 0], [-.1, .85]]) { V.cyl('z', x, y, 0, .32, 2.2, 2.3, SHILKA_D); V.cyl('z', x, y, 0, .22, 2.2, 2.34, SHILKA_LT); }
  // radar: a post at the back and the round dish raised on it, leaning a little
  V.box(-1.5, -1.2, -.2, .2, 2.2, 3.2, SHILKA_D);
  const D = (x, y) => Math.hypot(x + 1.45, y);
  V.fill(-2.25, -.65, -.8, .8, 2.9, 3.6, (x, y, z) => D(x, y) <= .75 && Math.abs(z - (3.25 + (x + 1.45) * .25)) <= .12, (x, y) => D(x, y) > .58 ? SHILKA_D : SHILKA_DISH);
  V.box(-1.5, -1.3, -.1, .1, 3.3, 3.55, SHILKA_D);   // feed at its centre
  return V;
}
