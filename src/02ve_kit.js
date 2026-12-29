// ---------------------------------------------------------------------------
// THE FITTINGS KIT (29 Dec 2026): the small things that make a block model look used, shared by every unit: tarpaulins, jerrycans,
// tow cables, spare track, nets, aerials, open hatches with a man in them, stencils, panel lines, stains. See 02v_voxel.js for the tools.
// Everything here is drawing only and must never use the battle's dice.
// ---------------------------------------------------------------------------
const KITC = { tarp: rgba(126, 116, 82), tarpD: rgba(88, 80, 56), strap: rgba(52, 46, 32), can: rgba(82, 90, 56), canL: rgba(112, 120, 78), rope: rgba(96, 98, 92), ropeD: rgba(58, 58, 54), net: [rgba(74, 84, 48), rgba(104, 98, 60), rgba(52, 58, 34)],
  link: rgba(98, 90, 76), linkD: rgba(54, 50, 44), crate: rgba(134, 110, 70), crateD: rgba(94, 76, 48), skin: rgba(196, 154, 120), sten: rgba(206, 206, 192), hole: rgba(18, 18, 16), dust: rgba(142, 124, 90), slush: rgba(150, 150, 146), soot: rgba(30, 28, 26), glare: rgba(190, 222, 230) };
const KIT = {
  bare: false,   // true while a wreck is being made: nobody in the hatches
  /* height of the top block over (x, y) in blocks, 0 for none */
  top(V, i, j) { if (i < 0 || j < 0 || i >= V.nx || j >= V.ny) return 0; const n = V.nx * V.ny, C = V.c; for (let k = V.nz - 1, o = k * n + j * V.nx + i; k >= 0; k--, o -= n) if (C[o]) return k + 1; return 0; },
  z(V, x, y) { if (V.fit) { x *= V.fit[0]; y *= V.fit[1]; } return KIT.top(V, Math.floor((x - V.x0) / VX_RES + 1e-6), Math.floor((y - V.y0) / VX_RES + 1e-6)) * VX_RES; },
  /* paint on whatever lies on top inside the box: f(x, y, colour, z) gives the new colour, or 0 to leave it. up: raise it by so many blocks */
  paint(V, x0, x1, y0, y1, f, up = 0) {
    if (V.q) { V.q.push(() => KIT.paint(V, x0, x1, y0, y1, f, up)); return V; }   // noted down for later (VX_LATE)
    if (V.fit) { const [kx, ky] = V.fit, F = f; x0 *= kx; x1 *= kx; y0 *= ky; y1 *= ky; f = (x, y, c, z) => F(x / kx, y / ky, c, z); }   // Vox.slim
    const r = VX_RES, n = V.nx * V.ny, i0 = Math.max(0, Math.round((x0 - V.x0) / r)), i1 = Math.min(V.nx, Math.round((x1 - V.x0) / r)), j0 = Math.max(0, Math.round((y0 - V.y0) / r)), j1 = Math.min(V.ny, Math.round((y1 - V.y0) / r));
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const t = KIT.top(V, i, j); if (!t) continue; const o = (t - 1) * n + j * V.nx + i, c = f(V.x0 + (i + .5) * r, V.y0 + (j + .5) * r, V.c[o], t * r); if (!c) continue; if (up) for (let k = 0; k < up && t + k < V.nz; k++) V.c[o + (k + 1) * n] = c; else V.c[o] = c; }
    return V;
  },
  /* a line of blocks from one point to another lying on the surface; k: how much darker than what is under it, or a colour in col */
  line(V, xa, ya, xb, yb, k = .22, col = 0, up = 0) {
    if (V.q) { V.q.push(() => KIT.line(V, xa, ya, xb, yb, k, col, up)); return V; }
    if (V.fit) { xa *= V.fit[0]; xb *= V.fit[0]; ya *= V.fit[1]; yb *= V.fit[1]; }
    const L = Math.max(Math.abs(xb - xa), Math.abs(yb - ya)) / VX_RES, n = V.nx * V.ny, was = -1; let last = was;
    for (let q = 0; q <= L; q++) { const x = xa + (xb - xa) * q / (L || 1), y = ya + (yb - ya) * q / (L || 1), i = Math.floor((x - V.x0) / VX_RES + 1e-6), j = Math.floor((y - V.y0) / VX_RES + 1e-6), id = j * V.nx + i; if (id === last) continue; last = id; const t = KIT.top(V, i, j); if (!t) continue; const o = (t - 1 + (up && t < V.nz ? 1 : 0)) * n + id; V.c[o] = col || cdark(V.c[(t - 1) * n + id], k); }
    return V;
  },
  poly(V, pts, k, col, up) { for (let q = 1; q < pts.length; q++) KIT.line(V, pts[q - 1][0], pts[q - 1][1], pts[q][0], pts[q][1], k, col, up); return V; },
  /* a steel tow cable laid along the points, twisted, throwing a little shadow */
  cable(V, pts) { let n = 0; for (let q = 1; q < pts.length; q++) { const [xa, ya] = pts[q - 1], [xb, yb] = pts[q], L = Math.max(1, Math.round(Math.hypot(xb - xa, yb - ya) / .1)); for (let s = 0; s < L; s++) { const x = xa + (xb - xa) * s / L, y = ya + (yb - ya) * s / L; KIT.line(V, x, y, x, y, 0, (n++ & 1) ? KITC.rope : KITC.ropeD, 1); } } return V; },
  /* a rolled tarpaulin along y (or x), tied with straps */
  roll(V, ax, a, b, c, z, r = .15, col = KITC.tarp) { const f = (x, y) => { const u = ax === 'y' ? y : x; return ((u - a + 9) % .5) < .1 ? KITC.strap : vnoise(u * 5, r * 40, 7) > .62 ? cdark(col, .14) : col; }; return ax === 'y' ? V.cyl('y', c, 0, z, r, a, b, f) : V.cyl('x', 0, c, z, r, a, b, f); },
  /* jerrycans in a row along y (or x) */
  cans(V, x, y, z, n = 1, ax = 'y') { for (let q = 0; q < n; q++) { const X = ax === 'x' ? x + q * .3 : x, Y = ax === 'x' ? y : y + q * .3; V.box(X, X + (ax === 'x' ? .2 : .4), Y, Y + (ax === 'x' ? .4 : .2), z, z + .4, KITC.can); V.box(X + (ax === 'x' ? 0 : .1), X + (ax === 'x' ? .1 : .2), Y + (ax === 'x' ? .1 : 0), Y + (ax === 'x' ? .2 : .1), z + .3, z + .5, KITC.canL); } return V; },
  /* a bundle of camouflage net */
  net(V, x0, x1, y0, y1, z, h = .3) { const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, a = (x1 - x0) / 2, b = (y1 - y0) / 2; return V.fill(x0, x1, y0, y1, z, z + h, (x, y, k) => { const d = ((x - cx) / a) ** 2 + ((y - cy) / b) ** 2; return d < .75 + vnoise(x * 6, y * 6, 31) * .4 && k <= z + h * (1.1 - d * .5) * (.6 + vnoise(x * 5 + 7, y * 5, 32) * .7); }, (x, y) => KITC.net[Math.floor(vnoise(x * 4 + 3, y * 4, 33) * 2.999)]); },
  /* spare track links along y */
  links(V, x, y0, y1, z) { return V.box(x, x + .3, y0, y1, z, z + .1, (px, py) => ((py - y0 + 9) % .3) < .1 ? KITC.linkD : px > x + .2 ? KITC.linkD : KITC.link); },
  crate(V, x0, x1, y0, y1, z0, z1, col = KITC.crate) { return V.box(x0, x1, y0, y1, z0, z1, (x, y) => x - x0 < .1 || x1 - x < .1 || Math.abs(y - (y0 + y1) / 2) < .05 ? cdark(col, .25) : col); },
  /* an aerial: a pot and a whip bent back by the wind of the drive; (dx, dy) is where its tip is from its foot */
  whip(V, x, y, dx, dy, col = VXC.black) { const z = KIT.z(V, x, y) || 1, L = Math.max(Math.abs(dx), Math.abs(dy)) / VX_RES; V.box(x - .1, x + .1, y - .1, y + .1, z, z + .2, VXC.metal); for (let q = 0; q <= L; q++) { const t = q / L, X = x + dx * t * t, Y = y + dy * t * t, Z = Math.min(V.nz * VX_RES - .1, z + .2 + t * 2); V.box(X - .06, X + .06, Y - .06, Y + .06, Z - .06, Z + .06, col); } return V; },
  /* an open hatch at (x, y): black hole, lid thrown back to the side given in radians, and a man to the chest in it */
  man(V, x, y, z, { r = .3, lid = Math.PI, h = rgba(116, 126, 86), b = rgba(100, 110, 74), pad = false, face = 0 } = {}) {
    if (KIT.bare) return V; V.cyl('z', x, y, 0, r, z - .1, z + .1, KITC.hole);
    const lx = x + Math.cos(lid) * (r + .14), ly = y + Math.sin(lid) * (r + .14); V.fill(lx - r, lx + r, ly - r, ly + r, z, z + r * 1.5, (X, Y) => { const u = (X - lx) * Math.cos(lid) + (Y - ly) * Math.sin(lid), v = -(X - lx) * Math.sin(lid) + (Y - ly) * Math.cos(lid); return Math.abs(u) <= .08 && Math.abs(v) <= r * .95; }, VXC.steel);
    const c = Math.cos(face), s = Math.sin(face); V.fill(x - .3, x + .3, y - .3, y + .3, z, z + .3, (X, Y) => { const u = (X - x) * c + (Y - y) * s, v = -(X - x) * s + (Y - y) * c; return (u / .17) ** 2 + (v / .3) ** 2 <= 1; }, b);
    V.dome(x + c * .03, y + s * .03, .16, .16, .17, z + .3, z + .65, 2, h); V.box(x + c * .16 - .05, x + c * .16 + .05, y + s * .16 - .05, y + s * .16 + .05, z + .3, z + .5, pad ? VXC.glass : KITC.skin);
    if (vxClose()) {   // near enough to see his headphones, goggles pushed up, and his hands on the rim of the hatch
      const at = (u, v) => [x + c * u - s * v, y + s * u + c * v], dab = (u, v, r2, z0, z1, k) => { const [a, d] = at(u, v); V.box(a - r2, a + r2, d - r2, d + r2, z0, z1, k); };
      for (const q of [-1, 1]) { dab(0, q * .16, .05, z + .35, z + .6, VXC.black); dab(.12, q * .07, .045, z + .5, z + .62, KITC.glare); dab(.27, q * .22, .05, z, z + .2, KITC.skin); dab(-.02, q * .1, .03, z + .2, z + .36, cdark(b, .3)); } dab(0, 0, .03, z + .6, z + .7, clight(h, .2));
    }
    return V;
  },
  /* small white figures, 3 blocks by 5, read from behind the vehicle (their tops to the front) */
  num(V, str, x, y, col = KITC.sten, side = false) {
    const G = { 0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 7, 1, 7], 4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 2, 2, 2], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7] };
    [...str].forEach((d, n) => { const g = G[d]; if (!g) return; for (let r = 0; r < 5; r++) for (let q = 0; q < 3; q++) if (g[r] >> (2 - q) & 1) { const u = n * .4 + q * .1, X = side ? x + u : x - r * .1, Y = side ? y + r * .1 : y + u; KIT.paint(V, X - .05, X + .05, Y - .05, Y + .05, () => col); } });
    return V;
  },
  /* a stencilled unit code: too small to read, so a few broken dashes */
  code(V, x, y, w, col = KITC.sten) { return KIT.paint(V, x, x + .1, y, y + w, (X, Y) => hash2(Math.floor(Y * 10 + 50), Math.floor(x * 10), 19) > .3 ? col : 0); },
  /* a dirty streak fading along x from xa to xb: exhaust, gun gas, hydraulic oil. k: strength */
  stain(V, xa, xb, y, w, k = .5, col = KITC.soot) { const lo = Math.min(xa, xb), hi = Math.max(xa, xb); return KIT.paint(V, lo, hi, y - w, y + w, (x, Y, c) => { const t = Math.abs(x - xa) / (hi - lo), q = (1 - t) * (1 - Math.abs(Y - y) / w * .7) * (.5 + vnoise(x * 1.6, Y * 6 + 40, 23)); return q > .12 ? cmix(c, col, Math.min(.85, q * k)) : 0; }); },
  /* a grab rail or tie-down seen from above */
  rail(V, x0, x1, y, z, col = VXC.steel) { V.box(x0, x1, y - .05, y + .05, z, z + .1, col); return V; },
};
/* The last coat on a model, laid on what is seen from above: worn metal on the edges, dirt in the corners, road dust low down, no two
   blocks quite the same. kind 'veh' is a ground vehicle, 'air' an aircraft's skin, 'sea' a ship's plating */
