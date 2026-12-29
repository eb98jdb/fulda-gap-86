// ---------------------------------------------------------------------------
// THE GROUND CLOSE UP (nights 1 and 3 of the detail work, 22 Dec 2026). buildTerrain paints the ordinary map, one art pixel for
// two world units; tileGen makes a finer tile of the same ground. It keeps the map's own colours (averaged over a few pixels,
// so its one-pixel stripes and speckle go) and works out again, from the same distances and field shapes, everything that has a
// form: furrows, crop rows, hedges, tarmac, bridges, rails, ripples, reeds, surf, ice, the border. Nothing uses the game's dice.
// ---------------------------------------------------------------------------
const shade = (c, v) => v > 0 ? clight(c, v) : cdark(c, -v), frac = v => v - Math.floor(v);
const GND = {   // colours, packed once
  EDGE: ['#4a4a42', '#3a3a36', '#5e6048'], DASH: ['#a8a282', '#d8d0a0'], ASPH: ['#5c5a55'], DIRT: ['#7a7050'], FLOW: ['#e8d060', '#e8e4d8', '#d0483a', '#b088c8'], SOIL: ['#6e5638', '#4e3c28'], STRAW: ['#d8c078'], PEB: ['#a8a290', '#6e685a'],
  DECK: ['#8c8880', '#6e6a62', '#a29e94', '#4a4844'], RAIL: ['#7a7468', '#8f897c', '#5c564c', '#4a3a28', '#61492f', '#d2d2c8', '#8a8a82', '#3a3024'], SNOW: ['#eef2f4', '#cfd8de', '#a8aca0'], ICEC: ['#dfeaee', '#c2d6de', '#5e8496'], FOAM: ['#e8eef0'],
  IGB: ['#4a3c28', '#b0aca2', '#a09e96', '#5a5850', '#d2be92', '#bca87c', '#5a5e62', '#c4c8cc', '#6e9048'], BALE: ['#8a7038', '#b0904a', '#cdaf62', '#ead28c'], POLE: ['#3c2a1a', '#6a4c32', '#e8e4d8', '#2a2a26'],
};
for (const k in GND) GND[k] = GND[k].map(h => hexc(h));
/* what is growing in a field: the plough and stubble are the map's, the rest is shared out by the field's number */
const fieldKind = (F, i) => F.ploughed ? 'plough' : F.stub ? 'stubble' : hash2(i, 7, 511) < .42 ? 'meadow' : hash2(i, 7, 511) < .74 ? 'cereal' : 'rows';
function fieldLook(F, i, c, X, Y, gx, gy, h, SN) {
  const ca = Math.cos(F.fa), sa = Math.sin(F.fa), pr = X * ca + Y * sa, al = Y * ca - X * sa, p = frac(pr / 3), s = Math.cos(TAU * (p - 1 / 6)), sl = Math.sin(TAU * (p - 1 / 6)), lit = (ca + sa) * sl, k = F.kind || (F.kind = fieldKind(F, i)), h2 = hash2(gx >> 1, gy >> 1, 502);
  if (SN) {
    if (k === 'plough') return s > .35 + h2 * .5 ? cmix(c, GND.SOIL[h > .5 ? 0 : 1], .42) : shade(c, .13 + .05 * lit + (h - .5) * .04);
    if (k === 'stubble' && frac(pr * 1.3) < .3 && hash2(Math.floor(pr * 1.3), Math.floor(al * 1.4 + h2 * .4), 512) > .6) return cmix(c, GND.SOIL[0], .38);
    return shade(c, .03 * Math.sin(X * .55 + Y * 1.2 + vnoise(X * .1, Y * .1, 16) * 9) + (h > .996 ? .25 : 0));   // ripples left by the wind
  }
  if (k === 'plough') { const v = -.17 * s + .1 * lit + (h2 > .8 ? .1 : h2 < .16 ? -.12 : 0) + (h - .5) * .07; return shade(c, v); }   // ridge and trough, broken into clods
  if (k === 'stubble') { const q = frac(pr * 1.15), row = Math.floor(pr * 1.15); if (q < .42 && hash2(row, Math.floor(al * 1.7 + hash2(row, 3, 9) * 2), 512) > .28) return cmix(shade(c, q < .2 ? .12 : .02), GND.STRAW[0], .34 * h2 + .14); return shade(c, -.07 - .03 * s + (h - .5) * .08); }
  if (k === 'cereal') { const tr = frac(pr / 27) * 27, tl = Math.abs(tr - 3) < .42 || Math.abs(tr - 6.4) < .42; if (tl) return cmix(cdark(c, .16), GND.SOIL[0], .4 + (h - .5) * .3); return shade(c, -.05 * s + (frac(pr * 1.05) < .3 ? -.09 : .03) + (hash2(gx, gy >> 1, 503) - .5) * .17); }   // drilled rows and the tractor's wheelings
  if (k === 'rows') { const r = pr / 1.5, ri = Math.floor(r), a = al / 1.25 + hash2(ri, i, 513), ai = Math.floor(a), dx = (r - ri - .5) * 1.5, dy = (a - ai - .5) * 1.25, d = Math.hypot(dx, dy) / (.52 + .14 * hash2(ri, ai, 514)); return d < 1 ? shade(c, .11 - .16 * ((dx * ca - dy * sa) + (dx * sa + dy * ca)) - d * .1 + (h - .5) * .08) : cmix(cdark(c, .14), GND.SOIL[h2 > .3 ? 0 : 1], .34); }   // beet: a leafy head every few feet
  return null;
}
/* a flower close to: four petals round a middle (2), 0 beside them */
const petal = (X, Y) => { const x = (frac(X * 2) - .5) * 4, y = (frac(Y * 2) - .5) * 4, a = Math.abs(x), b = Math.abs(y); return a < .6 && b < .6 ? 2 : a > 1 && b > 1 ? 0 : 1; };
function meadow(c, X, Y, gx, gy, h, D, SN) {
  const q = vnoise(X * .8, Y * .8, 12), b = hash2(gx, (gy + (hash2(gx, 0, 3) * 3 | 0)) / 3 | 0, 503);
  if (SN && D > 4) { const i = Math.floor(X * 2), j = Math.floor(Y * 1.5); if (hash2(i, j, 515) > .994) { const x = frac(X * 2) - .5, y = 1 - frac(Y * 1.5), b = Math.abs(frac((x / (y + .3)) * 2.2 + hash2(i, j, 516)) - .5); if (y < .95 - Math.abs(x) && b < .2) return cmix(c, GND.SOIL[0], .7); } return shade(c, (q - .5) * .06 + (h > .997 ? .25 : b < .05 ? -.05 : 0)); }   // dead grass through the snow
  if (SN) return hash2(Math.floor(X * 2), Math.floor(Y * 1.5), 515) > .994 ? cmix(c, GND.SOIL[0], .5) : shade(c, (q - .5) * .06 + (h > .997 ? .25 : b < .05 ? -.05 : 0));
  if (hash2(Math.floor(X * 2), Math.floor(Y * 2), 505) > .989 && (D < 8 || petal(X, Y)) && vnoise(X * .07, Y * .07, 15) > .54 && !HD.TH.bare) { const v = Math.floor(vnoise(X * .05, Y * .05, 17) * 3 + hash2(Math.floor(X * 2), Math.floor(Y * 2), 506)) & 3; if (D > 4 && petal(X, Y) > 1) return v ? GND.STRAW[0] : GND.IGB[0]; return GND.FLOW[v === 2 && !HD.poppies ? 0 : v]; }
  if (D > 4) {   // tufts: blades fanning from a root, with clover and bare spots between
    const i = Math.floor(X * 1.1), j = Math.floor(Y * 1.1), r = hash2(i, j, 506); if (r > .72) { const x = X * 1.1 - i - .3 - r * .3, y = j + .85 - Y * 1.1, w = Math.abs(x) - y * .55, bl = Math.abs(frac((x / (y + .35)) * 2.6 + r * 9) - .5); if (y > 0 && y < .62 + r * .2 - Math.abs(x) * .5 && w < .08 && bl < .24) return shade(c, x < 0 ? .2 : .1); }
    if (r < .05) { const x = frac(X * 2.2) - .5, y = frac(Y * 2.2) - .5; if (x * x + y * y < .12) return shade(c, x + y < 0 ? .06 : -.1); }
  }
  return shade(c, (q - .5) * .2 + (b > .84 ? .11 : b < .15 ? -.12 : 0));
}
function railLook(X, Y, dy, c, over, gx, gy, h, SN) {
  const R = GND.RAIL, h2 = hash2(gx >> 1, gy >> 1, 521), ad = Math.abs(dy), sl = frac(X / 2 + .25), snow = SN ? vnoise(X * .7, Y * .9, 523) : 0;
  for (const r of [-1, 1]) { const q = dy - r; if (Math.abs(q) < .3) return q < -.1 ? R[5] : R[6]; if (q >= .3 && q < .55) c = cdark(c, .3); }   // two rails, bright on top, each with its thin shadow
  if (over) return ad > 2.7 && ad < 3.5 ? shade(R[3], frac(X / 4) < .12 ? -.3 : .1) : ad <= 2.7 ? sl < .5 ? shade(R[4], (h - .5) * .15) : cdark(c, .5) : c;   // on the bridge: girders, timbers, water between
  if (ad < 2.3 && sl < .5) return snow && snow > .62 ? GND.SNOW[h > .6 ? 1 : 0] : shade(sl < .12 ? R[4] : R[3], (hash2(gx, Math.floor(X / 2), 522) - .5) * .18);   // sleepers, their grain along them
  if (ad > 3.5 && h2 < (ad - 3.5) * 1.3) return null;   // stones thinning out into the grass
  return snow > .44 ? GND.SNOW[h > .7 ? 1 : 0] : shade(R[h2 > .66 ? 1 : h2 < .3 ? 2 : 0], (h - .5) * .16);
}
/* the inner German border at Point Alpha, from west to east: ditch, patrol road, raked strip, fence, mown strip, signal fence */
function igbLook(x, Y, c, gx, gy, h, D, SN) {
  const G = GND.IGB, h2 = hash2(gx >> 1, gy >> 1, 531), turf = cc => SN ? shade(GND.SNOW[0], (h - .5) * .06) : meadow(cc, x, Y, gx, gy, h, D, 0);
  if (x >= 3 && x < 13) { if (x > 11.5) return frac(Y / 4) < .05 ? G[3] : shade(G[1], (x > 12.6 ? .12 : -.18) + (h - .5) * .08); const dp = 1 - Math.abs(x - 7.4) / 4.6; return dp < .12 + h2 * .14 ? turf(c) : SN && h2 > .6 ? GND.SNOW[1] : shade(G[0], -.28 * dp + (x < 7 ? .02 : .1) + (h - .5) * .12); }
  if (x >= 14 && x < 28) { const u = x >= 16 && x < 19 ? x - 16 : x >= 22 && x < 25 ? x - 22 : -1; if (u < 0) return turf(SN ? c : G[8]); if (frac(Y / 6) < .035 || u < .1 || u > 2.9) return G[3]; const hx = Math.abs(Math.abs(u - 1.5) - .62), hy = Math.abs(frac(Y / 1.2) - .5) * 1.2; return hx < .27 && hy < .3 ? SN ? GND.SNOW[1] : hy > .18 ? G[3] : cmix(G[3], G[8], .5) : shade(G[2], (h - .5) * .09 + (h2 > .9 ? -.08 : 0)); }   // two lines of slabs with holes for the grass
  if (x >= 29 && x < 41) return SN ? shade(GND.SNOW[0], Math.sin(Y * TAU) * .04) : shade(G[4], Math.sin(Y * TAU + Math.sin(x * .4) * .8) * .07 + (h - .5) * .07 - (h2 > .95 ? .1 : 0));
  if (x >= 41 && x < 43) { const py = frac(Y / 4) * 4; if (x < 41.75 && py < .75) return shade(G[1], x < 41.3 ? .15 : -.1); if (x > 41.2 && x < 41.5) return G[7]; return x > 41.6 && ((gx + gy) % 3 === 0 || py < 1) ? cdark(SN ? GND.SNOW[1] : G[4], .34) : shade(SN ? GND.SNOW[0] : G[4], -.1); }   // concrete posts, mesh, and the mesh's shadow
  if (x >= 43 && x < 57) return shade(turf(SN ? c : G[8]), Math.floor(x / 3.5) & 1 ? .04 : -.03);
  if (x >= 58 && x < 59) { const py = frac(Y / 5) * 5; return py < .6 ? G[6] : x > 58.35 && x < 58.6 ? G[7] : turf(SN ? c : G[8]); }
  return turf(c);
}
function* tileGen(tx, ty, D) {
  const TS = TILE[D], M = 3, n = TS + M * 2, N2 = n * n, x0 = tx * TS - M, y0 = ty * TS - M, B = HD.bare, SN = HD.SN, TH = HD.TH, ICE = SN || TH.ice, PATCH = TH.patch || 0, rd = TERRAIN.roadD, rv = TERRAIN.riverD, T = TS * D, pm = new PM(T, T);
  const src = new Uint32Array(N2), hard = new Uint8Array(N2), id = new Int16Array(N2), hg = new Uint8Array(N2), bad = new Uint8Array(N2), one = new Uint8Array(N2), fd = new Int16Array(N2), mean = new Uint32Array(N2), BX = MAP.border ? PW - 23 : 1e9, IX = MAP.igb ? PW - 88 : 1e9;
  /* what each art pixel is: a field's number, -1 grass, -2 water, -3 bank, -4 road, -5 sea, -6 beach, -7 a snowdrift */
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const X = clamp(x0 + x, 0, PW - 1), Y = clamp(y0 + y, 0, PH - 1), k = Y * PW + X, o = y * n + x, dr = rd[k], dw = rv[k], f = HD.fid[k], s = COAST ? coastY(X * 2 + 1) - Y * 2 - 1 : -99;
    src[o] = B[k]; hard[o] = HD.hard ? HD.hard[k] : 0; hg[o] = HD.hedge[k]; id[o] = s > 0 ? -5 : s > -30 ? -6 : dr < 12 ? -4 : dw < 7.5 ? -2 : dw < 10.5 ? -3 : f;
    if (PATCH && id[o] >= -1) { const m = fbm(X * .03 + 11, Y * .03, 61) + (hash2(X >> 1, Y >> 1, 62) - .5) * .05 - 1; if (m > -PATCH * .95) id[o] = -7; else if (m > -PATCH * 1.05) bad[o] = 1; }
    fd[o] = f; bad[o] = bad[o] || HD.skip[k] || hard[o] || hg[o] || (id[o] >= 0 && (HD.fid[k + 1] !== f || HD.fid[k + PW] !== f)) || (id[o] === -5 && lum(B[k]) > .56) ? 1 : 0;
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const o = y * n + x, f = id[o]; let r = 0, g = 0, b = 0, m = 0, all = 1;
    for (let q = 1; q < 3 && !m; q++) for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= n || Y >= n) continue; const e = Y * n + X; if (id[e] !== f) { all = 0; continue; } if (bad[e]) continue; const c = src[e]; r += cR(c); g += cG(c); b += cB(c); m++; }
    one[o] = all; mean[o] = m ? rgba(r / m, g / m, b / m) : src[o];
  }
  let d = src, W = n; for (let s = 1; s < D; s *= 2) { d = scale2x(d, W, W); W *= 2; } yield;
  const at = (A, X, Y) => { const fx = clamp(X - .5, 0, PW - 1.01), fy = clamp(Y - .5, 0, PH - 1.01), i = fx | 0, j = fy | 0, u = fx - i, w = fy - j, k = j * PW + i; return (A[k] * (1 - u) + A[k + 1] * u) * (1 - w) + (A[k + PW] * (1 - u) + A[k + PW + 1] * u) * w; };
  const along = (X, Y) => { const S = HD.roadS, k = Math.floor(Y) * PW + Math.floor(X), a = S[k]; const k2 = clamp(Math.floor(Y - .5), 0, PH - 2) * PW + clamp(Math.floor(X - .5), 0, PW - 2); return Math.abs(S[k2] - a) + Math.abs(S[k2 + 1] - a) + Math.abs(S[k2 + PW] - a) + Math.abs(S[k2 + PW + 1] - a) < 8 ? at(S, X, Y) : a; };   // how far along the road, unless two roads meet here
  const cl = (i, j) => d[clamp(j, 0, W - 1) * W + clamp(i, 0, W - 1)], P = GND, reed = hexc(SN ? '#8a8a70' : '#5a7a34'), shal = hexc(SN ? '#6a8a96' : ICE ? '#5a8a8a' : '#4a8296'), inField = (F, X, Y) => { const ca = Math.cos(F.a), sa = Math.sin(F.a), dx = X * 2 - F.x, dy = Y * 2 - F.y; return Math.abs(dx * ca + dy * sa) < F.w / 2 && Math.abs(dy * ca - dx * sa) < F.h / 2; };
  /* the averaged ground colour at a point, for ground of kind f, borrowed from a pixel or so away so no squares show */
  const base = (f, X, Y, h, j) => { const x = clamp(Math.floor(X + (h - .5) * 1.7) - x0, 0, n - 1), y = clamp(Math.floor(Y + (j - .5) * 1.7) - y0, 0, n - 1), o = y * n + x; if (id[o] === f) return mean[o]; const x1 = Math.floor(X) - x0, y1 = Math.floor(Y) - y0; for (let q = 0; q < 9; q++) { const e = clamp(y1 + ((q / 3 | 0) + 1) % 3 - 1, 0, n - 1) * n + clamp(x1 + (q + 1) % 3 - 1, 0, n - 1); if (id[e] === f) return mean[e]; } return mean[y1 * n + x1]; };
  for (let y = 0; y < T; y++) {
    if ((y & 7) === 7) yield;
    for (let x = 0; x < T; x++) {
      const px = x + M * D, py = y + M * D, gx = tx * T + x, gy = ty * T + y, X = (gx + .5) / D, Y = (gy + .5) / D, o = (y / D + M | 0) * n + (x / D + M | 0), h = hash2(gx, gy, 501), j = hash2(gx, gy, 504); if (X >= PW || Y >= PH) continue; let c = 0;
      const dr = at(rd, X, Y), dw = at(rv, X, Y), out = y * T + x;
      if (TERRAIN.rail && X < PW - 24) { const dy = Y - (PH - 13.5 + 3 * Math.sin(X / 37)); if (Math.abs(dy) < 4.3) { c = railLook(X, Y, dy, mean[o], dw < 10.5, gx, gy, h, SN); if (c) { pm.d[out] = c; continue; } } }
      if (X >= IX && X < BX && dr >= (D > 4 ? 11.3 : 10) && (hard[o] || (D > 4 && dr < 14)) && !(Math.abs(X - IX - 41.5) < .5 && lum(src[o]) !== lum(P.IGB[6]) && lum(src[o]) !== lum(P.IGB[7])) && X - IX >= 1) { pm.d[out] = igbLook(X - IX, Y, mean[o], gx, gy, h, D, SN); continue; }
      if (X >= BX && dr >= (D > 4 ? 11.3 : 10)) {   /* the strip along the frontier: raked earth between its fences */
        const bx = X - BX; if (bx >= 2 && bx < 3) { const q = frac(Y / 6) * 6; pm.d[out] = q < .8 ? cdark(P.IGB[6], .3) : bx > 2.3 && bx < 2.6 ? P.IGB[7] : cdark(HD.border[0], .15); continue; }
        if (bx >= 4 && bx < 5) { const q = frac(Y / 3) * 3; pm.d[out] = q < .7 && bx < 4.7 ? P.IGB[6] : shade(HD.border[1], (h - .5) * .1); continue; }
        const L = lum(src[o]), a = lum(HD.border[0]), b = lum(HD.border[1]), near = Math.min(Math.abs(L - a), Math.abs(L - b)) < .14 && cG(src[o]) >= cB(src[o]) && Math.abs(cR(src[o]) - cR(HD.border[0])) < 60;
        if (near || (D > 4 && dr < 14 && bx > 5)) { pm.d[out] = shade(cmix(HD.border[0], HD.border[1], .5), Math.sin(X * Math.PI) * .09 + (hash2(gx >> 1, gy >> 1, 502) - .5) * .14); continue; }
      }
      if (hard[o] && !(D > 4 && X >= IX && dr < 11.3)) { pm.d[out] = cl(px, py); continue; }
      let f0 = id[o]; if (D > 4 && f0 === -6 && COAST && coastY(X * 2) - Y * 2 < -29.4 + (h - .5) * 2.5) f0 = fd[o];   // the back of the beach, not in steps
      if (f0 === -5 || f0 === -6) {   /* the sea and the beach */
        const lx = X * 2, ly = Y * 2, s = coastY(lx) - ly, v = vnoise(X * 1.1, Y * 1.4, 23);
        if (s > 0) { c = base(-5, X, Y, h, j); if (lum(c) > .5) c = shal; const w = Math.sin(ly * .85 + Math.sin(lx * .07) * 2.4 + vnoise(X * .16, Y * .16, 24) * 7); c = shade(c, w > .86 ? .1 : w < -.8 ? -.06 : 0); const q = s + Math.sin(lx * .05) * 3 + (v - .5) * 9; if (q < 3.4 || (q > 9 && q < 11 && v > .5)) c = cmix(c, P.FOAM[0], v > .38 ? .8 : .3); else if (q < 6) c = clight(c, .08);
          if (ICE && s > 10 && s < 120) { const f = fbm((X - .5) * .11, (Y - .5) * .11, 71) + (s < 40 ? .04 : 0) - s / 900 + (v - .5) * .02; if (f > .7) c = f < .708 ? P.ICEC[0] : Math.abs(vnoise(X * .5, Y * .5, 30) - .5) < .02 ? P.ICEC[2] : shade(cmix(P.ICEC[0], P.ICEC[1], vnoise(X * .3, Y * .3, 29)), (h - .5) * .05); else if (f > .685) c = cmix(c, P.ICEC[2], .55); } }   // pack ice, its edge showing pale and the rest of each floe under the water
        else { c = base(-6, X, Y, h, j); const q = -s + (v - .5) * 5; c = q < 3 ? cmix(cdark(c, .12), P.FOAM[0], v > .62 ? .45 : 0) : shade(c, Math.sin(Y * 3.4 + vnoise(X * .3, Y * .3, 25) * 8) * .035 + (h - .5) * .09); const p = hash2(Math.floor(X * 2), Math.floor(Y * 2), 541); if (p > .985) { const u = frac(X * 2) - .5, w = frac(Y * 2) - .5, r = D > 4 ? Math.hypot(u, w * 1.3) : 0; if (r < .26 + (p - .985) * 12) c = r && u + w < -.12 ? clight(P.PEB[p > .993 ? 0 : 1], .2) : P.PEB[p > .993 ? 0 : 1]; } if (-s > 20 && hash2(gx, gy / 5 | 0, 542) > .8) c = cmix(c, reed, .55); }
      } else if (dw < 12 && dr < 10.5) {   /* a bridge: joints across the deck, a kerb, the parapet with its posts and shadow */
        const S = along(X, Y); if (dr < 7.7) c = frac(S / 6) < .03 ? P.DECK[3] : shade(P.DECK[frac(S / 6) < .5 ? 0 : 1], (h - .5) * .09 + (Math.abs(dr - 4.5) < .8 ? -.09 : 0) + .05); else if (dr < 8.4) c = shade(P.DECK[2], (h - .5) * .08); else if (dr < 9.3) c = frac(S / 3) < .2 ? P.DECK[1] : shade(P.DECK[2], .22); else c = dr < 10 ? P.DECK[3] : cdark(cl(px, py), .2);
        if (dr < .5 && Math.floor(S / 4) % 2 === 0) c = P.DASH[1];
      } else if (dw < 7.5 && dr > 10.5) {
        c = base(-2, X, Y, h, j); const v = vnoise(X * .45, Y * .45, 22), w = Math.sin(gy * 1.9 / D + Math.sin(gx * .9 / D) * 1.6 + vnoise(gx * .5 / D, gy * .5 / D, 7) * 4);
        if (ICE && (dw > 4.5 + (v - .5) || fbm(X * .15, Y * .15, 21) > .6)) { const q = Math.abs(v - .5); c = q < .018 ? P.ICEC[2] : shade(cmix(P.ICEC[0], P.ICEC[1], vnoise(X * .2, Y * .2, 26)), (h - .5) * .05 + (q < .05 ? .08 : 0)); }   // plates of ice with cracks between them
        else { c = w > .9 ? clight(c, .14) : w < -.8 ? cdark(c, .08) : c; if (dw > 6.9 && v > .5) c = cmix(c, P.FOAM[0], .22); if (h > .9985) c = P.FOAM[0]; }
      } else if (dr < 10) {
        const raw = D > 4 ? cl(Math.round(px + (vnoise(X * 1.7, Y * 1.7, 548) - .5) * D * 3.4 + (h - .5) * 3), Math.round(py + (vnoise(X * 1.7, Y * 1.7, 549) - .5) * D * 3.4 + (j - .5) * 3)) : cl(px, py), lb = lum(raw), S = dr < .6 ? along(X, Y) : 0;
        if (dr > 8.4) c = shade(P.EDGE[h > .84 ? 2 : h > .6 ? 0 : 1], SN && j > .6 ? .4 : 0); else if (dr < .52 && Math.floor(S / 4) % 2 === 0 && !(SN && h > .6)) c = P.DASH[h < .16 ? 0 : 1];
        else {
          c = SN && lb > .5 ? D > 4 ? shade(raw, (h - .5) * .06) : cl(px + Math.round((h - .5) * D * 2), py + Math.round((j - .5) * D * 2)) : cmix(P.ASPH[0], lb > .6 ? P.ASPH[0] : raw, .3); if (h < .12) c = cdark(c, .12); else if (h > .93) c = clight(c, .12);
          const q = Math.abs(dr - 4.5); if (q < .7) c = cdark(c, .12 * (1 - q / .7) + .03); if (vnoise(X * .12, Y * .12, 9) > .66) c = cdark(c, .1);
          if (D > 4) { const wx = gx * .03 + (vnoise(X * .9, Y * .9, 550) - .5) * 1.6, wy = gy * .03 + (vnoise(X * .9, Y * .9, 551) - .5) * 1.6, k = Math.abs(vnoise(wx, wy, 8) - .5); if (k < .02 && vnoise(gx * .008, gy * .008, 10) > .52) c = k < .011 ? cdark(c, .32) : clight(c, .05); } else if (D > 2 && Math.abs(vnoise(gx * .05, gy * .05, 8) - .5) < .018 && vnoise(gx * .012, gy * .012, 10) > .5) c = cdark(c, .3); if (dr > 7 && h > .8 && !SN) c = cmix(c, P.DIRT[0], .35);
        }
      } else if (dw < 10.5) {   /* the bank: wet mud at the water, stones, clumps of reed */
        c = base(-3, X, Y, h, j); const v = hash2(Math.floor(X * 2), Math.floor(Y * 2), 543), r = vnoise(X * .5, Y * .5, 27); c = shade(c, (dw < 8.1 ? -.2 : 0) + (h - .5) * .12);
        if (r > .52 && dw > 7.9) { const b = hash2(gx, (gy + (hash2(gx, 1, 3) * 5 | 0)) / 5 | 0, 544); if (b > .5) c = shade(reed, b > .8 ? .16 : b < .6 ? -.2 : 0); } else if (v > .9) { const u = frac(X * 2) - .5, w = frac(Y * 2) - .5, k = D > 4 ? Math.hypot(u, w * 1.25) : 0; if (k < .24 + (v - .9) * 2.4) c = shade(P.PEB[v > .95 ? 0 : 1], (h - .5) * .15 - (k ? (u + w) * .3 : 0)); }
      } else if (dr < 12) { c = base(-4, X, Y, h, j); const v = hash2(gx >> 1, gy >> 1, 545); c = v > .88 ? P.PEB[v > .95 ? 0 : 1] : shade(c, (v - .5) * .14); if (SN && D > 4) { const n = vnoise(X * 1.1, Y * 1.1, 546) * .75 + vnoise(X * 3.5, Y * 3.5, 547) * .25 + (h - .5) * .05; if (n > .42) c = shade(P.SNOW[0], (h - .5) * .04 - (n < .5 ? .1 : 0)); } else if (SN && v > .3) c = P.SNOW[v > .6 ? 0 : 1]; }
      else {
        let f = fd[o]; if (!one[o]) { f = -1; for (let q = -1; q < 2; q++) for (let r = -1; r < 2; r++) { const e = fd[o + q * n + r]; if (e > f && inField(HD.fields[e], X, Y)) f = e; } }
        const m = PATCH ? fbm((X - .5) * .03 + 11, (Y - .5) * .03, 61) + (vnoise(X * .7, Y * .7, 28) - .5) * .02 - 1 + PATCH * .95 : -1;
        c = m > 0 ? 0 : base(f, X, Y, h, j); if (m > 0) c = shade(cmix(base(-7, X, Y, h, j), P.SNOW[m < .01 ? 1 : 0], .4), (h - .5) * .04 + .03 * Math.sin(X * .5 + Y * 1.1 + vnoise(X * .1, Y * .1, 16) * 9)); else if (m > -.014) c = cmix(c, P.SNOW[2], .35 + h * .4);   // the last drifts, slushy at the edge
        else c = (f >= 0 && fieldLook(HD.fields[f], f, c, X, Y, gx, gy, h, SN)) || meadow(c, X, Y, gx, gy, h, D, SN);
      }
      pm.d[out] = c;
    }
  }
  yield; hedgeRow(pm, D, x0, y0, n, hg, T, M, SN, TH); groundThings(pm, tx * TS, ty * TS, TS, D, SN);
  yield; const ax = tx * TS, ay = ty * TS;
  for (const o of HD.over) { if (o.x + o.pm.w < ax || o.x > ax + TS || o.y + o.pm.h < ay || o.y > ay + TS) continue; let q = o.pm.d, w = o.pm.w, h = o.pm.h; if (o.hd) { q = overFine(o, D).d; w *= D; h *= D; } else for (let s = 1; s < D; s *= 2) { q = scale2x(q, w, h); w *= 2; h *= 2; }   // the road signs
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = q[y * w + x], X = (o.x - ax) * D + x, Y = (o.y - ay) * D + y; if (cA(c) && X >= 0 && Y >= 0 && X < T && Y < T) pm.d[Y * T + X] = calpha(cmix(pm.d[Y * T + X], calpha(c, 255), cA(c) / 255), 255); } }
  const reach = sunReach(), near = HD.trees.filter(t => !t.stump && t.x / 2 + t.r * 2 > ax - 6 && t.x / 2 - t.r < ax + TS + 6 && t.y / 2 + t.r * 2 > ay - 6 && t.y / 2 - t.r < ay + TS + 6), sm = new Uint8Array(T * T), shc = hexc(SN ? '#56688e' : '#12161e');
  for (const t of near) { const r = t.r / 2, R = (r + .3) * D, L = (r * reach * (t.conifer ? 1.5 : 1.1) + 1.5) * D, cx = (t.x / 2 - ax) * D, cy = (t.y / 2 - ay) * D;
    for (let y = Math.max(0, cy - R | 0); y < Math.min(T, cy + R + L); y++) for (let x = Math.max(0, cx - R | 0); x < Math.min(T, cx + R + L); x++) { if (sm[y * T + x]) continue; const dx = x - cx, dy = y - cy, s = clamp((dx + dy * .8) / 1.64, 0, L), w = R * (t.conifer ? 1 - s / L * .75 : 1 - s / L * .2) * (1 + (vnoise((x + ax * D) * .35, (y + ay * D) * .35, 5) - .5) * .3); if ((dx - s) ** 2 + (dy - s * .8) ** 2 < w * w) sm[y * T + x] = t.bare ? 1 : 2; } }
  for (let k = 0; k < sm.length; k++) if (sm[k]) pm.d[k] = cmix(pm.d[k], shc, sm[k] === 1 ? .2 : .4);
  for (const t of near) { yield; const { tp, S } = hdTree(t, D, SN), ox = Math.round((t.x / 2 - ax) * D - S / 2), oy = Math.round((t.y / 2 - ay) * D - S / 2);
    for (let y = Math.max(0, -oy); y < Math.min(S, T - oy); y++) for (let x = Math.max(0, -ox); x < Math.min(S, T - ox); x++) { const c = tp.d[y * S + x]; if (cA(c)) pm.d[(oy + y) * T + ox + x] = calpha(c, 255); } }
  return { v: pm.canvas(), n: T * T * 4 };
}
/* hedges: a bush for every hedge pixel of the map, ragged and lit from the upper left, over one line of shade */
function hedgeRow(pm, D, x0, y0, n, hg, T, M, SN, TH) {
  const L = [], h0 = hexc(TH.hedge[0]), h1 = hexc(TH.hedge[1]), ramp = [cdark(h1, .4), h1, h0, clight(h0, .12), SN ? GND.SNOW[0] : clight(h0, .26)], sm = new Uint8Array(T * T);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const q = hg[y * n + x]; if (q !== 1 && q !== 2) continue; const X = x + x0, Y = y + y0; L.push([(x - M + .5 + (hash2(X, Y, 551) - .5) * .7) * D, (y - M + .5 + (hash2(X, Y, 552) - .5) * .7) * D, (.62 + hash2(X, Y, 553) * .34 + (q === 2 ? .18 : 0)) * D, hash2(X, Y, 554)]); }
  const each = (cx, cy, r, f) => { for (let y = Math.max(0, Math.floor(cy - r)); y < Math.min(T, cy + r); y++) for (let x = Math.max(0, Math.floor(cx - r)); x < Math.min(T, cx + r); x++) { const dx = (x + .5 - cx) / r, dy = (y + .5 - cy) / r, d = dx * dx + dy * dy; if (d < 1) f(y * T + x, dx, dy, d, x, y); } };
  for (const [cx, cy, r] of L) for (const q of [.55, 1.1]) each(cx + q * D, cy + q * D * .8, r, k => { sm[k] = 1; });
  for (let k = 0; k < sm.length; k++) if (sm[k]) pm.d[k] = cdark(pm.d[k], SN ? .16 : .3);
  for (const [cx, cy, r, t] of L) each(cx, cy, r, (k, dx, dy, d, x, y) => { const e = D > 4 ? hash2((x + (y >> 1 & 1)) >> 1, y >> 1, 555) * .8 + hash2(x, y, 556) * .2 : hash2(x + x0 * D, y + y0 * D, 555); if (d > .7 && e > .6) return; pm.d[k] = ramp[clamp(Math.floor((-dx * .55 - dy * .65 + Math.sqrt(1 - d) * .5 + (e - .5) * .7 + (t - .5) * .4) * 2 + 1.8), 0, 4)]; });
}
/* what stands on the ground and used to be painted as single pixels: hay bales, telegraph poles and their wires. Art pixels */
function groundThings(pm, ax, ay, TS, D, SN) {
  const T = TS * D, dot = (X, Y, c, a = 1) => { const x = Math.floor((X - ax) * D), y = Math.floor((Y - ay) * D); if (x >= 0 && y >= 0 && x < T && y < T) pm.d[y * T + x] = a < 1 ? cmix(pm.d[y * T + x], c, a) : c; }, st = 1 / D, near = (x, y, r) => x > ax - r && y > ay - r && x < ax + TS + r && y < ay + TS + r;
  for (const [bx, by] of HD.bales) { if (!near(bx, by, 5)) continue;
    for (let y = -2; y < 3.2; y += st) for (let x = -2; x < 3.4; x += st) if (Math.hypot(x - 1.1, y - 1) < 1.9) dot(bx + x, by + y, GND.POLE[3], .34);
    for (let y = -1.9; y < 1.9; y += st) for (let x = -1.9; x < 1.9; x += st) { const r = Math.hypot(x, y); if (r > 1.85) continue; const s = frac(r * 1.5 - Math.atan2(y, x) / TAU); dot(bx + x, by + y, SN && r < 1.2 ? GND.SNOW[0] : GND.BALE[clamp(Math.floor(2.2 - (x + y) * .7 - (s < .3 ? 1 : 0) - (r > 1.6 ? .6 : 0)), 0, 3)]); } }   // rolled straw
  for (const [a, b] of HD.wires) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!near((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, l / 2 + 6)) continue;
    for (const o of [-1.1, 1.1]) for (let q = 0; q <= l; q += st * .9) { const k = q / l; dot(lerp(a[0], b[0], k) + .5 + o, lerp(a[1], b[1], k) - 1.6 + Math.sin(k * Math.PI) * 1.6, GND.POLE[3], .62); } }
  for (const [x, y] of HD.poles) { if (!near(x, y, 8)) continue;
    for (let q = 0; q < 5; q += st * .7) for (let w = 0; w < .5; w += st) dot(x + .4 + q + w, y + .6 + q * .9, GND.POLE[3], .3);   // its shadow
    for (let q = -2; q < 1; q += st) for (let w = 0; w < .6; w += st) dot(x + .2 + w, y + q, GND.POLE[w < .3 ? 1 : 0]); for (let w = -1.4; w < 2.4; w += st) for (let q = 0; q < .4; q += st) dot(x + w, y - 1.8 + q, GND.POLE[q < .2 ? 1 : 0]); for (const w of [-1.1, .1, 1.5]) for (let q = 0; q < .5; q += st) for (let e = 0; e < .5; e += st) dot(x + .1 + w + e, y - 2.1 + q, GND.POLE[2]); }
}
