// ---------------------------------------------------------------------------
// AGM-65 MAVERICK (James, 20 Dec; first released with the public repository). At level 2 the A-10 pair splits the work: Hog One-One flies the gun run and
// Hog One-Two comes in behind it with Mavericks. Approaching the strafe line he locks the most dangerous armour
// near the run, Shilkas and the heaviest tanks first, and ripples his missiles off one by one ("Rifle!"). Each
// missile is a shaped charge that kills most tanks outright. With no armour near the line he keeps the Mavericks
// and strafes like his leader, so the pair is never worse than two gun runs.
// ---------------------------------------------------------------------------
const MAV = {
  n: 4,            // missiles on the rails
  dmg: 460,        // anti-tank damage each
  reach: 210,      // how far either side of the run line he looks for targets
  ahead: 160,      // and how far past the end of the strafe line
  from: -260,      // first launch this far before the start of the strafe line (stand-off)
  gap: .45,        // seconds between launches
  col: '#9ad0ff',
  say: {
    cast: ['Hogs in. One-One with the gun, One-Two with Mavericks.', 'Two Hogs rolling in. Guns first, then Mavericks on the armour.'],
    rifle: ['Hog One-Two, tally armour. Rifle, rifle.', 'One-Two has the tanks on the scope. Rifle!', 'Maverick away on the lead tank. Rifle!'],
    none: ['One-Two, no armour on the scope. Guns instead.'],
  },
};
// how much the Hogs want a vehicle dead: what shoots at them first, then the heaviest armour
const MAV_PRI = { boss: 9, shilka: 8, t80: 7, t64: 6, t72: 5, bmp: 3, sa9: 8, sa13: 8 };
function mavTargets(a, L, n, taken) {
  const nx = -a.uy, ny = a.ux, out = [];
  for (const e of G.enemies) {
    if (!e.alive || e.air || e.arm < 2 || taken.has(e)) continue;
    const dx = e.x - L.x0, dy = e.y - L.y0, along = dx * a.ux + dy * a.uy, perp = Math.abs(dx * nx + dy * ny);
    if (perp > MAV.reach || along < MAV.from || along > a.len + MAV.ahead) continue;
    out.push([((MAV_PRI[e.type] || 2) * 1000 + e.hp), e]);
  }
  return out.sort((p, q) => q[0] - p[0]).slice(0, n).map(p => p[1]);
}
// one step of Hog One-Two's Maverick run; returns false once he has given up the Mavericks for his gun
function mavStep(a, L, ip, dt) {
  if (ip < MAV.from || a.mavLeft === 0) return true;
  if (a.mavLeft === undefined) {
    if (!mavTargets(a, L, 1, new Set()).length) { a.mav = false; RADIO.say('HOG 1-2', pick(MAV.say.none), { col: MAV.col, key: 'mav_none', gap: 20 }); return false; }
    a.mavLeft = MAV.n; a.mavT = 0; a.mavTaken = new Set();
  }
  a.mavT -= dt; if (a.mavT > 0) return true;
  const [tg] = mavTargets(a, L, 1, a.mavTaken); if (!tg) { a.mavLeft = 0; return true; }
  a.mavTaken.add(tg); a.mavLeft--; a.mavT = MAV.gap;
  const side = a.mavLeft % 2 ? 1 : -1, x = a.x - a.uy * 9 * side, y = a.y + a.ux * 9 * side;
  G.proj.push({ k: 'missile', x, y, ox: x, oy: y, ang: a.ang + side * .15, spd: 200, acc: 700, max: 560, turn: 4.5, tg, dmg: MAV.dmg, type: 'AT', life: 4.5, owner: { strike: a }, mav: true });
  AU.missile(x, 'aam'); FX.muzzle(x, y, a.ang, 1);
  if (a.mavLeft === MAV.n - 1) RADIO.say('HOG 1-2', pick(MAV.say.rifle), { col: MAV.col, key: 'mav_rifle', gap: 10, pri: 1 });
  return true;
}
