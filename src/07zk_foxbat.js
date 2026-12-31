// ---------------------------------------------------------------------------
// MiG-25 FOXBAT (James, 1 Dec). Two jobs, from mission 10:
//  recon     a MiG-25RB runs straight across the sector, high and very fast, photographing our positions.
//            If it gets out alive, Soviet artillery and FROG fire is much more accurate for a while,
//            and the fresh photographs make up for a lost satellite.
//  AWACS     with the E-3 on station, a MiG-25PD comes for it and fires a pair of R-40 missiles from
//            long range. Two hits bring the Sentry down; one sends it home damaged.
// ---------------------------------------------------------------------------
const FOX = { from: 14,   /* first seen on mission 15, three missions after the Soviet jets arrive (release-schedule audit, 1 Dec) */ recon: [110, 190], photo: 75, spd: 640, hunt: .35, huntAfter: [12, 30], mslHit: .5, mslSpd: 520, launch: 820 };
Object.assign(SOVJET, { mig25: { name: 'MiG-25 "Foxbat"', unit: '931st Independent Guards Reconnaissance Regiment, 16th Air Army', hp: 260, spd: FOX.spd, bounty: 90, attack: 'recon' } });
PLANE_NAME.mig25 = 'MiG-25 Foxbat';
WINGCUT.mig25 = { x0: 10, x1: 30, hw: 6 };
AIR_ID.mig25 = [SOVJET.mig25.name + ' (enemy)', SOVJET.mig25.unit];
/* two versions (review, 2 Dec): the reconnaissance MiG-25RB carried cameras and no air-to-air missiles, so the AWACS hunts are
   flown by the MiG-25PD interceptor from an air-defence regiment. Same picture, same performance in the game */
