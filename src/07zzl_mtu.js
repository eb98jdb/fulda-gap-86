// ---------------------------------------------------------------------------
// MTU-20 BRIDGING TANK (James, 30 Dec: "Should the Soviets have a bridging tank?", then "Add it"). A T-55 hull with a folded
// 20 m bridge in place of a turret. It leaves its road, lines up on a narrow river away from the road bridges, swings out the
// bridge's two ends, slides it across and lowers it. From then on part of the traffic takes the new crossing. It can also bridge
// an anti-tank ditch your engineers have dug across a cross-country route. Dead before the bridge is down: no bridge. It has no gun.
//   Real figures (30 Dec): 11.64 x 3.30 x 3.40 m with the bridge, 37 t, crew of two who stay inside; bridge 20 m long, 3.3 m
//   wide, 7 t, carries 50 t, for gaps up to 18 m, laid in about 5 minutes by day. Broad rivers still need the sappers' pontoons.
// One a battle, in place of another vehicle of its wave, on maps with a narrow river from mission 18 on (mtuPlan, called by newGame).
// The plan has its own dice, so every battle without one plays exactly as before.
// Models and drawing: 02wy_mtu.js. Sounds: 05s_mtufx.js. Voices: voice/common30.js (tools/voice/extra_mtu.py). Test: test/mtu.py.
// ---------------------------------------------------------------------------
const MTU = {
  waves: [.35, .7], swap: ['t72', 't64', 't80', 'bmp', 'btr70'], ditch: .5,   // which part of the battle; what it may replace; how often it goes for a ditch when there is one
  span: 116, reach: 81, near: 118, far: 68, woods: .45, fell: .6, clear: 90, track: 430, detour: 700,                    // px: 20 m of bridge; from the middle of the gap to where the vehicle halts, starts its straight run, and where the far track begins; how much of that run, and of the track to it, may be woodland (it flattens the trees), and how far from a road bridge
  t: { halt: .8, unfold: 3.6, launch: 5.2, lower: 1.8, back: 1.6 },   // seconds of each stage: about 11 to the bridge being down
  share: .55, wide: 1.2,                                       // of the traffic that takes the new crossing; widest river (RIVER_K) it will try
  say: {
    layR: ['Bridging tank on the riverbank! It is sliding its bridge across!'], layD: ['Their bridging tank is at our ditch! It is sliding its bridge across!'],
    cmd: ['Kill that bridging tank before its bridge is down!'], open: ['Their tank bridge is down! Traffic is crossing it!'], dead: ['Bridging tank destroyed! They have no bridge now.'],
    see: { trench: 'There is a tank with a bridge on its back. Engaging!', arty: 'Fire mission on the bridging tank. Shot, over.', th: 'Bridging tank in sight. Firing!', aa: 'Turning our guns on the bridging tank.' },
    kill: ['Bridging tank destroyed.', 'Scratch one bridging tank.'],
  },
};
EDEF.mtu = { name: 'MTU-20 bridging tank', hp: 600, spd: 38, arm: 3, bounty: 45, lives: 1, block: 'at', dps: 0, r: 14 };
THREAT.mtu = 'Tank hull carrying a folded 20 metre bridge. It lays the bridge over a narrow river or an anti-tank ditch and opens a new route. No gun. Kill it before the bridge is down.';
NAME1.mtu = 'a bridging tank'; SHORT.mtu = 'Bridging tank'; PLURAL.mtu = 'bridging tanks'; INTEL_SHORT.mtu = 'BRIDGING TANK';
ENEMY_INFO.mtu = { title: 'MTU-20 armoured bridgelayer', weap: 'None. A 20m aluminium bridge that carries 50 tonnes', weak: 'As hard as a T-55 hull: Tank-Hunters, Abrams, artillery, mines. It stands still for about ten seconds while it lays the bridge.' };
SIGHT.mtu = 'That tank has no gun! It has a bridge folded on its back!';
HINT_TXT.mtu = ['Bridging tank', 'The MTU-20 drives to a quiet stretch of river, or to a ditch your engineers dug, and slides a bridge across. Rifle fire will not stop it. Use missiles, tanks, mines or artillery, before the bridge is down. After that, cover the new crossing.'];
WAVE_NEW.mtu = 'A bridging tank with the column';
Object.assign(AIM_MORE, { mtu: 4 }); Object.assign(MAV_PRI, { mtu: 8 });

