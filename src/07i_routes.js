// ---------------------------------------------------------------------------
// SOVIET ROUTES: tracked vehicles cutting across country, and columns that
// switch to whichever road you have left weakest.
// ---------------------------------------------------------------------------
let FLANKS = [];
const TRACKED = { bmp: 1, t72: 1, t80: 1, shilka: 1 };

// A flank is a straight-ish run across the fields that cuts off a bend in a road. Same start and finish as the
// road, so a vehicle on it simply leaves the tarmac, churns across country and rejoins further down.
function genFlanks() {
  FLANKS = []; const cuts = [];
  const rng = mulberry(9100 + LV * 37 + MAPSEED), big = WW > 1700;   /* no run crosses a river, frozen or not: ground units cross only at bridges and pontoons (James, 21 Dec) */
  for (let pi = 0; pi < BASE_PATHS; pi++) {
    const P = PATHS[pi], S = [];
    for (let d = P.len * .1; d < P.len * .86; d += 24) { const q = pathAt(P, d); S.push({ d, x: q.x, y: q.y }); }
    const cands = [];
    for (let i = 0; i < S.length; i++) for (let j = i + 4; j < S.length; j++) {
      const a = S[i], b = S[j], ch = dist(a.x, a.y, b.x, b.y), pl = b.d - a.d;
      if (ch < 200 || ch > 700) continue;
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, nx = -(b.y - a.y) / ch, ny = (b.x - a.x) / ch;
      if (pl / ch >= 1.22) {                                     // shortcut across a bend
        // try a few curves: if the straightest run clips a fighting position, a wider sweep may go round it
        const r0 = (rng() - .5) * .2, r1 = rng();
        for (const k of [r0, r0 + .18, r0 - .18, r0 + .34, r0 - .34]) {
          const bow = k * ch, c = [mx + nx * bow, my + ny * bow];
          if (flankClear(a, b, c, 60)) { cands.push({ a, b, c, sc: (pl - ch) * (.85 + r1 * .3) + 100 - Math.abs(k - r0) * 60 }); break; }
        }
      } else if (ch > 300 && ch < 620 && (i + j) % 3 === 0) {    // bypass: swing wide round the road through the fields
        const w0 = rng(), w1 = rng(); let found = false;
        for (const sd of [-1, 1]) for (const wide of [150 + w0 * 60, 120, 210]) { if (found) break; const off = sd * wide, c = [mx + nx * off * 2, my + ny * off * 2];
          if (flankClear(a, b, c, 80)) { cands.push({ a, b, c, sc: 60 + w1 * 40 }); found = true; } }
      }
    }
    cands.sort((u, v) => v.sc - u.sc);
    if (!cuts.length || cuts.every(c => c.pi !== pi)) for (const c of cutCands(S, rng)) { cuts.push(Object.assign(c, { pi })); break; }
    const want = big ? 2 : 1;
    for (const c of cands) {
      if (FLANKS.filter(f => f.base === pi).length >= want) break;
      if (FLANKS.length >= (big ? 4 : 3)) break;
      if (FLANKS.some(f => f.base === pi && !(c.b.d < f.a.d - 80 || c.a.d > f.b.d + 80))) continue;   // don't overlap another flank on this road
      if (FLANKS.some(f => dist(f.c[0], f.c[1], c.c[0], c.c[1]) < 160)) continue;                     // merged roads share bends: one flank per bend
      FLANKS.push(mkFlank(pi, c.a, c.b, c.c));
    }
  }
  genCrossTracks(big);
  // lanes the Soviet engineers will cut through a wood partway through the mission (one, two on big maps)
  cuts.sort((u, v) => v.sc - u.sc);
  if (!feat('engineers')) return;   // only once Soviet engineers are in the order of battle
  const ow = () => 2 + Math.floor(rng() * Math.max(1, Math.min(4, WAVES.length - 4)));
  for (const c of cuts.slice(0, big ? 2 : 1)) { if (FLANKS.some(f => dist(f.c[0], f.c[1], c.c[0], c.c[1]) < 140)) continue; const f = mkFlank(c.pi, c.a, c.b, c.c); f.locked = true; f.trees = c.trees; f.openWave = ow(); FLANKS.push(f); }
  // no wood to cut? then one of the cross-country runs is blocked by hedgerows and ditches until the engineers bulldoze it
  if (!FLANKS.some(f => f.locked) && FLANKS.length) { const f = FLANKS[FLANKS.length - 1]; f.locked = true; f.trees = []; f.hedge = true; f.openWave = ow(); }
}
/* Cross-country tracks onto a different road (James, 18 Dec: "there should be a greater ability for the Soviets to
   move to a totally different road along a cross country track"). A track leaves one road, crosses the fields and
   joins another road further on, so a column can switch roads mid-battle without going back to the start. Same
   rules as the other flanks: clear of rivers, the coast, woods, farmhouses, other roads and every
   position. Its own random numbers, so the bend-cutting flanks are exactly as before. */
