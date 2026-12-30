// ---------------------------------------------------------------------------
// BLOCK MODELS, aircraft (23 Dec 2026). See 02v_voxel.js for the tools. Aircraft have never been at the tanks' scale (a
// B-52 would cover half the map), so these are measured in art pixels, nose to the right, middle at 0, 0: each fills the
// same frame as the sprite it replaces, and rotors, propellers, wing cuts and shadows still fit. Helicopters are the exception
// (23 Dec): they stand beside the vehicles, so the last number in the constructor brings each up to its true length.
// ---------------------------------------------------------------------------
class Air {
  constructor(w, h, top = 12, y0 = 99, k = 1, size = 1) { const K = this.K = VX_PPM / size; this.Y = y => Math.abs(y) <= y0 ? y : Math.sign(y) * (y0 + (Math.abs(y) - y0) * k); this.V = new Vox(-w / 2 / K, w / 2 / K, -h / 2 / K, h / 2 / K, top / K); }
/* true proportions (29 Dec 2026, James): a model is drawn as it always was, then stretched to the real thing's measurements by BEND (02za_true.js) */
  bend(k) {
    const V = this.V, u = AIR_UP[k] || 1, B = BEND[k] || (u === 1 ? null : { x: SAME, y: SAME }); if (!B) return this; this.K /= u;   /* the whole drawing larger, its details with it */
    const by = P => P.map(p => p.map(v => v * u)), X = bendMap(by(B.x)), Y = bendMap(by(B.y), true), w = Y.to(V.ny * VX_RES / 2 * u) + .3;
    this.V = new Vox(Math.min(-1, X.to(V.x0 * u) - .3), Math.max(1, X.to((V.x0 + V.nx * VX_RES) * u) + .3), -w, w, V.nz * VX_RES * u); this.B = { X, Y }; return this;
  }
  /* a part from a to b, in metres: where it goes, and the way back from there to where it was drawn. Anything under .9 m is moved whole, never thinned */
  side(M, a, b) { const A = M.to(a), Z = M.to(b), w = b - a; if (w < .9 && Z - A < w) { const d = (A + Z - a - b) / 2; return [a + d, b + d, v => v - d]; } return [A, Z, M.back]; }
  /* what f draws about x, y keeps its shape and only moves: a man, a star, a roundel */
  still(x, y, f) {
    const B = this.B; if (!B) return f(); const by = (M, v) => { const d = M.to(v) - v; return { to: q => q + d, back: q => q - d }; };
    this.B = { X: by(B.X, x / this.K), Y: by(B.Y, y / this.K) }; try { return f(); } finally { this.B = B; }
  }
  fill(x0, x1, y0, y1, z0, z1, t, col) {
    const K = this.K, f = typeof col === 'function'; let X0 = x0 / K, X1 = x1 / K, Y0 = y0 / K, Y1 = y1 / K, T = t && ((x, y, z) => t(x * K, y * K, z * K)), q = f && ((x, y, z) => col(x * K, y * K, z * K));
    if (this.B) { let ix, iy; [X0, X1, ix] = this.side(this.B.X, X0, X1); [Y0, Y1, iy] = this.side(this.B.Y, Y0, Y1); T = t && ((x, y, z) => t(ix(x) * K, iy(y) * K, z * K)); q = f && ((x, y, z) => col(ix(x) * K, iy(y) * K, z * K)); }
    if (f) q.flat = col.length < 3; this.V.fill(X0, X1, Y0, Y1, z0 / K, z1 / K, T, f ? q : col); return this;
  }
  box(x0, x1, y0, y1, z0, z1, col) { return this.fill(x0, x1, y0, y1, z0, z1, null, col); }
  /* a box that is never thinner than one block, for gun barrels and struts that would fall between two blocks and vanish */
  bar(x0, x1, y0, y1, z0, z1, col) { const m = VX_RES * this.K * 1.01, w = (a, b) => b - a < m ? [(a + b - m) / 2, (a + b + m) / 2] : [a, b]; return this.box(...w(x0, x1), ...w(y0, y1), ...w(z0, z1), col); }
  /* y0 and k in the constructor pull everything beyond y0 inward, for the true span without redrawing the wing: Y() */
  /* a rounded body through stations [x, half width, bottom, top] */
  body(S, col, y0 = 0, p = 2) {
    const cut = x => { let i = 0; while (i < S.length - 2 && x > S[i + 1][0]) i++; const a = S[i], b = S[i + 1], t = clamp((x - a[0]) / (b[0] - a[0] || 1), 0, 1); return [lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t)]; }, w = Math.max(...S.map(s => s[1])), z1 = Math.max(...S.map(s => s[3]));
    /* how far the body reaches above and below its middle, worked out once for each upright column of blocks */
    const r = VX_RES * this.K, X0 = S[0][0] - r, Y0 = y0 - w - r, n = Math.ceil((S[S.length - 1][0] - X0) / r) + 2, mid = new Float64Array(n * (Math.ceil((2 * w + r) / r) + 2)), half = new Float64Array(mid.length).fill(-2);
    return this.fill(S[0][0], S[S.length - 1][0], y0 - w, y0 + w, 0, z1, (x, y, z) => {
      const o = Math.floor((y - Y0) / r + 1e-6) * n + Math.floor((x - X0) / r + 1e-6);
      if (half[o] === -2) { const [hw, b, t] = cut(x), q = 1 - Math.abs((y - y0) / hw) ** p; mid[o] = (b + t) / 2; half[o] = hw > .05 && q >= 0 ? Math.abs((t - b) / 2 || 1) * q ** (1 / p) : -1; }
      return Math.abs(z - mid[o]) <= half[o];
    }, col);
  }
  /* the same body on both sides */
  pair(y, S, col, p) { y = this.Y(y); return this.body(S, col, y, p).body(S, col, -y, p); }
  /* a flat surface given for the right side, y positive, and mirrored; dihedral: height gained toward the tip */
  wing(P, z, th, col, up = 0) {
    for (const s of [-1, 1]) { const Q = P.map(([x, y]) => [x, this.Y(y) * s]), xs = Q.map(q => q[0]), ys = Q.map(q => q[1]), inside = this.B ? (x, y) => inPoly(x, y, Q) : this.V.outline(Q, this.K); this.fill(Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys), z, z + th + Math.abs(up) * 99, (x, y, k) => { const q = Math.abs(y) * up; return k >= z + q && k <= z + q + th && inside(x, y); }, col); } return this;
  }
  /* an upright fin: leading and trailing edge at the root, then at the tip; cant leans it outward */
  fin(a, b, c, d, y, z0, z1, col, cant = 0, th = .75) { y = this.Y(y); return this.fill(Math.min(b, d), Math.max(a, c), y - th - Math.abs(cant), y + th + Math.abs(cant), z0, z1, (x, Y, z) => { const t = (z - z0) / (z1 - z0); return x <= lerp(a, c, t) && x >= lerp(b, d, t) && Math.abs(Y - y - cant * t) <= th / 2 + .1; }, col); }
  fins(a, b, c, d, y, z0, z1, col, cant = 0) { return this.fin(a, b, c, d, y, z0, z1, col, cant).fin(a, b, c, d, -y, z0, z1, col, -cant); }
  dome(x, y, rx, ry, z0, z1, col) { return this.fill(x - rx, x + rx, y - ry, y + ry, z0, z1, (a, b, z) => { const q = ((a - x) / rx) ** 2 + ((b - y) / ry) ** 2; return q <= 1 && z <= z0 + (z1 - z0) * Math.sqrt(1 - q); }, col); }
  /* canopy with a frame every f pixels and a glint along its left */
  glass(x0, x1, hw, z0, z1, f = 0, fr = AIRC.dk) {
    const m = (x0 + x1) / 2, l = (x1 - x0) / 2, in0 = (this.men || []).filter(q => q[0] > x0 && q[0] < x1); this.dome(m, 0, l, hw, z0, z1, (x, y) => f && ((x - x0) % f) < .4 ? fr : y < -hw * .15 && y > -hw * .6 && x > m - l * .4 && x < m + l * .55 ? AIRC.glint : AIRC.glass);
    if (in0.length) { this.men = []; for (const q of in0) this.airman(...q); } return this;   /* crew put in before their canopy went on */
  }
  /* paint over whatever is on top there: f(x, y, colour now) gives the new colour or 0 */
  paint(x0, x1, y0, y1, f) {
    if (this.V.q) { const M = this.B; this.V.q.push(() => { const now = this.B; this.B = M; try { this.paint(x0, x1, y0, y1, f); } finally { this.B = now; } }); return this; }   // with the map in force now: still() changes it
    const V = this.V, K = this.K, r = VX_RES, B = V.c, M = this.B, tx = a => M ? M.X.to(a / K) : a / K, ty = a => M ? M.Y.to(a / K) : a / K, lo = (v, o) => Math.max(0, Math.floor((v - o) / r) - 1), hi = (v, o, n) => Math.min(n, Math.ceil((v - o) / r) + 1), i0 = lo(tx(x0), V.x0), i1 = hi(tx(x1), V.x0, V.nx), j0 = lo(ty(y0), V.y0), j1 = hi(ty(y1), V.y0, V.ny);
    for (let j = j0; j < j1; j++) { const w = V.y0 + (j + .5) * r, y = (M ? M.Y.back(w) : w) * K; if (y < y0 || y > y1) continue; for (let i = i0; i < i1; i++) { const v = V.x0 + (i + .5) * r, x = (M ? M.X.back(v) : v) * K; if (x < x0 || x > x1) continue;
      for (let k = V.nz - 1; k >= 0; k--) { const o = (k * V.ny + j) * V.nx + i, c = B[o]; if (c) { const n = f(x, y, c); if (n) B[o] = n; break; } } } } return this;
  }
  /* a seam on both sides, w wide */
  seam(x0, y0, x1, y1, q = .22, w = .32, both = true) { y0 = this.Y(y0); y1 = this.Y(y1); const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1; for (const s of both ? [-1, 1] : [1]) this.paint(Math.min(x0, x1) - w, Math.max(x0, x1) + w, Math.min(y0 * s, y1 * s) - w, Math.max(y0 * s, y1 * s) + w, (x, y, c) => Math.abs((x - x0) * dy - (y * s - y0) * dx) / L <= w / 2 + .06 ? cdark(c, q) : 0); return this; }
  star(x, y, r, edge = AIRC.white) { y = this.Y(y); return this.still(x, y, () => this.paint(x - r * 1.5, x + r * 1.5, y - r * 1.5, y + r * 1.5, (X, Y) => { const a = Math.atan2(Y - y, X - x), d = Math.hypot(X - x, Y - y), q = Math.abs(((a / TAU * 5 % 1) + 1) % 1 - .5) * 2, R = r * (.42 + .58 * q ** 1.5); return d <= R ? AIRC.red : d <= R + .3 && edge ? edge : 0; })); }
  stars(x, y, r, e) { return this.star(x, y, r, e).star(x, -y, r, e); }
  /* the US star and bars on the left wing, low visibility: one shade darker than the paint */
  usaf(x, y, r, col) { y = this.Y(y); return this.still(x, -y, () => this.paint(x - r, x + r, -y - r * 2.2, -y + r * 2.2, (X, Y, c) => { const d = Math.hypot(X - x, Y + y); return d <= r && d > r * .5 || (Math.abs(X - x) < r * .36 && Math.abs(Y + y) < r * 2.1 && d > r) ? col || cdark(c, .34) : 0; })); }
  /* a roundel on both wings: rings of [radius, colour], smallest first */
  round(x, y, R) { y = this.Y(y); const r = R[R.length - 1][0]; for (const s of [-1, 1]) this.still(x, y * s, () => this.paint(x - r, x + r, y * s - r, y * s + r, (X, Y) => { const d = Math.hypot(X - x, Y - y * s), q = R.find(k => d <= k[0]); return q ? q[1] : 0; })); return this; }
  /* soot, oil and gun gas trailing back from x0 to x1 on both sides, strongest at x0 */
  soot(x0, x1, y, w, k = .5, both = true) { y = this.Y(y); for (const s of both && y ? [-1, 1] : [1]) this.paint(Math.min(x0, x1), Math.max(x0, x1), y * s - w, y * s + w, (X, Y, c) => { const t = Math.abs(X - x0) / Math.abs(x1 - x0), q = (1 - t) * (1 - (Math.abs(Y - y * s) / w) ** 2 * .8) * (.45 + vnoise(X * .5, Y * 1.8 + 60, 24)); return q > .08 && !AIR_KEEP.has(c) ? cmix(c, KITC.soot, Math.min(.8, q * k)) : 0; }); return this; }
  /* an access door or panel: its outline a shade darker, both sides */
  door(x0, x1, y0, y1, q = .24, both = true) { return this.seam(x0, y0, x1, y0, q, .3, both).seam(x0, y1, x1, y1, q, .3, both).seam(x0, y0, x0, y1, q, .3, both).seam(x1, y0, x1, y1, q, .3, both); }
  /* wing-tip lamps: red on the left, green on the right */
  nav(x, y) { y = this.Y(y); for (const s of [-1, 1]) this.still(x, y * s, () => this.paint(x - .32, x + .32, y * s - .32, y * s + .32, () => s < 0 ? rgba(214, 62, 50) : rgba(66, 176, 110))); return this; }
  /* the pale strips that glow for a wingman at night */
  glow(x0, x1, y, w = .22) { return this.paint(x0, x1, -y - w, -y + w, () => AIR_GLOW).paint(x0, x1, y - w, y + w, () => AIR_GLOW); }
  /* a flying helmet seen through the canopy */
  crew(x, y, r = .5, col = rgba(176, 180, 168), on = 1.2) { if (vxClose()) return this.airman(y && this.K < VX_PPM ? x + on : x, y, r * (lum(col) > .6 ? 1.45 : 1.2), col); return this.still(x, y, () => this.paint(x - r * 2, x + r * 2, y - r * 2, y + r * 2, (X, Y) => { const d = Math.hypot(X - x, Y - y); return d <= r ? col : d <= r * 1.7 && X < x + r * .4 ? rgba(52, 62, 50) : 0; })); }
  /* the same man at the closest zoom: his seat, his shoulders with the harness over them, and a flying helmet with its dark visor, a
     coloured stripe and the oxygen hose. A bare head or a cloth cap (a transport's crew) has headphones instead */
  airman(x, y, r, col) {
    (this.men || (this.men = [])).push([x, y, r, col]); const jet = lum(col) > .6, S = rgba(70, 80, 58), H = rgba(196, 190, 160), D = rgba(24, 27, 28);
    return this.still(x, y, () => this.paint(x - r * 2.3, x + r * 2, y - r * 1.9, y + r * 1.9, (X, Y, k) => {
      const u = (X - x) / r, v = (Y - y) / r, d = Math.hypot(u, v);
      if (d <= 1) { if (d > .84) return cdark(col, .4); if (jet && u > .3) return u < .42 ? cdark(col, .3) : v < -.1 && v > -.5 && u < .75 ? rgba(150, 186, 200) : rgba(30, 40, 52); if (!jet && Math.abs(v) > .66 && Math.abs(u) < .34) return D; if (!jet && Math.abs(u) < .13) return D; if (jet && Math.abs(v) < .16) return rgba(178, 62, 48); return u + v < -.5 ? clight(col, .2) : u + v > .5 ? cdark(col, .16) : col; }
      if (jet && u > .8 && u < 1.9 && Math.abs(v - (u - .8) * .4) < .16) return rgba(58, 66, 62);
      const w = ((u + .35) / .85) ** 2 + (v / 1.65) ** 2; if (w <= 1) return Math.abs(Math.abs(v) - .75) < .17 ? H : w > .8 ? cdark(S, .3) : S;
      return u < -1 && u > -1.75 && Math.abs(v) < 1.15 ? u < -1.55 && jet && Math.abs(Math.abs(v) - .5) < .25 ? rgba(206, 178, 60) : D : 0;
    }));
  }
  /* "keep off" lines along a wing's hinge, broken */
  dash(x0, y0, x1, y1, col) { y0 = this.Y(y0); y1 = this.Y(y1); const L = Math.hypot(x1 - x0, y1 - y0); for (const s of [-1, 1]) for (let q = 0; q < L; q += 1.6) { const X = lerp(x0, x1, q / L), Y = lerp(y0, y1, q / L) * s; this.paint(X - .3, X + .3, Y - .45, Y + .45, (x, y, c) => cmix(c, col, .45)); } return this; }
  /* bombs, tanks, pods and missiles under both wings, x at the tail */
  stores(x, y, l, r, col, z = .6) { return this.pair(y, [[x, r * .4, z, z + r], [x + l * .15, r, z, z + r * 2], [x + l * .8, r, z, z + r * 2], [x + l, .15, z + r, z + r + .2]], col); }
}
const AIRC = { navy: rgba(40, 60, 120), dk: rgba(34, 36, 38), black: rgba(24, 25, 28), glass: rgba(58, 92, 112), glint: rgba(152, 198, 214), white: rgba(226, 226, 218), red: rgba(204, 42, 34), steel: rgba(112, 116, 118), burn: rgba(84, 72, 62), burnD: rgba(40, 34, 30), miss: rgba(214, 214, 204), hub: rgba(58, 60, 58), tan: rgba(160, 128, 84), seaG: rgba(86, 98, 58), seaD: rgba(52, 66, 42) };
const AIR_GLOW = rgba(196, 204, 148), AIR_KEEP = new Set([AIRC.glass, AIRC.glint, AIRC.black, AIRC.red]);
/* patches of paint: colours with the share of each, scale and seed */
const airCamo = (cols, w, sc, seed) => (x, y) => { const n = vnoise(x * sc + 50, y * sc + 50, seed) * .8 + vnoise(x * sc * 2.6, y * sc * 2.6, seed + 1) * .2; let a = 0; for (let i = 0; i < cols.length; i++) { a += w[i]; if (n < a) return cols[i]; } return cols[cols.length - 1]; };
/* one grey with faint weathering and panels a shade apart */
const airGrey = (c, seed, px = 6, py = 4) => (x, y) => { const h = hash2(Math.floor((x + 90) / px), Math.floor((y + 90) / py), seed), n = vnoise(x * .3 + 9, y * .3 + 9, seed); return h > .78 ? cdark(c, .06) : h < .16 ? clight(c, .05) : n > .72 ? cdark(c, .05) : c; };
const airEuro = () => airCamo([rgba(76, 90, 66), rgba(56, 74, 50), rgba(86, 92, 86)], [.36, .24, .4], .15, 4), airSea = s => airCamo([AIRC.seaD, AIRC.seaG, AIRC.tan], [.38, .2, .42], .14, s);
/* an open jet pipe: a dark mouth in a ring of burnt metal, facing back */
function airPipe(A, x, y, z, r, l = 2.4) { for (const s of y ? [-1, 1] : [1]) (A.V.pipes = A.V.pipes || []).push(A.B ? [A.B.X.to((x - l) / A.K) * VX_PPM, A.B.Y.to(y * s / A.K) * VX_PPM, r * VX_PPM / A.K] : [x - l, y * s, r]); for (const s of y ? [-1, 1] : [1]) A.fill(x - l, x + .4, y * s - r, y * s + r, z - r, z + r, (a, b, c) => Math.hypot(b - y * s, c - z) <= r * (1 - (x - a) / l * .16), (a) => a < x - l + .5 ? AIRC.burnD : (Math.floor((x - a) * 1.6) & 1) ? AIRC.burn : AIRC.steel); return A; }
// ---- NATO strike aircraft ----
function airA10() {
  const A = new Air(44, 48, 12).bend('a10'), c = airEuro(), d = rgba(62, 68, 62);
  A.body([[-19.9, .4, 3, 4.4], [-19, 1.15, 2.6, 4.6], [-14.3, 1.25, 2.2, 4.8], [-10.6, 1.6, 1.6, 5], [-6, 1.9, 1, 5], [14.6, 1.95, .8, 4.8], [17.9, 1.75, .9, 4.2], [20.1, 1.2, 1.2, 3.4], [21.2, .5, 1.7, 2.8]], c).body([[19.5, .45, 1.1, 2], [21.8, .45, 1.1, 2]], AIRC.steel);   // fuselage; the GAU-8's muzzle, left of the nose wheel
  A.wing([[4.9, 0], [4.9, 8], [3, 21.8], [2, 23.2], [-1.7, 23.2], [-2.9, 8], [-2.9, 0]], 2, .8, c).wing([[3, 22.2], [2, 23.4], [-1.8, 23.4], [-1.7, 22.2]], 1.5, 1.4, d);   // straight wing, drooped tips
  A.pair(7, [[-2.5, .4, 1, 2], [-.6, .9, .6, 3.2], [5.4, .9, .6, 3], [6.9, .35, 1.2, 2.2]], c);   // wheel pods
  A.pair(4, [[-11.7, 1.1, 4.6, 7.4], [-9.4, 1.8, 4, 8], [-3.2, 1.8, 4, 8]], airGrey(rgba(92, 98, 90), 3)); for (const s of [-1, 1]) A.fill(-3.5, -2.8, s * 4 - 1.5, s * 4 + 1.5, 4.4, 7.6, (x, y, z) => Math.hypot(y - s * 4, z - 6) < 1.5, AIRC.black).box(-12.1, -11.4, s * 4 - .9, s * 4 + .9, 5, 7, AIRC.burnD);   // TF34s on the shoulders
  A.wing([[-14.5, 0], [-14.5, 7.8], [-19.2, 7.6], [-19.3, 0]], 4.4, .7, c).fins(-13.8, -19.4, -15.4, -19.6, 7.8, 2.6, 10.6, d);   // twin fins on the tail's tips
  A.glass(9.6, 15.2, 1.35, 3.8, 6.6, 2.7); for (const y of [10.8, 13.4, 16, 18.6]) A.stores(-1.9, y, y === 13.4 ? 7 : 5.6, .55, y > 15 ? AIRC.miss : rgba(70, 78, 62), .4);
  A.soot(20, 9, 0, 1.3, .7).soot(-11.4, -19, 4, 1.6, .5).door(-7.4, -5.4, 3, 5).door(5.6, 8.4, .5, 1.6).seam(-3.4, 0, -3.4, 2).seam(-9.6, 0, -9.6, 1.6).crew(11.6, 0).nav(.6, 23).glow(-14, -11.6, 1).dash(-.6, 3.4, -.7, 11, rgba(120, 128, 116)).box(-4.6, -2.4, -.12, .12, 5, 5.9, AIRC.dk);
  return A.seam(-.8, 2.6, -.6, 22).seam(-.7, 13, -2.4, 13).seam(3.8, 3, 3.8, 8).seam(-17.8, 1, -17.8, 7.2).usaf(1.2, 18.8, 1.2).V;
}
/* sw: 0 wings forward (16 degrees), 1 swept right back (72.5). The outer wing turns on its pivot in the glove */
const F111_PIVOT = [3, 5], f111Wing = sw => { const a = (sw * 56.5) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a); return [[3.6, 3.4], [4.6, 5], [.4, 22.6], [-2.6, 22.6], [-5.4, 5], [-4.6, 3.2]].map(([x, y]) => { const X = x - F111_PIVOT[0], Y = y - F111_PIVOT[1]; return [F111_PIVOT[0] + X * ca - Y * sa, F111_PIVOT[1] + X * sa + Y * ca]; }); };
const airF111 = (sw = .55) => () => {
  const A = new Air(50, 58, 11).bend('f111'), c = airSea(31), W = f111Wing(sw), a = sw * 56.5 * Math.PI / 180, at = (x, y) => [F111_PIVOT[0] + x * Math.cos(a) - y * Math.sin(a), F111_PIVOT[1] + x * Math.sin(a) + y * Math.cos(a)];   // at: a place on the wing, measured from its pivot
  A.body([[-19, 2.6, 1.4, 4], [-8, 3.8, 1, 4.6], [4, 3.6, .8, 4.8], [11, 2.2, 1, 4.6], [17, 1.6, 1.2, 4], [23.6, .2, 2, 2.6]], c, 0, 2.6).paint(17.2, 24, -2, 2, () => rgba(38, 38, 38)).body([[23, .2, 2.1, 2.5], [24.6, .2, 2.1, 2.5]], AIRC.dk);
  A.wing([[12.5, 1.6], [4, 4.6], [-2, 5], [-2, 1]], 2.6, .9, c).wing(W, 3, .7, c);   // glove, then the wing
  A.wing([[-11, 3], [-19.5, 10], [-23, 10], [-20.4, 2.4]], 2.4, .6, c).fin(-8.6, -19.4, -18, -23, 0, 4, 10.4, c);
  airPipe(A, -18.6, 1.7, 2.7, 1.45, 3.4); A.glass(9.6, 15.6, 1.5, 3.6, 5.8, 3).box(9.6, 15.2, -.15, .15, 5, 5.85, c);   // two men side by side
  for (const s of [-1, 1]) A.fill(4.4, 6.2, s * 3.6 - 1, s * 3.6 + 1, 1.4, 3.8, null, AIRC.black);
  for (const v of [5, 9]) { const [x, y] = at(0, v); A.stores(x - 3, y, 6, .5, rgba(74, 80, 60), 1.6); }   // the pylons turn so the bombs always point ahead
  A.crew(11, -.7).crew(11, .7).soot(-14, -19, 1.7, 1.5, .5).door(-1.6, 1.6, 1.4, 3).door(6.4, 8.4, .5, 1.6).seam(-11.4, 0, -11.4, 3).nav(...at(-3, 17.4)).glow(-13, -9.6, 3.1).glow(17, 18.6, .9);
  return A.seam(...at(-5, .6), ...at(-3.6, 12)).seam(...at(.8, 1), ...at(-2.4, 16.4), .14).seam(4, 1, 4, 3.4).seam(-6, 1, -6, 3.6).seam(-15.8, 3, -20.6, 9.4).usaf(...at(-1.6, 12.4), 1).V;
};
const airF4 = (grey) => () => {   // Phantom: cranked wing, drooped tailplane, long humped back
  const A = new Air(46, grey ? 40 : 32, 12, 4, grey ? .84 : 1).bend(grey ? 'phantom' : 'f4'), H = grey ? 1.18 : 1, c = grey ? airGrey(rgba(164, 172, 182), 12) : airEuro(), d = grey ? rgba(126, 134, 146) : rgba(70, 76, 70);
  A.body([[-13.4, 2.1, 1.8, 4], [-8, 3, 1, 5], [6.4, 3.2, .8, 5.4], [9.3, 1.95, 1, 5.4], [15.5, 1.4, 1.2, 4.4], [18, 1, 1.6, 3.6], [20.4, .4, 2, 2.8], [21.6, .15, 2.1, 2.5]], c, 0, 2.5).body([[-22, .4, 3.4, 4.4], [-18, .9, 3, 5], [-12.4, 1.7, 2.6, 5.2]], d).paint(18.4, 22, -2, 2, () => grey ? rgba(60, 64, 70) : AIRC.black);
  for (const s of [-1, 1]) A.box(6.6, 7.6, s * 2.6 - .7, s * 2.6 + .7, 1.4, 4.6, AIRC.black);
  A.wing([[4.4, 3], [-3.4, 10.2 * H], [-2.7, 10.2 * H], [-7.5, 14.4 * H], [-10.8, 14.4 * H], [-8.5, 2.4]], 1.8, .7, c).wing([[-2.7, 10.2 * H], [-7.5, 14.4 * H], [-10.8, 14.4 * H], [-10, 10.2 * H]], 2.4, .7, d);   // the tips turn up
  A.wing([[-15.3, .9], [-20, 6.2 * H], [-21.8, 6 * H], [-21, .7]], 2.4, .6, d).fin(-11.4, -20, -19.8, -22.4, 0, 4.8, 10.6, d); airPipe(A, -12.8, 1.2, 2.6, 1.1, 2.4);
  A.glass(8.6, 15.4, 1.1, 4, 6.4, 2.3).stores(-6, 6.6, 8.6, .8, grey ? c : rgba(68, 74, 66), .4); if (!grey) A.stores(-3.6, 4.4, 6.6, .4, AIRC.miss, .3).stores(-7, 9, 6, .45, AIRC.miss, .4);   // Weasel: Shrikes and HARMs
  A.seam(-6.8, 3, -8.6, 13 * H).seam(1.6, 3.6, -5, 10.8 * H, .14).seam(1, .6, 1, 3).seam(-5, .6, -5, 3);
  A.crew(13, 0).crew(10.4, 0).soot(-10, -15, 1.4, 1.6, .55).soot(-15, -22, 0, 1.2, .4).door(4.4, 7.4, 1.4, 2.6).door(-3, -.4, .5, 1.6).nav(-9.6, 14 * H).dash(-1.6, 3.4, -4.6, 9.6 * H, cdark(d, .2)).glow(-1, 2, 2.8);
  return (grey ? A.round(-4.4, 8.3 * H, [[.5, AIRC.red], [1.1, AIRC.navy]]) : A.usaf(-5, 9, .9)).V;
};
function airF104() {   // a long dart, tiny straight wings, T-tail; Luftwaffe grey and green
  const A = new Air(46, 24, 12).bend('f104'), c = airCamo([rgba(98, 106, 108), rgba(60, 74, 54)], [.5, .5], .17, 52), L = rgba(186, 190, 190);
  A.body([[-19, 1.6, 1.4, 4.6], [-10, 2, 1, 5], [2, 2.1, .9, 5], [9, 1.6, 1, 4.6], [15, 1.1, 1.3, 3.8], [20, .4, 2, 3], [22.4, .15, 2.4, 2.7]], c).pair(1.9, [[-6, .3, 2, 4], [0, .9, 1.5, 4.4], [4.4, .9, 1.6, 4.4]], c); for (const s of [-1, 1]) A.box(4, 5, s * 2 - .7, s * 2 + .7, 2, 4, AIRC.black);
  A.wing([[1.6, 1.6], [-1.4, 9], [-4.6, 9], [-5.6, 1.6]], 2.2, .5, c).stores(-6.4, 9.6, 11, .85, L, 1.6);   // tip tanks
  A.fin(-9.6, -18, -15.6, -20.6, 0, 4.4, 10.6, c).wing([[-15.2, 0], [-17.4, 4.9], [-20.2, 4.9], [-20.2, 0]], 10.4, .7, c); airPipe(A, -18.4, 0, 3, 1.5, 2.6);
  A.glass(8, 14, 1, 3.6, 5.8, 3).paint(16.4, 23, -2, 2, () => rgba(48, 50, 50));
  A.crew(11, 0).soot(-13, -18.6, 0, 1.8, .5).door(4.8, 7, .3, 1.2).door(-9, -6, .4, 1.4).seam(-8, 0, -8, 2).paint(-15.4, -14.4, 9.2, 11.4, () => AIRC.red).paint(-15.4, -14.4, -11.4, -9.2, () => AIRC.red);
  return A.seam(-3.6, 2, -3.4, 8.6).seam(-1, 0, -1, 2, .2).seam(-12, 0, -12, 2, .2).paint(-3.4, -.6, 4.2, 7.2, (x, y) => Math.abs(x + 2) < .4 || Math.abs(y - 5.7) < .4 ? AIRC.black : Math.abs(x + 2) < .75 || Math.abs(y - 5.7) < .75 ? AIRC.white : 0).paint(-3.4, -.6, -7.2, -4.2, (x, y) => Math.abs(x + 2) < .4 || Math.abs(y + 5.7) < .4 ? AIRC.black : Math.abs(x + 2) < .75 || Math.abs(y + 5.7) < .75 ? AIRC.white : 0).V;
}
function airF15() {
  const A = new Air(44, 40, 12, 4.4, .78).bend('f15'), c = airGrey(rgba(142, 152, 166), 21), d = rgba(112, 122, 138);
  A.body([[-6, 1.4, 2.4, 5], [4, 1.9, 2, 5.6], [9, 2, 2, 5.4], [13.2, 1.85, 2, 5], [16.4, 1.55, 2.2, 4.6], [19.4, 1, 2.4, 3.9], [20.8, .5, 2.6, 3.5], [21.4, .2, 2.8, 3.2]], c).pair(2.7, [[-15.4, 1.7, 1.6, 4.6], [-12, 2.1, 1.2, 4.8], [5.2, 2.2, 1.2, 4.8], [8.2, 1.7, 1.2, 4.8]], c, 3).box(-14, 4, -1.6, 1.6, 2, 4.4, c); for (const s of [-1, 1]) A.box(7.6, 8.9, s * 2.9 - 1.4, s * 2.9 + 1.4, 1.6, 4.2, AIRC.black);
  A.wing([[5.2, 4.2], [.6, 5], [-9.6, 18.6], [-10.5, 18.6], [-13, 17], [-11.9, 11], [-11.9, 3.6]], 3, .7, c).wing([[-13.4, 4], [-14.3, 5.2], [-15.7, 8.2], [-15.2, 8.6], [-19, 11.7], [-20, 12], [-21.3, 11], [-19.8, 4.4], [-18, 3.4]], 2.4, .6, d).fins(-9.4, -17.4, -16.4, -19.6, 4.5, 4.4, 11, d);
  airPipe(A, -15.2, 2, 3, 1.6, 3.1); A.glass(8.4, 15.6, 1.3, 4, 7, 5.4).paint(18.4, 22, -2, 2, () => rgba(88, 96, 108)).stores(-2.4, 5, 6, .4, AIRC.miss, .8);
  A.crew(12, 0).soot(-11, -15, 2.6, 1.6, .5).door(-3, 1.4, 1, 3).door(4.4, 7, .4, 1.4).seam(-11, 0, -11, 4.4).nav(-10.4, 18.2).glow(-3, 0, 4.2).glow(-9.6, -7, 1).box(1.6, 6.8, -.9, .9, 5.3, 5.7, cdark(c(4, 0), .1)).dash(-7, 5, -8.6, 15, cdark(d, .1));
  return A.seam(-8.6, 4, -11, 17).seam(-9.4, 11, -11.9, 11).seam(-1.6, 5.4, -9, 15.6, .14).seam(-4, 0, -4, 4.4).seam(3, 0, 3, 4).usaf(-7, 11, 1.1).V;
}
function airF19() {   // F-117A: a faceted arrowhead, every plane a different shade of black
  const A = new Air(46, 40, 9, 5, .74).bend('f19'), F = [rgba(46, 48, 54), rgba(58, 60, 68), rgba(38, 40, 46), rgba(68, 72, 80)], f = (x, y) => { const s = Math.abs(y); return s < (20 - x) * .11 ? (x > 8 ? F[1] : F[0]) : s < 4.6 ? (y < 0 ? F[3] : F[2]) : (x + s * 1.1 > -1 ? (y < 0 ? F[3] : F[1]) : y < 0 ? F[0] : F[2]); };
  A.fill(-14, 22, -9, 9, 1, 7, (x, y, z) => { const s = Math.abs(y), e = Math.min((21.6 - x) * .42, 7); return s <= e && z <= 1.4 + Math.min(4.6, (e - s) * 1.05, (x + 15) * .6); }, f);
  A.wing([[12, 4], [-17.4, 19], [-20, 17.6], [-10.6, 4]], 1.4, .8, f).fins(-11.6, -17, -18, -21.6, 2.6, 3.4, 8.4, F[2], 4.2).wing([[-9, 0], [-9, 6], [-14.6, 5], [-13, 0]], 1.6, 1, F[2]);
  A.fill(9, 14.6, -1.5, 1.5, 4, 6.6, (x, y, z) => Math.abs(y) < 1.6 - Math.abs(x - 11.6) * .32 && z < 6.4 - Math.abs(x - 11.6) * .5, (x, y) => Math.abs(y) < .2 || Math.abs(x - 11.4) < .25 ? F[2] : rgba(96, 88, 58));   // gold-tinted panes
  for (const s of [-1, 1]) A.paint(2.6, 5.6, s * 4 - 1.3, s * 4 + 1.3, (x, y) => (Math.floor(x * 1.8) + Math.floor(y * 1.8)) & 1 ? F[2] : rgba(22, 23, 26)).paint(-13.8, -12.6, s > 0 ? 1 : -5, s > 0 ? 5 : -1, () => AIRC.burn);   // intake grids, slot exhausts
  A.door(-6, -2, 1, 3.4, .2).nav(-18.4, 18).soot(-10, -14, 3.4, 2, .4);
  return A.seam(4.4, 6.4, -15, 17.4, .25).seam(-9.4, 6, -17.8, 18, .3).seam(0, 0, 0, 5, .2).V;
}
function airF14() {
  const A = new Air(52, 40, 12, 5.6, .88).bend('f14'), c = airGrey(rgba(172, 180, 188), 23), d = rgba(130, 138, 148);
  A.body([[-4, 1.4, 2, 5], [8, 2.1, 1.8, 5.4], [15, 2, 2, 5], [18.8, 1.65, 2.2, 4.4], [20.9, 1.25, 2.4, 4], [23.4, .6, 2.6, 3.4], [25, .15, 2.8, 3.2]], c).pair(3.9, [[-20, 1.4, 1.4, 4.2], [-14, 1.9, 1, 4.5], [-2, 2.1, 1, 4.6], [5, 1.4, 1, 4.6], [9.4, .9, 1.2, 4.4]], c, 3).box(-18, 9, -3.4, 3.4, 2.2, 3.8, c).fill(-23.6, -17.6, -2, 2, 2.4, 3.7, (x, y) => Math.abs(y) < (x < -21.4 ? .9 : 2), cdark(c(0, 0), .08)); for (const s of [-1, 1]) A.box(8.6, 9.8, s * 3.6 - 1.2, s * 3.6 + 1.2, 1.4, 4, AIRC.black);
  A.wing([[11, 2], [8.1, 4.8], [.6, 7.7], [-2.1, 8.6], [-9, 5.6], [-9, 2]], 3, .8, c).wing([[1.6, 6], [1, 7.4], [-13.4, 18.4], [-16, 18], [-7.6, 6]], 3.2, .7, c);   // glove and swept wing
  A.wing([[-13.4, 5.6], [-22, 12.6], [-23.8, 12], [-22.9, 6.6], [-19.8, 5]], 2, .6, d).fins(-11.6, -18.6, -18, -21.4, 4, 4.4, 10.8, d, .4); airPipe(A, -20.4, 3.9, 2.8, 1.3, 3.4);
  A.glass(11.4, 19, 1.3, 4, 6.4, 2.5).paint(21, 26, -2, 2, () => rgba(96, 102, 110)).stores(-2, 1.4, 9, .7, AIRC.miss, .3);
  A.crew(16.6, 0).crew(13.4, 0).soot(-14, -19, 3.9, 1.5, .5).door(-1, 2, 2.6, 5).door(-10, -7, 2.6, 5).seam(-13, 0, -13, 5).nav(-14.4, 18).paint(-21.6, -18, 3.8, 5.4, (x, y, k) => cdark(k, .3)).paint(-21.6, -18, -5.4, -3.8, (x, y, k) => cdark(k, .3)).glow(6, 9, 1.4);
  return A.seam(-6.6, 7.4, -14.4, 16.8).seam(-2.4, 9, -12, 17, .14).seam(-4, 0, -4, 5).seam(3, 0, 3, 5).usaf(-6.6, 11, 1).paint(-21, -12, 3.4, 5.2, (x, y, k) => Math.floor(x + 30) % 5 === 0 ? cdark(k, .2) : 0).V;
}
function airCF18() {
  const A = new Air(42, 38, 12, 4.4, .86).bend('cf18'), c = airGrey(rgba(156, 164, 172), 24), d = rgba(122, 130, 140);
  A.body([[-17, 2.4, 1.6, 4], [-9.6, 2.9, 1.2, 4.4], [-1, 2.8, 1.2, 4.8], [2, 1.7, 1.4, 5], [12, 1.5, 1.8, 4.6], [16.1, 1.3, 2.1, 4], [18.3, .9, 2.4, 3.6], [19.5, .45, 2.6, 3.3], [20, .15, 2.7, 3.1]], c, 0, 2.5).wing([[12.4, 1], [11.9, 2], [10.6, 2.5], [7, 2.9], [2.2, 3.6], [-.2, 3.9], [-3, 3.9], [-3, 1]], 3.2, .6, c);   // leading-edge extensions
  A.wing([[.1, 3], [-5.9, 15.6], [-9.1, 15.6], [-9.5, 3]], 2.8, .7, c).stores(-9.6, 16.6, 7.4, .4, AIRC.miss, 2.4).wing([[-11.6, 2.8], [-17, 9], [-18.7, 9], [-19.3, 8.2], [-17, 2.4]], 2, .6, d).fins(-7.2, -13, -12.4, -15, 2.4, 4, 10.6, d, 1.9);   // canted fins ahead of the tail
  airPipe(A, -16.4, 1.25, 2.7, 1.15, 2.4); A.glass(5.4, 12.4, 1.15, 4, 6.4, 4.8).paint(17, 21, -2, 2, () => rgba(96, 104, 114));
  A.crew(9.2, 0).soot(-12, -17, 1.3, 1.3, .5).door(-5, -2, .8, 2.4).seam(1.4, 0, 1.4, 2.6).nav(-7.4, 15.4).glow(-9, -7, 2.6).dash(-6.4, 4, -7.2, 14.6, cdark(d, .1));
  return A.round(-5.4, 9.6, [[.75, AIRC.red], [1.2, AIRC.white], [1.6, AIRC.navy]]).seam(-7.6, 3.4, -7.8, 15.4).seam(-1.6, 4, -6.9, 15.4, .14).seam(-1, 0, -1, 3).seam(-11, 0, -11, 3).V;
}
function airTornado() {
  const A = new Air(46, 40, 12).bend('tornado'), c = airCamo([rgba(68, 84, 58), rgba(94, 102, 100)], [.52, .48], .15, 26), d = rgba(62, 76, 56);
  A.body([[-14, 2.4, 1.6, 4.6], [-4, 2.9, 1, 5.2], [5, 2.8, 1, 5.2], [8, 2.1, 1.2, 4.9], [13.8, 1.75, 1.4, 4.5], [16.4, 1.5, 1.6, 4.1], [19, 1, 2, 3.5], [21.6, .15, 2.5, 2.9]], c, 0, 2.6).wing([[8.4, 2.4], [2, 5.4], [-4, 5.4], [-5, 2]], 3.2, .9, c); for (const s of [-1, 1]) A.box(6.4, 8, s * 2.7 - .8, s * 2.7 + .8, 1.4, 4.6, AIRC.black);
  A.wing([[2.6, 4.6], [-8.6, 17], [-11.4, 17], [-5, 4]], 3.4, .7, c).wing([[-8.6, 2.6], [-15.6, 8.1], [-16.4, 8.5], [-18.2, 8.5], [-17, 2.2]], 2.2, .6, d).fin(-5.6, -17, -16, -21.2, 0, 4.8, 11.6, d); airPipe(A, -14, 1.3, 2.8, 1.2, 2.2);
  A.glass(6.8, 14, 1.15, 4.2, 6.6, 2.4).paint(17.4, 22, -2, 2, () => AIRC.dk).stores(-7.6, 9.4, 8, .75, d, 1.6);
  A.crew(12, 0).crew(9.4, 0).soot(-10, -15, 1.3, 1.5, .6).soot(-14, -20.4, 0, .9, .5).door(-.4, 3, 1, 2.6).door(-7, -4.4, .6, 2).nav(-9.6, 16.8).seam(3.6, 0, 3.6, 2.8).glow(5, 6.4, 2.4).glow(-13.6, -11.8, 1.8);
  return A.seam(-3.8, 6, -10, 15.6).seam(-1, 0, -1, 3).seam(-9, 0, -9, 2.6).round(-6, 11, [[.5, rgba(168, 66, 60)], [1.1, rgba(66, 84, 124)]]).V;
}
function airHarrier() {   // AV-8B
  const A = new Air(26, 22, 9, 99, 1, 1.4).bend('harrier'), c = airCamo([rgba(74, 86, 64), rgba(98, 104, 100)], [.5, .5], .34, 29);
  A.body([[-12.2, .2, 2.4, 3.2], [-10.6, .5, 2, 3.4], [-8.3, .9, 1.8, 3.7], [-5.5, 1.45, 1.4, 4], [3, 1.8, 1, 4.4], [6.3, 1.05, 1.2, 4.1], [9.8, .85, 1.4, 3.4], [11.2, .45, 1.7, 2.8], [11.9, .15, 1.9, 2.4]], c).pair(1.6, [[-2, .4, 1.6, 3.4], [1.6, .95, 1.2, 3.8], [4.2, .8, 1.3, 3.8], [5.7, .55, 1.5, 3.7]], c); for (const s of [-1, 1]) A.box(5.2, 6, s * 1.65 - .5, s * 1.65 + .5, 1.8, 3.4, AIRC.black);
  A.wing([[2.4, 1.4], [1.7, 2.4], [-2.1, 9.3], [-2.9, 9.6], [-4, 9.4], [-3.5, 1.4]], 3.6, .6, c).wing([[-7.8, .5], [-10.4, 4.2], [-11.3, 4.4], [-10.7, .5]], 2.6, .5, c).fin(-6, -11.4, -10, -12.4, 0, 3.4, 7.6, c); for (const s of [-1, 1]) A.box(-1.4, 0, s * 2 - .5, s * 2 + .5, 1.4, 3.7, AIRC.steel);   // nozzles
  A.crew(7.4, 0).soot(-.8, -4.8, 2, .8, .7).soot(1.6, -1, 2.2, .6, .4).door(-4, -2, .4, 1.3).seam(2.6, 0, 2.6, 2).nav(-3.2, 9.4).glow(-7.4, -5.8, .7);
  return A.glass(5, 9.4, .85, 3.4, 5.4, 3).stores(-3.6, 5, 4, .42, rgba(78, 84, 70), 2.2).stores(-3.4, 7.2, 3.6, .3, AIRC.miss, 2.4).seam(-2.2, 1.8, -3.2, 9.2).seam(-1, 0, -1, 1.6).V;
}
// ---- NATO heavies ----
function airB52() {
  const A = new Air(66, 76, 14).bend('b52'), c = airCamo([AIRC.seaD, AIRC.seaG, rgba(142, 116, 78)], [.36, .24, .4], .09, 33), e = rgba(66, 72, 60);
  A.body([[-32, .35, 4, 5.2], [-27, .8, 3.4, 5.7], [-17, 1.6, 2, 6], [-8, 1.95, 1.4, 6.2], [0, 2.1, 1.2, 6.2], [26, 2.1, 1.2, 6.2], [29, 1.75, 1.4, 5.6], [30.8, 1.2, 1.9, 4.8], [32, .35, 2.6, 3.8]], c, 0, 2.6);
  A.wing([[17.3, 1.6], [-8.6, 35.6], [-9.8, 36.6], [-14.2, 36.6], [-6.8, 23.4], [-6.4, 22], [4.2, 1.6]], 5, .8, c).wing([[-17.2, 1], [-25.6, 11], [-28.6, 11], [-27.2, .8]], 4.6, .6, c).fin(-17.6, -27, -26.6, -31.4, 0, 6, 13.6, c, 0, 1);
  for (const [x, y] of [[12.6, 13.4], [4.9, 23.4]]) A.pair(y, [[x - 9, .15, 4, 5], [x - 5.6, .3, 3.4, 5]], e);   // the pylons, slim, well ahead of the wing
  for (const [x, y] of [[12.6, 13.4], [4.9, 23.4]]) for (const o of [-.85, .85]) { A.pair(y + o, [[x - 4.6, .5, 2.8, 4], [x - 2.4, .85, 2.2, 4.6], [x + 1.8, .85, 2.2, 4.6]], e); for (const s of [-1, 1]) A.box(x + 1.2, x + 2, s * (y + o) - .7, s * (y + o) + .7, 2.6, 4.2, AIRC.black); }   // eight engines in four pairs
  A.stores(-10.3, 30.4, 8, .8, e, 3.4).glass(27.6, 31, 1.2, 4.6, 6.4, 1.6).paint(30.6, 33, -1, 1, () => AIRC.black);
  for (const [x, y] of [[12.6, 13.4], [4.9, 23.4]]) A.soot(x - 6, x - 17, y, 1.8, .7); A.crew(29.4, -.5, .4).crew(29.4, .5, .4).door(16, 20, .4, 1.6).door(-4, 6, .3, 1.8).seam(-14, 0, -14, 2).seam(-22, 0, -22, 1.6).nav(-11.8, 36.2).dash(3.4, 4, -8, 26, cdark(e, .1)).paint(-31, -29.4, -1, 1, () => AIRC.dk);
  return A.seam(5.2, 4, -5.2, 22.6).seam(-1.4, 13.4, 4.6, 13.4, .14).seam(12.6, 5, -7, 31, .12).seam(-26.4, 2, -27.6, 10.4).seam(14, 0, 14, 2).seam(-8, 0, -8, 2).usaf(-4.8, 27, 1.3).V;
}
function airB1() {
  const A = new Air(58, 46, 13).bend('b1'), c = airCamo([rgba(58, 64, 66), rgba(74, 80, 80), rgba(48, 56, 50)], [.4, .36, .24], .12, 34), d = rgba(46, 50, 54);
  A.body([[-27.4, .35, 3.6, 4.8], [-24, 1.1, 3, 5], [-17.6, 2, 2.2, 5.4], [-12, 2.6, 1.6, 5.7], [4, 2.6, 1.2, 5.8], [16, 1.9, 1.4, 5.4], [23, 1.3, 1.8, 4.6], [28.4, .15, 2.6, 3]], c).wing([[17, 1.6], [6, 5], [0, 8], [-13, 7], [-14, 1.6]], 2.8, 1.4, c);   // body blended into the wing
  A.wing([[3, 6.6], [2, 8.6], [-14.4, 21.6], [-17.6, 21.4], [-9.4, 6.6]], 3.2, .8, c).pair(5, [[-13.4, 1.6, 1.2, 3.4], [-9, 2.2, .6, 4.6], [-3, 2, .6, 4.6]], d, 3); for (const s of [-1, 1]) A.box(-3.6, -2.6, s * 4.6 - 1.7, s * 4.6 + 1.7, 1, 3, AIRC.black); airPipe(A, -12.4, 4.1, 2.4, 1, 1.8); airPipe(A, -12.4, 6, 2.4, 1, 1.8);
  A.fin(-13, -24, -23, -27.4, 0, 5, 12.4, d, 0, 1).wing([[-19.4, .8], [-24.6, 8.8], [-25.4, 9.4], [-27.3, 9.6], [-24.4, .6]], 6.4, .7, d).wing([[22.4, 1], [21.2, 2.4], [20.4, 2.4], [20.4, 1]], 2.6, .5, c).glass(19.4, 23.6, 1.1, 4, 5.8, 1.4);
  A.crew(21.2, -.5, .4).crew(21.2, .5, .4).soot(-9, -13.4, 5, 2, .5).door(2, 7, .4, 2).door(-9, -4, .4, 2).seam(13, 0, 13, 2).nav(-16, 21).glow(9, 12, 2.4).dash(-5, 9, -14, 19, rgba(96, 102, 100));
  return A.seam(-7.6, 8.6, -16, 20).seam(-2, 9.6, -14, 20.6, .14).seam(8, 0, 8, 3.6).seam(-2, 0, -2, 6).seam(-10, 0, -10, 3).usaf(-6.4, 13, 1.1).V;
}
const HERC_ENG = { c130: [[13, 9], [13, 18.9]], an12: [[13.9, 8.9], [12.3, 17.6]] };   // the front of each engine, and how far out
const airHerc = (k) => () => {   // C-130 (also the AC-130 and MC-130) and the An-12: high straight wing, four turboprops
  const A = new Air(62, 66, 14).bend(k === 'an12' ? 'an12' : 'c130'), sov = k === 'an12', gun = k === 'ac130', tal = k === 'mc130', TP = sov ? 10.4 : 14.2, c = sov ? airGrey(rgba(150, 156, 150), 41) : gun ? airGrey(rgba(98, 104, 112), 42) : tal ? airCamo([rgba(44, 52, 44), rgba(58, 66, 54)], [.55, .45], .1, 43) : airEuro(), d = sov ? rgba(122, 128, 122) : gun ? rgba(78, 84, 92) : rgba(58, 64, 58);
  A.body([[-28.6, .7, 4.6, 7], [-18, 2.4, 2.4, 7.4], [-9, 3.3, 1, 7.8], [18, 3.3, 1, 7.8], [24, 2.7, 1, 6.6], [27.4, sov ? 2.1 : 1.6, 1.6, 4.8], [29.6, .5, 2.2, 3.6]], c, 0, 2.5);
  A.wing(sov ? [[8.8, 2], [6.9, 16.2], [2.9, 31.4], [1.6, 32], [-.1, 32], [-.4, 31.4], [-.4, 2]] : [[8, 2], [6.8, 31], [5.8, 32.1], [2.4, 32.1], [.6, 24], [-1.6, 7.4], [-1.6, 2]], 7.4, 1, c)
    .wing(sov ? [[-22.4, .6], [-25, 10.2], [-25.8, 10.8], [-27.6, 10.8], [-27.8, .6]] : [[-16.6, 1], [-19.6, 14], [-20.6, 15], [-23, 15], [-24.6, 1]], 6.8, .7, d).fin(sov ? -17 : -13.6, sov ? -27.4 : -25, sov ? -25 : -21.6, -28, 0, 7, 13.8, d, 0, 1);
  for (const [x, y] of HERC_ENG[sov ? 'an12' : 'c130']) for (const o of [-y, y]) A.body([[x - 11.4, .4, 5.8, 7.2], [x - 9, 1.1, 4.8, 8.4], [x - 1.8, 1.25, 4.8, 8.6], [x, .7, 5.8, 7.6]], d, o).box(x - 1.4, x - .6, o - 1, o + 1, 4.9, 5.5, AIRC.black);   // the Cub's inner pair stand ahead of the outer
  A.glass(20.6, 26, 2.2, 5.8, 7.6, 1.8);
  if (gun) { for (const x of [-10.4, -6]) A.box(x, x + 1.1, -6.4, -3, 3, 4, AIRC.dk); A.box(4, 4.8, -5.6, -3, 3, 3.9, AIRC.dk).dome(-1.4, -3.2, 1.6, 1.3, 2, 6, d); }   // 105 and 40 mm out of the left side
  if (tal) { for (const s of [-1, 1]) A.fill(27, 31, Math.min(s * .4, s * 3), Math.max(s * .4, s * 3), 2.4, 3.4, (x, y) => Math.abs(Math.abs(y) - (x - 27) * .66 - .5) < .4, AIRC.steel); }   // the Fulton yoke
  if (sov) { A.dome(-28.6, 0, 1.6, 1.2, 4, 7.4, AIRC.glass).stars(2, 25.4, 1.2); A.star(-25.4, 7.4, 1); } else { A.usaf(4.4, 25.6, 1.4).stores(1.4, 14.6, 8, .8, d, 5.2); if (tal) A.paint(28.4, 31, -1.2, 1.2, () => AIRC.black); }
  for (const [x, y] of HERC_ENG[sov ? 'an12' : 'c130']) A.soot(x - 10, x - 17, y, 1.1, .8); A.crew(23.4, -1.1, .5, KITC.can).crew(23.4, 1.1, .5, KITC.can).door(11, 14.6, 2.2, 3.1).door(-10, -6.6, 2.1, 3.1).seam(5, 0, 5, 3.3).seam(-4, 0, -4, 3.3).seam(-18, 0, -18, 2.2).nav(5, 32).dash(sov ? 1.2 : 2.4, 4, sov ? .8 : 3.6, 29, sov ? rgba(176, 92, 70) : rgba(70, 74, 66)); for (const x of [-7, 1, 8]) A.dome(x, 0, .5, .5, 7.6, 8.6, AIRC.dk); A.box(-14, 14, -.1, .1, 8.6, 8.9, AIRC.dk);
  return A.seam(sov ? 1.6 : .4, 3, sov ? 1 : 3.4, 31).seam(sov ? -.2 : 1.2, 21, sov ? 1.6 : 2.6, 21).seam(sov ? -26.6 : -22.6, 1.4, sov ? -26.8 : -22, TP - .4).seam(-12, 0, -12, 3).seam(12, 0, 12, 3.2).paint(16, 17.2, -3.4, 3.4, (x, y, q) => sov ? 0 : Math.abs(Math.abs(y) - 2.4) < .5 ? AIRC.glass : cdark(q, .06)).V;
};
/* the wing is swept only 25 degrees at the quarter chord, straight along the back as far as the inner flaps */
function airC141() {
  const A = new Air(68, 64, 14).bend('c141'), c = airCamo([rgba(70, 84, 62), rgba(56, 70, 50), rgba(84, 90, 84)], [.4, .24, .36], .09, 44), d = rgba(62, 72, 58);
  A.body([[-30, .8, 4, 6.4], [-20, 2.2, 2.2, 7], [-8, 2.8, 1, 7.4], [26, 2.8, 1, 7.4], [30, 2, 1.2, 6], [33, .4, 2.4, 3.8]], c, 0, 2.5);
  A.wing([[13.3, 2], [-2.7, 29.6], [-4.4, 31.2], [-6.7, 31.3], [-1.1, 12.3], [-.3, 2]], 7, .9, c).fin(-18, -28.6, -28, -32.6, 0, 6, 13, d, 0, 1).wing([[-25.6, 0], [-29.6, 8.8], [-30.4, 9.5], [-33, 9.5], [-32, 0]], 12.6, .8, c);   // T-tail
  for (const [x, y] of [[11.4, 9.2], [8.3, 15.1]]) { A.pair(y, [[x - 6, .7, 4, 5.4], [x - 3, 1.4, 3, 6], [x + 2.4, 1.4, 3, 6]], d); for (const s of [-1, 1]) A.box(x + 1.8, x + 2.8, s * y - 1, s * y + 1, 3.6, 5.6, AIRC.black); }
  for (const [x, y] of [[11.4, 9.2], [8.3, 15.1]]) A.soot(x - 6, x - 12, y, 1.4, .5); A.pair(3, [[-4, .3, .8, 3.4], [-1.6, 1.2, .4, 4.8], [6, 1.3, .4, 4.8], [8.8, .3, .8, 3.4]], c); A.crew(29, -.7, .5, KITC.can).crew(29, .7, .5, KITC.can).door(20, 23, 1.8, 2.7).door(-15, -11.6, 1.6, 2.6).seam(4, 0, 4, 2.8).seam(-22, 0, -22, 2).nav(-5.4, 30.8).dash(3, 4, -2.6, 27, rgba(56, 62, 52)); for (const x of [12, -5]) A.dome(x, 0, .5, .5, 7.2, 8.2, AIRC.dk);
  return A.glass(27, 31, 1.7, 5.4, 7.2, 1.4).seam(1.6, 5, 1, 12).seam(1, 12, -4.6, 29.6).seam(9.8, 5, -2.4, 26.6, .12).seam(16, 0, 16, 2.6).seam(-12, 0, -12, 2.6).seam(-29.6, 1, -31.6, 9).usaf(-1.6, 23.4, 1.3).V;
}
/* the 707-320B's wing: 38 degrees in front, square to the body behind as far as 6.4 m out, then swept 26; taken from a KC-135 plan in a USAF manual, with
   the longer body and wider span of the E-3 (where the engines hang is an estimate) */
