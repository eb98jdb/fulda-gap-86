// ---------------------------------------------------------------------------
// CIVILIAN EVACUATION (James, 20 Dec). Villagers who run from a shelled house head for the nearest rifle squad
// instead of scattering, and wait behind its position, away from the road. Once three or more are there the squad
// radios for a helicopter by itself (no menu, no cost), and the size comes from the head count: a Dustoff Huey for
// up to eight, a Black Hawk for nine to eleven, a Chinook for twelve or more. It flies round Shilka and SAM cover
// like the other transports, stays grounded in storms, lands behind the position and lifts the civilians out.
// A squad that falls leaves its civilians to run on; anyone the helicopter has no room for waits for the next.
// ---------------------------------------------------------------------------
const EVAC = {
  reach: 220,        // a villager runs for a squad within this distance of the house
  min: 3,            // civilians waiting before a squad calls
  back: 1.4,         // the muster point: behind the position, away from the road, this far outside the position's own ground (civilians keep off it)
  cap: { huey: 8, uh60: 11, chinook: 33 },
  call: { huey: 'DUSTOFF 7', uh60: 'SUPER 6-4', chinook: 'HOOK 5' },
  col: '#ffc8a0',
  giveUp: 90,        // seconds a group too small for a flight waits before walking west on its own
  flight: .4,        // chance that a group of nine or more gets a flight of Hueys instead of one bigger helicopter
};
// visual and radio variety only: drawn from fxRand so an evacuation never shifts the gameplay random stream
const erand = (a, b) => a + fxRand() * (b - a), epick = A => A[Math.floor(fxRand() * A.length)];
const evacKind = n => n >= 12 ? 'chinook' : n >= 9 ? 'uh60' : 'huey';
const evacName = { huey: 'a Huey', uh60: 'a Black Hawk', chinook: 'a Chinook' };
// squads that can take civilians in: rifle positions with someone alive in them
function evacSquads() { return G.towers.filter(t => t.type === 'trench' && !t.doomed && t.soldiers.some(so => so.alive && !so.away)); }
// where the civilians wait: behind the position, away from the road the Soviets drive down
function evacMuster(t) {
  if (!t.evacM) { const dx = t.x - (t.rx ?? t.x), dy = t.y - ((t.ry ?? t.y) - 1), L = Math.max(1, Math.hypot(dx, dy)); const ux = dx / L, uy = dy / L, b = EVAC.back / Math.hypot(ux / (POS_RX + 2), uy / (POS_RY + 2)); t.evacM = [clamp(t.x + ux * b, 30, WW - 30), clamp(t.y + uy * b, 40, WH - 30)]; }
  return t.evacM;
}
// a new villager: run for the nearest squad if one is close enough
function evacTake(p) {
  let best = null, bd = EVAC.reach;
  for (const t of evacSquads()) { const d = dist(p.x, p.y, t.x, t.y); if (d < bd) { bd = d; best = t; } }
  if (!best) return;
  const [mx, my] = evacMuster(best); p.sq = best; p.mx = mx + erand(-12, 12); p.my = my + erand(-7, 7); p.life = 1e9;
}
function evacRelease(p) { p.sq = null; p.wait = false; p.board = null; p.life = p.t + erand(3, 5); }
function evacWaiting(t) { return CIV.V.filter(p => p.sq === t && !p.dead && !p.board); }
// each frame: civilians walk to their squad, squads call, a squad that has fallen lets its civilians go
function updEvac(dt) {
  if (!G || G.tut || !CIV.V.length) return;
  for (const p of CIV.V) {
    if (!p.sq || p.dead) continue;
    if (!G.towers.includes(p.sq) || p.sq.doomed || !p.sq.soldiers.some(so => so.alive && !so.away)) { evacRelease(p); continue; }
    const h = p.board, tx = h ? h.hx : p.mx, ty = h ? h.hy + 16 : p.my, d = dist(p.x, p.y, tx, ty), sp = h ? 62 : 52;
    if (h && d < 8) { h.aboard++; p.life = 0; p.gone = true; continue; }   // climbed in
    if (d < 4 && !h) { p.vx = p.vy = 0; p.wait = true; p.ph -= dt * 13; p.waitT = (p.waitT || 0) + dt;
      if (p.waitT > EVAC.giveUp && !G.air.some(a => a.evac && a.tgt === p.sq) && evacWaiting(p.sq).length < EVAC.min) { p.sq = null; p.wait = false; p.vx = -50; p.vy = erand(-10, 10); p.life = p.t + 6; }   // too few for a flight: after a while they walk west on their own (pass 3, 21 Dec)
      continue; }   // standing, not running on the spot
    p.vx = (tx - p.x) / d * sp; p.vy = (ty - p.y) / d * sp;
  }
  for (const t of evacSquads()) {
    if (G.air.some(a => a.evac && a.tgt === t)) continue;
    const W = evacWaiting(t); if (W.length < EVAC.min) continue;
    if ((t.evacT = (t.evacT || 0) - dt) > 0) continue;
    if (!wx().para) { t.evacT = 15; tsay(t, epick([`${W.length} civilians with us and the helicopters are grounded. We will keep them in the hole.`, 'Civilians here, no flying in this weather. Keeping their heads down.']), { k: 'evacgnd', gap: 60, pri: 0 }); continue; }
    evacCall(t, W.length);
  }
}
// a big group sometimes gets a flight of Hueys rather than one big helicopter (James, 20 Dec): whatever is free
function evacCall(t, n) {
  const [mx, my] = evacMuster(t), flight = n >= 9 && fxRand() < EVAC.flight, m = flight ? Math.ceil(n / EVAC.cap.huey) : 1, k = flight ? 'huey' : evacKind(n);
  const sy0 = clamp(my - 16 + erand(-160, 160), 40, WH - 40);
  for (let i = 0; i < m; i++) {
    const off = m > 1 ? (i - (m - 1) / 2) * 30 : 0, hx = clamp(mx + off, 30, WW - 30), hy = my - 16 + (i % 2) * 8, sx = -80 - i * 110, sy = clamp(sy0 + i * 18, 40, WH - 40);
    const a = { k, evac: true, id: 'civevac', med: k === 'huey', tgt: t, cap: EVAC.cap[k], call: m > 1 ? `DUSTOFF ${7 + i}` : EVAC.call[k], col: EVAC.col, sx, sy, hx, hy, x: sx, y: sy, ang: Math.atan2(hy - sy, hx - sx), st: 'in', z: 40, hov: 0, rot: 0, aboard: 0, lead: i === 0 };
    G.air.push(a);
  }
  t.evacH = true; HINTS.add('civevac', 2); G.evacCalls = (G.evacCalls || 0) + 1;
  tsay(t, epick([`We have ${n} civilians at our position. Requesting evac.`, `${n} civilians sheltering with us, families from the village. Need helicopters to get them out.`, `Civilians here, ${n} of them. Request a lift out behind our position.`]), { k: 'evac', gap: 0, pri: 1 });
  setTimeoutG(1.4, () => RADIO.say(m > 1 ? 'DUSTOFF 7' : EVAC.call[k], m > 1 ? `Dustoff flight of ${m}, inbound for ${n} civilians. We will take them out in loads of eight.` : k === 'chinook' ? `Hook Five, Chinook inbound for ${n} civilians. Have them ready behind the position.` : k === 'uh60' ? 'Super Six-Four, Black Hawk inbound for your civilians. Pop smoke when you hear us.' : 'Dustoff Seven inbound for the civilians. Keep them together behind the position.', { col: EVAC.col, pri: 1 }));
}
function updEvacHeli(a, dt) {
  const t = a.tgt; a.rot += dt * 30;
  if (a.st === 'in') {
    const R = heliRoute(a, a.hx, a.hy), d = dist(a.x, a.y, a.hx, a.hy), sp = Math.min(a.k === 'chinook' ? 220 : 260, 40 + Math.max(d, a.via ? 200 : 0) * 1.5);
    a.ang = turnTo(a.ang, Math.atan2(R[1] - a.y, R[0] - a.x), 2.5 * dt);
    a.x += Math.cos(a.ang) * sp * dt; a.y += Math.sin(a.ang) * sp * dt;
    if (d < 140 && !a.smoked) { a.smoked = true; for (let i = 0; i < 10; i++) FX.blob(a.hx + erand(-6, 6), a.hy + 18 + erand(-4, 4), RAMP.green, 2, erand(5, 9), erand(2.5, 4), { vz: erand(8, 16), vx: erand(4, 12), drag: .5, a: .8, fadeIn: true, delay: i * .08 }); if (G.towers.includes(t) && a.lead) usay(t, 'Green smoke out. Civilians are ready.'); }
    if (d < 8) {
      a.st = 'hover'; let n = 0;
      for (const p of (G.towers.includes(t) ? evacWaiting(t) : [])) if (n < a.cap) { p.board = a; p.wait = false; n++; }
      a.boarding = n; a.hov = 2.4 + n * .3;
    }
  } else if (a.st === 'hover') {
    a.hov -= dt; a.z = Math.max(16, a.z - 20 * dt);
    if (fxRand() < dt * 22) { const r = erand(18, 34), an = erand(0, TAU); FX.blob(a.hx + Math.cos(an) * r, a.hy + 16 + Math.sin(an) * r * .7, RAMP.dust, 1, erand(3, 5), .7, { vx: Math.cos(an) * 60, vy: Math.sin(an) * 40, drag: 3, layer: 0, a: .6 }); }
    const still = CIV.V.some(p => p.board === a && !p.dead && !p.gone);
    if (a.hov <= 0 && (!still || a.hov < -4)) {   // waits a little longer for anyone still running to the door
      for (const p of CIV.V) if (p.board === a) { p.board = null; if (!p.dead && !p.gone) p.wait = false; }
      a.st = 'out';
      floater(a.hx, a.hy - 20, `${a.aboard} CIVILIAN${a.aboard === 1 ? '' : 'S'} EVACUATED`, '#ffd8a8', 2.4, 18);
      G.civSaved = (G.civSaved || 0) + a.aboard;
      RADIO.say(a.call, a.aboard ? epick([`${a.aboard} civilians aboard, lifting off. Taking them to the collection point in the rear.`, `Got them. ${a.aboard} aboard, families and old folks. Heading west.`]) : 'Nobody at the LZ. Lifting off.', { col: a.col, pri: 1 });
      if (a.aboard && a.lead && G.towers.includes(t)) setTimeoutG(1.2, () => usay(t, epick(['They are away. Back to work.', 'Good luck to them. Eyes on the road.'])));
    }
  } else {
    a.z = Math.min(40, a.z + 20 * dt); a.ang = turnTo(a.ang, awayAng(a), 1.8 * dt);
    a.x += Math.cos(a.ang) * 240 * dt; a.y += Math.sin(a.ang) * 240 * dt;
    if (a.x < -120) { if (!G.air.some(b => b !== a && b.evac && b.tgt === t)) { t.evacH = null; t.evacT = 6; } return false; }
  }
  return true;
}
HINT_TXT.civevac = ['Civilian evacuation', 'Villagers who run from shelled houses shelter with your nearest rifle squad. Once three or more are there, the squad calls a helicopter to fly them out: a Huey for a few, a Black Hawk for nine or more, a Chinook for twelve or more. Civilians killed in the fighting cost you a life.'];