function genCrossTracks(big) {
  if (BASE_PATHS < 2) return;
  const rng = mulberry(9300 + LV * 41 + MAPSEED), best = [];
  // points along each road, and how far each is from every other road (once, not per pair of points)
  const S = []; for (let pi = 0; pi < BASE_PATHS; pi++) { const P = PATHS[pi], L = []; for (let d = P.len * .12; d < P.len * .85; d += 30) { const q = pathAt(P, d); L.push({ d, x: q.x, y: q.y, far: [] }); } S.push(L); }
  for (let pi = 0; pi < BASE_PATHS; pi++) for (const a of S[pi]) for (let pj = 0; pj < BASE_PATHS; pj++) a.far[pj] = pi === pj ? 0 : nearestOnPath(PATHS[pj], a.x, a.y).d;
  for (let pi = 0; pi < BASE_PATHS; pi++) for (let pj = 0; pj < BASE_PATHS; pj++) {
    if (pi === pj) continue; const A = PATHS[pi], B = PATHS[pj], cand = [];
    for (const a of S[pi]) { if (a.d > A.len * .72 || a.far[pj] < 80) continue;   // where the two roads run together there is nothing to cross to
      for (const b of S[pj]) { if (b.d < B.len * .15 || b.far[pi] < 80) continue;
        const ch = dist(a.x, a.y, b.x, b.y); if (ch < 180 || ch > 650) continue;
        const remA = A.len - a.d, remB = B.len - b.d; if (remB < 300 || remB > remA + 150) continue;   // onward, never back the way they came
        cand.push({ a, b, ch, sc: 400 - ch * .4 + (remA - remB) * .2 + rng() * 60 });
      } }
    cand.sort((u, v) => v.sc - u.sc);
    for (const k0 of cand.slice(0, 160)) {   // the clearance walk only for the most promising few
      const { a, b, ch } = k0, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, nx = -(b.y - a.y) / ch, ny = (b.x - a.x) / ch; let c = null;
      for (const k of [0, .18, -.18, .32, -.32]) { const cc = [mx + nx * k * ch, my + ny * k * ch]; if (flankClear(a, b, cc, 50)) { c = cc; break; } }
      if (c) { best.push({ pi, pj, a, b, c, sc: k0.sc }); break; }
    }
  }
  best.sort((u, v) => v.sc - u.sc); let n = 0;
  for (const t of best) {
    if (n >= (big ? 3 : 2)) break;
    if (FLANKS.some(f => dist(f.c[0], f.c[1], t.c[0], t.c[1]) < 180)) continue;   // spread them out
    FLANKS.push(mkCross(t.pi, t.pj, t.a, t.b, t.c)); n++;
  }
}
/* Every battle starts with the routes as the map drew them. RETRY fights on the same map, so without this the lanes the
   Soviet engineers had cut were already open, and routes ditched last time stayed closed (found 21 Dec). */
