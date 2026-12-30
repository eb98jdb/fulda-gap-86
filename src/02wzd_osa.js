// ---------------------------------------------------------------------------
// BLOCK MODELS OF THE OSA II, THE GERMAN TYPE 206 AND A LOS ANGELES (30 Dec 2026, 07zzo_osa.js), in real metres like the boats in
// 02wzc_subs.js: bow to the right, the middle at 0, 0, the water at height 0.
// ---------------------------------------------------------------------------
const OSAC = { hull: rgba(112, 126, 134), deck: rgba(92, 72, 62), deck2: rgba(82, 64, 56), top: rgba(140, 152, 156), roof: rgba(158, 168, 170), dark: rgba(52, 58, 62), tube: rgba(150, 160, 162), tubeD: rgba(108, 118, 122), lid: rgba(176, 184, 182), gun: rgba(124, 136, 140), black: rgba(20, 22, 24), glass: rgba(70, 100, 116), red: rgba(172, 52, 44), scorch: rgba(44, 38, 34) };
/* 38.6 by 7.64 m: a wide wooden-hard hull with a flared bow; the deckhouse low in the middle; four round containers (P-15U with folding wings), two beside
   the bridge and two behind it, firing over their shoulders; a twin 30 mm in an egg of a turret at each end, their radar on a pedestal aft */