function airE3() {
  const A = new Air(70, 74, 16).bend('e3'), c = airGrey(rgba(186, 190, 194), 45), d = rgba(158, 164, 170), DX = -9.1;   // the dome stands where WINGCUT and drawDowned expect it
  A.body([[-32.0, 0.3, 4, 6], [-22.3, 1.8, 2.4, 6.4], [-12.7, 2.9, 1.4, 6.8], [23.9, 2.9, 1.4, 6.8], [28.2, 2.5, 1.5, 6.3], [31.7, 1.6, 1.9, 5.2], [34.0, 0.4, 2.6, 4]], c, 0, 2.3);
  A.wing([[14.5, 1.9], [-8.1, 33.1], [-11.0, 34.8], [-13.3, 34.8], [-1.9, 10.0], [-2.2, 1.9]], 2.4, .9, c, .03).wing([[-21.1, 0.9], [-29.0, 10.5], [-30.1, 10.9], [-31.7, 10.9], [-29.4, 0.9]], 5, .7, c).fin(-18, -28, -27.4, -31.6, 0, 6.4, 14.6, d, 0, 1);
  for (const [x, y] of [[8.0, 14.9], [1.4, 24.0]]) { A.pair(y, [[x - 6, .5, 1.6, 3], [x - 3, 1.1, .9, 3.7], [x + 2.6, 1.15, .9, 3.7]], d); for (const s of [-1, 1]) A.box(x + 2, x + 3, s * y - .8, s * y + .8, 1.5, 3.3, AIRC.black); }
  A.box(DX - 3, DX - 2, -1.6, 1.6, 6, 11, d).box(DX + 2, DX + 3, -1.6, 1.6, 6, 11, d); A.still(DX, 0, () => A.fill(DX - 7, DX + 7, -7, 7, 11, 14, (x, y, z) => { const q = Math.hypot(x - DX, y) / 6.85; return q <= 1 && z <= 12.4 + 1.4 * Math.sqrt(1 - q * q); }, (x, y) => Math.abs(y) < 1.1 ? AIRC.white : rgba(40, 42, 46)).box(DX - 1, DX + 1, -1, 1, 13, 14.2, rgba(150, 154, 158)));   // rotodome, 9.1 m: black, with a white band across it
  for (const [x, y] of [[8.0, 14.9], [1.4, 24.0]]) A.soot(x - 6, x - 12, y, 1.4, .4); A.crew(29.4, -.7, .4).crew(29.4, .7, .4).door(20, 22.6, 1.8, 2.7).door(6, 9, 1.8, 2.7).seam(-4, 0, -4, 2.8).nav(-12.0, 34.5).paint(-31.4, -26, -.4, .4, (x, y, k) => cdark(k, .1)); for (const x of [17, 3]) A.dome(x, 0, .5, .5, 6.6, 7.6, AIRC.dk); A.seam(DX - 4.4, 4.2, DX + 4.4, 4.2, .2).seam(DX, 1.4, DX, 6.4, .2);
  return A.glass(27.4, 30.8, 1.9, 5, 6.7, 1.2).seam(0.1, 10.0, -10.8, 33.6).seam(8.7, 5.6, -9.1, 32.0, .1).seam(12, 0, 12, 2.8).seam(-27.9, 1.4, -30.8, 10.4).usaf(-7.1, 27.6, 1.5, rgba(60, 76, 120)).V;
}
function airSR71() {
  const A = new Air(64, 32, 10).bend('sr71'), c = airGrey(rgba(44, 46, 58), 46, 7, 5), d = rgba(34, 35, 44), R = rgba(150, 44, 40);
  A.body([[-25.8, .3, 2.4, 3.2], [-23, .95, 2, 3.7], [-19, 1.4, 1.6, 4.2], [-8, 1.6, 1.4, 4.4], [14, 1.6, 1.4, 4.4], [21, 1.4, 1.6, 3.9], [26, .95, 1.9, 3.3], [30.6, .15, 2.2, 2.6]], c).wing([[30.4, .1], [28.4, 1.05], [24.9, 2.15], [20.7, 2.85], [16, 3.25], [3.2, 3.3], [-2, 6.3], [-10, 9], [-10.6, 10.7], [-17.4, 14.4], [-18.6, 14.9], [-19.6, 14.4], [-21, 9.8], [-19.6, 9], [-19.6, 6], [-20.4, 5.9], [-22.2, 4.8], [-23, 0], [0, 0]], 2, .8, c);   // chines running into the delta
  A.pair(7.5, [[-19, 1.3, 1.2, 4.2], [-14, 1.6, .9, 4.6], [-3, 1.6, 1, 4.5], [0, 1.4, 1.3, 4.2]], c).wing([[-.4, 8], [-.4, 8.7], [-2, 9.5], [-4.3, 10.2], [-7.4, 10.7], [-10.6, 10.8], [-12, 8]], 2.2, .8, c); for (const s of [-1, 1]) A.body([[-.6, .9, 1.8, 3.7], [2.6, .15, 2.6, 3]], d, s * 7.4); airPipe(A, -18.4, 7.5, 2.7, 1.35, 2.2);   // J58s and their spikes
  A.fins(-12.2, -20.6, -17.6, -21.4, 7.6, 4, 8.8, d, -1).glass(18.6, 24, .9, 3.4, 5, 3); for (const s of [-1, 1]) { for (let i = 0; i < 8; i++) A.paint(-18.6 + i, -18.3 + i, s * (13.6 - i * .54) - .3, s * (13.6 - i * .54) + .3, () => i % 2 ? R : 0); for (let i = 0; i < 24; i++) A.paint(-20 + i, -19.7 + i, s * Math.min(5, 2.2 + Math.max(0, 23 - i) * .4) - .3, s * Math.min(5, 2.2 + Math.max(0, 23 - i) * .4) + .3, () => i % 2 ? R : 0); }   // the red no-step line
  A.crew(22, 0, .4).crew(19.8, 0, .4).door(9, 13, .5, 1.6, .3).door(-2, 3, .5, 2, .3).seam(-14, 0, -14, 5.8, .3).seam(2, 3.4, -1.6, 5.6, .2).glow(25, 26, .4).soot(-15, -19, 7.5, 1.4, .3).paint(-16.8, -13.6, -13, -9.4, (x, y, k) => Math.abs(Math.hypot(x + 15.4, y + 11.2) - 1) < .28 ? rgba(150, 60, 54) : 0);
  return A.seam(-20.8, 1.4, -19.6, 5).seam(-8, 0, -8, 5.8).seam(6, 0, 6, 3.2).seam(-19.4, 9.6, -18.4, 13, .24).V;
}
function airTR1() {
  const A = new Air(40, 88, 10, 3, .76).bend('tr1'), c = airGrey(rgba(42, 44, 48), 47, 5, 8), d = rgba(32, 33, 36);
  A.body([[-17, .7, 2, 3.8], [-10, 1.25, 1.6, 4.1], [-4, 1.7, 1.2, 4.4], [7, 1.7, 1.2, 4.4], [11, 1.2, 1.4, 3.9], [15.4, .95, 1.6, 3.4], [18, .55, 1.9, 2.9], [19, .2, 2.1, 2.6]], c).wing([[4.1, 1.2], [.2, 42], [-.4, 42.6], [-2.6, 42.6], [-5, 1.2]], 2.6, .7, c).wing([[-11.4, .6], [-14.2, 9.4], [-16.1, 9.4], [-16.6, .6]], 3, .5, d).fin(-9.6, -16.6, -14.6, -18, 0, 3.8, 9, d);
  A.pair(10.9, [[-6.8, .25, 1.6, 2.6], [-4.6, 1.1, .9, 3.6], [-1, 1.25, .8, 3.8], [4.8, 1.25, .8, 3.8], [7.2, 1, 1, 3.6], [8.4, .25, 1.8, 2.8]], c).pair(1.55, [[1, .4, 1.6, 3.8], [4.4, .85, 1.6, 4], [7.6, .85, 1.7, 3.9]], c, 3); for (const s of [-1, 1]) A.box(7.4, 8.1, s * 1.75 - .55, s * 1.75 + .55, 1.9, 3.8, AIRC.black); airPipe(A, -16.6, 0, 3, .9, 1.4);   // superpods; cheek intakes
  A.crew(11.6, 0, .5).door(-1, 3, .3, 1.3, .3).seam(-7, 0, -7, 1.4, .3).seam(5, 10, 5, 11.8, .3).nav(-.8, 42).soot(-10, -16, 0, 1, .3).paint(-16.2, -15, 6, 8, () => rgba(140, 50, 44));
  for (const [y0, y1] of [[2.4, 13.4], [15, 41.6]]) A.paint(-5, 0, y0, y1, (x, y, k) => x < -3 + (y - 1.2) * .042 ? clight(k, .1) : 0).paint(-5, 0, -y1, -y0, (x, y, k) => x < -3 + (-y - 1.2) * .042 ? clight(k, .1) : 0);   // flaps and ailerons
  return A.glass(9.6, 13.4, .95, 3.4, 5, 2.4).seam(-3, 2, -1.3, 41.6).seam(-2, 26, 1.8, 26, .2).seam(-1.4, 13.6, 2.9, 13.6, .14).seam(3, 2, -.3, 41, .12).seam(2, 0, 2, 1.6).V;
}
// ---- Soviet aircraft ----
const airSov = s => airCamo([rgba(104, 116, 72), rgba(74, 90, 54), rgba(158, 138, 92), rgba(112, 88, 60)], [.3, .22, .3, .18], .16, s);
function airSu25() {
  const A = new Air(42, 46, 11).bend('su25'), c = airSov(51), d = rgba(108, 114, 92);
  A.body([[-19.2, .2, 3, 4.2], [-16.3, .55, 2.6, 4.6], [-12.6, 1, 2, 4.8], [-9, 1.25, 1.6, 5], [4, 1.7, 1, 5], [7, 1.6, 1, 5], [11.4, 1.4, 1, 4.8], [14.6, 1.1, 1.3, 4], [16.4, .85, 1.6, 3.5], [17.3, .45, 1.9, 3.1]], c).pair(2.5, [[-9.4, 1, 1.8, 4], [-6, 1.2, 1.2, 4.4], [5.4, 1.25, 1.2, 4.4]], c); for (const s of [-1, 1]) A.box(4.9, 5.8, s * 2.6 - 1, s * 2.6 + 1, 1.6, 4, AIRC.black).bar(17, 19.7, s * .3 - .1, s * .3 + .1, 2.3, 2.6, AIRC.steel);
  A.wing([[2.4, 2.6], [-2.4, 18.8], [-5.4, 18.8], [-5.4, 2.6]], 4, .7, c).pair(19.3, [[-7, .35, 3.4, 4.6], [-5.6, .8, 3, 5], [-2, .7, 3.2, 4.8], [-1, .25, 3.8, 4.2]], d);   // airbrake pods on the tips
  A.wing([[-11, .8], [-13.5, 6.4], [-15.4, 6.4], [-15.7, .6]], 4, .6, c).fin(-9.4, -17.4, -15.6, -19.6, 0, 4.6, 10.6, c); airPipe(A, -9, 2.5, 3, .85, 1.4); A.glass(9.6, 14, 1.1, 4.2, 6.2, 2.8);
  for (const y of [5.9, 8, 10.4, 12.7, 15.6]) A.stores(-4.4, y, 5.4, y === 5.9 ? .7 : .5, y > 12 ? AIRC.miss : rgba(96, 102, 92), 1.6);
  A.crew(12, 0, .55).soot(-9, -14, 2, 1.4, .7).soot(17, 13, -1, .8, .6, false).door(-1, 2, 1.2, 3).door(5, 8, .4, 1.4).seam(-14, 0, -14, 1.4).nav(-2.6, 19).dash(-2.6, 4, -3.6, 16.6, rgba(150, 62, 48));
  return A.seam(-3.8, 4, -4, 18.4).seam(2, 0, 2, 2).seam(-7, 0, -7, 2).stars(-2.6, 13.4, 1.1).V;
}
function airMig23() {   // MiG-27: chisel nose, swing wing forward (16 degrees, the setting its 13.97 m span belongs to) out of a sharply swept root
  const A = new Air(46, 38, 12).bend('mig23'), c = airSov(52);
  A.body([[-17, 1.5, 1.6, 4.4], [-6, 2, 1, 5], [8, 2, 1, 5], [14, 1.4, 1.2, 4.4], [21.6, .5, 1.8, 2.8]], c, 0, 2.4).pair(1.9, [[-4, .5, 1.6, 4], [2, 1, 1.2, 4.4], [8.6, .9, 1.4, 4.4]], c, 3); for (const s of [-1, 1]) A.box(8.2, 9, s * 2.2 - .7, s * 2.2 + .7, 1.8, 4, AIRC.black);
  A.wing([[8.6, 2.3], [1, 5], [-.8, 5.8], [-5, 5.4], [-6.2, 2]], 4, .8, c).wing([[.2, 5], [-3.7, 17], [-4.4, 17.4], [-6.2, 17.4], [-6.2, 5]], 4.2, .7, c).wing([[-12, 1], [-12, 2], [-18.6, 7.2], [-19.6, 6.8], [-20.3, 6], [-19, 1.6], [-18.4, 1]], 2.6, .6, c).fin(-6.6, -17.6, -17, -20.8, 0, 4.6, 11.4, c); airPipe(A, -16.8, 0, 3, 1.45, 2.6);
  A.crew(12.4, 0, .55).soot(-12, -17, 0, 1.6, .6).door(-3, 0, .5, 1.6).door(5, 7.4, .4, 1.6).seam(-13.4, 0, -13.4, 1.6).nav(-4.2, 17.2).soot(16, 10, 1, .6, .4).dash(-2.2, 6, -4, 15, rgba(60, 70, 48));
  return A.glass(9.6, 14.6, 1, 4.2, 6, 3).stores(-6, 4.4, 7, .6, rgba(98, 104, 92), 1).stores(-3.4, 1.4, 6, .5, AIRC.miss, .2).seam(-4.6, 6.6, -4.9, 16.4).seam(3, 0, 3, 2.4).seam(-10, 0, -10, 1.8).stars(-3.4, 11.4, 1.2).V;
}
function airSu22() {   // a plain tube with a cone in its mouth, big fences, only the outer wing swings
  const A = new Air(56, 40, 12).bend('su22'), c = airSov(53);
  A.body([[-16.6, 1.7, 1.6, 4.6], [-6, 2, 1, 5], [16, 1.9, 1, 4.8], [20, 1.5, 1.4, 4.4]], c).body([[-14, .8, 4, 5.4], [8, 1.2, 4, 6]], c).box(19.8, 20.4, -1.3, 1.3, 1.8, 4.2, AIRC.black).body([[20, .9, 2.1, 3.9], [22.6, .1, 2.9, 3.1]], AIRC.steel);
  A.wing([[10.9, 1.7], [2.3, 7.6], [-6.7, 7.6], [-5.6, 1.6]], 2.8, .8, c).wing([[2.7, 6.6], [-3.2, 16.2], [-4, 16.9], [-6.2, 16.9], [-6.9, 16.2], [-6.7, 6.6]], 3, .6, c).fins(3.6, -6.8, 2.6, -6.8, 7.2, 2.8, 5, cdark(c(0, 9), .1));   // the outer wing right forward, 30 degrees, the setting its 13.68 m span belongs to
  A.wing([[-10.2, 1.4], [-17.2, 6], [-18.8, 6.2], [-19.1, 5.6], [-16.2, 1.2]], 2.4, .6, c).fin(-7.4, -16.4, -15.8, -19.4, 0, 4.6, 11, c); airPipe(A, -16.4, 0, 3, 1.5, 2.2); A.box(19.6, 25.8, 1.05, 1.3, 4.1, 4.35, AIRC.steel).box(19.6, 24, -1.3, -1.05, 4.1, 4.35, AIRC.steel);   // the two booms over the intake
  A.crew(12.4, 0, .55).soot(-11, -16.4, 0, 1.6, .6).door(-3, 1, .8, 1.7).door(4.6, 8, .5, 1.5).seam(-9.4, 0, -9.4, 1.8).nav(-4.8, 16.5).soot(4, -2, 2.6, .6, .6).paint(17.4, 18, -2, 2, (x, y, k) => cdark(k, .25));
  return A.glass(9.6, 14.6, 1, 4.4, 6.4, 3).stores(-3, 6.4, 13, .9, rgba(98, 104, 92), .6).stores(1.4, 3.6, 9, .45, AIRC.miss, .4).seam(-4.6, 2.4, -5.2, 7).seam(-4.8, 8, -5.6, 16).seam(2, 0, 2, 2).stars(-2.6, 12.6, 1.2).V;
}
/* Tu-95V, the one that carried the AN602: an early airframe, 46.2 m by 50.1, with a glazed nose and no refuelling probe. Written in metres (M pixels each, AIR_UP
   makes up the rest). Fuselage 2.9 m; leading edge swept 37 degrees to the outer engines and 35 beyond, tail 40; the main wheels fold back into long pods
   behind the inner engines; AV-60 propellers of 5.6 m (BEAR_ENG, 08h_moving.js), well ahead of the wing */
