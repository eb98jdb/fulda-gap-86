// ---------------------------------------------------------------------------
// PARATROOPERS STAY AND FIGHT: squads are persistent. They push towards enemies
// close by, and if nothing is coming their way while the fight is elsewhere they
// call a UH-60 Black Hawk to lift them to it.
// ---------------------------------------------------------------------------
const LIFT_CALL = 'SUPER 6-1', LIFT_COL = '#b8d8a0';
// is anything coming this squad's way? An enemy close by, or one still behind the squad on a road that passes it
function paraThreatened(q) {
  for (const e of G.enemies) {
    if (!e.alive || e.air) continue;
    const d = dist(e.x, e.y, q.rx, q.ry); if (d < 260) return true;
    const n = nearestOnPath(e.P, q.rx, q.ry); if (n.d < 150 && n.s > e.d && n.s - e.d < 900) return true;
  }
  return false;
}
// where the fight is: just ahead of the enemy closest to breaking through, on its road
function liftTarget(q) {
  const E = G.enemies.filter(e => e.alive && !e.air && !e.para && e.P && e.P.len - e.d > 300).sort((a, b) => (a.P.len - a.d) - (b.P.len - b.d));
  for (const calm of [true, false]) for (const e of E) {   // a landing point outside Shilka and SAM cover first
    for (const ahead of [200, 150, 260, 110]) {
      const p = pathAt(e.P, Math.min(e.P.len - 80, e.d + ahead));
      if (p.x < 60 || p.y < 50 || p.x > WW - 60 || p.y > WH - 50) continue;
      if (wetD(p.x, p.y) < 20 || (calm && zsuCover(p.x, p.y) > 0)) continue;
      if (dist(p.x, p.y, q.rx, q.ry) < 320) continue;   // close enough to walk; the aggression below handles it
      return { x: p.x, y: p.y, e };
    }
  }
  return null;
}
function updParaAggro(q, dt) {
  if (q.type !== 'para' || q.lifting || G.rapN && !q.soldiers.some(s => s.alive)) return;
  // aggressive: an enemy close by but out of rifle range, so edge the squad towards the road ahead of it
  q.pushT = (q.pushT || 0) - dt;
  if (q.pushT <= 0) {
    q.pushT = 2;
    const near = G.enemies.filter(e => e.alive && !e.air && dist(e.x, e.y, q.rx, q.ry) < 260).sort((a, b) => dist(a.x, a.y, q.rx, q.ry) - dist(b.x, b.y, q.rx, q.ry))[0];
    if (near && dist(near.x, near.y, q.rx, q.ry) > 110) {
      const p = pathAt(near.P, near.d + 70), d = dist(p.x, p.y, q.rx, q.ry), k = Math.min(1, 45 / Math.max(1, d));
      if (!(wetD(lerp(q.rx, p.x, k), lerp(q.ry, p.y, k)) < 16)) { q.rx = lerp(q.rx, p.x, k); q.ry = lerp(q.ry, p.y, k); q.x = q.rx; q.y = q.ry; }
      if (!q.pushSaid) { q.pushSaid = true; paraSay(q, pick(['Enemy in sight, moving to engage!', 'All American is advancing on the road. Follow me!']), { pri: 1, key: 'para_push', gap: 20 }); }
    }
  }
  // quiet here while there is fighting elsewhere: call for a lift
  q.liftCd = Math.max(0, (q.liftCd || 0) - dt);
  const alive = q.soldiers.filter(s => s.alive && !s.away).length;
  if (!alive || q.liftCd > 0 || G.air.some(a => a.k === 'uh60' && a.q === q)) { q.quietT = 0; return; }
  const busy = G.enemies.some(e => e.alive && !e.air);
  q.quietT = busy && !paraThreatened(q) ? (q.quietT || 0) + dt : 0;
  if (q.quietT < 6) return;
  const T = liftTarget(q); if (!T) { q.quietT = 0; q.liftCd = 8; return; }
  q.quietT = 0; q.liftCd = 40; q.lifting = true; HINTS.add('paraLift', 2);
  const sy = clamp(q.ry + rand(-160, 160), 40, WH - 40);
  G.air.push({ k: 'uh60', q, st: 'in', x: -100, y: sy, ang: Math.atan2(q.ry - 10 - sy, q.rx + 100), hx: q.rx, hy: q.ry - 10, z: 40, rot: 0, hov: 0 });
  paraSay(q, pick([`Nothing moving ${placeName(q.rx, q.ry)}. Request lift to the fight!`, 'We are sitting on our hands out here. Get us a bird and put us where the shooting is!']), { pri: 1 });
  setTimeoutG(1.6, () => RADIO.say(LIFT_CALL, 'Super Six-One, Black Hawk inbound for your pickup. Pop smoke.', { col: LIFT_COL, pri: 1 }));
}
function releaseSoldiers(q) { for (const so of q.soldiers) { if (so.target && so.target.blocker === so) so.target.blocker = null; so.target = null; } }
function updUH60(a, dt) {
  a.rot += dt * 32; const q = a.q, ok = q && !q.gone && q.soldiers.some(s => s.alive);
  const flyTo = (x, y, maxS) => { const R = heliRoute(a, x, y), d = dist(a.x, a.y, R[0], R[1]), sp = Math.min(maxS, 40 + Math.max(d, a.via ? 200 : 0) * 1.6); a.ang = turnTo(a.ang, Math.atan2(R[1] - a.y, R[0] - a.x), 2.6 * dt); a.x += Math.cos(a.ang) * sp * dt; a.y += Math.sin(a.ang) * sp * dt; return a.via ? 99 : d; };
  if (a.st === 'in') {
    if (!ok) { a.st = 'out'; if (q) q.lifting = false; return true; }
    if (flyTo(a.hx, a.hy, 280) < 8) { a.st = 'load'; a.hov = 3; q.rx = a.hx; q.ry = a.hy + 14; /* the squad's rally point moves to the helicopter, so they run to it */ for (let i = 0; i < 8; i++) FX.blob(a.hx + rand(-6, 6), a.hy + 18, RAMP.green, 2, rand(5, 9), rand(2.5, 4), { vz: rand(8, 16), vx: rand(4, 12), drag: .5, a: .8, fadeIn: true, delay: i * .08 }); }
  } else if (a.st === 'load') {
    a.hov -= dt; a.z = Math.max(14, a.z - 20 * dt); dustDown(a, dt);
    for (const so of q.soldiers) if (so.alive && !so.away) { const k = Math.min(1, dt * 1.6); so.x = lerp(so.x, a.hx, k); so.y = lerp(so.y, a.hy + 14, k); so.ang = Math.atan2(a.hy - so.y, a.hx - so.x); so.walk = (so.walk || 0) + dt * 60; }
    if (a.hov <= 0) {
      releaseSoldiers(q); G.squads = G.squads.filter(s => s !== q); a.cargo = q;
      const T = liftTarget(q) || { x: q.rx, y: q.ry }; a.tx = T.x; a.ty = T.y - 10; a.st = 'fly';
      RADIO.say(LIFT_CALL, `Troops aboard. Lifting for ${placeName(T.x, T.y).replace(/^(near|at|on) /, '')}.`, { col: LIFT_COL, pri: 1 });
    }
  } else if (a.st === 'fly') {
    a.z = Math.min(40, a.z + 20 * dt);
    if (flyTo(a.tx, a.ty, 300) < 8) { a.st = 'drop'; a.hov = 2.4; a.dropped = false; }
  } else if (a.st === 'drop') {
    a.hov -= dt; a.z = Math.max(14, a.z - 22 * dt); dustDown(a, dt);
    if (a.hov <= 1.2 && !a.dropped) {
      a.dropped = true; const c = a.cargo; c.rx = c.x = a.tx; c.ry = c.y = a.ty + 10; c.lifting = false; c.quietT = 0; c.pushSaid = false;
      for (const so of c.soldiers) if (so.alive && !so.away) { so.x = a.tx + rand(-8, 8); so.y = a.ty + 16 + rand(-4, 4); so.target = null; }
      G.squads.push(c); FX.puffDust(a.tx, a.ty + 16, 12, 1.2); floater(a.tx, a.ty - 20, 'AIR ASSAULT', '#a8e070', 2, 18);
      paraSay(c, pick(['Boots on the ground! Engaging!', c.call ? 'Crew is down and back in the fight!' : 'All American is down and in the fight!']), { pri: 1 });
    }
    if (a.hov <= 0) a.st = 'out';
  } else {
    a.z = Math.min(40, a.z + 20 * dt); a.ang = turnTo(a.ang, awayAng(a), 1.8 * dt); a.x += Math.cos(a.ang) * 260 * dt; a.y += Math.sin(a.ang) * 260 * dt;
    if (a.x < -140 || a.y < -140 || a.y > WH + 140) return false;
  }
  // if the bird goes down or the squad is wiped out in flight the troops are lost with it
  return true;
}
function dustDown(a, dt) { if (Math.random() < dt * 22) { const r = rand(18, 34), an = rand(0, TAU); FX.blob(a.x + Math.cos(an) * r, a.y + 16 + Math.sin(an) * r * .7, RAMP.dust, 1, rand(3, 5), .7, { vx: Math.cos(an) * 60, vy: Math.sin(an) * 40, drag: 3, layer: 0, a: .6 }); } }
Object.assign(LOW_AIR, { uh60: 1 }); HELI_K.uh60 = 1;
HINT_TXT.paraLift = ['Paratroopers want a lift', 'With nothing left to fight where they are, your paratroopers have called a Black Hawk to fly them to the fighting. They do this by themselves, and stay for the whole mission.'];
