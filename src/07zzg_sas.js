// ---------------------------------------------------------------------------
// THE SAS TROOPER (James, 29 Dec: "should we add a fourth type of person to be called in too?", then "Yes")
// The Drop Zone's fourth specialist, from mission 15: one man in a hide well forward with a Stinger. The regiment used
// Stinger in the Falklands in 1982, while the rest of the British Army had Blowpipe.
//   - He is the only specialist who deals with aircraft: Hinds, transport helicopters and low jets on their way in.
//   - His twist: a paratroop transport comes before anything else, and he meets it before its men have jumped.
//   - Four missiles, then he moves to a new hide while more are brought up. Every launch gives him away.
// His kills count for his Drop Zone (dzOf in 07l_stats.js).
// ---------------------------------------------------------------------------
const SAS = {
  range: 400, n: 4,        // how far he can reach, and how many missiles he carries
  gap: 6, more: 40,        // seconds between shots, and for more missiles to come up
  dmg: 300, plane: 620,    // on a helicopter; on an aircraft, where one good hit is the end of a transport
  heat: 22,                // how much a launch tells the men hunting him
  look: .25,
};
Object.assign(OPS, { sas: { name: 'SAS Trooper', short: 'SAS', cost: 160, hp: 200, call: 'DAGGER', col: '#e0c8a0', desc: 'One man of 22 SAS in a hide well forward, with a Stinger. He shoots at Hinds and other helicopters long before they reach your positions, and at paratroop transports before their men have jumped. He carries four missiles, then moves to a new hide and waits for more. Every launch gives him away, and he can do nothing about tanks.' } });
const SAS_SAY = {
  go: ['Dagger moving out. You will not see me again until something falls out of the sky.', 'Moving out. I will find a quiet spot under their flight path.'],
  set: ['In my hide with a Stinger on my shoulder. Watching the sky.', 'Tucked in and listening for rotors.'],
  heli: ['Good tone. Missile away.', 'Rotors, low and close. Firing now.', 'Stinger away. This one steers itself, not like the old Blowpipe.'],
  drop: ['Transport, coming right over me. Firing.', 'Paratroop transport in my sights. Missile away.'],
  down: ['That is one lot who will not be jumping today.', 'Transport hit and going down. Good stuff, this Stinger.'],
  out: ['That was my last missile. Moving to a new hide, send up some more.'],
  more: ['Fresh missiles. Lovely. Back to work.'],
};
/* what he would shoot at: a transport with men still in it, then the helicopter furthest down its road, then a jet. Two missiles
   never chase something that the first will finish */
function sasTarget(o) {
  const R = airReach(SAS.range), near = a => dist(a.x, a.y, o.x, o.y) <= R, due = a => G.proj.reduce((s, p) => s + (p.tg === a && p.k === 'missile' ? p.dmg * .8 : 0), 0) < a.hp;
  const up = a => !a.down && a.alive !== false && a.x > 0 && a.y > 0 && a.x < WW && a.y < WH && near(a) && due(a);
  return G.air.find(a => a.k === 'an12' && a.dropped < a.n && up(a)) || firstOf(G.enemies.filter(e => e.alive && e.air && !e.para && near(e) && due(e) && airSeen(o, e, R))) || G.air.find(a => a.enemy && SOVJET[a.k] && !['ramx', 'mig25'].includes(a.k) && up(a)) || null;
}
/* more missiles are on their way whether he is walking or not */
function sasSupply(o, dt) { if (o.samT > 0 && (o.samT -= dt) <= 0) { o.sam = SAS.n; RADIO.say(o.call, pick(SAS_SAY.more), { col: OPS.sas.col, pri: 1 }); } }
function updSAS(o, dt) {
  if (o.sam === undefined) o.sam = SAS.n;
  if (o.samT > 0) return;
  o.cd -= dt / wx().stinger; if (o.cd > 0) return;
  const e = sasTarget(o); if (!e) { o.cd = SAS.look; return; }
  const plane = !!e.isPlane, ey = e.y - (plane ? 0 : e.z || 0), drop = e.k === 'an12'; o.ang = Math.atan2(ey - o.y, e.x - o.x); o.cd = SAS.gap; o.sam--; o.shotAt = G.t;
  G.proj.push({ k: 'missile', x: o.x, y: o.y - 4, ang: o.ang, spd: 120, acc: 900, max: 640, turn: 7, tg: e, dmg: plane ? SAS.plane : SAS.dmg, type: 'AP', life: 3.6, light: true, owner: { strike: { k: 'sas', noBonus: true, dz: o.dz, op: o } } });
  const c = Math.cos(o.ang), s = Math.sin(o.ang); FX.muzzle(o.x + c * 6, o.y - 4 + s * 6, o.ang, .8); FX.blob(o.x - c * 8, o.y - s * 8, RAMP.smokeL, 2, 6, 1.4, { a: .8 }); AU.missile(o.x, 'stinger');
  o.firedT = G.t; o.actT = G.t; o.actAt = [e.x, ey]; o.actK = 'sam'; o.heat += SAS.heat;
  RADIO.say(o.call, pick(drop ? SAS_SAY.drop : SAS_SAY.heli), { col: OPS.sas.col, key: 'sas' + o.num, gap: drop ? 0 : 9, pri: drop ? 2 : 1 }); HINTS.add('sas', 1);
  if (o.sam <= 0) { o.samT = SAS.more; setTimeoutG(1.6, () => { if (!o.alive) return; if (o.st === 'op' && !o.xt) { o.st = 'out'; o.site = opSite(o); } RADIO.say(o.call, pick(SAS_SAY.out), { col: OPS.sas.col, pri: 1 }); }); }
}
/* a transport he has brought down: he says so (hurtPlane, 07b_campaign.js) */
function sasDown(a) { const S = LASTBY && LASTBY.strike, o = S && S.k === 'sas' && S.op; if (o && o.alive && a.k === 'an12' && a.dropped < a.n) setTimeoutG(2.2, () => { if (o.alive) RADIO.say(o.call, pick(SAS_SAY.down), { col: OPS.sas.col, pri: 1 }); }); }
HINT_TXT.sas = ['SAS trooper', 'He waits in a hide far forward and fires Stingers at helicopters and paratroop transports before they reach you. After four missiles he moves and waits for more. Each launch shows the enemy where he is.'];
/* in his hide he stands with the tube on his shoulder: ready, the shot, the empty tube coming down, a fresh one going up */
function sasItem(items, c, o) {
  items.push({ y: o.y, op: o, f: () => { const x = o.x / 2, y = o.y / 2, s = G.t - (o.shotAt ?? -99), f = s < .25 ? 1 : s < 1.6 ? 2 : s < 3.2 && o.sam > 0 ? 3 : 0, T = SPR.veh.stingerGB.tur;
    drawRotSh(c, T, x + 1, y + 1, o.ang, f); drawRot(c, T, x, y, o.ang, f); } });
}