function vxFinish(Hm, Cm, nx, ny, kind, folk) {   // folk: there are men in it, so cloth rather than plate
  const g = vxK(), F = Cm.slice(), dust = WINTER ? KITC.slush : KITC.dust, veh = kind === 'veh';
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const o = j * nx + i, h = Hm[o]; if (h < 0) continue; let c = F[o]; const l = lum(c); if (c === HOLE) continue;
    const at = (a, b) => a < 0 || b < 0 || a >= nx || b >= ny ? 0 : Math.max(0, Hm[b * nx + a]), W = at(i - 1, j), E = at(i + 1, j), N = at(i, j - 1), S = at(i, j + 1), r = hash2(i, j, 401), n = vnoise(i * .13 / g + 5, j * .13 / g, 402);
    if (!veh) { const m = (n - .5) * (kind === 'sea' ? .1 : .09) + (r - .5) * .03; Cm[o] = m > 0 ? clight(c, m) : cdark(c, -m); continue; }
    const drop = h - Math.min(W, E, N, S), rise = Math.max(W, E, N, S) - h;
    if (l > .16 && l < .75) {
      if (drop > .12) c = clight(c, .06 + (r > .6 ? .12 : 0) + (n > .62 ? .05 : 0)); else if (rise > .12) c = cdark(c, .1 + (n > .5 ? .05 : 0));
      c = r > .5 ? clight(c, (r - .5) * .09) : cdark(c, (.5 - r) * .09);
    }
    const d = clamp((1.85 - h) / 1.5, 0, 1) * (.16 + n * .62) + (rise > .12 ? .06 : 0) + Math.max(0, n - .62) * .35; if (d > .04 && l < .85) c = cmix(c, dust, Math.min(.5, d)); Cm[o] = c;
  }
  if (g > 1) vxNear(Hm, Cm, nx, ny, folk ? 'man' : kind);
}
/* What only the closest zoom shows, found from the shape itself so every model has it: bolts along the edges of plates, weld beads where
   one plate meets another, chipped paint, mesh over the dark grilles; rivets beside an aircraft's seams and panels faded unequally; the
   plating of a ship with rust running from its edges */
