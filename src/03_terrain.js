// ---------------------------------------------------------------------------
// MAP: paths, river, slots, pixel-art terrain pre-render
// ---------------------------------------------------------------------------
const SC = a => a.map(([x, y]) => [x * MS, y * MS]);
// mutable per-level map state (set by loadLevel)
let PATHS = [], RIVERP = null, SLOTS = [], MAP = null, RIVER_K = 1;
const riverD = (x, y) => nearestOnPath(RIVERP, x, y).d / RIVER_K;
// ---- coastline: some northern missions have the sea along the top of the map. COAST.ys holds the waterline's
// y for every logical x; the sea is everything above it. coastD is how far inland a point is (0 at sea), and
// wetD is the nearer of river and sea, for anything that must stay out of the water.
let COAST = null;
function buildCoast(pts) {
  const P = catmull(pts.slice().sort((a, b) => a[0] - b[0]), 10), ys = new Float32Array(WW + 1);
  let j = 0; for (let x = 0; x <= WW; x++) { while (j < P.length - 2 && P[j + 1][0] < x) j++; const a = P[j], b = P[Math.min(P.length - 1, j + 1)], f = b[0] === a[0] ? 0 : clamp((x - a[0]) / (b[0] - a[0]), 0, 1); ys[x] = lerp(a[1], b[1], f); }
  return { ys };
}
const coastY = x => COAST.ys[clamp(Math.round(x), 0, COAST.ys.length - 1)];
const coastD = (x, y) => COAST ? Math.max(0, y - coastY(x)) : 1e9;
const wetD = (x, y) => Math.min(RIVERP ? riverD(x, y) : 1e9, coastD(x, y));
const inSea = (x, y, m = 0) => !!COAST && y < coastY(x) + m;
function catmull(pts, seg = 8) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(i - 1, 0)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(i + 2, pts.length - 1)];
    for (let k = 0; k < seg; k++) {
      const t = k / seg, t2 = t * t, t3 = t2 * t;
      const f = j => 0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3);
      out.push([f(0), f(1)]);
    }
  }
  out.push(pts[pts.length - 1].slice());
  return out;
}
function mkPath(raw) {
  const pts = catmull(raw, 8), cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]));
  return { pts, cum, len: cum[cum.length - 1] };
}
function pathAt(P, d, out = {}) {
  d = clamp(d, 0, P.len);
  let lo = 0, hi = P.cum.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P.cum[m] <= d) lo = m; else hi = m; }
  const a = P.pts[lo], b = P.pts[hi], sl = P.cum[hi] - P.cum[lo] || 1, t = (d - P.cum[lo]) / sl;
  out.x = lerp(a[0], b[0], t); out.y = lerp(a[1], b[1], t);
  out.ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  out.nx = -Math.sin(out.ang); out.ny = Math.cos(out.ang);
  return out;
}
function nearestOnPath(P, x, y) {
  /* same answer as before, but the best point is kept in plain numbers and one object is made at the end:
     this was the busiest source of garbage in the game (frame-rate review, 1 Dec) */
  let bd = 1e9, bi = -1, bt = 0, bx0 = 0, by0 = 0, bl2 = 1, bdx = 0, bdy = 0;
  const pts = P.pts;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], ax = a[0], ay = a[1], dx = b[0] - ax, dy = b[1] - ay, l2 = dx * dx + dy * dy || 1;
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / l2, 0, 1), px = ax + dx * t, py = ay + dy * t, d = dist(x, y, px, py);
    if (d < bd) { bd = d; bi = i; bt = t; bx0 = px; by0 = py; bl2 = l2; bdx = dx; bdy = dy; }
  }
  if (bi < 0) return { d: 1e9 };
  return { d: bd, x: bx0, y: by0, s: P.cum[bi] + Math.sqrt(bl2) * bt, ang: Math.atan2(bdy, bdx) };
}
function nearestRoad(x, y) {
  let best = null;
  PATHS.forEach((P, i) => { const n = nearestOnPath(P, x, y); n.path = i; if (!best || n.d < best.d) best = n; });
  return best;
}

// distance field helper on the pixel grid (values in pixel units)
function distField(P, maxR) {
  const D = new Float32Array(PW * PH).fill(1e9), S = new Float32Array(PW * PH);
  const pts = P.pts.map(p => [p[0] / 2, p[1] / 2]);
  let acc = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1, l = Math.sqrt(l2);
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - maxR)), x1 = Math.min(PW - 1, Math.ceil(Math.max(ax, bx) + maxR));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by) - maxR)), y1 = Math.min(PH - 1, Math.ceil(Math.max(ay, by) + maxR));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + .5, py = y + .5, t = clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1);
      const d = Math.hypot(px - ax - dx * t, py - ay - dy * t), k = y * PW + x;
      if (d < D[k]) { D[k] = d; S[k] = acc + l * t; }
    }
    acc += l;
  }
  return { D, S };
}

const THEMES = {
  summer: { fields: ['#6e9a3e', '#7aa646', '#86ae4e', '#94b256', '#a6b45e', '#5e8a36', '#b8ae5a', '#7c9e44'], grass: ['#6e9a40', '#5e8a36', '#82aa4c'], plough: '#7a6240', hedge: ['#3a5a26', '#2a461c'], flowers: '#e8d860', treeAutumn: .05, conifer: .3, snow: 0, hay: true, cows: true, verge: ['#8a8a5e', '#6e7048'], bank: ['#6b5a3a', '#54452c'], border: ['#b8a478', '#a8946a'] },
  autumn: { fields: ['#8aa25a', '#9aa860', '#b5a66a', '#7f9a4f', '#a39a5c', '#6e8c46', '#a8925a', '#8c9a52'], grass: ['#7f9a4f', '#6a8a40', '#93ad5c'], plough: '#7a6240', hedge: ['#3f5a2a', '#2f4520'], flowers: '#c8c070', treeAutumn: .32, conifer: .35, snow: 0, hay: true, cows: true, verge: ['#8f8566', '#736a50'], bank: ['#6b5a3a', '#54452c'], border: ['#b8a478', '#a8946a'] },
  heath: { fields: ['#8a7a5a', '#7a6a58', '#94845e', '#6e6450', '#9a8a6a', '#7c6e5e'], grass: ['#7a7454', '#6a6448', '#8a8460'], plough: '#6a5238', hedge: ['#4a4a2e', '#38381f'], flowers: '#9a6a8a', treeAutumn: .2, conifer: .5, snow: 0, hay: false, cows: true, verge: ['#8a8060', '#6e6650'], bank: ['#6b5a3a', '#54452c'], border: ['#b8a478', '#a8946a'] },
  // a January thaw: sodden fields with the last snow lying in drifts and hollows, bare woods, rivers still iced at the edges
  thaw: { fields: ['#6e7a56', '#7a8060', '#5e6a48', '#857a5a', '#6a7452', '#7c7058'], grass: ['#6a7650', '#5a6644', '#7a845c'], plough: '#5a4630', hedge: ['#3a4030', '#2c3224'], flowers: '#a8a890', treeAutumn: 0, conifer: .5, snow: 0, ice: 1, patch: .4, bare: true, hay: false, cows: false, verge: ['#7a7a66', '#5e5e50'], bank: ['#5e5038', '#4a3e2c'], border: ['#b0aa98', '#9a9484'] },
  winter: { fields: ['#e6eaec', '#dde3e7', '#eef1f2', '#d6dde2', '#e2e6e4', '#d0d8de'], grass: ['#e2e7ea', '#d2dae0', '#eef2f3'], plough: '#5a4a3a', hedge: ['#4a5446', '#353e34'], flowers: '#9aa48a', treeAutumn: 0, conifer: .62, snow: 1, hay: false, cows: false, verge: ['#c8ccce', '#aeb4b6'], bank: ['#b8bec2', '#9aa2a8'], border: ['#e8ecee', '#d4dade'] },
};
const TERRAIN = { canvas: null, water: [], roadD: null, riverD: null, chimneys: [], puddles: [], pastures: [], perches: [], windmill: null };
const railY = px => Math.round(PH - 14 + 3 * Math.sin(px / 37));
/* mark the map pixels inside one field with its number, looking only at the box round it. Asking every pixel about every field
   took over a second, and the game stood still while a mission opened (James, 23 Dec) */
