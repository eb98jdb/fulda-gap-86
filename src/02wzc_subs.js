// ---------------------------------------------------------------------------
// BLOCK MODELS OF THE SUBMARINES (30 Dec 2026, 07zzm_subs.js), measured in real metres, bow to the right, middle at 0, 0, the water
// at height 0; they come out at the ships' scale (SHIP_PX, 02za_true.js). Hull and sail are models of their own, so that the
// hull can be under water while the sail still stands out of it. Nothing thinner than .6 m is drawn except from close above.
// ---------------------------------------------------------------------------
const SUBC = { rub: rgba(54, 58, 63), rubL: rgba(70, 75, 80), rubD: rgba(36, 39, 43), wet: rgba(36, 41, 47), well: rgba(20, 22, 25), steel: rgba(104, 110, 114), salt: rgba(120, 126, 128), rust: rgba(120, 78, 54), tube: rgba(104, 112, 112), tubeL: rgba(130, 138, 137), mouth: rgba(10, 11, 13), lid: rgba(92, 98, 98), scorch: rgba(36, 33, 31), wood: rgba(96, 84, 66), radar: rgba(142, 142, 126), glass: rgba(120, 160, 176), white: rgba(214, 216, 208), red: rgba(176, 54, 44) };
const WHISKEY = { deck: rgba(78, 84, 88), wet: rgba(50, 56, 62), sail: rgba(94, 100, 104) };   // grey paint over steel
const subAir = (L, W, top) => new Air(L + 4, W + 4, top, 99, 1, SHIP_PX);
/* rubber tiles over steel: squares a shade apart, a few of them gone, salt drying along the edges, rust below the vents */
const subSkin = (c, sd, tile = 1.9) => (x, y) => { const i = Math.floor((x + 200) / tile), j = Math.floor((y + 50) / tile), h = hash2(i, j, sd); return h > .965 ? cmix(c, SUBC.steel, .3) : h < .1 ? cdark(c, .1) : h > .8 ? clight(c, .06) : c; };
/* painted steel, for the boats that never had tiles: plates a little lighter and darker, with weld seams across and along */
const subPlate = (c, sd, l = 5.2) => (x, y) => { const u = x + 200, i = Math.floor(u / l), h = hash2(i, y > 0 ? 1 : 0, sd); return u % l < .28 || Math.abs(Math.abs(y) - 1.5) < .1 ? cdark(c, .16) : h > .6 ? clight(c, .05) : h < .25 ? cdark(c, .06) : c; };
const subWear = (A, x0, x1, hw, sd) => A.paint(x0, x1, -hw, hw, (x, y, c) => { const n = vnoise(x * .22, y * 1.5 + 30, sd), m = vnoise(x * .5 + 9, y * .5, sd + 1); return n > .72 ? cmix(c, SUBC.salt, (n - .72) * 1.1) : m > .8 ? cmix(c, SUBC.rust, (m - .8) * 1.4) : 0; });
/* drain slots along both edges of the deck */
const subLimber = (A, x0, x1, w, step = 2.2, l = 1.1) => { for (const s of [-1, 1]) A.paint(x0, x1, s > 0 ? w - .7 : -w, s > 0 ? w : -w + .7, (x) => ((x - x0) % step) < l ? SUBC.well : 0); return A; };

// ------------------------------------ Juliett, Project 651 ------------------------------------
/* 85.9 by 9.7 m. Four missile containers in two pairs, one ahead of the sail and one behind, that tilt up at their forward end; behind
   each pair the notches in the hull that carry the blast of the motors away; two shafts in nozzles at the stern */
