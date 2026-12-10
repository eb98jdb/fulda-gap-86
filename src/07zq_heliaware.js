// ============================================================================
// HELICOPTERS THAT LOOK BEFORE THEY COMMIT (build 119, James 5-6 Dec)
// Soviet: Hind packs already weigh air-defence cover before picking a target (07zg_hindpack). Hinds and Hips that
// are not in a pack now do the same in flight: they shift sideways away from Vulcan, Stinger and Gepard cover
// on the stretch ahead. About one in four crews does not bother and blunders straight on.
// NATO: Cobras and Gazelles check for Shilkas and SA-8/SA-13 SAMs before they settle into a hover. They move the
// hover spot to the edge of the cover, pick armour outside it where they can, and say so on the radio.
// ============================================================================
const AIRAVOID = { hind: 1, hip: 1, mi26: 1 }, AIR_LANES = [-160, -110, -60, 0, 60, 110, 160];
// how much NATO air defence covers a point (the same weights the Hind packs use)
function aaCover(x, y) {
  let s = 0;
  for (const a of G.towers) { if (a.lifted || a.type !== 'aa') continue; if (dist(a.x, a.y, x, y) < towerRange('aa', a.level, a.branch)) s += a.branch === 'A' ? 2.2 : a.branch === 'B' ? 1.8 : 1; }
  return s;
}
function airAvoid(e, dt) {
  if (e.aaAware === undefined) e.aaAware = Math.random() < .75;   // some crews blunder in
  if (!e.aaAware) return;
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
function zsuCover(x, y) {
  let s = 0;
  for (const e of G.enemies) {
    if (!e.alive || e.vis === false) continue;
    const r = e.type === 'shilka' && !e.empty ? 215 : e.type === 'sa8' ? SAM_KINDS.sa8.r : e.type === 'sa13' ? SAM_KINDS.sa13.r : 0;
    if (r && dist(e.x, e.y, x, y) < r) s += e.type === 'shilka' ? 1 : 1.4;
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
  if (safeHover(a, 300)) {
    a.st = 'in';
    if (a.i === 0 || a.i === undefined) RADIO.say(call, pick(['Shilka covering that column, engaging from the treeline.', 'ZSU in the area, shifting our hover spot.', 'Triple-A over there. Moving to a better position.']), { col, key: 'heliShift', gap: 12, pri: 1 });
  }
}
// transports (Chinook, Huey) fly a dog-leg round Shilka and SAM cover on the way in when the straight line crosses it
function lineCover(x0, y0, x1, y1) { let c = 0; for (let i = 1; i < 10; i++) c += zsuCover(lerp(x0, x1, i / 10), lerp(y0, y1, i / 10)); return c; }
function heliRoute(a, tx, ty) {
  if (a.via === undefined) {
    a.via = null; const direct = lineCover(a.x, a.y, tx, ty);
    if (direct > 0) {
      const mx = (a.x + tx) / 2, my = (a.y + ty) / 2, L = Math.max(1, dist(a.x, a.y, tx, ty)), nx = -(ty - a.y) / L, ny = (tx - a.x) / L; let bs = direct;
      for (const o of [-260, -150, 150, 260]) { const vx = clamp(mx + nx * o, 30, WW - 30), vy = clamp(my + ny * o, 30, WH - 30), c = lineCover(a.x, a.y, vx, vy) + lineCover(vx, vy, tx, ty) + .5; if (c < bs) { bs = c; a.via = [vx, vy]; } }
    }
  }
  if (a.via && dist(a.x, a.y, a.via[0], a.via[1]) < 24) a.via = false;   // leg flown
  return a.via || [tx, ty];
}
HINT_TXT.hindWarn = ['Hinds next wave', 'Several Hinds are coming. They steer round air defence where they can, but not over the last stretch before the exit: an AA position near the exit always gets its shot. Vulcans, Stingers and Gepards all help.'];
