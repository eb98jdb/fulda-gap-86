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
  LV: [2, 4, 8], UP: [1.25, 2.4, 4.9], DOWN: [1.15, 2.2, 4.5], FADE: .4, HOLD: .5,   // zoom at which each level comes in and goes out again, the length of the fade, and the longest a finer level is held back
  warm: 0, wait: null, asked: 0, lack: 0, skip1: false,   // making the next level's pictures before the zoom gets there (see 'the next level')
  frame: 0, left: 0, jobs: [[], [], []], bytes: 0, store: new Set(), v: [null, null], cur: null, old: null, tiles: { 2: new Map(), 4: new Map(), 8: new Map() }, puffs: new Map(), marks: new Map(), late: [], md: 4, crowns: new Map(), over: [],
  cap() { return [72, 40, 28, 20][QUAL.lv] * 1048576; },
  level() {
    if (!this.on) return 1;
    let i = Math.log2(this.D); while (i < 3 && ZOOM >= this.UP[i]) i++; while (i > 0 && ZOOM < this.DOWN[i - 1]) i--;
    if (QUAL.lv >= 3) i = i > 1 ? i - 1 : 0; else if (QUAL.lv >= 1) i = Math.min(i, i > 2 ? 2 : 1);   // a struggling device: two levels, then only close up, where the smaller view costs less than the whole map
    return 1 << i;
  },
  // ---- the store of made pictures: each entry is made by a generator, a slice at a time ----
  get(map, key, make, pri, small) {
    let e = map.get(key);
    if (!e) { e = { v: null, n: 0, map, key, gen: make(), used: this.frame, pri }; map.set(key, e); this.jobs[pri].push(e); }
    e.used = this.frame; if (!e.v && pri < e.pri) { e.pri = pri; this.jobs[pri].push(e); }   // made ahead, and now it is wanted on screen
    if (pri === 2) { if (this.warm) { this.asked++; if (!e.v) this.lack++; } } else if (!e.v && (small && this.left > 0 || this.keeps)) this.run(e, Infinity);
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
  /* making pictures ahead is a choice, not a load: the automatic quality leaves this time out, and it nearly stops while frames are late */
  ready(ms) { const t0 = performance.now(); this.work(ms); this.spare += performance.now() - t0; },
  behind() { return QUAL.iv > 18.5; },
  trim() {
    if (this.bytes <= this.cap()) return; const goal = this.cap() * .75;
    for (const e of [...this.store].sort((a, b) => a.used - b.used)) { if (this.bytes <= goal || e.used >= this.frame - 1) break; this.drop(e); }
  },
  flush() { this.layLate(1e9); for (let i = 0; i < 4; i++) { renderWorld(); this.work(1e9); } renderWorld(); },   // everything in view finished (tests and pictures)
  forget() {   // the graphics driver has thrown every canvas away: make it all again
    for (const e of [...this.store]) this.drop(e); for (const Q of this.jobs) { for (const e of Q) e.map.delete(e.key); Q.length = 0; }
    this.bytes = 0; this.v = [null, null]; this.cur = this.old = null; this.marks.clear(); this.puffs.clear(); this.crowns.clear(); NK.clear(); CROWNS.clear(); HD.pics.clear(); BAKED = new WeakMap(); STREAK.clear();
  },
  // ---- the next level ----
  /* While a level is on screen the drawing code asks, every few frames, for the same pictures at the level a zoom would
     bring in next (HD.warm). They are made in what is left of a frame, so most are ready when the zoom gets there.
     Only at full quality: a struggling device has no time to spare. */
  next() { const D = this.D; return !this.on || QUAL.lv || SCREEN !== 'play' || QUAL.work > 9 ? 0 : D === 1 ? 2 : D === 2 ? (ZOOM > 1.7 ? 4 : 0) : D === 4 ? (ZOOM < 3 ? 2 : ZOOM > 3.5 ? 8 : 0) : ZOOM < 5.8 ? 4 : 0; },
  near(x, y) { const X = camX() / 2, Y = camY() / 2; return x > X - 8 && y > Y - 8 && x < X + vw() / 2 + 8 && y < Y + vh() / 2 + 8; },
  /* how soon a missing picture is wanted: 0 when it is on screen, 2 when the drawing code reaches past the edge (it draws
     the whole map). x and y are its middle, s its size, in whatever frame the context is in */
  first(c, x, y, s) {
    const V = this.cur; if (!V || c !== V.cx || c !== this.c) return 0; const m = c.getTransform(), X = m.a * x + m.c * y + m.e, Y = m.b * x + m.d * y + m.f, r = s * Math.hypot(m.a, m.b) * .75;
    return X > -r && Y > -r && X < V.w * V.D + r && Y < V.h * V.D + r ? 0 : 2;
  },
  /* the level to draw now: a finer one waits for the last fade to end and for most of its pictures, but never longer than HOLD */
  step(live) {
    const D = this.level(), now = performance.now(); if (!live || D <= this.D || QUAL.lv || SCREEN !== 'play') { this.wait = null; return D; }
    const up = this.D * 2; if (!this.wait || this.wait.D !== up) this.wait = { D: up, t: now, n: 0 };
    const W = this.wait, late = now - W.t > this.HOLD * 1000, ready = W.n++ > 0 && this.lack <= this.asked * .1;
    if (!late && (!ready || this.old && now - this.old.t < this.FADE * 1000)) return this.D;
    this.wait = null; return up;
  },
  /* what the zoom would bring in next: the ground, and a canvas to draw on */
  prepare(D) {
    for (const q of [0, 1]) if (!this.v[q]) { hdView(q, 2, 1, 1); return; }   // one a frame
    if (D < this.D) { this.ahead(D, camX() / 2, camY() / 2, vw() / 2, vh() / 2); return; }
    const k = D === 2 ? 1 : Math.min(1, ZOOM / this.UP[D >> 2]), w = vw() / 2 * k, h = vh() / 2 * k; this.ahead(D, camX() / 2 + (vw() / 2 - w) / 2, camY() / 2 + (vh() / 2 - h) / 2, w, h);
  },
  // ---- the ground ----
  begin() { this.over = []; this.hard = null; this.skip = new Uint8Array(PW * PH); this.hedge = new Uint8Array(PW * PH); this.bales = []; this.poles = []; this.wires = []; },
  terrain(pm, trees, TH, map) { Object.assign(this, map); this.bare = pm.d.slice(); this.trees = trees; this.TH = TH; this.SN = TH.snow; this.poppies = TH === THEMES.summer; this.border = TH.border.map(h => hexc(h)); this.dropGround(); this.crowns.clear(); },
  dropGround() { for (const D of HD.LV) for (const e of [...this.tiles[D].values()]) this.drop(e); },
  snap(pm) { this.before = pm.d.slice(); if (!this.hard || this.hard.length !== pm.d.length) this.hard = new Uint8Array(pm.d.length); },
  keep(pm) { const a = this.before, H = this.hard; for (let k = 0; k < a.length; k++) if (a[k] !== pm.d[k]) H[k] = 1; this.before = null; },   // built things (rails, fences, slabs, poles) keep their lines: no scatter over them
  veil(pm) { const a = this.before; for (let k = 0; k < a.length; k++) if (a[k] !== pm.d[k]) this.skip[k] = 1; this.before = null; },   // small things drawn afresh close up: their pixels are left out of the ground's colour
  clean() { this.marks.clear(); this.late.length = 0; this.half = null; this.md = QUAL.lv >= 1 ? 2 : 4; for (const D of HD.LV) for (const e of [...this.tiles[D].values()]) if (e.touched) this.drop(e); },
  touch(x, y, r) {   // a tree has burnt or come down: repaint the ground round it (art pixels)
    for (const D of HD.LV) { const T = TILE[D]; for (const e of [...this.tiles[D].values()]) { const [tx, ty] = e.at; if ((tx + 1) * T < x - r || tx * T > x + r || (ty + 1) * T < y - r || ty * T > y + r) continue;
      if (!e.v || e.used < this.frame - 2) { this.drop(e); continue; } e.touched = true; e.gen = tileGen(tx, ty, D); this.jobs[1].push(e); } }
  },
  tile(tx, ty, D, pri) {
    const M = this.tiles[D], key = ty * 1024 + tx; let e = M.get(key); if (e && e.v) { e.used = this.frame; return e.v; }
    const v = this.get(M, key, () => tileGen(tx, ty, D), pri); M.get(key).at = [tx, ty]; return v;
  },
  ground(c, di) {
    const V = this.cur, D = this.D, T = TILE[D], X0 = Math.max(0, Math.floor(V.x0 / T)), Y0 = Math.max(0, Math.floor(V.y0 / T)), X1 = Math.min(Math.ceil(PW / T), Math.ceil((V.x0 + V.w) / T)), Y1 = Math.min(Math.ceil(PH / T), Math.ceil((V.y0 + V.h) / T));
    for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) { const t = this.tile(x, y, D, 1);
      if (t) di.call(c, t, x * T, y * T, T, T); else { const w = Math.min(T, PW - x * T), h = Math.min(T, PH - y * T); di.call(c, FX.decal, x * T, y * T, w, h, x * T, y * T, w, h); } }
    if (this.marks.size) { const M = 64; c.imageSmoothingEnabled = D !== this.md; for (let y = Math.max(0, Math.floor(V.y0 / M)); y * M < V.y0 + V.h; y++) for (let x = Math.max(0, Math.floor(V.x0 / M)); x * M < V.x0 + V.w; x++) { const m = this.marks.get(y * 1024 + x); if (m) di.call(c, m.canvas, x * M, y * M, M, M); } c.imageSmoothingEnabled = false; }
  },
  ahead(D, x0, y0, w, h) {   // the ground just outside the view, or for the next level in
    const T = TILE[D]; for (let y = Math.max(0, Math.floor(y0 / T)); y * T < Math.min(PH, y0 + h); y++) for (let x = Math.max(0, Math.floor(x0 / T)); x * T < Math.min(PW, x0 + w); x++) { const e = this.tiles[D].get(y * 1024 + x); if (this.warm && e && e.v) this.asked++; this.tile(x, y, D, 2); }
  },
  /* whatever is painted on the ground for good (craters, scorch, tracks, wrecks) goes through here: f(c) draws it once on
     the ordinary ground and once more, finer, on see-through sheets laid over the close-up ground. x, y and r (its reach) in art pixels */
  mark(x, y, r, f) { if (FX.dctx) f(FX.dctx); this.soon(() => this.lay(x, y, r, f)); },
  /* the finer copies are painted in turn, a few milliseconds a frame: a rocket salvo makes a dozen craters at once, and painting them
     all on the spot held up the frame (iPad slowdowns, 28 Dec). f must not depend on anything that changes after the call */
  soon(f) { if (!this.on) return; this.late.push(f); if (this.late.length > 600) { this.half = null; lateAll(this.late.shift()); } },   /* nobody drawing (a test game): the oldest is painted now, so the list stays short */
  layLate(ms) { const L = this.late; if (!L.length || !this.on) return; const end = performance.now() + ms + L.length / 20; let i = 0;
    do { const g = this.half || L[i](); this.half = null; if (!g || !g.next) { i++; continue; } do this.half = g.next().done ? null : g; while (this.half && performance.now() < end); if (this.half) break; i++; } while (i < L.length && performance.now() < end); L.splice(0, i); },   /* a large mark (a generator) is worked out over several frames */
  lay(x, y, r, f) {   // the finer copy only
    if (!this.on) return; const M = 64, oc = this.c, od = this.d; this.d = this.md; this.keeps = !!this.cur;   /* it stays for good, so close up its fine picture is made now, even when it lies out of view */
    for (let ty = Math.max(0, Math.floor((y - r) / M)); ty * M < Math.min(PH, y + r + 1); ty++) for (let tx = Math.max(0, Math.floor((x - r) / M)); tx * M < Math.min(PW, x + r + 1); tx++) {
      const k = ty * 1024 + tx; let c = this.marks.get(k);
      if (!c) { c = mkCanvas(M * this.md, M * this.md).getContext('2d'); c.setTransform(this.md, 0, 0, this.md, -tx * M * this.md, -ty * M * this.md); c.imageSmoothingEnabled = false; this.marks.set(k, c); }
      this.c = c; f(c);
    }
    this.c = oc; this.d = od; this.keeps = false;
  },
});
const TILE = { 2: 64, 4: 32, 8: 16 };   // ground tiles, art pixels square: 128 pixels either way
const hdSnap = v => Math.round(v * HD.d) / HD.d;   // to the nearest fine pixel
/* Out of view. The game draws the whole map; close up only a small part of it is seen, and on an iPad every call costs, seen or
   not (iPad Pro slowdowns, 28 Dec: 80 to 90% of the calls close up landed outside the picture). So the picture's context leaves out
   whatever falls beyond its edges, and the drawing helpers ask hdOut(c, x, y, reach) first, which saves the working out as well.
   Both only answer while the context has its plain transform (c.plain): inside a translate or rotate everything is let through.
   A new helper made of many small rectangles should start with hdOut. */
