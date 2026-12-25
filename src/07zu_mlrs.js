// ---------------------------------------------------------------------------
// M270 MLRS FIRE PLANS (James, 20 Dec). Each salvo the battery reads what is around its aim point and picks a plan,
// laid along the road rather than scattered in a circle (a circle of rockets put a quarter of them on empty ground,
// 43% at Full Ripple, and made the MLRS the worst value of any upgraded position):
//  area    troops and light vehicles: proximity-fuzed airbursts in a wide pattern; fragments, deadly to the soft,
//          weak against armour
//  linear  a mixed column: the sheaf walks down the road from behind the target to ahead of it
//  point   armour: a converged sheaf on the lead vehicle, shaped-charge bomblets that go through the top armour
// It says so on the net when it changes plan.
// ---------------------------------------------------------------------------
const MLRS = {
  look: 85,        // radius around the aim point read to choose the plan
  hard: .6,        // share of the hit points there in medium or heavy armour that calls for the point plan
  soft: .75,       // share in unarmoured or light vehicles that calls for area fire
  stick: .15,      // a battery keeps its current plan unless the mix has moved this far past the line (fewer changes, fewer calls)
  plans: {
    area: { along: [-42, 42], across: 22, splash: 40, ty: 'ARTY', mul: 1, burst: true },
    linear: { along: [-35, 75], across: 10, splash: 44, ty: 'ARTY', mul: 1 },
    point: { along: [-20, 28], across: 8, splash: 38, ty: 'AT', mul: 1.1 },
  },
  say: {
    area: ['Troops in the open. Switching to airburst, wide sheaf.', 'Dismounts on the road. Airburst rockets, spreading the pattern.', 'Soft targets. Proximity fuzes, wide pattern.'],
    linear: ['Mixed column on the road. Linear sheaf, walking it down the road.', 'Column nose to tail. Laying the sheaf along the road.', 'Vehicles strung out on the road. Linear sheaf, dual-purpose bomblets.'],
    point: ['Armour in the target area. Converged sheaf, anti-tank bomblets.', 'Tanks on the road. Tightening the sheaf on the lead vehicle.', 'Heavy armour. Converged sheaf, bomblets on the hulls.'],
  },
};
// which plan suits the enemy around (x, y): weighted by hit points, so one tank among riflemen still counts
function mlrsPlan(x, y, cur) {
  let soft = 0, hard = 0;
  for (const e of G.enemies) { if (!e.alive || e.air || dist(x, y, e.x, e.y) > MLRS.look) continue; if (e.arm >= 2) hard += e.hp; else soft += e.hp; }
  const tot = soft + hard; if (!tot) return cur || 'linear';
  const h = hard / tot, s = soft / tot, k = MLRS.stick;
  if (cur === 'point' && h >= MLRS.hard - k) return 'point';
  if (cur === 'area' && s >= MLRS.soft - k) return 'area';
  if (cur === 'linear' && h < MLRS.hard + k && s < MLRS.soft + k) return 'linear';
  return h >= MLRS.hard ? 'point' : s >= MLRS.soft ? 'area' : 'linear';
}
// the road's direction of travel at an enemy (a unit off the road gets the line from the launcher to it)
function mlrsAxis(e, t) {
  if (e.P && e.d !== undefined && !e.para && !offRoad(e)) { const a = pathAt(e.P, Math.max(0, e.d - 8)), b = pathAt(e.P, Math.min(e.P.len, e.d + 8)), L = Math.hypot(b.x - a.x, b.y - a.y); if (L > 1) return [(b.x - a.x) / L, (b.y - a.y) / L]; }
  const L = Math.max(1, dist(t.x, t.y, e.x, e.y)); return [(e.x - t.x) / L, (e.y - t.y) / L];
}
// where rocket i of n lands: spread evenly along the part of the pattern that has targets in it, with a little scatter
function mlrsPoint(sv, i, n) {
  const P = MLRS.plans[sv.plan], lo = sv.lo ?? P.along[0], hi = sv.hi ?? P.along[1], f = n > 1 ? i / (n - 1) : .5, along = lerp(lo, hi, f) + rand(-6, 6), across = rand(-1, 1) * P.across;
  return [sv.px + sv.ax * along - sv.ay * across, sv.py + sv.ay * along + sv.ax * across];
}
// SALVO SIZE (James, 20 Dec): the battery fires between 1 and its full load (6, Full Ripple 12), enough to kill what
// is in the pattern and no more, and its reload is shorter for a small salvo (reload per rocket fired). It reads the
// hit points along the road through the pattern, works out how many hits each target needs from one rocket of this
// plan, covers them along the road the way the rockets will land (one rocket hits everything within its burst), and
// adds one rocket for scatter on anything bigger than a pair. sv.lo / sv.hi shrink the pattern to where the targets are.
function mlrsHit(e, P, dmg) {   // expected damage of one rocket of plan P on e, from somewhere in its burst
  if (P.burst) return SOFT(e) ? dmg * 1.3 * .85 : dmg * .35 * .75 * ARMOUR.HE[e.arm];
  return dmg * P.mul * (P.across < 9 ? .88 : .78) * ARMOUR[P.ty][e.arm];   // a converged sheaf lands closer to the hull, so less falloff
}
function mlrsSize(t, sv, max) {
  const P = MLRS.plans[sv.plan], S = P.splash, dmg = t.st.dmg, T = [];
  for (const e of G.enemies) {
    if (!e.alive || e.air) continue;
    const [x, y] = e === sv.e ? [sv.px, sv.py] : predict(e, 1.2), dx = x - sv.px, dy = y - sv.py, a = dx * sv.ax + dy * sv.ay, c = -dx * sv.ay + dy * sv.ax;
    if (a < P.along[0] - S * .5 || a > P.along[1] + S * .5 || Math.abs(c) > P.across + S * .7) continue;
    T.push({ a: clamp(a, P.along[0], P.along[1]), need: Math.ceil(e.hp / Math.max(1, mlrsHit(e, P, dmg))) });
  }
  if (!T.length) { sv.lo = sv.hi = 0; return 1; }
  T.sort((p, q) => p.a - q.a); sv.lo = Math.max(P.along[0], T[0].a - 8); sv.hi = Math.min(P.along[1], T[T.length - 1].a + 8);
  const R = S * .7; let n = 0;
  for (;;) {   // rockets laid from the back of the group forwards, each covering everything within R of where it lands
    const first = T.find(p => p.need > 0); if (!first || n >= max) break;
    const at = first.a + R; n++;
    for (const p of T) if (p.need > 0 && Math.abs(p.a - at) <= R) p.need--;
  }
  if (n >= 3) n++;
  return clamp(n, 1, max);
}
// the battery calls a change of plan (not its first linear sheaf: that is the default)
function mlrsAnnounce(t, plan) {
  if (t.plan === plan) return; const first = !t.plan; t.plan = plan;
  if (first && plan === 'linear') return;
  tsay(t, pick(MLRS.say[plan]), { k: 'plan', gap: 45, pri: 1 });   // a change of plan is called at most every 45 s; between calls the battery just switches
}
// Full Ripple: a salvo that leaves rockets over goes on to a second target, with its own plan and its own size
function mlrsSecond(t, sv, left) {
  const s = t.st, near = inRange(t.x, t.y, rg(t, s.range), e => !e.air && e.alive && dist(e.x, e.y, sv.px, sv.py) > 50);
  if (!near.length || left < 1) return null;
  const e = pickT(t, near), [px, py] = predict(e, 1.2), [ax, ay] = mlrsAxis(e, t), b = { e, px, py, ax, ay, plan: mlrsPlan(px, py, sv.plan) };
  b.n = mlrsSize(t, b, left); return b;
}
// the second target takes over when the first part of the salvo is away; it is aimed again then, since it has moved
function mlrsSplit(t, sv) {
  const b = sv.second; sv.second = null; if (!b) return;
  if (b.e.alive) { [b.px, b.py] = predict(b.e, 1.2); [b.ax, b.ay] = mlrsAxis(b.e, t); }
  Object.assign(sv, { e: b.e, px: b.px, py: b.py, ax: b.ax, ay: b.ay, plan: b.plan, lo: b.lo, hi: b.hi }); mlrsAnnounce(t, sv.plan);
}
// a full load on the net: the whole pod in one salvo is worth a call
const MLRS_FULL = {
  6: ['Full salvo, six rockets. Rippling now.', 'Whole pod on the target. Six rockets away.', 'Big group on the road. Full salvo, all six.'],
  12: ['Full ripple, twelve rockets. Both pods.', 'Everything we have. Twelve rockets, rippling now.', 'Massed target. Full salvo, both pods away.'],
};
// start a salvo at enemy e: plan, size, the second target for Full Ripple, and the calls
function mlrsStart(t, e) {
  const s = t.st, [px, py] = predict(e, 1.2), [ax, ay] = mlrsAxis(e, t);
  let sv = { t: 0, e, px, py, ax, ay, plan: mlrsPlan(px, py, t.plan) }, n1 = mlrsSize(t, sv, s.rockets);
  if (sv.plan === 'area') {   // airbursts barely scratch light armour: if a linear sheaf of ground bursts does the job with fewer rockets, fire that
    const g = { t: 0, e, px, py, ax, ay, plan: 'linear' }, n2 = mlrsSize(t, g, s.rockets); if (n2 < n1) { sv = g; n1 = n2; }
  }
  const plan = sv.plan;
  sv.n1 = n1; sv.second = s.rockets > 6 && n1 < s.rockets - 2 ? mlrsSecond(t, sv, s.rockets - n1) : null;
  sv.N = sv.n = n1 + (sv.second ? sv.second.n : 0);
  t.salvo = sv; mlrsAnnounce(t, plan);
  if (sv.N >= s.rockets) tsay(t, pick(MLRS_FULL[s.rockets]), { k: 'full', gap: 30, pri: 1 });   // at most one full-salvo call every 30 s
  G.mlrsFired = (G.mlrsFired || 0) + sv.N; G.mlrsSalvos = (G.mlrsSalvos || 0) + 1;
  return sv;
}
// a rocket arriving: an airburst for the area plan, otherwise a ground burst with the plan's munition
function mlrsImpact(p) {
  if (p.burst) { airburst(p.x, p.y, p.splash, p.dmg, .9); return; }
  FX.explode(p.x, p.y, p.ty === 'AT' ? .85 : 1.05); splash(p.x, p.y, p.splash, p.dmg, p.ty, 'arty');
  if (p.ty === 'AT') for (let i = 0; i < 3; i++) FX.explode(p.x + rand(-9, 9), p.y + rand(-7, 7), .3, { silent: true, noShake: true, noCrater: true });   // the bomblets popping on and around the hull
}
