// ---------------------------------------------------------------------------
// DETAIL WHEN ZOOMED IN (overnight builds, from 22 Dec 2026). The world is drawn at one of three levels: 1 is the
// ordinary picture (one art pixel is two world units), 2 and 4 have two and four pixels where that has one. At 2 and 4
// only the part in view is drawn, into its own canvas scaled by the level, so all the game's drawing code runs as it
// always has; what changes is that sprites, puffs, lines and the ground are made at the level's own resolution.
//   HD.D  the level in use (also how finely the camera steps)
//   HD.c  the canvas context being drawn on at a finer level, or null; HD.d its scale. Drawing helpers test c === HD.c
// Pictures are made a few milliseconds a frame as they are first needed (HD.work); until one is ready the coarser one
// stands in. Everything made is counted, and what has not been used for longest is dropped when the store is full.
// Nothing here may call Math.random or fxRand (see 06i_gfx.js), and with HD.on false the game is exactly as before.
// ---------------------------------------------------------------------------
Object.assign(HD, {
  UP: [1.25, 2.4], DOWN: [1.15, 2.2], FADE: .22,   // zoom at which each level comes in and goes out again, and the length of the fade
  frame: 0, left: 0, jobs: [[], [], []], bytes: 0, store: new Set(), v: [null, null], cur: null, old: null, tiles: { 2: new Map(), 4: new Map() }, puffs: new Map(), marks: new Map(), md: 4, crowns: new Map(), over: [],
  cap() { return [72, 40, 28, 20][QUAL.lv] * 1048576; },
  level() {
    if (!this.on) return 1;
    let i = this.D >> 1; while (i < 2 && ZOOM >= this.UP[i]) i++; while (i > 0 && ZOOM < this.DOWN[i - 1]) i--;
    if (QUAL.lv >= 3) i = i === 2 ? 1 : 0; else if (QUAL.lv >= 1) i = Math.min(i, 1);   // a struggling device: two levels, then only close up, where the smaller view costs less than the whole map
    return 1 << i;
  },
  // ---- the store of made pictures: each entry is made by a generator, a slice at a time ----
  get(map, key, make, pri, small) {
    let e = map.get(key);
    if (!e) { e = { v: null, n: 0, map, key, gen: make(), used: this.frame, pri }; map.set(key, e); this.jobs[pri].push(e); }
    e.used = this.frame; if (!e.v && small && this.left > 0) this.run(e, Infinity);
    return e.v;
  },
  run(e, until) {   // true once it is finished
    const t0 = performance.now(); let r;
    do r = e.gen.next(); while (!r.done && performance.now() < until);
    this.left -= performance.now() - t0; if (!r.done) return false;
    this.bytes += r.value.n - e.n; e.v = r.value.v; e.n = r.value.n; e.gen = null; this.store.add(e); return true;
  },
  drop(e) { this.store.delete(e); if (e.map.get(e.key) === e) e.map.delete(e.key); this.bytes -= e.n; e.n = 0; e.gen = null; },
  work(ms) {
    const end = performance.now() + ms;
    for (const Q of this.jobs) while (Q.length) {
      if (performance.now() >= end) return; const e = Q[Q.length - 1];
      if (!e.gen) { Q.pop(); continue; }
      if (this.frame - e.used > 90 && !e.v) { Q.pop(); this.drop(e); continue; }   // scrolled away before it was reached
      if (this.run(e, end)) { const i = Q.lastIndexOf(e); if (i >= 0) Q.splice(i, 1); }
    }
  },
  trim() {
    if (this.bytes <= this.cap()) return; const goal = this.cap() * .75;
    for (const e of [...this.store].sort((a, b) => a.used - b.used)) { if (this.bytes <= goal || e.used >= this.frame - 1) break; this.drop(e); }
  },
  flush() { for (let i = 0; i < 4; i++) { renderWorld(); this.work(1e9); } renderWorld(); },   // everything in view finished (tests and pictures)
  forget() {   // the graphics driver has thrown every canvas away: make it all again
    for (const e of [...this.store]) this.drop(e); for (const Q of this.jobs) { for (const e of Q) e.map.delete(e.key); Q.length = 0; }
    this.bytes = 0; this.v = [null, null]; this.cur = this.old = null; this.marks.clear(); this.puffs.clear(); this.crowns.clear(); NK.clear();
  },
  // ---- the ground ----
  terrain(pm, trees, SN) { this.bare = pm.d.slice(); this.trees = trees; this.SN = SN; this.over = []; this.dropGround(); this.crowns.clear(); },
  dropGround() { for (const D of [2, 4]) for (const e of [...this.tiles[D].values()]) this.drop(e); },
  snap(pm) { this.before = pm.d.slice(); if (!this.hard || this.hard.length !== pm.d.length) this.hard = new Uint8Array(pm.d.length); },
  keep(pm) { const a = this.before, H = this.hard; for (let k = 0; k < a.length; k++) if (a[k] !== pm.d[k]) H[k] = 1; this.before = null; },   // built things (rails, fences, slabs, poles) keep their lines: no scatter over them
  clean() { this.marks.clear(); this.md = QUAL.lv >= 1 ? 2 : 4; for (const D of [2, 4]) for (const e of [...this.tiles[D].values()]) if (e.touched) this.drop(e); },
  touch(x, y, r) {   // a tree has burnt or come down: repaint the ground round it (art pixels)
    for (const D of [2, 4]) { const T = TILE[D]; for (const e of [...this.tiles[D].values()]) { const [tx, ty] = e.at; if ((tx + 1) * T < x - r || tx * T > x + r || (ty + 1) * T < y - r || ty * T > y + r) continue;
      if (!e.v || e.used < this.frame - 2) { this.drop(e); continue; } e.touched = true; e.gen = tileGen(tx, ty, D); this.jobs[1].push(e); } }
  },
  tile(tx, ty, D, pri) {
    const M = this.tiles[D], key = ty * 1024 + tx; let e = M.get(key); if (e && e.v) { e.used = this.frame; return e.v; }
    const v = this.get(M, key, () => tileGen(tx, ty, D), pri); e = M.get(key); e.at = [tx, ty]; if (e.pri > pri) { e.pri = pri; this.jobs[pri].push(e); } return v;
  },
  ground(c, di) {
    const V = this.cur, D = this.D, T = TILE[D], X0 = Math.max(0, Math.floor(V.x0 / T)), Y0 = Math.max(0, Math.floor(V.y0 / T)), X1 = Math.min(Math.ceil(PW / T), Math.ceil((V.x0 + V.w) / T)), Y1 = Math.min(Math.ceil(PH / T), Math.ceil((V.y0 + V.h) / T));
    for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) { const t = this.tile(x, y, D, 1);
      if (t) di.call(c, t, x * T, y * T, T, T); else { const w = Math.min(T, PW - x * T), h = Math.min(T, PH - y * T); di.call(c, FX.decal, x * T, y * T, w, h, x * T, y * T, w, h); } }
    if (this.marks.size) { const M = 64; c.imageSmoothingEnabled = D < this.md; for (let y = Math.max(0, Math.floor(V.y0 / M)); y * M < V.y0 + V.h; y++) for (let x = Math.max(0, Math.floor(V.x0 / M)); x * M < V.x0 + V.w; x++) { const m = this.marks.get(y * 1024 + x); if (m) di.call(c, m.canvas, x * M, y * M, M, M); } c.imageSmoothingEnabled = false; }
  },
  ahead(D, x0, y0, w, h) {   // the ground just outside the view, or for the next level in
    const T = TILE[D]; for (let y = Math.max(0, Math.floor(y0 / T)); y * T < Math.min(PH, y0 + h); y++) for (let x = Math.max(0, Math.floor(x0 / T)); x * T < Math.min(PW, x0 + w); x++) this.tile(x, y, D, 2);
  },
  /* whatever is painted on the ground for good (craters, scorch, tracks, wrecks) goes through here: f(c) draws it once on
     the ordinary ground and once more, finer, on see-through sheets laid over the close-up ground. x, y and r (its reach) in art pixels */
  mark(x, y, r, f) { if (FX.dctx) f(FX.dctx); this.lay(x, y, r, f); },
  lay(x, y, r, f) {   // the finer copy only
    if (!this.on) return; const M = 64, oc = this.c, od = this.d; this.d = this.md;
    for (let ty = Math.max(0, Math.floor((y - r) / M)); ty * M < Math.min(PH, y + r + 1); ty++) for (let tx = Math.max(0, Math.floor((x - r) / M)); tx * M < Math.min(PW, x + r + 1); tx++) {
      const k = ty * 1024 + tx; let c = this.marks.get(k);
      if (!c) { c = mkCanvas(M * this.md, M * this.md).getContext('2d'); c.setTransform(this.md, 0, 0, this.md, -tx * M * this.md, -ty * M * this.md); c.imageSmoothingEnabled = false; this.marks.set(k, c); }
      this.c = c; f(c);
    }
    this.c = oc; this.d = od;
  },
});
const TILE = { 2: 64, 4: 32 };   // ground tiles, art pixels square: 128 pixels either way
const hdSnap = v => Math.round(v * HD.d) / HD.d;   // to the nearest fine pixel
/* the picture canvas for a level: sized for the widest view that level shows, so a pinch does not make a new one every frame */
function hdView(slot, D, w, h) {
  let V = HD.v[slot]; const W = Math.max(w, Math.ceil(LW / 2 / HD.DOWN[D >> 2]) + 6) * D, H = Math.max(h, Math.ceil(LH / 2 / HD.DOWN[D >> 2]) + 6) * D;
  if (!V || V.cv.width < w * D || V.cv.height < h * D || V.cv.width > W * 2) {
    const cv = mkCanvas(W, H), cx = cv.getContext('2d'), di = cx.drawImage;
    cx.drawImage = function (img, ...a) {
      if (img === FX.decal || img === TERRAIN.canvas) { if (this.painted !== HD.frame) { this.painted = HD.frame; HD.ground(this, di); } return; }
      if (a.length > 4) return di.call(this, img, ...a);
      const w = a.length === 4 ? a[2] : img.width, h = a.length === 4 ? a[3] : img.height, soft = img.soft || img.width > 200;
      if (!soft) return di.call(this, img.fine ? img : hdUp(img, HD.d), a[0], a[1], w, h);
      this.imageSmoothingEnabled = true; di.call(this, img, a[0], a[1], w, h); this.imageSmoothingEnabled = false;
    };
    V = HD.v[slot] = { cv, cx, slot };
  }
  V.D = D; V.w = w; V.h = h; return V;
}
function renderWorld() {
  const D = HD.level(); HD.frame++;
  if (D !== HD.D) {   // the last picture stays on top for a moment and fades
    const V = HD.cur; HD.old = SCREEN === 'play' ? (V ? { cv: V.cv, x0: V.x0, y0: V.y0, D: V.D, slot: V.slot, t: performance.now() } : { cv: pbuf, x0: 0, y0: 0, D: 1, slot: -1, t: performance.now() }) : null; HD.D = D;
  }
  if (HD.old && performance.now() - HD.old.t > HD.FADE * 1000) HD.old = null;
  if (D === 1) { HD.cur = null; HD.c = null; HD.left = 0; paintWorld(); if (HD.on && ZOOM > 1.02 && QUAL.work < 9) { HD.ahead(2, camX() / 2, camY() / 2, vw() / 2, vh() / 2); HD.work(2); HD.trim(); } return; }
  const x0 = Math.floor(camX() / 2) - 2, y0 = Math.floor(camY() / 2) - 2, w = Math.ceil(vw() / 2) + 5, h = Math.ceil(vh() / 2) + 5, V = HD.cur = hdView(HD.old && HD.old.slot === 0 ? 1 : HD.old && HD.old.slot === 1 ? 0 : HD.cur ? HD.cur.slot : 0, D, w, h), c = V.cx, was = pc;
  V.x0 = x0; V.y0 = y0; HD.left = 5; HD.d = D;
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.fillStyle = '#080906'; c.fillRect(0, 0, w * D, h * D); c.setTransform(D, 0, 0, D, -x0 * D, -y0 * D);
  pc = c; HD.c = c; try { paintWorld(); } finally { pc = was; HD.c = null; HD.d = 1; }
  if (HD.jobs[1].length) HD.work(Math.max(3, HD.left)); else { HD.ahead(D, x0 - 24, y0 - 24, w + 48, h + 48); if (D === 2 && ZOOM > 2 && !QUAL.lv) HD.ahead(4, x0 + w * .08, y0 + h * .08, w * .84, h * .84); HD.work(Math.min(2, Math.max(.5, HD.left))); }
  HD.trim();
}
/* from the picture to the screen, with the last level's picture fading over it after a change */
function hdBlit(VX, VY, sx, sy) {
  const X = (VX - sx) / 2, Y = (VY - sy) / 2, sw = vw() / 2, sh = vh() / 2, put = V => ctx.drawImage(V.cv, (X - V.x0) * V.D, (Y - V.y0) * V.D, sw * V.D, sh * V.D, 0, 0, LW, LH);
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'low'; put(HD.cur); ctx.restore();
}
function hdFade(VX, VY, sx, sy) {
  const o = HD.old; if (!o) return; const a = 1 - (performance.now() - o.t) / (HD.FADE * 1000); if (a <= 0) return;
  const X = (VX - sx) / 2, Y = (VY - sy) / 2, sw = vw() / 2, sh = vh() / 2; ctx.save(); ctx.globalAlpha = a; ctx.imageSmoothingEnabled = true; ctx.drawImage(o.cv, (X - o.x0) * o.D, (Y - o.y0) * o.D, sw * o.D, sh * o.D, 0, 0, LW, LH); ctx.restore();
}
// ------------------------------ sprites ------------------------------
/* any canvas picture with no finer version: smoothed by the pixel smoother, once for level 2, twice for level 4 */
function hdUp(cv, D) {
  const m = cv.up || (cv.up = new Map()); return HD.get(m, D, function* () {
    const w = cv.width, h = cv.height; let d = new Uint32Array(cv.getContext('2d').getImageData(0, 0, w, h).data.buffer), W = w, H = h;
    for (let s = 1; s < D; s *= 2) { d = scale2x(d, W, H); W *= 2; H *= 2; yield; }
    const p = new PM(W, H); p.d.set(d); return { v: p.canvas(), n: W * H * 4 };
  }, 0, true) || cv;
}
/* a heading of a hand-drawn sprite at a finer level: its outline is taken off before enlarging and drawn again one fine pixel wide */
function* spriteGen(set, p, k, D) {
  const { w, h, n, shc } = set, W = w * 4, H = h * 4, S = set.S * D, a = k / n * TAU, ca = Math.cos(a), sa = Math.sin(a), at = new PM(S, S), sat = new PM(S, S), src = set.src[p], sr = src.slice();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (sr[i] === OUTLINE_C && (x === 0 || y === 0 || x === w - 1 || y === h - 1 || !cA(src[i - 1]) || !cA(src[i + 1]) || !cA(src[i - w]) || !cA(src[i + w]))) sr[i] = 0; }
  const d = scale2x(scale2x(sr, w, h), w * 2, h * 2); yield;
  for (let y = 0; y < S; y++) {
    if ((y & 31) === 31) yield;
    for (let x = 0; x < S; x++) {
      let r = 0, g = 0, b = 0, body = 0, line = 0;
      for (let q = 0; q < 4; q++) { const dx = (x + ((q & 1) + .5) / 2 - S / 2) / D, dy = (y + ((q >> 1) + .5) / 2 - S / 2) / D, ix = Math.floor((dx * ca + dy * sa) * 4 + W / 2), iy = Math.floor((-dx * sa + dy * ca) * 4 + H / 2);
        if (ix < 0 || iy < 0 || ix >= W || iy >= H) continue; const c = d[iy * W + ix]; if (cA(c) <= 8) continue; if (c === OUTLINE_C) { line++; continue; } r += cR(c); g += cG(c); b += cB(c); body++; }
      if (body + line < 2) continue; at.d[y * S + x] = body >= line && body ? rgba(r / body, g / body, b / body) : OUTLINE_C; sat.d[y * S + x] = shc;
    }
  }
  yield; const rl = RIM_LIGHT; RIM_LIGHT = set.rim; rotClean(at, sat, S, 1, shc); RIM_LIGHT = rl;
  return { v: [at.canvas(), sat.canvas()], n: S * S * 8 };
}
function* blockGen(set, p, k, D) { const f = vxFrame(vxBaked(set, p), k / set.n * TAU, set.S * D, VX_PPM * D, set.shc, set.shadowOnly); return { v: [f[0].canvas(), f[1].canvas()], n: (set.S * D) ** 2 * 8 }; }
const hdFrame = (set, p, k, D) => { const m = set.hd || (set.hd = new Map()), key = D * 65536 + p * 256 + k, e = m.get(key); if (e && e.v) { e.used = HD.frame; return e.v; } return HD.get(m, key, () => (set.vox ? blockGen : spriteGen)(set, p, k, D), 0, set.S * D < 200); };
function hdRot(c, set, x, y, a, ph, sh) {
  const S = set.S, D = HD.d, np = set.fr.length, k = rotIndex(set, a), p = (((ph | 0) % np) + np) % np; let f = hdFrame(set, p, k, D);
  if (!f) for (const q of [1, set.n - 1]) { const e = set.hd.get(D * 65536 + p * 256 + (k + q) % set.n); if (e && e.v) { f = e.v; break; } }   // the next heading round will do for a frame or two
  if (!f) { if (!set.fr[p][k]) rotFrame(set, p, k); f = [set.fr[p][k], set.sh[p][k]]; }
  const di = c.drawImage, i = f[sh]; i.fine = true; di.call(c, i, hdSnap(x - S / 2), hdSnap(y - S / 2), S, S);
}
function hdLine(c, x0, y0, x1, y1, col) {   // as pline, in fine pixels: two wide at level 2, three at level 4
  const D = HD.d, T = D > 2 ? 3 : 2, o = T >> 1; c.fillStyle = col;
  x0 = Math.floor((x0 + .5) * D); y0 = Math.floor((y0 + .5) * D); x1 = Math.floor((x1 + .5) * D); y1 = Math.floor((y1 + .5) * D);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, hz = dx >= -dy; let e = dx + dy, n = 0, rx = x0, ry = y0, len = 0;
  const flush = () => { if (len) { if (hz) c.fillRect((sx > 0 ? rx : rx - len + 1) / D, (ry - o) / D, len / D, T / D); else c.fillRect((rx - o) / D, (sy > 0 ? ry : ry - len + 1) / D, T / D, len / D); len = 0; } };
  for (; ;) {
    if (len && (hz ? y0 !== ry : x0 !== rx)) flush(); if (!len) { rx = x0; ry = y0; } len++;
    if ((x0 === x1 && y0 === y1) || ++n > 400 * D) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; }
  }
  flush();
}
function hdDot(c, x, y, s) {   // a speck: square at level 2, its corners off at level 4
  x = hdSnap(x); y = hdSnap(y); if (HD.d < 4) { c.fillRect(x, y, s, s); return; } c.fillRect(x + .25, y, s - .5, s); c.fillRect(x, y + .25, .25, s - .5); c.fillRect(x + s - .25, y + .25, .25, s - .5);
}
// ------------------------------ smoke, dust and fire ------------------------------
/* the same lobed ball as puffShapes, with small lobes over it. Shapes are kept as numbers and coloured per shade. Radii come in
   steps, fine for small puffs and coarser for big ones, so a growing cloud does not need a new shape every frame */
