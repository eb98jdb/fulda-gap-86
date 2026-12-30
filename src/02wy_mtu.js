// ---------------------------------------------------------------------------
// BLOCK MODEL OF THE MTU-20 BRIDGING TANK (30 Dec 2026, rules in 07zzl_mtu.js), at true size. Metres, from the middle of the hull.
//   Vehicle  T-55 hull 6.2 x 3.27 m, no turret; 11.64 m long, 3.30 m wide and 3.40 m high with the bridge on it
//   Bridge   20 m long, 3.3 m wide, two treadways; each has a middle girder of 11.4 m and two ends of 4.3 m that travel folded back on top of it
// The bridge is one set of eleven pictures: 0 to 8 the ends swinging over, 8 also while it slides out, 9 and 10 being lowered.
// ---------------------------------------------------------------------------
const MTU_BR = { mid: 5.7, end: 4.3, deep: .75, z: 1.9, n: 11, open: 8 };
const MC = { al: rgba(112, 124, 80), al2: rgba(98, 110, 68), rib: rgba(68, 76, 48), worn: rgba(150, 154, 132), web: rgba(56, 62, 40), gap: rgba(30, 32, 24), pipe: rgba(120, 122, 112), ram: rgba(178, 182, 178) };
function vxMTUHull(ph = 0) {
  const V = new Vox(-3.95, 3.75, -1.75, 1.75, 2.3), cam = vxCamo([XC.g, XC.g2], .3, 341, [.7, .3]), link = xLink(ph, .14);
  for (const s of [-1, 1]) {
    V.fill(-3.1, 3.1, s < 0 ? -1.63 : 1.05, s < 0 ? -1.05 : 1.63, 0, .85, (x, y, z) => z <= .85 - Math.max(0, Math.abs(x) - 2.55) * 1.3, link);
    V.box(-3.0, 2.95, s < 0 ? -1.63 : 1.05, s < 0 ? -1.05 : 1.63, .9, 1.0, cam);
    /* fenders: fuel tanks and tool boxes; the exhaust is on the left at the back */
    for (const [a, b, h] of s > 0 ? [[-2.5, -1.5, 1.3], [-1.4, -.4, 1.3], [-.2, .8, 1.3], [1.0, 1.9, 1.2]] : [[-1.3, -.1, 1.25], [.1, 1.2, 1.25], [1.4, 2.1, 1.2]]) V.box(a, b, s < 0 ? -1.58 : 1.2, s < 0 ? -1.2 : 1.58, 1, h, (x, y) => Math.abs(x - (a + b) / 2) > (b - a) / 2 - .06 || Math.abs(x - (a + b) / 2) < .04 ? XC.dk : cam(x, y));
  }
  V.box(-3.05, 1.75, -1.08, 1.08, .2, 1.3, cam); V.slope(1.7, 3.1, -1.08, 1.08, .2, 1.75, 1.3, 3.1, .62, cam);
  /* a low closed roof where the turret was; the crew of two up front, driver left and commander right, each under a hatch with periscopes */
  V.fill(-.95, 1.35, -1.0, 1.0, 1.3, 1.55, (x, y) => Math.hypot(Math.max(0, Math.abs(x - .2) - .75), Math.max(0, Math.abs(y) - .6)) < .4, (x, y) => Math.abs(Math.hypot(x - .2, y) - .8) < .06 ? XC.dk : cam(x, y));
  for (const s of [-1, 1]) { V.cyl('z', 1.5, s * .5, 0, .33, 1.25, 1.6, XC.dk); V.cyl('z', 1.5, s * .5, 0, .24, 1.5, 1.68, XC.lt); V.box(1.84, 1.95, s * .5 - .25, s * .5 + .25, 1.25, 1.55, XC.scope); }
  /* engine deck: louvres, two access plates, exhaust */
  V.box(-2.95, -2.35, -.95, .95, 1.25, 1.4, x => (Math.floor(x * 10 + 40.01) & 1) ? VXC.black : XC.dk); V.box(-2.2, -1.1, -.95, .95, 1.28, 1.38, (x, y) => Math.abs(y) > .86 || Math.abs(x + 1.65) > .47 || Math.abs(y) < .05 ? XC.dk : cam(x, y));
  V.box(-2.7, -1.9, -1.63, -1.35, 1, 1.25, VXC.metal); KIT.stain(V, -2.4, -3.3, -1.45, .3, .9);
  /* what the bridge rides on: two guide rails with rollers, the drive chain down the middle with its motor at the front, cradles front and rear */
  for (const s of [-1, 1]) { V.box(-3.3, 3.2, s * .82 - .09, s * .82 + .09, 1.62, 1.78, x => ((x + 9) % .8) < .16 ? VXC.steel : XC.dk); for (const x of [-2.7, -.4, 2.0]) V.box(x, x + .2, s * .82 - .12, s * .82 + .12, x > 1.8 ? .8 : 1.2, 1.65, XC.dk); }
  V.box(-3.1, 2.9, -.07, .07, 1.6, 1.72, x => ((x + 9) % .2) < .1 ? VXC.steel : VXC.black); V.box(2.5, 3.0, -.42, .42, 1.15, 1.75, (x, y) => Math.abs(y) > .32 ? XC.dk : XC.box); V.cyl('y', 2.95, 0, 1.6, .18, -.12, .12, VXC.steel);
  for (const [x, w] of [[-3.45, .16], [3.1, .16]]) V.box(x, x + w, -1.15, 1.15, 1.45, 1.72, XC.dk);
  for (const s of [-1, 1]) { V.cyl('x', 0, s * .45, 1.62, .09, -2.6, -1.1, MC.pipe); V.cyl('x', 0, s * .45, 1.62, .06, -1.1, -.2, MC.ram); }   // rams that work the cradle
  /* the outrigger at the bow, folded under: a wide foot that takes the weight as the bridge goes out */
  V.box(3.15, 3.45, -1.05, 1.05, .35, .7, (x, y) => ((y + 5) % .5) < .08 ? XC.dk : XC.g2); V.box(3.4, 3.65, -.9, .9, .2, .42, VXC.metal); for (const s of [-1, 1]) V.box(2.7, 3.3, s * .75 - .08, s * .75 + .08, .62, .85, MC.pipe);
  for (const s of [-1, 1]) V.cyl('y', -3.35, 0, 1.05, .28, s < 0 ? -1.15 : .35, s < 0 ? -.35 : 1.15, VXC.drum);
  V.box(2.5, 2.65, .98, 1.2, 1.0, 1.35, VXC.lamp); V.box(2.5, 2.65, -1.2, -.98, 1.0, 1.35, VXC.black);
  KIT.cable(V, [[-2.6, 1.02], [-.8, 1.05], [1.1, 1.02], [2.1, .95]]); KIT.links(V, 2.15, -.3, .3, 1.05); KIT.line(V, -1.0, -1.05, -1.0, 1.05, .3); KIT.code(V, 2.55, -.9, .7);
  return V;
}
/* the bridge at stage k (0 to 10), its middle over the origin */
function vxMTUBridge(k = 0) {
  const B = MTU_BR, V = new Vox(-10.1, 10.1, -1.75, 1.75, 7.0), a = Math.PI * (1 - Math.min(k, B.open) / B.open), zb = k <= B.open ? B.z : k === B.open + 1 ? 1.05 : .2, top = zb + B.deep, ca = Math.cos(a), sa = Math.sin(a);
  const deck = vxCamo([MC.al, MC.al2], .5, 342, [.62, .38]), Y = [.42, 1.65], side = y => Math.abs(y) < Y[0] + .1 || Math.abs(y) > Y[1] - .1;
  /* the running surface: a kerb each side, cross ribs for the tracks to grip, worn bright where they have */
  const run = (u, y) => side(y) ? MC.rib : ((u + 40) % .4) < .1 ? (vnoise(u * 2.3, y * 3.1, 343) > .46 ? MC.worn : MC.rib) : deck(u, y);
  const under = (u, y) => side(y) ? MC.al2 : ((u + 40) % 1.05) < .16 || Math.abs(Math.abs(y) - 1.03) < .06 ? MC.al : MC.web;   // girders and cross frames, seen when an end lies upside down
  for (const s of [-1, 1]) { const y0 = s < 0 ? -Y[1] : Y[0], y1 = s < 0 ? -Y[0] : Y[1];
    V.box(-B.mid, B.mid, y0, y1, zb, top, (x, y, z) => z > top - .14 ? run(x, y) : MC.al2);
    for (const q of [-1, 1]) V.fill(q < 0 ? -10.1 : B.mid - 4.4, q < 0 ? -B.mid + 4.4 : 10.1, y0, y1, Math.max(0, top - .8), top + 4.4, (x, y, z) => { const dx = (x - q * B.mid) * q, dz = z - top, u = dx * ca + dz * sa, w = -dx * sa + dz * ca; return u >= .04 && u <= B.end && w <= 0 && w >= -B.deep + u / B.end * (B.deep - .16); },
      (x, y, z) => { const dx = (x - q * B.mid) * q, dz = z - top, u = dx * ca + dz * sa, w = -dx * sa + dz * ca; return w > -.14 ? run(u + B.mid, y) : u > B.end - .25 ? MC.rib : side(y) && ((u + 40) % .7) < .1 ? MC.rib : u < .3 ? MC.pipe : under(u, y); });
  }
  /* the mud it was last laid in, on the tips and along the wheel lines; a tactical number on the left treadway; red and white ends so a driver can find the edge at night */
  for (const q of [-1, 1]) { const x = k === 0 ? q * 1.9 : k >= B.open ? q * 9.7 : 0; if (x) for (const s of [-1, 1]) { KIT.stain(V, x - q * .2, x - q * 1.4, s * 1.03, .5, .45); if (k >= B.open) for (const y of [Y[0] + .1, Y[1] - .15]) V.box(q * 9.7 - .15, q * 9.7 + .15, s * y - .06, s * y + .06, zb + .3, zb + .62, s * q > 0 ? XC.red : VXC.white); } }
  KIT.code(V, -.7, -1.3, .8); for (const x of [-4.4, -2, 2.6, 4.6]) for (const s of [-1, 1]) KIT.line(V, x, s * .55, x, s * 1.5, .18);
  /* cross ties between the treadways, the hinges, and the chain the vehicle pushes it out by */
  for (const x of [-5.2, -3.1, -1, 1, 3.1, 5.2]) V.box(x - .09, x + .09, -Y[0], Y[0], zb + .1, zb + .34, MC.rib);
  V.box(-5.2, 5.2, -.05, .05, zb + .1, zb + .22, x => ((x + 9) % .2) < .1 ? VXC.steel : VXC.black);
  for (const q of [-1, 1]) for (const s of [-1, 1]) { V.cyl('y', q * B.mid, 0, top - .02, .13, s < 0 ? -Y[1] : Y[0], s < 0 ? -Y[0] : Y[1], VXC.metal); const y = s * .52; if (k > 0 && k < B.open) V.fill(-6.2, 6.2, y - .07, y + .07, top, top + 1.7, (x, _, z) => { const dx = (x - q * B.mid) * q, px = -1.7 * (1 - 0), t = clamp(((dx - px) * (1.5 * ca - px) + (z - top) * 1.5 * sa) / ((1.5 * ca - px) ** 2 + (1.5 * sa) ** 2 || 1), 0, 1); return Math.hypot(dx - px - t * (1.5 * ca - px), z - top - t * 1.5 * sa) < .08; }, MC.ram); }   // the rams that swing the ends over
  return V;
}
function mtuInstall() {
  const S = SPR, both = () => vxJoin(vxMTUHull(), vxMTUBridge(0), 0), O = { n: 64 };
  Object.assign(S.mtu, { hull: vxSet(p => vxJoin(vxMTUHull(p), vxMTUBridge(0), 0), 3, O), tur: undefined, tox: 0, wreck: ruinSet(both, { kind: 'track' }), wreckTur: undefined });
  Object.assign(S.mtuE, S.mtu, { hull: vxSet(vxMTUHull, 3, O), wreck: ruinSet(vxMTUHull, { kind: 'track' }) });
  S.mtuBr = vxSet(p => vxMTUBridge(Math.round(p * MTU_BR.n)), MTU_BR.n, O); S.mtuBr.wreck = ruinSet(vxMTUBroken, { kind: 'bridge' }, O);
}
/* dropped before it was across: one treadway snapped and swung aside, the other torn at the end, the ties between them gone where it broke */
function vxMTUBroken() {
  const A = vxMTUBridge(MTU_BR.n - 1), V = new Vox(-10.1, 10.4, -3.2, 2.6, 2), r = VX_RES, H = (x, y) => vnoise(x * 2.3, y * 2.3, 347);
  for (let k = 0; k < Math.min(A.nz, V.nz); k++) for (let j = 0; j < A.ny; j++) for (let i = 0; i < A.nx; i++) { const c = A.c[(k * A.ny + j) * A.nx + i]; if (!c) continue; let x = A.x0 + (i + .5) * r, y = A.y0 + (j + .5) * r; const left = y < 0, cut = left ? 2.1 + (H(1, y) - .5) * 1.3 : 7.6 + (H(3, y) - .5) * 1.5;
    if (Math.abs(x - cut) < .22) continue; if (Math.abs(y) < .4 && x > 1.2) continue; if (x > cut) { const d = x - cut; if (left) { y -= d * .2; x += .25; } else if (d > 1.1) continue; }
    const X = Math.floor((x - V.x0) / r), Y = Math.floor((y - V.y0) / r); if (X >= 0 && X < V.nx && Y >= 0 && Y < V.ny) V.c[(k * V.ny + Y) * V.nx + X] = c; }
  return V.box(7.3, 9.6, 1.9, 2.4, 0, .4, MC.al2).box(2.0, 2.9, .5, .75, 0, .5, VXC.steel);
}
/* how the bridge looks at this moment of the laying */
const mtuFrame = M => M.st === 'lower' ? M.w < .35 ? MTU_BR.open : M.w < .75 ? MTU_BR.open + 1 : MTU_BR.open + 2 : Math.round(M.u * MTU_BR.open);
/* on the ground, under everything that drives over it: the track to the river, the bridge once it is down, or what is left of it */
function drawMtuGround(c) {
  const Q = G && G.mtu; if (!Q) return; const S = Q.site, D = (x, y, a, set, f) => { drawRotSh(c, set, x / 2 + 1, y / 2 + 1, a, f); drawRot(c, set, x / 2, y / 2, a, f); };
  if (S && !S.ditch && S.by) { const p = S.done ? 1 : clamp((S.by.d - S.from) / S.way, 0, 1); if (p > 0) drawMtuRuts(c, S, p); }
  if (S && S.done && S.ditch) drawDitch(c, S.ditch);   // the ditch stays, under the bridge
  if (S && S.done) D(S.x, S.y, S.ang, SPR.mtuBr, MTU_BR.n - 1); if (Q.broken) { const b = Q.broken; drawRot(c, SPR.mtuBr.wreck, b.x / 2, b.y / 2, b.ang, wreckLook(b)); }
}
/* the ground it has torn up between the road and the bridge: two ruts with crushed earth between them */
function drawMtuRuts(c, S, p) {
  if (!S.ruts) { S.ruts = []; let s = 0; const V = S.via, near = (x, y) => { for (let i = 0; i < BASE_PATHS; i++) if (nearestOnPath(PATHS[i], x, y).d < 16) return true; return false; };   // worked out once: where they lie, clear of the roads and of the bridge
    for (let k = 1; k < V.length; k++) { const [xa, ya] = V[k - 1], [xb, yb] = V[k], L = dist(xa, ya, xb, yb), n = Math.max(1, Math.round(L / 10)); for (let q = 0; q < n; q++, s += L / n) { const x0 = lerp(xa, xb, q / n) / 2, y0 = lerp(ya, yb, q / n) / 2, x1 = lerp(xa, xb, (q + 1) / n) / 2, y1 = lerp(ya, yb, (q + 1) / n) / 2, x = x0 + x1, y = y0 + y1; if (dist(x, y, S.x, S.y) < 52 || near(x, y)) continue; const l = Math.hypot(x1 - x0, y1 - y0) || 1; S.ruts.push([s, x0, y0, x1, y1, -(y1 - y0) / l, (x1 - x0) / l, hash2(Math.round(x), Math.round(y), 91)]); } } }
  for (const [s, x0, y0, x1, y1, nx, ny, h] of S.ruts) { if (s > S.way * p) return;
    for (const o of [-1.5, -.5, .5, 1.5]) if (h * 7 % 1 < .8 - Math.abs(o) * .1) pline(c, x0 + nx * (o + h - .5), y0 + ny * (o + h - .5), x1 + nx * o, y1 + ny * o, 'rgba(96,78,52,.3)');
    for (const m of [-3.9, 3.9]) for (const o of [-.9, 0, .9]) pline(c, x0 + nx * (m + o), y0 + ny * (m + o), x1 + nx * (m + o), y1 + ny * (m + o), o ? 'rgba(86,68,46,.6)' : 'rgba(54,42,30,.75)'); }
}
/* while it is being laid, over the vehicle */
function drawMtuLaying(c, e) {
  const M = e.mtu; if (!M || !e.empty || M.S.done) return; const s = mtuSlid(M), x = (e.x + Math.cos(e.ang) * s) / 2, y = (e.y + Math.sin(e.ang) * s) / 2, f = mtuFrame(M), h = f > MTU_BR.open ? 1 : 1.6;
  drawRotSh(c, SPR.mtuBr, x + h, y + h, e.ang, f); drawRot(c, SPR.mtuBr, x, y, e.ang, f);
}
