// ---------------------------------------------------------------------------
// FX: pixel particle system — fireballs, billowing smoke, debris, embers,
// sparks, shockwaves, tracers, craters.
// ---------------------------------------------------------------------------
const CRATER_C = [[26, 20, 14, .85], [40, 30, 20, .8], [110, 90, 62, .75], [80, 64, 44, .7], [22, 18, 14, .38]].map(c => [c[0] / 255, c[1] / 255, c[2] / 255, c[3]]);
const SCORCH_C = [[16, 12, 10, .45], [40, 30, 22, .35]].map(c => [c[0] / 255, c[1] / 255, c[2] / 255, c[3]]);
const RAMP = {
  fire: ['#fffdf0', '#fff3a8', '#ffd84a', '#ffaa28', '#f2741c', '#d24418', '#9e2c18', '#5e2014'],
  smoke: ['#5a4a3c', '#463a30', '#3a312a', '#2e2824', '#3a3632', '#4a4642', '#5c5852', '#6e6a64'],
  smokeO: ['#1a1715', '#24201d', '#2e2a27', '#393532', '#484441', '#5a5652', '#6a6662'],   // burning fuel oil
  smokeL: ['#8a847a', '#9a958c', '#aaa59c', '#b8b4ac', '#c4c0b8'],
  dust: ['#b9a476', '#a8936a', '#957f5a', '#82704e', '#706148'],
  dirt: ['#6a5236', '#54412b', '#3e3020'],
  spark: ['#ffffff', '#fff3a8', '#ffd84a', '#ff9a28'],
  ember: ['#fff0a0', '#ffc040', '#ff8020', '#c04010', '#5a2010', '#2a1810'],
  metal: ['#2a2a24', '#3e3c34', '#1a1814'],
  gun: ['#d0ccc0', '#b0aca4', '#908c84', '#77736c'],
  smokeR: ['#f07a6a', '#d85a4a', '#b8483c', '#8a3a32'],
  green: ['#8ae070', '#6ac850', '#58a844', '#4a8a3a'],
  smokeW: ['#ecece6', '#e0e0da', '#d2d2cb', '#c4c4bc', '#b4b4ac'],
};
const BLOB = {};
const LIGHTSPR = {};
const cdarkStr = h => h === '#ffe080' || h === '#ff9030' ? '#8a3a10' : '#14120e';
function buildLights() {
  GFX.cone = null;   /* made again when next needed, so a graphics reset cannot leave the headlights blank */
  for (const [name, col] of [['warm', [255, 150, 60]], ['hot', [255, 226, 150]], ['cold', [170, 190, 255]]]) {
    LIGHTSPR[name] = [];
    for (let r = 2; r <= 56; r += 2) {
      const S = r * 2, pm = new PM(S, S);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const d = Math.hypot(x + .5 - r, (y + .5 - r) * 1.12) / r; if (d >= 1) continue;
        const a = (1 - d * d) ** 2.2 * .84;   /* falls away smoothly; a fine dither between steps keeps it pixel art */
        pm.d[y * S + x] = rgba(col[0], col[1], col[2], Math.min(255, Math.floor(a * 20 + bayer(x, y)) / 20 * 255));
      }
      const cv = pm.canvas(); cv.soft = true; LIGHTSPR[name].push(cv);   /* soft: smoothed, not stepped, when enlarged */
    }
  }
}
function buildBlobs() {   /* the puffs themselves are shaped and coloured in 06i_gfx.js */
  const F = RAMP.fire, all = new Set(); for (const k in RAMP) RAMP[k].forEach(c => all.add(c)); all.add('#ffffff');
  for (const h of all) { const i = F.indexOf(h); BLOB[h] = puffSheet(hexc(h), i > 0 ? hexc(F[i - 1]) : null, i >= 0 || h === '#ffffff'); }
}
const fxParticle = () => ({ k: '', x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, life: 1, delay: 0, layer: 1, drag: 0, g: 0, ramp: null, r0: 0, r1: 0, ri: 0, rs: 0, a: null, fadeIn: false,
  s: 0, rot: 0, spin: 0, len: 0, col: null, col2: null, wheel: false, big: false, burn: 0, bt: 0, hot: 0, stamped: false, trail: 0, tt: 0, trailRamp: null, ember: false, x2: 0, y2: 0 });
