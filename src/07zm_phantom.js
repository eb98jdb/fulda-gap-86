// ======================= F-4E Phantom II: firebombs on the FAC's call =======================
// Nail's third option (James, 1 Dec): a pair of F-4E Phantoms, callsign PANTHER, each dropping
// two Mk 77 firebombs along the road. Artistic licence: by 1986 firebombs were really a Marine
// and Navy weapon, but a USAF Phantom from Germany with nape is the picture everyone has.
// The fire strip burns for a few seconds: deadly to infantry and trucks, hard on BMPs, and
// anything driving through it slows down. Tanks mostly just get their paint scorched.
const F4 = {
  spd: 560, gap: 420,             // the wingman flies this far behind his lead on the same line
  bombs: 2, len: 70, w: 26,       // each canister splashes a strip this long and wide along the flight path
  life: 8, smoulder: 25,   // seconds of smoke from the blackened strip after the flames die                         // seconds a strip burns
  dps: [90, 45, 30, 8],            // damage a second inside the fire by armour class
  slow: .45,                        // drivers ease off through burning fuel
};
function f4Sprite() {
  // seen from above, nose to the right: long nose, intakes either side of the tandem canopy,
  // cranked delta wing with the dogtooth, drooping stabilators, one fin, two smoky J79s
  const pm = new PM(46, 32), cy = 16;
  const g = (x, y) => { const n = vnoise(x * .17 + 9, y * .17, 41); return n > .6 ? hexc('#2c3428') : n > .38 ? hexc('#3e4a36') : hexc('#4c5048'); };
  const dk = hexc('#222820'), lt = hexc('#6a7258');
  pm.poly([[4, cy - 2], [20, cy - 3], [30, cy - 3], [37, cy - 2], [42, cy - 1], [45, cy], [42, cy + 1], [37, cy + 2], [30, cy + 3], [20, cy + 3], [4, cy + 2]], g); // fuselage and long nose
  pm.poly([[19, cy - 3], [31, cy - 3], [32, cy - 5], [21, cy - 5]], g); pm.poly([[19, cy + 3], [31, cy + 3], [32, cy + 5], [21, cy + 5]], g);                  // intake trunks
  pm.line(32, cy - 5, 32, cy - 3, dk); pm.line(32, cy + 3, 32, cy + 5, dk);                                                                                   // intake mouths
  pm.poly([[28, cy - 5], [16, cy - 15], [13, cy - 15], [12, cy - 5]], g); pm.poly([[28, cy + 5], [16, cy + 15], [13, cy + 15], [12, cy + 5]], g);          // wings
  pm.set(20, cy - 10, dk); pm.set(20, cy + 10, dk); pm.line(16, cy - 14, 18, cy - 12, lt); pm.line(16, cy + 14, 18, cy + 12, lt);                        // dogtooth and the bent-up outer panels catching the light
  pm.poly([[8, cy - 2], [3, cy - 8], [1, cy - 8], [2, cy - 2]], g); pm.poly([[8, cy + 2], [3, cy + 8], [1, cy + 8], [2, cy + 2]], g);                      // anhedral stabilators
  pm.line(2, cy, 12, cy, dk); pm.line(3, cy, 11, cy, lt);                                                                                                     // the fin from above
  pm.rect(30, cy - 1, 8, 2, PAL.glass); pm.set(31, cy - 1, PAL.glassL); pm.set(35, cy - 1, PAL.glassL); pm.set(34, cy, dk);                              // tandem canopy
  pm.rect(42, cy - 1, 3, 2, hexc('#3a3a36'));                                                                                                                  // radome
  pm.set(3, cy - 1, PAL.blk); pm.set(3, cy + 1, PAL.blk); pm.set(4, cy - 1, hexc('#3a3632')); pm.set(4, cy + 1, hexc('#3a3632'));                        // twin nozzles
  for (const sd of [-1, 1]) { pm.rect(17, cy + sd * 8 - (sd < 0 ? 1 : 0), 6, 1, hexc('#b0aca0')); pm.set(23, cy + sd * 8 - (sd < 0 ? 1 : 0), hexc('#d8d4c8')); } // Mk 77 canisters on the wing pylons
  pm.rect(18, cy, 7, 1, hexc('#8a8a80'));                                                                                                                     // centreline tank
  return finish(pm, .2, .3);
}
// called by the FAC: a pair running in along the road through (cx, cy)
function launchF4(o, tg) {
  const nr = nearestRoad(tg.x, tg.y), sd = Math.random() < .5 ? 1 : -1, ux = Math.cos(nr.ang) * sd, uy = Math.sin(nr.ang) * sd;
  for (let i = 0; i < 2; i++) G.air.push({ k: 'f4', spr: 'f4', cx: tg.x + ux * (i ? 40 : -40), cy: tg.y - 34 + uy * (i ? 40 : -40),   /* drawn 34 px above its ground track, like the F-111 */ ux, uy, p: -1100 - i * F4.gap, spd: F4.spd, dropped: 0, fac: true, dz: o.dz, lead: !i, kills: 0 });
  AU.jet(tg.x - ux * 900, tg.x + ux * 900, 2.4); setTimeoutG(F4.gap / F4.spd, () => AU.jet(tg.x - ux * 900, tg.x + ux * 900, 2.4));
}
function updF4(a, dt) {
  a.p += a.spd * dt; a.x = a.cx + a.ux * a.p; a.y = a.cy + a.uy * a.p; a.ang = Math.atan2(a.uy, a.ux);
  if (Math.random() < dt * 22) FX.blob(a.x - a.ux * 22, a.y - a.uy * 22, RAMP.smoke, 2, 5, rand(.8, 1.3), { a: dryRun(a) ? .38 : .12, z: 40 }); // the J79's famous smoke trail
  // release a little short so the tumbling canisters land across the target
  while (a.dropped < F4.bombs && a.p >= -230 + a.dropped * 26) {
    a.dropped++;
    (G.nape = G.nape || []).push({ c: 1, x: a.x, y: a.y + 34, z: 34, vx: a.ux * a.spd * .55, vy: a.uy * a.spd * .55, vz: 0, ux: a.ux, uy: a.uy, spin: rand(0, TAU), src: a });
  }
  return a.p < 1300;
}
// canisters tumbling down, then the strips of burning fuel they leave
function updNapalm(dt) {
  if (!G.nape || !G.nape.length) return;
  const keep = [];
  for (const n of G.nape) {
    if (n.c) {
      n.vz -= 160 * dt; n.z += n.vz * dt; n.x += n.vx * dt; n.y += n.vy * dt; n.spin += 9 * dt;
      if (n.z > 0) { keep.push(n); continue; }
      // splash: a long tongue of fire thrown forward along the flight path
      let fx = n.x + n.ux * F4.len * .35, fy = n.y + n.uy * F4.len * .35, fux = n.ux, fuy = n.uy;
      // burning fuel runs along the road surface and ditches: on a bend, the strip follows the road
      const nr = nearestRoad(fx, fy); if (nr.d < 70) { fx = lerp(fx, nr.x, .8); fy = lerp(fy, nr.y, .8); const s1 = Math.cos(nr.ang) * n.ux + Math.sin(nr.ang) * n.uy < 0 ? -1 : 1; fux = Math.cos(nr.ang) * s1; fuy = Math.sin(nr.ang) * s1; }
      /* a definite line of fire (James, 2 Dec): flames stand at fixed points all along the strip and burn there, then the
         ground is left as a blackened band that smokes for a while after */
      const f = { x: fx, y: fy, ux: fux, uy: fuy, t: 0, src: n.src, seed: randi(1, 1e6), pts: [] };
      const np = Math.round(F4.len / 5); for (let k = 0; k < np; k++) f.pts.push({ s: (k + .5) / np * F4.len - F4.len / 2 + rand(-1.5, 1.5), w: rand(-.32, .32) * F4.w, r: rand(.7, 1.3) });
      keep.push(f);
      for (let k = 0; k < 14; k++) { const s = rand(-.5, .5) * F4.len, w = rand(-.5, .5) * F4.w; FX.blob(f.x + f.ux * s - f.uy * w, f.y + f.uy * s + f.ux * w, RAMP.fire, 3, rand(7, 12), rand(.6, 1.1), { vz: rand(30, 80), a: .95 }); }
      napalmBand(f);
      FX.light(f.x, f.y, 110, .8, 'hot', .7); G.shake = Math.max(G.shake || 0, 4);
      AU.noiseHit({ x: f.x, f: 220, dec: .9, gain: .7 }); AU.noiseHit({ x: f.x, f: 900, dec: .35, gain: .4 });
      continue;
    }
    n.t += dt; if (n.t > F4.life + F4.smoulder) continue;
    if (n.t > F4.life) {   // burnt out: thin smoke curling up from the blackened strip, thinning as it goes
      const k = 1 - (n.t - F4.life) / F4.smoulder;
      if (Math.random() < dt * 5 * k) { const p = n.pts[randi(0, n.pts.length - 1)]; FX.blob(n.x + n.ux * p.s - n.uy * p.w, n.y + n.uy * p.s + n.ux * p.w, RAMP.smoke, 3, rand(5, 9), rand(2, 3.2), { vz: rand(14, 26), a: .28 + .2 * k }); }
      if (Math.random() < dt * 2 * k) { const p = n.pts[randi(0, n.pts.length - 1)]; FX.blob(n.x + n.ux * p.s - n.uy * p.w, n.y + n.uy * p.s + n.ux * p.w, RAMP.fire, 1, rand(1, 2), rand(.3, .6), { a: .7 }); }   // the odd ember
      keep.push(n); continue;
    }
    const fade = 1 - n.t / F4.life;
    // the line of fire: every point along the strip keeps burning, lower and patchier as the fuel goes
    for (const p of n.pts) if (Math.random() < dt * 7 * (.35 + .65 * fade) * p.r) { const j = rand(-2, 2); FX.blob(n.x + n.ux * (p.s + j) - n.uy * p.w, n.y + n.uy * (p.s + j) + n.ux * p.w, RAMP.fire, 2, rand(3, 6) * (.45 + .55 * fade) * p.r, rand(.35, .7), { vz: rand(25, 55), a: .92 }); }
    if ((n.lt = (n.lt || 0) - dt) <= 0) { n.lt = .3; for (const q of [-.33, 0, .33]) FX.light(n.x + n.ux * q * F4.len, n.y + n.uy * q * F4.len, 45 + 35 * fade, .35, 'warm', .3 * fade); }   // a steady glow along the line, not a flare
    // flames and a glow that dies down as the fuel burns off
    if (Math.random() < dt * 12 * fade + dt * 2) { const s = rand(-.5, .5) * F4.len, w = rand(-.5, .5) * F4.w * fade; FX.blob(n.x + n.ux * s - n.uy * w, n.y + n.uy * s + n.ux * w, RAMP.fire, 2, rand(3, 7) * (.5 + fade * .5), rand(.4, .8), { vz: rand(20, 50), a: .9 }); }
    if (Math.random() < dt * 6 * fade) FX.blob(n.x + rand(-20, 20), n.y + rand(-12, 12), RAMP.smoke, 4, 12, rand(1.5, 2.5), { vz: 30, a: .5 });
    // everything on the ground inside the strip burns
    LASTBY = { strike: { k: 'f4', fac: true, src: n.src, dz: n.src && n.src.dz } };
    for (const e of G.enemies) {
      if (!e.alive || e.air) continue;
      const dx = e.x - n.x, dy = e.y - n.y, along = dx * n.ux + dy * n.uy, across = -dx * n.uy + dy * n.ux;
      if (Math.abs(along) > F4.len / 2 + e.r * .5 || Math.abs(across) > (F4.w / 2) * (.6 + .4 * fade) + e.r * .5) continue;
      hurt(e, F4.dps[e.arm] * dt * (.5 + .5 * fade), 'GAU', 'f4');
      e.slowT = Math.max(e.slowT, .4); e.slowF = Math.max(e.slowF, F4.slow);
    }
    LASTBY = null;
    keep.push(n);
  }
  G.nape = keep;
}
// the blackened band the fire leaves on the ground: dark in the middle, ragged and feathered at the edges, flecked with ash
function napalmBand(f) {
  const cx = f.x / 2, cy = f.y / 2, L2 = F4.len / 4, W2 = F4.w / 4, R = Math.ceil(L2 + W2 + 3), bx = Math.floor(cx - R), by = Math.floor(cy - R), N = 2 * R + 2, P = new Float32Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const dx = bx + i + .5 - cx, dy = by + j + .5 - cy, al = dx * f.ux + dy * f.uy, ac = -dx * f.uy + dy * f.ux;
    const wn = W2 * (.7 + .55 * hash2(Math.round(al / 2), 3, f.seed)), ln = L2 * (.88 + .2 * hash2(Math.round(ac), 5, f.seed));
    const u = Math.abs(al) / ln, v = Math.abs(ac) / wn; if (u >= 1 || v >= 1) continue;
    const h = hash2(bx + i, by + j, f.seed), edge = Math.min(1, (1 - Math.max(u, v)) * 4);
    let a = (.5 + .3 * (1 - v)) * edge * (.75 + .25 * h); if (h > .93) a *= .4;   // gaps where the fuel did not catch
    const ash = h < .12, c = ash ? [58, 50, 42] : [14, 11, 9], o = (j * N + i) * 4;
    P[o] = c[0] / 255 * a; P[o + 1] = c[1] / 255 * a; P[o + 2] = c[2] / 255 * a; P[o + 3] = a;
  }
  FX.stamp(bx, by, N, N, P);
}
// the canisters in the air: little silver tumbling cylinders
function drawNapalm(c) {
  for (const n of G.nape || []) {
    if (!n.c) continue;
    if (c === HD.c) { hdRod(c, n.x / 2 + 1, n.y / 2 + .5, n.spin, 2.6, .75, 'rgba(0,0,0,.25)'); shotFine(c, n.x / 2 + .5, (n.y - n.z) / 2 + .5, n.spin, 3.4, 1, ['#c8c4b8', '#f0ece0', '#8a8678'], 0); continue; }
    const x = Math.round(n.x / 2), y = Math.round((n.y - n.z) / 2), cs = Math.cos(n.spin) > 0;
    c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(Math.round(n.x / 2), Math.round(n.y / 2), 2, 1);
    c.fillStyle = '#c8c4b8'; c.fillRect(x, y, cs ? 3 : 1, cs ? 1 : 2);
  }
}