function paintField(fid, f, i) {
  const ca = Math.cos(f.a), sa = Math.sin(f.a), hw = f.w / 2, hh = f.h / 2, ex = Math.abs(ca) * hw + Math.abs(sa) * hh, ey = Math.abs(sa) * hw + Math.abs(ca) * hh;
  const x0 = Math.max(0, Math.floor((f.x - ex) / 2) - 1), x1 = Math.min(PW - 1, Math.ceil((f.x + ex) / 2) + 1), y0 = Math.max(0, Math.floor((f.y - ey) / 2) - 1), y1 = Math.min(PH - 1, Math.ceil((f.y + ey) / 2) + 1);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const dx = x * 2 + 1 - f.x, dy = y * 2 + 1 - f.y;
    if (Math.abs(dx * ca + dy * sa) < hw && Math.abs(-dx * sa + dy * ca) < hh) fid[y * PW + x] = i;
  }
}
function buildTerrain() {
  const rng = mulberry(1985 + MAPSEED); HD.begin();
  const TH = THEMES[MAP.theme] || THEMES.autumn, SN = TH.snow, ICE = SN || TH.ice, PATCH = TH.patch || 0, snowP1 = hexc('#e6eaec'), snowP2 = hexc('#d2d9de'), slush = hexc('#a8aca0');
  Object.assign(TERRAIN, { water: [], chimneys: [], puddles: [], pastures: [], perches: [], windmill: null, lighthouse: null, theme: MAP.theme });
  const roadD = new Float32Array(PW * PH).fill(1e9), roadS = new Float32Array(PW * PH);
  for (const P of PATHS) { const R = distField(P, 16); for (let i = 0; i < roadD.length; i++) if (R.D[i] < roadD[i]) { roadD[i] = R.D[i]; roadS[i] = R.S[i]; } }
  const RV = RIVERP ? distField(RIVERP, 16 * RIVER_K) : { D: new Float32Array(PW * PH).fill(1e9) };
  if (RIVERP && RIVER_K !== 1) for (let i = 0; i < RV.D.length; i++) RV.D[i] /= RIVER_K;   // a broad river: everything measured in 'river widths'
  if (COAST) for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { const k = y * PW + x, s = (y * 2 + 1 - coastY(x * 2 + 1)) / 2; if (s < RV.D[k]) RV.D[k] = Math.max(0, s); }   // the sea counts as water for everything placed on the land
  TERRAIN.roadD = roadD; TERRAIN.riverD = RV.D;
  const rv = RV.D;
  // fields: rotated rectangles in logical coords
  const fieldCols = TH.fields.map(h => hexc(h));
  const fields = [];
  for (let i = 0; i < 118; i++) fields.push({ x: rng() * (WW + 20) - 10, y: rng() * (WH + 20) - 10, w: 70 + rng() * 170, h: 50 + rng() * 120, a: (rng() - .5) * 1.1, c: fieldCols[Math.floor(rng() * fieldCols.length)], fa: rng() * Math.PI, ploughed: rng() < .35, stub: rng() < .3 });
  const fid = new Int16Array(PW * PH).fill(-1);
  fields.forEach((f, i) => paintField(fid, f, i));   // later fields lie on top of earlier ones
  const pm = new PM(PW, PH);
  const grass = hexc(TH.grass[0]), grassD = hexc(TH.grass[1]), grassL = hexc(TH.grass[2]);
  const asph = hexc('#5c5a55'), asphD = hexc('#4f4d48'), asphL = hexc('#6c6a64'), edge = hexc(SN ? '#3e3e3c' : '#3a3a36'), verge = hexc(TH.verge[0]), vergeD = hexc(TH.verge[1]);
  const water = hexc(ICE ? '#6a8ea0' : '#3f6f8a'), waterD = hexc(ICE ? '#56788c' : '#335d76'), waterL = hexc(ICE ? '#a8c4d0' : '#5f8fa8'), bank = hexc(TH.bank[0]), bankD = hexc(TH.bank[1]), reed = hexc(SN ? '#8a8a70' : '#5a7a34');
  const hedge = hexc(TH.hedge[0]), hedgeD = hexc(TH.hedge[1]);
  const deck = hexc('#8c8880'), deckD = hexc('#6e6a62'), rail = hexc('#d0ccc0');
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
    const k = y * PW + x, n = fbm(x * .05, y * .05, 3), h = hash2(x, y, 5);
    let c;
    const f = fid[k];
    if (f >= 0) {
      const F = fields[f]; const base = F.c;
      const proj = x * Math.cos(F.fa) + y * Math.sin(F.fa);
      const stripe = Math.floor(proj) % 3 === 0;
      c = base;
      if (F.ploughed) c = SN ? (stripe ? cmix(base, hexc(TH.plough), .45) : base) : stripe ? cdark(cmix(base, hexc('#7a6240'), .55), .18) : cmix(base, hexc('#8a7048'), .45);
      else if (stripe) c = cdark(base, .1);
      if (F.stub && h > .8) c = SN ? cdark(c, .12) : clight(c, .18);
      if (n > .62) c = cdark(c, .06); else if (n < .35) c = clight(c, .05);
      if (h < .04) c = cdark(c, .2);
      // hedgerow on field edge
      const fr = x < PW - 1 ? fid[k + 1] : f, fd = y < PH - 1 ? fid[k + PW] : f;
      if (fr !== f || fd !== f) c = SN && h > .7 ? hexc('#f4f6f6') : h > .45 ? hedge : hedgeD;
    } else {
      c = n > .6 ? grassD : n < .38 ? grassL : grass;
      if (h < .06) c = cdark(c, SN ? .08 : .18); else if (h > .96) c = hexc(TH.flowers);
    }
    if (PATCH) { const m = fbm(x * .03 + 11, y * .03, 61) + (hash2(x >> 1, y >> 1, 62) - .5) * .05;   // the last snow, lying in drifts
      if (m > 1 - PATCH * .95) c = h > .3 ? snowP1 : snowP2; else if (m > 1 - PATCH * 1.05) c = h > .5 ? slush : cmix(c, slush, .5); }
    // river
    const dw = rv[k];
    if (dw < 7.5) {
      c = dw < 4 ? waterD : water;
      const w = Math.sin(y * .7 + Math.sin(x * .4) * 1.5); if (w > .85 && h > .4) c = waterL;
      if (h > .992) c = hexc('#9fc8d8');
      if (ICE && (dw > 4.5 || fbm(x * .15, y * .15, 21) > .6) && h > .25) c = h > .7 ? hexc('#eef4f6') : hexc('#d4e2e8'); // ice along the banks
      if (dw > 6.5) c = cmix(c, bank, .4);
      if (h > .6 && dw < 7 && dw > 3) TERRAIN.water.push(k);
    } else if (dw < 10.5) { c = h > .7 ? bankD : bank; if (h > .82) c = reed; if (h < .08) c = hexc('#8a7a58'); }
    // road
    const dr = roadD[k];
    if (dr < 12) {
      if (dr < 8.5) {
        c = h < .18 ? asphD : h > .9 ? asphL : asph;
        if (fbm(x * .2, y * .2, 9) > .66) c = cdark(c, .1);
        // tyre ruts
        if (Math.abs(dr - 4.5) < .5 && h > .3) c = cdark(c, .12);
        // dashed centre line
        if (dr < .75 && (Math.floor(roadS[k] / 4) % 2 === 0)) c = hexc('#d8d0a0');
        if (h > .995) c = hexc('#2a2a26'); // pothole
        if (SN) { if (dr > 6.2 && h > .3) c = hexc(h > .7 ? '#e8ecee' : '#bcc2c4'); else if (Math.abs(dr - 4.5) > 1.2 && dr < 6.2 && h > .85) c = hexc('#9a9ea0'); }
      } else if (dr < 10) c = edge;
      else c = h > .5 ? verge : vergeD;
      // bridge over river
      if (dw < 12 && dr < 10.5) {
        if (dr < 8.5) c = (Math.floor(roadS[k]) % 3 === 0) ? deckD : deck;
        else c = (Math.floor(roadS[k]) % 3 === 0) ? hexc('#4a4844') : rail;
      }
    }
    pm.d[k] = c;
  }
  // ----- the sea and its beach, painted over whatever the land pass put there --------------------------
  if (COAST) {
    const deep = SN ? [hexc('#466676'), hexc('#4e6e7c'), hexc('#5a7a88')] : ICE ? [hexc('#2a5460'), hexc('#305e68'), hexc('#3a6a72')] : [hexc('#24506a'), hexc('#2a5a76'), hexc('#336684')];   // the Baltic in January: cold blue-green
    const shal = hexc(SN ? '#6a8a96' : ICE ? '#5a8a8a' : '#4a8296'), floe = hexc('#e2eaec'), floeD = hexc('#c2d0d4'), floeE = hexc('#9ab6bc'), foam = hexc('#e8eef0'), sand = hexc(SN ? '#b4ae9c' : '#cbbb8c'), sandD = hexc(SN ? '#9a9484' : '#ad9e72'), wet = hexc(SN ? '#7e7a6c' : '#8e8260'), dune = hexc(SN ? '#8a8a72' : '#8a8a52'), snowP = hexc('#e8ecee');
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
      const k = y * PW + x, lx = x * 2 + 1, ly = y * 2 + 1, s = coastY(lx) - ly, h = hash2(x, y, 41);
      if (s > 0) {
        const n = fbm(x * .03, y * .06, 5), sw = Math.sin(ly * .55 + Math.sin(lx * .045) * 3 + n * 4);
        let c = deep[n > .58 ? 0 : n > .42 ? 1 : 2];
        if (s < 70) c = cmix(shal, c, clamp(s / 70, 0, 1) ** .7);       // shallows shade into deep water
        if (sw > .92 && h > .35) c = clight(c, .1);                     // swell
        if (h > .996) c = foam;                                          // whitecaps
        if (ICE && s > 10 && s < 120) { const f = fbm(x * .11, y * .11, 71) + (s < 40 ? .04 : 0) - s / 900;   // pack ice breaking up along the shore
          if (f > .7) c = h > .35 ? floe : floeD; else if (f > .68) c = cmix(c, floeE, .6); }
        if (s < 4 || (s < 9 && Math.sin(lx * .09 + ly * .3) > .6 && h > .3)) c = cmix(c, foam, .7);   // surf
        pm.d[k] = c; if (h > .985) TERRAIN.water.push(k);
      } else if (s > -30) {
        const d = -s; let c = d < 5 ? wet : h > .7 ? sandD : sand;
        if (d > 20) c = h > .45 ? dune : cmix(dune, sand, .5);
        if ((SN || (ICE && fbm(x * .05, y * .05, 14) > .5)) && d > 6 && fbm(x * .2, y * .2, 13) > .55) c = h > .5 ? snowP : clight(sand, .2);
        if (h < .02) c = hexc('#6a5e48');                               // driftwood and wrack
        pm.d[k] = c;
      }
    }
    HD.snap(pm);
    // coastal furniture: timber groynes into the surf, old bunkers in the dunes, dune grass, a harbour pier with
    // boats and a lighthouse. Kept clear of roads and of any river mouth.
    const clearAt = (lx, r) => { const px = Math.floor(lx / 2), py = Math.floor((coastY(lx) + 14) / 2); for (let dy = -6; dy <= 10; dy++) { const k = (py + dy) * PW + px; if (k >= 0 && k < roadD.length && roadD[k] * 2 < r) return false; } return !RIVERP || riverD(lx, coastY(lx)) > r + 30; };
    const timber = hexc('#4a3e30'), timberL = hexc('#6a5a44'), conc = hexc(SN ? '#a8aaa6' : '#8e908a'), concD = hexc('#5a5c58');
    const at = lx => [Math.floor(lx / 2), Math.floor(coastY(lx) / 2)];
    const harbourX = clamp(MAP.places.length ? (MAP.places.find(p => LEVELS[LV].at && p[0] === 'near ' + LEVELS[LV].at) || MAP.places[0])[1] : WW * .25, 160, WW - 160), lightX = WW * (harbourX < WW / 2 ? .8 : .22);
    for (let lx = 90 + rng() * 60; lx < WW - 60; lx += 130 + rng() * 60) {   // groynes
      if (Math.abs(lx - harbourX) < 120 || Math.abs(lx - lightX) < 60 || !clearAt(lx, 40)) continue;
      const [px, py] = at(lx); coastPut(px - 2, py - 12, 6, 17, groyneFine); for (let d = -12; d <= 4; d++) { const k = (py + d) * PW + px; if (k < 0) continue; pm.d[k] = d % 3 === 0 ? timberL : timber; if (d < -2 && hash2(px, py + d, 7) > .5) pm.d[k + 1] = hexc('#e8eef0'); }
    }
    for (let i = 0, n = 0; i < 30 && n < 3; i++) {   // bunkers left over from 1945, half sunk in the dunes
      const lx = 120 + rng() * (WW - 240); if (Math.abs(lx - harbourX) < 140 || !clearAt(lx, 50)) continue; n++;
      const px = Math.floor(lx / 2), py = Math.floor((coastY(lx) + 30) / 2);
      for (let y = 0; y < 5; y++) for (let x = 0; x < 8; x++) { const k = (py + y + 1) * PW + px + x + 1; pm.d[k] = cdark(pm.d[k], .3); }
      pm.rect(px, py, 8, 5, conc); pm.rect(px, py, 8, 1, clight(conc, .12)); pm.rect(px + 2, py + 4, 4, 1, concD); if (SN) pm.rect(px + 1, py, 5, 1, hexc('#eef2f4')); coastPut(px, py, 10, 8, R => bunkerFine(R, SN));
    }
    HD.keep(pm);
    for (let i = 0; i < WW * 1.2; i++) { const lx = rng() * WW, d = 18 + rng() * 12, px = Math.floor(lx / 2), py = Math.floor((coastY(lx) + d) / 2), k = py * PW + px; if (roadD[k] * 2 > 24 && rv[k] > 9) pm.d[k] = rng() < .5 ? hexc(SN ? '#8e8e74' : '#9a9a5a') : hexc(SN ? '#6e705c' : '#6e7440'); }   // dune grass
    HD.snap(pm);
    if (clearAt(harbourX, 60)) {   // harbour: a timber pier running out into the bay, boats alongside
      const [px, py] = at(harbourX); coastPut(px - 14, py - 34, 30, 42, R => harbourFine(R, SN));
      for (let d = -30; d <= 3; d++) { pm.rect(px - 2, py + d, 5, 1, d % 4 === 0 ? timberL : hexc('#7a6a52')); pm.set(px - 3, py + d, timber); pm.set(px + 3, py + d, timber); if (SN && hash2(px, py + d, 3) > .5) pm.set(px, py + d, hexc('#e8ecee')); }
      pm.rect(px - 7, py - 32, 15, 3, hexc('#7a6a52')); pm.rect(px - 7, py - 32, 15, 1, timberL);
      const boats = [[-9, -12, '#e8e4d8'], [5, -18, '#c8382a'], [-9, -24, '#3a6ab0'], [5, -8, '#e8e4d8'], [5, -27, '#2a6a4a']];
      for (const [ox, oy, col] of boats) { const bx = px + ox, by = py + oy, C = hexc(col);
        for (let y = 0; y < 8; y++) for (let x = 0; x < 5; x++) { const k = (by + y + 1) * PW + bx + x + 1; pm.d[k] = cdark(pm.d[k], .25); }      // shadow on the water
        pm.rect(bx, by + 1, 4, 6, cdark(C, .3)); pm.rect(bx, by + 2, 4, 4, C); pm.set(bx + 1, by, cdark(C, .3)); pm.set(bx + 2, by, cdark(C, .3));   // pointed bow
        pm.rect(bx + 1, by + 3, 2, 2, hexc('#e8e8e0')); pm.set(bx + 1, by + 3, hexc('#5a6470')); }                                             // wheelhouse
    }
    if (clearAt(lightX, 50)) {   // lighthouse on the point: red and white tower, black lantern gallery, and its long shadow
      const px = Math.floor(lightX / 2), py = Math.floor((coastY(lightX) + 14) / 2);
      for (let i = 1; i < 26; i++) for (let w = -2; w <= 2; w++) { const k = (py + Math.round(i * .45) + w) * PW + px + i; pm.d[k] = cdark(pm.d[k], .32); }   // long shadow of a tall tower
      pm.rect(px + 7, py - 2, 9, 6, hexc('#d8d4c8')); pm.rect(px + 7, py - 2, 9, 2, hexc('#8a3a2a')); pm.rect(px + 7, py - 2, 9, 1, hexc('#a84a34'));          // keeper's cottage, red roof
      pm.ell(px, py, 7, 7, hexc('#b8b4a8')); pm.ell(px, py, 5.5, 5.5, hexc('#f0ece4'));                                                                        // white base and tower
      for (const r of [4.5, 2.5]) pm.ell(px, py, r, r, hexc('#c8382a')); pm.ell(px, py, 3.5, 3.5, hexc('#f0ece4')); pm.ell(px, py, 1.6, 1.6, hexc('#1e1e1e'));       // red bands, black gallery
      pm.set(px, py, hexc('#fff0b0')); pm.set(px - 2, py - 3, hexc('#ffffff'));
      TERRAIN.lighthouse = [px * 2, py * 2]; coastPut(px - 8, py - 8, 34, 22, R => lightFine(R, SN));
    }
    HD.keep(pm);
  }
  // ----- relief: hills and ridges, with the roads and the river running along the valley floors --------
  { const RL = MAP.relief ?? .6, H = new Float32Array(PW * PH);
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { const k = y * PW + x;
      const ridge = 1 - Math.abs(fbm(x * .009, y * .009, 61, 3) * 2 - 1);                 // long ridgelines
      let hh = fbm(x * .016, y * .016, 77, 4) * .65 + ridge * ridge * .55;
      const vd = Math.min(roadD[k] * .8, rv[k]); hh -= .55 * Math.exp(-vd / 34);           // valleys under roads and river
      H[k] = hh * RL * 34; }
    TERRAIN.H = H; TERRAIN.relief = RL;
    const shadeC = hexc(SN ? '#7f90ac' : '#2c3424'), litC = hexc(SN ? '#ffffff' : '#f4ecc0');
    let hmin = 1e9, hmax = -1e9; for (let i = 0; i < H.length; i += 7) { if (H[i] < hmin) hmin = H[i]; if (H[i] > hmax) hmax = H[i]; }
    for (let y = 1; y < PH - 1; y++) for (let x = 1; x < PW - 1; x++) { const k = y * PW + x; if (rv[k] < 7.5) continue;
      const gx = H[k + 1] - H[k - 1], gy = H[k + PW] - H[k - PW];
      let sh = (gx + gy) * .85;                                                           // light from the north-west, like the shadows
      if (roadD[k] < 10) sh *= .45;
      sh = clamp(sh, -.5, .42);
      let c = pm.d[k];
      if (sh > .015) c = cmix(c, shadeC, sh * (SN ? .8 : .7)); else if (sh < -.015) c = cmix(c, litC, -sh * (SN ? .4 : .36));
      const el = (H[k] - hmin) / Math.max(1, hmax - hmin);                                 // high ground paler and drier, valley floors darker and lusher
      if (RL > .3 && roadD[k] >= 10) c = el > .5 ? clight(c, (el - .5) * .26 * RL) : cdark(c, (.5 - el) * .2 * RL);
      // faint stepped contours on the higher hills, like ploughed terraces and field banks following the slope
      if (RL > .45 && roadD[k] >= 12 && el > .35) { const lv = el * 9, fr = lv - Math.floor(lv), gm = Math.hypot(gx, gy); if (fr < .09 * (1 + gm) && gm > .06 && ((x + y) & 1)) c = cdark(c, SN ? .1 : .16); }
      pm.d[k] = c; } }
  // bridge shadow on water
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { const k = y * PW + x; if (rv[k] < 7.5 && roadD[k] >= 10.5 && roadD[k] < 13.5) { const k2 = (y - 2) * PW + x; if (y > 2 && roadD[k2] < 10.5) pm.d[k] = cdark(pm.d[k], .35); } }
  // border strip along the right edge
  const BX = PW - 23; HD.snap(pm);
  if (MAP.border) {
  for (let y = 0; y < PH; y++) for (let x = BX; x < PW; x++) {
    const k = y * PW + x; if (roadD[k] < 10) continue; const h = hash2(x, y, 13);
    let c = (x % 2 === 0) ? hexc(TH.border[0]) : hexc(TH.border[1]); if (h > .9) c = clight(c, .15); if (h < .05) c = cdark(c, .2);
    pm.d[k] = c;
  }
  for (let y = 0; y < PH; y++) { const k = y * PW + BX + 2; if (roadD[k] < 10) continue; pm.d[k] = (y % 6 === 0) ? hexc('#3a3a32') : hexc('#9a9a90'); if (y % 6 === 0) pm.d[k - 1] = cdark(hexc('#9a9a90'), .5); }
  for (let y = 0; y < PH; y += 3) { const k = y * PW + BX + 4; if (roadD[k] > 10) pm.d[k] = hexc('#7a7a70'); }
  // border barriers at road crossings
  const roadY = P => { let b = P.pts[0]; for (const q of P.pts) if (Math.abs(q[0] - (BX + 6) * 2) < Math.abs(b[0] - (BX + 6) * 2)) b = q; return Math.round(b[1] / 2); };
  const crossY = PATHS.map(roadY);
  for (const yy of crossY) { for (let y = yy - 8; y <= yy + 8; y++) { pm.set(BX + 6, y, ((y >> 1) % 2) ? PAL.red : hexc('#f0f0e8')); } pm.rect(BX + 5, yy - 9, 3, 2, hexc('#3a3a32')); }
  const WTY = crossY.length > 1 ? Math.round((crossY[0] + crossY[1]) / 2) - 6 : clamp(crossY[0] + 40, 20, PH - 30);
  if (MAP.igb) {   // Point Alpha: the whole border system, west to east, between the road crossings
    const ditch = hexc('#4a3c28'), wall = hexc('#b0aca2'), slab = hexc('#a09e96'), hole = hexc('#5a5850'), sand = hexc('#d2be92'), rake = hexc('#bca87c'), mown = SN ? hexc('#e8ecec') : hexc('#86a258'), x0 = PW - 88;
    for (let y = 0; y < PH; y++) for (let x = x0; x < BX; x++) {
      const k = y * PW + x; if (roadD[k] < 10) continue; const X = x - x0; let c = pm.d[k];
      if (X >= 3 && X <= 12) c = X === 12 ? wall : X === 11 ? cmix(wall, ditch, .45) : cdark(ditch, (4 - Math.abs(X - 7)) * .09);   // Kfz-Sperrgraben, concrete face on the far side
      else if (X >= 14 && X <= 27) c = (X >= 16 && X <= 18) || (X >= 22 && X <= 24) ? ((y % 3 === 1 && (X === 17 || X === 23)) ? hole : (y % 6 === 0 ? cdark(slab, .12) : slab)) : mown;   // Kolonnenweg: two lines of perforated slabs
      else if (X >= 29 && X <= 40) c = y % 4 === 0 ? rake : sand;   // the raked control strip
      else if (X === 41 || X === 42) c = X === 41 ? (y % 4 === 0 ? hexc('#5a5e62') : hexc('#c4c8cc')) : cdark(sand, .3);   // the metal mesh fence, its posts and shadow
      else if (X >= 43 && X <= 56) c = mown;
      else if (X === 58) c = y % 5 === 0 ? hexc('#4a4e52') : hexc('#9a9ea2');   // signal fence
      pm.d[k] = c;
    }
    for (let y = 4; y < PH; y += 9) { const k = y * PW + x0; if (roadD[k] < 12) continue; for (let d = 0; d < 4; d++) pm.d[k + d * PW] = [hexc('#1a1a1a'), hexc('#c8281e'), hexc('#e8c030'), hexc('#1a1a1a')][d]; }   // the DDR's striped border posts mark the line itself
    for (const yy of crossY) for (let y = yy - 10; y <= yy + 10; y++) { const k = y * PW + x0 + 41; if (k > 0 && k < pm.d.length) pm.d[k] = ((y >> 1) % 2) ? PAL.red : hexc('#f0f0e8'); }   // the gate in the main fence
  } else {
  // watchtower
  const wt = new PM(12, 12); wt.rect(1, 1, 10, 10, hexc('#a8a49a')); wt.rect(2, 2, 8, 8, hexc('#8a867c')); wt.rect(1, 5, 10, 2, hexc('#2a3a44')); wt.set(3, 5, hexc('#c8e4ea')); wt.rect(4, 3, 4, 1, hexc('#6a665c')); finish(wt, .2, .3);
  // shadow then tower
  for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) if (cA(wt.get(x, y))) { const k = (WTY + y + 4) * PW + (BX + 6 + x + 3); if (pm.d[k]) pm.d[k] = cdark(pm.d[k], .35); }
  pm.blit(wt, BX + 6, WTY);
  }
  }

  // ----- railway along the southern edge (the Fulda–Bebra line) --------
  TERRAIN.rail = !PATHS.some(P => P.pts.some(q => q[1] > WH - 70)) && MAP.rail !== false;
  if (TERRAIN.rail) for (let x = 0; x < PW - 24; x++) {
    const yc = railY(x), overWater = rv[yc * PW + x] < 10.5;
    for (let dy = -4; dy <= 4; dy++) {
      const y = yc + dy; if (y < 0 || y >= PH) continue; const k = y * PW + x, h = hash2(x, y, 31);
      let c = pm.d[k];
      if (overWater) { if (Math.abs(dy) === 3) c = hexc('#4a4a46'); else if (Math.abs(dy) === 4) c = cdark(c, .3); else if (x % 2 === 0) c = hexc('#3a3024'); else if (Math.abs(dy) <= 2) c = cdark(c, .4); }
      else if (Math.abs(dy) <= 3) c = SN && h > .55 ? hexc('#dfe3e4') : h < .5 ? hexc('#7a7468') : hexc('#8a8478');
      else if (Math.abs(dy) === 4) c = cmix(c, hexc('#6a6458'), .5);
      if (Math.abs(dy) <= 2 && x % 2 === 0 && !overWater) c = hexc('#4a3a28');
      if (dy === -1 || dy === 1) c = hexc('#c0c0b6');
      if (dy === 0 || dy === 2) { if (!overWater && x % 2) c = cdark(hexc('#7a7468'), .2); }
      pm.d[k] = c;
    }
  }
  // puddles (shown in rain), pasture and perch spots for animals
  for (let i = 0; i < 4000 && TERRAIN.puddles.length < 110; i++) { const x = Math.floor(rng() * PW), y = Math.floor(rng() * PH); if (roadD[y * PW + x] < 7 && roadD[y * PW + x] > 1.5) TERRAIN.puddles.push([x, y, 2 + Math.floor(rng() * 3)]); }
  // ----- objects: houses, trees ----------------------------------------
  const okSpot = (lx, ly, road, river, slot) => {
    const px = Math.floor(lx / 2), py = Math.floor(ly / 2); if (px < 2 || py < 2 || px >= PW - 28 || py >= PH - 2) return false;
    const k = py * PW + px; if (roadD[k] * 2 < road || rv[k] * 2 < river) return false;
    for (const s of SLOTS) if (dist(lx, ly, s[0], s[1]) < slot) return false;
    if (TERRAIN.rail && Math.abs(py - railY(px)) < 7) return false;
    return true;
  };
  const houses = [];
  const villages = MAP.places.map(p => [p[1], p[2]]);
  if (MAP.town) for (const P of PATHS) for (const f of [.45, .6, .75]) { const q = pathAt(P, P.len * f); villages.push([q.x + q.nx * 70, q.y + q.ny * 70], [q.x - q.nx * 70, q.y - q.ny * 70]); }
  for (const [vi, [vx, vy]] of villages.entries()) {
    const n = MAP.town ? 6 + Math.floor(rng() * 4) : 3 + Math.floor(rng() * 3);
    for (let i = 0; i < n; i++) {
      for (let tries = 0; tries < 20; tries++) {
        const hx = vx + (rng() - .5) * 90, hy = vy + (rng() - .5) * 70;
        if (!okSpot(hx, hy, 30, 26, 46)) continue;
        if (houses.some(h => Math.abs(h.x - hx) < 22 && Math.abs(h.y - hy) < 18)) continue;
        houses.push({ x: hx, y: hy, w: 7 + Math.floor(rng() * 4), h: 5 + Math.floor(rng() * 3), c: rng() < .6 ? hexc('#9a3a2a') : hexc('#6a4030'), rot: rng() < .5, snow: SN }); houses[houses.length - 1].vi = vi; break;
      }
    }
  }
  /* buildings are live objects drawn each frame (src/07zt_buildings.js), so shells can damage them (James, 20 Dec).
     The same random numbers are drawn here as when they were painted on, so every map keeps its layout */
  const bldRaw = [];
  for (const H of houses) { const chim = rng() < .5; bldRaw.push({ kind: 'house', x: H.x, y: H.y, w0: H.w, h0: H.h, rot: H.rot, c: H.c, chim, vi: H.vi }); }
  // village church with steeple and churchyard
  for (let i = 0; i < 300; i++) {
    const cp0 = MAP.places[1 % MAP.places.length], lx = cp0[1] + (rng() - .5) * 160, ly = cp0[2] + (rng() - .5) * 120; if (!okSpot(lx, ly, 40, 30, 60) || houses.some(h => dist(h.x, h.y, lx, ly) < 34)) continue;
    bldRaw.push({ kind: 'church', x: lx, y: ly });
    houses.push({ x: lx, y: ly }); break;
  }
  // windmill near Burghaun
  for (let i = 0; i < 300; i++) {
    const wp0 = MAP.places[2 % MAP.places.length], lx = wp0[1] + (rng() - .5) * 200, ly = wp0[2] + (rng() - .5) * 160; if (!okSpot(lx, ly, 46, 34, 64) || houses.some(h => dist(h.x, h.y, lx, ly) < 40)) continue;
    const x = Math.round(lx / 2), y = Math.round(ly / 2);
    bldRaw.push({ kind: 'mill', x: x * 2, y: y * 2 }); TERRAIN.windmill = [x * 2, y * 2]; houses.push({ x: lx, y: ly }); break;
  }
  for (let i = 0; i < 2000 && TH.cows && TERRAIN.pastures.length < 5; i++) { const lx = rng() * (WW - 120) + 40, ly = rng() * (WH - 80) + 40, f = fid[Math.floor(ly / 2) * PW + Math.floor(lx / 2)]; if (f < 0 || fields[f].ploughed || !okSpot(lx, ly, 70, 50, 70) || TERRAIN.pastures.some(p => dist(p[0], p[1], lx, ly) < 300)) continue; TERRAIN.pastures.push([lx, ly]); }
  for (let i = 0; i < 2000 && TERRAIN.perches.length < 7; i++) { const lx = rng() * (WW - 120) + 40, ly = rng() * (WH - 80) + 40; if (!okSpot(lx, ly, 60, 40, 60) || TERRAIN.perches.some(p => dist(p[0], p[1], lx, ly) < 220)) continue; TERRAIN.perches.push([lx, ly]); }
  TERRAIN.houses = houses.map(h => [h.x, h.y]);   /* the old small footprints, for placing the things below; replaced after the trees */
  HD.keep(pm); HD.snap(pm);
  // telegraph poles + wires along the north road
  { const P = PATHS[0], poles = [];
    for (let d = 160; d < P.len - 80; d += 46) { const q = pathAt(P, d), lx = q.x + q.nx * 32, ly = q.y + q.ny * 32; if (okSpot(lx, ly, 24, 22, 42) && !houses.some(h => dist(h.x, h.y, lx, ly) < 16)) poles.push([Math.round(lx / 2), Math.round(ly / 2)]); else poles.push(null); }
    const wire = hexc('#2a2a26');
    HD.poles = poles.filter(q => q); for (let i = 0; i < poles.length - 1; i++) if (poles[i] && poles[i + 1]) HD.wires.push([poles[i], poles[i + 1]]);
    for (let i = 0; i < poles.length - 1; i++) { const a = poles[i], b = poles[i + 1]; if (!a || !b) continue; const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])); for (let k = 0; k <= n; k++) { const x = Math.round(lerp(a[0], b[0], k / n)), y = Math.round(lerp(a[1], b[1], k / n)) - 3 + Math.round(Math.sin(k / n * Math.PI) * 1.2); const kk = y * PW + x; if (kk > 0 && kk < pm.d.length) pm.d[kk] = cmix(pm.d[kk], wire, .55); } }
    for (const q of poles) if (q) { const [x, y] = q; for (let k = 1; k <= 4; k++) { const kk = (y + k) * PW + x + k; if (kk < pm.d.length) pm.d[kk] = cdark(pm.d[kk], .35); } pm.set(x, y, hexc('#4a3420')); pm.set(x, y - 1, hexc('#5a4028')); pm.set(x, y - 2, hexc('#5a4028')); pm.set(x - 1, y - 3, hexc('#3a2a18')); pm.set(x, y - 3, hexc('#3a2a18')); pm.set(x + 1, y - 3, hexc('#3a2a18')); }
  }
  // round hay bales in stubble fields
  for (let i = 0, n = 0; TH.hay && i < 700 && n < 56; i++) {
    const lx = rng() * (WW - 60), ly = rng() * WH, px = Math.floor(lx / 2), py = Math.floor(ly / 2), f = fid[py * PW + px];
    if (f < 0 || !fields[f].stub || !okSpot(lx, ly, 34, 24, 44)) continue; n++;
    for (let k = 0; k < 3; k++) { const x = px + k * 4 + (k % 2), y = py + (k % 2) * 3; HD.bales.push([x + 1.5, y + 1.5]); pm.ell(x + 2.5, y + 2.5, 2, 1.6, (xx, yy) => cdark(pm.get(xx, yy), .35)); pm.ell(x + 1.5, y + 1.5, 1.8, 1.8, hexc('#c8a85a')); pm.set(x + 1, y + 1, hexc('#e6cc84')); pm.set(x + 2, y + 2, hexc('#8a7038')); }
  }
  HD.veil(pm);
  // abandoned civilian cars on the verges: live objects now (CIV.P in src/07j_civ.js) so a shell, a bomb or a tank can
  // wreck them (James, 20 Dec). Same placement and the same random numbers drawn as when they were painted on, so every
  // map's layout is unchanged; full size, the same car the refugees drive.
  TERRAIN.parked = [];
  { const nCol = 5; let placed = 0;
    for (let i = 0; i < 120 && placed < 11; i++) { const P = PATHS[i % PATHS.length], q = pathAt(P, 120 + rng() * (P.len - 300)); if (Math.abs(Math.sin(q.ang)) > .25) continue; const sd = rng() < .5 ? 1 : -1, lx = q.x + q.nx * 24 * sd, ly = q.y + q.ny * 24 * sd; if (!okSpot(lx, ly, 18, 30, 44)) continue; placed++;
      const pal = Math.floor(rng() * nCol), x = Math.round(lx / 2) - 8, y = Math.round(ly / 2) - 5, flip = ((x * 7 + y * 13) & 1) === 1;
      TERRAIN.parked.push({ x: lx, y: ly, ang: flip ? Math.PI : 0, pal }); }
  }
  // trees
  const treePalG = SN ? [['#1a2a1c', '#2a3e2c', '#e4eaee', '#ffffff'], ['#1c2c22', '#2e4232', '#d8e2e8', '#f6f8f8']] : [['#24391a', '#34502a', '#4a6a34', '#64853f'], ['#203418', '#2e4822', '#3e5e2c', '#577a38'], ['#2a3a1c', '#3e5226', '#587034', '#7a9244']];
  const treePalBare = SN ? [['#3a3430', '#5a5048', '#cdd4d8', '#f2f4f4']] : [['#2e2824', '#4a4038', '#62574a', '#7a6e5e'], ['#2a2622', '#423a32', '#5a5044', '#706656']];
  const treePalA = [['#4a2a12', '#7a4618', '#b0701e', '#d8a040'], ['#4a1e14', '#7a2e1c', '#a84a24', '#d47a38'], ['#4a3a14', '#7a6420', '#a88e2c', '#d4bc4a']];
  const trees = [];
  for (let c = 0; c < (MAP.forest ? 118 : MAP.town ? 52 : 68); c++) {
    const cx = rng() * (WW - 60), cy = rng() * WH, cr = 30 + rng() * 70, n = 6 + Math.floor(rng() * 22);
    for (let i = 0; i < n; i++) {
      const a = rng() * TAU, r = Math.sqrt(rng()) * cr, tx = cx + Math.cos(a) * r, ty = cy + Math.sin(a) * r;
      if (!okSpot(tx, ty, 50, 30, 52)) continue;
      if (houses.some(h => dist(h.x, h.y, tx, ty) < 18)) continue;
      const conifer = rng() < TH.conifer, autumn = !conifer && rng() < TH.treeAutumn / (1 - TH.conifer);
      const set = SN || TH.bare ? (conifer ? treePalG : treePalBare) : (autumn ? treePalA : treePalG), pal = set[Math.floor(rng() * set.length)].map(h => hexc(h));
      trees.push({ x: tx / 2, y: ty / 2, r: 2.5 + rng() * 3, pal, conifer, bare: (SN || TH.bare) && !conifer });
    }
  }
  trees.sort((a, b) => a.y - b.y);
  TERRAIN.trees = trees.map(t => ({ x: t.x * 2, y: t.y * 2, r: t.r * 2, burn: 0, bt: 0, burnt: false, emit: 0, pal: t.pal, conifer: t.conifer, bare: t.bare }));   /* the look, for a tree the partisans fell */
  TERRAIN.treeGrid = new Map(); for (const t of TERRAIN.trees) { const k = Math.floor(t.x / 64) + ',' + Math.floor(t.y / 64); if (!TERRAIN.treeGrid.has(k)) TERRAIN.treeGrid.set(k, []); TERRAIN.treeGrid.get(k).push(t); }
  polishGround(pm, roadD, rv, fid, TH); HD.terrain(pm, TERRAIN.trees, TH, { fid, fields, roadS }); paintTrees(pm, trees, SN);   /* 06i_gfx.js */
  layoutBuildings(bldRaw, villages, trees, roadD, rv);   /* its own function: inside this one it pushed buildTerrain past what the JIT will optimise, and maps took twice as long to make */
  // "TO FRANKFURT" sign post at left exit
  const sg = new PM(32, 11); TERRAIN.signText = MAP.exitLabel; sg.rect(1, 0, 30, 8, hexc('#e8e4d8')); sg.rect(2, 1, 28, 6, hexc('#2a5a9a')); sg.rect(10, 8, 2, 3, hexc('#5a5a50')); sg.rect(20, 8, 2, 3, hexc('#5a5a50')); finish(sg, .15, .25);
  // one sign per exit road: on the left edge for westward exits, beside the road where it leaves by the top or bottom
  TERRAIN.signs = [];
  for (const e of exitPoints()) {
    // beside the road a little before it leaves, kept clear of the HUD corners (top-left panels, bottom-left call-ins)
    const P = PATHS[e.path], q = pathAt(P, P.len - (e.end[0] < 60 ? 120 : 300)), side = q.ny > 0 ? 1 : -1;
    const sx = clamp(Math.round(q.x / 2 + q.nx * side * 12) - 16, 4, PW - 34), sy = clamp(Math.round(q.y / 2 + q.ny * side * 12), Math.round(PH * .2), Math.round(PH * .8));
    pm.blit(sg, sx, sy); HD.over.push({ pm: sg, x: sx, y: sy }); TERRAIN.signs.push({ text: e.label, x: (sx + 16) * 2, y: (sy + 4) * 2 });
  }
  TERRAIN.water = TERRAIN.water.filter(k => { const x = k % PW, y = (k / PW) | 0; return roadD[k] >= 10.5 && !(COAST && y * 2 + 1 > coastY(x * 2 + 1) && !(RIVERP && riverD(x * 2 + 1, y * 2 + 1) < 15)); });   // no glints on a bridge or on the sand
  const cv = pm.canvas();
  TERRAIN.canvas = cv; TERRAIN.pm = pm;
  if (typeof FX !== 'undefined' && FX.dctx) { FX.dctx.clearRect(0, 0, FX.decal.width, FX.decal.height); FX.ground(); }   // a new map: fresh ground, no old craters   // the pixels are kept, so a lost canvas comes back in milliseconds instead of a full rebuild
  TERRAIN.sign = TERRAIN.signs.length ? [TERRAIN.signs[0].x, TERRAIN.signs[0].y] : [40, 40];
}

