// ---------------------------------------------------------------------------
// BLOCK MODELS, ships (23 Dec 2026), with the tools of 02z_air.js: art pixels, bow to the right, middle at 0, 0. The
// gun houses are models of their own that train; their barrels are drawn live (drawMount) so they recoil.
// ---------------------------------------------------------------------------
const SHC = { hull: rgba(126, 134, 140), deck: rgba(86, 93, 98), deckD: rgba(74, 81, 86), sup: rgba(180, 188, 194), supD: rgba(126, 134, 140), dk: rgba(42, 46, 50), black: rgba(20, 22, 24), white: rgba(228, 230, 226), yel: rgba(216, 192, 64), win: rgba(30, 42, 52), raft: rgba(222, 222, 212), teak: rgba(134, 116, 86), box: rgba(92, 100, 106), od: rgba(78, 90, 60), rust: rgba(120, 82, 58) };
/* a hull: pointed bow with a little flare, square stern; deck colour inside a bulwark */
function shipHull(A, x0, x1, hw, bow, z, hull, deck, half) {
  const w = half || (x => hw * (x < bow ? 1 - Math.max(0, (x0 + 6 - x) / 6) * .12 : Math.pow(Math.max(0, 1 - ((x - bow) / (x1 - bow)) ** 1.7), .8))), sh = x => z + Math.max(0, x - bow) / (x1 - bow) * 1.3;   // sheer: the bow rides higher
  A.fill(x0, x1, -hw, hw, 0, z + 1.6, (x, y, k) => Math.abs(y) <= w(x) && k <= sh(x) + (Math.abs(y) > w(x) - .45 ? .35 : 0), (x, y, k) => Math.abs(y) > w(x) - .45 ? hull : deck(x, y)); return A;
}
const shipDeck = (c, sd) => (x, y) => { const h = hash2(Math.floor((x + 200) * 1.2), Math.floor((y + 50) * 1.2), sd); return Math.abs((x + 200) % 7) < .3 ? cdark(c, .08) : h > .92 ? cdark(c, .07) : h < .05 ? clight(c, .06) : c; };
/* a deckhouse with a lit forward edge, portholes along the sides and a doorway or two */
function shipHouse(A, x0, x1, y0, y1, z0, z1, c = SHC.sup) { A.box(x0, x1, y0, y1, z0, z1, c); A.paint(x0, x1, y0, y1, (x, y, k) => Math.min(x - x0, x1 - x, y - y0, y1 - y) < .35 ? cdark(k, .16) : (Math.floor((x - x0) / 3.2) % 2 === 0 && Math.abs((x - x0) % 3.2) < .3) ? cdark(k, .1) : 0); return A; }
function shipFunnel(A, x, y, rx, ry, z0, z1) { A.fill(x - rx, x + rx, y - ry, y + ry, z0, z1, (a, b) => ((a - x) / rx) ** 2 + ((b - y) / ry) ** 2 <= 1, SHC.supD).fill(x - rx, x + rx, y - ry, y + ry, z1, z1 + .4, (a, b) => { const q = ((a - x) / rx) ** 2 + ((b - y) / ry) ** 2; return q <= 1; }, (a, b) => { const q = ((a - x) / rx) ** 2 + ((b - y) / ry) ** 2; return q > .72 ? SHC.dk : Math.abs((a - x) % 1.3) < .3 ? SHC.dk : SHC.black; }); return A; }
/* a lattice mast with its yard; the search radar on top is a model of its own that turns (shipAerial, SHIP_AERIALS) */
function shipMast(A, x, y, z, yard) { A.box(x - .5, x + .5, y - .5, y + .5, z - 6, z, SHC.dk); for (const o of [-1.4, 1.4]) A.box(x + o - .2, x + o + .2, y - .3, y + .3, z - 6, z - 1.6, SHC.dk); A.box(x - .2, x + .2, y - yard, y + yard, z - 1, z - .4, SHC.dk); return A.box(x - .5, x + .5, y - .5, y + .5, z, z + .5, SHC.box); }
/* a search aerial facing right: a curved lattice reflector w to each side, its feed horn out in front on an arm */
const shipAerial = w => () => { const A = new Air(w * 2 + 3, w * 2 + 3, 20), q = y => -.75 + (y / w) ** 2 * w * .3;
  A.box(-.45, .45, -.45, .45, 13, 14.6, SHC.dk).box(-.6, 1.5, -.16, .16, 14, 14.4, SHC.dk).box(1.2, 1.7, -.3, .3, 14, 14.8, SHC.box);
  A.fill(-1.2, w, -w, w, 14.2, 16, (x, y) => Math.abs(x - q(y)) < .48, (x, y) => Math.abs(y) > w - .4 || x - q(y) > .24 ? SHC.white : Math.abs((y + 50) % 1.1) < .36 ? SHC.dk : SHC.sup); return A.V; };
/* where each ship carries its aerials: [x, y, picture, radians a second] */
const SHIP_AERIALS = { dd: [[-3, 0, 'aerM', 1.3], [8.4, 0, 'aerS', 2.4]], bb: [[5, 0, 'aerL', .9]], lha: [[13.6, 5.4, 'aerM', 1.1], [18, 5.4, 'aerS', 2.2]], lst: [[3, 0, 'aerS', 1.8]] };
/* one naval gun barrel, pointing right from the middle of its mount: a thick jacket (in a canvas boot on the sixteen-inch), a taper and a swollen muzzle */
const shipBarrel = (front, L, r, boot) => () => { const e = front + L, A = new Air(e * 2 + 2, 5, 6), R = x => x < front + 1.4 && boot ? r * 1.7 : x > e - .7 ? r * 1.12 : r * (1.25 - .4 * Math.max(0, x - front) / L);
  A.fill(front - 3, e, -2, 2, 0, 5, (x, y, z) => { const k = R(x); return y * y + (z - 2) ** 2 <= k * k; }, (x, y) => x > e - .35 ? SHC.black : x < front + 1.4 && boot ? (Math.floor(x * 3) & 1 ? rgba(58, 54, 48) : rgba(76, 70, 60)) : Math.abs(x - front - L * .42) < .2 ? rgba(84, 91, 97) : y < 0 ? rgba(118, 126, 133) : rgba(100, 108, 115)); return A.V; };
