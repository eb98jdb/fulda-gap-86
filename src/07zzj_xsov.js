// ---------------------------------------------------------------------------
// SOVIET EXPERIMENTAL UNITS (James, 29 Dec: "Build 1,2,4,5"). Four things NATO had hardly heard of in 1986, each met rarely
// and late in the campaign, with a "what on earth is that?" from the scouts:
//   stilet  1K11 Stilet, a laser on a minelayer's chassis (two built, 1982). It halts, holds its beam on one position's sights
//           and that position cannot shoot until the Stilet is dead, smoke is up, or the crew stops to cool the laser.
//   t55ad   T-55AD with Drozd, the Naval Infantry's tank that shoots missiles down (coast missions). Front of the turret only,
//           eight charges: guns, mines, shells and side shots are not stopped, nor missiles that dive on it.
//   v80     Kamov V-80, the prototype of the Ka-50 (first flew 1982). Fires laser-guided missiles from beyond most air defence,
//           flies on when an engine is hit, and goes home when it has fired eight. It never crosses the line.
//   tos     TOS-1 (developed in the early 1980s, first seen in Afghanistan 1988): thirty fuel-air rockets from a tank hull, at short
//           range. Killed with its rockets aboard it takes its neighbours with it.
// They are not in the wave plan (genWaves), so no other wave changes: xsovPlan() decides once a battle which of them come, and when.
// Models: 02wz_xsov.js. Test: test/xsov.py.
// ---------------------------------------------------------------------------
const XSOV = {
  kinds: ['stilet', 't55ad', 'v80', 'tos'],
  odds: { stilet: .45, t55ad: .7, v80: .45, tos: .45 },   // chance in a battle after the mission that introduces it, where it always comes
  most: 2,                                                // different kinds in one battle
  n: { t55ad: 2 },                                        // the tanks come as a pair
  waves: [.35, .85], delay: [6, 18],                      // which part of the battle, and seconds into the wave
  /* recorded in voice/common21.js: change a word here and it needs recording again (tools/voice/extra_xsov.py, test/xsov.py) */
  say: {
    blind: ['We are blind! Something has burned out our sights!', 'Everything went white! We cannot see to shoot!'],
    laser: ['It is a laser! Put smoke down or kill that vehicle!'],
    clear: ['The laser is dead. Sights are clearing.'],
    drozd: ['That tank just shot our missile out of the air!'],
    drozdCmd: ['Use guns and mines on it, or hit it from the side.'],
    drozdOut: ['Its launchers are empty. Missiles will get through now.'],
    v80fire: ['Missile launch from that helicopter! It is miles out!'],
    v80hit: ['We hit it! One engine is gone and it is still flying!'],
    v80home: ['It is turning for home. I hope they only built the one.'],
    v80dead: ['That strange helicopter is down! Somebody get a photograph!'],
    tosAim: ['The rocket tank has stopped! Its launcher is coming up!'],
    tosFire: ['Fuel-air rockets inbound! Everybody under cover!'],
    tosCook: ['Its rockets are going up! Stay well back!'],
    see: { trench: 'Something new on the road. Engaging!', arty: 'Fire mission on the new vehicle. Shot, over.', th: 'I have no idea what that is. Firing!', aa: 'Never seen one of those. Engaging!' },
    kill: ['Got it, whatever it was.', 'Scratch one mystery.'],
  },
};
const STILET = { r: 330, aim: 2.4, hold: 20, cd: [6, 9], sweep: .5, wx: { fog: .5, blizzard: .5, storm: .65, snow: .75, rain: .85 } };
const DROZD = { n: 8, reach: 44, arc: .7, p: .8, gap: .3, frag: 34, fragDmg: 40 };   // arc: radians either side of the gun, 80 degrees in all
const V80 = { r: [345, 395], n: 8, pair: 2, gap: [2.6, 3.4], settle: 2.4, stay: 95, limp: .6, dmg: 26 };
const TOS = { r: 185, aim: 5.5, n: 30, gap: .3, spread: [72, 58], hit: 44, dmg: 30, cap: .75, men: 60, sup: 9, look: .4 };
Object.assign(EDEF, {
  stilet: { name: '1K11 Stilet laser vehicle', hp: 380, spd: 38, arm: 1, bounty: 60, lives: 2, block: 'yes', dps: 0, r: 13 },
  t55ad: { name: 'T-55AD with Drozd', hp: 470, spd: 34, arm: 3, bounty: 45, lives: 2, block: 'at', dps: 16, r: 13 },
  v80: { name: 'Kamov V-80 prototype', hp: 420, spd: 74, arm: 1, bounty: 80, lives: 0, block: 'no', dps: 0, r: 15, air: true },
  tos: { name: 'TOS-1 rocket tank', hp: 600, spd: 27, arm: 3, bounty: 70, lives: 2, block: 'at', dps: 0, r: 14 },
});
Object.assign(THREAT, {
  stilet: 'Experimental laser. It halts and blinds one position at a time: tank-hunters and air defence cannot shoot while the beam is on them. Smoke breaks it.',
  t55ad: 'Naval Infantry tank that shoots down missiles coming at the front of its turret. Guns, mines, artillery and side shots all work.',
  v80: 'Prototype attack helicopter. It stays far out and fires laser-guided missiles, and flies on with one engine gone.',
  tos: 'Fuel-air rockets on a tank hull. It must come close to fire, and the salvo wrecks everything in a wide circle. Kill it first.',
});
Object.assign(NAME1, { stilet: 'a laser vehicle', t55ad: 'a T-55', v80: 'a strange helicopter', tos: 'a rocket tank' });
Object.assign(SHORT, { stilet: 'laser vehicle', t55ad: 'T-55', v80: 'helicopter', tos: 'rocket tank' });
Object.assign(PLURAL, { stilet: 'laser vehicles', t55ad: 'T-55ADs', v80: 'Kamov V-80s', tos: 'rocket tanks' });
Object.assign(INTEL_SHORT, { stilet: 'LASER', t55ad: 'T-55AD', v80: 'UNKNOWN HELICOPTER', tos: 'TOS-1' });
Object.assign(ENEMY_INFO, {
  stilet: { title: '1K11 Stilet self-propelled laser', weap: 'Pulsed laser that burns out sights and sensors. No gun', weak: 'Thin armour: anything hurts it. Smoke stops the beam, fog and rain shorten it.' },
  t55ad: { title: 'T-55AD with 1030M Drozd, Naval Infantry', weap: '100mm D-10T2S, eight 107mm Drozd charges against missiles', weak: 'Abrams, mines, artillery, or a missile from the side or rear. Eight charges and it has no more.' },
  v80: { title: 'Kamov V-80, prototype of the Ka-50', weap: 'Vikhr laser-guided missiles, 30mm 2A42', weak: 'Fighters, HAWKs and Stingers. Smoke spoils its missiles. The first bad hit costs it an engine, not its life.' },
  tos: { title: 'TOS-1 heavy flamethrower (Object 634)', weap: '30 × 220mm fuel-air rockets, very short range', weak: 'Slow. Tank-Hunters, Abrams, mines, air strikes. Its rockets blow up with it.' },
});
Object.assign(SIGHT, {
  stilet: 'Am I seeing things? It has a great glass eye where the gun should be!',
  t55ad: 'Old T-55s with tubes bolted round the turret. Somebody tell me what those are for!',
  v80: 'That cannot be right! A helicopter with two rotors, one above the other, and no tail rotor!',
  tos: 'Holy smoke, look at that thing! A tank with a great box of rockets on top!',
});
HINT_TXT.stilet = ['Laser vehicle', 'The Stilet halts and shines a laser into one position\'s sights. That position cannot shoot until the Stilet is destroyed, smoke is between them (the SMOKE button, level 4), or the beam stops to cool after 20 seconds. Your other positions, artillery and aircraft are not affected.'];
HINT_TXT.drozd = ['Missiles shot down', 'The T-55AD\'s Drozd shoots down missiles coming at the front of its turret, eight times at most. Abrams, mines and artillery work as usual, and so does a missile from the side or from behind.'];
HINT_TXT.v80 = ['Kamov V-80', 'A prototype attack helicopter, firing from farther out than most air defence can reach. Smoke spoils its missiles. Fighters, HAWKs and Stingers can catch it, and it goes home when its missiles are gone.'];
HINT_TXT.tos = ['Rocket tank', 'The TOS-1 has to come close. Inside the dashed ring it stops, raises its launcher and fires thirty fuel-air rockets into the nearest group of positions. Hit it before that: its rockets will go off among its own column.'];
Object.assign(JFIRE, { t55ad: { r: 200, cd: [3.4, 4.4], dmg: 95, gun: true } });
Object.assign(TFIRE, { t55ad: { r: 220, dmg: 12, gun: 1 } });
Object.assign(TRACKED, { stilet: 1, t55ad: 1, tos: 1 });
Object.assign(TRAV, { stilet: 1.2, t55ad: 1.2, tos: .9 });
Object.assign(AIM_MORE, { stilet: 14, t55ad: 2, v80: 12, tos: 26 });
Object.assign(MAV_PRI, { stilet: 7, t55ad: 5, tos: 9 });
Object.assign(ROTOR_E, { v80: 1 });

