// ---------------------------------------------------------------------------
// BLOCK MODEL OF THE HH-53C (30 Dec 2026), the rescue helicopter that fetches pilots (07zz_eject.js). It used to borrow the Marines'
// CH-53E, a later and larger machine. Measured from a plan of the CH-53D, which has the same airframe. Metres from the middle of the
// picture, nose to the right; the mast is at HH_M.
//   fuselage 20.5 m; six blades, 22 m across; tail rotor 4.88 m, four blades, on the left; one straight tailplane, on the right;
//   an upright fin (the E's leans over); two engines on the shoulders and no third behind the mast; two outboard tanks; refuelling probe on the right
// ---------------------------------------------------------------------------
const HH_M = 3.2;
function airHH53() {
  const A = tupSeams(metAir(24, 8.4, 6.6)), M = HH_M, c = airCamo([rgba(88, 104, 70), rgba(58, 76, 52), rgba(92, 98, 92)], [.44, .3, .26], .34, 91), d = (x, y) => cdark(c(x, y), .14), eng = airGrey(rgba(72, 80, 66), 92, .9, .7);
  /* the long cabin, its tail swept up from under the ramp, the slim pylon */
  A.body([[M - 13.7, .16, 2.9, 3.7], [M - 11.6, .27, 2.5, 3.7], [M - 10.1, .9, 1.9, 3.6], [M - 8.6, 1.3, 1.1, 3.4], [M - 7.4, 1.45, .7, 3.3], [M + 4.3, 1.45, .5, 3.2], [M + 5.4, 1.36, .5, 3.05], [M + 6.1, 1.14, .6, 2.6], [M + 6.55, .8, .75, 2.1], [M + 6.8, .34, 1, 1.7]], c, 0, 3);
  A.pair(1.95, [[M - 3.35, .4, .6, 1.3], [M - 2.7, .56, .5, 1.6], [M + 1.1, .56, .5, 1.6], [M + 1.7, .3, .7, 1.3]], d);   // sponsons: fuel and the main wheels
  for (const s of [-1, 1]) {
    A.box(M - .9, M + .7, Math.min(s * 2.3, s * 3), Math.max(s * 2.3, s * 3), 1.2, 1.36, d);   // the short pylon out to the tank
    A.body([[M - 3.5, .05, 1, 1.1], [M - 2.8, .24, .8, 1.3], [M - 1.9, .34, .7, 1.4], [M + 2, .34, .7, 1.4], [M + 2.9, .25, .8, 1.3], [M + 3.6, .06, 1, 1.1]], c, s * 3.06);
    A.seam(M - 1.8, s * 3.06, M - 1.8, s * 3.36, .3, .16, false).seam(M + 2, s * 3.06, M + 2, s * 3.36, .3, .16, false);
    A.body([[M - 1.8, .4, 2.7, 3.7], [M - 1.2, .48, 2.6, 3.8], [M + 2.4, .48, 2.6, 3.8], [M + 2.7, .42, 2.7, 3.7], [M + 4.1, .42, 2.7, 3.7]], eng, s * 1.9);   // engine on the shoulder
    A.box(M + 3, M + 3.7, s * 1.9 - .44, s * 1.9 + .44, 3.55, 3.78, AIRC.dk).box(M + 4.05, M + 4.2, s * 1.9 - .3, s * 1.9 + .3, 2.8, 3.6, AIRC.black);   // sand filter on the intake
    A.box(M - 1.95, M - 1.2, s * 2 - .3, s * 2 + .42, 3.1, 3.75, AIRC.burn).box(M - 1.8, M - 1.35, s * 2.05 - .16, s * 2.05 + .24, 3.6, 3.85, AIRC.black);   // exhaust, turned outward
    A.paint(M - 5.6, M - 2, s * 1.75 - .55, s * 1.75 + .55, (x, y, k) => cmix(k, rgba(44, 40, 34), clamp((x - M + 5.6) / 3.6, 0, .55)));   // its soot
  }
  /* gearbox housing and rotor head */
  A.body([[M - 2.5, .3, 3, 3.6], [M - 1.7, .62, 3, 4], [M + 1.5, .62, 3, 4], [M + 3.1, .3, 3, 3.5]], (x, y) => clight(eng(x, y), .1), 0, 3).box(M - .5, M + .5, -.5, .5, 4, 4.3, AIRC.hub).dome(M, 0, .42, .42, 4.2, 4.8, AIRC.hub);
  A.seam(M + 1.4, 0, M + 1.4, .6, .3, .14).seam(M - 1.5, 0, M - 1.5, .6, .3, .14).seam(M - 1.7, .62, M + 1.5, .62, .3, .14);   // its covers
  for (const x of [-.6, .6, 1.7]) A.seam(M + x, 1.5, M + x, 2.36, .26, .12); A.seam(M - 1.2, 1.9, M + 2.7, 1.9, .2, .1);   // engine doors
  A.seam(M + 3.7, .95, M + 4.95, .95, .24, .12).seam(M + 3.7, .95, M + 3.7, 1.42, .24, .12);   // crew door and window
  for (const x of [-2.9, -3.8, -4.7]) A.paint(M + x - .16, M + x + .16, -.17, .17, (X, y, k) => cdark(k, .26));   // hatches along the spine
  A.paint(M - 6.7, M - 4.5, -1, 1, (x, y, k) => Math.abs(Math.abs(y) - .92) < .09 || x < M - 6.55 || x > M - 4.65 ? cdark(k, .24) : 0);   // the big panel over the back of the cabin
  /* cockpit: two roof windows, the windscreen in three, side windows */
  A.paint(M + 5.05, M + 6.5, -1.3, 1.3, (x, y) => { const r = (x - M - 5.05) / 1.45, w = 1.24 - r * r * .5; if (Math.abs(y) > w) return 0; if (x < M + 5.45) return Math.abs(y) > .85 ? AIRC.glass : 0; return Math.abs(Math.abs(y) - .42) < .06 || x < M + 5.56 ? cdark(c(x, y), .25) : y < -.5 && y > -.72 ? AIRC.glint : AIRC.glass; });
  for (const s of [-1, 1]) A.paint(M + 4.5, M + 4.95, s * .62 - .24, s * .62 + .24, () => rgba(76, 112, 98)), A.paint(M - 6.4, M + 3.6, s * 1.36 - .07, s * 1.36 + .07, x => { const q = (x - M + 9) % 2; return q < .42 ? AIRC.glass : 0; });
  if (vxClose()) A.crew(M + 5.8, -.68, .13, KITC.canL, 0).crew(M + 5.8, .68, .13, KITC.canL, 0);
  /* on the right: the refuelling probe, drawn in, and the hoist over the door; miniguns in the front door and window */
  A.bar(M + 3.2, M + 7.7, 1.02, 1.16, .9, 1.06, AIRC.dk).box(M + 7.3, M + 7.7, .98, 1.2, .86, 1.1, AIRC.steel);
  A.box(M + 4.2, M + 4.55, 1.4, 1.95, 3, 3.2, AIRC.steel); A.bar(M + 4.5, M + 4.62, 1.45, 2.05, 1.5, 1.62, AIRC.black).bar(M + 4.5, M + 4.62, -2.05, -1.45, 1.5, 1.62, AIRC.black);
  /* tail: the upright fin, the tailplane braced on its right, the rotor's gearbox on its left */
  A.fin(M - 11.7, M - 13.3, M - 12.7, M - 13.7, 0, 3.4, 5.9, d, 0, .3).fill(M - 13.5, M - 12.2, .1, 2.95, 5, 5.2, (x, y) => x < M - 12.2 - (y - .1) * .17 && x > M - 13.5 + (y - .1) * .03, c);
  A.paint(M - 12.8, M - 12.7, .3, 2.9, (x, y, k) => cdark(k, .25)).box(M - 13.35, M - 12.85, -.98, .1, 5, 5.35, AIRC.hub);
  A.seam(M - 7.4, 0, M - 7.4, 1.4, .24, .16).seam(M - 8.6, 0, M - 8.6, 1.2, .24, .16).seam(M - 10.1, 0, M - 10.1, .84, .24, .16).seam(M + 3.4, .7, M + 3.4, 1.42, .2, .16).seam(M + 5, 0, M + 5, 1.4, .24, .16);
  for (const s of [-1, 1]) A.paint(M - .15, M + .1, s * 3.06 - .12, s * 3.06 + .12, () => s < 0 ? rgba(214, 62, 50) : rgba(66, 176, 110));
  return A.usaf(M - 8, 0, .34).V;
}
function hh53Install() { SPR.hh53 = KEPT.hh53 = KEPT.hh53 || bankSet(airHH53, { shadowA: 80, soft: 3 }); }