const mtuMap = () => !!RIVERP && RIVER_K <= MTU.wide && !!UNL && UNL.enemies.has('mtu');
/* one vehicle of one wave gives up its place, so the wave is no bigger */
function mtuPlan() {
  G.mtu = null; if (G.tut || ENDLESS || !mtuMap()) return;
  const rng = mulberry(8317 + LV * 71 + MAPSEED), n = WAVES.length, lo = Math.max(3, Math.round(n * MTU.waves[0])), hi = Math.max(lo, Math.round(n * MTU.waves[1])), C = [];
  for (let w = lo; w <= hi; w++) WAVES[w - 1].forEach(g => { if (MTU.swap.includes(g[1]) && g[2] > 1) C.push([w - 1, g]); });
  const S = Array.from({ length: BASE_PATHS }, (_, i) => mtuSite(i, 160)), D = C.filter(([, g]) => S[g[4] < BASE_PATHS ? g[4] : 0]), L = D.length ? D : S.some(q => q) ? C : [];   // from a road with somewhere to cross; a map with no room for one has none
  if (!L.length) return; const [w, g] = L[Math.floor(rng() * L.length)];
  g[2]--; WAVES[w].push([g[0] + g[3] * Math.min(2, g[2]) * .5, 'mtu', 1, 1, g[4]]);
  G.mtu = { wave: w + 1, ditch: rng() < MTU.ditch, site: null };
}
const mtuSites = () => G.mtu && G.mtu.site && !G.mtu.site.ditch ? [[G.mtu.site.x, G.mtu.site.y]] : [];   // the sappers build their pontoons well away from it
/* room for the whole job: a straight run up, firm banks under both ends of the bridge, water only where the bridge spans it */
function mtuRoom(r, ux, uy) {
  let n = 0, wood = 0;
  for (let s = -MTU.near; s <= MTU.far; s += 6) { const x = r.x + ux * s, y = r.y + uy * s;
    if (x < 30 || y < 30 || x > WW - 30 || y > WH - 30 || inPosition(x, y, 8) || nearHouse(x, y, 16)) return false;
    if (Math.abs(s) > 44 && riverD(x, y) < RIVX.wet) return false; if (Math.abs(s) < 64 && nearestRoad(x, y).d < 26) return false;
    n++; if (blockedAt(x, y, 0, true)) wood++; }
  return wood <= n * MTU.woods;
}
const mtuTurn = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]]; return (u[0] * v[0] + u[1] * v[1]) > -.1 * Math.hypot(...u) * Math.hypot(...v); };   // no hairpins on to or off the bridge
/* sharp corners of the new route rounded off, since the vehicle is long */
function mtuRound(V) {
  const out = [V[0]]; for (let k = 1; k < V.length - 1; k++) { const p = V[k - 1], q = V[k], r = V[k + 1], a = dist(p[0], p[1], q[0], q[1]), b = dist(q[0], q[1], r[0], r[1]), c = Math.min(34, a * .45, b * .45), s = [lerp(q[0], p[0], c / a), lerp(q[1], p[1], c / a)], e = [lerp(q[0], r[0], c / b), lerp(q[1], r[1], c / b)]; for (let i = 0; i <= 5; i++) out.push(qb({ x: s[0], y: s[1] }, { x: e[0], y: e[1] }, q, i / 5)); }
  out.push(V[V.length - 1]); return out;
}
/* where it will bridge, seen from the road it is on: { x, y, ang: the middle of the bridge and its heading; P, s: its route and where on it that is; path: the road; from: where the route leaves it } */
function mtuRiver(pi, from) {
  const S = findBridgeSite(pi, from, { near: MTU.near, far: MTU.far, clear: MTU.clear, track: MTU.track, detour: MTU.detour, woods: MTU.fell, skew: [0, -.2, .2, -.4, .4, -.6, .6], sites: G.bsite && !G.bsite.done ? [G.bsite.via[1]] : [], ok: mtuRoom, turn: mtuTurn }); if (!S) return null;
  const pts = PATHS[S.path].pts.slice(0, S.i), V = mtuRound(S.via); for (let k = 0; k < V.length; k++) { const p = V[k - 1], q = V[k]; if (p) for (let m = 1, n = Math.ceil(dist(p[0], p[1], q[0], q[1]) / 8); m < n; m++) pts.push([lerp(p[0], q[0], m / n), lerp(p[1], q[1], m / n)]); pts.push(q); }
  for (const p of PATHS[S.pathB].pts.slice(S.j + 1)) pts.push(p);
  const [, n, f] = S.via, ang = Math.atan2(f[1] - n[1], f[0] - n[0]), x = n[0] + Math.cos(ang) * MTU.near, y = n[1] + Math.sin(ang) * MTU.near, P = rawPath(pts);
  let way = 0; for (let k = 1; k < V.length; k++) way += dist(V[k - 1][0], V[k - 1][1], V[k][0], V[k][1]);
  return { x, y, ang, P, s: pathNear(P, x, y), path: S.path, from: S.s1, via: V, way };
}
function mtuDitch(pi, from) {
  const F = FLANKS.filter(f => f.base === pi && f.ditched && f.dx !== undefined && !f.locked && f.a.d > from); if (!F.length) return null;
  const f = F[0], s = pathNear(f.P, f.dx, f.dy), q = pathAt(f.P, s); if (s - MTU.reach < f.a.d) return null;
  return { x: f.dx, y: f.dy, ang: q.ang, P: f.P, s, path: pi, from: f.a.d, ditch: f };
}
const mtuSite = (pi, from) => (G.mtu && G.mtu.ditch && mtuDitch(pi, from)) || mtuRiver(pi, from) || mtuDitch(pi, from);
function mtuSpawn(e) {
  if (e.type !== 'mtu') return; e.mtu = { st: 'drive', t: 0, u: 0, l: 0 }; HINTS.add('mtu', 3); if (!G.mtu) G.mtu = { site: null };
  if (G.mtu.site || !RIVERP || RIVER_K > MTU.wide) return;
  const own = e.path < BASE_PATHS ? e.path : 0, R = [own, ...Array.from({ length: BASE_PATHS }, (_, i) => i).filter(i => i !== own)];
  for (const pi of R) { const S = mtuSite(pi, 160); if (!S) continue; G.mtu.site = S; S.by = e; e.path = pi; e.P = S.P; e.mtu.S = S; const p = pathAt(e.P, e.d); e.lane = 0; e.x = p.x; e.y = p.y; e.ang = e.tang = p.ang; return; }
}
/* true while it stands still. u: how far the ends are unfolded, l: how far the bridge has slid, w: how far it is lowered */
function updMtu(e, dt) {
  const M = e.mtu, S = M.S, T = MTU.t; if (!S || M.st === 'gone') return false;
  if (!S.done) mtuFell(S, e.d - S.from + (M.st === 'drive' ? 26 : 26 + mtuSlid(M) + (M.st === 'launch' || M.st === 'lower' ? MTU.span / 2 : 0)));
  if (M.st === 'drive') { if (Math.abs(e.d - (S.s - MTU.reach)) > 60) return false; e.lane *= Math.max(0, 1 - dt * 3); e.laneGoal = undefined; if (e.d < S.s - MTU.reach) return false; M.st = 'halt'; M.t = 0; e.d = S.s - MTU.reach; }
  M.t += dt; e.shown = G.t + 1; e.tang = e.ang;
  if (M.st === 'halt') {
    if (M.t < T.halt || Math.abs(angDiff(e.ang, S.ang)) > .03 && M.t < 4) return true;
    M.st = 'unfold'; M.t = 0; e.empty = true; AU.mtuRam(e.x, e.y); RADIO.say('scout', MTU.say[S.ditch ? 'layD' : 'layR'][0], { col: '#ff8a6a', pri: 2, at: [S.x, S.y] }); RADIO.say('cmd', MTU.say.cmd[0], { pri: 2, delay: 2.5 }); return true;
  }
  if (Math.random() < dt * 9) FX.blob(e.x - Math.cos(e.ang) * 16 + Math.sin(e.ang) * 9, e.y - Math.sin(e.ang) * 16 - Math.cos(e.ang) * 9, RAMP.smoke, 1, rand(3, 5), rand(1, 1.7), { vx: Math.sin(e.ang) * 14 + 5, vy: -Math.cos(e.ang) * 14, vz: 12, a: .6 });   // the engine works hard: exhaust on the left
  if (M.st === 'unfold') { M.u = clamp(M.t / T.unfold, 0, 1); if (M.u >= 1) { M.st = 'launch'; M.t = 0; AU.mtuSlide(e.x, e.y, T.launch); } return true; }
  if (M.st === 'launch') { const k = clamp(M.t / T.launch, 0, 1); M.l = k * k * (3 - 2 * k); if (k >= 1) { M.st = 'lower'; M.t = 0; } return true; }
  if (M.st === 'lower') { M.w = clamp(M.t / T.lower, 0, 1); if (M.w >= 1) mtuOpen(e); return true; }
  if (M.st === 'back') { e.d = Math.max(0, e.d - 14 * dt); if (M.t >= T.back) M.st = 'gone'; return true; }
  return false;
}
/* trees in the way go down: along the whole track up to s px along it */
function mtuFell(S, s) {
  if (S.ditch || !(s > (S.fell || 0))) return; const f0 = S.fell || 0; S.fell = s;
  for (let q = f0; q < s; q += 8) { const p = pathAt(S.P, S.from + q); if (nearestRoad(p.x, p.y).d < 24) continue; for (const t of TF.near(p.x, p.y, 14)) { if (t.burnt || dist(t.x, t.y, p.x, p.y) > t.r * .8 + 7) continue; t.burnt = true; t.burn = 0; TF.char(t); FX.blob(t.x, t.y, RAMP.dust, 2, rand(5, 9), rand(.8, 1.5), { a: .6 }); AU.thud && AU.thud(t.x, .3); } }
}
/* the bridge is down: a road like any other from now on */
function mtuOpen(e) {
  const S = e.mtu.S; e.mtu.st = 'back'; e.mtu.t = 0; S.done = true; S.t = G.t;
  if (S.ditch) { S.ditch.spanned = S.ditch.ditched; S.ditch.ditched = null; } else { S.idx = PATHS.length; PATHS.push(S.P); e.path = S.idx; }
  for (const q of [-1, 1]) for (let i = 0; i < 6; i++) FX.puffDust(S.x + Math.cos(S.ang) * q * MTU.span * .47 + rand(-8, 8), S.y + Math.sin(S.ang) * q * MTU.span * .47 + rand(-8, 8), 1, .9);
  mtuFell(S, S.way); AU.mtuDown(S.x, S.y); RADIO.say('scout', MTU.say.open[0], { col: '#ff8a6a', pri: 2, at: [S.x, S.y] }); floater(S.x, S.y - 34, 'BRIDGE DOWN', '#ff8a6a', 2.4, 20);
  /* vehicles and men behind it on the same road may follow at once */
  for (const o of G.enemies) if (o !== e && o.alive && !o.air && !o.def.air && !o.halo && !o.free && !o.def.boss && o.P === PATHS[S.path] && o.path === S.path && o.d < S.from - 20 && Math.random() < MTU.share) mtuTake(o, S);
}
function mtuTake(o, S) { o.P = S.P; if (S.idx !== undefined) o.path = S.idx; }
/* later waves: some of what comes down that road turns off for the bridge */
function mtuRoute(e) { const S = G.mtu && G.mtu.site; if (!S || !S.done || e === S.by || e.air || e.def.air || e.halo || e.hip || e.an2 || e.free || e.d >= S.from || e.path !== S.path || e.P !== PATHS[S.path] || e.type === 'eng' || e.def.boss) return; if (Math.random() < MTU.share) mtuTake(e, S); }
/* nobody drives beside the treadways */
function mtuLane(e, p, ln) { const S = G.mtu && G.mtu.site; if (!S || !S.done || e.P !== S.P) return ln; const d = Math.abs(e.d - S.s); if (d > 120) return ln; const m = e.def.r <= 6 ? 6 : 1.5; return clamp(ln, -m - Math.max(0, d - 70) * .5, m + Math.max(0, d - 70) * .5); }
function mtuDead(e) { const M = e.mtu; if (!M || !M.S || M.S.done) return; if (M.u < .5) e.empty = false; else { const s = mtuSlid(M); G.mtu.broken = { x: e.x + Math.cos(e.ang) * s, y: e.y + Math.sin(e.ang) * s, ang: e.ang }; } RADIO.say('scout', MTU.say.dead[0], { pri: 2, delay: 1 }); G.mtu.site = null; G.mtu.killed = true; }
const mtuSee = (t, e) => e.type === 'mtu' ? MTU.say.see[t.type] : null;
/* how far the bridge has moved ahead of the vehicle, px */
const mtuSlid = M => M.l * MTU.reach;
