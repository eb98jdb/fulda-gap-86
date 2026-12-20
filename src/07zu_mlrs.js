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
  if (e.P && e.d !== undefined && !e.para) { const a = pathAt(e.P, Math.max(0, e.d - 8)), b = pathAt(e.P, Math.min(e.P.len, e.d + 8)), L = Math.hypot(b.x - a.x, b.y - a.y); if (L > 1) return [(b.x - a.x) / L, (b.y - a.y) / L]; }
  const L = Math.max(1, dist(t.x, t.y, e.x, e.y)); return [(e.x - t.x) / L, (e.y - t.y) / L];
}
// where rocket i of n lands: spread evenly along the road through the pattern, with a little scatter
function mlrsPoint(sv, i, n) {
  const P = MLRS.plans[sv.plan], f = n > 1 ? i / (n - 1) : .5, along = lerp(P.along[0], P.along[1], f) + rand(-6, 6), across = rand(-1, 1) * P.across;
  return [sv.px + sv.ax * along - sv.ay * across, sv.py + sv.ay * along + sv.ax * across];
}
// the battery calls a change of plan (not its first linear sheaf: that is the default)
function mlrsAnnounce(t, plan) {
  if (t.plan === plan) return; const first = !t.plan; t.plan = plan;
  if (first && plan === 'linear') return;
  tsay(t, pick(MLRS.say[plan]), { k: 'plan', gap: 45, pri: 1 });   // a change of plan is called at most every 45 s; between calls the battery just switches
}
// Full Ripple: after the first six rockets the second half of the salvo goes to another target, with its own plan
function mlrsSplit(t, sv) {
  const s = t.st, near = inRange(t.x, t.y, rg(t, s.range), e => !e.air && e.alive && dist(e.x, e.y, sv.px, sv.py) > 50);
  const e = near.length ? pickT(t, near) : sv.e; if (!e || !e.alive) return;
  const [px, py] = predict(e, 1.2); [sv.ax, sv.ay] = mlrsAxis(e, t);
  Object.assign(sv, { e, px, py, plan: mlrsPlan(px, py, sv.plan), i0: sv.N - sv.n - 1, N2: sv.n + 1 });   // called after this rocket was counted off: it is the first of the second half mlrsAnnounce(t, sv.plan);
}
// a rocket arriving: an airburst for the area plan, otherwise a ground burst with the plan's munition
function mlrsImpact(p) {
  if (p.burst) { airburst(p.x, p.y, p.splash, p.dmg, .9); return; }
  FX.explode(p.x, p.y, p.ty === 'AT' ? .85 : 1.05); splash(p.x, p.y, p.splash, p.dmg, p.ty, 'arty');
  if (p.ty === 'AT') for (let i = 0; i < 3; i++) FX.explode(p.x + rand(-9, 9), p.y + rand(-7, 7), .3, { silent: true, noShake: true, noCrater: true });   // the bomblets popping on and around the hull
}
