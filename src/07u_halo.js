// ---------------------------------------------------------------------------
// Mi-26 HALO: the Soviet heavy-lift helicopter. It turns up at random in the
// later missions and then keeps shuttling for the rest of the mission until it
// is shot down: each trip it lands on a road behind the Soviet lead units with
// either a tank or up to fifty motor riflemen, flies home, and comes back.
// Damage it takes stays with it between trips.
// ---------------------------------------------------------------------------
const HALO = {
  from: 16,              // first mission (index) it can appear in: mission 17
  chance: .45,           // chance it is assigned to a mission
  gap: [70, 100],        // seconds between trips
  trips: 3,              // after this many trips it stays home
  troops: [25, 50],      // riflemen per troop trip: about 25 in mission 8, rising to 50 by the last mission
  // A real Mi-26 lifts about 20 tonnes, so a T-64 or T-72 (about 40) is artistic licence; swap in
  // 'pt76' or 'bmp' here for what it could really carry.
  armour: ['t72', 't64'],
  pTroops: .55,          // chance a trip carries troops rather than a tank
};
Object.assign(EDEF, { mi26: { name: 'Mi-26 Halo', hp: 1500, spd: 58, arm: 1, bounty: 150, lives: 1, block: 'no', dps: 0, r: 26, air: true } });
const ROTOR_E = { hind: 1, hip: 1, mi26: 1 };   // enemies drawn, heard and hunted as helicopters
THREAT.mi26 = 'Giant transport helicopter. Lands a tank or up to fifty riflemen on a road behind their lead units, flies home and comes back for more until it is shot down.';
NAME1.mi26 = 'a Halo'; SHORT.mi26 = 'Halo'; PLURAL.mi26 = 'Halos'; INTEL_SHORT.mi26 = 'HALO';
ENEMY_INFO.mi26 = { title: 'Mi-26 Halo heavy-lift helicopter', weap: 'Unarmed. A tank, or up to 50 motor riflemen, every trip', weak: 'Air defence and fighters. It takes a lot of hits, and any damage stays with it between trips.' };
SIGHT.mi26 = 'Halo! The biggest helicopter they have, coming in low and slow with a load!';
HINT_TXT.halo = ['Mi-26 Halo', 'A giant transport helicopter is shuttling reinforcements: a tank or up to fifty riflemen a trip, landed on a road behind their lead units. It keeps coming back until you shoot it down. Air defence and fighters can reach it, and damage stays with it between trips.'];

