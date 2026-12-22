// ---------------------------------------------------------------------------
// FELLED TREES (James, 20 Dec): partisans blow real roadside trees down across the road with explosives. A charge
// at the foot of a tree within reach of the road, a crack, and the tree topples across it: its crown leaves its
// place in the wood, the stump stays, and the trunk lies over the road as an obstacle (G.obst, slow .35) that
// slows the column until it is dragged clear. The Rhön Foresters and the Kinzig Railwaymen do it most; the
// Wolverines and the reservists now and then. A group with no tree in reach falls back on its usual road work.
// ---------------------------------------------------------------------------
const FELL = { reach: [24, 78], slow: .35, life: 90, time: 1.6 };
/* a standing tree whose fall would lie across the road: between 24 and 78 from the road's centre line */
function fellTarget(x, y) {
  const near = TF.near(x, y, 150).filter(t => !t.burnt && !t.burn && !t.felled);
  let best = null, bd = 1e9;
  for (const t of near) {
    const nr = nearestRoad(t.x, t.y); if (nr.d < FELL.reach[0] || nr.d > FELL.reach[1]) continue;
    if ((G.obst || []).some(o => dist(o.x, o.y, nr.x, nr.y) < 90) || (G.felling || []).some(f => dist(f.nr.x, f.nr.y, nr.x, nr.y) < 90)) continue;   /* nor beside a tree already on its way down (two groups at once, pass 3) */
    if (G.enemies.some(e => e.alive && !e.air && dist(e.x, e.y, nr.x, nr.y) < 70)) continue;
    const d = dist(t.x, t.y, x, y) - t.r * 6; if (d < bd) { bd = d; best = { t, nr }; }   /* the nearest big tree: a bigger crown blocks more road */
  }
  return best;
}
/* set the charge: the tree goes down after a short fuse, from wherever the partisan is */
function pgFellTree(o, p, g) {
  const f = fellTarget(p.x, p.y); if (!f) return false;
  const { t, nr } = f; t.felled = true;
  const ang = Math.atan2(nr.y - t.y, nr.x - t.x), L = nr.d + 26;   /* falls toward the road and a little past its middle */
  (G.felling = G.felling || []).push({ t, x: t.x, y: t.y, ang, L, k: 0, fuse: 2.5, nr, g });
  return true;
}
/* obstacles with a lifetime (felled trees) run out once per frame, engineers or not (pass 3, 21 Dec: this used to
   run inside each combat-engineer position's update, so with none a felled tree never cleared, with two it went twice as fast) */
