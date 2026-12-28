// ============================================================================
// THE HEAVY UPGRADES (James, 28 Dec 2026: "the unit upgrades all being orientated around range and hitting power but
// with slower reload speeds", and "little twists for each one"). A third specialisation, branch C, for every position but the
// Special Forces DZ: it reaches further and hits harder than the other two, and leaves a long gap between shots.
//   trench  Milan Team (West German)       twist: a thermal sight, so night, fog and storms do not shorten its range
//   aa      HAWK Battery (US)              twist: takes the transports first, but cannot fire at anything close
//   th      Striker with Swingfire (UK)    twist: fires from behind cover, so tanks cannot shoot back until they are close
//   ce      Giant Viper (UK)               twist: once a wave, a hose of explosive laid along the road
//   arty    Lance Missile Battery (US)     twist: reaches the whole map and picks the thickest group anyone can see
// Numbers are in towerStats (04_data.js); the block models are at the end of this file.
// ============================================================================
const HEAVY = {
  hide: 130,        // a Striker is only seen by armour this close
  steer: 130,       // how far from a dead target the Swingfire gunner can find another
  viper: { fly: 1.5, lie: .6, step: 24, slow: .8, slowT: 4 },   // seconds in the air and on the ground; metres between blasts; what the shock does to the survivors
  lance: { T: 2.4, keep: 90 },   // flight time; how far civilians must be from the aim point beyond the blast
  chaff: .5,        // the share of HAWK missiles that chaff pulls off, whatever they were fired at (review of build 191: it shot down 27 of 36 An-12s, the Stinger 9). 0 puts it back as it was
  patience: 30,     // seconds a ready Viper or Lance takes to settle for a smaller target
};
/* out of sight of tanks and missile crews on the ground */
const heavyHidden = (t, x, y) => t.type === 'th' && t.branch === 'C' && dist(t.x, t.y, x, y) > HEAVY.hide;
/* they see as far as they shoot: the Milan's thermal sight in any weather (FOW.update) */
const heavyVision = t => (t.st.milan ? t.st.milan.range : t.st.range) + 12;
/* what a blast would do to a list of enemies: damage that would be wasted on a dying one does not count */
const heavyWorth = (L, dmg, type) => L.reduce((a, e) => a + Math.min(e.hp, dmg * ARMOUR[type][e.arm]), 0);
/* a ready weapon waits for a good target and settles for less as time goes on: from a full hit on two heavy tanks down to a third of one */
function heavyWait(t, dt, dmg, seen) { t.hvT = seen ? (t.hvT || 0) + dt : 0; return dmg * lerp(1.6, .3, clamp(t.hvT / HEAVY.patience, 0, 1)); }

