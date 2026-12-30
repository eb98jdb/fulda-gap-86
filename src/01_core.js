// ---------------------------------------------------------------------------
// CORE: maths, colour, pixmaps, rotsprite rotation atlases
// ---------------------------------------------------------------------------
const LW = 1280, LH = 720;
// world size is per mission: later missions are fought over a map 25% bigger (MS scales the authored layouts)
let MS = 1.3, WW = 1664, WH = 936, PW = WW / 2, PH = WH / 2;
const CAM = { x: 192, y: 108 };
let WINTER = false;
// ZOOM: screen pixels per world pixel. 1 = native; below 1 shows more of the battlefield, above 1 closes in
let ZOOM = 1;
const zMin = () => Math.max(LW / WW, LH / WH), zMax = () => 8;
/* drawing detail when zoomed in: the working parts are in 08b_detail.js. D is how many pixels stand where the ordinary picture has one */
const HD = { on: true, D: 1, c: null, d: 1 };
const vw = () => LW / ZOOM, vh = () => LH / ZOOM;
// "1 kill", "2 kills": a count with its noun in the right number
const plu = (n, w, p = w + 's') => `${n} ${n === 1 ? w : p}`;
function camClamp() { CAM.x = clamp(CAM.x, 0, Math.max(0, WW - vw())); CAM.y = clamp(CAM.y, 0, Math.max(0, WH - vh())); }
/* the camera moves in whole pixels of the level of detail in use: 2 world units, then 1, then half */
const camX = () => Math.round(clamp(CAM.x, 0, Math.max(0, WW - vw())) * HD.D / 2) * 2 / HD.D, camY = () => Math.round(clamp(CAM.y, 0, Math.max(0, WH - vh())) * HD.D / 2) * 2 / HD.D;
function camCentre(x, y) { CAM.x = x - vw() / 2; CAM.y = y - vh() / 2; camClamp(); }
// world <-> screen (logical 1280x720) conversions
const sX = x => (x - camX()) * ZOOM, sY = y => (y - camY()) * ZOOM, wX = x => x / ZOOM + camX(), wY = y => y / ZOOM + camY();
function setZoom(z, ax = LW / 2, ay = LH / 2) { const wx = wX(ax), wy = wY(ay); ZOOM = clamp(z, zMin(), zMax()); CAM.x = wx - ax / ZOOM; CAM.y = wy - ay / ZOOM; camClamp(); }
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
function angDiff(a, b) { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }
/* the part of a frame left over when a gun fires counts towards its next round: without it a fast gun lost a fraction of a frame
   per round, so its damage depended on the frame rate. A gun that was already waiting for a target gets nothing extra. */
