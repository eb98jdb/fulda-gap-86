// ---------------------------------------------------------------------------
// OH-58D KIOWA (James, 30 Dec: "Should we add a Kiowa for indirect?", then "Yes. Remember the rules for building a new unit get the top
// down first"). One unarmed scout comes with every flight of Apaches from mission 19. It settles behind trees well forward and holds the
// laser in its mast sight on a tank: while it does, the Apaches' Hellfires can go for that tank from KIOWA.reach instead of their own
// AH64.hfRange. When there is nothing for them to shoot at it guides a Copperhead shell instead, two a visit. A Shilka or a SAM drives it
// off, and with it go the long shots. A shell whose laser has gone out misses.
//   The OH-58D came into service in 1985 as an artillery scout, without weapons. It is not certain that any was in Germany by this
//   winter: like the Apaches, these are "rushed over".
// Model 02zdb_kiowa.js, voices common32, test/kiowa.py.
// ---------------------------------------------------------------------------
const KIOWA = { call: 'OUTCAST 2', col: '#c8dca0', spd: 215, see: 430, reach: 650, cph: 2, cphCd: [9, 13], cphFly: 2.4, cphDmg: 700, stay: 120, moves: 3, zsu: 215 };
const KIOWA_SAY = {
  in: ['Outcast is with the Apaches. We find them, Gunfighter kills them.'],
  lase: ['Laser is on the lead tank. Gunfighter, send it.', 'Target lased. You are clear to fire.'],
  cph: ['Copperhead, Copperhead. Laser is on. Shot, over.'],
  hit: ['Good hit. Next target.'],
  shilka: ['Shilka has seen us! Outcast is breaking off!'],
  sam: ['Missile launch! Going down in the trees!'], samHit: ['We are hit! Outcast is going home!'],
  bye: ['Outcast is heading home with the Apaches.'],
};
Object.assign(AIR_ID, { kiowa: ['OH-58D Kiowa', 'Unarmed scout: its laser guides Hellfires and Copperhead shells'] });
Object.assign(STRIKE_N, { kiowa: 'OH-58D Kiowa (Copperhead)' });
LOW_AIR.kiowa = 1; SAM_FLARE.kiowa = .3; HELI_K.kiowa = 1; AIR_HELI.kiowa = 1; CM.kiowa = null;
HINT_TXT.kiowa = ['Kiowa scout', 'A Kiowa has come with the Apaches. It has no weapons: it hides behind trees and holds a laser on a tank, and the Apaches can then hit that tank from half as far again. It also guides Copperhead artillery shells. Shilkas and SAMs drive it away, and the long shots stop.'];

