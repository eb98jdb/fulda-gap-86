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
  KIT.man(V, -.4, .85, 3.25, { r: .4, h: rgba(120, 130, 90), b: rgba(150, 140, 100) });   // the colonel, out of his hatch
  for (const s of [-1, 1]) KIT.whip(V, -1.9, s * 1.5, -.8, s * .5);
  return V;
}
// ---- BMP-1KSh: the BMP with its turret plated over, a long telescopic mast stowed on the roof and a rail aerial round the back ----
function vxBMPKSh(ph = 0) {
  const V = vxBMP2Hull(ph), cam = vxCamo([VXC.sovG, VXC.sovG2], .35, 97, [.7, .3]);
  V.cyl('z', BMP1_TOX, 0, 0, .85, 1.4, 1.85, cam); V.cyl('z', BMP1_TOX, -.35, 0, .34, 1.8, 1.95, VXC.sovD); V.cyl('z', BMP1_TOX, -.35, 0, .24, 1.8, 2.05, VXC.metal);
  V.cyl('x', 0, .72, 1.85, .22, -3.1, 1.2, BMP_LT); V.cyl('x', 0, .72, 1.85, .26, -.4, -.2, VXC.sovD); V.cyl('x', 0, .72, 1.85, .26, -2.9, -2.7, VXC.sovD);   // the mast in its tube
  for (const s of [-1, 1]) V.box(-3.1, -.9, s < 0 ? -1.25 : 1.1, s < 0 ? -1.1 : 1.25, 1.8, 1.95, VXC.steel); V.box(-3.1, -2.95, -1.25, 1.25, 1.8, 1.95, VXC.steel);
  for (const [x, y] of [[-3.05, -1.15], [-3.05, 1.15], [-1, -1.15], [-1, 1.15]]) V.box(x - .1, x + .1, y - .1, y + .1, 1.3, 1.9, VXC.black);
  V.box(-2.5, -1.7, -.9, -.2, 1.5, 1.75, VXC.olive);   // map boxes under a cover
  KIT.whip(V, -.95, 1.1, -1.6, .3); KIT.whip(V, -3.0, -1.1, 1.5, -.2); KIT.poly(V, [[-1.7, -.5], [-1.2, -.9], [-.6, -.8]], 0, VXC.black, 1);
  return V;
}
// ---- PRP-3: the same hull under a broad two-man turret: no cannon, a machine gun, a big rangefinder and the radar's hinged dish ----
function vxPRP3Tur() {
  const V = new Vox(-1.7, 2.3, -1.7, 1.7, 2.7), cam = vxCamo([VXC.sovG, VXC.sovG2], .35, 98, [.7, .3]);
  V.fill(-1.5, 1.5, -1.5, 1.5, 1.4, 2.1, (x, y, z) => Math.hypot(x, y) <= 1.3 - (z - 1.45) * .45, cam);
  V.box(1.0, 1.65, -.1, .1, 1.7, 1.9, VXC.black); V.box(.8, 1.2, -.2, .2, 1.6, 1.95, VXC.sovD);
  V.box(.3, .8, -1.1, -.6, 2.0, 2.4, cam); V.box(.8, .9, -1.0, -.7, 2.05, 2.35, VXC.glass); V.box(.3, .8, .5, 1.1, 2.0, 2.5, cam); V.box(.8, .9, .6, 1.0, 2.1, 2.45, VXC.glassL);
  V.cyl('z', -.2, -.6, 0, .36, 2.0, 2.16, VXC.sovD); V.cyl('z', -.2, -.6, 0, .26, 2.1, 2.22, VXC.metal); V.cyl('z', -.2, .6, 0, .36, 2.0, 2.16, VXC.sovD); V.cyl('z', -.2, .6, 0, .26, 2.1, 2.22, VXC.metal);
  V.box(-1.3, -.8, -.6, .6, 2.0, 2.4, VXC.sovD); V.box(-1.2, -.9, -.5, .5, 2.4, 2.5, BMP_LT);   // the Small Fred radar's housing
  KIT.whip(V, -.9, 1.0, -.6, .4); KIT.line(V, .25, -1.1, .25, 1.1, .25); KIT.net(V, -1.45, -.85, .65, 1.15, 1.8, .3);
  return V;
}
/* the Small Fred's aerial, raised out of its housing at the back of the turret: a round dish that sweeps from side to side */
const PRP3_AERIAL = .95;
function vxPRP3Aerial() {
  const V = new Vox(-1.1, 1.1, -1.1, 1.1, 3.6), q = y => -.25 + y * y * .45;
  V.cyl('z', 0, 0, 0, .2, 2.4, 3.0, VXC.metal); V.box(-.2, .6, -.06, .06, 2.9, 3.05, VXC.metal); V.box(.5, .7, -.12, .12, 2.9, 3.15, VXC.sovD);
  V.fill(-.5, .4, -.85, .85, 2.7, 3.4, (x, y) => Math.abs(x - q(y)) <= .16, (x, y) => x - q(y) > .04 || Math.abs(y) > .74 ? VXC.sovD : rgba(168, 174, 150)); return V;
}
// ---- Aist: 47.3 x 17.8 m in life, drawn at three eighths of that. Long hull on a black skirt, four open propellers in two pairs, one pulling and one pushing,, twin fins, bow ramp ----
const AIST_D = rgba(116, 124, 128), AIST_L = rgba(142, 150, 154), AIST_K = rgba(82, 90, 94), AIST_S = rgba(184, 190, 194), AIST_SK = rgba(34, 36, 38), AIST_SL = rgba(54, 58, 60);
function vxAist(ph = 0) {
  const V = new Vox(-9.4, 9.3, -4.2, 4.2, 6.2).slim(.479, .413), hyp = Math.hypot;
  const hullIn = (x, y, g) => { const nose = Math.max(0, x - (5.4 - g)), tail = Math.max(0, -7.6 - g - x), w = 3.9 - g; return Math.abs(y) <= w * Math.sqrt(Math.max(0, 1 - (nose / 3.6) ** 2)) - tail * .5 && x >= -8.9 + g; };
  V.fill(-9.3, 9.2, -4.1, 4.1, 0, 1.2, (x, y, z) => hullIn(x, y, .7 - Math.min(.7, (1.2 - z) * 1.6)), (x, y) => ((Math.floor((x + 20) * 2.5) & 1) && Math.abs(y) > 2) ? AIST_SL : AIST_SK);   // the skirt bellies out at the foot, in fingers
  V.fill(-9.3, 9.2, -4.1, 4.1, 1.2, 2.2, (x, y) => hullIn(x, y, .8), (x, y) => hullIn(x, y, 1.0) ? (hash2(Math.floor(x * 1.2), Math.floor(y * 1.2), 71) > .8 ? AIST_K : AIST_D) : AIST_L);
  V.box(7.5, 8.7, -1.1, 1.1, 2.1, 2.35, AIST_K); for (let q = 0; q < 4; q++) V.box(7.6 + q * .3, 7.7 + q * .3, -1.0, 1.0, 2.3, 2.45, VXC.black);   // ribbed bow ramp
  V.box(-2.4, 2.2, -1.7, 1.7, 2.1, 2.9, AIST_D); for (let q = 0; q < 7; q++) V.box(-2.2 + q * .6, -2.1 + q * .6, -1.6, 1.6, 2.8, 3.0, AIST_K); V.box(-2.4, 1.4, -.1, .1, 2.8, 3.0, AIST_L);   // the vehicle deck's roof
  V.box(2.2, 6.6, -2.0, 2.0, 2.1, 3.5, AIST_S); V.box(6.5, 6.75, -1.8, 1.8, 2.9, 3.4, VXC.glass); V.box(2.6, 4.6, -1.4, 1.4, 3.4, 3.9, AIST_L); V.box(4.7, 6.2, -1.7, 1.7, 3.4, 3.7, AIST_L); V.box(2.9, 3.3, .5, 1.0, 3.8, 4.4, AIST_K); V.dome(3.1, .75, .4, .4, .4, 4.2, 4.8, 2, AIST_S);   // the long cabin with the bridge at its front, and the guns' fire-control radar
  V.box(1.5, 1.8, -.2, .2, 2.1, 5.8, AIST_K); V.box(1.5, 1.8, -1.3, 1.3, 5.2, 5.4, AIST_K); V.box(1.2, 2.1, -.7, .7, 5.7, 5.9, AIST_S);   // mast and radar
  for (const s of [-1, 1]) {
    const y = s * 2.1; V.box(-7.6, -4.6, y - .8, y + .8, 2.1, 2.9, AIST_K); V.box(-5.4, -3.2, y - .5, y + .5, 2.8, 3.5, AIST_D);    // engine houses
    for (const [a, b] of [[-6.7, -5.05], [-4.35, -2.7]]) { V.cyl('x', 0, y, 3.7, .42, a, b, AIST_L); V.box((a + b) / 2 - .3, (a + b) / 2 + .3, y - .2, y + .2, 2.6, 3.6, AIST_K); }   // a pod for each on its pylon, the two propellers face to face between them
    for (const [px, q] of [[-4.95, 0], [-4.42, .25]]) { V.fill(px - .12, px + .12, y - 1.6, y + 1.6, 2.1, 5.4, (x, py, z) => { const a = Math.atan2(z - 3.7, py - y) + (ph + q) * Math.PI, d = hyp(py - y, z - 3.7); return d < 1.6 && Math.abs(Math.sin(a * 2)) * d < .3; }, VXC.white); V.cyl('x', 0, y, 3.7, .24, px - .3, px + .3, AIST_S); }   // one pulls, one pushes
    V.box(-8.8, -7.7, y - .15, y + .15, 2.1, 5.2, AIST_L); V.box(-8.8, -8.5, y - .15, y + .15, 5.1, 5.3, BOSS_RED);   // rudder fins behind
  }
  for (const [x, y] of [[7.0, -1.9], [7.0, 1.9]]) { V.cyl('z', x, y, 0, .5, 2.1, 3.0, AIST_S); V.box(x + .3, x + 1.5, y - .1, y + .1, 2.8, 3.0, VXC.black); }   // AK-230 mounts
  V.box(0, 1.6, 2.2, 2.8, 2.1, 2.3, VXC.white); V.box(.2, .5, 2.3, 2.7, 2.2, 2.4, BOSS_RED); V.box(.9, 1.2, 2.3, 2.7, 2.2, 2.4, BOSS_RED);   // pennant number
  for (const s of [-1, 1]) for (let q = 0; q < 4; q++) V.cyl('x', 0, s * 2.7, 2.3, .22, -2.4 + q * 1.3, -1.5 + q * 1.3, VXC.white);   // life rafts
  for (const s of [-1, 1]) { KIT.stain(V, -6.4, -8.6, s * 2.1, .7, .7); for (let x = -4; x < 3; x += 1.75) KIT.line(V, x, s * 1.9, x, s * 3.0, .2); KIT.rail(V, -3, 5, s * 3.05, 2.2, AIST_S); V.box(5.6, 6.2, s * 2.6 - .15, s * 2.6 + .15, 2.2, 2.9, AIST_K); for (const x of [-4.2, 4.2]) V.box(x, x + .3, s * 2.9 - .25, s * 2.9 + .25, 2.2, 2.6, VXC.black); }
  KIT.paint(V, -9.3, 9.2, -4.1, 4.1, (x, y, c, z) => z > 1.9 && z < 2.5 && vnoise(x * .9, y * 1.6, 72) > .68 ? cmix(c, rgba(120, 82, 58), .3) : 0); V.box(-3.4, -2.8, -.5, .5, 2.2, 2.7, AIST_L); V.box(5.2, 5.5, 1.0, 1.3, 3.7, 4.6, VXC.steel);
  for (const [x, y] of [[7.9, .5], [7.2, -.4], [-1.3, 2.3]]) { V.box(x - .1, x + .1, y - .2, y + .2, 2.2, 2.8, rgba(48, 58, 88)); V.dome(x, y, .16, .16, .16, 2.7, 3.1, 2, rgba(30, 34, 48)); }   // rust, wireless aerial, and three sailors at the ramp and the guns
  return V;
}
// ---- M198, 1986: the carriage dug in on its firing base, the top carriage that traverses on it, and the whole gun as it travels ----
const HOWG = rgba(98, 108, 66), HOWL = rgba(124, 134, 86), HOWK = rgba(62, 68, 42), HOWT = rgba(38, 38, 34);
/* measured from a plan of the M198 laid out to fire: 11 m from muzzle brake to spades, wheels just ahead of the breech, 2.8 m over the tyres */
function vxM198Car() {
  const V = new Vox(-6.4, 2.2, -4.4, 4.4, 1.8), at = x => .55 + (-.5 - x) * .56;
  V.cyl('z', .3, 0, 0, 1.15, 0, .2, rgba(64, 56, 42)); V.cyl('z', .3, 0, 0, .95, 0, .3, (x, y) => (Math.floor(Math.atan2(y, x - .3) / .35 + 20) & 1) || Math.hypot(x - .3, y) > .8 ? HOWK : rgba(76, 78, 54));   // the firing platform, pressed into the earth under the axle
  for (const s of [-1, 1]) {
    const leg = (x0, x1, w, z0, z1, col) => V.fill(x0, x1, s < 0 ? -4 : .1, s < 0 ? -.1 : 4, z0, z1, (x, y) => Math.abs(y - s * at(x)) <= w - Math.max(0, -3.4 - x) * .04, col);
    leg(-5.7, -.4, .27, .3, .8, HOWG); leg(-5.3, -.7, .1, .8, .9, HOWL); leg(-2.9, -2.2, .36, .5, .95, (x) => Math.abs(x + 2.55) < .06 ? HOWT : HOWK);   // box trails, their clamps and tool boxes
    for (const x of [-1.5, -2.0, -3.3, -4.4]) KIT.line(V, x, s * at(x) - .26, x, s * at(x) + .26, .3);
    const y = s * at(-5.8); V.box(-6.1, -5.5, y - .7, y + .7, 0, .4, (px, py) => vnoise(px * 2.4, py * 2.4, 79) > .62 ? rgba(128, 104, 68) : rgba(110, 88, 58)); V.box(-5.9, -5.7, y - .5, y + .5, .3, .95, HOWT); V.box(-5.7, -5.4, y - .12, y + .12, .7, 1.0, HOWL);   // spade dug in, earth thrown up behind it
    V.cyl('y', .3, 0, .72, .52, s < 0 ? -1.4 : 1.08, s < 0 ? -1.08 : 1.4, (x) => ((x + 9) % .2) < .1 ? VXC.rub : VXC.trkL); V.cyl('y', .3, 0, .72, .26, s < 0 ? -1.47 : 1.33, s < 0 ? -1.33 : 1.47, rgba(120, 122, 100));   // road wheels raised clear of the ground
    V.box(.15, .45, s < 0 ? -1.1 : .7, s < 0 ? -.7 : 1.1, .6, .9, HOWT);
    KIT.code(V, -1.2, s * at(-1.2) - .15, .25);
  }
  V.box(-.6, .8, -.75, .75, .4, .9, (x, y) => Math.abs(x - .1) < .05 ? HOWT : HOWK);
  KIT.paint(V, -1, 1.6, -1.3, 1.3, (x, y, c) => vnoise(x * 2.2, y * 2.2, 77) > .62 ? cmix(c, rgba(110, 88, 58), .4) : 0);
  return V;
}
function vxM198Top() {
  const V = new Vox(-1.7, 1.9, -1.4, 1.3, 2.6);
  V.box(-1.0, 1.5, -.3, .3, 1.3, 1.6, HOWK);   // cradle under the tube
  V.box(1.3, 1.6, -.55, .55, 1.4, 2.0, HOWG); V.box(1.3, 1.4, -.55, .55, 2.0, 2.06, HOWL);   // the yoke at the front of it
  V.fill(-.95, .95, -.32, .32, 1.9, 2.3, (x, y, z) => Math.hypot(y, (z - 1.9) * .85) <= .32, (x, y) => ((x + 9) % .3) < .1 ? HOWT : HOWK);   // the ribbed cover over the recoil gear
  V.box(-1.35, -.95, -.38, .38, 1.4, 2.15, HOWG); V.box(-1.5, -1.35, -.25, .25, 1.5, 2.1, VXC.steel); V.cyl('z', -1.2, 0, 0, .15, 2.1, 2.25, HOWT);   // breech
  for (const s of [-1, 1]) {
    V.cyl('x', 0, s * .5, 1.95, .13, -1.4, .7, (x) => x < -1.15 || Math.abs(x + .3) < .06 ? VXC.steel : HOWL);   // equilibrators either side
    V.box(-.8, .9, s * .72 - .08, s * .72 + .08, 1.0, 1.8, HOWG); V.box(-.8, .9, s * .72 - .08, s * .72 + .08, 1.8, 1.86, HOWL);
  }
  V.box(-.75, -.4, -1.2, -.85, 1.4, 2.2, HOWK); V.box(-.4, -.3, -1.1, -.9, 1.8, 2.1, VXC.glass); V.box(-.9, -.75, -1.1, -.9, 1.5, 1.8, VXC.steel);   // the gunner's sight and handwheel, left
  V.box(-.7, -.45, .85, 1.1, 1.4, 1.9, HOWK); V.cyl('z', -.57, .97, 0, .13, 1.9, 2.0, VXC.steel);   // the assistant's quadrant, right
  KIT.stain(V, -1.5, -.9, 0, .3, .4);
  return V;
}
/* the tube on its own, muzzle to breech along x with the breech at 0, q of its length showing (it looks shorter as it climbs) */
function vxM198Tube(q) {
  const L = 12.2 / VX_PPM * q, V = new Vox(-L - 1.2, L + 1.2, -.7, .8, 2.4);
  V.cyl('x', 0, 0, 1.9, .16, .4, 2 * q, HOWG); V.cyl('x', 0, 0, 1.9, .12, 2 * q, L, HOWL); V.box(2 * q - .1, 2 * q, -.2, .2, 1.7, 2.1, HOWK);
  V.box(L - .25, L + .4, -.2, .2, 1.7, 2.1, HOWT); for (const a of [-.25, .1]) V.box(L + a, L + a + .1, -.2, .2, 1.7, 2.12, HOWL); V.box(L + .3, L + .4, -.1, .1, 1.7, 2.15, VXC.black);   // double-baffle muzzle brake
  return V;
}
/* one of the gun crew, no rifle: 0 working, 1 with a 155 mm round in his arms, 2 crouched, hands to his helmet */
function vxGunner(k) {
  const V = new Vox(-1.4, 1.6, -1.3, 1.3, 3.2); vxBody(V, 0, 0, { ...MEN.sol, pack: null, ...(k === 2 ? { rim: .62 } : {}) }, 1, k !== 2);
  if (k === 1) { V.cyl('y', .95, 0, 1.9, .3, -1.0, .8, rgba(122, 122, 70)); V.cyl('y', .95, 0, 1.9, .2, .8, 1.2, rgba(214, 184, 98)); }
  if (k === 2) for (const s of [-1, 1]) { V.box(-.2, .3, s * .8 - .25, s * .8 + .25, 1.8, 2.5, MAN.hand); V.box(-.5, .1, s * .95 - .2, s * .95 + .2, 1.2, 1.9, rgba(92, 124, 76)); }
  return V;
}
function vxM198Tow() {   // trails closed, tube forward: under a Chinook, or lying wrecked; 2.8 m wide over its wheels
  const V = new Vox(-6.0, 5.5, -2.6, 2.6, 2.4);
  for (const s of [-1, 1]) { V.fill(-5.2, -.5, s < 0 ? -1.9 : .3, s < 0 ? -.3 : 1.9, .5, 1.0, (x, y) => Math.abs(y - s * (.6 + (-.5 - x) * .1)) <= .26, HOWG); V.box(-5.6, -5.0, s * .95 - .35, s * .95 + .35, .3, 1.1, HOWT); V.cyl('y', 0, 0, .7, .65, s < 0 ? -1.3 : .9, s < 0 ? -.9 : 1.3, HOWT); V.cyl('y', 0, 0, .7, .3, s < 0 ? -1.4 : 1.2, s < 0 ? -1.2 : 1.4, HOWL); }
  V.box(-1.4, 1.4, -.9, .9, .7, 1.5, HOWG); V.box(-1.4, 1.4, -.9, -.7, 1.5, 1.7, HOWL); V.box(-1.3, -.7, -.7, .7, 1.4, 1.9, HOWK); V.box(1.2, 1.6, -.5, .5, 1.3, 1.8, HOWK);
  V.box(1.6, 3, -.2, .2, 1.4, 1.7, HOWG); V.box(3, 5, -.1, .2, 1.4, 1.7, HOWG); V.box(4.8, 5.4, -.2, .3, 1.3, 1.8, HOWT); V.box(5, 5.1, -.2, .3, 1.3, 1.82, HOWL);
  for (const s of [-1, 1]) { KIT.line(V, -4.4, s * .99, -1.0, s * .65, .22); KIT.code(V, -.6, s * .9 - .1, .2); V.cyl('x', 0, s * .42, 1.65, .15, -.9, 1.2, HOWG); } KIT.line(V, .1, -.9, .1, .9, .25); for (const x of [2.4, 3.9]) KIT.line(V, x, -.1, x, .2, 0, HOWL); KIT.roll(V, 'y', -.6, .6, -1.0, 2.0, .15); KIT.cable(V, [[-1.5, -.3], [-2.6, 0], [-1.5, .3]]);
  V.box(-.3, .3, -.4, .4, 1.5, 1.8, HOWK); KIT.stain(V, 5.4, 4.6, 0, .3, .5);
  return V;
}
// ---- M151A2 'MUTT': open top, driver and commander, a TOW launcher on the back ----
const JEEP_G = rgba(104, 114, 70), JEEP_D = rgba(56, 62, 40), JEEP_S = rgba(120, 104, 72);
function vxJeep(ph = 0) {
  const V = new Vox(-2.2, 2.3, -1.15, 1.15, 2.1).slim(.79, .71);   // 3.35 x 1.6 m
  for (const s of [-1, 1]) for (const x of [-1.15, 1.2]) { V.cyl('y', x, 0, .4, .42, s < 0 ? -1.1 : .75, s < 0 ? -.75 : 1.1, (px) => (Math.floor((px + 9 + ph * .15) / .15) & 1) ? VXC.trk : VXC.rub); }
  V.box(-2.0, 2.0, -.8, .8, .4, .9, JEEP_G); V.box(.7, 2.0, -.75, .75, .9, 1.1, JEEP_G); for (const s of [-1, 1]) V.box(-2.05, .8, s < 0 ? -1.05 : .8, s < 0 ? -.8 : 1.05, .8, 1.05, JEEP_G);   // slab sides the whole length, as the plan has them
  V.box(.9, 1.8, -.1, .1, 1.1, 1.2, JEEP_D); V.box(1.9, 2.1, -.7, .7, .5, 1.0, JEEP_D);   // bonnet and grille
  for (const s of [-1, 1]) { V.box(.7, 1.95, s < 0 ? -1.05 : .75, s < 0 ? -.75 : 1.05, .8, 1.05, JEEP_G); V.box(-1.8, -.6, s < 0 ? -1.05 : .75, s < 0 ? -.75 : 1.05, .8, 1.12, JEEP_G); V.box(.65, .75, s < 0 ? -1.05 : .8, s < 0 ? -.8 : 1.05, .95, 1.12, JEEP_D); V.box(1.9, 2.1, s * .5 - .1, s * .5 + .1, .8, 1.12, VXC.lamp); }
  V.box(-1.7, .5, -.7, .7, .8, .9, VXC.black); V.box(.5, .7, -.8, .8, 1.0, 1.5, JEEP_D); V.box(.5, .6, -.7, .7, 1.4, 1.6, VXC.glass);   // the well, and the windscreen
  for (const y of [-.4, .4]) { V.box(-.5, .1, y - .25, y + .25, .9, 1.1, JEEP_S); V.dome(-.25, y, .25, .25, .32, .9, 1.6, 2, rgba(92, 112, 70)); V.dome(-.2, y, .24, .24, .24, 1.5, 1.95, 2, rgba(74, 86, 56)); }   // two men in helmets
  V.box(-1.4, -.9, -.2, .2, 1.0, 1.5, JEEP_D); V.cyl('x', 0, 0, 1.7, .17, -2.1, -.3, rgba(122, 128, 86)); V.box(-.4, -.2, -.2, .2, 1.5, 1.88, VXC.black); V.box(-1.1, -.7, .2, .5, 1.5, 1.95, VXC.metal);   // TOW and its sight
  V.cyl('x', 0, .45, .95, .32, -2.15, -1.9, VXC.rub); V.box(-2.2, -2.1, .35, .55, .85, 1.05, VXC.metal); KIT.cans(V, -2.1, -.65, .7, 1); KIT.whip(V, -1.7, -.7, -.4, .9); KIT.code(V, 1.85, -.6, .3); KIT.code(V, 1.85, .3, .3);   // spare wheel, can, aerial, bumper codes
  KIT.line(V, 1.3, -.7, 1.3, .7, .16); KIT.paint(V, 1.05, 1.45, -.2, .2, (a, b) => { const u = Math.atan2(b, a - 1.25), d = Math.hypot(a - 1.25, b); return d < .1 + .1 * Math.abs(Math.cos(u * 2.5)) ? KITC.sten : 0; }); KIT.net(V, -1.75, -1.45, -.6, .1, .9, .4);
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
  KIT.line(V, 1.0, -.55, 2.0, -.45, .12); KIT.line(V, 1.0, .55, 2.0, .45, .12); for (const s of [-1, 1]) KIT.line(V, -.4, s * .84, -.4, s * .7, .3); if (hash2(col & 255, (col >> 8) & 255, 5) > .45) { V.box(-.95, -.1, -.55, .55, 1.4, 1.6, (x, y) => Math.abs(y) < .06 || x < -.86 ? rgba(66, 46, 30) : y < 0 ? rgba(120, 84, 52) : rgba(96, 104, 120)); for (const x of [-.8, -.3]) KIT.line(V, x, -.6, x, .55, 0, KITC.strap); }   // bonnet creases; some have the family's cases on the roof
  return V;
}
function vxTractor(col) {
  const V = new Vox(-2.0, 2.1, -1.3, 1.3, 2.3), dk = cdark(col, .3), tread = (x) => (Math.floor((x + 9) / .2) & 1) ? VXC.trk : VXC.rub;
  for (const s of [-1, 1]) { V.cyl('y', -.9, 0, .8, .8, s < 0 ? -1.2 : .7, s < 0 ? -.7 : 1.2, tread); V.cyl('y', -.9, 0, .8, .3, s < 0 ? -1.25 : 1.1, s < 0 ? -1.1 : 1.25, rgba(214, 180, 70)); V.cyl('y', 1.4, 0, .4, .4, s < 0 ? -1.0 : .6, s < 0 ? -.6 : 1.0, tread); V.box(-1.5, -.3, s < 0 ? -1.1 : .6, s < 0 ? -.6 : 1.1, 1.5, 1.65, col); }   // big wheels under mudguards, small ones in front
  V.box(-1.4, .1, -.6, .6, .6, 1.2, dk); V.box(.1, 1.9, -.4, .4, .6, 1.5, col); V.box(.2, 1.8, -.1, .1, 1.5, 1.6, dk); V.box(1.8, 2.0, -.35, .35, .7, 1.4, VXC.black); V.cyl('z', .9, .3, 0, .12, 1.4, 2.2, VXC.black);   // bonnet, grille, exhaust stack
  V.box(-1.0, -.5, -.3, .3, 1.2, 1.4, VXC.black); V.dome(-.7, 0, .25, .25, .35, 1.2, 1.9, 2, rgba(90, 104, 130)); V.dome(-.65, 0, .24, .24, .24, 1.8, 2.25, 2, rgba(122, 96, 64)); V.cyl('z', -.1, 0, 0, .25, 1.4, 1.6, VXC.black);   // farmer in a cap, wheel
  KIT.line(V, .7, -.35, .7, .35, .25); KIT.stain(V, .8, -.4, .3, .2, .5); V.box(-1.95, -1.5, -.1, .1, .6, .9, VXC.metal); for (const s of [-1, 1]) V.box(1.75, 1.95, s * .28 - .08, s * .28 + .08, 1.2, 1.55, VXC.lamp);
  return V;
}
function vxCivilian([coat, hair], ph = 0) {
  const V = new Vox(-1.3, 1.2, -1.2, 1.2, 3.0), st = Math.sin(ph * TAU) * 1.5, b = clight(hexc(coat), .22);
  vxBody(V, 0, 0, { b, h: hexc(hair), hat: 'hair' }, st, false);
  for (const s of [-1, 1]) { const f = -s * st * .4; V.fill(Math.min(0, f) - .2, Math.max(0, f) + .25, s * .85 - .2, s * .85 + .2, 1.0, 1.9, null, cdark(b, .15)); V.box(f - .1, f + .15, s * .85 - .1, s * .85 + .1, 1.3, 1.95, MAN.hand); }   // arms swinging
  V.box(.32, .55, -.2, .2, 1.9, 2.4, MAN.hand); if ((coat.charCodeAt(1) & 1) === 0) V.box(-.7, .1, .9, 1.2, .5, 1.3, rgba(110, 72, 44));   // a face; some carry a suitcase
  return V;
}
/* one who did not get away */
const civDown = P => vxSet(() => vxFallen({ b: clight(hexc(P[0]), .22), h: hexc(P[1]), len: 0 }, 2), 1, { shadowA: 70 });
// ---- the military train at its true size: an M62 diesel 17.5 m long, boxcars for the riflemen and flatcars for the armour, 14.7 m ----
/* what every wagon rides on: frame, two bogies, buffers and coupling at both ends. l: half its length over the buffers */
function vxRunning(V, l, bog) {
  V.box(-l + .5, l - .5, -.5, .5, .7, 1.05, VXC.black);
  for (const s of [-1, 1]) { for (const w of [-.95, 0, .95]) for (const y of [-1, 1]) V.cyl('y', s * bog + w, 0, .45, .45, y > 0 ? .7 : -.85, y > 0 ? .85 : -.7, VXC.metal); V.box(s * bog - 1.6, s * bog + 1.6, -1.05, 1.05, .4, .8, VXC.black); V.box(s * l - (s > 0 ? .5 : 0), s * l + (s > 0 ? 0 : .5), -.18, .18, .7, 1, VXC.metal); }
}
function vxLoco() {
  const V = new Vox(-8.9, 8.9, -1.6, 1.6, 4.4), G = rgba(62, 82, 58), L = rgba(82, 104, 76), R = rgba(184, 46, 32), Y = rgba(224, 186, 62), lv = (x) => ((x * 5 + 90) % 1 + 1) % 1 < .5 ? VXC.black : VXC.metal;
  vxRunning(V, 8.8, 5.2); V.box(-8.3, 8.3, -1.45, 1.45, 1.05, 1.5, VXC.black);
  V.fill(-8.4, 8.4, -1.45, 1.45, 1.5, 4.2, (x, y, z) => Math.abs(y) <= 1.45 - Math.max(0, z - 3.3) ** 1.6 * .85 && Math.abs(x) <= 8.4 - Math.max(0, z - 2.6) * .45, (x, y, z) => z > 3.4 ? ((x + 20) % 1.9) < .1 ? cdark(L, .2) : L : z > 2.1 && z < 2.4 ? Y : G);
  for (const s of [-1, 1]) {   // a cab at each end: red front, yellow stripe, two windscreens, a lamp above them
    V.fill(s > 0 ? 7.9 : -8.5, s > 0 ? 8.5 : -7.9, -1.4, 1.4, 1.5, 2.6, null, R); V.box(s > 0 ? 8.4 : -8.6, s > 0 ? 8.6 : -8.4, -1.4, 1.4, 1.9, 2.1, Y);
    for (const y of [-1, 1]) V.fill(s > 0 ? 7.5 : -8.4, s > 0 ? 8.4 : -7.5, y > 0 ? .12 : -1.2, y > 0 ? 1.2 : -.12, 2.7, 3.5, (x, Y0, z) => Math.abs(x) > 8.1 - (z - 2.6) * .45, VXC.glass);
    V.cyl('x', 0, 0, 3.75, .2, s > 0 ? 7.7 : -8.1, s > 0 ? 8.1 : -7.7, VXC.lamp); V.box(s * 6.3 - .06, s * 6.3 + .06, -1.4, 1.4, 1.5, 4.25, cdark(G, .25)); for (const y of [-1, 1]) V.cyl('x', 0, y * 1.05, 1.75, .13, s > 0 ? 8.4 : -8.6, s > 0 ? 8.6 : -8.4, VXC.lamp);
  }
  V.box(-5.4, -2.6, -.85, .85, 4.1, 4.3, lv); for (const x of [-4.7, -3.3]) { V.cyl('z', x, 0, 0, .62, 4.1, 4.35, VXC.black); V.fill(x - .5, x + .5, -.5, .5, 4.3, 4.4, (X, y) => Math.abs(X - x) < .08 || Math.abs(y) < .08, VXC.steel); }   // two radiator fans
  V.box(-1.2, -.2, -.25, .25, 4.1, 4.4, VXC.black); V.box(-1.05, -.35, -.12, .12, 4.3, 4.4, VXC.burn || VXC.metal); V.box(.8, 3.6, -.6, .6, 4.1, 4.3, L); V.box(2.1, 2.2, -.6, .6, 4.2, 4.4, cdark(L, .3)); V.box(4.4, 5.6, -.5, .5, 4.1, 4.25, lv);   // exhaust, engine hatches, louvres
  for (const s of [-1, 1]) V.box(-6.1, 6.1, s > 0 ? .95 : -1.05, s > 0 ? 1.05 : -.95, 3.95, 4.1, cdark(L, .2));
  KIT.stain(V, -.7, -3.6, 0, .9, .7); KIT.stain(V, -.7, 2, 0, .8, .6); for (const s of [-1, 1]) { KIT.rail(V, -7.2, -6.5, s * .7, 4.2, VXC.steel); KIT.rail(V, 6.5, 7.2, s * .7, 4.2, VXC.steel); V.cyl('x', 0, s * .35, 4.2, .1, s > 0 ? 6.4 : -7.0, s > 0 ? 7.0 : -6.4, KITC.link); }
  KIT.paint(V, -8.4, 8.4, -1.4, 1.4, (x, y, c, z) => z > 3.2 && vnoise(x * .8, y * 2.4, 78) > .66 ? cmix(c, KITC.soot, .22) : 0);
  return V;
}
function vxBoxcar() {
  const V = new Vox(-7.4, 7.4, -1.6, 1.6, 4), W = rgba(116, 78, 54), D = rgba(88, 60, 44), L = rgba(138, 126, 108);
  vxRunning(V, 7.35, 4.9); V.box(-6.95, 6.95, -1.4, 1.4, 1.05, 3.2, (x) => ((x * 3 + 90) % 1) < .5 ? W : D);
  V.fill(-7, 7, -1.5, 1.5, 3, 3.7, (x, y, z) => z <= 3.7 - y * y * .3, (x, y) => ((x + 21) % .95) < .12 ? D : hash2(Math.floor((x + 21) / .95), y > 0 ? 1 : 0, 9) < .2 ? cdark(L, .1) : L); V.box(-6.9, 6.9, -.28, .28, 3.6, 3.85, (x) => ((x * 3.3 + 60) % 1) < .3 ? D : W);   // sheet roof with ribs, a walkway along it
  for (const x of [-4.4, 4.4]) V.cyl('z', x, .85, 0, .2, 3.3, 3.95, VXC.metal); for (const x of [-2, 2]) V.box(x - .35, x + .35, -1.05, -.6, 3.4, 3.65, cdark(L, .25));   // stove pipes and hatches
  for (const s of [-1, 1]) { V.box(-1.1, 1.1, s > 0 ? 1.4 : -1.55, s > 0 ? 1.55 : -1.4, 1.2, 3, W); V.box(-1.6, 1.6, s > 0 ? 1.4 : -1.6, s > 0 ? 1.6 : -1.4, 3, 3.1, VXC.metal); }   // sliding doors on their rails
  KIT.paint(V, -7, 7, -1.5, 1.5, (x, y, c) => { const n = vnoise(x * .7, y * 2.2, 79); return n > .66 ? cmix(c, rgba(134, 78, 48), .35) : n < .22 ? cmix(c, KITC.soot, .22) : 0; }); for (const x of [-4.4, 4.4]) KIT.stain(V, x, x - 2.2, .85, .3, .7);
  return V;
}
function vxFlatcar() {
  const V = new Vox(-7.4, 7.4, -1.6, 1.6, 1.8); vxRunning(V, 7.35, 4.9);
  V.box(-6.7, 6.7, -1.4, 1.4, 1, 1.3, (x, y) => ((x * 4 + 90) % 1) < .16 ? rgba(58, 46, 34) : hash2(Math.floor(x * 4), y > 0 ? 1 : 0, 5) > .5 ? rgba(104, 82, 56) : rgba(86, 68, 46)); for (const s of [-1, 1]) V.box(-6.7, 6.7, s < 0 ? -1.5 : 1.36, s < 0 ? -1.36 : 1.5, .85, 1.25, (x) => ((x + 20) % 1.9) < .2 ? VXC.metal : rgba(70, 58, 44));   // plank deck, side sills with stake pockets
  return V;
}
// ---- things that hang from aircraft and parachutes ----
/* the skyhook's balloon: 7.6 m of drab nylon with three fins, longer than it is round. k: how full it is, 0 to 1 */
const vxBalloon = k => {
  const V = new Vox(-4.4, 4.4, -2.2, 2.2, 3), f = .45 + .55 * k, r = 1.25 * f, C = rgba(116, 126, 84), D = rgba(88, 98, 62), at = x => { const u = (x - .5) / 3.4, q = Math.abs(u); return q >= 1 ? 0 : r * (u > 0 ? Math.sqrt(1 - q * q) : Math.sqrt(1 - q ** 2.4) * (1 - q * .28)); };
  for (const s of [-1, 1]) V.plate([[-2.8, 0], [-1.6, s * 1 * f], [-2.4, s * 2.1 * f], [-3.9, s * 2.1 * f], [-3.6, 0]], 1.3, 1.5, D); V.fill(-3.9, -1.7, -.12, .12, 1.4, 2.95, (x, y, z) => x < -1.7 - (z - 1.4) * .5, D);
  V.fill(-3, 3.95, -r, r, 0, 3, (x, y, z) => { const R = at(x); return R > 0 && y * y + (z - 1.4) ** 2 <= R * R; }, (x, y) => ((x + 9) % 1.4) < .12 ? D : k < .7 && vnoise(x * 3, y * 3, 5) > .55 ? D : C); V.cyl('x', 0, 0, 1.4, .14, 3.85, 4.2, VXC.metal); return V;
};
/* the F-111's escape capsule: cockpit, two windscreens, the stub of the wing glove behind, two pop-up fins, air bags underneath */
function vxCapsule() {
  const V = new Vox(-2.9, 2.6, -2.2, 2.2, 2.5), G = rgba(92, 104, 66), D = rgba(66, 78, 50), T = rgba(160, 128, 84);
  for (const [x, y] of [[-1.6, -1.2], [-1.6, 1.2], [1.2, 0]]) V.dome(x, y, .75, .75, .65, 0, .8, 2, rgba(206, 168, 72));   // air bags
  V.fill(-1.8, 2.4, -1.45, 1.45, .4, 1.6, (x, y) => Math.abs(y) <= 1.42 - Math.max(0, x - .6) ** 1.7 * .4, (x, y) => vnoise(x * .8 + 5, y * .8, 9) > .5 ? T : G); V.plate([[-1, 1.3], [-2.8, 2.1], [-2.8, -2.1], [-1, -1.3]], .7, 1.3, D);
  V.dome(.3, 0, 1.4, 1.5, 1.15, 1.5, 2.35, 2.3, VXC.glass); V.box(-1.2, 1.7, -.08, .08, 1.5, 2.45, G); V.box(.15, .3, -1.15, 1.15, 1.5, 2.4, G); V.box(.7, 1, -.75, -.35, 1.9, 2.3, VXC.glassL); V.box(-1.8, -1.1, -.9, .9, 1.5, 1.8, D);
  for (const s of [-1, 1]) V.box(-2.6, -1.7, s * 1.5 - .06, s * 1.5 + .06, 1.2, 2.1, VXC.metal); return V;
}
/* boxes and drums under a cargo net */
function vxNetLoad() {
  const V = new Vox(-1.9, 1.9, -1.6, 1.6, 1.9), W = [rgba(134, 112, 70), rgba(112, 92, 56), rgba(92, 100, 62)]; V.box(-1.6, 1.6, -1.25, 1.25, 0, .2, rgba(70, 54, 36));
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const x = -1.55 + i * 1.04, y = -1.2 + j * 1.2, h = 1 + hash2(i, j, 77) * .6; if (i === 2 && j) { for (const q of [0, .5]) V.cyl('z', x + .28 + q, y + .55, 0, .27, .2, 1.1, (X, Y) => Math.hypot(X - x - .28 - q, Y - y - .55) > .18 ? rgba(74, 86, 58) : rgba(96, 108, 74)); continue; } V.box(x, x + .98, y, y + 1.14, .2, h, (X, Y) => X - x < .1 || Y - y < .1 || X - x > .88 || Y - y > 1.04 ? cdark(W[(i + j) % 3], .25) : W[(i + j) % 3]); }
  for (let j = 0; j < V.ny; j++) for (let i = 0; i < V.nx; i++) if ((i + j) % 6 === 0 || (i - j + 60) % 6 === 0) for (let k = V.nz - 2; k > 1; k--) { const o = (k * V.ny + j) * V.nx + i; if (V.c[o]) { V.c[o + V.nx * V.ny] = rgba(58, 54, 40); break; } } return V;
}
// ---- hours of burning: a wreck of any one-piece model, or one a tank has driven over ----
const vxWreck = (make, kind = 'car') => ruinSet(make, { kind });
const vxFlat = make => vxSet(() => { const A = make(), V = new Vox(A.x0, A.x0 + A.nx * VX_RES, A.y0, A.y0 + A.ny * VX_RES, .5); for (let j = 0; j < A.ny; j++) for (let i = 0; i < A.nx; i++) { let c = 0; for (let k = A.nz - 1; k >= 0 && !c; k--) c = A.c[(k * A.ny + j) * A.nx + i]; if (c) for (let k = 0, h = 1 + Math.floor(hash2(i >> 1, j >> 1, 7) * 3); k < h; k++) V.c[(k * V.ny + j) * V.nx + i] = c; } return V; }, 1, { char: true });
// ---- wrecks (23 Dec 2026): more than a sooty copy of the vehicle. Each kind has three looks, picked by where it died ----
/* Holes stay black whatever the burning does to the paint. o.kind: 'track', 'wheel', 'tur' (a turret lying on its own), 'heli', 'plane'
   or 'car'; o.ring: metres along the hull to the empty turret ring, when the turret has gone; o.dx: where the turret still sits */
