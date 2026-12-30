// ---------------------------------------------------------------------------
// BLOCK MODELS, soldiers and the crews of dug-in weapons (22 Dec 2026). See 02v_voxel.js for the tools.
// ---------------------------------------------------------------------------
// ---- soldiers, 1986. A man is drawn over three times life size, as he always has been, so these models are in units of
// 0.3 m: shoulders 1.8 units across. ph 0 and .5 are the two halves of a stride ----
function vxMan(o, ph = 0) {
  const V = new Vox(-1.4, (o.len || 1.8) + .1, -1.2, 1.2, 3.2), st = ph < .25 ? 1 : -1;
  vxBody(V, 0, 0, o, st);
  const L = o.len || 1.8, y = .2, wood = o.wood || VXC.black;
  if (L) { V.box(.1, .7, y - .1, y + .2, 1.5, 2.1, wood); V.box(.6, L - .5, y - .1, y + .2, 1.6, 2.14, MAN.gun); V.box(L - .8, L - .5, y - .1, y + .2, 1.6, 2.16, wood); V.box(L - .5, L, y, y + .2, 1.7, 2.12, MAN.gun); }   // stock, receiver, handguard, barrel
  if (o.mag) V.box(.8, 1.0, y + .2, y + .4, 1.4, 2.0, MAN.gun);   // the AK's curved magazine, on his right
  if (o.scope) V.box(.5, 1.0, y - .2, y + .1, 2.1, 2.4, MAN.scope);
  if (o.tool) { V.box(-1.0, .3, .7, .9, 1.0, 1.5, MAN.shovel); V.box(-1.2, -.8, .6, 1.0, 1.0, 1.6, MAN.steel); }   // the sapper's shovel at his hip
  return V;
}
const MAN = { gun: rgba(36, 37, 38), scope: rgba(70, 74, 72), wood: rgba(116, 76, 48), shovel: rgba(128, 98, 62), steel: rgba(120, 122, 116), hand: rgba(186, 146, 112), boot: rgba(28, 28, 28) };
/* belt order and shading on a man seen from above: shoulder seams, elbow and pack shadows, pouches at the front, a water bottle and a haversack
   behind, the bedroll on an American pack, the entrenching tool and rolled cape on a Soviet's. (x, y) is the middle of his shoulders, z(v) the height that v sinks to in this pose */
function manKit(V, o, x, y, z = v => v) {
  const base = typeof o.b === 'number' ? o.b : o.b[0], dk = cdark(base, .3), pouch = o.pouch || (o.rim === .56 || o.hat ? rgba(112, 100, 66) : rgba(78, 86, 56));
  const strap = o.web ? clight(o.web, .16) : o.collar && o.len === 0 ? 0 : rgba(150, 146, 104);
  for (const s of [-1, 1]) { if (strap) KIT.paint(V, x - .5, x + .4, y + s * .6 - .1, y + s * .6 + .1, () => strap); KIT.paint(V, x - .15, x + .15, y + s * .82 - .1, y + s * .82 + .1, (a, b, c) => clight(c, .16));   /* the harness over each shoulder, light on the sleeve */ if (o.len !== 0) V.box(x + .35, x + .65, y + s * .34 - .14, y + s * .34 + .14, z(.9), z(1.5), pouch); }
  if (o.len !== 0) { V.box(x - .55, x - .2, y + .74, y + 1.0, z(.7), z(1.45), cdark(pouch, .1)); V.box(x - .5, x - .2, y - 1.0, y - .76, z(.7), z(1.4), o.hat === 'cap' ? rgba(96, 104, 78) : rgba(66, 74, 48)); }
  if (o.pack) { const [w, d, col] = o.pack, us = !(o.hat || o.rim === .56) || o.rim > .6, X = x - .42 - d; if (us) V.cyl('y', X + .02, 0, z(1.75), .17, y - w - .08, y + w + .08, (a, b) => Math.abs(Math.abs(b - y) - w * .55) < .08 ? cdark(col, .45) : clight(col, .1)); else V.fill(X - .02, X + d, y - w - .1, y + w + .1, z(1.7), z(2.05), (a, b) => Math.abs(a - X - .12) < .14 || Math.abs(Math.abs(b - y) - w) < .1, cdark(col, .16)); }
}
// ---- only drawn at the closest zoom, in 5 cm blocks ----
/* the rifle a man carries, part by part. at(u, v) is a place u metres along it and v to its right. AKM: wooden furniture, gas tube and front sight.
   SVD: skeleton stock and a telescope. M16: carrying handle and round handguard. L1A1: long wooden-coloured handguard and flash hider */