// ------------------------------------ when they come ------------------------------------
const xsovCan = k => UNL.enemies.has(k) && (!['t55ad', 'lun', 'juliett', 'whiskey', 'osa'].includes(k) || !!COAST) && !(k === 'juliett' && MAP && MAP.navy === 'bb');   // no Juliett in the North Sea (mission 29)
const xsovNew = k => !G.endless && !!UNLOCKS[LV] && (UNLOCKS[LV].enemies || []).includes(k);
function xsovPlan() {
  if (G.xsov !== undefined) return G.xsov;
  const K = G.tut || !UNL ? [] : XSOV.kinds.filter(xsovCan); if (!K.length) return (G.xsov = null);   // no dice before the first of them is unlocked
  const L = K.filter(k => xsovNew(k) || Math.random() < XSOV.odds[k]).map(k => [xsovNew(k) ? 0 : 1 + Math.random(), k]).sort((a, b) => a[0] - b[0]).slice(0, Math.max(XSOV.most, K.filter(xsovNew).length));   // everything the mission introduces, whatever the limit
  const n = WAVES.length, lo = G.endless ? G.wave + 3 : Math.max(3, Math.round(n * XSOV.waves[0])), hi = G.endless ? G.wave + 12 : Math.max(lo, Math.round(n * XSOV.waves[1])), taken = [];
  return (G.xsov = L.map(([, k]) => { let w = randi(lo, hi); for (let i = 0; i < 6 && taken.includes(w); i++) w = randi(lo, hi); taken.push(w); return { k, wave: w, t: rand(...XSOV.delay), sent: 0 }; }));
}
function updXsov(dt) {
  const P = xsovPlan(); if (!P) return;
  if (G.endless && P.every(p => p.sent) && G.wave >= Math.max(0, ...P.map(p => p.wave)) + 4) { G.xsov = undefined; return; }
  if (!(G.spawning || G.enemies.some(e => e.alive))) return;
  for (const p of P) {
    if (p.sent || G.wave < p.wave || (p.k === 'v80' && !wx().para) || (p.k === 'lun' && lunBlocked()) || (p.k === 'juliett' && subWait()) || (p.k === 'whiskey' && !subShips().length)) continue;
    if ((p.t -= dt) > 0) continue;
    p.sent = 1; xsovSend(p.k);
  }
}
function xsovSend(k) {
  const path = randi(0, Math.max(1, BASE_PATHS || PATHS.length) - 1);
  for (let i = 0; i < (XSOV.n[k] || 1); i++) spawnEnemy(k, path, 0, i ? 5 : undefined).d = 0;
}
/* what the crews say about something nobody has a name for (CHAT.engage, CHAT.kill) */
const xsovSee = (t, e) => e.type === 'osa' ? [OSASAY.shoot] : e.sub ? [SUBSAY.see] : EDEF[e.type] && XSOV.kinds.includes(e.type) ? XSOV.say.see[t.type] : null;
function xsovSpawn(e) {
  const T = e.type;
  if (T === 'stilet') { e.las = { t: null, aim: 0, on: 0, cd: 1.5 }; }
  if (T === 't55ad') e.drozd = { n: DROZD.n, t: 0 };
  if (T === 'v80') { e.v80 = { st: 'in', n: V80.n, k: 0, cd: 0, t: 0, tg: null, x: 0, y: 0 }; HINTS.add('v80', 3); }
  if (T === 'lun') lunSpawn(e);
  if (SUB.hull[T]) subSpawn(e);
  if (T === 'tos') { e.tosS = { st: 'drive', t: 0, n: 0 }; e.tip = 0; HINTS.add('tos', 3); }
}
function updXsovUnit(e, dt, stopped) { return e.type === 'stilet' ? updStilet(e, dt, stopped) : e.type === 'tos' ? updTos(e, dt, stopped) : false; }

