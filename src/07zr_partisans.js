// ============================================================================
// PARTISAN GROUPS (build 121, James 5 Dec): a Green Beret no longer always raises "the Wolverines". Which group
// answers him depends on where the mission is fought, and each fights its own way. Kept roughly equal in value.
// ============================================================================
const PGROUP = {
  wolv: { name: 'the Wolverines', call: 'WOLVERINES', col: '#d8b070', body: '#6a6048', hat: '#8a6a3a', n: [5, 6], max: 8, grow: 60, hp: 45, rng: 120, dmg: 8, rate: [.8, 1.2], arm: 1, rpg: 1, rpgArm: 2, rpgDmg: 170, mine: 'apm', mineCd: [25, 40],
    raise: n => `${n} locals armed and trained. Old men and farm boys, but they know every track in these woods. They call themselves the Wolverines.`, shout: 'Wolverines!',
    mined: 'The Wolverines have put a couple of mines on the road. Homemade, but they will do.',
    grows: ['Another farm boy has turned up with his grandfather\'s rifle. The Wolverines are growing.', 'Two more volunteers from the village. I have armed them.', 'Word is getting round. Another Wolverine has joined us.'],
    tag: 'WOLVERINES AMBUSH', hide: 'Telling the Wolverines to go to ground. They will keep their heads down till I am back.',
    hint: 'A Green Beret has raised a partisan cell of farm boys and old men who call themselves the Wolverines. They ambush infantry and light vehicles near their woods, lay small mines on the road, and now and then blow a tree down across it.',
    news: 'Behind the Soviet lines a band of local partisans, schoolboys and farmers who call themselves the Wolverines, ambushed supply columns on the forest roads.' },
  forst: { name: 'the Rhön Foresters', call: 'FÖRSTER', col: '#a8c878', body: '#3e5a32', hat: '#2e5a26', n: [3, 4], max: 6, grow: 75, hp: 50, rng: 210, dmg: 20, rate: [1.8, 2.4], arm: 1, rpg: 0, mine: 'tree', fell: .85, mineCd: [30, 45],
    raise: n => `${n} foresters and hunters from the Rhön have come in with their own rifles. They know these hills better than any map. Call sign Förster.`, shout: 'Förster here. We are in the trees.',
    mined: 'Tree is down across the track. Let them come.',
    grows: ['Another hunter has come down from the hills with his rifle.', 'One more forester has joined, he knows the firebreaks.'],
    tag: 'FÖRSTER SNIPING', hide: 'Telling the foresters to melt back into the trees till I am back.',
    hint: 'A Green Beret has found the Rhön Foresters: forestry workers and hunters. Few of them, but their hunting rifles reach far and they pick off infantry and scout-car crews. Instead of mines they blow roadside trees down across the road to slow the columns.',
    news: 'In the Rhön hills, foresters and hunters armed with their own rifles harried Soviet columns, felling trees across the forest roads and picking off officers from the treeline.' },
  rail: { name: 'the Kinzig Railwaymen', call: 'STELLWERK', col: '#c8a0a8', body: '#2e3448', hat: '#1e2a48', n: [4, 5], max: 7, grow: 70, hp: 35, rng: 100, dmg: 5, rate: [1, 1.4], arm: 0, rpg: 0, mine: 'charge', fell: .5, mineCd: [35, 50],
    raise: n => `${n} Bundesbahn men from the Kinzig line. Not fighters, but they know explosives and every culvert on this road. Call sign Stellwerk.`, shout: 'Stellwerk, ready.',
    mined: 'Charge is under the culvert. Signal is green.',
    grows: ['Another railwayman has walked in from the depot.', 'Two more from the signal box. They brought detonators.'],
    tag: 'STELLWERK SABOTAGE', hide: 'Telling the railwaymen to lie low in the cuttings till I am back.',
    hint: 'A Green Beret has raised the Kinzig Railwaymen: Bundesbahn workers who are saboteurs, not soldiers. They lay heavy charges on the road that can wreck BMPs and even tanks, and blow trees down across it, but they fight poorly if found.',
    news: 'Railway workers on the Kinzig valley line turned saboteur, blowing culverts and road charges under Soviet armour as it moved west.' },
  heim: { name: 'the Cut-off Reservists', call: 'HEIMAT', col: '#9ab0a0', body: '#4a5638', hat: '#3a4a30', n: [5, 6], max: 6, grow: 0, hp: 70, rng: 140, dmg: 11, rate: [.7, 1], arm: 1, rpg: 2, rpgArm: 3, rpgDmg: 260, mine: 'apm', mineCd: [45, 60],
    raise: n => `${n} Bundeswehr reservists from a home-defence battalion that was overrun. G3s and Panzerfausts, and they know their drills. Call sign Heimat.`, shout: 'Heimat. We hold here.',
    mined: 'The reservists have mined the verge. Proper drill, too.',
    grows: [],
    tag: 'HEIMAT AMBUSH', hide: 'Telling the reservists to go to ground till I am back.',
    hint: 'A Green Beret has linked up with the Cut-off Reservists: Bundeswehr home-defence soldiers whose battalion was overrun. The toughest partisans, with G3 rifles and Panzerfaust 44s that can kill tanks, but no new recruits will join them.',
    news: 'Bundeswehr reservists cut off behind the lines fought on as a partisan unit, ambushing Soviet armour with Panzerfausts near the roads they had been trained to defend.' },
};
// which group answers the Green Beret depends on the mission's ground
function pickPGroup() {
  const L = LEVELS[LV] || {}, c = ['wolv'];
  if (LV <= 11 && (L.forest || /autumn|forest|hill/i.test(L.theme || '') || LV <= 8)) c.push('forst', 'forst');
  if (L.river || L.rail || /Kinzig|Gelnhausen|Hanau|Schlüchtern|Wächtersbach/i.test(L.name || '')) c.push('rail', 'rail');
  if (LV >= 14) c.push('heim', 'heim');
  return pick(c);
}
const pgOf = o => PGROUP[o.pg || 'wolv'];
function pgSprites(k) {
  const g = PGROUP[k]; if (g.spr) return g.spr;
  const o = { b: hexc(g.body), h: hexc(g.hat), hat: 'cap', pack: [.4, .28, cdark(hexc(g.body), .25)], web: MAN.boot, wood: MAN.wood, len: 1.8 };
  return (g.spr = menSet(o));
}
// a partisan's weapons: the group's rifle, then the group's anti-tank weapon if it has one
function pgFight(o, p, dt) {
  const g = pgOf(o); p.cd -= dt;
  if (p.cd <= 0 && p.rpg > 0) { const t = firstOf(inRange(p.x, p.y, 115, e => !outOfReach(e) && e.arm >= 1 && e.arm <= g.rpgArm)); if (t) { p.rpg--; p.cd = rand(2.5, 3.5); p.actT = G.t; p.actAt = [t.x, t.y]; const ang = Math.atan2(t.y - p.y, t.x - p.x); LASTBY = { strike: { k: 'partisan', noBonus: true, dz: o.dz } }; G.proj.push({ k: 'missile', x: p.x, y: p.y - 2, ox: p.x, oy: p.y, ang, spd: 150, acc: 420, max: 300, turn: 2.5, tg: t, dmg: g.rpgDmg, type: 'AT', life: 2.2, owner: LASTBY }); FX.muzzle(p.x, p.y, ang, .8, true); AU.missile(p.x, 'law'); LASTBY = null; o.firedT = G.t; o.heat += 2; return; } }
  if (p.cd <= 0) { const e = firstOf(inRange(p.x, p.y, g.rng, e => !outOfReach(e) && e.arm <= g.arm)); p.cd = e ? rand(...g.rate) : .5; if (e) { p.actT = G.t; p.actAt = [e.x, e.y]; LASTBY = { strike: { k: 'partisan', noBonus: true, dz: o.dz } }; hurt(e, g.dmg, 'SA', 'sol'); LASTBY = null; AU.rifle(p.x); FX.tracer(p.x, p.y, e.x + rand(-3, 3), e.y + rand(-3, 3), trN()); o.firedT = G.t; o.heat += g.rng > 160 ? .5 : 1; } }
}
// a partisan's road work: small mines, a felled tree, or a railwayman's heavy charge
function pgRoadWork(o, p, dt) {
  const g = pgOf(o); p.mineCd -= dt; if (p.mineCd > 0) return;
  p.mineCd = rand(...g.mineCd);
  /* a roadside tree blown down across the road (20 Dec): the foresters' and railwaymen's favourite, sometimes the others' */
  if (Math.random() < (g.fell ?? .3) && pgFellTree(o, p, g)) { if (!o.fellSaid) { o.fellSaid = true; RADIO.say(g.call, pick(['Charge is on a big tree by the road. Fire in the hole!', 'Setting a charge on a tree over the road. Watch this.']), { col: g.col, pri: 1 }); } return; }
  const nr = nearestRoad(p.x, p.y);
  if (nr.d >= 140 || G.enemies.some(e => e.alive && !e.air && dist(e.x, e.y, nr.x, nr.y) < 90)) return;
  if (g.mine === 'apm') { if ((G.apm || []).some(f => dist(f.x, f.y, nr.x, nr.y) < 50)) return; (G.apm = G.apm || []).push({ t: null, x: nr.x + rand(-8, 8), y: nr.y + rand(-6, 6), ang: nr.ang, r: 18, n: 2, cd: 0, seed: Math.floor(Math.random() * 1e4), partisan: true, dz: o.dz }); }
  else if (g.mine === 'tree') { if ((G.obst || []).some(f => f.tree && dist(f.x, f.y, nr.x, nr.y) < 80)) return; (G.obst = G.obst || []).push({ t: null, x: nr.x, y: nr.y, ang: nr.ang, r: 34, slow: .45, life: 70, tree: true }); FX.puffDust(nr.x, nr.y, 6, 1); }
  else if (g.mine === 'charge') { if (G.mines.some(m => m.pg && dist(m.x, m.y, nr.x, nr.y) < 60)) return; G.mines.push({ x: nr.x + rand(-5, 5), y: nr.y + rand(-4, 4), t: -90, dmg: 300, pg: true, dz: o.dz });   /* a dug-in charge lasts longer than a scattered mine */ }
  if (!o.mineSaid) { o.mineSaid = true; RADIO.say(g.call, g.mined, { col: g.col, pri: 1 }); }
}
for (const k in PGROUP) HINT_TXT['pg_' + k] = ['Partisans: ' + PGROUP[k].name.replace(/^the /, 'The '), PGROUP[k].hint];
