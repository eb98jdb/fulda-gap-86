// ---------------------------------------------------------------------------
// F-104G STARFIGHTER (James, 22 Dec): a West German fast strike along a road. By late 1986 the Luftwaffe had one
// Starfighter wing left, Jagdbombergeschwader 34 "Allgäu" at Memmingen, which flew them until October 1987. One very
// quick, low pass that lays a stick of bombs down the road: it arrives before a Hog would and is gone again.
//   - Shilkas hardly get a shot at it (their cover takes F104.aura off the bombs' damage, against half for the A-10), and it
//     outruns most SAMs. It carries no flares or chaff, so a missile from ahead can still hit.
//   - One pass, unguided bombs: good on riflemen, trucks and BMPs bunched on a road, poor against tanks.
//   - Aimed by eye: grounded whenever the Hogs are.
// ---------------------------------------------------------------------------
const F104 = {
  call: 'ALLGÄU 1', col: '#c8d8a8',
  spd: 900, from: -1000,   // much faster than the F-111 (720) and the A-10 (400)
  gap: 210,                // the second aircraft of a pair flies this far behind
  T: .55, lead: 270,       // seconds a bomb falls, and how far short of its mark it is let go
  scatter: 13,             // how far a bomb lands from its mark, each way
  splash: 38, aura: .8,
  say: {
    cast: ['Allgäu One, Starfighter out of Memmingen. One pass, very fast. Keep your heads down.', 'Blackhorse, Allgäu One. Running in low along the road. Bombs in five seconds.', 'Allgäu One, target in sight. You will hear us when we are gone.'],
    pair: ['Allgäu flight, two Starfighters. One pass each, straight down the road.', 'Blackhorse, Allgäu One with a wingman. Two sticks of bombs, coming now.'],
    good: ['Good bombs, they are burning. Allgäu One is going home.', 'Direct hits on the road. Allgäu One, returning to Memmingen.'],
    up: ['Memmingen has a second Starfighter for you. From now on we fly as a pair.'],
    none: ['Bombs away, no good hits. We only get one pass.'],
    grounded: ['Negative, Blackhorse. We cannot see the road. The Starfighters stay at Memmingen.'],
  },
};
ABIL.f104 = { name: 'F-104 Starfighter', key: '7', cd: 40, desc: 'A West German Starfighter makes one very fast pass and lays a stick of bombs along the road. It arrives sooner than an A-10 and Shilkas hardly touch it. Good on columns of infantry and light vehicles, poor against tanks. Grounded in fog, storms and at night.' };
ABIL_LV.f104 = { cost: [200], names: ['F-104 Starfighter', 'F-104 Pair'],
  up: ['A second Starfighter follows the first down the same line with its own stick of bombs'],
  descs: [null, 'Two West German Starfighters, one behind the other, each laying a stick of bombs along the road in a single very fast pass. Good on columns of infantry and light vehicles, poor against tanks. Grounded in fog, storms and at night.'],
  st: [{ n: 1, bombs: 5, dmg: 165, len: 280, cd: 40 }, { n: 2, bombs: 5, dmg: 165, len: 280, cd: 40 }] };
AIR_ID.f104 = ['F-104G Starfighter', 'Jagdbombergeschwader 34 "Allgäu", Luftwaffe, Memmingen'];
LOW_AIR.f104 = 1;
CM.f104 = null;   /* no flares or chaff: its speed is its defence */
STRIKE_N.f104 = 'F-104 Starfighter';
HINT_TXT.f104 = ['F-104 Starfighter', 'The last West German Starfighters are being thrown in (key 7). One very fast pass drops a line of bombs along the road, sooner than an A-10 and with little to fear from Shilkas. Use it on infantry and light vehicles bunched on a road, and keep the A-10 for tanks.'];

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

function castF104(x, y) {
  if (!wx().a10) { RADIO.say(F104.call, pick(F104.say.grounded), { col: F104.col, key: 'gnd_f104', gap: 6 }); return false; }
  const A = abil('f104'), { cx, cy, ux, uy } = strikeLine(x, y, 45), S = { k: 'f104', kills: 0 };
  for (let i = 0; i < A.n; i++) G.air.push({ k: 'f104', spr: 'f104', S, cx, cy, ux, uy, p: F104.from - i * F104.gap, spd: F104.spd, next: 0, bombs: A.bombs, dmg: A.dmg, len: A.len, last: i === A.n - 1 });
  G.abil.f104 = A.cd; AU.jet(cx - ux * 900, cx + ux * 900, 1.9); AU.howl104(cx - ux * 900, cx + ux * 900);
  RADIO.pick(F104.call, A.n > 1 ? F104.say.pair : F104.say.cast, { col: F104.col, key: 'f104' });
  return true;
}
function updF104(a, dt) {
  a.p += a.spd * dt; a.x = a.cx + a.ux * a.p; a.y = a.cy + a.uy * a.p; a.ang = Math.atan2(a.uy, a.ux);
  if (Math.random() < dt * 26) FX.blob(a.x - a.ux * 24, a.y - a.uy * 24, RAMP.smoke, 1.5, 4, rand(.6, 1), { a: .3, z: 40 });   // the J79's smoke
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
// the aiming strip: the line of bombs along the road, one ring to a bomb
function drawAimF104(x, y) {
  const A = abil('f104'), hl = A.len / 2, { cx, cy, ux, uy } = strikeLine(x, y, 45), nx = -uy, ny = ux, w = F104.splash; aimTurnHandle(cx + ux * hl, cy + uy * hl, cx, cy);
  ctx.fillStyle = 'rgba(255,120,50,.14)'; ctx.beginPath(); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) ctx.lineTo(cx + ux * hl * a + nx * w * b, cy + uy * hl * a + ny * w * b); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,150,80,.85)'; ctx.lineWidth = 2; ctx.setLineDash([10, 6]); ctx.stroke(); ctx.setLineDash([]);
  for (let i = 0; i < A.bombs; i++) { const s = -hl + i * A.len / (A.bombs - 1), px = cx + ux * s, py = cy + uy * s; ctx.beginPath(); ctx.arc(px, py, 7, 0, TAU); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(cx + ux * (hl + 26), cy + uy * (hl + 26)); ctx.lineTo(cx + ux * (hl + 10) + nx * 10, cy + uy * (hl + 10) + ny * 10); ctx.moveTo(cx + ux * (hl + 26), cy + uy * (hl + 26)); ctx.lineTo(cx + ux * (hl + 10) - nx * 10, cy + uy * (hl + 10) - ny * 10); ctx.stroke();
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
