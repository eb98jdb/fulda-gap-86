// ---------------------------------------------------------------------------
// THE UNIDENTIFIED SOVIET STEALTH FIGHTER (James, 23 Dec, from a picture he sent), block model. A long flat fuselage with a chisel
// nose, foreplanes just behind a sharp-edged canopy, a cranked delta set right at the back with an upright fin on each
// tip, two big intakes lying on top of the tail and two tall fins leaning out behind them. Art pixels, nose to the right.
// ---------------------------------------------------------------------------
function airRamX() {
  const A = new Air(66, 50, 15), c = airGrey(rgba(66, 72, 88), 71, 7, 5), d = rgba(48, 53, 66), e = rgba(98, 106, 124), s = rgba(84, 91, 108);
  /* the delta: swept inner edge, then a steeper crank out to the tip; a lighter strip along the front catches the sun */
  A.wing([[4, 3], [-7, 9], [-17.6, 22.6], [-24.6, 23.6], [-27, 9], [-27, 3]], 2.4, .9, c);
  A.paint(-19, 5, -24, 24, (x, y) => { const a = Math.abs(y), f = a < 9 ? lerp(4, -7, (a - 3) / 6) : lerp(-7, -17.6, (a - 9) / 13.6); return a > 3 && x > f - 1 ? e : 0; });
  /* flat-sided body: chisel nose, widest under the canopy, a waist, then spreading into the engine deck */
  A.body([[-27, 7.6, 1.6, 5.2], [-15, 7.4, 1, 6], [-6, 4.6, .9, 5.8], [4, 3.3, 1, 5.6], [13, 3.5, 1, 5.6], [21, 3.1, 1.2, 4.8], [28, 2.3, 1.6, 3.4], [31.4, 1.7, 2, 2.5]], c, 0, 4.2);
  /* foreplanes */
  A.wing([[13, 3], [9.6, 14.4], [6, 14.8], [6, 3]], 3, .8, c).paint(6, 14, -15, 15, (x, y) => { const a = Math.abs(y); return a > 3.4 && x > lerp(13, 9.6, (a - 3) / 11.4) - .9 ? e : 0; });
  /* the ribbed spine and the two engine humps, each with a dark mouth facing forward under a lip */
  A.body([[-25, 1.5, 5, 7.2], [-12, 1.7, 5, 7.6], [4, 1.3, 5, 6.8], [12, .7, 5, 6]], s, 0, 3).paint(-24, 11, -1.4, 1.4, (x, y) => ((x + 60) % 2.4) < .42 ? d : 0);
  A.pair(5, [[-28, 2, 4.4, 7.4], [-22, 2.7, 4, 9], [-13.6, 2.8, 4, 9]], airGrey(rgba(58, 63, 78), 72, 4, 3), 3.4);
  for (const q of [-1, 1]) A.box(-13.7, -11.6, q * 5 - 2.4, q * 5 + 2.4, 5, 6.4, AIRC.black).box(-14.4, -13.4, q * 5 - 2.8, q * 5 + 2.8, 8.6, 9.3, e);
  for (const q of [-1, 1]) A.paint(-22, -14.6, q * 5 - .24, q * 5 + .24, () => d);
  A.fins(-15.6, -28, -25.4, -31.6, 6.8, 7.4, 14.8, rgba(74, 81, 98), 3.4).fins(-16.6, -26, -21.6, -27, 23.2, 1.4, 6.6, d);
  airPipe(A, -27.4, 4.4, 4.4, 2, 2.6);
  /* a long, narrow, almost black canopy: a wedge in front, a frame down the middle */
  A.body([[13.4, .9, 5, 6.6], [16, 1.9, 4.6, 7.4], [20, 1.8, 4.2, 6.8], [25.4, .7, 3, 4.2]], rgba(30, 44, 58), 0, 2.4).paint(13, 25.6, -2, 2, (x, y) => Math.abs(y) < .28 || Math.abs(x - 16.4) < .3 ? d : y < -.7 && x > 17 && x < 22 ? AIRC.glint : 0);
  return A.seam(-6, 5, -26, 13).seam(-20, 11, -26.4, 11.6).seam(-24, 13, -23.4, 22, .24).seam(2, 0, 2, 3).seam(8, 3, 8, 14, .16).seam(24, 0, 24, 2.7).stars(-19, 16.6, 1.9, rgba(96, 20, 18)).V;
}