const hdBeyond = (c, x, y, w, h) => { const V = HD.cur; return c.plain && V && c === V.cx && (x + w < V.x0 || y + h < V.y0 || x > V.x0 + V.w || y > V.y0 + V.h) && w >= 0 && h >= 0; };
const hdOut = (c, x, y, r) => { const V = HD.cur; return c.plain === true && V && c === V.cx && (x + r < V.x0 || y + r < V.y0 || x - r > V.x0 + V.w || y - r > V.y0 + V.h); };
function hdGate(cx) {
  const st = [], fill = cx.fillRect, save = cx.save, back = cx.restore; cx.plain = false; cx.anew = () => { st.length = 0; cx.plain = true; };
  cx.save = function () { st.push(this.plain); save.call(this); }; cx.restore = function () { if (st.length) this.plain = st.pop(); back.call(this); };
  for (const k of ['translate', 'rotate', 'scale', 'transform', 'setTransform', 'resetTransform']) { const f = cx[k]; cx[k] = function (...a) { this.plain = false; return f.apply(this, a); }; }
  cx.fillRect = function (x, y, w, h) { if (!hdBeyond(this, x, y, w, h)) fill.call(this, x, y, w, h); };
}
/* the picture canvas for a level: sized for the widest view that level shows, so a pinch does not make a new one every frame */
function hdView(slot, D, w, h) {
  let V = HD.v[slot]; const big = (n, L) => Math.max(n * D, ...HD.LV.map(q => (Math.ceil(L / 2 / HD.DOWN[q >> 2]) + 6) * q)), W = big(w, LW), H = big(h, LH);   // big enough for either level, so a change of level finds it ready
  if (!V || V.cv.width < w * D || V.cv.height < h * D || V.cv.width > W * 2) {
    const cv = mkCanvas(W, H), cx = cv.getContext('2d'), di = cx.drawImage; hdGate(cx);
    cx.drawImage = function (img, ...a) {
      if (img === FX.decal || img === TERRAIN.canvas) { if (this.painted !== HD.frame) { this.painted = HD.frame; HD.ground(this, di); } return; }
      if (a.length > 4) { if (hdBeyond(this, a[4], a[5], a[6], a[7])) return; return di.call(this, img, ...a); }
      if (HD.warm && !img.fine && !(img.soft || img.width > 200) && HD.near(a[0] + 8, a[1] + 8)) hdUp(img, HD.warm, 2);   /* first: the next level may show more than this one */
      const w = a.length === 4 ? a[2] : img.width, h = a.length === 4 ? a[3] : img.height; if (hdBeyond(this, a[0], a[1], w, h)) return;   /* before hdUp, so nothing finer is made of what nobody sees */
      const soft = !img.fine && (img.soft || img.width > 200);
      if (!soft) return di.call(this, img.fine ? img : hdUp(img, HD.d, img.up && img.up.get(HD.d)?.v ? 0 : HD.first(this, a[0] + w / 2, a[1] + h / 2, Math.max(w, h))), a[0], a[1], w, h);
      this.imageSmoothingEnabled = true; di.call(this, img, a[0], a[1], w, h); this.imageSmoothingEnabled = false;
    };
    V = HD.v[slot] = { cv, cx, slot };
  }
  V.D = D; V.w = w; V.h = h; return V;
}
/* the ordinary picture, noting the plain pictures in it so the next level's can be made */
function paintWarm() {
  const di = pc.drawImage; pc.drawImage = function (img, ...a) {
    if (HD.skip1) HD.skip1 = false; else if (a.length <= 4 && img !== FX.decal && img !== TERRAIN.canvas && !img.fine && !img.soft && img.width <= 200 && HD.near(a[0] + img.width / 2, a[1] + img.height / 2)) hdUp(img, HD.warm, 2);
    return di.call(this, img, ...a);
  };
  try { paintWorld(); } finally { delete pc.drawImage; HD.skip1 = false; }
}
/* live: called by the game's own loop, where a finer level may wait a moment for its pictures */
function renderWorld(live) { try { renderScene(live); } finally { HD.live = false; } }   /* a picture asked for between frames is always the right one, never the nearest heading at hand */
function renderScene(live) {
  const D = HD.step(live); HD.frame++; HD.live = live; HD.spare = 0; HD.layLate(3); const nx = live ? HD.next() : 0, ask = nx && (HD.wait || HD.frame % 6 === 0);
  if (D !== HD.D) {   // the last picture stays on top for a moment and fades
    const V = HD.cur; HD.old = SCREEN === 'play' ? (V ? { cv: V.cv, x0: V.x0, y0: V.y0, D: V.D, slot: V.slot, washed: V.washed, t: performance.now() } : { cv: pbuf, x0: 0, y0: 0, D: 1, slot: -1, washed: pbuf.washed, t: performance.now() }) : null; HD.D = D;
  }
  if (HD.old && performance.now() - HD.old.t > HD.FADE * 1000) HD.old = null;
  if (D === 1) { HD.cur = null; HD.c = null; HD.left = 0;
    if (ask) { HD.warm = nx; HD.asked = HD.lack = 0; try { paintWarm(); HD.prepare(nx); } finally { HD.warm = 0; } } else paintWorld();
    if (nx) { HD.ready(HD.wait ? 6 : HD.behind() ? 1 : clamp(9 - QUAL.work, 2, 5)); HD.trim(); } return;
  }
  const x0 = Math.floor(camX() / 2) - 2, y0 = Math.floor(camY() / 2) - 2, w = Math.ceil(vw() / 2) + 5, h = Math.ceil(vh() / 2) + 5, V = HD.cur = hdView(HD.old && HD.old.slot === 0 ? 1 : HD.old && HD.old.slot === 1 ? 0 : HD.cur ? HD.cur.slot : 0, D, w, h), c = V.cx, was = pc;
  V.x0 = x0; V.y0 = y0; HD.left = 5; HD.d = D;
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.fillStyle = '#080906'; c.fillRect(0, 0, w * D, h * D); c.setTransform(D, 0, 0, D, -x0 * D, -y0 * D); c.anew();
  if (ask) { HD.warm = nx; HD.asked = HD.lack = 0; }
  pc = c; HD.c = c; try { paintWorld(); } finally { pc = was; HD.c = null; HD.d = 1; if (ask) HD.prepare(nx); HD.warm = 0; }
  if (HD.jobs[1].length) HD.work(Math.max(3, HD.left)); else { HD.ahead(D, x0 - 24, y0 - 24, w + 48, h + 48); HD.ready(HD.wait ? 5 : HD.behind() ? .5 : Math.min(2, Math.max(.5, HD.left))); }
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
function hdUp(cv, D, pri = 0) {
  if (D > 4 && !cv.hd && cv.width * cv.height > 6400) D = 4;   // a big plain picture has nothing more to show beyond this
  const m = cv.up || (cv.up = new Map()); return HD.get(m, D, function* () {
    if (cv.hd) { const p = relAt(D, () => cv.hd()); yield; return placePic(p, D); }   // it has a finer picture of its own (08d_places.js)
    const w = cv.width, h = cv.height; let d = new Uint32Array(cv.getContext('2d').getImageData(0, 0, w, h).data.buffer), W = w, H = h;
    for (let s = 1; s < D; s *= 2) { d = scale2x(d, W, H); W *= 2; H *= 2; yield; }
    const p = new PM(W, H); p.d.set(d); return { v: p.canvas(), n: W * H * 4 };
  }, pri, true) || cv;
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
function* blockGen(set, p, k, D) { const B = D > 4 ? yield* vxFining(set, p) : vxBaked(set, p); if (D > 4) yield; const f = yield* vxFraming(B, k / set.n * TAU, set.S * D, VX_PPM * D, set.shc, set.shadowOnly); if (D === 2 && set.seen && !set.shadowOnly) seenPaint(f[0], B, k / set.n * TAU, set.S * D, VX_PPM * D, set.seen); return D > 4 ? hdCrop(f, D) : { v: [f[0].canvas(), f[1].canvas()], n: (set.S * D) ** 2 * 8 }; }
/* at the closest level a heading is kept without its empty margins (a ship's is two thirds nothing); at, in art pixels, says where it goes */
function hdCrop(f, D) {
  const W = f[0].w, b = [W, W, 0, 0]; for (const { d } of f) for (let y = 0, o = 0; y < W; y++) for (let x = 0; x < W; x++, o++) if (d[o]) { if (x < b[0]) b[0] = x; if (x > b[2]) b[2] = x; if (y < b[1]) b[1] = y; if (y > b[3]) b[3] = y; }
  if (b[2] < b[0]) b.fill(0); const w = b[2] - b[0] + 1, h = b[3] - b[1] + 1, at = [b[0] / D, b[1] / D, w / D, h / D];
  return { v: f.map(q => { const p = new PM(w, h); for (let y = 0; y < h; y++) p.d.set(q.d.subarray((y + b[1]) * W + b[0], (y + b[1]) * W + b[0] + w), y * w); const cv = p.canvas(); cv.at = at; return cv; }), n: w * h * 8 };
}
const hdLev = (set, D) => D > 4 && !set.vox ? 4 : D;   // a hand-drawn sprite has nothing more to show beyond level 4
const hdFrame = (set, p, k, D0, pri = 0) => { const D = hdLev(set, D0); const m = set.hd || (set.hd = new Map()), key = D * 65536 + p * 256 + k, e = m.get(key); if (e && e.v) { e.used = HD.frame; if (pri === 2) HD.asked++; return e.v; } return HD.get(m, key, () => (set.vox ? blockGen : spriteGen)(set, p, k, D), pri, set.S * D < 200); };
const hdSoon = (set, a, ph, x, y) => { if (HD.near(x, y)) { const n = set.fr.length; hdFrame(set, (((ph | 0) % n) + n) % n, rotIndex(set, a), HD.warm, 2); } };   // this heading at the next level, when there is time
function hdRot(c, set, x, y, a, ph, sh) {
  const S = set.S; if (HD.warm) hdSoon(set, a, ph, x, y); if (hdOut(c, x, y, S / 2 + 16)) return;   // a little beyond the edge, so it is ready as the view moves
  const D = hdLev(set, HD.d), np = set.fr.length, k = rotIndex(set, a), p = (((ph | 0) % np) + np) % np; let f = hdFrame(set, p, k, D, set.hd && set.hd.get(D * 65536 + p * 256 + k)?.v ? 0 : HD.first(c, x, y, S));
  if (!f) for (const q of [1, set.n - 1]) { const e = set.hd.get(D * 65536 + p * 256 + (k + q) % set.n); if (e && e.v) { f = e.v; break; } }   // the next heading round will do for a frame or two
  if (!f) { const q = PICS.heading(set, set.fr, p, k); f = [set.fr[PICS.p][q], set.sh[PICS.p][q]]; }
  const di = c.drawImage, i = f[sh], X = hdSnap(x - S / 2), Y = hdSnap(y - S / 2); i.fine = true; if (i.at) di.call(c, i, X + i.at[0], Y + i.at[1], i.at[2], i.at[3]); else di.call(c, i, X, Y, S, S);
}
function hdLine(c, x0, y0, x1, y1, col) {   // as pline, in fine pixels: two wide at level 2, three at level 4
  const D = HD.d, T = D > 4 ? 5 : D > 2 ? 3 : 2, o = T >> 1; c.fillStyle = col; if (hdOut(c, (x0 + x1) / 2, (y0 + y1) / 2, Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) / 2 + 2)) return;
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
const PUFF8 = 34, puffD = (D, r) => D > 4 && r * 8 > PUFF8 ? 4 : D;   // only the small balls are worth making at the closest level: a big one is soft all over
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
  const D = puffD(HD.d, r), R = puffStep(Math.max(1, Math.round(r * D))), key = col + R + v, e = HD.puffs.get(key), img = e && e.v ? (e.used = HD.frame, e.v) : HD.get(HD.puffs, key, () => puffGen(col, R, v), 0, true);
  if (img) { const s = (R * 2 + 2) / D, soft = D < HD.d; if (soft) c.imageSmoothingEnabled = true; c.drawImage(img, hdSnap(x - s / 2), hdSnap(y - s / 2), s, s); if (soft) c.imageSmoothingEnabled = false; }
  else { const B = BLOB[col], q = clamp(Math.round(r), 1, GFX.RMAX), S = q * 2 + 2; c.drawImage(B.cv, v * B.M, B.oy[q], S, S, hdSnap(x - q - 1), hdSnap(y - q - 1), S, S); }
}
function hdPuffSoon(col, r, v, x, y) {   // for the next level; not counted, as a cloud always needs a few new ones and its plain picture passes for it
  if (!HD.near(x, y)) return; const R = puffStep(Math.max(1, Math.round(r * puffD(HD.warm, r)))), a = HD.asked, l = HD.lack; HD.get(HD.puffs, col + R + v, () => puffGen(col, R, v), 2); HD.asked = a; HD.lack = l;
}
const CHAR = ['#14100c', '#241d18', '#382f28', '#54483c'];
/* a tree without its leaves close to: limbs from the trunk that fork and fork again, thinner each time, lit along the upper left, with snow lying on them */
function twigs(tp, S, R, sx, sy, burnt, P, SN) {
  const lit = burnt ? P[2] : cmix(P[2], P[3], .4), mid = P[1], dk = cdark(P[0], .2), snow = hexc('#eef2f4'), c0 = S / 2, dot = (x, y, w, c, hi) => { const r = w / 2; for (let Y = Math.floor(y - r); Y <= y + r; Y++) for (let X = Math.floor(x - r); X <= x + r; X++) { if (X < 1 || Y < 1 || X >= S - 1 || Y >= S - 1) continue; const d = Math.hypot(X - x, Y - y); if (d > r + .3) continue; tp.set(X, Y, w > 1.6 && X - x + Y - y < -r * .5 ? hi : w > 2 && X - x + Y - y > r * .6 ? dk : c); } };
  const grow = (x, y, a, len, w, lv, id) => {
    const n = Math.max(2, Math.ceil(len)), bend = (hash2(id, sx, 461) - .5) * .7; let X = x, Y = y, A = a; const kids = lv < 4 ? (lv ? 3 : 3) : 0;
    for (let i = 0; i <= n; i++) { const q = i / n; A = a + bend * q + Math.sin(q * 5 + id) * .12; if (Math.hypot(X - c0, Y - c0) > R * 1.02) break; const wt = SN && !burnt && hash2(id, i >> 2, 462) > .42; dot(X, Y, w * (1 - q * .5), wt && w < 2.2 ? snow : mid, wt ? snow : lit); X += Math.cos(A); Y += Math.sin(A);
      for (let k = 1; k <= kids; k++) if (i === Math.round(n * k / (kids + .4))) grow(X, Y, A + (k & 1 ? 1 : -1) * (.45 + hash2(id + k, sy, 463) * .5), len * (.62 - k * .06) * (burnt && lv > 1 ? .5 : 1), Math.max(.7, w * .6), lv + 1, id * 5 + k); }
  };
  for (let k = 0; k < 7; k++) grow(c0, c0, (k + hash2(k, sx + sy, 464) * .6) / 7 * TAU, R * (.8 + hash2(k, sx, 465) * .22), Math.max(2.2, R * .085), 0, k + 1);
  dot(c0, c0, Math.max(4, R * .16), mid, lit);
}
/* a tree's crown: the big clumps of paintTree with leaf clusters over them, or a fir's ragged branches */
function hdTree(t, D, SN) {
  const key = D + '_' + t.x + '_' + t.y + (t.burnt ? 'b' : ''), C = HD.crowns; let e = C.get(key); if (e) return e;
  const R = t.r / 2 * D, S = Math.ceil(R * 2 + 6), tp = new PM(S, S), c0 = S / 2, sx = Math.floor(t.x / 2), sy = Math.floor(t.y / 2), tint = hash2(sx, sy, 321), P = t.burnt ? CHAR.map(h => hexc(h)) : t.pal, cx = P.map(c => SN || t.burnt ? c : tint > .5 ? cmix(c, hexc('#8a8a3a'), (tint - .5) * .3) : cmix(c, hexc('#1e4a34'), (.5 - tint) * .34));
  const ramp = [cdark(cx[0], .25), cx[0], cmix(cx[0], cx[1], .7), cmix(cx[1], cx[2], .4), cx[2], cmix(cx[2], cx[3], .6), SN ? cx[3] : clight(cx[3], .08), SN ? cx[3] : clight(cx[3], .2)], ember = hexc('#c8501e'), bare = t.bare || t.burnt;
  const Z = new Float32Array(S * S), NX = new Float32Array(S * S), NY = new Float32Array(S * S), near = D > 4;
  /* close to, single leaves: one to a cell of the picture, turned its own way, lit or shaded by itself, with a dark gap between */
  const leaf = (x, y) => { const X = x + sx * D, Y = y + sy * D, i = Math.floor(X / 3.4), j = Math.floor(Y / 3.4); let best = 9, v = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const p = hash2(i + a, j + b, 341), q = hash2(i + a, j + b, 342), dx = X - (i + a + .5 + (p - .5) * .8) * 3.4, dy = Y - (j + b + .5 + (q - .5) * .8) * 3.4, w = p * TAU, u = dx * Math.cos(w) + dy * Math.sin(w), n = dy * Math.cos(w) - dx * Math.sin(w), d = u * u / 5.8 + n * n / 2; if (d < best) { best = d; v = (q - .5) * .5 - (dx * .06 + dy * .07); } } return best > 1 ? -.34 : v; };
  if (!t.conifer) {
    const L = [[0, 0, .74, .12]]; for (let i = 0; i < 5; i++) { const a = (i + hash2(sx, i, 322) * .7) / 5 * TAU; L.push([Math.cos(a) * .5, Math.sin(a) * .5, .5 + hash2(i, sy, 323) * .14, 0]); }
    for (let i = 0; i < (D > 2 ? 46 : 20); i++) { const a = hash2(sx + i, sy, 331) * TAU, d = Math.sqrt(hash2(sx, sy + i, 332)) * .88; L.push([Math.cos(a) * d, Math.sin(a) * d, (D > 2 ? .13 : .18) + hash2(i, sx + sy, 333) * .09, .62 * Math.sqrt(1 - d * d * .9)]); }
    for (const [lx, ly, q, up] of L) for (let y = Math.max(0, Math.floor(c0 + (ly - q) * R)); y < Math.min(S, c0 + (ly + q) * R + 1); y++) for (let x = Math.max(0, Math.floor(c0 + (lx - q) * R)); x < Math.min(S, c0 + (lx + q) * R + 1); x++) { const dx = (x + .5 - c0) / R - lx, dy = (y + .5 - c0) / R - ly, w = q * q - dx * dx - dy * dy; if (w <= 0) continue; const v = Math.sqrt(w) + up, i = y * S + x; if (v > Z[i]) { Z[i] = v; NX[i] = dx / q; NY[i] = dy / q; } }
  }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = (x + .5 - c0) / R, dy = (y + .5 - c0) / R, h = hash2(x + sx, y + sy, 324); let l;
    if (t.conifer) { const d = Math.hypot(dx, dy), arm = Math.cos(Math.atan2(dy, dx) * 7 + tint * 6), tw = Math.abs(((d * (D > 2 ? 9 : 6) + arm * .8) % 1 + 1) % 1 - .5), an = Math.atan2(dy, dx); if (d > .92 + arm * .16 + (h - .5) * .12 || (t.burnt && h > .72)) continue; l = -(dx * .62 + dy * .7) * .9 + arm * .22 + (1 - d) * .3 + (tw - .25) * .9 - (d > .75 ? .15 : 0);
      if (near) { l -= .12; for (let q = 1; q < 4; q++) { const rr = .98 - q * .22, n = 9 - q, ph = tint * 9 + q * 1.7, w = (an + ph) / TAU * n, k = Math.floor(w + .5), off = Math.abs(w - k), len = rr * (.8 + .2 * hash2(k + q * 20, sx, 343)); if (d < len * (1 - off * .9)) l = -(dx * .62 + dy * .7) * .8 + q * .15 - off * 1.15 + (d > len * (1 - off * .9) - .05 ? -.16 : 0); else if (d < (len + .07) * (1 - off * .8)) l -= .2; }   // whorl on whorl of boughs, each shading the one below
        l += Math.sin((d * R * .9 + Math.abs(Math.sin(an * 8)) * 3) * 1.5) * .13 + (h - .5) * .14; } }
    else { const z = Z[y * S + x]; if (!z || (bare && (near || h > .5))) continue; l = -(NX[y * S + x] * .42 + dx * .55) * .62 - (NY[y * S + x] * .42 + dy * .55) * .7 + z * .22; if (near && !bare) { const f = leaf(x, y); if (z < .3 && f < -.3) continue; l += f; } }
    tp.set(x, y, t.burnt && h > .28 && h < .29 ? ember : ramp[clamp(Math.floor((l + (h - .5) * .22) * 4.2 + 3.4), 0, 7)]);
  }
  if (near && bare && !t.conifer) twigs(tp, S, R, sx, sy, t.burnt, cx, SN);
  tp.outline(calpha(cdark(cx[0], .5), near ? (bare ? 60 : 150) : 215)); if (C.size > 160) C.delete(C.keys().next().value); e = { tp, S }; C.set(key, e); return e;
}
// ------------------------------ marks on the ground, close up ------------------------------
/* a hole with its far wall in the sun, a broken rim of thrown earth, clods and rays round it: crater in 06_fx.js at a finer grain */
const lateAll = f => { const g = f(); if (g && g.next) while (!g.next().done); };   // a queued mark, all of it now
const hdCrater = (cx, cy, r, sd) => HD.soon(() => hdCraterNow(cx, cy, r, sd)), hdScorch = (cx, cy, r) => HD.soon(() => hdScorchNow(cx, cy, r));
function* hdCraterNow(cx, cy, r, sd) {
  if (!HD.on) return; const D = HD.md, R = Math.ceil(r * 1.8), bx = Math.floor(cx - R), by = Math.floor(cy - R), W = (R * 2 + 2) * D, P = new Float32Array(W * W * 4), K = CRATER_C;
  for (let y = 0, n = 0; y < W; y++, (n += W) > 3000 && (n = 0, yield)) for (let x = 0; x < W; x++) {
    const i = bx + (x + .5) / D - cx - .5, j = by + (y + .5) / D - cy - .5, gx = bx * D + x, gy = by * D + y, n = (vnoise(gx * .7 / D, gy * .7 / D, 71) - .5) * .22, d = Math.hypot(i, j * 1.15) / r + n, h = hash2(gx, gy, 72), h2 = hash2(gx >> 1, gy >> 1, 73), sl = (i + j) / (Math.hypot(i, j) || 1) + (h - .5) * .7; let c = null;
    if (d < .34) c = h2 < .6 ? K[0] : K[1]; else if (d < .6) c = sl > .4 ? K[3] : sl > .1 ? K[1] : K[0]; else if (d < .82) c = sl < -.25 ? K[2] : h2 < .5 ? K[1] : K[3];
    else if (d < 1.8) { const ray = Math.sin(Math.atan2(j, i) * 7 + sd) * .5 + .5; if ((h2 * .6 + h * .4) < (1.8 - d) * .55 * (ray + .3)) c = h > .85 ? K[3] : K[4]; }
    if (c) { const o = (y * W + x) * 4; P[o] = c[0] * c[3]; P[o + 1] = c[1] * c[3]; P[o + 2] = c[2] * c[3]; P[o + 3] = c[3]; }
  }
  HD.lay(cx, cy, R + 2, c => FX.stamp(bx, by, W, W, P, c));
}
function* hdScorchNow(cx, cy, r) {   // soot thick in the middle, thinning to a ragged edge
  if (!HD.on) return; const D = HD.md, R = Math.ceil(r) + 1, bx = Math.floor(cx - R), by = Math.floor(cy - R), W = (R * 2 + 2) * D, P = new Float32Array(W * W * 4), K = SCORCH_C;
  for (let y = 0, n = 0; y < W; y++, (n += W) > 3000 && (n = 0, yield)) for (let x = 0; x < W; x++) {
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
