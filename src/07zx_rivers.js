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
// one object: o.x/o.y as its own code left them this frame; o._rwx/o._rwy its last dry spot; o._rwGo its way
// round by a crossing (the crossing, which end it is walking to, and whether it is on the deck yet)
function riverKeep(o, slideOnly, planned) {
  const x = o.x, y = o.y, px = o._rwx, py = o._rwy, R = o._rwGo;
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
    const u = riverOut(x, y); if (u) { o.x += u[0] * 2; o.y += u[1] * 2; } return;
  }
  const sx = x - px, sy = y - py, L = Math.hypot(sx, sy); o.x = px; o.y = py; if (L < 1e-6) return;
  const u = riverOut(px, py) || [-sx / L, -sy / L], into = -(sx * u[0] + sy * u[1]) / L;   // 1: straight at the water
  if (o.vx !== undefined && o.vy !== undefined) { const vn = o.vx * u[0] + o.vy * u[1]; if (vn < 0) { o.vx -= vn * u[0]; o.vy -= vn * u[1]; } }   // a runner's heading turns along the bank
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
  for (const e of G.enemies) if (e.alive && !riverSwims(e)) riverKeep(e, !e.free);   // only Spetsnaz walk where they like: the rest follow their roads
  for (const so of friendlySoldiers()) if (!so.board) riverKeep(so);
  for (const en of G.engs || []) if (!en.gone) riverKeep(en);
  for (const j of G.jeeps || []) if (j.alive) riverKeep(j);
  for (const o of G.ops || []) { if (o.alive && !(o.z > 0)) riverKeep(o); for (const p of o.partisans || []) if (p.alive) riverKeep(p); }
  for (const s of G.snipers || []) if (s.st !== 'in') for (const m of s.men) if (m.alive) riverKeep(m);
  for (const p of CIV.V) riverKeep(p, true);
  for (const p of CIV.R) riverKeep(p, true);
}