function manRifle(V, o, at, z, L) {
  const part = (u0, u1, r, z0, z1, col, v = 0) => { const [a, b] = at(u0, v), [c, d] = at(u1, v), X = c - a, Y = d - b, l2 = X * X + Y * Y || 1; V.fill(Math.min(a, c) - r, Math.max(a, c) + r, Math.min(b, d) - r, Math.max(b, d) + r, z(z0), z(z1), (x, y) => { const t = clamp(((x - a) * X + (y - b) * Y) / l2, 0, 1); return Math.hypot(x - a - X * t, y - b - Y * t) <= r; }, col); };
  const G = MAN.gun, GL = rgba(70, 72, 74), GH = rgba(104, 106, 106), W = o.wood || VXC.black, WL = o.wood ? clight(W, .16) : GL, us = !!o.cover, gb = !o.wood && !us && !o.mag;
  if (o.fold) { for (const s of [-1, 1]) part(-.13, .36, .028, 1.6, 2.0, G, s * .055); part(-.15, -.1, .085, 1.55, 2.04, G); }   // the AKS-74's steel stock, folded out
  else part(-.15, .36, .1, 1.55, 2.02, o.scope ? W : us || gb ? rgba(46, 48, 46) : W);
  part(.36, .84, .085, 1.6, 2.08, G); part(.4, .8, .04, 2.05, 2.14, GL);   // stock, receiver, its bright top edge
  if (us) { part(.84, 1.3, .095, 1.62, 2.06, rgba(44, 46, 44)); part(.5, .78, .035, 2.1, 2.3, GL); for (const u of [.93, 1.05, 1.17]) part(u, u + .02, .1, 2.0, 2.1, GL); }
  else { part(.84, 1.24, .09, 1.62, 2.04, gb ? rgba(92, 70, 46) : W); part(.88, 1.2, .035, 2.0, 2.12, WL); if (!gb) part(.95, L - .36, .035, 2.04, 2.16, G); }
  part(1.2, L - .06, .045, 1.76, 2.04, G); part(1.24, L - .1, .02, 2.0, 2.1, GH); part(L - .22, L - .06, .065, 1.74, 2.06, G); part(L - .34, L - .3, .05, 1.8, 2.24, GL);   // barrel with a line of light, muzzle, front sight
  part(.62, .68, .05, 1.9, 2.1, GH, .1);   // the cocking handle
  if (o.scope) { part(.42, .92, .06, 2.1, 2.34, MAN.scope, -.05); part(.84, .94, .085, 2.1, 2.4, G, -.05); part(.4, .46, .08, 2.1, 2.4, G, -.05); }
  for (let q = 0; q <= 10; q++) { const [a, b] = at(-.05 + q * .115, .14 + Math.sin(q / 10 * Math.PI) * .12); V.box(a - .035, a + .035, b - .035, b + .035, z(1.4), z(1.75), rgba(108, 92, 60)); }   // the sling
}
/* the magazine under it: long and curved for the AK, straight and short for the rest */
function manMag(V, o, at, z) { for (let q = 0; q < (o.mag ? 6 : 3); q++) { const [a, b] = at(.8 + (o.mag ? q * q * .008 : 0), .1 + q * .05); V.box(a - .07, a + .07, b - .04, b + .04, z(1.45), z(1.98), o.mag && q > 0 ? rgba(116, 62, 36) : MAN.gun); } }
/* a hand: the back of it, four fingers closed over the rifle, a cuff behind */
function manHand(V, x, y, a, z, s) {
  const c = Math.cos(a), n = Math.sin(a), at = (u, v) => [x + c * u - n * v, y + n * u + c * v]; V.dome(x, y, .13, .15, .13, z(1.5), z(2.12), 2, MAN.hand);
  for (let f = 0; f < 4; f++) { const [p, q] = at(-.09 + f * .065, -.1 * s); V.box(p - .028, p + .028, q - .05, q + .05, z(1.6), z(2.14), f & 1 ? cdark(MAN.hand, .16) : clight(MAN.hand, .08)); }
}
/* what shows of his face under the brim, his ears, and the chin strap */
function manFace(V, o, x, y) {
  if (o.hat === 'pad' || lum(o.h) > .75) return; const S = MAN.hand, d = V.top3 || 0;
  V.box(x + .4, x + .62, y - .16, y + .16, 1.5 - d, 1.95 - d, S); V.box(x + .56, x + .7, y - .04, y + .04, 1.5 - d, 1.85 - d, clight(S, .14)); for (const s of [-1, 1]) { V.box(x + .5, x + .56, y + s * .1 - .03, y + s * .1 + .03, 1.9 - d, 2.0 - d, rgba(48, 36, 30)); V.box(x - .02, x + .06, y + s * .56 - .06, y + s * .56 + .06, 1.6 - d, 1.9 - d, S); }
}
/* what marks one helmet from another, painted on once it is in place at (x, y): the elastic band and pale tabs on an American cover, hessian and
   leaves in a British net, a worn crown and a star on Soviet steel, the dark visor of a flying helmet, seams and a star on a cap */
