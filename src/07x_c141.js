// ---------------------------------------------------------------------------
// C-141 STARLIFTER: in the later missions, now and then, a Military Airlift
// Command C-141B comes over low and puts out twenty troopers of the 82nd
// Airborne on the road just ahead of the leading Soviet units.
// ---------------------------------------------------------------------------
const C141 = { from: 18, chance: .45, n: 20, hp: 90, life: 130, call: 'REACH 4-1', col: '#b8d0e8' };
AIR_ID.c141 = ['C-141B Starlifter', 'Military Airlift Command: twenty troopers of the 82nd Airborne'];
HINT_TXT.c141 = ['C-141 drop', 'A C-141 Starlifter has put twenty paratroopers of the 82nd Airborne on the road ahead of the enemy. They dig in and block, buying your positions time. They will not stay for ever.'];

// C-141B in plan: long fuselage, high swept wing with four podded engines, T-tail; MAC's "Europe One" greens and grey
function c141Sprite() {
  const pm = new PM(68, 64), cy = 32;
  const cam = (x, y) => { const n = vnoise(x * .11 + 3, y * .11, 141); return n > .62 ? hexc('#5a5e56') : n > .38 ? hexc('#3e4c38') : hexc('#4a5a40'); };
  for (const sd of [-1, 1]) pm.poly([[38, cy + sd * 3], [21, cy + sd * 30], [16, cy + sd * 30], [26, cy + sd * 3]], cam);           // swept wing
  for (const sd of [-1, 1]) pm.poly([[9, cy + sd * 2], [3, cy + sd * 11], [1, cy + sd * 11], [4, cy + sd * 2]], cam);                 // T-tail stabiliser
  pm.rect(2, cy - 3, 62, 6, cam); pm.ell(64, cy, 3, 3, cam); pm.rect(1, cy - 2, 3, 4, cam);                                          // fuselage
  pm.line(4, cy, 60, cy, hexc('#56664a'));                                                                                           // spine light
  for (const sd of [-1, 1]) for (const [ex, ey] of [[33, 11], [26, 20]]) { pm.rect(ex - 3, cy + sd * ey - 1, 8, 3, hexc('#3a3c38')); pm.set(ex + 4, cy + sd * ey, hexc('#141414')); pm.set(ex - 3, cy + sd * ey, hexc('#6a3e22')); } // four TF33s
  pm.rect(62, cy - 1, 2, 2, PAL.glass); pm.set(63, cy - 1, PAL.glassL);                                                                // flight deck
  for (const sd of [-1, 1]) { const x = 22, y = cy + sd * 24; pm.rect(x - 1, y - 1, 3, 3, hexc('#e8e8e0')); pm.set(x, y, hexc('#1a2a5a')); }  // national insignia
  return finish(pm, .2, .3);
}
function updC141(dt) {
  if (!G || G.tut) return;
  if (G.c141Plan === undefined) G.c141Plan = !G.endless && LV >= C141.from && Math.random() < C141.chance ? { wave: Math.max(2, Math.round(WAVES.length * rand(.45, .75))) } : null;
  if (G.endless && G.wave >= 15 && G.wave % 15 === 0 && G.c141W !== G.wave && G.spawning) { G.c141W = G.wave; G.c141Plan = { wave: G.wave }; }
  const P = G.c141Plan; if (!P || P.done || G.wave < P.wave || !G.spawning) return;
  if (!wx().para) { if (!P.held) { P.held = true; RADIO.say(C141.call, 'Reach Four-One holding for the weather. We will drop the moment it lifts.', { col: C141.col, pri: 1 }); } return; }
  // ahead of the leading Soviet vehicle, on its road, so the troopers land between them and our line
  const lead = G.enemies.filter(e => e.alive && !e.air && !e.free && e.P).sort((a, b) => b.d / b.P.len - a.d / a.P.len)[0];
  if (!lead) return;
  P.done = true;
  const q = pathAt(lead.P, Math.min(lead.P.len * .85, lead.d + 170)), tx = clamp(q.x, 80, WW - 80), ty = clamp(q.y, 80, WH - 80);
  const ofs = []; for (let i = 0; i < C141.n; i++) ofs.push([((i % 5) - 2) * 15 + rand(-3, 3), (Math.floor(i / 5) - 1.5) * 15 + rand(-3, 3)]);
  const sq = { type: 'para', c141: true, call: 'DEVIL 1-1', x: tx, y: ty, rx: tx, ry: ty, branch: null, soldiers: [], st: { soldiers: C141.n, hp: C141.hp, dmg: 10, rate: .9, respawn: 1e9, leash: 110, shoot: 110 }, life: C141.life, landed: false, n: C141.n, law: 1 };
  G.squads.push(sq);
  const a = Math.random() < .5 ? rand(-.35, .35) : Math.PI + rand(-.35, .35), ux = Math.cos(a), uy = Math.sin(a);
  G.air.push({ k: 'c130', spr: 'c141', id: 'c141', tx, ty, ux, uy, p: -1300, spd: 300, dropped: 0, dropT: 0, gap: .1, sq, ofs });
  AU.jet(tx - ux * 1000, tx + ux * 1000, 5.5);
  RADIO.say(C141.call, `Reach Four-One, C-141 inbound with twenty troopers of the 82nd Airborne. Drop zone is on the road, ${placeName(tx, ty)}. Green light in twenty.`, { col: C141.col, pri: 2 });
  setTimeoutG(9, () => RADIO.say('DEVIL 1-1', 'Devil One-One, all twenty out the door! We are on the ground and moving to block.', { col: '#a8d070', pri: 2 }));
  HINTS.add('c141', 2);
}