const JUL_BOX = [[14.2, 26.8], [-18.6, -6.4]], JUL_Y = 1.75, JUL_LIFT = 4;   // back end and front end of each pair; how far to the side; pictures between flat and raised
function subJulietHull(up = 0) {
  const A = subAir(85.9, 9.7, 13), skin = subSkin(SUBC.rub, 311), low = subSkin(SUBC.wet, 312);
  /* the outer hull with its flat casing on top: full amidships, a rounded bow, a long fine stern */
  A.body([[-42.9, .3, -.6, .5], [-36, 1.7, -2.4, 1.3], [-26, 3.7, -3.4, 2], [-12, 4.75, -3.6, 2.4], [14, 4.85, -3.6, 2.4], [28, 4.3, -3.4, 2.4], [37, 2.9, -3, 2.3], [41.6, 1.3, -2, 1.9], [42.95, .3, -1, 1.1]], low, 0, 2.6);
  A.fill(-38, 41.4, -3.5, 3.5, 0, 3.5, (x, y, z) => { const w = x > 28 ? 3.4 * Math.sqrt(Math.max(0, 1 - ((x - 28) / 13.6) ** 2)) : x < -26 ? 3.4 * clamp((x + 39) / 13, .12, 1) : 3.4; return Math.abs(y) <= w && z <= 3.4 - Math.max(0, -26 - x) * .1; }, (x, y) => skin(x, y));
  /* the sonar's bulge over the bow, and the anchor light */
  A.dome(36.2, 0, 2.6, 1.7, 3.2, 4.5, SUBC.rubL);
  JUL_BOX.forEach(([a, b]) => {
    /* the wells the containers lie in, and the notches cut down to the waterline behind them */
    A.fill(a - .6, b + .5, -3.4, 3.4, 2.2, 3.6, null, SUBC.well);
    for (const s of [-1, 1]) A.fill(a - 4.2, a - .6, s > 0 ? .5 : -4.4, s > 0 ? 4.4 : -.5, 1.2, 3.6, (x, y) => Math.abs(y) < 1.2 + (a - .2 - x) * 1.1, (x, y) => vnoise(x * .8, y * .8, 313) > .5 ? SUBC.scorch : SUBC.well);
    const tan = Math.tan(up * 15 * Math.PI / 180);
    if (up > .2) A.paint(a + 4, b + 2.4, -3.4, 3.4, (x, y, c) => c === SUBC.well ? 0 : cdark(c, .3 * up * (x - a) / (b - a)));   // their shadow on the deck
    for (const s of [-1, 1]) {
      const y0 = s * JUL_Y, mid = x => 2.7 + (x - a) * tan;
      A.fill(a, b, y0 - 1.25, y0 + 1.25, 1.6, 8, (x, y, z) => Math.hypot(y - y0, z - mid(x)) <= 1.25, (x, y, z) => { const t = (x - a) / (b - a), L = k => clight(k, up * t * .34); return x > b - (up > .6 ? 1.3 : .75) ? (up > .6 && x > b - .8 ? SUBC.mouth : SUBC.white) : x < a + .8 ? SUBC.rubD : Math.abs((x - a) % 3.1) < .55 ? L(SUBC.rubD) : L(y * s - JUL_Y < -.35 ? SUBC.tubeL : SUBC.tube); });
      if (up > .2) A.box(a + 6, a + 7, y0 - .4, y0 + .4, 2, 2 + (a + 6.5 - a) * tan + .6, SUBC.steel);   // the rams that lift them
    }
  });
  /* the walkway down the middle, hatches fore and aft with their rims, the rescue buoy, cleats, the capstan */
  A.paint(-37, 40, -.55, .55, (x, y, c) => c === SUBC.well ? 0 : ((x + 60) % 1.4) < .7 ? cmix(c, SUBC.wood, .5) : cmix(c, SUBC.wood, .3));
  for (const x of [31, -30.4]) A.dome(x, 0, 1.15, 1.15, 3.2, 3.95, SUBC.rubL).paint(x - 1.2, x + 1.2, -1.2, 1.2, (X, Y) => { const d = Math.hypot(X - x, Y); return d < 1.15 && d > .8 ? SUBC.steel : 0; });
  A.dome(-33.6, 0, .75, .75, 3, 3.8, SUBC.red).dome(39, 0, .6, .6, 3, 3.9, SUBC.steel);
  for (const s of [-1, 1]) for (const x of [34.4, 28.6, -28.8, -35]) A.box(x - .5, x + .5, s * 1.9 - .32, s * 1.9 + .32, 3, 3.9, SUBC.steel);
  subLimber(A, -27, -23.4, 3.4); subLimber(A, -18, -6.6, 3.4); subLimber(A, -5, 9.4, 3.4); subLimber(A, 28, 36, 2.9);
  /* stern planes and the nozzles just under water, the upper rudder standing out of it */
  A.wing([[-36.6, 1], [-38.4, 4.4], [-40.8, 4.4], [-41.4, .8]], .1, .5, SUBC.wet); for (const s of [-1, 1]) A.fill(-41.8, -39.4, s * 2.3 - 1.05, s * 2.3 + 1.05, -.4, .5, null, SUBC.rubD);
  A.fin(-37.4, -41.8, -39, -41.6, 0, .4, 3.6, SUBC.rubL, 0, .7);
  subWear(A, -40, 42, 4.6, 314);
  if (vxClose()) {   // from close above: the railing's stanchions, tie-downs on the containers, seams of the escape hatches
    for (let x = -36; x < 40; x += 2.6) if (!JUL_BOX.some(([a, b]) => x > a - 4.4 && x < b + 1) && !(x > -6 && x < 16)) for (const s of [-1, 1]) A.box(x - .15, x + .15, s * 2.5 - .15, s * 2.5 + .15, 3.2, 4.3, SUBC.steel);
    for (const [x, y] of [[31, 0], [-30.4, 0]]) A.box(x - .7, x + .7, y - .14, y + .14, 3.8, 4.2, SUBC.steel).box(x - .14, x + .14, y - .7, y + .7, 3.8, 4.2, SUBC.steel);
  }
  return A.V;
}
/* the sail: long and low, the bridge a third of the way back, its forward end the housing of the guidance radar, which swings right round
   so that the dish faces ahead. turn: 0 shut, 1 the dish out */
