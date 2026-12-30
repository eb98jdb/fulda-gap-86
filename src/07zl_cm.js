// ---------------------------------------------------------------------------
// FLARES AND CHAFF (James, 1 Dec). When a missile closes on an aircraft that carries the right
// countermeasure, the aircraft pops it: flares against heat-seekers, chaff against radar missiles.
// A matching countermeasure decoys the missile a good share of the time; without one the pilot can
// only break hard (8%). Fits are as in 1986:
//   NATO:   A-10A, F-111 / Tornado, AC-130H, AV-8 / Harrier, CF-18 and UH-60A carry flares and chaff;
//           the AH-1 Cobra and CH-53 carry flares (M130 / ALE-39); the AH-64 carries chaff and an IR jammer
//           (counted as flares); the Huey, Chinook, MH-6, Gazelle and the transport C-130s carry none.
//   Soviet: Su-25 (256 flares), Su-17M4, MiG-27 and the Mi-24 Hind have ASO-2V flare packs, the jets
//           chaff too; Mi-8 Hips and the Mi-26 carry flares; the MiG-25 and Tu-95 rely on chaff and
//           jamming; the An-2 and An-12 carry nothing.
// ---------------------------------------------------------------------------
const CM = {
  a10: { f: 1, c: 1, eff: .5 }, f111: { f: 1, c: 1, eff: .5 }, ac130: { f: 1, c: 1, eff: .45 }, harrier: { f: 1, c: 1, eff: .5 }, cf18: { f: 1, c: 1, eff: .5 },
  uh60: { f: 1, c: 1, eff: .4 }, apache: { f: 1, c: 0, eff: .4 }, ah64: { f: 1, c: 1, eff: .45 }, ch53: { f: 1, c: 0, eff: .35 },
  huey: null, chinook: null, mh6: null, gazelle: null, c130: null,
  su25: { f: 1, c: 1, eff: .55 }, su22: { f: 1, c: 1, eff: .45 }, mig23: { f: 1, c: 1, eff: .45 }, mig25: { f: 0, c: 1, eff: .4 }, tu95: { f: 0, c: 1, eff: .3 }, tu22m: { f: 1, c: 1, eff: .3 },
  hind: { f: 1, c: 0, eff: .45 }, hip: { f: 1, c: 0, eff: .35 }, mi26: { f: 1, c: 0, eff: .35 }, an2: null, an12: null,
};
const CM_BREAK = .08;   // no matching countermeasure: a hard break sometimes works anyway
function cmOf(a) { const k = a.k === 'apache' && a.ah64 ? 'ah64' : a.k || a.type; return CM[k] || null; }
// decide at the last moment whether this missile is decoyed; pops the countermeasures either way
function cmTry(a, ir, x, y, hx, hy) {
  const C = cmOf(a), match = !!(C && (ir ? C.f : C.c));
  if (C) { if (C.f && (ir || !C.c)) cmFlares(x, y, hx, hy); if (C.c && (!ir || !C.f)) cmChaff(x, y); }
  return Math.random() < (match ? C.eff : CM_BREAK);
}
// flares: a fan of white-hot points kicked out behind and below, each trailing smoke
function cmFlares(x, y, hx, hy) {
  const L = G.cmFl || (G.cmFl = []);
  for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1, sp = rand(30, 70); L.push({ x0: x, y0: y, vx: -hx * rand(40, 90) - hy * s * sp, vy: -hy * rand(40, 90) + hx * s * sp + rand(10, 30), t0: G.t + i * .07, life: rand(1.2, 1.8) }); }
  FX.light(x, y, 70, .5, 'hot', 1);
}
// the flares drawn in the air layer: white-hot points with a yellow halo, arcing out and down, each leaving smoke
function drawFlares(c) {
  const L = G.cmFl; if (!L || !L.length) return;
  G.cmFl = L.filter(f => G.t - f.t0 < f.life);
  for (const f of G.cmFl) {
    const t = G.t - f.t0; if (t < 0) continue; const k = 1 - t / f.life, x = f.x0 + f.vx * t * (1 - t * .3), y = f.y0 + f.vy * t * (1 - t * .3) + 22 * t * t;
    for (let q = Math.min(t, 1.1); q > .02; q -= .07) { const u = t - q; animPuff(c, (f.x0 + f.vx * u * (1 - u * .3)) / 2, (f.y0 + f.vy * u * (1 - u * .3) + 22 * u * u) / 2 - q * 3, .8 + q * 1.7, .5 * (1 - q / 1.1), '206,204,196'); }   // the smoke it leaves along its path
    if (c === HD.c) { glowPoint(c, x / 2, y / 2, 3, k); continue; }
    const px = Math.round(x / 2), py = Math.round(y / 2);
    c.fillStyle = `rgba(255,214,120,${(.45 * k).toFixed(2)})`; c.fillRect(px - 2, py - 2, 4, 4);
    c.fillStyle = `rgba(255,252,236,${Math.min(1, .4 + k).toFixed(2)})`; c.fillRect(px - 1, py - 1, 2, 2);
  }
}
// chaff: a glittering grey cloud left hanging in the air
function cmChaff(x, y) {
  for (let i = 0; i < 6; i++) FX.blob(x + rand(-10, 10), y + rand(-8, 8), RAMP.smokeL, 2, rand(5, 9), rand(1.6, 2.6), { a: .5 });
  for (let i = 0; i < 10; i++) FX.add({ k: 'b', x: x + rand(-12, 12), y: y + rand(-10, 10), z: 0, vx: rand(-15, 15), vy: rand(-5, 15), vz: 0, drag: 2, ramp: RAMP.spark, r0: .8, r1: .4, life: rand(.6, 1.2) });
}
// a Soviet aircraft or helicopter under one of our missiles (called from the missile update)
function cmCheckOurMissile(p, tg) {
  if (p.cmDone || !(p.light || p.seeker || p.chaff) || !(tg.air || tg.isPlane)) return false;   /* only anti-aircraft missiles */
  const ty = tg.y - (tg.air && !tg.isPlane ? tg.z : 0); if (dist(p.x, p.y, tg.x, ty) > 70) return false;
  p.cmDone = true; const hx = Math.cos(tg.ang || 0), hy = Math.sin(tg.ang || 0);
  if (p.chaff) { cmChaff(tg.x, ty); if (Math.random() >= p.chaff) return false; }   /* the HAWK (07zza_heavy.js): everything it is fired at drops chaff */
  else if (!cmTry(tg, p.seeker !== 'radar', tg.x, ty, hx, hy)) return false;
  p.tg = null; p.tx = tg.x - hx * 40 + rand(-12, 12); p.ty = ty - hy * 40 + rand(10, 24);   // it goes for the decoy
  const C = p.chaff ? { c: 1 } : cmOf(tg); floater(tg.x, ty - 24, C && C.f && p.seeker !== 'radar' ? 'FLARES: MISSILE DECOYED' : C && C.c ? 'CHAFF: MISSILE DECOYED' : 'MISSILE DODGED', '#ffd0a0', 1.4, 16);
  return true;
}
