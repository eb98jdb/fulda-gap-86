// ============================================================================
// THE SUPPORT UNITS, HOW THEY LOOK (28 Dec 2026). Block models at their real sizes (tools in 02v_voxel.js), laid out round the site
// in metres from its middle, facing the way the site faces. Drawing only: nothing here changes a battle, and nothing here
// may call Math.random or fxRand.
// ============================================================================
const SUP_VEH = { ammo: 'm992', rap: 'rapamb', ffr: 'q37', awr: 'gama', cp: 'm577', farp: 'm978' };
const SV_TAN = rgba(150, 140, 104), SV_BOX = rgba(142, 116, 72), SV_BOXD = rgba(104, 82, 50), SV_YEL = rgba(206, 168, 58), SV_SHELL = rgba(108, 116, 74), SV_LT = rgba(132, 140, 98), SV_CAN = rgba(98, 100, 68), SV_RED = rgba(168, 52, 38), SV_ORG = rgba(232, 112, 42);
/* trodden earth with a ragged edge, w by d metres, ruts running through it */
function vxSupPad(w, d, seed) {
  const W = w / 2, D = d / 2, V = new Vox(-W - 1, W + 1, -D - 1, D + 1, .2), E = WINTER ? [rgba(150, 138, 118), rgba(176, 168, 154), rgba(128, 114, 94)] : [rgba(124, 104, 72), rgba(138, 118, 82), rgba(106, 88, 60)];
  V.fill(-W - 1, W + 1, -D - 1, D + 1, 0, .1, (x, y) => { const q = Math.max(Math.abs(x) / W, Math.abs(y) / D) ** 3 + (Math.hypot(x / W, y / D) ** 2) * .35, n = vnoise(x * .9 + 50, y * .9 + 50, seed) * .5 + vnoise(x * 3 + 9, y * 3, seed + 1) * .3; return q + n < 1.28 && !(q + n > 1.05 && hash2(Math.floor(x * 10), Math.floor(y * 10), seed) < .45); },
    (x, y) => { const n = vnoise(x * 1.6 + 7, y * 1.6, seed + 2); return Math.abs(Math.abs(y) - 1.1) < .22 && vnoise(x * .7, y, seed + 3) > .35 ? E[2] : n > .62 ? E[1] : n < .3 ? E[2] : E[0]; });
  return V;
}
/* a wall of sandbags, two courses high: fat bags end to end, each rounded on top so the seams catch the light */
function svBags(V, x0, y0, x1, y1, seed = 1) {
  const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L, C = [rgba(186, 164, 120), rgba(158, 136, 96), rgba(202, 182, 138), rgba(172, 150, 108)], W = .84;
  for (let h = 0; h < 2; h++) for (let s = h * W / 2; s < L - W * .4; s += W) for (const lane of h ? [0] : [-.24, .24]) { const cx = x0 + ux * (s + W / 2) - uy * lane, cy = y0 + uy * (s + W / 2) + ux * lane, k = C[Math.floor(hash2(Math.floor(s * 5) + 40 + (lane > 0 ? 7 : 0), h + seed, 9) * 4)], z = h * .32; V.fill(cx - .6, cx + .6, cy - .6, cy + .6, z, z + .5, (x, y, q) => { const u = ((x - cx) * ux + (y - cy) * uy) / (W * .5), v = ((y - cy) * ux - (x - cx) * uy) / .3, e = u ** 4 + v ** 4; return e < 1 && q - z < .22 + .26 * Math.sqrt(1 - e); }, k); }
}
/* wheels: a tyre with a painted hub, at x along the side, w metres out, r radius */
function svWheel(V, x, w, r, tw = .32) { for (const s of [-1, 1]) { V.cyl('y', x, 0, r, r, s < 0 ? -w : w - tw, s < 0 ? -w + tw : w, VXC.rub); V.cyl('y', x, 0, r, r * .5, s < 0 ? -w - .05 : w - .05, s < 0 ? -w + .05 : w + .05, SV_LT); } }
/* a camouflage net on poles over x0..x1, y0..y1: garnish with holes, sagging between the poles */
function svNet(V, x0, x1, y0, y1, h, seed) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, C = WINTER ? [rgba(206, 208, 200), rgba(168, 172, 160), rgba(120, 118, 100)] : [rgba(120, 134, 78), rgba(94, 110, 62), rgba(148, 126, 84)];
  const top = (x, y) => { const u = Math.abs(x - cx) / (x1 - cx), v = Math.abs(y - cy) / (y1 - cy), e = Math.max(u, v); return h * (1 - e ** 4 * .7) - .28 * Math.sin((x - x0) * 1.5) ** 2 * Math.sin((y - y0) * 1.5) ** 2; };
  V.fill(x0, x1, y0, y1, 0, h + .1, (x, y, z) => { const t = top(x, y); if (Math.abs(z - t) > .1) return false; const u = Math.abs(x - cx) / (x1 - cx), v = Math.abs(y - cy) / (y1 - cy); if (u ** 6 + v ** 6 > .9 - vnoise(x * 2 + 4, y * 2, seed) * .35) return false; return hash2(Math.floor(x * 10), Math.floor(y * 10), seed) < .62 + vnoise(x * 1.7 + 30, y * 1.7, seed + 4) * .5; },
    (x, y) => C[Math.floor(vnoise(x * 1.4 + 12, y * 1.4, seed + 7) * 2.99)]);
  for (const [x, y] of [[x0 + .5, y0 + .5], [x1 - .5, y0 + .5], [x0 + .5, y1 - .5], [x1 - .5, y1 - .5], [cx, cy]]) V.cyl('z', x, y, 0, .08, 0, top(x, y), VXC.wood);
}
/* a wooden box with its battens */
function svCrate(V, x, y, z, l, w, h, seed = 0) { V.box(x - l / 2, x + l / 2, y - w / 2, y + w / 2, z, z + h, (a, b) => Math.abs(Math.abs(a - x) - l / 2 + .15) < .06 || (Math.floor(b * 10) + seed) % 4 === 0 ? SV_BOXD : SV_BOX); }
// ------------------------------ Ammunition Point ------------------------------
/* M992: the M109's hull, 6.8 x 3.15 m, with a tall armoured box on it and a conveyor out of the back */
function vxM992(ph = 0) {
  const V = new Vox(-4.6, 3.5, -1.7, 1.7, 3.5).slim(1, .93), g = hvUS(61); hvTracks(V, -3.1, 3.1, 1.58, .4, .85, ph); V.box(-3.0, 2.2, -1.2, 1.2, .5, 1.4, g); V.box(-3.0, 1.6, -1.55, 1.55, .95, 1.5, g); V.slope(1.6, 3.25, -1.5, 1.5, .5, 1.6, 1.5, 3.25, .9, g);
  hvHatch(V, 1.4, -.93, 1.48, .33, VXC.natoK, SV_LT); V.box(1.0, 2.2, -.5, .6, 1.2, 1.54, hvGrille); V.box(1.1, 2.3, 1.0, 1.5, 1.2, 1.52, hvGrille); for (const s of [-1, 1]) V.box(2.95, 3.12, s < 0 ? -1.3 : 1.05, s < 0 ? -1.05 : 1.3, .95, 1.3, VXC.lamp);
  V.box(-3.0, .45, -1.5, 1.5, 1.4, 3.05, g); V.slope(.45, .8, -1.45, 1.45, 1.4, .45, 3.0, .8, 1.9, g);   // the box and its sloping front
  for (const x of [-.95, .4]) V.box(x, x + .15, -.8, 1.2, 3.0, 3.16, VXC.natoK); for (const y of [-.8, -.25, .6, 1.1]) V.box(-.95, .5, y, y + .15, 3.0, 3.16, VXC.natoK);   /* the big roof panel over the racks, in three leaves */ for (const s of [-1, 1]) V.box(-2.9, .4, s < 0 ? -1.5 : 1.36, s < 0 ? -1.36 : 1.5, 3.0, 3.12, VXC.natoK);
  hvHatch(V, -1.7, .05, 3.08, .4, VXC.natoK, SV_LT); V.cyl('x', 0, .05, 3.38, .07, -1.6, -.2, VXC.black); V.box(-1.45, -1.2, -.05, .15, 3.1, 3.45, VXC.natoK);   /* the commander's hatch and his .50 calibre, on the middle line */ V.box(-2.3, -1.4, -.75, -.65, 3.0, 3.12, SV_LT); V.box(-2.75, -2.65, -.6, .6, 3.0, 3.1, SV_CAN);
  V.box(-4.4, -3.0, -.4, .4, 1.15, 1.3, (x) => Math.floor(x * 5 + 40) & 1 ? VXC.rub : VXC.metal); for (const s of [-1, 1]) { V.box(-4.45, -3.0, s < 0 ? -.52 : .4, s < 0 ? -.4 : .52, 1.1, 1.4, SV_LT); V.cyl('z', -4.3, s * .46, 0, .06, 0, 1.2, VXC.metal); }
  V.box(-3.2, -3.0, -1.3, -.55, 1.4, 2.9, VXC.natoK); V.box(-3.75, -3.05, -1.55, -1.45, 1.4, 2.9, g); V.box(-3.75, -3.05, 1.45, 1.55, 1.4, 2.9, g);   // the doors standing open
  for (const s of [-1, 1]) { V.box(-2.9, s < 0 ? -1.4 : -.7, s < 0 ? -1.7 : 1.52, s < 0 ? -1.52 : 1.7, 1.7, 2.3, VXC.olive); } V.cyl('y', -2.95, 0, 2.95, .16, -1.2, 1.2, SV_CAN); V.box(-4.2, -3.9, -.14, .14, 1.3, 1.55, SV_SHELL); V.box(-3.6, -3.3, -.14, .14, 1.3, 1.55, SV_SHELL); return V;
}
/* shells standing on pallets, the lifting rings in their noses still in: yellow marks for high explosive. n: how many pallets are left of six */
function vxShells(n = 6) {
  const V = new Vox(-2.3, 2.3, -1.4, 1.4, 1.3); for (let p = 0; p < 6; p++) { const x = -1.5 + (p % 3) * 1.5, y = p < 3 ? -.65 : .65; V.box(x - .6, x + .6, y - .5, y + .5, 0, .15, SV_BOXD); if (p >= n) continue;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const a = x - .42 + i * .28, b = y - .3 + j * .3; V.cyl('z', a, b, 0, .15, .15, .75, SV_SHELL); V.cyl('z', a, b, 0, .15, .55, .65, SV_YEL); V.cyl('z', a, b, 0, .09, .75, .95, rgba(150, 156, 116)); V.box(a - .05, a + .05, b - .05, b + .05, .9, 1.05, VXC.steel); }
    V.box(x - .6, x + .6, y - .04, y + .04, .7, .8, VXC.metal); } return V;
}
/* powder canisters lying in a rack, and boxes of small arms ammunition */
function vxPowder() {
  const V = new Vox(-1.9, 1.9, -1.3, 1.3, 1.5); for (let r = 0; r < 3; r++) for (let i = 0; i < 6 - r; i++) { const y = -.95 + i * .36 + r * .18, z = .25 + r * .32; V.cyl('x', 0, y, z, .17, -1.7, -.35, r & 1 ? rgba(120, 126, 92) : rgba(96, 104, 72)); V.cyl('x', 0, y, z, .18, -1.75, -1.6, VXC.natoK); V.cyl('x', 0, y, z, .18, -.45, -.3, SV_YEL); }
  svCrate(V, .55, -.6, 0, 1.2, .7, .4); svCrate(V, .55, .2, 0, 1.2, .7, .4, 1); svCrate(V, .6, -.2, .4, 1.2, .7, .4, 2); svCrate(V, 1.45, .75, 0, .8, .9, .4, 3); V.box(1.15, 1.75, -1.1, -.4, 0, .5, VXC.olive); return V;
}
function vxAmmoNet() { const V = new Vox(-2.8, 2.8, -2.6, 2.6, 2.5); svNet(V, -2.6, 2.6, -2.4, 2.4, 2.1, 21); return V; }
/* M548: the tracked load carrier that runs the rounds out, 5.75 x 2.69 m. load: 0 empty, 1 full */
function vxM548(load = 1, ph = 0) {
  const V = new Vox(-3.1, 3.0, -1.4, 1.4, 2.7), g = hvUS(66); hvTracks(V, -2.7, 2.6, 1.3, .4, .8, ph); V.box(-2.8, 2.6, -1.0, 1.0, .5, 1.05, g); V.box(-2.9, .9, -1.3, 1.3, 1.0, 1.15, VXC.natoK); for (const s of [-1, 1]) V.box(-2.9, .9, s < 0 ? -1.34 : 1.2, s < 0 ? -1.2 : 1.34, 1.1, 1.7, g); V.box(-2.95, -2.8, -1.3, 1.3, 1.1, 1.7, g);
  V.box(.95, 2.3, -1.25, 1.25, 1.0, 1.7, g); V.slope(2.3, 2.85, -1.2, 1.2, .6, 2.3, 1.6, 2.85, 1.0, g); V.box(1.0, 2.1, -1.2, 1.2, 1.7, 2.35, SV_CAN); for (const x of [1.1, 1.55, 2.0]) V.box(x, x + .14, -1.2, 1.2, 2.3, 2.42, rgba(78, 80, 54)); V.box(2.1, 2.2, -1.1, 1.1, 1.7, 2.3, VXC.glass); V.box(2.1, 2.24, -.06, .06, 1.7, 2.35, VXC.natoK); hvHatch(V, 1.35, .7, 2.38, .32, VXC.natoK, VXC.olive, false);
  if (load) { for (let i = 0; i < 3; i++) for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) { const x = -2.5 + i * 1.15 + b * .3, y = -.85 + a * .56; V.cyl('z', x, y, 0, .15, 1.15, 1.85, SV_SHELL); V.cyl('z', x, y, 0, .1, 1.8, 2.0, SV_YEL); } } return V;
}
// ------------------------------ Firefinder ------------------------------
/* AN/TPQ-37: the antenna trailer on its jacks */
function vxQ37Base() {
  const V = new Vox(-3.4, 3.6, -1.9, 1.9, 1.7), g = hvUS(71); V.box(-2.8, 1.8, -1.05, 1.05, .6, 1.05, g); V.box(1.8, 3.5, -.1, .1, .55, .75, VXC.metal); for (const s of [-1, 1]) V.fill(1.6, 3.2, -1, 1, .55, .75, (x, y) => Math.abs(y - s * (3.2 - x) * .55) < .1, VXC.metal); svWheel(V, -1.5, 1.25, .5); svWheel(V, -.35, 1.25, .5);
  for (const [x, y] of [[-2.6, -1.6], [-2.6, 1.6], [1.5, -1.6], [1.5, 1.6]]) { V.box(x - .1, x + .1, Math.min(0, y), Math.max(0, y), .65, .85, SV_LT); V.cyl('z', x, y, 0, .1, .2, 1.3, VXC.steel); V.cyl('z', x, y, 0, .28, 0, .12, VXC.metal); }
  V.cyl('z', -.6, 0, 0, .85, 1.0, 1.3, VXC.natoK); V.cyl('z', -.6, 0, 0, .6, 1.2, 1.5, VXC.olive); V.box(.7, 1.7, -.8, .8, 1.0, 1.6, g); V.box(.85, 1.55, -.6, .6, 1.55, 1.68, hvGrille); return V;
}
const Q37_TOX = -.6;
/* its antenna: a flat face 3.7 m across, leaning back, with the electronics box behind it. blink: the warning lamp */
function vxQ37Ant() {
  const V = new Vox(-3.2, 1.9, -2.1, 2.1, 4.2), g = hvUS(72), F = rgba(214, 210, 178), F2 = rgba(178, 178, 146), at = z => 1.5 - (z - 1.5) * 1.35; V.box(-.6, .4, -.5, .5, 1.4, 1.9, VXC.olive);
  V.fill(-2.6, 1.8, -1.95, 1.95, 1.5, 4.0, (x, y, z) => { const f = at(z); return x < f && x > f - .7; }, (x, y, z) => { const f = at(z); if (x < f - .3) return g(x, y); if (Math.abs(y) > 1.76 || z < 1.66 || z > 3.84) return VXC.natoG; if (Math.abs(y) < .06 || Math.abs(z - 2.75) < .06) return rgba(120, 124, 92); return (Math.floor((y + 9) * 3.4) + Math.floor(z * 4.2)) & 1 ? F : F2; });
  V.box(-2.7, -1.0, -1.3, 1.3, 1.6, 2.5, g); V.box(-2.6, -1.8, -1.0, -.2, 2.45, 2.6, hvGrille); V.box(-2.5, -1.8, .3, 1.0, 2.45, 2.6, SV_LT); for (const s of [-1, 1]) V.fill(-1.8, 1.4, s < 0 ? -2.08 : 1.94, s < 0 ? -1.94 : 2.08, 1.5, 3.6, (x, y, z) => Math.abs(x - at(z) + .45) < .14, VXC.metal); return V;
}
/* M923 five-ton lorry, 7.9 x 2.46 m. kind: 'box' the operations shelter, 'load' an open bed */
function vxM923(kind = 'box', ph = 0) {
  const V = new Vox(-4.4, 3.9, -1.4, 1.4, 3.6), g = hvUS(kind === 'box' ? 73 : 77); V.box(-4.0, 3.5, -.45, .45, .7, 1.0, VXC.natoK); for (const x of [-3.0, -1.7, 2.4]) svWheel(V, x, 1.22, .55, .4);
  V.box(1.75, 3.5, -.75, .75, 1.0, 1.75, g); V.box(3.4, 3.7, -1.2, 1.2, .7, 1.0, VXC.metal); for (const s of [-1, 1]) { V.box(1.8, 3.2, s < 0 ? -1.2 : .75, s < 0 ? -.75 : 1.2, 1.15, 1.35, g); V.box(3.15, 3.35, s < 0 ? -1.15 : .85, s < 0 ? -.85 : 1.15, 1.15, 1.5, VXC.lamp); } V.box(2.3, 3.2, -.5, .5, 1.72, 1.85, hvGrille);
  V.box(.3, 1.6, -1.15, 1.15, 1.0, 1.9, g); V.box(.35, 1.4, -1.1, 1.1, 1.9, 2.55, SV_CAN); V.box(1.35, 1.5, -1.0, 1.0, 1.9, 2.5, VXC.glass); V.box(1.35, 1.54, -.05, .05, 1.9, 2.55, VXC.natoK); for (const x of [.4, .85, 1.25]) V.box(x, x + .14, -1.1, 1.1, 2.5, 2.62, rgba(78, 80, 54)); V.cyl('z', .15, 1.05, 0, .12, 1.0, 2.9, VXC.black);
  if (kind === 'box') { V.box(-4.1, .05, -1.2, 1.2, 1.1, 3.2, g); for (const s of [-1, 1]) V.box(-4.1, .05, s < 0 ? -1.22 : 1.08, s < 0 ? -1.08 : 1.22, 3.15, 3.3, VXC.natoK); V.box(-1.1, -.2, -.6, .6, 3.15, 3.45, VXC.olive); V.box(-1.0, -.3, -.45, .45, 3.4, 3.52, hvGrille); V.box(-3.6, -2.6, -.5, .5, 3.15, 3.3, SV_LT); V.box(-4.3, -4.05, -.5, .4, .8, 1.0, VXC.metal); }
  else { V.box(-4.1, .05, -1.2, 1.2, 1.1, 1.25, SV_BOXD); for (const s of [-1, 1]) V.box(-4.1, .05, s < 0 ? -1.24 : 1.1, s < 0 ? -1.1 : 1.24, 1.2, 1.75, g); V.box(-4.15, -4.0, -1.2, 1.2, 1.2, 1.75, g); for (const [x, y, q] of [[-3.3, -.5, 0], [-3.3, .5, 1], [-2.0, -.5, 2], [-2.0, .5, 3], [-.75, 0, 1]]) svCrate(V, x, y, 1.25, 1.15, .9, .75, q); }
  return V;
}
/* a generator on a two-wheeled trailer, its cable coiled beside it */
function vxGen() { const V = new Vox(-1.7, 2.1, -1.1, 1.1, 1.7), g = hvUS(74); V.box(-1.3, 1.1, -.75, .75, .6, 1.45, g); V.box(-1.1, .1, -.6, .6, 1.4, 1.55, hvGrille); V.box(.3, .9, -.55, .55, 1.4, 1.52, SV_LT); V.cyl('z', .1, .6, 0, .08, 1.4, 1.65, VXC.black); svWheel(V, 0, .98, .4, .28); V.box(1.1, 2.0, -.08, .08, .5, .62, VXC.metal); return V; }
// ------------------------------ Air-warning radar ------------------------------
/* AN/MPQ-49: a Gama Goat, 5.8 x 2.13 m in two halves that bend in the middle, with the radar's mast on the back one */
function vxGoat() {
  const V = new Vox(-3.2, 3.2, -1.25, 1.25, 2.6).slim(.94, .85), g = hvUS(81); svWheel(V, 2.0, 1.08, .5, .38); svWheel(V, .45, 1.08, .5, .38); svWheel(V, -1.9, 1.08, .5, .38);
  V.box(-.2, 1.2, -1.0, 1.0, .6, 1.2, g); for (const s of [-1, 1]) V.box(-.62, 2.68, s < 0 ? -1.24 : .8, s < 0 ? -.8 : 1.24, 1.0, 1.16, g);   /* the broad flat tops of the sides, running back to the joint */ V.slope(1.2, 2.72, -.83, .83, .55, 1.2, 1.4, 2.7, 1.15, g); V.box(2.7, 2.92, -.95, .95, .6, 1.0, VXC.natoK); V.box(-.15, 1.12, -.8, .8, 1.2, 1.95, SV_CAN); for (const x of [-.12, .42, .95]) V.box(x, x + .14, -.8, .8, 1.9, 2.02, rgba(78, 80, 54)); V.box(1.12, 1.25, -.78, .78, 1.3, 1.85, VXC.glass); V.box(1.12, 1.29, -.05, .05, 1.3, 1.95, VXC.natoK); for (const s of [-1, 1]) V.box(.55, .95, s * 1.02 - .16, s * 1.02 + .16, 1.14, 1.26, VXC.natoK);
  V.box(1.75, 2.45, -.5, .5, 1.15, 1.34, hvGrille); for (const s of [-1, 1]) V.box(2.45, 2.66, s * 1.02 - .13, s * 1.02 + .13, .9, 1.24, VXC.lamp); V.cyl('x', 0, 0, .8, .22, -.75, -.2, VXC.black);
  V.box(-3.1, -.78, -1.2, 1.2, .9, 1.5, g); V.box(-3.1, -.78, -1.0, 1.0, .6, .9, g); V.box(-3.0, -2.3, -.85, .85, 1.45, 2.1, VXC.olive); V.box(-2.9, -2.4, -.6, .6, 2.05, 2.16, hvGrille); V.box(-1.4, -.85, -.9, -.2, 1.45, 1.95, g); V.box(-1.4, -.85, .2, .9, 1.45, 1.85, SV_LT); V.cyl('z', -1.8, 0, 0, .3, 1.4, 2.4, VXC.steel); V.cyl('z', -1.8, 0, 0, .4, 1.4, 1.6, VXC.natoK);
  for (const [x, y] of [[-3.05, -1.15], [-3.05, 1.15], [-.85, -1.15], [-.85, 1.15]]) { V.cyl('z', x, y, 0, .07, 0, 1.1, VXC.steel); V.cyl('z', x, y, 0, .2, 0, .1, VXC.metal); } return V;
}
const GOAT_TOX = -1.7;
/* the aerial: a curved mesh reflector nearly 4 m wide with its feed horn on a boom, and the friend-or-foe bar on top */
function vxFaarAnt() {
  const V = new Vox(-1.0, 1.6, -2.0, 2.0, 4.5), M1 = rgba(222, 220, 190), M2 = rgba(158, 162, 128), E = rgba(92, 100, 66); V.cyl('z', 0, 0, 0, .16, 2.2, 3.0, VXC.steel); V.box(-.35, .3, -.35, .35, 2.8, 3.15, VXC.natoG);
  V.fill(-.9, .8, -1.9, 1.9, 2.95, 4.25, (x, y, z) => { const f = -.55 + y * y * .24 + (z - 3.55) ** 2 * .35; return x > f && x < f + .26; }, (x, y, z) => Math.abs(y) > 1.74 || z < 3.08 || z > 4.12 ? E : (Math.floor(y * 10 + 60) % 3 === 0) ? M2 : M1);
  for (const y of [-1, 0, 1]) V.box(-.75, -.4 + y * y * .28, y - .05, y + .05, 3.45, 3.6, E); V.box(-.2, 1.1, -.06, .06, 3.3, 3.42, VXC.metal); V.box(.95, 1.25, -.18, .18, 3.25, 3.65, VXC.natoK); V.box(-.35, -.15, -1.0, 1.0, 4.15, 4.35, rgba(176, 178, 150)); return V;
}
/* the two operators' post: a table under a tarpaulin with the plotting board */
function vxPlot() { const V = new Vox(-1.6, 1.6, -1.4, 1.4, 2.2); for (const [x, y] of [[-1.4, -1.2], [1.4, -1.2], [-1.4, 1.2], [1.4, 1.2]]) V.cyl('z', x, y, 0, .1, 0, 1.9, VXC.wood); V.fill(-1.5, 1.5, -1.3, 1.3, 1.7, 2.1, (x, y, z) => x < .1 && Math.abs(z - 2.0 + Math.abs(y) * .12) < .1, (x, y) => Math.abs(y) < .06 ? rgba(80, 82, 54) : SV_CAN); V.box(.2, 1.2, -.8, .8, .7, .8, SV_BOX); V.cyl('z', .7, 0, 0, .5, .8, .9, rgba(56, 92, 74)); V.box(.65, .75, -.45, .45, .85, .95, rgba(150, 210, 150)); V.box(.25, 1.15, -.06, .06, .8, 1.0, rgba(150, 210, 150)); return V; }
// ------------------------------ Command post ------------------------------
/* M577: the M113 with a taller back. The generator rides on the roof at the front */
function vxM577() {
  const H = vxM113Hull(0), B = new Vox(-2.7, 2.6, -1.4, 1.4, 3.0), g = hvUS(91); B.box(-2.45, .55, -1.35, 1.35, 1.75, 2.6, g); B.slope(.55, .9, -1.2, 1.2, 1.75, .55, 2.55, .9, 1.9, g); for (const s of [-1, 1]) B.box(-2.45, .55, s < 0 ? -1.38 : 1.26, s < 0 ? -1.26 : 1.38, 2.55, 2.68, VXC.natoK);
  B.box(.75, 1.55, -.05, .95, 1.85, 2.45, VXC.olive); B.box(.85, 1.45, .1, .8, 2.4, 2.55, hvGrille); hvHatch(B, .05, 0, 2.6, .38, VXC.natoK, SV_LT); B.cyl('y', -.95, 0, 2.7, .13, -.5, .5, SV_CAN); for (const x of [-1.6, -1.45, -1.3]) B.box(x, x + .1, -.65, .5, 2.55, 2.72, VXC.metal);   /* the hatch on the middle line, a rolled canvas and the tent poles behind it */  B.cyl('y', -2.3, 0, 2.7, .15, -1.1, 1.1, SV_CAN); for (const s of [-1, 1]) B.cyl('z', -2.25, s * 1.2, 0, .09, 2.6, 2.95, VXC.black); return vxJoin(H, B, 0);
}
/* the tent the three of them back on to: ridge, guy ropes, light at the doors */
function vxCpTent() {
  const V = new Vox(-3.1, 3.1, -2.7, 2.7, 2.9), C = [SV_CAN, rgba(88, 90, 60), rgba(110, 112, 78)]; const top = (x, y) => 2.7 - Math.max(0, Math.abs(y) - .15) * .52;
  V.fill(-2.6, 2.6, -2.1, 2.1, 0, 2.8, (x, y, z) => z < top(x, y) && z > top(x, y) - .16 || (z < top(x, y) && (Math.abs(Math.abs(y) - 2.05) < .08 || Math.abs(Math.abs(x) - 2.55) < .08)), (x, y) => Math.abs(y) < .08 ? rgba(70, 72, 46) : Math.abs(((x + 2.6) % 1.3) - .06) < .07 ? C[1] : vnoise(x * 1.5 + 5, y * 1.5, 95) > .6 ? C[2] : C[0]);
  for (const x of [-2.4, 0, 2.4]) for (const s of [-1, 1]) V.fill(x - .06, x + .06, s < 0 ? -2.65 : 2.05, s < 0 ? -2.05 : 2.65, 0, 1.7, (a, y, z) => Math.abs(z - (2.65 - Math.abs(y)) * 2.7) < .14, rgba(150, 144, 112)); return V;
}
/* folding table with the map on it: blue on our side, red on theirs */
function vxMapTable() { const V = new Vox(-1.2, 1.2, -.9, .9, 1.2); V.box(-1.0, 1.0, -.6, .6, .7, .8, SV_BOX); for (const [x, y] of [[-.9, -.5], [.9, -.5], [-.9, .5], [.9, .5]]) V.box(x - .05, x + .05, y - .05, y + .05, 0, .7, VXC.wood); V.box(-.85, .85, -.5, .5, .8, .9, (x, y) => Math.abs(y - Math.sin(x * 3) * .2) < .06 ? rgba(96, 140, 170) : x > .35 && hash2(Math.floor(x * 10), Math.floor(y * 10), 5) < .16 ? SV_RED : x < -.25 && hash2(Math.floor(x * 10), Math.floor(y * 10), 6) < .16 ? rgba(50, 80, 160) : rgba(222, 214, 178)); return V; }
// ------------------------------ Refuelling point ------------------------------
/* HEMTT, 10.2 x 2.44 m, eight wheels. kind: 'tank' the M978 with 2,500 gallons, 'load' the M977 with rocket crates and its crane */
function vxHemtt(kind = 'tank', ph = 0) {
  const V = new Vox(-5.4, 5.3, -1.4, 1.4, 3.0), g = hvUS(kind === 'tank' ? 101 : 104); V.box(-5.0, 4.9, -.5, .5, .75, 1.05, VXC.natoK); for (const x of [3.4, 1.9, -2.3, -3.8]) svWheel(V, x, 1.24, .62, .45);
  V.box(2.9, 5.0, -1.2, 1.2, .9, 2.35, g); V.box(3.0, 4.6, -1.15, 1.15, 2.3, 2.55, g); V.fill(4.6, 5.05, -1.1, 1.1, 1.5, 2.45, (x, y, z) => x > 5.0 - (z - 1.5) * .25 - .12, VXC.glass); V.box(4.7, 5.1, -.06, .06, 1.5, 2.45, VXC.natoK); V.box(5.0, 5.2, -1.2, 1.2, .7, 1.05, VXC.metal); for (const s of [-1, 1]) V.box(5.02, 5.2, s < 0 ? -1.1 : .8, s < 0 ? -.8 : 1.1, 1.05, 1.35, VXC.lamp); hvHatch(V, 3.6, -.55, 2.58, .32, VXC.natoK, SV_LT, false);
  V.box(1.2, 2.8, -1.1, .55, 1.05, 2.1, g); V.box(1.4, 2.6, -.8, .3, 2.05, 2.2, hvGrille); V.cyl('y', 2.0, 0, 1.75, .5, .62, 1.15, VXC.rub); V.cyl('z', 1.35, -.95, 0, .12, 2.0, 2.75, VXC.black);
  if (kind === 'tank') { V.fill(-4.2, 1.0, -1.2, 1.2, 1.1, 2.75, (x, y, z) => (y / 1.2) ** 4 + ((z - 1.9) / .82) ** 4 < 1, g); for (const x of [-3.9, -2.2, -.5, .85]) V.fill(x, x + .14, -1.25, 1.25, 1.1, 2.82, (a, y, z) => (y / 1.25) ** 4 + ((z - 1.9) / .88) ** 4 < 1, VXC.natoK); V.box(-3.7, .7, -.22, .22, 2.7, 2.84, (x) => Math.floor(x * 5 + 40) & 1 ? SV_LT : VXC.olive); for (const x of [-2.9, -.2]) { V.cyl('z', x, 0, 0, .36, 2.7, 2.9, VXC.natoK); V.cyl('z', x, 0, 0, .26, 2.8, 2.97, SV_LT); } V.box(-5.1, -4.25, -1.15, 1.15, 1.0, 2.2, g); V.box(-5.2, -5.05, -.9, .9, 1.1, 2.0, VXC.black); for (const s of [-.5, .5]) V.cyl('x', 0, s, 1.55, .36, -5.3, -5.05, rgba(58, 54, 46)); V.box(-4.0, -3.4, 1.18, 1.3, 1.6, 2.0, SV_RED); V.box(-4.0, -3.4, -1.3, -1.18, 1.6, 2.0, SV_RED); }
  else { V.box(-4.6, 1.0, -1.2, 1.2, 1.05, 1.25, SV_BOXD); for (const s of [-1, 1]) V.box(-4.6, 1.0, s < 0 ? -1.24 : 1.12, s < 0 ? -1.12 : 1.24, 1.2, 1.55, g); for (let i = 0; i < 4; i++) for (const y of [-.55, .55]) svCrate(V, -3.8 + i * 1.25, y, 1.25, 1.1, .95, .8, i); svCrate(V, -2.6, 0, 2.05, 1.1, .95, .5, 5); V.cyl('z', -4.9, .5, 0, .22, 1.0, 2.5, SV_LT); V.box(-4.9, -2.4, .38, .62, 2.4, 2.6, SV_LT); }
  return V;
}
/* a black rubber fuel bladder in its tray, and pump */
function vxBladder() { const V = new Vox(-2.1, 2.1, -1.5, 1.5, 1.3); V.box(-1.7, 1.7, -1.35, 1.35, 0, .12, rgba(92, 88, 70)); V.fill(-1.5, 1.5, -1.15, 1.15, .1, 1.0, (x, y, z) => { const u = Math.abs(x) / 1.5, v = Math.abs(y) / 1.15; return z < .15 + .8 * Math.sqrt(Math.max(0, 1 - u ** 4 - v ** 4)); }, (x, y) => Math.abs(Math.abs(x) - .75) < .05 ? rgba(30, 30, 26) : rgba(58, 58, 48)); V.cyl('z', 0, 0, 0, .15, .8, 1.1, VXC.steel); V.box(1.55, 2.05, .3, 1.0, 0, .6, SV_RED); V.box(1.65, 1.95, .4, .9, .55, .7, hvGrille); return V; }
/* 2.75 inch rockets on a low stand, white-headed, and TOW tubes beside them */
function vxRockets(n = 7) { const V = new Vox(-1.5, 1.5, -1.3, 1.3, 1.2); for (const x of [-.8, .8]) { V.box(x - .08, x + .08, -1.0, .35, 0, .5, VXC.wood); } for (let i = 0; i < n; i++) { const y = -.9 + i * .18; V.cyl('x', 0, y, .58, .1, -1.0, .8, i & 1 ? rgba(196, 194, 172) : rgba(168, 168, 146)); V.cyl('x', 0, y, .58, .1, .7, 1.05, SV_YEL); V.box(-1.15, -.95, y - .09, y + .09, .5, .7, VXC.black); } for (const [y, z] of [[.65, .2], [1.0, .2], [.82, .5]]) { V.cyl('x', 0, y, z, .17, -.9, .9, M901_TUBE); V.cyl('x', 0, y, z, .19, .75, .95, VXC.natoK); } return V; }
/* the mat a helicopter comes down on */
function vxPad() {
  const V = new Vox(-4.2, 4.2, -4.2, 4.2, .2), A = WINTER ? rgba(142, 140, 128) : rgba(104, 104, 74), B = WINTER ? rgba(158, 156, 146) : rgba(116, 116, 84), W = rgba(196, 192, 166);
  V.fill(-4, 4, -4, 4, 0, .1, (x, y) => Math.max(Math.abs(x), Math.abs(y)) < 3.5 + vnoise(x * 1.3 + 9, y * 1.3 + 9, 5) * .4, (x, y) => { const h = Math.abs(Math.abs(x) - 1.35) < .22 && Math.abs(y) < 1.7 || Math.abs(y) < .22 && Math.abs(x) < 1.35, worn = vnoise(x * 2.4 + 3, y * 2.4, 6) > .66; if (h && !worn) return W; const c = Math.max(Math.abs(x), Math.abs(y)) > 3.1 && Math.min(Math.abs(x), Math.abs(y)) > 2.7; if (c) return SV_ORG; return (Math.floor((x + 20) / .5) + (Math.floor((y + 20) / 1.6) & 1)) % 2 ? A : B; }); return V;
}
// ------------------------------ Regimental Aid Post ------------------------------
/* the doctor's men: no rifles and no packs, and the dark blue beret of the medical corps */
MEN.medGB = { ...MEN.gb, pack: null, len: 0, hat: 'beret', h: rgba(46, 50, 62), badge: rgba(196, 176, 96), web: rgba(150, 140, 100) };
const RAP_GRN = rgba(36, 128, 72), RAP_WHT = rgba(232, 232, 220), RAP_BLK = rgba(150, 44, 36);
/* FV432 ambulance, 5.25 x 2.8 m: no turret and no gun, flat roof hatches, stretcher poles strapped along the roof, the rear door open.
   Its markings are under laced canvas covers, as they were in the field in Germany */
