// ---------------------------------------------------------------------------
// COMBAT ENGINEERS: the fifth position. They don't shoot; they shape the ground.
// Dragon's teeth and anti-tank ditches on the roads in reach slow vehicles down,
// from level III they ditch any cross-country route in reach, and the two
// specialisations add cratering charges or scattered mines (GEMSS).
// ---------------------------------------------------------------------------
function ceSites(t) {
  // pick obstacle points on the roads in reach, spread out, nearest first
  const s = t.st, pts = [];
  for (let pi = 0; pi < PATHS.length; pi++) { const P = PATHS[pi]; for (let d = 60; d < P.len - 60; d += 16) { const q = pathAt(P, d, {}); const dd = dist(q.x, q.y, t.x, t.y); if (dd <= s.range && dd > 40) pts.push({ x: q.x, y: q.y, ang: q.ang, d: dd }); } }
  pts.sort((a, b) => a.d - b.d);
  const out = []; for (const p of pts) { if (out.length >= s.sites) break; if (out.every(o => dist(o.x, o.y, p.x, p.y) > 90) && !(G.obst || []).some(o => o.t !== t && dist(o.x, o.y, p.x, p.y) < 60)) out.push(p); }
  return out;
}
function updEngineers(t, dt) {
  const s = t.st; G.obst = G.obst || [];
  // (re)plan sites after building or upgrading; teeth the player sited stay where they are
  if (t.ceLv !== t.level + (t.branch || '')) { const first = t.ceLv === undefined; t.ceLv = t.level + (t.branch || ''); G.obst = G.obst.filter(o => o.t !== t || o.user || o.life); if (first || !(t.userQ || []).length && !G.obst.some(o => o.t === t && o.user)) t.plan = ceSites(t); t.digT = 0; }
  // dig the next obstacle: the M9 swings round to it and works for a few seconds. The player's sites come first.
  const mine = G.obst.filter(o => o.t === t && !o.life), head = ceUserHead(t);
  const auto = !head && t.plan && mine.length < s.sites ? t.plan.find(p => !G.obst.some(o => dist(o.x, o.y, p.x, p.y) < 30)) : null;
  const p = head && head.k === 'teeth' ? head : auto;
  if (p) {
    t.ang = turnTo(t.ang, Math.atan2(p.y - t.y, p.x - t.x), 3 * dt);
    if (ceCrew(t, p, 'teeth', dt)) t.digT += dt;   // the work party has to walk out to it first
    t.crew.prog = t.digT / CE_KIND.teeth.dig;
    if (t.crew.st === 'work' && Math.random() < dt * 6) FX.blob(p.x + rand(-14, 14), p.y + rand(-8, 8), RAMP.dust, 2, rand(5, 9), rand(1, 1.6), { a: .6 });
    if (t.digT > CE_KIND.teeth.dig) {
      t.digT = 0; t.crew.st = 'back'; G.obst.push({ t, x: p.x, y: p.y, ang: p.ang, r: 40, slow: s.slow, user: p === head }); FX.puffDust(p.x, p.y, 8, 1);
      if (p === head) t.userQ.shift(); else if (!t.plan.some(q => !G.obst.some(o => dist(o.x, o.y, q.x, q.y) < 30))) t.plan = null;
      if (G.obst.filter(o => o.t === t).length === 1) tsay(t, pick(['Teeth are in. Nothing on tracks gets through there quickly.', 'Ditch dug and dragon\'s teeth placed. Let them come.']), { k: 'teeth', gap: 30 });
    }
  }
  // with the teeth in, string wire and lay anti-personnel mines
  if (!p) layWireMines(t, dt);
  if (!p && !t.job && t.crew && t.crew.st !== 'home') ceCrew(t, null, null, dt);   // nothing to do: walk back in
  // ditch any cross-country route in reach
  if (s.ditch) for (const f of FLANKS) if (!f.ditched && !f.spanned) { for (let k = 2; k <= 8; k++) { const [x, y] = qb(f.a, f.b, f.c, k / 10); if (dist(x, y, t.x, t.y) <= s.range) { f.ditched = t; f.dx = x; f.dy = y; FX.puffDust(x, y, 10, 1.2); tsay(t, `Cross-country route ${placeName(x, y)} is ditched. They will have to stay on the road.`, { gap: 0, pri: 2 }); break; } } }
  const tg = G.enemies.filter(e => e.alive && !e.air && dist(e.x, e.y, t.x, t.y) <= s.range);
  // cratering charges: blow the road under a bunched column
  if (s.crater && t.cd <= 0 && tg.length) {
    const site = mine.slice().sort((a, b) => tg.filter(e => dist(e.x, e.y, b.x, b.y) < 60).length - tg.filter(e => dist(e.x, e.y, a.x, a.y) < 60).length)[0];
    const near = site ? tg.filter(e => dist(e.x, e.y, site.x, site.y) < 60) : [];
    if (site && near.length) { t.cd = s.crater.cd; LASTBY = t; splash(site.x, site.y, s.crater.splash, s.crater.dmg, 'HE', 'ce'); LASTBY = null; FX.explode(site.x, site.y, 1.8, { metal: false }); FX.crater(site.x, site.y, 10); G.obst.push({ t, x: site.x, y: site.y, ang: site.ang, r: 34, slow: .4, life: 12, crater: true }); AU.explosion(site.x, 1.4); tsay(t, pick(['Charges blown! Crater in the road!', 'Firing the cratering charge. Watch your heads!']), { gap: 6 }); }
  }
  if (s.viper) updViper(t, dt);   // the Giant Viper (07zza_heavy.js)
  // GEMSS: scatter anti-tank mines on the roads in reach
  if (s.mines && t.cd <= 0) {
    const site = pick(mine.length ? mine : t.plan || []); if (site && G.mines.filter(m => m.ce === t).length < s.mines.cap) { t.cd = s.mines.cd; for (let i = 0; i < 2; i++) { const a = Math.random() * TAU, r = rand(4, 18); G.mines.push({ x: site.x + Math.cos(a) * r, y: site.y + Math.sin(a) * r * .6, t: 0, dmg: s.mines.dmg, ce: t }); } FX.puffDust(site.x, site.y, 4, .6); AU.thud && AU.thud(site.x, .3); }
  }
}
// how much an obstacle slows a unit driving through it: tracked vehicles grind through, wheeled ones crawl, infantry pick their way
function obstSlow(e) {
  if (!G.obst || e.air) return 1; let m = 1;
  for (const w of G.wire || []) if (Math.abs(e.x - w.x) < w.r && Math.abs(e.y - w.y) < w.r && dist(e.x, e.y, w.x, w.y) < w.r) m = Math.min(m, e.def.r <= 6 ? .28 : WHEELED[e.type] ? .8 : .93);
  for (const o of G.obst) if (Math.abs(e.x - o.x) < o.r && Math.abs(e.y - o.y) < o.r && dist(e.x, e.y, o.x, o.y) < o.r) { const k = e.def.r <= 6 ? 1 - (1 - o.slow) * .3 : e.type === 'brdm' ? o.slow * .8 : o.slow; m = Math.min(m, k); }
  return m;
}
// dragon's teeth across the road, ditch spoil either side; craters drawn as raw earth
function drawDitch(c, f) { const x = Math.round(f.dx / 2), y = Math.round(f.dy / 2); if (crossFine(c, x, y)) return; c.fillStyle = '#4a3a26'; for (let k = -6; k <= 6; k++) { c.fillRect(x + k, y + k, 2, 1); c.fillRect(x + k, y - k, 2, 1); } }
function drawObstacles(c) {
  for (const o of G.obst || []) {
    const x = o.x / 2, y = o.y / 2, nx = -Math.sin(o.ang), ny = Math.cos(o.ang), ux = Math.cos(o.ang), uy = Math.sin(o.ang);
    if (o.fell) { drawFelled(c, o); continue; }
    if (o.tree) { if (logFine(c, x, y, o.ang)) continue; c.fillStyle = '#3a2a18'; for (let k = -11; k <= 11; k++) c.fillRect(Math.round(x + nx * k), Math.round(y + ny * k), 2, 2); c.fillStyle = '#2e4a22'; for (let k = 6; k <= 13; k += 2) { c.fillRect(Math.round(x + nx * k + ux * 2), Math.round(y + ny * k + uy * 2), 2, 1); c.fillRect(Math.round(x + nx * k - ux * 2), Math.round(y + ny * k - uy * 2), 2, 1); } continue; }   /* a felled tree (Rhön Foresters, build 121) */
    if (o.crater) { if (holeFine(c, x, y, o.ang, o.big)) continue; const k = o.big ? 4.2 : 1; if (o.big) { c.fillStyle = '#6a5a40'; c.beginPath(); c.ellipse(x, y, 7 * k + 3, 5 * k + 2, 0, 0, TAU); c.fill(); } c.fillStyle = '#3a2c1c'; c.beginPath(); c.ellipse(x, y, 7 * k, 5 * k, o.ang, 0, TAU); c.fill(); c.fillStyle = o.big ? '#2a2016' : '#5a4630'; c.beginPath(); c.ellipse(x, y, 4 * k, 3 * k, o.ang, 0, TAU); c.fill(); if (o.big) { c.fillStyle = '#4a4a3a'; c.beginPath(); c.ellipse(x + 2, y + 1, 8, 5, 0, 0, TAU); c.fill(); } continue; }
    if (teethFine(c, x, y, o.ang)) continue;
    baked(c, o, 0, x, y, 16, c => {
      for (const sd of [-1, 1]) { c.fillStyle = '#4a3a26'; for (let k = -9; k <= 9; k++) c.fillRect(Math.round(x + ux * sd * 5 + nx * k), Math.round(y + uy * sd * 5 + ny * k), 2, 1); }   // ditch spoil
      for (let k = -8; k <= 8; k += 3) for (const r of [-1.5, 1.5]) { const px = Math.round(x + nx * k + ux * r), py = Math.round(y + ny * k + uy * r); c.fillStyle = '#2a2a26'; c.fillRect(px + 1, py + 1, 2, 2); c.fillStyle = '#b8b4a8'; c.fillRect(px, py, 2, 2); c.fillStyle = '#e8e4d8'; c.fillRect(px, py, 1, 1); }   // concrete teeth
    });
  }
  // ditched cross-country routes: a red cross where the ditch cuts the route
  for (const f of FLANKS) if (f.ditched && f.dx !== undefined) drawDitch(c, f);
}

