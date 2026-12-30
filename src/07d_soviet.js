// ---------------------------------------------------------------------------
// SOVIET SUPPORT ARMS: combat engineers (mine clearing, pontoon bridging),
// divisional artillery with counter-battery fire, and two new command bosses.
// ---------------------------------------------------------------------------
Object.assign(EDEF, {
  eng: { name: 'Combat Engineer', hp: 70, spd: 32, arm: 0, bounty: 8, lives: 1, block: 'yes', dps: 5, r: 6 },
  bossSpot: { name: 'PRP-3 Artillery Spotter', hp: 2600, spd: 24, arm: 2, bounty: 300, lives: 6, block: 'no', dps: 0, r: 14, boss: true },
  bossCmd: { name: 'BMP Command Group', hp: 3400, spd: 22, arm: 2, bounty: 350, lives: 8, block: 'no', dps: 0, r: 15, boss: true },
});
Object.assign(THREAT, {
  eng: 'Sappers. They stop to lift your mines and Claymores and to clear trees and rubble off the road. On river maps they build a pontoon bridge. Kill them while they work.',
  bossSpot: 'Artillery observation vehicle. While it lives, Soviet guns fire far more often and harder. Kill it fast.',
  bossCmd: 'Regimental command post. Units near it move faster and shrug off damage. Cannot be blocked.',
});
Object.assign(NAME1, { eng: 'sappers', bossSpot: 'the artillery spotter', bossCmd: 'the command group' });
Object.assign(SHORT, { eng: 'Sapper', bossSpot: 'spotter', bossCmd: 'command BMP' });
Object.assign(PLURAL, { eng: 'sappers', bossSpot: 'an artillery spotter', bossCmd: 'a regimental command group' });
Object.assign(ENEMY_INFO, {
  eng: { title: 'Combat engineer', weap: 'AKS-74, mine detector, demolition charges', weak: 'Any infantry fire. Kill them before they clear your mines or finish a bridge.' },
  bossSpot: { title: 'PRP-3 "Val" artillery spotter', weap: 'Small Fred radar, laser rangefinder, 7.62mm MG', weak: 'Cannot be blocked. Kill it and the barrages slacken.' },
  bossCmd: { title: 'BMP-1KSh command vehicle', weap: 'Radio masts, 7.62mm MG, escorts', weak: 'Cannot be blocked. Units inside its ring move 30% faster and take 30% less damage.' },
});
Object.assign(SIGHT, {
  eng: 'Sappers with mine detectors! They are going to lift our mines.',
  bossSpot: 'Command vehicle with a radar mast, that is an artillery spotter! It is calling fire on us!',
  bossCmd: 'Command BMP with a forest of antennas. That is regimental HQ, and everything around it is moving faster!',
});
HINT_TXT.bridge = ['Pontoon bridge', 'The engineers have bridged the river. Some enemies will now take the shortcut, so cover the new crossing.'];
HINT_TXT.sovArty = ['Soviet artillery', 'Soviet guns off the map shell your positions. Each barrage gives away the battery: your artillery fires back automatically. Enough counter-battery fire silences it for a while. MLRS and the 8-inch are best at it.'];
HINT_TXT.bossSpot = ['Artillery spotter', 'The PRP-3 directs Soviet artillery. While it is alive, barrages come three times as often. Kill it first.'];
HINT_TXT.bossCmd = ['Command group', 'The BMP command post rallies everything within its red ring: 30% faster and 30% tougher. Strike the command vehicle, not the escorts.'];

// -------------------------------- engineers ---------------------------------
function rawPath(pts) { const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1])); return { pts, cum, len: cum[cum.length - 1] }; }
let BASE_PATHS = 0;
/* Where the sappers bridge (James, 18 Dec). The old rule needed a road that loops back across the river, and no map
   has one: every road runs across the map and over the river once, at its own bridge, so no pontoon was ever built.
   Soviet engineers bridged to get round a defended crossing, so the first sapper on the move plans one against the
   positions you have built then: a track from its road down to the bank, a pontoon straight across the river well
   away from any road bridge, and a track up the far bank to a road (the same one or another), chosen to skip the
   most of your guns' fire for at most a modest detour. Tracks may cut through a little woodland, never a house or
   a position. Before anything is built it takes the shortest crossing it can find. */