// ---- HAWK ----
function updHawk(t, dt, step) {
  const s = t.st, R = rg(t, s.range), far = e => dist(t.x, t.y, e.x, e.y) >= s.min;
  const up = f => G.air.find(a => f(a) && !a.down && a.x > 0 && a.y > 0 && a.x < WW && a.y < WH && dist(t.x, t.y, a.x, a.y) <= R && far(a));
  const plane = up(a => a.k === 'an12' || a.k === 'tu95');   // the men in it are worth more than any helicopter
  const e = plane || pickT(t, inRange(t.x, t.y, R, o => o.air && far(o) && airSeen(t, o, R))) || up(a => SOVJET[a.k]); if (!e) return;
  const ok = aimTurn(t, e.x, e.y - (e.z || 0), dt, 2.6);
  if (t.cd > 0 || !ok) return;
  t.cd = s.reload + carry(t.cd, step); t.shots = (t.shots || 0) + 1;
  const [mx, my] = muzzle(t, 12);
  G.proj.push({ k: 'missile', x: mx, y: my, ang: t.ang, spd: 120, acc: 700, max: 620, turn: 6, tg: e, dmg: s.dmg, type: 'GAU', life: 5, heavy: true, chaff: HEAVY.chaff });
  heavyLaunch(t, mx, my, t.ang, 1.6); AU.missile(t.x, 'tow');
  if (plane && !plane.engaged) { plane.engaged = true; if (plane.k === 'an12') tsay(t, 'Transport on the scope. Bird away!', { gap: 0, pri: 1 }); }
}
function heavyLaunch(t, x, y, a, k) {
  FX.muzzle(x, y, a, 1.6 * k); FX.light(x, y, 150 * k, .4, 'hot', 1); t.recoil = .6;
  for (let i = 0; i < 9 * k; i++) FX.blob(x - Math.cos(a) * 14, y - Math.sin(a) * 14, RAMP.smokeL, 2, rand(5, 9) * k, rand(1.2, 2.4), { vx: -Math.cos(a) * rand(20, 70) + rand(-20, 20), vy: -Math.sin(a) * rand(20, 70) + rand(-20, 20), drag: 2, a: .75, layer: 0 });
}
// ---- Striker ----
function updStriker(t, dt, step) {
  const s = t.st, e = pickT(t, inRange(t.x, t.y, rg(t, s.range), o => !o.air && dist(t.x, t.y, o.x, o.y) >= s.min)); if (!e || t.cd > 0) return;
  t.cd = s.reload + carry(t.cd, step); t.ang = t.hullAng;   // the bin does not turn: the missile does, once it is out
  const [mx, my] = muzzle(t, 10);
  G.proj.push({ k: 'missile', x: mx, y: my, ox: mx, oy: my, ang: t.ang, spd: 90, acc: 160, max: 210, turn: 4.5, tg: e, dmg: s.dmg, type: 'AT', life: 7, wire: true, steer: HEAVY.steer });
  heavyLaunch(t, mx, my, t.ang, 1); AU.missile(t.x, 'tow');
}
/* the target died while the missile was on its way: the gunner steers it on to the nearest vehicle he can see */
function heavySteer(p) {
  let b = null, bd = p.steer; for (const e of G.enemies) if (e.alive && !e.air && e.vis !== false && e.arm > 0) { const d = dist(e.x, e.y, p.tx ?? p.x, p.ty ?? p.y); if (d < bd) { bd = d; b = e; } }
  if (b) p.tg = b; return b;
}
// ---- Lance ----
function updLance(t, dt, step) {
  const s = t.st; t.ang = t.hullAng; if (t.cd > 0) return;
  const L = G.enemies.filter(e => e.alive && !e.air && !e.para && e.vis !== false && e.x > 0 && e.x < WW && e.y > 0 && e.y < WH), need = heavyWait(t, dt, s.dmg, L.length > 0);
  if ((t.lookT = (t.lookT || 0) - dt) > 0) return; t.lookT = .25;
  let best = null, bv = need; const at = L.map(e => { const [x, y] = predict(e, HEAVY.lance.T); return { e, x, y }; });
  for (const a of at) { const v = heavyWorth(at.filter(o => dist(o.x, o.y, a.x, a.y) < s.splash * .75).map(o => o.e), s.dmg, 'ARTY'); if (v > bv && !CIV.near(a.x, a.y, s.splash + HEAVY.lance.keep)) { bv = v; best = a; } }
  if (!best) return;
  t.cd = s.reload + carry(t.cd, step); t.hvT = 0; const mx = t.x, my = t.y - 8;
  G.proj.push({ k: 'lance', x0: mx, y0: my, x1: best.x, y1: best.y, x: mx, y: my, z: 0, t: 0, T: HEAVY.lance.T, H: 170 + dist(mx, my, best.x, best.y) * .2, tt: 0, dmg: s.dmg, splash: s.splash, art: true });
  heavyLaunch(t, mx, my, t.ang, 2.2); AU.rocket(t.x); AU.missile(t.x, 'tow'); G.shake = Math.min(12, G.shake + 5);
  tsay(t, pick(['Lance is away. Stand clear of the impact area.', 'Missile away. Heads down out there!']), { k: 'lance', gap: 20, pri: 1 });
}
function updLanceShot(p, dt) {
  p.t += dt; const f = Math.min(1, p.t / p.T); p.x = lerp(p.x0, p.x1, f); p.y = lerp(p.y0, p.y1, f); p.z = 4 * p.H * f * (1 - f);
  p.tt -= dt; if (p.tt <= 0) { p.tt = .02; FX.blob(p.x, p.y, RAMP.smokeL, 1, rand(4, 7), rand(1.2, 2.2), { z: p.z, vx: rand(-6, 6), vy: rand(-4, 4), a: .8 }); if (f < .5) FX.blob(p.x, p.y, RAMP.fire, 2, 1, .1, { z: p.z }); }
  if (!p.wh && p.T - p.t < .9) { p.wh = true; AU.whistle(p.x1, .7); }
  if (f < 1) return true;
  FX.explode(p.x1, p.y1, 2.6); FX.crater(p.x1, p.y1, 16); FX.scorch(p.x1, p.y1, 34); G.shake = Math.min(16, G.shake + 9);
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + rand(-.2, .2), r = p.splash * rand(.4, .8); FX.explode(p.x1 + Math.cos(a) * r, p.y1 + Math.sin(a) * r * .8, .7, { silent: true, noShake: true, noCrater: true }); }
  splash(p.x1, p.y1, p.splash, p.dmg, 'ARTY', 'arty'); return false;
}
// ---- Giant Viper ----
/* the best stretch of road in reach for a hose this long, a moment from now */
function viperBest(t) {
  const s = t.st.viper, lead = HEAVY.viper.fly + HEAVY.viper.lie; let best = null;
  for (const P of PATHS) {
    const L = G.enemies.filter(e => e.alive && !e.air && !e.para && e.vis !== false && e.P === P && !offRoad(e)).map(e => ({ e, d: Math.min(P.len, e.d + (e.stopped ? 0 : e.cs * lead)) }));
    for (const o of L) {
      const d0 = clamp(o.d - 14, 0, Math.max(0, P.len - s.len)), m = pathAt(P, d0 + s.len / 2, {}); if (dist(m.x, m.y, t.x, t.y) > s.range) continue;
      const v = heavyWorth(L.filter(q => q.d >= d0 - 8 && q.d <= d0 + s.len + 8).map(q => q.e), s.dmg, 'HE'); if (!best || v > best.v) best = { P, d0, v, out: P.len - o.d };
    }
  }
  return best;
}
function updViper(t, dt) {
  const s = t.st.viper; if (t.vpW === G.wave || !G.wave || builtK(t) < 1) return;
  if ((t.lookT = (t.lookT || 0) - dt) > 0) return; t.lookT = .25;   /* one look every quarter second: heavyWait counts that time, once */
  const b = viperBest(t), need = heavyWait(t, .25, s.dmg, !!b); if (!b || b.v < need) return;
  const pts = []; for (let d = 0; d <= s.len; d += HEAVY.viper.step) { const q = pathAt(b.P, Math.min(b.P.len, b.d0 + d), {}); pts.push([q.x, q.y]); }
  if (pts.some(q => CIV.near(q[0], q[1], s.w + 50))) return;   // never with refugees on that stretch
  t.vpW = G.wave; t.hvT = 0; const [x0, y0] = [t.x, t.y - 6], a = Math.atan2(pts[0][1] - y0, pts[0][0] - x0);
  G.proj.push({ k: 'viper', x: x0, y: y0, x0, y0, t: 0, tt: 0, pts, dmg: s.dmg, w: s.w });
  heavyLaunch(t, x0, y0, a, 1.5); AU.rocket(t.x); tsay(t, pick(['Viper away! Get your heads down!', 'Hose is flying. Stand by for a very big bang.']), { k: 'viper', gap: 8, pri: 1 });
}
/* the rocket: out to the near end of the stretch, then along it, dragging the hose */
function viperHead(p) {
  const n = p.pts.length, f = clamp(p.t / HEAVY.viper.fly, 0, 1); if (f < .35) { const k = f / .35; return [lerp(p.x0, p.pts[0][0], k), lerp(p.y0, p.pts[0][1], k), 30 * k, 0]; }
  const u = (f - .35) / .65 * (n - 1), i = Math.min(n - 2, Math.floor(u)), k = u - i; return [lerp(p.pts[i][0], p.pts[i + 1][0], k), lerp(p.pts[i][1], p.pts[i + 1][1], k), 30 * (1 - (u / (n - 1)) ** 3), u];
}
function updViperShot(p, dt) {
  p.t += dt; const V = HEAVY.viper;
  if (p.t < V.fly) { const [x, y, z] = viperHead(p); p.x = x; p.y = y; p.tt -= dt; if (p.tt <= 0) { p.tt = .02; FX.blob(x, y, RAMP.smokeL, 1, rand(4, 6), rand(.8, 1.6), { z, a: .75 }); FX.blob(x, y, RAMP.fire, 1, 1, .08, { z }); } return true; }
  if (p.t < V.fly + V.lie) return true;
  p.pts.forEach(([x, y], i) => { FX.explode(x, y, 1.5, { silent: i % 3 !== 0, noShake: i > 0, noCrater: i % 2 === 1 }); FX.scorch(x, y, 16); });
  AU.explosion(p.pts[p.pts.length >> 1][0], 2); G.shake = Math.min(16, G.shake + 10);
  for (const e of G.enemies) {
    if (!e.alive || e.air) continue; let d = 1e9; for (const [x, y] of p.pts) d = Math.min(d, dist(x, y, e.x, e.y));
    if (d > p.w + e.r * .5) continue; hurt(e, p.dmg * (1 - .4 * clamp(d / p.w, 0, 1)), 'HE', 'ce'); if (e.alive && !e.def.boss) { e.slowT = Math.max(e.slowT, V.slowT); e.slowF = Math.max(e.slowF, V.slow); }
  }
  if (G.igb) for (const [x, y] of p.pts) igbBlast(x, y, p.w, p.dmg / p.pts.length);
  return false;
}
/* the hose, in the air behind its rocket and then lying along the road */
function drawViper(c, p) {
  const V = HEAVY.viper, f = p.t < V.fly, H = f ? viperHead(p) : null, u = f ? H[3] : p.pts.length - 1; let px = null, py = null;
  for (let i = 0; i <= Math.floor(u); i++) { const [x, y] = p.pts[i]; if (px !== null) pline(c, px / 2, py / 2, x / 2, y / 2, i & 1 ? '#d8cfa8' : '#b8ab7c'); px = x; py = y; }
  if (f) { pline(c, (px ?? p.x0) / 2, (py ?? p.y0) / 2, H[0] / 2, (H[1] - H[2]) / 2, '#d8cfa8'); c.fillStyle = '#ffd84a'; fleck(c, H[0] / 2, (H[1] - H[2]) / 2, 2, 2); }
}
const heavyProj = (p, dt) => p.k === 'lance' ? updLanceShot(p, dt) : updViperShot(p, dt);
/* which picture: how many missiles are left on the HAWK's launcher, and an empty rail on the Lance and the Viper's trailer once they have fired */
function heavyVeh(t, k) { const V = SPR.veh; return k === 'lance' && t.cd > t.st.reload * .35 ? V.lanceE : k === 'viper' && t.vpW !== undefined && t.vpW === G.wave ? V.viperE : V[k]; }
const hawkFrame = t => (t.shots || 0) % 3;
// ---- block models (02v_voxel.js; heavyInstall is called from vxInstall) ----
/* tracks under a hull from x0 to x1, w metres out from the middle, tw wide and h high */
function hvTracks(V, x0, x1, w, tw, h, ph = 0) { const m = (x0 + x1) / 2, r = (x1 - x0) / 2; for (const s of [-1, 1]) V.fill(x0, x1, s < 0 ? -w : w - tw, s < 0 ? -w + tw : w, 0, h, (x, y, z) => z <= h - Math.max(0, Math.abs(x - m) - r + .5) * 1.1, x => ((x / .16 + ph) % 1 + 1) % 1 < .5 ? VXC.trk : VXC.trkL); }
const HV_GB = rgba(84, 98, 56), HV_GBK = rgba(48, 50, 40), hvGB = () => vxCamo([HV_GB, HV_GBK], .32, 17, [.62, .38]);   // British green and black
/* f: 0 on target, 1 the shot, 2 the empty tube thrown clear, 3 the next one going on */
function vxMilanTur(f = 0) {   // a Milan post: the short fat tube on its low tripod, the gunner lying behind it
  const V = new Vox(-2.8, 2.6, -1.6, 1.9, 2.6), G = rgba(96, 104, 62), E = rgba(70, 76, 50), man = { ...MEN.sol, pack: null };
  vxBody(V, [-1.3, -1.45, -1.3, -1.1][f], -.2, man, 1);
  for (const a of [.55, 2.6, 4.2]) V.fill(-.6, 1.3, -1, 1, 0, 1.2, (x, y, z) => { const r = (1.2 - z) * .75; return Math.hypot(x - .3 - Math.cos(a) * r, y - .3 - Math.sin(a) * r) < .13; }, VXC.metal);
  V.box(0, .6, .1, .5, 1.1, 1.5, VXC.black); V.box(-.1, .4, -.25, .1, 1.3, 1.9, E); V.box(.3, .5, -.2, .05, 1.5, 1.8, VXC.glass); V.box(-.1, .35, -.3, .1, 1.9, 2.2, VXC.metal);   // the firing post, its sight and the thermal sight on top
  const tube = (dx, y, z) => { V.cyl('x', 0, y, z, .24, -1.1 + dx, 1.5 + dx, G); V.cyl('x', 0, y, z, .3, -1.2 + dx, -.8 + dx, E); V.cyl('x', 0, y, z, .3, 1.3 + dx, 1.6 + dx, E); };
  if (f === 2) tube(-1.2, 1.4, .3); else tube(f === 3 ? -.6 : 0, .4, 1.75); return V;
}
function vxHawkBase() {   // the M192 launcher: a low wheeled trailer standing on its jacks
  const V = new Vox(-2.8, 2.4, -1.7, 1.7, 1.6), g = vxCamo([VXC.natoG, VXC.natoB, VXC.natoK], .28, 44, [.5, .32, .18]);
  V.box(-1.8, 1.7, -.8, .8, .35, .85, g); for (const x of [-1, 1]) for (const s of [-1, 1]) V.cyl('y', x, 0, .45, .45, s < 0 ? -1.25 : .85, s < 0 ? -.85 : 1.25, VXC.rub);
  for (const [x, y] of [[-2, -1.4], [-2, 1.4], [2, -1.4], [2, 1.4]]) { V.box(Math.min(x, x * .8), Math.max(x, x * .8), Math.min(y, y * .5), Math.max(y, y * .5), .4, .55, VXC.metal); V.cyl('z', x, y, 0, .22, 0, .3, VXC.steel); }
  V.box(-2.7, -1.7, -.12, .12, .35, .5, VXC.metal); V.cyl('z', 0, 0, 0, .8, .8, 1.15, VXC.olive); return V;
}
/* f: how many of the three missiles have gone */
function vxHawkTur(f = 0) {
  const V = new Vox(-2.8, 3.4, -1.7, 1.7, 2.8), W = rgba(222, 222, 208), N = rgba(196, 188, 156), F = rgba(196, 198, 184), R = rgba(150, 62, 42); V.box(-1.6, 1.3, -1.25, 1.25, 1.15, 1.4, VXC.natoK); V.box(-.5, .5, -.3, .3, 1.4, 1.7, VXC.olive);
  [[-1.08, 1.75], [1.08, 1.75], [0, 2.15]].forEach(([y, z], i) => {
    V.box(-1.6, 1.3, y - .1, y + .1, z - .35, z - .2, VXC.metal); if (i < f) return;
    V.cyl('x', 0, y, z, .2, -2.3, 2.1, W); V.fill(2.1, 3.0, y - .2, y + .2, z - .2, z + .2, (x, a, b) => Math.hypot(a - y, b - z) < .2 * (3.05 - x) / .9, N); V.cyl('x', 0, y, z, .21, .9, 1.1, R);
    V.fill(-2.3, -.7, y - .5, y + .5, z - .08, z + .08, (x, a) => Math.abs(a - y) < .5 * Math.min(1, (-.65 - x) / .9), F); V.fill(-2.3, -1.2, y - .08, y + .08, z - .1, z + .45, (x, a, b) => b - z < .45 * Math.min(1, (-1.1 - x) / .8), F);
  });
  return V;
}
function vxStrikerHull(ph = 0) {   // FV102: the Scorpion's hull, 4.8 x 2.2 m, with a taller back
  const V = new Vox(-2.6, 2.6, -1.25, 1.25, 2.1), c = hvGB(); hvTracks(V, -2.35, 2.35, 1.15, .45, .75, ph);
  V.box(-2.3, 1.1, -1.05, 1.05, .6, 1.5, c); V.slope(1.1, 2.45, -1.05, 1.05, .35, 1.1, 1.5, 2.45, .7, c); V.cyl('z', 1.2, -.6, 0, .3, 1.3, 1.5, HV_GBK);
  V.box(.5, 1.4, .1, .9, 1.35, 1.52, x => (Math.floor(x * 10 + .01) & 1) ? VXC.black : VXC.metal); V.cyl('z', .1, .45, 0, .36, 1.5, 1.8, HV_GBK); V.cyl('z', .1, .45, 0, .24, 1.7, 1.88, HV_GB); V.box(-.1, .5, -.75, -.35, 1.5, 1.9, HV_GB); V.box(.4, .5, -.7, -.4, 1.6, 1.85, VXC.glass);
  for (const s of [-1, 1]) V.box(1.9, 2.1, s < 0 ? -.95 : .75, s < 0 ? -.75 : .95, .95, 1.25, VXC.lamp); return V;
}
function vxStrikerTur() {   // the bin of five missiles across the back
  const V = new Vox(-1.2, 1.4, -1.25, 1.25, 2.5), c = hvGB(); V.box(-1.05, 1.1, -1.08, 1.08, 1.55, 2.1, c);
  for (let i = 0; i < 5; i++) { const y = -.86 + i * .43; V.box(-1.05, 1.15, y - .15, y + .15, 2.05, 2.2, i & 1 ? rgba(98, 112, 66) : rgba(110, 124, 76)); V.box(1.05, 1.2, y - .15, y + .15, 1.65, 2.22, VXC.black); }
  V.box(-1.1, -.95, -1.08, 1.08, 1.55, 2.25, HV_GBK); return V;
}
/* FV432 pulling the Giant Viper's trailer; gone: the box has fired and stands open */
function vxViper(ph = 0, gone = false) {
  const V = new Vox(-5.2, 3.2, -1.5, 1.5, 2.4), c = hvGB(), X = .9; hvTracks(V, -2.2 + X - .1, 2.1, 1.4, .42, .85, ph);
  V.box(-1.5, 1.8, -1.3, 1.3, .7, 1.85, c); V.slope(1.8, 2.7, -1.2, 1.2, .4, 1.8, 1.85, 2.7, 1.0, c); V.cyl('z', 1.3, -.7, 0, .32, 1.8, 2.0, HV_GBK); V.cyl('z', .5, .1, 0, .42, 1.8, 2.15, HV_GBK); V.cyl('z', .5, .1, 0, .3, 2.0, 2.25, HV_GB); V.box(.8, 1.6, .3, 1.1, 1.8, 1.95, x => (Math.floor(x * 10 + .01) & 1) ? VXC.black : VXC.metal); V.cyl('z', -.7, 0, 0, .65, 1.8, 1.95, HV_GBK);
  V.box(-2.4, -1.5, -.08, .08, .5, .65, VXC.metal); for (const s of [-1, 1]) V.cyl('y', -3.6, 0, .45, .45, s < 0 ? -1.3 : .95, s < 0 ? -.95 : 1.3, VXC.rub); V.box(-4.9, -2.4, -.9, .9, .5, .8, HV_GBK);
  for (const s of [-1, 1]) V.box(-4.9, -2.4, s < 0 ? -.95 : .8, s < 0 ? -.8 : .95, .8, 1.35, c); V.box(-4.95, -4.8, -.95, .95, .8, 1.35, c); V.box(-2.5, -2.35, -.95, .95, .8, 1.35, c);
  if (gone) V.box(-4.8, -2.5, -.8, .8, .8, .85, VXC.black); else { V.fill(-4.8, -2.5, -.8, .8, .8, 1.3, null, (x, y) => ((Math.floor(y * 5 + 40) + (Math.floor((x + 5) * 1.2) & 1)) & 1) ? rgba(206, 196, 158) : rgba(168, 156, 116)); V.cyl('x', 0, 0, 1.6, .16, -4.2, -2.2, VXC.steel); V.cyl('x', 0, 0, 1.6, .16, -2.3, -2.0, rgba(176, 66, 44)); }   // the folded hose, and the cluster of rockets on its rail
  return V;
}
function vxLanceHull(ph = 0) {   // the M752: an M113 cousin 6.6 m long, open behind the cab
  const V = new Vox(-3.5, 3.4, -1.5, 1.5, 2.1), c = vxCamo([VXC.natoG, VXC.natoB, VXC.natoK], .28, 77, [.5, .32, .18]); hvTracks(V, -3.1, 3.0, 1.35, .42, .85, ph);
  V.box(-3.0, 1.9, -1.0, 1.0, .5, 1.0, VXC.natoK); for (const s of [-1, 1]) V.box(-3.0, 2.0, s < 0 ? -1.32 : 1.0, s < 0 ? -1.0 : 1.32, .85, 1.35, c); V.box(1.7, 2.6, -1.3, 1.3, .6, 1.75, c); V.slope(2.6, 3.15, -1.25, 1.25, .5, 2.6, 1.6, 3.15, .9, c); V.box(2.5, 2.62, -1.0, 1.0, 1.35, 1.65, VXC.glass);
  V.box(-3.2, -2.9, -1.1, 1.1, .6, 1.1, VXC.metal); return V;
}
function vxLanceTur() {   // the missile on its launching rail: 6.1 m long, 56 cm thick
  const V = new Vox(-3.2, 3.6, -1.1, 1.1, 2.5), G = rgba(148, 152, 116), W = rgba(222, 222, 208); V.box(-2.7, 1.6, -.4, .4, 1.1, 1.4, VXC.natoK); V.cyl('x', 0, 0, 1.75, .3, -2.8, 1.6, G); V.cyl('x', 0, 0, 1.75, .31, -.6, -.4, VXC.black);
  V.fill(1.6, 3.4, -.3, .3, 1.45, 2.05, (x, y, z) => Math.hypot(y, z - 1.75) < .3 * (3.45 - x) / 1.75, W); V.fill(-2.8, -1.9, -.95, .95, 1.68, 1.84, (x, y) => Math.abs(y) < .95 * Math.min(1, (-1.75 - x) / .7), VXC.olive); V.fill(-2.8, -1.9, -.08, .08, 1.7, 2.5, (x, y, z) => z - 1.75 < .75 * Math.min(1, (-1.75 - x) / .7), VXC.olive); return V;
}
const STRIKER_TOX = -1.35, LANCE_TOX = -.2;
function heavyInstall() {
  const V = SPR.veh, wr = (make, kind = 'track') => ruinSet(make, { kind });
  V.milanDe = { tur: stepSet(vxMilanTur, 4), barrel: 10 };
  V.hawk = { hull: vxSet(vxHawkBase), tur: stepSet(vxHawkTur, 3), tox: 0, barrel: 14, wreck: wr(() => vxJoin(vxHawkBase(), vxHawkTur(1), 0), 'wheel') };
  V.striker = { hull: vxSet(vxStrikerHull, 3), tur: tipSet(vxStrikerTur, .55), tox: STRIKER_TOX * VX_PPM, barrel: 10, wreck: wr(() => vxJoin(vxStrikerHull(), vxStrikerTur(), STRIKER_TOX)) };
  V.viper = { hull: vxSet(vxViper, 3), tur: null, tox: 0, barrel: 8, wreck: wr(() => vxViper(0, true)) }; V.viperE = { ...V.viper, hull: vxSet(p => vxViper(p, true), 3) };
  V.lance = { hull: vxSet(vxLanceHull, 3), tur: tipSet(vxLanceTur, .85), tox: LANCE_TOX * VX_PPM, barrel: 12, wreck: wr(() => vxJoin(vxLanceHull(), vxLanceTur(), LANCE_TOX)) }; V.lanceE = { ...V.lance, tur: null };
}
