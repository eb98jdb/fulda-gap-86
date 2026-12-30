// ---------------------------------------------------------------------------
// EFFECTS, ANIMALS AND MARKERS, CLOSE UP (23 Dec 2026). The ordinary picture draws a shell, a bird or a spark as one or
// two whole pixels; these draw the same thing at the same place and size in fine pixels. fleck() is the everyday one: the
// ordinary rectangle when zoomed out, a small rounded one close up. Nothing here may call Math.random or fxRand.
// ---------------------------------------------------------------------------
function fleck(c, x, y, w, h) {
  if (c !== HD.c) { c.fillRect(Math.round(x), Math.round(y), w, h); return; } x = hdSnap(x); y = hdSnap(y); const e = 1 / HD.d;
  if (w < 2 * e || h < 2 * e) { c.fillRect(x, y, w, h); return; } if (HD.d < 4 && w * h < 2) { c.fillRect(x, y, w, h); return; }
  c.fillRect(x + e, y, w - 2 * e, h); c.fillRect(x, y + e, e, h - 2 * e); c.fillRect(x + w - e, y + e, e, h - 2 * e);
}
/* a round patch in rows of fine pixels */
function hdDisc(c, x, y, r) {
  if (hdOut(c, x, y, r + 1)) return; const D = HD.d, X = Math.round(x * D), Y = Math.round(y * D), R = r * D, n = Math.floor(R); if (R < 1) { c.fillRect(X / D, Y / D, 1 / D, 1 / D); return; }
  let p = -1, y0 = -n; for (let j = -n; j <= n + 1; j++) { const w = j > n ? -2 : Math.round(Math.sqrt(R * R - j * j)); if (w !== p) { if (p >= 0) c.fillRect((X - p) / D, (Y + y0) / D, (p * 2 + 1) / D, (j - y0) / D); p = w; y0 = j; } }
}
/* a straight rod of fine pixels, w thick, its middle at x, y */
function hdRod(c, x, y, a, len, w, col) {
  const e = 1 / HD.d, n = Math.max(1, Math.round(len * HD.d)), ca = Math.cos(a), sa = Math.sin(a), W = Math.max(e, Math.round(w * HD.d) * e); c.fillStyle = col; if (hdOut(c, x, y, len / 2 + W + 1)) return;
  for (let i = 0; i < n; i++) { const t = (i + .5) * e - len / 2; c.fillRect(hdSnap(x + ca * t - W / 2), hdSnap(y + sa * t - W / 2), W, W); }
}
// ------------------------------ what an explosion throws ------------------------------
/* a many-sided bit of something: n corners round x, y, each at its own distance from the middle, turned by a, s across; long: stretched along a */
function hdChip(c, x, y, s, a, n, sd, col, long = 1) {
  const ca = Math.cos(a), sa = Math.sin(a); c.fillStyle = col; c.beginPath();
  for (let i = 0; i < n; i++) { const t = i / n * TAU, r = s * (.34 + hash2(i, sd, 421) * .26), u = Math.cos(t) * r * long, v = Math.sin(t) * r; c.lineTo(x + ca * u - sa * v, y + sa * u + ca * v); } c.fill();
}
/* a clod or a stone, tumbling, its upper left side in the light */
function hdClod(c, p, x, y, s, col) {
  if (hdOut(c, x, y, s + 2 + p.z * .5)) return; const sd = Math.floor(p.life * 997) & 255, a = p.t * (4 + (sd & 7)) * (sd & 8 ? 1 : -1);
  if (p.z > 1) hdChip(c, p.x / 2, p.y / 2, s, a, 5, sd, 'rgba(0,0,0,.3)'); hdChip(c, x, y, s * 1.15, a, 6, sd, shadeOf(col, -.25)); hdChip(c, x - s * .07, y - s * .08, s * .86, a, 6, sd, col); hdChip(c, x - s * .16, y - s * .18, s * .42, a, 5, sd + 1, shadeOf(col, .25));
}
/* torn plate, a length of track guard or a road wheel flung end over end: it narrows as it turns edge on, and glows while it is hot */
function hdScrap(c, p, x, y) {
  if (hdOut(c, x, y, p.len + 3 + p.z * .5)) return; const sd = Math.round(p.spin * 9) & 255, flat = p.z > .5 ? .35 + .65 * Math.abs(Math.cos(p.t * 7 + sd)) : 1;
  if (p.wheel) {
    if (p.z > 1) { c.fillStyle = 'rgba(0,0,0,.3)'; hdDisc(c, p.x / 2, p.y / 2, 1); } c.save(); c.translate(x, y); c.rotate(p.rot); c.scale(1, flat); for (const [r, k] of [[1.15, '#14130f'], [1, p.col], [.66, p.col2], [.24, '#1c1a16']]) { c.fillStyle = k; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); } c.fillStyle = '#1c1a16'; for (let i = 0; i < 6; i++) c.fillRect(Math.cos(i / 6 * TAU) * .5 - .07, Math.sin(i / 6 * TAU) * .5 - .07, .14, .14); c.restore(); return;
  }
  const w = p.big ? 1.9 : 1.15, L = Math.max(1, p.len / w / .9), hot = (p.burn > 0 && p.t < p.burn && hash2(Math.floor(p.t * 30), sd, 88) < .4) || p.t < p.hot * .5, col = hot ? (p.t < p.hot * .25 ? '#ffe080' : '#ff9030') : p.col;
  if (p.z > 1) hdChip(c, p.x / 2, p.y / 2, w * flat, p.rot, 7, sd, 'rgba(0,0,0,.3)', L / flat);
  hdChip(c, x + .12, y + .14, w * 1.12 * flat, p.rot, 7, sd, '#15130f', L / flat); hdChip(c, x, y, w * flat, p.rot, 7, sd, col, L / flat); hdChip(c, x - .1, y - .12, w * .5 * flat, p.rot, 6, sd + 3, hot ? '#fff0b0' : p.col2, L * 1.2 / flat);
}
/* a spark: a bright head and a tail drawn out behind it */
function hdSpark(c, x, y, vx, vy, col, k) {
  const X = x - vx * .024, Y = y - vy * .024; if (hdOut(c, (x + X) / 2, (y + Y) / 2, Math.hypot(x - X, y - Y) + 1)) return; const l = Math.hypot(vx, vy) || 1, w = .28 + k * .2, nx = -vy / l * w, ny = vx / l * w;
  c.fillStyle = col; c.beginPath(); c.moveTo(x + nx, y + ny); c.lineTo(X, Y); c.lineTo(x - nx, y - ny); c.fill(); hdDisc(c, x, y, w); c.fillStyle = '#fffbe0'; hdDisc(c, x, y, w * .5);
}
/* the A-10's gun: no tracer in the belt, so what shows is the flame at the nose and the rounds flashing white as they strike, a carpet of
   them running along the road. Worked out from the clock, so nothing in the battle depends on it */
