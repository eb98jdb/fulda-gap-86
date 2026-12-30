// ---------------------------------------------------------------------------
// F-104G STARFIGHTER (James, 22 Dec): one of the strikes the forward air controller calls at random, from mission 23
// (it was a call-in button for one build). A West German fast strike along a road. By late 1986 the Luftwaffe had one
// Starfighter wing left, Jagdbombergeschwader 34 "Allgäu" at Memmingen, which flew them until October 1987. One very
// quick, low pass that lays a stick of bombs down the road: it arrives before a Hog would and is gone again.
//   - Shilkas hardly get a shot at it (their cover takes F104.aura off the bombs' damage, against half for the A-10), and it
//     outruns most SAMs. It carries no flares or chaff, so a missile from ahead can still hit.
//   - One pass, unguided bombs: good on riflemen, trucks and BMPs bunched on a road, poor against tanks.
//   - Aimed by eye: never called when the Hogs are grounded.
// ---------------------------------------------------------------------------
const F104 = {
  call: 'ALLGÄU 1', col: '#c8d8a8',
  spd: 900, from: -1000,   // much faster than the F-111 (720) and the A-10 (400)
  gap: 210,                // the second aircraft of a pair flies this far behind
  T: .55, lead: 270,       // seconds a bomb falls, and how far short of its mark it is let go
  scatter: 13,             // how far a bomb lands from its mark, each way
  splash: 38, aura: .8, bombs: 5, dmg: 165, len: 280,
  share: .5, shareHog: .35, // how often Nail sends one instead of the Phantoms on a soft bunch, and instead of a Hog on anything up to a BMP
  pair: .35,               // how often two come
  say: {
    cast: ['Allgäu One, Starfighter out of Memmingen. One pass, very fast.', 'Blackhorse, Allgäu One. Running in low along the road. Bombs in five seconds.', 'Allgäu One, target in sight. You will hear us when we are gone.'],
    pair: ['Allgäu flight, two Starfighters. One pass each, straight down the road.', 'Blackhorse, Allgäu One with a wingman. Two sticks of bombs, coming now.'],
    good: ['Good bombs, they are burning. Allgäu One is going home.', 'Direct hits on the road. Allgäu One, returning to Memmingen.'],
    none: ['Bombs away, no good hits. We only get one pass.'],
    nail: ['Allgäu One, Nail. Troops and light vehicles bunched on the road. One pass, cleared hot.', 'Starfighters, this is Nail. Soft targets on the road, I am marking with smoke. Cleared hot.'],
  },
};
AIR_ID.f104 = ['F-104G Starfighter', 'Jagdbombergeschwader 34 "Allgäu", Luftwaffe, Memmingen'];
LOW_AIR.f104 = 1;
CM.f104 = null;   /* no flares or chaff: its speed is its defence */
STRIKE_N.f104 = 'F-104 Starfighter';
HINT_TXT.f104Intro = ['F-104 Starfighter', 'Your Forward Air Controller can now call in West German Starfighters. One very fast pass drops a line of bombs along the road, with little to fear from Shilkas. He uses them now and then on infantry and light vehicles, and keeps the Hogs for tanks.'];
HINT_TXT.f104 = ['F-104 Starfighter', 'Your Forward Air Controller has called in West German Starfighters. One very fast pass drops a line of bombs along the road, with little to fear from Shilkas. He uses them now and then on infantry and light vehicles, and keeps the Hogs for tanks.'];

function f104Sprite() {
  // seen from above, nose to the right: a long needle of a fuselage, stub wings with tip tanks set well back, a small tailplane
  // on top of the fin right at the tail, and the grey and olive splinter camouflage of the Luftwaffe
  const pm = new PM(46, 24), cy = 12, gy = hexc('#565c5e'), ol = hexc('#4c5036'), g = (x, y) => (Math.floor((x + y * .8) / 7) + (y > cy ? 1 : 0)) % 2 ? gy : ol;
  const dk = hexc('#24282a'), lt = hexc('#8a9290');
  pm.poly([[3, cy - 1.6], [12, cy - 2.4], [27, cy - 2.4], [34, cy - 1.6], [41, cy - .6], [41, cy + .6], [34, cy + 1.6], [27, cy + 2.4], [12, cy + 2.4], [3, cy + 1.6]], g);
  pm.line(41, cy, 45, cy, hexc('#1e2022'));                                                              // the long pitot
  pm.rect(37, cy - 1, 4, 2, hexc('#34383a'));                                                            // radome
  for (const sd of [-1, 1]) {
    pm.poly([[23, cy + sd * 2], [20, cy + sd * 8], [15, cy + sd * 8], [14, cy + sd * 2]], g);            // stub wing, straight and thin
    pm.line(23, cy + sd * 3, 20, cy + sd * 8, lt);                                                       // its leading edge catching the light
    pm.rect(12, cy + sd * 9 - (sd < 0 ? 1 : 0), 12, 2, g); pm.set(24, cy + sd * 9, lt); pm.set(11, cy + sd * 9, dk);   // wingtip tank
    pm.rect(17, cy + sd * 5, 5, 1, hexc('#2e3428')); pm.rect(26, cy + sd * 3 - (sd < 0 ? 0 : 0), 2, 1, dk);           // bombs on the pylon, and the intake
    pm.rect(18, cy + sd * 7, 2, 1, hexc('#d8d8d0')); pm.set(18, cy + sd * 7, dk);                         // the black and white cross
    pm.poly([[7, cy + sd * 1], [5, cy + sd * 5], [2, cy + sd * 5], [2, cy + sd * 1]], g);                // tailplane
  }
  pm.line(2, cy, 13, cy, dk); pm.line(3, cy, 8, cy, lt);                                                 // the fin, seen edge on
  pm.rect(29, cy - 1, 5, 2, PAL.glass); pm.set(32, cy - 1, PAL.glassL); pm.set(31, cy, dk);              // canopy
  pm.set(1, cy, PAL.blk); pm.set(2, cy, hexc('#3a3632'));                                                // the single J79
  return finish(pm, .2, .3);
}