AIR_ID.mig25rb = ['MiG-25RB "Foxbat-B" reconnaissance (enemy)', '931st Independent Guards Reconnaissance Regiment, 16th Air Army'];
AIR_ID.mig25pd = ['MiG-25PD "Foxbat-E" interceptor (enemy)', 'Fighter regiment of the Soviet Air Defence Forces'];
function mig25Sprite() {
  // the MiG-25 from above (redrawn 1 Dec): a long thin nose, then the huge box intakes that make the front of the
  // fuselage its widest part, big straight-edged wings set well back, two large fins set wide and leaning out,
  // reaching back past the twin exhausts, and big all-moving tailplanes. Light silver-grey.
  const pm = new PM(54, 38), cy = 19, g = (x, y) => vnoise(x * .22, y * .22, 37) > .64 ? hexc('#a6acb0') : hexc('#c2c8cc'),
    dk = hexc('#3e4448'), ln = hexc('#8a9094'), lt = hexc('#dde2e5');
  for (const sd of [-1, 1]) pm.poly([[9, cy + sd * 4], [3, cy + sd * 4], [0, cy + sd * 12], [3, cy + sd * 12]], g);   // tailplanes
  for (const sd of [-1, 1]) pm.poly([[29, cy + sd * 5], [16, cy + sd * 18], [11, cy + sd * 18], [11, cy + sd * 5]], g);   // wings: swept leading edge, straight trailing edge, square tips
  pm.poly([[3, cy - 4], [22, cy - 5], [24, cy - 6.5], [36, cy - 6.5], [38, cy - 3], [42, cy - 2], [48, cy - 1.2], [53, cy], [48, cy + 1.2], [42, cy + 2], [38, cy + 3], [36, cy + 6.5], [24, cy + 6.5], [22, cy + 5], [3, cy + 4]], g);   // the slab body, widest at the intakes
  for (const sd of [-1, 1]) {
    pm.rect(34, cy + sd * 5.5 - (sd < 0 ? 2 : 0), 3, 3, dk); pm.rect(33, cy + sd * 5.5 - (sd < 0 ? 2 : 0), 1, 3, hexc('#5a6064'));   // the big intake mouths, ramps inside
    pm.line(24, cy + sd * 6, 35, cy + sd * 6, sd < 0 ? lt : ln);   // intake sides catch the light on the sunward side
    pm.line(28, cy + sd * 6, 16, cy + sd * 18, sd < 0 ? lt : ln); pm.line(11, cy + sd * 6, 11, cy + sd * 17, dk);   // wing leading and trailing edges
    pm.rect(12, cy + sd * 17 - (sd < 0 ? 1 : 0), 4, 2, hexc('#9aa0a4'));   // wingtip anti-flutter weights
    pm.line(1, cy + sd * 5, 15, cy + sd * 5.5, dk); pm.line(2, cy + sd * 6, 14, cy + sd * 6.5, hexc('#7a8084'));   // the two big fins, leaning out
    pm.ell(2, cy + sd * 2.2, 1.6, 1.8, PAL.blk); pm.set(2, cy + sd * 2, hexc('#5a4a3e'));   // twin exhausts, large
    pm.line(18, cy + sd * 2.5, 33, cy + sd * 2.5, ln);   // the line between the engine bays
  }
  pm.rect(39, cy - 1, 4, 2, PAL.glass); pm.set(40, cy - 1, PAL.glassL); pm.set(42, cy, hexc('#3a4a54'));   // cockpit
  pm.rect(48, cy, 4, 1, hexc('#8a9094')); pm.set(53, cy, hexc('#5a6064'));   // radome and pitot
  pm.line(5, cy, 22, cy, hexc('#9aa0a4'));   // spine
  starAt(pm, 15, cy - 13); starAt(pm, 15, cy + 13);
  return finish(pm, .2, .3);
}
// the fresh photographs: tighter Soviet fire (scatter halved), and the satellite's loss no longer blinds them
function sovRecon() { return !!(G && G.foxT > G.t); }
function sovAimMul() { return sovRecon() ? .5 : 1; }
function updFoxbatCalls(dt) {
  if (!feat('sovAir') || LV < FOX.from || !G.wave || !(G.spawning || G.enemies.length) || G.tut) return;
  G.foxCd = (G.foxCd ?? rand(...FOX.recon)) - dt;
  if (G.foxCd <= 0 && wx().para && !G.air.some(a => a.k === 'mig25')) { G.foxCd = rand(...FOX.recon); launchFoxbat('recon'); }
  // the AWACS hunt: once per E-3 sortie, sometimes, after it has been up a little while
  const E = G.air.find(a => a.k === 'e3' && !a.inbound && !a.down && a.t <= a.life);
  if (E && !E.foxRoll && E.t > (E.foxAt ?? (E.foxAt = rand(...FOX.huntAfter)))) { E.foxRoll = true; if (Math.random() < FOX.hunt && wx().para) launchFoxbat('hunt', E); }
}
function launchFoxbat(job, E, warned) {
  const y0 = job === 'hunt' ? clamp(E.y + rand(-200, 200), 60, WH - 60) : rand(.2, .8) * WH;
  if (!warned && job === 'recon' && awacsWarn('mig25', WW * .5, y0, () => launchFoxbat(job, E, true))) return;
  const D = SOVJET.mig25, hp = Math.round(D.hp * DIFF.hpLevel);
  const a = { k: 'mig25', spr: 'mig25', enemy: true, isPlane: true, job, x: WW + 220, y: y0, sx: WW + 220, sy: y0, ux: -1, uy: 0, ang: Math.PI, p: 0, spd: D.spd, hp, max: hp, alive: true, air: true, r: 22, z: 0, arm: 1, tgt: E || null, msl: [], id: job === 'hunt' ? 'mig25pd' : 'mig25rb' };
  if (job === 'recon') { const y1 = clamp(y0 + rand(-160, 160), 40, WH - 40), L = Math.hypot(WW + 440, y1 - y0); a.ux = -(WW + 440) / L; a.uy = (y1 - y0) / L; a.ang = Math.atan2(a.uy, a.ux); }
  G.air.push(a); AU.jet(WW, 0, 2.2);
  if (job === 'recon') RADIO.say('scout', pick(['Foxbat! High and very fast, a MiG-25 photographing our positions!', 'Recon Foxbat coming over at Mach two! Get something on it before it gets home with those pictures!']), { col: '#ff8a6a', pri: 2 });
  else RADIO.say('MAGIC', 'Magic, high fast contact from the east, Mach two point five. It is a Foxbat, and it is coming for us!', { col: '#d0c0ff', pri: 3, must: 'cut' });
  HINTS.add(job === 'hunt' ? 'foxhunt' : 'foxbat');
}
// one step of a Foxbat (called from updSovJet)
function updFoxbat(a, dt) {
  if (a.down) return updPlaneCrash(a, dt);
  for (const m of a.msl) updR40(a, m, dt); a.msl = a.msl.filter(m => !m.done || m.trail.length);
  if (a.job === 'hunt' && !a.fired) {
    const E = a.tgt; if (!E || E.down || !G.air.includes(E)) { a.fired = true; a.turn = true; }
    else { a.ang = turnTo(a.ang, Math.atan2(E.y - a.y, E.x - a.x), 1.4 * dt); a.ux = Math.cos(a.ang); a.uy = Math.sin(a.ang);
      if (dist(a.x, a.y, E.x, E.y) < FOX.launch) { a.fired = true; a.turn = true;
        for (let i = 0; i < 2; i++) setTimeoutG(i * .6, () => { if (a.down) return; a.msl.push({ x: a.x, y: a.y, ang: a.ang + (i ? .12 : -.12), t: 0, tg: E, hit: Math.random() < FOX.mslHit, trail: [] }); AU.missile(a.x, 'aam'); });
        RADIO.say('MAGIC', 'Missiles in the air! Two of them! Magic defending!', { col: '#d0c0ff', pri: 3, must: 'cut', delay: .4 });
      } }
  }
  if (a.turn) { a.ang = turnTo(a.ang, 0, 1.6 * dt); a.ux = Math.cos(a.ang); a.uy = Math.sin(a.ang); }   // after the shot it turns for home
  a.x += a.ux * a.spd * dt; a.y += a.uy * a.spd * dt;
  if (!a.boom && a.x < WW * .4) { a.boom = true; AU.sonicBoom(a.x); }   /* the bang trails a little behind it */
  planeAA(a, dt); if (a.down) { if (a.job === 'recon') RADIO.say('cmd', 'Foxbat down! Those pictures are not going home.', { pri: 1, delay: 2.5 }); return true; }
  const out = a.x < -260 || a.x > WW + 260 || a.y < -260 || a.y > WH + 260;
  if (out && (a.p += dt) > 1.5 && !a.msl.some(m => !m.done)) {
    if (a.job === 'recon' && !a.reported) { a.reported = true; G.foxT = G.t + FOX.photo; floater(WW / 2, 80, 'FOXBAT GOT ITS PICTURES: SOVIET FIRE MORE ACCURATE', '#ff8a6a', 3, 20);
      RADIO.say('cmd', 'The Foxbat got away with its pictures. Expect their artillery to be a lot more accurate for a while.', { pri: 2 }); }
    return false;
  }
  return true;
}
function updR40(a, m, dt) {
  for (const p of m.trail) p.a -= dt * .6; m.trail = m.trail.filter(p => p.a > 0); if (m.done) return;
  const E = m.tg; m.t += dt;
  if (!E || E.down || !G.air.includes(E)) { m.done = true; return; }
  const want = Math.atan2(E.y - m.y, E.x - m.x); m.ang = turnTo(m.ang, m.hit ? want : want + .6, (m.hit && m.t > .4 ? 9 : 2.5) * dt);   /* a missile that is going to hit locks on hard after its boost */
  m.x += Math.cos(m.ang) * FOX.mslSpd * dt; m.y += Math.sin(m.ang) * FOX.mslSpd * dt; if (Math.random() < dt * 45) m.trail.push({ x: m.x, y: m.y, a: 1 });
  if (m.hit && dist(m.x, m.y, E.x, E.y) < 18) { m.done = true; e3Hit(E); }
  else if (!m.hit && m.t > 4) { m.done = true; FX.explode(m.x, m.y, .5, { air: true, silent: true }); if (!E.missSaid) { E.missSaid = true; RADIO.say('MAGIC', 'One missile went wide! We turned inside it!', { col: '#d0c0ff', pri: 2 }); } }
}
// the Sentry hit: one missile sends it home with smoke pouring out; the second brings it down
function e3Hit(E) {
  E.hits = (E.hits || 0) + 1; FX.explode(E.x, E.y, 1.1, { air: true, metal: true, noCrater: true }); AU.explosion(E.x, 1);
  if (E.hits >= 2) {
    E.spd = E.spd || 150; G.awacsT = 0; G.e3Down = true; planeBreakUp(E); E.dur = Math.max(E.dur || 2.2, E.mode === 'wings' ? 2.2 : 3); FX.explode(E.x, E.y, 2.2, { air: true, metal: true, noCrater: true }); FX.debris(E.x, E.y, 14, { pow: 1.2 }); G.shake = Math.min(14, G.shake + 5);
    floater(E.x, E.y - 30, 'AWACS SHOT DOWN', '#ff6a4a', 3, 24);
    RADIO.say('cmd', 'All stations: we have lost Magic. The AWACS is down. No more early warning today.', { pri: 3, delay: 1.5 });
    return;
  }
  E.life = Math.min(E.life, E.t); G.awacsT = 0; E.hurt = true; E.bye = true;   /* no cheerful sign-off: it has just said why it is leaving */
  RADIO.say('MAGIC', 'Magic is hit! We are losing an engine. Breaking off station, heading home.', { col: '#d0c0ff', pri: 3 });
}
// a downed Sentry: the shared crash (one wing, both wings, the tail, a tumble, or the rotodome tearing away), then a heavy impact
function updE3Down(a, dt) { return updPlaneCrash(a, dt); }
function drawFoxbatMissiles(c) {
  for (const a of G.air) if (a.k === 'mig25') for (const m of a.msl) {
    if (c === HD.c) { for (const p of m.trail) trailPuff(c, p.x / 2, p.y / 2 + .5, .7 + (1 - p.a) * .6, p.a * .5); if (!m.done) glowPoint(c, m.x / 2, m.y / 2, 2.2, .95, '255,220,140'); continue; }
    for (const p of m.trail) { c.fillStyle = `rgba(236,232,224,${(p.a * .55).toFixed(3)})`; c.fillRect(Math.round(p.x / 2) - 1, Math.round(p.y / 2), 2, 2); }
    if (!m.done) { c.fillStyle = '#fff4c0'; c.fillRect(Math.round(m.x / 2) - 1, Math.round(m.y / 2) - 1, 2, 2); }
  }
  for (const a of G.air) if (a.k === 'e3' && a.hurt && !a.down) for (let i = 0; i < 26; i++) { const f = (G.t * .9 + i / 26) % 1, d = 16 + f * 100, h = hash2(i, 5, 87) - .5; animPuff(c, a.x / 2 - Math.cos(a.ang) * d - Math.sin(a.ang) * h * (2 + f * 7), a.y / 2 - Math.sin(a.ang) * d + Math.cos(a.ang) * h * (2 + f * 7), 1.6 + f * 4, (1 - f) * .6, '58,54,50'); }
}
HINT_TXT.foxbat = ['MiG-25 Foxbat', 'A MiG-25RB is photographing your positions at Mach 2. If it gets home, their artillery and missiles are far more accurate for over a minute. Air defence on its track, or fighters already up, can stop it.'];
HINT_TXT.foxhunt = ['Foxbat after your AWACS', 'A MiG-25PD interceptor is after your E-3 Sentry. Two missile hits bring the Sentry down, and its warnings with it. Air defence on the Foxbat\'s track, or fighters already up, can stop it.'];
