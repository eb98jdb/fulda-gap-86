// ---------------------------------------------------------------------------
// BLOCK MODELS, Soviet vehicles (nights 2 and 5 of the detail work, from 22 Dec 2026). The tools and the first four models are in
// 02v_voxel.js; vxInstall at the end of that file puts them into the game. x forward, y to the vehicle's right, z up, metres.
// ---------------------------------------------------------------------------
// ---- BRDM-2, 1986: hull 5.75 x 2.35 m over the tyres, 2.31 m high, boat-shaped amphibious scout car, BPU-1 turret with 14.5 mm KPVT ----
const BRDM2_G = rgba(117, 123, 79), BRDM2_G2 = rgba(103, 110, 70), BRDM2_LT = rgba(128, 134, 88), BRDM2_DK = rgba(62, 68, 44), BRDM2_SCOPE = rgba(48, 66, 70);   // a slightly greyer, yellower green than the BMP
const BRDM2_TOX = -.05;   // the turret sits in the middle of the hull
function vxBRDM2Hull(ph = 0) {   // from above the boat hull covers the wheels: only the outer edge of each tyre shows
  const V = new Vox(-3.0, 3.0, -1.3, 1.3, 2.5), cam = vxCamo([BRDM2_G, BRDM2_G2], .35, 101, [.68, .32]);
  // four big tyres, wheelbase 3.1 m; the tread bars turn with ph
  const tread = (x) => ((x / .3 + ph) % 1 + 1) % 1 < .34 ? VXC.trkL : VXC.rub;
  for (const s of [-1, 1]) for (const a of [1.4, -1.7]) V.fill(a - .6, a + .6, s < 0 ? -1.2 : .8, s < 0 ? -.8 : 1.2, 0, 1.2, (x, y, z) => (x - a) ** 2 + (z - .6) ** 2 <= .37, x => tread(x));
  V.box(-2.7, 2.4, -.8, .8, .35, 1.1, BRDM2_DK);
  // the broad lower deck: square at the stern, corners cut at the bow, falling away in front
  const P = [[2.88, -.7], [2.88, .7], [2.35, 1.12], [-2.85, 1.12], [-2.85, -1.12], [2.35, -1.12]];
  V.fill(-2.9, 2.9, -1.12, 1.12, .8, 1.25, (x, y, z) => inPoly(x, y, P) && z <= 1.25 - Math.max(0, x - 1.9) * .2 && (Math.abs(y) < .8 || z > .95 + Math.max(0, .25 - Math.min(Math.abs(x - 1.4), Math.abs(x + 1.7))) * .6), cam);
  // the upper hull on it: narrower, pointed in front, drawing in toward the stern, its sides leaning inward
  const Q = [[2.2, -.55], [2.2, .55], [1.5, 1.0], [-1.0, 1.0], [-2.85, .72], [-2.85, -.72], [-1.0, -1.0], [1.5, -1.0]];
  V.fill(-2.9, 2.2, -1, 1, 1.2, 1.8, (x, y, z) => { const k = Math.max(0, z - 1.25) * .42; return inPoly(x + k * 1.6, Math.sign(y) * (Math.abs(y) + k), Q) && z <= (x > -.95 ? 1.8 : 1.62 - Math.max(0, -x - 2.1) * .35); }, cam);
  // two armoured windscreens in the sloped front face, their shutters raised above
  for (const s of [-1, 1]) { V.box(1.65, 1.85, s < 0 ? -.6 : .15, s < 0 ? -.15 : .6, 1.5, 1.72, BRDM2_SCOPE); V.box(1.5, 1.6, s < 0 ? -.65 : .1, s < 0 ? -.1 : .65, 1.75, 1.88, BRDM2_LT); }
  // driver's hatch, left, and commander's, right: broad rounded plates either side of the gun
  for (const s of [-1, 1]) { V.cyl('z', 1.08, s * .4, 0, .38, 1.7, 1.86, BRDM2_DK); V.cyl('z', 1.08, s * .4, 0, .29, 1.8, 1.9, BRDM2_LT); V.box(1.36, 1.46, s < 0 ? -.55 : .3, s < 0 ? -.3 : .55, 1.8, 1.88, BRDM2_SCOPE); }
  // engine deck: three pairs of long oval lids across it, two square hatches behind, a seam down the middle
  for (const x of [-1.05, -1.35, -1.78]) for (const s of [-1, 1]) V.fill(x - .13, x + .13, s < 0 ? -.72 : .06, s < 0 ? -.06 : .72, 1.5, 1.7, (px, y) => { const v = Math.max(0, Math.abs(y - s * .39) - .2); return Math.hypot(px - x, v) <= .13; }, (px) => px < x - .05 ? BRDM2_DK : BRDM2_LT);
  V.fill(-2.75, -2.2, -.62, .62, 1.2, 1.62, (x, y, z) => z <= 1.66 - Math.max(0, -x - 2.1) * .35, (x, y) => Math.abs(y) < .06 || x > -2.27 || x < -2.69 || Math.abs(x + 2.5) < .05 ? BRDM2_DK : cam(x, y));
  // exhausts running back along each side, in pierced guards
  for (const s of [-1, 1]) { V.box(-2.9, -1.9, s * .84 - .07, s * .84 + .07, 1.25, 1.45, VXC.metal); V.box(-2.6, -2.05, s * .84 - .1, s * .84 + .1, 1.45, 1.52, (x) => (Math.floor(x * 10 + 40.01) & 1) ? VXC.black : BRDM2_LT); }
  V.box(-3.0, -2.85, -.2, .2, .9, 1.2, VXC.metal);   // water-jet cover at the stern
  V.slope(2.3, 2.72, -.5, .5, 1.0, 2.3, 1.26, 2.72, 1.16, BRDM2_DK);   // trim vane folded on the bow
  for (const s of [-1, 1]) for (const y of [.72, .9]) V.box(2.2, 2.4, s * y - .08, s * y + .08, 1.1, 1.38, y > .8 ? VXC.lamp : VXC.black);   // headlamps in pairs
  for (const s of [-1, 1]) { KIT.rail(V, -.4, .5, s * .92, 1.55, BRDM2_DK); KIT.line(V, 1.9, s * .6, 1.9, s * 1.1, .3); KIT.line(V, -.6, s * 1.0, -.6, s * 1.12, .3); }
  KIT.roll(V, 'x', -1.0, -.1, 1.04, 1.3, .1); V.cyl('z', -.75, -.68, 0, .11, 1.7, 1.9, BRDM2_DK); KIT.stain(V, -2.3, -2.9, .84, .25, .8); KIT.line(V, -.9, -.8, -.9, .8, .3); KIT.whip(V, -.95, -.8, -1.0, -.3);
  KIT.cable(V, [[1.8, -.95], [.6, -1.05], [-.8, -1.05]]); KIT.code(V, 2.05, -.2, .4);
  return V;
}
function vxBRDM2Tur() {
  const V = new Vox(-.9, 2.4, -.9, .9, 2.5), cam = vxCamo([BRDM2_G, BRDM2_G2], .35, 102, [.68, .32]);
  V.cyl('z', 0, 0, 0, .85, 1.8, 1.9, BRDM2_DK);   // turret ring
  V.fill(-.8, .8, -.8, .8, 1.9, 2.3, (x, y, z) => Math.hypot(x, y) <= .8 - (z - 1.9) * .85, cam);   // small cone, 1.6 m across its foot
  V.fill(-.8, -.55, -.35, .35, 1.9, 2.05, (x, y) => Math.hypot(x, y) > .55 && Math.hypot(x, y) < .8, (x, y) => (Math.floor(y * 10 + 40.01) & 1) ? VXC.black : BRDM2_LT);   // stowage rack at the back
  V.box(.4, .7, -.2, .3, 1.9, 2.2, BRDM2_DK);   // mantlet
  V.box(.6, 1.6, 0, .2, 2.0, 2.16, VXC.steel); V.box(1.5, 1.7, 0, .2, 2.0, 2.16, VXC.black);   // 14.5 mm KPVT, one block off centre so it holds at 1x
  V.box(.6, 1.0, -.2, -.1, 2.0, 2.1, VXC.black);   // coaxial PKT, left
  V.box(0, .3, -.4, -.2, 2.2, 2.38, BRDM2_DK); V.box(.3, .4, -.4, -.2, 2.2, 2.36, BRDM2_SCOPE);   // PP-61 sight, left
  V.box(1.2, 1.4, 0, .2, 2.0, 2.2, BRDM2_DK); KIT.line(V, -.6, 0, -.3, 0, .3);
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
  for (let q = -2; q <= 2; q++) { const y = q * .4; KIT.line(V, -.25, y, .1, y, .3); for (const x of [.55, -.45]) KIT.line(V, x, y - .1, x, y + .09, 0, KITC.strap); }   // straps and the seam round each container
  V.box(-.5, -.3, -.1, .1, 2.55, 2.7, AT5_ARM); KIT.code(V, .3, -.8, .15); KIT.code(V, .3, .7, .2);
  return V;
}
// ---- BTR-70, 1986: hull 7.54 x 2.80 m, 2.32 m high, eight wheels, long boat hull, BPU-1 turret forward, two engines at the rear ----
const BTR70_G = rgba(94, 110, 68), BTR70_G2 = rgba(81, 96, 58), BTR70_LT = rgba(116, 132, 84), BTR70_DK = rgba(54, 66, 42), BTR70_SCOPE = rgba(48, 66, 70);   // a cooler, darker green
const BTR70_TOX = .95;   // turret forward of the middle, just behind the driver and commander
function vxBTR70Hull(ph = 0) {
  const V = new Vox(-3.9, 3.9, -1.5, 1.5, 2.7), cam = vxCamo([BTR70_G, BTR70_G2], .35, 111, [.68, .32]);
  // eight tyres in two pairs with a wider gap between axles two and three
  const tread = (x) => ((x / .3 + ph) % 1 + 1) % 1 < .34 ? VXC.trkL : VXC.rub;
  for (const s of [-1, 1]) for (const a of [2.35, 1.0, -.8, -2.15]) V.fill(a - .55, a + .55, s < 0 ? -1.4 : .95, s < 0 ? -.95 : 1.4, 0, 1.1, (x, y, z) => (x - a) ** 2 + (z - .55) ** 2 <= .31, x => tread(x));
  V.box(-3.5, 3.3, -.95, .95, .45, 1.2, BTR70_DK);   // lower hull between the wheels
  // long boat hull: narrow bow, straight sides that leave the outer part of each tyre showing, tapered stern
  for (const s of [-1, 1]) V.plate([[3.4, s * .6], [2.95, s * 1.25], [2.75, s * 1.32], [-3.5, s * 1.32], [-3.65, s * 1.2], [-3.65, s * .6]], 1.1, 1.2, cam);   // the ledge along each side, over the wheels
  const P = [[3.77, -.7], [3.77, .7], [2.9, 1.13], [-2.9, 1.13], [-3.77, .75], [-3.77, -.75], [-2.9, -1.13], [2.9, -1.13]];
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
  // troop compartment: two square roof hatches one behind the other, small periscopes along the edges
  for (const [a, b] of [[-.55, .1], [-1.2, -.7]]) { V.box(a - .05, b + .05, -.4, .4, 1.8, 1.9, BTR70_DK); V.box(a, b, -.3, .3, 1.9, 1.98, BTR70_LT); }
  for (const s of [-1, 1]) {
    for (const x of [-.8, .2, 1.5]) V.box(x, x + .2, s < 0 ? -.95 : .85, s < 0 ? -.85 : .95, 1.7, 1.9, BTR70_SCOPE);
  }
  // twin engines at the rear: five long slats across the deck, two hatches behind them, an exhaust outboard of each
  V.box(-2.6, -1.3, -.95, .95, 1.6, 1.9, BTR70_DK); for (let q = 0; q < 5; q++) V.box(-2.5, -1.4, -1 + q * .4, -.7 + q * .4, 1.86, 1.96, x => x < -2.35 || x > -1.55 ? BTR70_LT : BTR70_G);
  for (const s of [-1, 1]) {
    V.box(-3.45, -2.7, s < 0 ? -.75 : .1, s < 0 ? -.1 : .75, 1.4, 1.78, BTR70_DK); V.box(-3.35, -2.8, s < 0 ? -.65 : .2, s < 0 ? -.2 : .65, 1.7, 1.84, BTR70_LT);
    V.box(-3.2, -2.3, s < 0 ? -1.1 : .9, s < 0 ? -.9 : 1.1, 1.6, 1.9, VXC.metal); V.box(-3.3, -3.15, s < 0 ? -1.1 : .9, s < 0 ? -.9 : 1.1, 1.6, 1.9, VXC.black);
  }
  V.box(-3.8, -3.6, -.35, .35, 1.0, 1.45, VXC.black);   // water-jet cover at the stern
  for (const s of [-1, 1]) { KIT.rail(V, -1.2, -.2, s * 1.05, 1.62, BTR70_DK); KIT.rail(V, .5, 1.5, s * 1.05, 1.62, BTR70_DK); KIT.stain(V, -3.15, -3.8, s * .95, .25, .9); KIT.line(V, -1.4, s * .1, -1.4, s * 1.1, .35); }
  KIT.cable(V, [[2.9, .85], [1.9, 1.02], [.4, 1.02]]); KIT.roll(V, 'x', -1.3, .2, -.98, 1.75, .16);  KIT.cans(V, .35, .55, 1.8, 1); KIT.whip(V, 1.45, -.85, -1.4, -.3);
  KIT.line(V, 2.85, -.9, 2.85, .9, .3); 
  KIT.man(V, 2.0, .5, 1.95, { r: .25, h: rgba(40, 40, 42), b: rgba(74, 76, 80), pad: true });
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
  V.box(1.2, 1.4, 0, .2, 2.05, 2.25, BTR70_DK); V.box(-.05, .25, -.45, -.25, 2.2, 2.4, BTR70_DK); V.box(.25, .35, -.45, -.25, 2.2, 2.36, BTR70_SCOPE);   // sight
  return V;
}
// ---- PT-76B, 1986: hull 6.91 x 3.14 m, 2.26 m high, 7.63 m with gun, flat amphibious boat hull, 76 mm D-56TS ----
const PT76_G = rgba(114, 116, 66), PT76_G2 = rgba(99, 102, 56), PT76_LT = rgba(134, 136, 82), PT76_DK = rgba(66, 70, 40), PT76_SCOPE = rgba(48, 66, 70);   // a warmer, browner olive
const PT76_TOX = .45;   // turret forward, its middle 2.95 m back from the bow
function vxPT76Hull(ph = 0) {
  const V = new Vox(-3.6, 3.6, -1.65, 1.65, 2.0), cam = vxCamo([PT76_G, PT76_G2], .35, 121, [.68, .32]);   // laid out from a top-down photograph: broad boat nose, sides coming in again at the stern
  // 0.36 m tracks, seen where they run out past the fenders; links every 0.17 m
  const link = (x) => ((x / .17 + ph) % 1 + 1) % 1 < .5 ? VXC.trk : VXC.trkL;
  for (const s of [-1, 1]) {
    V.fill(-3.4, 3.1, s < 0 ? -1.57 : 1.1, s < 0 ? -1.1 : 1.57, 0, .9, (x, y, z) => z <= .9 - Math.max(0, Math.abs(x + .15) - 2.7) * 1.1, x => link(x));
  }
  // wide flat hull: broad wedge bow with cut corners, long shallow glacis, level deck
  const P = [[3.45, -1.05], [3.45, 1.05], [.6, 1.5], [-2.5, 1.5], [-3.4, 1.15], [-3.4, -1.15], [-2.5, -1.5], [.6, -1.5]];
  V.fill(-3.4, 3.5, -1.5, 1.5, .4, 1.4, (x, y, z) => inPoly(x, y, P) && (z > .85 || Math.abs(y) < 1.1) && z >= .4 + Math.max(0, x - 2.7) * .7 && z <= 1.4 - Math.max(0, x - 1.9) * .33, cam);
  V.slope(2.55, 3.15, -1.0, 1.0, .7, 2.55, 1.28, 3.15, 1.08, PT76_DK); V.slope(2.65, 3.05, -.9, .9, .9, 2.65, 1.34, 3.05, 1.2, PT76_LT);   // trim vane folded on the glacis
  for (const s of [-1, 1]) V.box(2.3, 2.5, s < 0 ? -1.1 : .9, s < 0 ? -.9 : 1.1, 1.1, 1.4, VXC.lamp);   // headlamps
  V.cyl('z', 1.95, 0, 0, .38, 1.3, 1.48, PT76_DK); V.cyl('z', 1.95, 0, 0, .27, 1.4, 1.52, PT76_LT); V.box(2.35, 2.45, -.25, .25, 1.3, 1.46, PT76_SCOPE);   // driver's hatch and periscopes, centre front
  // engine deck as on the plan: long centre hatch, louvred intake on the left, plain panel on the right, the two water-jet covers with their crossed ribs
  const seam = (x0, x1, y0, y1, col) => V.box(x0, x1, y0, y1, 1.3, 1.46, (x, y) => x - x0 < .06 || x1 - x < .06 || y - y0 < .06 || y1 - y < .06 ? PT76_DK : col ? col(x, y) : cam(x, y));
  seam(-2.1, -.8, -.4, .4); V.box(-1.9, -.95, -.25, .25, 1.4, 1.54, PT76_LT); V.box(-1.05, -.9, -.2, .2, 1.45, 1.58, PT76_DK);
  seam(-2.0, -.8, -1.05, -.45, (x) => (Math.floor(x * 10 + 40.01) & 1) ? VXC.black : PT76_DK); seam(-1.9, -.95, .55, 1.05);
  seam(-1.95, -.9, -1.45, -1.15, (x, y) => (Math.floor(x * 10 + 40.01) % 3) ? cam(x, y) : PT76_DK);
  seam(-2.95, -2.4, -.35, .35);
  for (const s of [-1, 1]) seam(-2.95, -2.25, s < 0 ? -1.2 : .55, s < 0 ? -.55 : 1.2, (x, y) => { const u = x + 2.6, w = y - s * .875; return Math.abs(Math.abs(u) - Math.abs(w)) < .07 ? PT76_LT : Math.hypot(u, w) < .14 ? PT76_DK : cam(x, y); });
  KIT.line(V, .1, -1.4, .1, 1.4, .3); KIT.line(V, 1.5, -1.3, 1.5, 1.3, .35);
  // twin water-jet outlets standing off the stern plate
  for (const s of [-1, 1]) { V.box(-3.55, -3.25, s < 0 ? -1.0 : .4, s < 0 ? -.4 : 1.0, .6, 1.2, VXC.metal); V.box(-3.55, -3.4, s < 0 ? -.9 : .5, s < 0 ? -.5 : .9, 1.1, 1.24, VXC.black); }
  KIT.cable(V, [[-.6, 1.3], [.6, 1.3], [1.7, 1.12], [2.5, .8]]); KIT.stain(V, -1.2, -2.6, -.7, .3, .8); KIT.line(V, -.72, -1.4, -.72, 1.4, .3);
  for (const s of [-1, 1]) { KIT.rail(V, -.5, .4, s * 1.4, 1.4, PT76_LT); KIT.line(V, 2.55, s * .2, 2.55, s * .9, .3); } V.box(-.65, -.25, -1.45, -1.2, 1.4, 1.7, KITC.can); KIT.code(V, 2.35, .3, .5);
  return V;
}
function vxPT76Tur() {
  const V = new Vox(-1.3, 3.85, -1.3, 1.3, 3.0), cam = vxCamo([PT76_G, PT76_G2], .35, 122, [.68, .32]);
  V.cyl('z', 0, 0, 0, 1.16, 1.4, 1.5, PT76_DK);   // turret ring
  V.fill(-1.15, 1.15, -1.15, 1.15, 1.5, 2.1, (x, y, z) => Math.hypot(x, y) <= 1.12 - (z - 1.5) * .58, cam);   // a round cone with a flat roof 1.5 m across
  V.box(.8, 1.15, -.35, .35, 1.6, 1.95, PT76_DK);   // mantlet
  V.box(1.1, 3.45, -.1, .1, 1.7, 1.9, VXC.metal);   // 76 mm D-56TS
  V.box(2.6, 3.0, -.2, .2, 1.7, 1.9, PT76_DK);   // fume extractor
  V.box(3.35, 3.45, -.2, .2, 1.7, 1.9, VXC.black); V.box(3.45, 3.55, -.1, .1, 1.7, 1.9, VXC.metal); V.box(3.55, 3.7, -.2, .2, 1.7, 1.9, VXC.black);   // two-baffle muzzle brake
  V.cyl('z', -.1, -.35, 0, .31, 2.0, 2.18, PT76_DK); V.cyl('z', -.1, -.35, 0, .22, 2.1, 2.22, PT76_LT);   // commander's cupola, left
  V.cyl('z', -.1, .32, 0, .34, 2.0, 2.14, PT76_DK); V.cyl('z', -.1, .32, 0, .26, 2.1, 2.2, cam); V.cyl('z', -.1, .32, 0, .14, 2.2, 2.26, PT76_LT);   // loader's hatch, right
  V.box(.3, .55, -.45, -.2, 2.0, 2.26, PT76_DK); V.box(.55, .65, -.45, -.2, 2.0, 2.22, PT76_SCOPE);   // sight, left of the gun
  V.cyl('z', -.62, 0, 0, .13, 1.9, 2.18, VXC.metal);   // ventilator dome at the back
  KIT.whip(V, -.6, .6, -.6, .5); for (const s of [-1, 1]) KIT.rail(V, -.35, .35, s * .98, 1.7, PT76_LT);
  KIT.man(V, -.1, -.35, 2.2, { r: .26, h: rgba(40, 40, 42), b: rgba(74, 76, 80), pad: true });
  return V;
}
// ---- T-64BV, 1986: hull 6.45 x 3.41 m, gun 9.22 m overall, compact cast turret under Kontakt-1 ----
const T64_G = rgba(76, 94, 52), T64_G2 = rgba(66, 82, 46), T64_ERA = rgba(104, 120, 70), T64_SEAM = rgba(38, 46, 28), T64_HUB = rgba(120, 126, 92), T64_SCOPE = rgba(48, 66, 70);
const T64_ERA2 = rgba(82, 98, 56);
const T64_TOX = -.3;   // the turret sits just behind the middle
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
  for (const x of [2.0, 2.3, 2.6, 2.9]) { const z = 1.3 - (x - 1.9) * .5; V.box(x, x + .3, -.9, .9, z - .3, z + .1, (px, py) => px > x + .2 || Math.floor((Math.abs(py) + .01) * 10) % 5 === 4 ? T64_SEAM : T64_ERA); }
  for (const s of [-1, 1]) V.box(1.6, 1.98, s < 0 ? -.9 : .5, s < 0 ? -.5 : .9, 1.1, 1.44, (x) => x > 1.88 ? T64_SEAM : T64_ERA);   // more bricks either side of the hatch
  // driver's hatch on the centre line, with his periscope
  V.cyl('z', 1.55, 0, 0, .35, 1.2, 1.46, T64_SEAM); V.cyl('z', 1.55, 0, 0, .25, 1.3, 1.52, T64_HUB); V.box(1.85, 1.95, -.2, .2, 1.2, 1.44, T64_SCOPE);
  // engine deck: the slatted air intake, the long outlet flap behind it, a mesh strip on the left and the bolted cover at the stern
  V.box(-1.9, -1.5, -.65, .65, 1.2, 1.38, (x, y) => (Math.floor(y * 10 + 40.01) % 3) === 0 || Math.abs(x + 1.7) < .05 ? T64_HUB : VXC.black);
  V.box(-2.2, -2.0, -.95, .95, 1.2, 1.4, (x) => x < -2.12 ? T64_SEAM : T64_ERA); V.box(-2.3, -2.22, -.95, .95, 1.2, 1.36, VXC.black);
  V.box(-2.95, -2.35, -.7, .75, 1.2, 1.38, (x, y) => x > -2.41 || x < -2.89 || Math.abs(y) > .64 || Math.hypot(x + 2.65, y - .1) < .1 ? T64_SEAM : cam(x, y));
  V.box(-2.9, -2.2, -1.0, -.8, 1.2, 1.4, (x, y) => (Math.floor(x * 10 + 40.01) & 1) ? VXC.black : VXC.sovD);
  V.box(-3.3, -3.2, -1.0, 1.0, .5, 1.1, VXC.sovD);
  V.cyl('y', -3.18, 0, 1.3, .13, -1.45, 1.45, VXC.wood);   // unditching log
  KIT.cable(V, [[-2.9, 1.08], [-1.2, 1.1], [.5, 1.05], [1.4, .9]]); KIT.stain(V, -2.7, -3.3, 0, 1.0, .5); KIT.line(V, -1.4, -1.1, -1.4, 1.1, .35);
  for (const s of [-1, 1]) { V.box(2.95, 3.1, s * .98 - .1, s * .98 + .1, .7, 1.1, VXC.lamp); V.box(3.1, 3.2, s * .98 - .2, s * .98 + .2, .7, 1.15, VXC.black); }
  return V;
}
function vxT64Tur() {
  const V = new Vox(-1.9, 6.4, -1.7, 1.7, 2.5), cam = vxCamo([T64_G, T64_G2], .35, 102, [.7, .3]);
  V.dome(.15, 0, 1.2, 1.25, 1.25, 0, 2.15, 2.2, cam);   // compact cast turret
  // Kontakt-1 on the turret front: two swept slabs, each five bricks long and two deep, and a block of tiles on the roof between them
  for (const s of [-1, 1]) { const at = (x, y) => [-(x - 1.36) * .66 + (Math.abs(y) - .52) * .75, (x - 1.36) * .75 + (Math.abs(y) - .52) * .66];
    V.fill(.2, 1.9, s < 0 ? -1.65 : .2, s < 0 ? -.2 : 1.65, 1.4, 2.05, (x, y, z) => { const [u, w] = at(x, y); return u >= 0 && u <= 1.25 && Math.abs(w) <= .32 - Math.max(0, z - 1.85) * .5; }, (x, y) => { const [u, w] = at(x, y); return w < -.24 ? T64_SEAM : (Math.floor(u / .25) + (w > 0 ? 1 : 0)) & 1 ? T64_ERA : T64_ERA2; }); }
  V.box(.2, 1.3, -.4, .4, 1.9, 2.24, (x, y) => (Math.floor((x - .2) * 10 + .01) % 3) === 2 || (Math.floor((y + .4) * 10 + .01) % 4) === 3 ? T64_SEAM : T64_ERA);
  V.box(.9, 1.5, -.25, .25, 1.5, 1.85, VXC.sovD);   // mantlet
  V.cyl('x', 0, 0, 1.68, .1, 1.4, 6.3, VXC.metal);   // 125 mm 2A46
  V.cyl('x', 0, 0, 1.68, .14, 3.2, 4.0, T64_SEAM);   // fume extractor
  V.box(1.0, 1.5, -.8, -.4, 1.85, 2.3, T64_SEAM); V.box(1.5, 1.6, -.75, -.45, 1.9, 2.25, VXC.lamp);   // Luna searchlight, LEFT of the gun
  V.cyl('z', -.25, .55, 0, .42, 1.9, 2.24, T64_SEAM); V.cyl('z', -.25, .55, 0, .32, 2.1, 2.3, VXC.sovG); V.box(-.1, .9, .5, .6, 2.3, 2.45, VXC.black); V.box(0, .4, .44, .7, 2.28, 2.4, VXC.sovD);   // commander's cupola and NSVT, right
  V.cyl('z', -.35, -.55, 0, .35, 1.9, 2.2, T64_SEAM); V.cyl('z', -.35, -.55, 0, .25, 2.0, 2.26, VXC.sovG);   // gunner's hatch, left
  for (const x of [-.35, .1]) for (let q = 0; q < 4; q++) V.box(x + (q & 1) * .15, x + (q & 1) * .15 + .1, -1.45 + (q >> 1) * .2, -1.35 + (q >> 1) * .2, 1.6, 1.95, q & 1 ? VXC.sovD : VXC.black);   // smoke dischargers, left side
  V.box(-1.0, -.7, .75, 1.2, 1.4, 1.8, VXC.sovD); V.box(-1.0, -.7, -1.2, -.75, 1.4, 1.8, VXC.sovD); V.cyl('y', -1.05, 0, 1.75, .13, -1.15, 1.15, T64_HUB); for (const y of [-.7, .6]) V.box(-1.15, -.95, y, y + .1, 1.75, 1.95, T64_SEAM);   // small bins, and the snorkel tube across the back
  KIT.whip(V, -.85, .8, -.7, .4); V.cyl('x', 0, 0, 1.68, .12, 4.8, 5.0, T64_G2); V.box(6.25, 6.4, -.1, .1, 1.6, 1.75, VXC.black);
  V.box(.15, .45, -.7, -.45, 2.05, 2.35, T64_SEAM); V.box(.45, .55, -.7, -.45, 2.1, 2.3, T64_SCOPE);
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
  KIT.cable(V, [[-2.4, 1.05], [-.9, 1.12], [.8, 1.12], [1.8, .95]]); KIT.stain(V, -3.0, -2.2, 0, .9, .45); KIT.line(V, -1.4, -1.15, -1.4, 1.15, .35); KIT.roll(V, 'x', -2.9, -1.7, -1.42, 1.38, .15);
  for (const s of [-1, 1]) { V.box(3.05, 3.2, s * 1.0 - .1, s * 1.0 + .1, .8, 1.15, VXC.lamp); V.box(3.2, 3.3, s * 1.0 - .2, s * 1.0 + .2, .8, 1.2, VXC.black); V.box(-3.55, -3.45, s * 1.35 - .28, s * 1.35 + .28, 1.0, 1.42, KITC.strap); }
  V.cyl('y', -3.0, 0, 1.62, .13, -1.3, 1.3, VXC.wood);   // unditching log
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
  KIT.whip(V, -1.1, -.8, -.8, -.5); V.box(6.1, 6.2, 0, .1, 1.6, 1.8, VXC.black); V.box(4.8, 5.0, -.1, .2, 1.55, 1.85, T80_G2); V.box(.75, 1.05, .35, .6, 2.0, 2.3, T80_SEAM);   // number, aerial, black mouth, sleeve joint
  KIT.cans(V, -1.75, .95, 1.4, 1); KIT.line(V, -1.05, -.9, -1.05, .9, .25);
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
  KIT.cable(V, [[1.9, 1.05], [2.4, .8], [2.6, .2]]); KIT.links(V, 2.55, -.8, 0, 1.15); KIT.stain(V, -2.2, -3.2, .5, .5, .6); for (const s of [-1, 1]) KIT.rail(V, -1.7, -.6, s * 1.4, 1.0, SHILKA_LT); KIT.line(V, 1.35, -1.15, 1.35, 1.15, .3); KIT.code(V, 2.25, .3, .6);
  return V;
}
function vxSHILKATur() {
  const V = new Vox(-2.4, 3.8, -1.65, 1.65, 3.6), cam = vxCamo([SHILKA_G, SHILKA_G2], .35, 112, [.68, .32]);
  // very wide flat box, its corners cut
  const P = [[.5, -.5], [.5, .5], [2, .5], [2, .95], [1.6, 1.4], [1.3, 1.55], [-1.3, 1.55], [-1.6, 1.25], [-1.6, -1.25], [-1.3, -1.55], [1.3, -1.55], [1.6, -1.4], [2, -.95], [2, -.5]];   // the guns lie in a slot between two armoured boxes
  V.plate(P, 1.45, 2.25, cam);
  for (const s of [-1, 1]) {
    V.box(-1.3, .9, s < 0 ? -1.55 : 1.4, s < 0 ? -1.4 : 1.55, 2.2, 2.34, SHILKA_LT);   // raised side bins
    V.box(-1.3, .9, s < 0 ? -1.4 : 1.3, s < 0 ? -1.3 : 1.4, 2.2, 2.27, SHILKA_D);
  }
  // gun bay at the front centre, and four barrels in two pairs
  V.box(.4, .9, -.5, .5, 1.5, 2.28, x => Math.floor(x * 10 + .01) & 1 ? VXC.black : SHILKA_D);
  V.box(.8, 1.5, -.4, .4, 1.6, 2.1, SHILKA_D);
  for (const y of [-.3, .1]) for (const [z, d] of [[1.6, 0], [1.95, .1]]) {   // two over two, close together
    V.box(1.3, 2.5 - d, y, y + .2, z, z + .2, SHILKA_GUN);   // water jackets
    V.box(2.5 - d, 3.5, y, y + .2, z, z + .2, VXC.metal); V.box(3.5 - d, 3.8 - d, y, y + .2, z, z + .2, VXC.black);   // flash hiders
  }
  for (const s of [-1, 1]) { KIT.line(V, .95, s * .55, .95, s * 1.5, .3); KIT.line(V, 1.5, s * .55, 1.5, s * 1.4, .22); }
  // commander's cupola left, two more hatches behind the guns
  V.cyl('z', -.05, -.85, 0, .4, 2.2, 2.42, SHILKA_D); V.cyl('z', -.05, -.85, 0, .28, 2.3, 2.5, SHILKA_LT); V.box(.4, .5, -1.0, -.7, 2.2, 2.45, SHILKA_SCOPE);
  for (const [x, y] of [[-.45, 0], [-.1, .85]]) { V.cyl('z', x, y, 0, .32, 2.2, 2.3, SHILKA_D); V.cyl('z', x, y, 0, .22, 2.2, 2.34, SHILKA_LT); }
  // radar: a post at the back and the round dish raised on it, leaning a little
  V.box(-1.5, -1.2, -.2, .2, 2.2, 3.2, SHILKA_D);
  const D = (x, y) => Math.hypot(x + 1.35, y);
  V.fill(-2, -.7, -.65, .65, 2.9, 3.6, (x, y, z) => D(x, y) <= .56 && Math.abs(z - (3.25 + (x + 1.35) * .25)) <= .12, (x, y) => D(x, y) > .43 ? SHILKA_D : SHILKA_DISH);
  V.box(-1.5, -1.3, -.1, .1, 3.3, 3.55, SHILKA_D);   // feed at its centre
  for (const y of [-.2, .2]) { for (const x of [1.8, 2.2]) KIT.line(V, x, y - .1, x, y + .1, 0, VXC.black); KIT.stain(V, 1.5, .8, y * 3.4, .15, .6); }   // clamps round the water jackets, powder on the roof ahead of the bay
  KIT.line(V, -1.5, -.45, .5, -.45, .28); KIT.line(V, -.75, -1.25, -.75, 1.25, .28); KIT.roll(V, 'x', -1.2, -.3, 1.48, 2.45, .13); KIT.whip(V, -1.2, 1.1, -.9, .3); V.box(-1.1, -.9, .3, .9, 2.2, 2.35, VXC.metal);
  KIT.man(V, -.05, -.85, 2.45, { r: .28, h: rgba(40, 40, 42), b: rgba(74, 76, 80), pad: true });
  return V;
}
// ---- night 5 (23 Dec) ----
// ---- BMD-1, 1986: hull 5.4 x 2.63 m, 1.97 m high, very short airborne carrier, pointed bow, small 73 mm turret forward of the middle ----
const BMD_G = rgba(108, 119, 79), BMD_G2 = rgba(94, 106, 70), BMD_LT = rgba(128, 138, 94), BMD_DK = rgba(60, 68, 46), BMD_SCOPE = rgba(48, 66, 70), BMD_MSL = rgba(152, 148, 104);   // a paler, greyer green than the BMP
const BMD_TOX = .3;   // turret forward of the middle, the engine behind
function vxBMDHull(ph = 0) {
  const V = new Vox(-3.0, 2.9, -1.4, 1.4, 2.4), cam = vxCamo([BMD_G, BMD_G2], .35, 131, [.68, .32]);
  // narrow tracks, seen where they run out past the fenders; links every 0.17 m
  const link = (x) => ((x / .17 + ph) % 1 + 1) % 1 < .5 ? VXC.trk : VXC.trkL;
  for (const s of [-1, 1]) {
    V.fill(-2.65, 2.3, s < 0 ? -1.3 : 1.0, s < 0 ? -1.0 : 1.3, 0, .8, (x, y, z) => z <= .8 - Math.max(0, Math.abs(x + .15) - 2.1) * 1.0, x => link(x));
    V.box(-2.4, 1.85, s < 0 ? -1.32 : 1.0, s < 0 ? -1.0 : 1.32, .85, 1.0, cam);   // flat fender
    V.box(-2.4, 1.85, s < 0 ? -1.32 : 1.22, s < 0 ? -1.22 : 1.32, .7, 1.0, BMD_DK);
  }
  // hull: the sharp pointed bow is the BMD's mark in plan
  const P = [[2.7, -.2], [2.7, .2], [2.45, .75], [2.1, 1.1], [1.7, 1.2], [-2.6, 1.2], [-2.7, .95], [-2.7, -.95], [-2.6, -1.2], [1.7, -1.2], [2.1, -1.1], [2.45, -.75]];
  V.fill(-2.7, 2.7, -1.2, 1.2, .45, 1.35, (x, y, z) => inPoly(x, y, P) && z <= 1.35 - Math.max(0, x - 1.6) * .34, cam);
  V.slope(2.0, 2.45, -.4, .4, .9, 2.0, 1.32, 2.45, 1.16, BMD_DK);   // trim vane folded on the bow
  // bow machine guns at the two front corners
  for (const s of [-1, 1]) V.box(1.8, 2.4, s < 0 ? -.8 : .6, s < 0 ? -.6 : .8, 1.0, 1.2, VXC.black);
  // driver centre front; commander to the left and bow gunner to the right, a little behind
  for (const [x, y, r] of [[1.6, 0, .3], [1.25, -.75, .28], [1.25, .75, .28]]) { V.cyl('z', x, y, 0, r, 1.25, 1.42, BMD_DK); V.cyl('z', x, y, 0, r - .09, 1.35, 1.48, BMD_LT); }
  V.box(1.9, 2.0, -.2, .2, 1.2, 1.38, BMD_SCOPE);
  // the big curved hatch of the troop compartment, wrapped round the back of the turret
  V.fill(-1.3, -.2, -1.05, 1.05, 1.3, 1.44, (x, y) => { const d = Math.hypot(x - .3, y * .9); return d > .9 && d < 1.3 && x < -.3; }, (x, y) => { const d = Math.hypot(x - .3, y * .9); return d < 1.0 || d > 1.2 || Math.abs(y) < .06 ? BMD_DK : BMD_LT; });
  // engine at the rear: two square louvred vents side by side
  for (const s of [-1, 1]) {
    V.box(-2.4, -1.4, s < 0 ? -1.0 : .1, s < 0 ? -.1 : 1.0, 1.3, 1.46, BMD_LT);
    V.fill(-2.3, -1.5, s < 0 ? -.9 : .2, s < 0 ? -.2 : .9, 1.4, 1.48, null, (x) => (Math.floor(x * 5 + 40.01) & 1) ? VXC.black : BMD_DK);
    V.box(-2.9, -2.65, s < 0 ? -.9 : .4, s < 0 ? -.4 : .9, .6, 1.15, VXC.metal); V.box(-2.9, -2.8, s < 0 ? -.8 : .5, s < 0 ? -.5 : .8, 1.05, 1.18, VXC.black);   // water-jet outlets
  }
  // whip aerial at the left rear, leaning back
  V.fill(-2.95, -1.35, -1.15, -1.05, 1.3, 2.3, (x, y, z) => Math.abs(z - (1.4 + (-1.4 - x) * .55)) <= .09, VXC.black);
  KIT.cable(V, [[-1.3, -1.12], [.2, -1.12], [1.5, -.95]]); KIT.links(V, 1.95, -.75, -.45, 1.1); KIT.roll(V, 'y', -.95, .95, -2.55, 1.42, .14); KIT.stain(V, -1.4, -2.6, 1.05, .25, .8); KIT.rail(V, -1.2, .4, 1.15, 1.35, BMD_LT); KIT.line(V, .95, -1.1, .95, 1.1, .3);
  KIT.man(V, 1.25, -.75, 1.45, { r: .22, h: rgba(62, 104, 186), b: rgba(136, 132, 92) });
  return V;
}
function vxBMDTur() {
  const V = new Vox(-1.1, 2.7, -1.0, 1.0, 2.4), cam = vxCamo([BMD_G, BMD_G2], .35, 132, [.68, .32]);
  V.cyl('z', 0, 0, 0, .86, 1.3, 1.45, BMD_DK);   // turret ring
  V.fill(-.85, .85, -.85, .85, 1.4, 1.9, (x, y, z) => Math.hypot(x, y) <= .82 - (z - 1.4) * .6, cam);   // small flat cone
  V.box(.55, .9, -.25, .35, 1.45, 1.8, BMD_DK);   // mantlet
  V.box(.8, 2.6, -.1, .2, 1.6, 1.76, VXC.steel); V.box(2.5, 2.7, -.1, .2, 1.6, 1.78, VXC.black);   // short 73 mm 2A28, one block off centre so it holds at 1x
  // Malyutka on its rail above the gun
  V.box(.6, 1.5, 0, .2, 1.8, 1.9, VXC.black); V.box(.7, 1.3, 0, .2, 1.9, 2.02, BMD_MSL); V.box(.7, .8, -.1, .3, 1.9, 2.0, BMD_MSL);
  V.cyl('z', -.2, -.3, 0, .32, 1.75, 1.95, BMD_DK); V.cyl('z', -.2, -.3, 0, .22, 1.85, 2.0, BMD_LT);   // gunner's hatch, left
  V.box(.2, .5, -.55, -.3, 1.7, 2.02, BMD_DK); V.box(.5, .6, -.55, -.3, 1.7, 1.98, BMD_SCOPE);   // gunner's sight
  V.cyl('z', .25, .55, 0, .16, 1.5, 1.85, VXC.lamp);   // searchlight at the right front
  V.box(1.5, 1.6, -.1, .2, 1.6, 1.82, BMD_DK);
  return V;
}
// ---- 9K35 Strela-10 (SA-13), 1986: MT-LB hull 6.45 x 2.85 m, flat-sided box, launch turret with four missile boxes behind the middle ----
const SA13_G = rgba(98, 107, 66), SA13_G2 = rgba(85, 94, 57), SA13_LT = rgba(120, 128, 82), SA13_DK = rgba(56, 62, 40), SA13_BOX = rgba(150, 156, 110), SA13_DISH = rgba(150, 154, 124), SA13_SCOPE = rgba(48, 66, 70);
const SA13_Y = [-.96, -.62, .3, .64];   // the four boxes, two close pairs: 1.9 m over all
const SA13_TOX = -.8;   // launcher pivot, behind the middle
function vxSA13Hull(ph = 0) {
  const V = new Vox(-3.4, 3.4, -1.55, 1.55, 2.5), cam = vxCamo([SA13_G, SA13_G2], .35, 141, [.68, .32]);
  const link = (x) => ((x / .17 + ph) % 1 + 1) % 1 < .5 ? VXC.trk : VXC.trkL;
  for (const s of [-1, 1]) {
    V.fill(-3.25, 3.25, s < 0 ? -1.45 : 1.1, s < 0 ? -1.1 : 1.45, 0, .9, (x, y, z) => z <= .9 - Math.max(0, Math.abs(x) - 2.75) * 1.0, x => link(x));
    V.box(-3.0, 2.8, s < 0 ? -1.45 : 1.3, s < 0 ? -1.3 : 1.45, .85, 1.05, SA13_DK);   // narrow track guard
  }
  // hull: one long flat box, blunt at both ends, with a short sloping nose
  const P = [[3.25, -1.0], [3.25, 1.0], [2.9, 1.33], [-3.2, 1.33], [-3.2, -1.33], [2.9, -1.33]];
  V.fill(-3.2, 3.3, -1.35, 1.35, .45, 1.65, (x, y, z) => inPoly(x, y, P) && z <= 1.65 - Math.max(0, x - 2.35) * .75, cam);
  V.box(2.95, 3.1, -.95, .95, .9, 1.25, SA13_DK);   // trim vane on the nose
  // two windscreens in the front slope, driver left and commander right with a hatch each behind
  for (const s of [-1, 1]) {
    V.box(2.4, 2.65, s < 0 ? -1.05 : .25, s < 0 ? -.25 : 1.05, 1.3, 1.62, SA13_SCOPE); V.box(2.3, 2.4, s < 0 ? -1.1 : .2, s < 0 ? -.2 : 1.1, 1.6, 1.72, SA13_LT);
    V.cyl('z', 1.3, s * .7, 0, .36, 1.6, 1.72, SA13_DK); V.cyl('z', 1.3, s * .7, 0, .26, 1.7, 1.78, SA13_LT);
    V.box(2.75, 2.95, s < 0 ? -1.25 : 1.05, s < 0 ? -1.05 : 1.25, 1.0, 1.4, VXC.lamp);   // headlamps
  }
  // engine behind the cab: grille on the left of the roof, exhaust on the right
  V.box(-.3, .95, -1.28, -.82, 1.6, 1.74, (x) => (Math.floor(x * 5 + 40.01) & 1) ? VXC.black : SA13_DK);
  V.box(-.3, .9, -.72, .5, 1.6, 1.72, SA13_LT); V.box(.3, .75, -.2, .2, 1.7, 1.78, SA13_DK); V.box(.2, .9, .85, 1.1, 1.6, 1.76, VXC.metal); V.box(.3, .8, 1.1, 1.3, 1.6, 1.74, VXC.black);   // its big cover plate beside the grille
  V.cyl('z', SA13_TOX, 0, 0, 1.0, 1.6, 1.72, SA13_DK);   // turret ring
  // two roof hatches and the doors at the stern
  for (const s of [-1, 1]) { V.box(-2.95, -2.2, s < 0 ? -1.0 : .15, s < 0 ? -.15 : 1.0, 1.6, 1.72, SA13_DK); V.box(-2.85, -2.3, s < 0 ? -.9 : .25, s < 0 ? -.25 : .9, 1.7, 1.78, SA13_LT); V.box(-3.3, -3.2, s < 0 ? -.95 : .1, s < 0 ? -.1 : .95, .7, 1.45, SA13_DK); }
  KIT.cable(V, [[2.3, -1.2], [1.0, -1.25], [0, -1.2]]); KIT.roll(V, 'y', -1.1, 1.1, -3.05, 1.8, .15); KIT.stain(V, 1.0, -.2, 1.15, .2, .8);  for (const s of [-1, 1]) KIT.rail(V, -2.1, -1.4, s * 1.22, 1.6, SA13_LT); KIT.line(V, 2.05, -1.2, 2.05, 1.2, .3); KIT.whip(V, 1.0, 1.2, -1.5, .15); KIT.code(V, 2.75, -.4, .8);
  KIT.man(V, 1.3, .7, 1.75, { r: .24, h: rgba(40, 40, 42), b: rgba(74, 76, 80), pad: true });
  return V;
}
function vxSA13Tur() {
  const V = new Vox(-1.3, 1.7, -1.5, 1.5, 3.4), cam = vxCamo([SA13_G, SA13_G2], .35, 142, [.68, .32]);
  V.cyl('z', 0, 0, 0, .7, 1.7, 2.2, cam);   // the operator's drum
  V.fill(.4, 1.0, -.45, .45, 1.8, 2.35, (x, y, z) => z <= 2.35 - (x - .4) * .8, cam);
  V.fill(.55, 1.05, -.35, .35, 1.9, 2.35, (x, y, z) => z <= 2.35 - (x - .4) * .8 && z > 2.2 - (x - .4) * .8, SA13_SCOPE);   // his big sloped window
  V.box(-.25, .15, -.2, .2, 2.2, 2.55, SA13_DK);   // post
  V.box(-.35, .05, -1.0, 1.0, 2.4, 2.55, SA13_DK);   // cross-beam
  // four boxed missiles in two pairs, noses raised a little, with dark covers front and back
  for (const y of SA13_Y) {
    const top = (x) => 2.85 + x * .12;
    V.fill(-.95, 1.2, y, y + .32, 2.4, 3.2, (x, py, z) => z <= top(x) && z >= top(x) - .35, SA13_BOX);
    for (const [a, b] of [[1.1, 1.2], [-1.0, -.9]]) V.fill(a, b, y, y + .32, 2.4, 3.2, (x, py, z) => z <= top(x) + .05 && z >= top(x) - .35, VXC.black);
    V.fill(.3, .4, y, y + .32, 2.4, 3.2, (x, py, z) => z <= top(x) + .05 && z >= top(x) - .15, SA13_DK);   // strap
  }
  for (const y of [-.67, .59]) V.fill(-1.0, 1.2, y, y + .1, 2.4, 3.2, (x, py, z) => z <= 2.88 + x * .12 && z >= 2.5 + x * .12, VXC.black);   // the seam between the two boxes of a pair
  V.box(-1.0, -.4, -.3, .3, 2.0, 2.3, SA13_DK); V.box(-.9, -.6, -.2, .2, 2.25, 2.4, SA13_LT);
  // range radar dish between the pairs, leaning back so that its face shows, and the tracker above it
  V.cyl('z', .2, 0, 0, .27, 2.6, 2.8, SA13_DK); V.cyl('z', .2, 0, 0, .18, 2.75, 2.92, SA13_DISH);
  V.box(-.6, -.3, -.2, .2, 2.4, 2.9, SA13_DK);
  for (const y of SA13_Y) { KIT.line(V, -.55, y, -.55, y + .3, 0, SA13_DK); KIT.line(V, .75, y, .75, y + .3, 0, SA13_DK); KIT.line(V, -.4, y + .15, .2, y + .15, .16); KIT.code(V, -.75, y, .3, rgba(150, 60, 44)); }
  return V;
}
// ---- 9K33M3 Osa-AKM (SA-8), 1986: 9A33 six-wheeled amphibious vehicle 9.14 x 2.78 m, turret with radars and six boxed missiles ----
const SA8_G = rgba(96, 111, 75), SA8_G2 = rgba(83, 98, 66), SA8_LT = rgba(118, 132, 92), SA8_DK = rgba(52, 63, 44), SA8_BOX = rgba(122, 133, 90), SA8_DISH = rgba(150, 156, 132), SA8_LID = rgba(146, 156, 112), SA8_SCOPE = rgba(48, 66, 70);
const SA8_TOX = -.2;   // turret a little behind the middle
function vxSA8Hull(ph = 0) {
  const V = new Vox(-4.7, 4.7, -1.5, 1.5, 2.8), cam = vxCamo([SA8_G, SA8_G2], .3, 151, [.68, .32]);
  // three axles evenly spaced, the big tyres showing just outside the hull
  const tread = (x) => ((x / .3 + ph) % 1 + 1) % 1 < .34 ? VXC.trkL : VXC.rub;
  for (const s of [-1, 1]) for (const a of [2.75, 0, -2.75]) V.fill(a - .65, a + .65, s < 0 ? -1.4 : .95, s < 0 ? -.95 : 1.4, 0, 1.25, (x, y, z) => (x - a) ** 2 + (z - .62) ** 2 <= .4, x => tread(x));
  V.box(-4.2, 4.0, -.95, .95, .45, 1.3, SA8_DK);
  // wide boat hull: broad blunt bow, straight sides, square stern
  const P = [[4.57, -.75], [4.57, .75], [3.7, 1.25], [-4.4, 1.25], [-4.57, 1.0], [-4.57, -1.0], [-4.4, -1.25], [3.7, -1.25]];
  V.fill(-4.6, 4.6, -1.3, 1.3, 1.15, 1.8, (x, y, z) => inPoly(x, y, P) && z <= 1.8 - Math.max(0, x - 3.5) * .5, cam);
  V.slope(3.95, 4.4, -.75, .75, 1.2, 3.95, 1.66, 4.4, 1.44, SA8_DK);   // trim vane on the bow
  // cab: three windscreens along the front, two hatches behind
  for (const y of [-.95, -.3, .35]) V.box(3.3, 3.55, y, y + .6, 1.7, 1.92, SA8_SCOPE);
  V.box(2.3, 3.3, -1.05, 1.05, 1.75, 1.96, cam);
  for (const s of [-1, 1]) { V.cyl('z', 2.75, s * .55, 0, .33, 1.9, 2.02, SA8_DK); V.cyl('z', 2.75, s * .55, 0, .23, 2.0, 2.06, SA8_LT); V.box(3.95, 4.15, s < 0 ? -1.05 : .85, s < 0 ? -.85 : 1.05, 1.4, 1.75, VXC.lamp); }
  // the long mid-deck: two lockers with dark seams, and a hatch
  for (const s of [-1, 1]) V.box(.7, 1.9, s < 0 ? -1.15 : .6, s < 0 ? -.6 : 1.15, 1.75, 1.9, (x, y) => x < .8 || x > 1.8 || Math.abs(x - 1.3) < .06 ? SA8_DK : SA8_LT);
  V.cyl('z', 1.7, 0, 0, .33, 1.75, 1.88, SA8_DK); V.cyl('z', 1.7, 0, 0, .23, 1.8, 1.94, SA8_LT);
  V.cyl('z', SA8_TOX, 0, 0, 1.15, 1.75, 1.88, SA8_DK);   // turret ring
  // engine deck at the back with louvres and the exhausts
  V.box(-4.3, -2.9, -1.0, 1.0, 1.75, 1.9, SA8_LT);
  for (const s of [-1, 1]) {
    V.fill(-4.15, -3.05, s < 0 ? -.85 : .15, s < 0 ? -.15 : .85, 1.85, 1.94, null, (x) => (Math.floor(x * 5 + 40.01) & 1) ? VXC.black : SA8_DK);
    V.box(-4.3, -3.7, s < 0 ? -1.25 : 1.05, s < 0 ? -1.05 : 1.25, 1.75, 1.95, VXC.metal);
  }
  for (const s of [-1, 1]) { KIT.rail(V, 2.0, 3.1, s * 1.15, 1.8, SA8_DK); KIT.rail(V, -.3, .5, s * 1.15, 1.8, SA8_LT); KIT.stain(V, -3.9, -4.6, s * 1.15, .2, .9); KIT.line(V, 2.15, s * .1, 2.15, s * 1.2, .3); }
  KIT.roll(V, 'y', -.9, .9, 2.1, 1.95, .16); KIT.cable(V, [[3.6, 1.0], [2.4, 1.12], [1.95, 1.0]]); KIT.whip(V, 2.45, -.95, -1.6, -.2); KIT.line(V, -2.8, -1.2, -2.8, 1.2, .3); V.box(-3.65, -3.55, -.9, .9, 1.9, 2.0, SA8_DK);
  KIT.man(V, 2.75, .55, 2.05, { r: .24, h: rgba(40, 40, 42), b: rgba(74, 76, 80), pad: true });
  return V;
}
function vxSA8Tur() {
  const V = new Vox(-2.6, 2.5, -1.6, 1.6, 4.3), cam = vxCamo([SA8_G, SA8_G2], .3, 152, [.68, .32]);
  V.box(-1.3, 1.3, -.45, .45, 1.85, 2.9, cam); V.box(.9, 1.4, -.9, .9, 1.85, 2.6, cam);   // central housing, and the radars' cabinet across the front
  // six boxed missiles, three a side, with dark gaps between and covers at both ends
  for (const s of [-1, 1]) {
    V.box(-1.5, -.5, s < 0 ? -.5 : .4, s < 0 ? -.4 : .5, 2.2, 2.45, SA8_DK);
    for (let q = 0; q < 3; q++) {
      const a = .5 + q * .4, y0 = s < 0 ? -a - .3 : a, y1 = y0 + .3;
      V.box(-2.2, .8, y0, y1, 2.35, 2.75, SA8_BOX); V.box(-2.1, .7, y0 + .1, y1 - .1, 2.7, 2.85, SA8_LID);   // a raised lid along each box
      if (q) V.box(-2.2, .8, s < 0 ? y1 : y0 - .1, s < 0 ? y1 + .1 : y0, 2.3, 2.5, VXC.black);   // shadow gap between boxes
      V.box(.7, .9, y0, y1, 2.35, 2.86, VXC.black); V.box(-2.3, -2.2, y0, y1, 2.35, 2.75, VXC.black);
    }
    for (const x of [-1.6, -.1]) V.box(x, x + .2, s < 0 ? -1.55 : .4, s < 0 ? -.4 : 1.55, 2.2, 2.4, SA8_DK);   // frames under the boxes
  }
  // tracking radar: the big round dish in the middle at the front, leaning back so that its face shows
  const D = (x, y) => Math.hypot((x - 1.55) * 1.25, y);
  V.fill(.9, 2.2, -.7, .7, 2.6, 3.8, (x, y, z) => D(x, y) <= .66 && Math.abs(z - (3.3 - (x - 1.55) * .35)) <= .15, (x, y) => D(x, y) > .52 ? SA8_DK : D(x, y) < .16 ? SA8_LID : SA8_DISH);
  V.box(1.5, 1.7, -.1, .1, 3.2, 3.55, SA8_DK);   // feed
  for (const s of [-1, 1]) { V.cyl('z', 1.35, s * .95, 0, .3, 2.7, 3.0, SA8_DK); V.cyl('z', 1.35, s * .95, 0, .2, 2.8, 3.1, SA8_DISH); V.box(1.0, 1.3, s < 0 ? -.45 : .2, s < 0 ? -.2 : .45, 3.3, 3.75, SA8_SCOPE); }   // command dishes and optics at its sides
  V.box(-1.0, -.6, -.2, .2, 2.9, 3.6, SA8_DK); V.cyl('z', -.8, 0, 0, .28, 3.0, 3.3, SA8_BOX);   // the search radar's mast: the aerial on it turns by itself
  for (const s of [-1, 1]) for (let q = 0; q < 3; q++) { const y = s * (.65 + q * .4); for (const x of [-1.5, -.6, .4]) KIT.line(V, x, y - .15, x, y + .1, 0, SA8_DK); KIT.code(V, .5, y - .15, .3); }   // clamps round the missile boxes, stencils by the caps
  return V;
}
/* the Gecko's search aerial: a wide curved reflector with its feed in front, going round on the mast behind the missiles */
const SA8_AERIAL = .8;   // metres behind the turret's middle
function vxSA8Aerial() {
  const V = new Vox(-1.3, 1.3, -1.3, 1.3, 4.5), q = y => -.35 + y * y * .4;
  V.cyl('z', 0, 0, 0, .16, 3.4, 3.8, SA8_DK); V.box(-.3, .7, -.06, .06, 3.7, 3.85, SA8_DK); V.box(.55, .75, -.14, .14, 3.7, 3.95, SA8_LT);
  V.fill(-.6, .4, -1.15, 1.15, 3.7, 4.3, (x, y) => Math.abs(x - q(y)) <= .17, (x, y) => x - q(y) > .04 ? SA8_DK : Math.abs(y) > 1.02 ? SA8_DK : Math.abs((y + 5) % .4 - .2) < .05 ? SA8_BOX : rgba(176, 182, 156)); return V;
}
// ---- BM-21 Grad on Ural-375D, 1986: 7.35 x 2.7 m, long bonnet, cab, and a 40-tube launcher over the rear bogie ----
const GRAD_G = rgba(103, 110, 66), GRAD_G2 = rgba(90, 97, 58), GRAD_LT = rgba(124, 131, 82), GRAD_DK = rgba(56, 61, 38), GRAD_TUBE = rgba(134, 142, 94), GRAD_NOSE = rgba(150, 146, 112), GRAD_SCOPE = rgba(48, 66, 70);
const GRAD_TOX = -1.7;   // launcher pivot, over the rear bogie
function vxGRADHull(ph = 0) {
  const V = new Vox(-3.8, 3.8, -1.45, 1.45, 2.7), cam = vxCamo([GRAD_G, GRAD_G2], .35, 161, [.68, .32]);
  // one front axle and a close rear pair
  const tread = (x) => ((x / .3 + ph) % 1 + 1) % 1 < .34 ? VXC.trkL : VXC.rub;
  for (const s of [-1, 1]) for (const a of [2.3, -1.2, -2.6]) V.fill(a - .65, a + .65, s < 0 ? -1.3 : .85, s < 0 ? -.85 : 1.3, 0, 1.3, (x, y, z) => (x - a) ** 2 + (z - .65) ** 2 <= .43, x => tread(x));
  V.box(-3.6, 3.4, -.55, .55, .7, 1.15, VXC.sovD);   // chassis
  // front bumper, long narrow bonnet and the flat mudguards either side of it
  V.box(3.45, 3.65, -1.3, 1.3, .7, 1.0, GRAD_DK);
  V.fill(1.8, 3.5, -.95, .95, 1.0, 1.95, (x, y, z) => z <= 1.95 - Math.max(0, x - 2.6) * .25 && Math.abs(y) <= .92 - (x - 1.8) * .28 - Math.max(0, z - 1.6) * .4, cam);
  V.box(3.4, 3.5, -.5, .5, 1.1, 1.65, (x, y) => (Math.floor(y * 10 + 20.01) & 1) ? VXC.black : GRAD_DK);   // radiator grille
  V.box(2.0, 3.2, -.08, .08, 1.9, 2.02, GRAD_LT);
  for (const s of [-1, 1]) {
    V.fill(1.7, 3.3, s < 0 ? -1.35 : .65, s < 0 ? -.65 : 1.35, 1.2, 1.5, (x, y, z) => z <= 1.5 - Math.max(0, Math.abs(x - 2.4) - .5) * .7, cam);
    V.box(3.0, 3.2, s < 0 ? -1.1 : .9, s < 0 ? -.9 : 1.1, 1.4, 1.65, VXC.lamp);
  }
  // cab: windscreen in two panes, roof with a hatch
  V.box(.7, 1.95, -1.15, 1.15, 1.1, 2.0, cam);
  for (const s of [-1, 1]) V.box(1.8, 2.05, s < 0 ? -1.0 : .1, s < 0 ? -.1 : 1.0, 1.9, 2.15, GRAD_SCOPE);
  V.fill(.7, 1.8, -1.08, 1.08, 2.0, 2.45, (x, y, z) => z <= 2.45 - Math.max(0, x - 1.6) - Math.max(0, Math.abs(y) - .9), GRAD_LT);
  V.cyl('z', 1.2, .5, 0, .3, 2.35, 2.52, GRAD_DK); V.cyl('z', 1.2, .5, 0, .2, 2.45, 2.56, cam);
  // spare wheel standing behind the cab, and lockers
  V.cyl('x', 0, -.3, 1.7, .6, .3, .6, VXC.rub); V.box(.3, .6, -.45, -.15, 2.15, 2.35, VXC.metal);
  V.box(.3, .6, .4, 1.1, 1.1, 1.7, GRAD_DK);
  // flat rear bed, mudguards over the bogie, and the launcher's turntable
  V.box(-3.55, .25, -1.0, 1.0, 1.15, 1.35, GRAD_DK);
  for (const s of [-1, 1]) V.box(-3.5, .25, s < 0 ? -1.3 : .8, s < 0 ? -.8 : 1.3, 1.32, 1.42, (x, y) => Math.abs(x + 1.05) < .05 || Math.abs(x + .35) < .05 ? VXC.black : cam(x, y));
  V.box(-.65, .22, -.6, .7, 1.35, 1.75, (x, y) => (Math.floor(x * 10 + 40.01) % 3) === 0 ? GRAD_DK : cam(x, y));   // the slatted deck between the cab and the tubes
  V.cyl('z', GRAD_TOX, 0, 0, .8, 1.3, 1.55, VXC.metal);
  for (const s of [-1, 1]) V.box(-3.65, -3.5, s < 0 ? -1.1 : .8, s < 0 ? -.8 : 1.1, .9, 1.2, VXC.black);   // tail lamps and stops
  for (const s of [-1, 1]) { KIT.line(V, 2.05, s * .1, 3.3, s * .35, .28); V.box(1.75, 1.95, s * 1.28 - .08, s * 1.28 + .08, 1.9, 2.2, VXC.black); KIT.line(V, .8, s * .9, 1.6, s * .9, .2); }   // bonnet edges, mirrors
  KIT.roll(V, 'y', -.9, .1, .95, 2.55, .13); KIT.stain(V, -.4, -3.4, 0, .9, .35); KIT.cans(V, .3, .5, 1.7, 2); KIT.code(V, 3.5, -.9, .5); KIT.code(V, 3.5, .5, .4); KIT.crate(V, -3.4, -2.75, 1.0, 1.3, 1.4, 1.65);
  return V;
}
function vxGRADTur(ph = 0, empty = false) {
  const V = new Vox(-2.2, 1.5, -1.3, 1.3, 2.8), cam = vxCamo([GRAD_G, GRAD_G2], .35, 162, [.68, .32]);   // the real 1.6 m wide; at this size eight ridges have to stand for the ten tubes across
  V.box(-.6, .6, -.7, .7, 1.5, 1.9, cam); V.box(-1.0, .9, -.55, .55, 1.8, 2.1, GRAD_DK);   // turntable and cradle
  V.box(-.3, .3, -1.05, -.8, 1.5, 2.15, GRAD_DK);   // sight and laying gear on the left
  V.box(-1.9, .9, -.8, .8, 2.0, 2.15, GRAD_DK);   // the tube pack, 3 m long
  // the top row of tubes: closed and lit when loaded, open dark troughs when fired
  for (let q = 0; q < 8; q++) {
    const y = -.8 + q * .2;
    if (empty) { V.box(-2.0, 1.0, y, y + .1, 2.15, 2.25, VXC.black); V.box(-2.0, 1.0, y + .1, y + .2, 2.15, 2.5, GRAD_DK); V.box(1.0, 1.2, y, y + .2, 2.1, 2.2, VXC.black); }
    else {
      V.box(-2.0, .9, y, y + .1, 2.15, 2.5, GRAD_TUBE); V.box(-2.0, .9, y + .1, y + .2, 2.15, 2.3, GRAD_DK);
      V.box(.9, 1.2, y, y + .1, 2.1, 2.25, GRAD_NOSE); V.box(.9, 1.2, y + .1, y + .2, 2.1, 2.2, VXC.black);   // rocket noses in the mouths
    }
  }
  if (empty) V.box(.8, 1.0, -.8, .8, 2.15, 2.55, (x, y) => (Math.floor(y * 10 + 20.01) & 1) ? GRAD_LT : VXC.black);   // the row of open mouths
  // clamping bands round the pack
  for (const x of [-1.95, -.9, .15]) V.box(x, x + .2, -.9, .9, 2.1, 2.45, (px, y) => Math.abs(y) > .8 || !empty ? GRAD_G2 : GRAD_DK);
  V.box(-2.1, -2.0, -.8, .8, 2.0, 2.45, VXC.black);   // open breech ends
  for (const x of [-1.4, .3]) V.box(x, x + .1, -.85, .85, 2.45, 2.6, GRAD_DK); if (empty) KIT.stain(V, 1.0, -1.1, 0, 1.0, .7); V.box(-1.75, -1.65, -.85, .85, 2.15, 2.55, GRAD_DK);   // the pack's clamping frames
  return V;
}
// ---- R-145BM command vehicle, 1986: BTR-60 hull 7.56 x 2.82 m without a turret, a big frame aerial over the roof and whip aerials ----
const R145_G = rgba(112, 116, 80), R145_G2 = rgba(98, 103, 70), R145_LT = rgba(130, 134, 94), R145_DK = rgba(62, 66, 46), R145_FRAME = rgba(152, 156, 124), R145_CANVAS = rgba(132, 120, 84), R145_SCOPE = rgba(48, 66, 70);   // a greyer, browner green
const R145_TOX = 0;   // no turret
function vxR145Hull(ph = 0) {
  const V = new Vox(-4.8, 3.9, -1.55, 1.55, 3.3), cam = vxCamo([R145_G, R145_G2], .35, 171, [.68, .32]);
  // eight tyres, the two pairs apart
  const tread = (x) => ((x / .3 + ph) % 1 + 1) % 1 < .34 ? VXC.trkL : VXC.rub;
  for (const s of [-1, 1]) for (const a of [2.45, 1.15, -.95, -2.25]) V.fill(a - .55, a + .55, s < 0 ? -1.4 : .95, s < 0 ? -.95 : 1.4, 0, 1.1, (x, y, z) => (x - a) ** 2 + (z - .55) ** 2 <= .31, x => tread(x));
  V.box(-3.5, 3.3, -.95, .95, .45, 1.2, R145_DK);
  // BTR-60 boat hull: blunter bow than the BTR-70, square stern
  const P = [[3.78, -.7], [3.78, .7], [3.0, 1.2], [-3.4, 1.2], [-3.78, .9], [-3.78, -.9], [-3.4, -1.2], [3.0, -1.2]];
  V.fill(-3.8, 3.8, -1.2, 1.2, 1.05, 1.9, (x, y, z) => inPoly(x, y, P) && z <= 1.9 - Math.max(0, x - 2.6) * .45 && Math.abs(y) <= 1.2 - Math.max(0, z - 1.5) * .5, cam);
  V.slope(3.2, 3.65, -.6, .6, 1.0, 3.2, 1.66, 3.65, 1.45, R145_DK);   // trim vane
  for (const s of [-1, 1]) {
    V.box(2.75, 2.95, s < 0 ? -.75 : .15, s < 0 ? -.15 : .75, 1.6, 1.85, R145_SCOPE);   // windscreens
    V.cyl('z', 2.2, s * .45, 0, .32, 1.85, 1.96, R145_DK); V.cyl('z', 2.2, s * .45, 0, .22, 1.95, 2.02, R145_LT);
    V.box(3.2, 3.4, s < 0 ? -.95 : .75, s < 0 ? -.75 : .95, 1.4, 1.75, VXC.lamp);
  }
  // small low command cupola where a BTR would carry its turret
  V.cyl('z', .9, 0, 0, .5, 1.85, 2.05, R145_DK); V.cyl('z', .9, 0, 0, .36, 1.95, 2.14, R145_LT); V.box(1.25, 1.35, -.2, .2, 1.9, 2.1, R145_SCOPE);
  // canvas-covered stowage and the raised engine deck behind
  V.box(-1.4, -.2, -.7, .7, 1.85, 2.15, R145_CANVAS); for (const x of [-1.1, -.6]) V.box(x, x + .1, -.7, .7, 2.1, 2.17, R145_DK);
  V.box(-3.45, -1.8, -.9, .9, 1.8, 2.05, R145_LT);
  V.fill(-3.3, -1.95, -.75, .75, 2.0, 2.08, (x, y) => Math.abs(y) > .1, (x) => (Math.floor(x * 5 + 40.01) & 1) ? VXC.black : R145_DK);
  // frame aerial: a pale tube rail standing above the roof edges on posts, with three cross-bars
  for (const s of [-1, 1]) {
    V.box(-3.1, 1.9, s < 0 ? -1.4 : 1.2, s < 0 ? -1.2 : 1.4, 2.5, 2.65, R145_FRAME);
    for (const x of [-3.1, -1.6, 0, 1.7]) V.box(x, x + .2, s < 0 ? -1.3 : 1.1, s < 0 ? -1.1 : 1.3, 1.5, 2.55, R145_DK);
  }
  for (const x of [-3.1, -1.6, 1.7]) V.box(x, x + .2, -1.4, 1.4, 2.5, 2.62, R145_FRAME);
  // telescopic mast folded along the roof, right of the cupola
  V.box(-1.6, 1.7, .7, .9, 1.9, 2.15, VXC.metal); V.box(1.5, 1.7, .7, .9, 2.1, 2.3, VXC.black);
  // two long whip aerials from the rear corners, raked back past the stern
  for (const s of [-1, 1]) {
    V.cyl('z', -3.3, s * .95, 0, .17, 1.85, 2.2, R145_DK);
    V.fill(-4.5, -3.25, s < 0 ? -1.3 : .9, s < 0 ? -.9 : 1.3, 2.0, 3.0, (x, y, z) => Math.abs(z - (2.15 + (-3.3 - x) * .6)) <= .1 && Math.abs(Math.abs(y) - (1.0 + (-3.3 - x) * .2)) <= .05, VXC.steel);
  }
  V.box(-3.85, -3.65, -.35, .35, 1.1, 1.5, VXC.black);   // water-jet cover
  KIT.cable(V, [[2.8, .85], [2.2, 1.0], [1.4, 1.02]]); KIT.cans(V, 1.45, -1.0, 1.85, 1); for (const s of [-1, 1]) KIT.stain(V, -3.2, -3.8, s * .8, .3, .8); KIT.line(V, -1.6, -1.1, -1.6, 1.1, .3); KIT.crate(V, .1, .55, -.95, -.6, 1.85, 2.1, R145_LT);
  KIT.poly(V, [[-1.55, .5], [-.8, .85], [.4, .6]], 0, VXC.black, 1);   // a field telephone line across the roof
  KIT.man(V, 2.2, .45, 2.0, { r: .24, h: rgba(40, 40, 42), b: rgba(74, 76, 80), pad: true });
  return V;
}