const BR = { detour: 500, fromBridges: 110, track: 300, wood: .25, step: 16 };   // longest extra way, closest a pontoon may be to a road bridge, longest track to the bank, share of a track in woods, river sampling
function chordFire(a, b, T) { let f = 0; const n = 12, d = dist(a[0], a[1], b[0], b[1]) / n; for (let k = 1; k <= n; k++) { const x = lerp(a[0], b[0], k / n), y = lerp(a[1], b[1], k / n); for (const t of T) if (dist(x, y, t.x, t.y) < t.r) f += d * t.w; } return f; }
// does a stretch of road between two points get its feet wet (checked every 4 px: the river is narrow)
function wetBetween(p, q) { const n = Math.max(1, Math.ceil(dist(p[0], p[1], q[0], q[1]) / 4)); for (let k = 0; k <= n; k++) if (riverD(lerp(p[0], q[0], k / n), lerp(p[1], q[1], k / n)) < 8) return true; return false; }
// where the roads already cross the river
function roadCrossings() {
  const out = []; for (const P of PATHS) for (let k = 0; k < P.pts.length - 1; k++) if (wetBetween(P.pts[k], P.pts[k + 1])) { out.push(P.pts[k]); out.push(P.pts[k + 1]); }
  return out;
}
const nearHouse = (x, y, r) => (TERRAIN.houses || []).some(h => { const g = Math.max(0, (h[2] || 0) - 8); return Math.abs(h[0] - x) < r + g && Math.abs(h[1] - y) < r + g; });   /* true-scale houses (20 Dec) */
// a straight track a-b over dry land: clear of houses, positions and other roads, through little woodland
function trackOk(a, b, roadEnds, woods = BR.wood, house = 20) {
  const n = Math.max(2, Math.ceil(dist(a[0], a[1], b[0], b[1]) / 6)); let wood = 0;
  for (let k = 1; k < n; k++) {
    const x = lerp(a[0], b[0], k / n), y = lerp(a[1], b[1], k / n);
    if (riverD(x, y) < 9 && k < n - 1) return false;   // a track does not ford the river itself
    if (inPosition(x, y, 12) || nearHouse(x, y, house)) return false;
    if (k > n * .3 && nearestRoad(x, y).d < 24 && roadEnds.every(r => dist(x, y, r[0], r[1]) > 40)) return false;   // nor run along another road
    if (blockedAt(x, y, 4, true) && ++wood > n * woods) return false;
  }
  return true;
}
/* span: for a bridging tank (07zzl_mtu.js), which needs room to line up: how far from the middle of the river its straight run begins and ends,
   and a check of the ground its bridge will lie on */