const carry = (cd, step) => cd < 0 && cd > -step ? cd : 0;
function turnTo(a, b, max) { const d = angDiff(a, b); return Math.abs(d) <= max ? b : a + Math.sign(d) * max; }
function mulberry(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash2(x, y, s = 0) { let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function vnoise(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
function fbm(x, y, s = 0, o = 3) { let t = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < o; i++) { t += a * vnoise(x * f, y * f, s + i * 17); n += a; a *= 0.5; f *= 2; } return t / n; }

// colours are packed little-endian ABGR uint32 (matches ImageData on x86/ARM)
function rgba(r, g, b, a = 255) { return ((a & 255) << 24 | (clamp(b | 0, 0, 255)) << 16 | (clamp(g | 0, 0, 255)) << 8 | clamp(r | 0, 0, 255)) >>> 0; }
function hexc(h, a = 255) { h = h.replace('#', ''); return rgba(parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16), a); }
const cR = c => c & 255, cG = c => (c >>> 8) & 255, cB = c => (c >>> 16) & 255, cA = c => c >>> 24;
function cmix(c1, c2, t) { return rgba(lerp(cR(c1), cR(c2), t), lerp(cG(c1), cG(c2), t), lerp(cB(c1), cB(c2), t), lerp(cA(c1), cA(c2), t)); }
const DARK_TONE = rgba(18, 16, 30), LIGHT_TONE = rgba(255, 246, 205);
function cdark(c, t) { const a = cA(c); const m = cmix(c, DARK_TONE, t); return (m & 0x00ffffff | (a << 24)) >>> 0; }
function clight(c, t) { const a = cA(c); const m = cmix(c, LIGHT_TONE, t); return (m & 0x00ffffff | (a << 24)) >>> 0; }
function calpha(c, a) { return (c & 0x00ffffff | ((a & 255) << 24)) >>> 0; }
function cstr(c, aMul = 1) { return `rgba(${cR(c)},${cG(c)},${cB(c)},${(cA(c) / 255 * aMul).toFixed(3)})`; }
function lum(c) { return (cR(c) * 0.3 + cG(c) * 0.59 + cB(c) * 0.11) / 255; }

class PM {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint32Array(w * h); }
  set(x, y, c) {
    x = Math.floor(x); y = Math.floor(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    if (typeof c === 'function') c = c(x, y);
    if (c) this.d[y * this.w + x] = c;
  }
  get(x, y) { x = Math.floor(x); y = Math.floor(y); return (x >= 0 && y >= 0 && x < this.w && y < this.h) ? this.d[y * this.w + x] : 0; }
  rect(x, y, w, h, c) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, c); return this; }
  ell(cx, cy, rx, ry, c) {
    for (let j = Math.floor(cy - ry - 1); j <= Math.ceil(cy + ry); j++)
      for (let i = Math.floor(cx - rx - 1); i <= Math.ceil(cx + rx); i++) {
        const dx = (i + .5 - cx) / rx, dy = (j + .5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.set(i, j, c);
      }
    return this;
  }
  ring(cx, cy, r0, r1, c) {
    for (let j = Math.floor(cy - r1 - 1); j <= Math.ceil(cy + r1); j++)
      for (let i = Math.floor(cx - r1 - 1); i <= Math.ceil(cx + r1); i++) {
        const d = Math.hypot(i + .5 - cx, j + .5 - cy); if (d >= r0 && d <= r1) this.set(i, j, c);
      }
    return this;
  }
  line(x0, y0, x1, y1, c) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
    for (; ;) { this.set(x0, y0, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
    return this;
  }
  thick(x0, y0, x1, y1, r, c) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) + 1; for (let i = 0; i <= n; i++) { const t = i / n; this.ell(lerp(x0, x1, t), lerp(y0, y1, t), r, r, c); } return this; }
  poly(pts, c) {
    let minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9; for (const [x, y] of pts) { minx = Math.min(minx, x); maxx = Math.max(maxx, x); miny = Math.min(miny, y); maxy = Math.max(maxy, y); }
    for (let y = Math.floor(miny); y <= Math.ceil(maxy); y++) for (let x = Math.floor(minx); x <= Math.ceil(maxx); x++) {
      const px = x + .5, py = y + .5; let ins = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) ins = !ins; }
      if (ins) this.set(x, y, c);
    }
    return this;
  }
  // light from top-left, hue-shifted shading of silhouette edges
  shade(lt = 0.22, dk = 0.32) {
    const o = new Uint32Array(this.d), w = this.w, h = this.h;
    const op = (x, y) => x >= 0 && y >= 0 && x < w && y < h && cA(o[y * w + x]) > 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = o[y * w + x]; if (!cA(c)) continue;
      const up = !op(x, y - 1), lf = !op(x - 1, y), dn = !op(x, y + 1), rt = !op(x + 1, y);
      let n = c;
      if (up || lf) n = clight(c, (up && lf) ? lt * 1.5 : lt);
      else if (dn || rt) n = cdark(c, (dn && rt) ? dk * 1.4 : dk);
      else if (!op(x + 1, y + 1)) n = cdark(c, dk * 0.5);
      this.d[y * w + x] = n;
    }
    return this;
  }
  outline(c = rgba(14, 12, 10, 235)) {
    const o = new Uint32Array(this.d), w = this.w, h = this.h;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (cA(o[y * w + x])) continue;
      const n = (x > 0 && cA(o[y * w + x - 1])) || (x < w - 1 && cA(o[y * w + x + 1])) || (y > 0 && cA(o[(y - 1) * w + x])) || (y < h - 1 && cA(o[(y + 1) * w + x]));
      if (n) this.d[y * w + x] = c;
    }
    return this;
  }
  copy() { const p = new PM(this.w, this.h); p.d.set(this.d); return p; }
  blit(src, ox, oy) { for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) { const c = src.d[y * src.w + x]; if (cA(c)) this.set(ox + x, oy + y, c); } return this; }
  map(fn) { for (let i = 0; i < this.d.length; i++) if (cA(this.d[i])) this.d[i] = fn(this.d[i], i % this.w, (i / this.w) | 0); return this; }
  canvas() {
    const cv = mkCanvas(this.w, this.h);   /* mkCanvas, so a graphics reset on any sprite or icon is noticed */
    const cx = cv.getContext('2d'); const id = cx.createImageData(this.w, this.h);
    new Uint32Array(id.data.buffer).set(this.d); cx.putImageData(id, 0, 0); return cv;
  }
}
function fromArt(rows, pal) {
  const h = rows.length, w = Math.max(...rows.map(r => r.length)), pm = new PM(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < rows[y].length; x++) { const ch = rows[y][x]; if (pal[ch]) pm.d[y * w + x] = pal[ch]; }
  return pm;
}

