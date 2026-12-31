// ---------------------------------------------------------------------------
// SPRITES: hand-placed procedural pixel art. All vehicles face +x (east).
// 1 art pixel = 2 logical pixels.
// ---------------------------------------------------------------------------
const PAL = {
  ol: hexc('#5a6b3c'), ol2: hexc('#6b6a3a'), old: hexc('#3f4a2a'), olx: hexc('#4c5a32'), olb: hexc('#3a4428'),
  khaki: hexc('#8a7f52'), khakiD: hexc('#6a6038'), shelm: hexc('#56583a'),
  trk1: hexc('#211f1a'), trk2: hexc('#38362e'), trk3: hexc('#55534a'), wheel: hexc('#1c1b18'),
  red: hexc('#c8281e'), redL: hexc('#f05a3a'), gold: hexc('#f0c850'), goldD: hexc('#a87a24'),
  gun: hexc('#3a4126'), gunN: hexc('#2e3320'), steel: hexc('#4a4a42'), steelL: hexc('#7a7a6c'),
  glass: hexc('#6a8e9a'), glassL: hexc('#c8e4ea'), blk: hexc('#16150f'),
  nG: hexc('#4d5a35'), nB: hexc('#5c4a32'), nK: hexc('#25241c'),
  sol: hexc('#3d4f2c'), helm: hexc('#33401f'), skin: hexc('#b08a64'),
  sand: hexc('#b9a372'), sand2: hexc('#958056'), sand3: hexc('#d6c391'),
  dirt: hexc('#6a5236'), dirt2: hexc('#4c3a26'), dirt3: hexc('#86693f'), dirt4: hexc('#3a2c1e'),
  wood: hexc('#6a4e2e'), crate: hexc('#59633b'), crateD: hexc('#434b2c'),
  wire: hexc('#a8aaa0'), net: hexc('#4a5a2c'), net2: hexc('#6a7a3a'),
  grey: hexc('#7d8388'), greyL: hexc('#a4aaae'), greyD: hexc('#5a6066'),
  euroG: hexc('#3b4a36'), euroGr: hexc('#4d524c'), euroK: hexc('#2b3528'),
};
const grain = (c, amt = 0.08, seed = 1) => (x, y) => { const h = hash2(x, y, seed); return h < .14 ? cdark(c, amt * 2) : h > .9 ? clight(c, amt) : c; };
const camoNATO = (seed = 3) => (x, y) => {
  const n = vnoise(x * .3 + seed, y * .3, seed), m = vnoise(x * .45, y * .45 + seed * 2, seed + 7);
  if (m > .72) return PAL.nK; if (n > .55) return PAL.nB; return hash2(x, y, seed) > .93 ? clight(PAL.nG, .08) : PAL.nG;
};
const camoSov = (seed = 5, base = PAL.ol) => (x, y) => {
  const n = vnoise(x * .25 + seed, y * .25, seed);
  if (WINTER) { const m = vnoise(x * .35 + 3, y * .35, seed + 9), hh = hash2(x, y, seed); if (m > .42) return hh < .12 ? hexc('#bfc4c4') : hh > .9 ? hexc('#f2f4f2') : hexc('#dde1df'); }
  // Soviet vehicles wore plain 'protective green' in 1986, not patterned camouflage: just faint dust and weathering
  const c = n > .7 ? cmix(base, hexc('#7a7050'), .12) : base; const h = hash2(x, y, seed); return h < .07 ? cdark(c, .09) : h > .95 ? clight(c, .07) : c;
};
const camoEuro = (seed = 9) => (x, y) => { const n = vnoise(x * .18 + seed, y * .18, seed); return n > .6 ? PAL.euroK : n > .4 ? PAL.euroG : PAL.euroGr; };
function finish(pm, lt, dk) { pm.shade(lt, dk); pm.outline(); return pm; }
function tracks(pm, x0, x1, y, h, ph) {
  for (let x = x0; x <= x1; x++) for (let k = 0; k < h; k++) {
    const m = ((x + ph) % 3 + 3) % 3; const c = m === 0 ? PAL.trk3 : m === 1 ? PAL.trk2 : PAL.trk1;
    if ((x === x0 || x === x1) && (k === 0 || k === h - 1)) continue;
    pm.set(x, y + k, c);
  }
}
// whip aerials on a finished hull: pads the pixmap (keeping its centre), then draws each whip leaning back from its base
function aerials(src, bases, len) {
  const P = len + 1, pm = new PM(src.w + P * 2, src.h + P * 2); pm.blit(src, P, P);
  for (const [fx, fy] of bases) { const x = P + Math.round(src.w * fx), y = P + Math.round(src.h * fy), dy = fy < .5 ? -1 : 1;
    pm.line(x, y, x - len, y + dy * Math.round(len * .35), hexc('#b4b49c')); pm.set(x - len, y + dy * Math.round(len * .35), hexc('#e8e8d4')); pm.set(x, y, hexc('#2a2c22')); }
  return pm;
}
function bag(pm, x, y, col = PAL.sand) { pm.rect(x, y, 3, 2, col); pm.set(x, y, clight(col, .2)); pm.set(x + 1, y, clight(col, .3)); pm.set(x + 2, y + 1, cdark(col, .3)); pm.set(x, y + 1, cdark(col, .15)); }
function bagRow(pm, x0, y, n, off = 0) { for (let i = 0; i < n; i++) bag(pm, x0 + i * 3 + off, y); }
function bagArc(pm, cx, cy, r, a0, a1, step = .42) { for (let a = a0; a <= a1; a += step) bag(pm, Math.round(cx + Math.cos(a) * r - 1), Math.round(cy + Math.sin(a) * r * .85 - 1)); }
function crate(pm, x, y, w = 4, h = 3, c = PAL.crate) { pm.rect(x, y, w, h, c); pm.rect(x, y, w, 1, clight(c, .2)); pm.rect(x, y + h - 1, w, 1, cdark(c, .3)); if (w > 3) pm.set(x + (w >> 1), y + 1, cdark(c, .35)); }
function starAt(pm, x, y) { [[0, -1], [-1, 0], [0, 0], [1, 0], [0, 1]].forEach(([a, b]) => pm.set(x + a, y + b, PAL.red)); pm.set(x, y, PAL.redL); }