const PUFFX = new Map(), puffStep = R => R <= 16 ? R : R <= 32 ? Math.round(R / 2) * 2 : Math.round(R / 4) * 4;
function puffFine(R, v) {
  const key = R * 8 + v; let s = PUFFX.get(key); if (s) return s; const S = R * 2 + 2, c = S / 2, Z = new Float32Array(S * S), Lt = new Float32Array(S * S), L = [[0, 0, .78, 0]];
  for (let k = 0; k < 6; k++) { const a = (k + hash2(k, v, 301) * .8) / 6 * TAU, d = .42 + hash2(k, v, 302) * .16; L.push([Math.cos(a) * d, Math.sin(a) * d, .4 + hash2(k, v, 303) * .16, 0]); }
  if (R > 8) for (let k = 0; k < 18; k++) { const a = hash2(k, v, 401) * TAU, d = .3 + hash2(k, v, 402) * .5; L.push([Math.cos(a) * d, Math.sin(a) * d, .14 + hash2(k, v, 403) * .13, .42]); }
  const NX = new Float32Array(S * S), NY = new Float32Array(S * S);
  for (const [lx, ly, q, up] of L) { const y0 = Math.max(0, Math.floor(c + (ly - q) * R)), y1 = Math.min(S - 1, Math.ceil(c + (ly + q) * R)), x0 = Math.max(0, Math.floor(c + (lx - q) * R)), x1 = Math.min(S - 1, Math.ceil(c + (lx + q) * R));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const dx = (x + .5 - c) / R - lx, dy = (y + .5 - c) / R - ly, w = q * q - dx * dx - dy * dy; if (w <= 0) continue; const h = Math.sqrt(w) + up, i = y * S + x; if (h > Z[i]) { Z[i] = h; NX[i] = dx / q; NY[i] = dy / q; } } }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x; if (Z[i]) Lt[i] = -(NX[i] * .6 + (x + .5 - c) / R * .5) * .62 - (NY[i] * .6 + (y + .5 - c) / R * .5) * .7 + Z[i] * .35; }
  s = { S, Z, L: Lt }; PUFFX.set(key, s); return s;
}
function* puffGen(col, R, v) {
  const s = puffFine(R, v), S = s.S, pm = new PM(S, S), F = RAMP.fire, i = F.indexOf(col), base = hexc(col), glow = i >= 0 || col === '#ffffff', core = i > 0 ? cmix(base, hexc(F[i - 1]), .6) : base, edge = cmix(base, hexc('#a02c10'), .4);
  const tone = [cdark(base, .38), cdark(base, .26), cdark(base, .13), base, clight(base, .09), clight(base, .18), clight(base, .28)];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = y * S + x, z = s.Z[k]; if (!z) continue; const b = (bayer(x, y) - .5) * .2; pm.d[k] = calpha(glow ? (z + b > .68 ? core : z + b < .34 ? edge : base) : tone[clamp(Math.floor((s.L[k] + b) * 3.6 + 3.1), 0, 6)], z < .25 && R > 4 ? 130 : 255); }
  const cv = pm.canvas(); cv.fine = true; return { v: cv, n: S * S * 4 };
}
function hdPuff(c, col, r, v, x, y) {
  const D = HD.d, R = puffStep(Math.max(1, Math.round(r * D))), key = col + R + v, e = HD.puffs.get(key), img = e && e.v ? (e.used = HD.frame, e.v) : HD.get(HD.puffs, key, () => puffGen(col, R, v), 0, true);
  if (img) { const s = (R * 2 + 2) / D; c.drawImage(img, hdSnap(x - s / 2), hdSnap(y - s / 2), s, s); }
  else { const B = BLOB[col], q = clamp(Math.round(r), 1, GFX.RMAX), S = q * 2 + 2; c.drawImage(B.cv, v * B.M, B.oy[q], S, S, hdSnap(x - q - 1), hdSnap(y - q - 1), S, S); }
}
// ------------------------------ ground tiles ------------------------------
/* the painted ground, smoothed up from the ordinary map, with what only shows close to: furrows broken into clods, blades of grass,
   ripples, worn tarmac with cracks. Roads and banks follow the true distances, so their edges stay smooth */
