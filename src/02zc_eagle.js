// ---------------------------------------------------------------------------
// THE ANTI-SATELLITE EAGLE CLOSE UP (23 Dec 2026, James asked for it). The zoom climb brings the F-15 right up to the camera, so
// it has a model of its own at twice the detail, with the ASM-135 under its belly, turned nose-up in earnest: each step
// of the climb is the same model seen from another angle, so the fins, canopy and missile come round as they should.
// ---------------------------------------------------------------------------
const EAGLE = { steps: 11, top: 1.5, S: 56, d: [3, 6], pix: new Map(), sur: null };   // steps of the climb, the steepest angle, frame (art pixels), pixels per art pixel far out and close up
function eagleModel(armed) {
  const A = new Air(44, 40, 14, 4.4, .78, 2).bend('f15'), c = airGrey(rgba(146, 156, 170), 21, 3.4, 2.6), d = airGrey(rgba(116, 126, 142), 22, 3, 2.4), dk = rgba(88, 96, 108), Z = 1.6;
  const B = L => L.map(([x, w, a, b]) => [x, w, a + Z, b + Z]);
  A.body(B([[-6, 1.5, 2.4, 4.8], [2, 1.9, 2, 5.5], [8, 1.75, 2, 5.7], [12, 1.4, 2, 5.2], [16.4, 1, 2.2, 4.4], [19.6, .55, 2.5, 3.7], [21.7, .1, 2.9, 3.15]]), c);
  A.pair(2.7, B([[-15.4, 1.5, 1.6, 4.5], [-10, 1.8, 1.3, 4.8], [-2, 1.9, 1.2, 4.9], [7.8, 1.6, 1.2, 4.9]]), c, 3.2).box(-14.4, 4, -1.6, 1.6, 2 + Z, 4.5 + Z, c);
  for (const s of [-1, 1]) {   // raked intakes: dark mouths under an upper lip, the splitter plate against the nose
    A.fill(6.4, 9.2, s * 2.8 - 1.45, s * 2.8 + 1.45, 1.3 + Z, 4.9 + Z, (x, y, z) => x < 9.1 - (4.9 + Z - z) * .55, (x, y, z) => z > 4.5 + Z ? d(x, y) : AIRC.black); A.box(6.6, 9, s * 1.35 - .12, s * 1.35 + .12, 1.6 + Z, 4.4 + Z, dk);
  }
  A.fill(-1.4, 6, 3.1, 4.7, 3 + Z, 5 + Z, (x, y, z) => ((x - 2.3) / 3.8) ** 2 + ((y - 3.6) / 1.1) ** 2 < 1, c).box(4.6, 6.4, 3.9, 4.2, 3.9 + Z, 4.5 + Z, AIRC.dk);   // the cannon's bulge in the right wing root
  A.wing([[5.8, 3.4], [4.6, 4.2], [-6, 17], [-8.2, 18.6], [-11.2, 18.6], [-11.7, 16.6], [-11.9, 3.4]], 3.1 + Z, .7, c).wing([[-13.4, 3.4], [-15.2, 6.6], [-14.7, 7], [-17.2, 10.7], [-20.9, 10.7], [-20.8, 7], [-20.2, 3.2]], 2.6 + Z, .55, d);
  A.fins(-9.2, -17.2, -16.2, -19.4, 4.4, 4.5 + Z, 11 + Z, d); for (const s of [-1, 1]) A.body([[-19.8, .2, 10.7 + Z, 11.1 + Z], [-18, .38, 10.5 + Z, 11.3 + Z], [-15.6, .15, 10.8 + Z, 11 + Z]], dk, s * 4.4);
  for (const s of [-1, 1]) A.fill(-18.4, -14.6, s * 2.5 - 1.6, s * 2.5 + 1.6, 1.4 + Z, 4.7 + Z, (x, y, z) => { const r = Math.hypot(y - s * 2.5, z - 3.05 - Z), R = 1.55 * (1 - (-14.6 - x) / 3.8 * .2); return r <= R && (x > -17.7 || r > R - .42); }, (x, y, z) => { const r = Math.hypot(y - s * 2.5, z - 3.05 - Z); return x < -17.4 && r < 1 ? AIRC.burnD : (Math.floor(Math.atan2(z - 3.05 - Z, y - s * 2.5) * 3.2 + 20) & 1) ? AIRC.burn : x < -16.6 ? rgba(66, 60, 56) : AIRC.steel; });   // bare nozzle petals
  /* the canopy: a bubble with one bow, the pilot's helmet and seat inside */
  A.dome(12, 0, 3.7, 1.2, 4 + Z, 7.2 + Z, (x, y, z) => Math.abs(x - 13.6) < .17 || Math.abs(x - 8.7) < .2 ? dk : Math.hypot(x - 11.3, y) < .52 ? rgba(206, 208, 200) : x < 10.6 && x > 9.6 && Math.abs(y) < .55 ? rgba(36, 38, 40) : y < -.3 && y > -.72 && x > 10 && x < 14.6 ? AIRC.glint : z > 6.7 + Z ? rgba(92, 132, 152) : AIRC.glass);
  A.paint(19.2, 22, -1, 1, () => rgba(78, 84, 94)).paint(16.3, 19.2, -1.2, 1.2, (x, y, c) => Math.abs(x - 16.6) < .15 ? cdark(c, .3) : clight(c, .04)).body([[21.6, .12, 2.9 + Z, 3.2 + Z], [23.2 - 1.3, .12, 2.9 + Z, 3.2 + Z]], AIRC.dk);
  A.paint(-3.4, 6.8, -.9, .9, (x, y, c) => Math.abs(Math.abs(y) - .85) < .12 || x < -3.2 || x > 6.6 ? cdark(c, .28) : 0);   // the big airbrake on the spine
  A.seam(-8.4, 4, -9.2, 11, .3, .2).seam(-9.2, 11, -9.4, 18.2, .3, .2).seam(-9.2, 11, -11.8, 11, .3, .2).seam(1.6, 4.6, -6.8, 15, .16, .2).seam(-1, 4, -4, 15.6, .12, .18).seam(-4, 0, -4, 4.4, .2, .18).seam(-8, 0, -8, 4.2, .2, .18).seam(-12, 0, -12, 4.2, .22, .18).seam(3.4, 1.4, 3.4, 4.4, .2, .18).seam(-17, 4, -18.4, 10.4, .16, .18).usaf(-4.9, 11.6, 1.25, rgba(82, 90, 104));
  A.paint(-14, -12.4, -4, 4, (x, y, c) => (Math.floor(y * 2.4) & 1) ? cdark(c, .12) : 0).paint(-14.9, -14.2, -4, 4, () => rgba(98, 92, 88));   // heat-stained panels ahead of the nozzles
  for (const s of [-1, 1]) A.stores(-3.6, 7.6, 7, .42, AIRC.miss, 1.4).box(-2, 2, s * A.Y(7.6) - .16, s * A.Y(7.6) + .16, 2, 3.4 + Z, dk);
  if (armed) eagleMissile(A, -8.4, 0, 1.45); return A.V;
}
/* the ASM-135: a white two-stage missile, 5.5 m, black bands, small fins, a rounded nose over the kill vehicle; x at the tail */
function eagleMissile(A, x, y, z) {
  const W = rgba(228, 228, 222), K = rgba(48, 50, 54), r = 1.05, L = 13.4;
  A.fill(x, x + L, y - r, y + r, z - r, z + r, (a, b, c) => { const u = a - x, R = u > L - 3 ? r * Math.sqrt(Math.max(0, 1 - ((u - L + 3) / 3) ** 2)) : u > 7.6 || u < 7 ? r : r * .92; return Math.hypot(b - y, c - z) <= R; }, a => { const u = a - x; return u < .5 || Math.abs(u - 7.3) < .3 || Math.abs(u - 10.2) < .16 ? K : u > L - .8 ? rgba(120, 124, 128) : W; });
  for (const s of [-1, 1]) A.fill(x, x + 2.2, y + (s < 0 ? -2.3 : 0), y + (s < 0 ? 0 : 2.3), z - .16, z + .16, (a, b) => Math.abs(b - y) < 2.2 - Math.max(0, a - x - 1) * 1.2, K); A.fill(x, x + 2.2, y - .16, y + .16, Math.max(0, z - 2.2), z + 1.4, null, K); return A;
}
/* the pictures are made while the jet is on its way in, so nothing stutters when it arrives (eagleWarm); one that is not ready is made on the spot */
function eaglePic(armed, st, q) {
  const key = (armed ? 100 : 0) + st * 2 + q; let P = EAGLE.pix.get(key); if (P) return P;
  const M = EAGLE.sur || (EAGLE.sur = [null, null]), a = armed ? 1 : 0, K = M[a] || (M[a] = vxSkin(eagleModel(armed))), T = K.tip && K.tip[0] === st ? K.tip[1] : (K.tip = [st, vxTip(K, st / (EAGLE.steps - 1) * EAGLE.top, .012)])[1], D = EAGLE.d[q];
  P = vxFrame(T, 0, EAGLE.S * D, VX_PPM / 2 * D, 0)[0].canvas(); EAGLE.pix.set(key, P); return P;
}
/* one step at a time: the model, its skin a layer at a time, then each picture in two halves, for up to 4 ms a frame. Making the whole
   skin in one go stopped the game for a quarter of a second, twice (iPad slowdowns, 28 Dec) */