function drawGau(c) {
  for (const a of G.air) {
    if (a.k !== 'a10' || !a.fired || a.mav) continue; const L = a10Line(a), ip = a.p + 130, fine = c === HD.c, k = Math.floor(G.t * 30); if (ip < 0 || ip > a.len + 50) continue;
    for (let i = 0; i < 34; i++) {
      const q = Math.floor((k + i * 7) / 6), age = ((k + i * 7) % 6) / 6, s = ip - hash2(q, i, 451) * 70 - age * 12, o = (hash2(q, i, 452) - .5) * 44; if (s < 0 || s > a.len) continue;
      const x = (L.x0 + a.ux * s - a.uy * o) / 2, y = (L.y0 + a.uy * s + a.ux * o) / 2, r = (.7 + hash2(q, i, 453) * 1.5) * (1 - age * .8), hot = hash2(q, i, 454) > .6;
      if (!fine) { c.fillStyle = age < .4 ? '#fffbe0' : hot ? '#ffb040' : '#e8dcb0'; c.fillRect(Math.round(x), Math.round(y), r > 1.3 ? 2 : 1, r > 1.3 ? 2 : 1); continue; }
      if (hdOut(c, x, y, 7)) continue; glowPoint(c, x, y, r * 1.5, .9 - age * .8, hot ? '255,170,70' : '255,240,190'); c.fillStyle = age < .5 ? '#fffbe0' : '#ffc860'; for (let n = 0; n < 5; n++) { const t = hash2(n + q, i, 455) * TAU, d = r * (.8 + age * 3); hdDisc(c, x + Math.cos(t) * d, y + Math.sin(t) * d * .8 - age * 1.5, .16); }
    }
  }
}
function gauFlame(c, a) {   // seven barrels turning: the flame flickers rather than winks
  const ip = a.p + 130; if (a.mav || !a.fired || ip < 0 || ip > a.len) return; const k = Math.floor(G.t * 30), f = .8 + hash2(k, 3, 456) * .5, x = a.x / 2 + a.ux * 21 * AIR_UP.a10, y = a.y / 2 + a.uy * 21 * AIR_UP.a10;
  if (c === HD.c) gunFlashFine(c, x, y, Math.atan2(a.uy, a.ux), 2.1 * f, .95); else { c.fillStyle = '#ffb040'; c.fillRect(Math.round(x + a.ux * 2) - 1, Math.round(y + a.uy * 2) - 1, 3, 3); c.fillStyle = '#fffbe0'; c.fillRect(Math.round(x), Math.round(y), 2, 2); }
}
// ------------------------------ shells, rockets and missiles ------------------------------
/* the way a lobbed round points on the screen: along the ground, less its climb */
function shotAngle(p) { const f = clamp(p.t / (p.T || 1), 0, 1), dz = p.H ? p.H * 4 * (1 - 2 * f) : -(p.z0 || 0) * (.5 + f); return Math.atan2((p.y1 - p.y0) - dz, p.x1 - p.x0); }
const SHOTC = { shell: ['#4c4e3a', '#83866a', '#c8a850'], bomb: ['#4a5036', '#7c845c', '#d8b840'], rocket: ['#d8d2ba', '#fffbe8', '#8a8a74'], missile: ['#dcd8c8', '#ffffff', '#6a6c62'], sov: ['#8c9478', '#c0c8a4', '#4a4e3c'] };
/* a round body with its lit side, a nose of another colour and four fins seen as two */
function shotFine(c, x, y, a, len, w, K, fins) {
  const ca = Math.cos(a), sa = Math.sin(a); if (fins) hdRod(c, x - ca * len * .42, y - sa * len * .42, a + Math.PI / 2, fins, .5, K[2]);
  hdRod(c, x, y, a, len, w + .5, 'rgba(20,18,14,.8)'); hdRod(c, x, y, a, len - .5, w, K[0]); hdRod(c, x - .25, y - .25, a, len - 1, .25, K[1]); hdRod(c, x + ca * (len / 2 - .35), y + sa * (len / 2 - .35), a, .5, w, K === SHOTC.shell || K === SHOTC.bomb ? K[2] : shadeOf(K[0], -.25));
}
/* a motor burning: a yellow heart, an orange plume behind it that flickers, both seen against a soft glow */
function motorFine(c, x, y, a, s, hot) {
  const ca = Math.cos(a), sa = Math.sin(a), f = Math.sin(G.t * 71 + x) * .25 + .85; c.fillStyle = 'rgba(255,150,50,.22)'; hdDisc(c, x - ca * s, y - sa * s, s * 1.3);
  hdRod(c, x - ca * s * 1.1, y - sa * s * 1.1, a, s * 2.2 * f, .5, '#ff8a28'); hdRod(c, x - ca * s * .6, y - sa * s * .6, a, s * 1.2 * f, .75, hot ? '#fff6c0' : '#ffc850');
}
function drawShotFine(c, p) {
  const sx = p.x / 2, sy = (p.y - p.z) / 2, a = shotAngle(p); c.fillStyle = 'rgba(0,0,0,.3)'; hdRod(c, sx + .5, p.y / 2 + .5, Math.atan2(p.y1 - p.y0, p.x1 - p.x0), 2, .75, 'rgba(0,0,0,.3)');
  if (p.k === 'rocket' || p.k === 'hrocket' || p.k === 'hydra' || p.k === 'grad') { motorFine(c, sx - Math.cos(a) * 1.2, sy - Math.sin(a) * 1.2, a, .9, true); shotFine(c, sx + .5, sy + .5, a, p.k === 'rocket' ? 3.4 : 2.6, .5, p.k === 'grad' || p.k === 'hrocket' ? SHOTC.sov : SHOTC.rocket, 1.25); }
  else if (p.k === 'bomb') shotFine(c, sx + .5, sy + .5, a, p.dmg > 90 ? 3 : 2, p.dmg > 90 ? 1 : .75, SHOTC.bomb, p.dmg > 90 ? 1.75 : 1.25); else shotFine(c, sx + .5, sy + .5, a, p.navy === 'bb' ? 3.4 : 2.4, p.navy === 'bb' ? 1.25 : .75, SHOTC.shell);
}
function drawMissileFine(c, p, hot) {
  const x = p.x / 2, y = p.y / 2, ca = Math.cos(p.ang), sa = Math.sin(p.ang), sov = p.k !== 'missile', L = p.mav ? 3.6 : p.k === 'sam' ? 3.6 : 2.8; motorFine(c, x - ca * L * .55, y - sa * L * .55, p.ang, p.k === 'sam' ? 1.4 : 1, hot); shotFine(c, x, y, p.ang, L, p.mav ? .75 : .5, sov ? SHOTC.sov : SHOTC.missile, p.mav ? 2 : 1.75);
}
/* a puff left behind by a missile high up: lit on one side */
function trailPuff(c, x, y, r, a, rgb = '236,232,224') { if (a < .02) return; c.fillStyle = `rgba(${rgb},${a.toFixed(3)})`; hdDisc(c, x, y, r); c.fillStyle = `rgba(255,255,255,${(a * .5).toFixed(3)})`; hdDisc(c, x - r * .3, y - r * .3, r * .55); }
function glowPoint(c, x, y, r, a, rgb = '255,214,120') { c.fillStyle = `rgba(${rgb},${(a * .22).toFixed(3)})`; hdDisc(c, x, y, r); c.fillStyle = `rgba(${rgb},${(a * .45).toFixed(3)})`; hdDisc(c, x, y, r * .62); c.fillStyle = `rgba(255,252,236,${Math.min(1, a).toFixed(3)})`; hdDisc(c, x, y, r * .32); }
/* bombs that hang under parachutes: the nuclear shell and the Bear's */
function chuteBombFine(c, x, y, big) {
  const w = big ? 9.5 : 3, h = big ? 8 : 3, sw = Math.sin(G.t * 1.6) * (big ? 1.2 : .3), top = y - (big ? 14 : 6);
  for (let i = 0; i <= 8; i++) hdLineThin(c, x + sw + (i / 4 - 1) * w, top + 1, x, y - 1, 'rgba(50,46,40,.7)');
  for (let j = 0; j < h * 4; j++) { const v = 1 - j / (h * 4), W = Math.sqrt(1 - v * v) * w; for (let i = -Math.round(W * 4); i < Math.round(W * 4); i++) { const g = Math.floor((i / 4 / w * 1.02 + 1) / 2 * (big ? 7 : 5)), l = -i / 4 / w * .24 + v * .14; c.fillStyle = shadeOf(g % 2 ? '#e8e2d2' : big ? '#d0602a' : '#c8281e', l); c.fillRect(hdSnap(x + sw) + i / 4, hdSnap(top - h + 1 + j / 4), .25, .25); } }
  shotFine(c, x, y + (big ? 1.5 : .8), Math.PI / 2, big ? 8 : 3, big ? 4 : 1, ['#4a4a44', '#7c7c72', '#2a2a26'], big ? 6 : 1.75);
}
const shadeM = new Map(), shadeOf = (h, l) => { const q = Math.round(l * 12), k = h + q; let v = shadeM.get(k); if (!v) { const o = hexc(h), n = q > 0 ? clight(o, q / 12) : cdark(o, -q / 12); shadeM.set(k, v = `rgb(${cR(n)},${cG(n)},${cB(n)})`); } return v; };
/* a line one or two fine pixels wide: wires, cords, aerials */
function hdLineThin(c, x0, y0, x1, y1, col, w = 1) { const D = HD.d, n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * D)); c.fillStyle = col; if (hdOut(c, (x0 + x1) / 2, (y0 + y1) / 2, n / D / 2 + w + 1)) return; for (let i = 0; i <= n; i++) c.fillRect(Math.round((x0 + (x1 - x0) * i / n) * D) / D, Math.round((y0 + (y1 - y0) * i / n) * D) / D, w / D, w / D); }
/* a cord or a thin rope: fine pixels close to, an ordinary line otherwise */
function cord(c, x0, y0, x1, y1, col) { if (c === HD.c && HD.d > 4) hdLineThin(c, x0, y0, x1, y1, col, 2); else pline(c, x0, y0, x1, y1, col); }
/* the jeep's machine gun on its post, close to: cradle, receiver, ammunition box and belt, barrel with its jacket and flash hider */
function jeepGun(c, j) {
  const x = j.x / 2, y = j.y / 2 - 1, a = j.gun, ca = Math.cos(a), sa = Math.sin(a), at = (f, r) => [x + ca * f - sa * r, y + sa * f + ca * r]; c.fillStyle = '#23241c'; hdDisc(c, x, y + .4, .5);
  hdRod(c, ...at(1.1, .1), a, 5, .62, 'rgba(12,12,8,.85)'); hdRod(c, ...at(2.6, 0), a, 2.4, .25, '#34352e'); hdRod(c, ...at(3.7, 0), a, .5, .4, '#1e1e1a'); hdRod(c, ...at(1.5, 0), a, 1.2, .5, '#2a2b25'); hdRod(c, ...at(.1, 0), a, 1.7, .6, '#33342c'); hdRod(c, ...at(.1, -.18), a, 1.5, .13, '#6a6c60'); hdRod(c, ...at(-1.1, 0), a, .8, .4, '#1c1c18');
  hdRod(c, ...at(.2, -.95), a, .95, .8, '#3c4426'); hdRod(c, ...at(.2, -1.2), a, .9, .13, '#6a7444'); hdRod(c, ...at(.25, -.45), a + 1.57, .4, .3, '#b48a3a');
}
/* the windmill's sails close to: a tapered stock, a lattice of laths, canvas reefed part of the way and the iron cross at the hub */
function millSails(c, x, y, L, a0) {
  if (hdOut(c, x, y, L + 6)) return; const near = HD.d > 4;
  for (let i = 0; i < 4; i++) {
    const a = a0 + i * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), P = (u, v) => [x + ca * u - sa * v, y + (sa * u + ca * v) * .8], q = (u0, v0, u1, v1, col, w) => hdLineThin(c, ...P(u0, v0), ...P(u1, v1), col, w);
    c.fillStyle = 'rgba(232,224,204,.78)'; c.beginPath(); for (const [u, v] of [[6, .6], [L * .72, .6], [L * .72, 3.1], [6, 3.7]]) c.lineTo(...P(u, v)); c.fill();   // canvas
    q(0, 0, L, 0, '#4a3724', near ? 5 : 3); q(0, -.12, L, -.12, '#7a6040', 1);
    for (const v of [1.3, 2.4, 3.5]) q(6, v, L, v * .9, v > 3 ? '#8a7250' : '#b8a684', 1); for (let u = 6; u <= L + .1; u += near ? 1.6 : 2.7) q(u, -.5, u, 3.5 - (u / L) * .35, '#8a7250', 1);
    if (near) for (let u = 7; u < L * .7; u += 3.2) q(u, .9, u + 1.6, 3, 'rgba(120,104,78,.35)', 1);   // folds
  }
  c.fillStyle = '#2a2622'; hdDisc(c, x, y, 1.1); c.fillStyle = '#6a665e'; hdDisc(c, x - .2, y - .2, .5);
}
// ------------------------------ markers ------------------------------
function hpBarFine(c, x, y, w, f) {
  x = hdSnap(x - w / 2); y = hdSnap(y); const e = 1 / HD.d, W = Math.max(e, hdSnap(w * f)), col = f > .6 ? ['#7ad04a', '#b0f07c', '#4c9430'] : f > .3 ? ['#e8c040', '#ffe48a', '#a88020'] : ['#e8402a', '#ff8a70', '#9c2416'];
  c.fillStyle = '#14130e'; c.fillRect(x - .5, y - .75 + e, w + 1, 3.5 - 2 * e); c.fillRect(x - .5 + e, y - .75, w + 1 - 2 * e, 3.5);
  c.fillStyle = '#3a1610'; c.fillRect(x, y, w, 2); c.fillStyle = col[0]; c.fillRect(x, y, W, 2); c.fillStyle = col[1]; c.fillRect(x, y, W, .5); c.fillStyle = col[2]; c.fillRect(x, y + 1.5, W, .5);
  c.fillStyle = 'rgba(16,14,10,.55)'; for (let q = 1; q < 4; q++) c.fillRect(hdSnap(x + w * q / 4), y, e, 2);
}
/* level chevrons and stars: the same badge with straight edges, a lit top and a dark rim */
function badgeFine(w, h, inside) {
  const S = REL_K, p = new PM(w * S, h * S), k = hexc('#14130e'), y0 = hexc('#f0c850'), d = hexc('#a87a24'), on = (x, y) => inside((x + .5) / S, (y + .5) / S);
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (on(x, y)) p.set(x, y, !on(x, y + 1) || !on(x + 1, y + 1) ? d : !on(x, y - 1) ? clight(y0, .4) : y0); p.outline(k); for (let i = 1; i < S / 2; i++) p.outline(k); return p;
}
const chevIn = (w, h) => (x, y) => { const t = Math.abs(x - w / 2), low = h - 1 - t * 1.02; return t < w / 2 - .8 && y < low && y > Math.max(.8, low - 2.1); };
const starIn = (cx, cy, r) => (x, y) => { const a = Math.atan2(x - cx, cy - y), q = Math.abs(((a / TAU * 5 % 1) + 1.5) % 1 - .5) * 2, d = Math.hypot(x - cx, y - cy); return d < r * (.98 / (1 + q * 1.35)); };
function drawRankFine(c, x, y, r) {   // gold or silver bars beside the position
  for (let i = 0; i < r; i++) { const Y = y - i * 3; c.fillStyle = '#14130e'; c.fillRect(x - .5, Y - .5, 5, 2); c.fillRect(x - .75, Y - .25, 5.5, 1.5); c.fillStyle = r === 3 ? '#ffd84a' : '#e8e0c8'; c.fillRect(x, Y, 4, 1); c.fillStyle = r === 3 ? '#fff2b0' : '#ffffff'; c.fillRect(x, Y, 4, .25); c.fillStyle = r === 3 ? '#a87a24' : '#98907c'; c.fillRect(x, Y + .75, 4, .25); }
}
/* the exclamation mark over a position that is pinned down */
function alarmFine(c, x, y) { c.fillStyle = '#2a0a06'; hdDisc(c, x + .1, y - 3.6, 1.5); c.fillRect(hdSnap(x - 1.25), hdSnap(y - 7.75), 2.75, 4); hdDisc(c, x + .1, y + 1, 1.4); c.fillStyle = '#ff3a2a'; for (let j = 0; j < 20; j++) { const w = 1.75 - j * .045; c.fillRect(hdSnap(x - w / 2) + .125, hdSnap(y - 7.25 + j * .25), hdSnap(w), .25); } hdDisc(c, x + .1, y + 1, .8); c.fillStyle = '#ffb0a0'; c.fillRect(hdSnap(x - .6), hdSnap(y - 7), .25, 3); }
// ------------------------------ animals and birds ------------------------------
/* body length, half width, neck, head, leg length, colours: tuned to the size of the ordinary picture */
const BEAST = { cow: [4.6, 1.15, .9, .62, .5, '#ece6d8'], sheep: [3, 1.05, .35, .5, .35, '#e8e2d2'], horse: [4.6, .95, 1.5, .55, .7, '#6a4228'], pig: [3.2, .95, .25, .6, .3, '#e0a8a0'], chicken: [1.3, .55, .3, .3, .2, '#f0ece0'], goose: [1.9, .6, .9, .3, .2, '#f2f0ea'], deer: [3.4, .65, 1, .42, .6, '#8a5a32'], boar: [3.2, .95, .3, .65, .3, '#3a3028'] };
/* ph: 0 to 3 a stride, 4 grazing with the head down, 5 looking up, 6 dead on its side */
function paintBeast(R, a, kind, v, a0, ph, body) {
  const [L, w, nk, hd, lg] = BEAST[kind], c = R.w / 2, ca = Math.cos(a0), sa = Math.sin(a0), P = (u, s) => [c + ca * u - sa * s, c + sa * u + ca * s], b = hx(body), dk = hx('#2a2420'), H = L / 2, small = kind === 'chicken' || kind === 'goose', dead = ph === 6;
  if (dead) { for (const u of [-.32, -.2, .22, .34]) { const [x0, y0] = P(u * L, 0), [x1, y1] = P(u * L + .2, w + lg * 2.2); R.bar(x0, y0, x1, y1, .22, .2, cdark(b, .25)); } }
  else if (!small) for (const [i, u, s] of [[0, .34, 1], [1, .34, -1], [2, -.34, 1], [3, -.34, -1]]) { const st = ph < 4 ? Math.sin((ph / 4 + (i === 0 || i === 3 ? 0 : .5)) * TAU) * lg * 1.5 : 0, [x0, y0] = P(u * L, s * w * .62), [x1, y1] = P(u * L + st, s * (w * .8 + .1)); R.bar(x0, y0, x1, y1, .26, .3, cdark(b, .3)); }
  else for (const s of [-1, 1]) { const st = ph < 4 ? Math.sin(ph / 4 * TAU) * s * .5 : 0, [x1, y1] = P(st, s * .3); R.ell(x1, y1, .3, .25, .2, hx('#e8a030')); }
  const coat = (X, Y, x, y) => { const u = (x - c) * ca + (y - c) * sa, s = (y - c) * ca - (x - c) * sa; if (kind === 'sheep') return hash2(X >> 1, Y >> 1, 41) > .6 ? cdark(b, .1) : b;
    if (kind === 'cow' && v < .65) return vnoise(u * .9 + v * 60, s * .9 + 9, 42) > .56 ? dk : b; if (kind === 'deer') return u < -H * .7 ? hx('#f0e8d8') : hash2(X, Y, 43) > .93 ? clight(b, .3) : b; if (kind === 'boar') return Math.abs(s) < .25 ? cdark(b, .3) : b; if (kind === 'horse') return u < -H * .8 ? cdark(b, .4) : b; return b; };
  const oval = (u0, s0, lu, ls, z, dome, col) => { const [ox, oy] = P(u0, s0), e = Math.max(lu, ls); R.shape(ox - e, oy - e, ox + e, oy + e, (x, y) => { const u = ((x - ox) * ca + (y - oy) * sa) / lu, s = ((y - oy) * ca - (x - ox) * sa) / ls, d = u * u * (kind === 'cow' || kind === 'horse' ? u * u : 1) + s * s; return d <= 1 ? z + dome * Math.sqrt(1 - d) : NaN; }, col); };
  oval(0, 0, H, w, 1, dead ? .5 : 1, dead ? cmix(b, hx('#504840'), .3) : coat);
  const down = ph === 4, turn = ph === 5 ? .5 : 0, hu = H + nk * (down ? .8 : .9), hs = turn + (dead ? .3 : 0), hc = kind === 'cow' ? (v < .65 ? dk : cdark(b, .1)) : kind === 'sheep' ? dk : kind === 'goose' ? b : kind === 'chicken' ? cdark(b, .06) : cdark(b, .14);
  { const [x0, y0] = P(H * .8, 0), [x1, y1] = P(hu, hs); R.bar(x0, y0, x1, y1, hd * .62, down ? .8 : 1.6, kind === 'horse' ? cdark(b, .3) : small ? b : cdark(b, .06)); }
  oval(hu + hd * .5, hs, hd * (small ? 1 : 1.5), hd * .8, down ? .8 : 2, .4, hc);
  if (small) { const [x1, y1] = P(hu + hd * 1.6, hs); R.ell(x1, y1, .28, .25, 2.2, hx('#e8a030')); if (kind === 'chicken') { const [x2, y2] = P(hu + hd * .4, hs); R.ell(x2, y2, .27, .27, 2.8, hx('#c83020')); } const [x3, y3] = P(-H * 1.05, 0); R.ell(x3, y3, .4, .4, 1.4, cdark(b, .15)); return; }
  if (kind === 'pig') { const [x1, y1] = P(hu + hd * 1.7, hs); R.ell(x1, y1, .3, .3, 2.2, hx('#a86860')); }
  for (const s of [-1, 1]) { const [x1, y1] = P(hu + (kind === 'deer' ? -.1 : 0), hs + s * hd); R.ell(x1, y1, .3, .3, 2.3, cdark(hc, .2)); if (kind === 'deer' && v > .7) { const [x2, y2] = P(hu - .9, hs + s * 1.4); R.bar(x1, y1, x2, y2, .2, 3, hx('#c8b088')); } if (kind === 'boar') { const [x2, y2] = P(hu + hd * 1.5, hs + s * .35); R.ell(x2, y2, .2, .2, 2.4, hx('#e8e0c8')); } }
  if (kind === 'cow') for (const s of [-1, 1]) { const [x1, y1] = P(hu + .1, hs + s * hd * 1.2); R.ell(x1, y1, .2, .2, 2.6, hx('#e8e0c8')); }
  { const [x0, y0] = P(-H, 0), [x1, y1] = P(-H - (kind === 'horse' ? 1 : kind === 'cow' ? .7 : .3), Math.sin(v * 40) * .4); R.bar(x0, y0, x1, y1, .2, .9, kind === 'deer' ? hx('#f0e8d8') : cdark(b, .3)); }
}
/* feet move with the ground covered; standing ones graze, look up and turn their heads in their own time */
function beastFine(c, a, body) {
  if (!HD.warm && hdOut(c, a.x / 2, (a.y - (a.z || 0) / 2) / 2, 28 + (a.z || 0) / 4)) return true; const S = 12, still = a.st !== 'flee' && a.st !== 'walk', k = !a.alive ? 6 : still ? (Math.sin(G.t * .35 + a.var * 60) > .55 ? 5 : 4) : Math.floor(a.walk / (BEAST[a.kind][0] * .55)) & 3, y = (a.y - (a.z || 0)) / 2, d = Math.round(a.ang / TAU * 32) & 31, v = Math.round(a.var * 5) / 5;
  if (c === HD.c) { c.fillStyle = 'rgba(0,0,0,.24)'; hdDisc(c, a.x / 2 + .6, a.y / 2 + .7, BEAST[a.kind][0] * .42); } return hdPic(c, `ba${a.kind}|${v}|${body}|${d}|${k}`, a.x / 2, y, S, S, R => { paintBeast(R, a, a.kind, v, d / 32 * TAU, k, body); R.done(.8, .6); R.pm.outline(rgba(20, 16, 12, 190)); });
}
/* birds: wings beat from the same clock the ordinary picture uses, and the bigger ones glide */
const BIRD = { crow: [1.4, .45, 1.9, '#1c1a18', '#34302c'], pigeon: [1.2, .45, 1.5, '#8a8a94', '#b4b4bc'], duck: [1.6, .5, 1.6, '#6a5a3a', '#2a6a3a'], buzzard: [2.2, .55, 3.6, '#4a3a2a', '#7a644a'] };
function birdFine(c, b) {
  const K = BIRD[b.kind]; if (!K) return false; if (hdOut(c, b.x / 2 + b.z * .075, b.y / 2 - b.z * .15, 8 + b.z * .4)) return true; const x = b.x / 2, y = (b.y - b.z) / 2, a = Math.atan2(b.vy || 0, b.vx || .01), ca = Math.cos(a), sa = Math.sin(a), [L, w, W, col, hi] = K, dead = b.st === 'dead', sit = b.st === 'sit';
  if (b.z > 2) { c.fillStyle = 'rgba(0,0,0,.2)'; hdRod(c, (b.x + b.z * .3) / 2, (b.y + b.z * .4) / 2, a + Math.PI / 2, W * 1.2, .5, 'rgba(0,0,0,.2)'); }
  if (sit && b.kind !== 'duck') {   /* on the ground: a round body, folded wings coming to a tail, and a head that pecks now and then; each faces its own way */
    const h = hash2(b.x | 0, b.y | 0, 83), an = h * TAU, A = Math.cos(an), B = Math.sin(an), pk = Math.sin(G.t * (1.3 + h) + h * 40) > .8 ? .3 : 0; c.fillStyle = 'rgba(0,0,0,.26)'; hdDisc(c, x + .4, y + .45, L * .42);
    hdRod(c, x - A * L * .55, y - B * L * .55, an, L * .7, .3, col); c.fillStyle = col; hdDisc(c, x, y, L * .34); hdDisc(c, x + A * (L * .4 + pk), y + B * (L * .4 + pk), .3); hdRod(c, x - A * .3 - .15, y - B * .3 - .2, an, L * .5, .25, hi);
    c.fillStyle = b.kind === 'pigeon' ? '#e8a030' : '#4a4640'; c.fillRect(hdSnap(x + A * (L * .7 + pk)), hdSnap(y + B * (L * .7 + pk)), .25, .25); return true;
  }
  const f = b.kind === 'buzzard' ? (Math.sin(b.ph * .1) > .9 ? .6 : .97) : sit || dead ? 0 : Math.sin(b.ph) * .35 + .62;
  if (f) for (const s of [-1, 1]) for (let i = 1; i <= W * 4; i++) { const t = i / (W * 4), q = i / 4 * f, bk = t * t * .7 + (1 - f) * t * .8, X = x - ca * bk - sa * s * q, Y = y - sa * bk + ca * s * q - (1 - f) * t * .6, th = lerp(.9, .3, t); hdRod(c, X, Y, a, th, .25, s < 0 ? hi : col); if (t > .75) c.fillRect(hdSnap(X - ca * th * .6), hdSnap(Y - sa * th * .6), .25, .25); }
  hdRod(c, x, y, a, L, sit || dead ? w * 2 : w + .25, col); hdRod(c, x - .25, y - .25, a, L * .6, .25, hi);
  if (!dead) { c.fillStyle = b.kind === 'duck' ? '#2a6a3a' : col; hdDisc(c, x + ca * L * .55, y + sa * L * .55, .3); c.fillStyle = b.kind === 'duck' || b.kind === 'pigeon' ? '#e8a030' : '#0c0a08'; c.fillRect(hdSnap(x + ca * L * .85), hdSnap(y + sa * L * .85), .25, .25); if (b.kind === 'duck' && sit) { c.fillStyle = 'rgba(200,226,236,.45)'; hdRod(c, x - ca * L * .9, y - sa * L * .9, a + Math.PI / 2, 1.6, .25, 'rgba(200,226,236,.45)'); } }
  return true;
}
// ------------------------------ weather ------------------------------
function rainFine(c) {
  const V = HD.cur, e = 1 / HD.d, sl = .22 + WXV.storm * .3, inV = (x, y, m) => x > V.x0 - m && y > V.y0 - m && x < V.x0 + V.w + m && y < V.y0 + V.h + m;
  for (const d of WXV.drops) { if (!inV(d.x, d.y, 9)) continue; const l = d.l + Math.round(WXV.storm * 3), n = l * 2; for (let i = 0; i < n; i++) { const t = i / 2; c.fillStyle = i < n * .4 ? 'rgba(214,228,242,.8)' : 'rgba(190,208,228,.42)'; c.fillRect(hdSnap(d.x + t * sl), hdSnap(d.y - t), e * (HD.d > 2 ? 1 : 1), .5); } }
  for (const s of WXV.splash) { if (!inV(s.x, s.y, 4)) continue; const r = .4 + s.t * 14; c.fillStyle = 'rgba(210,224,238,.55)'; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; c.fillRect(hdSnap(s.x + Math.cos(a) * Math.min(2.2, r)), hdSnap(s.y + Math.sin(a) * Math.min(2.2, r) * .6), e, e); } if (s.t < .06) { c.fillStyle = 'rgba(230,240,250,.8)'; c.fillRect(hdSnap(s.x), hdSnap(s.y - .5), e, .75); } }
}
function snowFine(c, snowy, streak) {
  const V = HD.cur, e = 1 / HD.d; for (const pass of snowy ? [0, 1] : [1]) { c.fillStyle = pass ? 'rgba(244,246,250,.92)' : 'rgba(46,54,72,.34)'; const o = pass ? 0 : .75;
    for (const f of WXV.flakes) { if (f.x < V.x0 - 3 || f.y < V.y0 - 3 || f.x > V.x0 + V.w || f.y > V.y0 + V.h) continue; const x = hdSnap(f.x + o), y = hdSnap(f.y + o); if (streak) { c.fillRect(x, y, f.s + streak, f.s * .5); continue; } if (f.s < 2 || HD.d < 4) { c.fillRect(x, y + e, f.s * .75, f.s * .75 - e); if (HD.d > 2) c.fillRect(x + e, y, f.s * .75 - e, e); continue; }
      c.fillRect(x, y + .75, 2, .5); c.fillRect(x + .75, y, .5, 2); c.fillRect(x + .25, y + .25, .25, .25); c.fillRect(x + 1.5, y + .25, .25, .25); c.fillRect(x + .25, y + 1.5, .25, .25); c.fillRect(x + 1.5, y + 1.5, .25, .25); } }   // big flakes have six points, near enough
}
// ------------------------------ the sea ------------------------------
/* surf close up: broken lines of foam that follow the beach, with bubbles behind them */
function surfFine(c, t) {
  const V = HD.cur, e = 1 / HD.d, x0 = Math.max(0, V.x0), x1 = Math.min(PW, V.x0 + V.w);
  for (let x = Math.floor(x0); x < x1; x += e * 2) {
    const sy = coastY(x * 2) / 2; if (sy < V.y0 - 2 || sy > V.y0 + V.h + 9) continue; const n = vnoise(x * .11, 3, 77) * .8 + vnoise(x * .5, 9, 78) * .2;
    for (const off of [0, .5]) { const ph = (t * .28 + n + off) % 1, y = sy - (1 - ph) * 7, a = Math.sin(ph * Math.PI) * .6; if (a < .05) continue; const h = hash2(Math.floor(x * 2), Math.floor(t * 3 + off * 9), 79); c.fillStyle = `rgba(236,244,246,${(a * (.6 + h * .4)).toFixed(2)})`; c.fillRect(hdSnap(x), hdSnap(y), e * 2, e * (h > .7 ? 3 : 2)); if (h > .82) { c.fillStyle = `rgba(236,244,246,${(a * .5).toFixed(2)})`; c.fillRect(hdSnap(x), hdSnap(y - .5 - h * 1.6), e, e); } }
  }
}
/* a curl of water: glints on the swell, whitecaps, bow waves and wakes */
function foamFine(c, x, y, w, a, rgb = '236,242,244') { const e = 1 / HD.d, n = Math.max(2, Math.round(w / e)); if (hdOut(c, x, y, w + 2)) return; c.fillStyle = `rgba(${rgb},${a.toFixed(3)})`; for (let i = 0; i < n; i++) { const q = i / (n - 1) * 2 - 1; c.fillRect(hdSnap(x) + i * e, hdSnap(y + q * q * .5), e, Math.abs(q) < .5 ? e * 2 : e); } }
/* the wake: two arms of broken foam spreading from the hull and churned water dying away behind the screws */
/* the shape of each hull at the waterline, art pixels: stern, stem, half width, where the bow starts to narrow, middle line */
const HULLS = { dd: [-44.4, 45, 4.45, 14.1, 0], bb: [-70.8, 71.4, 8.7, 5, 0, 1.5, 1.5], lha: [-64.9, 67.1, 8.4, 55.4, -.9], lst: [-44.6, 41, 5.55, 9, 0, 1, .55] };
const hullHalf = (k, x) => { const [, x1, w, b, , p = 1.7, q = .8] = HULLS[k]; return x < b ? w : w * Math.pow(Math.max(0, 1 - ((x - b) / (x1 - b)) ** p), q); };
/* the sea thrown aside by a ship under way: a curling wave at the stem that peels off down each side, foam along the waterline and the screws' boil */
function bowFine(c, S) {
  const v = clamp((S.vNow || 0) / 45, 0, 1), H = HULLS[S.k]; if (v < .06 || !inShot(c, S.x / 2, S.y / 2, 110)) return;
  const e = 1 / HD.d, [x0, x1, w, , my] = H, L = x1 - x0, ca = Math.cos(S.ang), sa = Math.sin(S.ang), X = S.x / 2, Y = S.y / 2, dir = S.st === 'back' ? -1 : 1;
  const put = (x, y, a, l, h, col = '236,243,245') => { if (a < .05) return; c.fillStyle = `rgba(${col},${Math.min(.95, a).toFixed(2)})`; c.fillRect(hdSnap(X + ca * x - sa * y), hdSnap(Y + sa * x + ca * y), e * l, e * h); };
  for (const sd of [-1, 1]) {
    if (dir > 0) for (let i = 0; i < 110; i++) {   // the bow wave: thick at the stem, drawn out and thinner as it runs aft and away from the side
      const n = hash2(i, sd + 3, 61), g = hash2(i, sd + 3, 62), s = (i / 110 + G.t * (.16 + v * .2)) % 1, x = x1 - s * L * .52, out = hullHalf(S.k, x) + .3 + Math.pow(s, 1.15) * w * 1.25 + (n - .5) * (.7 + s * 2.4);
      put(x, my + sd * out, (1 - s) * (.45 + g * .6) * (.35 + v * .65), 2 + g * 3 * (1 - s * .5), g > .55 ? 2 : 1);
    }
    for (let i = 0; i < 70; i++) {   // foam sliding along the side
      const n = hash2(i, sd + 3, 63), g = hash2(i, sd + 3, 64), s = (i / 70 + G.t * dir * .12 * (.4 + v)) % 1, x = x1 - 4 - (s < 0 ? s + 1 : s) * (L - 5); put(x, my + sd * (hullHalf(S.k, x) + .2 + n * 1.2), v * (.25 + g * .5), 2 + n * 3, 1);
    }
  }
  for (let i = 0; i < 90; i++) {   // the water boiling up from the screws
    const n = hash2(i, 5, 65), g = hash2(i, 5, 66), s = (i / 90 + G.t * .55) % 1, d = s * (9 + v * 12), y = (n - .5) * w * (1.1 + s * .5); put(x0 - d * dir, my + y, (1 - s) * v * (.4 + g * .55), 2 + g * 4, g > .5 ? 2 : 1, g > .35 ? '236,243,245' : '132,186,186');
  }
}
function wakeFine(c, S) {
  const e = 1 / HD.d, T = S.trail; for (let i = 1; i < T.length; i++) {   // the paler, stirred-up water behind her
    const p = T[i - 1], q = T[i], k = clamp(1 - q.t / 6, 0, 1) * clamp(q.v / 40, .2, 1) * .2, s = [p, q].map(o => { const w = 2.6 + o.t * .9; return [o.x / 2 - Math.sin(o.ang) * w, o.y / 2 + Math.cos(o.ang) * w, o.x / 2 + Math.sin(o.ang) * w, o.y / 2 - Math.cos(o.ang) * w]; });
    c.fillStyle = `rgba(150,204,204,${k.toFixed(3)})`; c.beginPath(); c.moveTo(s[0][0], s[0][1]); c.lineTo(s[1][0], s[1][1]); c.lineTo(s[1][2], s[1][3]); c.lineTo(s[0][2], s[0][3]); c.fill();
  }
  for (const p of S.trail) { if (!inShot(c, p.x / 2, p.y / 2, 40)) continue; const a = clamp(1 - p.t / 6, 0, 1) * clamp(p.v / 30, .25, 1) * .6, w = (3 + p.t * 7) / 2, nx = -Math.sin(p.ang), ny = Math.cos(p.ang), ca = Math.cos(p.ang), sa = Math.sin(p.ang), n = 26;
    for (let i = 0; i < n; i++) { const h = hash2(i, p.x | 0, 91), g = hash2(p.x | 0, i, 92), arm = i < 14, u = (h - .5) * 6, q = arm ? (i & 1 ? 1 : -1) * w + (g - .5) * (1 + p.t * .3) : (g - .5) * 5, k = arm ? a * (.5 + g * .5) : a * .7 * clamp(1 - p.t / 3, 0, 1); if (k < .04) continue; c.fillStyle = `rgba(232,240,242,${k.toFixed(2)})`; c.fillRect(hdSnap(p.x / 2 + ca * u + nx * q), hdSnap(p.y / 2 + sa * u + ny * q), e * (2 + (h * 97 % 1) * 3), e * (g > .7 ? 2 : 1)); } }
}
/* a gun going off: a ragged tongue of flame along the barrel, white at the muzzle, with a ring of glow round it */
function gunFlashFine(c, x, y, a, r, k) {
  c.fillStyle = `rgba(255,170,60,${(k * .22).toFixed(2)})`; hdDisc(c, x + Math.cos(a) * r * .5, y + Math.sin(a) * r * .5, r * 1.5);
  for (const [o, l, w, col] of [[0, 2.6, .5, '255,130,40'], [.5, 1.7, .4, '255,130,40'], [-.5, 1.7, .4, '255,130,40'], [0, 1.9, .34, '255,210,110'], [.28, 1.3, .3, '255,210,110'], [-.28, 1.3, .3, '255,210,110'], [0, 1.1, .3, '255,250,226']]) { c.fillStyle = `rgba(${col},${Math.min(1, k * 1.1).toFixed(2)})`; const L = r * l, n = Math.ceil(L * 1.5); for (let i = 0; i <= n; i++) { const t = i / n; hdDisc(c, x + Math.cos(a + o) * L * t, y + Math.sin(a + o) * L * t, r * w * Math.sqrt(Math.max(.03, Math.sin(Math.min(1, t * 1.05 + .12) * Math.PI)))); } }
}
/* badges get their finer pictures here (called with the other close-up pictures at start-up) */
function effectsInstall() {
  const cv = SPR.chev, st = SPR.star; cv.hd = () => badgeFine(cv.width, cv.height, chevIn(cv.width, cv.height)); st.hd = () => badgeFine(st.width, st.height, starIn(2.5, 2.6, 2.3));
}
