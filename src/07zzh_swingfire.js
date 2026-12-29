// ---------------------------------------------------------------------------
// TEN SWINGFIRES (James, 29 Dec: "Striker carried ten missiles - should we bear that in mind and have it need
// helicopter dropping off fresh ammo?"). Five in the bin and five more inside. With three left the crew ask for more, and a
// Puma HC.1 of 230 Squadron RAF, the Tigers, from Gutersloh, brings enough to make up the ten.
//   - It keeps out of reach of Shilkas and SAMs where it can. Hit on the way in, it turns back and the missiles come by road.
//   - No helicopter flies in a storm or a blizzard: by road again, which takes longer.
//   - An Ammunition Point in reach hands them over one at a time, and no helicopter is needed.
// The model is airPuma (02z_air.js); rotors and doors are in 08h_moving.js.
// ---------------------------------------------------------------------------
const STK = {
  full: 10, low: 3, call: 'TIGER 1', col: '#d8c890',
  wait: [5, 8], road: 45,       // seconds before the Puma is on its way, and for a lorry to get there
  hand: 5,                      // seconds for the Ammunition Point to hand over one missile
  spd: 230, off: 58,
};
Object.assign(AIR_ID, { puma: ['Puma HC.1', '230 Squadron RAF, Gutersloh, with Swingfire missiles'] });
LOW_AIR.puma = 1; SAM_FLARE.puma = .35; HELI_K.puma = 1; AIR_HELI.puma = 1; CM.puma = { f: 1, c: 0, eff: .35 };
HINT_TXT.swing = ['Striker needs missiles', 'A Striker carries ten Swingfire missiles. When three are left its crew call for more and a Puma flies them in, or a lorry brings them if nothing can fly. A Striker beside an Ammunition Point never has to ask.'];
const STK_SAY = {
  low: ['Three missiles left. Send up some more.', 'Getting low here. We need more Swingfire.'],
  dry: ['That was the last one. We are out of missiles.'],
  full: ['Ten missiles aboard. Thank you, Tiger.', 'Bin is full again. Back to work.'],
  road: ['Lorry is here. Ten missiles aboard.'],
  in: ['Tiger One inbound with Swingfire. Keep their heads down for us.', 'Tiger One, missiles on board. On our way to you.'],
  gone: ['Tiger One, missiles delivered. We are clear.'],
  wx: ['Tiger One, we cannot fly in this. Your missiles are coming by road.'],
  hit: ['Tiger One is hit! Turning back. Your missiles will have to come by road.'],
};
const isStriker = t => t.type === 'th' && t.branch === 'C';
const tigerSay = (k, pri = 1) => RADIO.say(STK.call, pick(STK_SAY[k]), { col: STK.col, pri });
/* anything left to fire? The first shot finds a full load */
function swLoad(t) { if (t.sw === undefined) t.sw = STK.full; return t.sw > 0; }
function swLine(t) {
  const n = t.sw ?? STK.full, w = t.sAmmo ? 'the Ammunition Point keeps it filled' : !t.swAsk ? 'a Puma brings more' : t.swAsk === 'road' ? 'more coming by road' : 'a Puma is on its way';
  return `Missiles: ${n} / ${STK.full}  ·  ${w}`;
}
function swRefill(t, how) { t.sw = STK.full; t.swAsk = null; t.swDry = false; t.swT = 0; floater(t.x, t.y - 34, STK.full + ' MISSILES ABOARD', '#ffe08a', 2, 20); AU.build(t.x); tsay(t, pick(STK_SAY[how]), { k: 'swfull', gap: 0, pri: 1 }); }
function swRoad(t) { t.swAsk = 'road'; t.swT = STK.road; }
function updSwingfire(dt) {
  for (const t of G.towers) {
    if (!isStriker(t) || t.sw === undefined) continue;
    if (t.sw <= 0 && !t.swDry) { t.swDry = true; floater(t.x, t.y - 34, 'OUT OF MISSILES', '#ff8a6a', 2.4, 20); tsay(t, pick(STK_SAY.dry), { k: 'swdry', gap: 0, pri: 2 }); }
    if (t.sAmmo && t.sw < STK.full) { t.swH = (t.swH || 0) + dt; if (t.swH >= STK.hand) { t.swH = 0; t.sw++; t.swDry = false; } if (!t.swAsk) continue; }
    if (!t.swAsk) {
      if (t.sw > STK.low) continue;
      HINTS.add('swing', 2); if (t.sw > 0) tsay(t, pick(STK_SAY.low), { k: 'swlow', gap: 0, pri: 1 }); t.swAsk = 'air'; t.swT = rand(...STK.wait); continue;
    }
    if (t.swAsk === 'fly') { if (!G.air.includes(t.swBy)) swRoad(t); continue; }
    if ((t.swT -= dt) > 0) continue;
    if (t.swAsk === 'road') { swRefill(t, 'road'); continue; }
    if (!wx().para) { tigerSay('wx'); swRoad(t); continue; }
    pumaSend(t);
  }
}
/* where it comes to the hover: beside the Striker, off the road and the other positions */
function pumaSpot(t) {
  let best = null, bs = -1e9; for (let i = 0; i < 16; i++) {
    const a = i / 16 * TAU, x = t.x + Math.cos(a) * STK.off, y = t.y + Math.sin(a) * STK.off * .9; if (x < 40 || y < 40 || x > WW - 40 || y > WH - 40) continue;
    let s = Math.min(0, nearestRoad(x, y).d - 40) * 2 - x * .02; for (const o of G.towers) if (o !== t) s += Math.min(0, dist(o.x, o.y, x, y) - 60) * 3; if (wetD(x, y) < 20) s -= 40; if (s > bs) { bs = s; best = [x, y]; }
  } return best || [t.x - 40, t.y + 20];
}
function pumaSend(t) {
  const [hx, hy] = pumaSpot(t), [x0, y0] = rearEntry(hx, hy); t.swAsk = 'fly'; tigerSay('in');
  const a = t.swBy = { k: 'puma', id: 'puma', call: STK.call, for: t, x: x0, y: y0, sx: x0, sy: y0, hx, hy, z: 44, ang: Math.atan2(hy - y0, hx - x0), rot: 0, st: 'in', t: 0 }; G.air.push(a);
}
function updPuma(a, dt) {
  a.rot += dt * 28; a.t += dt; const t = a.for;
  if (a.samHit && a.st === 'in') { a.st = 'out'; tigerSay('hit', 2); if (G.towers.includes(t)) swRoad(t); }
  if (a.st === 'in' && !G.towers.includes(t)) a.st = 'out';
  if (a.st === 'in') {
    const R = heliRoute(a, a.hx, a.hy), d = approach(a, R[0], R[1], dt, STK.spd, 36, 1.3, 2.2);
    if (d < 8 && dist(a.x, a.y, a.hx, a.hy) < 12) { a.st = 'hover'; a.t = 0; }
  } else if (a.st === 'hover') {
    a.z = Math.max(9, a.z - 22 * dt); if (Math.random() < dt * 22) { const r = rand(18, 34), n = rand(0, TAU); FX.blob(a.hx + Math.cos(n) * r, a.hy + 8 + Math.sin(n) * r * .7, RAMP.dust, 1, rand(3, 5), .7, { vx: Math.cos(n) * 60, vy: Math.sin(n) * 40, drag: 3, layer: 0 }); }
    if (a.t > 3.4 && !a.done) { a.done = true; if (G.towers.includes(t)) { swRefill(t, 'full'); t.swBox = [a.hx, a.hy, G.t, a.ang]; } tigerSay('gone', 0); }
    if (a.t > 4.6) a.st = 'out';
  } else {
    a.z = Math.min(44, a.z + 20 * dt); const R = heliRoute(a, a.sx, a.sy); approach(a, R[0], R[1], dt, STK.spd, 60, 2, 1.8);
    if (dist(a.x, a.y, a.sx, a.sy) < 40 || a.x < -200 || a.x > WW + 200 || a.y < -200 || a.y > WH + 200) return false;
  }
  return true;
}
/* the netted boxes it leaves behind, until the crew have carried them in */
function swBoxes(items, c) {
  for (const t of G.towers) { const B = t.swBox; if (!B) continue; const q = (G.t - B[2]) / 14; if (q > 1) { t.swBox = null; continue; } items.push({ y: B[1] - 6, f: () => { c.save(); c.globalAlpha = clamp((1 - q) * 6, 0, 1); for (const s of q < .5 ? [-1, 1] : [1]) { const x = B[0] / 2 + s * 5, y = B[1] / 2 + s * 1.5; drawRotSh(c, SPR.netLoad, x + 1, y + 1, B[3]); drawRot(c, SPR.netLoad, x, y, B[3]); } c.restore(); } }); }
}