function vxRapAmb(ph = 0) {
  const V = new Vox(-3.4, 3.1, -1.6, 1.6, 2.6), c = hvGB(37); hvTracks(V, -2.5, 2.6, 1.4, .42, .85, ph);
  V.box(-2.5, 1.5, -1.3, 1.3, .7, 1.9, c); V.slope(1.5, 2.5, -1.2, 1.2, .4, 1.5, 1.9, 2.5, 1.0, c);
  hvHatch(V, 1.05, -.7, 1.9, .34, HV_GBK, HV_GBL); V.box(.55, 1.4, .3, 1.1, 1.85, 2.0, hvGrille); V.cyl('z', .2, .1, 0, .4, 1.85, 2.1, HV_GBK); V.cyl('z', .2, .1, 0, .3, 2.0, 2.18, HV_GBL);
  V.cyl('z', -1.2, 0, 0, .68, 1.85, 1.98, HV_GBK); V.cyl('z', -1.2, 0, 0, .58, 1.9, 2.04, HV_GB); V.box(-1.26, -1.14, -.58, .58, 1.98, 2.08, HV_GBK);
  for (const s of [-1, 1]) { V.box(1.85, 2.1, s < 0 ? -1.15 : .9, s < 0 ? -.9 : 1.15, 1.25, 1.6, VXC.lamp); for (const y of [.86, 1.06]) V.cyl('x', 0, s * y, 2.0, .06, -2.3, .1, SV_BOX); V.box(-2.1, -.1, s < 0 ? -1.1 : .84, s < 0 ? -.84 : 1.1, 1.92, 2.0, rgba(156, 148, 108)); }   // two folded stretchers on the roof
  for (const s of [-1, 1]) { V.box(-2.0, -.7, s < 0 ? -1.42 : 1.28, s < 0 ? -1.28 : 1.42, 1.0, 1.75, SV_CAN); V.box(.1, 1.0, s < 0 ? -1.46 : 1.28, s < 0 ? -1.28 : 1.46, 1.1, 1.55, HV_GBL); }   // the covered panels and the side bins
  V.box(-3.3, -2.5, 1.0, 1.12, .7, 1.85, c); V.box(-2.56, -2.44, -.8, .8, .8, 1.75, VXC.black); V.box(-2.9, -2.5, -.7, .7, .6, .72, VXC.metal); return V;
}
/* the penthouse: canvas on a frame against the back of the ambulance, open at the far end with a lamp inside */
function vxRapTent() {
  const V = new Vox(-2.6, 2.6, -2.5, 2.5, 2.8), C = [rgba(112, 116, 78), rgba(94, 98, 66), rgba(130, 132, 92)], top = (x, y) => 2.5 - Math.max(0, Math.abs(y) - .7) * .75 - .1 * Math.sin((x + 2.2) * 2.1) ** 2;
  V.fill(-2.2, 2.2, -2.0, 2.0, 0, 2.6, (x, y, z) => { const t = top(x, y); return z < t && (z > t - .18 && !(x < -1.5 && Math.abs(y) < .7) || Math.abs(Math.abs(y) - 1.94) < .08); },
    (x, y) => Math.abs(Math.abs(y) - .7) < .06 ? C[1] : Math.abs(((x + 2.2) % 1.1) - .05) < .07 ? C[1] : vnoise(x * 1.6 + 4, y * 1.6, 47) > .58 ? C[2] : C[0]);
  V.cyl('z', 1.2, -1.1, 0, .16, 1.6, 2.7, VXC.black); V.cyl('z', 1.2, -1.1, 0, .26, 2.0, 2.2, VXC.metal); V.box(-.6, .3, .9, 1.5, 1.6, 2.02, C[2]); V.box(-2.1, -1.5, -.65, .65, .05, .15, rgba(196, 186, 150)); for (const x of [-2.1, 0, 2.0]) for (const s of [-1, 1]) V.fill(x - .06, x + .06, s < 0 ? -2.45 : 1.95, s < 0 ? -1.95 : 2.45, 0, 1.5, (a, y, z) => Math.abs(z - (2.45 - Math.abs(y)) * 2.8) < .14, rgba(150, 144, 112)); return V;
}
/* a stretcher on trestles, 1.9 m long; n: 0 empty with a folded blanket, 1 to 3 a wounded man, his head on a pillow: under a red blanket, a grey one
   with a drip on its stand beside him, or a green one with an arm bandaged across his chest */
