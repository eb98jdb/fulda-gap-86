// ---------------------------------------------------------------------------
// BLOCK MODELS (Dec 2026): units built as 3D block models at 10 cm per block from their real
// dimensions, then rendered from above in all 32 headings with world-space light, cast self-shadow and
// ambient occlusion. A set from vxSet stands in for one from rotSet, so a model can replace a hand-drawn sprite.
// Scale is one figure for every unit: VX_PPM pixels per metre (the hand-drawn T-72 hull works out at 2.9).
// ---------------------------------------------------------------------------
const VX_PPM = 2.9;
/* the size of a block. 10 cm, except while a model is being made for the closest zoom (vxBakedFine), when it is 5 cm: the same
   lines of code then give rounder shapes and thinner edges. Work in metres, or in blocks times vxK(), and both come out alike.
   Parts that only make sense that close ask vxClose() */
let VX_RES = .1;
const vxK = () => Math.round(.1 / VX_RES), vxClose = () => VX_RES < .1;
/* while a model is being made for the closest zoom its parts are only noted down (Vox.q) and filled in afterwards a few at a time, so a
   big ship does not hold up a frame; anything that looks at the blocks (V.c) first has all of them filled in */
let VX_LATE = false;
class Vox {
  // a box of space in metres, x forward, y to the right, z up; origin at the model's pivot
  constructor(x0, x1, y0, y1, z1) {
    this.x0 = x0; this.y0 = y0; this.nx = Math.ceil((x1 - x0) / VX_RES); this.ny = Math.ceil((y1 - y0) / VX_RES); this.nz = Math.ceil(z1 / VX_RES);
    this.b = new Uint32Array(this.nx * this.ny * this.nz); this.q = VX_LATE ? [] : null;
  }
  /* true proportions (29 Dec, James): everything put in from here on is drawn kx as long and ky as wide (1 or less), so a vehicle first drawn
     too big comes to its real measurements. Anything under .3 m is moved whole, never thinned. KIT's lines and paint follow it */
  slim(kx, ky) { this.fit = [kx, ky]; return this; }
  get c() { if (this.q && this.q.length) this.settle(Infinity); return this.b; }
  settle(ms) { const Q = this.q, end = performance.now() + ms; if (!Q) return true; this.q = null; let i = 0; while (i < Q.length && (i === 0 || performance.now() < end)) { const e = Q[i++]; if (typeof e === 'function') e(); else if (ms > 1e5 || !this.slabs(e, Q, i)) this.fill(...e); } Q.splice(0, i); this.q = Q; return !Q.length; }
  // fill every block whose centre passes test(x, y, z) with col (a colour or a function of x, y, z)
  slabs(e, Q, i) {   // a part of more than 80,000 blocks is cut into layers, each a job of its own
    if (e.cut) return false; const r = VX_RES, n = (e[1] - e[0]) * (e[3] - e[2]) / r / r, k0 = Math.floor(Math.max(0, e[4]) / r), k1 = Math.min(this.nz, Math.ceil(e[5] / r)), h = Math.max(1, Math.floor(80000 / n)); if (k1 - k0 <= h) return false; const L = [];
    for (let k = k0; k < k1; k += h) { const p = e.slice(); p.cut = true; p[4] = Math.max(e[4], k * r); p[5] = Math.min(e[5], (k + h) * r); L.push(p); } Q.splice(i, 0, ...L); return true;
  }
  fill(bx0, bx1, by0, by1, bz0, bz1, test, col) {
    if (this.q) { this.q.push([bx0, bx1, by0, by1, bz0, bz1, test, col]); return this; }
    if (this.fit) {
      const side = (a, b, k) => { if (b - a >= .3) return [a * k, b * k, v => v / k]; const d = (a + b) / 2 * (k - 1); return [a + d, b + d, v => v - d]; }, [X0, X1, ix] = side(bx0, bx1, this.fit[0]), [Y0, Y1, iy] = side(by0, by1, this.fit[1]), T = test, C = col;
      bx0 = X0; bx1 = X1; by0 = Y0; by1 = Y1; if (T) test = (x, y, z) => T(ix(x), iy(y), z); if (typeof C === 'function') { col = (x, y, z) => C(ix(x), iy(y), z); col.flat = C.flat || C.length < 3; }
    }
    const C = this.b;
    const r = VX_RES, i0 = Math.max(0, Math.floor((bx0 - this.x0) / r)), i1 = Math.min(this.nx - 1, Math.ceil((bx1 - this.x0) / r)),
      j0 = Math.max(0, Math.floor((by0 - this.y0) / r)), j1 = Math.min(this.ny - 1, Math.ceil((by1 - this.y0) / r)),
      k0 = Math.max(0, Math.floor(bz0 / r)), k1 = Math.min(this.nz - 1, Math.ceil(bz1 / r));
    const own = typeof col === 'function', w = i1 - i0 + 1, memo = own && w > 0 && j1 >= j0 && k1 > k0 && (col.flat || col.length < 3) ? new Float64Array(w * (j1 - j0 + 1)).fill(-1) : null;   // a colour that asks only for x and y is the same at every height, so it is worked out once a column
    for (let k = k0; k <= k1; k++) { const z = (k + .5) * r; if (z < bz0 || z > bz1) continue; for (let j = j0; j <= j1; j++) { const y = this.y0 + (j + .5) * r; if (y < by0 || y > by1) continue; for (let i = i0; i <= i1; i++) { const x = this.x0 + (i + .5) * r;
      if (x < bx0 || x > bx1 || (test && !test(x, y, z))) continue;
      let q = col; if (memo) { const m = (j - j0) * w + i - i0; q = memo[m]; if (q < 0) q = memo[m] = col(x, y, z) >>> 0; } else if (own) q = col(x, y, z); C[(k * this.ny + j) * this.nx + i] = q; } } }
    return this;
  }
  box(x0, x1, y0, y1, z0, z1, col) { return this.fill(x0, x1, y0, y1, z0, z1, null, col); }
  // a sloped plate: the top falls linearly from zA at xA to zB at xB
  slope(x0, x1, y0, y1, z0, xA, zA, xB, zB, col) { return this.fill(x0, x1, y0, y1, z0, Math.max(zA, zB), (x, y, z) => z <= zA + (zB - zA) * clamp((x - xA) / (xB - xA), 0, 1), col); }
  // cylinder along an axis ('x', 'y' or 'z') through (cx, cy, cz)
  cyl(ax, cx, cy, cz, r, a0, a1, col) {
    if (ax === 'x') return this.fill(a0, a1, cy - r, cy + r, cz - r, cz + r, (x, y, z) => (y - cy) ** 2 + (z - cz) ** 2 <= r * r, col);
    if (ax === 'y') return this.fill(cx - r, cx + r, a0, a1, cz - r, cz + r, (x, y, z) => (x - cx) ** 2 + (z - cz) ** 2 <= r * r, col);
    return this.fill(cx - r, cx + r, cy - r, cy + r, a0, a1, (x, y) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r, col);
  }
  // a dome: a super-ellipse in plan (rx forward/back can differ: rxF, rxB) whose height falls off to the rim
  dome(cx, cy, rxF, rxB, ry, z0, z1, p, col) {
    return this.fill(cx - rxB, cx + rxF, cy - ry, cy + ry, z0, z1, (x, y, z) => { const u = (x - cx) / (x > cx ? rxF : rxB), v = (y - cy) / ry, q = Math.abs(u) ** p + Math.abs(v) ** p; if (q > 1) return false; return z <= z0 + (z1 - z0) * Math.sqrt(Math.max(0, 1 - q ** (2 / p) * .85)); }, col);
  }
  // a flat plate cut to a polygon in plan
  plate(pts, z0, z1, col) { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); return this.fill(Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys), z0, z1, this.outline(pts), col); }
  // inPoly for fill: the outline is the same at every height, so each place is worked out once (it was the slowest part of a big bomber)
  // k: points a metre, for a model drawn to another scale (02z_air.js)
  outline(pts, k = 1) {
    const M = new Uint8Array(this.nx * this.ny), R = [], n = pts.length;   // R: where the outline crosses each row, so a place costs two or three comparisons and not a walk round every corner
    const row = y => { const X = []; for (let i = 0, j = n - 1; i < n; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y)) X.push((xj - xi) * (y - yi) / (yj - yi) + xi); } return X; };
    return (x, y) => { const q = Math.floor((y / k - this.y0) / VX_RES), o = q * this.nx + Math.floor((x / k - this.x0) / VX_RES); let m = M[o]; if (!m) { const X = R[q] || (R[q] = row(y)); m = 1; for (let i = 0; i < X.length; i++) if (x < X[i]) m = 3 - m; M[o] = m; } return m === 2; };
  }
}
function inPoly(x, y, P) { let o = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) o = !o; } return o; }
// inPoly for a fill, which asks place by place along a row: where the outline crosses the row is worked out once for each row (30 Dec: this doubled the time the page took to open)
function rowPoly(P) {
  let at = NaN, X = [];
  return (x, y) => { if (y !== at) { at = y; X = []; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y)) X.push((xj - xi) * (y - yi) / (yj - yi) + xi); } } let o = false; for (const q of X) if (x < q) o = !o; return o; };
}
// camouflage painted in plan: noise picks one of the colours, so the pattern lies across hull and turret alike
function vxCamo(cols, sc, seed, wts) {
  const paint = (x, y) => { const n = vnoise(x * sc + 40, y * sc + 40, seed) * .75 + vnoise(x * sc * 3 + 9, y * sc * 3, seed + 1) * .25; let a = 0; for (let i = 0; i < cols.length; i++) { a += wts[i]; if (n < a) return cols[i]; } return cols[cols.length - 1]; };
  if (!WINTER || cols.length !== 2) return paint;   /* two tones is a Soviet vehicle: on a snow map it wears worn whitewash */
  return (x, y) => vnoise(x * .9 + 3, y * .9, seed + 9) > .42 ? hash2(Math.floor(x * 10), Math.floor(y * 10), seed) < .15 ? VXC.wash2 : VXC.wash : paint(x, y);
}
/* A model seen from above. vxSet makes a set that drawRot can draw: nothing is built until a heading is first wanted, then
   that heading alone is rendered, at the size the level of detail asks for (rotFrame in 01_core.js, hdRot in 08b_detail.js).
   make(phase) gives the model, phase 0 to 1 being how far the track links have moved along */