const BEAR_M = 1.64;
function airTu95() {
  const M = BEAR_M, A = new Air(84, 90, 15).bend('tu95'), g = airGrey(rgba(226, 230, 228), 54), c = (x, y) => cdark(g(x, y), hash2(Math.floor((x + 60) / 5.2 + (Math.abs(y) > 3 ? Math.abs(y) * .11 : 0)), Math.floor(Math.abs(y) / 4.4), 54) * .1), d = rgba(164, 168, 160), P = L => L.map(([x, y]) => [x * M, y * M]), B = (L, col, y = 0, p = 2) => { const Q = L.map(([x, w, lo, hi]) => [x * M, w * M, lo, hi]); y ? A.pair(y * M, Q, col, p) : A.body(Q, col, 0, p); };
  B([[-23.1, .55, 3.6, 5.8], [-20, .85, 2.9, 6.1], [-15, 1.2, 2.1, 6.5], [-8, 1.45, 1.4, 6.8], [17, 1.45, 1.4, 6.8], [20, 1.25, 1.6, 6.2], [22.2, .8, 2, 5], [23.1, .3, 2.6, 4.2]], c, 0, 2.3);
  A.wing(P([[12.4, 0], [2.1, 13.3], [-5.6, 24.2], [-6.8, 24.9], [-8.3, 25.05], [-8.8, 24.6], [-.9, 7.3], [2.4, 0]]), 4, .9, c).wing(P([[-14.4, 0], [-20.4, 7.1], [-21, 7.4], [-22.7, 7.4], [-19.6, 0]]), 5, .7, c).fin(-12.6 * M, -21 * M, -20.4 * M, -23 * M, 0, 6, 14.4, c, 0, 1);
  for (const [y, x] of [[6.7, 13.2], [13.1, 9.5]]) { B([[x - 11, .3, 3.6, 5], [x - 7, .8, 2.9, 5.8], [x - 3, .95, 2.4, 6.1], [x - 1.4, .85, 2.6, 5.9]], d, y); B([[x - 1.5, .62, 3.1, 5.4], [x - .7, .5, 3.4, 5.1], [x, .12, 4, 4.5]], AIRC.dk, y); }   // spinners; the contra-rotating propellers are drawn turning
  B([[-4.6, .25, 3.2, 4.4], [-3, .8, 2.4, 5.2], [-.6, 1.05, 2, 5.6], [4, 1.05, 2, 5.7], [7, .9, 2.4, 5.9]], c, 6.7, 2.4);   // wheel pods
  A.dome(-22.3 * M, 0, 1.5, 1.1, 4, 6.8, AIRC.glass).glass(18.4 * M, 20.8 * M, 1.7, 5, 7.2, 1.2).dome(22.4 * M, 0, 1.1, .9, 3, 5.4, AIRC.glass);   // tail gunner, flight deck, the navigator's nose
  A.dome(-9.6 * M, 0, 1.5, 1.2, 6, 7.7, d).fill(-10.8 * M, -9.8 * M, -.5, .5, 6.8, 7.4, (x, y) => Math.abs(y) > .2, AIRC.dk); for (const s of [-1, 1]) A.dome(-18.6 * M, s * .95 * M, .7, .5, 4, 5.6, AIRC.glass);   // the gun turret behind the wing and the gunners' blisters
  for (const [y, x] of [[6.7, 6.6], [13.1, 3.4]]) A.soot(x * M, (x - 8) * M, y * M, 1.3, .75); A.crew(19.9 * M, -.6, .4, AIRC.dk).crew(19.9 * M, .6, .4, AIRC.dk).door(11 * M, 13.6 * M, .6, 1.8).door(-3.4 * M, -.4 * M, .6, 2).nav(-10.4 * M, 24.7 * M).dash(-5.4 * M, 14.8 * M, -9 * M, 22.6 * M, rgba(176, 80, 62)); for (const x of [6, -6, -12.6]) A.dome(x * M, 0, .5, .5, 6.6, 7.6, AIRC.dk);
  for (const y of [4.4, 10.4, 17]) { const x = 12.3 - y * .74; for (const s of [-1, 1]) A.fill((x - 4.2) * M, (x - .3) * M, s * y * M - .16, s * y * M + .16, 4.6, 6, null, d); }   // wing fences
  for (const y of [9, 15.6, 21.4]) A.seam((-.8 - (y - 7.4) * .45) * M, y * M, (.8 - (y - 7.4) * .45) * M, y * M, .2);   // between flaps and ailerons
  for (const x of [14.8, 8, -5.4, -13]) A.seam(x * M, 0, x * M, 2.2); return A.seam(2 * M, 2 * M, -8.2 * M, 23.6 * M).seam(-1 * M, 8.6 * M, -1 * M, 12.4 * M).seam(8.2 * M, 4 * M, -5 * M, 21.6 * M, .1).seam(-18.4 * M, 1.4 * M, -22 * M, 6.8 * M).stars(-4 * M, 19 * M, 1.7).V;
}
function airMig25() {
  const A = new Air(54, 38, 13).bend('mig25'), c = airGrey(rgba(186, 192, 194), 55), d = rgba(156, 162, 166);
  A.body([[-8, 1.3, 2, 5], [8, 1.55, 1.8, 5.4], [14, 1.55, 1.9, 5.2], [17, 1.4, 2, 5], [20, 1.05, 2.2, 4.6], [22.4, .6, 2.6, 4], [24.4, .15, 3, 3.5], [25.6, .1, 3.1, 3.4]], c).pair(2.4, [[-20, 1.3, 1.2, 4.6], [-10, 1.5, .8, 5], [5.6, 1.4, .8, 5], [8.6, 1.1, .8, 5]], c, 4).box(-18, 6, -2, 2, 1.6, 4.6, c); for (const s of [-1, 1]) A.fill(7.6, 10.4, s * 2.35 - 1.05, s * 2.35 + 1.05, 1.2, 4.8, (x, y, z) => z < 4.8 - (x - 7.6) * .1 && x < 8 + (4.8 - z) * .7, AIRC.black);
  A.wing([[0, 3.6], [-10.2, 15.8], [-14.6, 15.8], [-12.5, 3.4]], 4, .7, c).wing([[-14.2, 3.4], [-21.6, 9.8], [-23, 8.6], [-20.6, 4.2], [-19, 3.2]], 1.8, .6, d).fins(-9, -20, -19, -23, 2.9, 4.8, 12, d, .8); airPipe(A, -19.4, 1.7, 3, 1.5, 3);
  A.crew(15, 0, .5).soot(-15, -20, 1.8, 1.6, .6).door(-2, 2, .8, 3).door(5, 8, .4, 1.4).seam(-6, 0, -6, 3.8).seam(4, 0, 4, 3.4).nav(-12, 15.6).dash(-6, 5, -10.4, 14.4, rgba(150, 90, 80)).box(-1, 4, -.5, .5, 5.2, 5.8, d);
  return A.glass(12.4, 18, 1, 4.2, 6, 3.6).paint(21, 26, -1.4, 1.4, () => AIRC.dk).stores(-9.8, 7.4, 9, .55, AIRC.white, 2).stores(-11.6, 10.2, 8.4, .5, AIRC.white, 2).seam(-10.4, 4, -12.6, 15.4).seam(-2, 4.8, -10.4, 14.8, .12).seam(0, 0, 0, 3.8).seam(-12, 0, -12, 3.8).stars(-9.4, 12.6, 1.3).V;
}
function airAn2() {   // biplane: the upper wing is longer and a little ahead of the lower
  const A = new Air(34, 48, 13).bend('an2'), c = airGrey(rgba(110, 118, 70), 56, 4, 3), d = rgba(84, 92, 54);
  A.wing([[5.6, 1.6], [5.4, 15.6], [4.2, 17], [.8, 17], [.4, 1.6]], 1.6, .6, d).body([[-15, .5, 3, 5], [-6, 1.8, 1.4, 6], [7, 2.1, 1, 6.6], [12, 1.8, 1.6, 6]], c, 0, 2.6).body([[11, 2.1, 1.4, 6], [14.6, 2, 1.6, 5.8]], AIRC.dk).body([[14.4, .5, 3.2, 4.4], [15.8, .2, 3.6, 4]], AIRC.steel);
  for (const s of [-1, 1]) A.box(8, 9, s > 0 ? 1.8 : -4.6, s > 0 ? 4.6 : -1.8, 1, 1.7, d).box(7.2, 9.9, s * 4.7 - .55, s * 4.7 + .55, 0, 2.4, AIRC.black);   // the fixed wheels show ahead of the wing
  A.glass(6.6, 11, 1.8, 5, 7.8, 1.4).wing([[7, 0], [6.8, 21], [5.6, 22.8], [1.6, 22.8], [1, 0]], 8.6, .8, (x, y) => Math.abs(((y + 60) % 2.6) - 1.3) < .22 ? cdark(c(x, y), .16) : c(x, y));   // ribs show through the fabric
  for (const s of [-1, 1]) for (const y of [12, 14]) A.box(3, 3.8, s * y - .2, s * y + .2, 2, 8.8, d); A.wing([[-10.4, 0], [-10.4, 7.8], [-11.2, 8.7], [-14.9, 8.7], [-15.6, 7.8], [-15.6, 0]], 4.6, .6, c).fin(-8, -15, -12, -16.4, 0, 5, 9.6, d);
  A.crew(9, -.8, .5, MAN.hand).crew(9, .8, .5, MAN.hand).soot(11, 3, 1.9, .5, .8).door(-5, -2, 1.1, 1.8).nav(4, 22.4).seam(5.4, 3, 5.4, 21).seam(-12.8, .6, -12.8, 7.6);
  return A.seam(2.6, 8, 2.6, 22.4).stars(4, 17, 1.4).V;
}
// ---- helicopters: rotors are drawn turning over them ----
/* skids, for the light ones */
const airSkids = (A, x0, x1, y) => { for (const s of [-1, 1]) A.box(x0, x1, s * y - .25, s * y + .25, .2, .8, AIRC.dk); for (const x of [x0 + (x1 - x0) * .28, x0 + (x1 - x0) * .72]) A.box(x - .25, x + .25, -y, y, .4, 1, AIRC.dk); return A; };
/* a crewman at an open door, looking out of it to side s: his legs in, his flying helmet with the visor down, and an M60 on its post
   with the belt running up from the box (a medic has no gun) */
