// ============================================================================
// HELICOPTERS THAT LOOK BEFORE THEY COMMIT (build 119, James 5-6 Dec)
// Soviet: Hind packs already weigh air-defence cover before picking a target (07zg_hindpack). Hinds and Hips that
// are not in a pack now do the same in flight: they shift sideways away from Vulcan, Stinger and Gepard cover
// on the stretch ahead. About one crew in ten does not bother and blunders straight on (one in four before 24 Dec).
// Every helicopter that flies across country, on both sides, plans its way round air defence with skirt() (James, 24 Dec:
// "make sure helicopters are generally aware of air defence and try to avoid them"), and picks a landing point outside it if there is one.
// NATO: Cobras and Gazelles check for Shilkas and SA-8/SA-13 SAMs before they settle into a hover. They move the
// hover spot to the edge of the cover, pick armour outside it where they can, and say so on the radio.
// ============================================================================
const AIRAVOID = { hind: 1, hip: 1, mi26: 1 }, AIR_LANES = [-160, -110, -60, 0, 60, 110, 160];
const heliAware = e => e.aaAware ??= Math.random() < .9;   // some crews blunder in
// how much NATO air defence covers a point (the same weights the Hind packs use). A Bradley's 25 mm reaches helicopters too
function aaCover(x, y, m = 0) {   // m: extra room to leave round the edge when planning
  let s = 0;
  for (const a of G.towers) { const aa = a.type === 'aa'; if (a.lifted || (aa && a.branch === 'C') /* a circle this big leaves no way round: crews take their chance with a HAWK */ || !(aa || (a.type === 'th' && a.branch === 'B'))) continue; if (dist(a.x, a.y, x, y) < towerRange(a.type, a.level, a.branch) + m) s += !aa ? .5 : a.branch === 'A' ? 2.2 : a.branch === 'B' ? 1.8 : 1; }
  return s;
}
function airAvoid(e, dt) {
  if (!heliAware(e) || G.tut) return;   /* in a practice lesson the Hind must meet the gun */
  /* the last stretch before the exit can't be dodged: crews run straight for it, so the AA guarding the exit always gets its shot (build 123: on Lauterbach Heath a final wave of Hinds slid past every Vulcan) */
  if (e.P && e.lane0 !== undefined && e.d > e.P.len - 300) { e.laneT = e.lane0; e.lane += clamp(e.laneT - e.lane, -45 * dt, 45 * dt); return; }
  e.lane0 = e.lane0 ?? e.lane; e.laneT = e.laneT ?? e.lane;   // until the first look ahead, hold the lane
  e.avT = (e.avT ?? rand(0, .5)) - dt;
  if (e.avT <= 0) {
    e.avT = .6; let best = e.laneT ?? e.lane0, bs = 1e9;
    for (const L of AIR_LANES) {
      const lane = e.lane0 + L; let c = 0, ok = true;
      for (const ah of [70, 150]) { const q = pathAt(e.P, Math.min(e.P.len, e.d + ah)), x = q.x + q.nx * lane, y = q.y + q.ny * lane; if (x < 20 || y < 20 || x > WW - 20 || y > WH - 20) { ok = false; break; } c += aaCover(x, y); }
      if (!ok) continue;
      const s = c * 3 + Math.abs(L) / 160 * .6 + rand(0, .2);
      if (s < bs) { bs = s; best = lane; }
    }
    e.laneT = best;
  }
  e.lane += clamp(e.laneT - e.lane, -45 * dt, 45 * dt);   // drift across, no snapping
}
// ---- NATO helicopters and the Shilka / SAM umbrella ----
function zsuCover(x, y, m = 0) {
  let s = 0;
  for (const e of G.enemies) {
    if (!e.alive || e.vis === false) continue;
    const r = e.type === 'shilka' && !e.empty ? 215 : e.type === 'sa8' ? SAM_KINDS.sa8.r : e.type === 'sa13' ? SAM_KINDS.sa13.r : 0;
    if (r && dist(e.x, e.y, x, y) < r + m) s += e.type === 'shilka' ? 1 : 1.4;
  }
  return s;
}
// pick a safer hover spot near the planned one: still within missile reach of armour, outside Shilka/SAM cover if possible
function safeHover(a, reach) {
  const c0 = zsuCover(a.hx, a.hy); if (c0 <= 0) return false;
  const ox = a.bx ?? a.hx, oy = a.by ?? a.hy; let best = null, bs = c0 * 3;
  for (let i = 0; i < 32; i++) {
    const ang = i / 32 * TAU, rr = 110 + (i % 4) * 70, x = clamp(ox + Math.cos(ang) * rr, 30, WW - 30), y = clamp(oy + Math.sin(ang) * rr, 30, WH - 30);
    const armour = G.enemies.some(e => e.alive && !e.air && e.arm >= 2 && dist(e.x, e.y, x, y) < reach);
    const s = zsuCover(x, y) * 3 + (armour ? 0 : 1.5) + dist(x, y, ox, oy) / 300;
    if (s < bs) { bs = s; best = [x, y]; }
  }
  if (!best) return false;
  a.bx = ox; a.by = oy; a.hx = best[0]; a.hy = best[1]; a.moved = (a.moved || 0) + 1; return true;
}
// best armour target, preferring ones that are not under the Shilka umbrella
function safeArmour(a, range) {
  let best = null, bs = 1e9;
  for (const e of inRange(a.x, a.y, range, e => !e.air && e.arm >= 2 && e.vis !== false)) { const s = zsuCover(e.x, e.y) * 120 + dist(e.x, e.y, a.x, a.y); if (s < bs) { bs = s; best = e; } }
  return best;
}
function heliLookout(a, dt, call, col) {
  a.lkT = (a.lkT ?? 0) - dt; if (a.lkT > 0 || (a.moved || 0) >= 3) return;
  a.lkT = 2;
  if (safeHover(a, a.k !== 'apache' ? 300 : a.ah64 ? kiowaFor(a) ? KIOWA.reach - 60 : AH64.hfRange - 40 : COBRA.tow - 60)) {
    a.st = 'in';
    if (a.i === 0 || a.i === undefined) RADIO.say(call, pick(['Shilka covering that column, engaging from the treeline.', 'ZSU in the area, shifting our hover spot.', 'Triple-A over there. Moving to a better position.']), { col, key: 'heliShift', gap: 12, pri: 1 });
  }
}
// ---- the way round: any helicopter, either side (24 Dec) ----
// pixels flown under cover on a straight leg, weighted by how strong the cover is
function lineCover(x0, y0, x1, y1, cover = zsuCover) { let c = 0; for (let i = 1; i < 10; i++) c += cover(lerp(x0, x1, i / 10), lerp(y0, y1, i / 10), 45); return c * dist(x0, y0, x1, y1) / 9; }
// the same for a helicopter that still has to swing its nose round: the turn is flown too, in a wide arc for the fast NATO ones
function legCover(o, x, y, cover) {
  const R = cover === aaCover ? 50 : 130; let px = o.x, py = o.y, an = o.ang ?? Math.atan2(y - py, x - px), c = 0;
  for (let i = 0; i < 16 && dist(px, py, x, y) > 30; i++) { const w = Math.atan2(y - py, x - px); if (Math.abs(angDiff(an, w)) < .1) break; an = turnTo(an, w, 25 / R); px += Math.cos(an) * 25; py += Math.sin(an) * 25; c += cover(px, py, 20) * 25; }
  return c + lineCover(px, py, x, y, cover);
}
const DETOUR = .25;   // a pixel of extra flying costs a quarter of a pixel under fire
/* where to steer now to reach (tx, ty): a turning point beside the cover (o.via) while one is worth flying to, otherwise the goal itself.
   It looks again after every leg, so launchers that have moved are noticed. No more than five legs an errand and a time limit on each,
   so a helicopter always gets where it is going. */
