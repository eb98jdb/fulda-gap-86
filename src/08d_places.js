// ---------------------------------------------------------------------------
// PLACES, CLOSE UP (overnight builds, night 4): positions, buildings, obstacles, wire, towers and the coast, drawn
// again at four pixels to one art pixel (level 2 is the same picture halved). Each has the outline, layout and colours
// of the ordinary picture, with the bags, planks, tiles and bricks that were too small to show in it.
//   Rel        a picture with a height for every fine pixel: the sun (upper left), cast shadows and dark edges come
//              from the heights, so everything is lit alike. All its measures are art pixels.
//   canvas.hd  a painter on an ordinary picture: HD's drawImage and hdUp use it instead of smoothing the picture
//   hdPic      the same for things drawn straight onto the world from rectangles; false at the ordinary level
// Nothing here may call Math.random or fxRand.
// ---------------------------------------------------------------------------
const hexm = new Map(), hx = h => { let c = hexm.get(h); if (!c) hexm.set(h, c = hexc(h)); return c; };
/* fine pixels to an art pixel: 4, or 8 while a picture is being made for the closest zoom (relAt). Colour functions are given X and Y
   in quarters of an art pixel at either size, so a pattern keeps its layout and only its edges get finer; what should be drawn only
   that close asks relClose() */
let REL_K = 4;
const relClose = () => REL_K > 4;
/* random patches for colour functions, by the point last asked for (RX, RY): spot, a patch half an art pixel wide with a soft outline
   close to; grit, single fine pixels; rag, the scraps of cloth tied into a net, -1 in the gaps between them */
let RX = 0, RY = 0;
const spot = (X, Y, s) => REL_K > 4 ? clamp((vnoise(RX * 2.3, RY * 2.3, s) - .5) * 1.7 + .5, 0, 1) : hash2(X >> 1, Y >> 1, s), grit = (X, Y, s) => REL_K > 4 ? hash2(Math.round(RX * 8), Math.round(RY * 8), s) : hash2(X, Y, s);
function rag(s, k = 1.7) { const X = RX * k, Y = RY * k, i = Math.floor(X), j = Math.floor(Y); let v = -1, top = -1; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const p = hash2(i + a, j + b, s), q = hash2(i + a, j + b, s + 1), dx = X - i - a - .5 - (p - .5) * .7, dy = Y - j - b - .5 - (q - .5) * .7, w = p * 7, u = dx * Math.cos(w) + dy * Math.sin(w), n = dy * Math.cos(w) - dx * Math.sin(w); if (Math.abs(u) < .62 && Math.abs(n) < .2 + p * .1 && q > top) { top = q; v = clamp(p * .8 + (n < -.08 ? .2 : n > .12 ? -.1 : .05), 0, 1); } } return v; }
function relAt(D, f) { const was = REL_K; REL_K = D > 4 ? 8 : 4; try { return f(); } finally { REL_K = was; } }
class Rel {
  constructor(w, h) { const k = this.k = REL_K; this.w = w; this.h = h; this.W = w * k; this.H = h * k; this.pm = new PM(this.W, this.H); this.z = new Float32Array(this.W * this.H); }
  /* fine pixels in the box where f(x, y) gives a height; below what is already there only if o.under is not set. col: a colour, or c(X, Y, x, y, z) */
  shape(x0, y0, x1, y1, f, col) {
    const { W, H, pm, z, k } = this, fn = typeof col === 'function', q = 4 / k;
    for (let Y = Math.max(0, Math.floor(y0 * k)); Y < Math.min(H, Math.ceil(y1 * k)); Y++) for (let X = Math.max(0, Math.floor(x0 * k)); X < Math.min(W, Math.ceil(x1 * k)); X++) {
      const x = (X + .5) / k, y = (Y + .5) / k, h = f(x, y); if (!(h > -9)) continue; RX = x; RY = y; const c = fn ? col(X * q | 0, Y * q | 0, x, y, h) : col; if (!c) continue;
      const i = Y * W + X; pm.d[i] = cA(c) < 255 && cA(pm.d[i]) ? calpha(cmix(pm.d[i], calpha(c, 255), cA(c) / 255), Math.max(cA(c), cA(pm.d[i]))) : c; z[i] = h;
    }
    return this;
  }
  rect(x, y, w, h, z, col) { return this.shape(x, y, x + w, y + h, (a, b) => a >= x && b >= y && a < x + w && b < y + h ? z : NaN, col); }
  ell(cx, cy, rx, ry, z, col, dome = 0) { return this.shape(cx - rx, cy - ry, cx + rx, cy + ry, (x, y) => { const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; return d <= 1 ? z + dome * Math.sqrt(1 - d) : NaN; }, col); }
  /* a rounded bar from one point to another */
  bar(x0, y0, x1, y1, r, z, col, flat) {
    const dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy || 1e-9;
    return this.shape(Math.min(x0, x1) - r, Math.min(y0, y1) - r, Math.max(x0, x1) + r, Math.max(y0, y1) + r, (x, y) => { const t = clamp(((x - x0) * dx + (y - y0) * dy) / L, 0, 1), d = Math.hypot(x - x0 - dx * t, y - y0 - dy * t); return d <= r ? z + (flat ? 0 : Math.sqrt(r * r - d * d)) : NaN; }, col);
  }
  /* a box turned by a: half length l, half width w */
  box(cx, cy, a, l, w, z, col) { const c = Math.cos(a), s = Math.sin(a), e = l + w; return this.shape(cx - e, cy - e, cx + e, cy + e, (x, y) => Math.abs((x - cx) * c + (y - cy) * s) <= l && Math.abs((y - cy) * c - (x - cx) * s) <= w ? z : NaN, col); }
  bag(cx, cy, a, z = 1, col = PAL.sand) {   // a filled sandbag: a pillow, its tied neck darker at one end, weave
    const c = Math.cos(a), s = Math.sin(a), t = hash2(cx * 4 | 0, cy * 4 | 0, 131), b = t < .4 ? cdark(col, .1) : t > .8 ? clight(col, .08) : col, l = 1.95, w = 1.15;
    return this.shape(cx - 3, cy - 3, cx + 3, cy + 3, (x, y) => { const u = ((x - cx) * c + (y - cy) * s) / l, v = ((y - cy) * c - (x - cx) * s) / w, d = u * u * u * u + v * v; return d <= 1 ? z + Math.sqrt(1 - d) * .9 : NaN; },
      (X, Y, x, y) => { const u = ((x - cx) * c + (y - cy) * s) / l; if (relClose()) { const v = ((y - cy) * c - (x - cx) * s) / w, i = Math.round(x * 8), j = Math.round(y * 8); return u > .8 ? cdark(b, .12) : u > .7 ? hx('#5a4a30') : Math.abs(v - .62) < .09 ? (i + j & 1 ? cdark(b, .34) : cdark(b, .12)) : u < -.86 ? cdark(b, .2) : (i + j) % 3 === 0 ? cdark(b, .09) : (i - j) % 4 === 0 ? clight(b, .06) : hash2(i >> 2, j >> 1, 410) > .9 ? cdark(b, .1) : b; }   // the tie, a stitched seam, sacking
        return u > .72 ? cdark(b, .26) : (X + Y) % 3 === 0 ? cdark(b, .06) : b; });
  }
  bags(cx, cy, r, a0, a1, z = 1, fl = .85) {   // two courses round an arc, the upper one set back and laid across the joints
    const L = r * (a1 - a0), n = Math.max(1, Math.round(L / 3.7)), at = (a, q) => [cx + Math.cos(a) * q, cy + Math.sin(a) * q * fl, Math.atan2(Math.cos(a) * fl, -Math.sin(a))];
    for (let i = 0; i < n; i++) { const [x, y, t] = at(a0 + (i + .5) / n * (a1 - a0), r + .5); this.bag(x, y, t + (hash2(i, r | 0, 132) - .5) * .2, z); }
    for (let i = 0; i < n - 1; i++) { const [x, y, t] = at(a0 + (i + 1) / n * (a1 - a0), r - .5); if (hash2(i, r | 0, 133) > .12) this.bag(x, y, t + (hash2(i, r | 0, 134) - .5) * .2, z + .9, clight(PAL.sand, .06)); }
    return this;
  }
  crate(x, y, w, h, c = PAL.crate, z = 1.6) {   // planked lid, battens at the ends, a stencil
    if (relClose()) {   // nailed battens, grain, rope handles, two lines of stencilling and a band
      this.rect(x - .3, y + h * .3, w + .6, h * .4, z - .7, hx('#a89468'));
      return this.rect(x, y, w, h, z, (X, Y, a, b) => { const u = a - x, v = b - y, i = Math.round(u * 8), j = Math.round(v * 8), e = Math.min(u, w - u), pl = v % .95, n = hash2(i >> 3, j, 411); if (e < .55) return (j % 8 === 3 && Math.abs(e - .28) < .08) ? hx('#2c2a24') : e > .46 ? cdark(c, .42) : cdark(c, .16 + (i & 1) * .04); if (pl < .13) return cdark(c, .42);
        const row = v > h * .3 && v < h * .3 + .42 ? 1 : v > h * .3 + .62 && v < h * .3 + .9 ? 2 : 0; if (row && u > .95 && u < w - (row === 1 ? 1 : 1.6) && hash2(i, j >> 1, 412) > .42) return hx('#22241a'); return n > .72 ? cdark(c, .09) : n < .18 ? clight(c, .1) : hash2(i, j, 413) > .985 ? cdark(c, .3) : c; });
    }
    return this.rect(x, y, w, h, z, (X, Y) => { const u = X - Math.round(x * 4), v = Y - Math.round(y * 4), W = w * 4; return u < 2 || u >= W - 2 ? cdark(c, .22) : v % 4 === 3 ? cdark(c, .3) : W > 11 && v > 4 && v < 7 && u > 4 && u < W - 5 && u % 3 ? hx('#a8a06a') : hash2(X >> 2, Y >> 2, 135) > .7 ? clight(c, .08) : c; });
  }
  earth(cx, cy, rx, ry, seed, c0, c1, c2, z = .2) {   // trodden soil with a ragged edge, clods and small stones
    return this.shape(cx - rx - 1, cy - ry - 1, cx + rx + 1, cy + ry + 1, (x, y) => { const d = Math.sqrt(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2) + (vnoise(x * .9, y * .9, seed) - .5) * .16 + (hash2(x * 4 | 0, y * 4 | 0, seed) - .5) * .05; return d <= 1 ? z + vnoise(x * 1.7, y * 1.7, seed + 1) * .5 : NaN; },
      (X, Y, x, y) => { const n = vnoise(x * .7, y * .7, seed + 2) * .7 + grit(X, Y, seed) * .3, q = hash2(X >> 1, Y >> 1, seed + 3);
        if (relClose()) {   // stones with a lit side and a shaded one, boot prints going both ways, cracks where it has dried
          const i = Math.floor(x * 1.4), j = Math.floor(y * 1.4), k = hash2(i, j, seed + 11), u = x * 1.4 - i - .5, v = y * 1.4 - j - .5; if (k > .8) { const r = .1 + (k - .8) * 1.1, d = Math.hypot(u, v * 1.2); if (d < r) return u + v < -r * .3 ? hx('#a89a80') : u + v > r * .5 ? hx('#5a4e3e') : hx('#867a64'); if (Math.hypot(u - .07, v - .08) < r) return cdark(c1, .3); }
          else if (k < .13) { const t = k * 90, a = u * Math.cos(t) + v * Math.sin(t), b = Math.abs(v * Math.cos(t) - u * Math.sin(t)); if (Math.abs(a) < .34 && b < (a > 0 ? .14 : .1) && Math.abs(a + .08) > .05) return (Math.floor(a * 18) & 1) ? cdark(c1, .24) : cdark(c1, .1); }
          if (Math.abs(vnoise(x * 1.1, y * 1.1, seed + 12) - .62) < .012) return cdark(c1, .22);
        }
        return q > .994 ? hx('#8a7a60') : n < .36 ? c1 : n > .66 ? c2 : c0; });
  }
  /* sunlight, shadows and a dark lower edge */
  done(k = 1, shadow = 1) {
    const { W, H, pm, z } = this, g = this.k >> 2, near = g > 1, d = pm.d, o = d.slice(), hat = (X, Y) => X < 0 || Y < 0 || X >= W || Y >= H || !cA(o[Y * W + X]) ? 0 : z[Y * W + X], dark = hx('#0e0c0a');
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = Y * W + X, c = o[i]; if (!cA(c)) continue; const h = z[i];
      const s = clamp((clamp(hat(X + g, Y) - hat(X - g, Y), -1.6, 1.6) * .8 + clamp(hat(X, Y + g) - hat(X, Y - g), -1.6, 1.6)) * .34 * k, -.42, .34); let sh = 0;
      for (let q = 1; q <= 10 * g; q++) if (hat(X - q, Y - q) > h + q * .3 / g + .15) { sh = shadow; break; }
      let v = Math.round(s * 14) / 14; if (sh) v = Math.min(v, 0) - .3; if (near) v += (grit(X, Y, 401) - .5) * .07;   /* grain */
      d[i] = v > 0 ? clight(c, v) : v < 0 ? cdark(c, Math.min(.72, -v)) : c;
      if (h > .7 && (h - hat(X + 1, Y) > .7 || h - hat(X, Y + 1) > .7)) d[i] = cmix(calpha(d[i], 255), dark, .5);
    }
    return pm;
  }
}
/* the picture for a level: as painted at 4, each four averaged at 2 */
function placeHalf(pm) {
  const p = new PM(pm.w >> 1, pm.h >> 1); for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { let r = 0, g = 0, b = 0, a = 0; for (let q = 0; q < 4; q++) { const c = pm.d[(y * 2 + (q >> 1)) * pm.w + x * 2 + (q & 1)], k = cA(c); r += cR(c) * k; g += cG(c) * k; b += cB(c) * k; a += k; } if (a > 80) p.d[y * p.w + x] = rgba(r / a, g / a, b / a, a / 4); }
  return p;
}
function placePic(pm, D) {   // pm is already at 8 when D is
  const p = D < 4 ? placeHalf(pm) : pm, cv = p.canvas(); cv.fine = true; return { v: cv, n: p.w * p.h * 4 };
}
HD.pics = new Map();
/* paint(R) once, then draw it with its middle at x, y (art pixels). False when this is not the close-up picture, or it is not made yet */
function hdPic(c, key, x, y, w, h, paint) {
  const get = (D, pri) => { const e = HD.pics.get(key + '|' + D); if (pri === 0 && !(e && e.v)) pri = HD.first(c, x, y, w); return HD.get(HD.pics, key + '|' + D, function* () { const R = relAt(D, () => { const R = new Rel(w, h); paint(R); return R; }); yield; return placePic(R.done(), D); }, pri, true); };
  if (HD.warm && HD.near(x, y)) get(HD.warm, 2); if (c !== HD.c || !HD.on) return false; if (hdOut(c, x, y, Math.max(w, h) / 2 + 16)) return true; const v = get(HD.d, 0); if (!v) return false;
  c.drawImage(v, hdSnap(x - w / 2), hdSnap(y - h / 2), w, h); return true;
}
const angKey = a => Math.round(a / TAU * 64), keyAng = k => k / 64 * TAU;   // headings to a sixty-fourth of a turn: enough for things that do not move
// ------------------------------ positions ------------------------------
function brass(R, x, y, n, sd) { for (let k = 0; k < n; k++) { const a = hash2(k, sd, 141) * TAU, d = hash2(k, sd, 142) * 2.4, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d * .7; R.box(X, Y, hash2(k, sd, 143) * 3, .5, .2, .6, k % 3 ? PAL.gold : PAL.goldD); } }
function emplFine() {
  const R = new Rel(46, 40), cx = 23, cy = 21, D = PAL;
  R.earth(cx, cy, 21, 17, 41, D.dirt, D.dirt2, D.dirt3).earth(cx, cy, 15, 11.5, 42, D.dirt2, D.dirt4, D.dirt, -.6);
  for (let k = 0; k < 5; k++) R.bar(cx - 12 + k * 5.6, cy - 5 + (k % 2), cx - 10 + k * 5.6, cy + 6 - (k % 2), .35, -.5, cdark(D.dirt2, .25), true);   // tracks worn by the wheels and boots
  R.bags(cx, cy, 18, Math.PI * .95, Math.PI * 2.05).bags(cx, cy, 18, Math.PI * .15, Math.PI * .45);
  R.crate(4, 29, 4, 3).crate(37, 30, 4, 3, D.crateD).crate(40, 26, 3, 3); brass(R, 10, 33.5, 9, 1); brass(R, 32, 33, 5, 2);
  return R.done();
}
/* a man on the fire step: close to, his shoulders and webbing, both arms and a rifle laid over the parapet, camouflage cover and band */
const helmFine = (R, x, y) => { if (relClose()) {
    const j = hash2(x | 0, y | 0, 414), U = hx('#565c38'), V = hx('#3e4428'), X = x + 1, Y = y + 1, m = (x0, y0, a, b) => { const n = vnoise(a * 2.6, b * 2.6, 415); return n > .62 ? hx('#6a5a3a') : n < .3 ? hx('#2c3020') : n > .5 ? hx('#4a5630') : U; }, lean = (j - .5) * 1.2;
    R.ell(X, Y + 1.1, 1.75, .95, 1.5, m, .6).bar(X - .85, Y + .5, X - .7, Y + 1.8, .17, 2.1, V).bar(X + .85, Y + .5, X + .7, Y + 1.8, .17, 2.1, V);   // back and braces
    R.bar(X + .5 + lean * .2, Y + .5, X + .75 + lean, Y - 3.1, .17, 2.6, hx('#23241f')).bar(X + .55 + lean * .3, Y - .1, X + .66 + lean * .7, Y - 1.7, .26, 2.6, hx('#2e2f28')).bar(X + .45 + lean * .2, Y + .9, X + .52 + lean * .25, Y + .1, .3, 2.6, hx('#2a2b25')).bar(X + .95 + lean * .4, Y - .35, X + 1.2 + lean * .4, Y - .2, .2, 2.5, hx('#1c1d19'));   // the M16: barrel, handguard, butt, magazine
    R.bar(X - 1.4, Y + .9, X + .45 + lean * .6, Y - 1.05, .36, 2.3, m).ell(X + .55 + lean * .6, Y - 1.15, .3, .3, 2.9, hx('#c49a78'), .2).bar(X + 1.45, Y + .9, X + .9, Y - .05, .36, 2.3, m).ell(X + .75, Y - .1, .28, .28, 2.9, hx('#b88c6a'), .2);
    R.ell(X, Y - .05, 1.12, 1.22, 3, (p, q, a, b) => { const d = Math.hypot((a - X) / 1.12, (b - Y + .05) / 1.22); return Math.abs(d - .84) < .07 ? hx('#2e3220') : d > .92 ? cdark(U, .25) : m(p, q, a + 5, b); }, 1.1); if (j > .45) for (let k = 0; k < 3; k++) R.bar(X - .7 + k * .5, Y - .7, X - .95 + k * .7, Y - 1.35, .1, 4, hx(k & 1 ? '#5e7a34' : '#46602a')); return; }   // a sprig in the band
  R.ell(x + 1, y + 1.5, 1.5, 1, .8, cdark(PAL.helm, .1), .3); R.ell(x + 1, y + .9, 1.15, 1.1, 1.3, (X, Y) => spot(X, Y, 144) > .6 ? cdark(PAL.helm, .2) : PAL.helm, .9); };
