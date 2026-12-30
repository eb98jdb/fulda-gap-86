/* Barrel tips (James, 20 Dec: tracers must leave the end of the barrel that fires them). Each gun's tip is measured
   once from its own turret or airframe art, so a tracer and its muzzle flash start where the gun is drawn, whatever
   its length, mount or altitude. Visual only: projectile launch points (muzzle() in 07_game.js) are unchanged.
   artTip(set): L = canvas pixels from the sprite's pivot to the tip along its facing; rows = the sideways offset of
   each barrel (two for the Gepard, more for the Shilka's cluster), nearest the centre line first. */
const TIPS = new Map();
function artTip(set) {
  if (!set || !(set.src || set.vox)) return null;
  let r = TIPS.get(set); if (r) return r; if (set.vox) { TIPS.set(set, r = blockTip(set)); return r; }
  const d = set.src[0], w = set.w, h = set.h, right = new Int16Array(h).fill(-1);
  for (let y = 0; y < h; y++) for (let x = w - 1; x >= 0; x--) if (cA(d[y * w + x]) > 8) { right[y] = x; break; }
  let best = -1; for (let y = 0; y < h; y++) best = Math.max(best, right[y]);
  /* barrels: runs of rows that reach to within 3 px of the furthest point (a barrel plus its outline) */
  const rows = []; let y0 = -1;
  for (let y = 0; y <= h; y++) { const on = y < h && right[y] >= best - 3; if (on && y0 < 0) y0 = y; if (!on && y0 >= 0) { rows.push((y0 + y) / 2 - h / 2); y0 = -1; } }
  rows.sort((a, b) => Math.abs(a) - Math.abs(b));
  r = { L: best + .5 - w / 2, rows: rows.length ? rows : [0] }; TIPS.set(set, r); return r;
}
/* the same from a block model: rows of blocks that reach to within half a metre of the furthest one */
function blockTip(set) {
  const B = vxBaked(set, 0), right = [], rows = []; for (let j = 0; j < B.ny; j++) { let i = B.nx - 1; while (i >= 0 && B.Hm[j * B.nx + i] < 0) i--; right.push(i); }
  const best = Math.max(...right); let j0 = -1; for (let j = 0; j <= B.ny; j++) { const on = j < B.ny && right[j] >= best - 5; if (on && j0 < 0) j0 = j; if (!on && j0 >= 0) { rows.push((B.y0 + (j0 + j) / 2 * VX_RES) * VX_PPM); j0 = -1; } }
  return { L: (B.x0 + (best + 1) * VX_RES) * VX_PPM, rows: rows.sort((a, b) => Math.abs(a) - Math.abs(b)) };
}
/* world point on a turret's gun: pivot (x, y), hull heading ha with the turret offset tox (canvas px), turret heading
   ta, barrel i (cycled), scaled by 2 from canvas to world */
function tipAt(set, x, y, ha, tox, ta, i = 0) {
  const T = artTip(set); if (!T) return [x, y];
  if (set.n) ta = rotIndex(set, ta) / set.n * TAU;   /* the sprite is drawn at the nearest of its headings: follow the drawn barrel, not the exact aim */
  const s = T.rows[((i % T.rows.length) + T.rows.length) % T.rows.length] * 2, bx = x + Math.cos(ha) * tox * 2, by = y + Math.sin(ha) * tox * 2;
  return [bx + Math.cos(ta) * T.L * 2 - Math.sin(ta) * s, by + Math.sin(ta) * T.L * 2 + Math.cos(ta) * s];
}
/* a Soviet ground unit's gun; riflemen and anything without a turret fire from where they stand */
const enemySet = e => e.empty && SPR[e.type + 'E'] || SPR[e.type];   // a launcher that has fired is drawn empty
function gunTip(e, i = 0) {
  const S = enemySet(e);
  if (!S || !S.tur || e.air) return [e.x, e.y];
  return tipAt(S.tur, e.x, e.y, e.ang, S.tox || 0, e.tang ?? e.ang, i);
}
/* a NATO position's gun, drawn as in drawTower: vehicles sit 4 px up, the trench M60 does not */
function gunMuzzle(t, i = 0) {
  const k = vehKey(t), v = SPR.veh[k]; if (!v || !v.tur) return [t.x, t.y];
  return tipAt(v.tur, t.x, t.type === 'trench' ? t.y : t.y - 4, t.hullAng || 0, v.tox || 0, t.ang, i);
}
/* aircraft: which sprite, and where it is drawn (helicopters and the Harrier lifted by a third of their height,
   fixed-wing at their map position; Soviet helicopters and the An-2 by their full height) */
const AIR_HELI = { huey: 1, apache: 1, chinook: 1, uh60: 1, mh6: 1, harrier: 1, ch53: 1, gazelle: 1 };
const AIR_PLANE = { su22: 1, a10: 1, c130: 1, an12: 1, b52: 1, f19: 1, f15: 1, su25: 1, mig23: 1, b1: 1, ac130: 1 };   /* as acS in renderWorld */
function airSet(a) {
  if (AIR_HELI[a.k]) return a.k === 'sh2' || a.k === 'kiowa' || a.k === 'gazelle' || a.k === 'lynx' || a.k === 'puma' ? SPR[a.k] : a.k === 'harrier' ? SPR.harrier : a.k === 'ch53' ? SPR[a.spr || 'ch53'] : a.k === 'mh6' ? (a.loaded ? SPR.mh6L : SPR.mh6) : a.k === 'uh60' ? SPR.uh60 : a.k === 'apache' ? (a.ah64 ? SPR.ah64 : SPR.apache) : a.k === 'chinook' ? SPR.chinook : a.med ? SPR.hueyMed : a.howLift ? SPR.hueyBare : SPR.huey;
  return a.spr ? SPR[a.spr] : AIR_PLANE[a.k] ? SPR[a.k] : SPR.f111;
}
function airDrawY(a) { return AIR_HELI[a.k] ? a.y - (a.z || 0) * .3 : a.y; }
/* the nose gun of a NATO or Soviet aircraft in G.air */
function airGun(a) { return tipAt(airSet(a), a.x, airDrawY(a), 0, 0, a.ang || 0, 0); }
/* the nose gun of a Soviet helicopter (an enemy, drawn at its full height) */
function heliGun(e) { const S = SPR[e.type]; return tipAt(S && S.hull, e.x, e.y - (e.z || 0), 0, 0, e.ang, 0); }