function findBridgeSite(pa = null, from = 200, span = null) {
  if (!RIVERP) return null;
  const T = (G.towers || []).filter(t => !t.lifted).map(t => ({ x: t.x, y: t.y, r: towerRange(t.type, t.level, t.branch), /* support units: no reach, so no threat */ w: t.type === 'trench' ? .6 : 1 }));
  const X = roadCrossings(), hw = 8 * RIVER_K + 4, hn = span ? span.near : hw, hf = span ? span.far : hw, trk = span ? span.track : BR.track, det = span ? span.detour : BR.detour;
  for (const S of span ? span.sites : mtuSites()) X.push(S);
  // per road, once: where it next crosses the river, the fire it has run through so far
  const R = PATHS.map(P => {
    const N = P.pts.length, nextWet = new Array(N).fill(-1), F = new Array(N).fill(0);
    for (let k = N - 2; k >= 0; k--) nextWet[k] = wetBetween(P.pts[k], P.pts[k + 1]) ? k + 1 : nextWet[k + 1];
    for (let k = 1; k < N; k++) { const p = P.pts[k], q = P.pts[k - 1], d = dist(p[0], p[1], q[0], q[1]); let f = 0; for (const t of T) if (dist(p[0], p[1], t.x, t.y) < t.r) f += d * t.w; F[k] = F[k - 1] + f; }
    return { nextWet, F };
  });
  const cand = [];
  for (let s = BR.step; s < RIVERP.len - BR.step; s += BR.step) {
    const r = pathAt(RIVERP, s); if (r.x < 60 || r.y < 60 || r.x > WW - 60 || r.y > WH - 60) continue;
    if (X.some(x => dist(x[0], x[1], r.x, r.y) < (span ? span.clear : BR.fromBridges))) continue;   // well away from the road bridges
    for (const turn of span ? span.skew : [0]) {
      const nx = -Math.sin(r.ang + turn), ny = Math.cos(r.ang + turn);   // a bridging tank may cross a little on the slant
      if (!span && [-1, 1].some(q => nearHouse(r.x + q * nx * hw, r.y + q * ny * hw, 20) || inPosition(r.x + q * nx * hw, r.y + q * ny * hw, 12))) continue;
      for (const q of [-1, 1]) {
        const near = [r.x + q * nx * hn, r.y + q * ny * hn], far = [r.x - q * nx * hf, r.y - q * ny * hf]; if (span && !span.ok(r, -q * nx, -q * ny)) continue;
        PATHS.forEach((A, ia) => { if (pa !== null && ia !== pa) return; const RA = R[ia];
          for (let i = 0; i < A.pts.length; i++) {
            const a = A.pts[i], remA = A.len - A.cum[i], l1 = dist(a[0], a[1], near[0], near[1]);
            if (A.cum[i] < from || remA < 300 || RA.nextWet[i] < 0 || l1 > trk || l1 < 20) continue;   // the near road, with the river still ahead
            if (dist(a[0], a[1], far[0], far[1]) < l1) continue;   // and on the near side
            if (span && !span.turn(a, near, far)) continue;
            PATHS.forEach((B, ib) => { const RB = R[ib];
              for (let j = 0; j < B.pts.length; j++) {
                const b = B.pts[j], l2 = dist(b[0], b[1], far[0], far[1]);
                if (RB.nextWet[j] >= 0 || l2 > trk || l2 < 20 || dist(b[0], b[1], near[0], near[1]) < l2) continue;   // across already, on the far side
                if (span && !span.turn(near, far, b)) continue;
                const remB = B.len - B.cum[j]; if (remB < 220) continue;
                const way = l1 + hn + hf + l2 + remB, gain = remA - way; if (-gain > det) continue;
                const dodge = T.length ? (RA.F[A.pts.length - 1] - RA.F[i]) - chordFire(a, near, T) - chordFire(far, b, T) - (RB.F[B.pts.length - 1] - RB.F[j]) : 0;
                cand.push({ score: dodge + gain * .25, ia, i, ib, j, near, far, gain, dodge });
              }
            });
          }
        });
      }
    }
  }
  cand.sort((p, q) => q.score - p.score);
  const memo = new Map(), ok = (pi, k, q) => { const key = pi + ':' + k + ':' + Math.round(q[0]) + ',' + Math.round(q[1]); if (!memo.has(key)) { const p = PATHS[pi].pts[k]; memo.set(key, trackOk(p, q, [p], ...(span ? [span.woods, 14] : []))); } return memo.get(key); };
  for (let c = 0; c < cand.length && memo.size < 3000; c++) {   // each track is walked once, however many crossings share it
    const C = cand[c], a = PATHS[C.ia].pts[C.i], b = PATHS[C.ib].pts[C.j];
    if (!ok(C.ia, C.i, C.near) || !ok(C.ib, C.j, C.far)) continue;
    return { path: C.ia, pathB: C.ib, i: C.i, j: C.j, s1: PATHS[C.ia].cum[C.i], gain: C.gain, dodge: C.dodge, score: C.score, a, b, via: [a, C.near, C.far, b] };
  }
  return null;
}
// a point a fraction f of the way along the crossing (track, pontoon, track)
function bridgeAt(S, f) {
  const V = S.via, L = []; let tot = 0; for (let k = 1; k < V.length; k++) { const d = dist(V[k - 1][0], V[k - 1][1], V[k][0], V[k][1]); L.push(d); tot += d; }
  let s = clamp(f, 0, 1) * tot; for (let k = 0; k < L.length; k++) { if (s <= L[k] || k === L.length - 1) { const t = L[k] ? clamp(s / L[k], 0, 1) : 0; return [lerp(V[k][0], V[k + 1][0], t), lerp(V[k][1], V[k + 1][1], t)]; } s -= L[k]; }
  return V[V.length - 1];
}
function setupEngineers() {
  PATHS.length = BASE_PATHS || PATHS.length; BASE_PATHS = PATHS.length;
  G.bsite = null; G.bplan = feat('engineers') && !!RIVERP; G.bnone = new Set(); G.bhalf = {};   // planned when the first sapper nears the river
}
// the first sapper on the move plans the crossing, against the positions as they stand
function planBridge(e) {
  if (!G.bplan || G.bsite) return; G.bplan = false;
  const H = G.bhalf[e.path]; if (H && e.d < H.s1) { delete G.bhalf[e.path]; if (trackOk(H.a, H.via[1], [H.a]) && trackOk(H.b, H.via[2], [H.b])) { G.bsite = H; return; } }   /* unless a position now stands on its track */
  let S = findBridgeSite(e.path, e.d + 60);
  if (!S) { G.bnone.add(e.path); S = findBridgeSite(null, 200); }   /* no crossing for this road: remembered, or its sappers drop the other road's site and search again every frame (30 ms a time) */
  if (S) G.bsite = Object.assign(S, { prog: 0, done: false, idx: -1 });
}
function openBridge() {
  const S = G.bsite, P = PATHS[S.path], pts = P.pts.slice(0, S.i + 1);
  for (let k = 1; k < S.via.length; k++) { const p = S.via[k - 1], q = S.via[k], n = Math.max(1, Math.ceil(dist(p[0], p[1], q[0], q[1]) / 8)); for (let m = 1; m <= n; m++) pts.push([lerp(p[0], q[0], m / n), lerp(p[1], q[1], m / n)]); }
  pts.pop();   // (b itself comes next, from the far road)
  for (const p of PATHS[S.pathB ?? S.path].pts.slice(S.j)) pts.push(p);   // on along the far road (the same one, or another)
  S.done = true; S.idx = PATHS.length; PATHS.push(rawPath(pts));
  RADIO.say('scout', `They have a pontoon bridge across the river ${placeName(S.via[1][0], S.via[1][1])}! Traffic is using the shortcut!`, { col: '#ff8a6a', pri: 2 });
  HINTS.add('bridge'); AU.build(S.a[0]);
}
function updEngineer(e, dt) {
  const T = e.task;
  if (T) {
    T.t -= dt; e.tang = Math.atan2(T.y - e.y, T.x - e.x);
    if (Math.random() < dt * 4) FX.puffDust(T.x + rand(-4, 4), T.y + rand(-3, 3), 1, .4);
    if (T.t > 0) return true;
    if (T.kind === 'mine') { G.mines = G.mines.filter(m => m !== T.m); FX.puffDust(T.x, T.y, 4, .7); }
    else if (T.kind === 'tree' && G.obst.includes(T.o)) clearFelled(T.o);
    else if (T.kind === 'rubble' && (G.rubble || []).includes(T.z)) { G.rubble = G.rubble.filter(z => z !== T.z); FX.puffDust(T.x, T.y, 8, 1); }
    else if (T.kind === 'clay' && T.c.armed) { T.c.armed = false; T.c.cd = 25; FX.puffDust(T.x, T.y, 3, .6); if (G.towers.includes(T.t2)) tsay(T.t2, 'Sappers cut our Claymore wire!', { k: 'clcut', gap: 20, pri: 1 }); }
    e.task = null; return false;
  }
  // lift mines and Claymores close to the road ahead
  e.scan = (e.scan || 0) - dt;
  if (e.scan <= 0) {
    e.scan = .3; const fx = Math.cos(e.ang), fy = Math.sin(e.ang), ahead = (x, y) => (x - e.x) * fx + (y - e.y) * fy > -6 && dist(x, y, e.x, e.y) < 48;
    const m = G.mines.find(m => ahead(m.x, m.y) && !G.enemies.some(o => o !== e && o.task && o.task.m === m));
    if (m) { e.task = { kind: 'mine', m, x: m.x, y: m.y, t: 1.8 }; if (!G.sapSaid) { G.sapSaid = true; RADIO.say('sapper', `Enemy sappers are lifting our mines ${placeName(m.x, m.y)}!`, { pri: 1 }); } return true; }
    for (const t of G.towers) if (t.clay) for (const c of t.clay) if (c.armed && ahead(c.x, c.y)) { e.task = { kind: 'clay', c, t2: t, x: c.x, y: c.y, t: 1.4 }; return true; }
    /* a tree the partisans dropped, or rubble from a house, across the road ahead: saw it up and drag it clear, or
       shovel a lane through (James, 20 Dec). Slow work in the open, so the sappers are worth shooting first */
    const busy = x => G.enemies.some(o => o !== e && o.task && (o.task.o === x || o.task.z === x)), near2 = (x, y) => dist(x, y, e.x, e.y) < 70 && (x - e.x) * fx + (y - e.y) * fy > -10;
    const o = (G.obst || []).find(o => o.tree && near2(o.x, o.y) && !busy(o));
    if (o) { e.task = { kind: 'tree', o, x: o.x, y: o.y, t: 8 }; if (!G.sapTreeSaid) { G.sapTreeSaid = true; RADIO.say('sapper', `Enemy sappers are cutting through the fallen tree ${placeName(o.x, o.y)}. Take them out!`, { pri: 1 }); } return true; }
    const z = (G.rubble || []).find(z => near2(z.x, z.y) && !busy(z));
    if (z) { e.task = { kind: 'rubble', z, x: z.x, y: z.y, t: 7 }; if (!G.sapRubSaid) { G.sapRubSaid = true; RADIO.say('sapper', `Sappers are clearing the rubble off the road ${placeName(z.x, z.y)}.`, { pri: 1 }); } return true; }
  }
  // build the pontoon bridge
  { const B = G.bsite;   // the sappers who planned it died before they reached the bank: the next ones plan for their own road
    if (B && !B.done && e.path !== B.path && !G.bnone.has(e.path) && !G.enemies.some(o => o.alive && o.type === 'eng' && o.path === B.path) && !(B.started && G.spawns.some(s => s.type === 'eng' && s.path === B.path))) {   /* a half-built one is given up too, unless this wave has more sappers coming for it */ if (B.prog > 0) G.bhalf[B.path] = B; /* it stays in the river, and the next sappers down that road finish it (29 Dec) */ G.bsite = null; G.bplan = true; } }
  if (G.bplan && e.d > 150) planBridge(e);
  const S = G.bsite;
  if (S && !S.done && e.path === S.path && e.d >= S.s1 - 6) {
    if (!S.started) { S.started = true; if (HINTS.add) HINTS.add('pontoon'); RADIO.say('scout', `Engineers on the riverbank ${placeName(S.via[1][0], S.via[1][1])}. They are bringing up bridging pontoons!`, { col: '#ff8a6a', pri: 2 }); }
    S.prog += dt / 20; e.tang = Math.atan2(S.via[1][1] - e.y, S.via[1][0] - e.x);
    if (Math.random() < dt * 3) { const p = bridgeAt(S, S.prog); FX.puffDust(p[0] + rand(-6, 6), p[1] + rand(-4, 4), 1, .5); }
    if (S.prog >= 1) { openBridge(); e.P = PATHS[S.idx]; e.path = S.idx; return false; }
    return true;
  }
  return false;
}
function drawBridgeSite(c) {
  if (!G) return; for (const k in G.bhalf) drawPontoon(c, G.bhalf[k]); const S = G.bsite; if (S && (S.started || S.done)) drawPontoon(c, S);
}
function drawPontoon(c, S) {
  const f = S.done ? 1 : clamp(S.prog, 0, 1), V = S.via; let tot = 0; for (let k = 1; k < V.length; k++) tot += dist(V[k - 1][0], V[k - 1][1], V[k][0], V[k][1]);
  if (c === HD.c && bridgeFine(c, S, tot, f)) return;
  for (let s = 0; s < tot * f; s += 2) {   // a dirt track, then grey-green pontoons on the water
    const [x2, y2] = bridgeAt(S, s / tot), [x3, y3] = bridgeAt(S, Math.min(1, (s + 2) / tot)), ux = (x3 - x2) || 1e-6, uy = (y3 - y2), l = Math.hypot(ux, uy) || 1, nx = -uy / l, ny = ux / l;
    const x = x2 / 2, y = y2 / 2, wet = riverD(x2, y2) < 9;
    c.fillStyle = wet ? ((s / 2) % 4 < 3 ? '#4a5030' : '#2a2e1c') : '#6a5a3e'; c.fillRect(Math.round(x + nx * 2), Math.round(y + ny * 2), 1, 1); c.fillRect(Math.round(x - nx * 2), Math.round(y - ny * 2), 1, 1);
    c.fillStyle = wet ? '#5a6038' : '#8a7a56'; c.fillRect(Math.round(x - .5), Math.round(y - .5), 2, 2);
  }
}
// ---------------------------- Soviet artillery ------------------------------
function sartInit() { G.sart = feat('sovArty') ? { str: 100, cd: rand(30, 45), located: 0, dead: false, respawn: 0, n: 0 } : null; }
function spotterAlive() { return G.enemies.some(e => e.alive && e.type === 'bossSpot'); }
function updSovArty(dt) {
  const A = G.sart; if (!A || !G.wave || !G.towers.length) return;
  const spot = spotterAlive();
  if (A.dead) { A.respawn -= dt; if (A.respawn <= 0 && !spot) { A.dead = false; A.str = 100; A.cd = rand(20, 30); RADIO.say('scout', 'New muzzle flashes east of the border. They have moved another battery up.', { pri: 1 }); } }
  A.located = Math.max(0, A.located - dt);
  if (A.located > 0) counterBattery(A);
  if (A.dead && !spot) return;
  A.cd -= dt * (spot ? 3 : 1); if (A.cd > 0) return;
  A.cd = rand(30, 42);
  const blind = typeof sovBlind === 'function' && sovBlind() && !spot, cand = G.towers.filter(t => !t.lifted);
  const T = blind ? pick(cand) : sovPick(cand, { cls: 'arty', dmg: 60, noise: 1 }); if (!T) return; if (!blind) sovMark(T, 60, 8);   /* review C-12: a proper score, not a random sort */
  const n = spot ? 10 : 4 + Math.round(A.str / 20), barrage = { t: T, hit: false };
  RADIO.say('cmd', pick([`Incoming! Artillery ${placeName(T.x, T.y)}!`, 'Shell warning! Get down!', `Rounds inbound on ${towerCall(T)}!`]), { col: '#ff8a6a', pri: 2, key: 'sart', gap: 6 });
  const sp = (blind ? 1.9 : 1) * sovAimMul(); for (let i = 0; i < n; i++) { const x1 = T.x + rand(-55, 55) * sp, y1 = T.y + rand(-45, 45) * sp; G.proj.push({ k: 'sshell', x0: WW + 60, y0: clamp(y1 + rand(-160, 160), 0, WH), x1, y1, t: -i * .28 - .8, T: 1.9, H: 120, x: WW + 60, y: y1, z: 0, barrage }); }
  ffrCall(); A.located = 14; A.n++; for (const t of G.towers) t.cbDone = false;
  if (typeof foSpotBattery === 'function') foSpotBattery(A);   // a forward observer out on the ground plots the guns too
  HINTS.add('sovArty', 2);
}
function updSShell(p, dt) {
  p.t += dt; if (p.t < 0) return true;
  if (!p.wh && p.T - p.t < .9) { p.wh = true; AU.whistle(p.x1, .8); }
  const f = Math.min(1, p.t / p.T); p.x = lerp(p.x0, p.x1, f); p.y = lerp(p.y0, p.y1, f); p.z = 4 * p.H * f * (1 - f);
  if (f < 1) return true;
  const open = G.squads.some(q => !q.gone && q.soldiers.some(s => s.alive && !s.away && !(s.z > 0) && dist(s.x, s.y, p.x1, p.y1) < 52));
  if (open) { FX.explode(p.x1, p.y1, .6, { air: true, z: 20, noCrater: true, noShake: true }); for (let i = 0; i < 12; i++) { const a = rand(0, TAU), d = Math.sqrt(Math.random()) * 46; FX.puffDust(p.x1 + Math.cos(a) * d, p.y1 + Math.sin(a) * d * .8, 1, .35); } AU.explosion(p.x1, .7, p.y1, 'air');
    for (const q of G.squads) for (const s of q.soldiers) if (s.alive && !s.away && !(s.z > 0)) { const d = dist(s.x, s.y, p.x1, p.y1); if (d < 46) { s.hp -= 40 * (1 - .3 * d / 46); if (s.hp <= 0) killSoldier(s); } } }
  else { FX.explode(p.x1, p.y1, .95); hurtFriendly(p.x1, p.y1, 32, 32); }
  const t = p.barrage.t; if (!p.barrage.hit && G.towers.includes(t) && dist(p.x1, p.y1, t.x, t.y) < 40) { p.barrage.hit = true; suppressTower(t, 3 * warnArt(), pick(['We are under artillery fire! Crews in the holes!', 'Shells landing right on us!'])); }
  return false;
}
const CB_DMG = t => t.branch === 'A' ? (t.level >= 5 ? 40 : 30) : t.branch === 'B' ? (t.level >= 5 ? 45 : 35) : 6 + t.level * 4;
function counterBattery(A) {
  for (const t of G.towers) {
    if (t.type !== 'arty' || t.cbDone || t.lifted || t.supT > 0) continue;
    t.cbDone = true; t.ang = 0; t.recoil = .6;
    const [mx, my] = muzzle(t, 14); FX.muzzle(mx, my, 0, 1.6); AU.artyFire ? AU.artyFire(t.x) : AU.tankgun(t.x);
    for (let k = 0; k < (t.branch === 'B' ? 4 : 1); k++) G.proj.push({ k: 'cbshell', x0: mx, y0: my, x1: WW + 80, y1: my + rand(-60, 60), t: -k * .15, T: 1.4, H: 140, x: mx, y: my, z: 0, dmg: CB_DMG(t) * (supOn('ffr') ? SUP.ffr.cb : 1) * (typeof foOut === 'function' && foOut() ? 1.4 : 1) / (t.branch === 'B' ? 4 : 1), t0: t, rocket: t.branch === 'B' });
    if (!A.cbSaid) { A.cbSaid = true; tsay(t, 'Counter-battery mission! Enemy guns located, firing for effect.', { gap: 0, pri: 1 }); }
  }
}
function updCBShell(p, dt) {
  p.t += dt; if (p.t < 0) return true;
  const f = Math.min(1, p.t / p.T); p.x = lerp(p.x0, p.x1, f); p.y = lerp(p.y0, p.y1, f); p.z = 4 * p.H * f * (1 - f);
  if (p.rocket && Math.random() < .6) FX.blob(p.x, p.y, RAMP.smokeL, 1, rand(2, 4), rand(.8, 1.4), { z: p.z, a: .7 });
  if (f < 1) return true;
  const A = G.sart; if (!A || A.dead) return false;
  A.str -= p.dmg; AU.distant && Math.random() < .5 && AU.distant();
  if (A.str <= 0) { A.dead = true; A.respawn = 110 * (typeof foOut === 'function' && foOut() ? 1.6 : 1); A.located = 0; A.cbSaid = false; G.supply += 40; floater(wX(LW - 180), wY(160), '+40 BATTERY SILENCED', '#ffd84a', 2.2, 22); RADIO.say('arty', 'Counter-battery: good effect on target. Enemy battery is silenced!', { pri: 2 }); }
  return false;
}
// a row for the status terminal (top left): enemy artillery strength
function crtRowSart() {
  const A = G.sart; if (!A) return null;
  const quiet = A.dead && !spotterAlive();
  return { id: 'sart', label: 'ENEMY ARTY', text: quiet ? 'SILENCED' : null, ok: quiet, bar: quiet ? null : clamp(A.str / 100, 0, 1), barWarn: true, flash: A.located > 0,
    info: { title: 'Soviet divisional artillery', sub: A.dead ? 'Silenced, a new battery will move up' : `Strength ${Math.max(0, Math.round(A.str))}%` + (A.located > 0 ? '  ·  LOCATED' : ''), lines: ['Barrages shell your positions every 30–40s', 'Each barrage gives the battery away: your artillery fires back for 14s', 'Counter-battery: M109 6–18, 8-inch 30–40, MLRS 35–45 per mission', spotterAlive() ? 'A PRP-3 spotter is directing fire: barrages come three times as often!' : ''].filter(Boolean) } };
}
// ------------------------------- new bosses ---------------------------------
function updBossExtras(dt) {
  const cmds = G.enemies.filter(e => e.alive && e.type === 'bossCmd');
  const cps = G.enemies.filter(e => e.alive && e.type === 'r145');
  for (const e of G.enemies) e.rally = e.air || e.type === 'bossCmd' ? false : cmds.some(c => dist(c.x, c.y, e.x, e.y) < 130) ? 1 : e.type !== 'r145' && cps.some(c => dist(c.x, c.y, e.x, e.y) < 100) ? 2 : false;
}
function bossIntro(e) {
  if (e.type === 'bossSpot') { RADIO.say('scout', SIGHT.bossSpot, { col: '#ff8a6a', pri: 2 }); HINTS.add('bossSpot'); AU.horn(); }
  if (e.type === 'bossCmd') { RADIO.say('scout', SIGHT.bossCmd, { col: '#ff8a6a', pri: 2 }); HINTS.add('bossCmd'); AU.horn(); for (let i = 0; i < 4; i++) spawnEnemy(i < 2 ? 'bmp' : 't80', e.path, Math.max(0, e.d - 30 - i * 26), undefined, e.P); }
}
function drawEnemyExtra(c, e) {
  const x = e.x / 2, y = e.y / 2; drawNewUnitExtra(c, e, x, y); drawMtuLaying(c, e);
  if (e.type === 'bossCmd') { for (const [ox, oy, h] of [[-4, -2, 11], [-1, 3, 9], [3, -3, 13]]) { pline(c, x + ox, y + oy, x + ox + 1, y + oy - h, 'rgba(20,20,16,.9)'); c.fillStyle = '#c8281e'; fleck(c, x + ox + 1, y + oy - h, 3, 2); } }
  if (e.type === 'bossSpot') drawAerial(c, SPR.prpRadar, e, SPR.bossSpot.tox, PRP3_AERIAL, e.tang + Math.sin(G.t * 1.3) * 1.3);
  if (e.type === 'eng') { const a = e.ang; pline(c, x + Math.cos(a) * 2, y + Math.sin(a) * 2, x + Math.cos(a) * 6, y + Math.sin(a) * 6, 'rgba(30,30,24,.9)'); c.fillStyle = '#8a8a70'; fleck(c, x + Math.cos(a) * 6, y + Math.sin(a) * 6, 1, 1); }
  if (e.rally && Math.floor(G.t * 3 + e.id) % 3 === 0) { c.fillStyle = '#ff5a3a'; fleck(c, x - 1, y - e.r / 2 - 6, 3, 1); fleck(c, x, y - e.r / 2 - 7, 1, 1); }
}
function drawCmdRings() {
  for (const e of G.enemies) if (e.alive && e.type === 'bossCmd' && e.vis !== false) { ctx.save(); ctx.strokeStyle = 'rgba(255,70,40,.55)'; ctx.lineWidth = 2; ctx.setLineDash([8, 8]); ctx.lineDashOffset = -performance.now() / 50; ctx.beginPath(); ctx.arc(e.x, e.y, 130, 0, TAU); ctx.stroke(); ctx.restore(); }
}