function vxNear(Hm, Cm, nx, ny, kind) {
  const F = Cm.slice(), H = (i, j) => i < 0 || j < 0 || i >= nx || j >= ny ? 0 : Math.max(0, Hm[j * nx + i]), man = kind === 'man', steel = rgba(142, 140, 130), rustC = rgba(112, 66, 40), veh = kind === 'veh';
  for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = j * nx + i, h = Hm[o]; if (h < 0) continue; let c = F[o]; const l = lum(c); if (c === HOLE || l < .05) continue; const r = hash2(i, j, 431), W = H(i - 1, j), E = H(i + 1, j), N = H(i, j - 1), S = H(i, j + 1), flat = Math.abs(W - h) < .03 && Math.abs(E - h) < .03 && Math.abs(N - h) < .03 && Math.abs(S - h) < .03;
    if (man) {   // creases in the cloth, each with a lit edge, and a trace of weave
      if (l > .16 && l < .62 && cR(c) < cG(c) * 1.22) { const q = vnoise(i * .13 + j * .07, j * .2, 440) - .5; if (q > -.05 && q < 0) c = cdark(c, .2); else if (q >= 0 && q < .05) c = clight(c, .1); c = (i + j) & 1 ? cdark(c, .03) : c; }
    } else if (veh) {
      if (l < .17) { if (flat && ((i + j) & 1)) Cm[o] = clight(c, .07); continue; } if (l > .72) continue;
      const rise = Math.max(W, E, N, S) - h, drop = h - Math.min(W, E, N, S), n = vnoise(i * .16, j * .16, 432);
      if (rise > .11) c = (i + j) % 3 ? cdark(c, .1) : clight(c, .1);   // a bead of weld
      else if (drop > .11 && n > .6 && l < .6) c = cmix(c, r > .45 ? steel : rustC, .6);   // paint knocked off a corner
      else if (flat) {
        const wide = (a, b) => Math.abs(H(i + a * 3, j + b * 3) - h) > .08 && Math.abs(H(i - a * 7, j - b * 7) - h) < .06, ex = wide(-1, 0) || wide(1, 0), ey = wide(0, -1) || wide(0, 1),   /* a plate's edge, not a pipe's */ cx = Math.abs(H(i - 2, j) - h) < .03 && Math.abs(H(i + 2, j) - h) < .03, cy = Math.abs(H(i, j - 2) - h) < .03 && Math.abs(H(i, j + 2) - h) < .03;
        if (ex && cx && cy && j % 6 === 0 || ey && cy && cx && i % 6 === 0) { Cm[o] = clight(c, .3); if (Hm[o + nx + 1] >= 0) Cm[o + nx + 1] = F[o + nx + 1] = cdark(F[o + nx + 1], .38); continue; }   // a bolt and its shadow
        if (n > .74 && r > .55) c = cmix(c, steel, .3); else if (r > .985) c = cdark(c, .28); else if (vnoise(i * .4, j * .05, 433) > .8) c = clight(c, .07);   // scuffs from boots, nicks, scratches
      }
    } else if (kind === 'sea') {
      const row = Math.floor(j / 13), a = (i + row * 17) % 38; if (l > .12 && l < .85 && flat) { if (j % 13 === 0 || a === 0) c = cdark(c, .1); else if (j % 13 === 1 || a === 1) c = clight(c, .05); else if (hash2(row, Math.floor((i + row * 17) / 38), 434) > .7) c = cdark(c, .035); if (r > .97) c = cdark(c, .14); }
      const top = Math.max(W, E, N, S) - h; if (top > .2 && l > .2) { c = cdark(c, .12); if (vnoise(i * .3, j * .3, 435) > .62) c = cmix(c, rustC, .4); } else if (h - Math.min(W, E, N, S) > .2 && l > .2) c = clight(c, .1);
    } else if (l > .1 && l < .85) {
      const L = lum(F[o - 1]), R = lum(F[o + 1]), U = lum(F[o - nx]), D = lum(F[o + nx]);   // beside a painted seam: a row of rivets
      if (flat) { if (((lum(F[o - 2]) < l * .93 && L >= l * .97) || (i + 2 < nx && lum(F[o + 2]) < l * .93 && R >= l * .97)) && j % 3 === 0 || ((j > 1 && lum(F[o - nx * 2]) < l * .93 && U >= l * .97) || (j + 2 < ny && lum(F[o + nx * 2]) < l * .93 && D >= l * .97)) && i % 3 === 0) c = cdark(c, .17); }
      const p = hash2(Math.floor(i / 15), Math.floor(j / 11 + .5), 436); c = p > .75 ? clight(c, .035) : p < .25 ? cdark(c, .045) : c; const s = vnoise(i * .045, j * .6, 437); if (s > .72) c = cdark(c, (s - .72) * .25); if (flat && (i % 15 === 0 && hash2(Math.floor(i / 15), Math.floor(j / 22), 438) > .35 || (j + 5) % 11 === 0 && hash2(Math.floor(i / 30), Math.floor(j / 11 + .5), 439) > .5)) c = cdark(c, .09);
    }
    Cm[o] = c;
  }
}
/* the same finish put on the blocks themselves, for a model that is about to be tipped or rolled: level and leaning then match */
function vxWorn(V, kind) {
  const { nx, ny, nz, c } = V, n = nx * ny, Hm = new Float32Array(n).fill(-1), Cm = new Uint32Array(n), T = new Int32Array(n);
  for (let k = nz - 1; k >= 0; k--) for (let o = 0, q = k * n; o < n; o++, q++) if (c[q] && !Cm[o]) { Hm[o] = (k + 1) * VX_RES; Cm[o] = c[q]; T[o] = q; }
  vxFinish(Hm, Cm, nx, ny, kind); for (let o = 0; o < n; o++) if (Hm[o] >= 0) c[T[o]] = Cm[o]; return V;
}
