// ============================================================================
// HUEY DOOR GUNNERS (James, 29 Dec 2026: "Yes, Huey's should use door gunners but dust off shouldn't"). An M60 in each door of every
// Huey that brings men, stores or engineers. Each covers its own side of the aircraft and fires in bursts at soldiers on the ground:
// a rifle-calibre gun is no use against anything with armour. Dustoff and the Hueys that fetch civilians are unarmed,
// and so is the one that tops up the howitzer, because it answers to Dustoff on the radio (plain, with no red cross: hueyBare).
// The gunners are drawn by airGunner (02z_air.js).
// ============================================================================
const DOORGUN = { range: 150, dmg: 8, gap: .11, burst: [5, 9], rest: [.5, .9], arc: 1, fwd: 15, out: 14.5 };   // arc: radians either side of straight out; fwd, out: where the muzzle is from the middle of the aircraft
Object.assign(STRIKE_N, { huey: 'Huey door gunners' });
const doorArmed = a => a.k === 'huey' && !a.med && !a.evac && !a.howLift;
function hueyGuns(a, dt) {
  if (!doorArmed(a) || a.down || a.st === 'away') return; const D = a.doors || (a.doors = [{ s: -1, cd: .4, n: 0 }, { s: 1, cd: .7, n: 0 }]); a.noBonus = true;
  for (const g of D) {
    if ((g.cd -= dt) > 0) continue;
    const side = a.ang + g.s * Math.PI / 2, can = e => e.alive && !outOfReach(e) && e.arm === 0 && e.vis !== false && dist(a.x, a.y, e.x, e.y) <= DOORGUN.range && Math.abs(angDiff(side, Math.atan2(e.y - a.y, e.x - a.x))) < DOORGUN.arc;
    if (!g.n || !g.e || !can(g.e)) { g.e = inRange(a.x, a.y, DOORGUN.range, can).reduce((b, e) => !b || dist(a.x, a.y, e.x, e.y) < dist(a.x, a.y, b.x, b.y) ? e : b, null); if (!g.e) { g.n = 0; g.cd = .2; continue; } if (!g.n) g.n = Math.round(rand(...DOORGUN.burst)); }
    const e = g.e, x = a.x + Math.cos(a.ang) * DOORGUN.fwd + Math.cos(side) * DOORGUN.out, y = airDrawY(a) + Math.sin(a.ang) * DOORGUN.fwd + Math.sin(side) * DOORGUN.out, ey = e.y - (e.air ? e.z || 0 : 0);
    const was = LASTBY; LASTBY = { strike: a }; hurt(e, DOORGUN.dmg, 'SA', 'gun'); LASTBY = was;
    if (--g.n % 2 === 0) FX.tracer(x, y, e.x + rand(-5, 5), ey + rand(-5, 5), trN()); FX.muzzle(x, y, Math.atan2(ey - y, e.x - x), .5, false); FX.casing(x, y, side); if (fxRand() < .4) FX.puffDust(e.x + rand(-8, 8), ey + rand(-8, 8), 1, .5); AU.mg(a.x);
    g.cd = g.n > 0 ? DOORGUN.gap + carry(g.cd, dt) : rand(...DOORGUN.rest);
  }
}