// ----------------------------- SOVIET -------------------------------------
// Soviet vehicles. Facing +x, so the vehicle's LEFT side is -y and its RIGHT side is +y.
const TACW = hexc('#e8e4d0');
function tacMarks(pm, x, y0, y1) { for (const y of [y0, y1]) { pm.set(x, y, TACW); pm.set(x + 1, y, TACW); pm.set(x + 2, y, cdark(TACW, .2)); } } // white tactical numbers on the turret sides
function hullTank(o) { // T-72 / T-80 / boss MBT hull
  const { L, W, ph, body, deck } = o, m = 2, pm = new PM(L + m * 2, W + m * 2), b = o.base;
  tracks(pm, m, m + L - 1, m, 2, ph); tracks(pm, m, m + L - 1, m + W - 2, 2, ph);
  pm.rect(m + 1, m + 2, L - 2, W - 4, body);
  // fenders: rubber side skirts (T-72A/T-80), with a gap so the track still shows
  for (let x = m + 3; x < m + L - 2; x++) { if (o.skirt && (x % 5 !== 0)) { pm.set(x, m + 1, cdark(PAL.olb, .12)); pm.set(x, m + W - 2, cdark(PAL.olb, .12)); } }
  // right fender: external fuel cells; left fender: stowage boxes
  for (let x = m + Math.round(L * .4); x < m + L - 4; x += 3) { pm.rect(x, m + W - 3, 2, 1, clight(b, .1)); pm.set(x + 1, m + W - 3, cdark(b, .2)); }
  for (let x = m + Math.round(L * .45); x < m + L - 5; x += 4) { pm.rect(x, m + 2, 3, 1, cdark(b, .15)); pm.set(x, m + 2, clight(b, .12)); }
  // upper glacis with the V-shaped splash board, driver's hatch on the centreline
  pm.rect(m + L - 3, m + 2, 2, W - 4, clight(b, .12)); pm.rect(m + L - 1, m + 3, 1, W - 6, clight(b, .2));
  if (!o.noSplash) { const cy = m + (W - 1) / 2; pm.line(m + L - 2, m + 2, m + L - 4, Math.floor(cy), clight(b, .32)); pm.line(m + L - 4, Math.ceil(cy), m + L - 2, m + W - 3, clight(b, .32)); }
  pm.set(m + L - 5, m + Math.floor(W / 2), cdark(b, .35)); pm.set(m + L - 4, m + Math.floor(W / 2), PAL.glass);
  // engine deck
  if (o.turbine) { // T-80: flat deck, big rectangular gas-turbine exhaust at the rear
    pm.rect(m + 1, m + 3, 3, W - 6, PAL.blk); for (let y = m + 3; y < m + W - 3; y += 2) pm.rect(m + 1, y, 3, 1, PAL.steel);
    for (let x = m + 5; x < m + 4 + deck; x += 3) pm.rect(x, m + 3, 2, W - 6, cdark(b, .12));
  } else for (let x = m + 2; x < m + 2 + deck; x += 2) pm.rect(x, m + 3, 1, W - 6, PAL.old); // louvres
  if (!o.nolog) pm.rect(m, m + 2, 1, W - 4, hexc('#5a4428')); // unditching log on the rear plate
  if (o.drums) for (const y of [m + 2, m + W - 5]) { pm.rect(m - 2, y, 2, 3, hexc('#55532e')); pm.rect(m - 2, y, 2, 1, hexc('#77744a')); pm.set(m - 2, y + 2, hexc('#3a3820')); } // 200-litre drums
  for (let x = m + deck + 3; x < m + L - 6; x += 2) pm.set(x, m + 2, PAL.old); // tow cable
  pm.set(m + L - 2, m + 1, hexc('#d8d4b0')); pm.set(m + L - 2, m + W - 2, hexc('#d8d4b0')); // headlights
  if (o.era) for (let y = m + 3; y < m + W - 3; y += 2) { pm.set(m + L - 2, y, clight(b, .3)); pm.set(m + L - 3, y + 1, cdark(b, .2)); }
  // T-80BV: Kontakt-1 reactive armour bricks, a bold chequer across the glacis and along the skirts
  if (o.eraBold) {
    for (let y = m + 2, k = 0; y < m + W - 2; y += 2, k++) pm.rect(m + L - 3, y, 2, 2, k % 2 ? hexc('#353d24') : hexc('#9aa070'));
    for (let x = m + L - 7, k = 0; x > m + L - 15; x -= 3, k++) for (const yy of [m + 1, m + W - 2]) pm.rect(x, yy, 2, 1, k % 2 ? hexc('#353d24') : hexc('#9aa070'));
  }
  // T-64: no skirts, so the small road wheels show as a row of pale dots on each track
  if (o.wheels) for (let x = m + 2; x < m + L - 1; x += 3) { pm.set(x, m, clight(PAL.trk1, .45)); pm.set(x, m + W - 1, clight(PAL.trk1, .45)); }
  // T-72: two big 200-litre drums on the rear plate, the quickest way to tell it at a glance
  if (o.drumsBig) for (const y of [m + 1, m + W - 5]) { pm.rect(m - 3, y, 3, 4, hexc('#5e5c30')); pm.rect(m - 3, y, 3, 1, hexc('#8a8656')); pm.set(m - 2, y + 2, hexc('#3a3820')); pm.set(m - 3, y + 3, hexc('#2e2c18')); }
  return finish(pm);
}
function turretTank(o) {
  const R = o.R, pm = new PM(2 * R + 1, 2 * R + 1), c = R + .5, col = o.col, ry = Math.round(o.ry - 1);
  // rear stowage bins and the stowed snorkel tube
  pm.rect(R - o.rx - 1, R - 3, 2, 7, cdark(col, .18)); pm.line(R - o.rx, R - 4, R - o.rx + 3, R - ry - 1, hexc('#8a8a6a'));
  // cast turret: rounded, fuller at the front
  const fill = o.plain ? col : camoSov(o.seed || 7, col); pm.ell(c - 1, c, o.rx, o.ry, fill); pm.ell(c + .6, c, o.rx - 1.4, o.ry + .25, fill);
  // 125 mm gun: thermal sleeve bands, fume extractor about a third of the way out, plain muzzle
  const g0 = R + o.rx, ext = g0 + Math.round((o.gun - o.rx) * .32);
  for (let x = g0 - 1; x <= R + o.gun; x++) pm.set(x, R, (x % 3 === 0) ? clight(PAL.gun, .18) : PAL.gun);
  pm.rect(ext, R - 1, 2, 3, cdark(PAL.gun, .05)); pm.set(ext, R - 1, clight(PAL.gun, .2));
  pm.set(R + o.gun, R, PAL.gunN);
  pm.rect(R + o.rx - 2, R - 1, 2, 3, cdark(col, .3)); // mantlet
  // IR searchlight beside the gun: right on the T-72, left on the T-64/T-80
  const sl = o.lightLeft ? -1 : 1; pm.rect(R + o.rx - 2, R + sl * 3 - (sl < 0 ? 1 : 0), 2, 2, hexc('#9a9a84')); pm.set(R + o.rx - 1, R + sl * 3, PAL.glassL);
  // smoke grenade dischargers across the turret front
  for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) pm.set(R + o.rx - 3 - k, R + sd * (ry - (k === 1 ? 0 : 1)), PAL.blk);
  // commander's cupola on the right with the 12.7 mm NSVT; gunner's hatch and sight box on the left
  pm.ell(c - 2, c + 2.2, 1.8, 1.8, cdark(col, .28)); pm.set(R - 3, R + 1, clight(col, .35)); pm.line(R - 1, R + 2, R + 3, R + 3, PAL.blk);
  pm.ell(c - 1.5, c - 2.2, 1.3, 1.3, cdark(col, .22)); pm.rect(R + 1, R - 3, 2, 1, hexc('#4a4a3a')); pm.set(R + 2, R - 3, PAL.glass);
  if (o.era) for (let a = -1.2; a <= 1.2; a += .4) pm.set(Math.round(c - 1 + Math.cos(a) * (o.rx - .8)), Math.round(c + Math.sin(a) * (o.ry - .8)), clight(col, .25));
  if (o.eraBold) for (let a = -1.35, k = 0; a <= 1.36; a += .34, k++) { const bx = Math.round(c - 1.5 + Math.cos(a) * (o.rx - 1.2)), by = Math.round(c - .5 + Math.sin(a) * (o.ry - 1.2)); pm.rect(bx, by, 2, 2, k % 2 ? hexc('#353d24') : hexc('#a4aa78')); }
  if (o.bigLight) { pm.rect(R + o.rx - 4, R + 2, 3, 3, hexc('#c8c8b0')); pm.set(R + o.rx - 3, R + 3, hexc('#f4f4e0')); pm.set(R + o.rx - 4, R + 4, hexc('#7a7a68')); }
  if (o.star !== false) tacMarks(pm, R - 3, R - ry, R + ry);
  if (o.flag) { starAt(pm, R - 4, R - 1); pm.line(R - 5, R + 2, R - 8, R + 4, PAL.blk); pm.rect(R - 11, R + 4, 4, 3, PAL.red); pm.set(R - 10, R + 5, PAL.gold); pm.line(R - 4, R - 2, R - 10, R - 6, PAL.steelL); }
  return finish(pm);
}
function hullBMP(ph) { // BMP-2: ribbed glacis, engine front-right, driver front-left, troop hatches and doors at the rear
  const L = 18, W = 9, m = 2, pm = new PM(L + 4, W + 4), b = camoSov(11, PAL.ol2), B = PAL.ol2;
  tracks(pm, m, m + L - 3, m, 2, ph); tracks(pm, m, m + L - 3, m + W - 2, 2, ph);
  pm.poly([[m + .5, m + 1.5], [m + L - 2, m + 1.5], [m + L, m + 3], [m + L, m + W - 3], [m + L - 2, m + W - 1.5], [m + .5, m + W - 1.5]], b);
  for (let x = m + L - 5; x < m + L; x++) for (let y = m + 2; y < m + W - 2; y++) if (pm.get(x, y)) pm.set(x, y, (x & 1) ? clight(B, .16) : clight(B, .04)); // ribbed glacis
  pm.line(m + L - 5, m + 2, m + L - 5, m + W - 3, clight(B, .25)); // trim vane folded flat
  pm.rect(m + L - 9, m + W - 4, 3, 2, PAL.old); pm.set(m + L - 8, m + W - 4, PAL.blk); pm.set(m + L - 9, m + W - 3, PAL.blk); // engine grille, front-right
  pm.rect(m + L - 8, m + 2, 2, 2, cdark(B, .2)); pm.set(m + L - 7, m + 2, PAL.glass); // driver
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const x = m + 2 + i * 3, y = m + 2 + j * 3; pm.rect(x, y, 2, 2, cdark(B, .2)); pm.set(x, y, clight(B, .15)); } // troop roof hatches
  pm.rect(m, m + 2, 1, 2, clight(B, .18)); pm.rect(m, m + W - 4, 1, 2, clight(B, .18)); // rear doors
  pm.set(m + L - 1, m + 2, hexc('#d8d4b0')); pm.set(m + L - 1, m + W - 3, hexc('#d8d4b0'));
  return finish(pm);
}
function turretBMP() { // two-man turret, 30 mm 2A42 cannon, Konkurs ATGM on the roof
  const R = 11, pm = new PM(2 * R + 1, 2 * R + 1), B = PAL.ol2;
  pm.poly([[R - 3, R - 2.5], [R - 1, R - 3.5], [R + 2.5, R - 3], [R + 4, R - 1], [R + 4, R + 2], [R + 2.5, R + 4], [R - 1, R + 4.5], [R - 3, R + 3.5]], camoSov(13, B));
  for (let x = R + 4; x <= R + 11; x++) pm.set(x, R, PAL.gun);
  pm.rect(R + 10, R, 2, 1, PAL.gunN); pm.set(R + 11, R - 1, PAL.gunN); pm.set(R + 11, R + 1, PAL.gunN); // muzzle brake
  pm.rect(R - 1, R - 3, 5, 1, hexc('#7a7a5a')); pm.set(R + 3, R - 3, PAL.blk); pm.set(R - 1, R - 3, hexc('#5a5a40')); // Konkurs tube
  pm.ell(R - .5, R + 2.5, 1.2, 1.2, cdark(B, .28)); pm.ell(R - .5, R - .8, 1, 1, cdark(B, .2)); // hatches
  for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) pm.set(R - 2 + k, R + sd * 4 + (sd > 0 ? 0 : 0), PAL.blk); // 902V smoke dischargers
  tacMarks(pm, R - 3, R - 2, R + 3);
  return finish(pm);
}
function hullBRDM(ph) { // BRDM-2: boat hull, four big wheels, BPU-1 cone turret with 14.5 mm KPVT
  const L = 16, W = 7, m = 2, pm = new PM(L + 4, W + 4), B = PAL.ol2;
  const wl = (x, y) => { pm.rect(x, y, 3, 1, ((x + ph) & 1) ? PAL.wheel : PAL.trk2); pm.set(x + 1, y, PAL.trk3); };
  wl(m + 2, m); wl(m + 10, m); wl(m + 2, m + W - 1); wl(m + 10, m + W - 1);
  pm.poly([[m + .5, m + 1], [m + L - 5, m + 1], [m + L - .2, m + 2.4], [m + L - .2, m + W - 2.4], [m + L - 5, m + W - 1], [m + .5, m + W - 1]], camoSov(15, B));
  pm.rect(m + L - 3, m + 2, 2, 1, PAL.glass); pm.rect(m + L - 3, m + W - 3, 2, 1, PAL.glass); pm.set(m + L - 4, m + 2, cdark(B, .3)); pm.set(m + L - 4, m + W - 3, cdark(B, .3)); // armoured windscreens
  for (let x = m + 1; x < m + 5; x += 2) pm.rect(x, m + 2, 1, W - 4, PAL.old); // engine grille at the rear
  const tc = m + 8, cy = m + W / 2; pm.ell(tc, cy, 2.3, 2.3, cdark(B, .08)); pm.ell(tc - .4, cy - .4, 1, 1, clight(B, .1));
  for (let x = tc + 2; x <= tc + 6; x++) pm.set(x, Math.floor(cy), PAL.gun); pm.set(tc + 6, Math.floor(cy), PAL.gunN); pm.set(tc + 2, Math.floor(cy) + 1, PAL.gun); pm.set(tc + 3, Math.floor(cy) + 1, PAL.gunN);
  pm.set(m + L - 1, m + 2, hexc('#d8d4b0')); pm.set(m + L - 1, m + W - 3, hexc('#d8d4b0'));
  return finish(pm);
}
function hullShilka(ph) { return hullTank({ L: 18, W: 10, ph, body: camoSov(17, PAL.ol), base: PAL.ol, deck: 4, nolog: true, noSplash: true }); }
function turretShilka() { // ZSU-23-4: big flat box turret, four 23 mm guns in two stacked pairs, Gun Dish radar at the rear
  const R = 13, pm = new PM(2 * R + 1, 2 * R + 1), B = PAL.ol2;
  pm.poly([[R - 6, R - 4.5], [R + 3, R - 4.5], [R + 5.5, R - 3], [R + 5.5, R + 4], [R + 3, R + 5.5], [R - 6, R + 5.5]], camoSov(19, B));
  pm.rect(R - 5, R - 4, 8, 1, clight(B, .12));
  for (const dy of [-2, 3]) { pm.rect(R + 5, R + dy - 1, 2, 2, cdark(B, .25)); for (let x = R + 6; x <= R + 12; x++) { pm.set(x, R + dy, x > R + 11 ? PAL.gunN : PAL.gun); if (x < R + 10) pm.set(x, R + dy - 1, cdark(PAL.gun, .25)); } }
  pm.rect(R - 9, R - 3, 1, 7, PAL.steelL); pm.rect(R - 8, R - 2, 2, 5, PAL.steel); pm.set(R - 7, R, PAL.blk); // radar dish on its mast
  pm.ell(R + .5, R - 1.5, 1.2, 1.2, cdark(B, .28)); pm.ell(R - 2.5, R + 2.5, 1.2, 1.2, cdark(B, .22)); // hatches
  pm.set(R + 3, R + 1, PAL.glass);
  tacMarks(pm, R - 4, R - 4, R + 5);
  return finish(pm);
}
function bodyHind() {
  const pm = new PM(36, 30), cy = 15;
  const sk = (x, y) => { const n = vnoise(x * .22, y * .22, 21); return n > .55 ? hexc('#8a7a4a') : n > .35 ? PAL.ol2 : hexc('#5a5a34'); };
  // tail boom
  pm.rect(3, cy - 1, 12, 2, sk); pm.rect(2, cy - 4, 3, 8, sk); // tail plane
  pm.line(1, cy - 5, 1, cy + 4, PAL.steel); // tail rotor
  // fuselage
  pm.ell(20, cy, 10, 3.2, sk);
  pm.ell(29, cy, 4, 2.2, sk);
  // canopies
  pm.ell(30.5, cy, 2, 1.6, PAL.glass); pm.set(31, cy - 1, PAL.glassL);
  pm.ell(26.5, cy, 1.8, 1.7, PAL.glass); pm.set(27, cy - 1, PAL.glassL);
  pm.set(33, cy, PAL.gun); pm.set(34, cy, PAL.gunN);
  // stub wings + pods
  pm.rect(17, cy - 11, 3, 22, sk);
  for (const y of [cy - 10, cy - 7, cy + 6, cy + 9]) { pm.rect(16, y, 5, 2, PAL.steel); pm.set(20, y, PAL.blk); }
  // engines
  pm.rect(17, cy - 2, 6, 1, PAL.old); pm.rect(17, cy + 1, 6, 1, PAL.old); pm.set(16, cy - 2, PAL.blk); pm.set(16, cy + 1, PAL.blk);
  pm.ell(20, cy, 1.2, 1.2, PAL.steel);
  starAt(pm, 8, cy);
  return finish(pm, .2, .3);
}
function infantry(cols, ph) {
  const pm = new PM(9, 9), c = 4.5;
  // feet / legs
  if (ph === 0) { pm.set(2, 3, cols.d); pm.set(1, 5, cols.d); } else { pm.set(1, 3, cols.d); pm.set(2, 5, cols.d); }
  pm.ell(c - .3, c, 1.8, 2.7, cols.b);
  pm.set(2, 4, cols.pack);
  pm.ell(c + .3, c, 1.35, 1.35, cols.h);
  pm.line(5, 5, 7, 5, PAL.blk); pm.set(5, 6, cols.b);
  return finish(pm, .25, .3);
}
// --------------------- Soviet additions (1986 order of battle) ---------------------
function wheels(pm, xs, y0, y1, ph) { for (const x of xs) for (const y of [y0, y1]) { pm.rect(x, y, 2, 1, ((x + ph) & 1) ? PAL.wheel : PAL.trk2); pm.set(x + (ph & 1), y, PAL.trk3); } }
function hullPT76(ph) { // PT-76B: long flat boat hull, water-jet outlets at the stern
  const L = 21, W = 10, m = 2, pm = new PM(L + 4, W + 4), B = PAL.ol2;
  tracks(pm, m, m + L - 4, m, 2, ph); tracks(pm, m, m + L - 4, m + W - 2, 2, ph);
  pm.poly([[m + .5, m + 1.5], [m + L - 5, m + 1.5], [m + L, m + 3.5], [m + L, m + W - 3.5], [m + L - 5, m + W - 1.5], [m + .5, m + W - 1.5]], camoSov(33, B));
  pm.line(m + L - 3, m + 3, m + L - 3, m + W - 4, clight(B, .3)); // trim vane folded on the bow
  for (let x = m + 2; x < m + 7; x += 2) pm.rect(x, m + 3, 1, W - 6, PAL.old); // engine louvres
  pm.rect(m, m + 3, 1, 2, PAL.blk); pm.rect(m, m + W - 5, 1, 2, PAL.blk); // water-jet outlets
  pm.set(m + L - 1, m + 3, hexc('#d8d4b0')); pm.set(m + L - 1, m + W - 4, hexc('#d8d4b0'));
  return finish(pm);
}
function turretPT76() { // shallow cone turret, 76 mm D-56T with a double-baffle muzzle brake
  const R = 14, pm = new PM(2 * R + 1, 2 * R + 1), c = R + .5, B = PAL.ol2;
  pm.ell(c, c, 4.2, 3.8, camoSov(35, B)); pm.ell(c + .8, c, 2.8, 3.3, camoSov(35, clight(B, .04)));
  for (let x = R + 4; x <= R + 13; x++) pm.set(x, R, PAL.gun); pm.rect(R + 12, R - 1, 2, 3, PAL.gunN); pm.set(R + 13, R, PAL.gun);
  pm.ell(c - 1.2, c + 1.5, 1.3, 1.3, cdark(B, .28)); pm.ell(c - 1.5, c - 1.5, 1.1, 1.1, cdark(B, .2));
  tacMarks(pm, R - 3, R - 3, R + 3);
  return finish(pm);
}
function hullGrad(ph) { // Ural-375D 6x6: cab and bonnet at the front, rocket pack on the bed
  const L = 21, W = 7, m = 2, pm = new PM(L + 4, W + 4), B = hexc('#58663a');
  wheels(pm, [m + L - 5, m + 4, m + 7], m, m + W - 1, ph);
  pm.rect(m + 1, m + 1, L - 7, W - 2, cdark(B, .12)); // flat bed
  pm.rect(m + L - 6, m + 1, 3, W - 2, B); pm.rect(m + L - 6, m + 2, 2, W - 4, PAL.glass); pm.set(m + L - 5, m + 2, PAL.glassL); // cab roof and windscreen
  pm.rect(m + L - 3, m + 1.5, 3, W - 3, clight(B, .08)); pm.rect(m + L - 1, m + 2, 1, W - 4, PAL.old); // bonnet and grille
  pm.rect(m + L - 7, m + 1, 1, W - 2, PAL.blk);
  return finish(pm);
}
function turretGrad(empty) { // 40-round 122 mm launcher pack, four rows of ten tubes
  const R = 10, pm = new PM(2 * R + 1, 2 * R + 1), B = hexc('#55633a');
  pm.rect(R - 6, R - 3, 12, 7, B); pm.rect(R - 6, R - 3, 12, 1, clight(B, .15));
  for (let y = R - 2; y <= R + 3; y += 2) pm.rect(R - 5, y, 10, 1, cdark(B, .25));
  for (let y = R - 3; y <= R + 3; y++) pm.set(R + 6, y, empty ? PAL.blk : (y & 1 ? hexc('#8a8a70') : PAL.blk)); // tube mouths
  pm.rect(R - 7, R - 1, 1, 3, PAL.steel);
  return finish(pm);
}
function hullSA8(ph) { // 9A33 TELAR on the BAZ-5937 6x6 amphibious chassis
  const L = 18, W = 8, m = 2, pm = new PM(L + 4, W + 4), B = hexc('#5c6a3e');
  wheels(pm, [m + 2, m + 6, m + 12], m, m + W - 1, ph);
  pm.poly([[m + .5, m + 1], [m + L - 4, m + 1], [m + L, m + 2.6], [m + L, m + W - 2.6], [m + L - 4, m + W - 1], [m + .5, m + W - 1]], camoSov(37, B));
  pm.rect(m + L - 3, m + 2, 2, W - 4, PAL.glass); pm.set(m + L - 3, m + 2, PAL.glassL);
  for (let x = m + 1; x < m + 4; x += 2) pm.rect(x, m + 2, 1, W - 4, PAL.old);
  return finish(pm);
}
function turretSA8() { // six 9M33 missiles in two triple racks either side of the guidance radar
  const R = 12, pm = new PM(2 * R + 1, 2 * R + 1), B = hexc('#5c6a3e');
  pm.rect(R - 4, R - 3, 7, 7, camoSov(39, B)); pm.rect(R - 4, R - 3, 7, 1, clight(B, .14));
  for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { const y = R + sd * (4 + k % 2), x0 = R - 3 + k; pm.rect(x0, y, 7, 1, hexc('#c8c8b8')); pm.set(x0 + 6, y, hexc('#7a7a6a')); pm.set(x0, y, hexc('#e8e8d8')); }
  pm.ell(R + 3.5, R + .5, 1.6, 1.6, PAL.steelL); pm.set(R + 3, R, PAL.blk); // tracking radar
  pm.rect(R - 1, R - 1, 2, 2, PAL.steel); // search radar mast (the rotating dish is drawn live)
  return finish(pm);
}
function hullSA13(ph) { // MT-LB: low tracked tractor body
  const L = 17, W = 9, m = 2, pm = new PM(L + 4, W + 4), B = PAL.ol;
  tracks(pm, m, m + L - 1, m, 2, ph); tracks(pm, m, m + L - 1, m + W - 2, 2, ph);
  pm.rect(m + 1, m + 2, L - 2, W - 4, camoSov(41, B));
  pm.rect(m + L - 5, m + 2, 3, W - 4, clight(B, .1)); pm.rect(m + L - 4, m + 2, 2, 2, PAL.glass); pm.set(m + L - 4, m + W - 4, PAL.glass); // cab with windows
  pm.rect(m + 1, m + 3, 1, W - 6, clight(B, .15)); // rear doors
  pm.rect(m + 3, m + 2, 2, 2, cdark(B, .2)); pm.rect(m + 3, m + W - 4, 2, 2, cdark(B, .2)); // roof hatches
  return finish(pm);
}
function turretSA13() { // Strela-10: four missile canisters around a small turret with the range-only radar
  const R = 9, pm = new PM(2 * R + 1, 2 * R + 1), B = cdark(PAL.ol, .05);
  pm.ell(R + .5, R + .5, 2.4, 2.4, camoSov(43, B));
  for (const sd of [-1, 1]) { pm.rect(R - 3, R + sd * 3 - (sd < 0 ? 1 : 0), 8, 2, hexc('#6e7448')); pm.set(R + 4, R + sd * 3, PAL.blk); pm.set(R + 4, R + sd * 3 - sd, cdark(hexc('#6e7448'), .3)); }
  pm.rect(R - 1, R - 1, 3, 1, PAL.steelL); pm.rect(R - 1, R + 1, 3, 1, PAL.steelL);
  return finish(pm);
}
function hullR145(ph) { // R-145BM "Chaika" on the BTR-60 eight-wheeler
  const L = 19, W = 7, m = 2, pm = new PM(L + 4, W + 4), B = hexc('#5a683c');
  wheels(pm, [m + 2, m + 6, m + 11, m + 15], m, m + W - 1, ph);
  pm.poly([[m + .5, m + 1], [m + L - 5, m + 1], [m + L, m + 2.6], [m + L, m + W - 2.6], [m + L - 5, m + W - 1], [m + .5, m + W - 1]], camoSov(45, B));
  pm.rect(m + L - 4, m + 2, 1, W - 4, PAL.glass); pm.set(m + L - 4, m + 2, PAL.glassL);
  pm.rect(m + 5, m + 2, 7, W - 4, clight(B, .08)); pm.rect(m + 5, m + 2, 7, 1, clight(B, .18)); // raised radio compartment roof
  for (let x = m + 1; x < m + 4; x += 2) pm.rect(x, m + 2, 1, W - 4, PAL.old);
  pm.set(m + 6, m + 3, PAL.steelL); pm.set(m + 10, m + 3, PAL.steelL); pm.set(m + 8, m + W - 3, PAL.steelL); // antenna bases
  tacMarks(pm, m + 13, m + 1, m + W - 2);
  return finish(pm);
}
function hullBTR70(ph) { // BTR-70: eight wheels, boat hull, two-part side doors, engines at the rear
  const L = 19, W = 7, m = 2, pm = new PM(L + 4, W + 4), B = hexc('#5c6a3c');
  wheels(pm, [m + 2, m + 6, m + 11, m + 15], m, m + W - 1, ph);
  pm.poly([[m + .5, m + 1], [m + L - 5, m + 1], [m + L, m + 2.6], [m + L, m + W - 2.6], [m + L - 5, m + W - 1], [m + .5, m + W - 1]], camoSov(53, B));
  pm.rect(m + L - 4, m + 2, 1, W - 4, PAL.glass); pm.set(m + L - 4, m + 2, PAL.glassL); // armoured windscreens
  for (let x = m + 1; x < m + 5; x += 2) pm.rect(x, m + 2, 1, W - 4, PAL.old); // twin engine grilles
  pm.rect(m + 6, m + 2, 2, 1, cdark(B, .25)); pm.rect(m + 9, m + 2, 2, 1, cdark(B, .25)); pm.rect(m + 6, m + W - 3, 2, 1, cdark(B, .25)); pm.rect(m + 9, m + W - 3, 2, 1, cdark(B, .25)); // roof hatches
  pm.set(m + L - 1, m + 2, hexc('#d8d4b0')); pm.set(m + L - 1, m + W - 3, hexc('#d8d4b0'));
  tacMarks(pm, m + 7, m + 1, m + W - 2);
  return finish(pm);
}
function turretBTR() { // BPU-1 cone with the 14.5 mm KPVT and coaxial PKT
  const R = 9, pm = new PM(2 * R + 1, 2 * R + 1), B = hexc('#5c6a3c');
  pm.ell(R + .5, R + .5, 2.4, 2.4, cdark(B, .06)); pm.ell(R, R, 1, 1, clight(B, .12));
  for (let x = R + 2; x <= R + 8; x++) pm.set(x, R, PAL.gun); pm.set(R + 8, R, PAL.gunN); pm.set(R + 2, R + 1, PAL.gun); pm.set(R + 3, R + 1, PAL.gunN);
  return finish(pm);
}
// Mi-26 Halo: twice the length of a Hip. Pod fuselage, twin engines side by side on the roof, rear clamshell
// doors and ramp, a long boom with a big tail rotor. The eight-blade main rotor is drawn live by the renderer.
function bodyMi26() {
  const pm = new PM(88, 34), cy = 17;
  const sk = (x, y) => { const n = vnoise(x * .12, y * .16, 83); return n > .64 ? hexc('#8a8460') : n > .4 ? hexc('#5e6a40') : hexc('#6e7a4a'); };
  pm.rect(5, cy - 2, 26, 4, sk); pm.rect(3, cy - 1, 4, 2, sk);                                // tail boom
  pm.rect(10, cy - 8, 3, 16, sk); pm.set(10, cy - 8, PAL.old); pm.set(10, cy + 7, PAL.old);     // stabiliser
  pm.rect(1, cy - 7, 3, 3, sk); pm.line(0, cy - 8, 0, cy + 7, PAL.steel); pm.line(1, cy - 8, 1, cy - 4, PAL.steelL); // fin and tail rotor
  pm.ell(52, cy, 26, 8.4, sk); pm.ell(78, cy, 7, 6.6, sk);                                     // the pod and nose
  pm.ell(83.5, cy, 2.6, 4.2, PAL.glass); pm.set(84, cy - 2, PAL.glassL); pm.set(85, cy + 1, PAL.glassL); // flight deck glazing
  for (const sd of [-1, 1]) {
    const ey = cy + sd * 3 - (sd < 0 ? 1 : 0);
    pm.rect(42, ey - 1, 26, 3, hexc('#8a8c78')); pm.rect(42, ey - 1, 26, 1, hexc('#a8aa94'));    // D-136 engine cowlings
    pm.rect(68, ey - 1, 2, 3, hexc('#2e3024')); pm.set(69, ey, hexc('#c8c8b0'));                 // intake with its dust filter
    pm.rect(40, ey - 1, 2, 3, hexc('#26241c'));                                                 // exhaust
    for (let x = 32; x < 72; x += 4) pm.set(x, cy + sd * 7, PAL.glass);                         // cabin windows
    pm.rect(45, cy + sd * 9 - (sd < 0 ? 1 : 0), 6, 2, cdark(hexc('#6e7a4a'), .3));               // main gear sponsons
  }
  pm.ell(54, cy, 2.6, 2.6, hexc('#3a3a30')); pm.set(54, cy, hexc('#8a8a7a'));                    // rotor mast
  pm.line(27, cy - 6, 27, cy + 5, cdark(hexc('#6e7a4a'), .4)); pm.line(29, cy - 7, 29, cy + 6, cdark(hexc('#6e7a4a'), .25)); // clamshell doors
  starAt(pm, 18, cy); starAt(pm, 36, cy - 5); starAt(pm, 36, cy + 5);
  return finish(pm, .2, .3);
}
function bodyHip() { // Mi-8T: long fuselage, external tanks, clamshell doors, tail boom
  const pm = new PM(42, 22), cy = 11;
  const sk = (x, y) => { const n = vnoise(x * .2, y * .2, 51); return n > .62 ? hexc('#6a6a3e') : PAL.ol2; };
  pm.rect(3, cy - 1, 15, 2, sk); pm.rect(2, cy - 4, 2, 8, sk); pm.line(1, cy - 4, 1, cy + 3, PAL.steel); // boom, stabiliser, tail rotor
  pm.ell(26, cy, 11, 3.6, sk); pm.ell(37, cy, 2.6, 3, sk);
  pm.ell(38.2, cy, 1.6, 2.2, PAL.glass); pm.set(39, cy - 1, PAL.glassL); // glazed nose
  for (const sd of [-1, 1]) { pm.rect(26, cy + sd * 4 - (sd < 0 ? 1 : 0), 7, 2, hexc('#5a5a34')); pm.set(32, cy + sd * 4, cdark(PAL.ol2, .3)); } // external fuel tanks
  pm.rect(25, cy - 2, 7, 1, PAL.old); pm.rect(25, cy + 1, 7, 1, PAL.old); // engine intakes
  pm.line(15, cy - 2, 15, cy + 1, cdark(PAL.ol2, .3)); // clamshell doors
  for (let x = 18; x < 25; x += 2) { pm.set(x, cy - 3, PAL.glass); pm.set(x, cy + 2, PAL.glass); } // cabin windows
  starAt(pm, 9, cy);
  return finish(pm, .2, .3);
}
// ------------------------------ NATO --------------------------------------
function hullNATO(o) {
  const { L, W, ph } = o, m = 2, pm = new PM(L + 4, W + 4), b = camoNATO(o.seed || 3);
  tracks(pm, m, m + L - 1, m, 2, ph); tracks(pm, m, m + L - 1, m + W - 2, 2, ph);
  if (o.m113) {
    pm.rect(m, m + 1, L, W - 2, b);
    pm.rect(m + L - 3, m + 1, 2, W - 2, clight(PAL.nG, .12));
    for (let y = m + 2; y < m + W - 2; y += 2) pm.set(m + L - 1, y, clight(PAL.nG, .25)); // trim vane
    pm.rect(m, m + 2, 2, W - 4, cdark(PAL.nG, .2)); // ramp
    pm.rect(m + 3, m + 2, 3, 3, cdark(PAL.nG, .15)); pm.set(m + 3, m + 2, clight(PAL.nG, .2));
    pm.set(m + L - 2, m + 2, PAL.glassL);
  } else {
    pm.rect(m + 1, m + 2, L - 2, W - 4, b);
    for (let x = m + 2; x < m + L - 2; x++) { pm.set(x, m + 1, cdark(PAL.nG, .1)); pm.set(x, m + W - 2, cdark(PAL.nG, .1)); }
    pm.rect(m + L - 3, m + 2, 2, W - 4, clight(PAL.nG, .12));
    for (let x = m + 2; x < m + 2 + (o.deck || 4); x += 2) pm.rect(x, m + 3, 1, W - 6, PAL.nK);
    if (o.cab) { pm.rect(m + L - 6, m + 1, 5, W - 2, b); pm.rect(m + L - 2, m + 2, 1, W - 4, PAL.glass); pm.set(m + L - 2, m + 3, PAL.glassL); pm.rect(m + L - 6, m + 1, 1, W - 2, cdark(PAL.nG, .3)); }
    if (o.open) { pm.rect(m + 1, m + 3, 6, W - 6, hexc('#6a6a5a')); pm.rect(m + 2, m + 4, 1, 1, PAL.sol); pm.rect(m + 4, m + W - 5, 1, 1, PAL.sol); pm.rect(m, m + 3, 1, W - 6, PAL.steel); }
    if (o.abrams) { for (let x = m + 2; x < m + 7; x++) if (x & 1) pm.rect(x, m + 3, 1, W - 6, PAL.nK); pm.rect(m + L - 4, m + 3, 1, W - 6, clight(PAL.nG, .2)); pm.rect(m, m + 3, 1, W - 6, PAL.blk); for (let y = m + 3; y < m + W - 3; y += 2) pm.set(m, y, PAL.steel); } // turbine exhaust grille on the rear plate
    if (o.ifv) { pm.rect(m, m + 3, 1, W - 6, clight(PAL.nG, .15)); pm.set(m, m + 3, PAL.nK); pm.set(m, m + W - 4, PAL.nK); pm.rect(m + L - 2, m + 2, 1, W - 4, clight(PAL.nG, .28)); pm.rect(m + L - 5, m + W - 5, 2, 2, PAL.nK); } // Bradley: rear ramp, trim vane, engine grille front-right
    pm.rect(m + L - 5, m + 2, 2, 2, cdark(PAL.nG, .22)); pm.set(m + L - 4, m + 2, PAL.glass); // driver's hatch, front-left
  }
  pm.set(m + L - 1, m + 1, hexc('#d8d4b0')); pm.set(m + L - 1, m + W - 2, hexc('#d8d4b0')); // headlights / blackout lights
  return finish(pm);
}
function turretNATO(R, fn) { const pm = new PM(2 * R + 1, 2 * R + 1); fn(pm, R, camoNATO(R * 7 + 1)); return finish(pm); }
const TUR = {
  m109: () => turretNATO(16, (p, R, b) => { p.rect(R - 5, R - 4, 10, 9, b); p.rect(R - 5, R - 4, 10, 1, clight(PAL.nG, .15)); for (let x = R + 5; x <= R + 15; x++) p.set(x, R, PAL.gun); p.rect(R + 14, R - 1, 2, 3, PAL.gunN); p.rect(R + 9, R - 1, 2, 3, PAL.gun); p.set(R + 9, R - 1, clight(PAL.gun, .2)); p.rect(R - 6, R - 3, 1, 7, cdark(PAL.nG, .3)); p.ell(R + 2.5, R + 3, 1.3, 1.3, cdark(PAL.nG, .3)); p.line(R + 3, R + 3, R + 6, R + 4, PAL.blk); p.rect(R - 3, R - 3, 2, 2, cdark(PAL.nG, .3)); p.set(R - 2, R + 2, PAL.steelL); p.line(R - 4, R + 3, R - 1, R + 3, PAL.blk); }),
  m110: () => turretNATO(17, (p, R) => { p.rect(R - 4, R - 3, 7, 7, hexc('#5e6448')); p.rect(R - 1, R - 1, 17, 3, PAL.gun); p.rect(R - 1, R - 1, 17, 1, clight(PAL.gun, .25)); p.rect(R + 15, R - 1, 1, 3, PAL.gunN); p.rect(R - 3, R - 4, 3, 1, PAL.steel); p.rect(R - 3, R + 4, 3, 1, PAL.steel); p.set(R - 5, R - 2, PAL.sol); p.set(R - 5, R + 2, PAL.sol); }),
  mlrs: () => turretNATO(9, (p, R, b) => { p.rect(R - 5, R - 4, 10, 9, b); p.rect(R - 5, R, 10, 1, PAL.nK); for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { p.set(R + 4, R - 3 + j * 1 + (j ? 0 : 0) + (i > 2 ? 0 : 0), null); } for (let i = 0; i < 6; i++) { p.set(R - 4 + i + (i > 2 ? 1 : 0), R - 3, PAL.blk); p.set(R - 4 + i + (i > 2 ? 1 : 0), R + 3, PAL.blk); p.set(R - 4 + i + (i > 2 ? 1 : 0), R - 2, hexc('#3a3a30')); p.set(R - 4 + i + (i > 2 ? 1 : 0), R + 2, hexc('#3a3a30')); } p.rect(R + 4, R - 4, 1, 9, clight(PAL.nG, .2)); }),
  /* M163: a small one-man turret on the M113, the six-barrelled M168 gun out front, the range-only radar dish on the
     right, the gunner's glazed hatch on the left (redrawn 1 Dec) */
  m163: () => turretNATO(11, (p, R, b) => {
    p.ell(R, R + .5, 3.2, 3.4, b); p.ell(R - .5, R - .5, 1.6, 1.4, clight(PAL.nG, .12));   // the turret ring and its lit top
    for (let x = R + 2; x <= R + 9; x++) { p.set(x, R - 1, PAL.gun); p.set(x, R, cdark(PAL.gun, .25)); p.set(x, R + 1, PAL.gun); }   // the barrel cluster
    p.set(R + 4, R - 1, PAL.steel); p.set(R + 4, R + 1, PAL.steel); p.set(R + 7, R - 1, PAL.steel); p.set(R + 7, R + 1, PAL.steel);   // barrel clamps
    p.rect(R + 9, R - 1, 1, 3, PAL.gunN);
    p.ell(R + 1, R + 4.6, 1.6, 1.6, PAL.steel); p.set(R + 1, R + 4, PAL.steelL); p.set(R, R + 3, cdark(PAL.gun, .2));   // radar dish on its arm
    p.rect(R - 2, R - 4, 3, 2, PAL.glass); p.set(R - 1, R - 4, PAL.glassL);   // gunner's glazing
    p.rect(R - 4, R - 1, 2, 3, cdark(PAL.nG, .3));   // ammunition feed behind
  }),
  itv: () => turretNATO(9, (p, R) => { p.rect(R - 1, R - 1, 3, 3, PAL.steel); p.rect(R + 1, R - 4, 4, 9, hexc('#5a6640')); p.rect(R + 1, R - 4, 4, 1, hexc('#7a8658')); p.rect(R + 5, R - 5, 4, 3, PAL.gunL || clight(PAL.gun, .25)); p.rect(R + 5, R + 3, 4, 3, PAL.gunL || clight(PAL.gun, .25)); p.rect(R + 5, R - 5, 4, 1, clight(PAL.gun, .45)); p.rect(R + 5, R + 3, 4, 1, clight(PAL.gun, .45)); p.set(R + 8, R - 4, PAL.blk); p.set(R + 8, R + 4, PAL.blk); p.rect(R + 2, R - 1, 2, 3, hexc('#2e3422')); p.set(R + 3, R, PAL.glassL); }),   // M901 hammerhead: twin TOW tubes either side of the sight
  gepard: () => turretNATO(14, (p, R, b) => { p.rect(R - 5, R - 4, 10, 9, b); p.rect(R - 5, R - 4, 10, 1, clight(PAL.nG, .15)); for (const dy of [-6, 6]) { p.rect(R - 2, R + dy - 1, 5, 3, cdark(PAL.nG, .15)); for (let x = R + 3; x <= R + 13; x++) p.set(x, R + dy, x > R + 11 ? PAL.gunN : PAL.gun); } p.ell(R + 4.5, R + .5, 1.6, 1.6, PAL.steelL); p.set(R + 4, R, PAL.blk); p.rect(R - 7, R - 4, 2, 9, PAL.steel); p.rect(R - 7, R - 4, 1, 9, PAL.steelL); p.set(R - 6, R, PAL.blk); }), // tracking radar front, search radar rear
  abrams: () => turretNATO(17, (p, R, b) => { p.poly([[R - 7, R - 4], [R + 3, R - 5], [R + 6, R - 2], [R + 6, R + 3], [R + 3, R + 6], [R - 7, R + 5]], b); for (let y = R - 3; y <= R + 4; y++) if (y & 1) p.set(R - 8, y, PAL.nK); p.rect(R - 9, R - 3, 1, 8, PAL.steel); for (let x = R + 6; x <= R + 16; x++) p.set(x, R, x > R + 9 && x < R + 12 ? clight(PAL.gun, .2) : PAL.gun); p.set(R + 16, R, PAL.gunN); for (let y = R - 4; y <= R + 5; y += 3) p.set(R - 10, y, PAL.steel); p.ell(R - 2.5, R + 2.5, 1.6, 1.6, cdark(PAL.nG, .3)); p.line(R - 2, R + 2, R + 2, R + 3, PAL.blk); p.ell(R - 2, R - 2.5, 1.3, 1.3, cdark(PAL.nG, .2)); p.line(R - 1, R - 3, R + 2, R - 4, PAL.blk); p.set(R + 3, R - 3, PAL.glassL); }),
  bradley: () => turretNATO(12, (p, R, b) => { p.rect(R - 3, R - 2, 7, 6, b); p.rect(R - 2, R - 5, 5, 3, hexc('#56603a')); p.set(R + 2, R - 4, PAL.blk); p.set(R + 2, R - 3, PAL.blk); for (let x = R + 4; x <= R + 11; x++) p.set(x, R, PAL.gun); p.set(R + 11, R, PAL.gunN); p.set(R + 6, R, clight(PAL.gun, .3)); p.set(R - 1, R + 1, PAL.glassL); }),
  m60: () => turretNATO(8, (p, R) => { p.ell(R - .5, R + .5, 1.8, 2.4, PAL.sol); p.ell(R + .2, R + .5, 1.2, 1.2, PAL.helm); for (let x = R + 2; x <= R + 7; x++) p.set(x, R, PAL.blk); p.set(R + 5, R - 1, PAL.steel); p.set(R + 5, R + 1, PAL.steel); p.set(R + 1, R - 1, PAL.gold); }),
  milan: () => turretNATO(7, (p, R) => { p.line(R, R, R - 3, R - 3, PAL.blk); p.line(R, R, R - 3, R + 3, PAL.blk); p.line(R, R, R + 2, R + 3, PAL.blk); p.rect(R - 2, R - 1, 8, 2, hexc('#6a7046')); p.set(R + 5, R - 1, PAL.blk); p.set(R + 5, R, PAL.blk); p.rect(R - 1, R - 2, 2, 1, PAL.steel); }),
  stinger: () => turretNATO(8, (p, R) => { p.ell(R - .5, R + .5, 1.8, 2.5, PAL.sol); p.ell(R + .3, R + .5, 1.25, 1.25, PAL.helm); p.rect(R - 3, R - 2, 10, 2, hexc('#5a6a40')); p.set(R + 6, R - 2, PAL.blk); p.set(R + 6, R - 1, PAL.blk); p.set(R + 2, R - 3, PAL.steelL); }),
};