const HOLE = rgba(13, 11, 10);
function vxRuin(A, v, o) {
  const pad = o.kind === 'heli' ? 2.6 : o.kind === 'tur' ? .4 : 1.2, r = VX_RES, V = new Vox(A.x0 - pad, A.x0 + A.nx * r + pad, A.y0 - pad, A.y0 + A.ny * r + pad, A.nz * r + 1), g = Math.round((A.x0 - V.x0) / r), h = Math.round((A.y0 - V.y0) / r), { nx, ny, nz, c } = V;
  const x0 = A.x0, x1 = A.x0 + A.nx * r, y1 = A.y0 + A.ny * r, s = v === 1 ? -1 : 1, H = (a, b = 0) => hash2(a + v * 13, b, 211), GL = [VXC.glass, VXC.glassL, AIRC.glass, AIRC.glint];
  const from = A.c;   // asked for once: c looks for parts still waiting each time, which took longer than the copying
  for (let k = 0; k < A.nz; k++) for (let j = 0; j < A.ny; j++) for (let i = 0; i < A.nx; i++) { const q = from[(k * A.ny + j) * A.nx + i]; if (q) c[(k * ny + j + h) * nx + i + g] = GL.includes(q) ? HOLE : q; }   // every pane is gone
  const top = (x, y) => { const i = clamp(Math.floor((x - V.x0) / r), 0, nx - 1), j = clamp(Math.floor((y - V.y0) / r), 0, ny - 1); for (let k = nz - 1; k >= 0; k--) if (c[(k * ny + j) * nx + i]) return (k + 1) * r; return 0; };
  /* a pit: cut down by d from the top inside the test, black at the bottom */
  const pit = (cx, cy, w, l, d, test) => { const t = top(cx, cy); if (t < .5) return 0; V.fill(cx - l, cx + l, cy - w, cy + w, Math.max(.2, t - d), t + .7, test, 0); V.fill(cx - l, cx + l, cy - w, cy + w, 0, Math.max(.2, t - d), test, HOLE); return t; };
  const hatch = (x, y, q, lid) => { const t = pit(x, y, q, q, .5, (X, Y) => Math.hypot(X - x, Y - y) <= q); if (t) { V.cyl('z', x, y, 0, q + .1, t - .1, t + .1, VXC.metal); V.cyl('z', x, y, 0, q, t - .1, t + .2, 0); const Y = y + lid * (q + .16); V.fill(x - q, x + q, Y - .09, Y + .09, t, t + q * 1.7, (X, Y0, z) => Math.hypot(X - x, z - t - q * .85) <= q, VXC.steel); } };   // thrown open, its lid standing beside it
  /* blocks inside the test moved sideways by by(x). Row by row, as they lie in memory: going column by column took a Tu-95 wreck a third of a second */
  const shift = (test, by) => {
    const D = new Int32Array(nx), at = [], was = []; for (let i = 0; i < nx; i++) D[i] = Math.round(by(V.x0 + (i + .5) * r) / r);
    for (let k = 0; k < nz; k++) {
      let a = 0, b = nx; while (a < b && !test(V.x0 + (a + .5) * r, (k + .5) * r)) a++; while (b > a && !test(V.x0 + (b - .5) * r, (k + .5) * r)) b--;   // the tests are all one end of the model: one run of blocks
      const L = k * ny * nx; at.length = was.length = 0;
      for (let j = 0; j < ny; j++) for (let i = a, o = L + j * nx + a; i < b; i++, o++) if (c[o]) { const J = j + D[i]; if (J >= 0 && J < ny) { at.push(L + J * nx + i); was.push(c[o]); } c[o] = 0; }
      for (let n = 0; n < at.length; n++) c[at[n]] = was[n];
    } };
  const K = o.kind, W = y1 - .05;
  if (o.ring !== undefined) {   // the turret has gone: an empty ring, the fighting compartment open to the sky
    const x = o.ring, R = Math.min(1, W - .55), t = pit(x, 0, R, R, .9, (X, Y) => Math.hypot(X - x, Y) <= R); V.fill(x - R - .14, x + R + .14, -R - .14, R + .14, t - .2, t + .1, (X, Y) => { const d = Math.hypot(X - x, Y); return d > R && d <= R + .14; }, VXC.metal);
    for (let i = 0; i < 7; i++) { const a = H(i) * TAU, d = H(i, 1) * R * .75, X = x + Math.cos(a) * d, Y = Math.sin(a) * d; V.box(X - .1, X + .1 + H(i, 2) * .25, Y - .1, Y + .1, t - .9, t - .5 + H(i, 3) * .3, i & 1 ? VXC.metal : VXC.steel); }
  } else if (o.dx !== undefined) hatch(o.dx - .1, s * .42, .26, s);
  if (K === 'track' || K === 'wheel') {
    if (v !== 1) { const x = x0 * .66; pit(x, 0, Math.max(.4, W - .75), .85, .45, (X, Y) => vnoise(X * 1.7 + v * 5, Y * 1.7 + 9, 33) > .42); }   // engine deck blown out
    hatch(x1 * (K === 'wheel' ? .3 : .56), v === 2 ? 0 : -s * .35, .24, -s);   // the driver's
  }
  if (K === 'track') {   // a length of track gone, the road wheels bare; it lies where it ran off
    const a = [x0 * .5, x1 * .1, x0 * .1][v], b = a + 1.9, lo = W - .42; V.fill(a, b, s > 0 ? lo : -W - .1, s > 0 ? W + .1 : -lo, 0, 9, null, 0); for (let x = a + .4; x < b; x += .75) V.cyl('y', x, 0, .34, .33, s > 0 ? lo : -lo - .2, s > 0 ? lo + .2 : -lo, VXC.metal);
    const X = v === 2 ? x1 - .5 : x0 - 1.1, Y0 = s * (W + .35); V.fill(X, X + 3.4, Y0 - .7, Y0 + .7, 0, .2, (x, y) => Math.abs(y - Y0 - Math.sin((x - X) * 1.3) * .25) < .24, (x) => ((x * 6 + 90) % 1) < .5 ? VXC.steel : VXC.metal);
  }
  if (K === 'wheel' || K === 'car') { const x = (v === 1 ? x0 : x1) * .6, lo = W - .3; V.fill(x - .55, x + .55, s > 0 ? lo : -W - .1, s > 0 ? W + .1 : -lo, 0, K === 'car' ? .5 : 1.1, null, 0); V.fill(x - .5, x + 1.1, s * (W + .55) - .45, s * (W + .55) + .45, 0, .25, (X, Y) => { const d = Math.hypot(X - x - .3, Y - s * (W + .55)); return d < .42 && d > .2; }, VXC.metal); }   // a wheel off, lying beside it
  if (K === 'car') { hatch(0, 0, .3, s); if (v) V.fill(x1 - .9, x1, -W, W, .6, 9, (x, y) => vnoise(x * 2, y * 2 + v * 7, 35) > .45, 0); }
  if (K === 'track' || K === 'tur') { const root = K === 'tur' ? 1.5 : x1 - .9; if (v !== 0) shift((x, z) => x > root + .1 && z > (K === 'tur' ? 0 : 1.2), x => s * Math.max(0, x - root) ** 1.6 * .09); if (v === 2) V.fill(x1 - (K === 'tur' ? 1.4 : .6), x1 + .2, -9, 9, K === 'tur' ? 0 : 1.2, 9, null, 0); }   // the barrel bent, or split and shortened
  if (K === 'tur') { hatch(-.35, .48, .25, 1); if (v) hatch(-.3, -.5, .25, -1); }
  if (K === 'heli' || K === 'plane') {   // the tail broken and slewed round, the rotor's stumps lying across it, holes burnt through the skin
    const xb = x0 * (K === 'heli' ? .5 : .42); if (v !== 2) { shift((x) => x < xb, x => s * (xb - x) * .32); V.fill(xb - .22, xb + .12, -9, 9, 0, 9, (x, y) => vnoise(x * 3, y * 3, 41 + v) > .3, 0); }
for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {   // burnt through: only where there was skin to burn
      const x = V.x0 + (i + .5) * r, y = V.y0 + (j + .5) * r; if (x < x0 * .45 || x > x1 * .8 || Math.abs(y) > 1.6 || vnoise(x * 1.5 + 7 * v, y * 1.5 + 3, 43) < .64) continue; const t = top(x, y), n = Math.round(t / r); if (t < .9) continue; for (let k = Math.floor(n * .55); k < n; k++) c[(k * ny + j) * nx + i] = 0; c[(Math.floor(n * .55) * ny + j) * nx + i] = HOLE; }
    if (K === 'heli') for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + .5 + H(i), l = 1.6 + H(i, 5) * 2.6, ca = Math.cos(a), sa = Math.sin(a), t = Math.min(top(.6, 0) + .1, V.nz * r - .2); V.fill(-9, 9, -9, 9, t - .15, t, (x, y) => { const X = x - .6, u = X * ca + y * sa, w = -X * sa + y * ca; return u > .2 && u < l && Math.abs(w - u * u * .03 * s) < .2; }, VXC.steel); }
    else V.fill(-2.5, 3.2, s > 0 ? W * .55 : -W - .1, s > 0 ? W + .1 : -W * .55, 0, 9, (x, y) => Math.abs(y) > W * .55 + vnoise(x * 2, 3, 44) * .8, 0);   // one pair of wings torn short
  }
  return V;
}
const RUIN_N = 3;
function ruinSet(make, o, opt) { const empty = () => { KIT.bare = true; try { return make(); } finally { KIT.bare = false; } }, s = vxSet(p => vxRuin(empty(), Math.round(p * RUIN_N), o), RUIN_N, { ...opt, char: true }); s.ruin = true; return s; }
/* which look a wreck has: settled once, when it is first drawn */
const RUIN_LOOK = new WeakMap();
function wreckLook(w) { let v = RUIN_LOOK.get(w); if (v === undefined) RUIN_LOOK.set(w, v = Math.floor(hash2(Math.floor(w.x), Math.floor(w.y), 17) * RUIN_N)); return v; }