function resetFlanks() {
  for (const f of FLANKS) { f.locked = f.openWave !== undefined; f.used = 0; for (const k of ['ditched', 'spanned', 'dx', 'dy', 'cutting', 'cutT', 'order', 'felled']) delete f[k]; }
}
function mkCross(pi, pj, a, b, c) {
  const A = PATHS[pi], B = PATHS[pj], pts = [];
  for (let i = 0; i < A.pts.length && A.cum[i] <= a.d; i++) pts.push(A.pts[i]);
  const n = Math.ceil(dist(a.x, a.y, b.x, b.y) * 1.2 / 8);
  for (let k = 0; k <= n; k++) pts.push(qb(a, b, c, k / n));
  for (let i = 0; i < B.pts.length; i++) if (B.cum[i] > b.d) pts.push(B.pts[i]);
  return { base: pi, to: pj, cross: true, a, b, c, P: rawPath(pts), used: 0 };
}
// candidate cut lanes: a short run through woodland (several trees, but no houses or positions in the way)
function cutCands(S, rng) {
  const out = [];
  for (let i = 0; i < S.length; i += 2) for (let j = i + 6; j < S.length; j += 2) {
    const a = S[i], b = S[j], ch = dist(a.x, a.y, b.x, b.y), pl = b.d - a.d; if (ch < 200 || ch > 520 || pl / ch < 1.15) continue;
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, nx = -(b.y - a.y) / ch, ny = (b.x - a.x) / ch, bow = (rng() - .5) * .2 * ch, c = [mx + nx * bow, my + ny * bow];
    const n = Math.ceil(ch / 10), trees = new Set(); let ok = true, off = 0;
    for (let k = 1; k < n && ok; k++) {
      const t = k / n, [x, y] = qb(a, b, c, t);
      if (x < 40 || y < 40 || x > WW - (MAP.igb ? 190 : MAP.border ? 110 : 40) || y > WH - 40) ok = false;
      else if ((RIVERP && riverD(x, y) < 34) || coastD(x, y) < 34) ok = false;
      else { const nr = nearestRoad(x, y); off = Math.max(off, nr.d); if (t > .18 && t < .82 && nr.d < 28) ok = false; }
      if (ok && (inPosition(x, y, 12) || (TERRAIN.houses || []).some(h => dist(h[0], h[1], x, y) < 12 + Math.max(10, h[2] || 0)))) ok = false;
      if (ok) for (const tr of TF.near(x, y, 14)) if (dist(tr.x, tr.y, x, y) < tr.r * .8 + 10) trees.add(tr);
    }
    if (ok && off > 70 && trees.size >= 2) out.push({ a, b, c, trees: [...trees], sc: (pl - ch) + trees.size * 4 });
  }
  return out.sort((u, v) => v.sc - u.sc).slice(0, 1);
}
// partway through the mission the engineers go to work: trees fall one after another along the lane, then
// armour starts using it
function updCutLanes(dt) {
  for (const f of FLANKS) {
    if (!f.locked) continue;
    if (!f.cutting && G.wave >= f.openWave && G.spawning) {
      f.cutting = true; f.cutT = 0; f.order = f.trees.slice().sort((p, q) => dist(p.x, p.y, f.a.x, f.a.y) - dist(q.x, q.y, f.a.x, f.a.y));
      const [mx, my] = qb(f.a, f.b, f.c, .5);
      RADIO.say('scout', f.hedge ? pick([`Soviet engineers with a dozer ${placeName(mx, my)}, filling the ditches and pushing through the hedgerows. They are making a new route.`, `Engineer tanks ${placeName(mx, my)}, ploughing a track across the fields.`]) : pick([`Soviet engineers in the woods ${placeName(mx, my)}! They are cutting a lane for the tanks!`, `Chainsaws and a dozer ${placeName(mx, my)}. They are clearing a route through the trees.`]), { col: '#ff8a6a', pri: 2, at: [mx, my] });
    }
    if (!f.cutting) continue;
    f.cutT += dt; const k = Math.min(f.order.length, Math.floor(f.cutT / 1.1));
    while ((f.felled || 0) < k) { const tr = f.order[f.felled = (f.felled || 0) + 1, f.felled - 1]; if (!tr.burnt) { tr.burnt = true; tr.burn = 0; TF.char(tr); } FX.blob(tr.x, tr.y, RAMP.dust, 2, rand(6, 10), rand(1, 1.8), { a: .7 }); FX.debris(tr.x, tr.y, 4, { pow: .5 }); AU.thud && AU.thud(tr.x, .4); }
    if (f.hedge && Math.random() < dt * 4) { const [hx, hy] = qb(f.a, f.b, f.c, Math.min(1, f.cutT / 8)); FX.blob(hx + rand(-6, 6), hy + rand(-6, 6), RAMP.dust, 2, rand(6, 10), rand(1, 1.6), { a: .7 }); FX.tracks(hx, hy, Math.atan2(f.b.y - f.a.y, f.b.x - f.a.x), 7); }
    if (k >= f.order.length && f.cutT > Math.max(8, f.order.length * 1.1 + 1.5)) {
      f.locked = false; const [mx, my] = qb(f.a, f.b, f.c, .5);
      RADIO.say('scout', `The new route ${placeName(mx, my)} is open. Expect armour on it.`, { col: '#ff8a6a', pri: 2, at: [mx, my] });
      floater(mx, my - 20, 'NEW ROUTE OPEN', '#ffb040', 3, 22);
    }
  }
}
// things a vehicle can't drive through: trees, houses and your fighting positions
function obstaclesNear(x, y, R, noTowers) {
  const out = [];
  for (const t of TF.near(x, y, R + 12)) if (!t.burnt || t.r > 8) out.push([t.x, t.y, t.r * .8 + 5]);
  for (const h of TERRAIN.houses || []) { const hr = Math.max(16, (h[2] || 0) + 6); if (Math.abs(h[0] - x) < R + hr + 4 && Math.abs(h[1] - y) < R + hr + 4) out.push([h[0], h[1], hr]); }   /* true-scale houses (20 Dec) */
  if (G && !noTowers) for (const t of G.towers) if (Math.abs(t.x - x) < R + 30 && Math.abs(t.y - y) < R + 30) out.push([t.x, t.y, 26]);
  return out;
}
const blockedAt = (x, y, pad = 0, noTowers) => obstaclesNear(x, y, 20, noTowers).some(([ox, oy, r]) => dist(x, y, ox, oy) < r + pad);
const POS_RX = 42, POS_RY = 34;
function inPosition(x, y, m = 10, list = SLOTS) { for (const s of list) { const sx = s.x ?? s[0], sy = s.y ?? s[1]; if (((x - sx) / (POS_RX + m)) ** 2 + ((y - sy) / (POS_RY + m)) ** 2 < 1) return true; } return false; }
const qb = (a, b, c, t) => { const u = 1 - t; return [u * u * a.x + 2 * u * t * c[0] + t * t * b.x, u * u * a.y + 2 * u * t * c[1] + t * t * b.y]; };
function flankClear(a, b, c, minOff) {
  const n = Math.ceil(dist(a.x, a.y, b.x, b.y) / 12);
  let off = 0;
  for (let k = 1; k < n; k++) {
    const t = k / n, [x, y] = qb(a, b, c, t);
    if (x < 40 || y < 40 || x > WW - (MAP.igb ? 190 : MAP.border ? 110 : 40) || y > WH - 40) return false;
    if (RIVERP && riverD(x, y) < 34) return false;        // rivers stop vehicles, even frozen ones: bridges only
    if (coastD(x, y) < 34) return false;
    const nr = nearestRoad(x, y); if (t > .18 && t < .82 && nr.d < 28) return false;  // a real cross-country run, not along another road
    off = Math.max(off, nr.d);
    if (inPosition(x, y, 12)) return false;                                           // never through a fighting position, not even its edge
    if (t > .06 && t < .94 && blockedAt(x, y, 8, true)) return false;                        // nor through woods or a farmhouse
  }
  return off > minOff;
}
function mkFlank(pi, a, b, c) {
  const P = PATHS[pi], pts = [];
  for (let i = 0; i < P.pts.length && P.cum[i] <= a.d; i++) pts.push(P.pts[i]);
  const n = Math.ceil(dist(a.x, a.y, b.x, b.y) * 1.2 / 8);
  for (let k = 0; k <= n; k++) pts.push(qb(a, b, c, k / n));
  for (let i = 0; i < P.pts.length; i++) if (P.cum[i] > b.d) pts.push(P.pts[i]);
  return { base: pi, a, b, c, P: rawPath(pts), used: 0 };
}
function flankChance(type) {
  if (!TRACKED[type] || !feat('flank') || !FLANKS.length) return 0;
  const W = G && G.wx, frozen = THEMES[MAP.theme] && (THEMES[MAP.theme].snow || THEMES[MAP.theme].ice);
  let p = .28 + Math.min(.12, LV * .012);
  if (frozen) p += .18;                                  // ground frozen hard: perfect tank going
  if (W === 'rain' || W === 'storm') p -= .14;           // mud: they keep to the roads
  return clamp(p, 0, .6);
}
function pickFlank(type, path, d) {
  if (d > 0) return null;
  const F = FLANKS.filter(f => f.base === path && !f.locked && !f.ditched);   // (checked after the dice, as before, so missions without cross tracks play exactly as they did)
  // a track onto a road you hold more weakly than this one is more tempting, and is taken more often
  const X = F.filter(f => f.cross); let p = flankChance(type), weak = null;
  if (X.length && G.towers.length && p > 0) {
    if (!G.strC || G.strC.w !== G.wave || G.strC.n !== G.towers.length) { G.strC = { w: G.wave, n: G.towers.length, s: [] }; for (let i = 0; i < BASE_PATHS; i++) G.strC.s.push(pathStrength(i)); }
    const S = G.strC.s; weak = X.reduce((m, f) => (!m || S[f.to] < S[m.to] ? f : m), null);
    if (S[path] > S[weak.to] * 1.3 + 2) p = Math.min(.75, p + .22); else weak = null;
  }
  if (Math.random() >= p || !F.length) return null;
  const f = weak && Math.random() < .6 ? weak : pick(F); f.used++;
  const nm = EDEF[type].name.split(' ')[0], [mx, my] = qb(f.a, f.b, f.c, .5);
  const line = f.cross ? pick([`${nm}s leaving the road ${placeName(f.a.x, f.a.y)}, cutting across country to the other road!`, `Armour off the tarmac ${placeName(f.a.x, f.a.y)}. They are switching roads across the fields${placeName(f.b.x, f.b.y) === placeName(f.a.x, f.a.y) ? '' : `, coming out ${placeName(f.b.x, f.b.y)}`}!`])
    : pick([`Armour leaving the road ${placeName(f.a.x, f.a.y)}! ${nm}s going cross-country!`, `They are off the tarmac ${placeName(f.a.x, f.a.y)}, cutting across the fields.`, `Tracks in the fields ${placeName(mx, my)}. Armour flanking the road.`]);
  if (G.flankSaid === undefined || G.t - G.flankSaid > 45) {   /* one call every 45 seconds at most (it read G.time, which does not exist, so it never held back). The line is picked either way, so the battle's random numbers are as they were */
    G.flankSaid = G.t;
    RADIO.say('scout', line, f.cross ? { col: '#ff8a6a', pri: 1, at: [mx, my] } : { col: '#ff8a6a', at: [mx, my], key: 'flank' });
    if (!G.flankHint) { G.flankHint = true; HINTS.add && HINTS.add('flank'); }
  }
  return f.P;
}

