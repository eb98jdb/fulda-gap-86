// ---------------------------------------------------------------------------
// MOVING PARTS (23 Dec 2026, James: "Do all graphics and animation fixes"): main and tail rotors, propellers, doors and
// ramps, swing wings, radars. All of it is drawing: it reads the battle and never changes it, and never uses the dice.
// ---------------------------------------------------------------------------
// ------------------------------ rotors ------------------------------
/* Art pixels at 2.9 to the metre, from the middle of the picture, nose to the right. main: [how far ahead, radius, turn];
   tail: [x, y, radius, blades], y negative on the left side; a tail rotor stands upright, so from above it is a line that
   grows and shrinks. The shafts stand where BEND (02za_true.js) puts them on the model. w: how wide a blade is. The Gazelle's tail fan is hidden inside its fin. */
/* n blades; main: place, radius, and which way it turns seen from above (1 clockwise). American and Westland rotors go anticlockwise, French and Mil ones clockwise;
   the Chinook's front rotor goes anticlockwise and its rear one the other way (30 Dec, sources in the air research report) */
const ROTORS = {
  huey: { n: 2, main: [[8.4, 21.2, -1]], tail: [-17.7, -1.1, 3.8, 2], w: 1.4, dark: 1 },
  apache: { n: 2, main: [[5.5, 19.4, -1]], tail: [-18.1, .9, 3.8, 2], w: 1.6, dark: 1 },
  ah64: { n: 4, main: [[5.8, 21.2, -1]], tail: [-20.4, -1.1, 4, 4], w: 1.2 },
  uh60: { n: 4, main: [[7.5, 23.7, -1]], tail: [-21.2, 1.1, 4.9, 4], w: 1.2 },
  mh6: { n: 5, main: [[4.5, 12, -1]], tail: [-10.3, -.9, 2.1, 2], w: .5 },
  hh53: { n: 6, main: [[HH_M * 2.9, 31.9, -1]], tail: [(HH_M - 13.1) * 2.9, -1.05 * 2.9, 7.08, 4], w: 1.7, hub: 1.7 },   // the rescue Jolly, 02zdc_hh53.js
  ch53: { n: 7, main: [[12.8, 34.9, -1]], tail: [-31, -1.9, 8.85, 4], w: 1.6, hub: 1.6 },
  chinook: { n: 3, main: [[17, 26.5, -1], [-17, 26.5, 1]], w: 1.6, hub: 1.2 },
  gazelle: { n: 3, main: [[5.65, 15.2, 1]], w: .8 },
  lynx: { n: 4, main: [[4.65, 18.6, -1]], tail: [-17.3, -1.2, 3.4, 4], w: 1.15, dark: 1, hub: 1 },
  kiowa: { n: 4, main: [[KIO_M * 2.9, 15.47, -1]], tail: [(KIO_M - 6.31) * 2.9, -1, 2.4, 2], w: .75, dark: 1, hub: .7 },   // 02zdb_kiowa.js
  puma: { n: 4, main: [[7.55, 21.8, 1]], tail: [-18.95, 1.4, 4.4, 5], w: 1.35, dark: 1, hub: 1.1 },
  sh2: { n: 4, main: [[7.29, 19.39, -1]], tail: [-16.24, -.99, 3.56, 4], w: 1.1, hub: 1 },   // 02wzc_subs.js
  hind: { n: 5, main: [[0, 25, 1]], tail: [-26.6, -1.2, 5.7, 3], w: 1.4, dark: 1, hub: 1.2 },
  v80: { n: 3, main: [[3.25, 21, 1], [3.25, 21, -1]], w: 1.5, dark: 1, hub: 1.1 },   // two rotors on one mast, turning opposite ways: no tail rotor
  hip: { n: 5, main: [[11.9, 30.9, 1]], tail: [-24.8, 1.3, 5.7, 3], w: 1.4, dark: 1, hub: 1.3 },
  mi26: { n: 8, main: [[13.9, 46.4, 1]], tail: [-44.7, 1.6, 11, 5], w: 2, dark: 1, hub: 2 },
};
/* could any of this show? Close up, only the part of the map on the screen is drawn. Art pixels, r all round */
const inShot = (c, x, y, r) => { const V = HD.cur; return !V || c !== V.cx || (x + r > V.x0 && y + r > V.y0 && x - r < V.x0 + V.w && y - r < V.y0 + V.h); };
/* one blade, as wide as it should be close up; from far off a single line of pixels */
function rotorBlade(c, x, y, a, r0, r1, w, col) {
  const ca = Math.cos(a), sa = Math.sin(a), T = HD.d > 4 ? 5 : HD.d > 2 ? 3 : 2, n = c === HD.c ? Math.max(1, Math.ceil(w * HD.d / T - .2)) : 1, W = w - T / HD.d;   // a close-up line is T fine pixels thick: side by side, not on top of each other
  for (let i = 0; i < n; i++) { const o = n > 1 ? (i / (n - 1) - .5) * Math.max(.25, W) : 0; pline(c, x + ca * r0 - sa * o, y + sa * r0 + ca * o, x + ca * r1 - sa * o, y + sa * r1 + ca * o, col); }
}
/* the Sentry's radar dome goes round every ten seconds: the black dish with its white band is drawn over the still one. DOME: how far behind the middle, and its radius, in art pixels */
const DOME = [-8.95, 7];
function drawDome(c, a) {
  const u = AIR_UP.e3 || 1, r = DOME[1] * u, x = a.x / 2 + Math.cos(a.ang) * DOME[0] * u, y = a.y / 2 + Math.sin(a.ang) * DOME[0] * u; if (!inShot(c, x, y, r + 2)) return;
  c.save(); c.translate(x, y); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip(); c.fillStyle = '#2b2d31'; c.fillRect(-r, -r, r * 2, r * 2);
  c.rotate(a.ang + a.dome); c.fillStyle = '#e4e6e4'; c.fillRect(-r, -r * .17, r * 2, r * .34); c.fillStyle = 'rgba(40,42,46,.5)'; c.fillRect(-r, -r * .17, r * 2, r * .03); c.fillRect(-r, r * .14, r * 2, r * .03); c.fillStyle = '#969a9e'; c.fillRect(-r * .12, -r * .12, r * .24, r * .24); c.rotate(-a.ang - a.dome);
  c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = r * .1; c.beginPath(); c.arc(0, 0, r * .93, 3.3, 4.6); c.stroke(); c.strokeStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.arc(0, 0, r * .95, .1, 1.6); c.stroke(); c.restore();   /* light from the upper left */
}
function drawRotors(c, k, x, y, ang, rot) {
  const R = ROTORS[k]; if (!R || !inShot(c, x, y, R.main[0][1] + 42)) return; const ca = Math.cos(ang), sa = Math.sin(ang), fine = c === HD.c, blade = R.dark ? `rgba(24,22,18,${fine ? .88 : .62})` : `rgba(150,150,138,${fine ? .76 : .46})`, blur = R.dark ? 'rgba(24,22,18,.2)' : 'rgba(150,150,138,.17)';
  if (R.tail) {   /* upright and side-on: each blade shows only as far as it reaches fore and aft */
    const [tx, ty, r, n] = R.tail, X = x + ca * tx - sa * ty, Y = y + sa * tx + ca * ty; pline(c, X - ca * r, Y - sa * r, X + ca * r, Y + sa * r, 'rgba(30,30,24,.3)');
    for (let i = 0; i < n; i++) { const p = Math.cos(rot * 1.7 + i * TAU / n) * r; rotorBlade(c, X, Y, ang, 0, p, .5, 'rgba(24,24,20,.9)'); if (fine && Math.abs(p) > r * .5) pline(c, X + ca * p * .86, Y + sa * p * .86, X + ca * p, Y + sa * p, 'rgba(214,176,60,.9)'); }
    if (fine) { c.fillStyle = '#6c6e66'; hdDot(c, X - .5, Y - .5, 1); }
  }
  for (const [o, r, dir] of R.main) {
    const rx = x + ca * o, ry = y + sa * o, a0 = rot * dir, hub = R.hub || .8; c.fillStyle = 'rgba(30,30,24,.11)'; c.beginPath(); c.arc(rx, ry, r, 0, TAU); c.fill();
    for (let i = 0; i < R.n; i++) {
      const a = a0 + i * TAU / R.n; if (fine) for (const b of [.05, .1, .15]) pline(c, rx + Math.cos(a - b * dir) * r * .3, ry + Math.sin(a - b * dir) * r * .3, rx + Math.cos(a - b * dir) * r, ry + Math.sin(a - b * dir) * r, blur);
      rotorBlade(c, rx, ry, a, 0, r, R.w, blade); if (fine) { rotorBlade(c, rx, ry, a, r * .97, r, R.w, 'rgba(214,176,60,.6)'); rotorBlade(c, rx, ry, a, 0, hub * 2.2, Math.min(.75, R.w), 'rgba(96,98,92,.95)'); }
    }
    if (fine) { c.fillStyle = '#2c2d29'; hdDisc(c, rx, ry, hub); c.fillStyle = '#7c7e74'; hdDisc(c, rx - .2, ry - .2, hub * .5); } else { c.fillStyle = '#4a4a42'; fleck(c, rx - 1, ry - 1, 2, 2); }
  }
}
// ------------------------------ propellers ------------------------------
/* a propeller seen edge-on, across the way the aircraft points: each pair of blades goes long and short as it comes round */
function edgeProp(c, x, y, ang, r, ph, pairs = 2) {
  const s = Math.sin(ang), co = Math.cos(ang); pline(c, x + s * r, y - co * r, x - s * r, y + co * r, 'rgba(190,190,178,.22)');
  for (let k = 0; k < pairs; k++) { const L = r * Math.cos(ph + k * Math.PI / pairs); pline(c, x + s * L, y - co * L, x - s * L, y + co * L, 'rgba(24,24,20,.85)'); if (c === HD.c && Math.abs(L) > r * .6) for (const q of [-1, 1]) pline(c, x + s * L * q, y - co * L * q, x + s * L * q * .88, y - co * L * q * .88, 'rgba(214,176,60,.85)'); }
}
/* the Bear: four engines, each with two four-bladed propellers turning opposite ways */
const BEAR_ENG = [[11.9, 6.7], [8.2, 13.1]].map(q => q.map(v => v * BEAR_M));
function bearProps(c, a) {
  const X = a.x / 2, Y = a.y / 2, ca = Math.cos(a.ang), sa = Math.sin(a.ang);
  for (const [ex, ey] of BEAR_ENG) for (const s of [-1, 1]) for (const d of [0, 1]) { const [bx, y] = bent('tu95', ex, ey * s), x = bx + d * 1.25 * AIR_UP.tu95, ph = (G.t * 19 + ex + s) * (d ? -1 : 1) + d * .7; edgeProp(c, X + ca * x - sa * y, Y + sa * x + ca * y, a.ang, 2.8 * BEAR_M * AIR_UP.tu95, ph, 2); }
}
// ------------------------------ swing wings ------------------------------
/* the F-111 comes in with its wings swept back, brings them forward to aim and drop, and sweeps them again to run for home */
const F111_SETS = [['f111a', 0], ['f111b', .28], ['f111', .55], ['f111c', .8], ['f111d', 1]];
function f111Sweep(p) { return p === undefined ? .55 : clamp(p < 0 ? (-p - 260) / 420 : (p - 160) / 420, .28, 1); }
function f111Set(a) { if (a.k !== 'f111') return SPR.f111; const w = f111Sweep(a.p); let b = F111_SETS[2]; for (const s of F111_SETS) if (Math.abs(s[1] - w) < Math.abs(b[1] - w)) b = s; return SPR[b[0]]; }
// ------------------------------ doors and ramps ------------------------------
/* Each is a small block model of its own, made at four stages from shut to open and laid under the aircraft, so whatever is above
   hides it as it should. `men` lies on top: the open doorway and the crewman leaning out of it. Measured as the aircraft's own model */