/* a twin 3-inch/50 in its open mount, trained aft */
const ship3in = (A, x, y, z) => A.still(x, y, () => { A.dome(x, y, 1.5, 1.5, z, z + .5, SHC.dk).box(x - .8, x + 1, y - 1.1, y + 1.1, z + .5, z + 1.7, SHC.supD).box(x + .2, x + .9, y - .3, y + .3, z + 1.7, z + 2, SHC.box); for (const s of [-1, 1]) A.box(x - 3.4, x - .8, y + s * .5 - .22, y + s * .5 + .22, z + 1.1, z + 1.5, SHC.dk); });
const shipCIWS = (A, x, y, z) => A.still(x, y, () => A.box(x - 1, x + 1, y - 1, y + 1, z, z + .8, SHC.box).dome(x, y, .95, .95, z + .8, z + 2.6, SHC.white).box(x + .6, x + 2, y - .2, y + .2, z + 1, z + 1.4, SHC.dk));
const shipRafts = (A, x0, x1, y, z) => { for (let x = x0; x < x1; x += 1.7) A.box(x, x + 1.2, y - .45, y + .45, z, z + .9, SHC.raft); return A; };
/* small things on a deck. Hatches with their coamings, pairs of bollards, a winch or cable reel, a sailor or two (blue working dress, white hat), and rust
   running down from the scuppers along both sides */