// Scale2x (EPX) for rotsprite-style rotation
function scale2x(src, w, h) {
  const o = new Uint32Array(w * h * 4), W = w * 2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const P = src[y * w + x];
    const A = y > 0 ? src[(y - 1) * w + x] : P, B = x < w - 1 ? src[y * w + x + 1] : P, C = x > 0 ? src[y * w + x - 1] : P, D = y < h - 1 ? src[(y + 1) * w + x] : P;
    let e0 = P, e1 = P, e2 = P, e3 = P;
    if (C === A && C !== D && A !== B) e0 = A;
    if (A === B && A !== C && B !== D) e1 = B;
    if (D === C && D !== B && C !== A) e2 = C;
    if (B === D && B !== A && D !== C) e3 = D;
    const i = (y * 2) * W + x * 2; o[i] = e0; o[i + 1] = e1; o[i + W] = e2; o[i + W + 1] = e3;
  }
  return o;
}
// Rotation sets: each heading of each animation phase, plus a matching shadow.
/* Frames are now made the first time they are drawn (frame-rate review, 1 Dec). Building every heading of every
   sprite up front came to about 280 MB of canvases, most of them for units that never appear in a given mission.
   On Windows Chrome that much video memory got the canvases thrown away mid-mission (black blocks), and the
   rebuild froze the game for seconds. A frame costs well under a millisecond to make for ordinary sprites and a
   few for the biggest aircraft, and a unit only ever needs the headings it actually turns through. */
