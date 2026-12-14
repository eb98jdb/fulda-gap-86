/* Fulda Gap '86: graphics trial (13 Dec 2026). Detailed vector units: T-72A, A-10A, Mi-24V Hind.
   Every shape is a canvas path in metres, so the art stays sharp at any zoom. Facing +x (east) like the game's
   sprites; +y is the vehicle's right. Light is fixed in the world (from the top left) and turned into each
   part's own frame, so shading stays put whatever the heading.

   HD.draw(ctx, kind, { x, y, ang, s, ...state })
     x, y   centre in the context's current units (pixels)      ang   heading in radians
     s      pixels per metre (the zoom)                         state turret: turAng (relative), track: ph,
                                                                rotor: rot, wobble: aerial sway, shadow: true
   Detail follows s (level of detail): s < 9 main shapes only; 9-30 panels, hatches, stowage; > 30 bolts, track
   links, weld seams, glass reflections. At the game's scale (about 6 px a metre) only the first level draws. */
const HD = (() => {
  const TAU = Math.PI * 2, LIGHT = norm(-0.62, -0.78);   // direction TOWARDS the light, world frame
  function norm(x, y) { const l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l }; }
  function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // ---- colour --------------------------------------------------------------------------------------------
  const rgbCache = {};
  function rgb(h) { if (rgbCache[h]) return rgbCache[h]; const n = parseInt(h.slice(1), 16); return (rgbCache[h] = [n >> 16 & 255, n >> 8 & 255, n & 255]); }
  function mix(a, b, t) { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
  const lt = (c, t) => mix(c, '#ffffff', t), dk = (c, t) => mix(c, '#000000', t);
  const rgba = (c, a) => { const [r, g, b] = rgb(c); return `rgba(${r},${g},${b},${a})`; };
  // ---- context helpers (all in metres, inside a transformed context) --------------------------------------
  let C, S, LOD, L;   // context, px per metre, detail level 0/1/2, light in the current part's frame
  const px = n => n / S;   // n screen pixels in metres
  function path(pts, close = true) { C.beginPath(); C.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) C.lineTo(pts[i][0], pts[i][1]); if (close) C.closePath(); }
  function fillPts(pts, fill, line = 0.9, lineC = 'rgba(14,12,10,.85)') { path(pts); C.fillStyle = fill; C.fill(); if (line) { C.lineWidth = px(line); C.strokeStyle = lineC; C.lineJoin = 'round'; C.stroke(); } }
  function rect(x, y, w, h, fill, line = 0.8, r = 0) { C.beginPath(); if (r) C.roundRect(x, y, w, h, r); else C.rect(x, y, w, h); C.fillStyle = fill; C.fill(); if (line) { C.lineWidth = px(line); C.strokeStyle = 'rgba(14,12,10,.8)'; C.stroke(); } }
  function circle(x, y, r, fill, line = 0.8) { C.beginPath(); C.arc(x, y, r, 0, TAU); C.fillStyle = fill; C.fill(); if (line) { C.lineWidth = px(line); C.strokeStyle = 'rgba(14,12,10,.8)'; C.stroke(); } }
  function seg(x0, y0, x1, y1, col, w) { C.beginPath(); C.moveTo(x0, y0); C.lineTo(x1, y1); C.strokeStyle = col; C.lineWidth = w; C.lineCap = 'butt'; C.stroke(); }
  // light and shade on a polygon's edges: edges facing the light catch a highlight, the far edges go dark
  function bevel(pts, w = 0.045, hi = 0.28, lo = 0.35) {
    if (LOD < 1) return; const n = pts.length; let area = 0; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
    const sg = area > 0 ? 1 : -1; C.lineCap = 'round';
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey) || 1, nx = sg * ey / l, ny = -sg * ex / l, d = nx * L.x + ny * L.y;
      if (Math.abs(d) < .25) continue; const o = w / 2;   // inset by half the width so it sits inside the outline
      seg(a[0] - nx * o, a[1] - ny * o, b[0] - nx * o, b[1] - ny * o, d > 0 ? `rgba(255,250,225,${hi * d})` : `rgba(0,0,0,${lo * -d})`, Math.max(w, px(1))); }
  }
  // a cylinder lying along x (barrel, log, nacelle): shaded across its width by the light
  function cylX(x0, x1, y, r0, r1, col, line = 0.8) {
    const g = C.createLinearGradient(0, y - r0 * Math.sign(L.y || 1), 0, y + r0 * Math.sign(L.y || 1));
    const a = Math.abs(L.y); g.addColorStop(0, lt(col, .22 * a + .05)); g.addColorStop(.35, lt(col, .08)); g.addColorStop(.7, col); g.addColorStop(1, dk(col, .45));
    fillPts([[x0, y - r0], [x1, y - r1], [x1, y + r1], [x0, y + r0]], g, line);
  }
  function cylY(y0, y1, x, r, col, line = 0.8) {
    const g = C.createLinearGradient(x - r * Math.sign(L.x || 1), 0, x + r * Math.sign(L.x || 1), 0);
    const a = Math.abs(L.x); g.addColorStop(0, lt(col, .22 * a + .05)); g.addColorStop(.35, lt(col, .08)); g.addColorStop(.7, col); g.addColorStop(1, dk(col, .45));
    rect(x - r, y0, 2 * r, y1 - y0, g, line);
  }
  // a domed shape (turret, cupola, canopy): radial gradient with its highlight pushed towards the light
  function dome(x, y, rx, col, k = .42) { const g = C.createRadialGradient(x + L.x * rx * k, y + L.y * rx * k, rx * .05, x, y, rx * 1.15); g.addColorStop(0, lt(col, .3)); g.addColorStop(.45, lt(col, .06)); g.addColorStop(.85, dk(col, .18)); g.addColorStop(1, dk(col, .42)); return g; }
  function glass(x, y, r, tint = '#7fa3ad') { const g = C.createRadialGradient(x + L.x * r * .45, y + L.y * r * .45, r * .05, x, y, r * 1.2); g.addColorStop(0, '#f4fbff'); g.addColorStop(.18, lt(tint, .35)); g.addColorStop(.6, tint); g.addColorStop(1, dk(tint, .55)); return g; }
  function bolts(pts, r = .018) { if (LOD < 2) return; for (const [x, y] of pts) { circle(x, y, r, '#2a2a22', 0); circle(x - L.x * r * .35, y - L.y * r * .35, r * .55, 'rgba(230,225,200,.45)', 0); } }
  function boltRow(x0, y0, x1, y1, n, r) { const p = []; for (let i = 0; i < n; i++) { const t = n === 1 ? .5 : i / (n - 1); p.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]); } bolts(p, r); }
  // weathering: soft blotches of dust, soot or wear, the same every frame (seeded)
  function blotches(seed, n, x0, y0, x1, y1, col, a0, a1, r0, r1) {
    if (LOD < 1) return; const R = mulberry(seed);
    for (let i = 0; i < n; i++) { const x = x0 + R() * (x1 - x0), y = y0 + R() * (y1 - y0), r = r0 + R() * (r1 - r0), a = a0 + R() * (a1 - a0);
      const g = C.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); C.fillStyle = g; C.fillRect(x - r, y - r, 2 * r, 2 * r); }
  }
  function withPart(x, y, a, fn, worldAng) { C.save(); C.translate(x, y); C.rotate(a); const L0 = L, wa = worldAng + a; L = { x: LIGHT.x * Math.cos(wa) + LIGHT.y * Math.sin(wa), y: -LIGHT.x * Math.sin(wa) + LIGHT.y * Math.cos(wa) }; fn(wa); L = L0; C.restore(); }
  // ---- T-72A main battle tank ------------------------------------------------------------------------------
  const SOV = '#5d6b3f', SOV_D = '#48542f', RUBBER = '#26261f';
  function t72(st) {
    const ph = st.ph || 0;
    // tracks: only the ends show past the fenders; links move with ph (metres travelled)
    for (const ty of [-1.395, 1.395]) {
      rect(-3.42, ty - .29, 6.78, .58, '#24231d', .9, .29);
      if (LOD >= 1) { C.save(); C.beginPath(); C.roundRect(-3.42, ty - .29, 6.78, .58, .29); C.clip(); const pitch = .137, o = ((ph % pitch) + pitch) % pitch;
        for (let x = -3.42 - pitch + o; x < 3.4; x += pitch) { rect(x, ty - .27, pitch * .62, .54, '#3b3a31', 0); if (LOD >= 2) { seg(x + pitch * .3, ty - .26, x + pitch * .3, ty + .26, 'rgba(150,145,125,.5)', px(1)); circle(x + pitch * .3, ty - .2, .022, '#6a675a', 0); circle(x + pitch * .3, ty + .2, .022, '#6a675a', 0); } }
        blotches(71 + (ty > 0 ? 1 : 0), 10, -3.4, ty - .3, 3.4, ty + .3, '#6b5534', .25, .5, .08, .22); C.restore(); }
    }
    // rubber side skirts hanging from the fender edges, in panels
    for (const sd of [-1, 1]) for (let x = -2.6; x < 2.7; x += .56) rect(x, sd > 0 ? 1.7 : -1.795, .52, .095, RUBBER, .6);
    // fenders
    const fen = sd => [[-3.25, sd * 1.1], [2.95, sd * 1.1], [3.12, sd * 1.25], [3.12, sd * 1.72], [-3.25, sd * 1.72]];
    for (const sd of [-1, 1]) { fillPts(fen(sd), sd < 0 ? lt(SOV, .03) : SOV); bevel(fen(sd)); }
    // hull deck and the upper glacis
    const deck = [[-3.42, -1.12], [2.2, -1.12], [2.2, 1.12], [-3.42, 1.12]], glacis = [[2.2, -1.12], [3.18, -1.02], [3.3, -0.7], [3.3, 0.7], [3.18, 1.02], [2.2, 1.12]];
    fillPts(deck, SOV); fillPts(glacis, lt(SOV, .12)); bevel(glacis); bevel(deck, .05, .2, .3);
    if (LOD >= 1) {
      // V-shaped splash board across the glacis, apex towards the hull
      C.lineWidth = .06; C.strokeStyle = lt(SOV, .3); path([[3.16, -1.0], [2.5, 0], [3.16, 1.0]], false); C.stroke(); C.lineWidth = px(.8); C.strokeStyle = 'rgba(14,12,10,.7)'; C.stroke();
      // engine deck: radiator louvres, access plates, the air intake behind the turret ring
      rect(-3.3, -.95, 1.05, 1.9, dk(SOV, .12), .8); for (let x = -3.24; x < -2.3; x += .075) seg(x, -.9, x, .9, dk(SOV, .45), .03);
      rect(-2.15, -1.02, 1.1, 2.04, lt(SOV, .02), .7); rect(-1.0, -.8, .28, 1.6, dk(SOV, .3), .7); for (let y = -.74; y < .78; y += .07) seg(-.98, y, -.74, y, dk(SOV, .55), .025);
      boltRow(-2.1, -.96, -1.1, -.96, 7, .02); boltRow(-2.1, .96, -1.1, .96, 7, .02); boltRow(-2.1, -.96, -2.1, .96, 9, .02);
      // driver's hatch on the centreline, periscope block in front
      circle(1.95, 0, .3, dome(1.95, 0, .3, SOV, .3)); rect(2.22, -.17, .12, .34, '#2a2d24', .6); rect(2.25, -.13, .06, .26, glass(2.28, 0, .1), 0); bolts([[1.95, .27], [1.95, -.27]], .02);
      // stowage boxes on the left fender, external fuel cells on the right
      for (const [x0, x1] of [[-2.9, -1.95], [-1.85, -.95], [1.0, 1.75], [1.85, 2.65]]) { rect(x0, -1.68, x1 - x0, .52, lt(SOV, .07), .8); bevel([[x0, -1.68], [x1, -1.68], [x1, -1.16], [x0, -1.16]], .04); seg(x0 + .06, -1.42, x1 - .06, -1.42, dk(SOV, .2), .015); }
      for (const [x0, x1] of [[-1.0, .05], [.15, 1.2], [1.3, 2.4]]) { rect(x0, 1.18, x1 - x0, .5, mix(SOV, '#6a6a44', .4), .8, .06); circle(x0 + .18, 1.43, .06, dk(SOV, .35), .5); seg(x0 + .02, 1.3, x1 - .02, 1.3, lt(SOV, .2), .02); }
      // exhaust grille on the left fender, with soot streaked back along the fender
      rect(-1.85, -1.7, .1, .3, '#1d1d18', .6); blotches(17, 9, -3.3, -1.75, -1.8, -1.15, '#151510', .25, .5, .12, .3);
      // headlights and tow hooks
      for (const sd of [-1, 1]) { rect(2.86, sd * 1.5 - .1, .16, .2, '#3a3b30', .6, .03); circle(3.0, sd * 1.5, .06, glass(3.0, sd * 1.5, .06, sd < 0 ? '#5a3a3a' : '#c9cbb0'), .5); seg(3.3, sd * .55, 3.42, sd * .55, '#26261e', .06); }
      // tow cables along the glacis and fenders
      if (LOD >= 2) for (const sd of [-1, 1]) { C.setLineDash([.05, .03]); seg(-.6, sd * 1.12, 2.15, sd * 1.12, '#3e3c31', .04); C.setLineDash([]); }
      // rear: the unditching log over two 200-litre drums
      for (const sd of [-1, 1]) { cylY(sd < 0 ? -1.55 : .62, sd < 0 ? -.62 : 1.55, -3.86, .29, '#5e5c33'); if (LOD >= 1) for (const yy of [.2, .45, .7]) { const y = sd < 0 ? -1.55 + yy * .93 : .62 + yy * .93; seg(-4.15, y, -3.57, y, 'rgba(20,20,12,.45)', .02); } }
      cylY(-1.6, 1.6, -3.52, .14, '#6b4f2c'); if (LOD >= 2) { const R = mulberry(5); for (let i = 0; i < 26; i++) { const y = -1.55 + R() * 3.1; seg(-3.64, y, -3.4, y + (R() - .5) * .05, 'rgba(40,25,10,.35)', .012); } for (const y of [-1.6, 1.6]) { C.beginPath(); C.ellipse(-3.52, y, .14, .03, 0, 0, TAU); C.fillStyle = '#a7844f'; C.fill(); } }
      blotches(23, 16, -3.4, -1.7, 3.2, 1.7, '#8a7650', .08, .22, .15, .45);   // dust over everything
      blotches(29, 8, 2.4, -1.75, 3.3, 1.75, '#5e4a2c', .2, .4, .1, .3);       // mud thrown up at the front
    } else { cylY(-1.6, 1.6, -3.52, .14, '#6b4f2c', .6); }
    // turret ring shadow, then the turret on its own heading
    C.beginPath(); C.arc(.35, 0, 1.12, 0, TAU); C.fillStyle = 'rgba(0,0,0,.35)'; C.fill();
    withPart(.35, 0, st.turAng || 0, () => t72Turret(st), st.wa);
  }
  function t72TurretPts() { const p = []; for (let i = 0; i < 96; i++) { const a = i / 96 * TAU, c = Math.cos(a), r = 1.13 + .07 * c - .1 * Math.max(0, -c) ** 3 - .03 * Math.abs(Math.sin(a)) ** 6; p.push([Math.cos(a) * r - .05, Math.sin(a) * r * .98]); } return p; }
  const T72T = t72TurretPts();
  function t72Turret(st) {
    // snorkel tube and rear stowage bin first: the turret overlaps them
    if (LOD >= 1) { rect(-1.36, -.66, .34, 1.32, lt(SOV, .04), .8, .06); bevel([[-1.36, -.66], [-1.02, -.66], [-1.02, .66], [-1.36, .66]], .035); cylY(-1.02, .1, -1.47, .1, dk(SOV, .1)); for (const y of [-.8, -.25]) rect(-1.58, y, .22, .05, '#2a2a22', 0); }
    path(T72T); C.fillStyle = dome(-.05, 0, 1.15, SOV); C.fill(); C.lineWidth = px(1); C.strokeStyle = 'rgba(14,12,10,.85)'; C.stroke();
    if (LOD >= 2) { C.save(); path(T72T); C.clip(); blotches(41, 30, -1.2, -1.15, 1.1, 1.15, '#2c3320', .06, .14, .04, .12); blotches(43, 18, -1.2, -1.15, 1.1, 1.15, '#c9c39a', .05, .1, .03, .09); C.restore();
      C.beginPath(); C.ellipse(-.05, 0, .98, .96, 0, -1.2, 1.2); C.strokeStyle = 'rgba(0,0,0,.18)'; C.lineWidth = .02; C.stroke(); }   // casting seam
    // 125 mm 2A46: rubber mantlet cover, thermal sleeve with clamp bands, fume extractor, muzzle
    rect(.88, -.3, .3, .6, '#2b2b22', .8, .05); if (LOD >= 1) for (let x = .92; x < 1.16; x += .05) seg(x, -.28, x, .28, 'rgba(255,255,255,.12)', .015);
    cylX(1.15, 5.65, 0, .16, .105, '#535a3a');
    if (LOD >= 1) { for (const x of [1.9, 3.55, 4.45, 5.2]) rect(x, -.15, .06, .3, '#3c4029', .5); cylX(2.45, 3.05, 0, .19, .19, '#5a6140'); }
    circle(5.66, 0, LOD >= 1 ? .1 : .09, '#2a2b20', .6); if (LOD >= 1) circle(5.66, 0, .065, '#0d0d0a', 0);
    if (LOD >= 1) {
      // L-4 infrared searchlight to the right of the gun, on a link to the mantlet
      seg(.95, .3, .95, .45, '#2a2a22', .05); rect(.75, .45, .38, .34, '#7a7a62', .8, .04); circle(1.0, .62, .13, glass(1.0, .62, .13, '#4a2525'), .6);
      // gunner's hatch (left) with the TPD-K1 sight box in front; commander's cupola (right) with the NSVT
      circle(-.05, -.5, .3, dome(-.05, -.5, .3, SOV, .3)); rect(.38, -.66, .34, .3, '#4d5236', .8, .04); rect(.66, -.62, .05, .22, glass(.69, -.51, .12), 0);
      circle(-.1, .46, .42, dome(-.1, .46, .42, dk(SOV, .05))); circle(-.15, .46, .3, dome(-.15, .46, .3, SOV, .25));
      for (let k = 0; k < 5; k++) { const a = -1.3 + k * .62; rect(-.1 + Math.cos(a) * .37 - .04, .46 + Math.sin(a) * .37 - .03, .08, .06, '#1b1d17', 0); }
      rect(.18, .68, .3, .14, '#3c4029', .6); cylX(.3, 1.55, .58, .03, .025, '#2c2d24', .6); rect(.25, .5, .24, .16, '#41452e', .6);   // NSVT on its mount, ammunition box
      // smoke grenade dischargers in two arcs across the front
      for (const sd of [-1, 1]) for (let k = 0; k < (sd < 0 ? 8 : 4); k++) { const a = sd * (.55 + k * .085); circle(Math.cos(a) * 1.07 - .05, Math.sin(a) * 1.05, .045, '#2c2f22', .5); if (LOD >= 2) circle(Math.cos(a) * 1.07 - .05, Math.sin(a) * 1.05, .025, '#101010', 0); }
      // whip aerial with a little sway
      circle(-.7, .82, .06, '#2a2a22', .5); const w = st.wobble || 0; C.beginPath(); C.moveTo(-.7, .82); C.quadraticCurveTo(-1.6, .9 + w * .1, -2.5, .95 + w * .3); C.strokeStyle = 'rgba(20,20,14,.85)'; C.lineWidth = Math.max(.012, px(.8)); C.stroke();
      // tactical marking: white band on the turret sides
      for (const sd of [-1, 1]) { C.save(); path(T72T); C.clip(); rect(-.62, sd * 1.05 - .08, .32, .16, 'rgba(235,232,215,.85)', 0); C.restore(); }
      bolts([[-.4, -.85], [-.2, -.9], [0, -.92], [-.4, .85], [.3, .9]], .022);
    } else { circle(-.1, .46, .32, dk(SOV, .15), .6); circle(-.05, -.5, .26, dk(SOV, .1), .6); }
  }
  // ---- A-10A Thunderbolt II ----------------------------------------------------------------------------------
  const EU_M = '#4b5a3c', EU_D = '#2f3a2b', EU_G = '#3f4446';
  const A10 = {
    fus: [[8.15, 0], [8.05, -.4], [7.6, -.58], [6.4, -.68], [4.8, -.72], [3.2, -.8], [1.2, -.78], [-1.9, -.74], [-4.5, -.6], [-6.4, -.42], [-7.9, -.24], [-8.05, 0], [-7.9, .24], [-6.4, .42], [-4.5, .6], [-1.9, .74], [1.2, .78], [3.2, .8], [4.8, .72], [6.4, .68], [7.6, .58], [8.05, .4]],
    wing: sd => [[1.2, sd * .7], [1.2, sd * 3.0], [.98, sd * 8.35], [.82, sd * 8.62], [.55, sd * 8.77], [-.32, sd * 8.77], [-.55, sd * 8.45], [-1.85, sd * 3.0], [-1.85, sd * .7]],
    tail: [[-6.3, -2.95], [-6.3, 2.95], [-7.98, 2.95], [-7.98, -2.95]],
    fin: sd => [[-5.75, sd * 2.95 - .11], [-5.9, sd * 2.95 + .11], [-8.15, sd * 2.95 + .1], [-8.15, sd * 2.95 - .1]],
  };
  function a10Camo() {   // European I: dark green and dark grey patches over medium green, wrapped round the whole aircraft
    const P = [[EU_D, [[8.2, -1], [5.2, -1], [4.4, .2], [5.6, 1], [8.2, 1]]], [EU_G, [[4.4, -1], [2.0, -1], [1.0, .1], [2.6, 1], [4.4, .3]]], [EU_D, [[1.4, 2.6], [1.4, 5.6], [-.4, 6.4], [-1.9, 5.0], [-1.9, 3.2], [-.2, 2.2]]],
      [EU_G, [[1.4, 6.0], [1.4, 9], [-1, 9], [-.3, 7.2]]], [EU_D, [[1.4, -1.8], [1.4, -4.6], [-.6, -5.2], [-1.9, -3.6], [-1.9, -1.6]]], [EU_G, [[1.4, -5.2], [1.4, -7.6], [-.4, -8.2], [-1.4, -6.4]]],
      [EU_D, [[-.9, -9], [-1.9, -7.6], [-.2, -6.9], [.8, -9]]], [EU_D, [[-2.2, -1], [-4.6, -1], [-5.4, .4], [-3.6, 1], [-2.0, .2]]], [EU_G, [[-5.5, -1], [-8.3, -1], [-8.3, .6], [-6.6, .3]]],
      [EU_D, [[-6.2, 1.0], [-6.2, 3.2], [-8.2, 3.2], [-8.2, 1.6]]], [EU_G, [[-6.2, -1.2], [-6.2, -3.2], [-7.4, -3.2], [-7.0, -1.4]]]];
    for (const [c, p] of P) fillPts(p, c, 0);
  }
  function a10Body() { path(A10.fus); for (const sd of [-1, 1]) { const w = A10.wing(sd); C.moveTo(w[0][0], w[0][1]); for (const q of w.slice(1)) C.lineTo(q[0], q[1]); C.closePath(); } const t = A10.tail; C.moveTo(t[0][0], t[0][1]); for (const q of t.slice(1)) C.lineTo(q[0], q[1]); C.closePath(); }
  function a10Nacelle(y, st) {
    const g = C.createLinearGradient(0, y - .64 * Math.sign(L.y || 1), 0, y + .64 * Math.sign(L.y || 1)); g.addColorStop(0, lt(EU_M, .3)); g.addColorStop(.4, lt(EU_M, .08)); g.addColorStop(.8, dk(EU_M, .15)); g.addColorStop(1, dk(EU_M, .5));
    const n = [[-2.3, y - .6], [-2.05, y - .64], [-5.0, y - .64], [-5.85, y - .48], [-5.85, y + .48], [-5.0, y + .64], [-2.05, y + .64], [-2.3, y + .6]];
    fillPts(n, g, 1);
    if (LOD >= 1) { C.save(); path(n); C.clip(); fillPts([[-2.0, y - .7], [-3.5, y - .7], [-3.9, y + .2], [-2.0, y + .7]], rgba(EU_D, .8), 0); fillPts([[-4.4, y - .7], [-5.9, y - .7], [-5.9, y + .7], [-4.9, y + .7]], rgba(EU_G, .8), 0); C.restore();
      rect(-2.36, y - .58, .14, 1.16, '#6d6f68', .7, .05); rect(-5.95, y - .42, .2, .84, '#2a2725', .7, .05); if (LOD >= 2) { for (let k = 0; k < 6; k++) seg(-5.92, y - .36 + k * .14, -5.77, y - .36 + k * .14, 'rgba(160,140,110,.5)', .015); seg(-3.4, y - .62, -3.4, y + .62, 'rgba(0,0,0,.35)', .02); seg(-4.6, y - .62, -4.6, y + .62, 'rgba(0,0,0,.35)', .02); boltRow(-2.5, y - .5, -2.5, y + .5, 6, .015); } }
    rect(-2.6, y - (y > 0 ? .64 : -.64) * 1.2 - .1, 0, 0, '#000', 0);
  }
  function a10(st) {
    // stores reaching forward of the leading edge: Mavericks on LAU-117 rails, the ECM pod and a Sidewinder outboard
    if (LOD >= 1) {
      for (const sd of [-1, 1]) { cylX(.8, 2.15, sd * 4.45, .15, .15, '#d8d6c8', .7); circle(2.15, sd * 4.45, .13, glass(2.15, sd * 4.45, .13, '#6a7a86'), .6); rect(.6, sd * 4.45 - .05, .4, .1, '#555850', .5); }
      cylX(.6, 2.45, -7.2, .17, .17, '#5f6458', .8); rect(2.35, -7.32, .15, .24, '#2f3330', .5, .05);
      cylX(.7, 2.6, 7.25, .065, .065, '#d6d6cc', .6); rect(2.45, 7.18, .2, .14, glass(2.55, 7.25, .07, '#8a6a40'), 0); for (const s2 of [-1, 1]) seg(1.0, 7.25 + s2 * .065, 1.2, 7.25 + s2 * .18, '#9a9a90', .03);
    }
    // main gear pods ahead of the wing
    for (const sd of [-1, 1]) { const p = [[1.2, sd * 2.5], [1.95, sd * 2.5], [2.3, sd * 2.72], [1.95, sd * 2.95], [1.2, sd * 2.95]]; fillPts(p, lt(EU_M, .04)); bevel(p); }
    // airframe: medium green base, patches clipped to the outline
    a10Body(); C.fillStyle = EU_M; C.fill(); C.save(); a10Body(); C.clip(); a10Camo(); C.restore();
    a10Body(); C.lineWidth = px(1); C.strokeStyle = 'rgba(14,12,10,.85)'; C.stroke();
    // fuselage rounded across: highlight down the light side
    { C.save(); path(A10.fus); C.clip(); const g = C.createLinearGradient(0, -.8 * Math.sign(L.y || 1), 0, .8 * Math.sign(L.y || 1)); g.addColorStop(0, 'rgba(255,255,240,.22)'); g.addColorStop(.45, 'rgba(255,255,240,.04)'); g.addColorStop(.75, 'rgba(0,0,0,.08)'); g.addColorStop(1, 'rgba(0,0,0,.4)'); C.fillStyle = g; C.fillRect(-8.2, -.9, 16.5, 1.8); C.restore(); }
    for (const sd of [-1, 1]) bevel(A10.wing(sd), .06, .25, .3); bevel(A10.tail, .05);
    if (LOD >= 1) {
      // control surfaces: flaps inboard, split decelerons outboard, elevators; drooped tips a shade darker
      for (const sd of [-1, 1]) {
        C.beginPath(); C.moveTo(-1.2, sd * 1.0); C.lineTo(-1.2, sd * 3.0); C.lineTo(-.68, sd * 6.0); C.moveTo(-.55, sd * 6.25); C.lineTo(-.15, sd * 8.3); C.moveTo(-1.85, sd * 3.0); C.lineTo(-1.2, sd * 3.0); C.moveTo(-1.35, sd * 6.0); C.lineTo(-.68, sd * 6.0); C.moveTo(-1.2, sd * 6.25); C.lineTo(-.55, sd * 6.25);
        C.strokeStyle = 'rgba(10,10,8,.55)'; C.lineWidth = Math.max(.022, px(.7)); C.stroke();
        fillPts([[.82, sd * 8.62], [.55, sd * 8.77], [-.32, sd * 8.77], [-.55, sd * 8.45], [.98, sd * 8.35]], 'rgba(0,0,0,.22)', 0);
        if (LOD >= 2) { for (const y of [1.6, 2.2, 3.6, 4.8, 6.6, 7.6]) seg(1.15, sd * y, -1.7 + (y > 3 ? (y - 3) * .24 : 0), sd * y, 'rgba(0,0,0,.16)', .014); for (const x of [.6, -.2, -.9]) seg(x, sd * .8, x + (x > 0 ? -.04 : .1), sd * 8.3, 'rgba(0,0,0,.1)', .012); boltRow(1.12, sd * 1.0, 1.0, sd * 8.2, 40, .012); }
        // black walkway outline at the wing root
        if (LOD >= 2) { C.setLineDash([.12, .06]); C.strokeStyle = 'rgba(10,10,8,.55)'; C.lineWidth = .02; C.strokeRect(-1.4, sd > 0 ? .85 : -1.65, 1.8, .8); C.setLineDash([]); }
      }
      seg(-7.3, -2.92, -7.3, 2.92, 'rgba(10,10,8,.5)', .025); seg(-7.3, 0, -7.9, 0, 'rgba(10,10,8,.4)', .02);
      // low-visibility national insignia on the left wing, black outline only
      C.save(); C.translate(-.3, -6.0); C.rotate(Math.PI / 2); const st5 = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? .22 : .55, a = -Math.PI / 2 + i * Math.PI / 5; st5.push([Math.cos(a) * r, Math.sin(a) * r]); } C.beginPath(); C.arc(0, 0, .55, 0, TAU); C.strokeStyle = 'rgba(12,12,10,.75)'; C.lineWidth = .045; C.stroke(); path(st5); C.stroke(); C.strokeRect(.5, -.16, .8, .32); C.strokeRect(-1.3, -.16, .8, .32); C.restore();
      // panel lines and the refuelling receptacle on the nose
      if (LOD >= 2) { for (const x of [6.9, 5.8, 2.6, .2, -2.6, -4.2, -5.6]) seg(x, -.7, x, .7, 'rgba(0,0,0,.2)', .015); seg(7.6, 0, -7.8, 0, 'rgba(0,0,0,.12)', .012); }
      rect(6.25, -.12, 1.05, .24, '#7e8580', .6, .04); if (LOD >= 2) for (let x = 6.35; x < 7.25; x += .18) seg(x, -.1, x, .1, 'rgba(240,240,230,.7)', .025);
      // small things for the close look: anti-collision beacon, blade aerials, formation light strips, static ports, stencils
      if (LOD >= 2) {
        circle(-1.2, 0, .09, glass(-1.2, 0, .09, '#a02018'), .5); for (const x of [2.2, -3.4]) fillPts([[x + .25, -.025], [x - .2, -.04], [x - .2, .04], [x + .25, .025]], '#26282a', .4);
        for (const sd of [-1, 1]) { rect(3.0, sd * .74 - .02, .5, .04, 'rgba(210,230,150,.55)', 0); rect(-6.9, sd * 2.9 - .02, .5, .04, 'rgba(210,230,150,.55)', 0); rect(.35, sd * 8.7 - .03, .35, .06, sd < 0 ? '#c8302a' : '#3aa84a', .4); circle(6.6, sd * .62, .025, '#111', 0); }
        C.save(); C.fillStyle = 'rgba(15,15,12,.55)'; C.font = '600 .13px monospace'; C.textAlign = 'center'; for (const [x, y, r, t] of [[-.9, -2.2, Math.PI / 2, 'NO STEP'], [-.9, 2.2, Math.PI / 2, 'NO STEP'], [-6.9, 2.2, Math.PI / 2, 'NO STEP'], [1.0, -1.25, Math.PI / 2, 'WALK']]) { C.save(); C.translate(x, y); C.rotate(r); C.fillText(t, 0, 0); C.restore(); } C.restore();
      }
      // GAU-8 muzzles in the nose, offset to the left
      circle(8.12, -.12, .2, '#25241f', .6); if (LOD >= 2) for (let k = 0; k < 7; k++) circle(8.12 + Math.cos(k / 7 * TAU) * .11, -.12 + Math.sin(k / 7 * TAU) * .11, .03, '#050505', 0);
    }
    // engines on their pylons, then the fins at the tailplane tips
    for (const sd of [-1, 1]) { rect(-4.5, sd * .55 - .1, 1.6, .2, dk(EU_M, .2), .5); a10Nacelle(sd * 1.55, st); }
    for (const sd of [-1, 1]) { const f = A10.fin(sd); fillPts(f, dk(EU_M, .06)); bevel(f, .04); if (LOD >= 1) seg(-7.4, sd * 2.95, -8.12, sd * 2.95, 'rgba(0,0,0,.4)', .02); }
    // the bubble canopy over the armoured tub
    const cp = []; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; cp.push([4.6 + Math.cos(a) * (Math.cos(a) > 0 ? 1.05 : .95), Math.sin(a) * .48]); }
    path(cp); C.fillStyle = glass(4.55, 0, .7, '#5e7480'); C.fill(); C.lineWidth = px(1); C.strokeStyle = 'rgba(14,12,10,.9)'; C.stroke();
    if (LOD >= 1) { seg(4.05, -.47, 4.05, .47, '#2a2d2a', .06); rect(4.3, -.18, .5, .36, 'rgba(25,25,22,.55)', 0); circle(4.62, 0, .16, 'rgba(40,40,36,.75)', 0);   // frame, seat and the pilot's helmet under the glass
      if (LOD >= 2) { C.beginPath(); C.ellipse(5.0 + L.x * .2, L.y * .25, .45, .1, .2, 0, TAU); C.fillStyle = 'rgba(255,255,255,.35)'; C.fill(); } }
  }
  // ---- Mi-24V Hind -----------------------------------------------------------------------------------------
  const H_BR = '#73603e', H_GR = '#56603a', H_SK = '#8c7c52';
  const HIND = {
    fus: [[8.6, 0], [8.45, -.42], [7.9, -.62], [6.7, -.66], [6.3, -.8], [4.7, -.86], [3.6, -.94], [.2, -.96], [-1.2, -.86], [-2.2, -.6], [-3.2, -.45], [-8.2, -.24], [-8.6, -.2], [-8.6, .2], [-8.2, .24], [-3.2, .45], [-2.2, .6], [-1.2, .86], [.2, .96], [3.6, .94], [4.7, .86], [6.3, .8], [6.7, .66], [7.9, .62], [8.45, .42]],
    wing: sd => [[1.75, sd * .9], [1.55, sd * 3.15], [.35, sd * 3.15], [.1, sd * .9]],
  };
  function hindCamo() { const P = [[H_BR, [[8.7, -1], [6.4, -1], [5.6, .3], [7.2, 1], [8.7, .4]]], [H_GR, [[5.6, -1], [3.2, -1], [2.4, .6], [3.9, 1], [5.4, .5]]], [H_BR, [[2.6, -1], [.1, -1], [-.4, .2], [1.6, 1], [2.9, .1]]],
    [H_GR, [[-.5, -1], [-2.8, -1], [-3.4, .5], [-1.4, 1], [-.2, .1]]], [H_BR, [[-3.6, -1], [-5.4, -1], [-5.9, .6], [-4.1, .6]]], [H_GR, [[-6, -1], [-8.7, -1], [-8.7, .4], [-7.1, .3]]],
    [H_BR, [[1.8, 1.6], [1.8, 3.3], [.1, 3.3], [.1, 2.3]]], [H_BR, [[1.8, -1.2], [1.8, -2.4], [.1, -2.0], [.1, -1.1]]]];
    for (const [c, p] of P) fillPts(p, c, 0); }
  function hindBody() { path(HIND.fus); for (const sd of [-1, 1]) { const w = HIND.wing(sd); C.moveTo(w[0][0], w[0][1]); for (const q of w.slice(1)) C.lineTo(q[0], q[1]); C.closePath(); } C.rect(-7.25, -1.65, .8, 3.3); }
  function hind(st) {
    const rot = st.rot || 0;
    // weapons under the stub wings: UB-32 rocket pods inboard, 9M114 Shturm tubes on the wingtip launchers
    for (const sd of [-1, 1]) for (const y of [1.65, 2.55]) { cylX(-.3, 1.95, sd * y, .21, .21, '#6a6c58', .8); if (LOD >= 1) { circle(1.95, sd * y, .19, '#3c3d33', .6); if (LOD >= 2) for (let k = 0; k < 12; k++) circle(1.95 + Math.cos(k / 12 * TAU) * .12, sd * y + Math.sin(k / 12 * TAU) * .12, .022, '#111', 0); } }
    for (const sd of [-1, 1]) for (const y of [3.12, 3.38]) { cylX(-.25, 1.85, sd * y, .08, .08, '#5f6a46', .7); if (LOD >= 1) circle(1.85, sd * y, .06, '#2a2b22', .4); }
    // airframe: camouflage clipped to the outline, then shape and edges
    hindBody(); C.fillStyle = H_SK; C.fill(); C.save(); hindBody(); C.clip(); hindCamo(); C.restore();
    hindBody(); C.lineWidth = px(1); C.strokeStyle = 'rgba(14,12,10,.85)'; C.stroke();
    { C.save(); path(HIND.fus); C.clip(); const g = C.createLinearGradient(0, -1 * Math.sign(L.y || 1), 0, 1 * Math.sign(L.y || 1)); g.addColorStop(0, 'rgba(255,255,235,.25)'); g.addColorStop(.45, 'rgba(255,255,235,.04)'); g.addColorStop(.75, 'rgba(0,0,0,.1)'); g.addColorStop(1, 'rgba(0,0,0,.42)'); C.fillStyle = g; C.fillRect(-8.7, -1, 17.4, 2); C.restore(); }
    for (const sd of [-1, 1]) bevel(HIND.wing(sd), .05); bevel([[-6.45, -1.65], [-6.45, 1.65], [-7.25, 1.65], [-7.25, -1.65]], .04);
    if (LOD >= 1) {
      // engine nacelles with dust filters at the intakes and IR-suppressing exhausts angled outward
      for (const sd of [-1, 1]) { const y = sd * .52; cylX(-1.4, 3.05, y, .36, .36, lt(H_GR, .04)); circle(3.15, y, .42, dome(3.15, y, .42, '#5f6448', .3)); if (LOD >= 2) for (let k = 0; k < 8; k++) circle(3.15 + Math.cos(k / 8 * TAU) * .26, y + Math.sin(k / 8 * TAU) * .26, .035, 'rgba(10,10,8,.6)', 0);
        C.save(); C.translate(-1.5, y); C.rotate(sd * .55); rect(-.95, -.24, 1.05, .48, '#3d3a32', .8, .06); rect(-.9, -.16, .25, .32, '#151412', 0); blotches(51 + sd, 5, -1.6, -.6, -.6, .6, '#141210', .3, .5, .15, .35); C.restore(); }
      // the oil cooler fan behind the rotor head
      circle(-1.0, 0, .4, '#3a3b31', .8); if (LOD >= 1) for (let k = 0; k < 12; k++) seg(-1.0, 0, -1.0 + Math.cos(k / 12 * TAU) * .36, Math.sin(k / 12 * TAU) * .36, 'rgba(0,0,0,.45)', .025);
      // tandem cockpits: gunner's bubble in the nose, the pilot's stepped canopy behind, flat armoured panels
      const gc = []; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; gc.push([7.55 + Math.cos(a) * (Math.cos(a) > 0 ? .9 : .55), Math.sin(a) * .52]); }
      path(gc); C.fillStyle = glass(7.6, 0, .7, '#58717a'); C.fill(); C.lineWidth = px(1); C.strokeStyle = 'rgba(14,12,10,.9)'; C.stroke();
      const pc = [[6.55, -.6], [5.0, -.66], [4.75, -.5], [4.75, .5], [5.0, .66], [6.55, .6]]; fillPts(pc, glass(5.7, 0, .8, '#56707a'));
      if (LOD >= 1) { for (const x of [7.2, 7.85, 5.75]) seg(x, -.5, x, .5, '#2c2e28', .05); seg(6.55, -.6, 6.55, .6, '#2c2e28', .08); circle(5.65, 0, .18, 'rgba(35,35,30,.75)', 0); circle(7.45, 0, .16, 'rgba(35,35,30,.75)', 0); }
      // nose sensors: the Raduga-Sh guidance pod on the left, the rangefinder fairing on the right, the YakB gun under the chin
      rect(7.55, -.82, .95, .26, '#56584a', .7, .1); circle(8.5, -.69, .1, glass(8.5, -.69, .1, '#304050'), .4); rect(7.7, .58, .65, .2, '#56584a', .6, .08); cylX(8.45, 9.1, -.05, .05, .04, '#2b2b26', .5);
      // tail boom: horizontal stabiliser and the fin with the tail rotor on its left
      rect(-8.75, -.12, .55, .24, dk(H_GR, .1), .8, .05);
      bolts([[3.4, -.85], [2.6, -.88], [1.8, -.9], [3.4, .85], [2.6, .88], [1.8, .9]], .02);
      if (LOD >= 2) { for (const x of [4.6, 3.3, 1.9, .5, -2.4, -4.0, -5.6, -7.0]) seg(x, -.9, x, .9, 'rgba(0,0,0,.18)', .015); }
      // Soviet red stars on the tail boom
      for (const sd of [-1, 1]) { C.save(); C.translate(-5.0, sd * .28); const p = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? .07 : .17, a = -Math.PI / 2 + i * Math.PI / 5; p.push([Math.cos(a) * r, Math.sin(a) * r]); } fillPts(p, '#b8281e', .5, 'rgba(255,255,255,.6)'); C.restore(); }
    }
    // tail rotor on the left of the fin: from above, an edge-on blur along the boom
    { const y = -.42, x = -8.45, t = rot * 3.1; C.save(); C.globalAlpha = .55; rect(x - 1.95, y - .05, 3.9, .1, 'rgba(40,40,36,.35)', 0); for (let k = 0; k < 3; k++) { const c = Math.cos(t + k / 3 * TAU) * 1.95; seg(x, y, x + c, y, 'rgba(25,25,22,.8)', .1); } C.restore(); circle(x, y, .1, '#2c2c26', .5); }
    // main rotor: a faint disc, five blades with motion trails, the hub on top
    const R = 8.65, hx = .55; C.save(); C.translate(hx, 0);
    const dg = C.createRadialGradient(0, 0, .6, 0, 0, R); dg.addColorStop(0, 'rgba(30,30,26,.05)'); dg.addColorStop(.85, 'rgba(30,30,26,.11)'); dg.addColorStop(1, 'rgba(30,30,26,.02)'); C.beginPath(); C.arc(0, 0, R, 0, TAU); C.fillStyle = dg; C.fill();
    const spin = st.spin ?? 1;
    for (let b = 0; b < 5; b++) { const a = rot + b / 5 * TAU;
      if (spin > .05 && LOD >= 1) for (let k = 1; k <= 6; k++) { C.beginPath(); C.moveTo(0, 0); C.arc(0, 0, R, a - k * .07 * spin, a - (k - 1) * .07 * spin); C.closePath(); C.fillStyle = `rgba(30,30,26,${.06 * (1 - k / 7) * spin})`; C.fill(); }
      C.save(); C.rotate(a); const bp = [[.5, -.2], [R - .25, -.29], [R, -.2], [R, .2], [R - .25, .29], [.5, .2]];
      fillPts(bp, `rgba(58,60,52,${1 - .55 * spin})`, .6, `rgba(14,12,10,${.8 - .5 * spin})`); if (LOD >= 1) rect(R - .55, -.29, .5, .58, `rgba(210,200,120,${.8 - .4 * spin})`, 0); C.restore(); }
    circle(0, 0, .55, dome(0, 0, .55, '#4c4e42', .35), 1); if (LOD >= 1) { for (let b = 0; b < 5; b++) { const a = rot + b / 5 * TAU; rect(Math.cos(a) * .55 - .12, Math.sin(a) * .55 - .12, .24, .24, '#2e2f28', .5); } circle(0, 0, .2, '#2a2b25', .5); }
    C.restore();
  }
  // ---- drawing entry point -----------------------------------------------------------------------------------
  const KINDS = { t72: { fn: t72, len: 9.9, alt: 0 }, a10: { fn: a10, len: 17.5, alt: 1 }, hind: { fn: hind, len: 17.6, alt: 1 } };
  function draw(ctx, kind, o) {
    const K = KINDS[kind]; C = ctx; S = o.s; LOD = o.lod ?? (S < 9 ? 0 : S < 30 ? 1 : 2);
    if (o.shadow !== false) {   // ground shadow: offset away from the light (further for aircraft, which fly)
      const off = K.alt ? 9 : .35; ctx.save(); ctx.translate(o.x - LIGHT.x * off * S, o.y - LIGHT.y * off * S); ctx.rotate(o.ang); ctx.scale(S, S); ctx.globalAlpha = K.alt ? .22 : .38; const L0 = LOD; LOD = 0;
      const dark = { fill: () => { ctx.fillStyle = '#0c0d08'; ctx.fill(); } }; ctx.fillStyle = '#0c0d08';
      if (kind === 't72') { ctx.beginPath(); ctx.roundRect(-4.2, -1.85, 7.6, 3.7, .3); ctx.fill(); ctx.save(); ctx.translate(.35, 0); ctx.rotate(o.turAng || 0); ctx.fillRect(.8, -.16, 4.9, .32); ctx.restore(); }
      else if (kind === 'a10') { a10Body(); dark.fill(); } else { hindBody(); dark.fill(); ctx.globalAlpha = .08; ctx.beginPath(); ctx.arc(.55, 0, 8.65, 0, TAU); ctx.fill(); }
      LOD = L0; ctx.restore();
    }
    ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.ang); ctx.scale(S, S);
    L = { x: LIGHT.x * Math.cos(o.ang) + LIGHT.y * Math.sin(o.ang), y: -LIGHT.x * Math.sin(o.ang) + LIGHT.y * Math.cos(o.ang) };
    K.fn(Object.assign({ wa: o.ang }, o)); ctx.restore();
  }
  return { draw, KINDS, lodFor: s => s < 9 ? 0 : s < 30 ? 1 : 2 };
})();
if (typeof module !== 'undefined') module.exports = HD;