/* only the model's size is wanted here, so its blocks wait in the queue and are never filled in, unless the model looks at itself while it is made */
function vxSized(make) { const was = VX_LATE; VX_LATE = true; try { return make(0); } finally { VX_LATE = was; } }
function vxSet(make, ph = 1, opt = {}) {
  const V = opt.ext ? null : vxSized(make), ext = opt.ext || Math.hypot(Math.max(-V.x0, V.x0 + V.nx * VX_RES), Math.max(-V.y0, V.y0 + V.ny * VX_RES)), L = () => Array.from({ length: ph }, () => []);
  return { n: opt.n || 32, S: Math.ceil(ext * 2 * VX_PPM) + 4, lazy: true, vox: true, make, fin: opt.fin || (opt.ground || opt.char || opt.shadowA ? 0 : 'veh'), char: !!opt.char, soft: opt.soft || 0, ground: !!opt.ground, bk: [], shc: rgba(8, 10, 6, opt.shadowA ?? 95), fr: L(), sh: L() };
}
/* the model boiled down to what is seen from above: height, colour and how sheltered each block is */
function vxBaked(set, p, made) { const g = vxBaking(set, p, made); let r = g.next(); while (!r.done) r = g.next(); return r.value; }
function* vxBaking(set, p, made) {
  if (set.bk[p]) return set.bk[p]; const V = made || set.make(p / set.fr.length); if (V.Hm) return (set.bk[p] = V);   /* tipped models come as a height map already */
  if (V.pipes) set.pipes = V.pipes;
  const nx = V.nx, ny = V.ny, nz = V.nz, r = VX_RES, B = V.c, Hm = new Float32Array(nx * ny).fill(-1), Cm = new Uint32Array(nx * ny);
  for (let k = nz - 1, n = nx * ny; k >= 0; k--) for (let o = 0, q = k * n; o < n; o++, q++) if (B[q] && !Cm[o]) { Hm[o] = (k + 1) * r; Cm[o] = B[q]; }   // layer by layer from the top, as the blocks lie in memory
  yield;
  if (set.char) vxBurn(Hm, Cm, nx, ny, set.ruin ? p : 0); else if (set.fin) vxFinish(Hm, Cm, nx, ny, set.fin, V.folk);
  yield; for (let q = 0; q < set.soft; q++) { if (q) yield; const F = Hm.slice(); for (let j = 2; j < ny - 2; j++) for (let i = 2; i < nx - 2; i++) { const o = j * nx + i, h = F[o]; if (h < 0) continue; let s = 0, m = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const g = F[o + b * nx + a]; if (Math.abs(g - h) < r * 1.6) { s += g; m++; } } Hm[o] = s / m; } }   // aircraft skins: a curve one block high at a time is smoothed, so tapering bodies don't show terraces
  yield;
  set.bk[p] = vxField(Hm, Cm, nx, ny, V.x0, V.y0); set.bk[p].ground = set.ground; return set.bk[p];
}
/* the same model in 5 cm blocks. Bare earth stays as it is */
function vxBakedFine(set, p) { const g = vxFining(set, p); let r = g.next(); while (!r.done) r = g.next(); return r.value; }
/* in steps, the model and then what is seen of it bit by bit, so a frame need not carry it all; the block size is put back between them */
function* vxFining(set, p) {
  if (set.ground) return vxBaked(set, p); const F = set.bf || (set.bf = []); if (F[p]) return F[p];
  const was = VX_RES, s = Object.create(set); s.bk = []; s.soft = set.soft * 2; let V;
  VX_RES = .05; VX_LATE = true; try { V = set.make(p / set.fr.length); } finally { VX_RES = was; VX_LATE = false; } yield;
  for (let done = !V.q; !done;) { if (F[p]) return F[p]; VX_RES = .05; try { done = V.settle(5); } finally { VX_RES = was; } yield; } if (F[p]) return F[p]; V.q = null;
  for (const g = vxBaking(s, p, V); ;) { let q; VX_RES = .05; try { q = g.next(); } finally { VX_RES = was; } if (q.done) return F[p] || (F[p] = q.value); yield; }
}
/* the slopes and the sheltered places, worked out from the height map */
function vxField(Hm, Cm, nx, ny, x0, y0) {
  const r = VX_RES, g = vxK(), hAt = (i, j) => (i < 0 || j < 0 || i >= nx || j >= ny) ? 0 : Math.max(0, Hm[j * nx + i]), AO = new Float32Array(nx * ny), GX = new Float32Array(nx * ny), GY = new Float32Array(nx * ny);   // AO: how far a block sits below its neighbourhood, so crevices and the foot of the turret darken
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const o = j * nx + i; if (Hm[o] < 0) continue; let s = 0, m = 0; for (let dj = -4 * g; dj <= 4 * g; dj += 2 * g) for (let di = -4 * g; di <= 4 * g; di += 2 * g) { s += Math.max(0, hAt(i + di, j + dj) - Hm[o]); m++; } AO[o] = clamp(1 - s / m * 1.6, .45, 1); GX[o] = (hAt(i + 1, j) - hAt(i - 1, j)) / (2 * r); GY[o] = (hAt(i, j + 1) - hAt(i, j - 1)) / (2 * r); }
  return { nx, ny, x0, y0, Hm, Cm, AO, GX, GY, r };
}
/* burnt out: soot over everything, rust and bare metal showing through, paint left in a few places, the thin plates sagging */
function vxBurn(Hm, Cm, nx, ny, v = 0) {   // v: which look. 0 sooty, 1 burnt from the back with paint left in front, 2 burnt right through to rust and ash
  const soot = rgba(36, 31, 27), metal = rgba(112, 100, 88), ash = rgba(134, 126, 116), rust = rgba(126, 76, 46), g = vxK();
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const o = j * nx + i; if (Hm[o] < 0 || Cm[o] === HOLE) continue; const n = vnoise(i / g * .16 + v * 30, j / g * .16, 141), m = vnoise(i / g * .5, j / g * .5 + v * 30, 142) + (v === 2 ? .1 : 0), h = hash2(i, j, 143);
    let c = cmix(soot, metal, clamp(lum(Cm[o]) * 1.5 * (.5 + n), 0, 1)); if (g > 1) { const q = vnoise(i * .22, j * .035, 144), b = Math.abs(vnoise(i * .1 + 9, j * .1, 145) - .5); if (q > .68) c = cdark(c, .3); else if (q < .26) c = cmix(c, ash, .28); if (b < .018) c = cdark(c, .45); else if (b < .04) c = cmix(c, rust, .5); }   /* close to: runs of soot and ash, paint blistered along cracks */ if (n > .6) c = cmix(c, ash, (n - .6) * 1.8); if (m > .66) c = cmix(c, rust, .55); if (v === 2 && n > .45) c = cmix(c, ash, .25); if (v === 1) { const k = clamp((i / nx - .42) * 2.2 + (n - .5) * 1.4, 0, .75); c = cmix(c, cdark(Cm[o], .3), k); } if (h > .93) c = clight(c, .12); Cm[o] = c; Hm[o] = Math.max(.1, Hm[o] - (m > .74 ? .2 : 0)); }
}
// ---- a model tipped nose-up ----
/* only the outside of the model matters: its blocks with an open side, as x, y, z, colour */
function vxSkin(V) { const g = vxSkinning(V); let r; do r = g.next(); while (!r.done); return r.value; }
function* vxSkinning(V) {   // the same a layer at a time, for a big model made while the game is running
 
  const { nx, ny, nz, c } = V, X = [], N = [], C = []; for (let k = 0; k < nz; k++, yield) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const o = (k * ny + j) * nx + i; if (!c[o]) continue; if (i && j && k && i < nx - 1 && j < ny - 1 && k < nz - 1 && c[o - 1] && c[o + 1] && c[o - nx] && c[o + nx] && c[o - nx * ny] && c[o + nx * ny]) continue; 
    let a = 0, b = 0, d = 0; for (let w = -2; w <= 2; w++) for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const I = i + u, J = j + v, Q = k + w; if (I < 0 || J < 0 || Q < 0 || I >= nx || J >= ny || Q >= nz || !c[o + (w * ny + v) * nx + u]) { a += u; b += v; d += w; } }   /* which way the surface faces: toward the empty blocks around it */
    const l = Math.hypot(a, b, d) || 1; X.push(i, j, k); N.push(a / l, b / l, d / l); C.push(c[o]); }
  return { X: Int16Array.from(X), N: Float32Array.from(N), C: Uint32Array.from(C), nx, ny, nz, V };
}
/* the skin tipped nose-up by p about the middle, as a height map vxFrame can light */
function vxTip(K, p, hk = .05) {
  const { X, N, C, V } = K, r = VX_RES, nx = K.nx + 8 * vxK(), ny = K.ny, Hm = new Float32Array(nx * ny).fill(-1), Cm = new Uint32Array(nx * ny), W = new Int32Array(nx * ny), cp = Math.cos(p), sp = Math.sin(p), cx = -V.x0 / r, g = vxK(), cz = K.cz ?? 9 * g;
  let lo = 1e9; for (let i = 0; i < C.length; i++) lo = Math.min(lo, (X[i * 3] - cx) * sp + (X[i * 3 + 2] - cz) * cp);
  for (let i = 0; i < C.length; i++) { const dx = X[i * 3] - cx, dz = X[i * 3 + 2] - cz, x = dx * cp - dz * sp + cx + 4 * g, z = (dx * sp + dz * cp - lo + 1) * r; for (const q of [-.35, .35]) for (const [a, b] of [[q, q * sp], [-q * sp, q]]) { const u = Math.round(x + a), o = X[i * 3 + 1] * nx + u; if (u >= 0 && u < nx && z > Hm[o]) { Hm[o] = z; Cm[o] = C[i]; W[o] = i; } if (!b) break; } }
  for (let q = 0; q < 2; q++) { const F = Hm.slice(); for (let j = 2; j < ny - 2; j++) for (let i = 2; i < nx - 2; i++) { const o = j * nx + i, h = F[o]; if (h < 0) continue; let s = 0, m = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const g = F[o + b * nx + a]; if (Math.abs(g - h) < r * 2.6) { s += g; m++; } } Hm[o] = s / m; } }
  const B = vxField(Hm, Cm, nx, ny, V.x0 - 4 * g * r, V.y0);
  for (let o = 0; o < nx * ny; o++) if (Hm[o] >= 0) { const i = W[o] * 3, a = N[i] * cp - N[i + 2] * sp, z = Math.max(.12, N[i] * sp + N[i + 2] * cp); B.GX[o] = -a / z; B.GY[o] = -N[i + 1] / z; if (p > .5) B.AO[o] = Math.min(1, .55 + B.AO[o] * .5); }   // lit by the way each block faces, not by the steps between blocks
  B.hk = hk; B.lift = Math.abs(p) > .5 ? .35 : .12; return B;
}
/* the same tipped over sideways: the skin with its axes swapped, tipped, and swapped back. a above 0 puts the right wing down */
function vxRoll(K, a, hk) {
  const S = K.side || (K.side = (() => { const X = K.X.slice(), N = K.N.slice(); for (let i = 0; i < X.length; i += 3) { const x = X[i], n = N[i]; X[i] = X[i + 1]; X[i + 1] = x; N[i] = N[i + 1]; N[i + 1] = n; } return { X, N, C: K.C, nx: K.ny, ny: K.nx, nz: K.nz, cz: K.cz, V: { x0: K.V.y0, y0: K.V.x0 } }; })()), B = vxTip(S, -a, hk), w = B.nx, h = B.ny;
  const T = (A, M) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) M[i * h + j] = A[j * w + i]; return M; }, n = w * h;
  return { nx: h, ny: w, x0: B.y0, y0: B.x0, Hm: T(B.Hm, new Float32Array(n)), Cm: T(B.Cm, new Uint32Array(n)), AO: T(B.AO, new Float32Array(n)), GX: T(B.GY, new Float32Array(n)), GY: T(B.GX, new Float32Array(n)), hk: B.hk, lift: B.lift, r: B.r };
}
const VX_SUN = (() => { const L = [-.55, -.62, .56], n = Math.hypot(...L), h = Math.hypot(L[0], L[1]) / n; return { x: L[0] / n, y: L[1] / n, z: L[2] / n, hx: L[0] / n / h, hy: L[1] / n / h, hz: L[2] / n / h }; })();   // from the upper left, as the hand-drawn art
/* one heading: S pixels square at ppm pixels a metre, each pixel averaged over several points, lit in the world's light and shading itself */
function vxFrame(B, a, S, ppm, shc) { const g = vxFraming(B, a, S, ppm, shc); let q; do q = g.next(); while (!q.done); return q.value; }
function* vxFraming(B, a, S, ppm, shc) {   // a few rows at a time, for pictures made while the game runs
  const { nx, ny, Hm, Cm, AO, GX, GY, hk = .05, lift = .04, r } = B, SS = ppm > 9 ? 2 : ppm > 4 ? 3 : 4, fr = new PM(S, S), sh = new PM(S, S), ca = Math.cos(a), sa = Math.sin(a), U = VX_SUN, need = B.ground ? 1 : SS * SS / 2, step = .15 / r;
  /* steps in blocks: across the screen, and from a block toward the sun */
  const ux = ca / r, uy = -sa / r, vx = sa / r, vy = ca / r, qx = (U.hx * ca + U.hy * sa) * step, qy = (-U.hx * sa + U.hy * ca) * step, ox = -B.x0 / r, oy = -B.y0 / r;
  for (let y = 0; y < S; y++) { if ((y & 15) === 15) yield; for (let x = 0; x < S; x++) {
    let R = 0, G = 0, Bl = 0, hit = 0;
    for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
      const wx = (x + (sx + .5) / SS - S / 2) / ppm, wy = (y + (sy + .5) / SS - S / 2) / ppm, mx = wx * ux + wy * vx + ox, my = wx * uy + wy * vy + oy; if (mx < 0 || my < 0 || mx >= nx || my >= ny) continue;
      const o = (my | 0) * nx + (mx | 0), h = Hm[o]; if (h < 0) continue;
      const nmx = -GX[o], nmy = -GY[o], lam = Math.max(0, ((nmx * ca - nmy * sa) * U.x + (nmx * sa + nmy * ca) * U.y + U.z) / Math.sqrt(nmx * nmx + nmy * nmy + 1));
      let sd = 1, px = mx, py = my, z = h + lift; for (let t = 1; t < 18; t++) { px += qx; py += qy; z += .15 * U.hz; if (px < 0 || py < 0 || px >= nx || py >= ny) break; if (Hm[(py | 0) * nx + (px | 0)] > z) { sd = .62; break; } }   // walk toward the sun over the model
      const k = clamp((.58 + .8 * lam * sd) * AO[o] * (.92 + h * hk), 0, 1.45), c = Cm[o], w = Math.min(1, lam * sd); R += Math.min(255, (c & 255) * k * (.95 + .08 * w)); G += Math.min(255, ((c >>> 8) & 255) * k); Bl += Math.min(255, ((c >>> 16) & 255) * k * (1.1 - .15 * w)); hit++;   /* w: how much sun; sunlit faces a little warm, shaded ones a little blue from the sky */
    }
    if (hit < need) continue; fr.d[y * S + x] = rgba(R / hit, G / hit, Bl / hit, B.ground ? 255 * hit / SS / SS : 255); sh.d[y * S + x] = shc;
  } }
  if (B.ground) return [fr, sh];   /* bare earth fades into the grass: no outline */
  /* a one-pixel dark outline, and the same rim of light as the hand-drawn sprites */
  const f = fr.d, out = []; for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) { const o = y * S + x; if (!f[o] && (f[o - 1] || f[o + 1] || f[o - S] || f[o + S])) out.push(o); } for (const o of out) { f[o] = OUTLINE_C; sh.d[o] = shc; }
  if (RIM_LIGHT) for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) { const o = y * S + x, c = f[o]; if (!c || c === OUTLINE_C) continue; const ul = f[o - 1] === OUTLINE_C || f[o - S] === OUTLINE_C, dr = f[o + 1] === OUTLINE_C || f[o + S] === OUTLINE_C; if (ul && !dr) f[o] = clight(c, .18); else if (dr && !ul) f[o] = cdark(c, .18); }
  return [fr, sh];
}