const OSA_TUBE = [[-4.6, 2.4, 2.5, 1.9, .2], [-15.6, -8.8, 2.5, 2.1, .24]], OSA_GUN = [[9.3, 0], [-16.2, 0]];   // back end, front end, side, height of the back end, slope
const osaHalf = x => x > 5 ? 3.75 * Math.pow(Math.max(0, 1 - ((x - 5) / 14.35) ** 2.3), .68) : x < -12 ? 3.75 - (-12 - x) * .055 : 3.75;
function airOsa() {
  const A = subAir(38.6, 7.64, 13);
  A.fill(-19.2, 19.3, -3.8, 3.8, 0, 2.6, (x, y, z) => Math.abs(y) <= osaHalf(x) - (z < 1.2 ? .3 : 0) && z <= 1.9 + Math.max(0, x) * .036, (x, y, z) => Math.abs(y) > osaHalf(x) - .5 ? OSAC.hull : hash2(Math.floor((x + 40) / 1.6), Math.floor((y + 9) / 1.2), 351) > .7 ? OSAC.deck2 : OSAC.deck);
  /* deckhouse: a long low trunk, the bridge at its front with a band of windows, an open bridge over it */
  A.fill(-12.8, 7.9, -1.4, 1.4, 1.6, 4, (x, y) => Math.abs(y) <= (x > 5.9 ? 1.4 * Math.sqrt(Math.max(0, 1 - ((x - 5.9) / 2.2) ** 2)) : 1.4), (x, y) => Math.abs(y) > 1.15 ? OSAC.hull : OSAC.top);
  A.fill(2.6, 7, -1.6, 1.6, 4, 5.8, (x, y) => Math.abs(y) <= (x > 5.6 ? 1.6 * Math.sqrt(Math.max(0, 1 - ((x - 5.6) / 1.6) ** 2)) : 1.6), OSAC.roof);
  A.paint(5.7, 7, -1.6, 1.6, () => OSAC.glass).fill(3.1, 5.2, -1.05, 1.05, 5.4, 6, null, OSAC.dark);
  /* mast with the Square Tie search radar, and the Drum Tilt that lays the guns, on its pillar aft */
  A.box(1, 1.7, -.35, .35, 4, 9.6, OSAC.hull).box(.9, 1.7, -1.9, 1.9, 9.4, 10.2, OSAC.lid).box(.3, .9, -.8, .8, 6.6, 7.2, OSAC.dark);
  A.box(-12.4, -11, -.75, .75, 1.6, 5, OSAC.hull).dome(-11.7, 0, 1, 1, 5, 6.5, OSAC.lid);
  for (const [a, b, sd, z0, k] of OSA_TUBE) for (const s of [-1, 1]) {
    const y0 = s * sd, mid = x => z0 + 1 + (x - a) * k; A.box(a + 1, a + 1.7, y0 - .8, y0 + .8, 1.8, z0 + .7, OSAC.dark).box(b - 2, b - 1.3, y0 - .8, y0 + .8, 1.8, mid(b - 2) - .4, OSAC.dark);
    A.fill(a, b, y0 - 1, y0 + 1, 1.6, 7.2, (x, y, z) => Math.hypot(y - y0, z - mid(x)) <= 1, (x, y) => x > b - .7 ? OSAC.lid : x < a + .6 ? OSAC.dark : Math.abs((x - a) % 2) < .4 ? OSAC.tubeD : (y - y0) < -.35 ? OSAC.lid : OSAC.tube);
    A.paint(a - 1.8, a - .05, y0 - .8, y0 + .8, (x, y, c) => cmix(c, OSAC.scorch, .6));
  }
  for (const [x, y] of OSA_GUN) { const f = x > 0 ? 1 : -1, z = x > 0 ? 2.2 : 1.8; A.dome(x, y, 1.25, 1.15, z, z + 1.9, OSAC.gun); for (const s of [-.32, .32]) A.bar(Math.min(x + f, x + f * 3.1), Math.max(x + f, x + f * 3.1), s - .16, s + .16, z + .8, z + 1.2, OSAC.black); }
  /* hatches, vents over the three diesels, the capstan, rafts, the naval ensign's staff, white draught of a number is left off: they carried it on the side */
  A.box(15, 16, -.4, .4, 2.3, 3, OSAC.dark).box(12.6, 13.6, -.5, .5, 2.2, 2.6, OSAC.hull).box(-18.4, -17.8, 1.4, 2.4, 1.8, 2.3, OSAC.hull);
  for (const s of [-1, 1]) for (const x of [-7.4, -5.6, -3.8]) A.paint(x, x + .9, s * .75 - .3, s * .75 + .3, () => OSAC.dark); for (const s of [-1, 1]) A.box(-7.6, -6.4, s * 2.9 - .4, s * 2.9 + .4, 1.8, 2.7, OSAC.lid);
  A.paint(-19.2, -18.2, -3.4, 3.4, (x, y, c) => Math.abs(Math.abs(y) - 2) < .45 || Math.abs(y) < .4 ? OSAC.scorch : c);   // six exhausts under the stern
  if (vxClose()) { for (let x = -17; x < 18; x += 2.2) for (const s of [-1, 1]) { const w = osaHalf(x) - .35; if (w > .6) A.box(x - .14, x + .14, s * w - .14, s * w + .14, 2, 3.4, OSAC.lid); } A.crew(4.4, -.4, .28, OSAC.dark).crew(3.8, .45, .28, OSAC.dark); }
  return A.V;
}
/* P-15U Termit: 5.8 m, a fat round body, short wings, three tail fins, a booster under the back */
function airP15(boost) {
  const A = new Air(14, 7, 6, 99, 1, 1), c = rgba(176, 184, 182), d = rgba(96, 106, 110);
  A.body([[-2.9, .22, 1.4, 1.9], [-2.4, .34, 1.2, 2.1], [1.9, .38, 1.1, 2.2], [2.6, .28, 1.3, 2], [2.9, .08, 1.6, 1.8]], x => x > 2.1 ? rgba(206, 206, 190) : Math.abs(x + .6) < .14 ? d : c, 0, 3);
  for (const s of [-1, 1]) A.wing([[.5, .3], [-.5, 1.2], [-1, 1.2], [-1, .3]].map(([x, y]) => [x, y * s]), 1.5, .3, c); A.wing([[-1.9, .3], [-2.6, .85], [-2.95, .85], [-2.9, .3]], 1.4, .3, d).fin(-1.9, -2.9, -2.6, -2.95, 0, 1.9, 3, d, 0, .16);
  if (boost) A.body([[-3.7, .16, .5, .9], [-3.2, .28, .3, 1.1], [-1.2, .28, .3, 1.1], [-.8, .1, .5, .9]], d); return A.V;
}