// how much firepower covers each road: positions' level × the share of the road inside their reach
function pathStrength(pi) {
  const P = PATHS[pi], S = []; for (let d = 0; d < P.len; d += 40) S.push(pathAt(P, d, {}));
  let s = 0;
  for (const t of G.towers) { const r = (t.st && (t.st.range || (t.st.milan && t.st.milan.range))) || 200; let c = 0; for (const q of S) if (dist(q.x, q.y, t.x, t.y) <= r) c++; s += (t.level || 1) * c / S.length * 10; }
  return s;
}
// once a few columns have been mauled, the Soviets send later groups down whichever road is held weakest
function divertWave(groups) {
  if (!feat('divert') || BASE_PATHS < 2 || G.wave < 2) return groups;
  const str = []; for (let i = 0; i < BASE_PATHS; i++) str.push(pathStrength(i));
  const weak = str.indexOf(Math.min(...str)), pchance = .4 + Math.min(.3, LV * .025);
  let moved = 0;
  const out = groups.map(g => {
    const [st, type, n, iv, path] = g;
    if (path === weak || EDEF[type] && EDEF[type].air || EDEF[type] && EDEF[type].boss) return g;
    if (str[path] < str[weak] * 1.35 + 2 || Math.random() > pchance) return g;
    moved++; return [st, type, n, iv, weak];
  });
  if (moved) {
    const q = pathAt(PATHS[weak], 220), names = ['northern', 'southern', 'third'], short = ['north', 'south', 'third'][weak] || 'other';
    RADIO.say('scout', pick([`Column has changed direction. They are switching to the ${BASE_PATHS > 2 ? names[weak] || 'other' : weak ? 'southern' : 'northern'} road. They have seen where we are strongest.`, `Enemy rerouting! Lead groups heading for the ${short} road where we are thin.`]), { col: '#ff8a6a', pri: 2, at: [q.x, q.y] });
    G.diverted = (G.diverted || 0) + moved; floater(q.x, q.y - 30, 'COLUMN REROUTED HERE', '#ff8a6a', 3.5, 22); HINTS.add('divert');
  }
  return out;
}

