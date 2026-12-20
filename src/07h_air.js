// ---------------------------------------------------------------------------
// AIR WAR: Soviet Su-25 / MiG-23 strikes on your positions, and F-15 Eagles
// that your infantry call to kill Hinds and enemy jets
// ---------------------------------------------------------------------------
const SOVJET = {
  su25: { name: 'Su-25 "Frogfoot"', unit: '368th Assault Aviation Regiment, 16th Air Army', hp: 520, spd: 220, bounty: 80, attack: 'rockets' },
  mig23: { name: 'MiG-23BN "Flogger-H"', unit: '911th Fighter-Bomber Regiment, 16th Air Army', hp: 320, spd: 400, bounty: 70, attack: 'bombs' },
  su22: { name: 'Su-22M4 "Fitter-K"', unit: '20th Guards Fighter-Bomber Regiment, 16th Air Army', hp: 420, spd: 330, bounty: 75, attack: 'bombs' },
};
const PLANE_NAME = { an12: 'An-12 transport', su25: 'Su-25 Frogfoot', mig23: 'MiG-23 Flogger', su22: 'Su-22 Fitter' };
Object.assign(AIR_ID, { su22: [SOVJET.su22.name + ' (enemy)', SOVJET.su22.unit], f14: ['F-14A Tomcat', 'US Navy fighter squadron, carrier air wing in the North Sea'], phantom: ['Phantom FGR.2', 'No. 92 Squadron, RAF Germany, Wildenrath'], tornado: ['Tornado GR.1', 'No. 17 Squadron, RAF Germany, Brüggen'], su25: [SOVJET.su25.name + ' (enemy)', SOVJET.su25.unit], mig23: [SOVJET.mig23.name + ' (enemy)', SOVJET.mig23.unit], f15: ['F-15C Eagle', '36th Tactical Fighter Wing, Bitburg'] });
HINT_TXT.sovAir = ['Soviet air strikes', 'Su-25s rocket your positions low and slow; Su-22s and MiG-23s make fast bombing runs. Air Defence along their approach can shoot them down, and your infantry will call F-15s to hunt them.'];
HINT_TXT.f15 = ['F-15 Eagles', 'Your infantry call fighters themselves when Hinds or Soviet jets threaten them: usually F-15 Eagles, sometimes US Navy Tomcats or RAF Phantoms. They hunt aircraft only, with Sidewinders, and Sparrows (Skyflash on the RAF Phantoms).'];
// ------------------------- Soviet strike aircraft ----------------------------
function updSovAir(dt) {
  if (!feat('sovAir') || !G.wave || !(G.spawning || G.enemies.length) || !G.towers.length) return;
  G.sairT = (G.sairT ?? rand(25, 40)) - dt; if (G.sairT > 0) return;
  G.sairT = rand(45, 75) / (1 + Math.max(0, LV - 6) * .06);
  if (!wx().para) return; // grounded in storms and blizzards like everybody else
  const r = Math.random(), kind = LV >= 8 ? (r < .4 ? 'su25' : r < .7 ? 'su22' : 'mig23') : (r < .6 ? 'su25' : 'su22'), D = SOVJET[kind];
  const T = pick(G.towers.filter(t => !t.lifted)); if (!T) return;
  launchSovJet(kind, T);
  HINTS.add('sovAir');
}
function launchSovJet(kind, T, warned) {
  if (!warned && awacsWarn(kind, T.x, T.y, () => launchSovJet(kind, T, true))) return;
  const D = SOVJET[kind];
  const y0 = clamp(T.y + rand(-260, 260), 40, WH - 40), ang = Math.atan2(T.y - y0, T.x - (WW + 200));
  G.air.push({ k: kind, enemy: true, isPlane: true, x: WW + 200, y: y0, sx: WW + 200, sy: y0, ux: Math.cos(ang), uy: Math.sin(ang), ang, p: 0, spd: D.spd, tgt: T, fired: false, hp: Math.round(D.hp * DIFF.hpLevel), max: Math.round(D.hp * DIFF.hpLevel), alive: true, air: true, r: 22, z: 0, arm: 1 });
  AU.jet(WW, T.x, kind === 'mig23' ? 2.5 : kind === 'su22' ? 3 : 4);
  RADIO.say('scout', kind === 'su25' ? pick(['Frogfoot inbound from the east, low and slow!', 'Su-25 coming in on the deck! Air defence, wake up!']) : kind === 'su22' ? pick(['Fitter inbound! Su-22, swing wings, loaded with bombs!', 'Sukhoi Fitter on a bombing run from the east!']) : pick(['Fast mover! MiG-23 heading for our positions!', 'Flogger inbound, he is going to bomb us!']), { col: '#ff8a6a', pri: 2 });
}
// Soviet infantry who spot one of your jeeps get on the radio and call air onto it
function updJeepSpotting(dt) {
  if (!feat('sovAir') || !G.jeeps || !G.jeeps.length) return;
  G.jcasT = Math.max(0, (G.jcasT || 0) - dt); if (G.jcasT > 0 || !wx().para) return;
  for (const j of G.jeeps) {
    if (!j.alive) continue;
    const spotter = G.enemies.find(e => e.alive && !e.air && !e.para && e.def.r <= 6 && dist(e.x, e.y, j.x, j.y) < 170);
    if (!spotter) { j.seenT = 0; continue; }
    j.seenT = (j.seenT || 0) + dt; if (j.seenT < 1.5) continue;
    j.seenT = 0; G.jcasT = rand(40, 60);
    const kind = Math.random() < .6 ? 'su25' : LV >= 8 && Math.random() < .5 ? 'mig23' : 'su22';
    RADIO.say('scout', pick([`Their infantry have spotted ${CALLNAME.jeep} ${j.num} ${placeName(j.x, j.y)}. They are calling something in!`, `Enemy forward air controller on the radio near ${CALLNAME.jeep} ${j.num}!`]), { col: '#ff8a6a', pri: 2 });
    setTimeoutG(1.5, () => { if (!j.alive) return; launchSovJet(kind, j); RADIO.say(CALLNAME.jeep + ' ' + j.num, pick(['We have been spotted! Jet inbound on us, we have got to move!', 'Air strike on our position! Floor it!']), { col: CALLCOL.jeep, pri: 2 }); });
    HINTS.add('jeepCAS', 2); return;
  }
}
HINT_TXT.jeepCAS = ['Spotted!', 'When Soviet infantry see one of your jeeps they call an air strike onto it. Keep the jeep moving when the radio warns you, or get Air Defence over it.'];
function updSovJet(a, dt) {
  if (a.k === 'mig25') return updFoxbat(a, dt);
  if (a.down) return updPlaneCrash(a, dt);
  a.p += a.spd * dt; a.x = a.sx + a.ux * a.p; a.y = a.sy + a.uy * a.p; a.ang = Math.atan2(a.uy, a.ux);
  planeAA(a, dt); if (a.down) return true;
  const t = a.tgt, d = dist(a.x, a.y, t.x, t.y);
  if (!a.fired && d < (a.k === 'su25' ? 230 : 140)) {
    a.fired = true; const salvo = { hit: false, t };
    if (a.k === 'su25') {
      for (let i = 0; i < 10; i++) G.proj.push({ k: 'hrocket', x0: a.x, y0: a.y, z0: 30, x1: t.x + rand(-36, 36), y1: t.y + rand(-28, 28), t: -i * .07, T: .6, x: a.x, y: a.y, z: 30, tt: 0, salvo });
      for (let k = 0; k < 8; k++) setTimeoutG(.4 + k * .06, () => { if (a.down) return; const [gx, gy] = airGun(a); FX.tracer(gx, gy, t.x + rand(-20, 20), t.y + rand(-16, 16), trS()); });
      setTimeoutG(.4, () => hurtFriendly(t.x, t.y, 30, 30)); AU.missile(a.x, 'rockets');
    } else {
      for (let i = 0; i < 6; i++) { const s = (i - 2.5) * 22; G.proj.push({ k: 'hrocket', bomb: true, x0: a.x, y0: a.y, z0: 40, x1: t.x + a.ux * s + rand(-10, 10), y1: t.y + a.uy * s + rand(-10, 10), t: -i * .08, T: .8, x: a.x, y: a.y, z: 40, tt: 0, salvo }); }
    }
    if (G.towers.includes(t)) tsay(t, a.k === 'su25' ? pick(['Frogfoot rockets on us!', 'We are being strafed!']) : pick(['Bombs falling on our position!', 'MiG overhead, bombs away, take cover!']), { k: 'sovjet', gap: 8, pri: 1 });
  }
  return a.p < dist(a.sx, a.sy, t.x, t.y) + 900;
}
// ------------------------------- F-15 Eagles ---------------------------------
function airThreats() { return G.enemies.filter(e => e.alive && ROTOR_E[e.type] && e.vis !== false).concat(G.air.filter(a => a.enemy && !a.down && a.x > -40 && a.x < WW + 40)); }
function updF15Calls(dt) {
  if (!feat('f15')) return;
  G.f15cd = Math.max(0, (G.f15cd || 0) - dt); if (G.f15cd > 0 || G.air.some(a => a.k === 'f15')) return;
  G.f15scan = (G.f15scan || 0) - dt; if (G.f15scan > 0) return; G.f15scan = .5;
  const T = airThreats(); if (!T.length) return;
  const inf = G.towers.filter(t => t.type === 'trench').concat(G.squads.filter(q => q.landed && !q.gone));
  const jets = T.filter(a => a.isPlane), hinds = T.filter(e => !e.isPlane);
  let caller = null;
  for (const q of inf) { const near = hinds.filter(h => dist(h.x, h.y, q.rx, q.ry) < 260).length; if (near >= 1 || jets.length) { caller = q; break; } }
  if (!caller) return;
  G.f15cd = 80;
  /* the visiting fighters arrive gradually too (release-schedule audit, 1 Dec): F-15s from mission 4, the RAF Phantoms from
     mission 6, the Navy Tomcats from mission 8. Same random draw as before, so nothing else in the game shifts */
  const rv0 = Math.random(), early = !G.endless, rv = early && LV < 7 && rv0 < .2 ? .99 : early && LV < 5 && rv0 < .4 ? .99 : rv0, V = rv < .2 ? { spr: 'f14', id: 'f14', cs: 'WOLFPACK', nm: 'Wolfpack', col: '#a8c8ff', hi: ['Wolfpack, two Navy Tomcats off the carrier. We heard you have helicopter trouble.', 'Wolfpack and Cougar, Navy Tomcats feet dry. We heard you have helicopter trouble.', 'Wolfpack is feet dry over Germany. Phoenix and Sidewinders, coming to help.'] } : rv < .4 ? { spr: 'phantom', id: 'phantom', cs: 'PHANTOM FLIGHT', nm: 'Phantoms', col: '#c8d8ff', hi: ['Two Phantoms from Wildenrath, chaps. Point us at those helicopters.', 'RAF Phantom pair on station. Tally ho, we will sort out your gunships.'] } : { cs: 'EAGLE FLIGHT', nm: 'Eagles', col: '#9ad0ff', hi: ['Bitburg Eagles, flight of two, inbound. Hunting for helicopters.', 'Eagle flight is in the area. We have your air.'] };
  const msg = jets.length ? 'Enemy jets over us! Get some fighters up here!' : pick(['Hinds overhead! Requesting air cover!', 'Gunships chewing us up, we need fighters!']);
  if (caller.type === 'para') paraSay(caller, msg, { pri: 2 }); else tsay(caller, msg, { gap: 0, pri: 2 });
  for (let i = 0; i < 2; i++) G.air.push({ k: 'f15', spr: V.spr, id: V.id, cs: V.id === 'f14' && i === 1 ? 'COUGAR' : V.cs,   /* the Wolfpack lead's wingman flies as Cougar */ nm: V.nm, ccol: V.col, x: -150 - i * 60, y: clamp(caller.ry + rand(-200, 200) + i * 50, 40, WH - 40), ang: 0, spd: V.spr === 'phantom' ? 400 : 430, st: 'in', msl: 4, mcd: rand(.3, .8), t: 0, kills: 0, i });
  RADIO.say(V.cs, pick(V.hi), { col: V.col, pri: 2, delay: 1 });
  AU.jet(-100, caller.rx, 2.5); HINTS.add('f15');
}
function updF15(a, dt) {
  a.t += dt;
  const T = airThreats(), bear = T.find(e => e.k === 'tu95'), tg = a.msl > 0 && bear ? bear : a.msl > 0 && T.length ? T.reduce((b, e) => dist(e.x, e.y, a.x, a.y) < dist(b.x, b.y, a.x, a.y) ? e : b) : null;
  const want = tg && a.t < 22 ? Math.atan2(tg.y - a.y, tg.x - a.x) : (a.t > 22 || a.msl <= 0 ? Math.PI : a.ang);
  a.ang = turnTo(a.ang, want, 2.2 * dt); a.x += Math.cos(a.ang) * a.spd * dt; a.y += Math.sin(a.ang) * a.spd * dt;
  if (a.y < 20 || a.y > WH - 20) a.ang = turnTo(a.ang, Math.atan2(WH / 2 - a.y, 0), 4 * dt);
  a.mcd -= dt;
  if (tg && a.mcd <= 0 && dist(tg.x, tg.y, a.x, a.y) < 420) {
    a.mcd = rand(.8, 1.2); a.msl--; const ty = tg.y - (tg.isPlane ? 0 : tg.z || 0);
    G.proj.push({ k: 'missile', x: a.x, y: a.y, ang: Math.atan2(ty - a.y, tg.x - a.x), spd: 260, acc: 1100, max: 760, turn: 7, tg, dmg: 420, type: 'AP', life: 3, light: true, owner: { strike: a }, seeker: a.spr === 'f14' && tg.isPlane ? 'radar' : 'ir' });   /* Sidewinders, but the Tomcat's Phoenix against jets is radar-guided */
    AU.missile(a.x, 'aam'); FX.blob(a.x, a.y, RAMP.smokeL, 1, 4, 1, { a: .7 });
    if (a.i === 1 && a.cs === 'COUGAR' && a.msl === 3) RADIO.say('COUGAR', tg.isPlane ? 'Cougar, Fox three on the bandit!' : 'Cougar, Fox two on the Hind!', { col: a.ccol || '#a8c8ff', pri: 1, gap: 4 });
    if (a.i === 0 && a.msl === 3) RADIO.say(a.cs || 'EAGLE FLIGHT', tg.isPlane ? `Fox two! Fox two on the ${PLANE_NAME[tg.k] ? PLANE_NAME[tg.k].split(' ').pop() : 'jet'}!` : a.spr === 'phantom' ? 'Fox two, missile away on the Hind!' : 'Fox two, Hind is targeted!', { col: a.ccol || '#9ad0ff', pri: 1, key: 'fox', gap: 6 });
  }
  if (a.x < -300 || a.x > WW + 300) { if (a.i === 0 && a.kills) RADIO.say(a.cs || 'EAGLE FLIGHT', a.spr === 'phantom' ? `Phantoms heading home, ${a.kills} down. Cheerio.` : `${a.nm || 'Eagles'} RTB. ${a.kills} kill${a.kills > 1 ? 's' : ''}.`, { col: a.ccol || '#9ad0ff', pri: 1 }); return a.t < 1.5; }
  return true;
}
// sprites ---------------------------------------------------------------------
function f15Sprite() { // F-15C: big boxy intakes beside the cockpit, 45-degree clipped-tip wing, twin fins over the engines
  const pm = new PM(44, 40), cy = 20, g = (x, y) => vnoise(x * .2, y * .2, 15) > .6 ? hexc('#6a737c') : hexc('#7e8892'), dk = hexc('#3a4048');
  pm.poly([[3, cy - 3], [22, cy - 4.5], [30, cy - 4.5], [32, cy - 2], [38, cy - 1.2], [43, cy], [38, cy + 1.2], [32, cy + 2], [30, cy + 4.5], [22, cy + 4.5], [3, cy + 3]], g);
  pm.rect(30, cy - 4, 1, 2, dk); pm.rect(30, cy + 2, 1, 2, dk); // intake mouths
  pm.ell(34, cy, 2.4, 1.1, PAL.glass); pm.set(34, cy - 1, PAL.glassL);
  pm.poly([[27, cy - 4], [17, cy - 15], [13, cy - 15], [11, cy - 4]], g); pm.poly([[27, cy + 4], [17, cy + 15], [13, cy + 15], [11, cy + 4]], g);
  pm.poly([[9, cy - 3], [4, cy - 3], [2, cy - 10], [5, cy - 10]], g); pm.poly([[9, cy + 3], [4, cy + 3], [2, cy + 10], [5, cy + 10]], g);
  pm.line(3, cy - 3, 11, cy - 3, dk); pm.line(3, cy + 3, 11, cy + 3, dk); // twin fins
  pm.set(2, cy - 1, PAL.blk); pm.set(2, cy + 1, PAL.blk); // nozzles
  for (const sd of [-1, 1]) pm.rect(17, cy + sd * 9, 4, 1, hexc('#e8e8e0'));
  return finish(pm, .2, .3);
}
// The Eagle seen close: the F-15 art upscaled four times (scale2x, so the edges stay crisp) and then given
// the detail that only shows when it fills the screen on the ASAT zoom climb: panel lines, a framed bubble
// canopy, intake ramps, fin caps, the nozzle petals, formation lights and a proper star-and-bar
function f15Hi() {
  const b = f15Sprite(), W = b.w * 4, H = b.h * 4; let d = scale2x(b.d, b.w, b.h); d = scale2x(d, b.w * 2, b.h * 2);
  const pm = new PM(W, H); pm.d.set(d); const cy = 80, X = v => v * 4;
  const pl = hexc('#5e6770'), plL = hexc('#98a2ac'), dk = hexc('#2a3038');
  const on = (x, y) => cA(pm.get(x, y)) > 0 && pm.get(x, y) !== OUTLINE_C;
  const line = (x0, y0, x1, y1, c) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)); for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); if (on(x, y) && on(x - 1, y) && on(x + 1, y) && on(x, y - 1) && on(x, y + 1)) pm.set(x, y, c); } };
  for (const sd of [-1, 1]) {
    line(X(27), cy + sd * X(4.3), X(13), cy + sd * X(14.6), plL);   /* leading-edge highlight */
    line(X(12), cy + sd * X(4.5), X(14), cy + sd * X(14), pl);   /* flap and aileron hinge */
    line(X(16), cy + sd * X(4.6), X(18), cy + sd * X(13.5), pl); line(X(21), cy + sd * X(4.6), X(17.5), cy + sd * X(10), pl);   /* wing panels */
    line(X(8), cy + sd * X(3), X(4), cy + sd * X(9.5), pl);   /* stabilator hinge */
    line(X(31), cy + sd * X(4.2), X(10), cy + sd * X(3.6), pl);   /* nacelle seam */
    pm.rect(X(30), cy + sd * X(4) - (sd < 0 ? 6 : 0), 5, 6, dk); pm.rect(X(30) - 3, cy + sd * X(4) - (sd < 0 ? 6 : 0), 3, 6, hexc('#4a525a'));   /* intake ramp */
    pm.rect(X(3), cy + sd * X(3) - 1, X(8), 3, hexc('#30363e')); pm.rect(X(3), cy + sd * X(3) - (sd < 0 ? 2 : -2), X(3), 1, hexc('#c8c8c0'));   /* fins with light caps */
    for (let k = 0; k < 5; k++) pm.rect(X(1.6), cy + sd * X(1) - 3 + k * 2 - (sd < 0 ? 2 : 0), 3, 1, k % 2 ? hexc('#3a3632') : hexc('#6a6058'));   /* nozzle petals */
    pm.rect(X(17), cy + sd * X(9) - 1, 12, 3, hexc('#c8ffd0'));   /* formation light strip */
    const ix = X(18.5), iy = cy + sd * X(11.8);   /* star and bar */
    pm.ell(ix, iy, 6, 6, hexc('#24345e')); pm.rect(ix - 11, iy - 2, 22, 5, hexc('#24345e')); pm.rect(ix - 10, iy - 1, 20, 3, hexc('#e8e8e0')); pm.rect(ix - 9, iy, 18, 1, hexc('#b03a32'));
    pm.ell(ix, iy, 4, 4, hexc('#24345e')); pm.poly([[ix, iy - 4], [ix + 1.2, iy - 1.2], [ix + 4, iy - 1], [ix + 1.8, iy + 1], [ix + 2.6, iy + 4], [ix, iy + 2], [ix - 2.6, iy + 4], [ix - 1.8, iy + 1], [ix - 4, iy - 1], [ix - 1.2, iy - 1.2]], hexc('#e8e8e0'));
  }
  line(X(30), cy, X(9), cy, pl); line(X(22), cy - 2, X(22), cy + 2, pl); pm.rect(X(19), cy - 6, X(4), 12, hexc('#727b84')); line(X(19), cy - 6, X(23), cy - 6, pl); line(X(19), cy + 6, X(23), cy + 6, pl);   /* spine and airbrake */
  pm.ell(X(34), cy, X(2.6), X(1.3), hexc('#1a2a32')); pm.ell(X(34) - 1, cy - 1, X(2.3), X(1.0), PAL.glass);   /* bubble canopy */
  pm.rect(X(33), cy - X(1.2), 2, X(2.4), dk); pm.ell(X(35), cy - 2, 3, 1.4, PAL.glassL); pm.rect(X(32), cy - 3, 4, 1, hexc('#e0f4f8'));   /* frame and glints */
  pm.ell(X(32.5), cy, 2, 2, hexc('#3a3a30'));   /* the pilot's helmet */
  pm.rect(X(39), cy - 1, X(4), 3, hexc('#8e98a2')); pm.rect(X(42), cy, 4, 1, dk);   /* radome and pitot */
  return pm.canvas();
}
// US national insignia from above: blue disc, white star centre
function usIns(pm, x, y) { pm.rect(x - 1, y - 1, 3, 3, hexc('#2a3a6a')); pm.set(x, y, hexc('#e8e8e0')); }
// RAF low-visibility roundel: blue ring, red centre
function rafIns(pm, x, y) { pm.rect(x - 1, y - 1, 3, 3, hexc('#3a4a7a')); pm.set(x, y, hexc('#b03a32')); }
// F-14A Tomcat, US Navy, wings fully swept back (68 degrees) for the dash: from above it becomes an arrowhead.
// Long needle nose and tandem canopy, big box intakes, the wide flat 'pancake' between two widely spaced nacelles,
// the long sharp glove running back from the cockpit, the swept wings folded back over the tailplanes, two fins
function f14Sprite() {
  const pm = new PM(52, 40), cy = 20, g = (x, y) => vnoise(x * .2, y * .2, 45) > .62 ? hexc('#8e969e') : hexc('#a6aeb6'), gw = (x, y) => vnoise(x * .2, y * .2, 46) > .6 ? hexc('#9aa2aa') : hexc('#b4bcc2');
  const dk = hexc('#3a4048'), ln = hexc('#7a828a'), fin = hexc('#5a6068'), finL = hexc('#7e868e');
  pm.poly([[12, cy - 7], [2, cy - 14], [0, cy - 14], [1, cy - 7]], gw); pm.poly([[12, cy + 7], [2, cy + 14], [0, cy + 14], [1, cy + 7]], gw);   /* tailplanes, mostly under the wings */
  pm.poly([[4, cy - 7], [31, cy - 7], [34, cy - 3], [41, cy - 2], [47, cy - 1], [51, cy], [47, cy + 1], [41, cy + 2], [34, cy + 3], [31, cy + 7], [4, cy + 7]], g);   /* nacelles, pancake, nose */
  pm.poly([[34, cy - 3], [22, cy - 9], [15, cy - 9], [15, cy - 7]], gw); pm.poly([[34, cy + 3], [22, cy + 9], [15, cy + 9], [15, cy + 7]], gw);   /* the long fixed gloves */
  pm.poly([[23, cy - 8.5], [6, cy - 15.5], [4, cy - 15], [9, cy - 8.5]], gw); pm.poly([[23, cy + 8.5], [6, cy + 15.5], [4, cy + 15], [9, cy + 8.5]], gw);   /* wings fully swept back */
  pm.line(22, cy - 9, 6, cy - 15, hexc('#c8cfd4')); pm.line(22, cy + 9, 6, cy + 15, ln); pm.line(9, cy - 9, 4, cy - 14, ln); pm.line(9, cy + 9, 4, cy + 14, dk);   /* trailing edges over the tailplanes */   /* leading edges catch the light */
  pm.line(15, cy - 9, 13, cy - 9, dk); pm.line(15, cy + 9, 13, cy + 9, dk);   /* where the wing slides into the glove */
  for (const sd of [-1, 1]) {
    pm.line(5, cy + sd * 5, 14, cy + sd * 5, fin); pm.line(6, cy + sd * 6, 12, cy + sd * 6, finL);   /* the twin fins, canted out */
    pm.rect(2, cy + sd * 5 - 1, 2, 3, PAL.blk); pm.set(3, cy + sd * 5, hexc('#4a4038'));   /* nozzles, set wide apart */
    pm.rect(30, cy + sd * 5 - (sd < 0 ? 2 : 0), 2, 3, dk);   /* intake mouths */
    pm.line(16, cy + sd * 3, 29, cy + sd * 3, ln);   /* the tunnel between the engines */
  }
  pm.line(14, cy, 30, cy, ln); pm.rect(20, cy - 1, 6, 2, hexc('#c8ccd0'));   /* spine and a Phoenix pallet */
  pm.ell(38, cy, 3.4, 1.3, PAL.glass); pm.set(36, cy - 1, PAL.glassL); pm.set(40, cy - 1, PAL.glassL); pm.set(38, cy, hexc('#4a5a64'));   /* tandem canopy with the frame between */
  pm.rect(47, cy, 3, 1, hexc('#c8ccc8')); pm.set(50, cy, hexc('#6a6a64'));   /* radome */
  usIns(pm, 17, cy - 11); usIns(pm, 17, cy + 11);
  return finish(pm, .2, .3);
}
// F-4J(UK) / FGR.2 Phantom II, RAF: cranked outer wings, single fin, grey and green camouflage
function phantomSprite() {
  // by 1986 the Wildenrath Phantoms wore the air-superiority greys, which also sets them apart from the green Tornado
  const pm = new PM(46, 40), cy = 20, g = (x, y) => { const n = vnoise(x * .18 + 9, y * .18, 55); return n > .55 ? hexc('#8a929a') : hexc('#a4aab0'); }, dk = hexc('#3a4048');
  pm.poly([[5, cy - 3], [30, cy - 3], [37, cy - 2], [45, cy], [37, cy + 2], [30, cy + 3], [5, cy + 3]], g);
  pm.rect(32, cy - 1, 5, 2, PAL.glass); pm.set(34, cy - 1, PAL.glassL);
  pm.poly([[27, cy - 3], [17, cy - 12], [14, cy - 12], [16, cy - 3]], g); pm.poly([[27, cy + 3], [17, cy + 12], [14, cy + 12], [16, cy + 3]], g);   // inner wing
  pm.poly([[17, cy - 12], [13, cy - 17], [11, cy - 17], [14, cy - 12]], g); pm.poly([[17, cy + 12], [13, cy + 17], [11, cy + 17], [14, cy + 12]], g); // cranked outer panels
  pm.poly([[9, cy - 3], [4, cy - 3], [1, cy - 9], [3, cy - 9]], g); pm.poly([[9, cy + 3], [4, cy + 3], [1, cy + 9], [3, cy + 9]], g);
  pm.line(3, cy, 12, cy, dk); pm.set(4, cy - 2, PAL.blk); pm.set(4, cy + 2, PAL.blk);
  pm.rect(20, cy - 1, 6, 2, hexc('#3a3e3a'));                                   // centreline tank
  for (const sd of [-1, 1]) { pm.rect(27, cy + sd * 4 - (sd < 0 ? 1 : 0), 5, 2, hexc('#5a6068')); pm.set(31, cy + sd * 4 - (sd < 0 ? 1 : 0), hexc('#26282c')); }   // big side intakes
  rafIns(pm, 19, cy - 8); rafIns(pm, 19, cy + 8);
  return finish(pm, .2, .3);
}
// Tornado GR.1, RAF Germany: wings swept for the low-level run, one tall fin, grey and green camouflage
function tornadoSprite() {
  const pm = new PM(46, 40), cy = 20, g = (x, y) => { const n = vnoise(x * .18 + 4, y * .18, 65); return n > .55 ? hexc('#3e4a38') : hexc('#646c70'); }, dk = hexc('#262c24');
  pm.poly([[5, cy - 3], [28, cy - 3], [36, cy - 2], [45, cy], [36, cy + 2], [28, cy + 3], [5, cy + 3]], g);
  pm.rect(31, cy - 1, 5, 2, PAL.glass); pm.set(33, cy - 1, PAL.glassL); pm.set(35, cy, PAL.glassL);
  pm.poly([[27, cy - 3], [24, cy - 6], [19, cy - 6], [19, cy - 3]], g); pm.poly([[27, cy + 3], [24, cy + 6], [19, cy + 6], [19, cy + 3]], g);    // gloves
  pm.poly([[23, cy - 6], [13, cy - 16], [11, cy - 16], [18, cy - 6]], g); pm.poly([[23, cy + 6], [13, cy + 16], [11, cy + 16], [18, cy + 6]], g); // swept wings
  pm.poly([[10, cy - 3], [5, cy - 3], [1, cy - 10], [4, cy - 10]], g); pm.poly([[10, cy + 3], [5, cy + 3], [1, cy + 10], [4, cy + 10]], g);
  pm.line(2, cy, 13, cy, dk); pm.set(4, cy - 2, PAL.blk); pm.set(4, cy + 2, PAL.blk);
  for (const sd of [-1, 1]) pm.rect(18, cy + sd * 4 - (sd < 0 ? 1 : 0), 6, 1, hexc('#3a3e34'));  // bombs under the fuselage
  rafIns(pm, 16, cy - 11); rafIns(pm, 16, cy + 11);
  return finish(pm, .2, .3);
}
// Su-22M4 'Fitter-K': single engine, nose intake with a shock cone, swing outer wings, big fin
function su22Sprite() {
  const pm = new PM(48, 40), cy = 20, g = (x, y) => { const n = vnoise(x * .2 + 7, y * .2, 75); return n > .62 ? hexc('#5a6440') : n > .42 ? hexc('#8a7c58') : hexc('#9a9a84'); }, dk = hexc('#2e3226');
  pm.poly([[5, cy - 3], [36, cy - 3], [44, cy - 2], [47, cy], [44, cy + 2], [36, cy + 3], [5, cy + 3]], g);
  pm.rect(44, cy - 2, 3, 4, hexc('#26261e')); pm.rect(45, cy - 1, 3, 2, hexc('#d0d0b8')); pm.set(47, cy, hexc('#f0f0dc'));   // round nose intake and its big shock cone
  pm.rect(34, cy - 1, 4, 2, PAL.glass); pm.set(35, cy - 1, PAL.glassL);
  pm.poly([[29, cy - 3], [23, cy - 8], [19, cy - 8], [20, cy - 3]], g); pm.poly([[29, cy + 3], [23, cy + 8], [19, cy + 8], [20, cy + 3]], g);    // fixed inner wing
  pm.poly([[22, cy - 8], [13, cy - 17], [11, cy - 17], [18, cy - 8]], g); pm.poly([[22, cy + 8], [13, cy + 17], [11, cy + 17], [18, cy + 8]], g);  // swept outer panels
  pm.poly([[9, cy - 3], [4, cy - 3], [1, cy - 9], [3, cy - 9]], g); pm.poly([[9, cy + 3], [4, cy + 3], [1, cy + 9], [3, cy + 9]], g);
  pm.line(2, cy, 14, cy, dk); pm.set(3, cy, PAL.blk);
  for (const sd of [-1, 1]) pm.rect(22, cy + sd * 5 - (sd < 0 ? 1 : 0), 5, 2, hexc('#3a3a32'));
  starAt(pm, 16, cy - 13); starAt(pm, 16, cy + 13);
  return finish(pm, .2, .3);
}
function su25Sprite() {
  const pm = new PM(42, 46), cy = 23, g = (x, y) => { const n = vnoise(x * .2 + 3, y * .2, 25); return n > .62 ? hexc('#4e5a3a') : n > .42 ? hexc('#8a7a56') : hexc('#6a7448'); };
  pm.rect(4, cy - 2, 32, 4, g); pm.ell(36, cy, 3, 2, g); pm.rect(33, cy - 1, 3, 2, PAL.glass);
  pm.poly([[26, cy - 2], [20, cy - 20], [15, cy - 20], [17, cy - 2]], g); pm.poly([[26, cy + 2], [20, cy + 20], [15, cy + 20], [17, cy + 2]], g);
  for (const sd of [-1, 1]) { pm.rect(18, cy + sd * 4 - 1, 9, 3, hexc('#4a4a40')); for (const y of [9, 13, 17]) pm.rect(19, cy + sd * y, 3, 1, hexc('#3a3a34')); }
  pm.poly([[8, cy - 2], [4, cy - 2], [2, cy - 8], [4, cy - 8]], g); pm.poly([[8, cy + 2], [4, cy + 2], [2, cy + 8], [4, cy + 8]], g);
  starAt(pm, 18, cy - 15); starAt(pm, 18, cy + 15);
  return finish(pm, .2, .3);
}
function mig23Sprite() {
  const pm = new PM(46, 38), cy = 19, g = (x, y) => vnoise(x * .2, y * .2, 35) > .6 ? hexc('#5a6448') : hexc('#7a8064');
  pm.poly([[4, cy - 3], [32, cy - 3], [40, cy - 1], [45, cy], [40, cy + 1], [32, cy + 3], [4, cy + 3]], g); pm.rect(33, cy - 1, 4, 2, PAL.glass);
  for (const sd of [-1, 1]) { pm.rect(27, cy + sd * 4 - (sd < 0 ? 1 : 0), 6, 2, hexc('#4a5040')); pm.set(32, cy + sd * 4 - (sd < 0 ? 1 : 0), hexc('#1e2018')); }   // slab intakes beside the cockpit
  pm.poly([[27, cy - 3], [15, cy - 15], [12, cy - 15], [19, cy - 3]], g); pm.poly([[27, cy + 3], [15, cy + 15], [12, cy + 15], [19, cy + 3]], g); // wings swept for the attack
  pm.poly([[9, cy - 3], [3, cy - 3], [0, cy - 10], [3, cy - 10]], g); pm.poly([[9, cy + 3], [3, cy + 3], [0, cy + 10], [3, cy + 10]], g);
  pm.line(2, cy, 12, cy, hexc('#3a402e')); pm.rect(25, cy - 5, 4, 2, hexc('#3a3a32')); pm.rect(25, cy + 3, 4, 2, hexc('#3a3a32'));
  starAt(pm, 15, cy - 11); starAt(pm, 15, cy + 11);
  return finish(pm, .2, .3);
}