const DOOR_N = 4, doorAir = (w, h, size, of) => new Air(w, h, 9, 99, 1, size).bend(of);
const cleats = (c, step = 1.2) => (x) => ((x % step) + step) % step < .3 ? cdark(c, .3) : c;
/* a ramp let down behind, from x back over l, hw half wide */
const rampModel = (of, w, h, size, x, l, hw, col) => k => { const A = doorAir(w, h, size, of), L = l * k; if (k > .05) { A.box(x - L, x + 2, -hw, hw, .3, .8, cleats(col)); for (const s of [-1, 1]) A.box(x - L, x + 2, s * hw - .25, s * hw + .25, .3, 1.2, cdark(col, .25)); A.box(x - L, x - L + .6, -hw, hw, .3, .7, AIRC.dk); } return A.V; };
/* two shells hinged at the sides that swing out, with a short ramp between them */
const shellModel = (of, w, h, size, x, l, hw, col, ramp) => k => {
  const A = doorAir(w, h, size, of), a = k * .62, r = ramp * k; if (k > .05) { A.box(x - r, x + 2, -hw * .8, hw * .8, .3, .8, cleats(rgba(88, 92, 82)));
    for (const s of [-1, 1]) { const ux = -Math.cos(a), uy = s * Math.sin(a), nx = -uy * s, ny = ux * s; A.fill(x - l - 1, x + l, s > 0 ? 0 : -hw - l, s > 0 ? hw + l : 0, 1, 6.5, (X, Y, Z) => { const dx = X - x, dy = Y - s * hw, t = dx * ux + dy * uy, q = (dx * nx + dy * ny) + Math.sin(clamp(t / l, 0, 1) * Math.PI) * l * .08; return t >= 0 && t <= l && Math.abs(q) < 1.3 * (1 - .45 * t / l) && Z < 6.5 - t / l * 2.5; }, (X, Y, Z) => Z > 5.6 ? clight(col, .1) : col); } }
  return A.V;
};
/* side doors slid back along the body, both sides */
const slideModel = (of, w, h, size, x0, l, y, col) => k => { const A = doorAir(w, h, size, of); if (k > .05) for (const s of [-1, 1]) A.box(x0 - l * k, x0 - l * k + l, s * y, s * (y + .55), 1.4, 5.2, (X) => { const q = (X - x0 + l * k) / l; return q > .3 && q < .5 || q > .56 && q < .76 ? AIRC.glass : col; }); return A.V; };
const slotModel = (of, w, h, size, x0, x1, y, man) => k => {
  const A = doorAir(w, h, size, of); if (k < .3) return A.V; for (const s of [-1, 1]) { A.box(lerp(x1, x0, k), x1, s * (y - .75), s * y, 5, 5.4, AIRC.black); if (man && k > .6) airGunner(A, x0 + 1.4, y, s, man !== 'medic'); } return A.V;
};
const DOORS = {
  huey: { under: slideModel('huey', 34, 20, 1.12, -.4, 4.2, 3.25, rgba(86, 94, 62)), over: slotModel('huey', 34, 20, 1.12, 2.6, 5.4, 3.4, false) },
  hueyMed: { under: slideModel('huey', 34, 20, 1.12, -.4, 4.2, 3.25, rgba(86, 94, 62)), over: slotModel('huey', 34, 20, 1.12, -1, 4.8, 3.4, 'medic') },   // unarmed
  uh60: { under: slideModel('uh60', 38, 22, 1.26, .4, 4.4, 2.65, rgba(80, 90, 60)), over: slotModel('uh60', 38, 22, 1.26, -.2, 4.8, 2.75, true) },
  lynx: { under: slideModel('lynx', 44, 26, 1, 5.8, 4.2, 2.85, rgba(70, 84, 52)), over: slotModel('lynx', 44, 26, 1, 5.8, 10, 3, true) },
  puma: { under: slideModel('puma', 56, 32, 1, 1.4, 6.6, 3.5, rgba(70, 82, 64)), over: slotModel('puma', 56, 32, 1, 1.6, 7.6, 3.6, true) },
  chinook: { under: rampModel('chinook', 70, 18, 1, -22, 9, 2.4, rgba(78, 84, 66)) },
  hh53: { under: rampModel('hh53', 24, 5, VX_PPM, HH_M - 8, 3, 1, rgba(76, 86, 66)) },   // drawn in metres
  ch53: { under: rampModel('ch53', 56, 16, 1.67, -5, 7.4, 2.2, rgba(96, 104, 94)) },
  hip: { under: shellModel('hip', 42, 22, 1.36, -5, 4.4, 2.1, rgba(120, 124, 80), 3) },
  mi26: { under: shellModel('mi26', 88, 40, 1, -14, 9, 4.6, rgba(108, 118, 74), 15) },
  c130: { under: rampModel('c130', 62, 18, 1, -10, 14, 3.4, rgba(96, 102, 92)) },
  an12: { under: rampModel('an12', 62, 18, 1, -10, 14, 3.4, rgba(128, 134, 128)) },
  c141: { under: shellModel('c141', 76, 24, 1, -15, 10, 2.5, rgba(66, 78, 58), 13) },
};
DOORS.mc130 = DOORS.c130;
function doorSets(k) { const D = DOORS[k]; if (!D.set) { D.set = {}; for (const q of ['under', 'over']) if (D[q]) D.set[q] = vxSet(p => D[q](Math.round(p * DOOR_N) / (DOOR_N - 1)), DOOR_N, { soft: 0, shadowA: 60 }); } return D.set; }
/* should it be open now? Helicopters: down low over the place they came for. Transports: on the run in, until the last man is out */
function doorWant(k, a) {
  if (a.def) return a.zt < 16;
  if (k === 'c130' || k === 'c141' || k === 'mc130') return a.skyhook ? dist(a.x, a.y, a.tx ?? a.skyhook.x, a.ty ?? a.skyhook.y) < 420 : a.k === 'c130' && a.p > -620 && a.p < 420;
  if (k === 'an12') return a.k === 'an12' && !a.pastDZ && dist(a.x, a.y, a.tx, a.ty) < 560;
  if (k === 'lynx') return a.z < 17 && (a.st === 'land' || a.st === 'fetch' || a.st === 'wait');
  return a.z < 34 && a.st !== 'deck' && a.st !== 'lift' && a.st !== 'land' && !a.howLift;
}
const DOOR_K = new WeakMap();
function doorFrame(k, a) {
  if (!DOORS[k]) return 0; let M = DOOR_K.get(a); if (!M) DOOR_K.set(a, M = { k: 0, t: G.t }); const dt = clamp(G.t - M.t, 0, .25); M.t = G.t; M.k = clamp(M.k + (doorWant(k, a) ? dt : -dt) * 1.5, 0, 1); return Math.round(M.k * (DOOR_N - 1));
}
function drawDoors(c, k, a, x, y, over, f) { if (!f) return; const S = doorSets(k)[over ? 'over' : 'under']; if (S) drawRot(c, S, x, y, a.ang, f); }
/* how far up the screen something that hovers is drawn above the spot it is over */
const airLift = a => AIR_HELI[a.k] ? (a.z || 0) * .3 : 0;
// ------------------------------ falling aircraft ------------------------------
/* A shot-down aircraft and every piece torn off it is its own block model, turned over as it falls so its side and its belly show.
   The model is cut the way planeBreakUp cut the picture (rectangles in art pixels, measured from the picture's middle). It is
   made over several frames, and until then drawDowned shows the old level picture. */
