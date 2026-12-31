// ---------------------------------------------------------------------------
// TRUE PROPORTIONS (James, 29 Dec 2026: "the proportions of every unit should be accurate but can be scaled so things like ships
// or tanks can go on the same map"). Every aircraft and ship is measured against the real one, and where the first drawing was
// short in the tail or wide in the wing, BEND stretches it: Air.bend (02z_air.js) sends each place on the drawing to its true
// place, so the lines that draw it stay as they were. Men, stars and roundels are moved, not stretched (Air.still).
// ---------------------------------------------------------------------------
/* The real thing, in metres: L long, W wide; tail: from the main rotor's shaft to the furthest reach of the tail rotor; nose:
   how far the nose is ahead of that shaft. as: at the ships' scale, or a missile drawn larger to be seen, so only its shape is held to this. test/unit.py
   measures every model against this table. by: what its shape from above was checked against, for the drawing work still to do (James, 30 Dec): 'drawing',
   a published plan seen and measured; 'photo', only a photograph from above; 'estimate', side views, written sizes or nothing. gap: what is missing, or
   that the plan is of a near relative. python3 test/true_list.py prints what still needs work. Lengths leave out rotors; a swing-wing jet is measured at the sweep it is drawn at */
const TRUE = {
  kiowa: { L: 10.14, W: 2.22, tail: 7.14, nose: 2.64, by: 'drawing' },   // OH-58D, the unarmed one: over its tailplane; pitot tube to tail skid
  huey: { L: 12.77, W: 2.6, tail: 10.3, nose: 3.5, by: 'drawing' }, apache: { L: 13.6, W: 3.28, tail: 9.44, nose: 4.8, by: 'drawing' }, ah64: { L: 14.96, W: 5.23, tail: 10.41, nose: 5.3, by: 'drawing' }, uh60: { L: 15.26, W: 4.38, tail: 11.58, nose: 5, by: 'estimate', gap: 'no record of a plan being checked' },   // W: the UH-60's tailplane, the gunships' stub wings
  mh6: { L: 7.5, tail: 5.83, nose: 2.25, by: 'drawing' }, chinook: { L: 15.54, W: 3.78, by: 'drawing' }, hh53: { L: 21.4, W: 6.8, tail: 15.54, nose: 7.7, by: 'drawing', gap: 'of the CH-53D, the same airframe' }, ch53: { L: 22.35, tail: 18.15, nose: 6.8, by: 'drawing', gap: 'of the CH-53D' }, gazelle: { L: 9.53, tail: 6.72, nose: 2.8, by: 'drawing' }, lynx: { L: 12.4, tail: 8.76, nose: 4.57, by: 'drawing' }, puma: { L: 14.06, tail: 10.65, nose: 4.45, by: 'drawing' },
  hind: { L: 17.5, tail: 11.14, by: 'drawing', gap: 'of the early nose' }, hip: { L: 18.22, tail: 14.59, nose: 4.9, by: 'drawing' }, mi26: { L: 33.7, tail: 24.03, nose: 11.9, by: 'estimate', gap: 'no record of a plan being checked' }, v80: { L: 15, W: 7.34, by: 'drawing', gap: 'of the later Ka-50' },   // V-80: over its stub wings; two rotors on one mast, no tail rotor
  a10: { L: 16.26, W: 17.53, by: 'drawing' }, f111a: { L: 22.4, W: 19.2, by: 'estimate', gap: 'no record of a plan being checked' }, f111d: { L: 22.4, W: 9.74, by: 'estimate', gap: 'no record of a plan being checked' }, f4: { L: 19.2, W: 11.7, by: 'drawing' }, phantom: { L: 17.55, W: 11.7, by: 'drawing', gap: 'of the F-4 in general, not the British one' }, f104: { L: 16.66, W: 7.7, by: 'estimate', gap: 'no record of a plan being checked' },   // over its tip tanks
  f15: { L: 19.43, W: 13.05, by: 'drawing' }, f19: { L: 20.09, W: 13.2, by: 'estimate', gap: 'an invented aircraft: no real one to check' }, f14: { L: 19.1, W: 14.9, by: 'drawing' }, cf18: { L: 17.1, W: 12.3, by: 'drawing' }, tornado: { L: 16.72, W: 12.1, by: 'drawing' }, harrier: { L: 14.12, W: 9.25, by: 'drawing' },   // CF-18 over its wingtip missiles; F-14 and Tornado at mid sweep
  b52: { L: 49.05, W: 56.39, by: 'drawing', gap: 'of the B-52H, with bigger engines' }, b1: { L: 44.5, W: 30.4, by: 'drawing' }, c130: { L: 29.79, W: 40.41, by: 'drawing' }, ac130: { L: 29.79, W: 40.41, by: 'drawing' }, an12: { L: 33.1, W: 38, by: 'drawing' }, c141: { L: 51.3, W: 48.7, by: 'drawing' }, e3: { L: 46.61, W: 44.42, by: 'drawing' },
  sr71: { L: 32.74, W: 16.94, by: 'drawing' }, tr1: { L: 19.2, W: 31.39, by: 'drawing' }, su25: { L: 15.53, W: 14.36, by: 'drawing' }, mig23: { L: 17.1, W: 13.97, by: 'drawing' }, su22: { L: 19.02, W: 13.68, by: 'drawing' }, tu95: { L: 46.2, W: 50.1, by: 'drawing' }, mig25: { L: 21.55, W: 13.42, by: 'drawing' }, an2: { L: 12.4, W: 18.18, by: 'drawing' },
  tu22m: { L: 42.46, W: 23.3, by: 'drawing' }, tu160: { L: 54.1, W: 35.6, by: 'drawing' }, kh22: { L: 11.3, W: 3, by: 'estimate', gap: 'published sizes only' }, kh15: { L: 4.78, W: .8, by: 'drawing', gap: 'of the anti-radar version, the same but for its nose' },   // both bombers with the wings swept back to 65 degrees
  lun: { L: 73.8, W: 44, as: 1, by: 'drawing' }, moskit: { L: 9.4, W: 2.1, as: 1, by: 'estimate', gap: 'published sizes only' },   // the span of the Moskit's wings unfolded
  juliett: { L: 85.9, W: 9.7, as: 1, by: 'drawing' }, whiskey: { L: 76, W: 6.4, as: 1, by: 'estimate', gap: 'side views' }, sh2: { L: 12.2, W: 3.7, tail: 9.3, by: 'estimate', gap: 'no record of a plan being checked' }, p6: { L: 10.8, W: 2.5, as: 1, by: 'estimate', gap: 'published sizes only' }, asroc: { L: 4.6, W: 1.44, as: 1, by: 'estimate', gap: 'published sizes only' },
  osa: { L: 38.6, W: 7.64, as: 1, by: 'photo', gap: 'an overhead photograph, perhaps of a model' }, u206: { L: 48.6, W: 4.6, as: 1, by: 'drawing' }, la: { L: 110.3, W: 11.6, as: 1, by: 'drawing', gap: 'of a later boat with vertical launch tubes' }, p15: { L: 5.8, W: 2.4, as: 1, by: 'estimate', gap: 'published sizes only' }, tlam: { L: 5.56, W: 2.67, as: 1, by: 'estimate', gap: 'published sizes only' },   // the Los Angeles over her stern planes; submarines at the ships' scale; the span of the P-6's wings unfolded
  dd: { L: 171.6, W: 16.8, as: 1, by: 'drawing', gap: 'of her sister ship, USS Conolly' }, bb: { L: 270.4, W: 33, as: 1, by: 'drawing' }, lha: { L: 254, W: 40.2, as: 1, by: 'drawing' }, lst: { L: 159.2, W: 21.2, over: 171.3, as: 1, by: 'photo', gap: 'an overhead photograph of her sister, USS Racine, at a slant' },   // over: with her derrick arms, which are a model of their own
};
/* The same for everything on the ground, at VX_PPM: hull length and width, guns left out. fit: how long the model is with what hangs over the ends (a spade, drums, an aerial) */
const TRUE_LAND = {
  brdm: { L: 5.75, W: 2.35, by: 'drawing' }, at5: { L: 5.75, W: 2.35, by: 'drawing', gap: 'the hull; only part of the launcher' }, btr70: { L: 7.54, W: 2.8, by: 'drawing' }, bmp: { L: 6.74, W: 3.15, by: 'drawing' }, bmd: { L: 5.4, W: 2.63, by: 'drawing' },
  pt76: { L: 6.91, W: 3.15, by: 'drawing' }, t55ad: { L: 6.2, W: 3.27, by: 'drawing', gap: 'of a T-55A, without the Drozd tubes' }, t64: { L: 6.45, W: 3.41, by: 'drawing' }, t72: { L: 6.95, W: 3.59, by: 'estimate', gap: 'no record of a plan being checked' }, t80: { L: 6.98, W: 3.58, by: 'estimate', gap: 'no record of a plan being checked' }, shilka: { L: 6.54, W: 3.13, by: 'drawing' },
  sa8: { L: 9.14, W: 2.8, by: 'estimate', gap: 'side views' }, sa13: { L: 6.45, W: 2.85, by: 'drawing' }, grad: { L: 7.35, W: 2.7, by: 'drawing' }, tos: { L: 6.95, W: 3.59, by: 'drawing', gap: 'of the later TOS-1A; the launcher from front and side views' },
  stilet: { L: 7.8, W: 3.1, by: 'estimate', gap: 'photographs from the ground' }, mtu: { L: 11.64, W: 3.3, by: 'estimate', gap: 'nothing from above but the T-55 hull' }, mtuE: { L: 7, W: 3.27, by: 'estimate', gap: 'nothing from above but the T-55 hull' },
  r145: { L: 7.56, W: 2.82, fit: 8.3, by: 'drawing', gap: 'of the BTR-60PU' }, bossSpot: { L: 6.74, W: 2.94, by: 'estimate', gap: 'side view of the turret; the hull is the BMP-1' }, bossCmd: { L: 6.74, W: 2.94, by: 'drawing', gap: 'the BMP-1 hull only' }, jeep: { L: 3.35, W: 1.6, by: 'drawing' },
  'veh.abramsA1': { L: 7.92, W: 3.66, by: 'drawing' }, 'veh.abrams': { L: 7.92, W: 3.66, by: 'drawing', gap: 'of the M1A1' }, 'veh.bradley': { L: 6.55, W: 3.2, by: 'drawing' }, 'veh.itv': { L: 4.86, W: 2.69, by: 'drawing' }, 'veh.m163': { L: 4.86, W: 2.69, by: 'estimate', gap: 'side, front and rear views of the turret; the hull is the M113' },
  'veh.m109': { L: 6.2, W: 3.15, by: 'drawing', gap: 'of a later model, its gun cut off' }, 'veh.m110': { L: 5.7, W: 3.15, fit: 6.7, by: 'estimate', gap: 'no record of a plan being checked' }, 'veh.mlrs': { L: 6.9, W: 2.97, by: 'drawing' }, 'veh.gepard': { L: 6.9, W: 3.3, by: 'drawing' }, 'veh.ace': { L: 6.25, W: 3.2, by: 'estimate', gap: 'a view at an angle' },
  'veh.striker': { L: 4.83, W: 2.28, by: 'drawing' }, 'veh.viper': { L: 5.25, W: 2.8, fit: 7.9, by: 'drawing', gap: 'the FV432; nothing for the Giant Viper trailer' }, 'veh.rapamb': { L: 5.25, W: 2.8, fit: 5.9, by: 'drawing' },
  'veh.lance': { L: 6.6, W: 2.8, by: 'estimate', gap: 'nothing from above' }, 'veh.lanceLoader': { L: 6.6, W: 2.8, by: 'estimate', gap: 'nothing from above' }, 'veh.hawk': { by: 'estimate', gap: 'nothing from above' }, 'veh.hawkLoader': { by: 'estimate', gap: 'nothing from above' }, 'veh.hawkRadar': { by: 'estimate', gap: 'nothing from above' },
  'veh.m992': { L: 6.8, W: 3.15, fit: 7.7, by: 'drawing' }, 'veh.q37': { by: 'estimate', gap: 'nothing from above' }, 'veh.gama': { L: 5.75, W: 2.13, by: 'drawing', gap: 'of a plain one, without the radar' }, 'veh.m577': { L: 4.86, W: 2.69, by: 'drawing' },
  'veh.m978': { L: 10.2, W: 2.44, by: 'estimate', gap: 'side, front and rear views' }, 'veh.sup.load': { L: 10.2, W: 2.44, by: 'estimate', gap: 'side, front and rear views' }, 'veh.sup.m548': { L: 5.75, W: 2.69, by: 'drawing', gap: 'of one carrying missiles' }, 'veh.sup.rapRover': { L: 4.9, W: 2, by: 'drawing', gap: 'of the Series 109' }, 'veh.sup.box': { L: 7.9, W: 2.46, by: 'drawing', gap: 'cab and bonnet; the back from a side view' },
  m198: { W: 2.79, by: 'drawing' }, 'train.loco': { L: 17.5, by: 'estimate', gap: 'nothing from above' }, 'train.box': { L: 14.7, by: 'estimate', gap: 'nothing from above' }, 'train.flat': { L: 14.7, by: 'estimate', gap: 'nothing from above' },
  aist: { L: 47.3, W: 17.8, sea: true, by: 'estimate', gap: 'side view' },   // at the ships' scale
  /* no real one of its own */
  boss: { like: 't80', by: 'estimate', gap: 'a T-80 drawn larger on purpose' }, ramx: { by: 'estimate', gap: 'an invented aircraft: no real one to check' },
};
const TRUE_BY = ['drawing', 'photo', 'estimate'];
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