function subJulietSail(turn = 0) {
  const A = subAir(24, 6, 13), skin = subSkin(SUBC.rub, 316, 1.6), X = 5;   // X: the middle of the sail, forward of the hull's
  A.fill(-10, 10, -1.9, 1.9, 0, 7.6, (x, y, z) => { const w = x > 6 ? 1.75 * Math.sqrt(Math.max(0, 1 - ((x - 6) / 3.6) ** 2 * .75)) : x < -4 ? 1.75 * clamp((x + 10.4) / 6.4, .1, 1) ** .7 : 1.75; return Math.abs(y) <= w && z <= 7.4 - Math.max(0, -x - 4) * .16; }, (x, y) => skin(x + 30, y));
  /* the open bridge: a dark well with a windscreen and two men in it */
  A.fill(.6, 3.8, -1, 1, 6, 7.8, null, SUBC.well).box(3.8, 4.2, -1.1, 1.1, 7, 8, SUBC.glass);
  /* masts: search radar, two periscopes, the diesel's air mast with its round head, wireless aerial */
  A.box(-1.4, -.6, -.35, .35, 7, 10.6, SUBC.steel).box(-1.5, -.5, -1.5, 1.5, 10.4, 11.2, (x, y) => Math.abs((y + 5) % .9) < .4 ? SUBC.rubD : SUBC.steel);
  A.dome(-3, .4, .45, .45, 7, 11, SUBC.steel).dome(-4.3, -.3, .42, .42, 7, 10, SUBC.steel).dome(-6.4, 0, .9, .8, 6.6, 9.4, SUBC.rubL);
  if (turn <= 0) A.fill(6, 9.6, -1.6, 1.6, 7.2, 7.7, (x, y) => Math.abs(y) < 1.5 * Math.sqrt(Math.max(0, 1 - ((x - 6) / 3.6) ** 2 * .75)), SUBC.rubL).paint(5.7, 6.2, -1.8, 1.8, () => SUBC.rubD);
  else {   // the housing has swung open: a pale dish with its feed arm where the smooth nose was
    const a = (1 - turn) * Math.PI * .8, ca = Math.cos(a), sa = Math.sin(a), cx = 6.9;
    A.fill(cx - 3, cx + 3.4, -3, 3, 1.5, 7.9, (x, y) => { const u = (x - cx) * ca + y * sa, v = -(x - cx) * sa + y * ca; return Math.abs(v) < 2 && u > .5 - v * v * .16 - .45 && u < 1.05 - v * v * .16; }, (x, y) => Math.abs((-(x - cx) * sa + y * ca + 9) % 1.1) < .3 ? SUBC.steel : SUBC.radar);
    A.fill(cx - 3, cx + 3.4, -3, 3, 5, 6, (x, y) => { const u = (x - cx) * ca + y * sa, v = -(x - cx) * sa + y * ca; return Math.abs(v) < .3 && u > .9 && u < 2.6; }, SUBC.white);
  }
  A.paint(-9, 9, -1.8, 1.8, (x, y, c) => { const n = vnoise(x * .5, y * 1.2, 317); return n > .74 ? cmix(c, SUBC.salt, (n - .74) * 1.3) : 0; });
  if (vxClose()) { for (const s of [-1, 1]) for (let x = -5; x < 5; x += 1.3) A.box(x - .15, x + .15, s * 1.45 - .15, s * 1.45 + .15, 7.2, 8, SUBC.steel); A.crew(2.8, -.45, .3, SUBC.rubD).crew(1.6, .45, .3, SUBC.rubD); }
  void X; return A.V;
}
/* P-6 (SS-N-3): 10.8 m, a fat round body with an intake under its belly, folding wings of 2.5 m, two boosters slung below and behind that drop off.
   Drawn like the other missiles of its size (moskit): one art pixel to the metre, so that it can be seen */