function rotSet(pms, n = 32, shadowA = 95) {
  if (!Array.isArray(pms)) pms = [pms];
  const w = pms[0].w, h = pms[0].h, S = Math.ceil(Math.hypot(w, h)) + 2;
  const src = pms.map(pm => pm.d.slice());   // a private copy: the art is drawn now, whatever the caller does to its pixmap later
  return { n, S, lazy: true, w, h, src, up: [], rim: RIM_LIGHT, shc: rgba(8, 10, 6, shadowA), fr: pms.map(() => []), sh: pms.map(() => []) };
}
function rotFrame(set, ph, k) {
  if (set.men && (set.made = (set.made || 0) + 1) > 320) { set.made = 1; for (const L of [set.fr, set.sh]) for (const q of L) q.length = 0; }   // soldiers have many poses: keep the ones in use, not all 600
  if (set.vox) { const B = vxBaked(set, ph), f = vxFrame(B, k / set.n * TAU, set.S, VX_PPM, set.shc); if (set.seen) seenPaint(f[0], B, k / set.n * TAU, set.S, VX_PPM, set.seen); set.fr[ph][k] = f[0].canvas(); set.sh[ph][k] = f[1].canvas(); return; }
  const { S, w, h, n, shc } = set, W = w * 4, H = h * 4;
  let d = set.up[ph]; if (!d) { d = scale2x(set.src[ph], w, h); d = set.up[ph] = scale2x(d, w * 2, h * 2); }
  const atlas = new PM(S, S), sat = new PM(S, S), a = k / n * TAU, ca = Math.cos(a), sa = Math.sin(a);
  /* each pixel looks at 16 points of the enlarged art, not one: the paintwork is averaged, so guns, hatches and hull edges
     keep their shape at every heading instead of breaking into steps (graphics pass, 22 Dec) */
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let r = 0, g = 0, b = 0, body = 0, line = 0, mid = 0;
    for (let q = 0; q < 16; q++) {
      const dx = x + ((q & 3) + .5) / 4 - S / 2, dy = y + ((q >> 2) + .5) / 4 - S / 2, ix = Math.floor((dx * ca + dy * sa) * 4 + W / 2), iy = Math.floor((-dx * sa + dy * ca) * 4 + H / 2);
      if (ix < 0 || iy < 0 || ix >= W || iy >= H) continue;
      const c = d[iy * W + ix]; if (cA(c) <= 8) continue; if (c === OUTLINE_C) { line++; continue; }
      r += cR(c); g += cG(c); b += cB(c); body++; if (q === 5 || q === 10) mid = c;
    }
    if (body + line < 7) continue;
    if (body >= 4 || body > line) { const m = rgba(r / body, g / body, b / body), v = mid && cA(mid) > 250 ? cmix(m, mid, .45) : m; atlas.d[y * S + x] = ((v & 0xf8f8f8) + 0xff040404) >>> 0; }   /* few enough shades that the pixel smoother still finds matching neighbours */ else atlas.d[y * S + x] = OUTLINE_C;
    sat.d[y * S + x] = shc;
  }
  const rl = RIM_LIGHT; RIM_LIGHT = set.rim; rotClean(atlas, sat, S, 1, shc); RIM_LIGHT = rl;
  set.fr[ph][k] = atlas.canvas(); set.sh[ph][k] = sat.canvas();
  if (set.fr[ph].filter(Boolean).length >= n) set.up[ph] = null;   // every heading made: the upscaled art is no longer needed
}
// Rotating the art rotates its black outline too, and at diagonal angles that outline comes out doubled and
// ragged with stray pixels. For each frame: peel off the rotated outline, drop pixels left isolated, then draw
// a fresh even one-pixel outline round what remains. At 0/90/180/270 degrees this reproduces the original.
const OUTLINE_C = rgba(14, 12, 10, 235);
let RIM_LIGHT = true;   /* the post-rotation lighting pass in rotClean */
function rotClean(atlas, sat, S, n, shc) {
  // works on a padded opacity mask per frame so the neighbour tests need no bounds checks
  const W = S * n, d = atlas.d, src = d.slice(), sd = sat.d, P = S + 2, M = new Uint8Array(P * P), OUT = OUTLINE_C;
  const N8 = [-P - 1, -P, -P + 1, -1, 1, P - 1, P, P + 1];
  for (let k = 0; k < n; k++) {
    const x0 = k * S;
    M.fill(0);
    for (let y = 0; y < S; y++) { const r = y * W + x0, m = (y + 1) * P + 1; for (let x = 0; x < S; x++) { const c = d[r + x]; if (c && (c >>> 24) > 8) M[m + x] = c === OUT ? 2 : 1; } }   // 1 body, 2 outline
    // 1. peel the rotated outline where it edges the shape and is outlining body
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const m = (y + 1) * P + 1 + x; if (M[m] !== 2) continue;
      if (M[m - 1] && M[m + 1] && M[m - P] && M[m + P]) continue;
      for (let q = 0; q < 8; q++) if (M[m + N8[q]] === 1) { M[m] = 3; break; }   // 3: peeled this pass
    }
    for (let i = 0; i < M.length; i++) if (M[i] === 3) M[i] = 0;
    // 2. isolated specks
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const m = (y + 1) * P + 1 + x; if (!M[m]) continue; let nb = 0; for (let q = 0; q < 8; q++) if (M[m + N8[q]]) { nb = 1; break; } if (!nb) M[m] = 4;
    }
    // 3. a fresh one-pixel outline, then write back colours and the matching shadow
    for (let y = 0; y < S; y++) { const r = y * W + x0, m0 = (y + 1) * P + 1; for (let x = 0; x < S; x++) {
      const m = m0 + x, v = M[m];
      if (v === 1 || v === 2) {
        sd[r + x] = shc;
        if (v === 1 && RIM_LIGHT) {   /* world-space light from the top left, applied after rotation so it stays put whatever the heading */
          const B = q => q === 1 || q === 2, ul = !B(M[m - P]) || !B(M[m - 1]) || !B(M[m - P - 1]), dr = !B(M[m + P]) || !B(M[m + 1]) || !B(M[m + P + 1]);
          if (ul && !dr) d[r + x] = clight(d[r + x], .2); else if (dr && !ul) d[r + x] = cdark(d[r + x], .24);
          else if (!ul && !dr && y > 1 && x > 1 && y < S - 2 && x < S - 2) {   /* one step further in, fainter, so the sides look rounded */
            if (!B(M[m - P * 2]) || !B(M[m - 2])) d[r + x] = clight(d[r + x], .07); else if (!B(M[m + P * 2]) || !B(M[m + 2])) d[r + x] = cdark(d[r + x], .1);
          }
        }
        continue;
      }
      const a = M[m - 1], b = M[m + 1], c = M[m - P], e = M[m + P];
      if ((a === 1 || a === 2) || (b === 1 || b === 2) || (c === 1 || c === 2) || (e === 1 || e === 2)) {
        /* the outline is a deep shade of the paint beside it, darkest on the side away from the sun, not flat black */
        const lit = !(a === 1 || a === 2) && !(c === 1 || c === 2), nb = b === 1 || b === 2 ? src[r + x + 1] : e === 1 || e === 2 ? src[r + x + W] : a === 1 || a === 2 ? src[r + x - 1] : src[r + x - W];
        d[r + x] = nb && nb !== OUT ? calpha(cdark(nb, lit ? .7 : .84), 240) : OUT; sd[r + x] = shc;
      } else { d[r + x] = 0; sd[r + x] = 0; }
    } }
  }
}
function rotIndex(set, a) { let k = Math.round(a / TAU * set.n) % set.n; if (k < 0) k += set.n; return k; }
// x,y in pixel-buffer coordinates
// sets made the old way (the voxel trial) keep their frames in one strip
const rotXY = (set, k) => set.cols ? [(k % set.cols) * set.S, Math.floor(k / set.cols) * set.S] : [k * set.S, 0];
function drawRot(c, set, x, y, a, ph = 0) {
  if (c === HD.c) return hdRot(c, set, x, y, a, ph, 0); if (HD.warm) { hdSoon(set, a, ph, x, y); HD.skip1 = true; }
  const k = rotIndex(set, a), S = set.S, p = (((ph | 0) % set.fr.length) + set.fr.length) % set.fr.length;
  if (set.lazy) { const q = PICS.heading(set, set.fr, p, k); c.drawImage(set.fr[PICS.p][q], Math.round(x - S / 2), Math.round(y - S / 2)); return; }
  const img = set.fr[p];
  const [sx, sy] = rotXY(set, k); c.drawImage(img, sx, sy, S, S, Math.round(x - S / 2), Math.round(y - S / 2), S, S);
}
function drawRotSh(c, set, x, y, a, ph = 0) {
  if (c === HD.c) return hdRot(c, set, x, y, a, ph, 1); if (HD.warm) { hdSoon(set, a, ph, x, y); HD.skip1 = true; }
  const k = rotIndex(set, a), S = set.S, p = (((ph | 0) % set.sh.length) + set.sh.length) % set.sh.length;
  if (set.lazy) { const q = PICS.heading(set, set.sh, p, k); c.drawImage(set.sh[PICS.p][q], Math.round(x - S / 2), Math.round(y - S / 2)); return; }
  const img = set.sh[p];
  const [sx, sy] = rotXY(set, k); c.drawImage(img, sx, sy, S, S, Math.round(x - S / 2), Math.round(y - S / 2), S, S);
}
// pixel-perfect line onto a 2D context (pixel buffer coords)
function pline(c, x0, y0, x1, y1, col) {
  /* same Bresenham pixels as before, but each straight run is one fillRect instead of one per pixel (frame-rate review, 1 Dec) */
  if (c === HD.c) { hdLine(c, x0, y0, x1, y1, col); return; }
  c.fillStyle = col;
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, horiz = dx >= -dy; let e = dx + dy, n = 0;
  let rx = x0, ry = y0, len = 0;
  const flush = () => { if (!len) return; if (horiz) c.fillRect(sx > 0 ? rx : rx - len + 1, ry, len, 1); else c.fillRect(rx, sy > 0 ? ry : ry - len + 1, 1, len); len = 0; };
  for (; ;) {
    if (len && (horiz ? y0 !== ry : x0 !== rx)) flush();
    if (!len) { rx = x0; ry = y0; } len++;
    if ((x0 === x1 && y0 === y1) || ++n > 400) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; }
  }
  flush();
}
function mkCanvas(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  /* when the graphics driver resets, Chrome hands back every offscreen canvas blank (icons, panels, radio text, minimap) and only says so
     on the canvases themselves. Any one of them coming back means they all need redrawing (the vanishing interface, 2 Dec) */
  c.addEventListener('contextrestored', () => { if (typeof CANVAS_GUARD !== 'undefined') CANVAS_GUARD.soon('restored'); });
  return c;
}

// on-screen notifications (threat cards, Field Manual hints, radio): visible this long, then fade
const NOTE = { hold: 5, fade: .8, hintMax: 10, wps: 4.5 };
// Field Manual hints get extra time for longer text (reading at about wps words a second), up to hintMax
const hintLife = text => clamp(Math.max(NOTE.hold, text.split(/\s+/).length / NOTE.wps), NOTE.hold, NOTE.hintMax) + NOTE.fade;