// ------------------------------------ Stilet ------------------------------------
const lasRange = () => STILET.r * (STILET.wx[G.wx] || 1);
/* only weapons aimed through a sight: tank-hunters and air defence. Guns laid from a map, and men, are no use to it */
const lasSees = (e, t) => G.towers.includes(t) && !t.lifted && (t.type === 'th' || t.type === 'aa') && dist(t.x, t.y, e.x, e.y) < lasRange() && !smokeCovers(t) && !heavyHidden(t, e.x, e.y) && !BLD.blocks(e.x, e.y, t.x, t.y);
const lasBlind = t => t.blindU > G.t;
function lasOff(e) { const L = e.las; L.t = null; L.on = 0; L.aim = 0; L.cd = rand(...STILET.cd); }
function updStilet(e, dt, stopped) {
  const L = e.las, t = L.t;
  if (t) {
    if (!lasSees(e, t)) { if (L.on > 0 && G.towers.includes(t) && smokeCovers(t)) floater(t.x, t.y - 30, 'SMOKE: BEAM BROKEN', '#d8e0e8', 1.6, 18); lasOff(e); return false; }
    aimAt(e, t.x, t.y, .6, 3); e.shown = G.t + .5;
    if (!(L.on > 0)) {
      L.aim -= dt; if (L.aim > 0 || !onAim(e, t.x, t.y, .08)) return true;
      L.on = STILET.hold; AU.laser(e.x, true); tsay(t, pick(XSOV.say.blind), { k: 'las', gap: 6, pri: 2 });
      if (!G.lasSaid) { G.lasSaid = true; RADIO.say('cmd', XSOV.say.laser[0], { pri: 2, delay: 2.5, col: '#ff8a6a' }); } HINTS.add('stilet', 2);
    }
    L.on -= dt; t.blindU = G.t + .25; t.blindBy = e; if (L.on <= 0) lasOff(e);   // the laser has to cool: it drives on
    return true;
  }
  if ((L.cd -= dt) > 0 || stopped) return false;
  L.cd = .5; const c = G.towers.filter(t => lasSees(e, t) && !lasBlind(t)); if (!c.length) return false;
  L.t = sovPick(c, { cls: 'armour', x: e.x, y: e.y, r: lasRange() }); L.aim = STILET.aim; return !!L.t;
}

