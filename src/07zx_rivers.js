// ---------------------------------------------------------------------------
// RIVERS: ground units cross only at bridges and pontoons (James, 21 Dec: "make sure all ground units are only
// able to cross rivers via bridges or crossings").
//   - A crossing is a stretch of road (or an open pontoon) over the water: the deck is dry, the rest of the river
//     is not. Frozen rivers count as water too (the cross-country runs in 07i_routes.js keep off them).
//   - Vehicles and men driven along a road keep their lane on the deck (riverLane).
//   - Everyone who moves freely (our riflemen, paratroopers, engineers, Special Forces, partisans, snipers, jeeps,
//     Spetsnaz, civilians) is checked once a frame after all movement (riverGuard): a step into the water is
//     taken back. A step along the bank slides along it; a step straight at the river is turned toward the
//     nearest crossing, and once on the deck toward its far end, so a man who wants the other bank walks round
//     by the bridge instead of standing at the water's edge.
// Amphibians swim on purpose: the PT-76 beside its bridge and the Aist hovercraft. No random numbers here, so
// replays stay repeatable.
// ---------------------------------------------------------------------------
const RIVX = { wet: 13, end: 24, deck: 17, pontoon: 14, lane: 12, swim: { pt76: 1, aist: 1 } };
// distance to the river (world px, in river widths like riverD) from the terrain's distance field: cheap, and
// 32 or more means "nowhere near"
function rivNear(x, y) {
  const D = TERRAIN.riverD; if (!RIVERP || !D) return 1e9;
  const px = x >> 1, py = y >> 1; if (px < 0 || py < 0 || px >= PW || py >= PH) return 1e9;
  return D[py * PW + px] * 2;
}
// every stretch of road over the river: its points, its two dry ends and how wide its deck is. Rebuilt when a
// pontoon opens (PATHS grows) or a new map is made.
function riverCrossings() {
  if (!RIVERP) return [];
  const key = PATHS.length + ':' + LV + ':' + MAPSEED + ':' + PATHS[0].len.toFixed(1);
  if (G && G.rivX && G.rivX.key === key) return G.rivX.list;
  const list = [];
  PATHS.forEach((P, pi) => {
    const pon = pi >= BASE_PATHS; let run = null;
    for (let d = 0; d <= P.len; d += 4) {
      const q = pathAt(P, d), w = riverD(q.x, q.y) < RIVX.end;
      if (w && !run) run = { pts: [], pi, w: pon ? RIVX.pontoon : RIVX.deck };
      if (w) run.pts.push([q.x, q.y]);
      if ((!w || d + 4 > P.len) && run) { if (run.pts.length > 1) list.push(run); run = null; }
    }
  });
  for (const c of list) { const a = c.pts[0], b = c.pts[c.pts.length - 1]; c.ends = [a, b]; c.cx = (a[0] + b[0]) / 2; c.cy = (a[1] + b[1]) / 2; }
  if (G) G.rivX = { key, list };
  return list;
}
function segDist(x, y, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1, t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / l2, 0, 1); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); }
function onDeck(x, y, c) { if (Math.abs(x - c.cx) > 120 || Math.abs(y - c.cy) > 120) return false; for (let i = 1; i < c.pts.length; i++) if (segDist(x, y, c.pts[i - 1], c.pts[i]) < c.w) return true; return false; }
// is this river water a ground unit may not stand in? (bridge decks and an open pontoon are dry)
/* does a straight run between two points go through the water, off every bridge? */
function riverBetween(x0, y0, x1, y1) { if (!RIVERP) return false; const n = Math.ceil(dist(x0, y0, x1, y1) / 6); for (let k = 0; k <= n; k++) if (riverWet(lerp(x0, x1, k / n), lerp(y0, y1, k / n))) return true; return false; }
function riverWet(x, y) {
  if (rivNear(x, y) >= RIVX.wet + 2 || riverD(x, y) >= RIVX.wet) return false;
  for (const c of riverCrossings()) if (onDeck(x, y, c)) return false;
  return true;
}
// a lane offset that keeps a vehicle (or a man) on the bridge deck: wide lanes narrow smoothly onto the bridge
function riverLane(q, lane) {
  if (!RIVERP || Math.abs(lane) <= RIVX.lane) return lane;
  const n = rivNear(q.x, q.y); if (n >= 32) return lane;
  const lim = RIVX.lane + clamp((n - RIVX.end) / 8, 0, 1) * 40;
  return clamp(lane, -lim, lim);
}
// the direction out of the water (up the slope of the river's distance)
function riverOut(x, y) { const e = 3, gx = riverD(x + e, y) - riverD(x - e, y), gy = riverD(x, y + e) - riverD(x, y - e), l = Math.hypot(gx, gy); return l > 1e-6 ? [gx / l, gy / l] : null; }
// does carrying on this way get across? (the far bank is dry within reach)
function riverAcross(x, y, ux, uy) { let wet = false; for (let s = 4; s < 80 * RIVER_K + 60; s += 4) { const w = riverD(x + ux * s, y + uy * s) < RIVX.wet; if (w) wet = true; else if (wet) return true; } return false; }
function dryLine(x0, y0, x1, y1) { const n = Math.max(1, Math.ceil(dist(x0, y0, x1, y1) / 4)); for (let k = 1; k <= n; k++) if (riverWet(lerp(x0, x1, k / n), lerp(y0, y1, k / n))) return false; return true; }
/* the way round, for anyone whose goal is known (o._goal, set by the code that walks him): a shortest dry route over a
   coarse grid, bridges and open pontoons included. The nearest crossing in a straight line is not always one a man can
   walk to, or on his way: with only that, about one walk in seven across a river ended at the water's edge (21 Dec) */
