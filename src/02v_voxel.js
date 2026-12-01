// ---------------------------------------------------------------------------
// VOXEL UNITS (trial, Dec 2026): units built as 3D block models at 10 cm per block from their real
// dimensions, then rendered from above in all 32 headings with world-space light, cast self-shadow and
// ambient occlusion. Output matches rotSet ({n, S, fr, sh}) so a model can replace a hand-drawn sprite.
// Scale is one figure for every unit: VX_PPM pixels per metre (the hand-drawn T-72 hull works out at 2.9).
// ---------------------------------------------------------------------------
const VX_RES = .1, VX_PPM = 2.9;
class Vox {
  // a box of space in metres, x forward, y to the right, z up; origin at the model's pivot
  constructor(x0, x1, y0, y1, z1) {
    this.x0 = x0; this.y0 = y0; this.nx = Math.ceil((x1 - x0) / VX_RES); this.ny = Math.ceil((y1 - y0) / VX_RES); this.nz = Math.ceil(z1 / VX_RES);
    this.c = new Uint32Array(this.nx * this.ny * this.nz);
  }
  // fill every block whose centre passes test(x, y, z) with col (a colour or a function of x, y, z)
  fill(bx0, bx1, by0, by1, bz0, bz1, test, col) {
    const r = VX_RES, i0 = Math.max(0, Math.floor((bx0 - this.x0) / r)), i1 = Math.min(this.nx - 1, Math.ceil((bx1 - this.x0) / r)),
      j0 = Math.max(0, Math.floor((by0 - this.y0) / r)), j1 = Math.min(this.ny - 1, Math.ceil((by1 - this.y0) / r)),
      k0 = Math.max(0, Math.floor(bz0 / r)), k1 = Math.min(this.nz - 1, Math.ceil(bz1 / r));
    for (let k = k0; k <= k1; k++) { const z = (k + .5) * r; for (let j = j0; j <= j1; j++) { const y = this.y0 + (j + .5) * r; for (let i = i0; i <= i1; i++) { const x = this.x0 + (i + .5) * r;
      if (x < bx0 || x > bx1 || y < by0 || y > by1 || z < bz0 || z > bz1 || (test && !test(x, y, z))) continue;
      this.c[(k * this.ny + j) * this.nx + i] = typeof col === 'function' ? col(x, y, z) : col; } } }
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
  plate(pts, z0, z1, col) { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); return this.fill(Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys), z0, z1, (x, y) => inPoly(x, y, pts), col); }
}
function inPoly(x, y, P) { let o = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) o = !o; } return o; }
// camouflage painted in plan: noise picks one of the colours, so the pattern lies across hull and turret alike
function vxCamo(cols, sc, seed, wts) { return (x, y) => { const n = vnoise(x * sc + 40, y * sc + 40, seed) * .75 + vnoise(x * sc * 3 + 9, y * sc * 3, seed + 1) * .25; let a = 0; for (let i = 0; i < cols.length; i++) { a += wts[i]; if (n < a) return cols[i]; } return cols[cols.length - 1]; }; }
// render: a height map and colour map from above, then 32 headings, each supersampled 4x4 per pixel
function vxRender(V, opt = {}) {
  const n = opt.n || 32, ppm = opt.ppm || VX_PPM, nx = V.nx, ny = V.ny, nz = V.nz, r = VX_RES;
  const Hm = new Float32Array(nx * ny).fill(-1), Cm = new Uint32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) for (let k = nz - 1; k >= 0; k--) { const c = V.c[(k * ny + j) * nx + i]; if (c) { Hm[j * nx + i] = (k + 1) * r; Cm[j * nx + i] = c; break; } }
  const hAt = (i, j) => (i < 0 || j < 0 || i >= nx || j >= ny) ? 0 : Math.max(0, Hm[j * nx + i]);
  const AO = new Float32Array(nx * ny);   // how far a block sits below its neighbourhood: crevices and the foot of the turret darken
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { if (Hm[j * nx + i] < 0) continue; let s = 0, m = 0; for (let dj = -4; dj <= 4; dj += 2) for (let di = -4; di <= 4; di += 2) { s += Math.max(0, hAt(i + di, j + dj) - Hm[j * nx + i]); m++; } AO[j * nx + i] = clamp(1 - s / m * 1.6, .45, 1); }
  const ext = Math.hypot(Math.max(-V.x0, V.x0 + nx * r), Math.max(-V.y0, V.y0 + ny * r)), S = Math.ceil(ext * 2 * ppm) + 4;
  const L = [-.55, -.62, .56], ln = Math.hypot(...L); L[0] /= ln; L[1] /= ln; L[2] /= ln; const hl = Math.hypot(L[0], L[1]), HX = L[0] / hl, HY = L[1] / hl, HZ = L[2] / hl;   // sun from the upper left, as the hand-drawn art
  const fr = new PM(S * n, S), sh = new PM(S * n, S), shc = rgba(8, 10, 6, opt.shadowA ?? 95), SS = 4;
  for (let f = 0; f < n; f++) {
    const a = f / n * TAU, ca = Math.cos(a), sa = Math.sin(a);
    const toM = (wx, wy) => [wx * ca + wy * sa, -wx * sa + wy * ca];   // world (screen) metres to model metres
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      let R = 0, G = 0, B = 0, hit = 0;
      for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
        const wx = (x + (sx + .5) / SS - S / 2) / ppm, wy = (y + (sy + .5) / SS - S / 2) / ppm, [mx, my] = toM(wx, wy);
        const i = Math.floor((mx - V.x0) / r), j = Math.floor((my - V.y0) / r); if (i < 0 || j < 0 || i >= nx || j >= ny) continue;
        const h = Hm[j * nx + i]; if (h < 0) continue;
        // surface normal from the height map, turned into world space
        const gx = (hAt(i + 1, j) - hAt(i - 1, j)) / (2 * r), gy = (hAt(i, j + 1) - hAt(i, j - 1)) / (2 * r);
        const nmx = -gx, nmy = -gy, wnx = nmx * ca - nmy * sa, wny = nmx * sa + nmy * ca, nl = Math.hypot(wnx, wny, 1);
        let lam = Math.max(0, (wnx * L[0] + wny * L[1] + L[2]) / nl);
        // cast shadow: walk toward the sun over the height map
        let shd = 1; for (let t = .15; t < 2.6; t += .15) { const [qx, qy] = toM(wx + HX * t, wy + HY * t); const zi = h + t * HZ; const qi = Math.floor((qx - V.x0) / r), qj = Math.floor((qy - V.y0) / r); if (hAt(qi, qj) > zi + .04) { shd = .62; break; } }
        const k = clamp((.58 + .8 * lam * shd) * AO[j * nx + i] * (.92 + h * .05), 0, 1.45), c = Cm[j * nx + i];
        R += Math.min(255, (c & 255) * k); G += Math.min(255, ((c >>> 8) & 255) * k); B += Math.min(255, ((c >>> 16) & 255) * k); hit++;
      }
      if (hit * 2 < SS * SS) continue;
      const o = y * S * n + f * S + x; fr.d[o] = rgba(R / hit, G / hit, B / hit, 255); sh.d[o] = shc;
    }
    // a one-pixel dark outline round the silhouette, as on the rest of the art
    const out = [];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = y * S * n + f * S + x; if (cA(fr.d[o])) continue; if ((x > 0 && cA(fr.d[o - 1])) || (x < S - 1 && cA(fr.d[o + 1])) || (y > 0 && cA(fr.d[o - S * n])) || (y < S - 1 && cA(fr.d[o + S * n]))) out.push(o); }
    for (const o of out) { fr.d[o] = OUTLINE_C; sh.d[o] = shc; }
    if (RIM_LIGHT) for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) {   /* the same world-space rim light the hand-drawn sprites get */
      const o = y * S * n + f * S + x, c = fr.d[o]; if (!cA(c) || c === OUTLINE_C) continue; const E = q => !cA(fr.d[q]) || fr.d[q] === OUTLINE_C;
      const ul = E(o - 1) || E(o - S * n), dr = E(o + 1) || E(o + S * n); if (ul && !dr) fr.d[o] = clight(c, .18); else if (dr && !ul) fr.d[o] = cdark(c, .18);
    }
  }
  return { n, S, fr: [fr.canvas()], sh: [sh.canvas()], vox: true };
}
// tracks that move: three phases with the track links (and their shading) shifted along by a third of a link
function vxRenderPh(make, ph = 3, opt) { const sets = []; for (let p = 0; p < ph; p++) sets.push(vxRender(make(p / ph), opt)); return { n: sets[0].n, S: sets[0].S, fr: sets.map(s => s.fr[0]), sh: sets.map(s => s.sh[0]), vox: true }; }

