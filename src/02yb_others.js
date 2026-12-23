// ---------------------------------------------------------------------------
// BLOCK MODELS, the rest of the traffic on the ground (night 5 of the detail work, 23 Dec 2026): command vehicles, the
// Aist hovercraft, the M198, the jeep, the civilians and the train. See 02v_voxel.js for the tools.
// ---------------------------------------------------------------------------
/* a model k times the size, for the command tank, which has always been drawn larger than life; tint(colour) repaints it */
function vxBig(A, k, tint = c => c) {
  const V = new Vox(A.x0 * k, (A.x0 + A.nx * VX_RES) * k, A.y0 * k, (A.y0 + A.ny * VX_RES) * k, A.nz * VX_RES * k), seen = new Map();
  for (let z = 0; z < V.nz; z++) for (let y = 0; y < V.ny; y++) for (let x = 0; x < V.nx; x++) { const c = A.c[(Math.min(A.nz - 1, z / k | 0) * A.ny + Math.min(A.ny - 1, y / k | 0)) * A.nx + Math.min(A.nx - 1, x / k | 0)]; if (!c) continue; let t = seen.get(c); if (t === undefined) seen.set(c, t = tint(c)); V.c[(z * V.ny + y) * V.nx + x] = t; }
  return V;
}
// ---- the Guards command T-80: a T-80 half as large again, darker, with white guards bands, a red flag on the turret roof and extra radios ----
const BOSS_K = 1.38, BOSS_RED = rgba(188, 44, 34), BOSS_GOLD = rgba(222, 184, 74), BOSS_DK = rgba(48, 54, 36), bossTint = c => cmix(c, rgba(52, 62, 36), .3);
function vxBOSSHull(ph = 0) {
  const V = vxBig(vxT80Hull(ph), BOSS_K, bossTint);
  for (const s of [-1, 1]) V.box(-2.6, -1.4, s < 0 ? -2.3 : 1.9, s < 0 ? -1.9 : 2.3, 1.7, 1.9, VXC.canvas);   // rolled tarpaulins on the bins
  return V;
}
function vxBOSSTur() {
  const V = vxBig(vxT80Tur(), BOSS_K, bossTint);
  V.box(-2.1, -1.8, -1.6, 1.6, 2.4, 2.6, VXC.white); V.box(-.6, .3, -.5, .5, 3.0, 3.15, BOSS_RED); V.box(-.35, -.05, -.4, -.1, 3.1, 3.2, BOSS_GOLD);   // guards band across the back, the flag laid over the roof
  V.box(-2.9, -2.4, .6, 1.4, 1.8, 2.7, BOSS_DK); V.box(-2.8, -2.5, .7, 1.3, 2.7, 2.8, VXC.metal);   // command radio's generator box
  for (const s of [-1, 1]) V.cyl('z', -1.9, s * 1.5, 0, .14, 2.0, 3.0, VXC.metal);   // aerial bases
  return V;
}
// ---- BMP-1KSh: the BMP with its turret plated over, a long telescopic mast stowed on the roof and a rail aerial round the back ----
function vxBMPKSh(ph = 0) {
  const V = vxBMP2Hull(ph), cam = vxCamo([VXC.sovG, VXC.sovG2], .35, 97, [.7, .3]);
  V.cyl('z', BMP_TOX, 0, 0, 1.05, 1.4, 1.85, cam); V.cyl('z', BMP_TOX, -.35, 0, .34, 1.8, 1.95, VXC.sovD); V.cyl('z', BMP_TOX, -.35, 0, .24, 1.8, 2.05, VXC.metal);
  V.cyl('x', 0, .72, 1.85, .22, -3.1, 1.2, BMP_LT); V.cyl('x', 0, .72, 1.85, .26, -.4, -.2, VXC.sovD); V.cyl('x', 0, .72, 1.85, .26, -2.9, -2.7, VXC.sovD);   // the mast in its tube
  for (const s of [-1, 1]) V.box(-3.1, -.9, s < 0 ? -1.25 : 1.1, s < 0 ? -1.1 : 1.25, 1.8, 1.95, VXC.steel); V.box(-3.1, -2.95, -1.25, 1.25, 1.8, 1.95, VXC.steel);
  for (const [x, y] of [[-3.05, -1.15], [-3.05, 1.15], [-1, -1.15], [-1, 1.15]]) V.box(x - .1, x + .1, y - .1, y + .1, 1.3, 1.9, VXC.black);
  V.box(-2.5, -1.7, -.9, -.2, 1.5, 1.75, VXC.olive);   // map boxes under a cover
  return V;
}
// ---- PRP-3: the same hull under a broad two-man turret: no cannon, a machine gun, a big rangefinder and the radar's hinged dish ----
function vxPRP3Tur() {
  const V = new Vox(-1.7, 2.3, -1.7, 1.7, 2.7), cam = vxCamo([VXC.sovG, VXC.sovG2], .35, 98, [.7, .3]);
  V.fill(-1.5, 1.5, -1.5, 1.5, 1.4, 2.1, (x, y, z) => Math.hypot(x, y) <= 1.45 - (z - 1.45) * .45, cam);
  V.box(1.0, 2.1, -.1, .1, 1.7, 1.9, VXC.black); V.box(.9, 1.3, -.2, .2, 1.6, 1.95, VXC.sovD);
  V.box(.3, .8, -1.1, -.6, 2.0, 2.4, cam); V.box(.8, .9, -1.0, -.7, 2.05, 2.35, VXC.glass); V.box(.3, .8, .5, 1.1, 2.0, 2.5, cam); V.box(.8, .9, .6, 1.0, 2.1, 2.45, VXC.glassL);
  V.cyl('z', -.2, -.6, 0, .36, 2.0, 2.16, VXC.sovD); V.cyl('z', -.2, -.6, 0, .26, 2.1, 2.22, VXC.metal); V.cyl('z', -.2, .6, 0, .36, 2.0, 2.16, VXC.sovD); V.cyl('z', -.2, .6, 0, .26, 2.1, 2.22, VXC.metal);
  V.box(-1.3, -.8, -.6, .6, 2.0, 2.4, VXC.sovD); V.box(-1.2, -.9, -.5, .5, 2.4, 2.5, BMP_LT);   // the Small Fred radar's housing
  return V;
}
// ---- Aist: 57 m long in life, drawn at a third of that. Long hull on a black skirt, two shrouded propellers on pylons, twin fins, bow ramp ----
const AIST_D = rgba(116, 124, 128), AIST_L = rgba(142, 150, 154), AIST_K = rgba(82, 90, 94), AIST_S = rgba(184, 190, 194), AIST_SK = rgba(34, 36, 38), AIST_SL = rgba(54, 58, 60);
function vxAist(ph = 0) {
  const V = new Vox(-9.4, 9.3, -4.2, 4.2, 6.2), hyp = Math.hypot;
  const hullIn = (x, y, g) => { const nose = Math.max(0, x - (5.4 - g)), tail = Math.max(0, -7.6 - g - x), w = 3.9 - g; return Math.abs(y) <= w * Math.sqrt(Math.max(0, 1 - (nose / 3.6) ** 2)) - tail * .5 && x >= -8.9 + g; };
  V.fill(-9.3, 9.2, -4.1, 4.1, 0, 1.2, (x, y, z) => hullIn(x, y, .7 - Math.min(.7, (1.2 - z) * 1.6)), (x, y) => ((Math.floor((x + 20) * 2.5) & 1) && Math.abs(y) > 2) ? AIST_SL : AIST_SK);   // the skirt bellies out at the foot, in fingers
  V.fill(-9.3, 9.2, -4.1, 4.1, 1.2, 2.2, (x, y) => hullIn(x, y, .8), (x, y) => hullIn(x, y, 1.0) ? (hash2(Math.floor(x * 1.2), Math.floor(y * 1.2), 71) > .8 ? AIST_K : AIST_D) : AIST_L);
  V.box(6.4, 8.0, -1.1, 1.1, 2.1, 2.35, AIST_K); for (let q = 0; q < 5; q++) V.box(6.5 + q * .3, 6.6 + q * .3, -1.0, 1.0, 2.3, 2.45, VXC.black);   // ribbed bow ramp
  V.box(-2.4, 3.2, -1.7, 1.7, 2.1, 2.9, AIST_D); for (let q = 0; q < 9; q++) V.box(-2.2 + q * .6, -2.1 + q * .6, -1.6, 1.6, 2.8, 3.0, AIST_K); V.box(-2.4, 3.2, -.1, .1, 2.8, 3.0, AIST_L);   // the vehicle deck's roof
  V.box(3.2, 5.4, -2.0, 2.0, 2.1, 3.9, AIST_S); V.box(5.3, 5.5, -1.8, 1.8, 3.1, 3.6, VXC.glass); V.box(3.4, 4.8, -1.5, 1.5, 3.8, 4.2, AIST_L); V.box(4.8, 5.0, -1.4, 1.4, 3.8, 4.1, VXC.black);   // bridge
  V.box(3.9, 4.2, -.2, .2, 4.1, 5.8, AIST_K); V.box(3.9, 4.2, -1.3, 1.3, 5.2, 5.4, AIST_K); V.box(3.6, 4.5, -.7, .7, 5.7, 5.9, AIST_S);   // mast and radar
  for (const s of [-1, 1]) {
    const y = s * 2.1; V.box(-7.6, -4.6, y - .8, y + .8, 2.1, 2.9, AIST_K); V.box(-5.4, -3.2, y - .5, y + .5, 2.8, 3.5, AIST_D); V.cyl('x', 0, y, 3.4, .5, -6.6, -5.0, AIST_L);   // engine houses
    V.fill(-7.4, -6.3, y - 1.6, y + 1.6, 2.2, 5.6, (x, py, z) => { const d = hyp(py - y, z - 3.7); return d <= 1.6 && d > 1.3; }, AIST_S);   // shroud, seen from above as a pale band
    V.fill(-7.0, -6.7, y - 1.3, y + 1.3, 2.4, 5.1, (x, py, z) => { const a = Math.atan2(z - 3.7, py - y) + ph * Math.PI; return Math.abs(Math.sin(a * 2)) * hyp(py - y, z - 3.7) < .3; }, VXC.white);
    V.box(-8.8, -7.7, y - .15, y + .15, 2.1, 5.2, AIST_L); V.box(-8.8, -8.5, y - .15, y + .15, 5.1, 5.3, BOSS_RED);   // rudder fins behind
  }
  for (const [x, y] of [[6.0, -2.2], [-3.9, 0]]) { V.cyl('z', x, y, 0, .55, 2.1, 3.0, AIST_S); V.box(x + .3, x + 1.5, y - .1, y + .1, 2.8, 3.0, VXC.black); }   // AK-630 mounts
  V.box(0, 1.6, 2.2, 2.8, 2.1, 2.3, VXC.white); V.box(.2, .5, 2.3, 2.7, 2.2, 2.4, BOSS_RED); V.box(.9, 1.2, 2.3, 2.7, 2.2, 2.4, BOSS_RED);   // pennant number
  for (const s of [-1, 1]) for (let q = 0; q < 4; q++) V.cyl('x', 0, s * 2.7, 2.3, .22, -2.4 + q * 1.3, -1.5 + q * 1.3, VXC.white);   // life rafts
  return V;
}
// ---- M198, 1986: the carriage dug in on its firing base, the top carriage that traverses on it, and the whole gun as it travels ----
const HOWG = rgba(98, 108, 66), HOWL = rgba(124, 134, 86), HOWK = rgba(62, 68, 42), HOWT = rgba(38, 38, 34);
function vxM198Car() {
  const V = new Vox(-6.0, 1.8, -4.3, 4.3, 1.8), leg = (s, w, z0, z1, col) => V.fill(-5.4, -.6, s < 0 ? -4.0 : .3, s < 0 ? -.3 : 4.0, z0, z1, (x, y) => Math.abs(y - s * (.75 + (-.7 - x) * .6)) <= w, col);
  V.cyl('z', 0, 0, 0, 2.1, 0, .2, rgba(64, 56, 42)); V.cyl('z', 0, 0, 0, 1.8, 0, .3, (x, y) => (Math.floor(Math.atan2(y, x) / .35 + 20) & 1) || Math.hypot(x, y) > 1.5 ? HOWK : rgba(76, 78, 54));   // the firing base, pressed into the earth
  for (const s of [-1, 1]) {
    leg(s, .32, .3, .8, HOWG); leg(s, .12, .8, .9, HOWL); V.box(-5.8, -5.0, s * 3.5 - .8, s * 3.5 + .8, 0, .5, rgba(110, 88, 58)); V.box(-5.4, -5.1, s * 3.5 - .6, s * 3.5 + .6, .3, 1.0, HOWT);   // trails, spades, thrown earth
    V.box(-3.0, -2.6, s * 2.0 - .5, s * 2.0 + .5, .8, 1.0, HOWT);
    V.cyl('y', -.1, 0, .7, .62, s < 0 ? -2.5 : 2.0, s < 0 ? -2.0 : 2.5, HOWT); V.cyl('y', -.1, 0, .7, .3, s < 0 ? -2.6 : 2.4, s < 0 ? -2.4 : 2.6, rgba(120, 122, 100));   // wheels raised clear
  }
  V.box(-.3, .2, -2.1, 2.1, .4, .8, HOWK);
  return V;
}
function vxM198Top() {
  const V = new Vox(-3.1, 3.1, -1.8, 1.6, 2.6);
  V.box(-1.6, 1.4, -.9, .9, .9, 1.5, HOWG); V.box(-1.5, 1.3, -.9, -.7, 1.5, 1.9, HOWL); V.box(-1.5, 1.3, .7, .9, 1.5, 1.9, HOWL);   // side frames of the top carriage
  V.box(-1.4, 2.9, -.3, .3, 1.5, 1.8, HOWK); for (const s of [-1, 1]) V.cyl('x', 0, s * .42, 2.05, .16, -.6, 2.9, HOWG);   // cradle, recuperator cylinders
  V.box(-2.6, -1.5, -.6, .6, 1.4, 2.2, HOWK); V.box(-2.9, -2.6, -.4, .4, 1.5, 2.1, VXC.steel); V.cyl('z', -2.75, 0, 0, .2, 2.0, 2.2, HOWT);   // breech
  for (const s of [-1, 1]) V.fill(-1.4, 1.2, s < 0 ? -1.4 : .9, s < 0 ? -.9 : 1.4, 1.2, 1.7, (x, y) => Math.abs(Math.abs(y) - (1.25 - (x + 1.4) * .12)) < .16, HOWL);   // equilibrators
  V.box(-.9, -.4, -1.7, -1.3, 1.5, 2.3, HOWK); V.box(-.4, -.3, -1.6, -1.4, 1.9, 2.2, VXC.glass);   // the sight, left
  return V;
}
/* the tube on its own, muzzle to breech along x with the breech at 0, q of its length showing (it looks shorter as it climbs) */
function vxM198Tube(q) {
  const L = 22 / VX_PPM * q, V = new Vox(-L - 1.2, L + 1.2, -.7, .8, 2.4);
  V.cyl('x', 0, 0, 1.9, .3, .4, 2.6 * q, HOWG); V.cyl('x', 0, 0, 1.9, .2, 2.6 * q, L, HOWL); V.box(2.4 * q, 2.6 * q, -.3, .4, 1.6, 2.3, HOWK);
  V.box(L - .5, L + .9, -.5, .6, 1.6, 2.2, HOWT); for (const a of [-.3, .2]) V.box(L + a, L + a + .2, -.6, .7, 1.6, 2.25, HOWL); V.box(L + .8, L + 1, -.1, .2, 1.7, 2.3, VXC.black);   // double-baffle muzzle brake
  return V;
}
/* one of the gun crew, no rifle: 0 working, 1 with a 155 mm round in his arms, 2 crouched, hands to his helmet */
function vxGunner(k) {
  const V = new Vox(-1.4, 1.6, -1.3, 1.3, 3.2); vxBody(V, 0, 0, { ...MEN.sol, pack: null, ...(k === 2 ? { rim: .62 } : {}) }, 1, k !== 2);
  if (k === 1) { V.cyl('y', .95, 0, 1.9, .3, -1.0, .8, rgba(122, 122, 70)); V.cyl('y', .95, 0, 1.9, .2, .8, 1.2, rgba(214, 184, 98)); }
  if (k === 2) for (const s of [-1, 1]) { V.box(-.2, .3, s * .8 - .25, s * .8 + .25, 1.8, 2.5, MAN.hand); V.box(-.5, .1, s * .95 - .2, s * .95 + .2, 1.2, 1.9, rgba(92, 124, 76)); }
  return V;
}
function vxM198Tow() {   // trails closed, tube forward: under a Chinook, or lying wrecked
  const V = new Vox(-6.0, 7.2, -2.6, 2.6, 2.4);
  for (const s of [-1, 1]) { V.fill(-5.2, -.5, s < 0 ? -1.9 : .3, s < 0 ? -.3 : 1.9, .5, 1.0, (x, y) => Math.abs(y - s * (.6 + (-.5 - x) * .22)) <= .26, HOWG); V.box(-5.6, -5.0, s * 1.6 - .4, s * 1.6 + .4, .3, 1.1, HOWT); V.cyl('y', 0, 0, .7, .65, s < 0 ? -2.2 : 1.7, s < 0 ? -1.7 : 2.2, HOWT); V.cyl('y', 0, 0, .7, .3, s < 0 ? -2.3 : 2.1, s < 0 ? -2.1 : 2.3, HOWL); }
  V.box(-1.4, 1.4, -.9, .9, .7, 1.5, HOWG); V.box(-1.4, 1.4, -.9, -.7, 1.5, 1.7, HOWL); V.box(-1.3, -.7, -.7, .7, 1.4, 1.9, HOWK); V.box(1.2, 3.2, -.3, .3, 1.3, 1.8, HOWK);
  V.box(3.0, 6.4, -.1, .2, 1.4, 1.7, HOWG); V.box(6.3, 7.1, -.4, .5, 1.3, 1.8, HOWT); V.box(6.6, 6.8, -.4, .5, 1.3, 1.82, HOWL);
  return V;
}
// ---- M151A2 'MUTT': open top, driver and commander, a TOW launcher on the back ----
const JEEP_G = rgba(104, 114, 70), JEEP_D = rgba(56, 62, 40), JEEP_S = rgba(120, 104, 72);
function vxJeep(ph = 0) {
  const V = new Vox(-2.2, 2.3, -1.15, 1.15, 2.1);
  for (const s of [-1, 1]) for (const x of [-1.15, 1.2]) { V.cyl('y', x, 0, .4, .42, s < 0 ? -1.1 : .75, s < 0 ? -.75 : 1.1, (px) => (Math.floor((px + 9 + ph * .15) / .15) & 1) ? VXC.trk : VXC.rub); }
  V.box(-1.9, 2.0, -.8, .8, .4, .9, JEEP_G); V.box(.7, 2.0, -.75, .75, .9, 1.1, JEEP_G); V.box(.9, 1.8, -.1, .1, 1.1, 1.2, JEEP_D); V.box(1.9, 2.1, -.7, .7, .5, 1.0, JEEP_D);   // bonnet and grille
  for (const s of [-1, 1]) { V.box(.7, 1.8, s < 0 ? -1.0 : .75, s < 0 ? -.75 : 1.0, .8, 1.0, JEEP_G); V.box(-1.8, -.6, s < 0 ? -1.0 : .75, s < 0 ? -.75 : 1.0, .8, 1.1, JEEP_G); V.box(1.9, 2.1, s * .5 - .1, s * .5 + .1, .8, 1.12, VXC.lamp); }
  V.box(-1.7, .5, -.7, .7, .8, .9, VXC.black); V.box(.5, .7, -.8, .8, 1.0, 1.5, JEEP_D); V.box(.5, .6, -.7, .7, 1.4, 1.6, VXC.glass);   // the well, and the windscreen
  for (const y of [-.4, .4]) { V.box(-.5, .1, y - .25, y + .25, .9, 1.1, JEEP_S); V.dome(-.25, y, .25, .25, .32, .9, 1.6, 2, rgba(92, 112, 70)); V.dome(-.2, y, .24, .24, .24, 1.5, 1.95, 2, rgba(74, 86, 56)); }   // two men in helmets
  V.box(-1.4, -.9, -.2, .2, 1.0, 1.5, JEEP_D); V.cyl('x', 0, 0, 1.7, .17, -2.1, -.3, rgba(122, 128, 86)); V.box(-.4, -.2, -.2, .2, 1.5, 1.88, VXC.black); V.box(-1.1, -.7, .2, .5, 1.5, 1.95, VXC.metal);   // TOW and its sight
  return V;
}
// ---- civilians: a small saloon, a farm tractor with its driver, and people in coats with nothing in their hands ----
function vxCar(col) {
  const V = new Vox(-2.4, 2.4, -1.2, 1.2, 1.7), dk = cdark(col, .3), roof = clight(col, .06), glass = rgba(74, 104, 118), hi = rgba(150, 186, 200);
  for (const s of [-1, 1]) for (const x of [-1.4, 1.4]) V.cyl('y', x, 0, .32, .34, s < 0 ? -1.05 : .7, s < 0 ? -.7 : 1.05, VXC.black);
  V.fill(-2.2, 2.2, -1, 1, .3, .9, (x, y, z) => Math.abs(y) <= .97 - Math.max(0, Math.abs(x) - 1.9) * .5 && z <= .9 - Math.max(0, x - 1.0) * .1, col);
  V.box(-2.3, -2.1, -.85, .85, .3, .6, VXC.steel); V.box(2.1, 2.3, -.85, .85, .3, .6, VXC.steel);   // chrome bumpers
  V.fill(-1.7, .9, -.85, .85, .9, 1.4, (x, y, z) => x > -1.7 + (z - .9) * .7 && x < .9 - (z - .9) * 1.1 && Math.abs(y) <= .85 - (z - .9) * .25, (x, y, z) => z > 1.3 ? roof : glass);
  V.box(-1.1, .1, -.7, .7, 1.3, 1.45, roof); V.box(.3, .5, -.6, -.2, 1.1, 1.3, hi);   // roof, a glint on the windscreen
  V.box(.95, 1.0, -.8, .8, .8, .95, dk); V.box(-1.9, -1.8, -.8, .8, .85, .95, dk); V.box(.3, .5, -1.1, -.9, .9, 1.1, dk); V.box(.3, .5, .9, 1.1, .9, 1.1, dk);   // shut lines, mirrors
  for (const s of [-1, 1]) { V.box(2.0, 2.2, s * .65 - .15, s * .65 + .15, .6, .92, VXC.lamp); V.box(-2.2, -2.0, s * .7 - .15, s * .7 + .15, .6, .92, rgba(176, 40, 32)); }
  return V;
}
function vxTractor(col) {
  const V = new Vox(-2.0, 2.1, -1.3, 1.3, 2.3), dk = cdark(col, .3), tread = (x) => (Math.floor((x + 9) / .2) & 1) ? VXC.trk : VXC.rub;
  for (const s of [-1, 1]) { V.cyl('y', -.9, 0, .8, .8, s < 0 ? -1.2 : .7, s < 0 ? -.7 : 1.2, tread); V.cyl('y', -.9, 0, .8, .3, s < 0 ? -1.25 : 1.1, s < 0 ? -1.1 : 1.25, rgba(214, 180, 70)); V.cyl('y', 1.4, 0, .4, .4, s < 0 ? -1.0 : .6, s < 0 ? -.6 : 1.0, tread); V.box(-1.5, -.3, s < 0 ? -1.1 : .6, s < 0 ? -.6 : 1.1, 1.5, 1.65, col); }   // big wheels under mudguards, small ones in front
  V.box(-1.4, .1, -.6, .6, .6, 1.2, dk); V.box(.1, 1.9, -.4, .4, .6, 1.5, col); V.box(.2, 1.8, -.1, .1, 1.5, 1.6, dk); V.box(1.8, 2.0, -.35, .35, .7, 1.4, VXC.black); V.cyl('z', .9, .3, 0, .12, 1.4, 2.2, VXC.black);   // bonnet, grille, exhaust stack
  V.box(-1.0, -.5, -.3, .3, 1.2, 1.4, VXC.black); V.dome(-.7, 0, .25, .25, .35, 1.2, 1.9, 2, rgba(90, 104, 130)); V.dome(-.65, 0, .24, .24, .24, 1.8, 2.25, 2, rgba(122, 96, 64)); V.cyl('z', -.1, 0, 0, .25, 1.4, 1.6, VXC.black);   // farmer in a cap, wheel
  return V;
}
function vxCivilian([coat, hair], ph = 0) {
  const V = new Vox(-1.3, 1.2, -1.2, 1.2, 3.0), st = Math.sin(ph * TAU) * 1.5, b = clight(hexc(coat), .22);
  vxBody(V, 0, 0, { b, h: hexc(hair) }, st, false);
  for (const s of [-1, 1]) { const f = -s * st * .4; V.fill(Math.min(0, f) - .2, Math.max(0, f) + .25, s * .85 - .2, s * .85 + .2, 1.0, 1.9, null, cdark(b, .15)); V.box(f - .1, f + .15, s * .85 - .1, s * .85 + .1, 1.3, 1.95, MAN.hand); }   // arms swinging
  V.box(.32, .55, -.2, .2, 1.9, 2.4, MAN.hand); if ((coat.charCodeAt(1) & 1) === 0) V.box(-.7, .1, .9, 1.2, .5, 1.3, rgba(110, 72, 44));   // a face; some carry a suitcase
  return V;
}
/* one who did not get away */
const civDown = P => vxSet(() => vxFallen({ b: clight(hexc(P[0]), .22), h: hexc(P[1]), len: 0 }, 2), 1, { shadowA: 70 });
// ---- the military train: M62 diesel, boxcars for the riflemen, flatcars for the armour. Shortened, as it always was, to fit its spacing ----
function vxLoco() {
  const V = new Vox(-3.9, 3.9, -1.3, 1.3, 3.3), G = rgba(62, 82, 58), L = rgba(82, 104, 76), R = rgba(184, 46, 32), Y = rgba(224, 186, 62);
  V.box(-3.7, 3.7, -1.0, 1.0, .4, 1.0, VXC.black); V.box(-3.7, 3.7, -1.2, 1.2, 1.0, 2.6, G); V.fill(-3.7, 3.7, -1.2, 1.2, 2.6, 3.0, (x, y, z) => Math.abs(y) <= 1.2 - (z - 2.6) * 1.2, L);
  V.box(3.5, 3.8, -1.2, 1.2, 1.0, 2.1, R); V.box(3.7, 3.9, -.9, .9, 1.3, 1.5, Y); V.box(3.3, 3.6, -.9, .9, 2.1, 2.7, VXC.glass); V.cyl('x', 0, 0, 2.9, .2, 3.4, 3.8, VXC.lamp);   // red nose, yellow stripe, cab windows
  V.box(-3.3, -1.3, -.7, .7, 2.9, 3.1, (x) => (Math.floor(x * 5 + 40) & 1) ? VXC.black : VXC.metal); V.cyl('z', -.4, 0, 0, .55, 2.9, 3.15, VXC.black); V.cyl('z', -.4, 0, 0, .3, 2.9, 3.2, VXC.steel);   // radiator louvres, fan
  V.box(.5, 1.0, -.3, .3, 2.9, 3.2, VXC.black); V.box(1.5, 2.6, -.5, .5, 2.9, 3.1, G); for (const s of [-1, 1]) V.box(-3.5, 3.3, s < 0 ? -1.3 : 1.2, s < 0 ? -1.2 : 1.3, 1.5, 1.7, Y);
  return V;
}
function vxBoxcar() {
  const V = new Vox(-3.9, 3.9, -1.3, 1.3, 3.2), W = rgba(116, 78, 54), D = rgba(88, 60, 44), L = rgba(138, 126, 108);
  V.box(-3.7, 3.7, -1.0, 1.0, .4, 1.0, VXC.black); V.box(-3.7, 3.7, -1.2, 1.2, 1.0, 2.5, (x) => (Math.floor(x * 5 + 40) & 1) ? W : D);
  V.fill(-3.8, 3.8, -1.25, 1.25, 2.4, 2.95, (x, y, z) => z <= 2.95 - y * y * .3, (x) => frac((x + 4) / .95) < .12 ? D : L); V.box(-3.7, 3.7, -.25, .25, 2.9, 3.1, (x) => (Math.floor(x * 10 + 40.01) % 4) ? W : D);   // sheet roof with ribs, a walkway along it
  for (const x of [-2.2, 2.2]) V.box(x - .2, x + .2, .5, .9, 2.8, 3.15, VXC.metal);   // stove pipe and vent
  return V;
}
function vxFlatcar() {
  const V = new Vox(-3.9, 3.9, -1.4, 1.4, 1.4);
  V.box(-3.7, 3.7, -1.0, 1.0, .3, .9, VXC.black); V.box(-3.7, 3.7, -1.3, 1.3, .8, 1.1, (x, y) => hash2(Math.floor(x * 4), Math.floor(y * 1.2), 5) > .5 ? rgba(104, 82, 56) : rgba(86, 68, 46)); for (const s of [-1, 1]) V.box(-3.7, 3.7, s < 0 ? -1.4 : 1.2, s < 0 ? -1.2 : 1.4, .7, 1.1, rgba(70, 58, 44));
  for (const s of [-1, 1]) V.box(s * 3.8 - .1, s * 3.8 + .1, -.8, .8, .5, .9, VXC.metal);
  return V;
}
// ---- hours of burning: a wreck of any one-piece model, or one a tank has driven over ----
const vxWreck = make => vxSet(make, 1, { char: true });
const vxFlat = make => vxSet(() => { const A = make(), V = new Vox(A.x0, A.x0 + A.nx * VX_RES, A.y0, A.y0 + A.ny * VX_RES, .5); for (let j = 0; j < A.ny; j++) for (let i = 0; i < A.nx; i++) { let c = 0; for (let k = A.nz - 1; k >= 0 && !c; k--) c = A.c[(k * A.ny + j) * A.nx + i]; if (c) for (let k = 0, h = 1 + Math.floor(hash2(i >> 1, j >> 1, 7) * 3); k < h; k++) V.c[(k * V.ny + j) * V.nx + i] = c; } return V; }, 1, { char: true });