function updObstLife(dt) { if (G.obst && G.obst.length) G.obst = G.obst.filter(o => !o.life || (o.life -= dt) > 0); }
function updFelling(dt) {
  if (!G.felling || !G.felling.length) return;
  for (const f of G.felling) {
    if (f.fuse > 0) { f.fuse -= dt; if (f.fuse > 0) continue;
      /* the charge: a flash, splinters and a cloud of dust at the foot of the trunk. Cut timber only, nobody hurt */
      FX.light(f.x, f.y, 60, .2, 'hot', .8); for (let k = 0; k < 6; k++) FX.blob(f.x + rand(-4, 4), f.y + rand(-3, 3), RAMP.dust, 2, rand(4, 7), rand(.8, 1.3), { vz: rand(15, 35), a: .8 });
      for (let k = 0; k < 5; k++) FX.add({ k: 'c', x: f.x, y: f.y, z: 4, vx: rand(-60, 60), vy: rand(-50, 50), vz: rand(30, 60), g: 120, life: rand(.5, .9), ramp: RAMP.ember, s: 1, layer: 1 });
      AU.explosion(f.x, .45); fellStump(f.t);
      continue; }
    f.k = Math.min(1, f.k + dt / FELL.time * (.4 + f.k * 1.8));   /* slow at first, then crashing down */
    if (f.k >= 1 && !f.down) {
      f.down = true; const ex = f.x + Math.cos(f.ang) * f.L, ey = f.y + Math.sin(f.ang) * f.L;
      G.obst = G.obst || []; G.obst.push({ t: null, x: f.nr.x, y: f.nr.y, ang: f.nr.ang, r: 36, slow: FELL.slow, life: FELL.life, tree: true, fell: { x: f.x, y: f.y, ex, ey, ang: f.ang, R: f.t.r, pal: f.t.pal, bare: f.t.bare, conifer: f.t.conifer } });
      for (let k = 0; k < 10; k++) FX.blob(ex + rand(-14, 14) - Math.cos(f.ang) * rand(0, 30), ey + rand(-10, 10) - Math.sin(f.ang) * rand(0, 30), RAMP.dust, 2, rand(5, 9), rand(1, 1.8), { vz: rand(8, 20), a: .75 });
      if (AU.crush) AU.crush(ex); G.shake = Math.max(G.shake || 0, 1.5);
      if (!G.fellSaid || G.t - G.fellSaid > 40) { G.fellSaid = G.t; RADIO.say(f.g.call, pick(['Tree is down across the road. That will hold them a while.', 'Timber! The road is blocked.', 'Charge blew, tree is across the road. Let them try to shift it.']), { col: f.g.col, pri: 1 }); }
    }
  }
  G.felling = G.felling.filter(f => !f.down);
}
/* where the tree stood: its crown is gone from the wood, a pale stump and chips are left on the ground */
function fellStump(t) {
  const c = FX.dctx; if (!c || !TERRAIN.pm) return;
  const cx = t.x / 2, cy = t.y / 2, R = t.r / 2 + 1, pm = TERRAIN.pm, ring = [];
  for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, x = Math.round(cx + Math.cos(a) * (R + 3)), y = Math.round(cy + Math.sin(a) * (R + 3)); const v = pm.get(x, y); if (v) ring.push(v); }
  const col = v => `rgb(${v & 255},${(v >>> 8) & 255},${(v >>> 16) & 255})`;
  for (let j = -Math.ceil(R); j <= R; j++) for (let i = -Math.ceil(R); i <= R; i++) { if (Math.hypot(i, j) > R) continue; const v = ring[Math.floor(hash2(Math.floor(cx + i), Math.floor(cy + j), 17) * ring.length)]; if (v === undefined) continue; c.fillStyle = col(v); c.fillRect(Math.floor(cx + i), Math.floor(cy + j), 1, 1); }
  t.stump = true; HD.touch(cx, cy, R + 2);   /* close up, that patch is painted again without the tree */
  HD.mark(cx, cy, 6, c => {
  c.fillStyle = '#c8a870'; c.fillRect(Math.round(cx) - 1, Math.round(cy) - 1, 2, 2); c.fillStyle = '#6a4a2a'; c.fillRect(Math.round(cx) - 1, Math.round(cy) + 1, 2, 1);   // the stump, cut face up
  for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? '#d8c090' : '#8a6a40'; c.fillRect(Math.round(cx + (hash2(k, 3, cx | 0) - .5) * 8), Math.round(cy + (hash2(k, 4, cy | 0) - .5) * 6), 1, 1); }   // wood chips
  });
}
/* a crown: the tree's own palette, lit from the top left */
/* close up (08b_detail.js) the crown is leaf clumps and twigs in fine pixels; the last few made are kept, since a felled tree lies there all battle */
const CROWNS = new Map();
function fineCrown(R, P, bare, sq) {
  const D = HD.d, key = [D, R.toFixed(1), sq.toFixed(2), +!!bare, P.join()].join('|'); let cv = CROWNS.get(key); if (cv) return cv;
  const h = Math.ceil(R + 1) * D, w = Math.ceil(R * sq + 1) * D, c = cv = mkCanvas(w * 2, h * 2), g = c.getContext('2d'), im = g.createImageData(w * 2, h * 2), px = new Uint32Array(im.data.buffer), B = P.map(v => (v | 0xff000000) >>> 0);
  for (let j = 0; j < h * 2; j++) for (let i = 0; i < w * 2; i++) {
    const x = (i + .5 - w) / D, y = (j + .5 - h) / D, dx = x / (R * sq), dy = y / R, a = Math.atan2(dy, dx), d = Math.hypot(dx, dy), edge = .86 + vnoise(a * 3 + 20, R, 12) * .16; if (d > edge) continue;
    const n = vnoise(x * .9 + 40, y * .9 + 40, 6); if (bare ? Math.abs(Math.sin(a * 7 + d * 3 + n * 2)) > .2 + (1 - d) * .4 : n < .2 && d > .5) continue;
    const l = -dx * .6 - dy * .6 + (n - .5) * 1.1 + (hash2(i, j, 6) - .5) * .35; px[j * w * 2 + i] = B[d > edge - .1 && dx + dy > .2 ? 0 : l > .5 ? 3 : l > 0 ? 2 : l > -.5 ? 1 : 0];
  }
  g.putImageData(im, 0, 0); if (CROWNS.size > 23) CROWNS.delete(CROWNS.keys().next().value); CROWNS.set(key, cv); return cv;
}
function drawCrown(c, x, y, R, pal, bare, sq) {
  const P = pal || [hexc('#203418'), hexc('#2e4822'), hexc('#3e5e2c'), hexc('#577a38')], col = v => `rgb(${v & 255},${(v >>> 8) & 255},${(v >>> 16) & 255})`;
  if (c === HD.c) { const q = Math.round(sq * 20) / 20, v = fineCrown(R, P, bare, q), D = HD.d; c.drawImage(v, hdSnap(x - v.width / D / 2), hdSnap(y - v.height / D / 2), v.width / D, v.height / D); return; }
  for (let j = -Math.ceil(R); j <= R; j++) for (let i = -Math.ceil(R * sq); i <= R * sq; i++) {
    const dx = i / (R * sq), dy = j / R, d2 = dx * dx + dy * dy; if (d2 > 1) continue;
    if (bare && hash2(i + 40, j + 40, 12) > .45 && d2 > .1) continue;
    const l = -dx * .6 - dy * .6 + (hash2(i + 40, j + 40, 6) - .5) * .6; c.fillStyle = col(P[l > .5 ? 3 : l > 0 ? 2 : l > -.5 ? 1 : 0]); c.fillRect(Math.round(x + i), Math.round(y + j), 1, 1);
  }
}
/* the trunk across the road, branches spread on the far verge (ground layer, under the vehicles) */
function drawFelled(c, o) {
  const F = o.fell, x0 = F.x / 2, y0 = F.y / 2, x1 = F.ex / 2, y1 = F.ey / 2, ux = Math.cos(F.ang), uy = Math.sin(F.ang), nx = -uy, ny = ux, n = Math.round(Math.hypot(x1 - x0, y1 - y0));
  if (c === HD.c) {   /* close up: a round, tapering trunk with bark, and the pale cut end */
    const e = 1 / HD.d; for (const pass of [0, 1]) for (let k = 0; k <= n; k += e * .7) { const w = 1.6 - k / n, x = x0 + ux * k, y = y0 + uy * k;
      for (let q = -w; q <= w; q += e * .7) { const lit = -(nx + ny) * q / w; c.fillStyle = !pass ? 'rgba(0,0,0,.12)' : k < e * 2 ? '#c8a870' : hash2(k * 3 | 0, q * 5 | 0, 31) > .8 ? '#3a2816' : lit > .4 ? '#7c5a38' : lit > -.4 ? '#5e4228' : '#3e2b18';
        c.fillRect(hdSnap(x + nx * q + (pass ? 0 : 1)), hdSnap(y + ny * q + (pass ? 0 : 1.6)), e, e); } }
  } else for (let k = 0; k <= n; k++) { const x = x0 + ux * k, y = y0 + uy * k, w = k < n * .7 ? 1 : 0; c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(Math.round(x + 1), Math.round(y + 2), 2, 1);
    c.fillStyle = '#4a3420'; c.fillRect(Math.round(x - nx * w), Math.round(y - ny * w), 1, 1); c.fillStyle = '#6a4a2c'; c.fillRect(Math.round(x), Math.round(y), 1, 1); if (w) { c.fillStyle = '#3a2816'; c.fillRect(Math.round(x + nx), Math.round(y + ny), 1, 1); } }
  for (let k = 0; k < 6; k++) { const s = n * (.35 + k * .1), sd = k % 2 ? 1 : -1, bx = x0 + ux * s, by = y0 + uy * s; pline(c, bx, by, bx + (ux * .6 + nx * sd) * 5, by + (uy * .6 + ny * sd) * 5, '#4a3420'); }
  drawCrown(c, x1 - ux * F.R * .2, y1 - uy * F.R * .2, F.R / 2 + 1.5, F.pal, F.bare, 1.25);
}
/* a tree on its way down: the crown swings out from the stump toward the road */
function drawFelling(c) {
  for (const f of G.felling || []) {
    if (f.fuse > 0) { if (Math.floor(G.t * 4) % 2) { c.fillStyle = '#ff3a2a'; c.fillRect(Math.round(f.x / 2), Math.round(f.y / 2) + 2, 1, 1); } continue; }   // the charge's blinking detonator
    const L = f.L * Math.sin(f.k * Math.PI / 2), ex = (f.x + Math.cos(f.ang) * L) / 2, ey = (f.y + Math.sin(f.ang) * L) / 2 - (1 - f.k) * f.t.r * .4;
    pline(c, f.x / 2, f.y / 2, ex, ey, '#5a3e24');
    drawCrown(c, ex, ey, f.t.r / 2 + 1, f.t.pal, f.t.bare, 1 + f.k * .25);
  }
}
/* Soviet sappers have cut the tree up and dragged it clear (07d_soviet.js): the road is open again, the sawn trunk
   lies along the verge */