function* tileGen(tx, ty, D) {
  const TS = TILE[D], M = 2, n = TS + M * 2, src = new Uint32Array(n * n), hard = new Uint8Array(n * n), x0 = tx * TS - M, y0 = ty * TS - M, B = HD.bare, SN = HD.SN, HH = HD.hard, rd = TERRAIN.roadD, rv = TERRAIN.riverD, T = TS * D, pm = new PM(T, T);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = clamp(y0 + y, 0, PH - 1) * PW + clamp(x0 + x, 0, PW - 1); src[y * n + x] = B[k]; hard[y * n + x] = HH ? HH[k] : 0; }
  let d = src, W = n; for (let s = 1; s < D; s *= 2) { d = scale2x(d, W, W); W *= 2; } yield;
  const at = (A, X, Y) => { const fx = clamp(X - .5, 0, PW - 1.01), fy = clamp(Y - .5, 0, PH - 1.01), i = fx | 0, j = fy | 0, u = fx - i, w = fy - j, k = j * PW + i; return (A[k] * (1 - u) + A[k + 1] * u) * (1 - w) + (A[k + PW] * (1 - u) + A[k + PW + 1] * u) * w; };
  const cl = (i, j) => d[clamp(j, 0, W - 1) * W + clamp(i, 0, W - 1)], EDGE = [hexc('#4a4a42'), hexc('#3a3a36')], DASH = [hexc('#a8a282'), hexc('#d8d0a0')], ASPH = hexc('#5c5a55'), DIRT = hexc('#7a7050'), FLOW = [hexc('#e8d060'), hexc('#e8e4d8')];
  for (let y = 0; y < T; y++) {
    if ((y & 15) === 15) yield;
    for (let x = 0; x < T; x++) {
      const px = x + M * D, py = y + M * D, raw = cl(px, py); if (hard[(y / D + M | 0) * n + (x / D + M | 0)]) { pm.d[y * T + x] = raw; continue; }
      const gx = tx * T + x, gy = ty * T + y, X = (gx + .5) / D, Y = (gy + .5) / D, dr = at(rd, X, Y), dw = at(rv, X, Y), h = hash2(gx, gy, 501); let c = raw;
      if (dw < 7.5 && dr > 10.5) { const w = Math.sin(gy * 1.9 / D + Math.sin(gx * .9 / D) * 1.6 + vnoise(gx * .5 / D, gy * .5 / D, 7) * 4); if (w > .9) c = clight(c, .12); else if (w < -.8) c = cdark(c, .07); }
      else if (dr < 10 && dw > 11) {
        const lb = lum(raw);
        if (dr > 8.4) c = EDGE[h > .75 ? 0 : 1]; else if (dr < .8 && lb > .62) c = DASH[h < .12 ? 0 : 1];
        else {
          c = SN && lb > .5 ? cl(px + Math.round((h - .5) * D * 2), py + Math.round((hash2(gx, gy, 504) - .5) * D * 2)) : cmix(ASPH, lb > .6 ? ASPH : raw, .3); if (h < .12) c = cdark(c, .12); else if (h > .93) c = clight(c, .12);
          const q = Math.abs(dr - 4.5); if (q < .7) c = cdark(c, .12 * (1 - q / .7) + .03); if (vnoise(X * .12, Y * .12, 9) > .66) c = cdark(c, .1);
          if (D > 2 && Math.abs(vnoise(gx * .05, gy * .05, 8) - .5) < .018 && vnoise(gx * .012, gy * .012, 10) > .5) c = cdark(c, .3); if (dr > 7 && h > .8 && !SN) c = cmix(c, DIRT, .35);
        }
      } else {   /* grass, crops, earth: borrow a neighbour's colour so the blocks break up, then blades and clods */
        const j = hash2(gx >> 1, gy >> 1, 502); c = cl(px + Math.round((h - .5) * D * .75), py + Math.round((j - .5) * D * .75));
        const b = hash2(gx, (gy + (hash2(gx, 0, 3) * 3 | 0)) / 3 | 0, 503); if (b > .86) c = clight(c, .11); else if (b < .13) c = cdark(c, SN ? .05 : .13); if (!SN && h > .9988) c = FLOW[j > .5 ? 0 : 1];
      }
      pm.d[y * T + x] = c;
    }
  }
  yield; const ax = tx * TS, ay = ty * TS;
  for (const o of HD.over) { if (o.x + o.pm.w < ax || o.x > ax + TS || o.y + o.pm.h < ay || o.y > ay + TS) continue; let q = o.pm.d, w = o.pm.w, h = o.pm.h; for (let s = 1; s < D; s *= 2) { q = scale2x(q, w, h); w *= 2; h *= 2; }   // the road signs
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = q[y * w + x], X = (o.x - ax) * D + x, Y = (o.y - ay) * D + y; if (cA(c) && X >= 0 && Y >= 0 && X < T && Y < T) pm.d[Y * T + X] = calpha(cmix(pm.d[Y * T + X], calpha(c, 255), cA(c) / 255), 255); } }
  const reach = sunReach(), near = HD.trees.filter(t => !t.stump && t.x / 2 + t.r * 2 > ax - 6 && t.x / 2 - t.r < ax + TS + 6 && t.y / 2 + t.r * 2 > ay - 6 && t.y / 2 - t.r < ay + TS + 6), sm = new Uint8Array(T * T), shc = hexc(SN ? '#56688e' : '#12161e');
  for (const t of near) { const r = t.r / 2, R = (r + .3) * D, L = (r * reach * (t.conifer ? 1.5 : 1.1) + 1.5) * D, cx = (t.x / 2 - ax) * D, cy = (t.y / 2 - ay) * D;
    for (let y = Math.max(0, cy - R | 0); y < Math.min(T, cy + R + L); y++) for (let x = Math.max(0, cx - R | 0); x < Math.min(T, cx + R + L); x++) { if (sm[y * T + x]) continue; const dx = x - cx, dy = y - cy, s = clamp((dx + dy * .8) / 1.64, 0, L), w = R * (t.conifer ? 1 - s / L * .75 : 1 - s / L * .2) * (1 + (vnoise((x + ax * D) * .35, (y + ay * D) * .35, 5) - .5) * .3); if ((dx - s) ** 2 + (dy - s * .8) ** 2 < w * w) sm[y * T + x] = t.bare ? 1 : 2; } }
  for (let k = 0; k < sm.length; k++) if (sm[k]) pm.d[k] = cmix(pm.d[k], shc, sm[k] === 1 ? .2 : .4);
  for (const t of near) { yield; const { tp, S } = hdTree(t, D, SN), ox = Math.round((t.x / 2 - ax) * D - S / 2), oy = Math.round((t.y / 2 - ay) * D - S / 2);
    for (let y = Math.max(0, -oy); y < Math.min(S, T - oy); y++) for (let x = Math.max(0, -ox); x < Math.min(S, T - ox); x++) { const c = tp.d[y * S + x]; if (cA(c)) pm.d[(oy + y) * T + ox + x] = calpha(c, 255); } }
  return { v: pm.canvas(), n: T * T * 4 };
}
const CHAR = ['#14100c', '#241d18', '#382f28', '#54483c'];
/* a tree's crown: the big clumps of paintTree with leaf clusters over them, or a fir's ragged branches */
function hdTree(t, D, SN) {
  const key = D + '_' + t.x + '_' + t.y + (t.burnt ? 'b' : ''), C = HD.crowns; let e = C.get(key); if (e) return e;
  const R = t.r / 2 * D, S = Math.ceil(R * 2 + 6), tp = new PM(S, S), c0 = S / 2, sx = Math.floor(t.x / 2), sy = Math.floor(t.y / 2), tint = hash2(sx, sy, 321), P = t.burnt ? CHAR.map(h => hexc(h)) : t.pal, cx = P.map(c => SN || t.burnt ? c : tint > .5 ? cmix(c, hexc('#8a8a3a'), (tint - .5) * .3) : cmix(c, hexc('#1e4a34'), (.5 - tint) * .34));
  const ramp = [cdark(cx[0], .25), cx[0], cmix(cx[0], cx[1], .7), cmix(cx[1], cx[2], .4), cx[2], cmix(cx[2], cx[3], .6), SN ? cx[3] : clight(cx[3], .08), SN ? cx[3] : clight(cx[3], .2)], ember = hexc('#c8501e'), bare = t.bare || t.burnt;
  const Z = new Float32Array(S * S), NX = new Float32Array(S * S), NY = new Float32Array(S * S);
  if (!t.conifer) {
    const L = [[0, 0, .74, .12]]; for (let i = 0; i < 5; i++) { const a = (i + hash2(sx, i, 322) * .7) / 5 * TAU; L.push([Math.cos(a) * .5, Math.sin(a) * .5, .5 + hash2(i, sy, 323) * .14, 0]); }
    for (let i = 0; i < (D > 2 ? 46 : 20); i++) { const a = hash2(sx + i, sy, 331) * TAU, d = Math.sqrt(hash2(sx, sy + i, 332)) * .88; L.push([Math.cos(a) * d, Math.sin(a) * d, (D > 2 ? .13 : .18) + hash2(i, sx + sy, 333) * .09, .62 * Math.sqrt(1 - d * d * .9)]); }
    for (const [lx, ly, q, up] of L) for (let y = Math.max(0, Math.floor(c0 + (ly - q) * R)); y < Math.min(S, c0 + (ly + q) * R + 1); y++) for (let x = Math.max(0, Math.floor(c0 + (lx - q) * R)); x < Math.min(S, c0 + (lx + q) * R + 1); x++) { const dx = (x + .5 - c0) / R - lx, dy = (y + .5 - c0) / R - ly, w = q * q - dx * dx - dy * dy; if (w <= 0) continue; const v = Math.sqrt(w) + up, i = y * S + x; if (v > Z[i]) { Z[i] = v; NX[i] = dx / q; NY[i] = dy / q; } }
  }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = (x + .5 - c0) / R, dy = (y + .5 - c0) / R, h = hash2(x + sx, y + sy, 324); let l;
    if (t.conifer) { const d = Math.hypot(dx, dy), arm = Math.cos(Math.atan2(dy, dx) * 7 + tint * 6), tw = Math.abs(((d * (D > 2 ? 9 : 6) + arm * .8) % 1 + 1) % 1 - .5); if (d > .92 + arm * .16 + (h - .5) * .12 || (t.burnt && h > .72)) continue; l = -(dx * .62 + dy * .7) * .9 + arm * .22 + (1 - d) * .3 + (tw - .25) * .9 - (d > .75 ? .15 : 0); }
    else { const z = Z[y * S + x]; if (!z || (bare && h > .5)) continue; l = -(NX[y * S + x] * .42 + dx * .55) * .62 - (NY[y * S + x] * .42 + dy * .55) * .7 + z * .22; }
    tp.set(x, y, t.burnt && h > .28 && h < .29 ? ember : ramp[clamp(Math.floor((l + (h - .5) * .22) * 4.2 + 3.4), 0, 7)]);
  }
  tp.outline(calpha(cdark(cx[0], .5), 215)); if (C.size > 160) C.delete(C.keys().next().value); e = { tp, S }; C.set(key, e); return e;
}
// ------------------------------ marks on the ground, close up ------------------------------
/* a hole with its far wall in the sun, a broken rim of thrown earth, clods and rays round it: crater in 06_fx.js at a finer grain */
function hdCrater(cx, cy, r, sd) {
  if (!HD.on) return; const D = HD.md, R = Math.ceil(r * 1.8), bx = Math.floor(cx - R), by = Math.floor(cy - R), W = (R * 2 + 2) * D, P = new Float32Array(W * W * 4), K = CRATER_C;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const i = bx + (x + .5) / D - cx - .5, j = by + (y + .5) / D - cy - .5, gx = bx * D + x, gy = by * D + y, n = (vnoise(gx * .7 / D, gy * .7 / D, 71) - .5) * .22, d = Math.hypot(i, j * 1.15) / r + n, h = hash2(gx, gy, 72), h2 = hash2(gx >> 1, gy >> 1, 73), sl = (i + j) / (Math.hypot(i, j) || 1) + (h - .5) * .7; let c = null;
    if (d < .34) c = h2 < .6 ? K[0] : K[1]; else if (d < .6) c = sl > .4 ? K[3] : sl > .1 ? K[1] : K[0]; else if (d < .82) c = sl < -.25 ? K[2] : h2 < .5 ? K[1] : K[3];
    else if (d < 1.8) { const ray = Math.sin(Math.atan2(j, i) * 7 + sd) * .5 + .5; if ((h2 * .6 + h * .4) < (1.8 - d) * .55 * (ray + .3)) c = h > .85 ? K[3] : K[4]; }
    if (c) { const o = (y * W + x) * 4; P[o] = c[0] * c[3]; P[o + 1] = c[1] * c[3]; P[o + 2] = c[2] * c[3]; P[o + 3] = c[3]; }
  }
  HD.lay(cx, cy, R + 2, c => FX.stamp(bx, by, W, W, P, c));
}
function hdScorch(cx, cy, r) {   // soot thick in the middle, thinning to a ragged edge
  if (!HD.on) return; const D = HD.md, R = Math.ceil(r) + 1, bx = Math.floor(cx - R), by = Math.floor(cy - R), W = (R * 2 + 2) * D, P = new Float32Array(W * W * 4), K = SCORCH_C;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const i = bx + (x + .5) / D - cx, j = by + (y + .5) / D - cy, gx = bx * D + x, gy = by * D + y, d = Math.hypot(i, j / .8) / r + (vnoise(gx * .5 / D, gy * .5 / D, 74) - .5) * .5; if (d > 1) continue;
    const h = hash2(gx, gy, 75), a = Math.min(.8, (1 - d) * 1.3) * (.7 + h * .3); if (a < .05) continue; const c = h < .6 ? K[0] : K[1], o = (y * W + x) * 4; P[o] = c[0] * a; P[o + 1] = c[1] * a; P[o + 2] = c[2] * a; P[o + 3] = a;
  }
  HD.lay(cx, cy, R + 2, c => FX.stamp(bx, by, W, W, P, c));
}
/* one step of a track: a belt with its cleat lying across it, or a plain tyre line */
function hdTrack(c, x, y, w, ang, wheeled) {
  if (wheeled) { c.fillRect(x, y, .75, .75); return; } const a = c.globalAlpha, nx = -Math.sin(ang), ny = Math.cos(ang); c.fillRect(x, y, w, w); c.globalAlpha = a * .7;
  for (let k = 0; k < w * 4; k++) c.fillRect(hdSnap(x + w / 2 + nx * (k / 4 - w / 2)), hdSnap(y + w / 2 + ny * (k / 4 - w / 2)), .25, .25); c.globalAlpha = a;
}