function haloPlan() {
  if (G.haloPlan === undefined) G.haloPlan = !G.tut && (LV >= HALO.from || G.endless) && Math.random() < HALO.chance ? { wave: randi(3, Math.max(3, WAVES.length - 3)) } : null;
  return G.haloPlan;
}
function updHaloSchedule(dt) {
  if (!G || G.tut) return;
  const P = haloPlan(); if (!P || P.dead) return;
  const active = G.spawning || G.enemies.some(e => e.alive && !e.halo);
  if (!P.on) { if (G.wave >= P.wave && active) { P.on = true; P.hp = null; P.next = rand(3, 8); P.trips = 0; } else return; }
  if (P.inflight || !active || P.trips >= HALO.trips) return;
  if (G.wave >= WAVES.length && !G.spawning) return;      // the last wave is all out: no fresh trips to drag the mission on
  P.next -= dt; if (P.next <= 0) launchHalo(P);
}
const haloRoad = pi => ROADN[pi] ? 'the ' + String(ROADN[pi]).replace(/^(North|South|Third) /, m => m.toLowerCase()) : 'the road';
function e3OnStation() { return G.air.some(a => a.k === 'e3' && a.x > 0 && a.x < WW); }
function launchHalo(P) {
  /* of six possible landing points, the one least covered by air defence (24 Dec) */
  let pi, at, bc = 1e9; for (let i = 0; i < 6 && bc > 0; i++) { const p = randi(0, PATHS.length - 1), s = PATHS[p].len * rand(.18, .32), q = pathAt(PATHS[p], s), c = aaCover(q.x, q.y); if (c < bc) { bc = c; pi = p; at = s; } }
  const Pa = PATHS[pi];
  const late = clamp((LV - HALO.from) / Math.max(1, LAST - HALO.from), 0, 1), nT = Math.round(lerp(HALO.troops[0], HALO.troops[1], G.endless ? 1 : late));
  const cargo = Math.random() < HALO.pTroops ? { k: 'troops', n: randi(Math.round(nT * .8), nT) } : { k: 'armour', type: pick(HALO.armour) };
  const e = spawnEnemy('mi26', pi, 0, 0, Pa);
  if (P.hp != null) e.hp = Math.min(e.max, P.hp);
  const s = pathAt(Pa, 0), q = pathAt(Pa, at), side = Math.random() < .5 ? -1 : 1;
  e.x = clamp(s.x - Math.cos(s.ang) * 90, -120, WW + 120); e.y = clamp(s.y - Math.sin(s.ang) * 90, -120, WH + 120); e.ang = Math.atan2(q.y - e.y, q.x - e.x);
  e.zt = 42; e.z = 42;
  e.halo = { st: 'in', P: Pa, pi, at, cargo, k: 0, dt: 0, lx: clamp(q.x + q.nx * side * 12, 40, WW - 40), ly: clamp(q.y + q.ny * side * 12, 40, WH - 40), ex: e.x, ey: e.y, trip: ++P.trips };
  P.inflight = e;
  const what = cargo.k === 'troops' ? 'a full load of troops' : `a ${SHORT[cargo.type] || 'tank'}`;
  if (e3OnStation()) RADIO.say('MAGIC', P.trips === 1 ? `All stations, Magic. Slow heavy rotary contact crossing the border, heading for ${haloRoad(pi)}. Looks like a Halo.` : `Magic. Halo is airborne again, inbound to ${haloRoad(pi)}.`, { col: '#a8c8ff', pri: 2 });
  else if (P.trips > 1) RADIO.say('scout', `The Halo is back! Coming in over ${haloRoad(pi)} with ${what}!`, { col: '#ff8a6a', pri: 2 });
  HINTS.add('halo', 2);
}
// returns true: the Halo flies its own route rather than following the road
function updHalo(e, dt) {
  const H = e.halo; e.bob = (e.bob || 0) + dt * 1.4;
  const fly = (gx, gy, sp) => { const [tx, ty] = hindRoute(e, gx, gy); e.ang = turnTo(e.ang, Math.atan2(ty - e.y, tx - e.x), 1.1 * dt); e.x += Math.cos(e.ang) * sp * dt; e.y += Math.sin(e.ang) * sp * dt; };
  const W = wx(), sp0 = e.cs * (W.heli || 1);
  if (H.st === 'in') {
    const d = dist(e.x, e.y, H.lx, H.ly); fly(H.lx, H.ly, Math.min(sp0, 14 + d * .7));
    if (d < 14) { H.st = 'land'; H.dt = 1.4; }
  } else if (H.st === 'land') {
    e.zt = Math.max(6, e.zt - dt * 16); H.dt -= dt;
    if (Math.random() < dt * 60) FX.puffDust(e.x + rand(-46, 46), e.y + rand(-36, 36), 1, 1.4);   // rotor wash
    if (e.zt <= 6.5 && H.dt <= 0) {
      if (!H.said) { H.said = true; RADIO.say('scout', H.cargo.k === 'troops' ? `Halo is down on ${haloRoad(H.pi)} ${placeName(e.x, e.y)}! Troops pouring out of the back!` : `Halo has landed ${placeName(e.x, e.y)}! There is a ${SHORT[H.cargo.type] || 'tank'} rolling off the ramp!`, { col: '#ff8a6a', pri: 2 }); }
      const door = () => [e.x - Math.cos(e.ang) * 30, e.y - Math.sin(e.ang) * 30];
      if (H.cargo.k === 'troops') {
        if (H.k < H.cargo.n) { H.dt = .22; for (let j = 0; j < 2 && H.k < H.cargo.n; j++, H.k++) { const s = spawnEnemy('inf', H.pi, H.at + rand(-14, 6), rand(-9, 9), H.P), [dx, dy] = door(); s.x = dx + rand(-6, 6); s.y = dy + rand(-6, 6); s.halo0 = true; } }
        else { H.st = 'out'; H.dt = .8; }
      } else if (!H.k) { H.k = 1; const t = spawnEnemy(H.cargo.type, H.pi, H.at, 0, H.P), [dx, dy] = door(); t.x = dx; t.y = dy; FX.puffDust(dx, dy, 6, 1.2); H.dt = 1.6; }
      else { H.st = 'out'; H.dt = .8; }
    }
  } else if (H.st === 'out') {
    H.dt -= dt; if (H.dt > 0) { e.zt = Math.min(42, e.zt + dt * 6); }
    else { e.zt = Math.min(42, e.zt + dt * 14); fly(H.ex, H.ey, sp0 * 1.15); }
    if (e.x < -100 || e.x > WW + 100 || e.y < -100 || e.y > WH + 100 || dist(e.x, e.y, H.ex, H.ey) < 20) {
      const P = G.haloPlan; if (P) { P.inflight = null; P.hp = e.hp; P.next = rand(HALO.gap[0], HALO.gap[1]); if (P.trips >= HALO.trips) RADIO.say('scout', 'No sign of the Halo. Looks like they have stood it down.', { col: '#ff8a6a', pri: 1 }); }
      e.alive = false; e.left = true;
    }
  }
  e.z = e.zt + Math.sin(e.bob) * (e.zt < 12 ? .6 : 2.5);
  return true;
}
function haloDown(e) {
  const H = e.halo, P = G.haloPlan; if (P) { P.dead = true; P.inflight = null; }
  G.haloKilled = (G.haloKilled || 0) + 1;
  FX.explode(e.x, e.y, 2.4, { air: true, z: e.z, metal: true }); G.shake = Math.min(16, G.shake + 8);
  const aboard = H && (H.st === 'in' || H.st === 'land') ? (H.cargo.k === 'troops' ? H.cargo.n - H.k : H.k ? 0 : 1) : 0;
  RADIO.say('cmd', aboard ? (H.cargo.k === 'troops' ? `The Halo is down with ${aboard} men still aboard! Outstanding shooting!` : `Halo down with the ${SHORT[H.cargo.type] || 'tank'} still inside! That is a big one!`) : 'The Halo is down! No more shuttles on that road.', { col: '#ffd84a', pri: 2 });
  G.wrecks.push({ x: e.x + rand(-10, 10), y: e.y + 18, ang: e.ang + rand(-.6, .6), set: SPR.mi26.wreck, t: 0, fall: .8, z: e.z, big: 2.4 });
}