/* true-scale buildings, laid out after the trees (see buildTerrain) */
function layoutBuildings(bldRaw, villages, trees, roadD, rv) {
  /* true scale (James, 20 Dec): a house about 3x the old roof, the church and the windmill to match, laid out again
     round each village with their own random numbers so nothing else on the map moves: the old spots are tried first,
     then others nearby, clear of roads, the river, the railway, positions, trees and each other. W and D are
     half-extents in world units (the full width and depth in canvas pixels) */
  TERRAIN.bld = []; TERRAIN.bldRaw = bldRaw.length; TERRAIN.bldSnow = !!(THEMES[MAP.theme] || THEMES.autumn).snow;
  { const r2 = mulberry(7717 + MAPSEED), ok = (x, y) => { const px = Math.floor(x / 2), py = Math.floor(y / 2); if (px < 2 || py < 2 || px >= PW - 2 || py >= PH - 2) return false; const k = py * PW + px; return roadD[k] >= 14 && rv[k] >= 10 && !(TERRAIN.rail && Math.abs(py - railY(px)) < 9); };   /* the road surface is about 10 px either side of its centre, the verge to 13.5 (James, 20 Dec: never over a road) */
    /* trees in a coarse grid, so each try looks only at its neighbours (map generation stays quick) */
    const TG = new Map(), tk = (cx, cy) => cx * 4096 + cy; for (const t of trees) { const k = tk(Math.floor(t.x / 32), Math.floor(t.y / 32)); if (!TG.has(k)) TG.set(k, []); TG.get(k).push(t); }
    const fits = (b, treesOk) => {   /* cheapest tests first */
      for (const o of TERRAIN.bld) if (Math.abs(b.x - o.x) < b.W + o.W + 12 && Math.abs((b.y + 9) - (o.y + 9)) < b.D + o.D + 22) return false;   /* never overlapping, wall and shadow included */
      for (const sl of SLOTS) if (Math.abs(b.x - sl[0]) < b.W + 50 && Math.abs(b.y - sl[1]) < b.D + 42) return false;
      if (!ok(b.x, b.y)) return false;
      /* the whole drawn area: roof, front wall (10 below) and shadow (8 right and below), checked every 6 */
      for (let x = b.x - b.W; x <= b.x + b.W + 8.01; x += Math.min(6, (2 * b.W + 8) / 4)) for (let y = b.y - b.D; y <= b.y + b.D + 18.01; y += Math.min(6, (2 * b.D + 18) / 4)) if (!ok(x, y)) return false;
      if (!treesOk) { const x0 = Math.floor((b.x / 2 - b.W / 2 - 8) / 32), x1 = Math.floor((b.x / 2 + b.W / 2 + 8) / 32), y0 = Math.floor((b.y / 2 - b.D / 2 - 8) / 32), y1 = Math.floor((b.y / 2 + b.D / 2 + 8) / 32);
        for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) for (const t of TG.get(tk(cx, cy)) || []) if (Math.abs(t.x * 2 - b.x) < b.W + t.r * 2 && Math.abs(t.y * 2 - b.y) < b.D + t.r * 2) return false; }
      return true; };
    const size = b => { if (b.kind === 'house') { const W = Math.round(b.w0 * 3.5), D = Math.round(b.h0 * 3.5); b.W = b.rot ? D : W; b.D = b.rot ? W : D; } else if (b.kind === 'church') { b.W = 50; b.D = 24; } else { b.W = 26; b.D = 26; } return b; };
    for (const b of bldRaw.filter(b => b.kind !== 'house')) {   /* the church and windmill: their own spot or near it, trees or not */
      size(b); const x0 = b.x, y0 = b.y; let put = fits(b, true);
      for (let k = 0; k < 80 && !put; k++) { b.x = x0 + (r2() - .5) * 220; b.y = y0 + (r2() - .5) * 160; put = fits(b, false); }
      if (put) TERRAIN.bld.push(b); if (b.kind === 'mill') TERRAIN.windmill = put ? [b.x, b.y] : null;
    }
    const byV = new Map(); for (const b of bldRaw) if (b.kind === 'house') { if (!byV.has(b.vi)) byV.set(b.vi, []); byV.get(b.vi).push(b); }
    for (const [vi, hs] of byV) {
      const [vx, vy] = villages[vi], spanX = MAP.town ? 240 : 240, spanY = MAP.town ? 180 : 180;
      for (const b of hs) {
        size(b); if (fits(b, false)) { TERRAIN.bld.push(b); continue; }
        for (let k = 0; k < 160; k++) {
          b.rot = r2() < .5; b.w0 = 7 + Math.floor(r2() * 4); b.h0 = 5 + Math.floor(r2() * 3); size(b);
          b.x = vx + (r2() - .5) * spanX; b.y = vy + (r2() - .5) * spanY;
          if (fits(b, false)) { TERRAIN.bld.push(b); break; }
        }
      }
    }
    /* variety (James, 20 Dec): roofs, Hessian farmsteads, town buildings and industry, all from r2 so nothing else moves.
       Each piece is its own building, so a barn can burn while the farmhouse stands */
    const ROOF = ['#9a3a2a', '#6a4030', '#4e545e', '#b0502e', '#7a3020', '#5a3a2e'];
    for (const b of TERRAIN.bld) if (b.kind === 'house') { b.roofK = r2() < .35 ? 'hip' : 'gable'; if (r2() < .4) b.c = hexc(ROOF[Math.floor(r2() * ROOF.length)]); b.fach = r2() < .45; }
    const near = (b, o, side) => {   /* a new building o beside b: right, left, below or above, just clear of it */
      if (side === 0) { o.x = b.x + b.W + o.W + 12; o.y = b.y + (o.D - b.D); } else if (side === 1) { o.x = b.x - b.W - o.W - 12; o.y = b.y + (o.D - b.D); }
      else if (side === 2) { o.x = b.x + (o.W - b.W) * (r2() < .5 ? 1 : -1); o.y = b.y + b.D + o.D + 23; } else { o.x = b.x + (o.W - b.W) * (r2() < .5 ? 1 : -1); o.y = b.y - b.D - o.D - 23; } return o; };
    const tryPut = o => { if (!fits(o, false)) return false; TERRAIN.bld.push(o); return true; };
    // farmsteads: a barn (and often a shed) round a yard beside a farmhouse, mostly out in the villages
    for (const b of TERRAIN.bld.filter(b => b.kind === 'house')) {
      if (r2() > (MAP.town ? .15 : .55)) continue;
      const brot = !b.rot, barn = { kind: 'barn', rot: brot, W: brot ? 22 : 40, D: brot ? 40 : 22, c: hexc(r2() < .5 ? '#6a4030' : '#5a5650'), roofK: 'gable', farm: b };
      const s0 = Math.floor(r2() * 4); let ok2 = false; for (let k = 0; k < 4 && !ok2; k++) ok2 = tryPut(near(b, barn, (s0 + k) % 4));
      if (ok2 && r2() < .6) { const shed = { kind: 'shed', W: 16, D: 12, c: hexc('#8a8e90'), farm: b }; const s1 = Math.floor(r2() * 4); for (let k = 0; k < 4; k++) if (tryPut(near(barn, shed, (s1 + k) % 4))) break; }
    }
    // town buildings along the streets: an inn, shops, a school, a petrol station, garages
    if (MAP.town) {
      const kinds = ['gasthaus', 'shop', 'shop', 'petrol', 'school', 'garage', 'shop', 'gasthaus', 'garage', 'shop'], SZ = { gasthaus: [38, 26], shop: [30, 20], petrol: [34, 22], school: [56, 24], garage: [22, 16] };
      for (let k = 0, put = 0; k < 220 && put < 10; k++) {
        const P = PATHS[Math.floor(r2() * PATHS.length)], q = pathAt(P, 120 + r2() * (P.len - 240)), kind = kinds[put % kinds.length], [w, d] = SZ[kind];
        const vert = Math.abs(Math.sin(q.ang)) > .7, W = vert ? d : w, D = vert ? w : d, sd = r2() < .5 ? 1 : -1, off = 32 + (vert ? W + 8 : D + (q.ny * sd < 0 ? 20 : 2));   /* front wall and shadow fall south */
        if (tryPut({ kind, rot: vert, W, D, x: q.x + q.nx * off * sd, y: q.y + q.ny * off * sd, c: hexc(kind === 'gasthaus' ? '#9a3a2a' : '#7a7a74') })) put++;
      }
    }
    // industry: by the railway when there is one, else a sawmill by a road on some country maps
    { const site = TERRAIN.rail ? (r2() < .5 ? ['factory', 'silo', 'silo'] : ['sawmill', 'silo', 'shed']) : (r2() < .5 ? ['sawmill', 'shed'] : []), SZ = { factory: [64, 34], sawmill: [48, 22], silo: [14, 14], shed: [16, 12] };
      for (let k = 0; k < 160 && site.length; k++) {
        let x, y; const [w, d] = SZ[site[0]];
        if (TERRAIN.rail) { const px = 30 + Math.floor(r2() * (PW - 90)); x = px * 2; y = railY(px) * 2 - 20 - d - 22; }   /* wall and shadow clear of the line */
        else { const P = PATHS[Math.floor(r2() * PATHS.length)], q = pathAt(P, 150 + r2() * (P.len - 300)), sd = r2() < .5 ? 1 : -1; x = q.x + q.nx * (34 + d) * sd; y = q.y + q.ny * (34 + d) * sd; }
        const lead = { kind: site[0], W: w, D: d, x, y, c: hexc(site[0] === 'factory' ? '#5a5e62' : '#6a5a48'), chim: site[0] === 'factory' };
        if (!fits(lead, false)) continue;
        TERRAIN.bld.push(lead); let prev = lead;
        for (const kk of site.slice(1)) { const [w2, d2] = SZ[kk], o = { kind: kk, W: w2, D: d2, c: hexc(kk === 'silo' ? '#b8b4a8' : '#8a8e90') }; for (const sd of [0, 1]) if (tryPut(near(prev, o, sd))) { prev = o; break; } }
        break;
      }
    }
    for (const b of TERRAIN.bld) if (b.chim) { b.cx = b.kind === 'factory' ? b.x + b.W * .7 : b.x + (b.rot ? -b.W * .55 : b.W * .6); b.cy = b.kind === 'factory' ? b.y - b.D * .5 - 30 : b.y + (b.rot ? b.D * .6 : -b.D * .55) - 8; b.ch0 = [b.cx, b.cy]; TERRAIN.chimneys.push(b.ch0); }
  }
  /* routes, tracks and farm animals use these: [x, y, half-size in world units] */
  TERRAIN.houses = TERRAIN.bld.map(b => [b.x, b.y, Math.max(b.W, b.D)]);
  TERRAIN.parked = TERRAIN.parked.filter(p => !TERRAIN.bld.some(b => Math.abs(b.x - p.x) < b.W + 16 && Math.abs(b.y - p.y) < b.D + 10));   /* no car under a house */
}
