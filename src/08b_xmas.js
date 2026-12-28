// ---------------------------------------------------------------------------
// CHRISTMAS (James, 23 Dec): from Christmas Eve to Boxing Day, by the player's own clock, the title screen becomes a snowy night
// on the border: an Abrams crew round a fire, the village and its church below them, a decorated fir, a watchtower
// across the wire. The music is MIDWINTER (05ca). Add ?xmas to the address to see it on any other day
// (window.__XMAS = true or false forces it, for the tests).
// Pixel art painted at 640x360 and shown at double size, like the map. Drawing only: patterns come from hash2, and
// nothing here may call Math.random or fxRand (the battle takes its dice from those).
// ---------------------------------------------------------------------------
const XMAS = {
  on: false, W: 640, H: 360, art: null, cv: null, logo: null, t: 0, lt: 0, FIRE: [203, 279], STAR: [361, 126], LAMP: [118, 160],
  due(now, query) { return window.__XMAS !== undefined ? !!window.__XMAS : /[?&]xmas\b/.test(query) || (now.getMonth() === 11 && now.getDate() >= 24 && now.getDate() <= 26); },
  // true when Christmas has just started or ended, so an open title screen changes over at midnight
  check() {
    const was = this.on, cal = this.due(new Date(), location.search); if (this.pick === cal) this.save(null);   // the calendar agrees again: back to automatic, so a choice never outlives its season
    this.on = window.__XMAS === undefined && this.pick !== null ? this.pick : cal; return was !== this.on;
  },
  // the player's own choice on the title's VERSION panel (09h_options.js); null = by the calendar. The open title changes over on its next frame
  pick: (() => { try { const v = localStorage.getItem('fuldagap86_xmas'); return v === null ? null : v === '1'; } catch (e) { return null; } })(),
  save(v) { this.pick = v; try { if (v === null) localStorage.removeItem('fuldagap86_xmas'); else localStorage.setItem('fuldagap86_xmas', v ? '1' : '0'); } catch (e) { } },
  choose(on) { this.save(on); },
  // the menus that show the scene; a briefing keeps the map it is about
  scr(sc) { return this.on && (sc === 'title' || sc === 'select' || sc === 'about'); },
};
XMAS.check();

