// ---------------------------------------------------------------------------
// BLOCK MODEL OF THE OH-58D KIOWA (30 Dec 2026; rules in 07zzq_kiowa.js). Measured from the plan drawing James asked for first: the
// unarmed 1986 "Aeroscout", with no weapons on it. Metres from the middle of the picture, nose to the right; the mast is at KIO_M.
//   main rotor 10.67 m across, four blades; 12.47 m long with them turning; nose to tail cone 9.5 m; skids 1.96 m apart outside;
//   cabin 1.31 m wide; tailplane 2.22 m; tail rotor 1.65 m, on the left; the sight above the rotor is a ball .68 m across
// ---------------------------------------------------------------------------
const KIO_M = 2.4;
function airKiowa() {
  const A = tupSeams(metAir(11.4, 3.6, 5)), M = KIO_M, c = airGrey(rgba(80, 88, 60), 86, 1.1, .8), d = airGrey(rgba(66, 74, 51), 87, .9, .7), roof = rgba(76, 116, 98), skid = rgba(52, 58, 42), warm = rgba(50, 46, 38);
  /* skids: the tube, its turned-up front, and two bowed cross tubes */
  for (const s of [-1, 1]) { A.bar(M - 1, M + 1.18, s * .95 - .04, s * .95 + .04, 0, .1, skid).bar(M + 1.18, M + 1.34, s * .95 - .04, s * .95 + .04, .06, .18, skid); for (const x of [-.47, .73]) A.fill(M + x - .05, M + x + .05, Math.min(s * .4, s * .97), Math.max(s * .4, s * .97), .04, .5, (q, y, z) => Math.abs(z - (.44 - ((Math.abs(y) - .4) / .57) ** 2 * .38)) < .07, skid); }
  /* the egg-shaped cabin, narrowing behind the doors to the tail boom */
  A.body([[M - 7.01, .03, 1.98, 2.06], [M - 6.3, .1, 1.86, 2.12], [M - 4.6, .13, 1.62, 1.98], [M - 2.58, .18, 1.3, 1.82], [M - 2.26, .3, .9, 1.8], [M - 1.6, .45, .6, 1.76], [M - .6, .62, .4, 1.75], [M + .1, .66, .34, 1.75], [M + 1.05, .655, .32, 1.72], [M + 1.55, .6, .33, 1.4], [M + 2.03, .46, .38, .98], [M + 2.32, .28, .46, .82], [M + 2.5, .06, .56, .7]], c, 0, 2.8);
  /* the tall engine and gearbox housing: rounded in front, square-shouldered at the back where the exhaust opens upward */
  A.body([[M - 2.27, .3, 1.7, 2.36], [M - 2.1, .34, 1.7, 2.42], [M - 1.3, .36, 1.7, 2.43], [M - .5, .44, 1.7, 2.34], [M + .3, .4, 1.7, 2.2], [M + .75, .32, 1.7, 1.98], [M + .92, .1, 1.7, 1.8]], d, 0, 4);
  A.fill(M - 2.16, M - 1.32, -.23, .23, 2.2, 2.46, (x, y) => Math.abs(x - M + 1.74) ** 4 / .42 ** 4 + (Math.abs(y) / .22) ** 4 <= 1, (x, y) => Math.abs(x - M + 1.74) ** 4 / .34 ** 4 + (Math.abs(y) / .16) ** 4 <= 1 ? AIRC.black : AIRC.burn);
  for (const s of [-1, 1]) {
    A.paint(M - .5, M + .1, s * .4 - .1, s * .4 + .1, (x, y, k) => Math.floor((x + 9) * 9) & 1 ? cdark(k, .3) : 0);   // intake screens
    A.paint(M + .52, M + 1.06, s * .43 - .12, s * .43 + .12, () => roof);   // the green roof windows over the seats
    A.paint(M - .35, M + 1.05, s * .62 - .035, s * .62 + .035, x => Math.abs(x - M - .36) < .06 ? 0 : AIRC.glass);   // door windows, seen edge-on
  }
  /* windscreen: two bowed panes and a pillar, the nose panel ahead of it, the chin windows below */
  A.paint(M + 1.07, M + 2.05, -.62, .62, (x, y) => { const e = .6 - Math.max(0, x - M - 1.45) * .28, f = M + 2.05 - y * y * .5; return Math.abs(y) > e || x > f ? 0 : Math.abs(y) < .035 ? cdark(c(x, y), .15) : Math.abs(x - y * .5 - M - 1.62) < .07 && Math.abs(y) < .42 ? AIRC.glint : AIRC.glass; });
  A.paint(M + 2.05, M + 2.4, -.46, .46, (x, y) => Math.abs(y) > .2 && Math.abs(y) < .42 - (x - M - 2.05) * .5 ? AIRC.glass : 0);
  for (const s of [-1, 1]) A.paint(M + 2.18, M + 2.36, s * .22 - .08, s * .22 + .08, (x, y) => Math.hypot(x - M - 2.27, y - s * .22) < .08 ? AIRC.glint : 0);   // the two landing lamps behind the nose glass
  if (vxClose()) A.crew(M + 1.38, -.3, .12, rgba(98, 108, 76), 0).crew(M + 1.38, .3, .12, rgba(98, 108, 76), 0);
  /* wire cutter over the cabin, pitot tube, aerials */
  A.bar(M + .84, M + 1.16, -.025, .025, 1.7, 2, AIRC.dk); for (const s of [-1, 1]) A.bar(M + 1.02, M + 1.2, s * .15 - .02, s * .15 + .02, 1.72, 1.86, AIRC.dk);
  A.bar(M + 2.46, M + 2.64, -.02, .02, .6, .66, AIRC.steel).dome(M - 1.17, 0, .06, .06, 2.4, 2.56, AIRC.hub);
  /* tail: the drive shaft along the boom's spine, the flat tailplane, a swept fin above and below set a little nose-left, the rotor's gearbox */
  A.paint(M - 6.2, M - 2.6, -.05, .05, (x, y, k) => Math.abs((x + 9) % .55) < .06 ? cdark(k, .3) : clight(k, .08));
  A.wing([[M - 3.86, .1], [M - 3.86, 1.11], [M - 4.34, 1.11], [M - 4.34, .1]], 1.62, .14, c);
  for (const s of [-1, 1]) A.box(M - 4.36, M - 3.84, s * 1.06 - .05, s * 1.06 + .05, 1.58, 1.82, d);
  A.fin(M - 6.18, M - 6.62, M - 6.62, M - 6.98, .03, 2, 3.25, d, .02, .09).fin(M - 6.2, M - 6.6, M - 6.66, M - 6.94, .03, 1, 2, d, 0, .09).bar(M - 7.5, M - 6.8, .02, .07, .9, .97, AIRC.dk);
  A.box(M - 6.4, M - 6.2, -.34, .08, 1.95, 2.13, AIRC.hub);
  /* the housing's panels: engine doors each side, the gearbox cover, the filler cap; the rotor's swashplate at the mast */
  A.seam(M - 1.28, 0, M - 1.28, .36, .2, .18).seam(M - .52, 0, M - .52, .42, .22, .18).seam(M + .34, 0, M + .34, .38, .18, .16).seam(M - 1.25, .2, M + .3, .24, .14, .14).box(M - .16, M + .16, -.16, .16, 2.2, 2.44, AIRC.hub);
  A.soot(M - 2.2, M - 4, 0, .22, .4).door(M - .38, M + .32, .3, .6, .16).door(M + .34, M + 1.02, .3, .6, .16).door(M - 1.6, M - .9, .37, .5, .14).seam(M - 2.58, 0, M - 2.58, .18, .2).seam(M - 4.8, 0, M - 4.8, .13, .16);
  return A.still(M - 5.5, 0, () => A.paint(M - 5.62, M - 5.2, -.13, .13, (x, y, k) => cdark(k, .3))).V;   /* UNITED STATES ARMY, too small to read */
}
function kiowaInstall() { const K = KEPT.kiowa = KEPT.kiowa || bankSet(airKiowa, { shadowA: 80, soft: 3, ext: 5.98 }); SPR.kiowa = K; }