function clearFelled(o) {
  G.obst = G.obst.filter(x => x !== o); const F = o.fell; FX.puffDust(o.x, o.y, 8, 1);
  if (!F || !FX.dctx) return;
  const nr = nearestRoad(F.x, F.y), sd = (F.x - nr.x) * Math.cos(nr.ang + Math.PI / 2) + (F.y - nr.y) * Math.sin(nr.ang + Math.PI / 2) < 0 ? -1 : 1, vx = Math.cos(nr.ang + Math.PI / 2) * sd, vy = Math.sin(nr.ang + Math.PI / 2) * sd;
  const bx = (o.x + vx * 24) / 2, by = (o.y + vy * 24) / 2, ux = Math.cos(nr.ang), uy = Math.sin(nr.ang);
  HD.mark(o.x / 2, o.y / 2, 26, c => {
  for (let k = -3; k <= 3; k++) { if (k === 0) continue; const x = bx + ux * k * 3, y = by + uy * k * 3; c.fillStyle = '#5a3e24'; c.fillRect(Math.round(x), Math.round(y), 2, 2); c.fillStyle = '#c8a870'; c.fillRect(Math.round(x + ux), Math.round(y + uy), 1, 1); }   // sawn logs on the verge
  for (let k = 0; k < 10; k++) { c.fillStyle = k % 2 ? '#d8c090' : '#8a6a40'; c.fillRect(Math.round(o.x / 2 + (hash2(k, 5, bx | 0) - .5) * 14), Math.round(o.y / 2 + (hash2(k, 6, by | 0) - .5) * 8), 1, 1); }   // sawdust on the road
  });
}