function trenchFine(lv, br) {
  const R = new Rel(46, 40), cx = 23, cy = 21, D = PAL, zz = [[4, 23], [10, 18], [16, 24], [22, 18], [28, 24], [34, 18], [41, 22]], seg = f => { for (let i = 0; i < zz.length - 1; i++) f(...zz[i], ...zz[i + 1], i); };
  R.earth(cx, cy, 21, 16, 51, D.dirt, D.dirt2, D.dirt3);
  seg((a, b, c, d) => R.bar(a, b, c, d, 2.7, .8, (X, Y) => spot(X, Y, 52) > .7 ? D.dirt : D.dirt3, true));   // spoil thrown up either side
  seg((a, b, c, d) => R.bar(a, b, c, d, 1.7, -1.4, cdark(D.dirt4, .15), true));
  seg((a, b, c, d) => { const n = 9, l = Math.hypot(c - a, d - b), nx = -(d - b) / l, ny = (c - a) / l; for (let k = 0; k <= n; k++) { const x = lerp(a, c, k / n), y = lerp(b, d, k / n); R.bar(x - nx * .95, y - ny * .95, x + nx * .95, y + ny * .95, .24, -1.15, hash2(k, a, 53) > .3 ? D.wood : cdark(D.wood, .25), true); } });   // duckboards
  const row = (dy, z) => seg((a, b, c, d) => { const n = 2, t = Math.atan2(d - b, c - a); for (let k = 0; k < n; k++) R.bag(lerp(a, c, (k + .5) / n), lerp(b, d, (k + .5) / n) + dy, t, z); });
  row(-3.8, .9); seg((a, b, c, d) => R.bag((a + c) / 2, (b + d) / 2 - 4, Math.atan2(d - b, c - a), 1.8, clight(D.sand, .06))); if (lv >= 2) row(3.7, .9);
  for (const [x, y] of [[9, 19], [21, 20], [33, 19]].concat(lv >= 2 ? [[15, 21], [27, 21]] : []).concat(lv >= 3 ? [[39, 20]] : [])) helmFine(R, x, y);
  if (relClose()) {   // the gun close to: butt, receiver with its cover, cooling slots, the gas tube, sight and flash hider, and the belt's rounds one by one
    R.bar(23, 18.6, 24.3, 18.3, .42, 2.5, hx('#2c2c28')).bar(24.2, 18.3, 26.2, 17.8, .46, 2.7, hx('#24252a')).bar(24.5, 18.05, 25.9, 17.7, .2, 3.3, hx('#3e4046')).bar(26.2, 17.8, 27.6, 17.45, .34, 2.6, (X, Y, x) => Math.floor(x * 5) & 1 ? hx('#1a1a18') : hx('#34352f')).bar(27.4, 17.5, 29.8, 16.9, .16, 2.6, hx('#1c1d20')).bar(27.4, 17.8, 28.9, 17.4, .1, 2.5, hx('#33343a')).bar(29.7, 16.92, 30.3, 16.78, .22, 2.7, hx('#2a2b2e')).rect(29.1, 16.7, .16, .4, 3.4, hx('#50525a'));
    R.bar(28.4, 17.2, 27.9, 18.9, .12, 2.2, D.gun).bar(28.4, 17.2, 29.3, 18.6, .12, 2.2, D.gun); for (let k = 0; k < 9; k++) { const t = k / 8, x = 25.1 - t * .5, y = 18.4 + t * 2.2; R.bar(x - .34, y, x + .2, y + .05, .1, 2.6, D.gold).bar(x + .2, y + .05, x + .42, y + .07, .07, 2.6, hx('#b0683a')); } R.crate(23.2, 20.4, 1.9, 1.2, hx('#4a5230'), 1.4);
  } else R.bar(23.5, 18.4, 28.6, 17.2, .32, 2.6, D.blk).bar(23.2, 18.6, 24.6, 18.3, .5, 2.6, D.wood).bar(27.6, 17.4, 27.2, 18.8, .15, 2.2, D.gun).bar(27.6, 17.4, 28.4, 18.6, .15, 2.2, D.gun).bar(25.2, 18.4, 25.4, 20, .3, 2.2, D.gold, true);   // the M60, its bipod and a belt
  R.crate(8, 29, 4, 3).crate(13, 30, 3, 3, D.crateD);
  if (lv >= 2) { R.crate(30, 29, 4, 3); R.rect(36, 28, 2.5, 3, 1.8, (X, Y) => Y % 4 === 1 && X % 3 ? hx('#1c2016') : D.steel).bar(36.3, 28.2, 35.2, 23.4, .13, 3, D.blk); R.ell(37.6, 28.6, .3, .3, 2, hx('#c8c8a0')); }   // the radio and its whip
  if (lv >= 3) {
    for (const [x, y] of [[13.4, 7.4], [32.6, 7.4], [13.4, 14.6], [32.6, 14.6], [23, 6.8]]) R.bar(x, y, x, y + 1.6, .3, 1.4, D.wood);
    R.shape(12.6, 6.6, 33.4, 15.4, (x, y) => 2.3 + Math.cos((x - 23) * .6) * .25 - Math.abs(y - 11) * .1, (X, Y, x, y) => { const e = Math.min(x - 12.6, 33.4 - x, y - 6.6, 15.4 - y) + (vnoise(x * 1.2, y * 1.2, 9) - .3) * 1.4; if (e < 0) return 0; if (relClose()) { const v = rag(9); return v < 0 ? (Math.abs((x + y) * 1.4 % 1 - .5) < .1 || Math.abs((x - y + 40) * 1.4 % 1 - .5) < .1 ? cdark(D.net, .45) : 0) : v > .85 ? clight(D.net2, .12) : v > .5 ? D.net2 : v > .2 ? D.net : cdark(D.net, .2); } const m = (X % 4 === 0) || (Y % 4 === 0), q = spot(X, Y, 9); return q > .42 ? (hash2(X >> 2, Y >> 1, 8) > .5 ? D.net : D.net2) : m ? cdark(D.net, .35) : 0; });   // scrim net on poles
    coil(R, 3.5, 35, 42.5, 35, 1.5); R.bar(40, 14, 40, 6, .16, 2.4, D.blk).ell(40, 14, .8, .6, 1, D.steel, .4);
  }
  if (br === 'A') for (const [x, y, w, c] of [[29, 6, 7, D.crate], [29, 9, 7, D.crateD], [6, 7, 6, D.crate]]) { R.crate(x, y, w, 2, c, 3); R.bar(x + 1, y + 1, x + w - 1, y + 1, .3, 3.1, hx('#8a8a5a')); }
  if (br === 'B') { R.earth(cx, cy, 8, 7, 54, D.dirt4, cdark(D.dirt4, .2), D.dirt2, -.4).bags(cx, cy, 8.5, 0, TAU).earth(cx, cy, 5, 4, 55, D.dirt2, D.dirt4, D.dirt, -.8); }
  return R.done();
}
/* a roll of concertina wire: overlapping loops, a barb glinting here and there */
function coil(R, x0, y0, x1, y1, r, worn) {
  const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L, n = Math.round(L / 1.45), S = R.k, J = S > 4 ? 90 : 40, W = hx('#8f918a'), B = hx('#e6e6da');
  for (let k = 0; k <= n; k++) { const flat = worn && hash2(k >> 2, x0 | 0, 151) < .4, q = flat ? r * .5 : r, cx = x0 + ux * k / n * L, cy = y0 + uy * k / n * L;   // each loop leans over the next
    for (let j = 0; j < J; j++) { const a = j / J * TAU, u = Math.cos(a) * q * .75 + Math.sin(a) * q * .3, v = Math.sin(a) * q, X = (cx + ux * u - uy * v) * S | 0, Y = (cy + uy * u + ux * v) * S | 0; if (X < 0 || Y < 0 || X >= R.W || Y >= R.H) continue;
      const i = Y * R.W + X; R.pm.d[i] = a > Math.PI ? (j % (J > 40 ? 18 : 9) < J / 40 - .5 ? B : W) : cdark(W, .38); R.z[i] = .3; } }
}
function pitFine(lv5) {
  const R = new Rel(46, 40), cx = 23, cy = 21, D = PAL;
  R.earth(cx, cy, 20, 16, 61, D.dirt, D.dirt2, D.dirt3).ell(cx, cy, 11.3, 9.4, .8, D.dirt3).earth(cx, cy, 10.6, 8.7, 62, D.dirt4, cdark(D.dirt4, .2), D.dirt2, -1.2).bags(cx, cy, 12, 0, TAU);
  for (const [x, y, c] of [[5, 8, D.crate], [5, 11, D.crateD], [35, 30, D.crate]]) { R.crate(x, y, 6, 2, c); R.rect(x + 1.2, y, .4, 2, 1.8, D.blk).rect(x + 4.4, y, .4, 2, 1.8, D.blk); }   // missile boxes, strapped
  if (lv5) { R.rect(34, 6, 6, 5, 2.4, D.steel).rect(34.6, 6.7, 4.6, 2.4, 2.2, hx('#122214')); R.shape(34.6, 6.7, 39.2, 9.1, () => 2.2, (X, Y, x, y) => { const d = Math.hypot(x - 36.9, y - 7.9); return Math.abs(d - .9) < .16 ? hx('#3a8a3a') : Math.hypot(x - 36.2, y - 7.5) < .28 ? hx('#7af07a') : 0; }); for (let k = 0; k < 5; k++) R.rect(34.8 + k, 9.9, .5, .5, 2.6, k === 2 ? hx('#c8382a') : hx('#c8c8a0')); }   // the radar scope
  return R.done();
}
function slotFine() {
  const R = new Rel(34, 30), cx = 17, cy = 15, tape = hx(WINTER ? '#e8762a' : '#eceadc'), tapeD = hx(WINTER ? '#9a4a1c' : '#b8b6a8'), stake = hx('#7a5a34'), D = PAL;
  R.shape(3, 3, 31, 27, (x, y) => ((x - cx) / 13) ** 2 + ((y - cy) / 10.5) ** 2 <= 1 ? .1 : NaN, (X, Y, x, y) => { const n = vnoise(x * .8, y * .8, 71) * .6 + (relClose() ? hash2(Math.floor(x * 7 + vnoise(x, y, 75) * 4), Math.floor(y * 1.6 + hash2(Math.floor(x * 7), 3, 76)), 71) : grit(X, Y, 71)) * .4; return n > .62 ? calpha(D.dirt2, 130) : n < .2 ? calpha(D.dirt3, 120) : 0; });   // trampled ground
  R.earth(cx + 1, cy + 1, 4.5, 3.2, 72, D.dirt2, D.dirt4, D.dirt, -.3).ell(cx + 5, cy + 3, 2.4, 1.7, .3, (X, Y) => spot(X, Y, 73) > .6 ? D.dirt : D.dirt3, 1.3);
  for (const [x0, y0, x1, y1] of [[cx - 6, cy - 6, cx - 2, cy - 2], [cx - 2, cy - 6, cx - 6, cy - 2]]) R.bar(x0 + .5, y0 + .5, x1 + .5, y1 + .5, .55, .1, (X, Y) => grit(X, Y, 74) > .16 ? hx('#e8842a') : 0, true);   // sprayed on the grass
  R.bar(cx + 3, cy - 1.5, cx + 6.5, cy + 1.2, .22, 1.6, hx('#8a6a42')).box(cx + 2.4, cy - 1.9, .66, .9, .6, 1.5, D.steel);   // a spade left in the turned earth
  const N = 8, P = []; for (let i = 0; i < N; i++) { const a = i / N * TAU + .2; P.push([Math.round(cx + Math.cos(a) * 14) + .5, Math.round(cy + Math.sin(a) * 11.5)]); }
  for (let i = 0; i < N; i++) { const [x0, y0] = P[i], [x1, y1] = P[(i + 1) % N]; if (i === 5) continue; const n = 14, S = t => [lerp(x0, x1, t), lerp(y0, y1, t) + Math.sin(t * Math.PI) * .7]; for (let k = 0; k < n; k++) { const [a, b] = S(k / n), [c, d] = S((k + 1) / n); R.bar(a, b + .1, c, d + .1, .27, 1.3, k % 4 === 3 ? tapeD : tape, true); } }   // the tape sags between the stakes
  for (const [x, y] of P) R.rect(x - .4, y - 2, .9, 3, 1.7, stake).rect(x - .4, y - 2, .9, .8, 1.8, hx('#d0402a'));
  return R.done();
}
function mineFine() {   // an M15: pressure plate, its arming plug and a carrying handle
  const R = new Rel(7, 7), G = hx('#4a5230'); R.ell(3.5, 3.5, 3.1, 3.1, .3, G, .5).ell(3.5, 3.5, 2.4, 2.4, .9, (X, Y, x, y) => Math.abs(Math.hypot(x - 3.5, y - 3.5) - 1.8) < .2 ? cdark(G, .3) : clight(G, .08)).ell(3.5, 3.5, 1.2, 1.2, 1.3, hx('#6a6a50')).rect(2.8, 3.3, 1.4, .4, 1.4, hx('#2a2a20')).rect(5.2, 2, .5, .5, 1.1, hx('#c8b040'));
  return R.done();
}
const placeHd = (cv, paint) => { cv.hd = paint; };
function placesInstall() {
  placeHd(SPR.empl, emplFine); placeHd(SPR.slot, slotFine); placeHd(SPR.hotSlot, hotFine); placeHd(SPR.hotSign, hotSignFine); placeHd(SPR.mine, mineFine); SPR.pit.forEach((p, i) => placeHd(p, () => pitFine(!!i)));
  for (const k of [1, 2, 3]) placeHd(SPR.trench[k], () => trenchFine(k)); placeHd(SPR.trench.A, () => trenchFine(3, 'A')); placeHd(SPR.trench.B, () => trenchFine(3, 'B'));
}
// ------------------------------ buildings ------------------------------
const bnoise = (b, X, Y, s) => hash2(X + Math.round(b.x) * 4, Y + Math.round(b.y) * 4, s);
/* a window of w by h art pixels: frame, glazing bars, the sky in the panes; sh: shutters */
function winFine(R, x, y, w, h, fr = '#e6e0d0', sh) {
  R.rect(x - .25, y - .25, w + .5, h + .5, 9.3, hx(fr)).rect(x, y, w, h, 9.1, (X, Y) => { const u = X - Math.round(x * 4), v = Y - Math.round(y * 4), m = Math.round(w * 4) >> 1; return u === m ? hx(fr) : (u + v) % 9 < 2 ? hx('#a8c8dc') : v < 2 ? hx('#8ab0c8') : hx('#4a677e'); });
  if (relClose()) {   // a sill with its shadow, curtains drawn back, a putty line round the panes, a catch
    R.shape(x, y, x + w, y + h, () => 9.1, (X, Y, a, b) => { const u = (a - x) / w, v = (b - y) / h, q = Math.min(u, 1 - u); return q < .15 - v * .07 ? (Math.floor(a * 8) & 1 ? hx('#d8d0c0') : hx('#f0eadc')) : Math.abs(v - .42) < .06 && w > 1.6 ? hx(fr) : 0; });
    R.rect(x - .4, y + h + .2, w + .8, .3, 9.9, hx('#cfc8b8')).rect(x + w / 2 + .1, y + h * .6, .13, .25, 9.6, PAL.gold);
  }
  if (sh) for (const s of [x - 1, x + w + .25]) R.rect(s, y - .25, .75, h + .5, 9.4, (X, Y) => Y % 2 ? hx(sh) : cdark(hx(sh), .2));
}
function frontFine(R, b, w, h, SN) {
  const k = b.kind, wood = k === 'barn' || k === 'sawmill', tin = k === 'shed' || k === 'garage' || k === 'factory', wc = wood ? hx('#6a4a30') : tin ? hx('#8a8c88') : k === 'silo' ? hx('#b8b4a8') : BLD.wall(SN), tim = hx('#4a3020'), mid = Math.floor(w / 2);
  R.rect(0, h, w, 5, 9, (X, Y, x0, y0) => { const v = Y - h * 4, n = bnoise(b, X, Y, 201); let c = wood ? (X % 3 === 0 ? cdark(wc, .28) : hash2(X / 3 | 0, 0, 202) > .5 ? clight(wc, .07) : wc) : n > .93 ? cdark(wc, .1) : wc; if (tin && v % 6 === 5) c = cdark(wc, .14); if (!wood && v > 17) c = cdark(hx(SN ? '#a8a69c' : '#9a8f78'), n > .5 ? .1 : 0); if (relClose()) { const s = hash2(Math.round(x0 * 8), Math.round(y0 * 8), 404); if (wood) c = X % 3 === 1 && (v === 4 || v === 16) && s > .4 ? hx('#2a1c12') : hash2(Math.round(x0 * 8), v >> 3, 405) > .72 ? cdark(c, .1) : c; else if (!tin && v <= 17) { const k0 = vnoise(x0 * 1.3 + b.x, y0 * 1.3 + b.y, 406); if (k0 > .9 && v > 6) c = (v & 1) ? hx('#a87c62') : (X + (v >> 1) * 2) % 5 === 0 ? hx('#b8a890') : hx('#98705a'); else if (Math.abs(k0 - .5) < .012) c = cdark(c, .16); else if (s > .92) c = clight(c, .06); } } return v < 3 ? cdark(c, .32 - v * .07) : c; });
  if (b.fach || k === 'gasthaus') { for (let x = 0; x < w; x += 4) R.rect(x, h + .75, .75, 4, 9.2, tim); R.rect(0, h + 3, w, .5, 9.2, tim); for (let x = 2; x < w - 1; x += 8) R.bar(x, h + 1, x + 1.8, h + 3, .3, 9.2, tim, true); }
  if (wood) { const dw = Math.min(10, w - 4), x = Math.floor(w / 2 - dw / 2); R.rect(x, h + 1, dw, 4, 8.8, (X) => X % 4 === 0 ? hx('#241710') : hx('#3a2818')); for (const o of [0, dw / 2]) { R.bar(x + o + .3, h + 1.3, x + o + dw / 2 - .3, h + 4.7, .2, 9, hx('#5a4028'), true).bar(x + o + .3, h + 4.7, x + o + dw / 2 - .3, h + 1.3, .2, 9, hx('#5a4028'), true); } R.rect(x - .3, h + .8, dw + .6, .4, 9.3, hx('#7a5a3c')); return; }
  if (k === 'shed' || k === 'garage') { for (let x = 2; x + 5 < w; x += 7) { R.rect(x - .25, h + .75, 5.5, 4.25, 9.2, hx('#5a5e5c')); R.rect(x, h + 1, 5, 4, 8.9, (X, Y) => Y % 3 === 0 ? hx('#54585a') : hx('#72777a')).rect(x + 2.2, h + 4, .6, .25, 9, hx('#202224')); } return; }
  if (k === 'factory') { for (let x = 1; x < w; x += 3) R.rect(x, h + .9, 1.4, .9, 9.1, (X, Y) => (X + Y) % 4 ? hx('#9ab0c0') : hx('#5a7080')); for (let x = 3; x + 6 < w; x += 12) R.rect(x, h + 1.2, 6, 3.8, 8.9, (X, Y) => Y % 3 === 0 ? hx('#34383c') : hx('#4a4e52')); return; }
  if (k === 'silo' || k === 'petrol') return;
  if (k === 'shop') { for (let x = 2; x + 4 < w; x += 7) { winFine(R, x, h + 2.2, 4, 2.5, '#5a4a38'); R.rect(x + .4, h + 4, 3.2, .6, 9.2, (X) => [hx('#c83a2a'), hx('#e0b030'), hx('#5a7a3a')][(X >> 1) % 3]); } R.shape(0, h + .8, w, h + 2.3, (x, y) => 10.4 - (y - h) * .3, (X) => (X >> 3) % 2 ? hx('#e8e4d8') : hx('#c83a2a')); return; }
  if (k === 'school') { for (let x = 2; x + 2 < w; x += 4) winFine(R, x, h + 1.1, 2, 2); R.rect(mid - 2, h + 1, 4, 4, 8.8, (X) => X % 8 === 4 ? hx('#2a1a10') : tim).rect(mid - 2.5, h + .7, 5, .5, 9.6, hx('#c8c0a8')).rect(mid - 2.5, h + 4.6, 5, .4, 9.4, hx('#a8a494')); return; }
  const sh = ['#4a6a4a', '#6a4030', '#4a5a72', '#7a6a4a'][Math.floor(hash2(Math.round(b.x), Math.round(b.y), 203) * 4)];
  for (let x = 3; x < w - 3; x += 6) { if (x + 2 > mid - 1.2 && x < mid + 2.2) { if (x + 1 < mid + .5) winFine(R, x - .4, h + 1.1, 1.4, 1.9); continue; } winFine(R, x, h + 1.1, 2, 1.9, '#ece8dc', sh); if (!SN && hash2(x, Math.round(b.x), 204) > .45) R.rect(x - .2, h + 3.2, 2.4, .5, 9.8, (X, Y) => grit(X, Y, 205) > .5 ? hx('#c83a3a') : hx('#4a6a34')); }   // shutters, and window boxes in summer
  R.rect(mid - 1.25, h + .8, 3.5, 4.2, 9.3, hx('#d8d2c0')).rect(mid - 1, h + 1, 3, 4, 8.8, (X, Y) => { const u = X - (mid - 1) * 4, v = Y - (h + 1) * 4; return v < 3 ? hx('#5a7890') : u % 6 === 0 || v % 6 === 3 ? hx('#38220f') : tim; }).rect(mid + 1.3, h + 3, .3, .3, 9.4, PAL.gold).rect(mid + .3, h + 2.1, relClose() ? .7 : 0, .2, 9.3, PAL.gold).rect(mid - 1.4, h + 4.6, 3.8, .4, 9.5, hx('#a8a494'));
  if (k === 'gasthaus') R.rect(mid + 3, h + .8, 4, 2, 10, (X, Y) => { const u = X - (mid + 3) * 4, v = Y - Math.round((h + .8) * 4); return u === 0 || v === 0 || u === 15 || v === 7 ? hx('#6a4a1a') : v > 2 && v < 5 && u > 2 && u < 13 && u % 3 ? hx('#4a3020') : hx('#e0b030'); });   // the inn sign
}
function chimneyFine(R, x, y, SN) {
  if (relClose()) R.shape(x - .3, y + 3.6, x + 3.3, y + 4.6, () => 11.6, hx('#5a6066')); R.rect(x, y, 3, 4, 15, (X, Y) => { const v = Y - y * 4 | 0, u = X - x * 4 + (v >> 2 & 1) * 2; return v % 4 === 3 || u % 5 === 4 ? hx('#8a7a6a') : hash2(X >> 2, Y >> 2, 206) > .5 ? hx('#7a4e3a') : hx('#6a4232'); });
  R.rect(x - .25, y - .25, 3.5, .9, 15.6, hx(SN ? '#eef2f4' : '#8a8478')); R.rect(x + .5, y + .8, 2, 1.6, 15.2, hx('#17100c')).ell(x + 1.5, y + 1.6, .8, .7, 15.8, hx('#8a4a34')).ell(x + 1.5, y + 1.6, .45, .4, 15.7, hx('#0c0806'));
}
function roofFine(R, b, w, h, SN) {
  const base = b.kind === 'church' ? hx('#5c626c') : b.c || hx('#9a3a2a'), rot = b.rot, hip = b.roofK === 'hip', L = rot ? h : w, S = rot ? w : h, slate = b.kind === 'church', wood = b.kind === 'barn' || b.kind === 'sawmill';
  frontFine(R, b, w, h, SN);
  R.rect(0, 0, w, h, 11, (X, Y, x, y) => {
    const a = rot ? y : x, c0 = rot ? x : y, q = c0 - S / 2, end = Math.min(a, L - a); let face = q < 0 ? 'n' : 's'; if (hip && end < S / 2 - Math.abs(q)) face = '';
    if (hip && end < S / 2 && Math.abs(S / 2 - Math.abs(q) - end) < .001) face = ''; if (hip && end < Math.abs(Math.abs(q) - S / 2)) face = a < L / 2 ? 'w' : 'e';
    const side = face === 'e' || face === 'w', dn = side ? end : S / 2 - Math.abs(q), al = side ? c0 : a, lit = face === 'n' || face === 'w', D4 = Math.round(dn * 4 - .5), A4 = Math.round(al * 4 - .5), course = D4 >> 2, st = D4 & 3, tile = (A4 + (course & 1) * 2) >> 2, tj = (A4 + (course & 1) * 2) & 3;
    let c = lit ? clight(base, face === 'w' ? .02 : .1) : cdark(base, face === 'e' ? .28 : .18); const n = hash2(tile + Math.round(b.x), course + (side ? 90 : 0) + (lit ? 0 : 40), 207);
    if (n > .84) c = cdark(c, .1); else if (n < .12) c = clight(c, .07); if (!slate && n > .975) c = cmix(c, hx('#5a6a34'), .35);   // a darker tile here and there, moss on a few
    if (relClose() && !SN) {   /* each tile a shallow S with a rounded tail lying over the course below; slates split and chipped; shingles with their grain */
      const u = (((al + (course & 1) * .5) % 1) + 1) % 1, v = ((dn % 1) + 1) % 1, r = hash2(Math.round(al * 8), Math.round(dn * 8), 402);
      if (wood) { c = v < .14 ? cdark(c, .3) : u < .1 ? cdark(c, .22) : hash2(Math.round(al * 8), course, 403) > .7 ? cdark(c, .1) : r > .93 ? clight(c, .1) : c; }
      else if (slate) { const chip = n > .7 && u > .72 && v < .3; c = chip || v < .13 ? cdark(c, .34) : u < .1 ? cdark(c, .24) : v < .26 ? clight(c, .12) : r > .9 ? clight(c, .07) : c; }
      else { const tail = .12 + (2 * u - 1) ** 2 * .22; c = v < tail ? cdark(c, .36) : v < tail + .14 ? clight(c, .15) : u < .13 ? cdark(c, .24) : u < .5 ? clight(c, .09) : u > .82 ? cdark(c, .1) : c; if (r > .965) c = cdark(c, .12); }
    } else { if (st === 0) c = cdark(c, lit ? .2 : .26); else if (st === 3) c = clight(c, .06); if (tj === 0 && !wood) c = cdark(c, .12); } if (wood && A4 % 6 === 0) c = cdark(c, .16);
    if (SN) { const dr = vnoise(x * .45 + b.x, y * .45 + b.y, 208); if (!(dr > .86 && dn < S * .4)) { c = lit ? hx('#f2f4f4') : hx('#d0d8de'); if (dr < .3) c = cdark(c, .04); if (dn < .4) c = cdark(c, .1); } }
    if (hip && !side && end < S / 2 + .3 && Math.abs(end - dn) < .4) c = cdark(base, SN ? .1 : .3);
    if (Math.abs(q) < .5 && (!hip || end >= S / 2 - .5)) c = (A4 >> 1) % 3 === 0 ? cdark(base, .5) : cdark(base, q < 0 ? .22 : .38);   // ridge tiles
    if (!hip && end < .5) c = cdark(c, .25);
    if (dn < .25) c = SN ? hx('#a8b0b8') : hx('#4a443c');   // the gutter
    return c;
  });
}
function flatFine(R, b, w, h, SN) {
  const k = b.kind, tin = k === 'shed' || k === 'garage', base = k === 'petrol' ? hx('#e8e4d8') : k === 'factory' ? hx('#5a5e62') : tin ? hx('#8a8e90') : hx('#7a7a74');
  frontFine(R, b, w, h, SN);
  R.rect(0, 0, w, h, 12, cdark(base, .2)).rect(.75, .75, w - 1.5, h - 1.5, 11, (X, Y, x, y) => {
    const u = b.rot ? y : x, n = bnoise(b, X, Y, 211), v = vnoise(x * .5 + b.x, y * .5, 212); let c = n > .85 ? cdark(base, .1) : n < .06 ? clight(base, .1) : v > .7 ? cdark(base, .06) : base;
    if (tin) { const q = X % 4; c = q === 0 ? cdark(base, .22) : q === 2 ? clight(base, .1) : base; if (v > .78) c = cmix(c, hx('#7a4a2a'), .45); if (Y % 26 === 0) c = cdark(c, .2); }
    if (k === 'factory') { const m = ((u % 8) + 8) % 8; if (m < 1.1) c = (b.rot ? X : Y) % 7 === 0 ? hx('#3a4248') : (X + Y) % 11 < 2 ? hx('#b8d0dc') : hx('#7a9aac'); else if (m < 3) c = cdark(base, .3); else if (Math.floor(u * 4) % 5 === 0) c = cdark(base, .1); }
    if (relClose()) {   // felt laid in strips with tarred laps, grit, a puddle's edge; bolts and ribs on tin
      const s = hash2(Math.round(x * 8), Math.round(y * 8), 407);
      if (tin) { if (X % 4 === 2 && Y % 26 === 2 && s > .3) c = hx('#565a5c'); else if (s > .95) c = cdark(c, .12); }
      else if (k !== 'factory' || ((u % 8) + 8) % 8 > 3) { const lap = (((b.rot ? x : y) % 4.5) + 4.5) % 4.5; if (k !== 'petrol' && lap < .13) c = cdark(c, .3); else if (k !== 'petrol' && lap < .26) c = clight(c, .08); else if (Math.abs(vnoise(x * .22 + b.x, y * .22, 408) - .8) < .006) c = cdark(c, .09); else if (s > .95) c = clight(c, .14); else if (s < .05) c = cdark(c, .14); }
    }
    if (SN && k !== 'petrol' && !(k === 'factory' && ((u % 8) + 8) % 8 < 1.1)) c = v > .82 ? cdark(base, .1) : n > .95 ? hx('#d4dce0') : hx('#e8ecee');
    return c;
  });
  if (k === 'school') for (let x = 1; x + 3 < w; x += 5) R.rect(x, h / 2 - 1, 3, 1.8, 12.4, hx('#c8ccc8')).rect(x + .3, h / 2 - .7, 2.4, 1.2, 12.6, (X, Y) => (X + Y) % 8 < 2 ? hx('#b8d4e4') : hx('#6a8a9c'));
  if (k === 'petrol') { for (const y of [.5, h - 2]) R.rect(.5, y, w - 1, 1.5, 12.2, (X) => X % 24 === 0 ? hx('#a01c14') : hx('#c8281e')); for (let x = 5; x < w - 3; x += 9) R.ell(x, h / 2, 1.2, 1.2, 11.6, hx('#f4f4e8'), .4); for (let x = 4; x < w - 3; x += 7) R.rect(x - .5, h + 4.5, 3, .5, 9, hx('#9a9a94')).rect(x, h + 1, 2, 3.6, 9.6, hx('#c8281e')).rect(x + .3, h + 1.2, 1.4, 1, 9.8, hx('#e8e4d8')).bar(x + 2.1, h + 2, x + 2.4, h + 4, .15, 9.7, hx('#141414')); }
  if (k === 'factory') { const sx = Math.round(w * .85), sy = 3; R.ell(sx, sy, 2.6, 2.6, 22, (X, Y, x, y) => Math.floor(Math.atan2(y - sy, x - sx) * 5) % 2 ? hx('#7a4a36') : hx('#8a5640')).ell(sx, sy, 1.6, 1.6, 21, hx('#1a1410')); }
  if (k === 'shop') { R.rect(w * .7, h * .3, 3, 3, 13.5, hx('#a0a49c')).ell(w * .7 + 1.5, h * .3 + 1.5, 1.1, 1.1, 13.7, (X, Y) => (X + Y) % 3 ? hx('#4a4e4a') : hx('#7a7e78')); }   // the cold-store fan
}
function roundFine(R, b, w, h, SN, cap) {
  const silo = b.kind === 'silo', r = w / 2 - .25, wc = silo ? hx('#b8b4a8') : BLD.wall(SN), cx = w / 2, cy = h / 2, rc = r * cap, cc = SN ? hx('#e8eced') : silo ? hx('#989c9e') : hx('#7a4e36');
  R.shape(0, 0, w, h + 5, (x, y) => { const d = ((x - cx) / r) ** 2 + ((y - cy - 2) / (r * .9)) ** 2; return d <= 1 ? 6 + 3 * (1 - d) : NaN; }, (X, Y, x, y) => { const v = Y - Math.round((cy + 2) * 4); let c = bnoise(b, X, Y, 221) > .9 ? cdark(wc, .1) : wc; if (silo && ((X / 6 | 0) % 2) === 0 && X % 6 === 0) c = cdark(c, .2); if (!silo && Math.abs(v) % 7 === 0 && (X + (v / 7 | 0) * 5) % 11 < 6) c = cdark(c, .08); if (relClose() && !silo) { const row = Math.floor(y * 1.6), e = (y * 1.6) % 1, j = (x * .9 + (row & 1) * .5) % 1, t = hash2(row, Math.floor(x * .9 + (row & 1) * .5), 409); c = e < .13 || j < .08 ? cdark(wc, .2) : t > .75 ? cdark(wc, .09) : t < .2 ? clight(wc, .08) : wc; } return x > cx + r * .4 ? cdark(c, .16) : c; });
  if (!silo) for (const x of [cx - r * .62, cx + r * .42]) winFine(R, x, cy + r * .62, 1.4, 1.7);
  R.shape(cx - rc, cy - rc, cx + rc, cy + rc, (x, y) => { const d = Math.hypot(x - cx, (y - cy) / .94) / rc; return d <= 1 ? 11 + (1 - d) * rc * .55 : NaN; }, (X, Y, x, y) => { const a = Math.atan2(y - cy, x - cx), d = Math.hypot(x - cx, y - cy), m = Math.floor((a + 7) / TAU * (silo ? 16 : 26)) & 1; return d < .7 ? cdark(cc, .3) : silo ? (Math.abs(((a / TAU * 12) % 1 + 1) % 1 - .5) < .05 ? cdark(cc, .2) : cc) : SN ? (grit(X, Y, 222) > .93 ? cdark(cc, .1) : cc) : (Math.floor(d * 1.6) % 2 === 0 && (d * 1.6 % 1) < .2) ? cdark(cc, .25) : m ? cc : cdark(cc, .1); });
  if (b.kind === 'mill') R.rect(Math.floor(w / 2) - 1.2, h - 1, 3.4, 4.4, 10, hx('#8a8478')).rect(Math.floor(w / 2) - 1, h - .8, 3, 4.2, 9.6, (X) => X % 4 === 0 ? hx('#2e1c10') : hx('#4a3020'));
}
/* everything at one spot in the building's own numbers, as in BLD.draw0 */
function bldFine(b, st) {
  const SN = !!TERRAIN.bldSnow, w = Math.max(6, Math.round(b.W)), h = Math.max(6, Math.round(b.D)), k = b.kind, R = new Rel(w, h + 5);
  if (st === 'rubble') return rubbleFine(R, b, w, h, SN);
  if (k === 'mill' || k === 'silo') roundFine(R, b, w, h, SN, k === 'mill' ? .62 : .9);
  else if (k === 'shed' || k === 'garage' || k === 'shop' || k === 'school' || k === 'petrol' || k === 'factory') flatFine(R, b, w, h, SN);
  else {
    roofFine(R, b, w, h, SN);
    if (k === 'church') {
      const tw = 13, ty = Math.floor(h / 2 - tw / 2), wc = BLD.wall(SN), m = tw / 2; R.rect(0, ty, tw, tw + 4, 13, (X, Y) => { const v = Y >> 2, u = (X + (v & 1) * 3) % 7; return Y % 4 === 0 || u === 0 ? cdark(wc, .12) : bnoise(b, X >> 2, v, 223) > .8 ? cdark(wc, .06) : wc; });
      R.shape(0, ty, tw, ty + tw, (x, y) => 14 + (m - Math.max(Math.abs(x - m), Math.abs(y - ty - m))) * .7, (X, Y, x, y) => { const dx = x - m, dy = y - ty - m, d = Math.max(Math.abs(dx), Math.abs(dy)), row = Math.floor((m - d) * 2.6), e = Math.abs(Math.abs(dx) - Math.abs(dy)) < .2, lit = dx + dy < 0; if (SN && vnoise(X * .13, Y * .13, 224) < .68) return lit ? hx('#e8ecee') : hx('#b8c0c8'); const c = lit ? hx('#6a707a') : hx('#4e545c'); return e ? cdark(c, .22) : ((m - d) * 2.6) % 1 < .3 ? cdark(c, .2) : (X + row * 2) % 5 === 0 ? cdark(c, .1) : c; });   // the slate spire
      R.rect(m - .25, ty + m - 1.6, .6, 3.2, 21, PAL.gold).rect(m - 1.1, ty + m - .9, 2.3, .6, 21, PAL.gold).rect(4.5, ty + tw + .6, 4, 2.4, 12.6, (X, Y) => Y % 2 ? hx('#3a2c1e') : hx('#5a4630')).ell(6.5, ty + tw + 3.2, .8, .7, 13.4, hx('#e8e0c0'));   // the cross, the belfry louvres and the clock
    } else if (k === 'sawmill') { for (let i = 0; i < 3; i++) for (let x = 2; x + 4 < w - 1; x += 9) { const l = Math.min(8.6, w - 2 - x); R.bar(x + .6, h - 3.5 + i, x + l - .6, h - 3.5 + i, .62, 12 + i * .2, (X, Y) => hash2(X >> 2, Y, 225) > .75 ? hx('#6a4220') : hx('#8a5a30')).ell(x + l - .4, h - 3.5 + i, .4, .55, 12.9, hx('#d8b078')); } }
    else if (b.ch0 || b.ch) { if (st === 'ok' || b.ch) chimneyFine(R, clamp(Math.round((b.cx - b.x) / 2 + w / 2), 1, w - 4), clamp(Math.round((b.cy + 8 - b.y) / 2 + h / 2), 1, h - 5), SN); }
  }
  if (st === 'dmg') for (const [ox, oy] of b.holes.length ? b.holes : [[w * .2, -h * .1]]) {
    const cx = w / 2 + ox, cy = h / 2 + oy, r = 2.5 + hash2(cx | 0, cy | 0, 5) * 2.5, W = R.W, K = R.k, along = !b.rot;
    for (let Q = Math.max(0, (cy - 8) * K | 0); Q < Math.min(h * K, (cy + 8) * K); Q++) for (let P = Math.max(0, (cx - 9) * K | 0); P < Math.min(W, (cx + 9) * K); P++) {
      const X = P * 4 / K | 0, Y = Q * 4 / K | 0, x = (P + .5) / K - cx, y = (Q + .5) / K - cy, i = Q * W + P, d = Math.hypot(x, y * 1.2) + (vnoise(X * .22, Y * .22, 231) - .5) * 2.2; if (!cA(R.pm.d[i])) continue;
      if (d < r) { const s = along ? X : Y, t = along ? Y : X, raft = s % 9 < 2, bat = t % 5 === 0 && hash2(s / 9 | 0, t / 5 | 0, 232) > .45 && d > r * .45; const gone = raft && hash2(s / 9 | 0, 0, 233) < .3 && d < r * .7; R.pm.d[i] = raft && !gone ? hx('#6a4a2a') : bat ? hx('#54391f') : spot(X, Y, 234) > .82 ? hx('#3a2e22') : hx('#17120d'); R.z[i] = raft && !gone ? 10.4 : bat ? 10.6 : 4; }   // rafters and battens over the dark of the loft
      else if (d < r + 3.2) { const q = (r + 3.2 - d) / 3.2; if (d < r + .8 && hash2(X >> 2, Y >> 2, 235) > .55) { R.pm.d[i] = hx('#3a2c20'); R.z[i] = 10; } else if (spot(X, Y, 9) < q * .95) R.pm.d[i] = cdark(R.pm.d[i], .2 + q * .35); }
    }
    for (let k2 = 0; k2 < 9; k2++) { const a = hash2(k2, cx | 0, 236) * TAU, d = r + 1 + hash2(k2, cy | 0, 237) * 3, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * .8; if (x > 1 && y > 1 && x < w - 1 && y < h - 1) R.box(x, y, a * 2, .5, .35, 11.6, cdark(b.c || hx('#8a3a2a'), hash2(k2, 3, 238) * .3)); }   // tiles lifted and slid
  }
  return R.done(.6);
}
/* brick, plaster, roof timbers and tiles heaped inside what is left of the walls */
function rubbleFine(R, b, w, h, SN) {
  const base = b.c || hx('#8a3a2a'), wc = BLD.wall(SN), H = h + 3, seed = Math.round(b.x * 7 + b.y), cols = [cdark(base, .1), cdark(base, .35), cdark(wc, .15), cdark(wc, .4), hx('#5a3a22'), hx('#3e3833')], brick = hx('#8a5240'), rnd = isRound(b), at = (x, y) => Math.hypot((x - w / 2) / (w / 2), (y - H / 2) / (H / 2));
  R.shape(.6, .6, w - .6, H - .6, (x, y) => { const e = Math.hypot((x - w / 2) / (w / 2), (y - H / 2) / (H / 2)) + (vnoise(x * .6, y * .6, seed) - .5) * .5; return e < 1.12 && !(rnd && at(x, y) > .97) ? .3 + Math.max(0, 1 - e) * 1.6 : NaN; }, (X, Y, x, y) => { const n = vnoise(x * .9, y * .9, seed + 5), q = grit(X, Y, seed); return n < .33 ? hx('#2e2822') : q > .93 ? cdark(wc, .35) : q < .1 ? cdark(base, .35) : n > .62 ? hx('#6a5c4c') : hx('#54483c'); });   // dust and broken plaster
  const wall = (x, y, l, d) => { if (hash2((x / 4) | 0, (y / 4) | 0, seed) < .35) return; const top = 2.2 + hash2(x | 0, y | 0, seed + 1) * 2; R.rect(x, y, l, d, top, (X, Y) => { const u = d < l ? X : Y, v = d < l ? Y : X; if (hash2(u >> 1, 3, seed + 6) < .14) return 0; return v % 4 === 0 || (u + (v >> 2 & 1) * 3) % 6 === 0 ? hx('#a89a84') : hash2(u / 6 | 0, v >> 2, seed + 7) > .5 ? brick : cdark(brick, .15); }); };
  if (rnd) R.shape(0, 0, w, H, (x, y) => { const d = at(x, y), k = Math.floor((Math.atan2(y - H / 2, x - w / 2) + Math.PI) * w / 8); return d > 1 || d < 1 - 2.4 / w || hash2(k, 5, seed) < .35 ? NaN : 2.2 + hash2(k, 6, seed) * 2; }, (X, Y, x, y) => { const u = Math.floor((Math.atan2(y - H / 2, x - w / 2) + Math.PI) * w * 2); return u % 6 === 0 ? hx('#a89a84') : hash2(u / 6 | 0, 2, seed + 7) > .5 ? cdark(wc, .1) : cdark(wc, .28); });
  else for (let x = 0; x < w; x += 4) { wall(x, 0, Math.min(4, w - x), 1.1); wall(x, H - 1.1, Math.min(4, w - x), 1.1); } if (!rnd) for (let y = 0; y < H; y += 4) { wall(0, y, 1.1, Math.min(4, H - y)); wall(w - 1.1, y, 1.1, Math.min(4, H - y)); }
  for (let y = 1.8; y < H - 1; y += 1.9) for (let x = 1.8; x < w - 1; x += 1.9) {
    const X = x * 4 | 0, Y = y * 4 | 0, e = Math.hypot((x - w / 2) / (w / 2), (y - H / 2) / (H / 2)), n = grit(X, Y, seed + 2); if (n > .8 - e * .5 || (rnd && e > .82)) continue;
    const c = cols[Math.floor(grit(X, Y, seed + 3) * cols.length)], s = .5 + grit(X, Y, seed + 4) ** 2 * 1.5; R.box(x + (n - .5) * 1.4, y + (grit(X, Y, seed + 8) - .5) * 1.4, grit(X, Y, seed + 9) * 3, s, s * .55, 1 + Math.max(0, 1 - e) * 1.6 + n * .7, SN && n < .11 ? hx('#e8ecee') : c);
  }
  for (let k = 0; k < Math.max(3, w / 6); k++) { const x0 = 2 + hash2(k, 1, seed) * (w - 4), y0 = 2 + hash2(k, 2, seed) * (H - 4), a = hash2(k, 3, seed) * 3, l = 5 + hash2(k, 4, seed) * 4; if (rnd && (at(x0, y0) > .85 || at(x0 + Math.cos(a) * l, y0 + Math.sin(a) * l * .7) > .85)) continue; R.bar(x0, y0, clamp(x0 + Math.cos(a) * l, 1, w - 1), clamp(y0 + Math.sin(a) * l * .7, 1, H - 1), .5, 3.4, (X, Y) => spot(X, Y, 239) > .55 ? hx('#2a1e16') : hx('#6a4a2a')); }   // charred beams
  if (b.kind === 'church') { const ty = Math.floor(h / 2 - 6.5); R.shape(0, ty, 13, ty + 13, (x, y) => { const e = Math.min(x, 13 - x, y - ty, ty + 13 - y); return e < 1.5 ? 4 + hash2(x | 0, y | 0, 31) * 3 : e < 13 && hash2(x * 2 | 0, y * 2 | 0, 32) > .5 ? 1 : NaN; }, (X, Y, x, y) => { const e = Math.min(x, 13 - x, y - ty, ty + 13 - y); return e < 1.5 ? (Y % 4 === 0 || (X + (Y >> 2 & 1) * 3) % 7 === 0 ? cdark(wc, .3) : cdark(wc, .1)) : hx('#3a3632'); }); }   // the stump of the tower
  return R.done(.8);
}
{ const draw0 = BLD.draw0; BLD.draw0 = function (b, st) { const cv = draw0.call(this, b, st); placeHd(cv, () => bldFine(b, st)); return cv; }; }
// ------------------------------ obstacles, wire and mines ------------------------------
/* one concrete dragon's tooth: a four-sided pyramid with a flat top */
function toothAt(R, x, y, a, s = 1.35) {
  const c = Math.cos(a), n = Math.sin(a), C = hx('#b8b4a8'); R.shape(x - s * 1.5, y - s * 1.5, x + s * 1.5, y + s * 1.5, (X, Y) => { const u = Math.abs((X - x) * c + (Y - y) * n), v = Math.abs((Y - y) * c - (X - x) * n), d = Math.max(u, v); return d <= s ? 1 + Math.min(2.2, (s - d) * 2.6) : NaN; }, (X, Y) => grit(X, Y, 251) > .88 ? cdark(C, .16) : spot(X, Y, 252) > .85 ? clight(C, .12) : C);
}
function teethFine(c, x, y, ang) {
  const k = angKey(ang); return hdPic(c, 'teeth' + k, x, y, 30, 30, R => {
    const a = keyAng(k), ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux, D = PAL, e = (X, Y) => { const n = spot(X, Y, 253); return n > .7 ? D.dirt3 : n < .3 ? D.dirt2 : D.dirt; };
    for (const s of [-1, 1]) for (let q = -10; q <= 10; q += 1.3) { const w = (hash2(q * 10 | 0, s + 2, 254) - .5) * .9; R.ell(15 + ux * (s * 5.2 + w) + nx * q, 15 + uy * (s * 5.2 + w) + ny * q, 1.25, 1.1, .3, e, .7); }   // spoil from the ditches
    for (let q = -8, i = 0; q <= 8; q += 3, i++) for (const r of [-1.7, 1.7]) toothAt(R, 15 + nx * (q + (r > 0 ? .8 : -.4)) + ux * r, 15 + ny * (q + (r > 0 ? .8 : -.4)) + uy * r, a + (hash2(i, r > 0 ? 1 : 0, 255) - .5) * .25);
  });
}
function holeFine(c, x, y, ang, big) {
  const k = big ? 0 : angKey(ang), q = big ? 4.2 : 1, W = big ? 74 : 20, H = big ? 56 : 20; return hdPic(c, 'hole' + (big ? 'B' : k), x, y, W, H, R => {
    const a = keyAng(k), ca = Math.cos(a), sa = Math.sin(a), cx = W / 2, cy = H / 2, D = PAL, rd = (X, Y) => { const u = (X - cx) * ca + (Y - cy) * sa, v = (Y - cy) * ca - (X - cx) * sa; return Math.hypot(u / (7 * q), v / (5 * q)) + (vnoise(X * .8, Y * .8, 256) - .5) * (big ? .12 : .3); }, rim = big ? 1.14 : 1.25;
    R.shape(0, 0, W, H, (X, Y) => { const d = rd(X, Y); return d > rim ? NaN : d > 1 ? .4 + (rim - d) * 5 : -(1 - d) * (big ? 9 : 4); }, (X, Y, u, v) => { const d = rd(u, v), n = grit(X, Y, 257); return d > .96 ? (n > .6 ? D.dirt3 : D.dirt) : big && d < .34 ? (n > .9 ? hx('#5a5a48') : hx('#3e3e30')) : d < .5 ? (n > .7 ? D.dirt4 : hx('#2a2016')) : n > .75 ? D.dirt2 : hx('#4a3a26'); });
    if (big) for (let i = 0; i < 26; i++) { const t = hash2(i, 1, 258) * TAU, d = .55 + hash2(i, 2, 258) * .55; R.ell(cx + Math.cos(t) * d * 7 * q, cy + Math.sin(t) * d * 5 * q, .6 + hash2(i, 3, 258), .5 + hash2(i, 4, 258) * .8, .4, D.dirt2, .8); }   // clods
  });
}
function logFine(c, x, y, ang) {   // a tree felled across the road by the Foresters
  const k = angKey(ang); return hdPic(c, 'log' + k, x, y, 34, 34, R => {
    const a = keyAng(k), nx = -Math.sin(a), ny = Math.cos(a), ux = ny, uy = -nx, at = (n, u) => [17 + nx * n + ux * u, 17 + ny * n + uy * u], B = hx('#4a3420');
    for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, n0 = 1 + i * 1.2; R.bar(...at(n0, 0), ...at(n0 + 3, s * 3.4), .3, .9, B); }
    for (let i = 0; i < 24; i++) R.bar(...at(-11 + i, 0), ...at(-10 + i, 0), 1.25 - i * .035, 1, (X, Y) => hash2(X >> 1, Y, 261) > .7 ? hx('#33230f') : hash2(X, Y >> 1, 262) > .8 ? hx('#6a4c2e') : B); R.ell(...at(-11.4, 0), 1, 1, 2.2, hx('#c8a46a'));
    for (let i = 0; i < 26; i++) { const n = 5 + hash2(i, 1, 263) * 9, u = (hash2(i, 2, 263) - .5) * 8; R.ell(...at(n, u), 1.3, 1.1, 1.8, (X, Y) => { const q = grit(X, Y, 264); return q > .75 ? hx('#4e7034') : q < .3 ? 0 : hx('#2e4a22'); }, 1); }
  });
}
function crossFine(c, x, y) { return hdPic(c, 'ditchX', x, y, 20, 20, R => { for (const s of [-1, 1]) { for (let k = -6; k <= 6; k += 1) R.ell(10.5 + k + .9, 10 + k * s + .4, 1, .8, .3, hx('#6a5236'), .8); R.bar(4.5, 10 - 6 * s, 16.5, 10 + 6 * s, .7, -1.2, (X, Y) => grit(X, Y, 265) > .7 ? hx('#4a3a26') : hx('#33271a'), true); } }); }
function wireFine(c, x, y, ang, worn) {
  const k = angKey(ang); return hdPic(c, 'wire' + k + (worn ? 'w' : ''), x, y, 34, 34, R => {
    const a = keyAng(k), ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux;
    for (const r of [-2.5, 2.5]) { coil(R, 17 + ux * r - nx * 12.4, 17 + uy * r - ny * 12.4, 17 + ux * r + nx * 12.4, 17 + uy * r + ny * 12.4, 1.75, worn); for (const q of [-12, -6, 0, 6, 12]) { const X = 17 + nx * q + ux * r, Y = 17 + ny * q + uy * r; if (worn && hash2(q + 20, r > 0 ? 1 : 0, 266) < .35) R.bar(X, Y, X + 1.8, Y + .6, .26, .8, hx('#4a3a26')); else R.rect(X - .3, Y - 2.2, .65, 2.7, 2, (Q) => Q & 1 ? hx('#5a4a34') : hx('#3a2c1c')); } }
  });
}
const mineAt = (R, x, y) => { R.ell(x, y, 1.15, 1, .1, hx('#5a4a30')); R.ell(x, y - .1, .7, .65, .4, hx('#3a3e2a'), .4).rect(x - .3, y - .4, .3, .25, 1.2, hx('#9a9e82')); };
function apmFine(c, f, x, y) {
  const k = angKey(f.ang), key = 'apm' + k + '_' + f.n + '_' + f.seed; return hdPic(c, key, x, y, 40, 40, R => {
    const a = keyAng(k), ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux, A = 11, B = 9, C = [[-A, -B], [A, -B], [A, B], [-A, B]].map(([u, v]) => [20 + ux * u + nx * v, 20 + uy * u + ny * v]);
    for (let i = 0; i < f.n; i++) { const t = ((f.seed % 97) / 97) * 6 + i * 2.399, r = 2 + ((f.seed * 7 + i * 13) % 7); mineAt(R, 21 + Math.cos(t) * r * 1.2, 21 + Math.sin(t) * r); }
    for (let i = 0; i < 4; i++) { const p = C[i], q = C[(i + 1) % 4], n = 22; for (let s = 0; s < n; s++) R.bar(lerp(p[0], q[0], s / n), lerp(p[1], q[1], s / n) + Math.sin(s / n * Math.PI) * .6, lerp(p[0], q[0], (s + 1) / n), lerp(p[1], q[1], (s + 1) / n) + Math.sin((s + 1) / n * Math.PI) * .6, .24, 1.4, (s >> 1) % 2 ? hx('#c8281e') : hx('#f0e6c8'), true); }
    for (const [px, py] of C) R.rect(px - .3, py - 1.2, .6, 2, 1.8, hx('#5a4630'));
    const sx = 20 + nx * (B + 4), sy = 20 + ny * (B + 4); R.rect(sx + .1, sy, .7, 3, 1.6, hx('#4a3a26')).shape(sx - 2.4, sy - 3.2, sx + 3.4, sy + .4, (X, Y) => { const t = (Y - sy + 3.2) / 3.4; return t >= 0 && t <= 1 && Math.abs(X - sx - .5) <= 2.8 * (1 - t) ? 2 : NaN; }, (X, Y, px, py) => { const t = (py - sy + 3.2) / 3.4, d = Math.abs(px - sx - .5); return d > 2.8 * (1 - t) - .55 || t < .12 ? hx('#f0e6c8') : d < .45 && t < .5 ? hx('#f0e6c8') : hx('#c8281e'); });   // the red triangle
  });
}
function claymoreFine(c, x, y) {
  return hdPic(c, 'clay', x, y, 10, 9, R => { for (const s of [-1.6, 1.8]) R.bar(5 + s, 5.2, 5 + s - .4, 6.7, .17, .5, hx('#1c1b14')).bar(5 + s, 5.2, 5 + s + .4, 6.7, .17, .5, hx('#1c1b14')); R.shape(1.6, 2, 8.8, 7, (X, Y) => { const b = ((X - 5.2) / 3.2) ** 2 * .8; return Math.abs(X - 5.2) <= 3 && Y > 2.6 + b && Y < 5.4 + b ? 2 : NaN; }, (X, Y, px, py) => { const v = py - 2.6 - ((px - 5.2) / 3.2) ** 2 * .8; return v < .4 ? hx('#9aa060') : v > 1 && v < 1.35 && X % 2 ? hx('#3a4022') : v > 1.6 && v < 1.95 && X % 3 ? hx('#3a4022') : hx('#5e6838'); }).rect(3.4, 2.2, .5, .7, 2.6, hx('#c8b040')).rect(6.4, 2.2, .5, .7, 2.6, hx('#1c1b14')); });
}
function sadmFine(c, x, y) { return hdPic(c, 'sadm', x, y + .5, 10, 9, R => { R.ell(5, 5, 3.4, 3.2, .2, hx('#3a3a28')); R.rect(2.4, 2.4, 5.2, 4.8, 2.4, hx('#5a6236')).rect(2.4, 3.6, 5.2, .45, 2.8, hx('#3a4022')).rect(2.4, 5.6, 5.2, .45, 2.8, hx('#3a4022')).rect(3.7, 3.4, 2.6, 2.6, 3, hx('#e8c838')).shape(3.7, 3.4, 6.3, 6, (X, Y) => { const a = Math.atan2(Y - 4.7, X - 5), d = Math.hypot(X - 5, Y - 4.7); return d < .28 || (d > .45 && d < 1.15 && Math.cos(a * 3 + Math.PI / 2) > .1) ? 3.1 : NaN; }, hx('#1c1a12')).rect(6.7, 2.7, .5, .5, 3, hx('#1c1a12')); }); }   // the trefoil on its case
// ------------------------------ drop zone, hides, breaches, the pontoon bridge ------------------------------
function dzFine(c, x, y) {
  return hdPic(c, 'dz', x, y, 38, 28, R => {
    const cx = 19, cy = 14; R.shape(0, 0, 38, 28, (X, Y) => ((X - cx) / 17) ** 2 + ((Y - cy) / 12) ** 2 + (vnoise(X, Y, 271) - .5) * .2 <= 1 ? .1 + hash2(X * 4 | 0, Y * 4 | 0, 272) * .12 : NaN, (X, Y) => { const n = hash2(X, Y >> 1, 273); return calpha(n > .8 ? hx('#8a9a58') : n < .2 ? hx('#46582e') : hx('#5a6e3c'), 165); });   // grass mown short
    const P = (X, Y) => (X % 13 === 0 || Y % 11 === 0) ? hx('#c85a1c') : hash2(X >> 2, Y >> 2, 274) > .75 ? hx('#ffa060') : hx('#e8702a'); R.rect(cx - 6, cy - 5, 13, 2, .8, P).rect(cx, cy - 3, 2, 8, .8, P); for (const [a, b] of [[-6, -5], [6.4, -5], [-6, -3.6], [6.4, -3.6], [0, 4.4], [1.4, 4.4]]) R.rect(cx + a, cy + b, .5, .5, 1.2, hx('#2a2620'));   // marker panels pegged at the corners
    R.rect(cx + 11, cy - 9, .75, 8.5, 2, (X) => X & 1 ? hx('#4a3a26') : hx('#7a6244'));
    R.shape(cx - 15.5, cy + .5, cx - 4.5, cy + 8, (X, Y) => { const t = (Y - cy - .5) / 6.7, d = Math.abs(X - cx + 10); return t >= 0 && t <= 1 && d <= 5.2 * t + .3 ? 3 - d * .45 : NaN; }, (X, Y, px) => { const d = Math.abs(px - cx + 10); return d < .3 ? hx('#5a6444') : (X + Y) % 7 === 0 ? hx('#343c28') : hx('#465036'); }).shape(cx - 11.4, cy + 3.6, cx - 8.6, cy + 7.4, (X, Y) => { const t = (Y - cy - 3.6) / 3.6; return t >= 0 && t <= 1 && Math.abs(X - cx + 10) < 1.2 * t ? 1 : NaN; }, hx('#1e2218'));   // the operators' shelter
    R.bar(cx - 4.5, cy + 7.3, cx - 2.6, cy + 8.2, .12, .5, hx('#c8c0a0'), true).bar(cx - 15.4, cy + 7.3, cx - 17.2, cy + 8.2, .12, .5, hx('#c8c0a0'), true);
  });
}
function hideFine(c, o, x, y, W, dry) {
  return hdPic(c, 'hide' + (o.num || 0) + (o.kind || '') + (o.kind === 'sas' ? o.sam ?? 4 : '') + (W ? 'w' : dry ? 'd' : ''), x, y - 2, 26, 24, R => {
    const cx = 13, cy = 14, sd = (o.num || 0) * 13 + (o.kind === 'fac' ? 7 : 0), net = (W ? ['#d8dcd8', '#b8bcb4', '#c8ccc4'] : dry ? ['#6a5a32', '#4e5a2c', '#7a6a3a'] : ['#3e4a28', '#55622f', '#2e3820']).map(hx), hi = hx(W ? '#f4f8f4' : dry ? '#a08a4a' : '#7a8a40');
    R.earth(cx, cy + 1, 10.6, 5.4, 281 + sd, hx(W ? '#a4a89e' : '#4a3c28'), hx(W ? '#8a8e84' : '#33291a'), hx(W ? '#c0c4bc' : '#5e4c32'), .2);
    R.shape(cx - 10, cy - 5, cx + 10, cy + 5, (X, Y) => { const d = ((X - cx) / 9.6) ** 2 + ((Y - cy + .4) / 4.6) ** 2 + (vnoise(X * 1.3, Y * 1.3, sd + 5) - .5) * .25; return d <= 1 ? 1 + (1 - d) * 1.6 + vnoise(X * .7, Y * .7, sd) * .7 : NaN; }, (X, Y) => { if (relClose()) { const v = rag(282 + sd); return v < 0 ? cdark(net[2], .35) : v > .9 ? hi : cmix(net[v > .6 ? 1 : v > .3 ? 0 : 2], net[vnoise(RX * .64, RY * .88, 283 + sd) < .5 ? 2 : 1], .45); } const q = spot(X, Y, 282 + sd), p = vnoise(X * .16, Y * .22, 283 + sd); return q > .95 ? hi : q < .08 ? hx(W ? '#8a8e84' : '#1c2214') : net[p < .4 ? 2 : p < .6 ? 0 : 1]; });   // scrim over a low frame
    R.rect(cx + 5, cy - .1, 4, 1, .9, hx(W ? '#4a4e48' : '#0c0f07')).rect(cx + 6.4, cy + .1, .4, .5, 1.1, hx('#8ab0c8'));   // the slit, a lens behind it
    for (const [dx, dy, a] of [[-8, -2, .4], [7, 2, 2.3], [-3, 3, 1.2], [2, -3.6, 5]]) for (let k = 0; k < 6; k++) { const t = a + (k - 2.5) * .3; R.bar(cx + dx, cy + dy, cx + dx + Math.cos(t) * 2.4, cy + dy + Math.sin(t) * 2, .24, 2, hx(W ? (k % 2 ? '#d8dcd4' : '#9aa094') : k % 2 ? '#4e6a2c' : '#3a5222')); }   // cut branches
    R.bar(cx - 5, cy - 2, cx - 6, cy - 9.5, .13, 4, hx(W ? '#6a6a60' : '#22221a'));
    if (o.kind === 'sas') {   /* the SAS man's open case and the Stingers he has not fired yet, laid ready on a groundsheet; he holds one himself */
      R.rect(cx - 9.5, cy + 4.6, 11, 4, .5, hx(W ? '#8a8e80' : '#4a4630')).rect(cx - 9, cy + 4.9, 1.2, 3.4, 1.4, hx('#5e6440')).rect(cx + .2, cy + 4.9, 1, 3.4, 1.4, hx('#5e6440'));
      for (let i = 0; i < Math.min(3, (o.sam ?? 4) - 1); i++) { const y = cy + 5.5 + i * 1.15; R.bar(cx - 7.6, y, cx, y, .42, 1.7, hx('#7c8650')).bar(cx - 7.9, y, cx - 7.2, y, .5, 1.8, hx('#22241c')).bar(cx - .6, y, cx + .2, y, .5, 1.8, hx('#22241c')).bar(cx - 3, y - .3, cx - 2.4, y - .3, .3, 2.4, hx('#c8a83a')); }
    }
  });
}
function breachFine(c, x, y) {
  return hdPic(c, 'breach', x, y, 16, 32, R => {
    R.earth(8, 16, 4.2, 13, 291, hx('#4a3e2c'), hx('#2e2618'), hx('#5e4e36'), -.6); for (let k = 0; k < 10; k++) R.ell(8 + (hash2(k, 1, 292) - .5) * 9, 16 + (hash2(k, 2, 292) - .5) * 24, .6, .5, .3, hx('#6a5a40'), .5);
    for (const [px, py, qx, qy] of [[4, 4, 2, 1], [10, 3, 13, 1.4], [3, 27, 1.4, 30], [11, 28, 14, 30]]) R.bar(px, py, qx, qy, .4, 1.6, hx('#8a8e92')).bar(px, py, px, py + 1.4, .45, 1.2, hx('#6a6e72'));   // bent posts
    for (const [ex, ey, s] of [[4.6, 4.6, 1], [11, 4, -1], [4, 26.6, 1], [11.4, 27, -1]]) for (let k = 0; k < 5; k++) { const a = (k - 2) * .4 + (ey > 16 ? Math.PI : 0) + Math.PI / 2; R.bar(ex + k * .5 * s, ey, ex + k * .5 * s + Math.cos(a) * 1.9, ey + Math.sin(a) * 1.9, .13, 1, k % 2 ? hx('#a8acb0') : hx('#6e7276')); }   // torn mesh curling back
  });
}
/* the bridge a section at a time: a boat-shaped pontoon under two steel treadways, or a corduroy track on dry land */
function bridgeFine(c, S, tot, f) {
  let ok = true; const at = s => bridgeAt(S, clamp(s / tot, 0, 1));
  for (let s = 0; s < tot * f; s += 6) { const [x2, y2] = at(s), [x3, y3] = at(s + 6), a = angKey(Math.atan2(y3 - y2, x3 - x2)), wet = riverD(x2, y2) < 9, d = Math.round(s / 6);
    ok = hdPic(c, (wet ? 'pontoon' : 'corduroy') + a + '_' + d % 3, x2 / 2, y2 / 2, 14, 14, R => {
      const t = keyAng(a), G = hx('#5a6038'), W = (X, Y) => spot(X, Y, 301 + d % 3) > .7 ? hx('#7a6a4a') : hx('#8a7a56');
      if (wet) { R.box(7, 7, t + Math.PI / 2, 4.6, 1.15, .6, hx('#4a5030')).box(7, 7, t + Math.PI / 2, 5.4, .55, .6, hx('#4a5030')).box(7, 7, t + Math.PI / 2, 4, .5, .9, hx('#2c301e')); for (const o of [-1.7, 1.7]) R.box(7 - Math.sin(t) * o, 7 + Math.cos(t) * o, t, 1.75, .85, 2, (X, Y) => (X + Y) % 4 === 0 ? cdark(G, .25) : G); R.box(7, 7, t, 1.6, .3, 1.4, hx('#8a7a56')); }
      else for (let k = 0; k < 3; k++) R.box(7 + Math.cos(t) * (k - 1) * 1.1, 7 + Math.sin(t) * (k - 1) * 1.1, t + Math.PI / 2 + (hash2(k, d % 3, 302) - .5) * .16, 2.8, .45, .7 + hash2(k, d % 3, 303) * .3, W);
    }) && ok; }
  return ok;
}
// ------------------------------ Point Alpha and the border towers ------------------------------
/* seen from the front, standing on x, y: the picture's own ground line is 68 down, its middle 40 across */
function opaFine(c, x, y, W, dead) {
  return hdPic(c, 'opa' + (W ? 'w' : '') + (dead ? 'd' : ''), x, y - 26, 80, 84, R => {
    const X0 = 40, Y0 = 68, H = 44, st = hx('#6a7262'), dk = hx('#3e4438'), lt = hx('#8e9682');
    R.earth(X0, Y0 + 2, 17.5, 11.5, 311, hx(W ? '#c0c6c0' : '#7a7050'), hx(W ? '#a8aea8' : '#66603e'), hx(W ? '#dce0dc' : '#8a8260'), .1);
    R.bags(X0, Y0 + 2, 16, 0, TAU, .7, .64);
    R.rect(X0 + 6, Y0 + 2, 8, 5, 3, (X, Y) => X % 3 === 0 ? hx('#48503a') : hx('#5a6248')).rect(X0 + 5.6, Y0 + 1.4, 8.8, 1.4, 3.6, hx(W ? '#dce2e0' : '#3e4632')).rect(X0 + 8, Y0 + 4.4, 2, 2.6, 2.6, hx('#22261c')).rect(X0 + 11, Y0 + 3.6, 1.6, 1.2, 2.7, hx('#6a8aa0'));
    R.crate(X0 - 13, Y0 + 3, 4, 2.6).crate(X0 - 12.4, Y0 + 6, 3, 2.4, PAL.crateD);
    if (dead) {
      R.shape(X0 - 3.5, Y0 - 11, X0 + 4, Y0 + 2, (a, b) => b > Y0 - 10 + Math.abs(vnoise(a * 1.4, 3, 312) - .5) * 9 ? 5 : NaN, (X, Y) => spot(X, Y, 313) > .75 ? hx('#5a3a26') : X % 5 === 0 ? hx('#4a443c') : hx('#2a2622'));
      for (let k = 0; k < 16; k++) { const a = hash2(k, 1, 314) * TAU, d = 4 + hash2(k, 2, 314) * 9; R.box(X0 + Math.cos(a) * d, Y0 + Math.sin(a) * d * .6, a * 3, 1 + hash2(k, 3, 314) * 1.8, .35, 1.4, k % 3 ? hx('#3a342c') : hx('#6a4a34')); }   // twisted steel
      return;
    }
    R.shape(X0, Y0, X0 + 32, Y0 + 16, (a, b) => { const t = (b - Y0 - 1) / (H * .28); return t >= 0 && t <= 1 && a - X0 > -4 + t * H * .55 && a - X0 < 4 + t * H * .55 ? .1 : NaN; }, rgba(0, 0, 0, 80));
    for (const [a, w, q, z] of [[-3, 1, lt, 6], [3.2, .9, dk, 6], [0, .45, cdark(st, .2), 4.6]]) R.rect(X0 + a, Y0 - H, w, H + 1, z, q);   // legs
    for (let k = 0; k < H - 5; k += 5.5) { R.bar(X0 - 2, Y0 - k, X0 + 3.2, Y0 - k - 5.5, .3, 5, st).bar(X0 + 3.2, Y0 - k, X0 - 2, Y0 - k - 5.5, .3, 5.2, st).rect(X0 - 2.6, Y0 - k - .3, 6.2, .55, 5.5, st); }   // lattice
    R.rect(X0 + 4.9, Y0 - H, .3, H, 5, hx('#a8a088')).rect(X0 + 6.7, Y0 - H, .3, H, 5, hx('#a8a088')); for (let k = 1; k < H; k += 1.25) R.rect(X0 + 4.9, Y0 - k, 2.1, .3, 5.2, hx('#c8c0a8'));   // the ladder
    const cy = Y0 - H - 9; R.rect(X0 - 9, cy - 1, 19, 12, 7, dk).rect(X0 - 8.3, cy, 17.6, 10, 7.4, (X, Y) => X % 9 === 0 ? cdark(st, .2) : grit(X, Y, 315) > .93 ? cdark(st, .12) : st).rect(X0 - 9.6, cy + 10.2, 20.2, 1.2, 8, hx('#565e4e'));
    R.rect(X0 - 7.4, cy + 1.6, 15.8, 4.6, 7.8, hx('#8e9682')).rect(X0 - 7, cy + 2, 15, 3.8, 6.6, (X, Y, a) => { const m = ((a - X0 + 7) % 3.75); return m < .3 ? hx('#8e9682') : m > .7 && m < 1.4 - (Y % 16) * .02 ? hx('#7a9cb4') : (X + Y) % 11 === 0 ? hx('#4a6476') : hx('#1e2a32'); });
    R.rect(X0 - 10, cy - 3, 21, 3, 9, (X, Y) => Y % 4 === 0 ? hx('#3e4438') : hx('#4a5040')).rect(X0 - 10, cy - 3, 21, .7, 9.4, hx(W ? '#e8ecea' : '#8e9682')).rect(X0 - 1, cy - 4.4, 3, 1.4, 9.6, st); for (let k = 0; k < 6; k++) R.rect(X0 - 9 + k * 3.6, cy + 7.4, .5, .5, 7.8, hx('#3e4438'));
    R.bar(X0 - 6, cy - 3, X0 - 6, cy - 13, .14, 9, hx('#c8c8b8')).bar(X0 + 7, cy - 3, X0 + 7, cy - 9, .14, 9, hx('#c8c8b8'));
  });
}
function guardFine(c, x, y, night) {
  return hdPic(c, 'bt11' + (night ? 'n' : ''), x, y - 20, 76, 72, R => {
    const X0 = 38, Y0 = 56, H = 34, C = hx('#b4b0a4');
    R.shape(X0 - 3, Y0, X0 + 36, Y0 + 14, (a, b) => { const t = (b - Y0 - 1) / (H * .28); return (t >= 0 && t <= 1 && a - X0 > -3 + t * H * .55 && a - X0 < 4 + t * H * .55) || (Math.abs(b - Y0 - H * .28) < 3 && Math.abs(a - X0 - H * .55 - 2 - (b - Y0 - H * .28) * .6) < 9.5) ? .1 : NaN; }, rgba(0, 0, 0, 78));
    R.rect(X0 - 4, Y0 - 1, 9, 2.4, 2, hx('#7a766c')).rect(X0 - 4, Y0 - 1, 9, .6, 2.4, hx('#9a968c'));
    R.shape(X0 - 3, Y0 - H, X0 + 4, Y0 - .5, (a) => 6 + Math.min(a - X0 + 3, X0 + 4 - a, .8), (X, Y, a, b) => { const v = (Y0 - b) % 5, u = a - X0; let q = u > 2 ? cdark(C, .22) : u < -2 ? clight(C, .2) : C; if (v < .3) q = cdark(q, .28); else if (v < .6) q = clight(q, .1); if (grit(X, Y, 321) > .9) q = cdark(q, .08); const rs = vnoise(X * .5, Y * .06, 322); if (b < Y0 - H + 12 && rs > .62) q = cmix(q, hx('#7a5a3e'), .4); if (b > Y0 - 5 && vnoise(X * .3, Y * .3, 323) > .4) q = cmix(q, hx('#5a5040'), .4); return q; });   // cast rings, rust and mud
    R.rect(X0 - 2, Y0 - 5, 3, 4.4, 5.4, (X, Y) => X % 5 === 0 ? hx('#3a3630') : hx('#4e4a42')).rect(X0 + .2, Y0 - 3, .4, .5, 6.4, hx('#c8b070')).rect(X0, Y0 - 20, 1.6, 2.2, 4.6, hx('#1a1e22')).rect(X0, Y0 - 12, 1.6, 2.2, 4.6, hx('#1a1e22'));
    const cy = Y0 - H - 10; R.rect(X0 - 6, cy + 9.6, 13, 1.4, 6.6, hx('#8a867c')).rect(X0 - 5, cy + 10.8, 11, 1.2, 6.2, hx('#9a968c'));
    R.rect(X0 - 9, cy, 19, 10, 8, (X, Y, a) => { const q = a < X0 - 8 ? hx('#b8b4a8') : a > X0 + 9 ? hx('#6a665c') : hx('#8e8a80'); return grit(X, Y, 324) > .9 ? cdark(q, .1) : q; }).rect(X0 - 9, cy + 7, 19, .5, 8.5, hx('#a8a498'));
    R.rect(X0 - 8.2, cy + 1.8, 17.4, 5.2, 8.4, hx('#5e5a52')).rect(X0 - 8, cy + 2, 17, 4.8, 7, (X, Y, a, b) => { const m = (a - X0 + 8) % 4; return m < .4 ? hx('#5e5a52') : night ? (b < cy + 3 ? hx('#a08c50') : hx('#d8c070')) : m > .7 && m < 2.2 - (b - cy) * .3 ? hx('#8ab0c8') : b < cy + 3 ? hx('#5a7890') : hx('#1a242e'); });
    R.rect(X0 - 10, cy - 2, 21, 2.2, 10, hx('#5a584e')).rect(X0 - 10, cy - 2, 21, .6, 10.4, hx('#7a766c')); for (let k = -10; k <= 10.4; k += 2.55) R.rect(X0 + k, cy - 5, .35, 3, 10.6, hx('#3a3a34')); R.rect(X0 - 10, cy - 5, 21, .4, 10.8, hx('#5a5a50')).rect(X0 - 10, cy - 3.6, 21, .3, 10.7, hx('#4a4a42'));
    R.ell(X0 - 8, cy + 8.4, 1, 1, 8.8, hx('#c8c040')).ell(X0 - 8, cy + 8.4, .55, .55, 8.9, hx('#b8281e')); R.bar(X0 + 7, cy - 2, X0 + 7, cy - 11, .15, 10, hx('#5a5850'));
  });
}
function guardDownFine(c, x, y, dir) {   // lying across the strip, broken from its stump
  return hdPic(c, 'bt11d' + dir, x + dir * 21, y - 3, 62, 26, R => {
    const X0 = 31 - dir * 21, Y0 = 16, H = 34, C = hx('#a8a498'); R.rect(X0 - 4, Y0 - 1, 9, 2.4, 1, hx('#6a665c'));
    R.shape(0, Y0 - 8, 62, Y0, (a, b) => { const u = (a - X0) * dir, v = b - Y0 + 4; if (u < 3.4 || u > H - 4 + 1 || Math.abs(v) > 3) return NaN; if (u > 15 && u < 16.4 + Math.sin(b * 3) * .8) return NaN; return 3 + Math.sqrt(9.6 - v * v) * .5; }, (X, Y, a, b) => { const u = (a - X0) * dir; let q = u % 5 < .35 ? cdark(C, .3) : C; if (grit(X, Y, 331) > .88) q = cdark(q, .12); if (vnoise(X * .13, Y * .16, 332) > .7) q = cdark(q, .3); return b > Y0 - 2 ? cdark(q, .15) : q; });
    R.shape(0, 0, 62, 26, (a, b) => { const u = (a - X0) * dir - H + 3, v = b - Y0 + 4; return u > 0 && u < 9 && Math.abs(v) < 8.4 - (hash2(b * 2 | 0, 1, 333) > .7 ? 1 : 0) ? 4.4 : NaN; }, (X, Y, a) => { const u = (a - X0) * dir - H + 3; return u > 6 && u < 8.6 ? (Y % 16 < 2 ? hx('#6e6a60') : (X + Y) % 9 === 0 ? hx('#9ab8cc') : hx('#20252a')) : u > 8.6 ? hx('#3e3c36') : spot(X, Y, 334) > .85 ? hx('#5a564c') : hx('#8a867c'); });
    R.shape(X0 - 3, Y0 - 9, X0 + 4, Y0 - .5, (a, b) => b > Y0 - 6 - vnoise(a * 1.3, 1, 335) * 3 ? 5 : NaN, (X, Y, a) => a < X0 - 2 ? hx('#c2beb2') : grit(X, Y, 336) > .85 ? hx('#7e7a70') : hx('#9a968c')); for (const [a, b] of [[-1, -3], [2, 1], [3, -2]]) R.bar(X0 + a, Y0 - 6, X0 + a + b * .8, Y0 - 11, .14, 5.4, hx('#6a4430'));   // the stump, its rebar
    for (let k = 0; k < 26; k++) { const a = X0 + dir * hash2(k, 1, 337) * 38 - dir * 4, b = Y0 + (hash2(k, 2, 337) - .4) * 12, s = .4 + hash2(k, 3, 337) * 1.1; R.box(a, b, k, s, s * .6, 1 + s * .5, k % 3 ? hx('#8a867c') : hx('#b0aca0')); }
  });
}
// ------------------------------ odds and ends ------------------------------
function frogFine(c, x, y) {   // the 9M21 on its way down, nose first
  return hdPic(c, 'frog', x, y - 2, 8, 14, R => { const a = Math.atan2(4, -1.4), P = (d, s) => [4 + Math.cos(a) * d - Math.sin(a) * s, 7 + Math.sin(a) * d + Math.cos(a) * s], G = hx('#c8ccc0'); R.bar(...P(-4, 0), ...P(3, 0), .75, 3, G).bar(...P(2.6, 0), ...P(4.8, 0), .45, 3, hx('#6a6e5a')).bar(...P(-4, 0), ...P(-3.2, 0), .8, 3.1, hx('#3a3c34')); for (const s of [-1, 1]) R.bar(...P(-3.8, s * .6), ...P(-4.4, s * 2), .4, 2.6, hx('#8a8e80')); R.ell(...P(-5, 0), .9, .9, 2, hx('#ffd070')).ell(...P(-5, 0), .45, .45, 2, hx('#fff6d0')); });
}
function shellsFine(c, x, y, n) {   // rounds standing in rows, their charge canisters among them
  return hdPic(c, 'shells' + n, x, y, 14, 10, R => { R.rect(2, 2.4, 10.4, 6, .2, (X, Y) => Y % 5 === 0 ? hx('#3a2e1e') : hx('#5a4a30')); for (let i = 0; i < n; i++) { const px = 3.6 + (i % 4) * 2.4, py = 3.4 + Math.floor(i / 4) * 1.9, can = i % 3 === 2; R.ell(px, py, .95, .9, 1.4, can ? hx('#5a6a3a') : hx('#7a7a46'), .5).ell(px, py, .4, .4, 2.2, can ? hx('#8a9a5a') : hx('#d8b860')); } });
}
function toothFine(c, x, y) { return hdPic(c, 'tooth', x, y, 5, 5, R => toothAt(R, 2.5, 2.5, .2)); }
function mineletFine(c, x, y) { return hdPic(c, 'minelet', x, y, 5, 4, R => mineAt(R, 2.5, 2)); }
/* bricks thrown over a road, on the close-up ground only */
function spillFine(c, z, r, cols) {
  const e = 1 / HD.d; for (let k = 0; k < r * 9; k++) { const a = hash2(k, 1, z.x | 0) * TAU, d = Math.sqrt(hash2(k, 2, z.y | 0)) * r / 2, x = hdSnap(z.x / 2 + Math.cos(a) * d), y = hdSnap(z.y / 2 + Math.sin(a) * d * .8), w = e * (2 + Math.floor(hash2(k, 3, 341) * 4)), h = e * (1 + Math.floor(hash2(k, 4, 341) * 2)); if (hash2(k, 5, 341) < d / r) continue;
    c.fillStyle = 'rgba(10,8,6,.5)'; c.fillRect(x + e, y + e, w, h); c.fillStyle = cols[k % cols.length]; c.fillRect(x, y, w, h); c.fillStyle = 'rgba(255,240,215,.28)'; c.fillRect(x, y, w, e); }
}
/* a flag in fine columns, rippling along its length */
function flagFine(c, px, py, kind, t) {
  const e = 1 / HD.d, W = 6, H = 4; for (let x = 0; x < W; x += e) {
    const ph = Math.sin(t * 7 - x * .9), off = hdSnap(ph * .8 * (x / W)), X = px + 1 + x, bar = (y, h, col) => { c.fillStyle = col; c.fillRect(X, py + off + y, e, h); };
    if (kind === 'us') { for (let q = 0; q < 8; q++) bar(q * .5, .5, q % 2 ? '#e8e8e0' : '#c02a22'); if (x < 2.5) { bar(0, 2, '#2a4a8a'); const q = Math.round(x / e); if (q % 2) for (let y = q % 4 === 1 ? .25 : .5; y < 1.9; y += .5) bar(y, e, '#e8e8e0'); } }
    else if (kind === 'de') { bar(0, 1.35, '#14120e'); bar(1.35, 1.3, '#c02a22'); bar(2.65, 1.35, '#e8b820'); }
    else if (kind === 'gb') { bar(0, H, '#24407e'); const k = Math.abs(x - W / 2) * H / W; bar(clamp(H / 2 - k - .35, 0, H - .7), .7, '#e8e8e0'); bar(clamp(H / 2 + k - .35, 0, H - .7), .7, '#e8e8e0'); bar(1.4, 1.2, '#e8e8e0'); bar(1.65, .7, '#c02a22'); if (Math.abs(x - W / 2) < .7) { bar(0, H, '#e8e8e0'); if (Math.abs(x - W / 2) < .4) bar(0, H, '#c02a22'); } }
    else { bar(0, H, '#c8281e'); if (Math.abs(x - 1.2) < .4) bar(.8, .8 - Math.abs(x - 1.2), '#e8c040'); }
    if (ph < -.2) bar(0, H, `rgba(0,0,0,${(-ph * .3).toFixed(2)})`); else if (ph > .5) bar(0, H, 'rgba(255,255,255,.12)');
  }
}
// ------------------------------ the coast: laid over the close-up ground as the road signs are (HD.over) ------------------------------
/* o: where the ordinary picture has it (top left) and its size; the painter runs the first time a tile needs it */
function overFine(o, D) {
  const m = o.lv || (o.lv = {}); if (m[D]) return m[D]; const p = relAt(D, () => { const R = new Rel(o.pm.w, o.pm.h); o.hd(R); return R.done(); }); if (D > 4) m[8] = p; else { m[4] = p; m[2] = placeHalf(p); } return m[D];
}
const coastPut = (x, y, w, h, hd) => { HD.over.push({ x, y, pm: { w, h }, hd }); };
function groyneFine(R) {   // two rows of piles with planks between, weed below the tide line
  for (let d = 0; d < 17; d += 1) { R.rect(1.6, d, .8, 1, 1.2, d < 9 ? hx('#3e4030') : hx('#5a4c3a')); if (d % 2 === 0) for (const s of [.8, 2.4]) R.ell(s + .4, d + .6, .6, .55, 1.8, d < 9 ? hx('#44483a') : hx('#6a5a44'), .5); if (d < 10 && hash2(d, 1, 351) > .4) R.rect(3.2, d + .3, 1.2 + hash2(d, 2, 351), .35, .1, calpha(hx('#e8eef0'), 200)); }
}
function bunkerFine(R, SN) {
  const C = hx(SN ? '#a8aaa6' : '#8e908a'); R.shape(0, 0, 10, 8, (x, y) => Math.max(Math.abs(x - 4.6) / 5, Math.abs(y - 3.2) / 3.9) + (vnoise(x, y, 352) - .5) * .2 < .98 ? .3 : NaN, hx(SN ? '#d8dede' : '#8a7e58'));
  R.shape(0, 0, 8, 5, (x, y) => 2 + Math.min(1, x, 8 - x, y, 5 - y), (X, Y, x, y) => { const q = vnoise(x * .9, y * .9, 353); if (SN && y < 2.6 && q > .3) return hx('#eef2f4'); return grit(X, Y, 354) > .9 ? cdark(C, .16) : q > .7 ? cmix(C, hx('#6a7a4a'), .3) : X % 11 === 0 ? cdark(C, .1) : C; }).rect(2, 3.7, 4, .9, 1.2, hx('#1c1e1c')).rect(6.4, 1, .9, .9, 3.4, hx('#5a5c58'));   // shutter-marked concrete, the firing slit, a vent
}
function harbourFine(R, SN) {   // pier foot at x 14, y 34 of a picture 30 by 42
  const px = 14, py = 34, pl = (X, Y, v) => { const n = hash2(X >> 5, v, 355); return SN && vnoise(X * .2, Y * .2, 356) > .55 ? hx('#e8ecee') : n > .7 ? hx('#8a7a60') : n < .25 ? hx('#665842') : hx('#7a6a52'); };
  for (let d = -30; d <= 3; d += 4) for (const s of [-2.6, 3.4]) R.ell(px + s, py + d + .5, .75, .75, 2.4, hx('#4a3e30'), .5);
  R.rect(px - 2, py - 30, 5, 34, 2, (X, Y) => Y % 4 === 0 ? hx('#4a3e30') : pl(X, Y, Y >> 2)).rect(px - 7, py - 32, 15, 3, 2, (X, Y) => X % 4 === 0 ? hx('#4a3e30') : pl(Y, X, X >> 2));
  for (const s of [-6.4, 6.6]) R.ell(px + s, py - 30.6, .6, .5, 2.6, hx('#2a2a28'), .6);   // bollards
  for (const [ox, oy, col] of [[-9, -12, '#e8e4d8'], [5, -18, '#c8382a'], [-9, -24, '#3a6ab0'], [5, -8, '#e8e4d8'], [5, -27, '#2a6a4a']]) { const bx = px + ox, by = py + oy, C = hx(col), bw = y => { const t = (y - by) / 7; return 2 * Math.min(1, Math.sqrt(Math.max(0, t) * 2.2)) * (t > .85 ? 1 - (t - .85) * 1.6 : 1); };
    R.shape(bx, by, bx + 5.4, by + 8.6, (x, y) => Math.abs(x - bx - 3) <= bw(y - .9) ? .1 : NaN, rgba(10, 20, 30, 90));
    R.shape(bx, by, bx + 4, by + 7, (x, y) => { const w = bw(y), d = Math.abs(x - bx - 2); return d <= w ? (d > w - .4 || y > by + 6.6 ? 2 : 1.2) : NaN; }, (X, Y, x, y) => { const d = bw(y) - Math.abs(x - bx - 2); return d < .4 || y > by + 6.6 ? C : Y % 3 === 0 ? hx('#7a6248') : hx('#97805e'); });
    R.rect(bx + 1, by + 3, 2, 2, 3.2, hx('#e8e8e0')).rect(bx + 1.1, by + 2.7, 1.8, .5, 3, hx('#4a5a68')).bar(bx + 2, by + 5.4, bx + 2, by + 6.4, .16, 3.6, hx('#5a4a38')).ell(bx + 2, by + 5.9, .5, .4, 2, (X, Y) => (X + Y) & 1 ? hx('#c8702a') : hx('#3a6a5a'));   // wheelhouse, mast, a heap of net
    R.bar(ox < 0 ? bx + 4 : bx, by + 5, ox < 0 ? px - 2.4 : px + 3.4, by + 4.4, .11, 2.2, hx('#c8c0a0')); }
}
function lightFine(R, SN) {   // tower middle at 8, 8 of a picture 34 by 22
  const cx = 8, cy = 8, V = hx('#d8d4c8'); R.shape(8, 6, 34, 22, (x, y) => { const i = x - cx; return i > 0 && i < 25 && Math.abs(y - cy - i * .45) <= 2.4 ? .1 : NaN; }, rgba(8, 14, 20, 70));
  R.rect(15, 6, 9, 6, 3, (X, Y, x, y) => y > 8.6 ? (grit(X, Y, 361) > .92 ? cdark(V, .1) : V) : SN && vnoise(x * .8, y * .8, 362) > .35 ? hx('#eef2f4') : Y % 4 === 0 ? hx('#6e2c1e') : (X + (Y >> 2) * 2) % 4 === 0 ? hx('#7e3424') : y < 7 ? hx('#a84a34') : hx('#943e2c')).rect(18.9, 9.4, 1.3, 2.6, 2.6, hx('#3a4a5a')).rect(21, 6.2, 1.2, 1.2, 5, hx('#8a5a44')); winFine(R, 16.4, 9.6, 1.2, 1.2); winFine(R, 21.6, 9.6, 1.2, 1.2);   // the keeper's cottage
  R.ell(cx, cy, 7, 7, .8, (X, Y) => hash2(X >> 2, Y >> 2, 363) > .6 ? hx('#a8a498') : hx('#b8b4a8'), 1);
  R.shape(cx - 5.5, cy - 5.5, cx + 5.5, cy + 5.5, (x, y) => { const d = Math.hypot(x - cx, y - cy); return d <= 5.5 ? 3 + (5.5 - d) * 1.5 : NaN; }, (X, Y, x, y) => { const d = Math.hypot(x - cx, y - cy); return d > 4.5 ? hx('#f0ece4') : d > 3.5 ? hx('#c8382a') : d > 2.6 ? hx('#f0ece4') : hx('#c8382a'); });
  R.ell(cx, cy, 2.2, 2.2, 10, (X, Y, x, y) => Math.floor(Math.atan2(y - cy, x - cx) * 4) & 1 ? hx('#2a2a2a') : hx('#1a1a1a')).ell(cx, cy, 1.3, 1.3, 11, (X, Y, x, y) => Math.abs(Math.sin(Math.atan2(y - cy, x - cx) * 4)) < .3 ? hx('#3a3a38') : hx('#ffe8a0')).ell(cx, cy, .6, .6, 12, hx('#fffbe8'), .5);   // gallery and lantern
}