function airGunner(A, x, y, s, gun = true) { return A.still(x, y * s, () => airGunnerAt(A, x, y, s, gun)); }
function airGunnerAt(A, x, y, s, gun) {
  const at = (u0, u1, v0, v1, z0, z1, c) => A.box(x + u0, x + u1, Math.min(s * (y + v0), s * (y + v1)), Math.max(s * (y + v0), s * (y + v1)), z0, z1, c), H = rgba(70, 80, 54), S = rgba(92, 94, 62), near = vxClose();
  A.dome(x, s * (y - .1), .95, .75, 3, 5.5, S);
  if (near) { at(-.7, .7, -.3, -.12, 5, 5.7, rgba(150, 146, 112)); for (const q of [-1, 1]) at(q * .55 - .16, q * .55 + .16, .2, 1.1, 4.4, 5.2, S); at(-.3, -.05, 1, 1.3, 4.5, 5.4, KITC.skin); at(.1, .35, 1, 1.3, 4.5, 5.4, KITC.skin); }
  if (gun) { at(-.2, .2, .75, 2, 4.3, 5.15, AIRC.black); at(-.17, .17, 2, 3.3, 4.5, 5, AIRC.dk); at(.25, .75, .9, 1.6, 4, 4.9, rgba(96, 100, 66)); if (near) { at(-.21, .21, 1.9, 2.6, 4.5, 5.2, rgba(66, 68, 68)); at(-.24, .24, 3.1, 3.4, 4.5, 5.1, AIRC.black); at(.1, .55, 1.15, 1.35, 4.9, 5.25, rgba(196, 158, 74)); } }
  A.dome(x, s * (y + .3), .68, .68, 5.2, 7, H);
  if (near) A.paint(x - .7, x + .7, Math.min(s * (y - .4), s * (y + 1)), Math.max(s * (y - .4), s * (y + 1)), (X, Y, k) => {   // visor with a glint, headphones, a seam down the middle
    const v = Y * s - y - .3, u = X - x, d = Math.hypot(u, v); if (d > .7) return 0;
    return v > .22 ? v < .32 ? cdark(H, .4) : u < -.05 && v < .5 ? rgba(150, 186, 200) : rgba(28, 36, 46) : Math.abs(u) > .5 && Math.abs(v) < .2 ? AIRC.black : Math.abs(u) < .09 ? cdark(H, .25) : u < -.1 && v < 0 ? clight(H, .18) : 0;
  });
  return A;
}
/* the cabin is 2.6 m across and the skids 2.9 m (James, 29 Dec: "Should the Huey be a bit broader?") */
const airHuey = med => () => {
  const A = new Air(34, 20, 9, 99, 1, 1.12).bend('huey'), c = airGrey(rgba(86, 94, 62), 61, 4, 3), d = rgba(62, 68, 44); airSkids(A, -3, 10.4, 3.6);
  A.body([[-16, .5, 3.2, 4.8], [-7.2, .95, 2.6, 5], [-5.8, 1.3, 2.2, 5.1], [-1.8, 3.3, 1.2, 5.4], [8.6, 3.3, 1.2, 5.4], [12, 2.6, 1.2, 4.2], [14.4, .9, 1.6, 3]], c, 0, 3).body([[-5, .7, 5, 6.6], [-2, 1.3, 4.8, 7], [4, 1.2, 4.8, 6.8], [5.4, .5, 5, 6]], d).box(-5.6, -4.6, -.5, .5, 5.4, 6.4, AIRC.burnD);
  A.glass(9, 13.8, 2.6, 3.2, 4.8, 0).box(9.4, 13.4, -.2, .2, 4, 4.9, c).paint(7.8, 9.4, -2.6, 2.6, (x, y) => Math.abs(y) > .4 ? rgba(70, 110, 84) : 0); A.wing([[-10.4, .4], [-10.5, 3.45], [-11.9, 3.45], [-11.9, .4]], 3.6, .5, c).fin(-13, -15.6, -15, -16.6, 0, 4.4, 7.8, d);
  if (med === true) A.still(2.6, 0, () => A.paint(-1.4, 6.6, -3, 3, (x, y) => { const X = x - 2.6, r = Math.hypot(X, 0); return Math.abs(X) < 2.8 && Math.abs(y) < 2.8 ? (Math.abs(X) < .6 && Math.abs(y) < 2.1 || Math.abs(y) < .6 && r < 2.1 ? AIRC.red : AIRC.white) : 0; })); else for (const s of [-1, 1]) A.box(.6, 4.4, s * 3.4 - .2, s * 3.4 + .2, 2, 4.4, AIRC.black);
  A.crew(10.9, -1.3, .55, KITC.canL).crew(10.9, 1.3, .55, KITC.canL).soot(-4.6, -13, 0, .8, .7).door(4.6, 7.6, 2.3, 3.3).seam(-3, 0, -3, 2.8).seam(-9.6, .1, -9.6, .7).dome(2.5, 0, .8, .8, 6.8, 7.8, AIRC.hub).box(1.9, 3.1, -1.9, 1.9, 7, 7.3, AIRC.hub).paint(-2.4, 4, -1.4, 1.4, (x, y, k) => Math.abs(Math.abs(y) - 1.05) < .2 ? cdark(k, .3) : 0).paint(4, 5, -.8, .8, () => AIRC.black).paint(-15.8, -14.8, -.6, .6, () => rgba(196, 160, 60)).nav(3, 3.3); if (!med) for (const s of [-1, 1]) airGunner(A, 1.4, 3.3, s);   // a gunner in each door (James, 29 Dec: "Do any of the Huey's have door gunners?")
  return A.V;
};
function airCobra() {
  const A = new Air(36, 20, 9, 99, 1, 1.14).bend('apache'), c = airGrey(rgba(82, 92, 62), 62, 4, 2), d = rgba(60, 68, 46); airSkids(A, 0, 11, 2.7);
  A.body([[-16.4, .5, 3, 4.6], [-3, .9, 1.8, 5], [2, 1.5, 1.2, 5.6], [10, 1.3, 1.2, 4.6], [14.6, .8, 1.4, 3], [16.2, .4, 1.8, 2.6]], c, 0, 2.6).body([[-3.6, .7, 5, 6.4], [0, 1.4, 4.4, 6.8], [4, 1.1, 4.4, 6.6]], d).box(-4.4, -3.4, -.5, .5, 5.2, 6.2, AIRC.burnD).glass(5.4, 13.4, .95, 3.4, 5.8, 1.9);
  A.box(13.6, 14.8, -.6, .6, .6, 1.8, AIRC.dk).box(14.6, 17.4, -.25, .25, .8, 1.4, AIRC.black).wing([[3.4, 1], [2.8, 4.1], [.4, 4.1], [.4, 1]], 2.4, .5, c).stores(-.8, 2.5, 5, .65, rgba(96, 102, 80), 1).stores(-1, 3.8, 4.4, .5, rgba(130, 134, 108), .9);   // M65 turret and gun, rocket pods, TOW
  A.crew(11.4, 0, .5, KITC.canL).crew(7.6, 0, .5, KITC.canL).soot(-3.6, -13, 0, .8, .7).seam(-3, 0, -3, .9).seam(-9, 0, -9, .7).door(-1.6, 1.4, .6, 1.3).dome(1.4, 0, .7, .7, 6.6, 7.8, AIRC.hub).paint(4, 4.9, -.9, .9, () => AIRC.black).paint(-16, -15, -.6, .6, () => rgba(196, 160, 60)).nav(1.4, 4);
  return A.wing([[-8, .5], [-8.5, 2.3], [-9.8, 2.3], [-9.8, .5]], 3.4, .5, c).fin(-12.6, -15.6, -15.6, -17.2, 0, 4.2, 8, d).seam(2, 0, 2, 1.4).V;
}
function airAH64() {
  const A = new Air(42, 26, 11, 99, 1, 1.15).bend('ah64'), c = airGrey(rgba(76, 86, 58), 63, 4, 3), d = rgba(56, 64, 44);
  A.body([[-19, .5, 3.4, 5], [-6, 1, 2.2, 5], [0, 1.6, 1.4, 5.6], [10, 1.4, 1.4, 5], [15, 1, 1.4, 3.6]], c, 0, 2.6).pair(2.4, [[-3.8, .7, 3.6, 5.2], [-1.8, 1.3, 3, 6.2], [3, 1.2, 3, 6.2], [4, .8, 3.4, 5.6]], d); for (const s of [-1, 1]) A.box(-4.6, -3.4, s * 2.4 - .7, s * 2.4 + .7, 3.8, 5.2, AIRC.burnD);
  A.glass(4.6, 13.6, 1.15, 4, 6.8, 2.2).dome(16, 0, 1.5, 1.2, 1.4, 3.8, AIRC.dk).box(17, 17.4, -.4, .4, 2, 3, AIRC.glint).box(11, 12, -.6, .6, .4, 1.4, AIRC.dk).box(12, 17, -.25, .25, .4, .9, AIRC.black).pair(1.6, [[1, .5, 1.2, 2.6], [11, .8, 1.2, 3], [13.2, .3, 1.4, 2.4]], c);   // nose sensors, chain gun, side fairings
  A.wing([[4.6, 1.4], [4.3, 6.6], [1.9, 6.6], [1.4, 1.4]], 2.8, .6, c).stores(-.2, 3.4, 5.4, .8, rgba(92, 98, 74), .9); for (const o of [-.65, .65]) A.stores(.6, 5.3 + o, 4.8, .5, rgba(56, 60, 52), 1).stores(.4, 5.3 + o, 4.8, .42, rgba(56, 60, 52), 2.1);   // rocket pod, Hellfires
  A.crew(11.4, 0, .5, KITC.canL).crew(7.4, 0, .5, KITC.canL).soot(-4, -13, 1.4, 1.2, .5).seam(2.6, 1.3, 2.6, 3.2).door(-4.4, -1.4, 1.8, 3).door(-7.6, -6.4, .3, .9).box(2.4, 3.6, -1.4, 1.4, 7, 7.4, AIRC.hub).seam(3.2, 0, 3.2, 1.4).nav(3, 6.5).paint(-19, -18.2, -.6, .6, () => rgba(196, 160, 60)).dash(3.2, 2, 3, 6, cdark(d, .2));
  return A.wing([[-16, .3], [-16.4, 3.9], [-16.8, 4.2], [-18.6, 4.2], [-18.9, .3]], 3.6, .5, c).fin(-14, -18.4, -17.4, -20, 0, 4.4, 9.4, d).dome(3, 0, 1.2, 1.2, 6, 8, AIRC.hub).seam(-2, 0, -2, 1.6).seam(-9, 0, -9, 1).V;
}
function airUH60() {
  const A = new Air(38, 22, 10, 99, 1, 1.26).bend('uh60'), c = airGrey(rgba(80, 90, 60), 64, 4, 3), d = rgba(58, 66, 44);
  A.body([[-17.4, .5, 3.2, 5], [-6, 1.2, 1.8, 5], [-3, 2.7, 1.2, 5.4], [11, 2.7, 1.2, 5.4], [13.6, 2.35, 1.2, 4.3], [15.4, 1.6, 1.3, 3.5], [16.3, .85, 1.5, 3], [16.6, .4, 1.7, 2.7]], c, 0, 2.8).pair(1.9, [[-5, .6, 5, 6.2], [-3, 1.1, 4.8, 7], [4.4, 1, 4.8, 6.8]], d).body([[1, .9, 5, 7.2], [8, .7, 5, 6]], c); for (const s of [-1, 1]) A.box(4, 4.9, s * 1.9 - .7, s * 1.9 + .7, 5.2, 6.4, AIRC.black).box(-6, -4.8, s * 2.1 - .6, s * 2.1 + .6, 5, 6.2, AIRC.burnD).paint(-1, 6.4, s * 2.4 - .5, s * 2.4 + .5, (x) => Math.floor(x + 3) % 4 === 0 ? 0 : AIRC.glass);
  A.glass(10.8, 15.2, 2.1, 3, 4.9, 0).box(11, 15, -.2, .2, 4, 5, c); A.wing([[-14.7, .4], [-15.2, 4.9], [-16.5, 4.9], [-17, .4]], 3, .6, c).fin(-12, -16.4, -16, -18.2, 0, 4.4, 8.8, d);
  A.crew(12.2, -1, .55, KITC.canL).crew(12.2, 1, .55, KITC.canL).soot(-5.6, -14, 1.4, 1.2, .55).box(3.2, 4.4, -1.6, 1.6, 7, 7.4, AIRC.hub).dome(3.8, 0, .9, .9, 6.8, 8, AIRC.hub).seam(8.4, 0, 8.4, 2.7).seam(-3.2, 0, -3.2, 2.5).seam(-13, 0, -13, .8).paint(8.6, 10.4, -1.9, 1.9, (x, y) => Math.abs(y) > .5 ? rgba(66, 98, 92) : 0).paint(-17.2, -16.2, -.6, .6, () => rgba(196, 160, 60)).nav(-15.8, 4.8); for (const s of [-1, 1]) A.box(6.8, 7.3, s * 3.1 - .8, s * 3.1 + .8, 3.6, 4.2, AIRC.black);
  return A.seam(0, 0, 0, 2.6).seam(-9, 0, -9, 1).usaf(-8, 0, .7).V;
}
const airMH6 = load => () => {
  const A = new Air(28, 20, 8).bend('mh6'), c = rgba(48, 52, 46), d = rgba(36, 39, 36); airSkids(A, 0, 9.6, 3.2);
  A.body([[-12.4, .4, 2.6, 3.6], [-1.6, .7, 2.2, 4], [.8, 1.8, 1.2, 4.8], [3.4, 2.2, 1, 5], [7.8, 2.1, 1, 4.6], [9.8, 1.7, 1.1, 3.9], [11, 1, 1.5, 3.2], [11.4, .4, 1.8, 2.8]], c, 0, 2.2).glass(5.4, 11, 1.9, 2.4, 5.2, 0).box(6, 10.8, -.2, .2, 3.6, 5.3, c).dome(2.6, 0, 1.6, 1, 4.6, 6.4, d);
  A.fin(-10, -12.6, -11.6, -13, 0, 3, 6, d).wing([[-11.2, 0], [-11.4, 2.6], [-12.8, 2.6], [-12.8, 0]], 5.8, .5, d); for (const s of [-1, 1]) A.box(.6, 7, s * 3.3 - .8, s * 3.3 + .8, 1.4, 2, rgba(66, 72, 58));   // the bench outside each door
  if (load) for (const s of [-1, 1]) for (const x of [2, 4.6]) { A.dome(x, s * 3.3, 1.1, .9, 2, 4.2, rgba(92, 88, 60)); A.dome(x, s * 3.1, .7, .7, 3.6, 5.2, rgba(68, 78, 50)); }
  A.crew(8.4, -.95, .55, KITC.canL).crew(8.4, .95, .55, KITC.canL).soot(-.4, -8, 0, .6, .4).seam(1.2, 0, 1.2, 1.9).seam(-6, 0, -6, .5).box(2, 3.2, -1.1, 1.1, 6, 6.4, AIRC.hub).door(3.4, 5.4, 1, 1.9).nav(-12, 2.5);
  return A.V;
};
function airChinook() {
  const A = new Air(48, 18, 11).bend('chinook'), c = airGrey(rgba(86, 96, 62), 65, 5, 3), d = rgba(62, 70, 46);
  A.body([[-22.6, 1.6, 2, 6], [-18, 2.9, 1.4, 6.4], [15.5, 2.9, 1.2, 6], [19.4, 2.6, 1.2, 5.4], [21.3, 2.1, 1.3, 4.3], [22.3, 1.5, 1.5, 3.6], [22.8, .8, 1.7, 3.1]], c, 0, 3.4).pair(3.5, [[-15, .5, 1.6, 3], [-12, 1.2, 1.2, 3.6], [11, 1.2, 1.2, 3.6], [14, .4, 1.6, 3]], d).body([[-23, .8, 6, 8], [-19, 1.6, 5.6, 9.4], [-12, 1.2, 5.8, 7.4]], c).body([[11, .9, 5.6, 6.6], [16, 1.5, 5.4, 7.6], [20, 1, 4.8, 6.4]], c);   // rotor pylons fore and aft
  A.pair(3.3, [[-21.6, .7, 5.4, 6.8], [-19, 1, 5, 7.4], [-14.6, .9, 5, 7.2]], d); for (const s of [-1, 1]) A.box(-15, -14.2, s * 3.3 - .6, s * 3.3 + .6, 5.4, 6.8, AIRC.black).box(-22.2, -21.2, s * 3.3 - .6, s * 3.3 + .6, 5.4, 6.8, AIRC.burnD).paint(-8, 12, s * 2.6 - .3, s * 2.6 + .3, (x) => ((x + 30) % 4) < 1.1 ? AIRC.glass : 0);
  A.crew(20.6, -1.1, .55, KITC.canL).crew(20.6, 1.1, .55, KITC.canL).soot(-21.4, -23, 3, .9, .6).door(9, 12, 1.4, 2.6).door(-8, -4, 1.5, 2.7).seam(3.4, 0, 3.4, 2.9).seam(-5.4, 0, -5.4, 2.9).box(16.4, 17.6, -1.7, 1.7, 8, 8.4, AIRC.hub).box(-17.6, -16.4, -1.7, 1.7, 9.8, 10.2, AIRC.hub).paint(-6.4, -5.2, -2.2, 2.2, (x, y, k) => Math.abs(y) > 1 ? cdark(k, .2) : 0).nav(-20, 3.7);
  return A.glass(19, 22.8, 2.1, 3, 5.2, 0).box(19, 22.6, -.2, .2, 4, 5.3, c).dome(17, 0, 1, 1, 7, 8.8, AIRC.hub).dome(-17, 0, 1, 1, 8.6, 10.6, AIRC.hub).seam(8, 0, 8, 2.9).seam(-1, 0, -1, 2.9).seam(-10, 0, -10, 2.9).paint(-10, 8, -.5, .5, (x, y, q) => cdark(q, .16)).V;
}
function airCH53() {
  const A = new Air(40, 16, 11, 99, 1, 1.67).bend('ch53'), c = airGrey(rgba(116, 126, 114), 66, 4, 3), d = rgba(88, 98, 88);
  A.body([[-18, .5, 3.6, 5.4], [-14.7, .75, 3.2, 5.6], [-12.2, 1.2, 2.7, 5.7], [-9.2, 2, 2, 5.8], [-6.5, 2.4, 1.4, 6], [13, 2.4, 1.2, 6], [16.1, 1.9, 1.4, 4.6], [17.6, 1.3, 1.7, 3.8], [18.4, .6, 2, 3.2]], c, 0, 3).pair(3.4, [[-3, .5, 1.2, 2.8], [0, 1.2, 1, 3.6], [7, 1.2, 1, 3.6], [9, .4, 1.4, 3]], d).wing([[5.4, 3.4], [5, 5], [2.4, 5], [2, 3.4]], 2, .7, c).stores(-3, 5.5, 14, .72, d, .6);
  A.pair(2.1, [[-2.4, .7, 5.2, 7], [0, 1, 5, 7.4], [5.4, .9, 5, 7.2]], d).body([[-4, .7, 5.6, 7.6], [2, 1.2, 5.6, 8.2], [7, .7, 5.6, 6.8]], c); for (const s of [-1, 1]) A.box(5, 5.9, s * 2.1 - .6, s * 2.1 + .6, 5.4, 6.8, AIRC.black);
  A.crew(15, -.85, .4, KITC.canL, 2.1).crew(15, .85, .4, KITC.canL, 2.1).soot(-2.6, -8, 2, .8, .6).box(2.4, 3.6, -1.5, 1.5, 8, 8.4, AIRC.hub).dome(3, 0, .8, .8, 8, 9.2, AIRC.hub).door(9, 11, 1.2, 2.2).seam(-4.4, 0, -4.4, 2.3).seam(-9, 0, -9, 1.2).seam(12, 0, 12, 2.3).seam(-1, 0, -1, 2.4).nav(4, 6).usaf(-7.4, 0, .6);
  return A.glass(13, 17, 1.7, 3.4, 5.4, 0).box(13.2, 16.8, -.2, .2, 4.4, 5.5, c).body([[17.6, .2, 2, 2.4], [19.8, .2, 2, 2.4]], AIRC.dk).fin(-13, -17.6, -17, -19, -.5, 4.6, 9.6, d, -.8).fill(-17.8, -15.2, .2, 5.2, 8, 9.2, (x, y, z) => x < -15.2 - (y - .2) * .17 && x > -17.8 + (y - .2) * .1 && Math.abs(z - 8.3 - (y < 2 ? (y - .2) * .3 : .5)) < .3, c).seam(3, 0, 3, 2.4).V;
}
function airGazelle() {
  const A = new Air(32, 24, 8).bend('gazelle'), c = airCamo([rgba(86, 92, 58), rgba(56, 60, 42), rgba(106, 86, 56)], [.4, .3, .3], .25, 67), d = rgba(58, 62, 42); airSkids(A, -.6, 9.4, 2.8);
  A.body([[-14.4, .5, 2.4, 3.8], [-2, .8, 2, 4.2], [0, 1.8, 1.2, 4.6], [5, 2.3, 1, 5], [9, 1.7, 1, 4], [11.6, .4, 1.6, 2.6]], c, 0, 2.2).glass(4.4, 11.4, 2.1, 2, 5.2, 2.6, d).body([[-3.4, .5, 4, 5.4], [0, 1.1, 4, 6], [3, .8, 4.2, 5.8]], d).box(-4.2, -3.2, -.4, .4, 4.4, 5.2, AIRC.burnD);
  A.fin(-10.6, -13.4, -13.2, -15.4, 0, 2.6, 6.6, c, 0, 1).fill(-14.6, -12.4, -.9, .9, 2.8, 5.2, (x, y, z) => Math.hypot(x + 13.5, z - 4) < 1.1, AIRC.dk).wing([[-10.7, .3], [-10.7, 2.8], [-11.9, 2.8], [-11.9, .3]], 3, .5, c);   // the fan in the fin
  for (const s of [-1, 1]) A.box(1.2, 2, s > 0 ? 1.6 : -5, s > 0 ? 5 : -1.6, 2.6, 3.2, d);
  A.crew(8.2, -.95, .55, KITC.canL).crew(8.2, .95, .55, KITC.canL).soot(-3.6, -10, 0, .6, .7).seam(1, 0, 1, 2).seam(-6, 0, -6, .7).box(1, 2.2, -1.1, 1.1, 6, 6.3, AIRC.hub).box(5.4, 6.4, -1.4, -.5, 5, 6, AIRC.dk).paint(-9.8, -9, -.6, .6, () => rgba(196, 160, 60));
  return A.stores(-1.2, 3.9, 5, .5, rgba(120, 116, 82), 1.6).stores(-1.2, 5, 5, .5, rgba(120, 116, 82), 1.6).V;   // HOT launchers
}
/* Puma HC.1 of the RAF: a deep round-sided cabin, two Turmos side by side on the roof with round intakes over the cockpit, wheels in a
   bulge low on each side at the back of the cabin, a tail rotor on the right and one tailplane on the left. True size: nose at 18, tail at -23 */