const RAP_BLANKET = [rgba(134, 66, 54), rgba(134, 66, 54), rgba(122, 124, 122), rgba(88, 98, 64)];
function vxRapBed(n = 0) {
  const V = new Vox(-1.5, 1.5, -.8, .8, 2.2), B = rgba(166, 158, 116), W = RAP_BLANKET[n]; for (const x of [-.8, .8]) V.box(x - .06, x + .06, -.45, .45, 0, .5, VXC.metal); for (const s of [-1, 1]) V.cyl('x', 0, s * .42, .6, .08, -1.35, 1.35, SV_BOX); V.box(-1.05, 1.05, -.38, .38, .52, .64, B);
  if (!n) { V.box(-.95, -.5, -.32, .32, .62, .82, W); return V; }
  V.box(.6, 1.02, -.3, .3, .62, .78, RAP_WHT); V.dome(.72, 0, .22, .2, .22, .72, 1.05, 2, MAN.hand); V.box(.7, .86, -.21, .21, .92, 1.06, RAP_WHT); V.fill(-1.0, .5, -.38, .38, .6, 1.0, (x, y, z) => z < .98 - y * y * 1.6 - Math.max(0, -x - .7) * .3, (x, y) => Math.abs(x - .4) < .08 ? RAP_WHT : vnoise(x * 3 + 5, y * 3, 30 + n) > .66 ? cdark(W, .16) : W);
  if (n === 2) { V.cyl('z', .3, .66, 0, .07, 0, 2.0, VXC.steel); V.box(.18, .42, .5, .76, 1.7, 2.1, rgba(206, 220, 214)); V.box(.26, .34, .3, .62, 1.0, 1.1, rgba(206, 220, 214)); } if (n === 3) { V.box(.0, .3, -.3, .3, .9, 1.1, RAP_WHT); V.box(.05, .25, .1, .3, 1.0, 1.15, MAN.hand); } return V;
}
/* the sign that brings the bearers in: RAP on a white board, laid back so it reads from above */
const RAP_FONT = ['111 111 111', '101 101 101', '110 111 111', '101 101 100', '101 101 100'];
function vxRapSign() {
  const V = new Vox(-1.4, 1.4, -.9, .9, 1.6); for (const x of [-1, 1]) V.cyl('z', x, -.3, 0, .08, 0, 1.2, VXC.wood); V.box(-1.3, 1.3, -.72, .72, 1.1, 1.25, RAP_BLK); V.box(-1.2, 1.2, -.62, .62, 1.2, 1.35, RAP_WHT);
  RAP_FONT.forEach((r, j) => [...r].forEach((k, i) => { if (k === '1') V.box(-1.1 + i * .2, -.9 + i * .2, -.5 + j * .2, -.3 + j * .2, 1.3, 1.45, rgba(28, 28, 30)); })); return V;
}
/* boxes of dressings, a stack of folded stretchers, jerrycans of water and the tea urn */
function vxRapStore() {
  const V = new Vox(-1.9, 1.9, -1.2, 1.2, 1.3); svCrate(V, -1.2, -.4, 0, .9, .7, .45); svCrate(V, -1.2, .4, 0, .9, .7, .45, 1); svCrate(V, -1.15, 0, .45, .9, .7, .4, 2); V.box(-1.45, -.85, -.22, .22, .84, .9, RAP_GRN); V.box(-1.4, -.9, -.05, .05, .9, 1.0, RAP_WHT); V.box(-1.2, -1.1, -.2, .2, .9, 1.0, RAP_WHT);
  for (let i = 0; i < 4; i++) { const z = .05 + i * .16; for (const s of [-1, 1]) V.cyl('x', 0, -.55 + s * .16, z + .08, .07, -.4, 1.7, SV_BOX); V.box(-.2, 1.5, -.66, -.44, z, z + .12, i & 1 ? rgba(150, 142, 104) : rgba(172, 164, 122)); }
  for (const x of [.1, .5, .9]) V.box(x - .16, x + .16, .3, .75, 0, .55, HV_GB); V.box(1.25, 1.75, .3, .8, 0, .5, SV_BOX); V.cyl('z', 1.5, .55, 0, .2, .5, 1.0, VXC.steel); V.cyl('z', 1.5, .55, 0, .1, 1.0, 1.1, VXC.black); return V;
}
/* the one-tonne Land Rover ambulance, 4.9 x 2.0 m, that fetches the wounded: a tall box body behind a short bonnet */
function vxRapRover() {
  const V = new Vox(-2.8, 2.7, -1.25, 1.25, 2.8), c = hvGB(43); svWheel(V, 1.6, 1.0, .42, .3); svWheel(V, -1.3, 1.0, .42, .3); V.box(-2.4, 2.3, -.85, .85, .5, .8, HV_GBK);
  V.box(1.05, 2.35, -.85, .85, .8, 1.3, c); V.box(1.2, 2.2, -.4, .4, 1.28, 1.4, HV_GBL); V.cyl('z', 1.75, 0, 0, .34, 1.35, 1.5, VXC.rub); for (const s of [-1, 1]) V.box(2.25, 2.4, s < 0 ? -.8 : .55, s < 0 ? -.55 : .8, .9, 1.2, VXC.lamp); V.box(2.35, 2.5, -.9, .9, .55, .75, VXC.metal);
  V.box(.35, 1.1, -.9, .9, .8, 1.95, c); V.box(1.0, 1.14, -.8, .8, 1.35, 1.85, VXC.glass); V.box(-2.4, .4, -1.05, 1.05, .8, 2.5, c); for (const s of [-1, 1]) { V.box(-2.4, .4, s < 0 ? -1.08 : .96, s < 0 ? -.96 : 1.08, 2.42, 2.56, HV_GBK); V.box(-1.7, -.5, s < 0 ? -1.14 : 1.02, s < 0 ? -1.02 : 1.14, 1.3, 2.1, SV_CAN); }
  V.box(-1.4, -.7, -.35, .35, 2.48, 2.64, HV_GBL); V.box(-.2, .2, -.8, .8, 2.48, 2.58, HV_GBK); V.box(-2.5, -2.38, -.8, .8, .9, 2.3, HV_GBK); return V;
}
// ------------------------------ the sets ------------------------------
function supportInstall() {
  const V = SPR.veh, wr = (make, kind = 'track') => ruinSet(make, { kind }), S = V.sup = {};
  V.m992 = { hull: vxSet(vxM992, 3), tur: null, tox: 0, barrel: 0, wreck: wr(() => vxM992()) }; V.q37 = { hull: vxSet(vxQ37Base), tur: vxSet(vxQ37Ant), tox: Q37_TOX * VX_PPM, barrel: 0, wreck: wr(() => vxJoin(vxQ37Base(), vxQ37Ant(), Q37_TOX), 'wheel') };
  V.gama = { hull: vxSet(vxGoat), tur: vxSet(vxFaarAnt, 1, { n: 64 }), tox: GOAT_TOX * VX_PPM, barrel: 0, wreck: wr(() => vxJoin(vxGoat(), vxFaarAnt(), GOAT_TOX), 'wheel') }; V.m577 = { hull: vxSet(vxM577), tur: null, tox: 0, barrel: 0, wreck: wr(() => vxM577()) }; V.m978 = { hull: vxSet(() => vxHemtt('tank')), tur: null, tox: 0, barrel: 0, wreck: wr(() => vxHemtt('tank'), 'wheel') };
  V.rapamb = { hull: vxSet(vxRapAmb), tur: null, tox: 0, barrel: 0, wreck: wr(() => vxRapAmb()) }; S.medGB = menSet(MEN.medGB);
  const pad = (...q) => vxSet(() => vxSupPad(...q), 1, { ground: true }), bags = (L, n) => vxSet(() => { const M = new Vox(-8.5, 8.5, -7.5, 7.5, .9); for (const q of L) svBags(M, ...q, n); return M; });
  Object.assign(S, { padRap: pad(16, 13, 13), bagRap: bags([[6.3, 5.6, 7.5, 1.2], [-6.8, -6, -1.8, -6.4]], 6), rapTent: vxSet(vxRapTent), rapBed: stepSet(f => vxRapBed(f), 4), rapSign: vxSet(vxRapSign), rapStore: vxSet(vxRapStore), rapRover: vxSet(vxRapRover), padAmmo: pad(17, 13, 3), padFfr: pad(17, 13, 5), padAwr: pad(12, 11, 7), padCp: pad(17, 16, 9), padFarp: pad(17, 13, 11),
    bagAmmo: bags([[-7, 6, -1, 6.4], [2, -6.2, 7.5, -5.6]], 1), bagFfr: bags([[5.9, -5, 7, -.5], [7, 1, 5.9, 5]], 2), bagAwr: bags([[4.6, -4, 5.4, 0], [5.4, 0, 4.6, 4]], 3), bagCp: bags([[7.4, -3, 7.9, 1.5]], 4), bagFarp: bags([[-7.2, 6, -2, 6.6]], 5),
    shells: stepSet(f => vxShells(6 - f), 7), powder: vxSet(vxPowder), net: vxSet(vxAmmoNet), m548: vxSet(() => vxM548(1)), m548e: vxSet(() => vxM548(0)), box: vxSet(() => vxM923('box')), gen: vxSet(vxGen), plot: vxSet(vxPlot), tent: vxSet(vxCpTent), map: vxSet(vxMapTable), load: vxSet(() => vxHemtt('load')), bladder: vxSet(vxBladder), rockets: vxSet(() => vxRockets(7)), pad: vxSet(vxPad, 1, { ground: true }), cache: vxSet(() => { const M = new Vox(-1, 1, -.7, .7, .9); svCrate(M, -.35, -.25, 0, 1.0, .5, .35); svCrate(M, -.3, .3, 0, 1.0, .5, .35, 1); svCrate(M, -.3, 0, .35, 1.0, .5, .35, 2); for (const y of [-.4, -.1, .2]) { M.cyl('z', .6, y, 0, .15, 0, .6, SV_SHELL); M.cyl('z', .6, y, 0, .1, .6, .8, SV_YEL); } return M; }) });
}
function supIcons() {
  const V = SPR.veh, a = -.75, cv = f => { const c = mkCanvas(34, 34); f(c.getContext('2d')); return c; };
  const star = cv(x => { x.fillStyle = '#e8d8a0'; x.fillRect(14, 6, 6, 22); x.fillRect(6, 14, 22, 6); x.fillStyle = '#a8883c'; x.fillRect(14, 26, 6, 2); x.fillRect(6, 18, 8, 2); x.fillRect(20, 18, 8, 2); x.fillStyle = '#fff6d0'; x.fillRect(14, 6, 6, 1); x.fillRect(6, 14, 8, 1); x.fillRect(20, 14, 8, 1); });
  const rap = heavyIcon([[V.rapamb.hull, 0, .2]], a, 5.4); { const x = rap.getContext('2d'); x.fillStyle = '#10301c'; x.fillRect(20, 1, 13, 13); x.fillStyle = '#24804a'; x.fillRect(21, 2, 11, 11); x.fillStyle = '#f0f0e4'; x.fillRect(25, 4, 3, 7); x.fillRect(23, 6, 7, 3); }   /* the first-aid sign, white on green */
  const back = cv(x => { x.fillStyle = '#e8d8a0'; for (let i = 0; i < 8; i++) x.fillRect(8 + i, 17 - i, 2, i * 2 + 1); x.fillRect(15, 15, 11, 5); });
  return { rap, ammo: heavyIcon([[V.m992.hull, 0, .4]], a, 3.9), ffr: heavyIcon([[V.q37.hull, 0, .2], [V.q37.tur, 0, Q37_TOX + .2]], a, 4.3), awr: heavyIcon([[V.gama.hull, 0, .5], [V.gama.tur, 0, GOAT_TOX + .5]], a, 4.8), cp: heavyIcon([[V.m577.hull, 0, 0]], a, 5.2), farp: heavyIcon([[V.m978.hull, 0, 0]], a, 3), support: star, supBack: back };
}
// ------------------------------ on the map ------------------------------
/* what stands where: [set, metres forward, metres to the right, turned by]. The first is the unit's own vehicle */
const SUP_PLAN = {
  ammo: { pad: 'padAmmo', flag: [-7.4, -4.6], own: [-.5, -2.2, 0], parts: [['bagAmmo', 0, 0, 0], ['shells', 3.2, 3.0, .1], ['powder', -4.4, 3.2, 1.5], ['net', -4.6, 3.6, 0]], posts: [[[-6.0, -2.2], [-5.6, .6], [-1.4, 1.2]], [[.2, 3.0], [3.4, .6], [6.4, 2.8]], [[5.2, -2], [.2, 5.2], [6.4, 4.4]]], haul: [[.3, 3.4], [-5.4, -2.2]] },
  rap: { pad: 'padRap', flag: [6.6, -4.8], own: [2.9, -2.4, 0], parts: [['bagRap', 0, 0, 0], ['rapTent', -2.1, -2.4, 0], ['rapBed', -3.2, 2.7, 1.63], ['rapBed', -1.1, 2.8, 1.54], ['rapBed', 1.0, 2.7, 1.6], ['rapStore', -1.2, 5.7, .05], ['rapSign', 4.6, 2.4, 0]], posts: [[[-1.1, .6], [1.0, .6], [-3.1, .8]], [[2.7, 3.2], [4.0, -.2], [2.8, 1.4]], [[1.6, 5.6], [3.2, 5.4], [-3.9, 5.4]]] },
  ffr: { pad: 'padFfr', flag: [2.2, -5.4], own: [2.4, 1.6, 0], parts: [['bagFfr', 0, 0, 0], ['box', -3.4, -3.0, .12], ['gen', -4.6, 3.4, -.3]], posts: [[[-1.2, 4.6], [.8, -2.2], [-1.8, 1.0]], [[-6.8, .2], [-3.4, .8], [-6.6, 1.6]]] },
  awr: { pad: 'padAwr', flag: [-4.6, -4.4], own: [.2, -1.4, 0], parts: [['bagAwr', 0, 0, 0], ['plot', 1.2, 3.4, 0], ['gen', -4.0, 2.8, 1.2]], posts: [[[3.3, 3.0], [3.3, 3.9], [3.3, 3.4]], [[-1.2, 2.2], [3.9, -1.6], [-1.6, 4.6]]] },
  cp: { pad: 'padCp', flag: [6.6, -4.6], own: [4.9, 0, 0], parts: [['bagCp', 0, 0, 0], ['m577', -3.2, -5.0, -2.3], ['m577', -3.2, 5.0, 2.3], ['tent', -.6, 0, 0], ['map', 3.8, 4.8, .3]], posts: [[[3.2, 3.6], [3.4, 6.0], [3.2, 3.6]], [[5.2, 4.4], [5.0, 5.6], [5.2, 4.4]], [[-5.6, 0], [.6, 4.4], [1.0, -4.0]]] },
  farp: { pad: 'padFarp', flag: [-7.4, -4.4], own: [.6, -2.6, 0], parts: [['bagFarp', 0, 0, 0], ['bladder', -4.0, 3.2, 0], ['rockets', 3.4, 3.4, .2]], posts: [[[-6.0, -1.0], [-2, .8], [-1.2, 4.6]], [[1.0, 2.6], [5.8, 2.2], [2.0, 5.4]]] },
};
const svAt = (t, f, r) => { const S = VX_PPM * 2, ca = Math.cos(t.hullAng), sa = Math.sin(t.hullAng); return [t.x + (ca * f - sa * r) * S, t.y + (sa * f + ca * r) * S]; };
const SV_U = new WeakMap();   // the people of each site, and where its aerial points
/* one man of a site: between his posts, watching, working, taking cover when it is hit */
function supMan(c, t, U, i, W, set, sh) {
  const u = U.men[i] || (U.men[i] = { ang: 0 }), T = 7 + i * 2.3, p = (G.t + t.id * 2.7 + i * 4) / T, n = Math.floor(p), f = p - n, low = t.supT > 0, A = W[n % W.length], Z = W[(n + 1) % W.length], [ax, ay] = svAt(t, ...A), [zx, zy] = svAt(t, ...Z), L = Math.hypot(zx - ax, zy - ay), D = Math.min(.5, L / 26 / T), q = clamp((f - 1 + D) / D, 0, 1);
  if (!sh) { const x = lerp(ax, zx, q), y = lerp(ay, zy, q), go = q > 0 && q < 1 && L > 2, a = go ? Math.atan2(zy - ay, zx - ax) : t.hullAng + (hash2(n, i, t.id) - .5) * 3 + Math.sin(G.t * .5 + i) * .3; u.ang += angD(u.ang, a) * Math.min(1, ANIM.dt * 8); u.x = x; u.y = y; u.o = { low, work: !low && !go && hash2(n, i + 5, t.id) < .5 }; }
  if (u.x === undefined) return; if (sh) drawManSh(c, set, u, u.x, u.y, u.ang, u.o || {}); else drawMan(c, set, u, u.x, u.y, u.ang, u.o);
}
function drawSupport(c, t) {
  const P = SUP_PLAN[t.type], S = SPR.veh.sup, v = SPR.veh[SUP_VEH[t.type]], A = t.hullAng, k = builtK(t), a = clamp((t.built - .5) / .9, 0, 1); let U = SV_U.get(t); if (!U) SV_U.set(t, U = { men: [], ant: -.2 });
  c.save(); c.globalAlpha *= clamp(k * 1.6, 0, 1); drawRot(c, S[P.pad], t.x / 2, t.y / 2, A); c.restore();
  if (t.type === 'farp' && a > 0) for (const p of farpPads(t)) { c.save(); c.globalAlpha *= a; drawRot(c, S.pad, p.x / 2, p.y / 2, A); c.restore(); supHose(c, t, p); }
  const back = (1 - k) ** 2 * 30, set = n => n === 'm577' ? SPR.veh.m577.hull : S[n], O = P.parts.map(([n, f, r, q]) => { const [x, y] = svAt(t, f, r); return [set(n), x / 2, y / 2, n === 'rapSign' ? 0 : A + q, n === 'shells' ? supShells(t) : n === 'rapBed' ? rapBed(t, f) : 0]; }).sort((p, q) => (p[0] === S.net) - (q[0] === S.net) || p[2] - q[2]);
  if (a > 0) { c.save(); c.globalAlpha *= a; for (const [s, x, y, q, f] of O) drawRotSh(c, s, x + 1.5, y + 1.5, q, f); for (const [s, x, y, q, f] of O) drawRot(c, s, x, y, q, f); c.restore(); }
  const [ox, oy] = svAt(t, P.own[0], P.own[1]), vx = ox - Math.cos(A) * back * 2, vy = oy - Math.sin(A) * back * 2; if (t.type === 'awr' ? k >= 1 : k >= 1) supTurn(t, U);
  if (k > .1) { drawVehicleSh(c, v, vx, vy, A, U.ant); drawVehicle(c, v, vx, vy, A, U.ant); }
  if (k < 1) { for (let q = 0; q < 5; q++) { const f = (G.t * 1.7 + q / 5) % 1; animPuff(c, vx / 2 - Math.cos(A) * (12 + f * 7) + (hash2(q, t.id, 2) - .5) * 9, vy / 2 - Math.sin(A) * (12 + f * 7) + (hash2(q, t.id, 3) - .5) * 7, 1.5 + f * 2.5, (1 - f) * .5, '176,158,120'); } return; }
  if (t.type === 'ammo' || t.type === 'rap') supRun(c, t); if (t.type === 'cp') supMasts(c, t);
  const men = P.posts.length, MS = t.type === 'rap' ? S.medGB : SPR.crewN || SPR.sol; for (let i = 0; i < men; i++) supMan(c, t, U, i, P.posts[i], MS, true); for (let i = 0; i < men; i++) supMan(c, t, U, i, P.posts[i], MS, false);
  supWork(c, t, U, P); const [fx, fy] = svAt(t, ...P.flag); pline(c, fx / 2, fy / 2, fx / 2, fy / 2 - 9, '#2a2a24'); drawFlag(c, Math.round(fx / 2), Math.round(fy / 2) - 9, t.type === 'rap' ? 'gb' : 'us', G.t + t.id);
  if (t.supT > 0 && Math.floor(G.t * 6) % 2 === 0) { if (c === HD.c) alarmFine(c, t.x / 2, t.y / 2 - 13); else { c.fillStyle = '#ff3a2a'; c.fillRect(Math.round(t.x / 2) - 1, Math.round(t.y / 2) - 20, 2, 5); c.fillRect(Math.round(t.x / 2) - 1, Math.round(t.y / 2) - 14, 2, 2); } }
}
/* the work that shows what the place is for: shells carried to the carrier, a helicopter filled and loaded, a generator running, lamps at night */
function supWork(c, t, U, P) {
  const low = t.supT > 0, gen = P.parts.find(q => q[0] === 'gen'), dark = G.wx === 'night' || G.wx === 'storm' || G.wx === 'fog';
  if (P.haul && !low) { const T = 9, f = (G.t / T + t.id * .3) % 1, there = f < .5, q = there ? clamp(f / .42, 0, 1) : 1 - clamp((f - .52) / .42, 0, 1), A = svAt(t, ...P.haul[0]), B = svAt(t, ...P.haul[1]), M = svAt(t, -2.4, 2.0); supPorter(c, U, 'haul', A, M, B, q, there, 'shell'); }
  if (t.type === 'rap') { if (!low) rapBearers(c, t, U); { const [x, y] = svAt(t, -.9, -3.5); for (let i = 0; i < 3; i++) { const f = (G.t * .4 + i / 3) % 1; animPuff(c, x / 2 + f * 6 + Math.sin(f * 5 + i), y / 2 - 3 - f * 8, .7 + f * 1.7, (1 - f) * .28, '150,148,140'); } }   /* the stove in the tent */
    if (dark) for (const [f, r, w] of [[-4.8, -2.4, 8], [-2.1, 4.3, 7], [.1, 4.3, 7], [4.6, 1.0, 5]]) { const [x, y] = svAt(t, f, r); for (const [k, a] of [[1, .13], [.6, .2], [.3, .3]]) { c.fillStyle = `rgba(255,196,112,${a})`; c.beginPath(); c.ellipse(x / 2, y / 2, w * k, w * k * .75, 0, 0, TAU); c.fill(); } supLamp(c, x / 2, y / 2, '255,214,140', 1); } }   /* hurricane lamps: the tent door, over the stretchers and at the sign */
  if (gen && !low) { const [x, y] = svAt(t, gen[1], gen[2]); for (let i = 0; i < 3; i++) { const f = (G.t * .55 + i / 3 + t.id * .1) % 1; animPuff(c, x / 2 + f * 5 + Math.sin(f * 6 + i) * 1.2, y / 2 - 2 - f * 9, .8 + f * 1.9, (1 - f) * .3, '92,90,86'); } }
  if (t.type === 'farp') for (const [i, p] of farpPads(t).entries()) {
    const a = G.air.find(o => o.farp === t && o.pad === i), W = Math.atan2(t.y - p.y, t.x - p.x), mx = p.x + Math.cos(W) * 27, my = p.y + Math.sin(W) * 27, u = U['pad' + i] || (U['pad' + i] = { ang: W + Math.PI }); u.ang += angD(u.ang, a ? Math.atan2(airDrawY(a) - my, a.x - mx) : W + Math.PI + Math.sin(G.t * .4 + i) * .5) * Math.min(1, ANIM.dt * 6);
    drawManSh(c, SPR.crewN, u, mx, my, u.ang, { low, work: false }); drawMan(c, SPR.crewN, u, mx, my, u.ang, { low, work: false });
    if (a && a.st === 'farp') { const s = Math.sin(G.t * 7) * .5; for (const q of [-1, 1]) { const b = u.ang + q * (.9 + s), X = mx / 2 + Math.cos(b) * 3.4, Y = my / 2 + Math.sin(b) * 3.4; if (c === HD.c) hdRod(c, X, Y, b, 2.4, .7, '#ff8a3a'); else { c.fillStyle = '#ff8a3a'; c.fillRect(Math.round(X), Math.round(Y), 2, 2); } } }   // the marshaller's two wands
    if (a && a.st === 'pad' && a.padT < SUP.farp.fill + 1) { const R = svAt(t, 3.4, 4.6), f = (a.padT / 3.4) % 1, there = f < .5, q = there ? f / .46 : 1 - (f - .5) / .46, B = [p.x + Math.cos(W + .8) * 17, p.y + Math.sin(W + .8) * 17]; supPorter(c, U, 'arm' + i, R, [(R[0] + B[0]) / 2, (R[1] + B[1]) / 2], B, clamp(q, 0, 1), there, 'rocket'); }
    if (dark || a) for (const [k, l] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = p.x / 2 + (Math.cos(t.hullAng) * k - Math.sin(t.hullAng) * l) * 9.6, Y = p.y / 2 + (Math.sin(t.hullAng) * k + Math.cos(t.hullAng) * l) * 9.6; supLamp(c, X, Y, '120,255,150', .9); }
  }
  if (t.type === 'ffr' || t.type === 'awr') { const [x, y] = svAt(t, P.own[0] - 1.8, P.own[1]); if (!low && (G.t * .8 + t.id * .3) % 1 < .16) supLamp(c, x / 2, y / 2 - 1, '255,80,50', 1); }
  if (t.type === 'cp' && dark) for (const [f, r] of [[2.2, 0], [-3.4, 0]]) { const [x, y] = svAt(t, f, r); { c.fillStyle = 'rgba(255,190,100,.13)'; c.beginPath(); c.ellipse(x / 2, y / 2, 9, 6, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,200,120,.22)'; c.beginPath(); c.ellipse(x / 2, y / 2, 5, 3.4, 0, 0, TAU); c.fill(); } }
}
const supLamp = (c, x, y, rgb, r) => { if (c === HD.c) glowPoint(c, x, y, r * 1.8, 1, rgb); else { c.fillStyle = `rgba(${rgb},.35)`; c.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3); c.fillStyle = `rgb(${rgb})`; c.fillRect(Math.round(x), Math.round(y), 1, 1); } };
/* a man carrying something from A by way of M to B and walking back with empty hands. q: how far along */
function supPorter(c, U, k, A, M, B, q, full, what) {
  const u = U[k] || (U[k] = { ang: 0 }), h = (f) => { const a = (1 - f) * (1 - f), b = 2 * f * (1 - f), d = f * f; return [A[0] * a + M[0] * b + B[0] * d, A[1] * a + M[1] * b + B[1] * d]; }, [x, y] = h(q), [nx, ny] = h(clamp(q + (full ? .04 : -.04), 0, 1)); if (Math.hypot(nx - x, ny - y) > .5) u.ang += angD(u.ang, Math.atan2(ny - y, nx - x)) * Math.min(1, ANIM.dt * 9);
  drawManSh(c, SPR.crewN, u, x, y, u.ang, {}); drawMan(c, SPR.crewN, u, x, y, u.ang, { work: q <= 0 || q >= 1 }); if (!full) return;
  const X = x / 2 + Math.cos(u.ang) * 2.6, Y = y / 2 + Math.sin(u.ang) * 2.6, b = u.ang + Math.PI / 2, L = what === 'rocket' ? 5.6 : 3; if (c === HD.c) { hdRod(c, X, Y, b, L, 1.4, '#23241c'); hdRod(c, X, Y, b, L - .5, .9, what === 'rocket' ? '#c4c2ac' : '#7c7a48'); hdRod(c, X + Math.cos(b) * L * .38, Y + Math.sin(b) * L * .38, b, L * .2, .9, '#c8a030'); } else pline(c, X - Math.cos(b) * L / 2, Y - Math.sin(b) * L / 2, X + Math.cos(b) * L / 2, Y + Math.sin(b) * L / 2, what === 'rocket' ? '#c4c2ac' : '#8a8650');
}
/* the aerials: the air-warning one goes round every four seconds, Firefinder's face looks east and does not move: its beam is steered electronically */
function supTurn(t, U) { if (t.supT > 0) return; if (t.type === 'awr') U.ant = (U.ant + ANIM.dt * 1.6) % TAU; }
/* how many pallets have gone since the last lorry load: none to six, then full again */
const supShells = t => { const f = (G.t / 26 + t.id * .37) % 1; return f > .93 ? 0 : Math.min(5, Math.floor(f * 5)); };
/* the carrier that takes rounds to the guns: loaded, away towards a position it feeds, back again empty */
function supRun(c, t) {
  if (t.supT > 0) return; const T = 13, p = (G.t + t.id * 3) / T, n = Math.floor(p), f = p - n, rap = t.type === 'rap', L = G.towers.filter(o => rap ? o.sRap : o.sAmmo); if (!L.length) return; const o = L[n % L.length], a = Math.atan2(o.y - t.y, o.x - t.x), out = f < .5, q = out ? ease01(clamp((f - .08) / .42, 0, 1)) : 1 - ease01(clamp((f - .5) / .42, 0, 1)), d = lerp(rap ? 42 : 24, Math.min(76, dist(o.x, o.y, t.x, t.y) / 2 - (rap ? 28 : 14)), q), x = t.x / 2 + Math.cos(a) * d, y = t.y / 2 + Math.sin(a) * d, S = rap ? SPR.veh.sup.rapRover : out ? SPR.veh.sup.m548 : SPR.veh.sup.m548e;
  heavyCarrier(c, S, x, y, out ? a : a + Math.PI, 0, (1 - q) * 1.2, t.id);
}
/* is there a man on this stretcher? The men it is really treating first, then the ones who come and go */
function rapBed(t, f) { const i = Math.round((f + 3.2) / 2.1); let n = 0; if (G.rapN) for (const q of G.squads) for (const so of q.soldiers) if (rapHeld(so)) n++; return n > i || hash2(Math.floor(G.t / 19 + i * .37), i, t.id) < .45 ? 1 + i : 0; }
/* two bearers and a stretcher between them, round the back to the door of the tent, and back with it empty */
function rapBearers(c, t, U) {
  const T = 11, f = (G.t / T + t.id * .3) % 1, there = f < .5, q = there ? clamp(f / .42, 0, 1) : 1 - clamp((f - .52) / .42, 0, 1), A = svAt(t, -9.5, 6.4), B = svAt(t, -6.2, -2.2), M = svAt(t, -9.6, -.4), h = p => { const a = (1 - p) ** 2, b = 2 * p * (1 - p), d = p * p; return [A[0] * a + M[0] * b + B[0] * d, A[1] * a + M[1] * b + B[1] * d]; };
  const [x, y] = h(q), [nx, ny] = h(clamp(q + .02, 0, 1)), [ox, oy] = h(clamp(q - .02, 0, 1)), w = Math.atan2(ny - oy, nx - ox), a = there ? w : w + Math.PI, u = U.bear || (U.bear = [{ ang: a }, { ang: a }]), S = SPR.veh.sup;
  const at = k => [x + Math.cos(w) * k * 11, y + Math.sin(w) * k * 11]; for (const [i, k] of [[0, 1], [1, -1]]) { const [mx, my] = at(k); u[i].ang += angD(u[i].ang, a) * Math.min(1, ANIM.dt * 9); drawManSh(c, S.medGB, u[i], mx, my, u[i].ang, {}); drawMan(c, S.medGB, u[i], mx, my, u[i].ang, {}); }
  drawRot(c, S.rapBed, x / 2, y / 2, w + (there ? Math.PI : 0), there ? 1 : 0);
}
/* hoses from the fuel to a landing pad */
function supHose(c, t, p) { const [x0, y0] = svAt(t, -2.2, 3.4), a = Math.atan2(p.y - y0, p.x - x0), x1 = p.x - Math.cos(a) * 26, y1 = p.y - Math.sin(a) * 26; let px = x0 / 2, py = y0 / 2; for (let i = 1; i <= 14; i++) { const f = i / 14, w = Math.sin(f * 9 + t.id) * 2.2 * Math.sin(f * Math.PI), x = lerp(x0, x1, f) / 2 - Math.sin(a) * w, y = lerp(y0, y1, f) / 2 + Math.cos(a) * w; if (c === HD.c) hdLineThin(c, px, py, x, y, '#1e1d18', 2); else pline(c, px, py, x, y, '#26241e'); px = x; py = y; } }
/* the command post's tall aerials on their guys */
function supMasts(c, t) { for (const [f, r, h] of [[-6.4, -1.4, 17], [.6, -6.6, 14], [-6.0, 2.2, 13]]) { const [x, y] = svAt(t, f, r), X = x / 2, Y = y / 2, L = (x0, y0, x1, y1, col, w) => c === HD.c ? hdLineThin(c, x0, y0, x1, y1, col, w) : pline(c, x0, y0, x1, y1, col); L(X + 1, Y + 1, X + h * .55, Y + h * .5, 'rgba(8,10,6,.35)', 1); for (const q of [.4, 2.5, 4.5]) L(X + Math.cos(q) * 6, Y + Math.sin(q) * 4, X, Y - h * .7, 'rgba(60,56,44,.6)', 1); L(X, Y, X, Y - h, '#34352a', 2); for (const q of [-1, 0, 1]) L(X, Y - h, X + q * 3.4, Y - h + (q ? 2 : -3.5), '#5a5c48', 1); } }
/* what a helped position has to show for it: rounds stacked behind it, or a field telephone mast */
function drawSupGift(c, t) { if (t.sAmmo && !isSup(t)) { const x = t.x / 2 - 17, y = t.y / 2 + 12; drawRotSh(c, SPR.veh.sup.cache, x + 1, y + 1, .3); drawRot(c, SPR.veh.sup.cache, x, y, .3); } if (t.sRap) { const x = t.x / 2 + 16, y = t.y / 2 + 13; drawRotSh(c, SPR.veh.sup.rapBed, x + 1, y + 1, -.35); drawRot(c, SPR.veh.sup.rapBed, x, y, -.35); } if (t.sCp) { const x = Math.round(t.x / 2) - 19, y = Math.round(t.y / 2) + 3; pline(c, x, y, x, y - 12, '#34352a'); pline(c, x - 3, y - 10, x, y - 12, '#5a5c48'); pline(c, x, y - 12, x + 3, y - 10, '#5a5c48'); } }