// ------------------------------------ U 13 to U 30, Type 206 ------------------------------------
/* 48.6 by 4.6 m, of steel no magnet will hold: a blunt round bow with the big sonar dome on it, a long tall narrow tower a little ahead of the middle, a flat casing */
function sub206Hull() {
  const G2 = { a: rgba(66, 74, 76), b: rgba(50, 57, 60) }, A = subAir(48.6, 4.6, 9), skin = subPlate(G2.a, 361, 4), low = subPlate(G2.b, 362, 4);
  A.body([[-24.2, .25, -.4, .4], [-20, .75, -1.2, .8], [-15, 1.35, -1.7, 1.2], [-9, 1.9, -2, 1.5], [-3, 2.25, -2.2, 1.7], [2, 2.3, -2.2, 1.7], [19.5, 2.3, -2.2, 1.7], [22, 2, -2, 1.6], [23.6, 1.35, -1.6, 1.3], [24.3, .6, -.8, .8]], low, 0, 2.2);   // blunt and full at the bow, drawn out to a point from amidships back: the plans
  A.fill(-19, 24, -2.1, 2.1, 0, 2.4, (x, y) => Math.abs(y) <= (x > 21 ? 1.95 * Math.sqrt(Math.max(0, 1 - ((x - 21) / 2.9) ** 2)) : x > 13 ? .7 + 1.25 * clamp((x - 13) / 6, 0, 1) ** 1.6 : x < -9 ? .7 * clamp((x + 20) / 11, .3, 1) : .7), (x, y) => skin(x, y));   // a narrow casing that opens out round the sonar
  A.dome(21.2, 0, 1.65, 1.65, 1.9, 3.3, SUBC.rubL);   // the sonar's dome
  A.paint(-17, 18, -.4, .4, (x, y, c) => cmix(c, SUBC.salt, ((x + 60) % 1.1) < .55 ? .3 : .16)); for (const x of [12.2, -8.4]) A.dome(x, 0, .72, .72, 2, 2.8, SUBC.rubL).paint(x - .8, x + .8, -.8, .8, (X, Y) => { const d = Math.hypot(X - x, Y); return d < .78 && d > .46 ? SUBC.steel : 0; });
  A.dome(-11.6, 0, .6, .6, 1.9, 2.8, rgba(214, 112, 40)); for (const s of [-1, 1]) for (const x of [16.4, 9.6, -12.8]) A.box(x - .42, x + .42, s * .55 - .3, s * .55 + .3, 2, 2.8, SUBC.steel);
  subLimber(A, -9, 12, .7, 1.6, .75);
  A.wing([[-19.4, .5], [-20.4, 2.2], [-21.8, 2.2], [-22, .5]], .1, .5, G2.b).fin(-20, -23.4, -21.4, -23.4, 0, .4, 2.6, G2.a, 0, .6); subWear(A, -22, 23, 2.2, 363); return A.V;
}
function sub206Sail() {
  const c = rgba(74, 82, 84), A = subAir(13, 4, 11), skin = subPlate(c, 364, 3);
  A.fill(-4.8, 4.6, -1.05, 1.05, 0, 5.6, (x, y, z) => { const w = x > 2.2 ? .98 * Math.sqrt(Math.max(0, 1 - ((x - 2.2) / 2.5) ** 2)) : x < -1.6 ? .98 * clamp((x + 5) / 3.4, .2, 1) : .98; return Math.abs(y) <= w && z <= (x < -2.6 ? 4.6 : 5.5); }, (x, y) => skin(x + 30, y));
  A.fill(1.2, 3.1, -.6, .6, 4.6, 5.8, null, SUBC.well).box(3.1, 3.5, -.7, .7, 5, 6, SUBC.glass).dome(.2, 0, .36, .36, 5, 9.4, SUBC.steel).dome(-.8, 0, .36, .36, 5, 8.6, SUBC.steel).dome(-2.2, 0, .5, .5, 4.6, 7.6, c).box(-3.6, -3, -.7, .7, 5.6, 6.1, SUBC.radar);
  if (vxClose()) A.crew(2.5, -.24, .24, SUBC.rubD).crew(1.7, .24, .24, SUBC.rubD); return A.V;
}