function airPuma() {
  const G0 = rgba(70, 88, 52), S0 = rgba(96, 102, 102), c = (x, y) => { const g = Math.sin(x * .3 + Math.sin(y * .5 + 1) * 1.5 + vnoise(x * .22 + 40, y * .22 + 40, 91) * 3) > .05, k = vnoise(x * .6 + 9, y * .6 + 9, 92); return k > .7 ? cdark(g ? G0 : S0, .07) : k < .26 ? clight(g ? G0 : S0, .06) : g ? G0 : S0; }   /* hard-edged dark green and grey */, d = (x, y) => cdark(c(x, y), .14), cowl = airGrey(rgba(82, 88, 76), 93, 3, 2), A = new Air(56, 32, 14).bend('puma'), warm = rgba(44, 38, 32);
  A.body([[-22.4, .55, 4.4, 6.2], [-14, 1.05, 3.4, 6.6], [-7.4, 1.9, 2.2, 6.9], [-4.4, 3.1, 1.2, 7.2], [-1, 3.45, 1, 7.4], [9.6, 3.45, 1, 7.4], [13.4, 3, 1.1, 6.2], [15.6, 2.6, 1.4, 5], [17.4, 1.7, 1.8, 4.2], [18.4, .6, 2.3, 3.5]], c, 0, 3);
  A.pair(3.7, [[-6, .3, 1.4, 2.6], [-4, 1, .9, 3.6], [.4, 1.05, .9, 3.6], [2.6, .3, 1.4, 2.8]], d); for (const s of [-1, 1]) A.box(-2.8, -.8, s * 4 - .45, s * 4 + .45, 0, 1.4, AIRC.black);   // the wheels in their bulges
  /* roof: the engines in front of the gearbox, the oil cooler behind it */
  A.pair(1.45, [[2.4, 1.1, 6.8, 9.2], [4, 1.35, 6.8, 9.6], [9, 1.25, 6.8, 9.3], [10.4, 1.05, 7, 8.9]], cowl, 3).body([[-6.4, .8, 6.6, 8], [-3.4, 1.7, 6.8, 9.2], [1, 2.1, 6.8, 9.8], [3.4, 1.9, 6.8, 9.6], [4.8, .7, 6.8, 8.6]], d, 0, 2.6);
  for (const s of [-1, 1]) {
    A.fill(10.2, 11, s * 1.45 - 1, s * 1.45 + 1, 6.9, 8.9, (x, y, z) => Math.hypot(y - s * 1.45, z - 7.9) < 1.15, (x, y, z) => Math.hypot(y - s * 1.45, z - 7.9) > .78 ? AIRC.steel : AIRC.black).box(10.9, 11.3, s * 1.45 - .3, s * 1.45 + .3, 7.6, 8.2, AIRC.steel);   // round intakes, a bullet in each
    A.box(2.2, 3.7, s * 2.6 - .55, s * 2.6 + .55, 7.6, 8.9, AIRC.burnD).box(2.5, 3.3, s * 3 - .3, s * 3 + .3, 7.9, 8.8, AIRC.black);   // exhausts, out to the sides
    A.paint(-3.4, 2, s * 2.9 - .6, s * 2.9 + .6, (x, y, k) => cmix(k, warm, clamp((x + 3.4) / 6, 0, .5)));   // soot behind them
    A.paint(5, 8.4, s * 1.45 - .7, s * 1.45 + .7, x => Math.floor((x + 9) * 1.5) & 1 ? cdark(d(x, s), .28) : 0);   // cooling louvres
    A.paint(-2.6, 8.4, s * 2.95 - .4, s * 2.95 + .4, x => { const q = (x + 3) % 2.8; return q < 1.7 ? q < .4 ? AIRC.glint : AIRC.glass : 0; });   // cabin windows
  }
  A.glass(11.4, 17.2, 2.55, 3.2, 6.9, 0); A.paint(11, 17.4, -2.7, 2.7, (x, y, k) => Math.abs(y) < .24 || Math.abs(Math.abs(y) - 1.6) < .17 || Math.abs(x - 13) < .2 ? cdark(c(x, y), .3) : x < 13 ? rgba(74, 104, 96) : 0);   // windscreen in four panes under two roof windows
  A.box(17.4, 18.6, -.45, .45, 1.8, 2.5, AIRC.dk).box(15.8, 16.2, -1.98, -1.62, 5, 6.6, AIRC.dk);   // landing lamp, pitot post
  A.fin(-15.6, -21, -20.4, -23.4, 0, 5, 11.4, c, 0, 1.05).fill(-22.4, -19.4, -5.8, -.2, 8, 8.7, (x, y) => x < -19.8 - (-y - .2) * .24 && x > -22.4 + (-y - .2) * .04, c).box(-22.6, -21.2, 0, 1.3, 9.6, 10.6, AIRC.hub).box(-23.4, -23, -.25, .25, 9, 9.6, AIRC.red);
  A.round(-9.8, 0, [[.6, AIRC.red], [1.3, AIRC.navy]]);   // low-visibility roundel on the boom
  return A.seam(-2.8, 1.6, -2.8, 3.4).seam(8.6, 0, 8.6, 3.4, .26).seam(3, 2.4, 3, 3.4).seam(-12.6, 0, -12.6, 1).seam(-6.8, .2, -6.8, 1.7).V;
}
/* Lynx AH.1 of the Army Air Corps, drawn again on 29 Dec (James: "That Lynx still looks a bit odd"). At true size, so it needs no BEND: the mast is at
   4.65, and from there it is 4.57 m to the nose and 7.6 m to the tail rotor. What makes a Lynx from above: more than a metre of solid nose ahead of a
   steep two-piece windscreen, green windows in the roof over the seats, a cabin that narrows smoothly into the boom behind the engines, thin skids
   just showing at its sides, small TOW launchers close in, and half a tailplane on the right of the swept tail */
