// ============================================================================
// THE HEAVY UPGRADES, HOW THEY LOOK (28 Dec 2026, after James asked whether their graphics were "to the same standard as the
// rest"). Block models (tools in 02v_voxel.js), what each launcher has left, the reloads, the big missiles in flight, and who
// wears what. Drawing only: nothing here changes a battle, and nothing here may call Math.random or fxRand.
// The reloads are timed by the unit's own reload (heavyPhase), so they always finish as it is ready to fire again.
// ============================================================================
const HV_GB = rgba(92, 108, 60), HV_GBK = rgba(44, 46, 38), HV_GBL = rgba(122, 136, 84), hvGB = (seed = 17) => vxCamo([HV_GB, HV_GBK], .36, seed, [.64, .36]);   // British green and black
const hvUS = seed => vxCamo([VXC.natoG, VXC.natoB, VXC.natoK], .28, seed, [.5, .32, .18]), HV_SCOPE = rgba(48, 66, 70), HV_LT = rgba(130, 138, 96);
const hvGrille = (x) => (Math.floor(x * 10 + .01) & 1) ? VXC.black : VXC.metal;
/* tracks under a hull from x0 to x1, w metres out from the middle, tw wide and h high */
function hvTracks(V, x0, x1, w, tw, h, ph = 0) { const m = (x0 + x1) / 2, r = (x1 - x0) / 2; for (const s of [-1, 1]) V.fill(x0, x1, s < 0 ? -w : w - tw, s < 0 ? -w + tw : w, 0, h, (x, y, z) => z <= h - Math.max(0, Math.abs(x - m) - r + .5) * 1.1, x => ((x / .16 + ph) % 1 + 1) % 1 < .5 ? VXC.trk : VXC.trkL); }
/* a round hatch with its rim, and a row of vision blocks in front of it */
function hvHatch(V, x, y, z, r, rim, lid, scopes = true) { V.cyl('z', x, y, 0, r, z - .1, z + .12, rim); V.cyl('z', x, y, 0, r - .1, z, z + .2, lid); if (scopes) for (const s of [-1, 0, 1]) V.box(x + r - (s ? .1 : 0), x + r + .15, y + s * r * .62 - .1, y + s * r * .62 + .1, z - .1, z + .22, HV_SCOPE); }
// ------------------------------ Milan ------------------------------
/* West Germans, 1986: plain grey-green moleskin and an olive steel helmet, with none of the American camouflage */
MEN.de = { b: rgba(104, 112, 90), h: rgba(70, 82, 52), rim: .58, pack: [.42, .28, rgba(86, 92, 68)], web: rgba(60, 64, 46), len: 1.9 };
const MILAN_TUBE = rgba(104, 112, 66), MILAN_CAP = rgba(66, 72, 48);
/* f: 0 on target, 1 the shot, 2 the empty tube thrown clear, 3 the next one going on */
function vxMilanTur(f = 0, men = MEN.de, two = true) {   // a Milan post: the short fat tube on its low tripod, the gunner behind it and his loader beside him with the next round
  const V = new Vox(-3.0, 2.6, -2.2, 1.9, 3.2);
  vxBody(V, [-1.3, -1.45, -1.3, -1.1][f], -.2, { ...men, pack: null }, 1);
  if (two) vxBody(V, f === 3 ? -1.0 : -1.8, f === 3 ? -1.1 : -1.45, { ...men, pack: null, web: null }, -1, f === 3);
  for (const a of [.55, 2.6, 4.2]) V.fill(-.6, 1.3, -1, 1, 0, 1.2, (x, y, z) => { const r = (1.2 - z) * .75; return Math.hypot(x - .3 - Math.cos(a) * r, y - .3 - Math.sin(a) * r) < .13; }, VXC.metal);
  V.box(0, .6, .1, .5, 1.1, 1.5, VXC.black); V.box(-.1, .4, -.25, .1, 1.3, 1.9, MILAN_CAP); V.box(.3, .5, -.2, .05, 1.5, 1.8, VXC.glass); V.box(-.1, .35, -.3, .1, 1.9, 2.2, VXC.metal);   // the firing post, its sight and the thermal sight on top
  const tube = (dx, y, z) => { V.cyl('x', 0, y, z, .24, -1.1 + dx, 1.5 + dx, MILAN_TUBE); V.cyl('x', 0, y, z, .3, -1.2 + dx, -.8 + dx, MILAN_CAP); V.cyl('x', 0, y, z, .3, 1.3 + dx, 1.6 + dx, MILAN_CAP); };
  if (f === 2) tube(-1.2, 1.4, .3); else tube(f === 3 ? -.6 : 0, .4, 1.75); if (f !== 3 && two) tube(-1.2, -1.45, 1.9); if (vxClose() && f !== 2) tubeMarks(V, -.8, 1.2, .4, .26); if (vxClose() && f !== 3 && two) tubeMarks(V, -2, 0, -1.45, .26); return V;
}
function vxMilanStack() {   // spare rounds in their tubes, laid on battens
  const V = new Vox(-1.3, 1.3, -.9, .9, 1.2); for (const x of [-.6, .6]) V.box(x - .1, x + .1, -.8, .8, 0, .2, VXC.wood);
  for (const [y, z, d] of [[-.5, .4, 0], [.05, .4, .1], [.6, .4, -.1], [-.22, .8, .05]]) { V.cyl('x', 0, y, z, .22, d - 1.0, d + 1.0, z > .5 ? rgba(128, 136, 84) : MILAN_TUBE); for (const x of [-1.1, .9]) V.cyl('x', 0, y, z, .27, d + x, d + x + .2, MAN.gun); } return V;
}
// ------------------------------ HAWK ------------------------------
const HAWK_W = rgba(214, 214, 198), HAWK_N = rgba(190, 180, 146), HAWK_F = rgba(182, 186, 168), HAWK_R = rgba(150, 62, 42), HAWK_AT = [[-1.0, 1.75], [1.0, 1.75], [0, 2.2]];
/* one MIM-23: 5 m long, 37 cm thick, long delta wings to the tail */
function hvHawk(V, x, y, z) {
  V.cyl('x', 0, y, z, .2, x - 2.3, x + 2.0, HAWK_W); V.fill(x + 2.0, x + 2.8, y - .2, y + .2, z - .2, z + .2, (a, b, d) => Math.hypot(b - y, d - z) < .2 * (x + 2.9 - a) / .9, HAWK_N); V.cyl('x', 0, y, z, .21, x + .9, x + 1.1, HAWK_R); V.cyl('x', 0, y, z, .21, x - 2.3, x - 2.1, VXC.metal);
  V.fill(x - 2.3, x - .7, y - .55, y + .55, z - .08, z + .08, (a, b) => Math.abs(b - y) < .55 * Math.min(1, (x - .65 - a) / .9), (a, b) => a < x - 2.0 ? VXC.olive : HAWK_F); V.fill(x - 2.3, x - 1.2, y - .08, y + .08, z - .1, z + .45, (a, b, d) => d - z < .45 * Math.min(1, (x - 1.1 - a) / .8), HAWK_F);
}
function vxHawkBase() {   // the M192 launcher: a wheeled trailer standing on three long outriggers, its generator at the back
  const V = new Vox(-3.8, 3.4, -2.9, 2.9, 1.8), g = hvUS(44);
  V.box(-2.1, 1.9, -.9, .9, .35, .85, g); V.box(-2.0, 1.8, -.7, .7, .8, .92, (x, y) => (Math.floor(x * 5 + 40) + Math.floor(y * 5 + 40)) & 1 ? VXC.olive : HV_LT);   // chequered walkway
  for (const s of [-1, 1]) { V.cyl('y', -.9, 0, .5, .5, s < 0 ? -1.6 : 1.1, s < 0 ? -1.1 : 1.6, VXC.rub); V.cyl('y', -.9, 0, .5, .22, s < 0 ? -1.65 : 1.55, s < 0 ? -1.55 : 1.65, VXC.natoG); V.box(-1.5, -.3, s < 0 ? -1.65 : 1.0, s < 0 ? -1.0 : 1.65, 1.0, 1.12, g); }
  const leg = (x0, y0, x1, y1) => { V.fill(Math.min(x0, x1) - .2, Math.max(x0, x1) + .2, Math.min(y0, y1) - .2, Math.max(y0, y1) + .2, .4, .75, (x, y) => { const dx = x1 - x0, dy = y1 - y0, t = clamp(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(x - x0 - dx * t, y - y0 - dy * t) < .16; }, HV_LT); V.cyl('z', x1, y1, 0, .34, 0, .25, VXC.steel); V.cyl('z', x1, y1, 0, .14, .2, .95, VXC.metal); };
  leg(1.6, 0, 3.0, 0); leg(-1.4, -.7, -2.7, -2.4); leg(-1.4, .7, -2.7, 2.4);
  V.box(-3.2, -2.1, -.75, .75, .4, 1.15, g); V.box(-3.0, -2.3, -.55, .55, 1.1, 1.22, hvGrille); V.cyl('z', -2.2, -.55, 0, .1, 1.1, 1.5, VXC.black);   // the generator
  V.cyl('z', 0, 0, 0, 1.0, .85, 1.1, VXC.natoK); V.cyl('z', 0, 0, 0, .8, 1.0, 1.2, VXC.olive); return V;
}
/* gone: how many of the three missiles have been fired */
function vxHawkTur(gone = 0) {
  const V = new Vox(-3.0, 3.4, -1.7, 1.7, 2.9), g = hvUS(45);
  V.box(-1.5, 1.2, -1.2, 1.2, 1.15, 1.35, (x, y) => Math.abs(y) > .95 || Math.abs(x + .15) > 1.1 ? HV_LT : VXC.natoK); V.box(-.7, .5, -.4, .4, 1.3, 1.75, g); for (const s of [-1, 1]) V.box(-1.3, -.6, s < 0 ? -.75 : .45, s < 0 ? -.45 : .75, 1.3, 1.55, VXC.olive);
  HAWK_AT.forEach(([y, z], i) => { V.box(-1.7, 1.4, y - .15, y + .15, z - .4, z - .2, HV_LT); for (const x of [-1.4, 1.1]) V.box(x, x + .2, y - .25, y + .25, z - .4, z - .15, VXC.metal); if (i >= gone) hvHawk(V, 0, y, z); });
  return V;
}
/* the M501 loader: a little tracked carrier with the next three missiles on arms out in front. n: how many it still has */
function vxHawkLoader(n = 3) {
  const V = new Vox(-2.6, 4.6, -1.7, 1.7, 2.7), g = hvUS(46); hvTracks(V, -2.2, 1.2, 1.15, .4, .75);
  V.box(-2.2, 1.0, -.8, .8, .4, 1.15, g); V.box(-2.1, -1.0, -.9, .9, 1.1, 1.5, g); V.box(-1.9, -1.2, -.6, .6, 1.45, 1.58, hvGrille); V.box(-.7, -.2, -.75, -.2, 1.1, 1.4, VXC.black); V.dome(-.45, .35, .32, .32, .4, 1.1, 1.55, 2, VXC.olive); V.dome(-.42, .35, .22, .22, .22, 1.5, 1.95, 2, rgba(72, 78, 58));   // the driver sits in the open
  for (const s of [-1, 1]) { V.box(.6, 2.9, s * .55 - .1, s * .55 + .1, .9, 1.2, HV_LT); V.box(1.0, 1.3, s < 0 ? -1.2 : .5, s < 0 ? -.5 : 1.2, 1.15, 1.45, VXC.metal); } V.box(2.5, 2.8, -1.25, 1.25, 1.15, 1.45, VXC.metal);
  HAWK_AT.forEach(([y, z], i) => { if (i >= 3 - n) hvHawk(V, 1.7, y, z - .1); }); return V;
}
/* the battery's illuminating radar: two round dishes side by side on a mast, on a trailer of its own */
function vxHawkRadarBase() { const V = new Vox(-1.9, 1.7, -1.5, 1.5, 1.4), g = hvUS(47); V.box(-1.4, 1.3, -.8, .8, .4, .95, g); for (const s of [-1, 1]) V.cyl('y', 0, 0, .4, .4, s < 0 ? -1.2 : .85, s < 0 ? -.85 : 1.2, VXC.rub); V.box(-1.3, -.6, -.6, .6, .9, 1.25, VXC.olive); V.box(1.2, 1.7, -.1, .1, .4, .6, VXC.metal); for (const [x, y] of [[-1.5, -1.2], [-1.5, 1.2], [1.2, 1.3], [1.2, -1.3]]) V.cyl('z', x, y, 0, .2, 0, .5, VXC.steel); return V; }
function vxHawkRadar() {
  const V = new Vox(-1.2, 1.4, -1.7, 1.7, 2.9), D = rgba(176, 182, 158), E = rgba(120, 128, 98); V.box(-.7, .2, -.45, .45, 1.2, 2.2, VXC.olive);
  for (const s of [-1, 1]) { const y0 = s * .8; V.fill(-.4, .9, y0 - .8, y0 + .8, 1.1, 2.8, (x, y, z) => { const r = Math.hypot(y - y0, z - 1.95); return r < .78 && x > -.2 + r * r * .7 && x < .25 + r * r * .7; }, (x, y) => Math.abs(y - y0) > .6 ? E : D); V.cyl('x', 0, y0, 1.95, .12, .1, 1.0, VXC.black); } return V;
}
// ------------------------------ Striker ------------------------------
function vxStrikerHull(ph = 0) {   // FV102: the Scorpion's hull, 4.8 x 2.2 m, with a taller back
  const V = new Vox(-2.7, 2.7, -1.35, 1.35, 2.2).slim(.94, .86), c = hvGB(23); hvTracks(V, -2.4, 2.4, 1.15, .45, .75, ph);
  V.box(-2.35, 1.1, -1.05, 1.05, .6, 1.5, c); V.box(-2.35, 1.1, -1.28, 1.28, .85, 1.5, c); V.slope(1.1, 2.5, -1.25, 1.25, .8, 1.1, 1.5, 2.5, .85, c); V.slope(1.1, 2.5, -1.05, 1.05, .35, 1.1, 1.5, 2.5, .7, c);
  V.fill(1.55, 2.3, -.95, .95, .7, 1.5, (x, y, z) => { const t = 1.5 - (x - 1.1) * .571; return z <= t + .1 && z > t - .12; }, (x, y) => x < 1.65 || x > 2.2 || Math.abs(y) > .85 ? HV_GBK : HV_GBL);   // the trim board folded on the nose
  hvHatch(V, 1.0, -.6, 1.5, .34, HV_GBK, HV_GBL); V.box(.45, 1.35, .1, .9, 1.4, 1.56, hvGrille); V.box(.3, 1.2, 1.0, 1.2, 1.4, 1.56, VXC.black); V.box(.4, 1.1, 1.02, 1.18, 1.5, 1.62, VXC.steel);   // the driver, the engine's louvres and its silencer
  hvHatch(V, -.15, -.4, 1.62, .5, HV_GBK, HV_GB); V.cyl('z', -.15, -.4, 0, .26, 1.7, 1.85, HV_GBL); V.cyl('z', -.2, .55, 0, .34, 1.5, 1.75, HV_GBK); V.box(-.4, .02, .35, .75, 1.7, 2.0, HV_GB); V.box(.02, .12, .4, .7, 1.75, 1.95, VXC.glass);   // the commander, and the guidance sight
  for (const s of [-1, 1]) { V.box(1.95, 2.15, s < 0 ? -.95 : .72, s < 0 ? -.72 : .95, .95, 1.28, VXC.lamp); for (let i = 0; i < 3; i++) V.cyl('x', 0, s * (.62 + i * .16), 1.2, .08, 2.2 - i * .08, 2.45 - i * .08, VXC.black); KIT.line(V, -2.3, s * 1.2, 1.0, s * 1.2, .25); }   // lamps, smoke dischargers, bins along the back
  V.cyl('y', -2.45, 0, 1.25, .17, -.85, .85, rgba(116, 112, 76)); for (const y of [-.5, .5]) V.box(-2.62, -2.3, y - .05, y + .05, 1.1, 1.45, HV_GBK); return V;   // a rolled camouflage net
}
const SWING_LID = [rgba(118, 132, 78), rgba(104, 118, 68)];
/* the bin of five Swingfires across the back; gone: how many tubes are empty, their lids hinged up and the dark showing */
function vxStrikerTur(gone = 0) {
  const V = new Vox(-1.4, 1.5, -1.25, 1.25, 2.7).slim(.94, .86), c = hvGB(24); V.box(-.9, .5, -.8, .8, 1.5, 2.0, c); V.box(-1.0, -.85, -.85, .85, 1.5, 2.2, HV_GBK);   // 1.35 by 1.5 m at the very back: a Swingfire is only 1.07 m long
  for (let i = 0; i < 5; i++) { const y = -.66 + i * .33, open = [2, 1, 3, 0, 4].indexOf(i) < gone;
    if (open) { V.box(-.85, .5, y - .13, y + .13, 1.7, 2.0, VXC.black); V.box(-.8, .4, y - .1, y + .1, 1.6, 1.72, VXC.metal); }
    else { V.box(-.85, .5, y - .13, y + .13, 1.95, 2.2, SWING_LID[i & 1]); V.box(.42, .6, y - .13, y + .13, 1.65, 2.2, rgba(150, 142, 96)); V.box(.55, .65, y - .07, y + .07, 1.85, 2.0, HAWK_R); }
    if (i) V.box(-.85, .6, y - .22, y - .11, 1.7, 2.24, VXC.black);   // the gap between one tube and the next
   
    for (const x of [-.5, .15]) V.box(x, x + .1, y - .16, y + .16, 1.95, open ? 2.05 : 2.26, HV_GBK); }
  for (const s of [-1, 1]) V.box(-.95, .55, s < 0 ? -.96 : .84, s < 0 ? -.84 : .96, 1.55, 2.25, c); return V;
}
/* the FV432's roof, from the plan: the engine's louvres on the left with the silencer running back from them, the driver on the right, the
   commander behind him, and the great round hatch aft. X: the middle of the hull; k squeezes the rear for the short-bodied Viper tug */
function fv432Roof(V, X, z, back = 2.4) {
  V.box(X + .15, X + 1.05, -1.1, -.15, z, z + .12, hvGrille); V.box(X + 1.15, X + 1.75, -1.1, 0, z - .15, z + .08, hvGrille);
  V.cyl('x', 0, -1.12, z + .14, .1, X - 1.5, X - .1, VXC.steel); V.cyl('x', 0, -1.12, z + .14, .13, X - 1.2, X - .4, VXC.black);   // the silencer
  hvHatch(V, X + 1.35, .65, z, .32, HV_GBK, HV_GBL, false); V.box(X + 1.65, X + 1.75, .45, .85, z, z + .15, VXC.glass);
  V.cyl('z', X + .55, .55, 0, .48, z - .05, z + .25, HV_GBK); V.cyl('z', X + .55, .55, 0, .36, z + .2, z + .38, HV_GBL); V.box(X + .95, X + 1.05, .4, .7, z + .1, z + .3, VXC.glass);
  const r = back > 2 ? .85 : .62, h = X - (back > 2 ? 1.05 : .95); V.cyl('z', h, 0, 0, r, z - .05, z + .1, HV_GBK); V.cyl('z', h, 0, 0, r - .1, z + .05, z + .16, HV_GB); V.box(h - r + .1, h + r - .1, -.06, .06, z + .1, z + .2, HV_GBK);
}
// ------------------------------ Giant Viper ------------------------------
/* FV432 pulling the trailer; fill: 0 fired and empty, up to 3 full of folded hose with the rockets on the rail */
function vxViper(ph = 0, fill = 3) {
  const V = new Vox(-5.4, 3.2, -1.5, 1.5, 2.6), c = hvGB(31), X = .9; hvTracks(V, -2.2 + X - .1, 2.9, 1.4, .42, .85, ph);
  V.box(-1.5, 1.8, -1.3, 1.3, .7, 1.85, c); V.slope(1.8, 2.7, -1.2, 1.2, .4, 1.8, 1.85, 2.7, 1.0, c); fv432Roof(V, .25, 1.85, 1.65);
  
  for (const s of [-1, 1]) { V.box(2.15, 2.35, s < 0 ? -1.15 : .9, s < 0 ? -.9 : 1.15, 1.2, 1.55, VXC.lamp); V.box(-1.4, -.3, s < 0 ? -1.48 : 1.28, s < 0 ? -1.28 : 1.48, 1.0, 1.55, HV_GBL); } 
  V.box(-2.4, -1.5, -.08, .08, .5, .65, VXC.metal); for (const s of [-1, 1]) { V.cyl('y', -3.6, 0, .45, .45, s < 0 ? -1.35 : 1.0, s < 0 ? -1.0 : 1.35, VXC.rub); V.box(-4.1, -3.1, s < 0 ? -1.38 : .95, s < 0 ? -.95 : 1.38, .9, 1.02, HV_GBK); } V.box(-4.9, -2.4, -.95, .95, .5, .8, HV_GBK);
  for (const s of [-1, 1]) V.box(-4.95, -2.35, s < 0 ? -1.0 : .85, s < 0 ? -.85 : 1.0, .8, 1.35, c); V.box(-5.0, -4.8, -1.0, 1.0, .8, 1.35, c); V.box(-2.5, -2.3, -1.0, 1.0, .8, 1.35, c); V.box(-4.8, -2.5, -.85, .85, .8, .88, VXC.black);
  if (fill) V.fill(-4.8, -2.5, -.85, .85, .8, .85 + fill * .15, (x, y) => fill > 2 || x < -4.8 + fill * .85, (x, y) => ((Math.floor(y * 5 + 40) + (Math.floor((x + 5) * 1.2) & 1)) & 1) ? HOSE[1] : HOSE[0]);   // the hose, folded to and fro
  V.box(-4.4, -2.0, -.08, .08, 1.5, 1.6, VXC.steel); for (const x of [-4.4, -2.3]) V.box(x, x + .15, -.3, .3, 1.1, 1.55, VXC.metal); if (fill > 2) hvRockets(V, -2.6, 0, 1.75); return V;
}
const HOSE = [rgba(168, 156, 116), rgba(208, 198, 160)];
/* the tow: a bundle of eight rocket motors round a boom */
function hvRockets(V, x, y, z) { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; V.cyl('x', 0, y + Math.cos(a) * .24, z + Math.sin(a) * .24, .13, x - 1.0, x + .7, i & 1 ? VXC.steel : rgba(134, 138, 124)); } V.cyl('x', 0, y, z, .4, x - .1, x + .05, HAWK_R); V.fill(x + .7, x + 1.1, y - .36, y + .36, z - .36, z + .36, (a, b, d) => Math.hypot(b - y, d - z) < .36 * (x + 1.15 - a) / .45, HAWK_R); }
function vxViperShot() { const V = new Vox(-1.4, 1.4, -.8, .8, 1.2); hvRockets(V, 0, 0, .6); V.box(-1.1, -.9, -.6, .6, .5, .7, VXC.metal); return V; }
// ------------------------------ Lance ------------------------------
const LANCE_G = rgba(150, 154, 116), LANCE_W = rgba(214, 214, 198);
/* the missile: 6.1 m long, 56 cm thick, a white warhead and four fins */
function hvLance(V, z) {
  V.cyl('x', 0, 0, z, .3, -2.8, 1.6, (x, y) => Math.abs(x + .5) < .1 || Math.abs(x - 1.5) < .1 ? VXC.black : LANCE_G); V.fill(1.6, 3.4, -.3, .3, z - .3, z + .3, (x, a, b) => Math.hypot(a, b - z) < .3 * (3.45 - x) / 1.75, LANCE_W);
  V.fill(-2.8, -1.8, -.95, .95, z - .07, z + .07, (x, y) => Math.abs(y) < .95 * Math.min(1, (-1.7 - x) / .7), VXC.olive); V.fill(-2.8, -1.8, -.08, .08, z - .05, z + .7, (x, y, h) => h - z < .7 * Math.min(1, (-1.7 - x) / .7), VXC.olive); V.cyl('x', 0, 0, z, .22, -2.9, -2.7, VXC.black);
}
function vxLanceShot() { const V = new Vox(-3.1, 3.6, -1.1, 1.1, 1.6); hvLance(V, .8); return V; }
/* the M113 cousin both carriers are built on, 6.6 m long: a cab across the front, open behind */
function hvLanceHull(V, c, ph) {
  hvTracks(V, -3.2, 3.0, 1.35, .42, .85, ph); V.box(-3.1, 1.6, -1.0, 1.0, .5, 1.0, (x) => Math.floor(x * 2.5 + 20) & 1 ? VXC.natoK : rgba(56, 58, 46));
  for (const s of [-1, 1]) { V.box(-3.1, 1.7, s < 0 ? -1.4 : 1.0, s < 0 ? -1.0 : 1.4, .85, 1.35, c); for (const [a, b] of [[-2.8, -1.7], [-1.5, -.4], [.1, 1.2]]) V.box(a, b, s < 0 ? -1.38 : 1.08, s < 0 ? -1.08 : 1.38, 1.3, 1.52, (x, y) => Math.abs(x - (a + b) / 2) > (b - a) / 2 - .1 ? VXC.natoK : HV_LT); }   // the stowage boxes down each side
  V.box(1.55, 2.6, -1.35, 1.35, .6, 1.8, c); V.slope(2.6, 3.2, -1.3, 1.3, .5, 2.6, 1.7, 3.2, .9, c); V.box(1.5, 1.62, -1.3, 1.3, 1.0, 1.95, VXC.natoK);
  hvHatch(V, 2.1, -.8, 1.8, .33, VXC.natoK, HV_LT); hvHatch(V, 2.05, 0, 1.8, .3, VXC.natoK, HV_LT, false); V.box(1.75, 2.5, .5, 1.2, 1.75, 1.92, hvGrille); for (const y of [-.75, 0, .75]) V.box(2.62, 2.75, y - .28, y + .28, 1.45, 1.75, VXC.glass);
  for (const s of [-1, 1]) V.box(2.85, 3.0, s < 0 ? -1.2 : .95, s < 0 ? -.95 : 1.2, 1.1, 1.4, VXC.lamp); V.box(-3.35, -3.05, -1.2, 1.2, .5, 1.1, VXC.metal);
}
function vxLanceHull(ph = 0) { const V = new Vox(-3.6, 3.4, -1.5, 1.5, 2.2); hvLanceHull(V, hvUS(83), ph); for (const s of [-1, 1]) V.box(-3.5, -3.1, s < 0 ? -1.1 : .7, s < 0 ? -.7 : 1.1, .1, .8, VXC.steel); return V; }   // the M752, its spades down
function vxLanceTur(gone = 0) {   // the launching rail, with or without its missile
  const V = new Vox(-3.2, 3.6, -1.1, 1.1, 2.6); for (const s of [-1, 1]) V.box(-2.7, 1.5, s * .42 - .1, s * .42 + .1, 1.1, 1.45, HV_LT); for (let x = -2.6; x < 1.5; x += .6) V.box(x, x + .15, -.4, .4, 1.1, 1.3, VXC.metal); V.box(-2.8, -2.5, -.6, .6, 1.1, 1.5, VXC.natoK); V.box(-.4, .1, -.65, .65, 1.0, 1.35, VXC.olive);
  if (!gone) hvLance(V, 1.75); return V;
}
/* the M688 that brings the next missile, with its crane; empty once that has been lifted off */
function vxLanceLoader(empty = 0) { const V = new Vox(-3.6, 3.4, -1.5, 1.5, 2.6); hvLanceHull(V, hvUS(91), 0); V.box(1.05, 1.5, -.35, .35, 1.0, 2.0, HV_LT); V.cyl('z', 1.25, 0, 0, .3, 1.9, 2.2, VXC.natoK); for (const x of [-2.2, .2]) V.box(x, x + .25, -.7, .7, 1.0, 1.35, VXC.wood); if (!empty) { const M = new Vox(-3.6, 3.4, -1.5, 1.5, 2.6); hvLance(M, 1.65); for (let i = 0; i < M.c.length; i++) { const x = i % M.nx; if (M.c[i] && x >= 6 && !V.c[i - 6]) V.c[i - 6] = M.c[i]; } } return V; }
// ------------------------------ the sets ------------------------------
const STRIKER_TOX = -1.3, LANCE_TOX = -.2, HV_TIPS = 4;
/* a launcher at every stage: g of its missiles gone, and HV_TIPS steps from lo to hi radians nose-up. Frame g * HV_TIPS + step */
function fillSet(make, n, lo, hi) {
  const Ks = {}, s = vxSet(p => { const u = vxK(), K = Ks[u] || (Ks[u] = []); const f = Math.round(p * n * HV_TIPS), g = Math.floor(f / HV_TIPS), a = lo + (hi - lo) * (f % HV_TIPS) / (HV_TIPS - 1); if (a < .02) return make(g); if (!K[g]) { K[g] = vxSkin(make(g)); K[g].cz = 14 * u; } return vxTip(K[g], a); }, n * HV_TIPS); return s;
}
function heavyInstall() {
  const V = SPR.veh, wr = (make, kind = 'track') => ruinSet(make, { kind });
  V.milanDe = { tur: stepSet(vxMilanTur, 4), barrel: 10 }; V.milanStack = vxSet(vxMilanStack);
  V.milanGB = { tur: stepSet(f => vxMilanTur(f, MEN.gb), 4), barrel: 10 }; V.milanGB1 = { tur: stepSet(f => vxMilanTur(f, MEN.gb, false), 4), barrel: 10 };   // the Lynx's team, and one man on his own
  V.hawk = { hull: vxSet(vxHawkBase), tur: fillSet(vxHawkTur, 4, .12, .5), tox: 0, barrel: 14, wreck: wr(() => vxJoin(vxHawkBase(), vxHawkTur(1), 0), 'wheel') };
  V.hawkLoader = stepSet(vxHawkLoader, 4); V.hawkRadar = { hull: vxSet(vxHawkRadarBase), tur: vxSet(vxHawkRadar), tox: 0 }; V.hawkShot = vxSet(() => { const M = new Vox(-2.6, 3.0, -.8, .8, 1.2); hvHawk(M, 0, 0, .5); return M; }, 1, { n: 64 });
  V.striker = { hull: vxSet(vxStrikerHull, 3), tur: fillSet(vxStrikerTur, 6, 0, .6), tox: STRIKER_TOX * VX_PPM, barrel: 10, wreck: wr(() => vxJoin(vxStrikerHull(), vxStrikerTur(), STRIKER_TOX)) };
  V.viperFill = [0, 1, 2, 3].map(f => vxSet(p => vxViper(p, f), 3)); V.viperShot = vxSet(vxViperShot, 1, { n: 64 });
  V.viper = { hull: V.viperFill[3], tur: null, tox: 0, barrel: 8, wreck: wr(() => vxViper(0, 0)) };
  V.lance = { hull: vxSet(vxLanceHull, 3), tur: fillSet(vxLanceTur, 2, 0, .85), tox: LANCE_TOX * VX_PPM, barrel: 12, wreck: wr(() => vxJoin(vxLanceHull(), vxLanceTur(), LANCE_TOX)) };
  V.lanceLoader = stepSet(vxLanceLoader, 2); V.lanceShot = vxSet(vxLanceShot, 1, { n: 64 });
  SPR.solDE = menSet(MEN.de); SPR.sapGB = menSet({ ...MEN.gb, len: 0, pack: null, tool: true }); SPR.sapWorkGB = workSet({ ...MEN.gb, pack: null });
}
// ------------------------------ who wears what, and where they stand ------------------------------
const heavyMen = t => t && t.branch === 'C' ? t.type === 'trench' ? SPR.solDE : t.type === 'th' || t.type === 'ce' ? SPR.solGB : SPR.sol : SPR.sol;
const HV_FOOT = { striker: [-2.7, 2.7, 1.35], viper: [-5.4, 3.2, 1.5], lance: [-3.6, 3.4, 1.5], hawk: [-3.2, 3.1, 1.7] };   // metres back, forward and to each side of the middle
/* the nearest place to x, y that is not on the vehicle or its trailer, on the same side as rx, ry */
function heavyClear(t, x, y, rx = x, ry = y) {
  const F = HV_FOOT[vehKey(t)]; if (!F) return [x, y]; const S = VX_PPM * 2, ca = Math.cos(t.hullAng), sa = Math.sin(t.hullAng), X = x - t.x, Y = y - t.y + 4, u = X * ca + Y * sa, v = Y * ca - X * sa, w = F[2] * S + 5;
  if (u < F[0] * S - 5 || u > F[1] * S + 5 || Math.abs(v) >= w) return [x, y]; const side = (ry - t.y + 4) * ca - (rx - t.x) * sa < 0 ? -w : w; return [t.x + u * ca - side * sa, t.y - 4 + u * sa + side * ca];
}
/* the Giant Viper's own sappers, at home: they wait beside the trailer */
const heavyAt = so => so.home && so.home.branch === 'C' && Math.hypot(so.x - so.home.x, so.y - so.home.y) < 45 ? heavyClear(so.home, so.x, so.y, so.home.x, so.home.y + 30) : [so.x, so.y];
/* the two men of a heavy unit: off the vehicle, walking rather than jumping from place to place. While Striker's bin is refilled they
   bring the new missiles round to its back in turn. P is where drawCrew wants the man; the answer is where he is and what he does */