function manHat(V, o, x, y) {
  const h = o.h, R = (a, b) => Math.hypot(a - x, b - y), on = f => KIT.paint(V, x - .7, x + .7, y - .7, y + .7, f);
  if (vxClose()) manFace(V, o, x, y);
  if (o.hat === 'cap') return on((a, b, c) => { const r = R(a, b); return o.web && a > x + .2 && a < x + .32 && Math.abs(b - y) < .08 ? rgba(196, 54, 44) : r > .3 && r < .42 ? cdark(c, .2) : Math.abs(b - y) < .06 && r < .3 ? cdark(c, .12) : 0; });
  if (o.hat === 'beret') return on((a, b, c) => { const r = R(a, b); return r > .36 && r < .46 && a < x + .2 ? cdark(c, .28) : r < .2 && a < x ? clight(c, .14) : 0; });
  if (o.hat === 'pad') return on((a, b, c) => { const r = R(a, b); return Math.abs(Math.abs(b - y) - .42) < .08 && Math.abs(a - x) < .16 ? rgba(24, 24, 24) : a > x + .3 && r < .5 ? rgba(112, 128, 134) : 0; });   // earphones and goggles pushed up
  if (lum(h) > .75) return on((a, b, c) => { const r = R(a, b); return a > x + .16 && r < .46 ? rgba(44, 52, 62) : a > x + .06 && a <= x + .16 && r < .46 ? rgba(176, 178, 176) : Math.abs(b - y) < .07 && r < .42 ? rgba(190, 74, 54) : 0; });
  if (o.hat === 'hair') return on((a, b, c) => { const r = R(a, b), t = Math.atan2(b - y - .08, a - x - .16), s = vnoise(t * 6 + 20, r * 2.4, 89); return r > .56 ? 0 : Math.abs(b - y - .08) < .03 && a > x - .1 ? cdark(c, .3) : s > .6 ? clight(c, .14) : s < .38 ? cdark(c, .16) : 0; });   // hair falling from a parting
  if (o.cover && vxClose()) return on((a, b, c) => {   // woodland cloth stretched over the shell, pleated under an elastic band with two pale tabs at the back
    const r = R(a, b), t = Math.atan2(b - y, a - x), n = vnoise(a * 4.6 + 3, b * 4.6 + o.rim * 9, 90), m = vnoise(a * 5.4 + 30, b * 5.4, 91); if (r > .4 && r < .47) return a < x - .3 && Math.abs(Math.abs(b - y) - .13) < .045 ? rgba(186, 188, 150) : rgba(44, 48, 34);
    const k = m > .7 ? rgba(44, 44, 36) : n > .58 ? rgba(104, 82, 54) : n < .36 ? rgba(60, 78, 46) : r < .5 ? rgba(112, 122, 80) : c; return r > .5 ? cdark(k, .12) : r > .32 && Math.sin(t * 13) > .72 ? cdark(k, .18) : k; });
  if (o.cover) return on((a, b, c) => { const r = R(a, b); return a < x - .28 && r < .5 && Math.abs(Math.abs(b - y) - .15) < .06 ? rgba(214, 214, 180) : r > .32 && r < .43 ? cdark(c, .34) : r >= .5 ? cdark(c, .12) : 0; });
  if (o.rim === .56) return on((a, b, c) => { const r = R(a, b); return a > x + .2 && a < x + .36 && Math.abs(b - y) < .07 ? rgba(190, 52, 42) : r > .46 ? cdark(c, .22) : vnoise(a * 5 + 9, b * 5 + 9, 88) > .66 ? clight(c, .13) : 0; });
  return on((a, b, c) => { const n = hash2(Math.round(a * 10), Math.round(b * 10), 87); return R(a, b) > .56 ? 0 : n > .82 ? rgba(150, 130, 84) : n < .16 ? rgba(66, 88, 44) : Math.floor(a * 10) + Math.floor(b * 10) & 1 ? cdark(c, .14) : 0; });
}
/* a man standing at (cx, cy), facing along x: boots a stride apart, body, pack, arms brought together on his weapon, headgear */
function vxBody(V, cx, cy, o, st = 1, arms = true) {
  V.folk = true;
  const cam = typeof o.b === 'number' ? o.b : vxCamo(o.b, 1.1, o.seed || 5, o.w), dk = typeof o.b === 'number' ? cdark(o.b, .3) : cdark(o.b[0], .3);
  const limb = (x0, y0, x1, y1, r, z0, z1, col) => V.fill(Math.min(x0, x1) - r, Math.max(x0, x1) + r, Math.min(y0, y1) - r, Math.max(y0, y1) + r, z0, z1, (x, y) => { const dx = x1 - x0, dy = y1 - y0, t = clamp(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - x0 - dx * t, y - y0 - dy * t) <= r; }, col);
  for (const s of [-1, 1]) { const f = s * st * .45; limb(cx - .1, cy + s * .36, cx + f, cy + s * .4, .24, 0, .9, dk); V.box(cx + f - .1, cx + f + .3, cy + s * .4 - .2, cy + s * .4 + .2, 0, .7, MAN.boot); }
  V.dome(cx - .05, cy, .52, .55, .92, .4, 1.9, 2.3, cam);
  if (o.pack) { const [w, d, col] = o.pack; V.box(cx - .5 - d, cx - .4, cy - w, cy + w, .8, 1.9, col); V.box(cx - .4 - d, cx - .4, cy - w + .2, cy + w - .2, 1.9, 2.0, clight(col, .12)); V.box(cx - .5 - d, cx - .4, cy - .1, cy + .1, 1.9, 2.1, cdark(col, .35)); }
  if (o.web) for (const s of [-1, 1]) V.box(cx - .4, cx + .4, cy + s * .5 - .1, cy + s * .5 + .1, 1.5, 1.95, o.web);   // straps over the shoulders
  if (arms) { limb(cx, cy + .75, cx + .65, cy + .35, .2, 1.2, 1.9, cam); limb(cx, cy - .75, cx + 1.05, cy + .05, .2, 1.2, 1.9, cam); V.box(cx + .6, cx + .8, cy + .2, cy + .5, 1.4, 2.0, MAN.hand); V.box(cx + 1.0, cx + 1.2, cy - .1, cy + .2, 1.4, 2.0, MAN.hand); }
  if (!arms || o.pack) manKit(V, { ...o, len: 0 }, cx - .05, cy);
  if (o.collar) V.box(cx + .35, cx + .6, cy - .2, cy + .2, 1.6, 2.0, o.collar);
  const hx = cx + .08, h = o.h;   // headgear seen from above
  if (o.rim) V.cyl('z', hx, cy, 0, o.rim, 1.9, 2.2, cdark(h, .25));
  if (o.hat === 'cap') { V.cyl('z', hx, cy, 0, .42, 1.9, 2.5, h); V.box(hx + .3, hx + .6, cy - .3, cy + .3, 2.0, 2.3, cdark(h, .3)); }
  else if (o.hat === 'beret') { V.cyl('z', hx, cy, 0, .42, 1.8, 2.3, MAN.hand); V.dome(hx - .04, cy + .06, .44, .48, .5, 2.0, 2.7, 2, h); V.box(hx + .3, hx + .5, cy - .2, cy, 2.2, 2.6, o.badge || VXC.metal); }
  else V.dome(hx, cy, .48, .5, .46, 1.9, 2.95, 2.2, o.cover ? vxCamo(o.cover, 1.6, 9, o.w) : h);
  manHat(V, o, hx, cy);
}
/* who wears what. Soviets are khaki with a round steel helmet; Americans woodland green with a wide, flared one */
const MEN = {
  inf: { b: rgba(160, 146, 98), h: rgba(116, 122, 80), rim: .56, pack: [.42, .28, rgba(128, 116, 80)], web: rgba(92, 66, 44), wood: MAN.wood, mag: true, len: 1.8 },
  svd: { b: rgba(144, 138, 94), h: rgba(128, 124, 82), hat: 'cap', pack: [.36, .2, rgba(96, 92, 62)], web: rgba(92, 66, 44), wood: MAN.wood, scope: true, len: 2.6 },
  eng: { b: rgba(160, 146, 98), h: rgba(116, 122, 80), rim: .56, pack: [.55, .45, rgba(94, 92, 64)], web: rgba(92, 66, 44), wood: MAN.wood, fold: true, tool: true, len: 1.7 },
  vdv: { b: rgba(136, 132, 92), h: rgba(62, 104, 186), hat: 'beret', badge: rgba(208, 60, 48), collar: rgba(168, 188, 218), pack: [.6, .3, rgba(84, 82, 56)], wood: MAN.wood, fold: true, mag: true, len: 1.6 },
  spz: { b: [rgba(176, 166, 122), rgba(104, 112, 74), rgba(68, 62, 46)], w: [.4, .42, .18], h: rgba(66, 74, 50), hat: 'cap', pack: [.4, .25, rgba(62, 62, 44)], fold: true, mag: true, len: 1.6, seed: 11 },
  sol: { b: [rgba(92, 124, 76), rgba(122, 126, 80), rgba(106, 84, 58), rgba(54, 56, 46)], w: [.42, .3, .17, .11], h: rgba(74, 86, 56), cover: [rgba(96, 120, 76), rgba(110, 104, 70), rgba(68, 74, 50)], rim: .64, pack: [.5, .38, rgba(74, 80, 54)], len: 1.9 },
sas: { b: [rgba(138, 130, 88), rgba(104, 84, 56), rgba(70, 82, 50), rgba(50, 46, 38)], w: [.38, .3, .2, .12], h: rgba(206, 178, 122), hat: 'beret', badge: rgba(60, 92, 150), web: rgba(74, 70, 48), pack: [.7, .45, rgba(88, 82, 56)], len: 1.9, seed: 33 },
  gb: { b: [rgba(144, 134, 86), rgba(112, 88, 58), rgba(74, 86, 52), rgba(52, 48, 38)], w: [.38, .3, .2, .12], h: rgba(80, 74, 50), rim: .54, pack: [.55, .4, rgba(92, 84, 56)], len: 1.9, seed: 21 },
};
// ---- the crews who stay in a position with their weapon. The origin is the middle of the weapon's mount ----
function vxM60Tur(f = 0) {   // M60 on its tripod: the gunner behind, his assistant on the left, where the belt goes in
  const V = new Vox(-1.9, 2.7, -2.1, 1.3, 3.2), q = [0, .2, .1][f];   // f 1 and 2 while it fires: the gun runs back into his shoulder and the belt jumps along
  vxBody(V, -.7 - q * .6, .2, { ...MEN.sol, pack: null }, 1); vxBody(V, -.4, -1.3, { ...MEN.sol, pack: null, seed: 8 }, -1, false);
  for (const [x, y] of [[1.7, -.6], [1.7, .8], [-.1, .1]]) V.fill(Math.min(x, .8) - .1, Math.max(x, .8) + .1, -.8, 1, 0, 1.6, (px, py, z) => { const t = clamp((px - .8) / (x - .8), 0, 1); return Math.abs(py - (.1 + (y - .1) * t)) < .12 && Math.abs(z - (1.5 - t * 1.2)) < .2; }, VXC.metal);
  if (vxClose()) {   // part by part: butt, receiver with its feed cover, carrying handle, ribbed forearm, barrel over the gas cylinder, front sight, flash hider, the bipod folded back
    const G = MAN.gun, L = rgba(74, 76, 80), M = rgba(104, 106, 108), y = .15, X = v => v - q;
    V.fill(X(-.35), X(.35), y - .14, y + .14, 1.6, 2.1, (x, b, z) => Math.abs(b - y) < .06 + clamp((X(.35) - x) * .13, 0, .08), rgba(40, 41, 40)); V.box(X(.3), X(1.2), y - .11, y + .11, 1.6, 2.1, G); V.box(X(.62), X(1.12), y - .14, y + .1, 2.05, 2.2, L); V.box(X(.66), X(1.08), y - .04, y, 2.2, 2.25, M); V.box(X(.9), X(.96), y + .1, y + .24, 1.9, 2.1, M);
    V.box(X(1.2), X(1.75), y - .11, y + .11, 1.6, 2.05, (x) => Math.floor(x * 10 + 40) & 1 ? G : rgba(58, 60, 60)); V.cyl('x', 0, y, 2.06, .05, X(1.2), X(2.5), L); V.cyl('x', 0, y + .02, 1.8, .045, X(1.75), X(2.2), G); V.cyl('x', 0, y, 2.06, .075, X(2.42), X(2.62), G); V.box(X(2.3), X(2.35), y - .025, y + .025, 2.1, 2.32, M);
    V.box(X(1.3), X(1.36), y - .02, y + .28, 2.1, 2.2, L); V.box(X(1.3), X(1.6), y + .24, y + .29, 2.1, 2.2, L); for (const s of [-1, 1]) V.fill(X(1.6), X(2.3), y - .3, y + .3, 1.5, 1.85, (x, b) => Math.abs(b - y - s * (.1 + (X(2.3) - x) * .16)) < .03, G);
    for (let k = 0; k < 8; k++) { const b = -.08 - k * .09, x = X(.72) + Math.sin(k * .7 + f) * .04; V.box(x - .17, x + .1, b - .03, b + .03, 1.7, 2.0, rgba(204, 164, 74)); V.box(x + .1, x + .2, b - .02, b + .02, 1.7, 1.96, rgba(156, 92, 52)); } V.box(.4, 1.0, -1.2, -.8, .8, 1.7, (x, b) => x < .46 || x > .94 || b < -1.14 ? cdark(VXC.olive, .25) : Math.abs(b + 1) < .05 && x > .55 && x < .85 ? KITC.sten : VXC.olive);
    return V;
  }
  V.box(-.1 - q, .5 - q, 0, .3, 1.6, 2.1, MAN.gun); V.box(.4 - q, 1.3 - q, -.1, .4, 1.6, 2.2, MAN.gun); V.box(1.2 - q, 2.6 - q, 0, .3, 1.7, 2.1, MAN.gun); V.box(1.2 - q, 2.0 - q, 0, .3, 2.0, 2.2, VXC.metal);
  V.box(.5, .8, -.8, -.1, 1.6, 2.0, (x, y) => (Math.floor(y * 10 + 20.01 + f) & 1) ? rgba(196, 156, 70) : rgba(120, 92, 44)); V.box(.4, 1.0, -1.2, -.8, .8, 1.7, VXC.olive);   // the belt and its box
  return V;
}
/* what is stencilled on a missile's tube: a brown and a yellow band, a line of lettering, the strap round it */
function tubeMarks(V, x0, x1, y, r) {
  const L = x1 - x0, at = x => (x - x0) / L; return KIT.paint(V, x0, x1, y - r, y + r, (x, b, c) => { if (lum(c) < .2) return 0; const u = at(x), i = Math.round(x * 20), j = Math.round((b - y) * 20); if (u > .84 && u < .87) return rgba(196, 166, 62); if (u > .89 && u < .91) return rgba(116, 72, 46); if (Math.abs(u - .36) < .012 || Math.abs(u - .62) < .012) return cdark(c, .4); if (u > .42 && u < .58 && (j === -1 || j === 1) && hash2(i, j, 442) > .4) return rgba(38, 40, 28); return 0; });
}
/* f: 0 ready, 1 the shot, 2 the empty tube thrown down beside him, 3 a new one going on to the bipod */
function vxDragonTur(f = 0) {   // M47 Dragon: the front of the tube on its bipod, the gunner sitting behind the tracker on its left
  const V = new Vox(-2.6, 2.5, -1.5, 1.9, 3.2), G = rgba(112, 120, 78), E = rgba(92, 98, 64), tube = (dx, y, z) => { V.cyl('x', 0, y, z, .28, -1.7 + dx, 2.0 + dx, G); V.cyl('x', 0, y, z, .36, -1.9 + dx, -1.4 + dx, E); V.cyl('x', 0, y, z, .34, 1.9 + dx, 2.3 + dx, MAN.gun); };
  vxBody(V, [-.7, -.9, -.8, -.75][f], [-.35, -.35, -.35, -.1][f], { ...MEN.sol, pack: null, rim: .56 }, 1);
  if (f === 2) tube(-.3, 1.5, .4); else tube([0, -.2, 0, -.6][f], .4, f === 3 ? 2.1 : 2.3);
  if (vxClose() && f !== 2) tubeMarks(V, -1.2, 1.7, .4, .3);
  const tx = f === 2 ? -.3 : 0; V.box(-.1 + tx, .5 + tx, -.2, .2, 1.8, 2.5, MAN.gun); V.box(.4 + tx, .6 + tx, -.1, .1, 2.0, 2.5, rgba(70, 104, 120));   // SU-36/P day tracker
  for (const s of [-1, 1]) V.fill(1.3, 1.8, s < 0 ? -.6 : .4, s < 0 ? .4 : 1.4, 0, 2.0, (x, y, z) => Math.abs(Math.abs(y - .4) - (2.0 - z) * .45) < .14, VXC.metal);
  return V;
}
/* f: 0 on target, 1 the shot, 2 the spent tube coming down off his shoulder, 3 a fresh one going up */
function vxStingerTur(f = 0, who = MEN.sol) {   // FIM-92: one man on his feet, the long tube on his right shoulder
  const V = new Vox(-1.5, 2.6, -1.2, 1.3, 3.4);
  vxBody(V, f === 1 ? -.3 : -.1, 0, { ...who, pack: null }, f === 1 ? -1 : 1);
  if (f > 1) { const a = f === 2 ? -.95 : -.5, ca = Math.cos(a), sa = Math.sin(a), z = f === 2 ? 1.6 : 2.1; V.fill(-1.5, 2.6, -1.2, 1.3, z - .25, z + .25, (x, y, k) => { const X = x - .7, Y = y - .1, l = X * ca + Y * sa, d = -X * sa + Y * ca; return Math.abs(l) < 1.55 && d * d + (k - z) ** 2 < .05; }, (x, y) => Math.abs((x - .7) * ca + (y - .1) * sa) > 1.3 ? MAN.gun : f === 2 ? rgba(78, 84, 60) : rgba(104, 116, 72)); return V; }
  V.cyl('x', 0, .5, 2.75, .2, -1.3, 2.3, rgba(104, 116, 72)); V.cyl('x', 0, .5, 2.75, .26, 2.0, 2.4, MAN.gun); V.cyl('x', 0, .5, 2.75, .26, -1.4, -1.1, MAN.gun); V.box(.4, 1.2, .1, .4, 2.3, 2.9, MAN.gun); V.box(1.0, 1.2, .3, .7, 2.9, 3.2, VXC.metal);   // grip and gripstock, the folded aerial
  return vxClose() ? tubeMarks(V, -1, 1.9, .5, .22) : V;
}
