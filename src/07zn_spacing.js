// ============================================================================
// SPACING: Soviet vehicles keep their distance on the road instead of driving
// through each other, and riflemen on foot don't walk through a vehicle.
// A unit held up behind one that has stopped swings out to pass it after a
// few seconds; if it is still boxed in after that, it squeezes by (so a wave
// can never jam the road for good).
// Tanks still run soldiers down on purpose (07y_crush.js); other vehicles
// now push riflemen aside instead of rolling over them.
// ============================================================================
const SPACE = { gap: .95, side: .8, waitPass: 3, waitGhost: 10, laneSp: 18, laneMax: 18 };
function spaceObstacle(o) { return o.alive && !o.air && !(o.z > 0) && !o.para && !o.halo && !o.aist && !o.sub && !o.hip && !o.an2; }
// how far e may move along the road this frame without running into the unit ahead
function spaceLimit(e, sp, dt) {
  if (!spaceObstacle(e) || e.free || e.ghostT > G.t) return sp;
  const fx = Math.cos(e.ang || 0), fy = Math.sin(e.ang || 0), small = e.def.r <= 6;
  let block = null, room = Infinity;
  for (const o of G.enemies) {
    if (o === e || !spaceObstacle(o)) continue;
    if (small && o.def.r <= 6) continue;            // riflemen move in loose groups and may mingle
    const dx = o.x - e.x, dy = o.y - e.y; if (dx > 60 || dx < -60 || dy > 60 || dy < -60) continue;
    const ahead = dx * fx + dy * fy; if (ahead <= 0) continue;
    const side = Math.abs(-dx * fy + dy * fx), need = (e.r + o.r) * SPACE.gap;
    if (side > (e.r + o.r) * SPACE.side || ahead > need + sp * dt + (!small && o.def.r <= 6 ? 30 : 2)) continue;   /* a vehicle warns men ahead early */
    // two units nosing into the same gap at a junction: the older one has right of way
    const ofx = Math.cos(o.ang || 0), ofy = Math.sin(o.ang || 0);
    if ((-dx) * ofx + (-dy) * ofy > 0 && Math.abs(dx * ofy - dy * ofx) < (e.r + o.r) * SPACE.side && o.id > e.id) continue;
    if (!small && o.def.r <= 6 && !o.stopped) {      // riflemen in front of a vehicle step to the side of the road instead of holding it up
      if (o.lane0 === undefined) o.lane0 = o.lane;
      const sg = o.lane >= e.lane ? 1 : -1; o.laneGoal = clamp(e.lane + sg * (e.r + o.r) * 1.1, -SPACE.laneMax, SPACE.laneMax); o.passT = G.t + 2.5; continue;
    }
    const r = ahead - need; if (r < room) { room = r; block = o; }
  }
  if (!block) { e.queueT = 0; if (e.lane0 !== undefined && (e.passT || 0) < G.t) e.laneGoal = e.lane0; return sp; }
  const allowed = Math.max(0, Math.min(sp, room / Math.max(dt, 1e-3)));
  if (allowed < sp * .3) {
    e.queueT = (e.queueT || 0) + dt;
    // stuck behind something that isn't moving: pull out and go round it
    if (e.queueT > SPACE.waitPass && (block.stopped || (block.cs ?? 1) < 2)) {
      if (e.lane0 === undefined) e.lane0 = e.lane;
      const sg = e.lane >= block.lane ? 1 : -1;
      e.laneGoal = clamp(block.lane + sg * (e.r + block.r) * 1.05, -SPACE.laneMax, SPACE.laneMax); e.passT = G.t + 4;
    }
    if (e.queueT > SPACE.waitGhost) { e.ghostT = G.t + 2.5; e.queueT = 0; }   // last resort: never jam the road for good
  }
  return allowed;
}
// ease the unit across the road towards the lane it wants
function spaceLane(e, dt) {
  if (e.laneGoal === undefined || e.laneGoal === e.lane) return;
  const d = e.laneGoal - e.lane, s = (e.def.r <= 6 ? 50 : SPACE.laneSp) * dt;   /* men on foot sidestep quickly */ e.lane = Math.abs(d) <= s ? e.laneGoal : e.lane + Math.sign(d) * s;
}
// riflemen (ours) step out from under a vehicle that isn't a tank; tanks keep the crush rules
function spaceShove(dt) {
  if (!G || !G.enemies || typeof crushVictims !== 'function') return;
  const V = G.enemies.filter(e => spaceObstacle(e) && e.def.r > 6 && !(CRUSH.tanks[e.type] && !e.stopped));
  if (!V.length) return;
  for (const { so } of crushVictims()) {
    if (so.alive === false || so.dodgeT > 0) continue;
    for (const e of V) {
      const dx = so.x - e.x, dy = so.y - e.y, d = Math.hypot(dx, dy), need = e.r * .9 + 3;
      if (d >= need) continue;
      const k = d > .01 ? 1 / d : 1, ux = d > .01 ? dx * k : -Math.sin(e.ang || 0), uy = d > .01 ? dy * k : Math.cos(e.ang || 0);
      so.x = e.x + ux * need; so.y = e.y + uy * need;
    }
  }
}