const RGRID = 12;
/* a river that runs out into the sea has no dry way round its mouth (30 Dec: a jeep's crew waded round the end of the Elbe) */
const seaWet = (x, y) => !!COAST && y < coastY(clamp(x, 0, WW));
function riverGrid() {
  const X = riverCrossings(), H = G.rivX; if (H.grid) return H.grid;
  const w = Math.ceil(WW / RGRID), h = Math.ceil(WH / RGRID), dry = new Uint8Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = (i + .5) * RGRID, y = (j + .5) * RGRID; dry[j * w + i] = seaWet(x, y - 6) || riverWet(x, y) || riverWet(x - 5, y) || riverWet(x + 5, y) || riverWet(x, y - 5) || riverWet(x, y + 5) ? 0 : 1; }
  return (H.grid = { w, h, dry });
}
/* a line with a little room on both sides, so a man walking it never clips the water */
function clearLine(x0, y0, x1, y1) {
  const l = dist(x0, y0, x1, y1) || 1, nx = -(y1 - y0) / l * 4, ny = (x1 - x0) / l * 4, n = Math.max(1, Math.ceil(l / 3));
  for (let k = 1; k <= n; k++) { const x = lerp(x0, x1, k / n), y = lerp(y0, y1, k / n); if (seaWet(x, y)) return false; if (rivNear(x, y) < RIVX.wet + 8 && (riverWet(x, y) || riverWet(x + nx, y + ny) || riverWet(x - nx, y - ny))) return false; }
  return true;
}
function riverRoute(x0, y0, x1, y1) {
  const { w, h, dry } = riverGrid();
  const cell = (x, y) => {   /* the nearest dry cell he can step to without getting wet */
    const ci = clamp(Math.floor(x / RGRID), 0, w - 1), cj = clamp(Math.floor(y / RGRID), 0, h - 1); let best = -1, bd = 1e9;
    for (let j = Math.max(0, cj - 3); j <= Math.min(h - 1, cj + 3); j++) for (let i = Math.max(0, ci - 3); i <= Math.min(w - 1, ci + 3); i++) if (dry[j * w + i]) { const cx = (i + .5) * RGRID, cy = (j + .5) * RGRID, d = dist(cx, cy, x, y); if (d < bd && dryLine(x, y, cx, cy)) { bd = d; best = j * w + i; } }
    return best;
  };
  const a = cell(x0, y0), b = cell(x1, y1); if (a < 0 || b < 0) return null;
  const cost = new Float32Array(w * h).fill(1e9), from = new Int32Array(w * h).fill(-1), done = new Uint8Array(w * h), bi = b % w, bj = Math.floor(b / w);
  const est = c => Math.hypot(c % w - bi, Math.floor(c / w) - bj), heap = [];   /* a binary heap of [estimate, cell] */
  const push = (k, c) => { let n = heap.push([k, c]) - 1; while (n) { const p = (n - 1) >> 1; if (heap[p][0] <= heap[n][0]) break; const t = heap[p]; heap[p] = heap[n]; heap[n] = t; n = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let n = 0; for (;;) { let m = n; const l = 2 * n + 1; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (l + 1 < heap.length && heap[l + 1][0] < heap[m][0]) m = l + 1; if (m === n) break; const t = heap[m]; heap[m] = heap[n]; heap[n] = t; n = m; } } return top[1]; };
  cost[a] = 0; push(est(a), a);
  while (heap.length) {
    const c = pop(); if (c === b) break; if (done[c]) continue; done[c] = 1; const ci = c % w, cj = Math.floor(c / w);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const i = ci + di, j = cj + dj; if ((!di && !dj) || i < 0 || j < 0 || i >= w || j >= h) continue; const n = j * w + i; if (!dry[n] || done[n]) continue;
      if (di && dj && (!dry[cj * w + i] || !dry[j * w + ci])) continue;   /* no cutting a corner over the water */
      if (riverWet((ci + di * .5 + .5) * RGRID, (cj + dj * .5 + .5) * RGRID)) continue;
      const k = cost[c] + (di && dj ? 1.414 : 1); if (k < cost[n]) { cost[n] = k; from[n] = c; push(k + est(n), n); }
    }
  }
  if (from[b] < 0) return null;
  const pts = []; for (let c = b; c >= 0; c = from[c]) pts.push([(c % w + .5) * RGRID, (Math.floor(c / w) + .5) * RGRID]); pts.reverse();
  const out = []; let at = [x0, y0], i = 0;   /* straighten it: walk to the furthest point in plain sight */
  while (i < pts.length) { let j = i; for (let k = Math.min(pts.length - 1, i + 40); k > i; k--) if (clearLine(at[0], at[1], pts[k][0], pts[k][1])) { j = k; break; } out.push(pts[j]); at = pts[j]; i = j + 1; }
  return out;
}
/* a step along the planned route in place of the step straight at the goal; true when it has been taken */
function riverFollow(o, px, py, L) {
  const W = o._rwWay; if (!W) return false;
  const g = o._goal; if (!g || dist(g[0], g[1], W.gx, W.gy) > 30 || L > 60 || G.t > W.until) { o._rwWay = null; return false; }
  while (W.pts.length) {
    const d = dist(px, py, W.pts[0][0], W.pts[0][1]); if (d < W.best - .5) { W.best = d; W.t = G.t; }
    if (d >= 3 && G.t - W.t < 1) break;   /* there, or no closer for a second (stepping to and fro at a tight corner): on to the next point */
    W.pts.shift(); W.best = 1e9; W.t = G.t;
  }
  if (!W.pts.length) { o._rwWay = null; return false; }
  const e = W.pts[0], d = Math.min(L, dist(px, py, e[0], e[1])), a = Math.atan2(e[1] - py, e[0] - px); let nx, ny, dry = false;
  for (const da of [0, .5, -.5, 1, -1, 1.5, -1.5]) { nx = px + Math.cos(a + da) * d; ny = py + Math.sin(a + da) * d; if ((dry = !riverWet(nx, ny))) break; }   /* clipping a bend in the bank: step round it */
  if (!dry) { o._rwWay = null; return false; }
  o.x = nx; o.y = ny; if (o.ang !== undefined) o.ang = Math.atan2(e[1] - py, e[0] - px); o._rwx = nx; o._rwy = ny; return true;
}
// one object: o.x/o.y as its own code left them this frame; o._rwx/o._rwy its last dry spot; o._rwGo its way
// round by a crossing (the crossing, which end it is walking to, and whether it is on the deck yet)
function riverKeep(o, slideOnly, planned) {
  const x = o.x, y = o.y, px = o._rwx, py = o._rwy, R = o._rwGo;
  if (o._rwWay && px !== undefined) { const L = dist(px, py, x, y); if (L < 1e-6) return; if (riverFollow(o, px, py, L)) return; }
  if (R && px !== undefined) {
    const sx = x - px, sy = y - py, L = Math.hypot(sx, sy);
    if (L > 60 || G.t > R.until) o._rwGo = null;   // moved by something else (a lift, a respawn), or given up
    else if (L > 1e-6) {
      const u = riverOut(px, py), toward = u ? -(sx * u[0] + sy * u[1]) / L : 1;
      if (!R.deck && toward < -.3) o._rwGo = null;   // turned away from the river: it no longer wants the far bank
      else {
        const e = R.c.ends[R.i], d = dist(px, py, e[0], e[1]), k = Math.min(L, d) / (d || 1), nx = px + (e[0] - px) * k, ny = py + (e[1] - py) * k;
        o.x = nx; o.y = ny; if (o.ang !== undefined) o.ang = Math.atan2(e[1] - py, e[0] - px);
        if (dist(nx, ny, e[0], e[1]) < 2) { if (R.deck) o._rwGo = null; else { R.deck = true; R.i = 1 - R.i; R.until = G.t + 20; } }
        if (!riverWet(o.x, o.y)) { o._rwx = o.x; o._rwy = o.y; return; }
        o._rwGo = null; o.x = x; o.y = y;
      }
    }
  }
  if (!riverWet(o.x, o.y)) { o._rwx = o.x; o._rwy = o.y; return; }
  if (px === undefined || dist(px, py, x, y) > 60) {   // put down in the water (a drop, a landing): wade to the nearer bank
    /* from where he had waded to, not from where he then walked: a man in a hurry for the far bank (2.5 px a frame) beat the 2 px back and waded across (22 Dec) */
    const w = o._rwWade, k = w && dist(w[0], w[1], x, y) < 10, bx = k ? w[0] : x, by = k ? w[1] : y, u = riverOut(bx, by);
    if (u) { o.x = bx + u[0] * 2; o.y = by + u[1] * 2; o._rwWade = [o.x, o.y]; } return;
  }
  const sx = x - px, sy = y - py, L = Math.hypot(sx, sy); o.x = px; o.y = py; if (L < 1e-6) return;
  const u = riverOut(px, py) || [-sx / L, -sy / L], into = -(sx * u[0] + sy * u[1]) / L;   // 1: straight at the water
  if (o.vx !== undefined && o.vy !== undefined) { const vn = o.vx * u[0] + o.vy * u[1]; if (vn < 0) { o.vx -= vn * u[0]; o.vy -= vn * u[1]; } }   // a runner's heading turns along the bank
  if (!slideOnly && !planned && o._goal && !(G.t < o._rwNo)) {
    const g = o._goal, pts = riverRoute(px, py, g[0], g[1]);
    if (pts) { o._rwGo = null; o._rwWay = { pts, gx: g[0], gy: g[1], until: G.t + 180, best: 1e9, t: G.t }; if (riverFollow(o, px, py, L)) return; }
    o._rwNo = G.t + 4;   /* no way round: look again in a while */
  }
  if (!slideOnly && !planned && into > .4 && riverAcross(px, py, sx / L, sy / L)) {
    // wants the far bank: on or by a crossing, over it toward the end it is heading for; otherwise to the nearest crossing it can walk to
    let plan = null, bd = 1e9;
    for (const c of riverCrossings()) {
      if (onDeck(px, py, c) || c.ends.some(e => dist(e[0], e[1], px, py) < 16)) { const i = (c.ends[1][0] - c.ends[0][0]) * sx + (c.ends[1][1] - c.ends[0][1]) * sy > 0 ? 1 : 0; plan = { c, i, deck: true }; break; }
      c.ends.forEach((e, i) => { const d = dist(e[0], e[1], px, py); if (d < bd && dryLine(px, py, e[0], e[1])) { bd = d; plan = { c, i, deck: false }; } });
    }
    if (plan) { plan.until = G.t + (plan.deck ? 20 : 20 + bd / 15); o._rwGo = plan; o.x = x; o.y = y; return riverKeep(o, false, true); }
  }
  // slide along the bank
  const tn = sx * u[0] + sy * u[1], ax = sx - Math.min(0, tn) * u[0], ay = sy - Math.min(0, tn) * u[1];
  if (!riverWet(px + ax, py + ay)) { o.x = px + ax; o.y = py + ay; o._rwx = o.x; o._rwy = o.y; }
}
const riverSwims = e => e.air || e.para || e.z > 0 || RIVX.swim[e.type] || e.swimW;
function riverGuard() {
  if (!G || !RIVERP || !TERRAIN.riverD) return;
  for (const e of G.enemies) if (e.alive && !riverSwims(e)) riverKeep(e, !e.free && !e.join);   // only Spetsnaz, and troops from a hovercraft on their way to a road, walk where they like: the rest follow their roads
  for (const so of friendlySoldiers()) if (!so.board) riverKeep(so);
  for (const en of G.engs || []) if (!en.gone) riverKeep(en);
  for (const j of G.jeeps || []) if (j.alive) riverKeep(j);
  for (const o of G.ops || []) { if (o.alive && !(o.z > 0)) riverKeep(o); for (const p of o.partisans || []) if (p.alive) riverKeep(p); }
  for (const p of G.pilots || []) if (!(p.z > 0)) riverKeep(p);
  for (const s of G.snipers || []) if (s.st !== 'in') for (const m of s.men) if (m.alive) riverKeep(m);
  if (G.lynxTeam && G.lynxTeam.st === 'run') for (const m of lynxMen(G.lynxTeam)) riverKeep(m);
  for (const p of CIV.V) riverKeep(p, true);
  for (const p of CIV.R) riverKeep(p);   // refugees who left the road walk round by the bridge: they used to pile up at the water's edge (24 Dec)
}
