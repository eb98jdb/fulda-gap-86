// ---------------------------------------------------------------------------
// BLOCK MODELS, NATO vehicles (from night 2 of the detail work, 22 Dec 2026). See 02v_voxel.js for the tools.
// ---------------------------------------------------------------------------
// ---- M901 ITV, 1986: M113 hull with the twin TOW 'hammerhead' raised, 3.4 m to the top ----
const M901_TUBE = rgba(122, 128, 86), M901_HEAD = rgba(86, 98, 60);
const M901_TOX = -.35;   // the launcher stands where the commander's cupola was
// M113 hull, shared by the M901 and the M163: 4.86 x 2.69 m aluminium box, five road wheels, driver front left, engine front right
function vxM113Hull(ph = 0) {
  const M113_LT = rgba(130, 138, 96), M113_SCOPE = rgba(48, 66, 70);
  const V = new Vox(-2.7, 2.6, -1.4, 1.4, 2.0), cam = vxCamo([VXC.natoG, VXC.natoB, VXC.natoK], .28, 131, [.5, .32, .18]);
  const link = (x) => ((x / .16 + ph) % 1 + 1) % 1 < .5 ? VXC.trk : VXC.trkL;
  for (const s of [-1, 1]) V.fill(-2.5, 2.5, s < 0 ? -1.3 : .9, s < 0 ? -.9 : 1.3, 0, .85, (x, y, z) => z <= .85 - Math.max(0, Math.abs(x) - 2.2) * 1.0, x => link(x));
  // the box: flat roof, sheer sides over the tracks, a short sloped nose
  V.box(-2.4, 1.6, -.9, .9, .4, 1.8, cam); V.box(-2.4, 1.6, -1.35, 1.35, .9, 1.8, cam);
  V.slope(1.5, 2.4, -.9, .9, .4, 1.6, 1.8, 2.4, 1.1, cam); V.slope(1.5, 2.2, -1.35, 1.35, .9, 1.6, 1.8, 2.2, 1.28, cam);
  // trim vane folded flat on the nose, and the headlamps
  V.fill(1.8, 2.3, -.9, .9, .9, 1.8, (x, y, z) => { const t = 1.8 - (x - 1.6) * .875; return z <= t + .1 && z > t - .15; }, (x, y) => x < 1.9 || x > 2.2 || Math.abs(y) > .8 ? VXC.natoK : M113_LT);
  for (const s of [-1, 1]) V.box(1.9, 2.1, s < 0 ? -1.2 : 1.0, s < 0 ? -1.0 : 1.2, 1.2, 1.65, VXC.lamp);
  // driver's hatch and periscopes, front left
  V.cyl('z', 1.05, -.7, 0, .36, 1.7, 1.86, VXC.natoK); V.cyl('z', 1.05, -.7, 0, .25, 1.8, 1.92, M113_LT); V.box(1.4, 1.5, -.9, -.5, 1.7, 1.9, M113_SCOPE);
  // engine access panel, air grille and exhaust, front right
  V.box(.7, 1.5, .2, 1.0, 1.7, 1.86, (x, y) => (Math.floor(x * 10 + .01) & 1) ? VXC.black : VXC.metal);
  V.box(-.1, .9, 1.1, 1.3, 1.7, 1.95, VXC.black);
  // rear cargo hatch, and the ramp hinged out at the back
  V.box(-1.9, -.8, -.7, .7, 1.7, 1.86, VXC.natoK); V.box(-1.8, -.9, -.6, .6, 1.8, 1.9, cam);
  V.box(-2.5, -2.4, -.8, .8, .5, 1.65, VXC.natoK);
  return V;
}
function vxM901Hull(ph = 0) { return vxM113Hull(ph); }
function vxM901Tur() {
  const V = new Vox(-1.0, 1.4, -1.2, 1.2, 3.5), cam = vxCamo([VXC.natoG, VXC.natoB, VXC.natoK], .28, 122, [.5, .32, .18]);
  V.cyl('z', 0, 0, 0, .55, 1.8, 2.0, VXC.natoK); V.cyl('z', 0, 0, 0, .42, 1.9, 2.1, cam);   // rotating cupola
  V.box(-.3, .1, -.2, .2, 2.0, 2.8, VXC.natoK);   // lifting arm
  V.box(-.4, .3, -.9, .9, 2.65, 2.85, VXC.natoK);   // crossbar of the hammerhead
  // a launch tube in its armoured housing at each end
  for (const s of [-1, 1]) {
    const a = s < 0 ? -1.05 : .55, b = s < 0 ? -.55 : 1.05, c = s * .8;
    V.box(-.7, .8, a, b, 2.75, 3.15, M901_HEAD);
    V.box(-.8, 1.2, c - .15, c + .15, 2.9, 3.3, M901_TUBE);
    V.box(1.1, 1.3, c - .15, c + .15, 2.9, 3.3, VXC.black); V.box(-.9, -.8, c - .15, c + .15, 2.9, 3.3, VXC.black);   // tube mouths
  }
  // the sight head between them, its windows facing forward
  V.box(-.3, .4, -.35, .35, 2.75, 3.4, M901_HEAD); V.box(.4, .7, -.3, .3, 2.95, 3.3, VXC.black); V.box(.4, .6, -.2, .2, 3.3, 3.4, VXC.glass);
  return V;
}
// ---- M163 Vulcan, 1986: M113 hull with an open one-man turret, six-barrel 20 mm M168 and a ranging radar ----
const M163_GUN = rgba(52, 54, 50), M163_WALL = rgba(108, 118, 76), M163_DOME = rgba(128, 136, 108);
const M163_TOX = -.2;   // turret ring a little behind the middle
// M113 hull, shared by the M901 and the M163: 4.86 x 2.69 m aluminium box, five road wheels, driver front left, engine front right
function vxM163Hull(ph = 0) { return vxM113Hull(ph); }
function vxM163Tur() {
  const V = new Vox(-1.2, 3.2, -1.3, 1.3, 2.9), cam = vxCamo([VXC.natoG, VXC.natoB, VXC.natoK], .28, 123, [.5, .32, .18]);
  const R = (x, y) => Math.hypot(x, y);
  // open round turret: an armoured ring wall round a dark well
  V.fill(-.95, .95, -.95, .95, 1.8, 2.3, (x, y) => R(x, y) <= .95 && R(x, y) > .7, (x, y) => R(x, y) > .82 ? cam(x, y) : M163_WALL);
  V.cyl('z', 0, 0, 0, .72, 1.8, 1.9, VXC.black);
  // the gunner, his helmet just showing
  V.cyl('z', -.3, -.05, 0, .25, 1.8, 2.15, VXC.olive); V.cyl('z', -.3, -.05, 0, .16, 2.1, 2.3, VXC.natoG);
  // ammunition drum across the back and the feed chute to the gun
  V.cyl('y', -.7, 0, 2.2, .33, -.65, .55, VXC.olive); V.box(-.6, .2, -.45, -.25, 2.1, 2.35, VXC.metal);
  // the Vulcan: receiver, then the six-barrel cluster with its clamp rings
  V.box(.0, 1.0, -.2, .3, 2.1, 2.5, VXC.natoK);
  V.box(1.0, 3.0, -.1, .2, 2.2, 2.45, (x, y) => (y > 0 && y < .1) ? VXC.steel : M163_GUN);
  for (const x of [1.8, 2.9]) V.box(x, x + .1, -.2, .3, 2.15, 2.5, VXC.black);
  // gunner's sight on the left
  V.box(.3, .6, -.6, -.3, 2.2, 2.55, cam); V.box(.6, .7, -.55, -.35, 2.3, 2.5, VXC.glass);
  // small round ranging radar on the right
  V.box(.1, .4, .7, .9, 2.0, 2.5, VXC.natoK); V.cyl('z', .25, .95, 0, .33, 2.4, 2.65, VXC.natoK); V.cyl('z', .25, .95, 0, .23, 2.5, 2.75, M163_DOME);
  return V;
}
// ---- M109A2, 1986: hull 6.2 x 3.15 m, gun 9.1 m overall, big aluminium box turret at the back, 155 mm M185 ----
const M109_LT = rgba(126, 134, 94), M109_GUN = rgba(78, 84, 62), M109_SCOPE = rgba(48, 66, 70);
const M109_TOX = -1.2;   // the turret sits well back, behind the engine and driver
function vxM109Hull(ph = 0) {
  const V = new Vox(-3.5, 3.2, -1.65, 1.65, 1.9), cam = vxCamo([VXC.natoG, VXC.natoB, VXC.natoK], .28, 131, [.5, .32, .18]);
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
  V.box(.9, 2.0, .1, 1.0, 1.4, 1.58, (x) => (Math.floor(x * 10 + .01) % 3) === 0 ? VXC.black : VXC.metal);
  V.box(1.0, 1.9, 1.1, 1.25, 1.4, 1.62, VXC.black);
  V.box(2.4, 2.6, -.3, .3, 1.2, 1.45, VXC.natoK);   // gun travel lock folded on the glacis
  for (const s of [-1, 1]) V.box(2.7, 2.9, s < 0 ? -1.2 : 1.0, s < 0 ? -1.0 : 1.2, 1.0, 1.4, VXC.lamp);
  // rear door, and the two spades folded up behind the stern
  V.box(-3.1, -3.0, -.45, .45, .6, 1.4, VXC.natoK);
  for (const s of [-1, 1]) { V.box(-3.4, -3.0, s < 0 ? -1.05 : .85, s < 0 ? -.85 : 1.05, .7, .9, VXC.metal); V.box(-3.5, -3.3, s < 0 ? -1.3 : .6, s < 0 ? -.6 : 1.3, .5, 1.05, VXC.natoK); }
  return V;
}
function vxM109Tur() {
  const V = new Vox(-2.1, 7.3, -1.7, 1.7, 3.3), cam = vxCamo([VXC.natoG, VXC.natoB, VXC.natoK], .28, 132, [.5, .32, .18]);
  // the big box: straight sides, front corners cut
  const P = [[2.0, -.85], [2.0, .85], [1.3, 1.55], [-1.75, 1.55], [-1.9, 1.4], [-1.9, -1.4], [-1.75, -1.55], [1.3, -1.55]];
  V.fill(-1.9, 2.0, -1.55, 1.55, 1.5, 2.75, (x, y, z) => inPoly(x, y, P) && z <= 2.75 - Math.max(0, x - 1.2) * .55 && Math.abs(y) <= 1.55 - Math.max(0, z - 2.35) * .4, cam);
  V.fill(1.2, 1.4, -1.35, 1.35, 2.6, 2.8, null, VXC.natoK);   // the crease where the front plate meets the roof
  // mantlet and the long 155 mm gun, with fume extractor and double-baffle muzzle brake
  V.box(1.8, 2.4, -.45, .45, 1.8, 2.35, VXC.natoK);
  V.box(2.3, 3.4, -.2, .2, 1.95, 2.3, M109_GUN);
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
  return V;
}
