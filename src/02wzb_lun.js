// ---------------------------------------------------------------------------
// BLOCK MODELS OF THE LUN AND ITS MISSILE (30 Dec 2026, 07zzk_lun.js). One art pixel is one metre, nose to the right, middle at 0, 0.
// Known: 73.8 m long, 44 m across the wing, 19.2 m high, wing 550 m2, tailplane 227 m2, eight NK-87 in fours either side just behind
// the cockpit, six 3M80 Moskit containers in three pairs along its back, a twin 23 mm turret under the first pair and another in the tail.
// Estimated: hull 6.5 m wide, tailplane 28.4 m across (from its area and photographs).
// ---------------------------------------------------------------------------
const LUNC = { top: rgba(166, 176, 180), side: rgba(140, 151, 157), low: rgba(104, 116, 124), dk: rgba(66, 74, 80), seam: rgba(112, 122, 128), box: rgba(150, 160, 160), boxD: rgba(118, 128, 130), lid: rgba(196, 200, 192), shield: rgba(92, 88, 82), scorch: rgba(56, 52, 48), glass: rgba(40, 60, 76), glint: rgba(140, 186, 204), radome: rgba(180, 182, 170), warn: rgba(190, 66, 48), wet: rgba(182, 194, 200) };
const LUN_BOX = [[12, 21.6], [-.6, 9], [-13.2, -3.6]];   // each pair of containers, back end and front end
const LUN_RISE = .22, LUN_GUN = [[23.6, 0], [-34.2, 0]];   // the containers tilt up toward the nose; the two gun turrets
function airLun() {
  const A = new Air(78, 48, 21).bend('lun'), g = airGrey(LUNC.top, 71, 5, 3.2), g2 = airGrey(LUNC.side, 72, 6, 4), z = (x, y, k) => k < 3 ? LUNC.low : k < 6 ? g2(x, y) : g(x, y);
  /* the hull of a flying boat: deep, slab-sided, a planing bow with a spray chine, sweeping up to the tail */
  A.body([[-35.6, .5, 6.6, 8.6], [-31, 1.3, 4.6, 8.9], [-22, 2.4, 2.2, 9], [-10, 3.2, .6, 9.2], [12, 3.25, .4, 9.2], [24, 3.15, .6, 9.2], [30, 2.6, 1.2, 8.4], [34.4, 1.6, 2, 6.4], [36.9, .4, 3, 4.6]], z, 0, 3.4);
  A.fill(14, 34, -3.9, 3.9, 2.2, 2.9, (x, y) => Math.abs(y) < 3.9 - Math.max(0, x - 23) * .2, LUNC.dk);
  /* wing: short, broad, square at the ends, on plates that reach down to the water */
  A.wing([[7, 2], [2.4, 22], [-6.8, 22], [-9, 2]], 4.4, 1.2, g).wing([[4.6, 21.2], [3.4, 22], [-7.6, 22], [-7.8, 21.2]], .4, 5.6, g2);
  A.pair(21.6, [[-8, .2, 0, 2], [-6, .8, 0, 2.6], [2.6, .8, 0, 2.6], [5, .2, .8, 2]], LUNC.low);
  /* the engines: two rows of four on a stub plane behind the cockpit */
  A.wing([[25, 2], [24.6, 12.4], [18.4, 12.4], [18, 2]], 7.6, 1, g2);
  for (const y of [4.7, 6.95, 9.2, 11.45]) {
    A.pair(y, [[16.6, .72, 7.4, 9], [18.4, .95, 7, 9.4], [22, 1.08, 6.9, 9.6], [26, 1.08, 6.9, 9.6], [27, .98, 7, 9.5]], g, 2.4);
    for (const s of [-1, 1]) A.fill(26.1, 27.05, s * y - 1.1, s * y + 1.1, 6.9, 9.7, (a, b, k) => { const q = Math.hypot(b - s * y, k - 8.25); return q < 1.16 && q > .8; }, rgba(206, 210, 208)).fill(26.5, 27.2, s * y - .78, s * y + .78, 7.2, 9.3, (a, b, k) => Math.hypot(b - s * y, k - 8.25) < .8, AIRC.black).fill(15.7, 16.8, s * y - .7, s * y + .7, 7.5, 8.9, (a, b, k) => Math.hypot(b - s * y, k - 8.2) < .68, a => a < 16 ? AIRC.black : AIRC.burnD);
  }
  (A.V.pipes = A.V.pipes || []).push(...[4.7, 6.95, 9.2, 11.45].flatMap(y => [[15.6, y, .6], [15.6, -y, .6]]));
  /* flight deck: a stepped cabin with a band of windows, the radar's pale nose below it */
  A.body([[24.4, 1.4, 8, 10], [26.6, 2, 8, 11], [30, 1.9, 7.6, 10.6], [31.6, 1.4, 7, 9]], g, 0, 3).fill(29.6, 31.7, -1.8, 1.8, 8.6, 10.8, (x, y, k) => k < 10.7 - (x - 29.6) * .8 && Math.abs(y) < 1.8 - (x - 29.6) * .2, (x, y) => Math.abs(Math.abs(y) - .6) < .14 || Math.abs(Math.abs(y) - 1.5) < .1 ? LUNC.dk : y < -.1 && x > 30.2 ? LUNC.glint : LUNC.glass);
  A.dome(34.2, 0, 1.9, 1.2, 4.6, 7, LUNC.radome);
  /* three pairs of Moskit containers, tilted up toward the nose; behind each the scorched plates that take the blast of the motors */
  LUN_BOX.forEach(([a, b], i) => {
    A.box(a - 3.4, a + .4, -2.5, 2.5, 9, 9.35, (x, y) => vnoise(x * .9, y * .9, 73 + i) > .52 ? LUNC.scorch : LUNC.shield);
    for (const s of [-1, 1]) {
      const y0 = s * 1.36;
      A.fill(a, b, y0 - 1.12, y0 + 1.12, 9, 14.4, (x, y, k) => { const c = 10.3 + (x - a) * LUN_RISE; return Math.abs(k - c) < 1.08 && Math.abs(y - y0) < 1.12 && Math.abs(k - c) + Math.abs(y - y0) < 1.85; }, (x, y) => { const v = Math.abs(y - y0), u = x - a; return x > b - .5 ? LUNC.lid : x > b - .8 ? LUNC.dk : Math.abs(u % 2.4 - 1.2) < .17 ? LUNC.dk : u < .5 ? LUNC.dk : v < .16 ? clight(LUNC.box, .12) : v > .8 ? LUNC.boxD : vnoise(x * .5, y * 1.8, 90 + i) > .66 ? cdark(LUNC.box, .07) : LUNC.box; });
      A.box(a + 6.4, a + 7.2, y0 - .4, y0 + .4, 9, 11, LUNC.dk).box(b - 1.1, b - .5, y0 - s * 1.2 - .12, y0 - s * 1.2 + .12, 11, 13, LUNC.warn);   // the strut that holds it up
    }
  });
  /* gun turrets: two 23 mm barrels each */
  A.dome(23.6, 0, 1, 1, 9.2, 10.6, LUNC.dk).box(24, 26, -.4, -.16, 9.9, 10.2, AIRC.black).box(24, 26, .16, .4, 9.9, 10.2, AIRC.black);
  A.dome(-34.2, 0, .9, .9, 6.6, 9, LUNC.dk).box(-36.6, -34.6, -.5, -.12, 7.5, 7.95, AIRC.black).box(-36.6, -34.6, .12, .5, 7.5, 7.95, AIRC.black);
  /* the tail: a swept fin and, on top of it, a tailplane as wide as an airliner's wing; the radar in the bullet at its front */
  A.fin(-19, -31.4, -25, -34, 0, 8.6, 17.6, g2, 0, 1.4).wing([[-24.6, 0], [-31, 14.2], [-36.9, 14.2], [-34.6, 0]], 17.6, 1, g);
  A.body([[-28, .7, 16.8, 18.9], [-24, .95, 16.4, 19.2], [-22.2, .5, 17, 18.6]], LUNC.radome);
  /* what makes it a thing people walk on: panel lines, flaps, elevators, hatches, portholes, walkways, salt */
  A.seam(-5.4, 2.6, -4.6, 21, .24).seam(5, 3, 1, 21, .12); for (const y of [5.6, 8.9, 12.1, 15.2, 18.3]) A.seam(-5.1, y, -8.6, y, .24); for (const y of [7, 14]) A.seam(5, y, -5, y, .1);
  A.seam(-31.8, .8, -35.2, 14, .26); for (const y of [3.6, 7.2, 10.8]) A.seam(-32.6, y, -36, y, .22);
  for (const y of [5.82, 8.08, 10.32]) A.seam(18, y, 25.6, y, .3); for (const x of [20, 24.4]) A.seam(x, 3.8, x, 12.4, .2);
  for (const [x, w] of [[10.4, 1.1], [-2.2, 1.1], [-15.6, 1.1], [-20, .9]]) A.door(x - w / 2, x + w / 2, .1, w / 2 + .1, .34);
  A.paint(-14, 14, -3.3, 3.3, (x, y) => Math.abs(Math.abs(y) - 2.9) < .22 && ((x + 40) % 2.6) < .5 ? LUNC.glass : 0);
  for (const y of [4.7, 6.95, 9.2, 11.45]) A.paint(15.4, 27, y - 1.1, y + 1.1, (x, Y, c) => Math.abs(x - 21.8) < .13 ? cdark(c, .3) : x < 18.6 ? cmix(c, LUNC.scorch, .3 + (18.6 - x) * .08) : 0).paint(15.4, 27, -y - 1.1, -y + 1.1, (x, Y, c) => Math.abs(x - 21.8) < .13 ? cdark(c, .3) : x < 18.6 ? cmix(c, LUNC.scorch, .3 + (18.6 - x) * .08) : 0);
  /* the flaps and elevators a shade paler than the wing, dark walkways along the spar, runs of rust and salt drawn back by the wind */
  for (const s of [-1, 1]) {
    A.paint(-9, -5.1, s > 0 ? 3.4 : -20.9, s > 0 ? 20.9 : -3.4, (x, y, c) => clight(c, .1)).paint(-37, -31, s > 0 ? 1 : -14.1, s > 0 ? 14.1 : -1, (x, y, c) => x < -32.6 - Math.abs(y) * .24 ? clight(c, .08) : 0);
    A.paint(1, 1.9, s > 0 ? 3.5 : -20.6, s > 0 ? 20.6 : -3.5, (x, y, c) => cmix(c, LUNC.dk, .42));
    A.paint(-8.6, 6, s > 0 ? 3.6 : -21, s > 0 ? 21 : -3.6, (x, y, c) => { const n = vnoise(x * .16 + 9, y * 2.1 + 40, 78); return n > .74 ? cmix(c, rgba(132, 112, 92), (n - .74) * 1.5) : n < .2 ? cdark(c, (.2 - n) * .9) : 0; });
  }
  A.paint(-33, 36, -3.3, 3.3, (x, y, c) => { const n = vnoise(x * .2 + 5, y * 2.4 + 30, 79); return Math.abs(y) > 2.45 && n > .6 ? cmix(c, rgba(122, 96, 76), (n - .6) * 1.4) : 0; });
  A.dash(4.6, 3.6, -4.6, 3.6, LUNC.warn).nav(-1, 21.7).glow(26.6, 28.4, 1.2).soot(15.4, 7, 8, 4.2, .3).soot(-30, -35, 0, 1.2, .3);
  for (const s of [-1, 1]) A.paint(-8.4, 4.4, s > 0 ? 20 : -22, s > 0 ? 22 : -20, (x, y, c) => vnoise(x * .7, y * 1.3, 77) > .62 ? cmix(c, LUNC.wet, .5) : 0);
  if (vxClose()) {   // from close above: riveted flap hinges, grab rails, aerials, the men's hatches with their wheels
    for (const s of [-1, 1]) { for (let y = 4; y < 21; y += 2.1) A.box(-5.6, -4.9, s * y - .12, s * y + .12, 5.6, 5.85, LUNC.dk); for (let x = -12; x < 12; x += 1.5) A.box(x - .15, x + .3, s * 2.62 - .2, s * 2.62 + .2, 9, 9.7, LUNC.dk); A.box(-12, 12, s * 2.62 - .2, s * 2.62 + .2, 9.4, 9.9, LUNC.dk); }
    for (const [x, y] of [[10.4, .3], [-2.2, .3], [-15.6, .3]]) A.box(x - .4, x + .4, y - .06, y + .06, 9.2, 9.6, LUNC.dk).box(x - .06, x + .06, y - .4, y + .4, 9.2, 9.6, LUNC.dk);
    A.box(27, 27.14, -.07, .07, 11, 14, LUNC.dk).box(-18, -17.86, -.07, .07, 9, 12, LUNC.dk).crew(30, -1, .32, AIRC.dk).crew(30, 1, .32, AIRC.dk);
  }
  return A.V;
}
/* 3M80 Moskit: 9.4 m, a pointed ramjet with four side intakes and folding wings in an X */
function airMoskit() {
  const A = new Air(12, 5, 5), c = rgba(206, 208, 198), d = rgba(120, 126, 126);
  A.body([[-4.7, .36, 1.6, 2.4], [-3, .4, 1.6, 2.4], [2.6, .38, 1.6, 2.4], [4.7, .05, 1.95, 2.05]], (x) => x > 2.5 ? rgba(176, 60, 46) : c);
  for (const s of [-1, 1]) A.box(-3.6, .9, s * .52 - .16, s * .52 + .16, 1.8, 2.3, d).box(.8, 1.1, s * .52 - .16, s * .52 + .16, 1.8, 2.3, AIRC.black);
  return A.wing([[-.2, .4], [-1.4, 1.05], [-2.4, 1.05], [-2.4, .4]], 2, .2, d).wing([[-3.4, .4], [-4.1, .8], [-4.7, .8], [-4.7, .4]], 2, .2, d).V;
}
/* three metres above the water with twenty-two of wing on each side: it can lean only a little */
const LUN_BANK = [0, .07, .14, -.07, -.14];
function lunInstall() {
  const Ks = {}, hull = () => { const h = vxSet(p => { const q = Math.round(p * 5), g = vxK(); if (!q) return airLun(); const K = Ks[g] || (Ks[g] = vxSkin(vxWorn(airLun(), 'air'))); return vxRoll(K, LUN_BANK[q], .05); }, 5, { shadowA: 90, soft: 2, fin: 'air' }); h.bank = true; return h; };
  const K = KEPT.lun = KEPT.lun || { hull: hull(), wreck: ruinSet(airLun, { kind: 'plane' }), shot: vxSet(airMoskit, 1, { fin: 'air' }) };
  SPR.lun = { hull: K.hull, wreck: K.wreck }; SPR.moskit = K.shot;
}