function skirt(o, tx, ty, cover) {
  const G0 = o.viaTo; if (o.via === undefined || !G0 || dist(G0[0], G0[1], tx, ty) > 60) { o.via = null; o.viaTo = [tx, ty]; o.viaN = 0; o.viaT = 0; }
  if (o.via && (dist(o.x, o.y, o.via[0], o.via[1]) < 50 || G.t > o.viaEnd)) { o.via = null; o.viaT = 0; }
  if (!o.via && o.viaN < 5 && G.t >= o.viaT) {
    o.viaT = G.t + 1; const L = dist(o.x, o.y, tx, ty), direct = L > 80 ? legCover(o, tx, ty, cover) : 0;
    if (direct > 0) {
      const nx = -(ty - o.y) / L, ny = (tx - o.x) / L; let bs = direct - 25;
      for (const f of [.3, .5, .7]) for (const w of [-360, -260, -170, -90, 90, 170, 260, 360]) {
        const vx = clamp(lerp(o.x, tx, f) + nx * w, 30, WW - 30), vy = clamp(lerp(o.y, ty, f) + ny * w, 30, WH - 30), l1 = dist(o.x, o.y, vx, vy); if (l1 < 60) continue;
        const c = legCover(o, vx, vy, cover) + lineCover(vx, vy, tx, ty, cover) + (l1 + dist(vx, vy, tx, ty) - L) * DETOUR;
        if (c < bs) { bs = c; o.via = [vx, vy]; o.viaEnd = G.t + 3 + l1 / 40; }
      }
      if (o.via) o.viaN++;
    }
  }
  return o.via || [tx, ty];
}
// A helicopter that came in side-on could circle its landing spot for ever, 40 metres out, never turning tightly enough to reach it (found 29 Dec by a
// long unattended battle; the resupply Huey then blocked the next one). A normal approach covers the last 90 metres in under a second, so after five it is circling: turn it in.
function unCircle(a, tx, ty) {
  if (dist(a.x, a.y, tx, ty) > 90) { a.nearT = null; return; }
  if (a.nearT == null) a.nearT = G.t; else if (G.t - a.nearT > 5) a.ang = turnTo(a.ang, Math.atan2(ty - a.y, tx - a.x), .15);
}
const heliRoute = (a, tx, ty) => { unCircle(a, tx, ty); return skirt(a, tx, ty, zsuCover); }, hindRoute = (e, tx, ty) => heliAware(e) ? skirt(e, tx, ty, aaCover) : [tx, ty];
// going home: the heading for the map edge at x = ex, at the height with the least cover on the way
function awayAng(o, ex = -220, route = heliRoute, cover = zsuCover) {
  if (o.exY === undefined) { let bs = 1e9; for (const d of [0, -130, 130, -260, 260, -400, 400]) { const y = clamp(o.y + d, 40, WH - 40), c = lineCover(o.x, o.y, ex, y, cover) + Math.abs(d) * DETOUR; if (c < bs) { bs = c; o.exY = y; } } }
  const R = route(o, ex, o.exY); return Math.atan2(R[1] - o.y, R[0] - o.x);
}
// a Hind with a squad aboard sets down on a stretch of its road that no air defence covers, if there is one ahead
function safeDrop(e, dt) {
  const D = e.drop; if (!heliAware(e) || (D.lkT = (D.lkT ?? 0) - dt) > 0) return;
  D.lkT = 1; D.at0 ??= D.at; let bs = 1e9; const hi = e.P.len * .75;
  for (let s = Math.max(e.d + 10, e.P.len * .25); s < hi; s += 40) { const q = pathAt(e.P, s), c = aaCover(q.x + q.nx * e.lane, q.y + q.ny * e.lane) * 400 + Math.abs(s - D.at0); if (c < bs) { bs = c; D.at = s; } }
}
// a Hip's landing point beside a position: near, but outside air defence where possible
function hipSpot(e) {
  const T = G.towers.filter(t => !t.lifted && t.type !== 'aa').sort((a, b) => dist(a.x, a.y, e.x, e.y) - dist(b.x, b.y, e.x, e.y)).slice(0, heliAware(e) ? 5 : 1); let best = null, bs = 1e9;
  for (const t of T) for (const o of e.aaAware ? [0, -.6, .6, -1.3, 1.3, -2, 2, 3.1] : [0]) {
    const a = Math.atan2(e.y - t.y, e.x - t.x) + o, x = clamp(t.x + Math.cos(a) * 75, 30, WW - 30), y = clamp(t.y + Math.sin(a) * 60, 30, WH - 30);
    const c = dist(e.x, e.y, x, y) + Math.abs(o) * 10 + (e.aaAware ? aaCover(x, y) * 260 + lineCover(e.x, e.y, x, y, aaCover) * .5 : 0); if (c < bs) { bs = c; best = { t, x, y }; }
  }
  return best;
}
HINT_TXT.hindWarn = ['Hinds next wave', 'Several Hinds are coming. They steer round air defence where they can, but not over the last stretch before the exit: an AA position near the exit always gets its shot. Vulcans, Stingers and Gepards all help.'];