// ---- colours ----
const VXC = {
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
    V.box(-3.1, 2.9, s < 0 ? -1.8 : 1.71, s < 0 ? -1.71 : 1.8, .5, .92, VXC.rub);
    // stowage and fuel boxes on the fenders
    for (const [a, b] of s > 0 ? [[-2.9, -2.0], [-1.85, -.95], [-.8, .1], [.25, 1.1]] : [[-2.9, -1.9], [-1.7, -.6], [1.4, 2.4]]) V.box(a, b, s < 0 ? -1.72 : 1.28, s < 0 ? -1.28 : 1.72, .9, 1.28, (x, y) => Math.abs(x - (a + b) / 2) > (b - a) / 2 - .06 ? VXC.sovD : cam(x, y));
  }
  // hull: flat roof, steep upper glacis, low engine deck at the back with its grilles
  V.box(-3.3, 2.0, -1.2, 1.2, 0, 1.38, cam);
  V.slope(1.9, 3.48, -1.2, 1.2, 0, 2.0, 1.38, 3.45, .55, cam);
  V.slope(1.9, 3.48, -.12, .12, 1.0, 2.2, 1.44, 3.3, .78, VXC.sovD);   // the V-shaped splash board on the glacis
  V.box(3.3, 3.5, -1.5, 1.5, .3, .68, VXC.sovD);   // dozer blade folded under the nose
  V.cyl('z', 1.75, 0, 0, .28, 1.3, 1.44, VXC.metal); V.box(1.85, 2.0, -.2, .2, 1.38, 1.45, VXC.glass);   // driver's hatch and periscope
  V.fill(-3.25, -1.0, -1.05, 1.05, 1.36, 1.44, (x, y) => Math.abs(y) < .98 && ((x * 10 | 0) & 1) === 0, VXC.sovD);   // engine grilles
  V.box(-3.25, -1.0, -.06, .06, 1.38, 1.46, VXC.sovD);
  V.cyl('y', -3.5, 0, 1.0, .3, -1.25, -.45, VXC.drum); V.cyl('y', -3.5, 0, 1.0, .3, .45, 1.25, VXC.drum);   // two 200-litre drums on the back plate
  V.cyl('y', -3.42, 0, 1.52, .13, -1.6, 1.6, VXC.wood);   // unditching log
  V.box(-3.36, -3.2, -1.62, -1.2, .9, 1.55, VXC.sovD);   // snorkel tube stowed on the back
  return V;
}
function vxT72Tur() {
  const V = new Vox(-1.9, 6.3, -1.75, 1.75, 2.35), cam = vxCamo([VXC.sovG, VXC.sovG2], .35, 62, [.62, .38]);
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
  return V;
}
// ---- M1 (IPM1), 1986: hull 7.92 x 3.66 m, gun 9.77 m overall, flat angular turret, NATO three-colour ----
function vxM1Hull(ph = 0) {
  const V = new Vox(-4.05, 4.0, -1.86, 1.86, 1.7), cam = vxCamo([VXC.natoG, VXC.natoB, VXC.natoK], .28, 71, [.5, .32, .18]);
  const link = (x) => ((x / .16 + ph) % 1 + 1) % 1 < .5 ? VXC.trk : VXC.trkL;
  for (const s of [-1, 1]) {
    V.fill(-3.85, 3.85, s < 0 ? -1.83 : 1.2, s < 0 ? -1.2 : 1.83, 0, .85, (x, y, z) => z <= .85 - Math.max(0, Math.abs(x) - 3.3) * 1.3, x => link(x));
    V.box(-3.75, 3.7, s < 0 ? -1.86 : 1.22, s < 0 ? -1.22 : 1.86, .86, .92, cam);
    V.box(-3.6, 3.2, s < 0 ? -1.86 : 1.76, s < 0 ? -1.76 : 1.86, .3, .95, cam);   // armoured side skirts
    V.box(-3.5, -2.3, s < 0 ? -1.75 : 1.3, s < 0 ? -1.3 : 1.75, .92, 1.15, VXC.olive);   // fender stowage boxes
  }
  V.box(-3.75, 2.4, -1.22, 1.22, 0, 1.4, cam);
  V.slope(2.3, 4.0, -1.22, 1.22, 0, 2.4, 1.4, 3.95, .7, cam);   // shallow glacis
  V.box(1.9, 2.25, -.35, .35, 1.38, 1.46, VXC.metal); for (const q of [-.22, 0, .22]) V.box(2.15, 2.3, q - .07, q + .07, 1.38, 1.47, VXC.glass);   // driver's hatch and three periscopes, centre front
  V.fill(-3.7, -1.3, -1.1, 1.1, 1.38, 1.46, (x, y) => (((y + 1.1) * 8 | 0) & 1) === 0 && Math.abs(x + 2.5) < 1.15, VXC.natoK);   // engine deck grilles
  V.box(-3.95, -3.72, -1.15, 1.15, .7, 1.38, VXC.natoK);   // turbine exhaust grille at the back
  return V;
}
function vxM1Tur() {
  const V = new Vox(-3.0, 6.0, -1.8, 1.8, 2.5), cam = vxCamo([VXC.natoG, VXC.natoB, VXC.natoK], .28, 72, [.5, .32, .18]);
  // plan: a long wedge, sloped faces at the front, straight sides, the bustle at the back
  const P = [[2.05, -.55], [2.05, .55], [1.3, 1.62], [-1.9, 1.7], [-2.15, 1.55], [-2.15, -1.55], [-1.9, -1.7], [1.3, -1.62]];
  V.plate(P, 1.4, 2.25, cam);
  V.fill(.4, 2.1, -1.65, 1.65, 2.2, 2.32, (x, y, z) => inPoly(x, y, P) && z <= 2.32 - (x - .4) * .12, cam);   /* roof rising a little to the back, inside the wedge */
  V.fill(1.3, 2.1, -1.7, 1.7, 1.4, 2.25, (x, y) => inPoly(x, y, P) && Math.abs(y) > .5 && Math.abs(y) > 1.62 - (x - 1.3) * 1.33 - .12, VXC.natoK);   /* the dark edge of the sloped front faces */
  V.fill(-2.95, -2.15, -1.55, 1.55, 1.6, 2.15, (x, y, z) => z < 1.68 || Math.abs(y) > 1.47 || x < -2.88 || ((x * 7 | 0) & 1 && z < 1.74), VXC.metal);   // bustle rack
  V.box(-2.85, -2.25, -1.4, -.3, 1.6, 2.0, VXC.canvas); V.box(-2.8, -2.3, .1, 1.1, 1.6, 1.92, VXC.olive); V.cyl('y', -2.55, 0, 2.0, .16, -.2, 1.3, VXC.canvas);   // bags, boxes, a rolled tarp in the rack
  V.box(-1.95, -.9, -1.35, -.6, 2.25, 2.28, VXC.natoK); V.box(-1.95, -.9, .6, 1.35, 2.25, 2.28, VXC.natoK);   // ammunition blow-off panels
  V.cyl('z', -.5, .75, 0, .42, 2.2, 2.42, VXC.metal); V.box(-.4, .55, .74, .84, 2.4, 2.5, VXC.black);   // commander's cupola and .50 cal, right
  V.cyl('z', -.45, -.78, 0, .35, 2.2, 2.33, VXC.metal); V.box(-.6, .5, -1.05, -.97, 2.3, 2.4, VXC.black);   // loader's hatch and M240, left
  V.box(.8, 1.45, .7, 1.15, 2.2, 2.45, cam); V.box(1.42, 1.5, .78, 1.08, 2.25, 2.42, VXC.glass);   // gunner's primary sight 'doghouse'
  V.box(1.8, 2.35, -.45, .45, 1.6, 2.0, VXC.natoK);   // mantlet
  V.cyl('x', 0, 0, 1.82, .09, 2.2, 6.0, VXC.metal); V.cyl('x', 0, 0, 1.82, .14, 3.8, 4.6, VXC.natoK);   // 105 mm M68 gun and bore evacuator
  for (const s of [-1, 1]) for (let q = 0; q < 6; q++) V.cyl('z', 1.35 - q * .13, s * (1.66 - q * .02), 0, .06, 1.9, 2.18, VXC.natoK);   // M250 smoke launchers
  return V;
}
// ---- Mi-24V Hind, 1986: fuselage 17.5 m, wings 6.66 m, rotor 17.3 m (drawn by the game), two-tone camouflage ----
function vxHind() {
  const V = new Vox(-9.4, 8.4, -3.5, 3.5, 3.6), cam = vxCamo([VXC.hindS, VXC.hindG, VXC.hindB], .3, 81, [.42, .4, .18]);
  V.fill(-2.6, 6.6, -1.05, 1.05, 0, 2.5, (x, y, z) => { const w = x > 4.2 ? 1 - (x - 4.2) / 2.6 : 1, hw = .95 * Math.sqrt(Math.max(0, w)), ht = 2.4 * (x > 4.2 ? .55 + .45 * w : 1); return Math.abs(y) <= hw && z <= ht - (y * y) * .5; }, cam);   // fuselage, tapering to the nose
  V.dome(5.4, 0, .85, .55, .52, 1.0, 1.75, 2, VXC.glass); V.dome(3.9, 0, .9, .7, .62, 1.6, 2.45, 2, VXC.glass);   // stepped tandem canopies: gunner in front, pilot behind and higher
  V.box(5.35, 5.45, -.5, .5, 1.6, 1.8, VXC.sovD); V.box(3.8, 3.9, -.6, .6, 2.3, 2.5, VXC.sovD);   // canopy frames
  V.box(5.0, 5.4, -.08, .08, 1.65, 1.82, VXC.glassL); V.box(3.5, 3.9, -.1, .1, 2.38, 2.5, VXC.glassL);   // glints
  V.cyl('z', 6.75, 0, 0, .35, .2, .8, VXC.metal); V.cyl('x', 0, 0, .5, .06, 6.8, 7.6, VXC.black);   // chin turret and its 12.7 mm gun
  for (const s of [-1, 1]) {
    V.cyl('x', 0, s * .78, 2.35, .48, -1.6, 2.5, cam); V.cyl('x', 0, s * .78, 2.35, .36, 2.5, 2.75, VXC.black);   // engine nacelles and intakes
    V.fill(-2.4, -1.5, s < 0 ? -1.5 : .7, s < 0 ? -.7 : 1.5, 2.0, 2.7, (x, y) => Math.abs(Math.abs(y) - (1.0 + (-1.5 - x) * .45)) < .22, VXC.sovD);   // exhausts angled outward
    V.plate([[1.3, s * .9], [-.2, s * .9], [-.6, s * 3.33], [.7, s * 3.33]], 1.1, 1.3, cam);   // stub wing, anhedral ignored from above
    V.box(-.6, .8, s < 0 ? -3.42 : 3.2, s < 0 ? -3.2 : 3.42, .6, 1.35, VXC.sovD);   // wingtip endplate and missile rails
    for (const q of [1.6, 2.6]) { V.cyl('x', 0, s * q, .9, .27, -.9, 1.4, VXC.metal); V.cyl('x', 0, s * q, .9, .2, 1.4, 1.55, VXC.black); }   // UB-32 rocket pods
    V.cyl('x', 0, s * 3.31, 1.0, .1, -.7, 1.0, VXC.white);   // a 9M114 Shturm tube on each tip
  }
  V.cyl('z', 0, 0, 0, .55, 2.4, 3.2, VXC.metal);   // rotor hub
  V.fill(-9.3, -2.5, -.45, .45, .6, 2.1, (x, y, z) => { const t = (-2.5 - x) / 6.8, hw = .45 - t * .27, zt = 2.1 - t * .55, zb = .6 + t * .9; return Math.abs(y) <= hw && z >= zb && z <= zt; }, cam);   // tail boom
  V.plate([[-7.9, -.15], [-9.3, -.15], [-9.4, .15], [-7.6, .15]], 1.6, 3.4, cam);   // fin
  V.plate([[-6.9, -.3], [-7.6, -1.6], [-7.95, -1.6], [-7.6, -.3]], 1.4, 1.52, cam); V.plate([[-6.9, .3], [-7.6, 1.6], [-7.95, 1.6], [-7.6, .3]], 1.4, 1.52, cam);   // tailplane
  V.cyl('y', -8.8, 0, 3.0, .12, -.7, -.2, VXC.metal);   // tail rotor hub on the port side
  V.box(-7.4, -7.0, -.12, .12, 2.0, 2.06, VXC.white); V.box(-7.6, -7.0, -.04, .04, 2.0, 2.07, rgba(200, 40, 34));   // red star, white edge, on the boom
  return V;
}
// sets in the shape the game draws
function vxTrialSets(ppm) {
  const o = ppm ? { ppm } : {}, R = V => vxRender(V, o), RP = f => vxRenderPh(f, 3, o);
  if (ppm) return { t72: { hull: RP(p => vxT72Hull(p)), tur: R(vxT72Tur()) }, m1: { hull: RP(p => vxM1Hull(p)), tur: R(vxM1Tur()) }, hind: { hull: R(vxHind()) } };
  return {
    t72: { hull: vxRenderPh(p => vxT72Hull(p)), tur: vxRender(vxT72Tur()) },
    m1: { hull: vxRenderPh(p => vxM1Hull(p)), tur: vxRender(vxM1Tur()) },
    hind: { hull: vxRender(vxHind()) },
  };
}
