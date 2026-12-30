// ---------------------------------------------------------------------------
// TRUE PROPORTIONS (James, 29 Dec 2026: "the proportions of every unit should be accurate but can be scaled so things like ships
// or tanks can go on the same map"). Every aircraft and ship is measured against the real one, and where the first drawing was
// short in the tail or wide in the wing, BEND stretches it: Air.bend (02z_air.js) sends each place on the drawing to its true
// place, so the lines that draw it stay as they were. Men, stars and roundels are moved, not stretched (Air.still).
// ---------------------------------------------------------------------------
/* The real thing, in metres: L long, W wide; tail: from the main rotor's shaft to the furthest reach of the tail rotor; nose:
   how far the nose is ahead of that shaft. as: at the ships' scale, or a missile drawn larger to be seen, so only its shape is held to this. test/unit.py
   measures every model against this table. Lengths leave out rotors; a swing-wing jet is measured at the sweep it is drawn at */
const TRUE = {
  kiowa: { L: 10.14, W: 2.22, tail: 7.14, nose: 2.64, by: 'drawing' },   // OH-58D, the unarmed one: over its tailplane; pitot tube to tail skid
  huey: { L: 12.77, W: 2.6, tail: 10.3, nose: 3.5 }, apache: { L: 13.6, W: 3.28, tail: 9.44, nose: 4.8 }, ah64: { L: 14.96, W: 5.23, tail: 10.41, nose: 5.3 }, uh60: { L: 15.26, W: 4.38, tail: 11.58, nose: 5 },   // W: the UH-60's tailplane, the gunships' stub wings
  mh6: { L: 7.5, tail: 5.83, nose: 2.25 }, chinook: { L: 15.54, W: 3.78 }, ch53: { L: 22.35, tail: 18.15, nose: 6.8 }, gazelle: { L: 9.53, tail: 6.72, nose: 2.8 }, lynx: { L: 12.4, tail: 8.76, nose: 4.57 }, puma: { L: 14.06, tail: 10.65, nose: 4.45 },
  hind: { L: 17.5, tail: 11.14 }, hip: { L: 18.22, tail: 14.59, nose: 4.9 }, mi26: { L: 33.7, tail: 24.03, nose: 11.9 }, v80: { L: 15, W: 7.34 },   // V-80: over its stub wings; two rotors on one mast, no tail rotor
  a10: { L: 16.26, W: 17.53 }, f111a: { L: 22.4, W: 19.2 }, f111d: { L: 22.4, W: 9.74 }, f4: { L: 19.2, W: 11.7 }, phantom: { L: 17.55, W: 11.7 }, f104: { L: 16.66, W: 7.7 },   // over its tip tanks
  f15: { L: 19.43, W: 13.05 }, f19: { L: 20.09, W: 13.2 }, f14: { L: 19.1, W: 14.9 }, cf18: { L: 17.1, W: 12.3 }, tornado: { L: 16.72, W: 12.1 }, harrier: { L: 14.12, W: 9.25 },   // CF-18 over its wingtip missiles; F-14 and Tornado at mid sweep
  b52: { L: 49.05, W: 56.39 }, b1: { L: 44.5, W: 30.4 }, c130: { L: 29.79, W: 40.41 }, ac130: { L: 29.79, W: 40.41 }, an12: { L: 33.1, W: 38 }, c141: { L: 51.3, W: 48.7 }, e3: { L: 46.61, W: 44.42 },
  sr71: { L: 32.74, W: 16.94 }, tr1: { L: 19.2, W: 31.39 }, su25: { L: 15.53, W: 14.36 }, mig23: { L: 17.1, W: 13.97 }, su22: { L: 19.02, W: 13.68 }, tu95: { L: 46.2, W: 50.1 }, mig25: { L: 21.55, W: 13.42 }, an2: { L: 12.4, W: 18.18 },
  tu22m: { L: 42.46, W: 23.3 }, tu160: { L: 54.1, W: 35.6 }, kh22: { L: 11.3, W: 3 },   // both bombers with the wings swept back to 65 degrees
  lun: { L: 73.8, W: 44, as: 1 }, moskit: { L: 9.4, W: 2.1, as: 1 },   // the span of the Moskit's wings unfolded
  juliett: { L: 85.9, W: 9.7, as: 1 }, whiskey: { L: 76, W: 6.4, as: 1 }, sh2: { L: 12.2, W: 3.7, tail: 9.3 }, p6: { L: 10.8, W: 2.5, as: 1 }, asroc: { L: 4.6, W: 1.44, as: 1 },
  osa: { L: 38.6, W: 7.64, as: 1 }, u206: { L: 48.6, W: 4.6, as: 1 }, la: { L: 110.3, W: 11.6, as: 1 }, p15: { L: 5.8, W: 2.4, as: 1 }, tlam: { L: 5.56, W: 2.67, as: 1 },   // the Los Angeles over her stern planes; submarines at the ships' scale; the span of the P-6's wings unfolded
  dd: { L: 171.6, W: 16.8, as: 1 }, bb: { L: 270.4, W: 33, as: 1 }, lha: { L: 254, W: 40.2, as: 1 }, lst: { L: 159.2, W: 21.2, over: 171.3, as: 1 },   // over: with her derrick arms, which are a model of their own
};
/* a map from drawn metres to true ones through the points [drawn, true], straight between them and beyond the ends; sym: the same on both sides */
function bendMap(P, sym) {
  const go = (v, a, b) => { let i = 1; while (i < P.length - 1 && v > P[i][a]) i++; const p = P[i - 1], q = P[i]; return p[b] + (v - p[a]) * (q[b] - p[b]) / (q[a] - p[a]); }, f = (a, b) => sym ? v => v < 0 ? -go(-v, a, b) : go(v, a, b) : v => go(v, a, b);
  return { to: f(0, 1), back: f(1, 0) };
}
const EVEN = k => [[0, 0], [10, 10 * k]], SAME = EVEN(1), byRatio = k => ({ x: EVEN(1 / k), y: EVEN(k) });   // byRatio: wider by k and shorter by k
const SHIP_PX = .526;
/* James, 30 Dec: "Each type of unit eg land units should all be in proportion to each other but they can be proportionally different from air or sea units".
   Sea: ships, submarines, missile boats, the hovercraft and the Lun are all at SHIP_PX. Land and helicopters: VX_PPM. test/unit.py holds them to it */