// ------------------------------ painting ------------------------------
/* night light: colours lose their warmth and go blue; f adds firelight, m a cold edge of starlight */
function xmLight(c, f, m) {
  const r = cR(c), g = cG(c), b = cB(c);
  return rgba(r * .36 + 7 + r * f * 1.15 + m * 84, g * .47 + 10 + g * f * .66 + m * 98, b * .67 + 17 + b * f * .2 + m * 120, cA(c));
}
const xmDith = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
function xmFir(pm, x, yb, h, seed, R, snow, G0, G1) {
  const tiers = Math.max(3, Math.round(h / (h > 60 ? 14 : 11))), th = h / tiers, dk = hexc(G0), md = hexc(G1), wh = hexc(snow);
  pm.rect(x - Math.max(1, h >> 5), yb - 2, Math.max(2, h >> 4), 4, hexc('#2a1c18'));
  for (let y = 0; y < h; y++) {
    const q = y / h, tq = (y % th) / th, w = Math.max(.6, R * (q * .78 + .1) * (.5 + .62 * tq));
    for (let dx = -Math.ceil(w); dx <= Math.ceil(w); dx++) {
      const edge = w - Math.abs(dx) + (hash2(x + dx, y, seed) - .5) * 2.4; if (edge < 0) continue;
      const droop = Math.abs(dx) / (w + 1) * th * .4, tt = ((y - droop) % th + th) % th / th;   // boughs hang lower at the tips
      let c = hash2(x + dx, y, seed + 1) < .42 - dx / w * .25 ? md : dk;
      if (tt < .02 + vnoise((x + dx) / 5, Math.floor(y / th) * 3, seed + 2) * .5 + (hash2(x + dx, y, seed + 3) - .5) * .08 && q > .03) c = dx < w * .35 ? wh : cmix(wh, dk, .34);
      pm.set(x + dx, yb - h + y, c);
    }
  }
}
// a half-timbered house, gable or long side on, with snow on the roof and somebody at home
function xmHouse(pm, glow, x, yb, w, h, rh, seed, gable) {
  const wall = hexc(['#5c6078', '#666078', '#545e74', '#6a6274'][seed & 3]), beam = hexc('#231f30'), sn = hexc('#a9bfe2'), sn2 = hexc('#7f98c4'), eave = hexc('#1a1c30');
  pm.rect(x, yb - h, w, h, wall);
  for (let i = 0; i <= w; i += Math.max(5, Math.round(w / 4))) pm.rect(Math.min(x + i, x + w - 1), yb - h, 1, h, beam);
  pm.rect(x, yb - (h >> 1) - 1, w, 1, beam); pm.rect(x, yb - 1, w, 1, hexc('#8ea6cf'));
  if (gable) {
    const cx = x + w / 2;
    for (let y = 0; y <= rh; y++) {
      const hw = (w / 2 + 2) * y / rh;
      for (let xx = Math.round(cx - hw); xx <= Math.round(cx + hw); xx++) { const e = hw - Math.abs(xx + .5 - cx); pm.set(xx, yb - h - rh + y, e < 2.4 ? (xx < cx ? sn : sn2) : e < 3.4 ? eave : (Math.round(xx - cx) === 0 || y === rh - 2) ? beam : wall); }
    }
  } else for (let y = 0; y < rh; y++) { const o = Math.round((rh - y) * .5); for (let xx = x - 2 + o; xx < x + w + 2 - o; xx++) pm.set(xx, yb - h - rh + y, y === rh - 1 ? eave : hash2(xx, y, seed) < .07 ? sn2 : y > rh * .55 && xmDith(xx, y) > .55 ? sn2 : sn); }
  const cx = x + Math.round(w * (gable ? .72 : .3)); pm.rect(cx, yb - h - rh - 2, 3, 6, hexc('#3a2c38')); pm.rect(cx, yb - h - rh - 3, 3, 1, sn);
  for (let yy = yb - h + 2; yy < yb - 3; yy += 6) for (let xx = x + 3; xx < x + w - 3; xx += 6) if (hash2(xx, yy, seed + 5) < .66) { pm.rect(xx, yy, 2, 3, hexc(hash2(xx, yy, 77) < .7 ? '#ffcf6e' : '#ff9d4c')); glow.push([xx + 1, yy + 1, 9, .3]); }
  if (gable && hash2(seed, 3, 9) < .8) pm.rect(x + (w >> 1) - 1, yb - h - 4, 2, 2, hexc('#ffcf6e'));
  return [cx + 1, yb - h - rh - 4];
}
function xmChurch(pm, glow, x, y) {
  const st = hexc('#626a88'), sl = hexc('#7f8cb0'), sd = hexc('#3e4566'), sn = hexc('#b4c8e8'), s2 = hexc('#86a0cc'), dk = hexc('#1b1e34'), wn = hexc('#ffd27a'), gold = hexc('#d8c890'), mx = x + 7.5;
  // nave, with stained glass
  pm.rect(x + 13, y - 18, 36, 18, st);
  for (let k = 0; k < 13; k++) { const o = Math.round((12 - k) * .4); pm.rect(x + 12 + o, y - 31 + k, 38 - o * 2, 1, k === 12 ? dk : k > 7 ? s2 : sn); }
  for (let k = 0; k < 4; k++) {
    const w = x + 18 + k * 8; pm.rect(w, y - 13, 3, 9, wn); pm.set(w + 1, y - 14, wn); pm.set(w + 1, y - 10, hexc('#d8503a')); pm.set(w, y - 8, hexc('#5a8ae0')); pm.set(w + 2, y - 7, hexc('#d8503a')); pm.set(w + 1, y - 5, hexc('#5a8ae0'));
    pm.rect(w + 5, y - 15, 1, 15, sd); glow.push([w + 1, y - 9, 13, .34]);
  }
  // tower, belfry, door
  pm.rect(x, y - 44, 15, 44, st); pm.rect(x, y - 44, 2, 44, sl); pm.rect(x + 12, y - 44, 3, 44, sd); for (const k of [30, 14]) pm.rect(x - 1, y - k, 17, 1, sn);
  /* the clock is drawn over this each frame: XMAS.clock */
  pm.rect(x + 4, y - 40, 2, 6, dk); pm.rect(x + 9, y - 40, 2, 6, dk); pm.rect(x + 6, y - 8, 4, 8, hexc('#ffb95a')); pm.rect(x + 7, y - 9, 2, 1, hexc('#ffb95a')); glow.push([x + 8, y - 3, 17, .5]);
  // spire
  for (let k = 0; k < 34; k++) { const hw = 8.6 * Math.pow(k / 34, 1.15); for (let xx = Math.round(mx - hw); xx < Math.round(mx + hw + .4); xx++) pm.set(xx, y - 78 + k, xx < mx - hw * .25 ? sn : xx < mx + hw * .3 ? hexc('#4a5478') : dk); }
  pm.rect(x + 7, y - 86, 1, 9, gold); pm.rect(x + 5, y - 84, 5, 1, gold); XMAS.STAR = [mx, 121];
}
function xmScene() {
  const W = XMAS.W, H = XMAS.H, HZ = 206, sky = new PM(W, H), mid = new PM(W, H), glow = [], smoke = [];
  // ---- the sky: deep blue down to a cold paleness over the hills, a dust of stars and the Milky Way
  const ramp = ['#04070f', '#060b18', '#091226', '#0d1a36', '#132447', '#1b3058', '#274069', '#38527b', '#4f6a90', '#6b84a4'].map(c => hexc(c));
  for (let y = 0; y < HZ + 6; y++) for (let x = 0; x < W; x++) {
    const near = 1 - clamp(Math.abs(x - 361) / 330, 0, 1), f = clamp(Math.pow(y / HZ, 1.5) * (8.1 + near * .9), 0, 8.99), i = Math.floor(f); let c = ramp[i + (f - i > xmDith(x, y) ? 1 : 0)];
    const mw = 1 - Math.abs(y - (150 - x * .24)) / 34; if (mw > 0) { const n = fbm(x / 26, y / 15, 5, 3) * mw; if (n > .34 + xmDith(x, y) * .3) c = clight(c, .07); }
    const s = hash2(x, y, 41); if (s < .0045 * (1 - y / HZ) + (mw > 0 ? .0035 * mw : 0)) c = cmix(c, hexc(hash2(x, y, 42) < .2 ? '#ffe2c0' : '#cfe0ff'), .3 + hash2(x, y, 43) * .55);
    sky.d[y * W + x] = c;
  }
  // ---- three ridges, each nearer one darker in its woods and brighter in its snow
  const far = x => 190 - 22 * (vnoise(x / 120, 61, 61) * 1.5 + vnoise(x / 36, 61, 62) * .4 - .8), wire = x => 198 - 9 * Math.sin((x - 20) / 105) + 3 * Math.sin(x / 31), low = x => 216 - 7 * Math.sin((x + 90) / 90);
  for (let x = 0; x < W; x++) {
    const a = Math.round(far(x)), b = Math.round(wire(x)), c = Math.round(low(x));
    for (let y = a; y < b; y++) mid.set(x, y, fbm(x / 22, y / 8, 71, 2) > .5 - (y < a + 3 ? .05 : 0) ? hexc(xmDith(x, y) > .5 ? '#22335a' : '#1c2b4e') : hexc(xmDith(x, y) > .4 ? '#4c668f' : '#446089'));
    if (fbm(x / 22, a / 8, 71, 2) > .46 && hash2(x, 1, 72) < .7) mid.rect(x, a - 1 - Math.floor(hash2(x, 2, 72) * 3), 1, 4, hexc('#1c2b4e'));
    for (let y = b; y < c; y++) mid.set(x, y, hexc(xmDith(x, y) > (y - b) / 30 ? '#7892bf' : '#6480ae'));
    for (let y = c; y < H; y++) { const n = fbm(x / 40, y / 9, 81, 2); mid.set(x, y, hexc(n + (xmDith(x, y) - .5) * .12 > .52 ? '#8ba5d0' : y > c + 30 ? '#6d88b8' : '#7b96c4')); }
  }
  for (let i = 0; i < 90; i++) {
    const x = Math.floor(hash2(i, 1, 91) * W); if (Math.abs(x - 118) < 12 || (x > 150 && hash2(i >> 3, 5, 91) < .35)) continue;
    const h = 7 + Math.floor(hash2(i, 3, 91) * 7); xmFir(mid, x, Math.round(wire(x)) + 2 + Math.floor(hash2(i, 2, 91) * 8), h, i, h * .36, '#6f88b6', '#15213f', '#1d2c50');
  }
  // ---- the wire: mesh fence, lamps, and the watchtower on the far side of it
  { const dk = hexc('#1a2542');
    for (let x = 0; x < 290; x++) {
      const y = Math.round(wire(x)) + 5;
      if (x % 6 === 0) mid.rect(x, y - 7, 1, 8, dk); else { mid.set(x, y - 6, dk); mid.set(x, y - 1, dk); if ((x + y) % 2) mid.set(x, y - 5, hexc('#4a628e')); if (x % 2) mid.set(x, y - 3, hexc('#30446e')); }
      if (x % 48 === 22) { mid.rect(x, y - 13, 1, 14, dk); mid.rect(x, y - 13, 4, 1, dk); mid.set(x + 3, y - 12, hexc('#fff2c8')); glow.push([x + 3, y - 11, 13, .34]); }
    } }
  { const x = 118, y = Math.round(wire(118)) - 1, cc = hexc('#39496e'), cl = hexc('#5d74a2'), dk = hexc('#141d36');
    mid.rect(x - 2, y - 25, 5, 27, cc); mid.rect(x - 2, y - 25, 1, 27, cl); mid.rect(x + 2, y - 25, 1, 27, dk); for (let k = 0; k < 5; k++) mid.rect(x - 2, y - 20 + k * 5, 5, 1, dk);
    mid.rect(x - 6, y - 33, 13, 9, cc); mid.rect(x - 6, y - 33, 1, 9, cl); mid.rect(x + 5, y - 33, 2, 9, dk); mid.rect(x - 5, y - 31, 11, 3, hexc('#ffbe5a')); for (const k of [-2, 2]) mid.rect(x + k, y - 31, 1, 3, dk);
    mid.rect(x - 7, y - 35, 15, 2, hexc('#a9bfe2')); mid.rect(x - 1, y - 38, 3, 3, dk); mid.rect(x + 5, y - 44, 1, 9, dk); glow.push([x, y - 30, 16, .4]); XMAS.LAMP = [x + .5, y - 37]; }
  // ---- water like a stone: the river winds out of the hills, frozen
  const ice = [hexc('#35548a'), hexc('#2d4a7e')];
  for (let y = 219; y < 290; y++) {
    const q = (y - 219) / 60, cx = 470 + Math.sin(q * 4.6) * 74 + q * 120, w = 3 + q * q * 34;
    for (let x = Math.floor(cx - w); x < cx + w; x++) {
      const e = w - Math.abs(x + .5 - cx); mid.set(x, y, e < 1.2 ? hexc('#c2d3ee') : hash2(x >> 3, y, 95) < .16 ? hexc('#7f9fcc') : ice[xmDith(x, y) > .5 ? 0 : 1]);
      if (e > 3 && ((x * .7 + y * 2.3 + 6 * Math.sin(x / 7)) % 37 + 37) % 37 < .9) mid.set(x, y, hexc('#93b0d8'));   // cracks
    }
  }
  // ---- the village, back to front, and its church
  const V = [[300, 221, 17, 8, 7, 3, 1], [322, 219, 21, 8, 7, 4, 0], [402, 219, 19, 8, 7, 9, 1], [425, 221, 24, 9, 7, 6, 0], [505, 224, 20, 9, 8, 13, 1], [530, 226, 26, 10, 8, 2, 0], [283, 233, 24, 11, 9, 8, 0], [313, 236, 20, 12, 11, 17, 1], [395, 234, 27, 12, 9, 12, 0], [560, 236, 23, 13, 11, 21, 1], [425, 243, 22, 13, 12, 5, 1], [586, 243, 32, 13, 10, 10, 0]];
  V.forEach((v, i) => { if (i === 6) xmChurch(mid, glow, 340, 231); smoke.push(xmHouse(mid, glow, ...v)); });
  for (const [x, y, h] of [[274, 238, 20], [457, 232, 15], [492, 233, 17], [555, 240, 18], [622, 250, 24], [634, 255, 28], [262, 243, 24]]) xmFir(mid, x, y, h, x, h * .34, '#9db4dc', '#14203c', '#1e2e50');
  xmFir(mid, 381, 250, 23, 5, 8, '#9db4dc', '#14302e', '#1d4238');   // the tree on the village square
  // the lights lie on the ice
  for (const [gx, gy] of glow) if (gy > 214) for (let k = 0; k < 9; k++) { const i = (246 + k * 3 + (gx & 1)) * W + gx; if (ice.includes(mid.d[i])) mid.d[i] = cmix(mid.d[i], hexc('#ffc878'), .5 - k * .04); }
  return Object.assign({ sky: sky.canvas(), mid: mid.canvas(), glow, smoke: smoke.filter((s, i) => i % 2 === 0) }, xmCamp());
}
// ------------------------------ the camp in the foreground ------------------------------
/* everything here is painted in its daylight colours first, then lit twice: once by the stars alone, once by the fire
   too. The flicker is the second picture fading in and out over the first */