// dashed amber arrows across the fields marking where armour may cut across, shown before and between waves
function drawFlankRoutes() {
  if (!FLANKS.length || !feat('flank') || !(SCREEN === 'play')) return;
  const live = G.spawning || G.enemies.some(e => !e.air);
  const a = live ? .22 : .5 + Math.sin(performance.now() / 300) * .12;
  ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#ffb040'; ctx.lineWidth = 3; ctx.setLineDash([10, 9]); ctx.lineDashOffset = -performance.now() / 60;
  for (const f of FLANKS) {
    if (f.locked && !f.cutting) continue;
    ctx.strokeStyle = f.locked ? '#ff5a3a' : '#ffb040';
    ctx.beginPath(); const n = 24; for (let k = 0; k <= n; k++) { const [x, y] = qb(f.a, f.b, f.c, k / n); if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke();
    // arrowhead at the far end
    const ex = f.b.x, ey = f.b.y, [px, py] = qb(f.a, f.b, f.c, .88), an = Math.atan2(ey - py, ex - px);
    ctx.setLineDash([]); ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex - Math.cos(an - .5) * 16, ey - Math.sin(an - .5) * 16); ctx.moveTo(ex, ey); ctx.lineTo(ex - Math.cos(an + .5) * 16, ey - Math.sin(an + .5) * 16); ctx.stroke(); ctx.setLineDash([10, 9]);
  }
  ctx.setLineDash([]); ctx.restore();
  if (!live && !G.menu && !G.sel && !(UI.hover && UI.hover.info)) { ctx.save(); ctx.globalAlpha = .8; for (const f of FLANKS) { if (f.locked && !f.cutting) continue; const [lx, ly] = qb(f.a, f.b, f.c, .5); LAB.map(f.locked ? 'LANE BEING CUT' : 'CROSS-COUNTRY', lx, ly - 14, 14, '#ffc060'); } ctx.restore(); }
}