const BEND = {
  /* helicopters, at true size. x: tail, where the boom leaves the cabin, the main rotor's shaft, nose. The shaft sits well ahead of the middle, and a long
     tail carries the tail rotor clear of the main one: ROTORS (08h_moving.js) goes with these */
  huey: { x: [[-6.41, -6.4], [-1.7, .8], [-1, 1.3], [.97, 2.9], [5.56, 6.4]], y: SAME },
  apache: { x: [[-6.76, -6.8], [-1.18, -.3], [.55, 1.9], [6.37, 6.6]], y: SAME },
  ah64: { x: [[-7.93, -7.65], [-2.38, -1.3], [1.19, 2], [6.94, 7.25]], y: SAME },
  uh60: { x: [[-7.9, -7.7], [-2.6, -1.9], [1.65, 2.6], [7.2, 7.6]], y: SAME },
  mh6: { x: [[-4.48, -3.8], [-.2, .3], [.9, 1.55], [3.93, 3.75]], y: SAME },
  chinook: { x: SAME, y: [[0, 0], [1, 1.26], [1.62, 1.89]] },
  ch53: { x: [[-10.94, -11.2], [-4, -1.6], [-2.3, .2], [1.73, 4.4], [10.6, 11.2]], y: SAME },
  gazelle: { x: [[-5.3, -4.77], [-.69, .5], [.55, 1.95], [4, 4.76]], y: SAME },
  puma: { x: [[-8.07, -7.03], [-1.52, 0], [.69, 2.6], [6.41, 7.05]], y: SAME },
  hind: { x: [[-9.38, -9.7], [-5.5, -5.5], [0, 0], [10, 10]], y: SAME },
  hip: { x: [[-9.47, -9.2], [-3.47, -1.7], [-2.35, -.5], [1.41, 4.1], [8.63, 9]], y: SAME },
  mi26: { x: [[-14.6, -16.8], [-5.5, -5.3], [-3.45, -3], [3.1, 4.8], [13.8, 16.7]], y: SAME },
  v80: { x: EVEN(.904), y: SAME },
  /* fixed wing: here length against span is put right; AIR_UP below brings each to the one scale */
  f111: { x: EVEN(1.06), y: [[0, 0], [1.5, 1.4], [4.3, 3.78], [7.8, 7.45]] }, f4: byRatio(.968), f15: byRatio(.969), f19: byRatio(.958), f14: { x: SAME, y: [[0, 0], [2.7, 2.7], [5.8, 6.6]] }, cf18: byRatio(.962), tornado: byRatio(.955),
  harrier: { x: EVEN(1.197), y: SAME }, b1: byRatio(.938), c130: { x: EVEN(.93), y: [[0, 0], [1.1, 1.1], [3.28, 3.2], [6.72, 6.4], [11.1, 12.7]] }, an12: { x: SAME, y: [[0, 0], [6.9, 6.9], [11.1, 11.8]] },
  e3: { x: [[-11.1, -11.7], [-4.48, -4.48], [11.7, 12.3]], y: EVEN(.95) }, tr1: byRatio(.954), su25: byRatio(.955),
  /* ships, all at SHIP_PX. NAVY, BEAM and GUNK (07zb_navy.js) go with these */
  dd: { x: EVEN(1.01), y: EVEN(.685) }, bb: { x: EVEN(1.011), y: EVEN(1.011) }, lha: { x: EVEN(1.352), y: EVEN(.93) }, lst: { x: EVEN(1.115), y: EVEN(.75) }, lstRamp: { x: EVEN(.7), y: SAME },
};
/* Everything that flies is at the helicopters' scale (James, 30 Dec: units of a kind in proportion to each other). The fixed-wing aircraft were each
   drawn to fill their old sprite's frame, a Hercules at 60% and a B-52 at 45%: AIR_UP is how much larger each is made, on top of BEND */
const AIR_UP = { a10: 1.107, f111: 1.295, f4: 1.224, phantom: 1.155, f104: 1.111, f15: 1.278, f19: 1.295, f14: 1.128, cf18: 1.213, tornado: 1.070, su25: 1.086, mig23: 1.155, su22: 1.218, mig25: 1.239, an2: 1.115, tr1: 1.436, sr71: 1.667, c130: 1.611, an12: 1.611, tu95: 1.768, e3: 1.946, b1: 2.164, b52: 2.248, c141: 2.248 };
AIR_UP.ac130 = AIR_UP.mc130 = AIR_UP.c130; for (const q of 'abcd') AIR_UP['f111' + q] = AIR_UP.f111;
const airUp = a => AIR_UP[a.spr || a.k] || 1;
/* the same for things the game draws over a model (propellers, missile tubes): a place on the drawing, in art pixels */
const BENT = {};
function bent(k, x, y) { const B = BENT[k] || (BENT[k] = BEND[k] ? { X: bendMap(BEND[k].x), Y: bendMap(BEND[k].y, true) } : {}), m = VX_PPM, u = AIR_UP[k] || 1; return B.X ? [B.X.to(x / m) * m * u, B.Y.to(y / m) * m * u] : [x * u, y * u]; }