function xmCamp() {
  const W = XMAS.W, H = XMAS.H, [fx, fy] = XMAS.FIRE, gnd = new PM(W, H), ob = new PM(W, H), top = x => 263 + 9 * Math.sin((x - 60) / 88) + 3 * Math.sin(x / 23) + (x > 480 ? (x - 480) * .03 : 0);
  // ---- snow: drifts, the tank's ruts, footprints
  const s0 = hexc('#e4ecf6'), s1 = hexc('#c6d3e6'), s2 = hexc('#a8b9d4');
  for (let x = 0; x < W; x++) for (let y = Math.round(top(x)); y < H; y++) { const n = fbm(x / 46 + y / 30, y / 11, 101, 3) + (xmDith(x, y) - .5) * .13; gnd.set(x, y, hash2(x, y, 102) < .012 ? hexc('#ffffff') : y - top(x) < 2 ? hexc('#f6faff') : n > .56 ? s0 : n > .42 ? s1 : s2); }
  for (const [yy, w] of [[293, 3], [301, 4]]) for (let x = 0; x < 146; x++) for (let k = 0; k < w; k++) gnd.set(x, yy + k + Math.round(Math.sin(x / 38) * 1.5), k === 0 ? s2 : (x + k) % 4 < 2 ? hexc('#7886a2') : hexc('#95a4bf'));
  for (const [x0, y0, x1, y1] of [[170, 304, 330, 326], [236, 300, 452, 318], [470, 322, 545, 306], [120, 318, 196, 300]]) {
    const n = Math.floor(dist(x0, y0, x1, y1) / 7);
    for (let i = 0; i < n; i++) { const x = Math.round(lerp(x0, x1, i / n)), y = Math.round(lerp(y0, y1, i / n) + (i % 2) * 3 + Math.sin(i * .9) * 2); gnd.rect(x, y, 3, 1, hexc('#8797b4')); gnd.rect(x, y + 1, 3, 1, s2); }
  }
  gnd.ell(fx, fy + 14, 21, 5, (x, y) => hash2(x, y, 103) < .5 ? hexc('#8a8a90') : hexc('#6a645e'));   // melted slush round the drum
  xmTank(ob, 20, 296);
  // ---- the oil-drum brazier
  { const x = fx - 6, y = fy;
    for (let i = 0; i < 12; i++) for (let j = 0; j < 16; j++) ob.set(x + i, y + j, cmix(hexc(hash2(i >> 1, j >> 1, 104) < .5 ? '#7a4a2e' : '#5a3a2a'), hexc('#1a1210'), Math.abs(i - 4) / 13));
    for (const j of [0, 5, 10, 15]) ob.rect(x, y + j, 12, 1, hexc('#8a6044')); }
  // ---- crates, a jerrycan, sandbags by the sentry
  const crate = (x, y, w, h) => { ob.rect(x, y - h, w, h, (i, j) => (j - y) % 4 === 0 ? hexc('#3a3f28') : hexc('#6a7046')); ob.rect(x, y - h, w, 1, hexc('#e8f0fa')); ob.rect(x + 3, y - h + 3, w - 7, 1, hexc('#d8c860')); };
  crate(238, 296, 15, 9); crate(154, 295, 13, 8); ob.rect(156, 278, 8, 9, hexc('#5a6238')); ob.line(157, 280, 162, 285, hexc('#3f4628')); ob.rect(156, 277, 8, 1, hexc('#e8f0fa'));
  xmMan(ob, 545, 299, 1, 'guard');
  for (const [i, j] of [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2], [2, 2]]) { const x = 516 + i * 13 + (j % 2) * 6, y = 308 - j * 6; ob.ell(x + 6, y - 3, 7, 3.6, (a, b) => b < y - 5 ? hexc('#f0f6ff') : hexc((a + b) % 5 ? '#8a7c5a' : '#746848')); }
  // ---- the tree they cut and dressed: chemlights, brass link and ration foil, with presents under it
  xmFir(ob, 462, 305, 98, 7, 33, '#eef4fc', '#1d3a26', '#2f5a36'); ob.rect(456, 304, 13, 7, hexc('#6a7046')); ob.rect(455, 303, 15, 1, hexc('#8c945e'));
  for (let k = 0; k < 6; k++) { const w = 6 + k * 4.3; for (let i = 0; i <= w * 2; i++) { const x = Math.round(462 - w + i), y = Math.round(226 + k * 13 + Math.sin(i / (w * 2) * Math.PI) * 4 + i / (w * 2) * 5); if (ob.get(x, y)) ob.set(x, y, hexc(['#c89a3a', '#ffe08a', '#8a6a2a'][i % 3])); } }
  const bulbs = []; for (let k = 0; k < 40; k++) { const q = .12 + .84 * Math.sqrt((k + .5) / 40), y = Math.round(207 + q * 94), x = Math.round(462 + (hash2(k, 1, 105) * 1.5 - .75) * 33 * q * .85); if (ob.get(x, y)) bulbs.push([x, y, k % 4]); }
  for (const [x, y, w, c, r] of [[443, 309, 11, '#a83030', '#f0d890'], [472, 310, 9, '#38568c', '#e8e8f0'], [482, 312, 8, '#3a7a48', '#d84848']]) { ob.rect(x, y - 7, w, 7, hexc(c)); ob.rect(x + (w >> 1), y - 7, 1, 7, hexc(r)); ob.rect(x, y - 4, w, 1, hexc(r)); ob.rect(x + (w >> 1) - 1, y - 9, 3, 2, hexc(r)); }
  // ---- the men
  xmMan(ob, 183, 296, 1, 'warm'); xmMan(ob, 224, 297, -1, 'mug'); xmMan(ob, 245, 296, -1, 'sit'); 
  // ---- dark firs to frame the picture
  for (const [x, y, h, r] of [[-3, 322, 128, 34], [22, 347, 86, 27], [613, 318, 134, 36], [640, 336, 158, 42], [584, 345, 78, 26]]) xmFir(ob, x, y, h, x + 200, r, '#cfdcee', '#14241c', '#21382a');
  // ---- light it: f is firelight, softer behind things and in the long shadows the men throw; m a starlit edge
  const cast = [[183, 296, 5], [224, 297, 5], [245, 296, 9], [160, 295, 7], [100, 296, 45]], cold = new PM(W, H), warm = new PM(W, H);
  for (let y = 180; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, o = ob.d[i], c = o || gnd.d[i]; if (!c) continue; let f, m = 0;
    if (o) {
      const dx = fx - x, dy = fy - 3 - y, d = Math.hypot(dx, dy) || 1, open = !ob.get(x + dx / d * 2.5, y + dy / d * 2.5), open2 = open || !ob.get(x + dx / d * 6, y + dy / d * 6);
      f = 1.15 / (1 + (d / 46) ** 2) * (open ? 1.25 : open2 ? .8 : .42); if (y > 312) f *= .3; if (!ob.get(x - 1, y - 1)) m = .34;
    } else {
      const dx = x - fx, dy = (y - fy - 15) * 2.5, d = Math.hypot(dx, dy); f = .95 / (1 + (d / 52) ** 2);
      for (const [cx, cy, r] of cast) { const ax = cx - fx, ay = (cy - fy - 15) * 2.5, L = Math.hypot(ax, ay); if (d < L || dx * ax + dy * ay < 0) continue; const off = Math.abs(dx * ay - dy * ax) / L, w = r * d / L * .8; if (off < w) f *= clamp(.25 + (off / w) ** 4 * .75 + (d - L) / 260, 0, 1); }
      const tx = (x - 462) / 40, ty = (y - 308) / 11; f += .12 / (1 + tx * tx + ty * ty);
    }
    cold.d[i] = xmLight(c, 0, m); warm.d[i] = xmLight(c, f, m);
  }
  for (const pm of [cold, warm]) for (const [i, j] of [[-4, 7], [0, 8], [3, 7], [-2, 12], [2, 12]]) pm.rect(fx + i, fy + j, 2, 2, hexc('#ff9a34'));   // holes punched in the drum
  return { cold: cold.canvas(), warm: warm.canvas(), bulbs };
}
// an M1 seen from the side, 15 pixels to the metre, snow lying on it and a wreath on the turret
function xmTank(pm, X, Y) {
  const cam = (x, y) => { const n = vnoise(x / 13, y / 7, 111) + (hash2(x, y, 112) - .5) * .06; return hexc(n > .64 ? '#2e2f28' : n > .42 ? '#66743f' : '#6e5638'); }, sh = k => (x, y) => cdark(cam(x, y), k), lit = (x, y) => clight(cam(x, y), .2);
  const blk = hexc('#1c1c1c'), rub = hexc('#2c2a28'), stl = hexc('#77746c'), sn = hexc('#f2f7ff'), red = hexc('#e83828');
  const P = (pts, c) => pm.poly(pts.map(([x, y]) => [X + x, Y + y]), c), R = (x, y, w, h, c) => pm.rect(X + x, Y + y, w, h, c), snow = (x0, x1, y, s) => { for (let x = x0; x < x1; x++) { const h = 1 + (vnoise(x / 5, s, 113) > .45 ? 1 : 0); R(x, y(x) - h, 1, h, sn); } };
  // tracks and running gear
  P([[4, -13], [10, -17], [108, -17], [115, -12], [104, 0], [15, 0]], blk); for (let x = 14; x < 105; x += 3) R(x, -1, 2, 1, stl);
  for (let k = 0; k < 5; k++) { pm.line(X + 5 + k * 2, Y - 11 + k * 2, X + 6 + k * 2, Y - 10 + k * 2, stl); pm.line(X + 113 - k * 2, Y - 10 + k * 2, X + 112 - k * 2, Y - 9 + k * 2, stl); }
  for (let k = 0; k < 7; k++) { const cx = X + 19 + k * 13.2, cy = Y - 6; pm.ell(cx, cy, 5.4, 5.4, rub); pm.ell(cx, cy, 4, 4, sh(.15)); pm.ell(cx, cy, 1.6, 1.6, stl); }
  for (const [x, r] of [[9, 4.4], [109, 4]]) { pm.ell(X + x, Y - 11, r, r, sh(.25)); pm.ell(X + x, Y - 11, 1.6, 1.6, stl); }
  // hull: long flat glacis, side skirts in panels, tail lamp and headlamp
  P([[1, -27], [84, -27], [119, -19], [118, -15], [112, -11], [1, -13]], cam); P([[84, -27], [119, -19], [118, -18], [84, -25]], lit); R(1, -27, 2, 13, sh(.45));
  P([[14, -21], [112, -21], [114, -17], [111, -10], [16, -10]], sh(.12)); for (const x of [28, 45, 62, 79, 96]) R(x, -21, 1, 11, sh(.6)); R(14, -21, 99, 1, lit); for (let x = 20; x < 110; x += 17) R(x, -12, 2, 1, sh(.7));
  R(2, -24, 3, 3, hexc('#8a2418')); R(114, -20, 3, 2, hexc('#d8d2b0'));
  // turret, with the crew's kit in the bustle rack
  P([[10, -28], [8, -31], [10, -38], [50, -40], [66, -40], [88, -31], [83, -28]], cam); P([[66, -40], [88, -31], [84, -30], [64, -38]], lit); R(12, -29, 72, 1, sh(.6)); R(33, -38, 1, 9, sh(.4)); R(52, -39, 1, 10, sh(.4));
  R(0, -36, 9, 1, stl); R(0, -31, 9, 1, stl); for (let x = 0; x < 9; x += 3) R(x, -36, 1, 6, stl); pm.ell(X + 4, Y - 37, 4, 2.6, hexc('#5c5a3a')); pm.ell(X + 5, Y - 33, 3.6, 2, hexc('#6e6644'));
  // gun, smoke dischargers, cupola with the fifty, gunner's sight
  R(84, -36, 7, 6, sh(.15)); R(90, -35, 58, 3, cam); R(90, -35, 58, 1, lit); R(90, -33, 58, 1, sh(.5)); R(112, -36, 13, 5, cam); R(112, -36, 13, 1, lit); R(112, -32, 13, 1, sh(.5)); R(146, -36, 3, 5, sh(.3)); R(144, -38, 3, 2, sh(.3));
  for (let k = 0; k < 3; k++) R(70 + k * 3, -34 + k, 2, 3, sh(.65));
  R(38, -43, 12, 3, sh(.1)); R(38, -43, 12, 1, lit); R(48, -47, 1, 4, stl); R(45, -47, 20, 1, blk); R(45, -48, 7, 2, blk); R(59, -43, 6, 3, sh(.3));
  // the commander, up in his hatch with a mug
  R(40, -50, 7, 8, hexc('#5e6640')); R(41, -55, 5, 5, hexc('#dba888')); pm.ell(X + 43.5, Y - 56, 4, 3, hexc('#56603c')); R(40, -54, 2, 3, hexc('#3a4028')); R(46, -49, 4, 2, hexc('#5e6640')); R(50, -51, 3, 3, hexc('#c8c8c0'));
  // aerials, bent a little by the wind
  for (const [x, h] of [[13, 36], [22, 30]]) for (let k = 0; k < h; k++) pm.set(X + x - Math.round((k / h) ** 2 * 5), Y - 39 - k, k > h - 3 ? red : stl);
  // snow where it would lie
  snow(11, 38, x => -38 - Math.round((x - 10) / 20), 1); snow(53, 59, () => -40, 2); snow(2, 10, () => -27, 3); snow(85, 113, x => -27 + Math.round((x - 84) * .23), 4); snow(92, 112, () => -35, 5); snow(112, 125, () => -36, 6); snow(125, 144, () => -35, 7); snow(0, 8, () => -39, 9);
  // the wreath
  for (let a = 0; a < 90; a++) { const q = a / 45 * TAU, r = 3.1 + hash2(a, 1, 114) * 2.3; pm.set(X + 42.5 + Math.cos(q) * r, Y - 34 + Math.sin(q) * r * .92, a % 11 === 0 ? red : hexc(a % 2 ? '#3f9a48' : '#2a6432')); }
  R(41, -30, 3, 2, red); R(40, -29, 1, 3, red); R(44, -29, 1, 3, red);
}
// a trooper in a field jacket, 29 pixels tall in his helmet; d is the way he faces
function xmMan(pm, x, yb, d, pose) {
  const jk = hexc('#66704a'), j2 = hexc('#4a5236'), tr = hexc('#596042'), bt = hexc('#241f1c'), sk = hexc('#e0ae8c'), hl = hexc('#5a6440'), gl = hexc('#2c2a26'), sit = pose === 'sit', u = sit ? 6 : 0;
  const R = (a, b, w, h, c) => pm.rect(d > 0 ? x + a : x - a - w, yb + b, w, h, c);
  if (sit) { R(-3, -10, 8, 4, tr); R(3, -9, 3, 7, tr); R(3, -2, 5, 2, bt); } else { R(-3, -11, 3, 9, j2); R(0, -11, 4, 9, tr); R(-3, -2, 4, 2, bt); R(1, -2, 4, 2, bt); }
  R(-4, -21 + u, 8, 11, jk); R(-4, -21 + u, 2, 11, j2); R(-3, -13 + u, 7, 1, gl); R(1, -19 + u, 2, 2, j2);   // jacket, belt, pocket
  R(-1, -26 + u, 4, 4, sk); R(-2, -25 + u, 1, 3, sk); R(2, -24 + u, 2, 1, sk); R(1, -25 + u, 1, 1, bt); R(-3, -22 + u, 6, 1, pose === 'mug' ? hexc('#b83a30') : j2);   // face; one of them has a red scarf from home
  R(-2, -31 + u, 5, 1, hl); R(-3, -30 + u, 7, 4, hl); R(-4, -28 + u, 5, 4, hl); R(-4, -28 + u, 1, 4, j2); R(-3, -26 + u, 7, 1, j2); R(-2, -31 + u, 3, 1, hexc('#eef4fc'));   // helmet, down over the ears, with a little snow
  if (pose === 'warm') { R(2, -19, 5, 2, jk); R(6, -18, 4, 2, jk); R(10, -18, 2, 2, gl); R(1, -17, 6, 2, j2); R(7, -16, 4, 2, gl); }
  if (pose === 'mug') { R(1, -17, 5, 2, jk); R(5, -20, 2, 4, jk); R(6, -22, 2, 2, gl); R(7, -23, 3, 3, hexc('#c8c8c0')); R(-4, -19, 2, 8, j2); }
  if (sit) { R(1, -11, 5, 2, jk); R(6, -12, 2, 2, gl); R(6, -14, 5, 5, hexc('#f0ead8')); R(7, -12, 3, 1, hexc('#8a8a98')); R(7, -10, 2, 1, hexc('#8a8a98')); }   // a letter
  if (pose === 'guard') { R(0, -18, 5, 2, jk); for (let k = 0; k < 17; k++) R(-2 + Math.round(k * .62), -11 - Math.round(k * .78), 2, k < 5 ? 3 : 2, hexc(k < 5 || (k > 8 && k < 13) ? '#1e1e20' : '#34343a')); R(3, -15, 2, 4, hexc('#1e1e20')); R(4, -17, 2, 2, gl); }
}
// ------------------------------ the moving picture ------------------------------
function xmDraw(c, t) {
  const A = XMAS.art, W = XMAS.W, H = XMAS.H, [fx, fy] = XMAS.FIRE, still = CALM, px = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
  const lamp = (x, y, r, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(.4, `rgba(${col},${a * .35})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
  const mode = m => { c.globalCompositeOperation = m ? 'lighter' : 'source-over'; };
  c.globalAlpha = 1; mode(0); c.imageSmoothingEnabled = false; c.drawImage(A.sky, 0, 0);
  for (let i = 0; i < 46; i++) { const a = .45 + .55 * Math.sin(t * (.7 + hash2(i, 3, 121) * 1.7) + i * 2.4); if (a > .05) { c.globalAlpha = a; px(hash2(i, 1, 121) * W, hash2(i, 2, 121) ** 1.4 * 165, 1, 1, i % 7 ? '#dce8ff' : '#ffe6c4'); } }
  c.globalAlpha = 1;
  // an unidentified contact with eight legs in the air crosses the stars every minute and a half
  { const q = XMAS.SLEIGH(t);
    if (q < 26) {
      const x = W + 40 - q / 26 * (W + 90), y = 146 - Math.sin(q / 26 * Math.PI) * 26, ink = '#03060e';
      for (let k = 0; k < 4; k++) { const ax = x + k * 6, ay = y + Math.sin(q * 2 + k * .7), s = Math.floor(q * 7 + k) % 2; px(ax, ay, 4, 2, ink); px(ax - 1, ay - 2, 2, 2, ink); px(ax, ay + 2, 1, s ? 2 : 1, ink); px(ax + 3, ay + 2, 1, s ? 1 : 2, ink); }
      px(x + 23, y + 1, 5, 1, ink); px(x + 28, y - 1, 8, 4, ink); px(x + 27, y + 4, 10, 1, ink); px(x + 34, y - 4, 3, 4, ink); px(x + 30, y - 4, 3, 4, ink); px(x + 31, y - 6, 2, 2, '#8a2a28'); if (Math.floor(t * 2) % 3) px(x - 2, y - 1, 1, 1, '#ff4030');
    } }
  // the star over the church
  { const p = 1 + .16 * Math.sin(t * 1.3), x = Math.floor(XMAS.STAR[0]), y = XMAS.STAR[1]; mode(1); lamp(x + .5, y + .5, 46 * p, '150,190,255', .5); lamp(x + .5, y + .5, 13, '255,246,220', .8);
    for (const [dx, dy, L] of [[1, 0, 9], [-1, 0, 9], [0, -1, 9], [0, 1, 18]]) for (let k = 1; k < L * p; k++) { c.globalAlpha = (1 - k / (L * p)) ** 1.3; px(x + dx * k, y + dy * k, 1, 1, '#e6f0ff'); }
    c.globalAlpha = 1; mode(0); px(x - 1, y - 1, 3, 3, '#ffffff'); }
  c.drawImage(A.mid, 0, 0);
  // the searchlight, going slowly over the wire, and the glow of the windows
  mode(1);
  if (!XMAS.dark(t)) { const [lx, ly] = XMAS.LAMP, a = .3 + Math.sin(t * .17) * .46, L = 300, g = c.createLinearGradient(lx, ly, lx + Math.cos(a) * L, ly + Math.sin(a) * L);
    g.addColorStop(0, 'rgba(210,230,255,.42)'); g.addColorStop(.25, 'rgba(180,210,255,.15)'); g.addColorStop(1, 'rgba(160,200,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx + Math.cos(a - .045) * L, ly + Math.sin(a - .045) * L); c.lineTo(lx + Math.cos(a + .045) * L, ly + Math.sin(a + .045) * L); c.fill(); lamp(lx, ly, 9, '230,240,255', .9); }
  for (const [x, y, r, a] of A.glow) lamp(x, y, r, '255,176,84', a * .62);
  mode(0);
  // chimney smoke going straight up in the frost, then leaning
  A.smoke.forEach(([x, y], i) => { for (let k = 0; k < 9; k++) { const q = (t * .055 + k / 9 + i * .37) % 1, r = 1 + Math.round(q * 3); c.globalAlpha = .3 * (1 - q) * Math.min(1, q * 8); px(x + q * q * 15 + Math.sin(q * 9 + i) * 1.4 - r / 2, y - q * 34, r, r, '#b4c4e0'); } });
  c.globalAlpha = 1;
  // the tree on the square; its lights, like those on the soldiers' tree, step on with every beat of the carol
  const beat = Math.floor(MIDWINTER.beat() ?? t * MIDWINTER.BPM / 60), COL = ['255,80,60', '255,206,96', '90,170,255', '110,235,120'];
  for (let k = 0; k < 9; k++) px(381 + Math.round(Math.sin(k * 2.3) * k * .7), 231 + k * 2, 1, 1, still || (k + beat) % 3 ? ['#ff6a50', '#ffd870', '#8ac0ff'][k % 3] : '#4a4a50');
  px(381, 226, 1, 2, '#fff0a8'); mode(1); lamp(381, 238, 15, '255,200,110', .3); mode(0);
  // the camp, by starlight and then by the fire
  const fl = still ? .86 : .8 + .13 * vnoise(t * 5, 1, 131) + .1 * (vnoise(t * 13, 2, 131) - .5);
  c.drawImage(A.cold, 0, 0); c.globalAlpha = fl; c.drawImage(A.warm, 0, 0); c.globalAlpha = 1;
  for (let i = -5; i <= 5; i++) { const h = (13 - Math.abs(i) * 1.5) * (.45 + .85 * vnoise(i * .55 + 9, t * (still ? 2 : 5) + Math.abs(i) * .2, 132)), sw = vnoise(t * 2, 5, 133) * 3 - 1.5; for (let k = 0; k < h; k++) { const q = k / 13; px(fx + i + sw * q * q * 2, fy - k, 1, 1, q + Math.abs(i) * .1 < .28 ? '#fff4b8' : q + Math.abs(i) * .08 < .5 ? '#ffc848' : q < .72 ? '#ff8a2c' : '#d84a1c'); } }
  mode(1); lamp(fx, fy - 4, 62, '255,140,50', .42 * fl); lamp(fx, fy - 5, 18, '255,200,110', .5 * fl); mode(0);
  for (let i = 0; i < 16; i++) { const q = (t * (.22 + hash2(i, 1, 134) * .2) + hash2(i, 2, 134)) % 1; c.globalAlpha = 1 - q; px(fx + (hash2(i, 3, 134) - .5) * 9 + Math.sin(q * 7 + i) * 5 * q + q * 9, fy - 8 - q * (34 + hash2(i, 4, 134) * 30), 1, 1, q < .5 ? '#ffc860' : '#ff7a30'); }
  c.globalAlpha = 1;
  // their tree
  A.bulbs.forEach(([x, y, k], i) => { const on = still || (i * 3 + beat) % 5 !== 0; px(x, y, 2, 2, on ? `rgb(${COL[k]})` : '#3a4436'); if (on) { px(x, y, 1, 1, '#fff6e0'); mode(1); lamp(x + 1, y + 1, 7, COL[k], .42); mode(0); } });
  for (const [a, b, w, h] of [[0, -4, 2, 10], [-4, -1, 10, 2], [-2, -2, 6, 5]]) px(461 + a, 204 + b, w, h, '#ffe27a');
  px(461, 203, 2, 3, '#fffbe0'); mode(1); lamp(462, 204, 20, '255,216,120', .5); mode(0);
  // breath, and steam off the mugs
  for (const [x, y, d, ph] of [[188, 274, 1, 0], [219, 275, -1, 1.7], [239, 281, -1, 2.9], [551, 277, 1, .8], [67, 243, 1, 2.2]]) { const q = ((t + ph) % 3.6) / 1.5; if (q < 1) for (let k = 0; k < 4; k++) { c.globalAlpha = .36 * (1 - q); px(x + d * (q * 9 + k * 1.6), y - q * 3 - (k % 2), 2, 2, '#dbe6fa'); } }
  for (const [x, y] of [[215, 272], [71, 243]]) for (let k = 0; k < 3; k++) { const q = (t * .5 + k / 3) % 1; c.globalAlpha = .3 * (1 - q); px(x + Math.sin(q * 6 + k) * 1.5, y - q * 9, 1, 2, '#e8eefa'); }
  // snow, in three depths
  const k = AU.LITE ? .55 : 1; c.fillStyle = '#eef4ff';
  for (const [n, sz, v, a, s] of [[110, 1, 13, .5, 1], [80, 1, 22, .85, 2], [26, 2, 34, .8, 3]]) {
    c.globalAlpha = a;
    for (let i = 0; i < n * k; i++) { const y = (hash2(i, s, 141) * H + t * v * (.8 + hash2(i, s, 142) * .4)) % (H + 4) - 2, x = (((hash2(i, s, 143) * W + t * v * .35 + Math.sin(t * .8 + i) * 5) % W) + W) % W; c.fillRect(Math.round(x), Math.round(y), sz, sz); }
  }
  c.globalAlpha = 1;
}
XMAS.scene = function () {
  const now = performance.now(); this.t += Math.min(.05, (now - (this.lt || now)) / 1000); this.lt = now;
  if (!this.art) { this.art = xmScene(); this.cv = mkCanvas(this.W, this.H); }
  xmDraw(this.cv.getContext('2d'), this.t);
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(this.cv, 0, 0, LW, LH); ctx.restore(); this.clock(new Date());
};
/* the name of the game with snow settled on the letters, painted again once the typeface has arrived */
function xmLogo() {
  const ready = !document.fonts || !document.fonts.check || document.fonts.check(`20px 'Black Ops One'`);
  if (XMAS.logo && XMAS.logo.ready === ready) return XMAS.logo.cv;
  const w = LW, h = 150, name = "FULDA GAP '86", cv = mkCanvas(w, h), x = cv.getContext('2d'); x.font = `100px ${FH}`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(name, w / 2, 84); const d = x.getImageData(0, 0, w, h).data, ink = (i, j) => i >= 0 && i < w && j >= 0 && j < h && d[(j * w + i) * 4 + 3] > 128;
  x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(2,5,14,.9)'; x.fillText(name, w / 2 + 6, 90);
  const g = x.createLinearGradient(0, 40, 0, 128); g.addColorStop(0, '#f4ecd0'); g.addColorStop(.55, '#dccb98'); g.addColorStop(1, '#a58f62'); x.fillStyle = g; x.fillText(name, w / 2, 84);
  for (let i = 0; i < w; i += 2) for (let j = 2; j < h; j += 2) if (ink(i, j) && !ink(i, j - 2)) {
    let gap = 0; while (gap < 16 && j - gap > 0 && !ink(i, j - 2 - gap)) gap += 2; if (gap < 14) continue;   // no room for a drift inside a letter
    let e = 0; while (e < 14 && ink(i - e, j + 4) && ink(i + e, j + 4) && !ink(i - e, j - 8) && !ink(i + e, j - 8)) e += 2;   // rounded off towards the edges
    const n = 2 * Math.round((2 + vnoise(i / 17, j / 40, 151) * 4) * Math.min(1, e / 8 + .2)), low = 2 * Math.round(vnoise(i / 9, j / 40, 152) * 3);
    x.fillStyle = '#f6faff'; x.fillRect(i, j - n, 2, n + low); x.fillStyle = '#a9c0e4'; x.fillRect(i, j + low, 2, 2);
  }
  XMAS.logo = { cv, ready }; return cv;
}
XMAS.title = function () {
  this.scene();
  const g = ctx.createLinearGradient(0, 520, 0, LH); g.addColorStop(0, 'rgba(3,6,16,0)'); g.addColorStop(1, 'rgba(3,6,16,.72)'); ctx.fillStyle = g; ctx.fillRect(0, 520, LW, LH - 520);
  ctx.drawImage(xmLogo(), 0, 0);
  T('HOLD THE LINE', LW / 2, 160, 34, '#ff5a40', 'center', FH, 3);
  T('MERRY CHRISTMAS, 1986', LW / 2, 200, 32, '#ffd970', 'center', FH, 3);
  T(`${GAME_VERSION}  ·  build ${GAME_BUILD}`, LW - 16, 22, 16, '#8ea2c4', 'right', FU, 0);
  this.radioText();
};