function airP6(boost) {
  const A = new Air(14, 6, 6), c = rgba(188, 192, 186), d = rgba(112, 118, 120);
  A.body([[-5.4, .34, 1.5, 2.3], [-3.6, .49, 1.4, 2.5], [2.8, .49, 1.4, 2.5], [4.6, .28, 1.6, 2.3], [5.4, .06, 1.9, 2]], x => x > 3.4 ? rgba(224, 224, 214) : Math.abs(x + .4) < .16 || Math.abs(x - 2.6) < .14 ? d : c);
  A.wing([[.6, .4], [-.9, boost ? .75 : 1.25], [-1.9, boost ? .75 : 1.25], [-1.7, .4]], 1.8, .5, d).wing([[-4.2, .3], [-5, .78], [-5.5, .78], [-5.4, .3]], 1.8, .5, d).fin(-3.9, -5.4, -4.9, -5.6, 0, 2.2, 3.4, d, 0, .24);
  if (boost) for (const s of [-1, 1]) A.body([[-6, .28, .9, 1.5], [-5.6, .34, .8, 1.6], [-2.4, .34, .8, 1.6], [-1.8, .1, 1.1, 1.3]], rgba(98, 104, 92), s * .72);
  return A.V;
}
/* RUR-5 ASROC: a 4.5 m rocket with a Mk 46 torpedo in its nose; and that torpedo as it hangs from its parachute and swims */
function airAsroc() { const A = new Air(8, 4, 4), w = rgba(214, 216, 210); A.body([[-2.3, .3, 1.2, 1.8], [-.2, .3, 1.2, 1.8], [0, .24, 1.25, 1.75], [2, .24, 1.25, 1.75], [2.45, .06, 1.45, 1.55]], x => x > 1.5 ? rgba(210, 120, 40) : x > -.2 ? rgba(120, 128, 134) : w).wing([[-1.5, .24], [-2.1, .72], [-2.4, .72], [-2.3, .24]], 1.4, .2, rgba(150, 154, 150)); return A.V; }
function airTorp() { const A = new Air(9, 4, 4); return A.body([[-3, .12, 1.2, 1.4], [-2.4, .3, 1, 1.6], [2.4, .34, 1, 1.7], [3, .12, 1.2, 1.5]], x => x > 1.8 ? rgba(204, 116, 40) : x < -2 ? rgba(60, 64, 68) : rgba(134, 142, 146)).wing([[-2.2, .24], [-2.6, .62], [-2.95, .62], [-2.9, .2]], 1.2, .2, rgba(80, 84, 88)).V; }