// n Starfighters along the road through (x, y)
function launchF104(x, y, n, dz) {
  const nr = nearestRoad(x, y), ux = Math.cos(nr.ang + Math.PI), uy = Math.sin(nr.ang + Math.PI), S = { k: 'f104', kills: 0, dz };
  for (let i = 0; i < n; i++) G.air.push({ k: 'f104', spr: 'f104', S, cx: nr.x, cy: nr.y, ux, uy, p: F104.from - i * F104.gap, spd: F104.spd, next: 0, bombs: F104.bombs, dmg: F104.dmg, len: F104.len, last: i === n - 1, fac: true });
  AU.jet(nr.x - ux * 900, nr.x + ux * 900, 1.9); AU.howl104(nr.x - ux * 900, nr.x + ux * 900);
}
// called by Nail (updFAC in 07t_special.js)
function facF104(o, tg) {
  const n = Math.random() < F104.pair ? 2 : 1; o.cd = rand(FAC_CD[0], FAC_CD[1]);
  RADIO.pick(o.call, F104.say.nail, { col: OPS.fac.col, pri: 2 });
  setTimeoutG(2.5, () => RADIO.pick(F104.call, n > 1 ? F104.say.pair : F104.say.cast, { col: F104.col, pri: 1, key: 'f104' }));
  launchF104(tg.x, tg.y, n, o.dz); HINTS.add('f104', 3);
  FX.add({ k: 'c', x: o.x, y: o.y, z: 4, vx: (tg.x - o.x) * .8, vy: (tg.y - o.y) * .8, vz: 90, g: 300, life: 1, ramp: ['#e8e0d0', '#c8c0b0'], s: 1 });   // marking round
  o.firedT = G.t - 2; o.actT = G.t; o.actAt = [tg.x, tg.y]; o.actK = 'air'; o.heat += 35;
}
function updF104(a, dt) {
  a.p += a.spd * dt; a.x = a.cx + a.ux * a.p; a.y = a.cy + a.uy * a.p; a.ang = Math.atan2(a.uy, a.ux);
  if (Math.random() < dt * 26) FX.blob(a.x - a.ux * 24, a.y - a.uy * 24, RAMP.smoke, 1.5, 4, rand(.6, 1), { a: dryRun(a) ? .33 : .1, z: 40 });   // the J79's smoke
  while (a.next < a.bombs) {
    const s = -a.len / 2 + a.next * a.len / (a.bombs - 1); if (a.p < s - F104.lead) break;
    const w = F104.scatter * wx().f111Scatter, al = s + rand(-w, w), ac = rand(-w, w);
    G.proj.push({ k: 'bomb', x0: a.x, y0: a.y, x1: a.cx + a.ux * al - a.uy * ac, y1: a.cy + a.uy * al + a.ux * ac, t: 0, T: F104.T, z0: 50, dmg: a.dmg, splash: F104.splash, src: 'f104', p: .95, owner: { strike: a.S } });
    a.next++;
  }
  if (a.p < a.len / 2 + 1000) return true;
  if (a.last) RADIO.pick(F104.call, a.S.kills ? F104.say.good : F104.say.none, { col: F104.col, key: 'f104bda' });
  return false;
}
// the Starfighter's howl: a hollow moan over the ordinary jet noise, rising as it comes and sliding down as it goes
AU.howl104 = function (x0, x1) {
  if (!this.ctx || !this.on || !this.ok('howl104', 1)) return;
  const c = this.ctx, t = c.currentTime, D = 2.8, P = x => clamp(sX(x) / LW * 2 - 1, -1, 1);
  const o = c.createGain(); o.gain.value = .5 * this._trim; o.connect(this.gFx); const sd = c.createGain(); sd.gain.value = .6; o.connect(sd); sd.connect(this.rev);
  let dest = o; if (c.createStereoPanner) { dest = c.createStereoPanner(); dest.pan.setValueAtTime(P(x0), t); dest.pan.linearRampToValueAtTime(P(x1), t + D * .7); dest.connect(o); }
  const g = c.createGain(), f = this.filt('bandpass', 620, 1.6); f.connect(g); g.connect(dest);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.32, t + D * .42); g.gain.exponentialRampToValueAtTime(.0001, t + D);
  for (const [m, v] of [[1, 1], [1.013, .8], [2.02, .3]]) {
    const w = c.createOscillator(), wg = c.createGain(); w.type = 'triangle'; wg.gain.value = v;
    w.frequency.setValueAtTime(330 * m, t); w.frequency.exponentialRampToValueAtTime(610 * m, t + D * .4); w.frequency.exponentialRampToValueAtTime(260 * m, t + D);
    this.chain(w, wg, f); w.start(t); w.stop(t + D + .05);
  }
};