// ---- colours ----
const VXC = {
  wash: rgba(208, 212, 208), wash2: rgba(178, 184, 180),   // winter whitewash
  sovG: rgba(104, 116, 66), sovG2: rgba(88, 100, 56), sovD: rgba(62, 68, 42), rub: rgba(34, 34, 30), trk: rgba(58, 56, 50), trkL: rgba(92, 88, 78), metal: rgba(70, 72, 68), steel: rgba(108, 110, 104),
  wood: rgba(112, 86, 54), drum: rgba(70, 78, 52), glass: rgba(70, 104, 120), glassL: rgba(150, 196, 210), lamp: rgba(196, 200, 170), white: rgba(220, 220, 210), black: rgba(26, 26, 24),
  natoG: rgba(96, 108, 66), natoB: rgba(114, 90, 60), natoK: rgba(44, 44, 38), canvas: rgba(118, 110, 80), olive: rgba(84, 86, 56),
  hindS: rgba(168, 152, 104), hindG: rgba(100, 110, 66), hindB: rgba(126, 104, 70),
};
// ---- T-72A, 1986: hull 6.95 x 3.59 m, gun 9.53 m overall, cast dome turret ----
function vxT72Hull(ph = 0) {
  const V = new Vox(-3.7, 3.6, -1.85, 1.85, 1.8), cam = vxCamo([VXC.sovG, VXC.sovG2], .35, 61, [.62, .38]);
  // tracks, shown where they run out beyond the fenders at the front and back; links every 0.17 m
  const link = (x) => ((x / .17 + ph) % 1 + 1) % 1 < .5 ? VXC.trk : VXC.trkL;
  for (const s of [-1, 1]) {
    V.fill(-3.45, 3.45, s < 0 ? -1.73 : 1.15, s < 0 ? -1.15 : 1.73, 0, .82, (x, y, z) => { const e = Math.max(0, Math.abs(x) - 2.85); return z <= .82 - e * 1.2; }, x => link(x));
    // fender with rubber side skirt along its outer edge
    V.box(-3.3, 3.35, s < 0 ? -1.79 : 1.2, s < 0 ? -1.2 : 1.79, .84, .9, cam);
    V.box(-3.1, 2.9, s < 0 ? -1.8 : 1.7, s < 0 ? -1.7 : 1.8, .5, .92, (x) => (((x + 3.1) / .75) % 1) < .13 ? VXC.black : VXC.rub);
    // stowage and fuel boxes on the fenders
    for (const [a, b] of s > 0 ? [[-2.9, -2.0], [-1.85, -.95], [-.8, .1], [.25, 1.1]] : [[-2.9, -1.9], [-1.7, -.6], [1.4, 2.4]]) V.box(a, b, s < 0 ? -1.72 : 1.28, s < 0 ? -1.28 : 1.72, .9, 1.28, (x, y) => Math.abs(x - (a + b) / 2) > (b - a) / 2 - .06 ? VXC.sovD : cam(x, y));
  }
  // hull: flat roof, steep upper glacis, low engine deck at the back with its grilles
  V.box(-3.3, 2.0, -1.2, 1.2, 0, 1.38, cam);
  V.slope(1.9, 3.48, -1.2, 1.2, 0, 2.0, 1.38, 3.45, .55, cam);
  V.slope(1.9, 3.48, -.12, .12, 1.0, 2.2, 1.44, 3.3, .78, VXC.sovD);   // the V-shaped splash board on the glacis
  V.box(3.3, 3.5, -1.5, 1.5, .3, .68, VXC.sovD);   // dozer blade folded under the nose
  V.cyl('z', 1.75, 0, 0, .28, 1.3, 1.44, VXC.metal); V.box(2.05, 2.15, -.25, .25, 1.3, 1.5, BMP_SCOPE);   // driver's hatch and periscope
  V.box(-3.2, -2.3, -1.0, 1.0, 1.3, 1.5, (x) => (Math.floor(x * 10 + .01) & 1) ? VXC.black : VXC.sovD); V.box(-2.1, -1.55, -.95, .95, 1.3, 1.5, (x, y) => x < -2.05 || x > -1.65 || Math.abs(y) > .85 ? VXC.sovD : cam(x, y));   // engine grilles
  V.box(-3.25, -1.0, -.06, .06, 1.38, 1.46, VXC.sovD);
  V.cyl('y', -3.5, 0, 1.0, .3, -1.25, -.45, VXC.drum); V.cyl('y', -3.5, 0, 1.0, .3, .45, 1.25, VXC.drum);   // two 200-litre drums on the back plate
  V.cyl('y', -3.42, 0, 1.52, .13, -1.6, 1.6, VXC.wood);   // unditching log
  V.box(-3.36, -3.2, -1.62, -1.2, .9, 1.55, VXC.sovD);   // snorkel tube stowed on the back
  // exhaust on the left fender with its soot, the tow cables, spare track on the glacis, headlamps in their guards, dirt on the deck
  V.box(-2.35, -1.75, -1.8, -1.6, .9, 1.2, VXC.metal); V.box(-2.4, -1.8, -1.85, -1.75, 1.0, 1.1, VXC.black); KIT.stain(V, -2.3, -3.4, -1.55, .35, .9);
  KIT.cable(V, [[-3.0, 1.1], [-.9, 1.12], [.6, 1.15], [1.9, 1.05], [2.7, .55]]); KIT.links(V, 2.35, -.95, -.25, .95); KIT.links(V, 2.35, .25, .95, .95);
  for (const s of [-1, 1]) { V.box(2.75, 2.95, s * 1.0 - .15, s * 1.0 + .15, .8, 1.2, VXC.lamp); V.box(2.95, 3.05, s * 1.0 - .25, s * 1.0 + .25, .8, 1.25, VXC.black); }
  KIT.line(V, 1.35, -1.15, 1.35, 1.15, .3); KIT.line(V, -1.25, -1.15, -1.25, 1.15, .35); KIT.roll(V, 'x', -2.8, -1.1, 1.42, 1.38, .15); KIT.code(V, 3.0, -.6, .5);
  return V;
}
function vxT72Tur() {
  const V = new Vox(-1.9, 6.3, -1.75, 1.75, 3.1), cam = vxCamo([VXC.sovG, VXC.sovG2], .35, 62, [.62, .38]);
  V.dome(0, 0, 1.25, 1.55, 1.5, 0, 2.28, 2.3, cam);   // the cast turret, wider at the back
  V.box(.9, 1.6, -.55, .55, .7, 1.75, cam);   // gun mantlet
  V.cyl('x', 0, .02, 1.66, .1, 1.5, 6.05, VXC.metal);   // 125 mm gun, 4.6 m beyond the mantlet...
  V.cyl('x', 0, .02, 1.66, .14, 3.1, 4.1, VXC.sovD);   // ...with its thermal sleeve and fume extractor
  V.cyl('z', -.35, .62, 0, .42, 2.0, 2.32, VXC.sovD); V.cyl('z', -.35, .62, 0, .33, 2.28, 2.36, VXC.metal); V.box(-.2, .55, .56, .68, 2.3, 2.42, VXC.black);   // commander's cupola and NSV gun, right
  V.cyl('z', -.35, -.6, 0, .32, 2.0, 2.3, VXC.metal);   // gunner's hatch, left
  V.cyl('z', .55, .58, 0, .22, 1.9, 2.25, cam); V.box(.55, .72, .45, .72, 1.9, 2.22, VXC.lamp);   // L-4 searchlight right of the gun
  for (const s of [-1, 1]) for (let q = 0; q < 4; q++) V.cyl('z', .95 - q * .22, s * (1.18 + q * .08), 0, .07, 1.5, 1.86, VXC.sovD);   // 902A smoke launchers
  V.box(-1.85, -1.3, -.7, .7, 1.2, 1.7, VXC.sovD);   // stowage box on the turret back
  V.box(-1.5, -1.35, -1.25, 1.25, 1.75, 1.82, VXC.white);   // white tactical stripe band (company marking)
  for (const s of [-1, 1]) V.box(-.1, .5, s * .1 - .05, s * .1 + .05, 2.2, 2.3, VXC.sovD);   // tank number on the bin, a lifting rail either side of the roof's middle
  V.box(.15, .5, -.72, -.45, 2.1, 2.4, VXC.sovG2); V.box(.5, .6, -.7, -.47, 2.15, 2.38, BMP_SCOPE);   // gunner's sight
  V.cyl('x', 0, .02, 1.66, .12, 4.4, 4.6, VXC.sovG); V.cyl('x', 0, .02, 1.66, .12, 5.2, 5.4, VXC.sovG); V.box(5.95, 6.15, -.05, .1, 1.6, 1.75, VXC.black);   // sleeve joints, black mouth
  KIT.roll(V, 'y', -.65, .65, -1.62, 1.8, .16); KIT.cans(V, -1.8, .8, 1.3, 1); KIT.whip(V, -1.0, -.95, -.8, .5);
  KIT.man(V, -.35, .62, 2.35, { r: .3, h: rgba(40, 40, 42), b: rgba(74, 76, 80), pad: true });
  return V;
}
// ---- M1 (IPM1), 1986: hull 7.92 x 3.66 m, gun 9.77 m overall, flat angular turret, NATO three-colour ----
function vxM1Hull(ph = 0) {
  const V = new Vox(-4.05, 4.0, -1.86, 1.86, 1.7), cam = vxCamo([VXC.natoG, VXC.natoB, VXC.natoK], .28, 71, [.5, .32, .18]);
  const link = (x) => ((x / .16 + ph) % 1 + 1) % 1 < .5 ? VXC.trk : VXC.trkL;
  for (const s of [-1, 1]) {
    V.fill(-3.85, 3.85, s < 0 ? -1.83 : 1.2, s < 0 ? -1.2 : 1.83, 0, .85, (x, y, z) => z <= .85 - Math.max(0, Math.abs(x) - 3.3) * 1.3, x => link(x));
    V.box(-3.7, 3.45, s < 0 ? -1.86 : 1.22, s < 0 ? -1.22 : 1.86, .8, 1.0, cam);   // fenders
    V.box(-3.6, 3.2, s < 0 ? -1.86 : 1.76, s < 0 ? -1.76 : 1.86, .3, .95, cam);   // armoured side skirts
    V.box(-3.5, -2.3, s < 0 ? -1.75 : 1.3, s < 0 ? -1.3 : 1.75, .92, 1.15, VXC.olive);   // fender stowage boxes
  }
  V.box(-3.75, 2.4, -1.22, 1.22, 0, 1.4, cam);
  V.slope(2.3, 4.0, -1.22, 1.22, 0, 2.4, 1.4, 3.95, .7, cam);   // shallow glacis
  V.box(1.9, 2.25, -.35, .35, 1.38, 1.46, VXC.metal); for (const q of [-.22, 0, .22]) V.box(2.15, 2.3, q - .07, q + .07, 1.38, 1.47, VXC.glass);   // driver's hatch and three periscopes, centre front
  V.fill(-3.7, -1.3, -1.1, 1.1, 1.38, 1.46, (x, y) => (((y + 1.1) * 8 | 0) & 1) === 0 && Math.abs(x + 2.5) < 1.15, VXC.natoK);   // engine deck grilles
  V.box(-3.95, -3.72, -1.15, 1.15, .7, 1.38, VXC.natoK);   // turbine exhaust grille at the back
  for (const s of [-1, 1]) {
  V.box(3.55, 3.75, s * .9 - .15, s * .9 + .15, .8, 1.15, VXC.lamp); V.box(3.75, 3.85, s * .9 - .2, s * .9 + .2, .7, 1.1, VXC.black); KIT.line(V, 3.6, s * .5, 3.75, s * .5, 0, VXC.steel, 1);
  for (const X of [-2.2, -.9, .4, 1.7]) KIT.line(V, X, s * 1.75, X, s * 1.85, .4);   // the skirts' panels
  KIT.code(V, 3.3, s * .75 - .2, .4); V.box(-3.95, -3.8, s * 1.5 - .15, s * 1.5 + .15, .8, 1.1, rgba(150, 44, 34)); KIT.rail(V, -1.2, .6, s * 1.5, 1.0, VXC.natoK); }
  KIT.line(V, -1.2, -1.2, -1.2, 1.2, .35); KIT.line(V, 2.35, -1.2, 2.35, 1.2, .25); KIT.cable(V, [[2.6, -.2], [3.0, .1], [2.7, .5]]); KIT.stain(V, -3.75, -2.6, 0, 1.0, .5);
  return V;
}
/* a1: the M1A1, with the 120 mm M256 in place of the 105 mm M68: a thicker barrel in its thermal sleeve and a fatter bore evacuator, hardly any longer */
function vxM1Tur(p, a1) {
  const V = new Vox(-3.0, 6.0, -1.8, 1.8, 3.3), cam = vxCamo([VXC.natoG, VXC.natoB, VXC.natoK], .28, 72, [.5, .32, .18]);
  // plan: a long wedge, sloped faces at the front, straight sides, the bustle at the back
  const P = [[2.68, -.3], [2.68, .3], [2.6, .75], [1.95, 1.6], [1.4, 1.67], [-1.62, 1.45], [-1.76, 1.3], [-1.76, -1.3], [-1.62, -1.45], [1.4, -1.67], [1.95, -1.6], [2.6, -.75]];
  V.plate(P, 1.4, 2.25, cam);
  V.fill(.4, 2.3, -1.5, 1.5, 2.2, 2.32, (x, y, z) => inPoly(x + .3, y * 1.12, P) && z <= 2.32 - (x - .4) * .05, cam);   /* roof rising a little to the back, inside the wedge */
  V.fill(1.9, 2.7, -1.7, 1.7, 1.4, 2.25, (x, y) => inPoly(x, y, P) && Math.abs(y) > .75 && Math.abs(y) > 1.6 - (x - 1.95) * 1.31 - .12, VXC.natoK);   /* the dark edge of the sloped front faces */
  V.fill(-2.15, -1.76, -1.45, 1.45, 1.6, 2.15, (x, y, z) => z < 1.68 || Math.abs(y) > 1.37 || x < -2.08 || ((x * 7 | 0) & 1 && z < 1.74), VXC.metal);   // bustle rack
  V.box(-2.1, -1.8, -1.3, -.3, 1.6, 2.0, VXC.canvas); V.box(-2.1, -1.8, .1, 1.1, 1.6, 1.92, VXC.olive); V.cyl('y', -1.94, 0, 2.0, .14, -.2, 1.2, VXC.canvas);   // bags, boxes, a rolled tarp in the rack
  for (const [a, b] of [[-.78, -.04], [.06, .8]]) V.box(-1.45, -.42, a, b, 2.25, 2.28, (x, y) => x < -1.36 || x > -.52 || y < a + .09 || y > b - .09 ? VXC.natoK : clight(VXC.natoK, .1)); for (const s of [-1, 1]) for (const x of [-1.3, -.4, .4]) V.box(x, x + .8, s < 0 ? -1.5 : 1.2, s < 0 ? -1.2 : 1.5, 2.2, 2.36, (px, py) => px > x + .7 || Math.abs(py) < 1.27 ? cdark(cam(px, py), .3) : clight(cam(px, py), .1));   /* the stowage boxes along each side */    // ammunition blow-off panels
  V.cyl('z', .2, .5, 0, .46, 2.2, 2.42, VXC.metal); V.box(.3, 1.45, .49, .59, 2.4, 2.5, VXC.black);   // commander's cupola and .50 cal, right
  V.cyl('z', .22, -.5, 0, .4, 2.2, 2.33, VXC.metal); V.box(.3, 1.2, -.5, -.42, 2.3, 2.4, VXC.black);   // loader's hatch and M240, left
  V.box(1.0, 1.55, .6, 1.1, 2.2, 2.45, cam); V.box(1.52, 1.6, .68, 1.02, 2.25, 2.42, VXC.glass);   // gunner's primary sight 'doghouse'
  V.box(2.25, 2.78, -.33, .33, 1.6, 2.28, VXC.natoK);   // mantlet
  if (a1) { V.cyl('x', 0, 0, 1.82, .135, 2.2, 6.0, (x) => Math.abs((x - 2.2) % 1.27) < .07 ? VXC.metal : VXC.natoG); V.cyl('x', 0, 0, 1.82, .21, 3.6, 4.6, VXC.natoK); V.cyl('x', 0, 0, 1.82, .16, 5.84, 6.0, VXC.metal); V.box(5.86, 5.98, -.05, .05, 1.96, 2.06, VXC.metal); }   // 120 mm M256: sleeve in sections, evacuator, collar and muzzle sight
  else { V.cyl('x', 0, 0, 1.82, .09, 2.2, 6.0, VXC.metal); V.cyl('x', 0, 0, 1.82, .14, 3.8, 4.6, VXC.natoK); }   // 105 mm M68 gun and bore evacuator
  for (const s of [-1, 1]) for (let q = 0; q < 6; q++) V.cyl('z', 1.35 - q * .13, s * (1.66 - q * .02), 0, .06, 1.9, 2.18, VXC.natoK);   // M250 smoke launchers
  for (const s of [-1, 1]) { KIT.line(V, .45, s * 1.6, -1.95, s * 1.6, .3); KIT.line(V, .4, s * .25, 1.7, s * .25, .22); V.box(-1.7, -.2, s < 0 ? -1.8 : 1.68, s < 0 ? -1.68 : 1.8, 1.7, 2.1, VXC.olive); KIT.cans(V, -2.05, s * 1.2 - .1, 1.6, 1); KIT.whip(V, -1.75, s * .15, -1.0, s * .9); }   // stowage along the sides, water cans, two aerials
  KIT.line(V, .35, -1.6, .35, 1.6, .28); KIT.net(V, -2.1, -1.8, .45, 1.2, 1.7, .5); V.box(5.9, 6.0, -.1, .1, 1.75, 1.95, VXC.black); V.box(-1.7, -1.5, -.1, .1, 2.2, 2.5, VXC.metal);   // roof seams, net, muzzle, wind sensor
  V.box(.8, 1.1, .49, .59, 2.5, 2.6, VXC.steel); V.box(.62, .8, .62, .82, 2.4, 2.6, KITC.can);
  KIT.man(V, .2, .5, 2.4, { r: .3, h: rgba(72, 78, 58), pad: true });
  return V;
}
// ---- Mi-24V Hind, 1986: fuselage 17.5 m, wings 6.66 m, rotor 17.3 m (drawn by the game), two-tone camouflage ----
function vxHind() {
  const A = new Air(52, 20.4, 11).bend('hind'), c = airCamo([VXC.hindS, VXC.hindG, VXC.hindB], [.42, .4, .18], .11, 81), d = (x, y) => cdark(c(x, y), .16), pod = rgba(96, 102, 84), G = rgba(74, 112, 128);
  /* fuselage: a deep cabin, then a narrow stepped nose, one cockpit above and behind the other */
  A.body([[-26.6, .5, 4.4, 6], [-16, 1, 3.2, 5.8], [-7.6, 1.6, 2, 6], [-4.4, 2.9, 1, 6.6], [5.6, 3, .6, 6.6], [9, 2.7, .6, 5.8], [14, 2.1, .8, 4.4], [18.4, 1.5, 1.2, 3.4], [20.6, .6, 1.8, 2.8]], c, 0, 2.7);
  A.pair(1.55, [[-6.6, .8, 5.6, 7.4], [-4.6, 1.35, 5.4, 8.2], [5.4, 1.35, 5.4, 8.4], [7.6, 1, 5.8, 8]], d, 2.8);   // the two TV3s side by side over the cabin
  for (const s of [-1, 1]) A.dome(8, s * 1.55, 1.1, 1.05, 5.8, 8, AIRC.steel).box(-7.6, -5.4, s * 2.5 - .8, s * 2.5 + .8, 5.6, 7.4, AIRC.burnD).box(-7.4, -6.6, s * 2.7 - .5, s * 2.7 + .5, 6, 7.5, AIRC.black);   // dust filters over the intakes, exhausts turned outward
  /* canopies: the pilot's, then the gunner's in front of it and lower, each with a flat windscreen and a frame */
  A.dome(10.6, 0, 3.2, 1.75, 4.4, 7.4, (x, y) => Math.abs(x - 11.6) < .35 || Math.abs(x - 8.6) < .3 ? d(x, y) : y < -.2 && y > -1.05 && x > 9 && x < 12.9 && x < 11.2 + (x > 12 ? 9 : 0) ? AIRC.glint : G).dome(15.9, 0, 2.5, 1.5, 3, 5.8, (x, y) => Math.abs(x - 16.6) < .35 ? d(x, y) : y < -.25 && y > -.9 && x > 14.6 && x < 17.6 ? AIRC.glint : G);
  if (vxClose()) A.airman(10, 0, .85, rgba(150, 122, 84)).airman(15.4, 0, .75, rgba(150, 122, 84));
  A.paint(17.8, 18.4, -1.2, 1.2, (x, y) => cdark(c(x, y), .25));
  A.dome(19.8, 0, 1, .95, .5, 2.6, AIRC.steel).box(20.4, 23.6, -.22, .22, 1, 1.5, AIRC.black).box(17.6, 19, 1.1, 1.9, 1, 2.4, AIRC.dk).box(17.4, 19, -1.9, -1.1, .8, 2, AIRC.dk).box(11.6, 14.6, 2, 2.3, 3.4, 3.8, AIRC.steel);   // chin turret and its four-barrel 12.7 mm, sight and guidance pods, air-data boom
  /* stub wings: two rocket pods and two Shturm tubes a side */
  A.wing([[4, 2.4], [2.2, 9.3], [-1.6, 9.3], [-1.4, 2.4]], 3, .9, c, -.04);
  for (const s of [-1, 1]) {
    for (const y of [4.8, 7.4]) { A.body([[-2.6, .5, 1.4, 2.6], [-1.6, .95, 1, 3.1], [3.4, .95, 1, 3.1], [4.2, .8, 1.2, 2.9]], pod, s * y).box(4, 4.4, s * y - .55, s * y + .55, 1.4, 2.7, AIRC.black).box(-.2, 1.4, s * y - .3, s * y + .3, 3, 3.7, d(0, y)); }
    A.box(-1.8, 2.4, s * 9.4 - .25, s * 9.4 + .25, 1.6, 4.2, AIRC.dk); for (const o of [-.38, .38]) A.body([[-2.4, .36, 1.9, 2.7], [3.2, .36, 1.9, 2.7]], AIRC.miss, s * 9.4 + o);
  }
  /* boom and tail: a swept fin set over to the left, the tail rotor on its other side, a broad tailplane */
  A.fin(-20.4, -25.6, -24.6, -27.2, 0, 5, 10, c, -.35, 1).wing([[-19.2, .5], [-20.5, 5.1], [-21.4, 5.1], [-22.1, .5]], 4.6, .6, c).box(-26.4, -24.8, -1.3, 0, 8.4, 9.4, AIRC.hub);
  A.dome(0, 0, 1.6, 1.4, 7.6, 9.6, AIRC.hub).box(-.7, .7, -2, 2, 8.6, 9.1, AIRC.hub).body([[-4, .8, 6.6, 8], [-1, 1, 6.8, 8.8], [3, .8, 6.8, 8.2]], d);   // rotor head and its fairing
  A.soot(-6, -17, 1.4, 1.4, .8).door(1.6, 5, 1.9, 2.8).seam(6.6, 0, 6.6, 2.8).seam(-4.4, 0, -4.4, 2.8).seam(-10.6, 0, -10.6, 1.5).seam(-18, 0, -18, 1).seam(1.2, 3, .6, 9, .16).nav(1.6, 9.2);
  for (const s of [-1, 1]) A.paint(-3, 5, s * 2.6 - .3, s * 2.6 + .3, x => ((x + 20) % 2.2) < 1 ? AIRC.glass : 0);   // the squad's windows
  return A.star(-13.4, 0, 1).V;
}
// ---- BMP-2, 1986: hull 6.74 x 3.15 m, 2.45 m to the top of the sights, wide low two-man turret, 30 mm 2A42 and Konkurs ----
const BMP_LT = rgba(120, 130, 80), BMP_TUBE = rgba(158, 152, 104), BMP_SCOPE = rgba(48, 66, 70);   // worn raised edges; the paler missile tube; small dark periscopes
const BMP_TOX = -.8, BMP1_TOX = -.45;   // the BMP-2's big two-man turret sits well back, the BMP-1's (and the PRP-3's) nearer the middle, with the engine ahead of it and the squad behind
function vxBMP2Hull(ph = 0) {
  const V = new Vox(-3.5, 3.5, -1.6, 1.6, 2.0), cam = vxCamo([VXC.sovG, VXC.sovG2], .35, 91, [.7, .3]);
  // narrow 0.3 m tracks, seen only where they run out past the fenders; links every 0.17 m
  const link = (x) => ((x / .17 + ph) % 1 + 1) % 1 < .5 ? VXC.trk : VXC.trkL;
  for (const s of [-1, 1]) {
    V.fill(-3.3, 3.3, s < 0 ? -1.5 : 1.1, s < 0 ? -1.1 : 1.5, 0, .9, (x, y, z) => z <= .9 - Math.max(0, Math.abs(x) - 2.8) * 1.0, x => link(x));
    // thin fender, its front corner cut away, with a darker shallow skirt along the edge
    V.plate([[-3.0, s * 1.0], [2.8, s * 1.0], [2.8, s * 1.4], [2.6, s * 1.58], [-3.0, s * 1.58]], .92, 1.0, cam);
    V.box(-2.95, 2.6, s < 0 ? -1.6 : 1.5, s < 0 ? -1.5 : 1.6, .6, 1.0, VXC.sovD);
  }
  // hull: one boat-shaped body whose sides lean in to a flat roof, and a very long shallow glacis to a sharp bow
  const P = [[3.37, -.95], [3.37, .95], [2.85, 1.32], [-3.0, 1.42], [-3.2, 1.2], [-3.2, -1.2], [-3.0, -1.42], [2.85, -1.32]];
  V.fill(-3.2, 3.4, -1.45, 1.45, .4, 1.5, (x, y, z) => inPoly(x, y, P) && z <= 1.5 - Math.max(0, x - 1.75) * .36 && Math.abs(y) <= 1.45 - Math.max(0, z - 1.0) * .6, cam);
  // the ribbed engine cover across the glacis, the BMP's trademark
  for (let q = 0; q < 4; q++) { const x = 1.9 + q * .25, z = 1.48 - (x - 1.75) * .36; V.box(x, x + .1, -.95, .95, z - .1, z + .1, BMP_LT); V.box(x + .1, x + .25, -.95, .95, z - .3, z - .04, VXC.sovD); }
  V.slope(2.95, 3.3, -.9, .9, .8, 2.95, 1.16, 3.3, 1.04, cam); V.box(2.9, 3.0, -.95, .95, .9, 1.06, VXC.sovD);   // trim vane folded on the bow
  for (const s of [-1, 1]) V.box(2.65, 2.85, s < 0 ? -1.2 : 1.0, s < 0 ? -1.0 : 1.2, 1.0, 1.32, VXC.lamp);   // headlamps
  // left: driver's hatch with periscopes, and the hatch of the rifleman who sits behind him
  V.cyl('z', 1.45, -.68, 0, .32, 1.4, 1.6, VXC.sovD); V.cyl('z', 1.45, -.68, 0, .23, 1.5, 1.64, VXC.metal); V.box(1.7, 1.8, -.9, -.45, 1.4, 1.6, BMP_SCOPE);
  V.cyl('z', .7, -.75, 0, .28, 1.4, 1.58, VXC.sovD); V.cyl('z', .7, -.75, 0, .2, 1.5, 1.62, VXC.metal);
  // right: radiator grille over the engine, and the exhaust louvre at the edge of the deck
  V.box(.4, 1.1, -.3, .95, 1.4, 1.52, (x, y) => (Math.floor(x * 10 + .01) & 1) ? VXC.black : VXC.sovD);
  V.box(.4, 1.1, 1.0, 1.3, 1.1, 1.5, (x) => (Math.floor(x * 10 + .01) & 1) ? VXC.black : VXC.metal);
  // squad compartment: two long roof hatches (the BMP-1 had four), periscopes along both edges, air intake behind the turret
  for (const s of [-1, 1]) {
    V.box(-3.1, -2.2, s < 0 ? -.9 : .1, s < 0 ? -.1 : .9, 1.4, 1.52, VXC.black);
    V.box(-3.0, -2.3, s < 0 ? -.8 : .2, s < 0 ? -.2 : .8, 1.5, 1.6, BMP_LT);
    for (const x of [-2.6, -1.9, -1.2]) V.box(x, x + .2, s < 0 ? -1.2 : 1.1, s < 0 ? -1.1 : 1.2, 1.3, 1.56, BMP_SCOPE);
    V.box(-3.4, -3.1, s < 0 ? -1.0 : .1, s < 0 ? -.1 : 1.0, .5, 1.3, (x) => x < -3.3 ? VXC.sovD : cam(x, s));   // bulged rear doors, which hold fuel
  }
  V.cyl('z', -2.1, 0, 0, .12, 1.4, 1.7, VXC.metal);
  KIT.stain(V, .6, -1.0, 1.15, .25, .8); KIT.links(V, 2.45, -.75, .75, 1.1); KIT.cable(V, [[-2.8, -1.3], [-1.0, -1.32], [.9, -1.28], [2.2, -1.1]]);
  KIT.line(V, -1.45, -1.3, -1.45, 1.3, .3); KIT.line(V, .3, -1.3, .3, 1.2, .3); KIT.roll(V, 'y', -1.15, 1.15, -3.25, 1.45, .14); for (const x of [-2.4, -1.5]) KIT.rail(V, x, x + .5, -1.32, 1.4);
  V.box(-2.1, -1.75, .8, 1.15, 1.45, 1.75, KITC.can); KIT.code(V, 2.6, .35, .5);
  return V;
}
function vxBMP2Tur() {
  const V = new Vox(-1.4, 3.8, -1.4, 1.4, 2.6), cam = vxCamo([VXC.sovG, VXC.sovG2], .35, 92, [.7, .3]);
  // a wide, low cone with a flat roof: 2.3 m across the base, 1.7 m across the top
  V.fill(-1.2, 1.2, -1.2, 1.2, 1.4, 2.05, (x, y, z) => Math.hypot(x, y) <= 1.17 - (z - 1.45) * .5, cam);
  V.box(.75, 1.25, -.25, .25, 1.6, 1.95, VXC.sovD);   // narrow mantlet
  V.cyl('x', 0, .1, 1.8, .1, 1.2, 1.9, VXC.sovD); V.box(1.8, 3.4, 0, .2, 1.72, 1.88, VXC.metal);   // 30 mm 2A42: a thin barrel ending just short of the bow (one block off centre, or it falls between two pixels at 1x)
  V.box(3.3, 3.6, 0, .2, 1.7, 1.92, VXC.black);   // muzzle brake
  // gunner, left: hatch, BPK-1-42 sight in front of it, FG-126 searchlight outside that
  V.cyl('z', -.15, -.52, 0, .34, 1.9, 2.12, VXC.sovD); V.cyl('z', -.15, -.52, 0, .25, 2.0, 2.18, VXC.metal);
  V.box(.3, .6, -.65, -.35, 1.9, 2.3, cam); V.box(.6, .7, -.65, -.35, 1.9, 2.25, VXC.glass);
  V.box(.4, .6, -.9, -.7, 1.8, 2.15, VXC.lamp);
  // commander, right: raised cupola, OU-3 searchlight on its front, 1PZ-3 anti-aircraft sight
  V.cyl('z', -.15, .62, 0, .38, 1.9, 2.2, VXC.sovD); V.cyl('z', -.15, .62, 0, .27, 2.1, 2.28, VXC.metal);
  V.box(.25, .45, .6, .8, 1.9, 2.4, VXC.lamp); V.box(.4, .6, .3, .5, 1.9, 2.25, VXC.glass);
  // 9P135M launcher between the hatches with a 1.3 m Konkurs tube
  V.box(-.3, .1, 0, .2, 2.0, 2.3, VXC.black); V.box(-.7, .6, 0, .2, 2.3, 2.45, BMP_TUBE); V.box(-.7, -.6, 0, .2, 2.3, 2.46, VXC.black); V.box(.5, .6, 0, .2, 2.3, 2.46, VXC.black);
  // 902V smoke launchers, three a side on the turret cheeks
  for (const s of [-1, 1]) for (let q = 0; q < 3; q++) V.cyl('x', 0, s * (.75 + q * .2), 1.9, .08, .6 - q * .2, .9 - q * .2, VXC.black);
  V.box(2.55, 2.75, 0, .2, 1.65, 1.95, VXC.sovD); KIT.whip(V, -.8, .55, -.5, .55);   // barrel clamp, vehicle number, aerial
  KIT.net(V, -1.1, -.55, -.95, -.35, 1.75, .3); KIT.stain(V, 1.2, .55, .12, .25, .7);
  return V;
}
/* two models as one: the turret set on its hull, dx metres along it. For a wreck whose turret stays where it was */
function vxJoin(A, B, dx) {
  const Z = Math.max(A.nz, B.nz), x1 = Math.max(A.x0 + A.nx * VX_RES, B.x0 + dx + B.nx * VX_RES), x0 = Math.min(A.x0, B.x0 + dx), y0 = Math.min(A.y0, B.y0), y1 = Math.max(A.y0 + A.ny * VX_RES, B.y0 + B.ny * VX_RES), V = new Vox(x0, x1, y0, y1, Z * VX_RES);
  for (const [M, d] of [[A, 0], [B, dx]]) { const ox = Math.round((M.x0 + d - x0) / VX_RES), oy = Math.round((M.y0 - y0) / VX_RES); for (let k = 0; k < M.nz; k++) for (let j = 0; j < M.ny; j++) for (let i = 0; i < M.nx; i++) { const c = M.c[(k * M.ny + j) * M.nx + i], X = i + ox, Y = j + oy; if (c && X < V.nx && Y < V.ny && k < V.nz) V.c[(k * V.ny + Y) * V.nx + X] = c; } }
  return V;
}
/* the hand-drawn sprites these replace stay as they were in 02_sprites.js: their icons and variants still use them */
function vxInstall() {
  /* hull and turret, the turret dx metres forward of the hull's middle. A unit whose wreck never throws its turret (the battle's
     dice depend on it) has the two joined in its wreck */
  const T = (hull, tur, dx = 0, n = 3, toss = true, wheels = n === 2) => ({ hull: vxSet(hull, n), tur: gunSet(tur), tox: dx * VX_PPM, wreck: ruinSet(toss ? hull : () => vxJoin(hull(), tur(), dx), { kind: wheels ? 'wheel' : 'track', [toss ? 'ring' : 'dx']: dx }), ...(toss ? { wreckTur: ruinSet(tur, { kind: 'tur' }) } : {}) });
  const one = (hull, tur, dx, n) => { const M = ph => vxJoin(hull(ph), tur(), dx); return { hull: vxSet(M, n), wreck: ruinSet(M, { kind: 'wheel', dx }) }; };   // a turret the game does not turn
  Object.assign(SPR.t72, T(vxT72Hull, vxT72Tur));
  const bmp = T(vxBMP2Hull, vxBMP2Tur, BMP_TOX, 3, false), old = SPR.bmp.hull; Object.assign(SPR.bmp, bmp);
  for (const k in SPR) if (SPR[k] && SPR[k].hull === old) Object.assign(SPR[k], bmp); SPR.bossCmd.wreck = bmp.wreck;
  Object.assign(SPR.brdm, one(vxBRDM2Hull, vxBRDM2Tur, BRDM2_TOX, 2)); Object.assign(SPR.at5, one(vxAT5Hull, vxAT5Tur, AT5_TOX, 2));
  Object.assign(SPR.btr70, T(vxBTR70Hull, vxBTR70Tur, BTR70_TOX, 2, false)); Object.assign(SPR.pt76, T(vxPT76Hull, vxPT76Tur, PT76_TOX));
  Object.assign(SPR.t64, T(vxT64Hull, vxT64Tur, T64_TOX)); Object.assign(SPR.t80, T(vxT80Hull, vxT80Tur, T80_TOX)); Object.assign(SPR.shilka, T(vxSHILKAHull, vxSHILKATur, SHILKA_TOX, 3, false));
  Object.assign(SPR.bmd, T(vxBMDHull, vxBMDTur, BMD_TOX)); Object.assign(SPR.sa13, T(vxSA13Hull, vxSA13Tur, SA13_TOX, 3, false)); Object.assign(SPR.sa8, T(vxSA8Hull, vxSA8Tur, SA8_TOX, 2, false));
  Object.assign(SPR.grad, T(vxGRADHull, vxGRADTur, GRAD_TOX, 2, false), { turE: vxSet(() => vxGRADTur(0, true)) }); Object.assign(SPR.gradE, SPR.grad, { tur: SPR.grad.turE });
  const solo = (make, n = 1, opt, ruin = 'wheel') => ({ hull: vxSet(make, n, opt), wreck: ruinSet(make, { kind: ruin }, opt) });   // one piece
  Object.assign(SPR.r145, solo(vxR145Hull, 2)); Object.assign(SPR.boss, T(vxBOSSHull, vxBOSSTur, T80_TOX * BOSS_K)); Object.assign(SPR.bossCmd, solo(vxBMPKSh, 3, undefined, 'track'), { tox: BMP1_TOX * VX_PPM });
  Object.assign(SPR.bossSpot, T(vxBMP2Hull, vxPRP3Tur, BMP1_TOX, 3, false)); Object.assign(SPR.aist, solo(vxAist, 2, { n: 48 }, 'none')); Object.assign(SPR.jeep, solo(vxJeep, 2, undefined, 'car'));
  SPR.m198 = vxSet(vxM198Tow); SPR.m198W = vxWreck(vxM198Tow, 'none'); SPR.m198C = vxSet(vxM198Car, 1, { n: 48 }); SPR.m198T = vxSet(vxM198Top, 1, { n: 48 }); SPR.train = { loco: vxSet(vxLoco, 1, { n: 96 }), box: vxSet(vxBoxcar, 1, { n: 96 }), flat: vxSet(vxFlatcar, 1, { n: 96 }) };
  Object.assign(SPR.hind, { hull: bankSet(vxHind, { soft: 2 }), wreck: ruinSet(vxHind, { kind: 'heli' }) });
  /* soldiers: two halves of a stride */
  const men = menSet; for (const k of ['inf', 'svd', 'eng', 'vdv', 'spz']) SPR[k] = { hull: men(MEN[k]), r: 5 };
  SPR.sol = men(MEN.sol); SPR.solGB = men(MEN.gb); SPR.solSAS = men(MEN.sas); SPR.crewS = men(MEN.crewS); SPR.crewN = men(MEN.crewN); SPR.sapN = men({ ...MEN.sol, len: 0, pack: null, tool: true }); SPR.sapWork = workSet({ ...MEN.sol, pack: null }); SPR.pilotN = men(MEN.pilotN); SPR.pilotS = men(MEN.pilotS);
  SPR.balloon = vxSet(p => vxBalloon(p * 4 / 3), 4, { n: 64, shadowA: 60, soft: 2 }); SPR.capsule = vxSet(vxCapsule, 1, { n: 64 }); SPR.netLoad = vxSet(vxNetLoad);
  const V = SPR.veh; Object.assign(V.abrams, { hull: vxSet(vxM1Hull, 3), tur: gunSet(vxM1Tur), tox: -1, wreck: ruinSet(() => vxJoin(vxM1Hull(), vxM1Tur(), -1 / VX_PPM), { kind: 'track', dx: -1 / VX_PPM }) });
  { const tur = p => vxM1Tur(p, true); V.abramsA1 = { ...V.abrams, tur: gunSet(tur), wreck: ruinSet(() => vxJoin(vxM1Hull(), tur(), -1 / VX_PPM), { kind: 'track', dx: -1 / VX_PPM }) }; }
  /* shells and missiles are still launched from where the old picture had the turret (from, art pixels, and barrel, world units: muzzle() in
     07_game.js), so battles run exactly as they did; flashes and tracers leave the barrel that is drawn (07zs_guntip.js) */
  const N = (k, hull, tur, dx) => Object.assign(V[k], { hull: vxSet(hull, 3), tur: k === 'mlrs' ? tipSet(tur, .8) : k === 'gepard' ? rapidSet(tur, 1.3, 1) : k === 'm163' || k === 'itv' ? stepSet(tur, 3) : gunSet(tur), from: V[k].tox, tox: dx * VX_PPM, wreck: ruinSet(() => vxJoin(hull(), tur(), dx), { kind: 'track', dx }) });
  N('itv', vxM901Hull, vxM901Tur, M901_TOX); N('m163', vxM163Hull, vxM163Tur, M163_TOX); N('m109', vxM109Hull, vxM109Tur, M109_TOX);
  N('bradley', vxBRADLEYHull, vxBRADLEYTur, BRADLEY_TOX); N('gepard', vxGEPARDHull, vxGEPARDTur, GEPARD_TOX); N('m110', vxM110Hull, vxM110Tur, M110_TOX); N('mlrs', vxMLRSHull, vxMLRSTur, MLRS_TOX);
  N('ace', (ph = 0) => vxJoin(vxACEHull(ph), vxACETur(), ACE_TOX), vxACETur, 0).tur = null;   // the earthmover's cupola does not turn with the crew's work
  SPR.gepRadar = vxSet(vxGepardAerial); SPR.sa8Radar = vxSet(vxSA8Aerial); SPR.prpRadar = vxSet(vxPRP3Aerial); SPR.gunner = [0, 1, 2].map(k => vxSet(() => vxGunner(k), 1, { shadowA: 80 })); SPR.m198B = Array.from({ length: 14 }, (_, k) => vxSet(() => vxM198Tube(1 - k * .04), 1, { n: 64 }));
  SPR.campW = vxSet(vxCampWreck, 1, { char: true });
  V.m60.tur = stepSet(vxM60Tur, 3); V.milan.tur = stepSet(vxDragonTur, 4); V.stinger.tur = stepSet(vxStingerTur, 4); V.stingerGB = { tur: stepSet(f => vxStingerTur(f, MEN.sas), 4), barrel: 12 }; V.m163.tur.rapid = true; SPR.shilka.tur = rapidSet(vxSHILKATur, 1.5);
  heavyInstall(); supportInstall(); placesInstall(); airInstall(); shipInstall(); effectsInstall(); xsovInstall(); lunInstall(); subInstall(); osaInstall(); mtuInstall(); bomberInstall(); kiowaInstall(); hh53Install(); seenInstall();
}