function subInstall() {
  if (!KEPT.subs) {
    const sea = (f, ph, k) => vxSet(p => f(k(p)), ph, { n: 64, shadowA: 60, soft: 1, fin: 'sea' }), one = (f, a = 50) => vxSet(f, 1, { shadowA: a, soft: 1, fin: 'air' });
    KEPT.subs = { juliett: { hull: sea(subJulietHull, JUL_LIFT, p => p * JUL_LIFT / (JUL_LIFT - 1)), sail: sea(subJulietSail, 4, p => p * 4 / 3) }, whiskey: { hull: sea(subWhiskeyHull, 1, p => p), sail: sea(subWhiskeySail, 1, p => p) }, sh2: vxSet(airSH2, 1, { shadowA: 90, soft: 1, fin: 'air' }), p6: vxSet(p => airP6(p > .4), 2, { fin: 'air' }), asroc: one(airAsroc), torp: one(airTorp) };
  }
  Object.assign(SPR, KEPT.subs);
}

// ------------------------------------ Whiskey, Project 613 ------------------------------------
/* 76 by 6.3 m: the shape of a late wartime boat, slim, with a sharp raked bow, a narrow casing full of drain slots over a round hull,
   and a small stepped tower. The guns had gone from nearly all of them by the 1980s */
function subWhiskeyHull() {
  const A = subAir(76, 6.4, 11), skin = subPlate(WHISKEY.deck, 331), low = subPlate(WHISKEY.wet, 332);
  A.body([[-37.9, .3, -.4, .5], [-31, 1.5, -2, 1.2], [-20, 2.7, -2.8, 1.7], [-6, 3.2, -3, 1.9], [12, 3.2, -3, 1.9], [25, 2.6, -2.8, 1.8], [33, 1.5, -2.2, 1.6], [37.95, .3, -.8, 1.2]], low, 0, 2.2);
  A.fill(-35, 37.9, -2, 2, 0, 3.8, (x, y, z) => { const w = x > 22 ? 1.75 * Math.pow(Math.max(0, 1 - ((x - 22) / 16) ** 1.7), .8) : x < -16 ? 1.75 * clamp((x + 36) / 20, .16, 1) : 1.75; return Math.abs(y) <= Math.max(.32, w) && z <= 2.5 + Math.max(0, x - 20) * .055; }, (x, y) => skin(x, y));
  /* a planked walkway, two hatches, the escape buoys, bollards, the forward planes folded against the hull, the net cutter's stump */
  A.paint(-33, 33, -.5, .5, (x, y, c) => ((x + 60) % 1) < .5 ? cmix(c, SUBC.wood, .8) : cmix(c, SUBC.wood, .45));
  for (const x of [23.6, 14.6, -14, -24.4]) A.dome(x, 0, .85, .85, 2.3, 3.1, SUBC.rubL).paint(x - 1, x + 1, -1, 1, (X, Y) => { const d = Math.hypot(X - x, Y); return d < .9 && d > .58 ? SUBC.steel : 0; });
  for (const x of [28.4, -28.6]) A.dome(x, 0, .8, .8, 2.3, 3.2, SUBC.red).paint(x - .8, x + .8, -.8, .8, (X, Y, c) => Math.abs(Y) < .24 ? SUBC.white : c);   // rescue buoys, red with a white band
  A.dome(33.4, 0, .95, .8, 2.6, 4.2, SUBC.steel);   // the listening gear's dome on the bow
  for (const x of [-27, -18, -9.5, 9.5, 17, 25.5]) A.paint(x - .16, x + .16, -1.7, 1.7, (X, Y, c) => cmix(c, SUBC.wet, .6));   // joints in the casing plates
  for (const s of [-1, 1]) A.paint(-30, 28, Math.min(s * 1.25, s * 1.75), Math.max(s * 1.25, s * 1.75), (x, y, c) => cmix(c, SUBC.steel, .16 + .2 * hash2(Math.floor(x * .8), s, 335)));   // the edge of the deck catches the light
  for (const s of [-1, 1]) { for (const x of [31, 19, -19, -31]) A.box(x - .5, x + .5, s * .95 - .3, s * .95 + .3, 2.2, 3.1, SUBC.steel); A.box(26, 29.6, s * 2.1 - .35, s * 2.1 + .35, 1.4, 2.1, SUBC.rubD); }
  A.box(35.6, 36.6, -.32, .32, 3, 4.2, SUBC.steel);
  subLimber(A, -26, -6, 1.75, 1.7, .8); subLimber(A, 7, 25, 1.75, 1.7, .8);
  A.wing([[-32.6, .8], [-34.2, 3], [-36, 3], [-36.4, .7]], .1, .5, SUBC.wet).fin(-33.6, -37.4, -35, -37.4, 0, .4, 2.8, SUBC.rubL, 0, .65);
  subWear(A, -36, 37, 3.1, 333);
  if (vxClose()) for (let x = -33; x < 34; x += 2.2) if (x < -6 || x > 7) for (const s of [-1, 1]) A.box(x - .15, x + .15, s * 1.45 - .15, s * 1.45 + .15, 2.3, 3.5, SUBC.steel);
  return A.V;
}
/* the tower: rounded at the front, a cut-out bridge, periscopes and the snorkel behind it, tapering aft */
function subWhiskeySail() {
  const A = subAir(14, 4, 12), skin = subPlate(WHISKEY.sail, 334, 3);
  A.fill(-5.6, 5.4, -1.5, 1.5, 0, 6.6, (x, y, z) => { const w = x > 2.6 ? 1.35 * Math.sqrt(Math.max(0, 1 - ((x - 2.6) / 2.8) ** 2)) : x < -1.4 ? 1.35 * clamp((x + 5.8) / 4.4, .16, 1) : 1.35; return Math.abs(y) <= w && z <= (x < -2.4 ? 5 : 6.4); }, (x, y) => skin(x + 30, y));
  A.paint(-5.4, 5, -1.5, 1.5, (x, y, c) => Math.abs(y) > .95 ? cmix(c, SUBC.steel, .3) : c);
  A.fill(.9, 3.5, -.8, .8, 5, 6.7, null, SUBC.well).bar(3.5, 3.9, -.9, .9, 6, 7, SUBC.glass);
  A.dome(-.2, 0, .42, .42, 6, 10.6, SUBC.steel).dome(-1.3, 0, .42, .42, 6, 9.8, SUBC.steel).dome(-2.6, .2, .6, .6, 5, 8.8, SUBC.rub).box(-4, -3.3, -.9, .9, 7.4, 8, SUBC.radar).box(-3.9, -3.4, -.3, .3, 4.8, 7.6, SUBC.steel);
  if (vxClose()) A.crew(2.6, -.36, .28, SUBC.rubD).crew(1.6, .36, .28, SUBC.rubD);
  return A.V;
}