// ---------------------------------------------------------------------------
// BARBED WIRE AND ANTI-PERSONNEL MINEFIELDS
// Concertina wire across the road stops infantry in their tracks; wheeled vehicles
// snag on it and tracks slowly crush it flat. Anti-personnel fields (M14 and M16 mines)
// kill any infantryman who walks into them and chip at vehicles, until they run out.
// The engineers string and re-lay both once their dragon's teeth are in.
// ---------------------------------------------------------------------------
const CE_WIRE = [1, 1, 2, 2, 3], CE_APM = [1, 1, 2, 2, 3], APM_MINES = 6, APM_VEH = 30;
function ceRoadSpot(t, sep) {
  const R = t.st.range, taken = (G.wire || []).concat(G.apm || []);
  let best = null;
  for (const P of PATHS) for (let d = 60; d < P.len - 60; d += 14) {
    const q = pathAt(P, d, {}), dd = dist(q.x, q.y, t.x, t.y); if (dd > R || dd < 45) continue;
    if (taken.some(o => dist(o.x, o.y, q.x, q.y) < sep) || (G.obst || []).some(o => dist(o.x, o.y, q.x, q.y) < 40)) continue;
    if (wetD(q.x, q.y) < 16) continue;
    if (!best || dd < best.d) best = { x: q.x, y: q.y, ang: q.ang, d: dd };
  }
  return best;
}
function layWireMines(t, dt) {
  G.wire = G.wire || []; G.apm = G.apm || [];
  const lv = clamp(t.level, 1, 5) - 1;
  t.layCd = Math.max(0, (t.layCd || 0) - dt); if (t.layCd > 0) return;
  const H = ceUserHead(t);
  if (!t.job && H && H.k !== 'teeth') { t.userQ.shift(); t.job = { kind: H.k, site: H, p: 0, user: true }; }
  if (!t.job) {
    const kind = G.wire.filter(o => o.t === t).length < CE_WIRE[lv] ? 'wire' : G.apm.filter(o => o.t === t).length < CE_APM[lv] ? 'apm' : null; if (!kind) return;
    const site = ceRoadSpot(t, 70); if (!site) { t.layCd = 6; return; }
    t.job = { kind, site, p: 0 };
  }
  const J = t.job, S = J.site; if (ceCrew(t, S, J.kind, dt)) J.p += dt; t.crew.prog = J.p / (J.kind === 'wire' ? 3 : 4);
  t.ang = turnTo(t.ang, Math.atan2(S.y - t.y, S.x - t.x), 3 * dt);
  if (t.crew.st === 'work' && Math.random() < dt * 4) FX.puffDust(S.x + rand(-10, 10), S.y + rand(-6, 6), 1, .6);
  if (J.p < (J.kind === 'wire' ? 3 : 4)) return;
  t.job = null; t.layCd = 1.5; t.crew.st = 'back';
  if (J.kind === 'wire') {
    G.wire.push({ t, x: S.x, y: S.y, ang: S.ang, r: 30, hp: 100, user: !!J.user });
    if (!t.wireSaid) { t.wireSaid = true; tsay(t, pick(['Concertina wire is across the road. Their infantry will not like it.', 'Wire is strung. That will hold up the riflemen.']), { k: 'wire', gap: 30 }); }
  } else {
    G.apm.push({ t, x: S.x, y: S.y, ang: S.ang, r: 26, n: APM_MINES, cd: 0, seed: Math.floor(Math.random() * 1e4), user: !!J.user });
    if (!t.apmSaid) { t.apmSaid = true; tsay(t, pick(['Anti-personnel field is down and marked. Stay off it.', 'Toe-poppers are in. Their infantry walks into that, they do not walk out.']), { k: 'apm', gap: 30 }); }
  }
  HINTS.add('wire', 2);
}
function updWireMines(dt) {
  if (G.wire) {
    for (const w of G.wire) for (const e of G.enemies) if (e.alive && !e.air && e.def.r > 6 && !WHEELED[e.type] && dist(e.x, e.y, w.x, w.y) < w.r) w.hp -= 22 * dt; // tracks crush it flat
    const gone = G.wire.filter(w => w.hp <= 0); for (const w of gone) { FX.puffDust(w.x, w.y, 6, 1); if (w.user && G.towers.includes(w.t)) (w.t.userQ = w.t.userQ || []).push({ k: 'wire', x: w.x, y: w.y, ang: w.ang, r: 30 }); }
    if (gone.length) G.wire = G.wire.filter(w => w.hp > 0);
  }
  if (!G.apm) return;
  for (const f of G.apm) {
    f.cd -= dt; if (f.n <= 0) continue;
    for (const e of G.enemies) {
      if (!e.alive || e.air || e.para || f.n <= 0 || Math.abs(e.x - f.x) > f.r || Math.abs(e.y - f.y) > f.r || dist(e.x, e.y, f.x, f.y) > f.r) continue;
      const inf = e.def.r <= 6; if (!inf && (e.apf || (e.apf = new Set())).has(f)) continue; if (inf && f.cd > 0) continue;
      LASTBY = G.towers.includes(f.t) ? f.t : f.partisan ? { strike: { k: 'partisan', noBonus: true, dz: f.dz } } : null;
      if (inf) { hurt(e, 1e6, 'SA', 'ce'); f.cd = .35; FX.explode(e.x, e.y, .3, { silent: true, noShake: true, noCrater: true }); AU.noiseHit && AU.ctx && AU.noiseHit({ x: e.x, y: e.y, buf: AU.brown, type: 'lowpass', f: 900, dec: .12, gain: .14 }); }
      else { e.apf.add(f); hurt(e, APM_VEH, 'HE', 'ce'); FX.explode(e.x + rand(-6, 6), e.y + rand(-4, 4), .4, { silent: true, noShake: true, noCrater: true }); }
      LASTBY = null; f.n--;
      if (f.n <= 0) { const T = f.t; if (f.user && G.towers.includes(T)) (T.userQ = T.userQ || []).push({ k: 'apm', x: f.x, y: f.y, ang: f.ang, r: 26 }); if (G.towers.includes(T)) { T.layCd = Math.max(T.layCd || 0, 8); tsay(T, pick(['Minefield is spent. Re-laying it.', 'That field is used up. We will put down another.']), { k: 'apmspent', gap: 25 }); } }
    }
  }
  G.apm = G.apm.filter(f => f.n > 0); // fields stay live until spent, even if their engineers are gone
}
// wire: two staggered rows of concertina coil across the road on pickets;
// minefields: a taped-off rectangle, the mines as dark discs, and a red warning sign
function drawWireMines(c) {
  for (const w of G.wire || []) {
    const x = w.x / 2, y = w.y / 2, nx = -Math.sin(w.ang), ny = Math.cos(w.ang), ux = Math.cos(w.ang), uy = Math.sin(w.ang), worn = w.hp < 50; if (wireFine(c, x, y, w.ang, worn)) continue;
    baked(c, w, worn, x, y, 18, c => {
      for (const row of [-2.5, 2.5]) for (let k = -12; k <= 12; k++) {
        if (worn && ((k * 7 + row * 3) & 3) === 0) continue; // crushed gaps
        const o = row + Math.sin(k * 1.4 + row) * 1.3, px = Math.round(x + nx * k + ux * o), py = Math.round(y + ny * k + uy * o);
        c.fillStyle = 'rgba(20,18,14,.55)'; c.fillRect(px + 1, py + 1, 1, 1);
        c.fillStyle = (k + (row > 0 ? 1 : 0)) & 1 ? '#a8a89c' : '#e0e0d4'; c.fillRect(px, py, 1, 1);
      }
      for (const k of [-12, -6, 0, 6, 12]) for (const row of [-2.5, 2.5]) { c.fillStyle = '#4a3a26'; c.fillRect(Math.round(x + nx * k + ux * row), Math.round(y + ny * k + uy * row) - 2, 1, 3); }
    });
  }
  for (const f of G.apm || []) {
    const x = f.x / 2, y = f.y / 2, nx = -Math.sin(f.ang), ny = Math.cos(f.ang), ux = Math.cos(f.ang), uy = Math.sin(f.ang), A = 11, B = 9;
    if (f.partisan) { for (let i = 0; i < f.n; i++) { const a = (f.seed % 97) / 97 * 6 + i * 2.4, r = 2 + i * 3; if (mineletFine(c, x + Math.cos(a) * r + 1, y + Math.sin(a) * r + .5)) continue; c.fillStyle = '#2e2a1e'; c.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 2, 1); } continue; } // partisans do not mark their mines
    if (apmFine(c, f, x, y)) continue;
    baked(c, f, f.n, x, y, 22, c => {
      // marking tape round the edge, red and white
      for (let s2 = -A; s2 <= A; s2++) for (const e of [-B, B]) { c.fillStyle = (s2 & 2) ? '#c8281e' : '#f0e6c8'; c.fillRect(Math.round(x + ux * s2 + nx * e), Math.round(y + uy * s2 + ny * e), 1, 1); }
      for (let e = -B; e <= B; e++) for (const s2 of [-A, A]) { c.fillStyle = (e & 2) ? '#c8281e' : '#f0e6c8'; c.fillRect(Math.round(x + ux * s2 + nx * e), Math.round(y + uy * s2 + ny * e), 1, 1); }
      for (let i = 0; i < f.n; i++) { const a = ((f.seed % 97) / 97) * 6 + i * 2.399, r = 2 + ((f.seed * 7 + i * 13) % 7); const px = Math.round(x + Math.cos(a) * r * 1.2), py = Math.round(y + Math.sin(a) * r); c.fillStyle = '#23261a'; c.fillRect(px, py, 2, 2); c.fillStyle = '#7a7e66'; c.fillRect(px, py, 1, 1); }
      const sx = Math.round(x + nx * (B + 4)), sy = Math.round(y + ny * (B + 4));
      c.fillStyle = '#4a3a26'; c.fillRect(sx, sy, 1, 3); c.fillStyle = '#c8281e'; c.fillRect(sx - 2, sy - 3, 5, 3); c.fillStyle = '#f0e6c8'; c.fillRect(sx, sy - 2, 1, 1);
    });
  }
}
HINT_TXT.wire = ['Wire and minefields', 'Combat engineers string barbed wire across the roads in reach, which stops infantry almost dead, and lay anti-personnel minefields that kill infantry who walk in and damage vehicles a little. Tanks crush the wire; spent minefields are re-laid.'];