function* eagleMaking(q) {
  const M = EAGLE.sur || (EAGLE.sur = [null, null]);
  for (const a of [1, 0]) for (let st = a ? 0 : 6; st < EAGLE.steps; st++) {
    if (EAGLE.pix.has(a * 100 + st * 2 + q)) continue;
    if (!M[a]) { const V = eagleModel(!!a); yield; const K = yield* vxSkinning(V); M[a] = M[a] || K; }
    if (!M[a].tip || M[a].tip[0] !== st) { M[a].tip = [st, vxTip(M[a], st / (EAGLE.steps - 1) * EAGLE.top, .012)]; yield; }
    eaglePic(!!a, st, q); yield;
  }
}
function eagleWarm(ms = 4) {
  const q = HD.c ? 1 : 0, end = performance.now() + ms; if (EAGLE.pix.size === 0 || EAGLE.for !== q) { if (!EAGLE.job || EAGLE.for !== q) EAGLE.job = eagleMaking(q); EAGLE.for = q; }
  while (EAGLE.job && performance.now() < end) if (EAGLE.job.next().done) EAGLE.job = null;
}
/* one afterburner: rows of pixels behind the nozzle, white at the root, with the shock diamonds a real plume shows; it shortens as it points away from us */
function eagleBurner(c, x, y, L, w, t, al, e) {
  const COL = ['#ffffff', '#fff6d0', '#ffe684', '#ffc850', '#ffa038', '#ff7a2c', '#e8562a', '#b83c2a'], n = Math.max(2, Math.round(L / e));
  for (let q = 0; q < n; q++) { const f = q / n, dia = Math.abs(Math.sin(f * 9 + t * 3)), W = Math.max(e, Math.round(w * (1 - f ** 1.6 * .8) * (.8 + .25 * dia) / e) * e); c.globalAlpha = al * (1 - f * .7); c.fillStyle = COL[Math.min(7, Math.floor(f * 8))]; c.fillRect(x - (q + 1) * e, y - W / 2, e, W); if (W > e * 3) { c.globalAlpha = al * (1 - f) * (.35 + .6 * dia); c.fillStyle = '#fffbe8'; c.fillRect(x - (q + 1) * e, y - W / 5, e, W * .4); } }
}
function drawEagle(c, J, px, py, head, s, k, al) {
  const hd = c === HD.c, q = hd ? 1 : 0, m = Math.min(1, k / .75), u = m ** 1.3, st = Math.round(u * (EAGLE.steps - 1)), p = st / (EAGLE.steps - 1) * EAGLE.top, cp = Math.cos(p), sp = Math.sin(p), e = hd ? .25 : .5, at = (x, z) => x * cp - (z - 9 * VX_RES * VX_PPM / 2) * sp;
  c.save(); c.globalAlpha = al; c.translate(hd ? hdSnap(px) : Math.round(px), hd ? hdSnap(py) : Math.round(py)); c.rotate(head); c.scale(s, s);
  const r1 = hash2(Math.floor(G.t * 60), 1, 7), burn = clamp((J.t - 1.3) * 3, 0, 1);
  if (burn > 0) {
    const x = at(-17.8, 4.6), L = (30 + Math.sin(G.t * 47) * 3 + r1 * 4) * Math.max(.16, cp) * burn; c.globalCompositeOperation = 'lighter';
    const gr = 15 + 9 * k, gl = c.createRadialGradient(x, 0, 0, x, 0, gr); gl.addColorStop(0, `rgba(255,200,110,${(.55 + .3 * k) * burn})`); gl.addColorStop(1, 'rgba(255,120,40,0)'); c.fillStyle = gl; c.fillRect(x - gr, -gr, gr * 2, gr * 2); c.globalCompositeOperation = 'source-over';
    for (const y of [-2.5, 2.5]) eagleBurner(c, x, y, L, 2.7, G.t * 9 + y, al, e);
  }
  if (k > .1 && burn > 0) for (const y of [-1, 1]) for (let i = 0; i < 9; i++) { const a = al * (.5 - i * .05) * clamp((k - .1) * 4, 0, 1) * (1 - k * .5), x = at(-10, 4.7) - i * 3.4 * Math.max(.3, cp), w = hash2(i, Math.floor(G.t * 20), 5); c.globalAlpha = Math.max(0, a); c.fillStyle = '#f4f6f8'; c.fillRect(Math.round((x - w * 2) / e) * e, Math.round((y * 15.4 + (hash2(i, 3, 8) - .5) * i * .16) / e) * e, 3.2, e * (i > 4 ? 2 : 1)); }   // vapour off the wingtips
  const P = eaglePic(!J.fired, st, q), W = EAGLE.S; c.globalAlpha = al; if (!hd && s < 1.5) c.imageSmoothingEnabled = true; c.drawImage(P, -W / 2, -W / 2, W, W); c.imageSmoothingEnabled = false;
  if (k > .3 && k < .78) { const v = Math.sin((k - .3) / .48 * Math.PI), h = Math.floor(G.t * 16); c.fillStyle = '#ffffff'; for (const y of [-1, 1]) for (let i = 0; i < 26; i++) { const a = hash2(i, h, 3), b = hash2(i, h, 4), x = at(2 - b * 11 - a * 6, 5.4); c.globalAlpha = al * .3 * v * (1 - a * .6); c.fillRect(Math.round(x / .5) * .5, Math.round(y * (4.6 + a * 10) / .5) * .5, 1.5, 1); } }   // a brief cloud over the wings at the height of the pull
  c.restore();
}
/* the ASM-135 as it drops clear and lights: white, black-banded, nose to the camera, then a flame; seen for its first second */
function eagleDrop(c, M) {
  const t = M.t, hd = c === HD.c, e = hd ? .25 : .5, s = 2.4 - t * 1.1; if (t > 1.1 || s <= 0) return false; const x = M.x / 2 + 4 + t * 5, y = (M.y - M.h) / 2, L = 4.4 * s, w = 1.1 * s, R = (a, b, W, H, col) => { c.fillStyle = col; c.fillRect(Math.round((x + a) / e) * e, Math.round((y + b) / e) * e, Math.max(e, Math.round(W / e) * e), Math.max(e, Math.round(H / e) * e)); };
  if (t > .3) eagleBurner(c, Math.round((x - L / 2) / e) * e, Math.round(y / e) * e, (5 + 9 * Math.min(1, (t - .3) * 3)) * (1 + .2 * Math.sin(G.t * 50)), w * 1.5, G.t * 9, 1, e); c.globalAlpha = 1;
  R(-L / 2 - e, -w / 2 - e, L + 2 * e, w + 2 * e, '#1c1e22'); R(-L / 2, -w * 1.1, L * .16, w * 2.2, '#2c2e32'); R(-L / 2, -w / 2, L, w, '#d8d8d0'); R(-L / 2, -w / 2, L, w * .35, '#f6f6f0'); R(-L / 2, w * .22, L, w * .3, '#a4a49c'); R(L * .06, -w / 2, L * .07, w, '#2c2e32'); R(L * .3, -w / 2, L * .05, w, '#2c2e32'); R(L / 2 - e, -w * .3, 2 * e, w * .6, '#8c9094'); return true;
}
