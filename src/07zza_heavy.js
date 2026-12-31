// ============================================================================
// THE HEAVY UPGRADES (James, 28 Dec 2026: "the unit upgrades all being orientated around range and hitting power but
// with slower reload speeds", and "little twists for each one"). A third specialisation, branch C, for every position but the
// Special Forces DZ: it reaches further and hits harder than the other two, and leaves a long gap between shots.
//   trench  Milan Team (West German)       twist: a thermal sight, so night, fog and storms do not shorten its range
//   aa      HAWK Battery (US)              twist: takes the transports first, but cannot fire at anything close
//   th      Striker with Swingfire (UK)    twist: fires from behind cover, so tanks cannot shoot back until they are close
//   ce      Giant Viper (UK)               twist: once a wave, a hose of explosive laid along the road
//   arty    Lance Missile Battery (US)     twist: reaches the whole map and picks the thickest group anyone can see
// Numbers are in towerStats (04_data.js); the block models and the drawing are in 07zzb_heavyart.js.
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
  const s = t.st, R = airReach(rg(t, s.range)), far = e => dist(t.x, t.y, e.x, e.y) >= s.min;
  const up = f => G.air.find(a => f(a) && !a.down && a.x > 0 && a.y > 0 && a.x < WW && a.y < WH && dist(t.x, t.y, a.x, a.y) <= R && far(a));
  const plane = up(a => a.k === 'an12' || a.k === 'tu95');   // the men in it are worth more than any helicopter
  const inb = (G.moskits || []).find(m => m.air && !m.hk && m.t > .6 && dist(t.x, t.y, m.x, m.y) <= R && far(m));   // the Juliett's cruise missiles are slow enough to catch
  const nuke = (G.moskits || []).find(m => m.K && m.K.nuke && m.air && !m.hks.has(t) && dist(t.x, t.y, m.x, m.y) <= R && far(m));   // the Blackjack's missile comes before anything else, and is fired at at once, once by each battery
  const e = nuke || plane || inb || holdT(t, inRange(t.x, t.y, R, o => o.air && far(o) && airSeen(t, o, R))) || up(a => SOVJET[a.k] && !GHOST[a.k]); if (!e) return;
  const ok = aimTurn(t, e.x, e.y - (e.z || 0), dt, 2.6);
  if (t.cd > 0 && !nuke || !ok) return;
  t.cd = s.reload + carry(Math.min(t.cd, 0), step); heavyShot(t);
  const [mx, my] = muzzle(t, 12);
  G.proj.push({ k: 'missile', x: mx, y: my, ang: t.ang, spd: 120, acc: 700, max: 620, turn: 6, tg: e, dmg: s.dmg, type: 'GAU', life: 5, heavy: true, chaff: nuke || e === inb ? 0 : HEAVY.chaff }); if (nuke) nuke.hks.add(t); else if (inb && e === inb) inb.hk = 1;
  heavyLaunch(t, mx, my, t.ang, 1.6); AU.hawkLaunch(t.x);
  if (e === plane && !plane.engaged) { plane.engaged = true; if (plane.k === 'an12') tsay(t, 'Transport on the scope. Bird away!', { gap: 0, pri: 1 }); }
}
/* only the drawing reads these: how many it has fired, and when the last one went */
function heavyShot(t) { t.shots = (t.shots || 0) + 1; t.shotAt = G.t; }
function heavyLaunch(t, x, y, a, k) {
  FX.muzzle(x, y, a, 1.6 * k); FX.light(x, y, 150 * k, .4, 'hot', 1); t.recoil = .6;
  for (let i = 0; i < 9 * k; i++) FX.blob(x - Math.cos(a) * 14, y - Math.sin(a) * 14, RAMP.smokeL, 2, rand(5, 9) * k, rand(1.2, 2.4), { vx: -Math.cos(a) * rand(20, 70) + rand(-20, 20), vy: -Math.sin(a) * rand(20, 70) + rand(-20, 20), drag: 2, a: .75, layer: 0 });
}
// ---- Striker ----
function updStriker(t, dt, step) {
  const s = t.st, e = holdT(t, inRange(t.x, t.y, rg(t, s.range), o => !o.air && dist(t.x, t.y, o.x, o.y) >= s.min)); if (!e || t.cd > 0 || !swLoad(t)) return;
  t.cd = s.reload + carry(t.cd, step); heavyShot(t); t.sw--; t.ang = t.hullAng;   // the bin does not turn: the missile does, once it is out
  const [mx, my] = muzzle(t, 10);
  G.proj.push({ k: 'missile', x: mx, y: my, ox: mx, oy: my, ang: t.ang, spd: 90, acc: 160, max: 210, turn: 4.5, tg: e, dmg: s.dmg, type: 'AT', life: 7, wire: true, steer: HEAVY.steer });
  heavyLaunch(t, mx - Math.cos(t.ang) * 4, my - Math.sin(t.ang) * 4 - 3, t.ang, 1); AU.missile(t.x, 'tow');   /* the flash is at the mouth of the raised bin */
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
  if ((t.hvLook = (t.hvLook || 0) - dt) > 0) return; t.hvLook = .25;
  let best = null, bv = need; const at = L.map(e => { const [x, y] = predict(e, HEAVY.lance.T); return { e, x, y }; });
  for (const a of at) { const v = heavyWorth(at.filter(o => dist(o.x, o.y, a.x, a.y) < s.splash * .75).map(o => o.e), s.dmg, 'ARTY'); if (v > bv && !CIV.near(a.x, a.y, s.splash + HEAVY.lance.keep)) { bv = v; best = a; } }
  if (!best) return;
  t.cd = s.reload + carry(t.cd, step); heavyShot(t); t.hvT = 0; const mx = t.x, my = t.y - 8;
  G.proj.push({ k: 'lance', x0: mx, y0: my, x1: best.x, y1: best.y, x: mx, y: my, z: 0, t: 0, T: HEAVY.lance.T, a0: t.ang, H: 170 + dist(mx, my, best.x, best.y) * .2, tt: 0, dmg: s.dmg, splash: s.splash, art: true });
  heavyLaunch(t, mx, my, t.ang, 2.2); AU.lanceLaunch(t.x); G.shake = Math.min(12, G.shake + 5);
  tsay(t, pick(['Lance is away. Stand clear of the impact area.', 'Missile away. Heads down out there!']), { k: 'lance', gap: 20, pri: 1 });
}
function updLanceShot(p, dt) {
  p.t += dt; const f = Math.min(1, p.t / p.T); p.x = lerp(p.x0, p.x1, f); p.y = lerp(p.y0, p.y1, f); p.z = 4 * p.H * f * (1 - f);
  p.tt -= dt; if (p.tt <= 0) { p.tt = .02; const a = lanceAngle(p), bx = p.x - Math.cos(a) * 20, by = p.y - Math.sin(a) * 20; FX.blob(bx, by, RAMP.smokeL, 1, rand(4, 7), rand(1.2, 2.2), { z: p.z, vx: rand(-6, 6), vy: rand(-4, 4), a: .8 }); if (f < .5) FX.blob(bx, by, RAMP.fire, 2, 1, .1, { z: p.z }); }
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
  if ((t.hvLook = (t.hvLook || 0) - dt) > 0) return; t.hvLook = .25;   /* one look every quarter second: heavyWait counts that time, once */
  const b = viperBest(t), need = heavyWait(t, .25, s.dmg, !!b); if (!b || b.v < need) return;
  const pts = []; for (let d = 0; d <= s.len; d += HEAVY.viper.step) { const q = pathAt(b.P, Math.min(b.P.len, b.d0 + d), {}); pts.push([q.x, q.y]); }
  if (pts.some(q => CIV.near(q[0], q[1], s.w + 50))) return;   // never with refugees on that stretch
  t.vpW = G.wave; t.hvT = 0; const [x0, y0] = [t.x, t.y - 6], a = Math.atan2(pts[0][1] - y0, pts[0][0] - x0);
  G.proj.push({ k: 'viper', x: x0, y: y0, x0, y0, t: 0, tt: 0, pts, dmg: s.dmg, w: s.w });
  heavyLaunch(t, x0, y0, a, 1.5); AU.viperLaunch(t.x); tsay(t, pick(['Viper away! Get your heads down!', 'Hose is flying. Stand by for a very big bang.']), { k: 'viper', gap: 8, pri: 1 });
}
/* the rocket: out to the near end of the stretch, then along it, dragging the hose */
function viperHead(p) {
  const n = p.pts.length, f = clamp(p.t / HEAVY.viper.fly, 0, 1); if (f < .35) { const k = f / .35; return [lerp(p.x0, p.pts[0][0], k), lerp(p.y0, p.pts[0][1], k), 30 * k, 0]; }
  const u = (f - .35) / .65 * (n - 1), i = Math.min(n - 2, Math.floor(u)), k = u - i; return [lerp(p.pts[i][0], p.pts[i + 1][0], k), lerp(p.pts[i][1], p.pts[i + 1][1], k), 30 * (1 - (u / (n - 1)) ** 3), u];
}
function updViperShot(p, dt) {
  p.t += dt; const V = HEAVY.viper;
  if (p.t < V.fly) { const [x, y, z] = viperHead(p); p.x = x; p.y = y; p.tt -= dt; if (p.tt <= 0) { p.tt = .02; const a = viperAngle(p), bx = x - Math.cos(a) * 9, by = y - Math.sin(a) * 9; FX.blob(bx, by, RAMP.smokeL, 1, rand(4, 6), rand(.8, 1.6), { z, a: .75 }); FX.blob(bx, by, RAMP.fire, 1, 1, .08, { z }); } return true; }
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
const heavyProj = (p, dt) => p.k === 'lance' ? updLanceShot(p, dt) : updViperShot(p, dt);