// ---------------------------------------------------------------------------
// CHOOSING THE GROUND: the player tells the engineers where each obstacle goes.
// Pick a kind, click a road point in reach; the preview shows the footprint, the
// dig time and why a spot is no good. When that kind is at its limit the oldest one
// (automatic sites first) is lifted and re-laid at the new spot, so nothing stacks.
// Fields and wire the player sited are re-laid in the same place once spent or crushed.
// ---------------------------------------------------------------------------
const CE_KIND = {
  teeth: { name: "DRAGON'S TEETH", short: 'TEETH', dig: 4, r: 40, what: 'Ditch and concrete teeth: slows every vehicle' },
  wire: { name: 'BARBED WIRE', short: 'WIRE', dig: 3, r: 30, what: 'Concertina: stops infantry, snags wheels, tracks crush it' },
  apm: { name: 'AP MINEFIELD', short: 'MINES', dig: 4, r: 26, what: `${APM_MINES} mines: kills infantry, chips at vehicles` },
};
function ceCaps(t) { const lv = clamp(t.level, 1, 5) - 1; return { teeth: t.st.sites, wire: CE_WIRE[lv], apm: CE_APM[lv] }; }
function ceHave(t, k) { return k === 'teeth' ? (G.obst || []).filter(o => o.t === t && !o.life) : (k === 'wire' ? G.wire || [] : G.apm || []).filter(o => o.t === t); }
function ceQueued() { const q = []; for (const t of G.towers) for (const s of t.userQ || []) q.push(s); return q; }
function ceCheck(t, x, y) {
  const nr = nearestRoad(x, y), p = { x: nr.x, y: nr.y, ang: nr.ang || 0 };
  if (nr.d > 40) return { ok: false, why: 'Must be on a road', p };
  const d = dist(p.x, p.y, t.x, t.y);
  if (d > t.st.range) return { ok: false, why: 'Out of range', p };
  if (d < 40) return { ok: false, why: 'Too close to the engineers', p };
  if (p.x < 30 || p.x > WW - 30 || p.y < 30 || p.y > WH - 30) return { ok: false, why: 'Off the edge of the sector', p };
  if (wetD(p.x, p.y) < 16) return { ok: false, why: 'In the water', p };
  if (inPosition(p.x, p.y, 4)) return { ok: false, why: 'On top of a position', p };
  const near = (G.obst || []).filter(o => !o.life).concat(G.wire || [], G.apm || [], ceQueued());
  if (near.some(o => dist(o.x, o.y, p.x, p.y) < (o.r || CE_KIND[o.k] && CE_KIND[o.k].r || 30) * .75 + 16)) return { ok: false, why: 'Too close to another obstacle', p };
  return { ok: true, p };
}
function ceLift(o) {   // take an obstacle up so it can be laid somewhere else
  FX.puffDust(o.x, o.y, 6, 1);
  G.obst = (G.obst || []).filter(x => x !== o); G.wire = (G.wire || []).filter(x => x !== o); G.apm = (G.apm || []).filter(x => x !== o);
}
function cePlace(t, k, x, y, pre, quiet) {
  const c = pre ? { ok: true, p: pre } : ceCheck(t, x, y);
  if (!c.ok) { floater(c.p.x, c.p.y - 14, c.why, '#ff6a4a', 1.2, 18); AU.click(); return false; }
  t.userQ = t.userQ || [];
  const cap = ceCaps(t)[k], have = ceHave(t, k), q = t.userQ.filter(s => s.k === k);
  if (have.length + q.length >= cap) {
    if (q.length) t.userQ.splice(t.userQ.indexOf(q[0]), 1);
    else { const o = have.find(o => !o.user) || have[0]; if (o) ceLift(o); if (k === 'teeth') t.plan = []; }
  }
  t.userQ.push({ k, x: c.p.x, y: c.p.y, ang: c.p.ang, r: CE_KIND[k].r });
  if (k === 'teeth') t.plan = [];   // once the player sites teeth, the engineers stop choosing their own
  FX.puffDust(c.p.x, c.p.y, 3, .6); if (quiet) return true; AU.click();
  tsay(t, pick([`Copy, ${CE_KIND[k].short.toLowerCase()} going in ${placeName(c.p.x, c.p.y)}.`, 'Roger, moving the dozer to it.', 'Wilco. We will have it in shortly.']), { k: 'cesite', gap: 6 });
  return true;
}
// an obstacle belt: the player picks one spot on a road and the engineers lay the lot there, in the order the
// enemy meets it: AP mines first, then the wire, then the ditch and dragon's teeth behind them
const CE_BELT = [['apm', -72], ['wire', -36], ['teeth', 0]];
function ceBelt(t, x, y) {
  let P = null, sb = 0, bd = 1e9;
  for (const Q of PATHS) { let s0 = pathNear(Q, x, y); for (let ds = -48; ds <= 48; ds += 3) { const s1 = clamp(s0 + ds, 0, Q.len), q = pathAt(Q, s1), d = dist(q.x, q.y, x, y); if (d < bd) { bd = d; P = Q; sb = s1; } } }   // coarse then fine, so the belt sits where you clicked
  if (!P || bd > 40) return { ok: false, why: 'Must be on a road', parts: [], at: { x, y } };
  sb = clamp(sb, 80, P.len - 10);
  const parts = CE_BELT.map(([k, off]) => { const s1 = sb + off, q = pathAt(P, s1), q2 = pathAt(P, s1 + 4); return { k, p: { x: q.x, y: q.y, ang: Math.atan2(q2.y - q.y, q2.x - q.x) } }; });
  for (const pt of parts) { const c = ceCheck(t, pt.p.x, pt.p.y); if (!c.ok) return { ok: false, why: c.why, parts, at: parts[2].p }; pt.p = c.p; }
  return { ok: true, parts, at: parts[2].p };
}
function cePlaceBelt(t, x, y) {
  const B = ceBelt(t, x, y);
  if (!B.ok) { floater(B.at.x, B.at.y - 14, B.why, '#ff6a4a', 1.2, 18); AU.click(); return false; }
  for (const pt of B.parts) cePlace(t, pt.k, pt.p.x, pt.p.y, pt.p, true);
  AU.click(); FX.puffDust(B.at.x, B.at.y, 4, .7);
  tsay(t, pick([`Copy, obstacle belt going in ${placeName(B.at.x, B.at.y)}. Mines, wire, then the teeth.`, 'Roger, moving the dozer to it. Mines and wire first.', 'Wilco. We will have the belt in shortly.']), { k: 'cesite', gap: 6 });
  return true;
}
function ceBelts(t) { const c = ceCaps(t); return Math.min(c.teeth, c.wire, c.apm); }
// the head of the player's queue, if it is the engineers' next job
function ceUserHead(t) { return (t.userQ || [])[0] || null; }
function drawCeSel() {
  const S = G.ceSel, t = S.t; if (!G.towers.includes(t)) { G.ceSel = null; return; }
  rangeCircle(t.x, t.y, t.st.range, '200,180,120');
  const K = CE_KIND[S.k];
  // what is already down, and what is waiting to be dug
  for (const k of Object.keys(CE_KIND)) for (const o of ceHave(t, k)) { const sx = o.x, sy = o.y; ctx.strokeStyle = k === S.k ? 'rgba(255,224,138,.9)' : 'rgba(200,190,160,.45)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx, sy, (o.r || 30) * .75, 0, TAU); ctx.stroke(); }
  for (const o of t.userQ || []) { const sx = o.x, sy = o.y; ctx.save(); ctx.setLineDash([4, 5]); ctx.strokeStyle = 'rgba(160,220,140,.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx, sy, o.r * .75, 0, TAU); ctx.stroke(); ctx.restore(); LAB.map(CE_KIND[o.k].short, sx, sy - o.r * .75 - 8, 15, '#b8e0a0', FU, 2); }
  if (UI.mx >= 0 && UI.my < 600) {
    const B = ceBelt(t, wX(UI.mx), wY(UI.my)), ok = B.ok;
    for (const pt of B.parts) {
      const R = CE_KIND[pt.k].r * .75, x = pt.p.x, y = pt.p.y;
      ctx.fillStyle = ok ? 'rgba(120,220,120,.18)' : 'rgba(255,90,60,.18)'; ctx.strokeStyle = ok ? 'rgba(150,240,140,.95)' : 'rgba(255,110,80,.95)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill(); ctx.stroke();
      LAB.map(CE_KIND[pt.k].short, x, y - R - 9, 13, ok ? '#d8f0c8' : '#ffb0a0');
    }
    const a = B.at, n = ceHave(t, 'teeth').length + (t.userQ || []).filter(o => o.k === 'teeth').length, full = n >= ceBelts(t), dig = CE_BELT.reduce((s, [k]) => s + CE_KIND[k].dig, 0);
    if (ok) { LAB.aim(`OBSTACLE BELT  ·  ${dig} s to lay`, a.x, a.y + 44, 17, '#d8f0c8'); if (full) LAB.aim('moves your oldest belt here', a.x, a.y + 66, 15, '#ffd890'); }
    else LAB.aim(B.why, a.x, a.y + 44, 17, '#ff8a6a');
  }
}
// the kind selector along the bottom while siting
function drawCeBar(up = 0) {
  const S = G.ceSel, t = S.t, caps = ceCaps(t), w = 420, x = LW / 2 - w / 2, cnt = k => ceHave(t, k).length + (t.userQ || []).filter(o => o.k === k).length;
  tagT(UI.touch ? 'SITE OBSTACLES  ·  tap a road in reach' : 'SITE OBSTACLES  ·  click a road in reach', LW / 2, 540 + up, 19, '#e8d8a8', FH);
  panel(x, 562 + up, w, 40, .95);
  T('OBSTACLE BELT', x + 14, 582 + up, 18, '#ffe08a', 'left', FH, 1);
  T(`mines ${cnt('apm')}/${caps.apm}   wire ${cnt('wire')}/${caps.wire}   teeth ${cnt('teeth')}/${caps.teeth}`, x + w - 14, 582 + up, 16, '#c8e0b0', 'right');
  hitR(x, 562 + up, w, 40, () => { }, { above: 522, title: 'Obstacle belt', sub: 'AP mines, then wire, then a ditch and dragon\'s teeth', lines: ['Laid together along the road where you click', 'Free; the engineers work through it in order', 'At the limit, your oldest belt is moved'] }, { id: 'ce_bar' });
}
// a line of text on a dark plate, for labels that sit over the map
function tagT(txt, x, y, size, col, font = FU) {
  ctx.font = `${size}px ${font}`; const w = ctx.measureText(txt).width + size * .9, h = size + 6; LAB.add(x - w / 2, y - h / 2 - 1, x + w / 2, y + h / 2);
  ctx.fillStyle = 'rgba(10,12,8,.78)'; ctx.fillRect(x - w / 2, y - h / 2 - 1, w, h); T(txt, x, y, size, col, 'center', font);
}
HINT_TXT.cesite = ['Siting obstacles', 'Click the engineers and choose SITE, then click a road in reach: they lay a whole obstacle belt there, AP mines, wire and dragon\'s teeth together. Until you do, they choose for themselves.'];

// ---------------------------------------------------------------------------
// THE WORK PARTY: three sappers walk out from the M9 to each site, build it piece by piece in front of you
// (stakes and coils for wire, mines going in one by one, blocks set along the ditch) and walk back.
// Work only starts once they are there.
// ---------------------------------------------------------------------------
const CREW_SPD = 58;
function ceCrew(t, site, kind, dt) {
  const C = t.crew = t.crew || { x: t.x, y: t.y + 14, st: 'home', prog: 0, kind: null, site: null, wk: 0 };
  if (!site) {   // heading home
    if (C.st === 'home') return false;
    C.st = 'back'; const d = dist(C.x, C.y, t.x, t.y + 14);
    if (d < 6) { C.st = 'home'; C.site = null; return false; }
    C.x += (t.x - C.x) / d * CREW_SPD * dt; C.y += (t.y + 14 - C.y) / d * CREW_SPD * dt; C.wk += dt * 9; return false;
  }
  if (C.site !== site) { C.site = site; C.kind = kind; C.prog = 0; if (C.st === 'home') { C.x = t.x; C.y = t.y + 14; } C.st = 'out'; }
  const d = dist(C.x, C.y, site.x, site.y);
  if (d > 8) { C.st = 'out'; C.x += (site.x - C.x) / d * CREW_SPD * dt; C.y += (site.y - C.y) / d * CREW_SPD * dt; C.wk += dt * 9; return false; }
  C.st = 'work'; C.wk += dt * 4; return true;
}
// the half-built obstacle and the men building it (drawn on the half-scale world canvas)
function drawCeWork(c) {
  for (const t of G.towers) {
    const C = t.crew; if (t.type !== 'ce' || !C || C.st === 'home') continue;
    const S = C.site, f = clamp(C.prog || 0, 0, 1);
    if (S && C.st === 'work') {
      const sx = S.x / 2, sy = S.y / 2, a = (S.ang || 0) + Math.PI / 2, ux = Math.cos(a), uy = Math.sin(a);
      if (C.kind === 'wire') {   // stakes first, then the concertina unrolled along them
        for (let k = -3; k <= 3; k++) { const px = Math.round(sx + ux * k * 3), py = Math.round(sy + uy * k * 3); c.fillStyle = '#4a3a24'; if (c === HD.c) hdRod(c, sx + ux * k * 3 + .5, sy + uy * k * 3 - .5, Math.PI / 2, 3, .6, '#6a5232'); else c.fillRect(px, py - 2, 1, 3); }
        const L = Math.round(7 * f); for (let k = -3; k < -3 + L; k++) { if (c === HD.c) { for (let r = 0; r < 3; r++) { const X = sx + ux * (k + r / 3) * 3 + .5, Y = sy + uy * (k + r / 3) * 3 - .5; for (let e = 0; e < 7; e++) { const q = e / 7 * TAU, w = (e + 1) / 7 * TAU, at = z => [X + Math.cos(z) * 1.3 * ux - Math.sin(z) * 1.9 * uy, Y + Math.cos(z) * 1.3 * uy + Math.sin(z) * 1.9 * ux]; hdLineThin(c, ...at(q), ...at(w), e < 4 ? '#c8c8bc' : '#7c7c72'); } } continue; } const px = Math.round(sx + ux * k * 3), py = Math.round(sy + uy * k * 3); c.fillStyle = '#9a9a90'; c.fillRect(px, py - 1, 3, 1); c.fillStyle = '#c8c8bc'; c.fillRect(px + 1, py - 2, 1, 1); }
      } else if (C.kind === 'apm') {   // mines going in one at a time, little spoil heaps beside them
        const n = Math.round(APM_MINES * f); let sd = 97; const rr = () => ((sd = (sd * 16807) % 2147483647) & 1023) / 1023;
        for (let k = 0; k < APM_MINES; k++) { const px = Math.round(sx + (rr() - .5) * 18), py = Math.round(sy + (rr() - .5) * 10); if (k < n) { if (mineletFine(c, px + 1, py + .5)) continue; c.fillStyle = '#3a3a2c'; c.fillRect(px, py, 2, 1); c.fillStyle = '#6a5a3a'; c.fillRect(px + 2, py, 1, 1); } else if (k < n + 2) { c.fillStyle = '#c8b030'; c.fillRect(px, py, 1, 1); } }   // yellow tape marks the next holes
      } else {   // the ditch scraped out, then concrete blocks set one by one
        c.fillStyle = 'rgba(60,46,30,.6)'; for (let k = -6; k <= 6; k++) c.fillRect(Math.round(sx + ux * k * 2), Math.round(sy + uy * k * 2), 2, 2);
        const n = Math.round(5 * f); for (let k = 0; k < n; k++) { const kk = (k - 2) * 4, px = Math.round(sx + ux * kk - uy * 4), py = Math.round(sy + uy * kk + ux * 4); if (toothFine(c, px + 1, py + 1)) continue; c.fillStyle = '#9a968c'; c.fillRect(px, py, 2, 2); c.fillStyle = '#c4c0b4'; c.fillRect(px, py, 1, 1); }
      }
    }
    drawSappers(c, t, C, S, f);
  }
}

/* the three men: in a file on the way there and back; on the job one digs or hammers at the next place, one kneels on the far side
   setting the last piece, and the third fetches from the stack. Each walks to where he is needed, so they never share a spot */
const SAPPERS = new WeakMap();
function sapperPlaces(C, S) {   // where each piece of the obstacle goes, art pixels from the site
  const a = (S.ang || 0) + Math.PI / 2, ux = Math.cos(a), uy = Math.sin(a), P = [];
  if (C.kind === 'wire') for (let k = -3; k <= 3; k++) P.push([ux * k * 3, uy * k * 3]);
  else if (C.kind === 'apm') { let sd = 97; const rr = () => ((sd = (sd * 16807) % 2147483647) & 1023) / 1023; for (let k = 0; k < APM_MINES; k++) P.push([(rr() - .5) * 18, (rr() - .5) * 10]); }
  else for (let k = -2; k <= 2; k++) P.push([ux * k * 4 - uy * 4, uy * k * 4 + ux * 4]);
  return { P, ux, uy };
}
function drawSappers(c, t, C, S, f) {
  const gb = t.branch === 'C', MN = gb ? SPR.sapGB : SPR.sapN, MW = gb ? SPR.sapWorkGB : SPR.sapWork;
  let K = SAPPERS.get(t); if (!K) SAPPERS.set(t, K = [0, 1, 2].map(i => ({ x: C.x / 2 - i * 4, y: C.y / 2, ang: 0, trip: 0 }))); const busy = C.st === 'work' && S, go = C.st === 'back' ? [t.x, t.y] : S ? [S.x, S.y] : [t.x, t.y], fa = Math.atan2(go[1] - C.y, go[0] - C.x), W = busy && sapperPlaces(C, S), n = W ? Math.min(W.P.length - 1, Math.floor(f * W.P.length)) : 0, sx = busy ? S.x / 2 : 0, sy = busy ? S.y / 2 : 0;
  if (busy) { const px = sx - W.uy * 15, py = sy + W.ux * 15; if (!hdPic(c, 'stack' + C.kind, px, py, 10, 8, R => { R.rect(1, 1.5, 8, 5, .3, hx('#5a4a30')); for (let i = 0; i < 6; i++) R.ell(2.4 + (i % 3) * 2.5, 3 + Math.floor(i / 3) * 2.2, 1.05, .95, 1.6, C.kind === 'wire' ? hx('#9a9a90') : C.kind === 'apm' ? hx('#5a6040') : hx('#a8a498'), .5); })) { c.fillStyle = '#5a4a30'; c.fillRect(Math.round(px) - 4, Math.round(py) - 2, 8, 5); c.fillStyle = C.kind === 'apm' ? '#5a6040' : '#a8a498'; c.fillRect(Math.round(px) - 3, Math.round(py) - 1, 6, 2); } }   // the stack they draw from
  for (let i = 0; i < 3; i++) {
    const u = K[i]; let tx, ty, look = fa, act = -1, load = false;
    if (!busy) { tx = C.x / 2 - Math.cos(fa) * i * 7; ty = C.y / 2 - Math.sin(fa) * i * 7; }
    else if (i < 2) { const q = W.P[clamp(n - i, 0, W.P.length - 1)], s = i ? -1 : 1, off = i && n === 0 ? W.P.length > 5 ? 6 : 5 : 0; tx = sx + q[0] + W.uy * 5 * s * -1 + W.ux * off; ty = sy + q[1] + W.ux * 5 * s + W.uy * off; look = Math.atan2(sy + q[1] - ty, sx + q[0] - tx); act = i ? WORK.set : C.kind === 'wire' ? WORK.swing : WORK.dig; }
    else { const out = u.trip % 2 === 0; load = out; const q = W.P[n], px = sx - W.uy * 15, py = sy + W.ux * 15; tx = out ? sx + q[0] - W.uy * 11 - W.ux * 8 : px + W.ux * 7; ty = out ? sy + q[1] + W.ux * 11 - W.uy * 8 : py + W.uy * 7; look = Math.atan2((out ? sy + q[1] : py) - ty, (out ? sx + q[0] : px) - tx); act = WORK.set; }
    if (gb && Math.hypot(tx * 2 - t.x, ty * 2 - t.y) < 50) { const q = heavyClear(t, tx * 2, ty * 2, S ? S.x : t.x, S ? S.y : t.y + 14); tx = q[0] / 2 + (i - 1) * 3; ty = q[1] / 2 + i * 2; }   /* round the Giant Viper's trailer, not over it */
    const dx = tx - u.x, dy = ty - u.y, d = Math.hypot(dx, dy), go1 = d > .6; if (d > 60) { u.x = tx; u.y = ty; } else if (go1) { const v = Math.min(d, ANIM.dt * (busy ? 17 : 38)); u.x += dx / d * v; u.y += dy / d * v; look = Math.atan2(dy, dx); u.at = G.t; } else if (i === 2 && busy && G.t - (u.at || 0) > 1.1) { u.trip++; u.at = G.t; }
    u.ang += angD(u.ang, look) * Math.min(1, ANIM.dt * 9); const M = animUnit(u, u.x * 2, u.y * 2, MN), x = u.x, y = u.y;
    if (go1 || act < 0) { const fr = M.v > 5 ? POSE.walk + Math.floor(M.d / 21 * 6) % 6 : POSE.walk; drawRotSh(c, MN, x + 1, y + 1, u.ang, fr); drawRot(c, MN, x, y, u.ang, fr); if (load) { const X = x + Math.cos(u.ang) * 3, Y = y + Math.sin(u.ang) * 3; c.fillStyle = C.kind === 'wire' ? '#9a9a90' : C.kind === 'apm' ? '#5a6040' : '#a8a498'; const col = c.fillStyle; c.fillStyle = '#1c1c16'; fleck(c, X - 2, Y - 1.5, 4, 3); c.fillStyle = col; fleck(c, X - 1.5, Y - 1, 3, 2); } continue; }
    const p = ((G.t + i * .4 + t.id * .3) / (act === WORK.dig ? 1.5 : 1)) % 1, k = act === WORK.dig ? [0, 1, 1, 2, 3, 3][Math.floor(p * 6)] : act === WORK.swing ? 4 + [0, 0, 1, 2, 2][Math.floor(p * 5)] : 7 + (p < .5 ? 0 : 1);
    drawRotSh(c, MW, x + 1, y + 1, u.ang, k); drawRot(c, MW, x, y, u.ang, k);
    if (k === 3) { c.fillStyle = '#6a5030'; for (let e = 0; e < 5; e++) { const q = (p - .667) * 3, a = u.ang - 1.2 - hash2(e, i, 4) * .6, r = 4 + q * (4 + hash2(e, 2, 5) * 4); fleck(c, x + Math.cos(a) * r, y + Math.sin(a) * r - Math.sin(q * Math.PI) * 2.5, 1, 1); } }   // the earth he throws
    if (k === 6 && p < .75) { c.fillStyle = '#ffe9b0'; fleck(c, x + Math.cos(u.ang) * 5, y + Math.sin(u.ang) * 5, 1, 1); }
  }
}
