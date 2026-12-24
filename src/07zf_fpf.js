// ============================================================================
// FINAL PROTECTIVE FIRE: an infantry position about to be overrun calls every gun, ship and aircraft in reach
// down on its own head. The position is lost with everyone in it, and so, with luck, is whatever was on top
// of them. The infantry decide, not you: once per position, and only in a real crisis.
// ============================================================================
const FPF = { r: 170, warn: 9, dur: 4.5, cd: 240, arty: 30, artyDmg: 260, artyR: 42, navy: 6, navyDmg: 700, navyR: 72, air: 8, airDmg: 440, airR: 56 };
HINT_TXT.fpf = ['Final protective fire', 'An infantry position about to be overrun can call every gun in reach down on itself. It is lost with everyone in it, and the attack around it usually goes with it. Shown by the large red ring.'];
STRIKE_N.fpf = 'Final protective fire';
const FPF_SAY = [
  'They will pin a medal on somebody for this. Probably not on us. Final protective fire, on our position. Bring it all.',
  'We spent a week digging this hole and now we are asking you to fill it in. Danger close, our position. Fire for effect.',
  'Somebody in Brussels will call this an acceptable exchange ratio. Drop everything you have on us.',
  'Peace through strength, they said. Fire mission, our own position. Do it now, before they are through.',
  'Funny old war. We came here to stop them, and the only way left is to stop ourselves as well. Call it in.',
  'Tell the chaplain he can keep the sermon. Final protective fire on us. That is an order, not a request.'];
