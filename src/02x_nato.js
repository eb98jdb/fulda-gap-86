// ---------------------------------------------------------------------------
// BLOCK MODELS, NATO vehicles (from night 2 of the detail work, 22 Dec 2026). See 02v_voxel.js for the tools.
// ---------------------------------------------------------------------------
// ---- M901 ITV, 1986: M113 hull with the twin TOW 'hammerhead' raised, 3.4 m to the top ----
const M901_TUBE = rgba(122, 128, 86), M901_HEAD = rgba(86, 98, 60);
const M901_TOX = -.35;   // the launcher stands where the commander's cupola was
// M113 hull, shared by the M901 and the M163: 4.86 x 2.69 m aluminium box, five road wheels, driver front left, engine front right
function vxM113Hull(ph = 0) {
  const M113_LT = rgba(130, 138, 96), M113_SCOPE = rgba(48, 66, 70);
  const V = new Vox(-2.7, 2.6, -1.4, 1.4, 2.7), cam = vxCamo([VXC.natoG, VXC.natoB, VXC.natoK], .28, 131, [.5, .32, .18]);
  const link = (x) => ((x / .16 + ph) % 1 + 1) % 1 < .5 ? VXC.trk : VXC.trkL;
  for (const s of [-1, 1]) V.fill(-2.5, 2.5, s < 0 ? -1.3 : .9, s < 0 ? -.9 : 1.3, 0, .85, (x, y, z) => z <= .85 - Math.max(0, Math.abs(x) - 2.2) * 1.0, x => link(x));
  // the box: flat roof, sheer sides over the tracks, a short sloped nose
  V.box(-2.4, 1.6, -.9, .9, .4, 1.8, cam); V.box(-2.4, 1.6, -1.35, 1.35, .9, 1.8, cam);
  V.slope(1.5, 2.4, -.9, .9, .4, 1.6, 1.8, 2.4, 1.1, cam); V.slope(1.5, 2.4, -1.33, 1.33, .9, 1.6, 1.8, 2.4, 1.1, cam);
  // trim vane folded flat on the nose, and the headlamps
  V.fill(1.8, 2.3, -.9, .9, .9, 1.8, (x, y, z) => { const t = 1.8 - (x - 1.6) * .875; return z <= t + .1 && z > t - .15; }, (x, y) => x < 1.9 || x > 2.2 || Math.abs(y) > .8 ? VXC.natoK : M113_LT);
  for (const s of [-1, 1]) V.box(1.98, 2.2, s < 0 ? -1.25 : .97, s < 0 ? -.97 : 1.25, 1.2, 1.6, VXC.lamp);
  // driver's hatch and periscopes, front left
  V.cyl('z', 1.05, -.7, 0, .36, 1.7, 1.86, VXC.natoK); V.cyl('z', 1.05, -.7, 0, .25, 1.8, 1.92, M113_LT); V.box(1.4, 1.5, -.9, -.5, 1.7, 1.9, M113_SCOPE);
  // engine access panel, air grille and exhaust, front right
  V.box(.7, 1.45, -.28, .5, 1.75, 1.85, cam); KIT.line(V, 1.07, -.28, 1.07, .5, .25); V.box(.65, 1.42, .58, 1.22, 1.7, 1.86, (x, y) => (Math.floor(x * 10 + .01) & 1) ? VXC.black : VXC.metal);
  V.box(-.1, .6, 1.12, 1.3, 1.7, 1.9, VXC.black);
  // rear cargo hatch, and the ramp hinged out at the back
  V.box(-1.55, -.68, -.66, .66, 1.7, 1.86, VXC.natoK); V.box(-1.46, -.77, -.57, .57, 1.8, 1.9, cam);
  V.box(-2.5, -2.4, -.8, .8, .5, 1.65, VXC.natoK);
  for (const s of [-1, 1]) { KIT.line(V, -2.3, s * 1.25, 1.45, s * 1.25, .2); KIT.rail(V, -1.6, -.3, s * 1.15, 1.8, VXC.natoK); KIT.code(V, 2.0, s * .55 - .15, .3); V.box(-2.55, -2.4, s * 1.1 - .1, s * 1.1 + .1, 1.4, 1.75, rgba(150, 44, 34)); }
  KIT.net(V, -2.35, -1.95, -1.2, -.1, 1.8, .3); KIT.roll(V, 'y', .1, 1.2, -2.15, 1.95, .15); KIT.cans(V, -.6, .85, 1.8, 1); KIT.stain(V, -.1, -1.6, 1.2, .2, .8); KIT.cable(V, [[1.7, -1.1], [.6, -1.2], [-.7, -1.2]]); KIT.whip(V, -1.7, -1.1, -.7, .9);
  KIT.line(V, 1.5, -1.3, 1.5, 1.3, .25); KIT.line(V, .55, -1.2, .55, .2, .22);
  KIT.man(V, 1.05, -.7, 1.9, { r: .24, h: rgba(72, 78, 58), pad: true });
  return V;
}
function vxM901Hull(ph = 0) { return vxM113Hull(ph); }
/* f: 0 ready, 1 the jolt of a launch, 2 the head swung down and back to the rear hatch, a man standing there pushing the next missile in */
function vxM901Tur(f = 0) {
  const V = new Vox(-2.6, 1.4, -1.2, 1.2, 3.5), X = [0, -.15, -.8][f], Z = f === 2 ? -.5 : 0, cam = vxCamo([VXC.natoG, VXC.natoB, VXC.natoK], .28, 122, [.5, .32, .18]);
  V.cyl('z', 0, 0, 0, .55, 1.8, 2.0, VXC.natoK); V.cyl('z', 0, 0, 0, .42, 1.9, 2.1, cam);   // rotating cupola
  V.box(-.3 + X, .1 + X, -.2, .2, 2.0, 2.8 + Z, VXC.natoK); if (f === 2) V.box(-.9, .1, -.2, .2, 2, 2.3, VXC.natoK);   // lifting arm
  const box = (x0, x1, y0, y1, z0, z1, col) => V.box(x0 + X, x1 + X, y0, y1, z0 + Z, z1 + Z, col); box(-.4, .3, -.55, .55, 2.65, 2.85, VXC.natoK);   // crossbar of the hammerhead: 1.1 m over all, not across the whole roof
  // a launch tube in its armoured housing at each end
  for (const s of [-1, 1]) {
    const a = s < 0 ? -.58 : .22, b = s < 0 ? -.22 : .58, c = s * .4;
    box(-.6, .7, a, b, 2.75, 3.15, M901_HEAD);
    box(-.9, .85, c - .15, c + .15, 2.9, 3.3, M901_TUBE); box(-.45, .25, s < 0 ? -.74 : .56, s < 0 ? -.56 : .74, 2.7, 3.05, M901_HEAD);   // with the fairing over the arm's joint on its side
    box(.8, .95, c - .15, c + .15, 2.9, 3.3, VXC.black); box(-1.0, -.9, c - .15, c + .15, 2.9, 3.3, VXC.black);   // tube mouths
  }
  // the sight head between them, its windows facing forward
  box(-.5, .45, -.2, .2, 2.75, 3.35, VXC.natoK); box(-.1, .4, -.2, .2, 3.3, 3.5, M901_HEAD); box(.4, .6, -.2, .2, 2.95, 3.3, VXC.black); box(.35, .5, -.12, .12, 3.3, 3.45, VXC.glass);
  if (f === 2) { V.box(-2.5, -1.6, .28, .52, 2.45, 2.7, rgba(168, 160, 110)); V.dome(-2.1, -.2, .3, .3, .42, 1.8, 2.5, 2, VXC.olive); V.dome(-2.05, -.2, .2, .2, .2, 2.4, 2.9, 2, rgba(72, 78, 58)); V.box(-2.1, -1.8, 0, .4, 2.3, 2.5, VXC.olive); }   // the loader and the round
  for (const s of [-1, 1]) { KIT.line(V, -.5 + X, s * .4 - .15, -.5 + X, s * .4 + .1, .35); KIT.line(V, .4 + X, s * .4 - .15, .4 + X, s * .4 + .1, .35); KIT.code(V, .55 + X, s * .4 - .1, .2); }
  return V;
}
// ---- M163 Vulcan, 1986: M113 hull with an open one-man turret, six-barrel 20 mm M168 and a ranging radar ----
const M163_GUN = rgba(52, 54, 50), M163_WALL = rgba(108, 118, 76), M163_DOME = rgba(128, 136, 108);
const M163_TOX = -.3;   // turret ring a little behind the middle
// M113 hull, shared by the M901 and the M163: 4.86 x 2.69 m aluminium box, five road wheels, driver front left, engine front right
function vxM163Hull(ph = 0) { return vxM113Hull(ph); }
/* f: 1 and 2 are the barrels turning as it fires */
function vxM163Tur(f = 0) {
  const V = new Vox(-1.2, 3.2, -1.3, 1.3, 2.9), cam = vxCamo([VXC.natoG, VXC.natoB, VXC.natoK], .28, 123, [.5, .32, .18]);
  const R = (x, y) => Math.hypot(x, y);
  // open round turret: an armoured ring wall round a dark well
  V.fill(-.8, .8, -.8, .8, 1.8, 2.3, (x, y) => R(x, y) <= .8 && R(x, y) > .58, (x, y) => R(x, y) > .7 ? cam(x, y) : M163_WALL);
  V.cyl('z', 0, 0, 0, .6, 1.8, 1.9, VXC.black);
  // the gunner, his helmet just showing
  V.cyl('z', -.3, -.05, 0, .25, 1.8, 2.15, VXC.olive); V.cyl('z', -.3, -.05, 0, .16, 2.1, 2.3, VXC.natoG);
  // ammunition drum across the back and the feed chute to the gun
  V.cyl('y', -.7, 0, 2.2, .33, -.65, .55, VXC.olive); V.box(-.6, .2, -.45, -.25, 2.1, 2.35, VXC.metal);
  // the Vulcan: receiver, then the six-barrel cluster with its clamp rings
  V.box(.0, 1.0, -.2, .3, 2.1, 2.5, VXC.natoK);
  V.box(1.0, 2.3, -.1, .2, 2.2, 2.45, (x, y) => { const j = Math.floor((y + .1) * 10 + .01); return f ? (j + f) % 3 === 0 ? VXC.steel : (j + f) % 3 === 1 ? VXC.black : M163_GUN : j === 1 ? VXC.steel : M163_GUN; });
  for (const x of [1.5, 2.2]) V.box(x, x + .1, -.2, .3, 2.15, 2.5, VXC.black);
  // gunner's sight on the left
  V.box(.3, .6, -.6, -.3, 2.2, 2.55, cam); V.box(.6, .7, -.55, -.35, 2.3, 2.5, VXC.glass);
  // the ranging radar on the right, a round dish that looks where the gun points
  const q = y => .25 + (y - .95) ** 2 * .9; V.box(-.1, .2, .7, 1.2, 2.0, 2.5, VXC.natoK); V.box(.2, .7, .9, 1.0, 2.55, 2.7, VXC.black); V.box(.65, .8, .85, 1.05, 2.5, 2.75, VXC.olive);
  V.fill(.1, .7, .45, 1.3, 2.3, 2.9, (x, y) => Math.abs(x - q(y)) <= .13, (x, y) => x - q(y) > .02 || Math.abs(y - .95) > .4 ? VXC.natoK : M163_DOME);
  KIT.crate(V, -1.15, -.85, -.95, -.55, 1.8, 2.3, VXC.olive); for (const q of [-.4, 0, .35]) KIT.line(V, -.9, q, -.5, q, 0, KITC.strap); for (const s of [-1, 1]) V.box(.15, .5, s * .82 - .06, s * .82 + .06, 2.3, 2.4, VXC.steel);
  return V;
}
// ---- M109A2, 1986: hull 6.2 x 3.15 m, gun 9.1 m overall, big aluminium box turret at the back, 155 mm M185 ----
const M109_LT = rgba(126, 134, 94), M109_GUN = rgba(78, 84, 62), M109_SCOPE = rgba(48, 66, 70);
const M109_TOX = -1.2;   // the turret sits well back, behind the engine and driver
function vxM109Hull(ph = 0) {
  const V = new Vox(-3.5, 3.2, -1.65, 1.65, 2.5), cam = vxCamo([VXC.natoG, VXC.natoB, VXC.natoK], .28, 131, [.5, .32, .18]);
  const link = (x) => ((x / .16 + ph) % 1 + 1) % 1 < .5 ? VXC.trk : VXC.trkL;
  for (const s of [-1, 1]) {
    V.fill(-3.0, 3.1, s < 0 ? -1.55 : 1.15, s < 0 ? -1.15 : 1.55, 0, .85, (x, y, z) => z <= .85 - Math.max(0, Math.abs(x) - 2.6) * 1.0, x => link(x));
    V.box(-2.9, 2.75, s < 0 ? -1.58 : 1.2, s < 0 ? -1.2 : 1.58, .9, 1.0, cam);   // narrow fender
    V.box(.9, 2.0, s < 0 ? -1.5 : 1.25, s < 0 ? -1.25 : 1.5, 1.0, 1.25, VXC.olive);   // fender stowage
  }
  V.box(-3.0, 2.1, -1.25, 1.25, .45, 1.5, cam);
  V.slope(2.0, 3.1, -1.25, 1.25, .45, 2.1, 1.5, 3.1, 1.05, cam);
  // driver front left, engine grilles and exhaust front right
  V.cyl('z', 1.55, -.65, 0, .36, 1.4, 1.58, VXC.natoK); V.cyl('z', 1.55, -.65, 0, .25, 1.5, 1.64, M109_LT); V.box(1.9, 2.0, -.85, -.45, 1.4, 1.62, M109_SCOPE);
  V.box(.95, 1.9, .1, .7, 1.4, 1.58, (x) => (Math.floor(x * 10 + .01) % 3) === 0 ? VXC.black : VXC.metal);
  V.box(.95, 2.1, 1.12, 1.5, 1.0, 1.5, (x, y) => (Math.floor(y * 10 + .01) & 1) ? VXC.black : VXC.natoK);
  V.box(2.4, 2.6, -.3, .3, 1.2, 1.45, VXC.natoK);   // gun travel lock folded on the glacis
  for (const s of [-1, 1]) V.box(2.7, 2.9, s < 0 ? -1.2 : 1.0, s < 0 ? -1.0 : 1.2, 1.0, 1.4, VXC.lamp);
  // rear door, and the two spades folded up behind the stern
  V.box(-3.1, -3.0, -.45, .45, .6, 1.4, VXC.natoK);
  for (const s of [-1, 1]) { V.box(-3.4, -3.0, s < 0 ? -1.05 : .85, s < 0 ? -.85 : 1.05, .7, .9, VXC.metal); V.box(-3.5, -3.3, s < 0 ? -1.3 : .6, s < 0 ? -.6 : 1.3, .5, 1.05, VXC.natoK); }
  KIT.stain(V, 1.0, -.3, 1.2, .2, .9); KIT.cable(V, [[2.9, -.6], [2.3, -1.0], [1.4, -1.15]]); for (const s of [-1, 1]) KIT.code(V, 2.85, s * .5 - .2, .4); KIT.line(V, .85, -1.2, .85, 1.2, .3); KIT.links(V, 2.25, .45, 1.05, 1.2);
  KIT.man(V, 1.55, -.65, 1.6, { r: .24, h: rgba(72, 78, 58), pad: true });
  return V;
}
function vxM109Tur() {
  const V = new Vox(-2.1, 7.3, -1.7, 1.7, 3.9), cam = vxCamo([VXC.natoG, VXC.natoB, VXC.natoK], .28, 132, [.5, .32, .18]);
  // the big box: straight sides, front corners cut
  const P = [[1.75, -.45], [1.75, .45], [1.3, 1.02], [.6, 1.45], [.1, 1.55], [-1.75, 1.55], [-1.9, 1.4], [-1.9, -1.4], [-1.75, -1.55], [.1, -1.55], [.6, -1.45], [1.3, -1.02]];
  V.fill(-1.9, 2.0, -1.55, 1.55, 1.5, 2.75, (x, y, z) => inPoly(x, y, P) && z <= 2.75 - Math.max(0, Math.hypot(x, y * .8) - 1.15) * .55 * (x > 0 ? 1 : 0) && Math.abs(y) <= 1.55 - Math.max(0, z - 2.35) * .4, cam);
  V.fill(.2, 1.5, -1.45, 1.45, 2.4, 2.8, (x, y, z) => { const d = Math.hypot(x, y * .8); return d > 1.12 && d < 1.24 && z < 2.78; }, VXC.natoK);   // the crease where the rounded front meets the roof
  // mantlet and the long 155 mm gun, with fume extractor and double-baffle muzzle brake
  V.box(1.6, 2.15, -.45, .45, 1.8, 2.35, VXC.natoK);
  V.box(2.1, 3.4, -.2, .2, 1.95, 2.3, M109_GUN);
  V.box(3.4, 6.7, -.1, .2, 2.0, 2.2, M109_GUN);
  V.cyl('x', 0, 0, 2.1, .22, 5.0, 5.8, VXC.olive);
  V.box(6.6, 7.2, -.3, .3, 2.0, 2.2, VXC.metal); V.box(6.8, 7.0, -.3, .3, 2.0, 2.21, VXC.black); V.box(6.8, 7.0, -.1, .1, 2.0, 2.22, VXC.metal);
  // commander's cupola and .50 cal, right
  V.cyl('z', -.1, .85, 0, .45, 2.7, 2.95, VXC.natoK); V.cyl('z', -.1, .85, 0, .33, 2.8, 3.05, M109_LT); V.box(.1, 1.2, .9, 1.0, 3.0, 3.15, VXC.black);
  // gunner's hatch and panoramic sight, left; loader's hatch at the back
  V.cyl('z', .1, -.85, 0, .36, 2.7, 2.8, VXC.natoK); V.cyl('z', .1, -.85, 0, .25, 2.7, 2.85, M109_LT); V.box(.75, 1.05, -1.0, -.7, 2.7, 2.95, VXC.metal);
  V.box(-1.4, -.7, -.45, .25, 2.7, 2.8, VXC.natoK); V.box(-1.3, -.8, -.35, .15, 2.7, 2.85, cam);
  // stowage across the turret back
  V.box(-2.1, -1.9, -1.2, -.1, 1.8, 2.4, VXC.canvas); V.box(-2.1, -1.9, .2, 1.2, 1.8, 2.3, VXC.olive);
  for (const s of [-1, 1]) { KIT.line(V, -1.8, s * 1.3, 1.15, s * 1.3, .22); KIT.rail(V, -1.6, -.2, s * 1.45, 2.6, VXC.natoK); KIT.whip(V, -1.65, s * 1.15, -.3, -s * 1.1); }
  KIT.line(V, -.55, -1.3, -.55, 1.3, .25); KIT.net(V, -1.8, -1.0, .45, 1.2, 2.75, .4); KIT.roll(V, 'y', -1.25, -.55, -1.65, 2.85, .15); KIT.cans(V, -.95, -1.3, 2.7, 2); KIT.line(V, 4.2, -.1, 4.2, .15, .3); KIT.stain(V, 7.0, 5.9, .05, .3, .6);
  V.box(.6, .8, .75, .9, 3.0, 3.25, KITC.can); KIT.man(V, -.1, .85, 3.0, { r: .3, h: rgba(72, 78, 58), pad: true });
  return V;
}
// ---- night 5 (23 Dec) ----
// ---- M3 Bradley CFV, 1986: hull 6.45 x 3.2 m, 2.97 m to the commander's hatch, 25 mm M242 and a twin TOW box on the turret's left ----
const BRADLEY_LT = rgba(128, 136, 94), BRADLEY_BOX = rgba(142, 150, 104), BRADLEY_GUN = rgba(58, 62, 52), BRADLEY_SCOPE = rgba(48, 66, 70);
const BRADLEY_TOX = -.5;   // turret a little behind the middle, the engine and driver ahead of it
function vxBRADLEYHull(ph = 0) {
  const V = new Vox(-3.4, 3.3, -1.7, 1.7, 2.6), cam = vxCamo([VXC.natoG, VXC.natoB, VXC.natoK], .28, 141, [.5, .32, .18]);
  // 0.53 m tracks, seen where they run out past the skirts at bow and stern; links every 0.16 m
  const link = (x) => ((x / .16 + ph) % 1 + 1) % 1 < .5 ? VXC.trk : VXC.trkL;
  for (const s of [-1, 1]) {
    V.fill(-3.1, 3.2, s < 0 ? -1.5 : .97, s < 0 ? -.97 : 1.5, 0, .9, (x, y, z) => z <= .9 - Math.max(0, Math.abs(x) - 2.7) * 1.0, x => link(x));
    V.box(-3.0, 2.7, s < 0 ? -1.6 : 1.0, s < 0 ? -1.0 : 1.6, 1.0, 1.3, cam);   // sponson over the track
    V.box(-2.9, 2.6, s < 0 ? -1.6 : 1.5, s < 0 ? -1.5 : 1.6, .55, 1.3, VXC.natoK);   // side skirt
  }
  // hull: tall box, long sloped glacis, the rear compartment roof standing higher than the front deck
  V.box(-3.1, 1.4, -1.45, 1.45, .5, 1.8, cam);
  V.slope(1.3, 3.2, -1.4, 1.4, .5, 1.4, 1.8, 3.2, 1.05, cam);
  V.box(-3.1, -1.5, -1.35, 1.35, 1.7, 2.0, cam);   // raised rear roof
  V.box(3.0, 3.2, -1.2, 1.2, .9, 1.2, VXC.natoK);   // trim vane folded on the bow
  for (const s of [-1, 1]) V.box(2.8, 3.0, s < 0 ? -1.35 : 1.15, s < 0 ? -1.15 : 1.35, 1.1, 1.4, VXC.lamp);
  // driver front left: hatch and periscopes
  V.box(.88, 1.6, -.95, -.3, 1.7, 1.86, VXC.natoK); V.box(.95, 1.52, -.88, -.37, 1.8, 1.92, BRADLEY_LT); V.box(1.6, 1.7, -.85, -.4, 1.6, 1.84, BRADLEY_SCOPE); for (const [a, b] of [[-1.4, -.45], [.2, 1.35]]) V.box(2.28, 2.65, a, b, 1.2, 1.62, (x, y) => (Math.floor(y * 10 + 40.01) & 1) ? VXC.black : VXC.natoK);   /* the two banks of louvres across the glacis */
  // engine front right: access panel, radiator grille and the exhaust along the right edge
  V.box(.7, 1.5, -.2, .55, 1.7, 1.84, (x) => (Math.floor(x * 10 + .01) % 3) === 0 ? VXC.black : VXC.metal);
  V.box(.1, 1.3, 1.15, 1.4, 1.7, 1.95, (x) => (Math.floor(x * 10 + .01) & 1) ? VXC.black : VXC.sovD);
  // observers' cargo hatch in the rear roof, with periscopes round it
  V.box(-2.75, -1.75, -.7, .7, 1.9, 2.08, VXC.natoK); V.box(-2.65, -1.85, -.6, .6, 2.0, 2.12, BRADLEY_LT); V.box(-2.3, -2.2, -.6, .6, 2.0, 2.13, VXC.natoK);
  for (const y of [-1.15, .95]) for (const x of [-2.6, -2.0]) V.box(x, x + .2, y, y + .2, 1.9, 2.1, BRADLEY_SCOPE);
  // rear ramp, a stowage box either side of it
  V.box(-3.2, -3.1, -.7, .7, .6, 1.75, VXC.natoK);
  for (const s of [-1, 1]) V.box(-3.3, -3.1, s < 0 ? -1.4 : .85, s < 0 ? -.85 : 1.4, 1.1, 1.75, VXC.olive);
  V.cyl('z', -.5, .1, 0, .95, 1.75, 1.85, VXC.natoK);   // turret ring
  for (const s of [-1, 1]) { KIT.code(V, 2.55, s * .7 - .2, .4); KIT.rail(V, -2.9, -1.7, s * 1.25, 2.0, VXC.natoK); for (const X of [-2.0, -.9, .2, 1.3]) KIT.line(V, X, s * 1.5, X, s * 1.6, .4); }
  KIT.cable(V, [[2.7, .6], [2.1, 1.1], [.2, 1.12]]); KIT.stain(V, .2, -1.4, 1.3, .2, .8); KIT.roll(V, 'y', -1.1, 1.1, -3.0, 2.1, .15); KIT.line(V, 1.35, -1.4, 1.35, 1.4, .25); KIT.line(V, -1.45, -1.3, -1.45, 1.3, .3); KIT.cans(V, -1.65, -1.2, 2.0, 1); KIT.links(V, 2.15, -.5, .5, 1.45);
  return V;
}
function vxBRADLEYTur() {
  const V = new Vox(-1.6, 3.8, -1.6, 1.6, 3.7), cam = vxCamo([VXC.natoG, VXC.natoB, VXC.natoK], .28, 142, [.5, .32, .18]);
  // angular two-man turret, set toward the right, sloped faces at the front
  const P = [[.62, -.4], [.62, .85], [.4, 1.08], [-.45, 1.08], [-.75, .75], [-.75, -.4], [-.45, -.72], [.4, -.72]];
  V.fill(-.8, .7, -.75, 1.1, 1.85, 2.65, (x, y, z) => inPoly(x, y, P), cam);
  V.fill(-1.2, -.5, -.9, 1.25, 1.95, 2.4, (x, y) => { const d = Math.hypot(x * .93, y - .18); return d < 1.12 && d > .84; }, (x, y, z) => z > 2.2 && (y * 5 | 0) & 1 ? VXC.canvas : VXC.olive);   // the curved stowage bin round the back
  // mantlet and the 25 mm M242: thick shroud, barrel, muzzle brake
  V.box(.6, 1.2, -.12, .62, 2.0, 2.55, VXC.natoK);
  V.box(1.2, 2.2, .1, .4, 2.2, 2.5, VXC.metal);
  V.box(2.2, 3.5, .1, .3, 2.3, 2.5, BRADLEY_GUN);
  V.box(3.4, 3.8, .1, .4, 2.25, 2.5, VXC.black);
  V.box(1.4, 1.9, .5, .6, 2.2, 2.4, VXC.black);   // coaxial M240C
  // twin TOW launcher box on the left side, stowed level, a dark gap between it and the turret wall
  V.box(-.3, .4, -.9, -.6, 2.1, 2.25, VXC.natoK);
  V.box(-.5, 1.0, -1.42, -.86, 2.05, 2.6, BRADLEY_BOX);
  V.box(-.5, 1.0, -1.42, -1.34, 2.05, 2.62, VXC.natoK); V.box(-.5, 1.0, -.98, -.88, 2.05, 2.62, VXC.natoK);
  V.box(.9, 1.05, -1.42, -.86, 2.05, 2.6, VXC.black); V.box(-.6, -.5, -1.42, -.86, 2.05, 2.6, VXC.black);
  V.box(.2, .3, -1.36, -.92, 2.05, 2.62, VXC.natoK);
  // commander, right: hatch ringed with periscopes; gunner, left: hatch, and the integrated sight ahead of it
  V.cyl('z', -.15, .5, 0, .38, 2.55, 2.85, VXC.natoK); V.cyl('z', -.15, .5, 0, .28, 2.7, 2.95, BRADLEY_LT);
  for (const [x, y] of [[.25, .45], [.15, .85], [.15, .1]]) V.box(x, x + .1, y, y + .1, 2.7, 2.9, BRADLEY_SCOPE);
  V.cyl('z', -.12, -.32, 0, .33, 2.55, 2.72, VXC.natoK); V.cyl('z', -.12, -.32, 0, .24, 2.6, 2.76, BRADLEY_LT);
  V.box(.28, .62, -.6, -.15, 2.55, 2.9, cam); V.box(.6, .7, -.55, -.2, 2.6, 2.85, VXC.glass);
  // smoke dischargers, four on each front cheek
  for (const [y, x] of [[-.55, .55], [.85, .5]]) for (let q = 0; q < 2; q++) V.box(x - q * .1, x - q * .1 + .2, y + q * .2 - .1, y + q * .2, 2.1, 2.45, VXC.black);
  KIT.whip(V, -.7, .7, -.6, .5); KIT.whip(V, -.7, -.35, -.6, -.6);  KIT.stain(V, 1.5, .8, .3, .25, .6);
  KIT.man(V, -.15, .5, 2.9, { r: .27, h: rgba(72, 78, 58), pad: true });
  return V;
}
// ---- Flakpanzer Gepard, 1986: Leopard 1 hull 6.9 x 3.3 m, big square turret, a 35 mm KDA either side, tracking radar in front, search radar behind ----
const GEPARD_LT = rgba(126, 134, 94), GEPARD_GUN = rgba(56, 60, 52), GEPARD_DISH = rgba(138, 145, 112), GEPARD_RAD = rgba(122, 130, 98), GEPARD_SCOPE = rgba(48, 66, 70);
const GEPARD_TOX = -.2;   // turret ring just behind the middle
function vxGEPARDHull(ph = 0) {
  const V = new Vox(-3.6, 3.6, -1.75, 1.75, 2.0), cam = vxCamo([VXC.natoG, VXC.natoB, VXC.natoK], .28, 171, [.5, .32, .18]);
  const link = (x) => ((x / .16 + ph) % 1 + 1) % 1 < .5 ? VXC.trk : VXC.trkL;
  for (const s of [-1, 1]) {
    V.fill(-3.4, 3.4, s < 0 ? -1.62 : 1.07, s < 0 ? -1.07 : 1.62, 0, .9, (x, y, z) => z <= .9 - Math.max(0, Math.abs(x) - 2.9) * 1.1, x => link(x));   // 0.55 m tracks
    V.box(-3.3, 3.15, s < 0 ? -1.65 : 1.1, s < 0 ? -1.1 : 1.65, .95, 1.1, cam);   // fender
    V.box(-3.0, 2.8, s < 0 ? -1.65 : 1.55, s < 0 ? -1.55 : 1.65, .45, 1.1, VXC.natoK);   // side skirt
    for (const [a, b] of [[-2.9, -2.0], [-.4, .7], [1.0, 2.0]]) V.box(a, b, s < 0 ? -1.55 : 1.2, s < 0 ? -1.2 : 1.55, 1.1, 1.35, VXC.olive);   // fender bins
  }
  V.box(-3.35, 1.9, -1.15, 1.15, .45, 1.6, cam);
  V.slope(1.8, 3.47, -1.15, 1.15, .45, 1.9, 1.6, 3.45, .9, cam);   // long glacis
  V.box(2.7, 2.9, -.9, .9, 1.0, 1.3, (x, y) => (Math.floor(y * 10 + 20) % 3) === 0 ? VXC.natoK : VXC.metal);   // spare track links
  for (const s of [-1, 1]) V.box(2.95, 3.15, s < 0 ? -1.3 : 1.1, s < 0 ? -1.1 : 1.3, 1.0, 1.35, VXC.lamp);
  // driver front right, as in every Leopard 1
  V.cyl('z', 1.95, .65, 0, .34, 1.5, 1.68, VXC.natoK); V.cyl('z', 1.95, .65, 0, .24, 1.6, 1.74, GEPARD_LT); V.box(2.3, 2.4, .45, .85, 1.4, 1.7, GEPARD_SCOPE);
  V.box(1.5, 2.2, -1.1, -.7, 1.6, 1.72, (x) => (Math.floor(x * 10 + .01) & 1) ? VXC.black : VXC.metal);   // auxiliary engine grille, front left
  // Leopard engine deck: two round cooling fans and louvres at the stern
  for (const s of [-1, 1]) { V.cyl('z', -2.55, s * .6, 0, .52, 1.55, 1.68, VXC.natoK); V.cyl('z', -2.55, s * .6, 0, .4, 1.6, 1.7, VXC.metal); V.cyl('z', -2.55, s * .6, 0, .18, 1.6, 1.72, VXC.black); }
  V.box(-3.45, -3.3, -1.0, 1.0, .8, 1.5, VXC.natoK);
  V.cyl('z', -.2, 0, 0, 1.1, 1.55, 1.65, VXC.natoK);
  for (const s of [-1, 1]) { KIT.stain(V, -2.9, -3.5, s * 1.3, .2, .8); for (const X of [-2.0, -.9, .2, 1.3]) KIT.line(V, X, s * 1.5, X, s * 1.65, .4); KIT.code(V, 3.0, s * .55 - .2, .4); }
  KIT.cable(V, [[-1.6, 1.1], [.4, 1.15], [1.5, 1.05]]); KIT.line(V, -1.75, -1.1, -1.75, 1.1, .3); KIT.roll(V, 'y', -1.0, 1.0, -3.15, 1.75, .14); V.box(-1.55, -1.1, -1.55, -1.2, 1.1, 1.5, KITC.can);
  return V;
}
function vxGEPARDTur() {
  const V = new Vox(-2.6, 4.6, -1.85, 1.85, 4.0), cam = vxCamo([VXC.natoG, VXC.natoB, VXC.natoK], .28, 172, [.5, .32, .18]);
  // tall angular turret, its front face sloped and corners cut
  const P = [[1.78, -.5], [1.78, .5], [1.65, .65], [.65, .65], [.5, .58], [-1.25, .58], [-1.25, -.58], [.5, -.58], [.65, -.65], [1.65, -.65]];
  V.fill(-1.1, 1.75, -1.4, 1.4, 1.65, 1.95, (x, y) => Math.hypot(x - .3, y) < 1.42, (x, y) => cdark(cam(x, y), .22));   // the round base the guns stand on
  V.fill(-1.25, 1.8, -.68, .68, 1.65, 2.85, (x, y, z) => inPoly(x, y, P) && z <= 2.85 - Math.max(0, x - 1.2) * .5, cam);
  // a 35 mm KDA on each side: armoured gun casing on the trunnion, then the long barrel and muzzle velocity gauge
  for (const s of [-1, 1]) {
    const c = s * .85;
    V.fill(-.75, .6, -1.3, 1.3, 1.9, 2.55, (x, y) => y * s > .63 && y * s < 1.28 - Math.max(0, x - .3) * .9 - Math.max(0, -.3 - x) * .7, cam);   // bulging on the outside, cut back at the ends
    V.box(.25, .5, c - .1, c + .12, 2.5, 2.62, VXC.natoK);
    V.box(.6, 1.3, c - .15, c + .15, 2.0, 2.4, cam); V.box(1.3, 2.0, c - .1, c + .1, 2.08, 2.32, VXC.metal);
    V.box(2.0, 4.0, c - .1, c + .1, 2.1, 2.3, GEPARD_GUN);
    V.box(4.0, 4.4, c - .15, c + .15, 2.05, 2.35, VXC.black);
  }
  // tracking radar between the guns: a round dish facing forward on its housing
  V.box(1.7, 1.9, -.3, .3, 1.9, 2.4, VXC.natoK);
  V.cyl('x', 0, 0, 2.2, .42, 1.85, 2.15, GEPARD_RAD); V.cyl('x', 0, 0, 2.2, .3, 2.15, 2.35, GEPARD_DISH);
  // roof: one long hatch across for the commander and the gunner, and the two periscope sight heads in front of it
  V.fill(.6, 1.2, -.58, .58, 2.7, 2.93, (x, y) => Math.hypot(x - .88, Math.max(0, Math.abs(y) - .27)) < .3, VXC.natoK); V.fill(.6, 1.2, -.58, .58, 2.8, 2.98, (x, y) => Math.hypot(x - .88, Math.max(0, Math.abs(y) - .27)) < .22, GEPARD_LT);
  for (const s of [-1, 1]) { V.box(1.25, 1.5, s * .3 - .13, s * .3 + .13, 2.6, 3.0, cam); V.box(1.5, 1.58, s * .3 - .1, s * .3 + .1, 2.7, 2.95, GEPARD_SCOPE); }
  for (const s of [-1, 1]) for (let q = 0; q < 4; q++) V.cyl('z', .8 + q * .15, s * (1.22 - q * .03), 0, .08, 1.9, 2.4, VXC.black);   // smoke dischargers, four a side beside the guns
  for (const s of [-1, 1]) {
  for (const X of [2.7, 3.4]) KIT.line(V, X, s * .85 - .1, X, s * .85 + .05, 0, VXC.steel); KIT.stain(V, .6, .1, s * .95, .25, .6);
  KIT.paint(V, -.65, -.25, s * .86 - .2, s * .86 + .2, (a, b) => Math.abs(a + .45) < .06 || Math.abs(b - s * .86) < .06 ? VXC.black : Math.abs(a + .45) < .16 || Math.abs(b - s * .86) < .16 ? VXC.white : 0); }   // the Bundeswehr's cross on each gun housing
  KIT.line(V, .5, -.55, .5, .55, .25); KIT.line(V, -.5, -.55, -.5, .55, .25); V.box(-1.2, -.75, -.4, .4, 2.8, 2.92, VXC.natoK); KIT.whip(V, -1.1, .5, -.9, .5);
  KIT.man(V, .88, .3, 2.95, { r: .25, h: rgba(72, 78, 58), pad: true });
  return V;
}
// ---- M110A2, 1986: hull 5.7 x 3.15 m, 10.7 m with the gun, 203 mm M201A1 in an open mount, double-baffle muzzle brake, spade at the stern ----
const M110_GUN = rgba(92, 100, 70), M110_LT = rgba(126, 134, 94), M110_DECK = rgba(70, 76, 50), M110_SCOPE = rgba(48, 66, 70);
const M110_TOX = -1.4;   // the gun's pivot, in the back half
function vxM110Hull(ph = 0) {
  const V = new Vox(-3.8, 3.0, -1.65, 1.65, 2.5), cam = vxCamo([VXC.natoG, VXC.natoB, VXC.natoK], .28, 151, [.5, .32, .18]);
  const link = (x) => ((x / .16 + ph) % 1 + 1) % 1 < .5 ? VXC.trk : VXC.trkL;
  for (const s of [-1, 1]) {
    // 0.45 m tracks bare along the whole side, with five big road wheels showing at their outer edge
    V.fill(-3.0, 2.9, s < 0 ? -1.55 : 1.1, s < 0 ? -1.1 : 1.55, 0, .95, (x, y, z) => z <= .95 - Math.max(0, Math.abs(x + .05) - 2.55) * 1.1, x => link(x));
    for (const x of [-2.4, -1.3, -.2, .9, 2.0]) V.cyl('y', x, 0, .55, .46, s < 0 ? -1.62 : 1.5, s < 0 ? -1.5 : 1.62, (a, b, z) => Math.hypot(a - x, z - .55) > .28 ? VXC.rub : VXC.natoG);
    V.box(1.9, 2.8, s < 0 ? -1.6 : 1.05, s < 0 ? -1.05 : 1.6, 1.15, 1.25, cam);   // front mudguard
    V.box(1.2, 2.0, s < 0 ? -1.55 : 1.15, s < 0 ? -1.15 : 1.55, 1.2, 1.45, VXC.olive);   // stowage on it
  }
  // low hull: sloped nose, driver front left, engine front right
  V.box(-2.9, 2.0, -1.1, 1.1, .45, 1.4, cam);
  V.slope(1.9, 2.9, -1.1, 1.1, .45, 2.0, 1.4, 2.9, .95, cam);
  V.cyl('z', 1.5, -.62, 0, .36, 1.3, 1.52, VXC.natoK); V.cyl('z', 1.5, -.62, 0, .26, 1.4, 1.58, M110_LT); V.box(1.85, 1.95, -.82, -.42, 1.3, 1.56, M110_SCOPE);
  V.box(.6, 1.9, .1, .95, 1.3, 1.5, (x) => (Math.floor(x * 10 + .01) % 3) === 0 ? VXC.black : VXC.metal);
  V.box(.5, 1.5, 1.1, 1.3, 1.1, 1.55, VXC.black);   // exhaust
  V.box(2.3, 2.5, -.3, .3, 1.1, 1.4, VXC.natoK);   // travel lock on the nose
  for (const s of [-1, 1]) V.box(2.6, 2.8, s < 0 ? -1.05 : .85, s < 0 ? -.85 : 1.05, .9, 1.3, VXC.lamp);
  // the open gun platform over the back half: dark deck plates, the round mounting, a low rail of boxes
  V.box(-2.9, .3, -1.15, 1.15, 1.0, 1.35, M110_DECK);
  V.cyl('z', -1.4, 0, 0, 1.05, 1.3, 1.45, VXC.natoK); V.cyl('z', -1.4, 0, 0, .9, 1.3, 1.48, VXC.metal);
  for (const s of [-1, 1]) V.box(-.3, .3, s < 0 ? -1.5 : 1.0, s < 0 ? -1.0 : 1.5, 1.3, 1.65, cam);
  // the big spade across the stern, raised for the road, on its two arms
  for (const s of [-1, 1]) V.box(-3.5, -2.8, s < 0 ? -1.0 : .7, s < 0 ? -.7 : 1.0, .7, 1.1, VXC.metal);
  V.box(-3.8, -3.4, -1.55, 1.55, .5, 1.3, (x, y) => x > -3.5 ? VXC.natoK : (Math.abs(((y + 1.55) % .62) - .31) > .24 ? VXC.natoK : cam(x, y)));
  KIT.cable(V, [[2.7, .3], [2.4, .9], [1.0, 1.05]]); KIT.stain(V, .6, -.5, 1.2, .2, .8); KIT.code(V, 2.65, -.6, .5); KIT.line(V, .45, -1.1, .45, 1.1, .3); for (let q = 0; q < 6; q++) KIT.line(V, -2.8 + q * .5, -1.1, -2.8 + q * .5, 1.1, .16);   // tread plates on the gun platform
  for (const s of [-1, 1]) KIT.crate(V, -2.7, -2.0, s < 0 ? -1.5 : 1.15, s < 0 ? -1.15 : 1.5, 1.0, 1.4, VXC.olive); KIT.man(V, 1.5, -.62, 1.55, { r: .24, h: rgba(72, 78, 58), pad: true });
  return V;
}
function vxM110Tur() {
  const V = new Vox(-1.5, 8.6, -1.4, 1.4, 3.2), cam = vxCamo([VXC.natoG, VXC.natoB, VXC.natoK], .28, 152, [.5, .32, .18]);
  // the carriage: a cradle cheek either side of the gun
  for (const s of [-1, 1]) {
    V.fill(-.8, 1.1, s < 0 ? -.8 : .45, s < 0 ? -.45 : .8, 1.4, 2.5, (x, y, z) => z <= 2.5 - Math.max(0, x - .2) * .7 - Math.max(0, -x - .3) * .8, cam);
    V.cyl('y', .1, 0, 2.3, .22, s < 0 ? -.95 : .75, s < 0 ? -.75 : .95, VXC.metal);   // trunnion
  }
  // breech block, rammer on the left, gunner's station on the left and layer's on the right
  V.box(-1.2, -.2, -.45, .45, 2.0, 2.65, VXC.metal); V.box(-1.3, -1.1, -.3, .3, 2.1, 2.55, VXC.black); V.box(-.8, -.6, -.45, .45, 2.0, 2.68, VXC.natoK);
  V.box(-1.5, -.4, -.95, -.65, 1.9, 2.25, VXC.natoK); V.box(-1.4, -.8, -.9, -.7, 2.0, 2.3, VXC.steel);
  V.cyl('z', -.25, -1.1, 0, .22, 1.4, 2.1, VXC.olive); V.box(.2, .5, -1.2, -.9, 2.0, 2.4, cam); V.box(.5, .6, -1.15, -.95, 2.1, 2.35, VXC.glass);
  V.cyl('z', -.3, 1.05, 0, .22, 1.4, 2.0, VXC.olive);
  // recoil cylinders lying along the top and bottom of the barrel
  for (const y of [-.4, .2]) { V.box(-.2, 2.2, y, y + .2, 2.4, 2.6, VXC.steel); V.box(2.1, 2.3, y, y + .2, 2.3, 2.6, VXC.natoK); }
  // the long 203 mm barrel, stepped down toward the muzzle, with a paler line along its top
  const top = (x, y) => (y > -.1 && y < 0) ? M110_LT : M110_GUN;
  V.box(-.2, 3.2, -.2, .2, 2.1, 2.55, top);
  V.box(3.2, 5.6, -.2, .2, 2.15, 2.5, top);
  V.box(5.6, 8.0, -.1, .2, 2.2, 2.45, top);
  V.box(3.1, 3.3, -.3, .3, 2.1, 2.55, VXC.natoK);
  // double-baffle muzzle brake: two broad plates with a gap between them
  for (const x of [7.7, 8.2]) { V.box(x, x + .3, -.4, .4, 2.15, 2.5, VXC.metal); V.box(x, x + .1, -.4, .4, 2.15, 2.52, VXC.black); }
  V.box(8.0, 8.2, -.1, .2, 2.2, 2.45, VXC.black);
  for (const X of [1.0, 4.4, 6.6]) KIT.line(V, X, -.2, X, .15, .25); KIT.stain(V, 8.4, 7.0, 0, .4, .6); KIT.line(V, -.1, -.6, .9, -.6, .25); KIT.line(V, -.1, .6, .9, .6, .25); KIT.code(V, 2.6, -.1, .2);
  return V;
}
// ---- M270 MLRS, 1986: 6.9 x 2.97 m on a stretched Bradley chassis, armoured cab in front, two six-rocket pods behind, 2.6 m stowed ----
const MLRS_LT = rgba(126, 134, 94), MLRS_POD = rgba(112, 124, 76), MLRS_FRAME = rgba(64, 72, 46), MLRS_PANE = rgba(58, 82, 92), MLRS_PODB = rgba(130, 104, 72);
const MLRS_TOX = -1.2;   // the launcher turns on a mount over the back half
function vxMLRSHull(ph = 0) {
  const V = new Vox(-3.5, 3.5, -1.55, 1.55, 2.8), cam = vxCamo([VXC.natoG, VXC.natoB, VXC.natoK], .28, 161, [.5, .32, .18]);
  // 0.53 m tracks under narrow guards, seen at bow and stern and between them; links every 0.16 m
  const link = (x) => ((x / .16 + ph) % 1 + 1) % 1 < .5 ? VXC.trk : VXC.trkL;
  for (const s of [-1, 1]) {
    V.fill(-3.4, 3.3, s < 0 ? -1.45 : .92, s < 0 ? -.92 : 1.45, 0, .95, (x, y, z) => z <= .95 - Math.max(0, Math.abs(x + .05) - 2.95) * 1.0, x => link(x));
    V.box(-2.9, 1.4, s < 0 ? -1.5 : 1.4, s < 0 ? -1.4 : 1.5, .95, 1.1, cam);   // thin guard rail along the outer edge
  }
  // chassis deck behind the cab, with the launcher's turntable
  V.box(-3.3, 1.4, -1.0, 1.0, .5, 1.35, cam);
  V.cyl('z', -1.2, 0, 0, 1.0, 1.3, 1.5, VXC.natoK); V.cyl('z', -1.2, 0, 0, .7, 1.4, 1.55, VXC.metal);
  V.box(-3.45, -3.2, -1.35, 1.35, .7, 1.2, VXC.natoK);   // stern beam and stabilising gear
  V.box(.4, 1.4, -1.4, 1.4, .9, 1.4, VXC.natoK); V.box(.4, 1.42, -.2, .2, 1.4, 1.62, cam); for (const s of [-1, 1]) { V.box(.4, 1.42, s < 0 ? -1.42 : 1.2, s < 0 ? -1.2 : 1.42, 1.4, 1.62, cam); V.box(.55, 1.3, s < 0 ? -.45 : .25, s < 0 ? -.25 : .45, 1.4, 1.52, hvGrille); V.box(.6, 1.1, s < 0 ? -1.1 : .6, s < 0 ? -.6 : 1.1, 1.38, 1.48, VXC.olive); }   // the deck behind the cab: three beams, louvres between them
  // the cab: full width, flat roof, upright front with three shuttered windows
  V.box(1.4, 2.7, -1.5, 1.5, .9, 2.35, cam);
  V.slope(2.7, 3.2, -1.5, 1.5, .9, 2.7, 2.35, 3.2, 1.75, cam);
  V.fill(2.75, 3.15, -1.35, 1.35, 1.5, 2.45, (x, y, z) => { const t = 2.35 - (x - 2.7) * 1.2; return z <= t + .08 && z > t - .15 && Math.abs(Math.abs(y) - .47) > .07; }, (x, y) => (Math.floor(x * 10 + .01) % 2) ? MLRS_PANE : VXC.natoK);
  V.box(3.0, 3.4, -1.45, 1.45, .6, 1.5, cam);   // bumper plate under the windows
  for (const s of [-1, 1]) V.box(3.3, 3.45, s < 0 ? -1.3 : 1.05, s < 0 ? -1.05 : 1.3, 1.1, 1.4, VXC.lamp);
  // roof: the hatch on the right, the filter pack and air grilles on the left
  V.box(2.02, 2.68, .3, 1.02, 2.3, 2.42, VXC.natoK); V.box(2.08, 2.62, .37, .95, 2.4, 2.5, MLRS_LT);
  for (const s of [-1, 1]) V.box(1.45, 2.75, s < 0 ? -1.5 : 1.17, s < 0 ? -1.17 : 1.5, 2.2, 2.36, (x, y) => cdark(cam(x, y), .22));   // the roof's sloping edges
  KIT.whip(V, 1.5, 1.25, -.9, .15); KIT.whip(V, 1.5, -1.3, -.9, -.1); for (const s of [-1, 1]) { V.box(2.6, 2.75, s * 1.5 - .05, s * 1.5 + .05, 2.1, 2.5, VXC.black); KIT.code(V, 3.15, s * .8 - .2, .4); } KIT.line(V, 1.5, -1.4, 1.5, 1.4, .25); KIT.line(V, 2.75, -1.1, 2.75, 1.1, .3); KIT.line(V, 2.1, -1.1, 2.1, .2, .15);
  return V;
}
function vxMLRSTur() {
  const V = new Vox(-2.4, 2.4, -1.45, 1.45, 2.8), cam = vxCamo([VXC.natoG, VXC.natoB, VXC.natoK], .28, 162, [.5, .32, .18]);
  const pod = vxCamo([MLRS_POD, MLRS_PODB, VXC.natoK], .28, 163, [.62, .26, .12]);   // the same pattern, a shade lighter, so the pods stand out
  V.box(-1.9, 1.6, -1.0, 1.0, 1.5, 1.8, VXC.natoK);   // elevating base
  // the armoured launcher box: two side walls and a heavy centre spine
  for (const s of [-1, 1]) V.box(-2.2, 1.7, s < 0 ? -1.45 : 1.2, s < 0 ? -1.2 : 1.45, 1.7, 2.6, cam);
  V.box(-2.2, 1.7, -1.2, 1.2, 1.7, 2.25, VXC.black);
  V.box(-2.2, 1.7, -.2, .2, 2.2, 2.4, VXC.black);
  // the two pods side by side, three tubes across each showing as ridges along the top
  for (const s of [-1, 1]) {
    V.box(-2.2, 1.6, s < 0 ? -1.2 : .2, s < 0 ? -.2 : 1.2, 2.2, 2.35, MLRS_FRAME);
    for (let q = 0; q < 3; q++) { const y = (s < 0 ? -1.2 : .2) + q * .35; V.box(-2.25, 1.75, y, y + .3, 2.3, 2.5, pod); V.box(-2.25, -2.15, y, y + .3, 2.3, 2.52, VXC.black); V.box(1.65, 1.75, y, y + .3, 2.3, 2.52, VXC.black); }
  }
  // cross braces over the pods
  V.box(-2.1, 1.55, -1.45, 1.45, 2.5, 2.66, pod); for (const x of [-2.1, 1.44]) V.box(x, x + .1, -1.45, 1.45, 2.6, 2.7, MLRS_FRAME); V.box(-2.1, 1.55, -.04, .04, 2.6, 2.7, MLRS_FRAME); for (const s of [-1, 1]) { V.box(-.9, -.3, s * .65 - .32, s * .65 + .32, 2.6, 2.68, MLRS_FRAME); V.box(-.84, -.36, s * .65 - .26, s * .65 + .26, 2.6, 2.7, MLRS_LT); for (const x of [-1.5, .3, 1.0]) KIT.line(V, x, s * .08, x, s * 1.42, .22); for (const x of [-1.9, .65]) for (const y of [.25, 1.2]) V.box(x, x + .15, s * y - .05, s * y + .05, 2.6, 2.74, VXC.natoK); V.box(1.1, 1.5, s * .95 - .06, s * .95 + .06, 2.6, 2.78, VXC.steel); }   // the roof plate over them, with its two square hatches
  for (const s of [-1, 1]) { KIT.line(V, -2.0, s * 1.3, 1.5, s * 1.3, .2); KIT.code(V, 1.2, s * .7 - .2, .4); KIT.stain(V, 1.6, .7, s * .7, .5, .35);  }
  return V;
}
// ---- M9 ACE, 1986: 6.25 x 3.2 m armoured earthmover: blade and scraper bowl in FRONT, operator and engine at the REAR, no weapon ----
const ACE_LT = rgba(126, 134, 94), ACE_EDGE = rgba(128, 130, 120), ACE_BLADE = rgba(88, 94, 68), ACE_SOIL = rgba(104, 82, 56), ACE_SOIL2 = rgba(86, 68, 48), ACE_SCOPE = rgba(48, 66, 70);
const ACE_TOX = -1.3;   // the operator's cupola, toward the rear
function vxACEHull(ph = 0) {
  const V = new Vox(-3.2, 3.3, -1.65, 1.65, 3.1), cam = vxCamo([VXC.natoG, VXC.natoB, VXC.natoK], .28, 214, [.5, .32, .18]);
  const link = (x) => ((x / .16 + ph) % 1 + 1) % 1 < .5 ? VXC.trk : VXC.trkL;
  for (const s of [-1, 1]) {
    // 0.45 m tracks, bare along the sides, with the four road wheels showing at their outer edge
    V.fill(-3.05, 2.1, s < 0 ? -1.4 : .95, s < 0 ? -.95 : 1.4, 0, .9, (x, y, z) => z <= .9 - Math.max(0, Math.abs(x + .48) - 2.2) * 1.0, x => link(x));
    for (const x of [-2.2, -1.1, 0, 1.1]) V.cyl('y', x, 0, .5, .42, s < 0 ? -1.45 : 1.3, s < 0 ? -1.3 : 1.45, (a, b, z) => Math.hypot(a - x, z - .5) > .25 ? VXC.rub : VXC.natoG);
  }
  V.box(-3.0, 2.0, -.95, .95, .4, 1.1, cam);   // belly of the hull
  // the scraper bowl: two high side walls, an open floor with spoil in it, the ejector plate at its back
  for (const s of [-1, 1]) { V.box(-.4, 2.2, s < 0 ? -1.15 : .9, s < 0 ? -.9 : 1.15, .9, 1.65, cam); V.box(-.4, 2.2, s < 0 ? -1.15 : 1.05, s < 0 ? -1.05 : 1.15, 1.6, 1.75, ACE_LT); }
  V.fill(-.2, 2.3, -.9, .9, .9, 1.35, (x, y, z) => z <= 1.05 + .3 * vnoise(x * 3, y * 3, 182), (x, y) => vnoise(x * 4, y * 4, 183) > .5 ? ACE_SOIL : ACE_SOIL2);
  V.box(-.4, -.1, -1.0, 1.0, .9, 1.75, VXC.metal); V.box(-.2, -.1, -1.0, 1.0, 1.6, 1.8, VXC.natoK);
  // the rear half: engine deck on the right, the operator's station on the left
  V.box(-3.0, -.4, -1.15, 1.15, 1.1, 1.75, cam);
  V.box(-2.7, -1.0, .1, 1.1, 1.7, 1.85, (x) => (Math.floor(x * 10 + .01) % 3) === 0 ? VXC.black : VXC.metal);
  V.box(-.9, -.55, .5, 1.1, 1.7, 2.1, VXC.natoK); V.cyl('z', -.72, .95, 0, .15, 1.7, 2.25, VXC.black);   // exhaust
  V.cyl('z', -1.3, -.65, 0, .55, 1.7, 1.82, VXC.natoK);   // cupola ring
  for (const s of [-1, 1]) V.box(-3.2, -3.0, s < 0 ? -1.2 : .7, s < 0 ? -.7 : 1.2, 1.1, 1.5, VXC.natoK);   // tail lamps and stowage
  // push arms and hydraulic rams out to the blade
  for (const s of [-1, 1]) { V.box(1.6, 2.7, s < 0 ? -1.45 : 1.3, s < 0 ? -1.3 : 1.45, .7, 1.1, VXC.natoK); V.box(1.4, 2.6, s < 0 ? -1.2 : 1.0, s < 0 ? -1.0 : 1.2, 1.6, 1.85, VXC.steel); V.box(1.3, 1.6, s < 0 ? -1.25 : .95, s < 0 ? -.95 : 1.25, 1.6, 1.9, VXC.natoK); }
  // the blade: full 3.2 m, curved, wings turned forward, bare steel cutting edge
  V.fill(2.3, 3.25, -1.6, 1.6, .15, 1.7, (x, y, z) => { const f = 2.65 + Math.max(0, Math.abs(y) - .9) * .35 + Math.max(0, .9 - z) * .25; return x >= f - .35 && x <= f + .05; }, (x, y, z) => { const f = 2.65 + Math.max(0, Math.abs(y) - .9) * .35; return z < .5 ? ACE_EDGE : x > f - .1 ? ACE_EDGE : ACE_BLADE; });
  V.fill(2.3, 2.9, -1.6, 1.6, 1.6, 1.8, (x, y) => { const f = 2.65 + Math.max(0, Math.abs(y) - .9) * .35; return x >= f - .35 && x < f - .15; }, VXC.natoK);   // rolled top lip
  KIT.stain(V, -.9, -2.2, .95, .2, .8); KIT.cable(V, [[-2.8, -1.0], [-1.9, -1.05], [-.6, -1.0]]); KIT.rail(V, -2.8, -1.8, -.9, 1.75, VXC.natoK); KIT.cans(V, -2.4, -.85, 1.7, 2); KIT.whip(V, -2.7, 1.0, -.4, -1.2); KIT.line(V, -1.9, -1.1, -1.9, .1, .28);
  KIT.man(V, -1.35, -.65, 2.35, { r: .24, h: rgba(72, 78, 58), pad: true });
  return V;
}
function vxACETur() {
  // the operator's cupola, set 0.65 m left of the centre line: there is no weapon, so draw it at the hull's heading
  const V = new Vox(-.7, .7, -1.3, .1, 2.5), cam = vxCamo([VXC.natoG, VXC.natoB, VXC.natoK], .28, 214, [.5, .32, .18]);
  V.cyl('z', 0, -.65, 0, .48, 1.8, 2.15, cam);
  for (const [x, y] of [[.3, -.75], [.2, -.4], [.2, -1.1], [-.15, -.3], [-.15, -1.2]]) V.box(x, x + .2, y, y + .2, 2.0, 2.28, ACE_SCOPE);   // vision blocks round it
  V.cyl('z', -.05, -.65, 0, .34, 2.1, 2.34, VXC.natoK); V.cyl('z', -.05, -.65, 0, .24, 2.2, 2.4, ACE_LT);   // hatch
  return V;
}
/* the Gepard's search aerial, apart from the turret because it never stops turning */
const GEPARD_AERIAL = 1.45;   // metres behind the turret's pivot
function vxGepardAerial() {
  const V = new Vox(-1.2, 1.2, -1.2, 1.2, 4.2);
  V.cyl('z', 0, 0, 0, .2, 2.4, 3.2, VXC.metal);
  V.fill(-.6, .5, -.95, .95, 3.0, 3.9, (x, y) => { const d = Math.hypot(x + 1.2, y); return d > 1.2 && d < 1.5; }, VXC.white); V.box(-.1, .4, -.1, .1, 3.0, 3.4, VXC.metal);
  return V;
}