function emplacement() {
  const pm = new PM(46, 40), cx = 23, cy = 21;
  pm.ell(cx, cy, 21, 17, (x, y) => { const n = hash2(x, y, 41); return n < .25 ? PAL.dirt2 : n > .86 ? PAL.dirt3 : PAL.dirt; });
  pm.ell(cx, cy, 15, 11.5, (x, y) => { const n = hash2(x, y, 42); return n < .3 ? PAL.dirt4 : PAL.dirt2; });
  bagArc(pm, cx, cy, 18, Math.PI * 0.95, Math.PI * 2.05, .3);
  bagArc(pm, cx, cy, 18, Math.PI * .15, Math.PI * .45, .3);
  crate(pm, 4, 29, 4, 3); crate(pm, 37, 30, 4, 3, PAL.crateD); crate(pm, 40, 26, 3, 3);
  pm.set(9, 33, PAL.gold); pm.set(10, 33, PAL.goldD); pm.set(11, 34, PAL.gold); // spent casings
  return finish(pm, .12, .2);
}
function trenchBase(lv, br) {
  const pm = new PM(46, 40), cx = 23, cy = 21;
  pm.ell(cx, cy, 21, 16, (x, y) => { const n = hash2(x, y, 51); return n < .25 ? PAL.dirt2 : n > .86 ? PAL.dirt3 : PAL.dirt; });
  const zz = [[4, 23], [10, 18], [16, 24], [22, 18], [28, 24], [34, 18], [41, 22]];
  for (let i = 0; i < zz.length - 1; i++) pm.thick(zz[i][0], zz[i][1], zz[i + 1][0], zz[i + 1][1], 2.2, PAL.dirt3);
  for (let i = 0; i < zz.length - 1; i++) pm.thick(zz[i][0], zz[i][1], zz[i + 1][0], zz[i + 1][1], 1.3, (x, y) => hash2(x, y, 3) > .8 ? PAL.wood : PAL.dirt4);
  // parapets
  for (let i = 0; i < zz.length - 1; i++) { const [x0, y0] = zz[i], [x1, y1] = zz[i + 1]; for (let t = 0; t <= 1; t += .34) bag(pm, Math.round(lerp(x0, x1, t)) - 1, Math.round(lerp(y0, y1, t)) - 5); }
  if (lv >= 2) for (let i = 0; i < zz.length - 1; i++) { const [x0, y0] = zz[i], [x1, y1] = zz[i + 1]; for (let t = .17; t <= 1; t += .34) bag(pm, Math.round(lerp(x0, x1, t)) - 1, Math.round(lerp(y0, y1, t)) + 3); }
  // a crew stays in the trench when the riflemen go forward: helmets along the firing line and an M60 on its bipod
  const helm = (x, y) => { pm.rect(x, y, 2, 2, PAL.helm); pm.set(x, y, clight(PAL.helm, .35)); pm.set(x + 1, y + 1, cdark(PAL.helm, .3)); };
  for (const [hx, hy] of [[9, 19], [21, 20], [33, 19]].concat(lv >= 2 ? [[15, 21], [27, 21]] : []).concat(lv >= 3 ? [[39, 20]] : [])) helm(hx, hy);
  pm.line(24, 18, 28, 17, PAL.blk); pm.set(28, 17, PAL.gun); pm.set(25, 19, PAL.blk);
  crate(pm, 8, 29, 4, 3); crate(pm, 13, 30, 3, 3, PAL.crateD);
  if (lv >= 2) { crate(pm, 30, 29, 4, 3); pm.rect(36, 28, 2, 3, PAL.steel); pm.set(36, 27, PAL.blk); /* radio */ }
  if (lv >= 3) {
    // camo net
    for (let y = 7; y < 15; y++) for (let x = 13; x < 33; x++) if (((x + y) % 2 === 0) && hash2(x, y, 9) > .25) pm.set(x, y, hash2(x, y, 8) > .5 ? PAL.net : PAL.net2);
    // concertina wire
    for (let x = 3; x < 43; x++) { const y = 35 + Math.round(Math.sin(x * 1.3) * 1.2); if (x % 2) pm.set(x, y, PAL.wire); }
    pm.line(40, 6, 40, 14, PAL.blk);
  }
  if (br === 'A') { pm.rect(29, 6, 7, 2, PAL.crate); pm.rect(29, 9, 7, 2, PAL.crateD); pm.rect(6, 7, 6, 2, PAL.crate); }
  if (br === 'B') { pm.ell(cx, cy, 8, 7, PAL.dirt4); bagArc(pm, cx, cy, 8.5, 0, TAU - .3, .5); pm.ell(cx, cy, 5, 4, PAL.dirt2); }
  return finish(pm, .12, .2);
}
function stingerPit(lv5) {
  const pm = new PM(46, 40), cx = 23, cy = 21;
  pm.ell(cx, cy, 20, 16, (x, y) => { const n = hash2(x, y, 61); return n < .25 ? PAL.dirt2 : n > .86 ? PAL.dirt3 : PAL.dirt; });
  pm.ell(cx, cy, 11, 9, PAL.dirt4);
  bagArc(pm, cx, cy, 12, 0, TAU - .3, .36);
  crate(pm, 5, 8, 6, 2, PAL.crate); crate(pm, 5, 11, 6, 2, PAL.crateD); crate(pm, 35, 30, 6, 2, PAL.crate);
  if (lv5) { pm.rect(34, 6, 6, 5, PAL.steel); pm.rect(35, 7, 4, 2, hexc('#2a4a2a')); pm.set(36, 7, hexc('#5ae05a')); }
  return finish(pm, .12, .2);
}
// an empty plot: pegged out by the engineers with stakes and white tape, a spray-painted mark and a first spit
// of earth turned, so it reads at a glance as "you can build here" and never as a finished position
function slotSprite() {
  const pm = new PM(34, 30), cx = 17, cy = 15, tape = hexc(WINTER ? '#e8762a' : '#eceadc'), tapeD = hexc(WINTER ? '#9a4a1c' : '#b8b6a8'),   // orange tape on snow, where white would vanish
    stake = hexc('#7a5a34'), stakeD = hexc('#4a3420'), red = hexc('#d0402a');
  pm.ell(cx, cy, 13, 10.5, (x, y) => { const n = hash2(x, y, 71); return n < .5 ? null : n < .62 ? calpha(PAL.dirt2, 150) : n > .97 ? calpha(PAL.dirt3, 170) : null; });   // trampled ground
  pm.ell(cx + 1, cy + 1, 4.5, 3.2, (x, y) => hash2(x, y, 72) > .45 ? PAL.dirt2 : PAL.dirt4);                                          // the first spadefuls
  pm.ell(cx + 5, cy + 3, 2.2, 1.6, PAL.dirt3); pm.set(cx + 5, cy + 2, clight(PAL.dirt3, .2));                                        // spoil
  for (const [x0, y0, x1, y1] of [[cx - 6, cy - 6, cx - 2, cy - 2], [cx - 2, cy - 6, cx - 6, cy - 2]]) pm.line(x0, y0, x1, y1, hexc('#e8842a'));   // spray-painted mark
  const N = 8, pts = []; for (let i = 0; i < N; i++) { const a = i / N * TAU + .2; pts.push([Math.round(cx + Math.cos(a) * 14), Math.round(cy + Math.sin(a) * 11.5)]); }
  for (let i = 0; i < N; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % N]; if (i === 5) continue; pm.line(x0, y0, x1, y1, tape); pm.line(x0, y0 + 1, x1, y1 + 1, tapeD); }   // tape, one gap left as the way in
  for (const [x, y] of pts) { pm.rect(x, y - 2, 1, 3, stake); pm.set(x + 1, y, stakeD); pm.set(x, y - 2, red); }                     // stakes with painted tops
  return pm;   // no outline: an outline would draw a dark edge round every trampled pixel
}
// ---------------------------- AIRCRAFT ------------------------------------
function a10Sprite() { // A-10A: long straight wing (span greater than length), engines high on the rear fuselage, twin fins on the tailplane tips
  const pm = new PM(44, 48), cy = 24, b = camoEuro(4), G = PAL.euroGr;
  // fuselage and nose with the GAU-8 muzzle
  pm.poly([[3, cy - 1.8], [30, cy - 2.2], [38, cy - 1.8], [42, cy - .8], [42, cy + .8], [38, cy + 1.8], [30, cy + 2.2], [3, cy + 1.8]], b);
  pm.set(43, cy, PAL.blk); pm.set(42, cy, PAL.steel);
  pm.ell(34.5, cy, 2.2, 1.2, PAL.glass); pm.set(35, cy - 1, PAL.glassL); // bubble canopy
  // wing: constant-chord centre section, tapered outer panels, drooped tips
  pm.poly([[26, cy - 23], [28, cy - 9], [28, cy + 9], [26, cy + 23], [22, cy + 23], [19, cy + 9], [19, cy - 9], [22, cy - 23]], b);
  for (let y = cy - 22; y <= cy + 22; y++) pm.set(y < cy - 9 || y > cy + 9 ? 26 : 27, y, clight(G, .12));
  for (const sd of [-1, 1]) { pm.rect(22, cy + sd * 23 - (sd < 0 ? 0 : 0), 5, 1, cdark(G, .25)); pm.rect(26, cy + sd * 6 - (sd < 0 ? 1 : 0), 3, 2, cdark(G, .1)); } // drooped tips, main-gear pods
  for (const y of [cy - 19, cy - 15, cy - 11, cy + 11, cy + 15, cy + 19]) { pm.rect(22, y, 4, 1, PAL.steel); pm.set(25, y, PAL.blk); } // Mavericks and bombs on the pylons
  // TF34 engine nacelles above the rear fuselage
  for (const sd of [-1, 1]) { const y = cy + sd * 4; pm.ell(12.5, y, 4.2, 1.8, G); pm.rect(16, y - 1, 1, 2, PAL.blk); pm.set(9, y, PAL.blk); pm.set(15, y - 1, clight(G, .2)); pm.line(14, cy + sd * 2, 16, cy + sd * 3, cdark(G, .2)); }
  // tailplane with the twin fins at its tips
  pm.rect(2, cy - 8, 5, 17, b); for (const sd of [-1, 1]) { pm.rect(1, cy + sd * 8 - (sd < 0 ? 1 : 0), 7, 2, PAL.euroK); pm.set(7, cy + sd * 8, clight(PAL.euroK, .2)); }
  return finish(pm, .18, .28);
}
// F-111F "Aardvark", wings swept for the attack run: long pointed radome, side-by-side
// cockpit, wide flat fuselage over twin TF30s, wing gloves, big all-moving tailplanes
// and SEA camouflage as flown by the 48th TFW at Lakenheath.
function seaCamo(seed) { return (x, y) => { const n = vnoise(x * .16 + seed, y * .16, seed); return n > .62 ? hexc('#3a4230') : n > .42 ? hexc('#5c6a3c') : hexc('#8a7a56'); }; }
function f111Sprite() {
  const pm = new PM(50, 40), cy = 20, g = seaCamo(31), dk = hexc('#2a3024');
  pm.poly([[7, cy - 3], [30, cy - 3], [36, cy - 2], [44, cy - 1], [49, cy], [44, cy + 1], [36, cy + 2], [30, cy + 3], [7, cy + 3]], g); // fuselage and radome
  pm.rect(44, cy - 1, 5, 2, hexc('#4a4a40'));                                    // dark radome
  pm.rect(35, cy - 2, 4, 4, PAL.glass); pm.set(36, cy - 1, PAL.glassL); pm.set(37, cy + 1, PAL.glassL); pm.line(37, cy - 2, 37, cy + 1, dk); // side-by-side canopy
  pm.poly([[30, cy - 3], [25, cy - 6], [21, cy - 6], [21, cy - 3]], g); pm.poly([[30, cy + 3], [25, cy + 6], [21, cy + 6], [21, cy + 3]], g); // wing gloves
  pm.poly([[25, cy - 6], [12, cy - 18], [10, cy - 18], [19, cy - 6]], g); pm.poly([[25, cy + 6], [12, cy + 18], [10, cy + 18], [19, cy + 6]], g); // swept wings
  pm.rect(27, cy - 5, 3, 2, dk); pm.rect(27, cy + 3, 3, 2, dk);                     // intakes under the gloves
  pm.poly([[11, cy - 3], [5, cy - 3], [1, cy - 11], [4, cy - 11]], g); pm.poly([[11, cy + 3], [5, cy + 3], [1, cy + 11], [4, cy + 11]], g); // tailplanes
  pm.line(3, cy, 14, cy, hexc('#2e3626')); pm.line(4, cy, 13, cy, hexc('#6a7448'));      // tall fin seen from above
  pm.set(4, cy - 2, PAL.blk); pm.set(4, cy + 2, PAL.blk); pm.set(5, cy - 2, hexc('#3a3a34')); pm.set(5, cy + 2, hexc('#3a3a34')); // twin nozzles
  for (const sd of [-1, 1]) for (let k = 0; k < 2; k++) pm.set(20 - k * 3, cy + sd * (8 + k * 3), hexc('#4a4a44')); // pylons and bombs
  return finish(pm, .2, .3);
}
// F-19 'Ghostrider': the stealth jet everyone talked about in 1986 and nobody could
// photograph. An original design: blended body, chined nose, swept wings with curved
// tips, two inward-canted fins and shielded engine outlets. Black radar-absorbent finish.
function f19Sprite() {
  const pm = new PM(46, 40), cy = 20, g = (x, y) => vnoise(x * .22, y * .22, 77) > .62 ? hexc('#1c1e22') : hexc('#26292e'), hi = hexc('#3a3e46');
  pm.poly([[4, cy - 5], [24, cy - 6], [38, cy - 3], [45, cy], [38, cy + 3], [24, cy + 6], [4, cy + 5]], g);
  pm.poly([[30, cy - 4], [12, cy - 17], [6, cy - 18], [8, cy - 14], [16, cy - 5]], g); pm.poly([[30, cy + 4], [12, cy + 17], [6, cy + 18], [8, cy + 14], [16, cy + 5]], g);
  pm.line(30, cy - 4, 12, cy - 17, hi); pm.line(30, cy + 4, 12, cy + 17, hi); pm.line(38, cy - 3, 44, cy, hi); // chines catch the light
  pm.poly([[33, cy - 2], [29, cy - 2], [27, cy], [29, cy + 2], [33, cy + 2], [35, cy]], hexc('#3a4a52')); pm.set(32, cy - 1, hexc('#6a8090'));
  for (const sd of [-1, 1]) { pm.line(5, cy + sd * 5, 11, cy + sd * 2, hexc('#121316')); pm.line(6, cy + sd * 5, 11, cy + sd * 3, hi); }
  pm.rect(1, cy - 3, 4, 6, hexc('#101113')); pm.line(1, cy - 2, 1, cy + 2, hexc('#4a3a30'));
  return finish(pm, .18, .3);
}
// M151A2 'MUTT' with a pintle M60 and a TOW launcher on the rear deck
function jeepSprite(ph) {
  const pm = new PM(16, 11), cy = 5, b = (x, y) => hash2(x, y, 3) > .9 ? hexc('#56603a') : hexc('#4a5430'), dk = hexc('#2a3020');
  pm.rect(1, cy - 3, 13, 7, b); pm.rect(12, cy - 3, 3, 7, cdark(hexc('#4a5430'), .15)); pm.rect(10, cy - 3, 1, 7, PAL.glass);
  pm.rect(5, cy - 2, 4, 5, dk); pm.set(6, cy, hexc('#6a5a44')); pm.set(8, cy - 1, hexc('#6a5a44'));               // seats and crew
  pm.rect(1, cy - 1, 5, 2, hexc('#3a4228')); pm.line(2, cy, 6, cy, PAL.blk);                                   // TOW tube
  for (const [x, y] of [[2, cy - 4], [11, cy - 4], [2, cy + 4], [11, cy + 4]]) pm.rect(x, y, 2, 1, (ph && x < 6) ? hexc('#3a3a32') : PAL.blk);
  return finish(pm, .2, .3);
}
// B-52G Stratofortress: huge high wing, eight engines in four pods, tall tail
const B52_PODS = [11, 23];
function b52Sprite() {
  const pm = new PM(66, 76), cy = 38, g = seaCamo(52), dk = hexc('#2a3024');
  pm.rect(4, cy - 3, 54, 6, g); pm.ell(58, cy, 5, 3, g); pm.rect(58, cy - 2, 4, 4, PAL.glass); pm.set(60, cy - 1, PAL.glassL);
  pm.poly([[40, cy - 3], [18, cy - 37], [13, cy - 37], [28, cy - 3]], g); pm.poly([[40, cy + 3], [18, cy + 37], [13, cy + 37], [28, cy + 3]], g);
  // four pylons, each carrying a pair of J57 turbojets side by side: eight engines
  for (const sd of [-1, 1]) for (const s of B52_PODS) { const le = Math.round(40 - (s - 3) * 22 / 34), py = cy + sd * s;
    pm.rect(le - 2, py - 1, 4, 3, dk);
    for (const n of [-2, 1]) { const ny = py + n; pm.rect(le - 3, ny, 8, 2, hexc('#5a6440')); pm.line(le - 2, ny, le + 3, ny, hexc('#6e7a50')); pm.set(le + 4, ny, PAL.blk); pm.set(le + 4, ny + 1, PAL.blk); pm.set(le - 3, ny, hexc('#2a2a24')); pm.set(le - 3, ny + 1, hexc('#2a2a24')); } }
  pm.poly([[12, cy - 3], [5, cy - 3], [1, cy - 13], [4, cy - 13]], g); pm.poly([[12, cy + 3], [5, cy + 3], [1, cy + 13], [4, cy + 13]], g);
  pm.line(2, cy, 15, cy, dk); pm.rect(16, cy - 1, 2, 2, dk);
  pm.rect(15, cy - 35, 2, 2, dk); pm.rect(15, cy + 33, 2, 2, dk); // tip tanks
  return finish(pm, .18, .28);
}
// B-1B Lancer: blended body, wings swept fully back, four engines in two nacelles
function b1Sprite() {
  const pm = new PM(58, 46), cy = 23, g = (x, y) => vnoise(x * .2, y * .2, 61) > .6 ? hexc('#33373c') : hexc('#41464c'), dk = hexc('#1e2124');
  pm.poly([[6, cy - 3], [20, cy - 6], [36, cy - 4], [47, cy - 2], [57, cy], [47, cy + 2], [36, cy + 4], [20, cy + 6], [6, cy + 3]], g);
  pm.rect(44, cy - 1, 3, 2, PAL.glass); pm.set(45, cy - 1, PAL.glassL);
  pm.poly([[30, cy - 5], [11, cy - 21], [8, cy - 21], [20, cy - 6]], g); pm.poly([[30, cy + 5], [11, cy + 21], [8, cy + 21], [20, cy + 6]], g);
  for (const sd of [-1, 1]) { pm.rect(8, cy + sd * 5 - 2, 12, 4, hexc('#2c3034')); pm.set(8, cy + sd * 5 - 1, PAL.blk); pm.set(8, cy + sd * 5 + 1, PAL.blk); }
  pm.poly([[9, cy - 3], [4, cy - 3], [0, cy - 10], [2, cy - 10]], g); pm.poly([[9, cy + 3], [4, cy + 3], [0, cy + 10], [2, cy + 10]], g);
  pm.line(1, cy, 12, cy, dk);
  return finish(pm, .2, .32);
}
function c130Sprite(sov, gun, talon) { // C-130/AC-130/An-12: high straight wing tapering on the trailing edge, long nacelles, beaver tail
  const pm = new PM(62, 66), cy = 33, b = talon ? (x, y) => vnoise(x * .2, y * .2, 53) > .55 ? hexc('#1e2420') : hexc('#2e3a2c') : gun ? (x, y) => vnoise(x * .2, y * .2, 47) > .6 ? hexc('#4a4e54') : hexc('#5a6066') : sov ? (x, y) => vnoise(x * .2, y * .2, 41) > .6 ? hexc('#7a7e74') : hexc('#9a9e94') : camoEuro(12);
  const G = talon ? hexc('#262c26') : sov ? hexc('#7a7e74') : gun ? hexc('#4a4e54') : PAL.euroGr;
  pm.poly([[9, cy - 2.2], [20, cy - 3.4], [52, cy - 3.4], [56, cy - 2.6], [59, cy - 1], [59, cy + 1], [56, cy + 2.6], [52, cy + 3.4], [20, cy + 3.4], [9, cy + 2.2], [3, cy + 1.2], [3, cy - 1.2]], b); // fuselage, upswept rear
  pm.rect(54, cy - 2, 3, 4, PAL.glass); pm.set(55, cy - 1, PAL.glassL);
  pm.poly([[41, cy - 32], [42, cy - 4], [42, cy + 4], [41, cy + 32], [37, cy + 32], [33, cy + 4], [33, cy - 4], [37, cy - 32]], b); // wing
  for (let y = cy - 31; y <= cy + 31; y++) pm.set(y < cy - 4 || y > cy + 4 ? 41 : 42, y, clight(G, .12));
  for (const y of [cy - 19, cy - 9, cy + 9, cy + 19]) { // Allison T56 nacelles and four-blade propellers
    pm.rect(31, y - 1, 15, 3, G); pm.rect(31, y - 1, 15, 1, clight(G, .14)); pm.set(46, y, PAL.blk); pm.set(47, y, hexc('#2a2a26'));
    pm.line(48, y - 3, 48, y + 3, rgba(70, 70, 64, 110)); pm.set(48, y - 3, rgba(40, 40, 36, 200)); pm.set(48, y + 3, rgba(40, 40, 36, 200));
  }
  pm.poly([[9, cy - 13], [5, cy - 13], [3, cy - 2], [3, cy + 2], [5, cy + 13], [9, cy + 13], [11, cy + 2], [11, cy - 2]], b); pm.rect(1, cy - 1, 10, 2, PAL.euroK); // tailplane and fin
  for (let x = 14; x < 30; x += 4) pm.set(x, cy, PAL.euroK);
  if (gun) { for (const [gx, len] of [[50, 3], [27, 4], [20, 5]]) { pm.rect(gx, cy - 3 - len, 2, len, PAL.blk); pm.set(gx, cy - 3 - len, hexc('#6a6a64')); } pm.rect(46, cy - 3, 3, 1, hexc('#2a2a2a')); pm.ell(52, cy + 3, 1.5, 1, hexc('#9aa0a4')); }
  if (talon) { pm.ell(58.5, cy, 2.4, 2.2, hexc('#2a2a26')); pm.line(59, cy - 1, 61, cy - 4, PAL.steel); pm.line(59, cy + 1, 61, cy + 4, PAL.steel); } // radome and Fulton yoke
  if (sov) { pm.ell(58, cy, 2.6, 2, PAL.glass); pm.set(58, cy - 1, PAL.glassL); pm.rect(1, cy - 1, 3, 2, PAL.glass); starAt(pm, 38, 8); starAt(pm, 38, 58); starAt(pm, 7, cy - 8); }
  return finish(pm, .18, .28);
}
// SR-71A Blackbird: long chined fuselage, thin delta, the two big J58 nacelles with inlet spikes and canted fins
function sr71Sprite() {
  // SR-71A in plan: a long chined nose blending into a delta, two huge nacelles half-way out with their inlet spikes
  // well ahead of the wing, twin fins canted inward on the nacelles. Blue-black "iron ball" paint.
  const pm = new PM(64, 32), cy = 16, base = hexc('#1b1c24'), k = (x, y) => hash2(x, y, 9) > .93 ? hexc('#262836') : base;
  const chine = hexc('#323648'), edge = hexc('#41465c'), fin = hexc('#2a2c38');
  // delta wing: leading edge from the nacelle root out to the tip, near-straight trailing edge
  for (const sd of [-1, 1]) pm.poly([[33, cy + sd * 4], [24, cy + sd * 9], [10, cy + sd * 15], [6, cy + sd * 15], [5, cy + sd * 12], [4, cy + sd * 4]], k);
  // fuselage and chines: needle nose widening smoothly into the wing root
  pm.poly([[63, cy], [56, cy - 1.4], [46, cy - 3], [36, cy - 4.6], [26, cy - 4.4], [6, cy - 2.4], [2, cy - 1], [2, cy + 1], [6, cy + 2.4], [26, cy + 4.4], [36, cy + 4.6], [46, cy + 3], [56, cy + 1.4]], k);
  for (const sd of [-1, 1]) { pm.line(58, cy + sd * 1, 38, cy + sd * 4, chine); pm.line(56, cy + sd * 1, 46, cy + sd * 2, edge); }
  pm.line(60, cy, 8, cy, hexc('#22242e'));                                      // spine
  for (const sd of [-1, 1]) {
    const ny = cy + sd * 8;
    pm.rect(3, ny - 2, 33, 4, k); pm.rect(36, ny - 1, 2, 2, base);              // J58 nacelle, longer than the wing root
    pm.line(4, ny - sd * 2, 35, ny - sd * 2, edge);                             // sunlit upper edge of the nacelle
    pm.rect(38, ny - 1, 2, 2, hexc('#6a6e7c')); pm.set(40, ny, hexc('#9a9eac'));  // inlet spike
    pm.rect(1, ny - 1, 2, 2, hexc('#6a3e22')); pm.set(1, ny, hexc('#c86a2a'));    // afterburner nozzle
    pm.line(6, ny - sd, 15, ny - sd * 2, fin); pm.line(6, ny - sd * 2, 14, ny - sd * 3, chine); // fin canted inward
    pm.set(24, cy + sd * 12, hexc('#c8c8c0')); pm.set(23, cy + sd * 12, hexc('#8a2a2a')); // the small national insignia
  }
  pm.rect(48, cy - 1, 3, 2, PAL.glass); pm.set(49, cy - 1, PAL.glassL); pm.set(45, cy, PAL.glass);   // pilot and RSO
  return finish(pm, .22, .3);
}
// AH-1F Cobra in plan: a narrow tandem gunship, stub wings with TOW quad-launchers outboard and rocket pods inboard,
// chin turret, a long thin tail boom with small stabilisers. The two-blade rotor is drawn live by the renderer.
function cobraSprite() {
  const pm = new PM(36, 20), cy = 10, od = (x, y) => hash2(x, y, 6) > .9 ? hexc('#47502f') : hexc('#3b4327'), dk = hexc('#252918');
  pm.rect(2, cy - 1, 14, 2, od); pm.set(2, cy - 2, od); pm.set(2, cy + 1, od);            // tail boom
  pm.rect(1, cy - 3, 2, 6, od); pm.line(0, cy - 3, 0, cy + 2, PAL.steel);                   // fin and tail rotor
  pm.rect(7, cy - 3, 2, 6, od);                                                             // elevators
  pm.ell(21, cy - .5, 9, 1.9, od); pm.rect(14, cy - 2, 7, 3, od);                           // slim fuselage, engine fairing
  pm.rect(15, cy - 1, 4, 1, dk);                                                            // exhaust
  pm.ell(28, cy - .5, 2.2, 1.2, PAL.glass); pm.ell(24.5, cy - .5, 2.2, 1.2, PAL.glass); pm.set(28, cy - 1, PAL.glassL); pm.set(24, cy - 1, PAL.glassL); // tandem canopy
  pm.rect(31, cy - 1, 2, 2, dk); pm.set(33, cy, PAL.steel);                                // chin turret and 20 mm
  for (const sd of [-1, 1]) {
    pm.rect(19, cy + sd * 3 - (sd < 0 ? 1 : 0), 3, 2, od);                                 // stub wing
    pm.rect(18, cy + sd * 4 - (sd < 0 ? 1 : 0), 5, 2, hexc('#2e3222')); pm.set(23, cy + sd * 4 - (sd < 0 ? 1 : 0), hexc('#6a6a5a')); // rocket pod
    pm.rect(17, cy + sd * 6 - (sd < 0 ? 1 : 0), 6, 2, hexc('#8a8c78')); pm.set(23, cy + sd * 6 - (sd < 0 ? 1 : 0), hexc('#3a3a30')); pm.set(17, cy + sd * 6 - (sd < 0 ? 1 : 0), hexc('#b0b29c')); // TOW quad-launcher
  }
  return finish(pm, .2, .3);
}
// AH-64A Apache: bigger and bulkier than the Cobra. Wide body with engine nacelles and "Black Hole" exhausts on each side,
// tandem flat-plate canopy, TADS/PNVS sensor nose, M230 30 mm chain gun under the chin, stub wings with
// four Hellfires outboard and a 19-shot Hydra pod inboard on each side, low stabilator and offset tail rotor
function ah64Sprite() {
  const pm = new PM(42, 26), cy = 13, od = (x, y) => hash2(x, y, 64) > .9 ? hexc('#424a34') : hexc('#343b28'), dk = hexc('#1e2216'), lt = hexc('#4c5640');
  pm.rect(2, cy - 1, 16, 3, od); pm.rect(2, cy - 1, 16, 1, lt);                                  // tail boom
  pm.rect(3, cy - 5, 3, 11, od); pm.rect(3, cy - 5, 3, 1, lt);                                   // stabilator
  pm.line(1, cy + 2, 1, cy + 5, PAL.steel); pm.line(0, cy + 3, 2, cy + 4, PAL.steel);           // scissor tail rotor, offset
  pm.ell(25, cy + .5, 10, 3.1, od); pm.ell(25, cy - .5, 9, 1.4, lt);                             // wide fuselage
  for (const sd of [-1, 1]) {
    const y = cy + sd * 4 - (sd < 0 ? 1 : 0);
    pm.rect(17, y, 8, 2, od); pm.rect(16, y, 2, 2, dk); pm.set(15, y + (sd < 0 ? 0 : 1), dk);   // engine nacelle and Black Hole exhaust
    pm.rect(21, cy + sd * 6 - (sd < 0 ? 1 : 0), 3, 4 * 1, od);                                   // stub wing root
    pm.rect(20, cy + sd * 9 - (sd < 0 ? 1 : 0), 5, 2, od);                                       // stub wing tip
    const hy = cy + sd * 6 - (sd < 0 ? 1 : 0);
    pm.rect(19, hy, 6, 2, hexc('#2a2e22')); pm.set(25, hy, hexc('#7a7a68')); pm.set(25, hy + 1, hexc('#5a5a4c')); // Hydra pod, rocket noses
    for (const r of [0, 1]) { const my = cy + sd * (9 + r) - (sd < 0 ? 1 : 0) + (sd < 0 ? -r : 0) * 0; pm.line(19, my, 24, my, hexc('#8c8e7c')); pm.set(25, my, hexc('#c4c6b2')); } // four Hellfires on the rail
  }
  pm.rect(28, cy - 1, 3, 2, PAL.glass); pm.rect(32, cy - 1, 2, 2, PAL.glass); pm.set(29, cy - 1, PAL.glassL); pm.set(32, cy - 1, PAL.glassL); // tandem flat-plate canopy
  pm.rect(34, cy - 1, 2, 3, dk); pm.set(36, cy, hexc('#2a2a26')); pm.set(36, cy + 1, hexc('#6a7064'));    // TADS/PNVS turret
  pm.line(32, cy + 2, 37, cy + 2, PAL.steel); pm.set(31, cy + 2, dk);                            // M230 chain gun under the chin
  return finish(pm, .2, .3);
}
// ---- ships (seen from above, bow to the right). Haze grey hulls, darker decks
function shipBase(pm, L, W, cy, hull, deckC) {   // pointed bow, square transom
  pm.poly([[1, cy - W / 2 + 1], [L * .78, cy - W / 2], [L - 1, cy], [L * .78, cy + W / 2], [1, cy + W / 2 - 1]], hull);
  pm.poly([[3, cy - W / 2 + 2], [L * .76, cy - W / 2 + 1.2], [L - 4, cy], [L * .76, cy + W / 2 - 1.2], [3, cy + W / 2 - 2]], deckC);
  pm.line(2, cy - W / 2 + 1, L * .78, cy - W / 2, clight(hull, .18));   // sunlit rail
}
function gunHouse(pm, x, cy, w, h, col, barrels, len, dir = 1) {
  pm.ell(x, cy, w / 2, h / 2, col); pm.ell(x - dir, cy - .6, w / 2 - 1, h / 2 - 1, clight(col, .12));
  for (let b = 0; b < barrels; b++) { const by = cy + (b - (barrels - 1) / 2) * 1.4; pm.line(x + dir * w / 2, Math.round(by), x + dir * (w / 2 + len), Math.round(by), hexc('#3a3e42')); }
}
// USS Caron, a Spruance-class destroyer, bow to the right. The 5-inch mounts are separate sprites that swivel:
// helo deck and hangar aft, two offset funnels, lattice masts with air-search radar, Phalanx, Harpoon, ASROC
function ddSprite() {
  const pm = new PM(90, 16), cy = 8, hull = hexc('#7e868c'), deck = (x, y) => hash2(x, y, 81) > .85 ? hexc('#4e555a') : hexc('#565d62'), sup = hexc('#b4bcc2'), supD = hexc('#7c848a'), dk = hexc('#2e3236'), wht = hexc('#e4e6e2');
  shipBase(pm, 90, 13, cy, hull, deck);
  pm.rect(13, cy - 5, 13, 10, hexc('#4c5358')); pm.rect(13, cy - 5, 13, 1, wht); pm.rect(13, cy + 4, 13, 1, wht); pm.ell(19, cy, 3, 3, hexc('#d8c040')); pm.ell(19, cy, 2, 2, hexc('#4c5358')); // helo deck, landing circle
  pm.rect(26, cy - 4, 8, 8, sup); pm.rect(26, cy - 4, 1, 8, dk); pm.rect(27, cy - 4, 7, 1, clight(sup, .12));                   // hangar, door facing aft
  pm.rect(34, cy - 4, 6, 4, supD); pm.ell(37, cy - 2, 2, 1.6, dk); pm.set(37, cy - 2, hexc('#141618'));                          // after funnel, to port
  pm.rect(40, cy - 4, 20, 8, sup); pm.rect(40, cy - 4, 20, 1, clight(sup, .14)); pm.rect(41, cy + 3, 19, 1, supD);               // main superstructure
  pm.rect(44, cy, 6, 4, supD); pm.ell(47, cy + 2, 2, 1.6, dk); pm.set(47, cy + 2, hexc('#141618'));                              // forward funnel, to starboard
  for (const x of [42, 55]) { pm.line(x, cy - 6, x, cy + 6, dk); pm.line(x - 1, cy - 4, x + 1, cy - 4, dk); }                    // lattice masts and yards
  pm.rect(52, cy - 6, 2, 4, hexc('#5a6066')); pm.line(50, cy - 6, 55, cy - 6, hexc('#3a3e42'));                                    // air-search radar
  pm.rect(58, cy - 3, 3, 6, clight(sup, .08)); pm.line(60, cy - 3, 60, cy + 2, hexc('#1e2a34'));                                     // bridge and its windows
  for (const [x, y] of [[30, cy - 5], [57, cy + 5]]) { pm.ell(x, y, 1.4, 1.4, wht); pm.set(x, y, hexc('#b8bab4')); }               // Phalanx domes
  for (const sd of [-1, 1]) { pm.rect(36, cy + sd * 5 - (sd < 0 ? 1 : 0), 4, 1, hexc('#6a7278')); pm.rect(36, cy + sd * 4 - (sd < 0 ? 1 : 0), 4, 1, hexc('#7a8288')); } // Harpoon canisters
  for (const x of [44, 50]) { pm.set(x, cy - 5, wht); pm.set(x, cy + 5, wht); }                                                    // life rafts
  pm.rect(64, cy - 2, 4, 4, hexc('#6e767c')); pm.rect(64, cy - 2, 4, 1, clight(hexc('#6e767c'), .15)); pm.set(65, cy - 1, dk); pm.set(66, cy, dk); // ASROC box
  for (const sd of [-1, 1]) pm.set(82, cy + sd * 2, dk);                                                                            // anchors
  return finish(pm, .15, .25);
}
// USS Iowa: 887 feet of battleship, bow to the right. The three 16-inch turrets and six twin 5-inch mounts are
// separate sprites that train on the target. Teak deck, armoured box launchers, raked funnels, conning tower
function bbSprite() {
  const pm = new PM(142, 26), cy = 13, hull = hexc('#6e777e'), teak = (x, y) => (x % 4 === 0 ? hexc('#6e5e46') : hash2(x, y, 7) > .9 ? hexc('#8a785a') : hexc('#7e6e52')), sup = hexc('#9098a0'), supD = hexc('#6e767c'), dk = hexc('#26292c'), wht = hexc('#e4e6e2');
  shipBase(pm, 142, 23, cy, hull, teak);
  pm.line(4, cy - 9, 120, cy - 10, clight(hexc('#6e777e'), .1)); pm.line(4, cy + 9, 120, cy + 10, cdark(hexc('#6e777e'), .1));     // armour belt line
  pm.rect(35, cy - 6, 12, 12, sup); pm.rect(35, cy - 6, 12, 1, clight(sup, .14)); pm.ell(40, cy, 2.6, 2.6, supD); pm.ell(40, cy, 1.4, 1.4, dk); // after superstructure, director
  for (const sd of [-1, 1]) { for (const x of [46, 53]) { pm.rect(x, cy + sd * 8 - (sd < 0 ? 3 : 0), 6, 3, hexc('#50585e')); pm.line(x, cy + sd * 8 - (sd < 0 ? 3 : 0), x + 5, cy + sd * 8 - (sd < 0 ? 3 : 0), hexc('#7a8288')); } }  // Tomahawk armoured box launchers
  for (const sd of [-1, 1]) for (let x = 30; x < 35; x += 2) pm.rect(x, cy + sd * 7 - (sd < 0 ? 1 : 0), 1, 2, hexc('#7a8288'));     // Harpoon canisters
  pm.rect(57, cy - 6, 36, 12, sup); pm.rect(57, cy - 6, 36, 1, clight(sup, .14)); pm.rect(58, cy + 5, 35, 1, supD);                // main superstructure
  for (const x of [62, 73]) { pm.ell(x, cy, 3.5, 3, supD); pm.ell(x - .5, cy, 2.6, 2.2, dk); pm.ell(x - 1, cy, 1.4, 1.2, hexc('#121314')); }  // raked funnels with caps
  pm.line(68, cy - 8, 68, cy + 8, dk); pm.line(66, cy - 6, 70, cy - 6, dk); pm.rect(67, cy - 4, 3, 2, hexc('#4a5258'));             // main mast and SPS-49 radar
  pm.ell(86, cy, 4, 3.6, hexc('#7a838a')); pm.ell(86, cy, 3, 2.6, clight(hexc('#7a838a'), .1)); pm.line(83, cy - 3, 89, cy - 3, dk); pm.line(83, cy + 3, 89, cy + 3, dk); // conning tower, rangefinder arms
  pm.rect(80, cy - 2, 4, 4, sup); pm.line(83, cy - 1, 83, cy + 1, hexc('#1e2a34'));                                                // bridge windows
  for (const [x, y] of [[38, cy - 7], [38, cy + 7], [90, cy - 7], [90, cy + 7]]) { pm.ell(x, y, 1.6, 1.6, wht); pm.set(x, y, hexc('#b8bab4')); } // Phalanx
  for (const sd of [-1, 1]) pm.line(130, cy + sd * 2, 136, cy + sd * .5, hexc('#3a3a36'));                                         // anchor chains on the forecastle
  pm.line(124, cy - 6, 128, cy, hexc('#5a5248')); pm.line(124, cy + 6, 128, cy, hexc('#5a5248'));                                     // breakwater
  for (const sd of [-1, 1]) pm.set(137, cy + sd * 2, dk);
  return finish(pm, .15, .25);
}
// turret housings, guns to the right; the barrels themselves are drawn live so they can recoil
function ddTurSprite() { const pm = new PM(12, 10), c = hexc('#7c858c'), cy = 5; pm.poly([[1, cy - 4], [7, cy - 4], [11, cy - 1], [11, cy + 1], [7, cy + 4], [1, cy + 4]], c); pm.rect(2, cy - 3, 5, 1, clight(c, .18)); pm.line(9, cy - 1, 9, cy + 1, cdark(c, .3)); pm.line(1, cy - 4, 1, cy + 4, cdark(c, .3)); return finish(pm, .25, .4); }
function bbTurSprite() {
  const pm = new PM(18, 16), c = hexc('#6c757c'), cy = 8;
  pm.poly([[1, cy - 6], [12, cy - 6], [16, cy - 3], [16, cy + 3], [12, cy + 6], [1, cy + 6]], c);                                   // sloped armoured face forward
  pm.rect(2, cy - 5, 9, 2, clight(c, .14)); pm.line(14, cy - 3, 14, cy + 3, cdark(c, .25));
  for (const sd of [-1, 1]) pm.rect(2, cy + sd * 6 - (sd < 0 ? 1 : 0), 3, 2, cdark(c, .12));                                         // rangefinder hoods
  pm.ell(6, cy, 1.6, 1.6, cdark(c, .3)); pm.line(1, cy - 6, 1, cy + 6, cdark(c, .3)); pm.line(4, cy + 4, 11, cy + 4, cdark(c, .12));   // hatch, rear plate, roof seam
  return finish(pm, .25, .4);
}
function bb5TurSprite() { const pm = new PM(7, 6), c = hexc('#78808a'); pm.poly([[1, 1], [4, 1], [6, 2], [6, 4], [4, 5], [1, 5]], c); pm.rect(2, 2, 2, 1, clight(c, .15)); return finish(pm, .2, .3); }
// USS Nassau, a Tarawa-class amphibious assault ship, bow to the right: full-length flight deck with its spot
// markings, the big island to starboard (two stacks, bridge, lattice mast and radars), deck-edge elevator to port,
// sponsons for the Sea Sparrow and Phalanx, and the well-deck gate at the stern
function lhaSprite() {
  const pm = new PM(100, 26), cy = 12, hull = hexc('#7e868c'), hullD = hexc('#5e666c'), fd = (x, y) => hash2(x, y, 44) > .9 ? hexc('#484e54') : hash2(x, y, 45) > .97 ? hexc('#5c6268') : hexc('#50565c');
  const isl = hexc('#a4acb2'), islD = hexc('#7e868c'), dk = hexc('#2a2e32'), wht = hexc('#e4e6e2'), ylw = hexc('#d8c050'), win = hexc('#1e2a34');
  pm.rect(2, cy - 9, 92, 18, hull); pm.poly([[94, cy - 9], [98, cy - 5], [99, cy], [98, cy + 5], [94, cy + 9]], hull);                       // hull under the overhang
  for (const [x, w, sd] of [[6, 6, 1], [86, 5, -1], [28, 5, -1]]) { pm.rect(x, sd > 0 ? cy + 9 : cy - 11, w, 2, hullD); pm.ell(x + w / 2, sd > 0 ? cy + 10 : cy - 10, 1.3, 1.3, wht); }   // Phalanx / Sea Sparrow sponsons
  pm.rect(3, cy - 8, 94, 16, fd); pm.poly([[96, cy - 8], [98, cy - 4], [98, cy + 3], [96, cy + 7]], fd);                                   // the flight deck
  pm.line(3, cy - 8, 96, cy - 8, clight(hull, .2)); pm.line(3, cy + 8, 42, cy + 8, cdark(hull, .2));
  for (let x = 6; x < 94; x += 5) pm.rect(x, cy - 2, 3, 1, wht);                                                                           // centreline
  pm.line(4, cy + 3, 40, cy + 3, ylw); pm.line(72, cy + 3, 95, cy + 1, ylw);                                                              // foul lines either side of the island
  for (const [i, x] of [[1, 16], [2, 30], [3, 44], [4, 58], [5, 72], [6, 86]]) { pm.ring(x, cy - 5, 1.6, 2.4, ylw); pm.set(x, cy - 5, wht); if (i % 2) pm.set(x + 3, cy - 6, wht); }   // numbered landing spots
  pm.rect(10, cy - 11, 9, 3, hexc('#5a6268')); pm.rect(10, cy - 11, 9, 1, clight(hexc('#5a6268'), .15));                                  // port deck-edge elevator, swung out
  for (const [x, y, w, h] of [[78, cy + 2, 8, 5]]) { pm.rect(x, y, w, 1, dk); pm.rect(x, y + h - 1, w, 1, dk); pm.rect(x, y, 1, h, dk); pm.rect(x + w - 1, y, 1, h, dk); }   // stern-side centreline elevator
  // the island
  pm.rect(43, cy + 1, 30, 2, hexc('#3a3f44')); pm.rect(72, cy + 1, 2, 10, hexc('#3a3f44'));   /* the island's shadow across the deck */
  pm.rect(42, cy + 2, 30, 9, isl); pm.rect(42, cy + 2, 30, 1, clight(isl, .25)); pm.rect(42, cy + 10, 30, 1, islD); pm.rect(42, cy + 2, 1, 9, clight(isl, .1)); pm.rect(43, cy + 3, 28, 1, clight(isl, .12));
  for (const x of [49, 57]) { pm.rect(x, cy + 4, 5, 5, islD); pm.rect(x + 1, cy + 5, 3, 2, dk); pm.set(x + 2, cy + 5, hexc('#101214')); }   // two stacks with their caps
  pm.rect(65, cy + 3, 6, 7, clight(isl, .14)); pm.line(71, cy + 3, 71, cy + 9, win); pm.line(66, cy + 3, 70, cy + 3, win);                               // bridge, windows forward
  pm.line(63, cy + 1, 63, cy + 11, dk); pm.line(61, cy + 3, 65, cy + 3, dk); pm.rect(62, cy + 6, 3, 2, hexc('#5a6066'));                  // lattice mast and air-search radar
  pm.ell(46, cy + 6, 2, 2, wht); pm.set(46, cy + 6, hexc('#b8bab4'));                                                                 // the SPN-35 radome
  // parked kit: a yellow tractor, a fuel bowser, a fire truck
  for (const [x, y, c] of [[86, cy - 2, '#c8b040'], [36, cy + 4, '#c8b040'], [24, cy + 4, '#c84a3a'], [30, cy + 4, '#4e5a3c']]) { pm.rect(x, y, 3, 2, hexc(c)); pm.set(x + 2, y, clight(hexc(c), .25)); }
  pm.rect(1, cy - 6, 2, 12, dk); pm.line(1, cy - 6, 1, cy + 5, hexc('#4a5056'));                                                          // stern gate to the well deck
  for (const sd of [-1, 1]) pm.set(96, cy + sd * 4, dk);                                                                                    // anchors
  return finish(pm, .15, .25);
}
// Newport-class tank landing ship, bow to the right: the derrick horns over the bow carry the 112-foot ramp (stowed
// along the deck), tank deck with vehicles, superstructure aft with its offset stacks, a helicopter pad on the stern
function lstSprite() {
  const pm = new PM(82, 18), cy = 9, hull = hexc('#7e868c'), deck = (x, y) => hash2(x, y, 31) > .9 ? hexc('#565e64') : hexc('#60686e'), sup = hexc('#a4acb2'), supD = hexc('#7a8288'), dk = hexc('#2e3236'), wht = hexc('#e4e6e2'), win = hexc('#1e2a34');
  shipBase(pm, 76, 15, cy, hull, deck);
  pm.rect(3, cy - 5, 13, 10, hexc('#4c5358')); pm.rect(3, cy - 5, 13, 1, wht); pm.rect(3, cy + 4, 13, 1, wht);                         // stern helicopter pad
  pm.line(7, cy - 2, 7, cy + 2, wht); pm.line(11, cy - 2, 11, cy + 2, wht); pm.line(7, cy, 11, cy, wht);                                    // the H
  pm.rect(16, cy - 6, 18, 12, sup); pm.rect(16, cy - 6, 18, 1, clight(sup, .15)); pm.rect(16, cy + 5, 18, 1, supD); pm.rect(16, cy - 6, 1, 12, supD); // superstructure
  for (const [x, y] of [[20, cy - 4], [20, cy + 1], [25, cy - 4]]) { pm.rect(x, y, 3, 3, supD); pm.rect(x + 1, y + 1, 1, 1, hexc('#101214')); }   // three stacks, offset
  pm.rect(30, cy - 4, 4, 8, clight(sup, .1)); pm.line(33, cy - 4, 33, cy + 3, win);                                                         // bridge
  pm.line(28, cy - 7, 28, cy + 7, dk); pm.line(26, cy - 5, 30, cy - 5, dk); pm.rect(27, cy + 1, 3, 2, hexc('#5a6066'));                    // mast and radar
  pm.ell(18, cy - 6, 1.3, 1.3, wht); pm.ell(18, cy + 6, 1.3, 1.3, wht);                                                                     // Phalanx
  pm.rect(36, cy - 1, 26, 2, hexc('#545a60')); for (let x = 37; x < 62; x += 3) pm.set(x, cy - 1, hexc('#7a8288'));                       // the ramp, stowed along the deck
  for (const [x, y] of [[38, cy - 5], [46, cy + 2], [54, cy - 5], [42, cy + 2]]) { pm.rect(x, y, 5, 3, hexc('#4e5a3c')); pm.rect(x, y, 5, 1, hexc('#66744e')); pm.set(x + 4, y + 1, hexc('#2a2e22')); pm.set(x + 2, y + 1, hexc('#24281c')); } // jeeps and trucks
  for (const sd of [-1, 1]) { pm.line(60, cy + sd * 6, 80, cy + sd * 2, hexc('#3a3e42')); pm.line(61, cy + sd * 5, 80, cy + sd * 1, hexc('#6a7076')); }   // derrick horns
  pm.line(80, cy - 2, 80, cy + 2, hexc('#3a3e42')); pm.rect(78, cy - 1, 2, 2, hexc('#545a60'));                                            // ramp head at the horns
  for (const sd of [-1, 1]) pm.set(70, cy + sd * 4, dk);                                                                                    // anchors
  return finish(pm, .15, .25);
}
// CH-53E Super Stallion: long fuselage, sponsons, canted tail rotor, Marine grey-green
function ch53Sprite() {
  const pm = new PM(40, 16), cy = 8, g = (x, y) => hash2(x, y, 53) > .9 ? hexc('#5e6a58') : hexc('#6a7664'), dk = hexc('#2e3430');
  pm.rect(2, cy - 1, 14, 3, g); pm.rect(1, cy - 4, 3, 5, g); pm.line(0, cy - 5, 0, cy - 1, PAL.steel);       // tail boom, canted fin and rotor
  pm.ell(25, cy + .5, 13, 3.6, g); pm.ell(25, cy - 1, 12, 1.6, clight(hexc('#6a7664'), .1));               // fuselage
  for (const sd of [-1, 1]) pm.rect(20, cy + sd * 4 - (sd < 0 ? 1 : 0), 9, 2, g);                             // sponsons
  pm.rect(23, cy - 2, 5, 2, dk); pm.rect(35, cy - 1, 3, 3, PAL.glass); pm.set(36, cy - 1, PAL.glassL); pm.set(38, cy, hexc('#4a4e4a')); // engines, cockpit, refuelling probe
  return finish(pm, .2, .3);
}
// AV-8B Harrier II: shoulder wing with anhedral, big side intakes, four swivelling nozzles, Marine Corps grey-green
function harrierSprite() {
  const pm = new PM(26, 22), cy = 11, g = (x, y) => vnoise(x * .3, y * .3, 9) > .55 ? hexc('#5a6650') : hexc('#6e7a72'), dk = hexc('#2e3430');
  pm.poly([[2, cy - 1], [18, cy - 2], [24, cy], [18, cy + 2], [2, cy + 1]], g);                                // fuselage
  pm.poly([[14, cy - 2], [8, cy - 10], [6, cy - 10], [9, cy - 2]], g); pm.poly([[14, cy + 2], [8, cy + 10], [6, cy + 10], [9, cy + 2]], g); // swept wing
  pm.poly([[4, cy - 1], [1, cy - 5], [0, cy - 5], [2, cy - 1]], g); pm.poly([[4, cy + 1], [1, cy + 5], [0, cy + 5], [2, cy + 1]], g);       // tailplane
  pm.rect(13, cy - 3, 3, 1, dk); pm.rect(13, cy + 2, 3, 1, dk);                                                 // intakes
  pm.set(11, cy - 3, dk); pm.set(11, cy + 3, dk); pm.set(9, cy - 3, dk); pm.set(9, cy + 3, dk);                // nozzles
  pm.rect(19, cy - 1, 2, 2, PAL.glass); pm.set(20, cy - 1, PAL.glassL);                                          // canopy
  for (const sd of [-1, 1]) pm.rect(9, cy + sd * 7 - (sd < 0 ? 1 : 0), 4, 1, hexc('#8a8c80'));                   // Rockeye canisters
  return finish(pm, .2, .3);
}
// Tu-95 Bear: long natural-metal fuselage, 35-degree swept wing, four NK-12 turboprops with contra-rotating props, swept tail
function tu95Sprite() {
  const pm = new PM(80, 88), cy = 44, m = (x, y) => { const n = vnoise(x * .18, y * .18, 77); return n > .64 ? hexc('#8c908a') : n > .4 ? hexc('#a6aaa2') : hexc('#b8bcb4'); }, dk = hexc('#5a5e58');
  pm.poly([[4, cy - 2.4], [14, cy - 3.4], [66, cy - 3.4], [72, cy - 2.6], [76, cy - 1.2], [78, cy], [76, cy + 1.2], [72, cy + 2.6], [66, cy + 3.4], [14, cy + 3.4], [4, cy + 2.4]], m); // fuselage
  pm.line(77, cy, 79, cy, PAL.steel); // refuelling probe
  pm.rect(68, cy - 2, 4, 4, PAL.glass); pm.set(70, cy - 1, PAL.glassL); pm.rect(5, cy - 1, 2, 2, PAL.glass); // cockpit and tail gunner
  for (const sd of [-1, 1]) {
    pm.poly([[50, cy + sd * 3], [24, cy + sd * 41], [19, cy + sd * 41], [36, cy + sd * 3]], m); // swept wing
    pm.line(50, cy + sd * 3, 24, cy + sd * 41, clight(hexc('#a6aaa2'), .12));
    for (const s of [12, 25]) { // nacelles stand well forward of the leading edge
      const le = Math.round(50 - s * 26 / 38), y = cy + sd * s;
      pm.rect(le - 8, y - 1.5, 15, 3, m); pm.rect(le - 8, y - 1.5, 15, 1, clight(hexc('#a6aaa2'), .1)); pm.set(le + 7, y, PAL.blk);
      for (const px of [le + 8, le + 10]) { pm.line(px, y - 4, px, y + 4, rgba(60, 60, 56, 120)); pm.set(px, y - 4, rgba(40, 40, 36, 200)); pm.set(px, y + 4, rgba(40, 40, 36, 200)); } // contra-rotating props
    }
    pm.poly([[14, cy + sd * 3], [5, cy + sd * 16], [2, cy + sd * 16], [7, cy + sd * 3]], m); // tailplane
    starAt(pm, 27, cy + sd * 34);
  }
  pm.line(3, cy, 14, cy, dk); starAt(pm, 8, cy); // fin seen from above
  pm.rect(40, cy - 1, 10, 2, dk); // bomb bay
  return finish(pm, .18, .28);
}
// TR-1A: the U-2's bigger brother, a black glider with enormous straight wings and sensor pods
function tr1Sprite() {
  const pm = new PM(40, 88), cy = 44, k = (x, y) => hash2(x, y, 31) > .9 ? hexc('#2a2a30') : hexc('#1a1a1e');
  pm.poly([[2, cy - 1.4], [30, cy - 2.2], [36, cy - 1.6], [39, cy], [36, cy + 1.6], [30, cy + 2.2], [2, cy + 1.4]], k);
  pm.poly([[25, cy - 2], [24, cy - 42], [21, cy - 42], [19, cy - 2]], k); pm.poly([[25, cy + 2], [24, cy + 42], [21, cy + 42], [19, cy + 2]], k);
  for (const sd of [-1, 1]) { pm.rect(16, cy + sd * 13 - 1, 13, 3, hexc('#26262c')); pm.set(29, cy + sd * 13, hexc('#4a4a52')); }
  pm.poly([[6, cy - 1], [3, cy - 9], [1, cy - 9], [2, cy - 1]], k); pm.poly([[6, cy + 1], [3, cy + 9], [1, cy + 9], [2, cy + 1]], k);
  pm.rect(33, cy - 1, 2, 2, PAL.glass);
  return finish(pm, .26, .3);
}
// E-3A Sentry: a 707 with the big rotodome on its back, in NATO's grey
function e3Sprite() {
  const pm = new PM(70, 74), cy = 37, g = (x, y) => vnoise(x * .2, y * .2, 91) > .6 ? hexc('#a8acb0') : hexc('#bcc0c4'), dk = hexc('#5a5e62');
  pm.poly([[3, cy - 2.6], [14, cy - 3.6], [60, cy - 3.6], [66, cy - 2.4], [69, cy], [66, cy + 2.4], [60, cy + 3.6], [14, cy + 3.6], [3, cy + 2.6]], g);
  for (const sd of [-1, 1]) {
    pm.poly([[44, cy + sd * 3], [22, cy + sd * 34], [17, cy + sd * 34], [31, cy + sd * 3]], g);
    for (const s of [11, 21]) { const le = Math.round(44 - s * 22 / 31), y = cy + sd * s; pm.rect(le - 2, y - 1.5, 9, 3, dk); pm.set(le + 7, y, PAL.blk); }
    pm.poly([[12, cy + sd * 3], [4, cy + sd * 13], [1, cy + sd * 13], [6, cy + sd * 3]], g);
  }
  pm.rect(62, cy - 1, 3, 2, PAL.glass); pm.line(2, cy, 10, cy, dk);
  pm.ell(22, cy, 8, 8, hexc('#e8eaec')); pm.rect(15, cy - 1, 15, 2, hexc('#2a2c30')); pm.ell(22, cy, 2, 2, hexc('#7a7e82')); // the rotodome
  return finish(pm, .2, .3);
}
function hueySprite(med) {
  const pm = new PM(34, 20), cy = 10, od = (x, y) => hash2(x, y, 5) > .9 ? hexc('#56603a') : hexc('#4a5230');
  pm.rect(2, cy - 1, 12, 2, od); pm.rect(1, cy - 3, 3, 6, od); pm.line(0, cy - 4, 0, cy + 3, PAL.steel);
  pm.ell(20, cy, 8, 3.3, od); pm.ell(27, cy, 3, 2.6, PAL.glass); pm.set(28, cy - 1, PAL.glassL);
  pm.rect(19, cy - 1, 4, 2, cdark(hexc('#4a5230'), .3)); pm.set(21, cy, PAL.blk);
  for (const sd of [-1, 1]) { pm.line(13, cy + sd * 5, 27, cy + sd * 5, PAL.blk); pm.set(16, cy + sd * 4, PAL.blk); pm.set(24, cy + sd * 4, PAL.blk); }
  pm.rect(15, cy - 3, 2, 1, PAL.red); pm.rect(15, cy + 2, 2, 1, PAL.red); pm.set(15, cy - 3, rgba(240, 240, 240)); pm.set(15, cy + 2, rgba(240, 240, 240));
  if (med) { pm.rect(18, cy - 3, 5, 6, rgba(236, 234, 226)); pm.rect(20, cy - 2, 1, 4, PAL.red); pm.rect(19, cy - 1, 3, 1, PAL.red); pm.rect(8, cy - 1, 3, 2, rgba(236, 234, 226)); pm.set(9, cy - 1, PAL.red); pm.set(9, cy, PAL.red); }
  return finish(pm, .2, .3);
}
function uh60Sprite() { // UH-60A Black Hawk: wide cabin, twin engines on top, long boom, big stabilator, canted tail rotor
  const pm = new PM(38, 22), cy = 11, od = (x, y) => hash2(x, y, 7) > .9 ? hexc('#4c5438') : hexc('#3e4630');
  pm.rect(3, cy - 1, 15, 2, od); pm.rect(2, cy - 6, 3, 12, od); pm.rect(2, cy - 6, 3, 1, cdark(hexc('#3e4630'), .2)); // tail boom and stabilator
  pm.line(1, cy - 3, 1, cy + 2, PAL.steel); pm.set(1, cy - 3, PAL.steelL); // tail rotor
  pm.ell(23, cy, 8.5, 3.8, od); pm.ell(30.5, cy, 3.2, 3, od);
  pm.ell(32, cy, 2.2, 2.4, PAL.glass); pm.set(33, cy - 1, PAL.glassL); pm.set(31, cy + 1, PAL.glassL); // cockpit
  for (const sd of [-1, 1]) { pm.rect(18, cy + sd * 2 - (sd < 0 ? 1 : 0), 7, 2, cdark(hexc('#3e4630'), .25)); pm.set(24, cy + sd * 2, PAL.blk); } // T700 engines
  pm.rect(20, cy - 4, 6, 1, PAL.blk); pm.rect(20, cy + 3, 6, 1, PAL.blk); // open cabin doors
  pm.set(16, cy - 3, hexc('#2a2a22')); pm.set(16, cy + 2, hexc('#2a2a22')); // door guns
  pm.rect(9, cy - 1, 2, 2, hexc('#2a3a6a')); pm.set(9, cy - 1, hexc('#e8e8e0')); // star
  return finish(pm, .2, .3);
}
function mh6Sprite(loaded) { // MH-6 Little Bird: egg-shaped cabin, thin boom with a T-tail, skids, outboard personnel pods
  const pm = new PM(28, 20), cy = 10, B = (x, y) => hash2(x, y, 9) > .9 ? hexc('#2e322c') : hexc('#23271f');
  pm.line(4, cy, 13, cy, B); pm.rect(2, cy - 3, 2, 7, B); pm.line(1, cy - 2, 1, cy + 2, PAL.steel); // boom, T-tail, tail rotor
  pm.ell(17, cy, 6, 4, B); pm.ell(21.5, cy, 2.6, 3, PAL.glass); pm.set(22, cy - 1, PAL.glassL); // egg cabin
  for (const sd of [-1, 1]) { pm.line(12, cy + sd * 6, 22, cy + sd * 6, hexc('#4a4a42')); pm.rect(13, cy + sd * 5 - (sd < 0 ? 0 : 0), 8, 1, hexc('#3a3a32')); } // skids and pods
  if (loaded) for (const sd of [-1, 1]) for (const x of [14, 18]) { pm.set(x, cy + sd * 5, PAL.sol); pm.set(x, cy + sd * 6, PAL.helm); }
  return finish(pm, .2, .3);
}
function chinookSprite() {
  // CH-47: long box fuselage, rotor pylons at each end
  const pm = new PM(48, 18), cy = 9, od = (x, y) => hash2(x, y, 8) > .9 ? hexc('#56603a') : hexc('#465030'), dk = hexc('#2e3420');
  pm.rect(5, cy - 4, 36, 8, od); pm.ell(41, cy, 4, 4, od); pm.ell(5, cy, 3, 4, od);
  pm.ell(43, cy, 2.5, 3, PAL.glass); pm.set(44, cy - 2, PAL.glassL);
  pm.rect(2, cy - 2, 8, 4, od); pm.rect(1, cy - 1, 2, 2, dk); // aft pylon
  for (const sd of [-1, 1]) { pm.rect(10, cy + sd * 5 - (sd < 0 ? 1 : 0), 24, 1, dk); pm.rect(12, cy + sd * 5, 6, 1, PAL.steel); }
  for (let x = 12; x < 38; x += 5) pm.set(x, cy - 3, dk);
  pm.rect(20, cy - 1, 6, 2, cdark(hexc('#465030'), .3)); pm.set(22, cy, PAL.blk);
  pm.rect(28, cy + 2, 2, 1, PAL.red); pm.rect(28, cy - 3, 2, 1, PAL.red);
  return finish(pm, .2, .3);
}
function canopySprite(sov) {
  const pm = new PM(15, 10);
  pm.ell(7.5, 5, 7, 4.5, (x, y) => sov ? ((x % 3 === 0) ? hexc('#a8a490') : hexc('#d0ccb8')) : (x % 3 === 0) ? hexc('#4a5a30') : hexc('#62743c'));
  pm.rect(0, 6, 15, 4, 0); for (let x = 0; x < 15; x++) for (let y = 6; y < 10; y++) pm.d[y * 15 + x] = 0;
  finish(pm, .25, .3);
  const out = new PM(15, 16); out.blit(pm, 0, 0); out.line(1, 6, 7, 14, rgba(40, 40, 34, 200)); out.line(13, 6, 7, 14, rgba(40, 40, 34, 200)); out.line(7, 6, 7, 14, rgba(40, 40, 34, 140));
  return out.canvas();
}
// ------------------------------ ICONS -------------------------------------
const ICON_PAL = {
  k: hexc('#14130e'), w: hexc('#f4eedc'), y: hexc('#f0c850'), Y: hexc('#a87a24'), r: hexc('#c8281e'), R: hexc('#ff6a4a'),
  g: hexc('#5a7a3a'), G: hexc('#8aaa5a'), b: hexc('#3a5a9a'), B: hexc('#7a9ad0'), s: hexc('#8a8a7e'), S: hexc('#c8c8bc'),
  o: hexc('#6a4e2e'), O: hexc('#9a7444'), d: hexc('#3a3a32'), t: hexc('#b9a372'), T: hexc('#e0cc98'),
};
const ART = {
  dagger: ['.....k.....', '....kSk....', '.kk.kSk.kk.', 'kYYkkSkkYYk', 'kYYYkSkYYYk', '.kYYkSkYYk.', '..kkkSkkk..', '....kSk....', '...kyyyk...', '....krk....', '....krk....', '.....k.....'],
  beret: ['.....kkkkk...', '...kkGGGggkk.', '..kGGgggggggk', '.kGgggggggggk', 'kggkkkggggdk.', 'kgkYrYkgdkk..', 'kgkyYykkk....', '.kkkkk.......'],
  binoc: ['.kkk...kkk.', 'kSSSk.kSSSk', 'kSdSkkkSdSk', 'kSSSSkSSSSk', 'kSSSk.kSSSk', '.kkk...kkk.'],
  radio: ['......k....', '......k....', '.kkkkkkkkk.', 'kggggggggGk', 'kgddgddgdGk', 'kggggggggGk', 'kgRgggyggGk', 'kggggggggGk', '.kkkkkkkkk.'],
  mushroom: ['...kkkkkkk...', '.kkTTwwTTTkk.', 'kTTwwTTTTTTTk', 'kTwTTTTtTTTTk', 'kTTTTttttTTYk', '.kYTttttttYk.', '..kkYYYYYkk..', '....kTtTk....', '....kTtTk....', '....kTtYk....', '...kTTtYYk...', '..kYTttttYk..', '.kRYYttYYYRk.', 'kRRRYYYYYRRRk', '.kkkkkkkkkkk.'],
  wrench: ['.kk.kk.....', 'kSk.kSk....', 'kSSkSSk....', '.kSSSSk....', '..kkSSSk...', '....kSSSk..', '.....kSSSk.', '......kSSSk', '.......kSSk', '........kk.'],
  shield: ['..kkkkkkk..', '.kbbbbbbbk.', 'kbBBbbbbbbk', 'kbBbbwbbbbk', 'kbbbwwwbbbk', 'kbbbbwbbbbk', 'kbbbbbbbbbk', '.kbbbbbbbk.', '..kbbbbbk..', '...kbbbk...', '....kkk....'],
  crate: ['kkkkkkkkkk', 'kOOOOOOOOk', 'kOooooooOk', 'kOoOooOoOk', 'kOooOOooOk', 'kOooOOooOk', 'kOoOooOoOk', 'kOooooooOk', 'kOOOOOOOOk', 'kkkkkkkkkk'],
  flag: ['kk........', 'kSrrrrrr..', 'kSrRRrrrr.', 'kSrrrrrrrr', 'kSrrrrrrr.', 'kS........', 'kS........', 'kS........', 'kS........', 'kk........'],
  star: ['....k....', '...kyk...', '...kyk...', 'kkkyyykkk', 'kyyyyyyyk', '.kyyyyyk.', '..kyyyk..', '.kyykyyk.', '.kyk.kyk.', '.kk...kk.'],
  starO: ['....k....', '...ksk...', '...ksk...', 'kkksssksk', 'ksssssssk', '.kssssk..', '..ksssk..', '.ksskssk.', '.ksk.ksk.', '.kk...kk.'],
  chev: ['k.....k', 'yk...ky', 'kyk.kyk', '.kyyyk.', '..kyk..', '...k...'],
  up: ['....kk....', '...kGGk...', '..kGGGGk..', '.kGGGGGGk.', 'kkkGGGGkkk', '..kGGGGk..', '..kGGGGk..', '..kGGGGk..', '..kkkkkk..'],
  sell: ['...kkkk...', '..kyyyyk..', '.kyYyyYyk.', 'kyyyYYyyyk', 'kyyYyyyyyk', 'kyyyYYyyyk', 'kyyyyyYyyk', '.kyYYYYyk.', '..kyyyyk..', '...kkkk...'],
  rally: ['kk.......', 'kSyyyyy..', 'kSyYYyyy.', 'kSyyyyyyy', 'kSyyyyyy.', 'kS.......', 'kS.......', 'kS.......', 'kkk......', 'kkkk.....'],
  restart: ['..kkkk.k.', '.kwwwwkwk', 'kwkkkkwwk', 'kwk..kwwk', 'kwk.kkkkk', 'kwk......', 'kwkk..kk.', '.kwwkkwwk', '..kwwwwk.', '...kkkk..'],
  pause: ['kkk.kkk', 'kwk.kwk', 'kwk.kwk', 'kwk.kwk', 'kwk.kwk', 'kwk.kwk', 'kkk.kkk'],
  play: ['kk.....', 'kwkk...', 'kwwwkk.', 'kwwwwwk', 'kwwwkk.', 'kwkk...', 'kk.....'],
  ff: ['kk..kk...', 'kwk.kwk..', 'kwwkkwwk.', 'kwwwkwwwk', 'kwwkkwwk.', 'kwk.kwk..', 'kk..kk...'],
  snd: ['...kk.....', '..kwk..w..', 'kkwwk...w.', 'kwwwk.w..w', 'kwwwk.w..w', 'kkwwk...w.', '..kwk..w..', '...kk.....'],
  mute: ['...kk.....', '..kwk.....', 'kkwwk.r..r', 'kwwwk..rr.', 'kwwwk..rr.', 'kkwwk.r..r', '..kwk.....', '...kk.....'],
  lock: ['..kkkkk..', '.kSsssSk.', '.ks...sk.', '.ks...sk.', 'kkkkkkkkk', 'kyyyyyyyk', 'kyYYkYYyk', 'kyYYkYYyk', 'kyyyyyyyk', 'kkkkkkkkk'],
  mine: ['...kkkkk...', '.kkgggggkk.', 'kgggGGGgggk', 'kggGsssGggk', 'kggGsrsGggk', 'kggGsssGggk', 'kgggGGGgggk', '.kkgggggkk.', '...kkkkk...'],
  wave: ['...kkk...', '..krrrk..', '.krRRrrk.', 'krRrrrrrk', 'krrrwrrrk', 'krrwwwrrk', 'krrrwrrrk', '.krrrrrk.', '..krrrk..', '...kkk...'],
  snowi: ['....w....', '.w..w..w.', '..w.w.w..', '...www...', 'wwwwBwwww', '...www...', '..w.w.w..', '.w..w..w.', '....w....'],
  blizz: ['...kkkk....', '..kSSSSkk..', '.kSSwwSSSSk', 'kssssssssk.', '.kkkkkkkk..', 'w..w..w..w.', '.w..w..w...', 'w..w..w..w.'],
  night: ['...kkk...', '..kwwk...', '.kwwk....', 'kwwk.....', 'kwwk.....', 'kwwk...k.', '.kwwkkwk.', '..kwwwk..', '...kkk...'],
  sun: ['....y....', '.y..y..y.', '..yyyyy..', '.yyYYYyy.', 'yyyYYYyyy', '.yyYYYyy.', '..yyyyy..', '.y..y..y.', '....y....'],
  cloud: ['...kkkk....', '..kSSSSk...', '.kSSwwSSkk.', 'kSSwwSSSSSk', 'kSSSSSSSSSk', 'kssssssssk.', '.kkkkkkkk..'],
  rain: ['...kkkk....', '..kSSSSkk..', '.kSSwwSSSSk', 'kssssssssk.', '.kkkkkkkk..', '.B..B..B...', 'B..B..B....', '..B..B..B..'],
  fog: ['...........', 'SSSSSS.SSS.', '...........', '.SSSS.SSSSS', '...........', 'SSS.SSSSSS.', '...........', '.SSSSSS.SSS'],
  storm: ['...kkkk....', '..kssssk...', '.kssddsskk.', 'kssssssssk.', '.kkkyykkk..', '....yy.....', '...yy......', '...y.......'],
  para: ['..kkkkk..', '.kgGGGgk.', 'kgGGGGGgk', 'k.k.k.k.k', '.k..k..k.', '..k.k.k..', '...kgk...', '...kGk...', '..kgggk..', '...k.k...'],
  smoke: ['...kkk....', '..kSSSk...', '.kSwwSSk..', 'kSwwSSSSkk', 'kSSSSSSSSk', '.kSSSkkSk.', '..kkk..k..', '..ks......', '..ks......', '..kk......'],
  sat: ['kk..k..kk', 'kBk.k.kBk', 'kBkkSkkBk', 'kBkSSSkBk', 'kBkkSkkBk', 'kBk.k.kBk', 'kk..k..kk', '....k....', '...kYk...'],
  therm: ['..kkkkkkk..', '.kSSSSSSSk.', 'kSkkkkkkkSk', 'kSkggYggkSk', 'kSkgYYYgkSk', 'kSkggYggkSk', 'kSkkkkkkkSk', '.kSSSSSSSk.', '..kkkkkkk..'],
  bomb: ['....kk.....', '...kSSk....', '..kssssk...', '.kssssssk..', '.ksSsssskk.', '.ksssssskdk', '.kssssssk.k', '..kssssk...', '...kkkk....'],
};
const ICONS = {};
const SPR = {};
// call-in button art: an M21 anti-tank mine with its tilt rod, half dug into churned earth
function mineIcon() {
  const pm = new PM(26, 26), od = hexc('#56603a'), odL = hexc('#7a8452'), odD = hexc('#3a4226'), Y = hexc('#e0c040');
  pm.ell(13, 18, 11.5, 5.2, (x, y) => hash2(x, y, 3) > .7 ? hexc('#8a6a40') : hash2(x, y, 5) > .8 ? hexc('#4a3622') : hexc('#6a5032')); // earth
  for (const [x, y] of [[3, 17], [22, 16], [6, 21], [19, 21], [12, 22]]) pm.set(x, y, hexc('#a8885a'));
  pm.ell(13, 15.5, 8.6, 3.6, odD); pm.rect(4.4, 11, 17.2, 4.5, (x, y) => x < 9 ? od : x > 18 ? odD : cmix(od, odD, .4)); // body side
  pm.ell(13, 11, 8.6, 3.6, od); pm.ell(12.4, 10.6, 7, 2.6, odL); // top
  pm.ell(13, 11, 4.4, 1.8, odD); pm.ell(13, 10.8, 3.4, 1.2, od); // pressure ring
  for (let x = 5; x <= 21; x++) { const yy = Math.round(15.5 + 2.2 * Math.sqrt(Math.max(0, 1 - ((x - 13) / 8.6) ** 2))); pm.set(x, yy, x > 18 ? cdark(Y, .3) : Y); } // yellow HE band round the side
  pm.rect(12, 10, 3, 2, hexc('#b08a3a')); pm.set(12, 10, hexc('#e8c870')); // M607 fuze
  pm.line(13, 9, 15, 2, hexc('#2a2a22')); pm.set(15, 2, hexc('#c8c8bc')); pm.set(14, 4, hexc('#6a6a5a')); // tilt rod
  pm.line(4, 12, 3, 10, odD); pm.line(3, 10, 5, 9, odD); // carrying handle
  return finish(pm, .18, .3);
}
function sadmIcon() {
  const pm = new PM(26, 26), od = hexc('#4e5636'), odD = hexc('#363c24'), Y = hexc('#e8c838'), K = hexc('#1a1a14');
  pm.ell(13, 19.5, 10, 4, hexc('#5a4630'));
  pm.ell(13, 17, 7.5, 3, odD); pm.rect(5.5, 7, 15, 10, (x, y) => x < 10 ? od : x > 17 ? odD : cmix(od, odD, .35)); pm.ell(13, 7, 7.5, 3, hexc('#68724a')); // the cylinder
  pm.rect(5, 10, 16, 1, K); pm.rect(5, 14, 16, 1, K); // harness straps
  pm.ell(13, 12, 3.2, 2.6, Y); pm.set(13, 12, K); // trefoil plate
  for (const [dx, dy] of [[0, -2], [-2, 1], [2, 1]]) { pm.set(13 + dx, 12 + dy, K); pm.set(13 + dx * .5, 12 + dy * .5, K); }
  pm.rect(11, 4, 4, 2, hexc('#8a8a70')); pm.set(12, 4, hexc('#c8c8b0')); // carrying handle
  pm.set(19, 9, hexc('#ff4030')); // arming light
  return finish(pm, .18, .3);
}
const RAW = {}; // unrotated pixmaps of NATO vehicles (used by the sprite review sheet)
function buildSprites() {
  for (const k in ART) ICONS[k] = fromArt(ART[k], ICON_PAL).canvas();
  const sovInf = { b: PAL.khaki, h: PAL.shelm, d: PAL.khakiD, pack: PAL.khakiD };
  const natInf = { b: PAL.sol, h: PAL.helm, d: cdark(PAL.sol, .3), pack: cdark(PAL.sol, .25) };
  SPR.inf = { hull: rotSet([infantry(sovInf, 0), infantry(sovInf, 1)]), r: 5 };
  SPR.svd = SPR.inf;   // the Soviet sniper is a rifleman to look at; his scope glints while he aims (07zw_snipers.js)
  const vdvInf = { b: hexc('#6e6a48'), h: hexc('#3a62b0'), d: hexc('#4a4630'), pack: hexc('#4a4630') };
  SPR.vdv = { hull: rotSet([infantry(vdvInf, 0), infantry(vdvInf, 1)]), r: 5 };
  SPR.sol = rotSet([infantry(natInf, 0), infantry(natInf, 1)]);
  // British infantry: DPM camouflage and a darker Mk6-era helmet, so they stand out among the Americans
  const gbInf = { b: hexc('#7a6a46'), h: hexc('#3e3a28'), d: hexc('#4e4430'), pack: hexc('#5a5038') }; SPR.solGB = rotSet([infantry(gbInf, 0), infantry(gbInf, 1)]);
  SPR.brdm = { hull: rotSet([hullBRDM(0), hullBRDM(1)]) };
  SPR.bmp = { hull: rotSet([hullBMP(0), hullBMP(1), hullBMP(2)]), tur: rotSet(turretBMP()), tox: 1 };
  SPR.t72 = { hull: rotSet([0, 1, 2].map(ph => hullTank({ L: 20, W: 11, ph, body: camoSov(21, PAL.ol), base: PAL.ol, deck: 5, drumsBig: true, skirt: true }))), tur: rotSet(turretTank({ R: 16, rx: 5.2, ry: 4.6, gun: 15, col: PAL.ol2, seed: 23, bigLight: true })), tox: -1 };
  SPR.t80 = { hull: rotSet([0, 1, 2].map(ph => hullTank({ L: 22, W: 12, ph, body: hexc('#69724a'), base: hexc('#69724a'), deck: 7, skirt: true, turbine: true, eraBold: true }))), tur: rotSet(turretTank({ R: 17, rx: 6, ry: 5.2, gun: 16, col: hexc('#69724a'), seed: 27, lightLeft: true, eraBold: true, plain: true })), tox: -1 };
  SPR.shilka = { hull: rotSet([0, 1, 2].map(hullShilka)), tur: rotSet(turretShilka()), tox: 0 };
  SPR.hind = { hull: rotSet(bodyHind()) };
  SPR.boss = { hull: rotSet([0, 1, 2].map(ph => hullTank({ L: 30, W: 17, ph, body: camoSov(29, PAL.olb), base: PAL.olb, deck: 9, skirt: true, era: true }))), tur: rotSet(turretTank({ R: 24, rx: 8, ry: 7, gun: 22, col: PAL.olx, seed: 31, era: true, flag: true })), tox: -2 };
  for (const k of ['brdm', 'bmp', 't72', 't80', 'shilka', 'boss']) {
    const s = SPR[k]; // charred wreck frames
    const src = k === 'brdm' ? hullBRDM(0) : k === 'bmp' ? hullBMP(0) : k === 'shilka' ? hullShilka(0) : null;
    s.wreck = null; s.src = src;
  }
  // wrecks built from base hull pixmaps
  const charr = pm => pm.copy().map((c, x, y) => { const l = lum(c); const h = hash2(x, y, 77); if (h > .965) return h > .985 ? hexc('#ff8a2a') : hexc('#c0461a'); return cmix(hexc('#17130f'), hexc('#4a4038'), clamp(l * 1.6, 0, 1)); });
  SPR.brdm.wreck = rotSet(charr(hullBRDM(0)));
  SPR.bmp.wreck = rotSet(charr(hullBMP(0)));
  SPR.t72.wreck = rotSet(charr(hullTank({ L: 20, W: 11, ph: 0, body: camoSov(21, PAL.ol), base: PAL.ol, deck: 5, drumsBig: true, skirt: true })));
  SPR.t80.wreck = rotSet(charr(hullTank({ L: 22, W: 12, ph: 0, body: hexc('#69724a'), base: hexc('#69724a'), deck: 7, skirt: true, turbine: true, eraBold: true })));
  SPR.shilka.wreck = rotSet(charr(hullShilka(0)));
  SPR.boss.wreck = rotSet(charr(hullTank({ L: 30, W: 17, ph: 0, body: camoSov(29, PAL.olb), base: PAL.olb, deck: 9, skirt: true, era: true })));
  SPR.hind.wreck = rotSet(charr(bodyHind()));
  // new Soviet units
  SPR.t64 = { hull: rotSet([0, 1, 2].map(ph => hullTank({ L: 19, W: 10, ph, body: hexc('#3c4628'), base: hexc('#3c4628'), deck: 5, wheels: true, nolog: false }))), tur: rotSet(turretTank({ R: 16, rx: 4.6, ry: 4.1, gun: 15, col: hexc('#3c4628'), seed: 49, lightLeft: true, plain: true })), tox: -1 };
  SPR.t64.wreck = rotSet(charr(hullTank({ L: 19, W: 10, ph: 0, body: hexc('#3c4628'), base: hexc('#3c4628'), deck: 5, wheels: true, nolog: false }))); SPR.t64.wreckTur = rotSet(charr(turretTank({ R: 16, rx: 4.6, ry: 4.1, gun: 15, col: hexc('#3c4628'), seed: 49, lightLeft: true, plain: true, star: false })));
  if (typeof sov2Sprites === 'function') sov2Sprites(charr);
  for (const k of ['stilet', 't55ad', 'tos', 'tosE', 'v80', 'mtu', 'mtuE']) SPR[k] = Object.assign({}, k === 'v80' ? SPR.hind : SPR.t72);   // stand-ins until the block models go in (02wz_xsov.js)
  SPR.pt76 = { hull: rotSet([0, 1, 2].map(hullPT76)), tur: rotSet(turretPT76()), tox: 3, wreck: rotSet(charr(hullPT76(0))), wreckTur: rotSet(charr(turretPT76())) };
  SPR.grad = { hull: rotSet([hullGrad(0), hullGrad(1)]), tur: rotSet(turretGrad()), turE: rotSet(turretGrad(true)), tox: -3, wreck: rotSet(charr(hullGrad(0))) };
  SPR.gradE = Object.assign({}, SPR.grad, { tur: SPR.grad.turE });
  SPR.sa8 = { hull: rotSet([hullSA8(0), hullSA8(1)]), tur: rotSet(turretSA8()), tox: 0, wreck: rotSet(charr(hullSA8(0))) };
  SPR.sa13 = { hull: rotSet([0, 1, 2].map(hullSA13)), tur: rotSet(turretSA13()), tox: -2, wreck: rotSet(charr(hullSA13(0))) };
  SPR.btr70 = { hull: rotSet([hullBTR70(0), hullBTR70(1)]), tur: rotSet(turretBTR()), tox: 3, wreck: rotSet(charr(hullBTR70(0))) };
  SPR.r145 = { hull: rotSet([hullR145(0), hullR145(1)].map(pm => aerials(pm, [[.35, .3], [.55, .3], [.45, .7], [.68, .6]], 9))), wreck: rotSet(charr(hullR145(0))) };
  SPR.hip = { hull: rotSet(bodyHip()) }; SPR.hip.wreck = rotSet(charr(bodyHip()));
  SPR.an2 = { hull: rotSet(an2Sprite()) }; SPR.an2.wreck = rotSet(charr(an2Sprite()));
  SPR.c141 = rotSet(c141Sprite(), 32, 60);
  SPR.m198 = rotSet(m198Sprite()); SPR.m198W = rotSet(charr(m198Sprite())); SPR.m198C = rotSet(m198CarSprite(), 48); SPR.m198T = rotSet(m198TopSprite(), 48);
  SPR.mi26 = { hull: rotSet(bodyMi26(), 32, 80) }; SPR.mi26.wreck = rotSet(charr(bodyMi26()));
  SPR.spz = { hull: rotSet([infantry({ b: hexc('#5e6a46'), h: hexc('#3c4430'), d: hexc('#3a4228'), pack: hexc('#2e3424') }, 0), infantry({ b: hexc('#5e6a46'), h: hexc('#3c4430'), d: hexc('#3a4228'), pack: hexc('#2e3424') }, 1)]), r: 5 };
  SPR.eng = SPR.inf; SPR.bossSpot = { hull: SPR.bmp.hull, tur: SPR.bmp.tur, tox: 1, wreck: SPR.bmp.wreck };
  // command vehicles carry whip aerials, the quickest way to spot the high-value target in a column
  SPR.bossCmd = { hull: rotSet([0, 1, 2].map(ph => aerials(hullBMP(ph), [[.4, .3], [.4, .7], [.65, .5]], 9))), tox: 1, wreck: SPR.bmp.wreck };
  SPR.t72.wreckTur = rotSet(charr(turretTank({ R: 16, rx: 5.2, ry: 4.6, gun: 15, col: PAL.ol2, seed: 23, star: false })));
  SPR.t80.wreckTur = rotSet(charr(turretTank({ R: 17, rx: 6, ry: 5.2, gun: 16, col: hexc('#69724a'), seed: 27, lightLeft: true, eraBold: true, plain: true, star: false })));
  SPR.boss.wreckTur = rotSet(charr(turretTank({ R: 24, rx: 8, ry: 7, gun: 22, col: PAL.olx, seed: 31, era: true, star: false })));
  // NATO vehicles
  const V = SPR.veh = {};
  const _rs = rotSet; const rotSetR = (k, pm) => { (RAW[k] = RAW[k] || {}); if (!RAW[k].h) RAW[k].h = pm; else RAW[k].t = pm; return _rs(pm); };
  V.m109 = { hull: rotSetR('m109', hullNATO({ L: 21, W: 11, ph: 0, seed: 3, deck: 3 })), tur: rotSetR('m109', TUR.m109()), tox: -3, barrel: 30 };
  RAW.m109.o = -3;
  V.m110 = { hull: rotSetR('m110', hullNATO({ L: 19, W: 11, ph: 0, seed: 5, open: true })), tur: rotSetR('m110', TUR.m110()), tox: -4, barrel: 32 };
  RAW.m110.o = -4;
  V.mlrs = { hull: rotSetR('mlrs', hullNATO({ L: 22, W: 11, ph: 0, seed: 7, cab: true, deck: 0 })), tur: rotSetR('mlrs', TUR.mlrs()), tox: -4, barrel: 10 };
  RAW.mlrs.o = -4;
  V.m163 = { hull: rotSetR('m163', hullNATO({ L: 16, W: 10, ph: 0, seed: 9, m113: true })), tur: rotSetR('m163', TUR.m163()), tox: 1, barrel: 18 };
  RAW.m163.o = 1;
  V.gepard = { hull: rotSetR('gepard', hullNATO({ L: 21, W: 12, ph: 0, seed: 11, deck: 5 })), tur: rotSetR('gepard', TUR.gepard()), tox: 0, barrel: 24 };
  RAW.gepard.o = 0;
  V.itv = { hull: rotSetR('itv', hullNATO({ L: 16, W: 10, ph: 0, seed: 13, m113: true })), tur: rotSetR('itv', TUR.itv()), tox: 0, barrel: 10 };
  RAW.itv.o = 0;
  V.abrams = { hull: rotSetR('abrams', hullNATO({ L: 22, W: 12, ph: 0, seed: 15, abrams: true, deck: 6 })), tur: rotSetR('abrams', TUR.abrams()), tox: -1, barrel: 32 };
  RAW.abrams.o = -1;
  V.bradley = { hull: rotSetR('bradley', hullNATO({ L: 20, W: 11, ph: 0, seed: 17, deck: 0, ifv: true })), tur: rotSetR('bradley', TUR.bradley()), tox: 1, barrel: 22 };
  RAW.bradley.o = 1;
  V.m60 = { tur: rotSet(TUR.m60()), barrel: 14 };
  V.milan = { tur: rotSet(TUR.milan()), barrel: 10 };
  // M9 ACE armoured combat earthmover: a low hull with a big dozer blade on the front
  V.ace = { hull: rotSetR('ace', hullNATO({ L: 20, W: 12, ph: 0, seed: 19, deck: 2 })), tur: rotSetR('ace', turretNATO(14, (p, R, b) => { p.rect(R - 4, R - 3, 7, 6, b); p.rect(R - 3, R - 2, 2, 2, PAL.glass); p.rect(R + 7, R - 7, 3, 15, hexc('#8a8a7a')); p.rect(R + 9, R - 7, 1, 15, hexc('#c8c4b4')); p.rect(R + 3, R - 5, 4, 1, PAL.gun); p.rect(R + 3, R + 5, 4, 1, PAL.gun); })), tox: 2, barrel: 8 };
  RAW.ace.o = 2;
  V.stinger = { tur: rotSet(TUR.stinger()), barrel: 12 };
  SPR.empl = emplacement().canvas();
  SPR.pit = [stingerPit(false).canvas(), stingerPit(true).canvas()];
  SPR.trench = {};
  for (const lv of [1, 2, 3]) SPR.trench[lv] = trenchBase(lv).canvas();
  SPR.trench.A = trenchBase(3, 'A').canvas(); SPR.trench.B = trenchBase(3, 'B').canvas();
  SPR.slot = slotSprite().canvas(); SPR.hotSlot = hotSprite().canvas(); SPR.hotSign = hotSignSprite().canvas();
  SPR.a10 = rotSet(a10Sprite(), 32, 70);
  SPR.f111 = rotSet(f111Sprite(), 32, 70); SPR.f4 = rotSet(f4Sprite(), 32, 70); SPR.f104 = rotSet(f104Sprite(), 32, 60);
  SPR.c130 = rotSet(c130Sprite(), 32, 70); SPR.mc130 = rotSet(c130Sprite(false, false, true), 32, 70); SPR.ac130 = rotSet(c130Sprite(false, true), 32, 70); SPR.b52 = rotSet(b52Sprite(), 32, 60); SPR.f19 = rotSet(f19Sprite(), 32, 60); SPR.f15 = rotSet(f15Sprite(), 32, 60); SPR.cf18 = rotSet(cf18Sprite(), 32, 60); SPR.gazelle = rotSet(gazelleSprite()); SPR.su25 = rotSet(su25Sprite(), 32, 60); SPR.mig23 = rotSet(mig23Sprite(), 32, 60); SPR.su22 = rotSet(su22Sprite(), 32, 60); SPR.f14 = rotSet(f14Sprite(), 32, 60); SPR.phantom = rotSet(phantomSprite(), 32, 60); SPR.tornado = rotSet(tornadoSprite(), 32, 70); SPR.jeep = { hull: rotSet([jeepSprite(0), jeepSprite(1)]) }; SPR.jeep.wreck = rotSet(jeepSprite(0).copy().map(c => cmix(hexc('#17130f'), hexc('#4a4038'), clamp(lum(c) * 1.6, 0, 1)))); SPR.b1 = rotSet(b1Sprite(), 32, 70);
  SPR.sr71 = rotSet(sr71Sprite(), 32, 40); SPR.tr1 = rotSet(tr1Sprite(), 32, 30); SPR.e3 = rotSet(e3Sprite(), 32, 50); SPR.tu95 = rotSet(tu95Sprite(), 32, 70);
  SPR.mig25 = rotSet(mig25Sprite(), 32, 50);
  SPR.art = { e3: e3Sprite().canvas(), mig25: mig25Sprite().canvas(), sr71: sr71Sprite().canvas(), tu95: tu95Sprite().canvas(), f111: f111Sprite().canvas(), f19: f19Sprite().canvas(), b52: b52Sprite().canvas(), b1: b1Sprite().canvas(), ac130: c130Sprite(false, true).canvas(), a10: a10Sprite().canvas(), f104: f104Sprite().canvas(), tornado: tornadoSprite().canvas() }; SPR.an12 = rotSet(c130Sprite(true), 32, 70); SPR.art.an12 = c130Sprite(true).canvas(); SPR.art.su25 = su25Sprite().canvas(); SPR.art.su22 = su22Sprite().canvas(); SPR.art.mig23 = mig23Sprite().canvas(); SPR.huey = rotSet(hueySprite(), 32, 80); SPR.hueyMed = rotSet(hueySprite(true), 32, 80); SPR.apache = rotSet(cobraSprite(), 32, 80); SPR.dd = rotSet(ddSprite(), 64, 60); SPR.bb = rotSet(bbSprite(), 64, 60); SPR.ddT = rotSet(ddTurSprite(), 64, 50); SPR.bbT = rotSet(bbTurSprite(), 64, 60); SPR.bb5T = rotSet(bb5TurSprite(), 64, 40); SPR.lha = rotSet(lhaSprite(), 64, 60); SPR.lst = rotSet(lstSprite(), 64, 60); SPR.ch53 = rotSet(ch53Sprite(), 32, 80); SPR.harrier = rotSet(harrierSprite(), 32, 85); SPR.ah64 = rotSet(ah64Sprite(), 32, 80); SPR.uh60 = rotSet(uh60Sprite(), 32, 80); SPR.mh6 = rotSet(mh6Sprite(), 32, 80); SPR.mh6L = rotSet(mh6Sprite(true), 32, 80); SPR.chinook = rotSet(chinookSprite(), 32, 80);
  SPR.canopy = canopySprite(); SPR.canopyS = canopySprite(true);
  // mine
  SPR.mineIcon = mineIcon().canvas(); SPR.sadmIcon = sadmIcon().canvas();
  const mn = new PM(7, 7); mn.ell(3.5, 3.5, 2.8, 2.8, hexc('#4a5230')); mn.ell(3.5, 3.5, 1.2, 1.2, hexc('#6a6a50')); mn.set(3, 3, hexc('#2a2a20')); finish(mn); SPR.mine = mn.canvas();
  // level markers
  SPR.chev = fromArt(ART.chev, ICON_PAL).canvas();
  SPR.star = fromArt(['..k..', '.kyk.', 'kyyyk', '.kyk.', 'k.k.k'], ICON_PAL).canvas();
  SPR.starS = fromArt(['.k.', 'kyk', '.k.'], ICON_PAL).canvas();
  // shell / bomblet / rocket
  const sh = new PM(4, 4); sh.rect(1, 1, 2, 2, hexc('#3a3a30')); sh.set(1, 1, hexc('#8a8a70')); SPR.shell = sh.canvas();
  vxInstall();   /* the units that are block models (02v_voxel.js) */
}