const shipHatch = (A, x, y, z, w = 1.4) => A.box(x - w / 2, x + w / 2, y - w / 2, y + w / 2, z, z + .5, SHC.supD).box(x - w / 2 + .3, x + w / 2 - .3, y - w / 2 + .3, y + w / 2 - .3, z + .5, z + 1, SHC.box);
const shipBitts = (A, x, y, z) => A.box(x - .8, x - .3, y - .25, y + .25, z, z + 1, SHC.dk).box(x + .3, x + .8, y - .25, y + .25, z, z + 1, SHC.dk);
const shipReel = (A, x, y, z) => A.box(x - .5, x + .5, y - .9, y + .9, z, z + 1.1, (a, b) => Math.abs(b - y) > .6 ? SHC.dk : Math.floor(b * 4) & 1 ? rgba(150, 132, 92) : rgba(120, 104, 72));
const shipHand = (A, x, y, z) => A.box(x - .3, x + .3, y - .4, y + .4, z, z + 1.2, rgba(62, 78, 112)).dome(x, y, .34, .34, z + 1.2, z + 1.9, SHC.white);
const shipRust = (A, x0, x1, hw, seed) => { for (const s of [-1, 1]) A.paint(x0, x1, s > 0 ? hw - 1.6 : -hw, s > 0 ? hw : -hw + 1.6, (x, y, c) => vnoise(x * .9 + s * 40, y * .5, seed) > .7 ? cmix(c, SHC.rust, .4) : 0); return A; };
/* tyre marks and scuffs where aircraft and trucks have turned */
const shipScuff = (A, x0, x1, y0, y1, seed) => A.paint(x0, x1, y0, y1, (x, y, c) => { const n = vnoise(x * .16, y * 1.1 + 20, seed); return n > .66 ? cdark(c, (n - .66) * .9) : 0; });
/* a helicopter lashed down with its blades folded back over the tail */
function shipHelo(A, x, y, z) { return A.still(x, y, () => shipHeloAt(A, x, y, z)); }
function shipHeloAt(A, x, y, z) {
  const G = rgba(104, 112, 78), D = rgba(70, 76, 56); A.body([[x - 6, .4, z + 1, z + 2.2], [x - 2.4, 1.1, z + .4, z + 2.6], [x + 2, 1.5, z, z + 3], [x + 4.6, 1.2, z, z + 2.6], [x + 5.8, .3, z + .4, z + 1.6]], G, y, 2.4).box(x + 3.6, x + 5.2, y - .9, y + .9, z + 1.4, z + 2.6, SHC.win);
  for (const q of [-.9, -.3, .3, .9]) A.box(x - 6.4 - Math.abs(q), x - 1.6, y + q - .13, y + q + .13, z + 3.2, z + 3.5, SHC.dk); return A.dome(x + 1.4, y, .7, .7, z + 2.8, z + 4, D).box(x - 6.4, x - 5.6, y - 1.5, y + 1.5, z + 1.8, z + 2.2, D);
}
/* the H of a helicopter spot, upright with the bow to the right: w to each side, t up and down */
const deckH = (x, y, w, t) => Math.abs(x) < w && Math.abs(y) < t && (Math.abs(x) > w - .62 || Math.abs(y) < .32);
function shipCaron() {   // Spruance class: two offset funnels, hangar and flight deck aft
  const A = new Air(90, 16, 16).bend('dd'), D = shipDeck(SHC.deck, 81); shipHull(A, -44, 44.6, 6.5, 14, 3, SHC.hull, D);
  A.paint(-32, -19, -5.2, 5.2, (x, y) => Math.abs(Math.abs(y) - 4.7) < .3 || Math.abs(x + 31.6) < .28 ? SHC.white : SHC.deckD).still(-26, 0, () => A.paint(-29.4, -22.6, -3.2, 3.2, (x, y) => { const r = Math.hypot(x + 26, y); return Math.abs(r - 2.8) < .35 || deckH(x + 26, y, 1.1, 1.6) ? SHC.yel : 0; }));   // landing circle and H
  shipHouse(A, -19, -11, -4.2, 4.2, 3, 7); A.box(-19.2, -18.8, -3, 3, 3, 6.4, SHC.dk); shipHouse(A, -11, 15, -4.4, 4.4, 3, 6.4); shipHouse(A, -6, 14, -3.4, 3.4, 6.4, 8.6);
  shipFunnel(A, -9, 2, 2.4, 1.8, 6, 10.4); shipFunnel(A, 4.6, -2, 2.4, 1.8, 8, 11.4); shipMast(A, -3, 0, 13.6, 5); shipMast(A, 8.4, 0, 13, 5.4);
  A.box(12.6, 16, -4, 4, 8, 10.6, clight(SHC.sup, .08)).box(15.6, 16.1, -3.6, 3.6, 9, 10.2, SHC.win).dome(12, 0, 1.4, 1.4, 10.6, 12.6, SHC.white); shipCIWS(A, -15, -3, 7); shipCIWS(A, 11.6, 3.2, 8.6);
  for (const s of [-1, 1]) { shipRafts(A, -2, 6, s * 5.2, 3.2); for (let i = 0; i < 4; i++) A.box(-10 + i * .1, -5.6, s * 5 + i * .5 - 1, s * 5 + i * .5 - .66, 3.6, 4.8, i % 2 ? SHC.box : SHC.supD); A.box(8, 12.6, s * 5.3 - .7, s * 5.3 + .7, 3.2, 4.6, SHC.white).box(8.6, 12, s * 5.3 - .3, s * 5.3 + .3, 4.6, 4.9, SHC.box); }   // rafts, Harpoon, boats
  A.box(19, 23.4, -2.2, 2.2, 3, 6, (x, y) => Math.abs(y) < .25 || Math.abs((x + 1) % 1.1) < .25 ? SHC.dk : SHC.box).box(33.4, 34.2, -2.6, 2.6, 3.4, 4.4, SHC.dk);   // ASROC; breakwater
  for (const s of [-1, 1]) A.box(35, 40, s * 1 - .2, s * 1 + .2, 4, 4.5, SHC.dk).box(38.6, 40.4, s * 2 - .4, s * 2 + .4, 3.8, 5, SHC.dk); A.dome(35, 0, .8, .8, 4, 5.4, SHC.supD).box(-43.6, -43.2, -.2, .2, 3, 6, SHC.dk);
  shipRust(A, -42, 30, 6.5, 91); shipScuff(A, -32, -19, -5, 5, 92); for (const s of [-1, 1]) { shipBitts(A, -39, s * 5.2, 3); shipBitts(A, 29, s * 4, 3.4); shipBitts(A, -20.6, s * 5.7, 3); }
  shipHatch(A, 27, 0, 3.3); shipHatch(A, -36.6, -2.6, 3); shipReel(A, -36, 2.6, 3); shipReel(A, 17.6, -3.2, 3); for (const [x, y] of [[-38, .6], [-37.4, 1.6], [18, 2.6], [30.4, -1.4]]) shipHand(A, x, y, 3.2);
  A.box(-7, -4, -1, 1, 8.6, 9.6, SHC.box).box(9.4, 11, -2.6, -1.6, 8.6, 10, SHC.dk).box(-14, -12, 1, 3, 7, 7.8, SHC.box).box(-18, -16.4, 1.6, 3.4, 7, 7.7, SHC.supD).paint(-19, -11, -4.2, 4.2, (x, y, k) => Math.abs(Math.abs(y) - 2) < .16 ? cdark(k, .12) : 0);   // ventilators, lockers, seams in the hangar roof
  A.box(-33.6, -32.8, -5.8, 5.8, 3, 3.5, SHC.supD);
  return A.V;
}
/* USS Iowa, set out from the main deck, superstructure and bridge plans in her 1984 Booklet of General Plans: a station is a frame number, 4 ft apart, as printed on them */
const IOWA_HALF = [[-70.3, 3], [-66.5, 4.8], [-60, 7], [-54, 8.2], [-46, 8.5], [0, 8.5], [8, 8.2], [18, 7.5], [29.5, 6.2], [42, 3.9], [51, 2.6], [60, 1.9], [68, 1.1], [70.6, .1]];   // half her beam along the main deck, in units of 1.92 m
const iowaHalf = x => { const T = IOWA_HALF; let i = 1; while (i < T.length - 1 && x > T[i][0]) i++; const [a, u] = T[i - 1], [b, v] = T[i]; return lerp(u, v, clamp((x - a) / (b - a), 0, 1)); };
const IOWA_X = f => 70 - f * .634;
function shipIowa() {
  const A = new Air(142, 20, 24).bend('bb'), F = IOWA_X, T = (x, y) => Math.abs((y + 40) % .8) < .22 ? cdark(SHC.teak, .16) : hash2(Math.floor((x + 90) / 5), Math.floor((y + 40) / .8), 7) > .8 ? cdark(SHC.teak, .08) : SHC.teak, H = rgba(110, 119, 126), S = rgba(148, 156, 164), Sd = rgba(112, 121, 128), L = clight(S, .08);
  shipHull(A, -70, 70.6, 8.5, 14, 4, H, T, iowaHalf);
  /* one storey, its outline given down one side: grey, with a dark edge and a lit rail */
  const deck = (P, z0, z1, c) => { const Q = P.concat(P.slice().reverse().map(([x, y]) => [x, -y])), xs = P.map(p => p[0]), w = Math.max(...P.map(p => p[1])), lim = x => { let m = 0; for (let i = 1; i < P.length; i++) { const [a, u] = P[i - 1], [b, v] = P[i]; if (x >= Math.min(a, b) && x <= Math.max(a, b)) m = Math.max(m, a === b ? Math.max(u, v) : lerp(u, v, (x - a) / (b - a))); } return m; };
    A.fill(Math.min(...xs), Math.max(...xs), -w, w, z0, z1, (x, y) => inPoly(x, y, Q), (x, y) => lim(x) - Math.abs(y) < .4 ? cdark(c, .18) : Math.abs((x + 90) % 3.8) < .16 ? cdark(c, .07) : c); };
  deck([[F(151), .8], [F(137), 6], [F(100), 6.2], [F(100), 8], [F(94), 7.6], [F(93.8), 6.7], [F(80.5), 5.9], [F(74), 3.6]], 4, 6.4, S);   // first superstructure deck, running forward round the second turret
  deck([[F(154), 1.2], [F(141), 5.2], [F(132), 5.5], [F(131.8), 4.3], [F(115), 4.3], [F(114.8), 5.8], [F(111), 5.8], [F(110.8), 4.4], [F(94.5), 4.7], [F(86.5), 2.3], [F(83), 1.6]], 6.4, 8.8, L);
  deck([[F(152), .7], [F(139.6), 5.8], [F(132), 5.8], [F(131.8), 4.9], [F(126), 4.9], [F(125.8), 4.4], [F(122), 4.4], [F(121.8), 7.2], [F(115), 7.2], [F(114.8), 2.4], [F(109), 2.4], [F(108.8), 4.7], [F(103), 4.2], [F(97), 3], [F(95), 3.7], [F(90.7), 3.7], [F(85), 1.1]], 8.8, 10.6, S);
  for (const s of [-1, 1]) A.dome(F(98.6), s * 4.9, 2.2, 2.1, 6, 8.4, Sd);   // the platforms of the two forward 5-inch mounts
  /* the eight Tomahawk box launchers: four across the ship between the funnels, four aft pointing out over the quarters; the Harpoon canisters beside the after funnel */
  const abl = (x, y, a) => A.still(x, y, () => { const c = Math.cos(a), q = Math.sin(a); A.fill(x - 2.2, x + 2.2, y - 2.2, y + 2.2, 10.6, 12.2, (X, Y) => { const u = (X - x) * c + (Y - y) * q, v = (Y - y) * c - (X - x) * q; return Math.abs(u) <= 1.9 && Math.abs(v) <= .62; }, (X, Y) => { const u = (X - x) * c + (Y - y) * q, v = (Y - y) * c - (X - x) * q; return u > 1.4 ? SHC.dk : Math.abs(v) > .42 || Math.abs(u) < .14 ? Sd : SHC.white; }); });
  for (const s of [-1, 1]) {
    abl(F(120), s * 4.4, s * Math.PI / -2); abl(F(117), s * 4.4, s * Math.PI / -2); abl(F(142.3), s * 3.5, s * .5); abl(F(137), s * 3.6, s * .5);
    for (const f of [130.3, 127.6]) for (const o of [-.4, .4]) A.box(F(f) + o - .3, F(f) + o + .3, s * 3.5 - 1.5, s * 3.5 + 1.5, 10.6, 11.7, (x, y) => Math.abs(y) < 2.5 ? SHC.dk : Math.abs(Math.abs(y) - 3.6) < .2 ? Sd : SHC.box);
    shipCIWS(A, F(123.9), s * 3.7, 12); shipCIWS(A, F(98), s * 3.1, 12);
  }
  A.box(F(125), F(121.4), -4.6, 4.6, 10.6, 12, (x, y) => Math.abs(y) > 4.3 ? Sd : L);   // the after Phalanx bridge
  /* funnels: a tapering casing with the pipe's oval mouth near its forward end */
  const stack = (x0, x1, px, z) => { A.fill(x0, x1, -1.4, 1.4, 10.6, z, (x, y) => Math.abs(y) <= (x > x1 - 1.4 ? 1.4 * Math.sqrt(Math.max(0, 1 - ((x - x1 + 1.4) / 1.4) ** 2)) : 1.4 * Math.min(1, .35 + (x - x0) / 2.6)), (x, y) => Math.abs(y) > 1.05 ? Sd : S); shipFunnel(A, px, 0, 1.5, 1.05, z, z + 1.4); };
  stack(F(134), F(126.6), F(129.6), 14.4); stack(F(112.6), F(104.5), F(108.3), 14.8);
  /* the tower: bridge round the conning tower, the narrow fire-control tower behind it, the mast on its after edge and the big director on top */
  A.box(F(104.8), F(98.6), -1.4, 1.4, 10.6, 16, S).box(F(98.6), F(94), -.9, .9, 10.6, 14.4, L).fill(F(95), F(85.6), -3, 3, 10.6, 12.6, (x, y) => Math.abs(y) <= 3 - Math.max(0, x - F(91)) * .5, (x, y) => Math.abs(y) > 2.7 - Math.max(0, x - F(91)) * .5 || x > F(85.6) - .5 ? SHC.win : L);
  A.fill(F(88.6), F(83.4), -1.6, 1.6, 10.6, 14, (x, y) => ((x - F(86)) / 1.6) ** 2 + (y / 1.6) ** 2 <= 1, (x, y) => ((x - F(86)) / 1.6) ** 2 + (y / 1.6) ** 2 > .6 ? Sd : L);
  const dir = (x, y, z, arm) => { A.dome(x, y, 1.25, 1.2, z, z + 1.8, Sd).box(x - .3, x + .3, y - arm, y + arm, z + .8, z + 1.5, SHC.dk); };   // a gun director with its rangefinder arms
  dir(F(98.2), 0, 16, 2.4); dir(F(142.6), 0, 13, 2.2); A.box(F(144), F(141.4), -1, 1, 10.6, 13, S); dir(F(91.8), 0, 13, 1.1); dir(F(150), 0, 10.6, 1.1); for (const s of [-1, 1]) dir(F(108), s * 2.9, 12, 1.1);
  shipMast(A, 5, 0, 20, 4.4); shipMast(A, F(125.6), 0, 17, 3);
  for (const s of [-1, 1]) {
    A.box(F(121), F(114), s * 7.5 - .45, s * 7.5 + .45, 6.4, 7.8, SHC.white).box(F(120), F(115), s * 7.5 - .2, s * 7.5 + .2, 7.8, 8.1, SHC.box);   // motor boats in their davits
    shipRafts(A, F(113), F(107), s * 5.3, 6.4); shipRafts(A, F(93), F(82), s * 4.9, 6.4); shipRafts(A, F(149), F(142), s * (2.1 + .4), 6.4); A.box(F(139), F(134), s * 5.4 - .2, s * 5.4 + .2, 8.8, 9.8, SHC.dk).box(F(90), F(86), s * 2.6 - .15, s * 2.6 + .15, 8.8, 9.8, SHC.dk);   // blast screens A.box(F(97), F(90), s * 4.9 - .2, s * 4.9 + .2, 6.4, 7.6, SHC.dk);
    A.box(54.6, 66, s * .75 - .18, s * .75 + .18, 5, 5.6, SHC.dk).dome(52.9, s * .95, .7, .7, 5, 6.4, Sd);   // anchor chains and capstans
  }
  A.fill(36, 40, -4.2, 4.2, 4.4, 5.8, (x, y) => Math.abs(y) < iowaHalf(x) - .5 && Math.abs(x - 39.4 + y * y * .14) < .42, rgba(96, 88, 78));   // breakwater
  A.still(60.4, 0, () => { A.box(60.1, 60.7, -.3, .3, 5, 11, SHC.dk).paint(58.8, 62, -1.6, 1.6, (x, y) => { const q = Math.hypot(x - 60.4, y); return Math.abs(q - 1.3) < .22 || (q < 1.3 && Math.abs(Math.abs(x - 60.4) - Math.abs(y)) < .2) ? SHC.box : 0; }); });   // the discone aerial on the bow
  /* helicopter deck: a painted wedge right aft, its circle, two aircraft parked ahead of it, the boat on the port side */
  A.paint(-64.6, -53.6, -7.4, 7.4, (x, y) => { const w = 5 + (x + 64.6) * .2; return Math.abs(y) > w + .3 ? 0 : Math.abs(y) > w - .1 || x < -64.2 || x > -54 ? SHC.white : cdark(SHC.deckD, .02); });
  A.still(-58.6, 0, () => A.paint(-63, -54, -4, 4, (x, y) => { const q = Math.hypot(x + 58.6, y); return Math.abs(q - 3.2) < .3 || deckH(x + 58.6, y, 1.3, 1.9) ? SHC.white : 0; }));
  shipHelo(A, -44.6, 4, 4.2); A.box(-46, -40.6, -6.6, -5, 4, 5.6, SHC.white).box(-45, -41.6, -6.2, -5.4, 5.6, 6, SHC.box);
  shipRust(A, -68, 16, 8.5, 93); for (const s of [-1, 1]) { for (const x of [-52, -24, 12, 26, 46]) shipBitts(A, x, s * (iowaHalf(x) - .9), 4); for (const x of [-38, -26]) A.box(x, x + 1.4, s * 7.2 - .35, s * 7.2 + .35, 4, 5.4, SHC.supD); shipReel(A, -50, s * 5.6, 4); }
  for (const [x, y] of [[-50, 0], [-47.6, -2.6], [46, 0], [42.4, 1.8], [-37, 3.6]]) shipHatch(A, x, y, 4, 1.2); for (const [x, y] of [[-52, 3.4], [-51.4, 4.4], [-47, 2], [-36.4, -4.6], [-35.6, -5.2], [44, -1.2], [36, 2.6]]) shipHand(A, x, y, 4);
  A.box(-68.4, -67.4, -.4, .4, 4, 8.4, SHC.dk).box(-69.4, -67.6, -.16, .16, 7.6, 8.2, SHC.box);   // the stern crane
  for (const s of [-1, 1]) A.box(F(103), F(97.6), s * 3.4 - .15, s * 3.4 + .15, 10.6, 11.4, SHC.dk).paint(-70, 70, -8.5, 8.5, (x, y, k) => k === S && Math.abs((x + 90) % 7.6) < .14 ? cdark(k, .08) : 0);   // signal rails, plating seams
  return A.V;
}
/* a deck number three cells wide and five high, read with the bow to the right */
const DIGIT5 = { 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001', 5: '111100110001110', 6: '011100111101111' };
const deckDigit = (n, x, y, q = .62) => { const u = Math.floor(x / q + 1.5), v = Math.floor(y / q + 2.5); return u >= 0 && u < 3 && v >= 0 && v < 5 && DIGIT5[n][v * 3 + u] === '1'; };
function shipNassau() {
  const A = new Air(100, 26, 20).bend('lha'), F = shipDeck(SHC.deck, 44), I = SHC.sup;
  const half = x => x < 38.6 ? 9 : x < 42.4 ? 9 - (x - 38.6) * .47 : 7.2 - Math.max(0, (x - 44) / 5.6) ** 2.6 * 3.6;   // the deck is cut in at both bows for the 5-inch guns
  A.fill(-48, 49.6, -10, 8, 0, 4, (x, y) => Math.abs(y + 1) <= half(x), (x, y) => Math.abs(Math.abs(y + 1) - half(x)) < .5 ? SHC.hull : F(x, y));
  for (const s of [-1, 1]) A.box(39.6, 45, s * 8 - 1.7, s * 8 - .3 + 1, 1, 2.6, SHC.supD).dome(42.4, s * 7.9 - 1, 1.1, 1, 2.4, 4, SHC.supD).box(43, 46, s * 7.9 - 1.18, s * 7.9 - .82, 3, 3.4, SHC.dk);
  for (const [x, w, s] of [[-44, 6, 1], [36, 5, -1], [-35, 5, -1]]) { const y = s > 0 ? 9 : -11; A.box(x, x + w, y - 1.2, y + 1.2, 1.4, 3, SHC.supD); if (x === -35) A.dome(x + 2.4, y, 1.1, 1, 2.6, 4.2, SHC.supD).box(x - 1.6, x + 1.6, y - .18, y + .18, 3.2, 3.6, SHC.dk); else A.box(x + 1.6, x + 4.2, y - 1, y + 1, 3, 4.4, SHC.box).paint(x + 1.6, x + 4.2, y - 1, y + 1, (a, b, c) => Math.abs((a + 50) % .65) < .16 || Math.abs(b - y) < .12 ? cdark(c, .3) : 0); }   // as fitted in 1986: Sea Sparrow boxes on two corners and the third 5-inch gun aft
  A.box(-19, -15.6, 3.6, 7.2, 4, 8.6, SHC.sup); shipCIWS(A, -17.3, 5.4, 8.6);   // her one Phalanx; where it stood is a guess
  A.box(-26.4, -19.4, -12.4, -10, 3, 4, SHC.box).paint(-26.4, -19.4, -12.4, -10, (x, y, c) => Math.abs(y + 10.1) < .3 ? SHC.yel : Math.abs((x + 50) % 2.2) < .3 ? cdark(c, .14) : 0);
  const P = (x, y) => Math.abs(y + 1.5) < .32 && ((x + 50) % 5) < 3 ? SHC.white : Math.abs(y - 2.4) < .22 && (x < -18 || x > 15) ? SHC.yel : 0; A.paint(-46, 46, -3, 4, P);
  for (const [n, x] of [[1, -34], [2, -20], [3, -6], [4, 8], [5, 22], [6, 36]]) A.still(x, -6, () => A.paint(x - 3, x + 3, -9, -3, (a, b) => { const r = Math.hypot(a - x, b + 6); return Math.abs(r - 2.4) < .32 ? SHC.yel : deckDigit(n, a - x, b + 6) ? SHC.white : 0; }));   // landing spots, numbered from the stern
  A.paint(-48, -39.4, -5, 3, (x, y, k) => Math.min(x + 48, -39.4 - x, y + 5, 3 - y) < .4 ? SHC.dk : cdark(k, .08));   // her two lifts: this one at the stern, the other on the port side
  shipHouse(A, -16, 14, 1.2, 9.6, 4, 9, I); shipHouse(A, -12, 13, 2, 8.8, 9, 12, clight(I, .06)); for (const x of [-6, 2]) shipFunnel(A, x, 5.4, 2.2, 2, 12, 15); shipHouse(A, 7, 13, 2, 8.6, 12, 14, clight(I, .1)); A.box(12.8, 13.3, 2.4, 8.2, 12.4, 13.4, SHC.win).box(7.4, 12.6, 1.8, 2.2, 12.4, 13.4, SHC.win);
  shipMast(A, 5.6, 5.4, 18.6, 4.4); A.dome(-12.6, 5.4, 2, 2, 9, 12.6, SHC.white).dome(-2, 7.8, .9, .9, 12, 14, SHC.white); shipRafts(A, -14, 12, 10, 3.4);
  const kit = (x, y, l, c) => A.still(x, y, () => A.box(x, x + l, y - .9, y + .9, 4.2, 5.4, c).box(x + l - 1.2, x + l - .4, y - .7, y + .7, 5.4, 6, SHC.win)); kit(36, -1, 3, rgba(200, 176, 64)); kit(16.4, 5, 3, rgba(200, 176, 64)); kit(-27, 5, 3.4, rgba(200, 74, 58)); kit(-21.4, 5, 3.6, SHC.od);
  A.box(-49.4, -48, -7, 5, 1, 3.4, SHC.dk); for (let i = 0; i < 26; i++) A.box(-46 + i * 3.6, -45.6 + i * 3.6, -10.4, -10, 3, 3.8, SHC.supD);
  shipRust(A, -46, 40, 10, 94); shipScuff(A, -46, 40, -9, 4, 95); shipHelo(A, -38, 5.4, 4.2); shipHelo(A, 28, 5.2, 4.2);   // two helicopters struck to the edge of the deck, blades folded
  for (const [x, y] of [[-29, 2.4], [-24, 3], [-18.6, 3.4], [31, 1], [40, 1.4], [24.4, 3.2]]) A.box(x - .35, x + .35, y - .4, y + .4, 4, 5.2, [rgba(206, 180, 60), rgba(168, 60, 50), rgba(86, 60, 130), rgba(76, 120, 70)][Math.floor(hash2(x, y, 3) * 4)]).dome(x, y, .34, .34, 5.2, 5.9, SHC.white);   // the deck crew in their coloured jerseys
  A.box(-11, -8, 2.6, 4, 12, 13, SHC.box).box(9, 11, 6, 8, 14, 15, SHC.box).box(8, 8.4, 3, 7.6, 14, 15.6, SHC.dk).paint(-16, 14, 1.2, 9.6, (x, y, k) => Math.abs((x + 40) % 3.7) < .16 ? cdark(k, .09) : 0); for (const x of [-15, -10, -2, 4]) A.box(x, x + 1.8, 8.9, 9.4, 9, 10, SHC.raft);
  return A.V;   // stern gate; safety nets
}
/* Newport class, from a US Navy photograph looking down on her sister Racine (National Archives, 1980s): narrower at the stern than amidships and
   drawn in to a blunt, square bow; two spots side by side on the helicopter deck; two funnels, port one bigger and further forward; the
   house well forward with the bridge across its front edge and an open deck behind it, the ramp lying on the foredeck between the arms.
   Lengths along her were read off the photograph and corrected for its slant by the ramp's known 34 m, so they are good to a few metres. */
const lstHalf = x => 7.4 * (x < -14 ? 1 - .26 * ((-14 - x) / 26) ** 1.6 : x < 8 ? 1 : 1 - .6 * ((x - 8) / 27) ** .9);
function shipBarnstable() {
  const A = new Air(82, 18, 15).bend('lst'), D = shipDeck(rgba(84, 92, 98), 31); shipHull(A, -40, 35, 7.4, 12, 3, SHC.hull, D, lstHalf);
  const ring = (x, y, s) => Math.abs(Math.hypot((x + 23) / 2, (y - s * 3) / 2.8) - 1) < .13;
  A.paint(-28.4, -17.6, -6.5, 6.5, (x, y, k) => Math.abs(y) > lstHalf(x) - .6 ? 0 : (Math.abs(x + 28) < .2 || Math.abs(x + 18) < .2 || Math.abs(Math.abs(y) - 6.1) < .24 || ring(x, y, -1) || ring(x, y, 1)) ? SHC.white : cdark(k, .06));   // the helicopter deck: two spots
  A.box(-40, -39, -3.4, 3.4, 3, 4.4, SHC.supD).box(-39.9, -39.5, -3, 3, 4.4, 4.7, SHC.dk);   // the stern gate's head
  /* low deckhouses round the funnels, then the main block; its after half is an open deck, the bridge stands along the front edge */
  shipHouse(A, -10.6, -2, -6.4, -2.2, 3, 5.6); shipHouse(A, -13.2, -4, 2, 6.2, 3, 5.6); shipHouse(A, -2, 12.4, -6.2, 6.2, 3, 7.2);
  A.paint(-1, 8.4, -5, 5, (x, y, k) => Math.abs((x + 40) % 2.3) < .16 || Math.abs(y) > 4.8 ? cdark(k, .2) : rgba(92, 100, 102));
  shipFunnel(A, -5.6, -4.3, 2, 1.7, 5.6, 12); shipFunnel(A, -9.2, 4.1, 1.7, 1.4, 5.6, 11);
  A.box(8.6, 12.4, -6.2, 6.2, 7.2, 10.4, clight(SHC.sup, .08)).box(12.1, 12.6, -5.6, 5.6, 9, 10, SHC.win).box(9.2, 11.4, -3, 3, 10.4, 11.4, SHC.sup).box(9.8, 10.8, -.8, .8, 11.4, 12.2, SHC.box);
  for (const s of [-1, 1]) A.box(9.4, 11.4, s * 6.5 - .5, s * 6.5 + .5, 8, 9.8, SHC.supD);   // the bridge's wings
  A.paint(12.4, 13.2, -3.6, -.8, () => SHC.black); A.box(12.4, 12.9, .6, 4.6, 3, 5.4, SHC.supD);   // the way down to the tank deck, a locker beside it
  shipMast(A, 3, 0, 13.6, 4.6); ship3in(A, .2, -4.9, 7.2); ship3in(A, .2, 4.9, 7.2);
  for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) A.dome(4.6 + i * 1, s * 5.6, .42, .5, 7.2, 8.2, SHC.white); A.box(-15.8, -11.4, s * 6 - .6, s * 6 + .6, 4, 5.4, SHC.white).box(-15.2, -12, s * 6 - .25, s * 6 + .25, 5.4, 5.8, SHC.box); }   // life rafts in their canisters, the landing craft in davits
  A.box(-3.6, 1.4, -.25, .25, 8.4, 9, SHC.white).box(-14, -9, .2, .5, 7, 7.5, SHC.white);   // booms
  const truck = (x, y) => { A.box(x, x + 4, y - 1.2, y + 1.2, 3.4, 5, SHC.od).box(x + .3, x + 2.5, y - 1, y + 1, 5, 6, rgba(98, 104, 74)).box(x + 2.8, x + 3.4, y - 1, y + 1, 5, 5.6, SHC.win); A.paint(x + .3, x + 2.5, y - 1, y + 1, (a, b, k) => Math.abs((a - x) % .9) < .2 ? cdark(k, .2) : 0); }; truck(-17, -1.6); truck(13.6, 3.2); truck(-1.4 - 14.8, 2);
  for (const s of [-1, 1]) A.box(14, 34, s * 1.95 - .12, s * 1.95 + .12, 3, 3.7, SHC.dk);   // the rails the ramp runs out along
  A.box(33.6, 34.8, -2.8, 2.8, 3, 4.2, SHC.supD); for (const s of [-1, 1]) A.box(28, 30.4, s * 3 - .4, s * 3 + .4, 3, 4.6, SHC.box);   // the bow gates, the winches
  shipRust(A, -38, 22, 7.4, 96); shipScuff(A, 14, 30, -4, 4, 97); for (const s of [-1, 1]) { shipBitts(A, -37.4, s * 4.6, 3); shipBitts(A, 21, s * 4, 3); } shipReel(A, 18, -3.6, 3.2); shipHatch(A, -30.4, -2.4, 3); shipHatch(A, 15, -3.4, 3);
  for (const [x, y] of [[14.6, 1], [20, 3.4], [25, -3], [-20.6, 0], [-31, 3], [6, 2]]) shipHand(A, x, y, x > -2 && x < 12 ? 7.2 : 3);
  return A.V;
}
/* the two derrick arms over the bow, which carry the ramp: drawn over it (drawNavy) */
function shipBowArms() {
  const A = new Air(82, 18, 15).bend('lst'); for (const s of [-1, 1]) { A.fill(25, 40.4, s > 0 ? 0 : -6.8, s > 0 ? 6.8 : 0, 4, 7, (x, y, z) => Math.abs(Math.abs(y) - (3.8 - (x - 25) * .075)) < .5 && Math.abs(z - 4.6 - (x - 25) * .12) < .7, (x) => Math.abs((x + 30) % 2) < .5 ? SHC.dk : rgba(106, 112, 118)); A.box(25, 26.6, s * 3.8 - .5, s * 3.8 + .5, 4, 5.4, SHC.dk); }
  A.box(39.4, 40.4, -3, 3, 6, 7.2, SHC.dk); for (const x of [36.6]) A.box(x, x + .6, -3, 3, 5.8, 6.4, rgba(106, 112, 118)); return A.V;
}
/* the bow ramp, 26 long: two treadways of ribbed aluminium between girders, with a lip that digs into the beach */
function shipRamp() {
  const A = new Air(28, 6, 8).bend('lstRamp'), T = rgba(136, 142, 146), D = rgba(92, 98, 103);
  A.box(-13, 12.4, -1.75, 1.75, 4, 4.5, (x, y) => Math.abs(y) < .35 ? SHC.dk : Math.abs((x + 40) % 1) < .3 ? D : T).box(12.4, 13, -1.6, 1.6, 4, 4.3, D);
  for (const s of [-1, 1]) A.box(-13, 11, s * 1.75 - .2, s * 1.75 + .2, 4, 5.3, (x) => Math.abs((x + 40) % 2) < .3 ? SHC.dk : D); return A.V;
}
/* size: drawn at the ships' own scale, a little over it so that it can be seen */
const shipGunHouse = (l, w, h, c, size, big) => () => {
  const A = new Air(l + 2, w + 2, h + 2, 99, 1, size), x0 = -l / 2, x1 = l / 2, q = l * .3; A.fill(x0, x1, -w / 2, w / 2, 0, h, (x, y, z) => Math.abs(y) <= w / 2 - Math.max(0, x - (x1 - q)) * (big ? .7 : .8) && z <= h - Math.max(0, x - (x1 - q)) * .7, c);
  A.paint(x0, x1, -w / 2, w / 2, (x, y, k) => x < x0 + .5 ? cdark(k, .24) : Math.abs(x - (x1 - q)) < .18 ? cdark(k, .2) : 0);
  if (big) { for (const s of [-1, 1]) A.box(x0 + 1.4, x0 + 4, s * (w / 2) - .8, s * (w / 2) + .8, 1, h * .8, cdark(c, .1)).dome(-1, s * 2.6, .8, .8, h, h + .8, cdark(c, .2)); A.box(x0 + 2.4, x0 + 3.6, -1, 1, h, h + .5, cdark(c, .25)).paint(x1 - 3, x1, -w / 2, w / 2, (x, y) => [-2.6, 0, 2.6].some(b => Math.abs(y - b) < .7) ? SHC.dk : 0); for (let i = 0; i < 4; i++) A.box(x0 + 1 + i * 1.7, x0 + 1.3 + i * 1.7, 3.8, 4.2, h, h + .3, cdark(c, .3)); }
  else if (l > 8) A.dome(-1.4, 0, .9, .9, h, h + .8, cdark(c, .18)).box(.6, 1.8, -1.6, -.8, h, h + .5, SHC.dk).paint(x1 - 2, x1, -.8, .8, () => SHC.dk); else A.paint(x1 - 1.4, x1, -1.2, 1.2, (x, y) => Math.abs(Math.abs(y) - .7) < .4 ? SHC.dk : 0); return A.V;
};
function shipInstall() {
  if (KEPT.ships) { Object.assign(SPR, KEPT.ships); return; }   // see KEPT in 02z_air.js
  const set = (m, a) => vxSet(m, 1, { n: 64, shadowA: a, soft: 1, fin: 'sea' }); Object.assign(SPR, KEPT.ships = { dd: set(shipCaron, 60), bb: set(shipIowa, 60), lha: set(shipNassau, 60), lst: set(shipBarnstable, 60), ddT: set(shipGunHouse(10, 8, 3.4, rgba(136, 145, 152), .55), 50), bbT: set(shipGunHouse(15, 12, 4, rgba(118, 127, 134), .6, true), 60), bb5T: set(shipGunHouse(5, 4, 2.4, rgba(130, 138, 148), .79), 50),
    ddB: set(shipBarrel(2.2, 6.5, .42), 50), bbB: set(shipBarrel(3.6, 9, .48, true), 50), bb5B: set(shipBarrel(1.4, 3.6, .32), 50), aerS: vxSet(shipAerial(1.4), 1, { shadowA: 60, soft: 1 }), aerM: vxSet(shipAerial(2), 1, { shadowA: 60, soft: 1 }), aerL: vxSet(shipAerial(2.6), 1, { shadowA: 60, soft: 1 }), lstRamp: set(shipRamp, 70), lstBow: set(shipBowArms, 40) });
}