const kiowaTank = e => e.alive && !e.air && !e.para && e.arm >= 2 && e.vis !== false && e.x > 0 && e.x < WW;
/* the Kiowa whose laser is on something for this Apache, if there is one */
const kiowaFor = a => a.ah64 && G.air.find(k => k.k === 'kiowa' && k.st === 'hover' && k.flight && k.flight.includes(a));
function kiowaMark(a) { const k = kiowaFor(a), e = k && k.lase; return e && kiowaTank(e) && dist(a.x, a.y, e.x, e.y) < KIOWA.reach ? e : null; }
/* behind trees, forward of the Apaches, the tanks in sight of the mast and out of reach of Shilkas and SAMs */
function kiowaSpot(ax, ay, k) {
  const L = G.enemies.filter(kiowaTank), t = L.reduce((b, e) => { const d = dist(e.x, e.y, ax, ay); return !b || d < b.d ? { e, d } : b; }, null), tx = t ? t.e.x : Math.min(WW - 60, ax + 380), ty = t ? t.e.y : ay; let best = null, bs = 1e9;
  for (let i = 0; i < 48; i++) {
    const an = i / 16 * TAU, r = 90 + Math.floor(i / 16) * 80, x = clamp(ax + Math.cos(an) * r, 40, WW - 40), y = clamp(ay + Math.sin(an) * r, 50, WH - 40), d = dist(x, y, tx, ty);
    const s = zsuCover(x, y, 25) * 400 + Math.abs(d - KIOWA.see * .72) + Math.max(0, d - KIOWA.see * .92) * 3 - Math.min(6, TF.near(x, y, 46).length) * 30 + (k ? dist(x, y, k.x, k.y) * .15 : 0) + (G.air.some(a => a !== k && a.hx !== undefined && dist(a.hx, a.hy, x, y) < 60) ? 200 : 0);
    if (s < bs) { bs = s; best = [x, y]; }
  }
  return best;
}
/* called when a flight of Apaches has just been sent (ah64Answer) */
function kiowaWith(flight) {
  if (!feat('kiowa') || !flight.length || G.air.some(a => a.k === 'kiowa')) return;
  const f = flight[0], [hx, hy] = kiowaSpot(f.hx, f.hy), sy = clamp(f.hy + rand(-90, 90), 40, WH - 40);
  G.air.push({ k: 'kiowa', id: 'kiowa', x: -50, y: sy, hx, hy, z: 26, ang: Math.atan2(hy - sy, hx + 50), st: 'in', hp: 1, rot: rand(0, TAU), sway: rand(0, TAU), flight, age: 0, moved: 0, cph: KIOWA.cph, cpT: rand(3, 5), look: 0, kills: 0 });
  RADIO.say(KIOWA.call, KIOWA_SAY.in[0], { col: KIOWA.col, pri: 1, key: 'kioIn', gap: 20, delay: 3 }); HINTS.add('kiowa');
}
/* what to hold the laser on: something the Apaches cannot reach alone comes first, then the tank they fear most */
function kiowaPick(a) {
  const F = a.flight.filter(f => G.air.includes(f) && f.st === 'hover' && f.hf > 0), L = G.enemies.filter(e => kiowaTank(e) && dist(e.x, e.y, a.x, a.y) < KIOWA.see); let best = null, bs = -1e9;
  for (const e of L) { const d = F.length ? Math.min(...F.map(f => dist(f.x, f.y, e.x, e.y))) : 0, s = (F.length && d > AH64.hfRange && d < KIOWA.reach ? 60 : 0) + (F.length && d > KIOWA.reach ? -60 : 0) + f19Danger(e) - dist(e.x, e.y, a.x, a.y) * .02; if (s > bs) { bs = s; best = e; } }
  return best;
}
function kiowaCopperhead(a, e) {
  a.cph--; a.cpT = rand(...KIOWA.cphCd); a.shellT = G.t + KIOWA.cphFly + 1.2; RADIO.say(KIOWA.call, KIOWA_SAY.cph[0], { col: KIOWA.col, pri: 2, key: 'kioC', gap: 6 }); floater(e.x, e.y - 26, 'LASED', '#ff4a3a', 3.6, 16);
  const fl = KIOWA.cphFly, [px, py] = predict(e, fl + 1.2), own = { strike: { k: 'kiowa', how: 'copperhead', noBonus: true } };
  setTimeoutG(1.2, () => G.proj.push({ k: 'shell', x0: -60, y0: py + rand(-200, 200), x1: px, y1: py, t: 0, T: fl, H: 300, p: .6, dmg: 1, splash: 1, owner: own }));
  setTimeoutG(1.2 + fl, () => {
    if (!e.alive) return; if (a.lase !== e || a.st !== 'hover' || !G.air.includes(a)) { floater(e.x, e.y - 26, 'LASER LOST', '#c8c8c0', 1.8, 16); return; }
    FX.explode(e.x, e.y, 1.3); LASTBY = own; hurt(e, KIOWA.cphDmg, 'AT', 'arty'); LASTBY = null; if (!e.alive) { a.kills++; RADIO.say(KIOWA.call, KIOWA_SAY.hit[0], { col: KIOWA.col, key: 'kioH', gap: 12 }); }
  });
}
function kiowaLeave(a, say) { if (a.st === 'out') return; a.st = 'out'; a.lase = null; if (say) RADIO.say(KIOWA.call, say, { col: KIOWA.col, pri: 2, key: 'kioOut', gap: 3 }); }
function updKiowa(a, dt) {
  a.rot += dt * 26; a.sway += dt; a.age += dt; const up = a.flight.some(f => G.air.includes(f) && f.st !== 'out');
  if (a.st !== 'out' && a.hp <= 0) kiowaLeave(a, a.samHit ? null : KIOWA_SAY.shilka[0]);
  if (a.st !== 'out' && (!up || a.age > KIOWA.stay) && !(a.shellT > G.t)) kiowaLeave(a, KIOWA_SAY.bye[0]);
  if (a.st === 'in') {
    const [x, y] = heliRoute(a, a.hx, a.hy), d = approach(a, x, y, dt, KIOWA.spd, 45, 1.5, 2.8); a.z += (22 - a.z) * Math.min(1, dt * 1.2); a.look = 0; a.lase = null;
    if (d < 8 && !a.via) { a.st = 'hover'; a.idle = 0; } return true;
  }
  if (a.st === 'hover') {
    a.x = a.hx + Math.sin(a.sway * 1.2) * 2; a.y = a.hy + Math.cos(a.sway * .9) * 1.6; a.z += (14 - a.z) * Math.min(1, dt * 1.5);   /* low, only the sight above the trees */
    /* a Shilka or a SAM too close: move first, if it still can */
    if ((a.lkT = (a.lkT || 0) - dt) <= 0) { a.lkT = 1.5; const F = a.flight.find(f => G.air.includes(f)) || a; if (a.moved < KIOWA.moves && !(a.shellT > G.t) && (zsuCover(a.x, a.y, 10) > 0 || a.idle > 5 && G.enemies.some(kiowaTank))) { const s = kiowaSpot(F.x, F.y, a); if (s && dist(s[0], s[1], a.x, a.y) > 50) { a.moved++; [a.hx, a.hy] = s; a.st = 'in'; return true; } a.idle = 0; } }
    if ((a.look -= dt) <= 0) { a.look = .5; const e = a.lase, F = a.flight.some(f => f.hf > 0 && f.st === 'hover'); if (!e || !kiowaTank(e) || dist(e.x, e.y, a.x, a.y) > KIOWA.see * 1.05 || F && !(a.shellT > G.t) && !a.flight.some(f => f.hf > 0 && dist(f.x, f.y, e.x, e.y) < KIOWA.reach)) a.lase = kiowaPick(a); }
    a.idle = a.lase ? 0 : (a.idle || 0) + dt; const e = a.lase;
    if (e) {
      a.ang = turnTo(a.ang, Math.atan2(e.y - a.y, e.x - a.x), 1.4 * dt); a.cpT -= dt;
      const busy = a.flight.some(f => G.air.includes(f) && (f.st === 'in' || f.st === 'hover' && f.hf > 0 && dist(f.x, f.y, e.x, e.y) < KIOWA.reach));
      if (a.cph > 0 && a.cpT <= 0 && !busy) kiowaCopperhead(a, e);
    }
    const z = G.enemies.find(q => q.alive && q.type === 'shilka' && !q.empty && dist(q.x, q.y, a.x, a.y) < KIOWA.zsu);
    if (z) { a.hp -= dt * .3; if (Math.random() < dt * 8) { z.gb = (z.gb || 0) + 1; const [x, y] = gunTip(z, z.gb); FX.tracer(x, y, a.x + rand(-8, 8), airDrawY(a) + rand(-6, 6), trS()); } }
    return true;
  }
  a.z = Math.min(30, a.z + dt * 10); a.ang = turnTo(a.ang, awayAng(a), 2 * dt); a.x += Math.cos(a.ang) * KIOWA.spd * 1.1 * dt; a.y += Math.sin(a.ang) * KIOWA.spd * 1.1 * dt; return a.x > -120;
}
/* the first long shot of a visit */
function kiowaShot(a) { const k = kiowaFor(a); if (k && !k.said) { k.said = true; RADIO.say(KIOWA.call, pick(KIOWA_SAY.lase), { col: KIOWA.col, pri: 2, key: 'kioL', gap: 6 }); floater(k.lase.x, k.lase.y - 26, 'LASED', '#ff4a3a', 2.4, 16); } }
const kiowaCard = (a, I) => ({ title: I[0], sub: I[1], lines: [a.st === 'in' ? 'Moving forward' : a.st === 'out' ? 'Heading home' : a.lase ? 'Holding its laser on a tank' : 'Watching the road', `Copperhead ${a.cph} left · ${a.kills} kill${a.kills === 1 ? '' : 's'}`], desc: 'No weapons. While its laser is on a tank, the Apaches can hit that tank from much further away. Shilkas and SAMs drive it off.' });
/* the sight above the rotor: a ball that turns to look at the target, and the point of laser light on the tank */
function drawMastSight(c, a, x, y) {
  const R = .34 * 2.9 * 1.08, ca = Math.cos(a.ang), sa = Math.sin(a.ang), m = KIO_M * 2.9, X = x + ca * m, Y = y + sa * m, e = a.lase, w = e && a.st === 'hover' ? Math.atan2(e.y - a.y, e.x - a.x) : a.ang;
  if (c === HD.c) {
    c.fillStyle = 'rgba(12,14,10,.45)'; hdDisc(c, X + .35, Y + .45, R); c.fillStyle = '#23271d'; hdDisc(c, X, Y, R); c.fillStyle = '#4c553a'; hdDisc(c, X, Y, R * .88); c.fillStyle = '#68734f'; hdDisc(c, X - .2, Y - .22, R * .55); c.fillStyle = '#87936a'; hdDisc(c, X - .32, Y - .34, R * .22);
    const cw = Math.cos(w), sw = Math.sin(w); for (const s of [-1, 1]) { const u = X + cw * R * .72 - sw * s * R * .4, v = Y + sw * R * .72 + cw * s * R * .4; c.fillStyle = '#12161a'; hdDisc(c, u, v, .27); c.fillStyle = s > 0 ? '#7fb0c4' : '#b48a4a'; hdDisc(c, u, v, .15); }
  } else { c.fillStyle = '#4c553a'; fleck(c, X - 1, Y - 1, 2, 2); c.fillStyle = '#78845c'; fleck(c, X - 1, Y - 1, 1, 1); }
}
function drawKiowaLaser(c) {
  for (const a of G.air) if (a.k === 'kiowa' && a.st === 'hover' && a.lase && a.lase.alive) {
    const e = a.lase, X = e.x / 2, Y = e.y / 2 - 1, p = .55 + .45 * Math.sin(G.t * 40), night = G.wx === 'night';
    if (c === HD.c) glowPoint(c, X, Y, 1.5, p, '255,70,50'); else { c.fillStyle = `rgba(255,70,50,${(.5 + p * .4).toFixed(2)})`; fleck(c, X, Y, 1, 1); }
    const m = KIO_M * 2.9, x0 = a.x / 2 + Math.cos(a.ang) * m, y0 = (a.y - a.z * .3) / 2 + Math.sin(a.ang) * m; pline(c, x0, y0, X, Y, `rgba(255,70,50,${night ? .2 : .1})`);   // the beam itself could not be seen: this is only a hint of it
  }
}