// ------------------------------------ Drozd ------------------------------------
/* called for every NATO missile on its way to a target: true if it has been shot down. Hellfires and Mavericks dive too steeply for it */
function drozdStops(p, e) {
  const D = e.drozd; if (!D || p.dz || !e.alive || D.n <= 0 || p.mav || p.hf || G.t < D.t || dist(p.x, p.y, e.x, e.y) > DROZD.reach) return false;
  const a = Math.atan2(p.y - e.y, p.x - e.x); if (Math.abs(angDiff(e.tang, a)) > DROZD.arc) return false;
  p.dz = true; D.n--; D.t = G.t + DROZD.gap; const mx = e.x + Math.cos(a) * 14, my = e.y + Math.sin(a) * 14, ok = Math.random() < DROZD.p;
  FX.muzzle(mx, my, a, 1.6); FX.tracer(mx, my, p.x, p.y, trSB()); FX.explode(p.x, p.y, .4, { noCrater: true, metal: true, silent: true }); AU.drozd(e.x);
  for (const o of G.enemies) if (o !== e && o.alive && !o.air && o.def.r <= 6 && dist(o.x, o.y, p.x, p.y) < DROZD.frag) hurt(o, DROZD.fragDmg, 'HE');   // its fragments never cared who was walking beside the tank
  if (ok) { floater(e.x, e.y - 26, 'MISSILE SHOT DOWN', '#ffb060', 1.4, 18); if (!G.drozdSaid) { G.drozdSaid = true; RADIO.say('scout', XSOV.say.drozd[0], { pri: 2, col: '#ff8a6a' }); RADIO.say('cmd', XSOV.say.drozdCmd[0], { pri: 2, delay: 2.5 }); } HINTS.add('drozd', 2); }
  if (D.n <= 0) RADIO.say('scout', XSOV.say.drozdOut[0], { pri: 1, key: 'dzout', gap: 10, delay: 1 });
  return ok;
}