function fpfCandidate(q) {
  if (q.fpfUsed) return false;
  const T = threatAt(q, FPF.r), near = G.enemies.filter(e => e.alive && !e.air && !e.para && e.vis !== false && dist(e.x, e.y, q.rx, q.ry) < FPF.r).length;
  if (near < 7 || T.s < 18) return false;
  // and the position itself must be going under: badly damaged, or most of its people down
  const live = q.soldiers.filter(s => s.alive && !s.away).length, all = Math.max(1, q.soldiers.length);
  const hurtBad = q.type === 'para' ? live / all < .55 : (syncTowerHp(q), q.thp / q.tmax < .4) || live / all < .55;   /* half or more of them down */
  return hurtBad;
}
function updFPF(dt) {
  if (!G || G.tut || !feat('fpf')) return;
  const F = G.fpf;
  if (!F) {
    if (G.wave < 2 || G.t < (G.fpfT ?? 0)) return;
    G.fpfScan = (G.fpfScan || 0) - dt; if (G.fpfScan > 0) return; G.fpfScan = 1;
    const q = infantryUnits().find(fpfCandidate); if (!q) return;
    q.fpfUsed = true; G.fpfT = G.t + FPF.cd;
    const cs = unitLabel(q), say = (msg, o) => q.type === 'para' ? paraSay(q, msg, o) : tsay(q, msg, Object.assign({ gap: 0 }, o));
    say(pick(FPF_SAY), { pri: 3, k: 'fpf' }); q.doomed = true;
    const navy = (G.ships || []).some(s => s.st === 'station'), air = has('abil', 'a10') || feat('arclight');
    const what = ['all batteries'].concat(navy ? ['the ships offshore'] : [], air ? ['the aircraft on station'] : []).join(', ');
    RADIO.say('cmd', pick([`${cs}, Blackhorse Six. Understood. God forgive us. Fire mission, ${what}, danger close on ${cs}.`, `Say again... Understood, ${cs}. Every gun we have: ${what}. Danger close, your position.`]), { pri: 3, delay: 2.5 });
    G.fpf = { q, x: q.rx, y: q.ry, t: FPF.warn, cs, navy, air, src: { k: 'fpf', kills: 0 }, done: false, shots: [] };
    HINTS.add('fpf', 2); AU.alarm();
    return;
  }
  F.t -= dt;
  if (F.t > 0) return;
  // the strike: a schedule of impacts across the ring, the heaviest near the middle
  if (!F.started) {
    F.started = true; const S = F.shots;
    for (let i = 0; i < FPF.arty; i++) { const a = rand(0, TAU), r = Math.sqrt(Math.random()) * FPF.r; S.push({ at: rand(0, FPF.dur), x: F.x + Math.cos(a) * r, y: F.y + Math.sin(a) * r * .8, k: 'arty' }); }
    if (F.navy) for (let i = 0; i < FPF.navy; i++) { const a = rand(0, TAU), r = Math.sqrt(Math.random()) * FPF.r * .7; S.push({ at: rand(.6, FPF.dur), x: F.x + Math.cos(a) * r, y: F.y + Math.sin(a) * r * .8, k: 'navy' }); }
    if (F.air) { const ang = rand(0, TAU); for (let i = 0; i < FPF.air; i++) { const s = (i / (FPF.air - 1) - .5) * FPF.r * 1.6; S.push({ at: 2.2 + i * .12, x: F.x + Math.cos(ang) * s, y: F.y + Math.sin(ang) * s * .8, k: 'air' }); } AU.jet(-100, F.x, 2.6); }
    S.push({ at: .25, x: F.x, y: F.y, k: 'centre' });
    S.sort((a, b) => a.at - b.at); F.clock = 0;
  }
  F.clock += dt;
  while (F.shots.length && F.shots[0].at <= F.clock) {
    const s = F.shots.shift(); LASTBY = { strike: F.src };
    if (s.k === 'centre') {   // the position goes in the first seconds
      const q = F.q;
      if (q.type === 'para') { for (const so of q.soldiers) if (so.alive) killSoldier(so); }
      else if (G.towers.includes(q)) { for (const so of q.soldiers) if (so.alive) so.hp = 0; damageTower(q, 1e9, false); }
      FX.explode(F.x, F.y, 2.2, { metal: true }); AU.explosion(F.x, 2.6);
    } else if (s.k === 'navy') { FX.explode(s.x, s.y, 2.6, { metal: true }); FX.scorch(s.x, s.y, 26); if (AU.impact16) AU.impact16(s.x, s.y); splash(s.x, s.y, FPF.navyR, FPF.navyDmg, 'HE'); hurtFriendly(s.x, s.y, FPF.navyR, 200); G.shake = Math.min(24, G.shake + 10); }
    else if (s.k === 'air') { FX.explode(s.x, s.y, 1.8); FX.scorch(s.x, s.y, 18); AU.explosion(s.x, 1.8); splash(s.x, s.y, FPF.airR, FPF.airDmg, 'HE'); hurtFriendly(s.x, s.y, FPF.airR, 160); G.shake = Math.min(20, G.shake + 6); }
    else { if (airburstWanted(s.x, s.y, FPF.artyR)) { airburst(s.x, s.y, FPF.artyR, FPF.artyDmg, 1.2); hurtFriendly(s.x, s.y, FPF.artyR * 1.45, 90); } else { FX.explode(s.x, s.y, 1.1); AU.explosion(s.x, 1); splash(s.x, s.y, FPF.artyR, FPF.artyDmg, 'HE'); hurtFriendly(s.x, s.y, FPF.artyR, 90); } G.shake = Math.min(16, G.shake + 3); }
    LASTBY = null;
  }
  if (F.clock > 1.2 && F.clock - dt <= 1.2) floater(F.x, F.y - 40, 'FINAL PROTECTIVE FIRE', '#ff4a3a', 3, 24);
  if (!F.shots.length && F.clock > FPF.dur + .5) {
    const k = F.src.kills || 0;
    RADIO.say('cmd', k ? pick([k === 1 ? `${F.cs} is gone. So is one of the enemy who were on top of them.` : `${F.cs} is gone. So are ${k} of the enemy who were on top of them.`, `Strike assessment: ${k} destroyed around the last position of ${F.cs}. Nobody came out of that.`]) : `${F.cs} is gone. Whatever was on top of them got away. That was for nothing.`, { pri: 2 });
    G.stats && (G.stats.fpf = (G.stats.fpf || 0) + 1);
    G.fpf = null;
  }
}
function drawFPF(c) {
  const F = G && G.fpf; if (!F || F.started) return;
  // the ring everyone can see: the strike will fall inside it
  const k = 1 + Math.floor((FPF.warn - F.t) * 1.4), on = Math.floor(G.t * (2 + k)) % 2 === 0, r = FPF.r / 2, cx = F.x / 2, cy = F.y / 2;
  c.save(); c.fillStyle = `rgba(255,30,10,${on ? .13 : .06})`; c.beginPath(); c.ellipse(cx, cy, r, r * .8, 0, 0, TAU); c.fill();
  c.strokeStyle = on ? 'rgba(255,50,30,.95)' : 'rgba(255,140,80,.7)'; c.lineWidth = 2; c.setLineDash([6, 4]); c.lineDashOffset = G.t * 14; c.beginPath(); c.ellipse(cx, cy, r, r * .8, 0, 0, TAU); c.stroke(); c.setLineDash([]);
  c.restore();
}
// ============================================================================
// AIRBURST: artillery fired at infantry in the open uses a proximity (VT) fuze. The shell bursts some way above
// the ground and throws fragments over a much wider circle, which is murder on men standing up and does little
// to armour. The fire direction centre picks the fuze from what is at the target when the shell arrives.
// ============================================================================
const SOFT = e => e.arm === 0 && !e.air && !e.para;
function airburstWanted(x, y, r) {
  let soft = 0, hard = 0;
  for (const e of G.enemies) { if (!e.alive || e.air || dist(x, y, e.x, e.y) > r * 1.5) continue; if (SOFT(e)) soft++; else hard++; }
  return soft >= 2 && soft >= hard;
}
// a burst above the target: the flash and smoke puff in the air, fragments kicking up a ring of dust below
function airburst(x, y, r, dmg, size = 1) {
  const R = r * 1.45, z = 16 + size * 8;
  FX.explode(x, y, .7 * size, { air: true, z, noCrater: true, noShake: true });
  FX.light(x, y - z, 70 * size, .12, 'hot', .9);
  // the airburst's signature: a dark puff left hanging in the air, drifting with the wind after the flash
  for (let i = 0; i < 4; i++) FX.blob(x + rand(-4, 4) * size, y + rand(-3, 3) * size, RAMP.smoke, rand(5, 8) * size, rand(9, 13) * size, rand(2.2, 3.2), { z: z + rand(-3, 3), vz: rand(1, 4), vx: rand(-6, 6) + 4, vy: rand(-3, 3), drag: .6, a: .85, fadeIn: true });
  for (let i = 0; i < 14 + size * 6; i++) { const a = rand(0, TAU), d = Math.sqrt(Math.random()) * R; FX.puffDust(x + Math.cos(a) * d, y + Math.sin(a) * d * .8, 1, .35); }
  AU.explosion(x, .8 * size, y, 'air');
  for (const e of G.enemies) {
    if (!e.alive || e.air) continue; const d = dist(x, y, e.x, e.y); if (d > R + e.r * .5) continue;
    hurt(e, SOFT(e) ? dmg * 1.3 * (1 - .3 * clamp(d / R, 0, 1)) : dmg * .35 * (1 - .5 * clamp(d / R, 0, 1)), 'HE', 'arty');
  }
  if (!G.vtSaid && G.towers.some(t => t.type === 'arty')) { G.vtSaid = true; const t = G.towers.find(t => t.type === 'arty'); tsay(t, pick(['Fuze VT on the infantry. Airburst, they have nowhere to hide.', 'Switching to proximity fuzes. Air bursts over the dismounts.']), { k: 'vt', gap: 0, pri: 0 }); }
}