function airLynx() {
  const G0 = rgba(84, 100, 60), K0 = rgba(44, 48, 39), A = new Air(44, 26, 12), c = (x, y) => { const q = x * .3 + y * .3 + vnoise(x * .24 + 50, y * .24 + 50, 83) * 2.6; return ((q % 3) + 3) % 3 < 1.05 ? K0 : vnoise(x * .5 + 9, y * .5 + 9, 84) > .62 ? cdark(G0, .07) : G0; }   /* broad black patches across the green */,
    d = (x, y) => cdark(c(x, y), .1), tube = rgba(92, 98, 66), rail = rgba(50, 54, 42), warm = rgba(74, 66, 56), skid = rgba(58, 66, 46), roof = rgba(84, 128, 104);
  for (const s of [-1, 1]) { A.box(1.6, 13, s * 3.1 - .2, s * 3.1 + .2, 0, .5, skid).box(13, 13.8, s * 3.1 - .2, s * 3.1 + .2, .3, .9, skid); for (const x of [3.4, 9.6]) A.box(x - .2, x + .2, s > 0 ? 1.8 : -3.1, s > 0 ? 3.1 : -1.8, .4, 1.4, skid); }
  A.body([[-17.9, .5, 4, 5.3], [-12, .62, 3.6, 5.6], [-6.4, .92, 2.8, 5.9], [-3.6, 1.4, 2.1, 6.1], [-.6, 2.15, 1.5, 6.3], [2.4, 2.85, 1.2, 6.4], [10.6, 2.85, 1.2, 6.4], [11.8, 2.75, 1.2, 6.1], [13.7, 2.55, 1.2, 4.3], [15.4, 2.25, 1.3, 3.8], [16.8, 1.7, 1.5, 3.4], [17.6, 1.1, 1.8, 3], [17.9, .7, 2, 2.8]], c, 0, 3);
  /* the engine deck: one smooth cowling, two Gems side by side behind the gearbox, their intakes ahead and short pipes behind */
  A.body([[-2.4, .5, 5.8, 6.8], [-.6, 1.7, 5.8, 7.8], [2, 2.1, 5.8, 8.4], [5.6, 1.9, 5.8, 8.6], [8, 1.3, 5.8, 7.8], [9.4, .5, 6, 6.8]], d, 0, 2.8);
  for (const s of [-1, 1]) {
    A.box(5.6, 6.1, s * 1.75 - .4, s * 1.75 + .4, 6.4, 7.6, AIRC.black).box(-2.3, -1.2, s * 1.35 - .42, s * 1.35 + .42, 6, 7.1, AIRC.burnD).box(-2.2, -1.6, s * 1.35 - .25, s * 1.35 + .25, 6.6, 7.15, AIRC.black);   // intakes, exhausts
    A.paint(-.4, 2, s * 1.2 - .65, s * 1.2 + .65, (x, y, k) => Math.floor((x + 9) * 1.7) & 1 ? cdark(k, .22) : 0);   // cooling louvres
    A.paint(-7, -2.4, s * .7 - .7, s * .7 + .7, (x, y, k) => cmix(k, warm, clamp((x + 7) / 7, 0, .45)));   // soot along the boom
    A.paint(7, 9.2, s * 2.7 - .3, s * 2.7 + .3, () => AIRC.glass);   // the window in the sliding door
    A.paint(9.9, 11.4, s * 1.35 - .8, s * 1.35 + .8, () => roof);   // a green window in the roof over each seat
    A.paint(10.4, 12.6, s * 2.65 - .3, s * 2.65 + .3, () => AIRC.glass);   // the door windows beside them
  }
  /* the windscreen: two flat panes on the slope, a pillar between them, the roof's edge above and the solid nose below */
  A.paint(11.7, 13.9, -2.6, 2.6, (x, y) => Math.abs(y) < .26 || Math.abs(y) > 2.4 ? cdark(c(x, y), .1) : (y < -.8 && y > -1.8 || y > .8 && y < 1.4) && x > 12.4 - y * .15 && x < 13.2 - y * .15 ? AIRC.glint : AIRC.glass);
  if (vxClose()) A.crew(11.1, -1.35, .36, rgba(98, 108, 76)).crew(11.1, 1.35, .36, rgba(98, 108, 76));
  A.box(9.6, 10.9, -1.7, -.75, 6.2, 7.5, K0).box(10.8, 11.1, -1.55, -.9, 6.5, 7.3, AIRC.glint);   // the TOW sight, on the roof over the left seat
  A.seam(14.4, 0, 14.4, 2.2, .2).seam(14.4, .9, 17, .7, .14).box(16.4, 17, -.3, .3, 1.2, 1.8, AIRC.dk).box(14.2, 14.45, -.12, .12, 3.8, 5, AIRC.dk);   // the avionics hatch, landing lamp, pitot post
  /* the swept tail: tail rotor gearbox on the left, half a tailplane on the right */
  A.fin(-13.6, -16.6, -16.6, -18.2, 0, 4.6, 10.2, c, 0, .9).fill(-18.1, -15.9, .2, 5.2, 9.6, 10.2, (x, y) => x < -15.9 - (y - .2) * .16 && x > -18.1 - (y - .2) * .02, (x, y) => clight(c(x, y), .06)).box(-17.9, -16.7, -1, 0, 8.8, 9.7, AIRC.hub).box(-18.2, -17.9, -.2, .2, 7.8, 8.3, AIRC.red);
  /* eight TOWs: two tubes over two in a small launcher each side, on a stub just behind the doors */
  for (const s of [-1, 1]) {
    A.box(2.6, 3.8, s > 0 ? 2.2 : -4.2, s > 0 ? 4.2 : -2.2, 3.2, 3.8, rail).box(2.9, 3.5, s * 4.55 - .9, s * 4.55 + .9, 3.8, 4.1, rail);
    for (const y of LYNX_TUBE) for (const z of [1.9, 2.9]) { const Y = s * y; A.fill(1, 5.4, Y - .42, Y + .42, z, z + .9, (x, q, h) => Math.hypot(q - Y, h - z - .45) <= .45, (x, q, h) => x > 5.1 ? rgba(150, 146, 112) : x < 1.3 ? AIRC.black : x > 1.9 && x < 2.2 || x > 4.2 && x < 4.5 ? rail : h > z + .7 ? clight(tube, .1) : tube); }
  }
  A.door(5.8, 10, 2.2, 2.75, .2).seam(.2, .4, .2, 2.4).seam(-9.4, 0, -9.4, .9);
  return A.round(-11.2, 0, [[.3, rgba(150, 44, 38)], [.68, rgba(44, 58, 104)]]).V;   // the low-visibility Army roundel
}
const LYNX_TUBE = [4.1, 5];   // how far out the two columns of TOW tubes sit
function airHip() {
  const A = new Air(42, 22, 11, 99, 1, 1.36).bend('hip'), c = airCamo([rgba(110, 120, 74), rgba(150, 136, 94)], [.56, .44], .16, 68), d = rgba(84, 92, 58);
  A.body([[-19, .5, 3.6, 5.4], [-7.4, 1.3, 2.6, 5.8], [-5, 2.6, 1.6, 6], [12.6, 2.7, 1.2, 6], [15.6, 2.45, 1.3, 5.2], [17.2, 1.8, 1.6, 4.4], [18.1, 1, 1.9, 3.7], [18.4, .4, 2.1, 3.3]], c, 0, 2.6).pair(3.3, [[-3, .5, 1.4, 3.2], [-1, 1.1, 1, 3.8], [6, 1.1, 1, 3.8], [8, .5, 1.4, 3.2]], d).pair(1.2, [[-1, .8, 5.6, 7.6], [2, 1.2, 5.6, 8.2], [8, 1.1, 5.6, 8], [9.4, .7, 5.8, 7.4]], d); for (const s of [-1, 1]) A.box(8.8, 9.8, s * 1.2 - .7, s * 1.2 + .7, 6, 7.6, AIRC.black);
  A.wing([[4, 2.4], [4, 6.6], [2, 6.6], [2, 2.4]], 2.4, .5, d).stores(-.6, 5.2, 6, .8, rgba(96, 100, 82), .8).stores(-.6, 7.2, 5.4, .7, rgba(96, 100, 82), .8).glass(13, 17.6, 1.9, 3.4, 5.4, 0).box(13.2, 17.4, -.2, .2, 4.4, 5.5, c);
  A.crew(15.4, -1, .45, rgba(150, 108, 70)).crew(15.4, 1, .45, rgba(150, 108, 70)).soot(-1, -9, 1.6, 1, .8).box(-1.4, -.6, -2.2, -1.2, 6, 7.2, AIRC.burnD).box(-1.4, -.6, 1.2, 2.2, 6, 7.2, AIRC.burnD).box(2.4, 3.6, -1.7, 1.7, 8.6, 9, AIRC.hub).door(9.4, 12, 1.8, 2.6).seam(-1.6, 0, -1.6, 2.6).seam(-9, 0, -9, 1.2).paint(-2, 9, 2.1, 2.6, (x) => ((x + 20) % 2) < .9 ? AIRC.glass : 0).paint(-2, 9, -2.6, -2.1, (x) => ((x + 20) % 2) < .9 ? AIRC.glass : 0).nav(3, 7.8);
  return A.wing([[-14.2, .4], [-14.8, 3], [-16, 3], [-16.2, .4]], 4.2, .5, c).fin(-14.6, -18.4, -18, -20.2, 0, 4.8, 8.6, d).dome(3, 0, 1.2, 1.2, 7.6, 9.8, AIRC.hub).star(-10.6, 0, 1.1).seam(-5, 0, -5, 2.6).V;
}
function airMi26() {
  const A = new Air(88, 34, 16).bend('mi26'), c = airCamo([rgba(110, 124, 78), rgba(84, 100, 58), rgba(156, 144, 102)], [.4, .28, .32], .09, 69), d = rgba(88, 96, 66);
  A.body([[-41, 1.2, 5, 9], [-24, 2.2, 3.4, 9], [-16, 5, 2, 9.6], [-10, 6.2, 1.6, 10], [28, 6.2, 1.4, 10], [36, 4.8, 1.6, 8.4], [40, 2.2, 2.4, 5.6]], c, 0, 2.7).pair(3, [[-12, 1.6, 8.6, 11.6], [-6, 2.6, 8.4, 13], [16, 2.6, 8.4, 13], [20, 1.8, 8.8, 12.4]], d, 2.8); for (const s of [-1, 1]) A.box(18.8, 20.4, s * 3 - 1.7, s * 3 + 1.7, 9.4, 12, AIRC.black).box(-13.4, -11.6, s * 3.6 - 1.3, s * 3.6 + 1.3, 9, 11.4, AIRC.burnD);
  A.pair(7.6, [[-8, 1, 1.4, 4], [-5, 2.2, .8, 5], [4, 2.2, .8, 5], [7, 1, 1.4, 4]], d).glass(33, 39.6, 3.6, 5, 9, 1.8, c).dome(9, 0, 3, 3, 12, 14.6, AIRC.hub).body([[-2, 1.6, 10, 13.4], [14, 2.2, 10, 13.8]], c);
  A.wing([[-29.8, .8], [-30.6, 8.4], [-32.8, 8.4], [-33.8, .8]], 7, .8, c).fin(-31, -39, -38, -42.4, 0, 8, 15.4, c, .6, 1.4);
  A.star(-23, 0, 1.9); for (const s of [-1, 1]) A.star(24, s * 4.2, 1.5).paint(-6, 26, s * 5.3 - .5, s * 5.3 + .5, (x) => ((x + 40) % 5) < 1.4 ? AIRC.glass : 0);
  A.crew(37, -1.6, .8, rgba(150, 108, 70)).crew(37, 1.6, .8, rgba(150, 108, 70)).soot(-13, -30, 3.4, 2, .7).box(6.6, 11.4, -.8, .8, 14, 15, AIRC.hub).box(8.2, 9.8, -3.6, 3.6, 14, 15, AIRC.hub).door(20, 23.4, 3.6, 5.6).door(-10, -7, 4, 6).seam(12, 3, 12, 6).seam(0, 3, 0, 6).seam(-22, 0, -22, 2.4).nav(-31.8, 8.2);
  return A.seam(-14, 0, -14, 5.4).seam(28, 0, 28, 6).seam(24, 2, 24, 6).seam(-30, 0, -30, 1.8).V;
}
/* a level picture of a model, for badges and for aircraft coming apart (drawDowned cuts it up by the sprite's old measures) */
function airArt(set, w, h) {
  const at = D => { const S = set.S * D, f = vxFrame(vxBaked(set, 0), 0, S, VX_PPM * D, set.shc)[0], p = new PM(w * D, h * D), ox = (S - w * D) / 2, oy = (S - h * D) / 2; for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) p.d[y * p.w + x] = f.get(x + Math.floor(ox), y + Math.floor(oy)); return p; };
  const cv = at(1).canvas(); cv.hd = () => at(4); return cv;
}
/* a round parachute close up: gores running down from the vent, a scalloped skirt with daylight under it, and its lines */
function canopyFine(sov) {
  const k = REL_K / 4, near = k > 1, p = new PM(60 * k, 64 * k), a = sov ? hexc('#d0ccb8') : hexc('#62743c'), b = sov ? hexc('#a8a490') : hexc('#4a5a30'), ln = rgba(40, 40, 34, 190);
  for (let i = 0; i <= 10; i++) p.line((3 + i * 5.4) * k, (24 + Math.sin(i / 10 * Math.PI) * 3) * k, 30 * k, 58 * k, i % 2 ? rgba(40, 40, 34, 120) : ln);
  for (let v = 0; v < 30 * k; v++) for (let u = 0; u < 60 * k; u++) {
    const x = u / k, y = v / k;
    const X = (x + .5 - 30) / 28, Y = (y + .5 - 22) / 20; if (X * X + Y * Y > 1) continue; const t = Math.acos(clamp(X / Math.max(.02, Math.sqrt(1 - Math.min(.98, Y * Y * (Y < 0 ? 1 : 0)))), -1, 1)) / Math.PI * 10, f = t % 1, sk = 23 + Math.sin(X * 1.4 + 1.57) * 2.6 + Math.abs(f - .5) * 3; if (y > sk) continue;
    const l = .16 - X * .3 - (y / 30) * .34 + (f < .5 ? .06 : -.06); let c = (t | 0) % 2 ? a : cmix(a, b, .45); if (f < .1) c = b; if (y > sk - 2) c = cdark(b, .12); if (Math.hypot(x - 30, (y - 4) * 1.6) < 3.2) c = cdark(b, .4); if (near && (Math.abs(f - .55) < .025 || Math.abs((y + Math.abs(f - .5) * 2.4) % 6.5 - 1) < .24)) c = cdark(c, .13); else if (near) c = shade(c, (vnoise(f * 5 + (t | 0) * 9, y * .22, 471) - .5) * .2); p.d[v * 60 * k + u] = l > 0 ? clight(c, Math.min(.3, l)) : cdark(c, Math.min(.35, -l));
  }
  p.outline(OUTLINE_C); return p;
}
/* An aircraft level, and leaning into a turn either way: frame 0 level, 1 and 2 the right wing down, 3 and 4 the left */
const BANK = [0, .2, .42, -.2, -.42];
function bankSet(make, opt) { const Ks = {}; const s = vxSet(p => { const q = Math.round(p * 5), g = vxK(); if (!q) return make(); const K = Ks[g] || (Ks[g] = vxSkin(vxWorn(make(), 'air'))); return vxRoll(K, BANK[q], .05); }, 5, { ...opt, fin: 'air' }); s.bank = true; return s; }
/* aircraft and ships look the same on snow as on grass, so they are made once and kept: making them again whenever a mission changed
   between winter and the other seasons took most of the wait. CANVAS_GUARD empties KEPT when the pictures themselves are lost */