// ------------------------------------ V-80 ------------------------------------
/* somewhere to shoot from: missile range from the target, out of reach of air defence if there is such a place, and not a long way round */
function v80Spot(e, t) {
  let best = null, bs = 1e9;
  for (let i = 0; i < 40; i++) { const a = i / 20 * TAU + .1, R = V80.r[i < 20 ? 1 : 0], x = t.x + Math.cos(a) * R, y = t.y + Math.sin(a) * R; if (x < 40 || y < 70 || x > WW - 40 || y > WH - 40) continue;
    const s = aaCover(x, y, 15) * 300 + lineCover(e.x, e.y, x, y, aaCover) * .5 + dist(e.x, e.y, x, y) * .4 + rand(0, 40); if (s < bs) { bs = s; best = [x, y]; } }
  return best;
}
const v80Prey = e => sovPick(G.towers.filter(t => !t.lifted && t.type !== 'trench' && !smokeCovers(t)), { cls: 'atgm', x: e.x, y: e.y, r: 500, dmg: V80.dmg, noise: 1 }) || sovPick(G.towers.filter(t => !t.lifted), { cls: 'air', x: e.x, y: e.y, r: 500, dmg: V80.dmg });
function v80Home(e) { const v = e.v80; if (v.st === 'home') return; v.st = 'home'; v.tg = null; const q = pathAt(e.P, 0); v.x = clamp(q.x, -80, WW + 80); v.y = clamp(q.y, -80, WH + 80); }
function updV80(e, dt) {
  const v = e.v80, sp = e.cs * (e.eng1 ? V80.limp : 1); v.t += dt; let goal = null, want = null;
  if (e.eng1 && Math.random() < dt * 14) FX.blob(e.x + rand(-4, 4), e.y - e.z + rand(-3, 3), RAMP.smoke, 2, rand(4, 7), rand(1, 1.8), { vx: rand(-6, 6) + 6, vz: 12, a: .75 });
  if (v.st !== 'home' && (v.n <= 0 || v.t > V80.stay || !G.towers.some(t => !t.lifted)) && !(v.cd > 0 && v.st === 'hover')) { v80Home(e); if (v.n < V80.n) RADIO.say('scout', XSOV.say.v80home[0], { pri: 1, key: 'v80', gap: 5 }); }
  if (v.st === 'in') { v.look = (v.look || 0) - dt; if (v.look <= 0) { v.look = .6; const t = v80Prey(e), s = t && v80Spot(e, t); if (s) { v.tg = t; v.x = s[0]; v.y = s[1]; v.st = 'fly'; } } }
  if (v.st === 'fly' || v.st === 'hover') { if (!G.towers.includes(v.tg) || v.tg.lifted) { v.st = 'in'; v.look = 0; } }
  if (v.st === 'fly') { goal = skirt(e, v.x, v.y, aaCover); if (dist(e.x, e.y, v.x, v.y) < 26) { v.st = 'hover'; v.k = 0; v.cd = V80.settle; } }
  if (v.st === 'home') { goal = [v.x, v.y]; if (dist(e.x, e.y, v.x, v.y) < 34 || v.t > V80.stay + 120) { e.alive = false; e.left = true; return; } }
  if (v.st === 'hover') {
    want = Math.atan2(v.tg.y - e.y, v.tg.x - e.x); v.cd -= dt;
    if (v.cd <= 0 && v.k >= V80.pair) { v.st = 'in'; v.look = 0; }
    else if (v.cd <= 0 && Math.abs(angDiff(e.ang, want)) < .12) v80Fire(e, v.tg);
  }
  const g = goal || (v.st === 'hover' ? [v.x, v.y] : null), d = g ? dist(e.x, e.y, g[0], g[1]) : 0, pace = goal ? Math.min(sp, 14 + d * .9) : Math.min(8, d);
  /* a coaxial helicopter flies any way it likes with its nose where it wants it */
  if (d > 1) { e.vx80 = lerp(e.vx80 || 0, (g[0] - e.x) / d * pace, Math.min(1, dt * 1.8)); e.vy80 = lerp(e.vy80 || 0, (g[1] - e.y) / d * pace, Math.min(1, dt * 1.8)); } else { e.vx80 = (e.vx80 || 0) * .9; e.vy80 = (e.vy80 || 0) * .9; }
  e.x = clamp(e.x + e.vx80 * dt, -90, WW + 90); e.y = clamp(e.y + e.vy80 * dt, -90, WH + 90);
  if (want === null) want = v.st === 'fly' && d < 150 && v.tg ? Math.atan2(v.tg.y - e.y, v.tg.x - e.x) : g ? Math.atan2(g[1] - e.y, g[0] - e.x) : e.ang;
  e.ang = turnTo(e.ang, want, 1.7 * dt); e.tang = e.ang; e.bob += dt * 2; e.z = 34 + Math.sin(e.bob) * 2;
  if ((v.dt = (v.dt || 0) - dt) <= 0) { v.dt = .5; e.d = clamp(pathNear(e.P, e.x, e.y), 0, e.P.len - 1); }
}
function v80Fire(e, t) {
  const v = e.v80, hy = e.y - e.z, a = Math.atan2(t.y - hy, t.x - e.x), s = v.n & 1 ? 1 : -1, x = e.x - Math.sin(e.ang) * 14 * s, y = hy + Math.cos(e.ang) * 14 * s; v.n--; v.k++; v.cd = rand(...V80.gap); e.shown = G.t + 3;
  G.proj.push({ k: 'shturm', x, y, ang: a, spd: 160, acc: 520, max: 430, turn: 3.2, tw: t, life: 5, air: true }); sovMark(t, V80.dmg, 3); FX.blob(x, y, RAMP.smokeL, 2, 6, 1.2, { a: .8 }); AU.missile(e.x, 'shturm');
  if (v.k === 1) RADIO.say('scout', XSOV.say.v80fire[0], { pri: 1, key: 'v80f', gap: 14, col: '#ff8a6a' });
  if (canSmoke(t) && (t.smokeCd || 0) <= 0 && !smokeCovers(t)) popSmoke(t, true);
}
/* the first hit that takes it below half costs an engine, whatever its size: called from hurt() before the kill. True: it flies on */
function v80Engine(e) {
  if (e.eng1 || e.hp > e.max * .5) return false;
  e.eng1 = true; e.hp = Math.round(e.max * .5); e.v80.n = Math.min(e.v80.n, 3); FX.explode(e.x, e.y - e.z, .8, { air: true, z: 0, metal: true, noCrater: true });
  floater(e.x, e.y - e.z - 22, 'ENGINE OUT', '#ffb060', 1.8, 20); RADIO.say('scout', XSOV.say.v80hit[0], { pri: 2 }); return true;
}

