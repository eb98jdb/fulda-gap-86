// ---------------------------------------------------------------------------
// BLOCK MODELS OF THE LUN AND ITS MISSILE (30 Dec 2026, 07zzk_lun.js). One art pixel is one metre, nose to the right, middle at 0, 0.
// Known: 73.8 m long, 44 m across the wing, 19.2 m high, wing 550 m2, tailplane 227 m2, eight NK-87 in fours either side just behind
// the cockpit, six 3M80 Moskit containers in three pairs along its back, a twin 23 mm turret under the first pair and another in the tail.
// Plan shape from the three-view drawing on airwar.ru: the tailplane is as wide as the wing, the wing's front edge is straight.
// Estimated: hull 5.2 m wide.
// ---------------------------------------------------------------------------
const LUNC = { top: rgba(166, 176, 180), side: rgba(140, 151, 157), low: rgba(104, 116, 124), dk: rgba(66, 74, 80), seam: rgba(112, 122, 128), box: rgba(150, 160, 160), boxD: rgba(118, 128, 130), lid: rgba(196, 200, 192), shield: rgba(92, 88, 82), scorch: rgba(56, 52, 48), glass: rgba(40, 60, 76), glint: rgba(140, 186, 204), radome: rgba(180, 182, 170), warn: rgba(190, 66, 48), wet: rgba(182, 194, 200) };
const LUN_BOX = [[11.9, 21.4], [.9, 10.4], [-11.1, -1.6]];   // each pair of containers, back end and front end
const LUN_RISE = .22, LUN_GUN = [[23.4, 0], [-29, 0]];   // the containers tilt up toward the nose; the two gun turrets
function airLun() {
  const A = new Air(78, 48, 21, 99, 1, SHIP_PX).bend('lun'), g = airGrey(LUNC.top, 71, 5, 3.2), g2 = airGrey(LUNC.side, 72, 6, 4), z = (x, y, k) => k < 3 ? LUNC.low : k < 6 ? g2(x, y) : g(x, y);
  /* the hull of a flying boat: deep, slab-sided, a planing bow with a spray chine, sweeping up to the tail */
  A.body([[-29, .5, 6.6, 8.6], [-25, 1.4, 4.6, 8.9], [-17, 2.2, 2.2, 9], [-8, 2.55, .6, 9.2], [12, 2.6, .4, 9.2], [26, 2.5, .6, 9.2], [30, 2.1, 1.2, 8.4], [34, 1.4, 2, 6.4], [36.9, .35, 3, 4.6]], z, 0, 3.4);
  A.fill(14, 34, -2.8, 2.8, 2.2, 2.9, (x, y) => Math.abs(y) < 2.8 - Math.max(0, x - 23) * .15, LUNC.dk);
  /* wing: short, broad, square at the ends, on plates that reach down to the water */
  A.wing([[8.4, 2], [8.6, 20.8], [-.9, 20.8], [-6, 2]], 4.4, 1.2, g).wing([[10.4, 20.4], [9.4, 21.3], [-2.2, 21.3], [-2.4, 20.4]], .4, 5.6, g2);
  A.pair(20.9, [[-2.7, .2, 0, 2], [-1, .6, 0, 2.6], [9.6, .6, 0, 2.6], [12.4, .2, .8, 2]], LUNC.low);
  /* the engines: two rows of four on a stub plane behind the cockpit */
  A.wing([[26.8, 2], [26.6, 10.5], [22, 10.5], [21.8, 2]], 7.6, 1, g2);
  for (const y of [3.45, 5.55, 7.65, 9.75]) {
    A.pair(y, [[20.8, .7, 7.4, 9], [22, .9, 7, 9.4], [24, 1.02, 6.9, 9.6], [27.2, 1.02, 6.9, 9.6], [28.2, .94, 7, 9.5]], g, 2.4);
    for (const s of [-1, 1]) A.fill(27.3, 28.25, s * y - 1.1, s * y + 1.1, 6.9, 9.7, (a, b, k) => { const q = Math.hypot(b - s * y, k - 8.25); return q < 1.16 && q > .8; }, rgba(206, 210, 208)).fill(27.7, 28.4, s * y - .78, s * y + .78, 7.2, 9.3, (a, b, k) => Math.hypot(b - s * y, k - 8.25) < .8, AIRC.black).fill(19.9, 21, s * y - .7, s * y + .7, 7.5, 8.9, (a, b, k) => Math.hypot(b - s * y, k - 8.2) < .68, a => a < 20.2 ? AIRC.black : AIRC.burnD);
  }
  (A.V.pipes = A.V.pipes || []).push(...[3.45, 5.55, 7.65, 9.75].flatMap(y => [[19.8, y, .6], [19.8, -y, .6]]).map(p => p.map(v => v * SHIP_PX)));
  /* flight deck: a stepped cabin with a band of windows, the radar's pale nose below it */
  A.body([[25.2, 1.3, 8, 10], [27.4, 1.8, 8, 11], [30.8, 1.7, 7.6, 10.6], [32.4, 1.2, 7, 9]], g, 0, 3).fill(30.4, 32.5, -1.6, 1.6, 8.6, 10.8, (x, y, k) => k < 10.7 - (x - 30.4) * .8 && Math.abs(y) < 1.6 - (x - 30.4) * .2, (x, y) => Math.abs(Math.abs(y) - .55) < .14 || Math.abs(Math.abs(y) - 1.35) < .1 ? LUNC.dk : y < -.1 && x > 31 ? LUNC.glint : LUNC.glass);
  A.dome(34.4, 0, 1.8, 1, 4.6, 7, LUNC.radome);
  /* three pairs of Moskit containers, tilted up toward the nose; behind each the scorched plates that take the blast of the motors */
  LUN_BOX.forEach(([a, b], i) => {
    A.box(a - 3.4, a + .4, -2.2, 2.2, 9, 9.35, (x, y) => vnoise(x * .9, y * .9, 73 + i) > .52 ? LUNC.scorch : LUNC.shield);
    for (const s of [-1, 1]) {
      const y0 = s * 1.22;
      A.fill(a, b, y0 - 1, y0 + 1, 9, 14.4, (x, y, k) => { const c = 10.3 + (x - a) * LUN_RISE; return Math.abs(k - c) < 1.08 && Math.abs(y - y0) < 1 && Math.abs(k - c) + Math.abs(y - y0) < 1.75; }, (x, y) => { const v = Math.abs(y - y0), u = x - a; return x > b - .5 ? LUNC.lid : x > b - .8 ? LUNC.dk : Math.abs(u % 2.4 - 1.2) < .17 ? LUNC.dk : u < .5 ? LUNC.dk : v < .16 ? clight(LUNC.box, .12) : v > .7 ? LUNC.boxD : vnoise(x * .5, y * 1.8, 90 + i) > .66 ? cdark(LUNC.box, .07) : LUNC.box; });
      A.box(a + 6.4, a + 7.2, y0 - .4, y0 + .4, 9, 11, LUNC.dk).bar(b - 1.1, b - .5, y0 - s * 1.06 - .12, y0 - s * 1.06 + .12, 11, 13, LUNC.warn);   // the strut that holds it up
    }
  });
  /* gun turrets: two 23 mm barrels each */
  A.dome(23.4, 0, 1, 1, 9.2, 10.6, LUNC.dk).bar(23.8, 25.8, -.4, -.16, 9.9, 10.2, AIRC.black).bar(23.8, 25.8, .16, .4, 9.9, 10.2, AIRC.black);
  A.dome(-29, 0, .9, .9, 6.6, 9, LUNC.dk).bar(-31.6, -29.6, -.5, -.12, 7.5, 7.95, AIRC.black).bar(-31.6, -29.6, .12, .5, 7.5, 7.95, AIRC.black);
  /* the tail: a swept fin and, on top of it, a tailplane as wide as an airliner's wing; the radar in the bullet at its front */
  A.dome(-16.8, 0, 3.8, 1.9, 9, 14.6, LUNC.radome).fin(-13, -26, -21.6, -31, 0, 8.6, 17.6, g2, 0, 1.4).wing([[-22.6, 0], [-31.9, 21.6], [-33.2, 22.1], [-36.6, 22.1], [-30.6, 0]], 17.6, 1, g);
  A.body([[-28, .5, 16.8, 18.9], [-26, 1, 16.4, 19.2], [-22, 1, 16.4, 19.2], [-20.4, .5, 17, 18.6]], LUNC.radome);
  /* what makes it a thing people walk on: panel lines, flaps, elevators, hatches, portholes, walkways, salt */
  const hinge = y => -3.4 + (Math.abs(y) - 2) * .255, edge = y => -6 + (Math.abs(y) - 2) * .27, elev = y => -28.6 - Math.abs(y) * .285;   // where flaps and elevators are hung, and the wing's back edge
  A.seam(hinge(2.6), 2.6, hinge(20.4), 20.4, .24).seam(7, 3, 7.2, 20.4, .12); for (const y of [5.6, 8.9, 12.1, 15.2, 18.3]) A.seam(hinge(y), y, edge(y), y, .24); for (const y of [7, 13.2]) A.seam(7, y, hinge(y), y, .1);
  A.seam(elev(.8), .8, elev(21.8), 21.8, .26); for (const y of [5.4, 10.6, 14.8, 18.8]) A.seam(elev(y), y, -30.6 - y * .27, y, .22);
  for (const y of [4.5, 6.6, 8.7]) A.seam(22, y, 26.6, y, .3); for (const x of [23, 25.8]) A.seam(x, 2.8, x, 10.5, .2);
  for (const [x, w] of [[11.1, 1.1], [-.4, 1.1], [-13.2, 1.1]]) A.door(x - w / 2, x + w / 2, .1, w / 2 + .1, .34);
  A.paint(-14, 19, -2.6, 2.6, (x, y) => Math.abs(Math.abs(y) - 2.36) < .2 && ((x + 40) % 2.6) < .5 ? LUNC.glass : 0);
  for (const y of [3.45, 5.55, 7.65, 9.75]) A.paint(19.6, 28.2, y - 1.05, y + 1.05, (x, Y, c) => Math.abs(x - 24.6) < .13 ? cdark(c, .3) : x < 22 ? cmix(c, LUNC.scorch, .3 + (22 - x) * .12) : 0).paint(19.6, 28.2, -y - 1.05, -y + 1.05, (x, Y, c) => Math.abs(x - 24.6) < .13 ? cdark(c, .3) : x < 22 ? cmix(c, LUNC.scorch, .3 + (22 - x) * .12) : 0);
  /* the flaps and elevators a shade paler than the wing, dark walkways along the spar, runs of rust and salt drawn back by the wind */
  for (const s of [-1, 1]) {
    A.paint(-6.4, 2, s > 0 ? 3 : -20.3, s > 0 ? 20.3 : -3, (x, y, c) => x < hinge(y) ? clight(c, .1) : 0).paint(-37, -28, s > 0 ? 1.2 : -21.8, s > 0 ? 21.8 : -1.2, (x, y, c) => x < elev(y) ? clight(c, .08) : 0);
    A.paint(3.4, 4.3, s > 0 ? 3 : -20.3, s > 0 ? 20.3 : -3, (x, y, c) => cmix(c, LUNC.dk, .42));
    A.paint(-6, 8.4, s > 0 ? 3 : -20.4, s > 0 ? 20.4 : -3, (x, y, c) => { const n = vnoise(x * .16 + 9, y * 2.1 + 40, 78); return n > .74 ? cmix(c, rgba(132, 112, 92), (n - .74) * 1.5) : n < .2 ? cdark(c, (.2 - n) * .9) : 0; });
  }
  A.paint(-26, 36, -2.7, 2.7, (x, y, c) => { const n = vnoise(x * .2 + 5, y * 2.4 + 30, 79); return Math.abs(y) > 1.95 && n > .6 ? cmix(c, rgba(122, 96, 76), (n - .6) * 1.4) : 0; });
  A.dash(7, 3.2, -3.2, 3.2, LUNC.warn).nav(4, 21).glow(27.4, 29.2, 1.2).soot(19.6, 11, 6.6, 3.8, .3);
  for (const s of [-1, 1]) A.paint(-2.6, 10.4, s > 0 ? 19.4 : -21.4, s > 0 ? 21.4 : -19.4, (x, y, c) => vnoise(x * .7, y * 1.3, 77) > .62 ? cmix(c, LUNC.wet, .5) : 0);
  if (vxClose()) {   // from close above: riveted flap hinges, grab rails, aerials, the men's hatches with their wheels
    for (const s of [-1, 1]) { for (let y = 3.6; y < 20.4; y += 2.1) A.box(hinge(y) - .35, hinge(y) + .35, s * y - .12, s * y + .12, 5.6, 5.85, LUNC.dk); for (let x = -12; x < 12; x += 1.5) A.box(x - .15, x + .3, s * 2.36 - .2, s * 2.36 + .2, 9, 9.7, LUNC.dk); A.box(-12, 12, s * 2.36 - .2, s * 2.36 + .2, 9.4, 9.9, LUNC.dk); }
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