// ------------------------------------ the destroyer's helicopter ------------------------------------
/* SH-2F Seasprite: USS Caron sailed with HSL-34's in 1985. Rotor 13.4 m; from the shaft 9.3 m back to the reach of the tail rotor. The body is
   put at 12.2 m by 3.7 over its wheel housings. Same scale as the other helicopters; sh2Scaled (07zzn_whiskey.js) shrinks it on the deck */
const SH2_PX = 2.9, SH2C = { g: rgba(168, 176, 180), g2: rgba(146, 155, 160), w: rgba(212, 216, 214), d: rgba(92, 100, 106), k: rgba(40, 44, 48), y: rgba(222, 184, 52), r: rgba(190, 58, 46), o: rgba(218, 112, 40) };
function airSH2() {
  const A = new Air(14, 6, 7, 99, 1, SH2_PX), g = airGrey(SH2C.g, 341, 1.4, 1.2);
  A.body([[-6.1, .16, 1.9, 2.4], [-3.6, .34, 1.5, 2.6], [-1.6, .66, .9, 2.8], [0, 1, .5, 2.9], [3, 1.06, .4, 2.9], [4.5, 1, .45, 2.5], [5.6, .66, .6, 1.8], [6.1, .3, .8, 1.4]], g, 0, 2.7);
  A.dome(4.4, 0, .75, .7, .1, .8, SH2C.d);   // the radar under the chin
  /* two T58s high on either side of the mast, intakes forward, pipes aft; the gearbox fairing between them */
  A.body([[-.4, .3, 2.7, 3.4], [.8, .62, 2.7, 3.9], [3, .6, 2.7, 3.9], [3.9, .2, 2.7, 3.2]], g, 0, 2.6); A.pair(1, [[.2, .3, 2.2, 2.9], [.8, .38, 2.1, 3], [2.8, .4, 2.1, 3], [3.2, .3, 2.2, 2.9]], SH2C.g2);
  for (const s of [-1, 1]) A.box(2.9, 3.35, s - .27, s + .27, 2.3, 2.9, SH2C.k).box(-.1, .5, s - .24, s + .24, 2.35, 2.95, AIRC.burnD).soot(0, -1.6, s * .8, .5, .35);
  /* glass: the big rounded windscreen, a pillar down the middle, doors' windows, the roof lights */
  A.paint(4, 5.55, -1, 1, (x, y) => Math.abs(y) < .09 || Math.abs(x - 4.45) < .08 ? SH2C.d : y < -.2 && y > -.55 && x > 4.6 ? AIRC.glint : AIRC.glass);
  /* wheel housings, stub racks: a Mk 46 on the left, the striped magnetic bird on the right */
  for (const s of [-1, 1]) A.box(1.2, 2.8, s * 1.42 - .4, s * 1.42 + .4, .5, 1.1, SH2C.g2).box(1.5, 2.3, s * 1.62 - .22, s * 1.62 + .22, 0, .75, SH2C.k);
  A.body([[-.9, .1, .3, .6], [-.6, .2, .2, .7], [1.6, .2, .2, .7], [1.9, .1, .3, .6]], x => x > 1.2 ? SH2C.o : SH2C.d, -1.3); A.body([[-1.2, .1, .5, .9], [-.8, .24, .4, 1], [.5, .24, .4, 1], [.8, .1, .5, .9]], x => Math.floor((x + 9) * 1.7) & 1 ? SH2C.y : SH2C.r, 1.3);
  /* tail: a low tailplane, the fin swept up, the rotor's gearbox on its left */
  A.wing([[-3.9, .2], [-4.2, 1.6], [-5, 1.6], [-5.1, .2]], 2.2, .22, g).fin(-4.7, -5.9, -5.6, -6.15, 0, 2, 4.2, g, 0, .3).box(-5.8, -5.3, -.45, 0, 3.6, 4.1, SH2C.d).box(-3.4, -2.9, -.2, .2, .7, 1.4, SH2C.k);
  A.usaf(.4, .55, .3, SH2C.d).seam(-1.4, 0, -1.4, .7, .2).seam(3.6, 0, 3.6, 1, .16);
  A.paint(1.7, 1.98, -1.9, -1.62, () => SH2C.r).paint(1.7, 1.98, 1.62, 1.9, () => rgba(60, 170, 90));   // steaming lights on the housings
  for (const s of [-1, 1]) A.paint(.7, 2.95, s * .86 - .08, s * .86 + .08, () => SH2C.w).paint(.4, 3, Math.min(s * .4, s * .54), Math.max(s * .4, s * .54), () => SH2C.d);   // the engine pods: lit along the top, dark in the gap beside the gearbox
  A.paint(5.55, 6.1, -.45, .45, () => SH2C.k);   // black against glare, ahead of the windscreen
  A.paint(-1.6, 3.8, -.3, .3, (x, y, c) => cmix(c, SH2C.w, .5)).box(1.55, 2.05, -.25, .25, 3.8, 4.4, SH2C.k);   // walkway along the top, the mast
  for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) A.paint(-.75 + i * .36, -.55 + i * .36, -1.02 + j * .22, -.9 + j * .22, () => SH2C.k);   // the sonobuoy tubes on the left side
  A.seam(.9, -1, .9, 1, .2).seam(-1.4, -.7, -1.4, .7, .24).seam(-3.4, -.4, -3.4, .4, .2);
  A.paint(-2.9, -2.3, -.5, .5, () => SH2C.r);   // the squadron's band round the boom
  if (vxClose()) A.crew(4.2, -.5, .22, SH2C.w).crew(4.2, .5, .22, SH2C.w);
  return A.V;
}