// ------------------------------------ TOS-1 ------------------------------------
/* the thickest group of positions within its short reach */
function tosTarget(e) {
  let best = null, bs = 0; const L = G.towers.filter(t => !t.lifted && dist(t.x, t.y, e.x, e.y) < TOS.r);
  for (const t of L) { const N = L.filter(o => dist(o.x, o.y, t.x, t.y) < 95), s = N.reduce((a, o) => a + 1 + o.level * .3, 0) - dist(t.x, t.y, e.x, e.y) / 2000; if (s > bs) { bs = s; best = { t, x: N.reduce((a, o) => a + o.x, 0) / N.length, y: N.reduce((a, o) => a + o.y, 0) / N.length }; } }
  return best;
}
function updTos(e, dt, stopped) {
  const S = e.tosS, up = S.st === 'aim' || S.st === 'fire'; e.tip = clamp(e.tip + (up ? .5 : -.4) * dt, 0, 1);
  if (S.st === 'drive') {
    if ((S.t -= dt) > 0 || stopped || e.d < 40) return false;
    S.t = TOS.look; const tg = tosTarget(e); if (!tg) return false;
    S.st = 'aim'; S.t = TOS.aim; S.tg = tg; S.dt = 0; S.hit = new Map(); RADIO.say('scout', XSOV.say.tosAim[0], { col: '#ff8a6a', pri: 2 }); return true;
  }
  if (!up) return false;
  aimAt(e, S.tg.x, S.tg.y, .6, 3); e.shown = G.t + 2;
  if (S.st === 'aim') { S.t -= dt; if (S.t <= 0 && onAim(e, S.tg.x, S.tg.y, .1)) { S.st = 'fire'; RADIO.say('cmd', XSOV.say.tosFire[0], { col: '#ff6a4a', pri: 3 }); } return true; }
  S.dt -= dt;
  while (S.dt <= 0 && S.n < TOS.n) {
    S.dt += TOS.gap * (S.n % 5 === 4 ? 2 : .75); S.n++;
    const mx = e.x + Math.cos(e.tang) * 12, my = e.y + Math.sin(e.tang) * 12, x1 = S.tg.x + rand(-1, 1) * TOS.spread[0], y1 = S.tg.y + rand(-1, 1) * TOS.spread[1], D = dist(mx, my, x1, y1);
    G.proj.push({ k: 'grad', x0: mx, y0: my, x1, y1, t: 0, T: .55 + D / 420, H: 14 + D * .12, x: mx, y: my, z: 0, tt: 0, tos: S });
    for (let i = 0; i < 2; i++) FX.blob(mx - Math.cos(e.tang) * 22, my - Math.sin(e.tang) * 22, RAMP.smokeL, 3, rand(8, 13), rand(1.6, 2.8), { vx: -Math.cos(e.tang) * 30 + rand(-14, 14), vy: -Math.sin(e.tang) * 30 + rand(-14, 14), vz: 10, a: .8, fadeIn: true });
    FX.light(mx, my, 70, .12, 'hot', 1); AU.tosLaunch(e.x);
  }
  if (S.n >= TOS.n) { S.st = 'done'; e.empty = true; }
  return true;
}
/* one fuel-air rocket: a rolling ball of fire, hard on men and on anything dug in. A position loses at most three quarters of itself to one salvo */
function tosImpact(p) {
  const x = p.x1, y = p.y1, S = p.tos; FX.explode(x, y, 1.05, { noShake: Math.random() < .5, dim: (S.k = (S.k || 0) + 1) % 3 !== 1 }); FX.add({ k: 'rg', x, y, r0: 8, r1: 64, life: .3, col: '#ffd8a0', layer: 0, a: .55 }); FX.light(x, y, 80, .3, 'hot', .35);
  for (let i = 0; i < 5; i++) { const a = Math.random() * TAU; FX.blob(x + Math.cos(a) * rand(4, 20), y + Math.sin(a) * rand(4, 16), RAMP.fire, 2, rand(8, 14), rand(.45, .85), { vx: Math.cos(a) * 34, vy: Math.sin(a) * 26, vz: 16, drag: 2, a: .95 }); }
  AU.tosBlast(x); hurtFriendly(x, y, TOS.hit, TOS.men);
  for (const t of G.towers.slice()) {
    if (t.lifted || dist(x, y, t.x, t.y) > TOS.hit) continue; syncTowerHp(t);
    const had = S.hit.get(t) || 0, d = Math.min(TOS.dmg, Math.max(0, t.tmax * TOS.cap - had)); S.hit.set(t, had + d); if (d > 0) damageTower(t, d); if (G.towers.includes(t)) suppressTower(t, TOS.sup * warnArt(), 'Rockets everywhere! We are pinned!', 0);
  }
}
/* with rockets still in the box: everything beside it goes too, whoever it belongs to */
function tosCook(e) {
  const n = TOS.n - e.tosS.n; RADIO.say('scout', XSOV.say.tosCook[0], { pri: 2 }); G.shake = Math.min(18, G.shake + 9);
  for (let i = 0; i < 9; i++) setTimeoutG(.15 + i * .16, () => { const a = rand(0, TAU), r = rand(6, 48), x = e.x + Math.cos(a) * r, y = e.y + Math.sin(a) * r; FX.explode(x, y, rand(.6, 1.05), { noCrater: i > 2, dim: i % 3 > 0 }); });
  AU.tosBlast(e.x); splash(e.x, e.y, 95, 60 + n * 7, 'HE'); hurtFriendly(e.x, e.y, 70, 45);
}