const KEPT = {};
function airInstall() {
  if (KEPT.air) { const A = KEPT.air; Object.assign(SPR, A.sets); for (const k in A.parts) Object.assign(SPR[k], A.parts[k]); Object.assign(SPR.canopy, A.canopy); Object.assign(SPR.canopyS, A.canopyS); SPR.art = A.art; return; }
  const S = SPR, set = (make, a) => bankSet(make, { shadowA: a, soft: 3 }), A = KEPT.air = { sets: {}, parts: {} }, put = (k, make, a) => { S[k] = A.sets[k] = set(make, a); };
  for (const [k, m, a] of [['a10', airA10, 70], ['f111', airF111(), 70], ['f111a', airF111(0), 70], ['f111b', airF111(.28), 70], ['f111c', airF111(.8), 70], ['f111d', airF111(1), 70], ['f4', airF4(false), 70], ['phantom', airF4(true), 60], ['f104', airF104, 60], ['f15', airF15, 60], ['f19', airF19, 60], ['f14', airF14, 60], ['cf18', airCF18, 60], ['tornado', airTornado, 70], ['harrier', airHarrier, 85],
    ['b52', airB52, 60], ['b1', airB1, 70], ['c130', airHerc('c130'), 70], ['ac130', airHerc('ac130'), 70], ['mc130', airHerc('mc130'), 70], ['an12', airHerc('an12'), 70], ['c141', airC141, 60], ['e3', airE3, 50], ['sr71', airSR71, 40], ['tr1', airTR1, 30],
    ['su25', airSu25, 60], ['mig23', airMig23, 60], ['su22', airSu22, 60], ['tu95', airTu95, 70], ['mig25', airMig25, 50], ['ramx', airRamX, 60],
    ['huey', airHuey(false), 80], ['hueyMed', airHuey(true), 80], ['hueyBare', airHuey('bare'), 80], ['apache', airCobra, 80], ['ah64', airAH64, 80], ['uh60', airUH60, 80], ['mh6', airMH6(false), 80], ['mh6L', airMH6(true), 80], ['chinook', airChinook, 80], ['ch53', airCH53, 80], ['lynx', airLynx, 80], ['puma', airPuma, 80], ['gazelle', airGazelle, 80]]) put(k, m, a);
  for (const [k, m] of [['hip', airHip], ['an2', airAn2], ['mi26', airMi26]]) Object.assign(S[k], A.parts[k] = { hull: set(m, 80), wreck: ruinSet(m, { kind: k === 'an2' ? 'plane' : 'heli' }, { soft: 1 }) });
  S.canopy.hd = (A.canopy = { hd: () => canopyFine(false) }).hd; S.canopyS.hd = (A.canopyS = { hd: () => canopyFine(true) }).hd;
  for (const k in S.art) if (S[k] && S[k].vox) { const o = S.art[k]; const B = vxBaked(S[k], 0), fit = (n, a, m) => { const q = Math.ceil(2 * Math.max(-a, a + m * VX_RES) * VX_PPM - 1); return q > n ? n + 2 * Math.ceil((q - n) / 2) : n; }, w = fit(o.width, B.x0, B.nx), h = fit(o.height, B.y0, B.ny); S.art[k] = airArt(S[k], w, h); S.art[k].in = [(w - o.width) / 2, (h - o.height) / 2]; }   // in: how much wider the picture is on each side than the sprite WINGCUT was measured on
  S.art.ramx = airArt(S.ramx, 66, 50); A.art = S.art;
}