/* tracer colours (James, 18 Dec): NATO tracer burns red and Warsaw Pact tracer green, as they did in 1986, with a
   little variation within each side. The shade cycles in order rather than by dice, so the game's random numbers
   (and every replay) are unchanged. Main guns and cannon get a paler, brighter shade of their side's colour. */
const TRC = { n: 0, nato: ['#ff4630', '#ff6242', '#ff3a26', '#ff7650'], sov: ['#6aff4a', '#8cff6c', '#52e83e', '#a2ff88'] };
const trN = () => TRC.nato[TRC.n++ & 3], trS = () => TRC.sov[TRC.n++ & 3], trNB = () => '#ffb4a0', trSB = () => '#c8ffb4';
const fxRand = mulberry(86);   // visual-only randomness that must never touch the gameplay stream (see FX.blob)
const FX = {
  P: [], L: [], MAX: 1800, decal: null, dctx: null,
  cap() { return QUAL.lv >= 3 ? 1000 : QUAL.lv >= 2 ? 1400 : this.MAX; },   // a device that is already struggling keeps fewer puffs in the air
  /* frame-rate review (1 Dec): the decal layer starts as a copy of the terrain, so each frame draws one ground image instead of
     the terrain and then the decals over it (one full-size draw saved every frame). Craters, scorch marks, wrecks and burnt
     trees are drawn straight onto it as before */
  init() { this.decal = mkCanvas(PW, PH); this.dctx = this.decal.getContext('2d'); this.P = []; this.ground(); },
  clear() { HD.clean(); this.P.length = 0; this.L.length = 0; if (this.dctx) { this.dctx.clearRect(0, 0, PW, PH); this.ground(); } },
  ground() {
    this.hasGround = false; const T = typeof TERRAIN !== 'undefined' && TERRAIN.canvas; if (!this.dctx || !T || T.width !== this.decal.width || T.height !== this.decal.height) return;
    const c = this.dctx; c.save(); c.globalAlpha = 1; c.globalCompositeOperation = 'destination-over'; c.drawImage(T, 0, 0); c.restore(); this.hasGround = true;
  },
  add(o) {
    /* every particle is built with the same fields in the same order, so the engine can update them in place: before,
       each puff had its own shape and every position update allocated memory (most of the game's garbage, frame-rate review 1 Dec) */
    return this.push(Object.assign(fxParticle(), o));
  },
  push(p) {
    p.t = 0; p.z = p.z || 0; p.vx = p.vx || 0; p.vy = p.vy || 0; p.vz = p.vz || 0; p.delay = p.delay || 0; p.layer = p.layer ?? 1;
    if (this.P.length >= this.cap()) {   // full: the oldest non-essential smoke puff gives up its slot (in place: no shuffling the array)
      const i = this.P.findIndex(q => q.k === 'b' && q.ramp !== RAMP.fire); if (i < 0) return null; this.P[i] = p; return p;
    }
    this.P.push(p); return p;
  },
  light(x, y, r, life, kind = 'warm', a = 1, z = 0) { if (this.L.length < 160) this.L.push({ x, y, z, r, life, t: 0, kind, a }); },
  drawLights(c, boost = 0) {
    c.globalCompositeOperation = 'lighter';
    for (const l of this.L) {
      const f = l.t / l.life, r = clamp(Math.round(l.r / 2 / 2) * 2, 2, 56), img = LIGHTSPR[l.kind][r / 2 - 1];
      c.globalAlpha = clamp(l.a * Math.pow(1 - f, 1.4) * (.32 + boost * 1.9), 0, 1);
      if (c === HD.c) c.drawImage(img, hdSnap(l.x / 2 - r), hdSnap((l.y - l.z) / 2 - r)); else c.drawImage(img, Math.round(l.x / 2 - r), Math.round((l.y - l.z) / 2 - r));
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  },
  /* thinning smoke when the pool is busy draws from its own generator: it used Math.random, so how many particles were on screen
     reshuffled the battle's dice and a purely visual change moved the golden replays (tracer review, 20 Dec) */
  blob(x, y, ramp, r0, r1, life, o = {}) { const n = this.P.length, M = this.cap(); if (n > M * .7 && ramp !== RAMP.fire && fxRand() < (n - M * .7) / (M * .3)) return null; const p = fxParticle(); p.k = 'b'; p.x = x; p.y = y; p.ramp = ramp; p.r0 = r0; p.r1 = r1; p.life = life; return this.push(Object.assign(p, o)); },
  update(dt) {
    const P = this.P; let j = 0;
    for (let i = 0; i < P.length; i++) {
      const p = P[i];
      if (p.delay > 0) { p.delay -= dt; P[j++] = p; continue; }
      p.t += dt; if (p.t >= p.life) continue;
      if (p.drag) { const f = Math.max(0, 1 - p.drag * dt); p.vx *= f; p.vy *= f; if (!p.g) p.vz *= f; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.g) { p.vz -= p.g * dt; p.z += p.vz * dt; if (p.z < 0) { p.z = 0; if (Math.abs(p.vz) > 40) { p.vz = -p.vz * .3; p.vx *= .45; p.vy *= .45; if (p.k === 'c' && p.ember && Math.random() < .5) this.blob(p.x, p.y, RAMP.dust, 1, 2, .4, { layer: 0 }); } else { p.vz = 0; p.vx *= .8; p.vy *= .8; } } }
      else p.z += p.vz * dt;
      if (p.k === 'deb') {
        p.rot += p.spin * dt;
        if (p.z <= 0 && Math.abs(p.vz) < 1 && Math.hypot(p.vx, p.vy) < 6) { p.spin *= .5; if (!p.stamped && p.t > .4) { p.stamped = true; this.stampDeb(p); p.life = Math.min(p.life, p.t + (p.burn > p.t ? p.burn - p.t : .05)); } }
        if (p.burn > 0 && p.t < p.burn) { p.bt = (p.bt || 0) - dt; if (p.bt <= 0) { p.bt = .07; this.blob(p.x, p.y, RAMP.fire, 1, 1, .3, { z: p.z, vz: 20, ri: 1 }); if (Math.random() < .5) this.blob(p.x, p.y, RAMP.smoke, 1, 3, 1.2, { z: p.z, vz: 18, vx: 8, a: .7 }); } }
      }
      if (p.trail) { p.tt = (p.tt || 0) - dt; if (p.tt <= 0) { p.tt = p.trail; this.blob(p.x, p.y, p.trailRamp || RAMP.smoke, 1, 3, .7 + Math.random() * .5, { z: p.z, vz: 10, layer: 1, a: .7 }); } }
      P[j++] = p;
    }
    P.length = j;
    let k = 0; for (const l of this.L) { l.t += dt; if (l.t < l.life) this.L[k++] = l; } this.L.length = k;
  },
  draw(c, layer) {
    const vx0 = camX() / 2 - 40, vx1 = vx0 + vw() / 2 + 80, vy0 = camY() / 2 - 60, vy1 = vy0 + vh() / 2 + 100;
    const fine = c === HD.c, V = HD.cur, at = fine ? hdSnap : Math.round;
    for (const p of this.P) {
      if (p.layer !== layer || p.delay > 0) continue;
      if (p.k !== 'ln' && (p.x / 2 < vx0 || p.x / 2 > vx1 || p.y / 2 < vy0 || p.y / 2 > vy1)) continue;
      const f = p.t / p.life, x = p.x / 2, y = (p.y - p.z) / 2;
      if (p.k === 'b') {
        const rf = lerp(p.r0, p.r1, Math.sqrt(f)), ri = fine ? clamp(rf, .75, 16) : clamp(Math.round(rf), 1, 16);
        const ci = Math.min(p.ramp.length - 1, Math.floor(f * p.ramp.length * (p.rs || 1)) + (p.ri || 0));
        let a = (p.a ?? 1) * (f > .55 ? 1 - (f - .55) / .45 : 1); if (p.fadeIn && f < .1) a *= f / .1;
        if (a <= .02) continue;
        if (fine && (x + ri < V.x0 || x - ri > V.x0 + V.w || y + ri < V.y0 || y - ri > V.y0 + V.h)) continue;   // close up, a big puff is a big picture: skip what is out of view
        if (a !== c.globalAlpha) c.globalAlpha = a; const col = p.ramp[Math.min(ci, p.ramp.length - 1)], v = Math.floor(p.life * 997) % GFX.VAR; if (HD.warm) hdPuffSoon(col, clamp(rf, .75, 16), v, x, y); drawPuff(c, col, ri, v, x, y);
      } else if (p.k === 'c') {
        if (c.globalAlpha !== 1) c.globalAlpha = 1;
        const ramp = p.ramp, col = ramp[Math.min(ramp.length - 1, Math.floor(f * ramp.length))];
        c.fillStyle = col; const s = p.s || 1; if (fine && HD.d > 2) { hdClod(c, p, x, y, s, col); continue; } if (fine) hdDot(c, x, y, s); else c.fillRect(Math.round(x), Math.round(y), s, s);
        if (p.z > 1) { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(at(p.x / 2), at(p.y / 2), s, s); }
      } else if (p.k === 'deb') {
        if (c.globalAlpha !== 1) c.globalAlpha = 1;
        if (fine && HD.d > 2) { hdScrap(c, p, x, y); continue; }
        const ca = Math.cos(p.rot), sa = Math.sin(p.rot), hl = (p.len - 1) / 2;
        if (p.z > 1) { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(at(p.x / 2 + ca * hl), at(p.y / 2 + sa * hl), 1, 1); c.fillRect(at(p.x / 2 - ca * hl), at(p.y / 2 - sa * hl), 1, 1); }
        if (p.wheel) { c.fillStyle = p.col; if (fine) hdDot(c, x - 1, y - 1, 2); else c.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2); c.fillStyle = p.col2; c.fillRect(at(x), at(y) - 1, 1, 1); }
        else { const flick = (p.burn > 0 && p.t < p.burn && hash2(Math.floor(p.t * 30), Math.round(p.spin * 9), 88) < .4) || p.t < p.hot * .5, col = flick ? (p.t < p.hot * .25 ? '#ffe080' : '#ff9030') : p.col; if (p.big) pline(c, x - ca * hl + 1, y - sa * hl, x + ca * hl + 1, y + sa * hl, cdarkStr(col)); pline(c, x - ca * hl, y - sa * hl, x + ca * hl, y + sa * hl, col); c.fillStyle = p.col2; c.fillRect(at(x - ca * hl), at(y - sa * hl), 1, 1); }
      } else if (p.k === 'sp') {
        if (c.globalAlpha !== 1) c.globalAlpha = 1;
        const col = p.ramp[Math.min(p.ramp.length - 1, Math.floor(f * p.ramp.length))];
        if (fine && HD.d > 2) hdSpark(c, x, y, p.vx, p.vy - p.vz, col, 1 - f); else pline(c, x, y, x - p.vx * .018, y - (p.vy - p.vz) * .018, col);
      } else if (p.k === 'ln') {
        const st = Math.abs(p.x2 - p.x) < Math.abs(p.y2 - p.y) ? [1, 0] : [0, 1]; c.globalAlpha = (1 - f) * .28;   /* a soft glow either side of the streak */
        for (const s of [-1, 1]) pline(c, p.x / 2 + st[0] * s, p.y / 2 + st[1] * s, p.x2 / 2 + st[0] * s, p.y2 / 2 + st[1] * s, p.col);
        c.globalAlpha = 1 - f; pline(c, p.x / 2, p.y / 2, p.x2 / 2, p.y2 / 2, p.col); c.fillStyle = '#fffbe0'; c.fillRect(at(p.x2 / 2), at(p.y2 / 2), 1, 1); c.globalAlpha = 1;
      } else if (p.k === 'rg') {
        const r = lerp(p.r0, p.r1, Math.sqrt(f)) / 2, n = Math.max(12, Math.floor(r * 4)) * (fine ? 2 : 1), dot = fine ? .5 : 1; c.fillStyle = p.col; c.globalAlpha = (1 - f) * (p.a || .7);
        for (let i = 0; i < n; i++) { const a = i / n * TAU; if ((i + Math.floor(p.t * 30)) % 3 === 0) continue; c.fillRect(at(x + Math.cos(a) * r), at(y + Math.sin(a) * r * .8), dot, dot); }
        c.globalAlpha = 1;
      } else if (p.k === 'fl') { // flash
        const r = clamp(Math.round(p.r0 / 2), 1, 16), R = Math.min(56, r * 2), img = LIGHTSPR.hot[R / 2 - 1];
        c.globalCompositeOperation = 'lighter'; c.globalAlpha = (1 - f) * .8; c.drawImage(img, at(x - R), at(y - R)); c.globalCompositeOperation = 'source-over';
        drawPuff(c, '#ffffff', Math.max(1, Math.round(r * .6)), 0, x, y); c.globalAlpha = 1;
      }
    }
    c.globalAlpha = 1;
  },
  // ----------------------------------------------------------------------
  explode(x, y, p = 1, o = {}) {
    const air = o.z || 0;
    this.add({ k: 'fl', x, y, z: air, r0: 26 * p + 12, life: .09 + .03 * p, layer: 1 });
    if (!o.dim) { this.light(x, y, 60 * p + 40, .35 + .25 * p, 'hot', 1, air); this.light(x, y, 90 * p + 50, .9 + .5 * p, 'warm', .8, air); }
    if (o.metal) this.debris(x, y, Math.round(3 + 4 * p), { pow: Math.min(1.4, .7 + p * .25), burnP: .3 });
    this.add({ k: 'rg', x, y, r0: 6, r1: 40 * p + 10, life: .28 + .08 * p, col: o.air ? '#fff3c0' : '#e8dcb0', layer: 0 });
    if (p > 1.2) this.add({ k: 'rg', x, y, r0: 4, r1: 70 * p, life: .5, col: '#c8b890', a: .4, layer: 0 });
    const nf = Math.round(8 + 10 * p);
    for (let i = 0; i < nf; i++) { // fireball
      const a = Math.random() * TAU, s = rand(10, 55) * p;
      this.blob(x + Math.cos(a) * 3 * p, y + Math.sin(a) * 3 * p, RAMP.fire, rand(2.5, 4.5) * Math.sqrt(p) + 1, rand(4, 7.5) * Math.sqrt(p) + 1.5, rand(.45, 1) * (.75 + .3 * p), { vx: Math.cos(a) * s, vy: Math.sin(a) * s * .8, z: air, vz: rand(15, 60) * p, drag: 3, ri: i % 3 === 0 ? 0 : 1, rs: .85 });
    }
    for (let i = 0; i < Math.round(2 + 2 * p); i++) // rising fire column / mushroom
      this.blob(x + rand(-4, 4) * p, y + rand(-3, 3) * p, RAMP.fire, rand(3, 5) * Math.sqrt(p), rand(2, 4) * Math.sqrt(p), rand(.8, 1.3), { z: air, vz: rand(40, 90) * Math.sqrt(p), vx: rand(-8, 8), drag: 1.5, ri: 1, rs: .8 });
    const ns = Math.round(5 + 7 * p);
    for (let i = 0; i < ns; i++) { // dark billowing smoke
      const a = Math.random() * TAU, s = rand(5, 25) * p;
      this.blob(x + Math.cos(a) * 6 * p, y + Math.sin(a) * 6 * p, RAMP.smoke, rand(2, 4) * p + 1, rand(5, 10) * Math.sqrt(p) + 2, rand(1.8, 3.6) * (.6 + .4 * p), { vx: Math.cos(a) * s + 6, vy: Math.sin(a) * s * .7, z: air, vz: rand(10, 28), drag: 1.2, delay: rand(.18, .45), a: .9, fadeIn: true });
    }
    if (!o.air) {
      const nd = Math.round(5 + 8 * p);
      for (let i = 0; i < nd; i++) { // ground dust skirt
        const a = Math.random() * TAU, s = rand(40, 110) * p;
        this.blob(x, y, RAMP.dust, 2, rand(3, 7) * Math.sqrt(p) + 1, rand(.7, 1.5), { vx: Math.cos(a) * s, vy: Math.sin(a) * s * .75, drag: 4, layer: 0, a: .85 });
      }
    }
    const nc = Math.round(6 + 12 * p);
    for (let i = 0; i < nc; i++) { // debris chunks + embers
      const a = Math.random() * TAU, s = rand(30, 150) * Math.sqrt(p), ember = Math.random() < .45;
      this.add({ k: 'c', x, y, z: air + 2, vx: Math.cos(a) * s, vy: Math.sin(a) * s * .8, vz: rand(60, 200) * Math.sqrt(p), g: 380, life: rand(1.1, 2.4), ramp: ember ? RAMP.ember : (o.metal && Math.random() < .5 ? RAMP.metal : RAMP.dirt), ember, s: Math.random() < .35 + .2 * p ? 2 : 1, trail: (!ember && p > 1 && Math.random() < .3) ? .05 : 0 });
    }
    const nsp = Math.round(8 + 10 * p);
    for (let i = 0; i < nsp; i++) { const a = Math.random() * TAU, s = rand(150, 380); this.add({ k: 'sp', x, y, z: air, vx: Math.cos(a) * s, vy: Math.sin(a) * s * .8, vz: rand(-40, 120), drag: 5, life: rand(.12, .32), ramp: RAMP.spark }); }
    if (!o.air && !o.noCrater) this.crater(x, y, 4 + 4.5 * p);
    if (p >= 1.4 && !o.air) for (let i = 0; i < 3; i++) this.add({ k: 'b', x: x + rand(-8, 8) * p, y: y + rand(-6, 6) * p, ramp: RAMP.fire, r0: 2, r1: 1, life: rand(1.5, 3), delay: .2, rs: .5, ri: 2, layer: 1, flicker: true });
    if (!o.noShake) G.shake = Math.min(14, G.shake + p * p * 1.6);
    if (AMB.cows) AMB.scare(x, y, p, true);
    if (!o.air && G && SCREEN !== 'title') TF.ignite(x, y, p);
    if (!o.silent) AU.explosion(x, p, y, o.kind || (o.air ? 'air' : o.metal && p >= 1 ? 'cookoff' : 'shell'));
  },
  puffDust(x, y, n = 4, s = 1) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = rand(10, 40) * s; this.blob(x, y, RAMP.dust, 1, rand(2, 4) * s, rand(.4, .8), { vx: Math.cos(a) * v, vy: Math.sin(a) * v * .7, vz: rand(5, 20), drag: 4, layer: 0, a: .8 }); } },
  muzzle(x, y, ang, s = 1, smoke = true) {
    animShot(x, y, ang);   /* so that whoever fired is seen to (08f_anim.js) */
    this.light(x, y, 14 + 22 * s, .06 + .03 * s, 'hot', .8);
    this.blob(x, y, RAMP.fire, Math.max(1, Math.round(2 * s)), Math.max(1, Math.round(1.2 * s)), .06 + .03 * s, { ri: 0 });
    if (s >= 1) for (let i = 0; i < 3; i++) this.add({ k: 'sp', x, y, vx: Math.cos(ang + rand(-.4, .4)) * rand(200, 320), vy: Math.sin(ang + rand(-.4, .4)) * rand(200, 320), drag: 8, life: .08, ramp: RAMP.spark });
    if (smoke) for (let i = 0; i < Math.ceil(s * 2); i++) this.blob(x + Math.cos(ang) * 4, y + Math.sin(ang) * 4, RAMP.gun, 1, rand(2, 4) * s, rand(.6, 1.2), { vx: Math.cos(ang) * rand(20, 60) * s + rand(-8, 8), vy: Math.sin(ang) * rand(20, 60) * s, vz: 8, drag: 3, a: .6 });
  },
  tracer(x0, y0, x1, y1, col = trN()) { this.add({ k: 'ln', x: x0, y: y0, x2: x1, y2: y1, col, life: .07, layer: 1 }); },
  hit(x, y, arm, big) {
    if (arm >= 1) { const n = big ? 6 : 3; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = rand(80, 220); this.add({ k: 'sp', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: rand(0, 80), drag: 6, life: rand(.08, .2), ramp: RAMP.spark }); } if (big) this.blob(x, y, RAMP.fire, 2, 3, .2); if (Math.random() < .3) AU.ricochet(x); }
    else this.puffDust(x, y, 2, .6);
  },
  stampDeb(p) {
    const x = p.x / 2, y = p.y / 2, ca = Math.cos(p.rot), sa = Math.sin(p.rot), hl = (p.len - 1) / 2;
    HD.mark(x, y, p.len + 2, c => {
    c.globalAlpha = .9;
    if (c === HD.c && HD.d > 2) hdScrap(c, { ...p, z: 0, burn: 0, hot: 0 }, x, y); else if (p.wheel) { c.fillStyle = p.col; if (c === HD.c) hdDot(c, x - 1, y - 1, 2); else c.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2); }
    else { if (p.big) pline(c, x - ca * hl + 1, y - sa * hl, x + ca * hl + 1, y + sa * hl, '#1a1814'); pline(c, x - ca * hl, y - sa * hl, x + ca * hl, y + sa * hl, p.col); c.fillStyle = p.col2; c.fillRect(Math.round(x - ca * hl), Math.round(y - sa * hl), 1, 1); }
    c.globalAlpha = 1; });
  },
  debris(x, y, n, o = {}) {
    const metal = o.cols || ['#4a5432', '#5e6a3e', '#3a4228', '#6a6a58', '#2a2a24'];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, sp = rand(40, 170) * (o.pow || 1), big = Math.random() < .25, wheel = !big && Math.random() < .2;
      const col = wheel ? '#1a1a16' : pick(metal);
      this.add({ k: 'deb', x: x + rand(-4, 4), y: y + rand(-3, 3), z: 3, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .8, vz: rand(90, 260) * (o.pow || 1), g: 420, drag: .4,
        rot: Math.random() * TAU, spin: rand(-16, 16), len: wheel ? 2 : big ? randi(4, 6) : randi(2, 4), col, col2: wheel ? '#4a4a40' : '#a8a890', wheel, big,
        burn: Math.random() < (o.burnP ?? .35) ? rand(1.5, 4) : 0, life: rand(8, 12), layer: 1, trail: big || Math.random() < .25 ? .035 : 0, hot: rand(.8, 2) });
    }
  },
  casing(x, y, ang) {
    const a = ang + Math.PI / 2 + rand(-.4, .4), sp = rand(40, 90);
    this.add({ k: 'c', x, y, z: 6, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: rand(40, 90), g: 400, life: .55, ramp: ['#f0d060', '#c8a040', '#a8802c'], s: 1 });
    if (Math.random() < .35) { const col = Math.random() < .5 ? 'rgba(220,180,80,.9)' : 'rgba(170,130,50,.9)', X = (x + Math.cos(a) * sp * .45) / 2, Y = (y + Math.sin(a) * sp * .45) / 2; HD.mark(X, Y, 1, c => { c.fillStyle = col; if (c === HD.c) c.fillRect(hdSnap(X), hdSnap(Y), .75, .5); else c.fillRect(Math.floor(X), Math.floor(Y), 1, 1); }); }
  },
  // tread marks that build up over the mission: dark ruts in snow, churned mud in autumn and rain, flattened grass in summer.
  // Tracked vehicles leave two broad belts with grouser marks; wheeled ones (BRDM) leave thin tyre lines.
  tracks(x, y, ang, r, wheeled) {
    const nx = -Math.sin(ang), ny = Math.cos(ang), RD = TERRAIN.roadD, px = Math.floor(x / 2), py = Math.floor(y / 2);
    if (px < 0 || py < 0 || px >= PW || py >= PH) return;
    const onRoad = RD && RD[py * PW + px] < 10, snow = THEMES[TERRAIN.theme] && THEMES[TERRAIN.theme].snow, wet = clamp(WXV.rain, 0, 1) > .3 || TERRAIN.theme === 'autumn';
    let col = snow ? [58, 66, 84, .3] : wet ? [36, 28, 16, .24] : [44, 40, 22, .17];
    if (onRoad) col[3] *= snow ? .7 : .45;
    const w = wheeled ? 1 : r >= 7 ? 2 : 1, g = (this.trkN = (this.trkN || 0) + 1) & 1;
    HD.mark(x / 2, y / 2, r / 2 + 4, c => { const fine = c === HD.c, at = fine ? hdSnap : Math.floor; for (const sd of [-1, 1]) {
      const tx = at((x + nx * r * sd) / 2), ty = at((y + ny * r * sd) / 2);
      c.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${(col[3] * (wheeled ? .8 : g ? 1.25 : .85)).toFixed(3)})`; if (fine) hdTrack(c, tx, ty, w, ang, wheeled); else c.fillRect(tx, ty, w, w);
      if (snow && !onRoad && !wheeled) { c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(tx + Math.round(nx * sd * 2), ty + Math.round(ny * sd * 2), 1, 1); }  // ploughed snow banked at the edge of the rut
    } });
  },
  /* frame-rate review (1 Dec): craters and scorch marks used to be painted one fillRect per pixel, up to 2,400 calls
     for one big crater, so a bomb run or a nuclear strike stalled the frame. Both are now worked out in a small
     buffer and stamped onto the ground in one draw, with the same pixels and the same blending as before. */
  stamp(x0, y0, w, h, P, c = this.dctx) {   // P: premultiplied rgba floats (0-1), blended source-over onto the decal layer (or, in fine pixels, onto a close-up sheet)
    if (w <= 0 || h <= 0) return;
    if (!this.stC || this.stC.width < w || this.stC.height < h) { this.stC = mkCanvas(Math.max(w, 64), Math.max(h, 64)); this.stX = this.stC.getContext('2d'); }
    const id = this.stX.createImageData(w, h), d = id.data;
    for (let i = 0, n = w * h; i < n; i++) { const a = P[i * 4 + 3]; if (a <= 0) continue; const o = i * 4; d[o] = Math.round(P[o] / a * 255); d[o + 1] = Math.round(P[o + 1] / a * 255); d[o + 2] = Math.round(P[o + 2] / a * 255); d[o + 3] = Math.round(a * 255); }
    this.stX.putImageData(id, 0, 0); if (c === this.dctx) c.drawImage(this.stC, 0, 0, w, h, x0, y0, w, h); else c.drawImage(this.stC, 0, 0, w, h, x0, y0, w / HD.d, h / HD.d);
  },
  /* the sea keeps no holes and no burns (31 Dec: torpedo hits left an earthy crater floating on it) */
  crater(x, y, r) {
    if (inSea(x, y)) return;
    const cx = x / 2, cy = y / 2, R = Math.ceil(r * 1.8), bx = Math.floor(cx - R), by = Math.floor(cy - R), W = Math.floor(cx + R) - bx + 1, H = Math.floor(cy + R) - by + 1, P = new Float32Array(W * H * 4);
    const put = (px, py, col) => { const o = ((py - by) * W + (px - bx)) * 4, a = col[3]; P[o] = col[0] * a + P[o] * (1 - a); P[o + 1] = col[1] * a + P[o + 1] * (1 - a); P[o + 2] = col[2] * a + P[o + 2] * (1 - a); P[o + 3] = a + P[o + 3] * (1 - a); };
    const K = CRATER_C;
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
      const d = Math.hypot(i, j * 1.15) / r, px = Math.floor(cx + i), py = Math.floor(cy + j), h = hash2(px, py, (x | 0) + (y | 0));
      let col = null;
      const sl = (i + j) / (Math.hypot(i, j) || 1);   /* toward the south-east: that wall of the hole faces the sun, the other is in shade */
      if (d < .34) col = h < .6 ? K[0] : K[1];
      else if (d < .6) col = sl + (h - .5) * .8 > .35 ? K[3] : K[0];
      else if (d < .82) col = sl + (h - .5) * .8 < -.2 ? K[2] : h < .55 ? K[1] : K[3];   /* thrown-up rim, lit on its north-west side */
      else if (d < 1.8) { const ang = Math.atan2(j, i), ray = Math.sin(ang * 7 + x) * .5 + .5; if (h < (1.8 - d) * .5 * (ray + .3)) col = K[4]; }
      if (col) put(px, py, col);
    }
    this.stamp(bx, by, W, H, P); hdCrater(cx, cy, r, x);
  },
  scorch(x, y, r) {
    const cx = x / 2, cy = y / 2, bx = Math.floor(cx - r) - 1, by = Math.floor(cy - r) - 1, W = Math.ceil(r * 2) + 3, H = W, P = new Float32Array(W * H * 4), K = SCORCH_C;
    for (let k = 0; k < r * r * 3; k++) { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * r, col = Math.random() < .5 ? K[0] : K[1];
      const px = Math.floor(cx + Math.cos(a) * d) - bx, py = Math.floor(cy + Math.sin(a) * d * .8) - by; if (px < 0 || py < 0 || px >= W || py >= H) continue;
      const o = (py * W + px) * 4, al = col[3]; P[o] = col[0] * al + P[o] * (1 - al); P[o + 1] = col[1] * al + P[o + 1] * (1 - al); P[o + 2] = col[2] * al + P[o + 2] * (1 - al); P[o + 3] = al + P[o + 3] * (1 - al); }
    if (inSea(x, y)) return;   /* after the dice, so that a battle on the coast plays as it did */
    this.stamp(bx, by, W, H, P); hdScorch(cx, cy, r);
  },
  holes(x, y) { AMB.strafe(x, y); HD.mark(x / 2, y / 2, 1, c => { c.fillStyle = 'rgba(20,16,12,.6)'; if (c === HD.c) hdDot(c, x / 2, y / 2, .75); else c.fillRect(Math.floor(x / 2), Math.floor(y / 2), 1, 1); }); },
};