const FALLS = new WeakMap(), FALL_N = 20;
/* the same blocks cut in half each way */
function voxHalve(V) {
  const { nx, ny, nz, c } = V, b = new Uint32Array(nx * ny * nz * 8); for (let k = 0; k < nz * 2; k++) for (let j = 0; j < ny * 2; j++) { const o = (k * ny * 2 + j) * nx * 2, q = ((k >> 1) * ny + (j >> 1)) * nx; for (let i = 0; i < nx; i++) b[o + i * 2] = b[o + i * 2 + 1] = c[q + i]; }
  return Object.assign(Object.create(Object.getPrototypeOf(V)), V, { nx: nx * 2, ny: ny * 2, nz: nz * 2, b, q: null });
}
/* what is left of it on the ground: its own model, burnt out, with the wings snapped off short. The big ones (a Bear is eleven million blocks) are burnt in blocks
   twice the size, which takes an eighth of the time and can't be told from the rest */
function planeRuin(a) {
  const S = SPR[a.spr] || SPR[a.k]; if (!S || !S.vox || !S.make) return SPR.bmp.wreck; if (S.burnt) return S.burnt;
  /* how far it reaches, from the whole aircraft's box and the room vxRuin leaves round it: a wreck made only to be measured cost as much as the wreck */
  const M = vxSized(S.make), far = (o, n) => Math.max(1.2 - o, o - 1.2 + Math.ceil(n + 2.4 / VX_RES - 1e-6) * VX_RES), ext = Math.hypot(far(M.x0, M.nx), far(M.y0, M.ny));
  const R = S.burnt = ruinSet(() => { const V = S.make(0), w = V.ny * VX_RES / 2; voxCut(V, -99, 99, w * .56, 99); voxCut(V, -99, 99, -99, -w * .36); return V; }, { kind: 'plane' }, { soft: 1, ext });
  if (airUp(a) > 1.5) { const make = R.make; R.make = p => { const was = VX_RES, late = VX_LATE; let V; VX_RES = was * 2; VX_LATE = false; try { V = make(p); V.c; } finally { VX_RES = was; VX_LATE = late; } return voxHalve(V); }; }
  return R;
}
function voxPart(V, x0, x1, y0, y1, z0 = 0, z1 = 1e9) {   // the blocks inside, as a model about the middle of the box
  const r = VX_RES, i0 = Math.max(0, Math.round((x0 - V.x0) / r)), i1 = Math.min(V.nx, Math.round((x1 - V.x0) / r)), j0 = Math.max(0, Math.round((y0 - V.y0) / r)), j1 = Math.min(V.ny, Math.round((y1 - V.y0) / r)), nx = i1 - i0, ny = j1 - j0; if (nx < 1 || ny < 1) return null;
  const C = V.c, P = { x0: V.x0 + i0 * r - (x0 + x1) / 2, y0: V.y0 + j0 * r - (y0 + y1) / 2, nx, ny, nz: V.nz, c: new Uint32Array(nx * ny * V.nz) }; let n = 0;
  for (let k = 0; k < V.nz; k++) if ((k + .5) * r >= z0 && (k + .5) * r < z1) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const c = C[(k * V.ny + j + j0) * V.nx + i + i0]; if (c) { P.c[(k * ny + j) * nx + i] = c; n++; } } return n ? P : null;
}
function voxCut(V, x0, x1, y0, y1, z0 = 0) {   // the same blocks taken out of it
  const r = VX_RES, C = V.c; let i0 = 0, i1 = V.nx; while (i0 < i1 && V.x0 + (i0 + .5) * r < x0) i0++; while (i1 > i0 && V.x0 + (i1 - .5) * r > x1) i1--;
  for (let k = Math.round(z0 / r); k < V.nz; k++) for (let j = 0; j < V.ny; j++) { const y = V.y0 + (j + .5) * r; if (y < y0 || y > y1) continue; const o = (k * V.ny + j) * V.nx; for (let i = i0; i < i1; i++) C[o + i] = 0; }
}
/* scraps the cut left hanging in the air go: only the biggest connected part, seen from above, is kept */
function voxTidy(V) {
  const { nx, ny, nz, c } = V, n = nx * ny, id = new Int32Array(n), top = new Uint8Array(n), st = []; for (let k = 0; k < nz; k++) for (let o = 0; o < n; o++) if (c[k * n + o]) top[o] = 1;
  let best = 0, big = 0, q = 0; for (let o = 0; o < n; o++) if (top[o] && !id[o]) { q++; let m = 0; st.push(o); id[o] = q; while (st.length) { const p = st.pop(), i = p % nx; m++; for (const e of [i ? p - 1 : -1, i < nx - 1 ? p + 1 : -1, p - nx, p + nx]) if (e >= 0 && e < n && top[e] && !id[e]) { id[e] = q; st.push(e); } } if (m > big) { big = m; best = q; } }
  if (q > 1) for (let o = 0; o < n; o++) if (id[o] !== best) for (let k = 0; k < nz; k++) c[k * n + o] = 0; return V;
}
/* the middle of what is there, up and down: it turns about that */
function* skinned(V) { const K = yield* vxSkinning(V); let s = 0; for (let i = 2; i < K.X.length; i += 3) s += K.X[i]; K.cz = Math.round(s / Math.max(1, K.X.length / 3)); return K; }
function fallModel(a, art) {
  const S = SPR[a.spr] || SPR[a.k]; if (!S || !S.vox || !S.make) return null;
  let F = FALLS.get(a); if (!F) { FALLS.set(a, F = { ready: false, at: ANIM.frame, body: null, bits: [] }); F.gen = fallMaking(F, a, art, S); return null; } if (F.ready || F.at === ANIM.frame) return F.ready ? F : null; F.at = ANIM.frame;   /* a little for each picture drawn */
  const t0 = performance.now(), end = HD.live ? t0 + 4 : Infinity; let q; do q = F.gen.next(); while (!q.done && performance.now() < end); PICS.made(t0); if (q.done) { F.ready = true; F.gen = null; }
  return F.ready ? F : null;
}
function* fallMaking(F, a, art, S) {
  const m = v => v / VX_PPM, W = art.width, size = (...n) => Math.ceil(Math.hypot(...n) * VX_RES * VX_PPM) + 6, V = S.make(0); yield; F.S = size(V.nx, V.ny);
  for (const p of a.pieces || []) { const q = p.rc, dome = a.domeOff ? m(11) * AIR_UP.e3 : 0, X0 = m(q.x0 - W / 2), X1 = m(q.x1 - W / 2), P = voxPart(V, X0, X1, m(q.y0), m(q.y1), dome); yield; if (P) { voxTidy(P); yield; F.bits.push({ K: yield* skinned(P), pic: [], S: size(P.nx, P.ny, P.nz) }); voxCut(V, X0, X1, m(q.y0), m(q.y1), dome); } else F.bits.push(null); yield; }
  voxTidy(V); yield; F.body = { K: yield* skinned(V), pic: [], S: F.S };
}
/* one part turned over by `turn` (end over end when `over`) at a heading: its picture and its shadow */
function fallPic(P, turn, ang, over, D) {
  const n = ((Math.round(turn / TAU * FALL_N) % FALL_N) + FALL_N) % FALL_N, h = ((Math.round(ang / TAU * 16) % 16) + 16) % 16, key = `${n}|${D}`; let e = P.pic[key];
  if (!e || Math.abs(angD(e.h / 16 * TAU, ang)) > .7) {
    if (P.last && PICS.full()) return P.last; const t0 = performance.now();   /* this frame has made enough: the last picture again */
    const B = P.base = P.base && P.base.n === n ? P.base : { n, B: (over ? vxTip : vxRoll)(P.K, n / FALL_N * TAU, .05) }, S = P.S, f = vxFrame(B.B, h / 16 * TAU, S * D, VX_PPM * D, rgba(8, 10, 6, 95)).map(p => p.canvas ? p.canvas() : p); e = P.pic[key] = { h, f }; PICS.made(t0);
  }
  return (P.last = e);
}
function drawFallPart(c, P, x, y, ang, turn, over, sc, shadow) {
  const D = c === HD.c ? HD.d > 4 ? 3 : Math.min(2, HD.d) : 1, e = fallPic(P, turn, ang, over, D), S = P.S; c.save(); c.translate(x, y); c.rotate(angD(e.h / 16 * TAU, ang)); c.scale(sc, sc); c.drawImage(e.f[shadow ? 1 : 0], -S / 2, -S / 2, S, S); c.restore();
}