// ------------------------------------ Los Angeles class ------------------------------------
/* 110.3 by 10 m: a plain black cylinder, round at the front and drawn out to a point behind, the small sail well forward with its diving planes on it */
function subLAHull() {
  const a = rgba(46, 50, 54), A = subAir(110.3, 10, 10), skin = subSkin(a, 371, 2.6);
  A.body([[-55, .2, -.3, .3], [-46, 2, -1.8, 1.1], [-34, 4.1, -3.4, 2.2], [-22, 4.95, -4, 2.8], [-10, 5, -4, 2.9], [40, 5, -4, 2.9], [47.4, 4.65, -3.8, 2.6], [52, 3.5, -3, 2], [54.4, 1.8, -1.8, 1.2], [55.1, .9, -1.4, .9]], (x, y) => skin(x, y), 0, 2);
  A.fill(-26, 37, 3.2, 4.3, 1.4, 2.7, null, rgba(56, 60, 64));   // the fairing for the towed array's cable, along the right side
  for (const x of [36, 4, -24]) A.dome(x, 0, 1, 1, 2.6, 3.4, rgba(60, 64, 68)).paint(x - 1.1, x + 1.1, -1.1, 1.1, (X, Y) => { const d = Math.hypot(X - x, Y); return d < 1.1 && d > .72 ? SUBC.steel : 0; });
  for (const x of [44, 14, -18, -32]) for (const s of [-1, 1]) A.box(x - .5, x + .5, s * 1.6 - .3, s * 1.6 + .3, 2.4, 3.3, rgba(70, 74, 78));
  A.paint(-34, 48, -.4, .4, (x, y, c) => cmix(c, SUBC.salt, .14)); A.wing([[-44.8, 1.6], [-46.8, 5.8], [-50.2, 5.8], [-50.2, 1]], .1, .5, rgba(38, 42, 46)).fin(-46, -52, -48.6, -52, 0, .6, 4, a, 0, .7); subWear(A, -50, 53, 4.6, 372); return A.V;
}
function subLASail() {
  const a = rgba(54, 58, 62), A = subAir(14, 13, 13), skin = subSkin(a, 373, 1.6);
  A.fill(-4.4, 4.4, -1.4, 1.4, 0, 7.4, (x, y) => Math.abs(y) <= (x > 1.6 ? 1.3 * Math.sqrt(Math.max(0, 1 - ((x - 1.6) / 2.8) ** 2)) : 1.3 * clamp((x + 4.8) / 4.6, .14, 1)), (x, y) => skin(x + 20, y));
  A.wing([[2.2, 1], [1.7, 5.3], [-.3, 5.3], [-.6, 1]], 4.4, .5, a); A.fill(1.6, 3, -.6, .6, 6.8, 7.6, null, SUBC.well).dome(.3, -.4, .36, .36, 7, 11.4, SUBC.steel).dome(.3, .45, .36, .36, 7, 10.6, SUBC.steel).box(-1.6, -1, -.8, .8, 9, 9.5, SUBC.radar); return A.V;
}
/* BGM-109C: 5.56 m without its booster, .52 m through, wings 2.67 m across that open once it is out of the water */
function airTlam(open) {
  const A = new Air(12, 7, 5, 99, 1, 1), c = rgba(196, 200, 198), d = rgba(120, 126, 128);
  A.body([[-2.78, .16, 1.1, 1.5], [-2.3, .26, 1, 1.6], [2.2, .27, 1, 1.6], [2.62, .18, 1.1, 1.5], [2.78, .06, 1.2, 1.4]], x => x > 2.1 ? d : Math.abs(x - .9) < .1 ? d : c, 0, 3);
  if (open) { for (const s of [-1, 1]) A.wing([[.35, .2], [.2, 1.34], [-.2, 1.34], [-.15, .2]].map(([x, y]) => [x, y * s]), 1.2, .14, d); A.box(-1.2, -.7, -.2, .2, .7, 1, d); } else A.body([[-3.9, .2, 1.05, 1.55], [-2.8, .27, 1, 1.6]], rgba(232, 232, 226));
  A.wing([[-2.1, .2], [-2.35, .7], [-2.65, .7], [-2.65, .2]], 1.2, .14, d).fin(-2.1, -2.65, -2.35, -2.65, 0, 1.5, 2.2, d, 0, .14); return A.V;
}
function osaInstall() {
  if (!KEPT.osa) {
    const sea = f => vxSet(() => f(), 1, { n: 64, shadowA: 60, soft: 1, fin: 'sea' }), air = (f, n = 1) => vxSet(f, n, { shadowA: 60, soft: 1, fin: 'air' });
    KEPT.osa = { osa: { hull: sea(airOsa) }, u206: { hull: sea(sub206Hull), sail: sea(sub206Sail) }, la: { hull: sea(subLAHull), sail: sea(subLASail) }, p15: air(p => airP15(p > .4), 2), tlam: air(p => airTlam(p < .4), 2) };
  }
  Object.assign(SPR, KEPT.osa);
}