function heavyCrew(t, k, i, u, P) {
  let { x, y, a, work, carry, duck } = P; const L = heavyLeft(t, k), refit = k === 'striker' && L.refit;
  if (refit) { const S = VX_PPM * 2, ca = Math.cos(t.hullAng), sa = Math.sin(t.hullAng), side = i ? 1 : -1, at = (m, w) => [t.x + ca * m * S - sa * w * S, t.y - 4 + sa * m * S + ca * w * S], q = Math.abs(((L.f * 2.5 + i * .5) % 1) * 2 - 1); const A = at(-3.4, side * .7), B = at(-1.5, side * 2.9); x = lerp(A[0], B[0], q); y = lerp(A[1], B[1], q); carry = q < .5; work = q < .12; a = q < .12 ? t.hullAng : Math.atan2(y - (u.hy ?? y), x - (u.hx ?? x)); }
  else { const W = CREWPOST[i][0]; [x, y] = heavyClear(t, x, y, t.x + W[0], t.y + W[1]); }
  if (u.hx === undefined || Math.hypot(x - u.hx, y - u.hy) > 60) { u.hx = x; u.hy = y; }
  const dx = x - u.hx, dy = y - u.hy, d = Math.hypot(dx, dy), go = Math.min(d, ANIM.dt * (refit ? 70 : 34)); if (d > .5) { u.hx += dx / d * go; u.hy += dy / d * go; if (d > 3) { a = Math.atan2(dy, dx); work = false; } }
  return { x: u.hx, y: u.hy, a, work, carry, duck };
}
// ------------------------------ what is left on the launcher ------------------------------
/* how far through its reload: 0 as it fires, 1 when it is ready again, more after that */
function heavyPhase(t) { if (t.shotAt === undefined) return 9; const R = t.st.reload || 1; return t.cd > 0 ? clamp(1 - t.cd / R, 0, 1) : Math.max(1, (G.t - t.shotAt) / R); }
/* gone: missiles missing from the launcher; f: how far through a full reload; refit: being filled up now */
function heavyLeft(t, k) {
  const n = k === 'hawk' ? 3 : k === 'striker' ? 5 : 1, m = (t.shots || 0) % n, f = heavyPhase(t); if (!t.shots || m) return { gone: m, f: 9, refit: false };
  if (k === 'lance') return { gone: f < LANCE_ON ? 1 : 0, f, refit: f < 1 };
  const [a, b] = k === 'hawk' ? [.42, .78] : [.3, .92]; return { gone: n - Math.floor(clamp((f - a) / (b - a), 0, 1) * n + 1e-6), f, refit: f < 1 };
}
const LANCE_ON = .8;
/* the vehicle as drawTower wants it, with the frame of its launcher and the way that is turned */
function heavyVeh(t, k, M) {
  const v = SPR.veh[k === 'abrams' && t.level >= 5 ? 'abramsA1' : k]; if (t.branch !== 'C' || t.type === 'trench') return { v, ang: t.ang };
  if (k === 'viper') {   // folded back into its box, a third at a time, once the new wave has begun
    const out = t.vpW !== undefined && t.vpW === G.wave; if (out) M.fill = 0; else M.fill = M.fill === undefined ? 3 : Math.min(3, M.fill + ANIM.dt * .9); return { v: { ...v, hull: SPR.veh.viperFill[Math.floor(M.fill)] }, ang: t.ang };
  }
  const L = heavyLeft(t, k), since = G.t - (t.shotAt ?? -99), busy = L.refit && L.f > .1, up = !busy && (since < 2 || t.cd < 1.2 && G.enemies.length > 0); M.tip = clamp((M.tip || 0) + (up ? 1 : -1) * ANIM.dt * 1.6, 0, 1);
  /* HAWK's launcher swings round to meet its loader, which always comes from behind */
  if (k === 'hawk') { const want = busy && L.f < .85 ? t.hullAng : t.ang; if (M.la === undefined || !L.refit && Math.abs(angD(M.la, t.ang)) < .12) M.la = t.ang; else M.la += angD(M.la, want) * Math.min(1, ANIM.dt * 6); }
  return { v, tf: Math.min(L.gone, v.tur.fr.length / HV_TIPS - 1) * HV_TIPS + Math.round(M.tip * (HV_TIPS - 1)), ang: k === 'hawk' ? M.la : t.ang, L };
}
/* what stands or drives beside the vehicle: drawn under it (over false) or above it */
function drawHeavyExtra(c, t, k, H, over) {
  const V = SPR.veh, x = t.x / 2, y = (t.y - 4) / 2, A = t.hullAng, ca = Math.cos(A), sa = Math.sin(A);
  if (k === 'hawk' && !over) {
    const a = clamp((t.built - BUILDUP) / .6, 0, 1); if (a > 0) { c.save(); c.globalAlpha *= a; drawVehicleSh(c, V.hawkRadar, t.x + 42, t.y - 26, .5, H.ang, 0, 1); drawVehicle(c, V.hawkRadar, t.x + 42, t.y - 26, .5, H.ang); c.restore(); }
    const f = H.L.f; if (f > .1 && f < 1.15) { const q = heavyDrive(f, .1, .4, .82, 1.15), d = lerp(32, 20, q); heavyCarrier(c, V.hawkLoader, x - ca * d, y - sa * d, A, 3 - Math.min(3, 3 - H.L.gone), q, t.id); }
  }
  if (k === 'lance') {
    const f = H.L.f; if (f < .4 || f > .98) return; const q = heavyDrive(f, .4, .5, .86, .98), d = lerp(36, 21.5, q), X = x - ca * d, Y = y - sa * d, on = f >= .54;
    if (!over) { heavyCarrier(c, V.lanceLoader, X, Y, A, on ? 1 : 0, q, t.id); return; }
    if (f < .54 || f > .86) return;   /* the crane: up off the carrier, across, down on to the rail; then the empty hook comes back */
    const s = f < LANCE_ON ? ease01((f - .58) / .16) : 1 - ease01((f - LANCE_ON) / .06), h = f < LANCE_ON ? Math.min(ease01((f - .54) / .04), 1 - ease01((f - .74) / .06)) * 7 : 3, bx = X + ca * 3.6, by = Y + sa * 3.6, mx = lerp(X - ca * 1.7, x + ca * LANCE_TOX * VX_PPM, s), my = lerp(Y - sa * 1.7, y + sa * LANCE_TOX * VX_PPM, s), sway = Math.sin(G.t * 2.3) * .05;
    if (f < LANCE_ON) { drawRotSh(c, V.lanceShot, mx + 1 + h * .6, my + 1 + h * .6, A + sway); drawRot(c, V.lanceShot, mx, my - h, A + sway); }
    const top = my - h - 4; heavyBar(c, bx, by - 1, mx, top, 1.5, '#1c1d18'); heavyBar(c, bx, by - 1, mx, top, .9, '#8a9266'); if (c === HD.c) hdLineThin(c, mx, top, mx, my - h, '#23241e', 2); else pline(c, mx, top, mx, my - h, '#23241e');
  }
}
/* 0 out of sight, 1 alongside: in from a to b, away from d to e */
const heavyDrive = (f, a, b, d, e) => f < b ? ease01((f - a) / (b - a)) : f < d ? 1 : 1 - ease01((f - d) / (e - d));
function heavyCarrier(c, set, x, y, a, ph, q, id) {
  c.save(); c.globalAlpha *= clamp(q * 2.2, 0, 1); drawRotSh(c, set, x + 1.5, y + 1.5, a, ph); drawRot(c, set, x, y, a, ph); c.restore();
  if (q > .02 && q < .98) for (let i = 0; i < 4; i++) { const f = (G.t * 1.7 + i / 4) % 1; animPuff(c, x - Math.cos(a) * (8 + f * 6) + (hash2(i, id, 2) - .5) * 8, y - Math.sin(a) * (8 + f * 6) + (hash2(i, id, 3) - .5) * 6, 1.3 + f * 2.2, (1 - f) * .45, '176,158,120'); }
}
function heavyBar(c, x0, y0, x1, y1, w, col) { if (c === HD.c) hdRod(c, (x0 + x1) / 2, (y0 + y1) / 2, Math.atan2(y1 - y0, x1 - x0), Math.hypot(x1 - x0, y1 - y0) + w * .5, w, col); else pline(c, x0, y0, x1, y1, col); }
/* spare Milan rounds beside the trench */
function drawMilanStack(c, t) { const x = t.x / 2 - 13, y = t.y / 2 + 8; drawRotSh(c, SPR.veh.milanStack, x + 1, y + 1, .12); drawRot(c, SPR.veh.milanStack, x, y, .12); }
// ------------------------------ in flight ------------------------------
const shotFlame = (c, x, y, a, s) => { if (c === HD.c) { motorFine(c, x, y, a, s, true); return; } const ca = Math.cos(a), sa = Math.sin(a); c.fillStyle = '#ff8a28'; c.fillRect(Math.round(x - ca * s * 1.4) - 1, Math.round(y - sa * s * 1.4) - 1, 2, 2); c.fillStyle = '#fff2b0'; c.fillRect(Math.round(x - ca * s * .4) - 1, Math.round(y - sa * s * .4) - 1, 2, 2); };
/* the Lance: it leaves along its rail and swings up on to its path */
const lanceAngle = p => { const up = shotAngle(p); return p.a0 === undefined ? up : p.a0 + angD(p.a0, up) * ease01(p.t / .3); };
function drawLanceShot(c, p) {
  const x = p.x / 2, y = (p.y - p.z) / 2, a = lanceAngle(p), g = Math.atan2(p.y1 - p.y0, p.x1 - p.x0), S = SPR.veh.lanceShot;
  c.save(); c.globalAlpha *= clamp(.9 - p.z / 260, .25, .9); drawRotSh(c, S, p.x / 2 + 1, p.y / 2 + 1, g); c.restore(); if (p.t < p.T * .55) shotFlame(c, x - Math.cos(a) * 9, y - Math.sin(a) * 9, a, 3); drawRot(c, S, x, y, a);
}
function drawHawkShot(c, p) { const x = p.x / 2, y = p.y / 2, S = SPR.veh.hawkShot; drawRotSh(c, S, x + 5, y + 7, p.ang); shotFlame(c, x - Math.cos(p.ang) * 7.5, y - Math.sin(p.ang) * 7.5, p.ang, 2); drawRot(c, S, x, y, p.ang); }
/* which way the Giant Viper's rockets point: along their path over the last instant */
function viperAngle(p) { const t = Math.max(.03, p.t), H = viperHead({ ...p, t }), B = viperHead({ ...p, t: t - .03 }); return Math.atan2(H[1] - H[2] - B[1] + B[2], H[0] - B[0]); }
/* the Giant Viper's hose: in the air behind its rockets, then lying along the road with its little parachutes spread at the tail */
function drawViper(c, p) {
  const V = HEAVY.viper, f = p.t < V.fly, H = f ? viperHead(p) : null, n = Math.floor(f ? H[3] : p.pts.length - 1), Q = []; for (let i = 0; i <= n; i++) if (!f || H[3] > 0) Q.push([p.pts[i][0] / 2, p.pts[i][1] / 2]);
  /* the shadow is one stroke, so it is no darker where the pieces join */
  const shade = L => { c.save(); c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 2; c.lineJoin = 'round'; c.beginPath(); L.forEach(([x, y], i) => i ? c.lineTo(x + 1, y + 1) : c.moveTo(x + 1, y + 1)); c.stroke(); c.restore(); };
  const lay = L => { const fine = c === HD.c; for (const [w, col, o] of fine ? [[2.25, '#2a261a', 0], [1.5, '#b8ab7c', 0], [.5, '#ece2bc', -.4]] : [[1, '#3a3424', 1], [1, '#cfc398', 0]]) for (let i = 1; i < L.length; i++) heavyBar(c, L[i - 1][0] + (fine ? o : 0), L[i - 1][1] + o, L[i][0] + (fine ? o : 0), L[i][1] + o, w, col);
    for (let i = 1; i < L.length; i++) { const [x, y] = L[i], [u, v] = L[i - 1]; heavyBand(c, (x + u) / 2, (y + v) / 2, Math.atan2(y - v, x - u)); } };
  if (Q.length > 1) { shade(Q); lay(Q); }
  if (Q.length && (!f || H[3] > 1)) heavyChutes(c, Q[0], Q[1] || Q[0]);
  if (!f) return; const from = Q.length ? Q[Q.length - 1] : [p.x0 / 2, p.y0 / 2], hx = H[0] / 2, hy = (H[1] - H[2]) / 2, A = [], G2 = [], m = 7;
  for (let i = 0; i <= m; i++) { const k = i / m, sag = Math.sin(k * Math.PI) * Math.min(4, H[2] * .15); A.push([lerp(from[0], hx, k), lerp(from[1], hy, k) + sag]); G2.push([lerp(from[0], H[0] / 2, k), lerp(from[1], H[1] / 2, k)]); }
  shade(G2); lay(A); const a = viperAngle(p);
  drawRotSh(c, SPR.veh.viperShot, H[0] / 2 + 1, H[1] / 2 + 1, a); shotFlame(c, hx - Math.cos(a) * 3.5, hy - Math.sin(a) * 3.5, a, 2); drawRot(c, SPR.veh.viperShot, hx, hy, a);
}
function heavyBand(c, x, y, a) { if (c === HD.c) hdRod(c, x, y, a, .75, 1.75, '#6e6440'); else { c.fillStyle = '#7a6f48'; c.fillRect(Math.round(x), Math.round(y), 1, 1); } }
function heavyChutes(c, q, r) {
  const a = Math.atan2(q[1] - r[1], q[0] - r[0]); for (const s of [-1, 0, 1]) { const b = a + s * .55, x = q[0] + Math.cos(b) * 6, y = q[1] + Math.sin(b) * 6; if (c === HD.c) { hdLineThin(c, q[0], q[1], x, y, '#4a4434'); c.fillStyle = 'rgba(0,0,0,.3)'; hdDisc(c, x + .75, y + .75, 1.9); c.fillStyle = '#5c5640'; hdDisc(c, x, y, 2); c.fillStyle = '#d6cfb4'; hdDisc(c, x, y, 1.7); c.fillStyle = '#f4eed8'; hdDisc(c, x - .4, y - .4, .8); } else { c.fillStyle = '#5c5640'; c.fillRect(Math.round(x) - 1, Math.round(y), 3, 2); c.fillStyle = '#e4dcc0'; c.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2); } }
}
// ------------------------------ menu pictures ------------------------------
/* a block model drawn larger than on the map, so a small vehicle fills its button. parts: [set, frame, metres forward] */
function heavyIcon(parts, a, ppm, S = 34) {
  const cv = mkCanvas(S, S), x = cv.getContext('2d'), P = parts.map(([set, ph, dx]) => [vxFrame(vxBaked(set, ph), a, S, ppm, rgba(8, 10, 6, 95)), Math.round(Math.cos(a) * dx * ppm), Math.round(Math.sin(a) * dx * ppm)]);
  x.drawImage(P[0][0][1].canvas(), P[0][1] + 1, P[0][2] + 1); for (const [[fr], ox, oy] of P) x.drawImage(fr.canvas(), ox, oy); return cv;
}
function heavyIcons() {
  const V = SPR.veh, a = -.75; return { aaC: heavyIcon([[V.hawk.hull, 0, 0], [V.hawk.tur, 0, 0]], a, 3.7), thC: heavyIcon([[V.striker.hull, 0, .1], [V.striker.tur, 0, STRIKER_TOX + .1]], a, 5.2), artyC: heavyIcon([[V.lance.hull, 0, 0], [V.lance.tur, 0, LANCE_TOX]], a, 4.1) };
}