// ------------------------------------ on the map ------------------------------------
function drawXsov() {
  for (const e of G.enemies) {
    if (!e.alive || e.vis === false) continue;
    if (e.tosS && !e.empty) { const S = e.tosS, hot = S.st !== 'drive'; ctx.save(); ctx.strokeStyle = hot ? 'rgba(255,80,40,.75)' : 'rgba(255,120,60,.38)'; ctx.lineWidth = hot ? 2.5 : 1.5; ctx.setLineDash([9, 7]); ctx.lineDashOffset = -performance.now() / 60; ctx.beginPath(); if (hot) ctx.ellipse(S.tg.x, S.tg.y, TOS.spread[0] + 22, TOS.spread[1] + 22, 0, 0, TAU); else ctx.arc(e.x, e.y, TOS.r, 0, TAU); ctx.stroke(); ctx.restore(); if (hot) LAB.map('ROCKETS INBOUND', S.tg.x, S.tg.y - TOS.spread[1] - 34, 16, '#ff8a4a'); }
    if (e.las && e.las.t && G.towers.includes(e.las.t)) drawStiletBeam(e, e.las.t, e.las.on > 0);
  }
  for (const t of G.towers) if (lasBlind(t)) LAB.map('BLINDED', t.x, t.y - 34, 15, '#ff9ad0');
}
/* the real beam could not be seen by eye; here the player has to be able to tell who is blinded, and by what */
function drawStiletBeam(e, t, on) {
  const [x0, y0] = gunTip(e), x1 = t.x, y1 = t.y - 8, f = .75 + .25 * Math.sin(performance.now() / 34) * Math.sin(performance.now() / 91); ctx.save();
  if (!on) { ctx.strokeStyle = 'rgba(255,120,190,.35)'; ctx.lineWidth = 1; ctx.setLineDash([3, 8]); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.restore(); return; }
  ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  for (const [w, c] of [[9, `rgba(255,40,120,${.10 * f})`], [4, `rgba(255,70,150,${.28 * f})`], [1.4, `rgba(255,220,240,${.9 * f})`]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
  for (const [x, y, r] of [[x0, y0, 9], [x1, y1, 20 + 5 * f]]) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,236,246,${.95 * f})`); g.addColorStop(.3, `rgba(255,110,175,${.5 * f})`); g.addColorStop(1, 'rgba(255,40,120,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  ctx.restore();
}
