// ---------------------------------------------------------------------------
// DATA: damage tables, towers, enemies, waves
// ---------------------------------------------------------------------------
/* ARTY: the artillery positions' own shells and rockets (James, 20 Dec: artillery dearer but more effective). Plain HE lost too much
   against tanks (.55), so the guns fell behind in the armour-heavy late missions; every other HE source keeps the HE row */
const ARMOUR = { SA: [1, .55, .3, .08], HE: [1, .9, .75, .55], ARTY: [1, .9, .85, .75], AT: [.4, 1, 1, 1], AP: [1, 1, .7, .3], GAU: [1, 1, 1, 1] };
const ARM_NAMES = ['None', 'Light', 'Medium', 'Heavy'];

const TDEF = {
  dz: {
    name: 'Special Forces DZ', names: ['Drop Zone', 'Forward Operating Base', 'SF Operations Base'], cost: [230, 130, 170], maxLv: 3,   /* James, 29 Dec: dearer (was 110), but one man comes with it: DZ_GIFT in 07t_special.js */
    desc: 'A drop zone for 10th Special Forces Group. One specialist drops in with it, and you never know which. From here you send out more: an artillery forward observer, a forward air controller, or a Green Beret who raises partisans behind the lines. Later in the campaign an SAS trooper with a Stinger joins them.',
    br: {},
  },
  trench: {
    name: 'Infantry Trench', names: ['Rifle Trench', 'Reinforced Trench', 'Fortified Position'], cost: [85, 90, 130],
    desc: 'Dug-in riflemen. They leave the trench to block the road and pin infantry and light vehicles in place.',
    br: {
      A: { name: 'Dragon Anti-Tank Team', name5: 'Dragon II Hunter Team', cost: 220, cost5: 200, desc: 'M47 Dragon wire-guided missiles, the US infantry platoon\'s own tank killer. These teams are trained to stop tanks and Shilkas on the road.' },
      B: { name: 'M60 Gun Nest', name5: 'Hardened Gun Nest', cost: 220, cost5: 200, desc: 'Four riflemen and a sandbagged M60. Its sustained fire pins and slows whatever comes down the road.' },
      C: { name: 'Milan Team', name5: 'Milan 2 Team', cost: 240, cost5: 210, heavy: true, desc: "West German Milan missiles that kill armour from well down the road. Their thermal sight keeps its full range at night, in fog and in storms. Long gaps between shots, and only riflemen to hold off infantry: they do not block tanks." },
    },
  },
  arty: {
    name: 'Artillery Battery', names: ['M109 Battery', 'M109A2', 'M109A3'], cost: [150, 190, 275],   /* was 125, 160, 230: dearer but more effective (20 Dec) */
    desc: 'M109 155mm self-propelled howitzer. Arcing HE shells that lead the target. Ground only.',
    br: {
      A: { name: 'M110 8-inch Howitzer', name5: 'M110A2 — DPICM Rounds', cost: 380, cost5: 310, desc: 'The heaviest gun in V Corps. Huge 203mm shells. DPICM rounds scatter bomblets as well.' },
      B: { name: 'M270 MLRS', name5: 'M270 — Full Ripple', cost: 380, cost5: 310, desc: 'Fires a rippled salvo of 227mm rockets laid along the road, and picks its fire plan for the target: airbursts in a wide pattern on troops, a sheaf walked down a mixed column, a converged sheaf of anti-tank bomblets on armour.' },
      C: { name: 'Lance Missile Battery', name5: 'Lance — Second Launcher', cost: 400, cost5: 320, heavy: true, desc: "One six-metre missile at a time, anywhere on the map, at the thickest group your side can see. It chooses its own target and holds fire near civilians." },
    },
  },
  aa: {
    name: 'Air Defence', names: ['M163 Vulcan', 'Vulcan II', 'M163 PIVADS'], cost: [90, 120, 170],
    desc: 'M163 Vulcan: a 20mm Gatling on an M113. Engages helicopters first; ground targets take half damage.',
    br: {
      A: { name: 'Stinger Section', name5: 'Stinger-POST', cost: 260, cost5: 220, desc: 'Shoulder-launched heat-seeking missiles. Long range and lethal, but air only.' },
      B: { name: 'Gepard Flak', name5: 'Gepard — Improved FCS', cost: 260, cost5: 220, desc: 'Radar-directed twin 35mm guns. Splash against aircraft and armour-piercing rounds against vehicles.' },
      C: { name: 'HAWK Battery', name5: 'Improved HAWK', cost: 290, cost5: 240, heavy: true, desc: "Heavy radar-guided missiles with the longest reach of any air defence. Transports first, then helicopters. Chaff fools about half of them. It cannot fire at anything close, so keep a Vulcan near it. Air only." },
    },
  },
  ce: {
    name: 'Combat Engineers', names: ['Engineer Squad', 'Engineer Platoon (M9 ACE)', 'Engineer Company'], cost: [120, 150, 200],
    desc: "They don't shoot. They dig dragon's teeth and anti-tank ditches that slow every vehicle, string barbed wire that stops infantry, and lay anti-personnel minefields that kill infantry and damage vehicles. Their repair teams fix damaged positions. From level III they also ditch cross-country routes.",
    br: {
      A: { name: 'Demolition Team', name5: 'Demolition Company', cost: 300, cost5: 240, desc: 'Cratering charges buried under the road. When a column bunches up on an obstacle, they blow it: heavy damage and a crater that slows the rest.' },
      B: { name: 'GEMSS Mine Team', name5: 'GEMSS (M128) Company', cost: 300, cost5: 240, desc: 'The Ground Emplaced Mine Scattering System sows anti-tank mines around their obstacles every few seconds.' },
      C: { name: 'Giant Viper', name5: 'Giant Viper Troop', cost: 310, cost5: 250, heavy: true, desc: "British Royal Engineers. Once a wave a rocket drags a hose full of explosive along the road and the whole length goes up. The survivors are left crawling." },
    },
  },
  th: {
    name: 'Tank-Hunter Post', names: ['M901 ITV', 'ITV (Improved TOW)', 'ITV (TOW-2)'], cost: [110, 150, 210],
    desc: 'TOW missiles from an M901 ITV\'s hammerhead launcher. Goes for the most heavily armoured target. Ground only.',
    br: {
      A: { name: 'Abrams Platoon', name5: 'M1A1 120mm', cost: 330, cost5: 260, desc: 'M1 main battle tanks in hull-down positions. Their gun rounds punch through any armour.' },
      B: { name: 'M3 Bradley Section', name5: 'M3 Bradley + TOW', cost: 200, cost5: 260,   /* 330 was the Abrams' price for a quarter of its anti-armour damage (review, 7 Dec) */ desc: 'M3 Cavalry Fighting Vehicles, the scout version of the Bradley used by the 11th ACR. The 25mm Bushmaster shreds light armour and can also hit helicopters. At L5 it adds TOW.' },
      C: { name: 'Striker with Swingfire', name5: 'Striker Troop', cost: 330, cost5: 260, heavy: true, desc: "British missiles steered from behind cover. Tanks cannot see it to shoot back until they are close, and if its target dies the missile is steered on to another. Slow in flight, and no use at short range." },
    },
  },
};
function towerStats(type, lv, br) {
  if (TDEF[type].sup) return { range: 0 };
  if (type === 'dz') return { ops: [1, 2, 3][clamp(lv, 1, 3) - 1], range: 120 };
  if (type === 'ce') {
    if (lv <= 3) return [null, { sites: 1, slow: .55, range: 210 }, { sites: 2, slow: .45, range: 225 }, { sites: 3, slow: .38, range: 240, ditch: true }][lv];
    if (br === 'A') return { sites: 3, slow: .35, range: 250, ditch: true, crater: { dmg: lv === 5 ? 340 : 230, splash: 55, cd: lv === 5 ? 11 : 15 } };
    if (br === 'C') return { sites: 3, slow: .35, range: 250, ditch: true, viper: { dmg: lv === 5 ? 1900 : 1400, len: lv === 5 ? 300 : 230, w: 42, range: lv === 5 ? 400 : 375 } };
    return { sites: 3, slow: .35, range: 250, ditch: true, mines: { dmg: lv === 5 ? 720 : 540, cd: lv === 5 ? 8 : 12, cap: lv === 5 ? 6 : 4 } };
  }
  if (type === 'trench') {
    if (lv <= 3) return [null, { soldiers: 3, hp: 60, dmg: 6, rate: .9, respawn: 10, leash: 85, shoot: 90 }, { soldiers: 3, hp: 90, dmg: 9, rate: .9, respawn: 10, leash: 85, shoot: 95 }, { soldiers: 3, hp: 130, dmg: 12, rate: .85, respawn: 9, leash: 90, shoot: 100 }][lv];
    if (br === 'A') return { soldiers: 3, hp: lv === 5 ? 200 : 170, dmg: 12, rate: .85, respawn: 8, leash: 90, shoot: 100, milan: { dmg: lv === 5 ? 170 : 110, cd: lv === 5 ? 2.0 : 2.6, range: 170 } };
    if (br === 'C') return { soldiers: 3, hp: lv === 5 ? 170 : 140, dmg: 12, rate: .85, respawn: 9, leash: 90, shoot: 100, milan: { dmg: lv === 5 ? 510 : 330, cd: lv === 5 ? 5.2 : 6.5, range: lv === 5 ? 275 : 255, night: true } };
    return { soldiers: 4, hp: lv === 5 ? 240 : 190, dmg: lv === 5 ? 18 : 15, rate: .8, respawn: 9, leash: 90, shoot: 100, m60: { dmg: lv === 5 ? 10 : 7, rate: lv === 5 ? .10 : .13, range: 150, slow: lv === 5 ? .5 : .35 } };
  }
  if (type === 'arty') {
    if (lv <= 3) return [null, { dmg: 45, splash: 52, reload: 3.0, range: 200 }, { dmg: 72, splash: 55, reload: 3.0, range: 210 }, { dmg: 105, splash: 60, reload: 2.8, range: 220 }][lv];   /* 20 Dec: was 30, 48, 70. Half as much again per shell plus the ARTY armour row, for about 20% more supply: more for the money, not just more */   // blasts ~15% wider: artillery was the weakest tower per supply
    if (br === 'A') return { dmg: 285, splash: 80, reload: 4.0, range: 250, dpicm: lv === 5 };
    if (br === 'C') return { lance: true, dmg: lv === 5 ? 900 : 650, splash: 115, reload: lv === 5 ? 24 : 30, range: 2400 };
    return { mlrs: true, rockets: lv === 5 ? 12 : 6, interval: .13, dmg: 82, splash: 44, reload: 5.5, range: 300 };   /* pattern and munition per salvo: MLRS.plans in 07zu_mlrs.js */
  }
  if (type === 'aa') {
    if (lv <= 3) return [null, { dmg: 5, rate: .1, range: 170 }, { dmg: 7, rate: .1, range: 175 }, { dmg: 10, rate: .1, range: 190 }][lv];
    if (br === 'A') return { stinger: true, dmg: 240, reload: 1.8, range: 300, volley: lv === 5 ? 2 : 1 };
    if (br === 'C') return { hawk: true, dmg: lv === 5 ? 950 : 700, reload: lv === 5 ? 4.4 : 5, range: lv === 5 ? 480 : 450, min: 130 };
    return { gepard: true, dmg: lv === 5 ? 36 : 26, splash: 22, rate: .3, range: lv === 5 ? 245 : 210 };
  }
  if (lv <= 3) return [null, { dmg: 80, reload: 2.2, range: 190 }, { dmg: 120, reload: 2.2, range: 190 }, { dmg: 170, reload: 2.2, range: 200 }][lv];
  if (br === 'A') return { abrams: true, dmg: lv === 5 ? 520 : 330, reload: lv === 5 ? 2.2 : 2.4, range: lv === 5 ? 230 : 215 };
  if (br === 'C') return { swing: true, dmg: lv === 5 ? 1450 : 980, reload: lv === 5 ? 4.6 : 5.2, range: lv === 5 ? 345 : 320, min: 90 };
  return { bradley: true, dmg: 20, rate: .28, range: 190, tow: lv === 5 ? { dmg: 200, reload: 3.0 } : null };
}
function towerName(t) { const D = TDEF[t.type]; if (t.level <= 3) return D.names[t.level - 1]; const B = D.br[t.branch]; return t.level === 5 ? B.name5 : B.name; }
// headline numbers used to show what an upgrade buys
function towerMetrics(type, lv, br) {
  const s = towerStats(type, lv, br), M = { range: towerRange(type, lv, br) };
  if (type === 'trench') { M.dps = s.soldiers * s.dmg / s.rate + (s.milan ? s.milan.dmg / s.milan.cd : 0) + (s.m60 ? s.m60.dmg / s.m60.rate : 0); M.hp = s.soldiers * s.hp; M.soldiers = s.soldiers; M.respawn = s.respawn; if (s.milan) M.at = s.milan.dmg / s.milan.cd; }
  else if (type === 'arty') { M.dps = s.mlrs ? s.rockets * s.dmg / s.reload : s.dmg / s.reload; M.splash = s.splash; M.salvo = s.mlrs ? s.rockets * s.dmg : s.dmg; }
  else if (type === 'dz') { M.ops = s.ops; }
  else if (type === 'ce') { M.sites = s.sites; M.slowPct = Math.round((1 - s.slow) * 100); if (s.crater) M.dps = s.crater.dmg / s.crater.cd; if (s.mines) M.mineDmg = s.mines.dmg; if (s.viper) M.blast = s.viper.dmg; }
  else if (type === 'aa') { M.dps = s.stinger ? s.dmg * s.volley / s.reload : s.dmg / (s.rate || s.reload); if (s.splash) M.splash = s.splash; }
  else { M.dps = s.bradley ? s.dmg / s.rate + (s.tow ? s.tow.dmg / s.tow.reload : 0) : s.dmg / s.reload; M.hit = s.bradley ? s.dmg : s.dmg; }
  return M;
}
const pctTxt = (a, b, lowerBetter) => { if (!a) return ''; const p = Math.round((b / a - 1) * 100); if (!p) return ''; return lowerBetter ? ` (${Math.abs(p)}% ${p < 0 ? 'shorter' : 'longer'})` : ` (${p > 0 ? '+' : ''}${p}%)`; };
const fmtN = v => Math.abs(v) >= 100 || Number.isInteger(v) ? String(Math.round(v)) : v.toFixed(1);
function towerGains(type, lv, br, nlv, nbr) {
  const A = towerMetrics(type, lv, br), B = towerMetrics(type, nlv, nbr), out = [];
  const row = (k, label, unit = '', lower = false) => { if (A[k] === undefined && B[k] === undefined) return; const a = A[k] || 0, b = B[k] || 0; if (Math.abs(a - b) < .01) return; const better = lower ? b < a : b > a; out.push(`${better ? '▲' : '▼'} ${label}: ${fmtN(a)}${unit} → ${fmtN(b)}${unit}${pctTxt(a, b, lower)}`); };
  row('ops', 'Operators out at once'); row('sites', 'Obstacles'); row('slowPct', 'Vehicles slowed', '%'); row('mineDmg', 'Mine damage'); row('dps', 'Firepower', ' dmg/s'); row('at', 'Anti-tank', ' dmg/s'); row('salvo', 'Damage per salvo'); row('hit', 'Damage per shot'); row('blast', 'Blast along the road, once a wave'); row('range', 'Range', ''); row('splash', 'Blast radius', 'px'); row('hp', 'Squad toughness', ' HP'); row('soldiers', 'Soldiers'); row('respawn', 'Replacement time', 's', true);
  return out;
}
function towerRange(type, lv, br) { const s = towerStats(type, lv, br); return type === 'trench' ? s.milan && s.milan.night ? s.milan.range : s.leash + 40 : s.viper ? s.viper.range : s.range; }
function statLines(type, lv, br) {
  const s = towerStats(type, lv, br), L = [];
  if (TDEF[type].sup) return SUP_LINES[type].slice();
  if (type === 'trench') {
    L.push(`Soldiers ${s.soldiers}  ·  HP ${s.hp}  ·  Respawn ${s.respawn}s`, `Rifle ${s.dmg} dmg / ${s.rate}s (small arms)`);
    if (s.milan && s.milan.night) L.push(`Milan ${s.milan.dmg} AT / ${s.milan.cd}s  ·  range ${s.milan.range} in any weather`);
    else if (s.milan) L.push(`Dragon ${s.milan.dmg} AT / ${s.milan.cd}s  ·  range ${s.milan.range}  ·  blocks tanks`);
    if (s.m60) L.push(`M60 ${s.m60.dmg} / ${s.m60.rate}s  ·  range ${s.m60.range}  ·  slows ${Math.round(s.m60.slow * 100)}%`);
  } else if (type === 'arty') {
    if (s.mlrs) L.push(`${s.rockets} rockets × ${s.dmg}  ·  fire plan suits the target`, `Salvo every ${s.reload}s  ·  range ${s.range}`);
    else if (s.lance) L.push(`${s.dmg} HE  ·  splash ${s.splash}  ·  one missile every ${s.reload}s`, 'Range: the whole map  ·  ground only');
    else L.push(`${s.dmg} HE  ·  splash ${s.splash}  ·  reload ${s.reload}s`, `Range ${s.range}  ·  ground only${s.dpicm ? '  ·  +6 bomblets' : ''}`);
  } else if (type === 'dz') {
    L.push(`Up to ${s.ops} operator${s.ops > 1 ? 's' : ''} in the field at once`, `FO ${OPS.fo.cost}  ·  FAC ${OPS.fac.cost}  ·  Green Beret ${OPS.gb.cost}${feat('sas') ? `  ·  SAS ${OPS.sas.cost}` : ''} supply each`, 'While a man is out: towers within 220 hit 10% harder'); if (lv === 1) L.push('One man comes with it: the luck of the draw');
  } else if (type === 'ce') {
    L.push(`${s.sites} obstacle${s.sites > 1 ? 's' : ''} on the road  ·  vehicles slowed ${Math.round((1 - s.slow) * 100)}%`, `Reach ${s.range}${s.ditch ? '  ·  ditches cross-country routes' : ''}`);
    if (s.crater) L.push(`Cratering charge ${s.crater.dmg} HE  ·  every ${s.crater.cd}s`);
    if (s.viper) L.push(`Giant Viper ${s.viper.dmg} HE along ${s.viper.len} of road  ·  once a wave`, `Launches up to ${s.viper.range} away`);
    if (s.mines) L.push(`Scatters 2 mines (${s.mines.dmg} AT) every ${s.mines.cd}s  ·  up to ${s.mines.cap}`);
  } else if (type === 'aa') {
    if (s.stinger) L.push(`Stinger ${s.dmg} dmg × ${s.volley}  ·  every ${s.reload}s`, `Range ${s.range}  ·  air only`);
    else if (s.hawk) L.push(`HAWK ${s.dmg} dmg  ·  every ${s.reload}s`, `Range ${s.range}, nothing closer than ${s.min}  ·  air only`);
    else if (s.gepard) L.push(`35mm ${s.dmg} dmg / ${s.rate}s  ·  splash ${s.splash} vs air`, `Range ${s.range}  ·  air and ground (AP)`);
    else L.push(`20mm ${s.dmg} dmg / ${s.rate}s  ·  range ${s.range}`, `Full damage vs helicopters, half vs ground`);
  } else {
    if (s.abrams) L.push(`120mm/105mm ${s.dmg} AT / ${s.reload}s`, `Range ${s.range}  ·  ground only, prefers armour`);
    else if (s.swing) L.push(`Swingfire ${s.dmg} AT / ${s.reload}s`, `Range ${s.range}, nothing closer than ${s.min}  ·  ground only`, `Carries ${STK.full} missiles; a Puma brings more`, `Tanks cannot see it beyond ${HEAVY.hide}`);
    else if (s.bradley) { L.push(`25mm ${s.dmg} AP / ${s.rate}s  ·  range ${s.range}`, `Hits helicopters too`); if (s.tow) L.push(`TOW ${s.tow.dmg} AT every ${s.tow.reload}s`); }
    else L.push(`TOW ${s.dmg} AT / ${s.reload}s  ·  range ${s.range}`, `Ground only, prefers armour`);
  }
  return L;
}

const EDEF = {
  inf: { name: 'Motor Rifleman', hp: 45, spd: 36, arm: 0, bounty: 5, lives: 1, block: 'yes', dps: 5, r: 6 },
  brdm: { name: 'BRDM-2 Scout Car', hp: 110, spd: 68, arm: 1, bounty: 9, lives: 1, block: 'yes', dps: 7, r: 10 },
  bmp: { name: 'BMP-2 IFV', hp: 240, spd: 44, arm: 2, bounty: 16, lives: 1, block: 'yes', dps: 10, r: 11 },
  t72: { name: 'T-72 MBT', hp: 520, spd: 30, arm: 3, bounty: 39, lives: 2, block: 'at', dps: 18, r: 13 },
  t80: { name: 'T-80 MBT', hp: 800, spd: 38, arm: 3, bounty: 58, lives: 2, block: 'at', dps: 22, r: 14 },
  shilka: { name: 'ZSU-23-4 Shilka', hp: 320, spd: 40, arm: 2, bounty: 25, lives: 1, block: 'at', dps: 40, r: 12 },
  hind: { name: 'Mi-24 Hind', hp: 300, spd: 52, arm: 1, bounty: 30, lives: 2, block: 'no', dps: 0, r: 16, air: true },
  vdv: { name: 'VDV Paratrooper', hp: 60, spd: 40, arm: 0, bounty: 6, lives: 1, block: 'yes', dps: 7, r: 6 },
  boss: { name: 'Guards Command T-80', hp: 7000, spd: 20, arm: 3, bounty: 400, lives: 10, block: 'no', dps: 0, r: 22, boss: true },
};
const THREAT = {
  inf: 'Soft target. Anything kills them. Trenches pin them on the road.',
  brdm: 'Fast, lightly armoured scout car. Hit it early or it slips past.',
  bmp: 'Medium armour. Dismounts 2 riflemen when destroyed.',
  t72: 'Heavy armour shrugs off small arms. Use Tank-Hunters, Dragon teams, mines and the A-10.',
  t80: 'Faster and tougher than the T-72. Needs massed anti-tank fire.',
  shilka: 'Units near a Shilka take half damage from A-10 and F-111 strikes, and its four cannon shred anyone on foot in the open: riflemen, paratroopers, engineers, Special Forces. Kill it first.',
  hind: 'Flies over trenches. Strafes infantry, rockets positions, fires missiles at vehicles and can land troops. Air Defence and Bradleys can hit it; while it lands troops, so can everything else.',
  vdv: 'Soviet airborne troops dropped behind your line by An-12. Air Defence can shoot them while they descend.',
  boss: 'Huge armour. Its 125mm gun suppresses towers. Throw everything at it.',
};
// [startTime s, type, count, interval s, path 0=north / 1=south]
const FULDA_WAVES = [
  [[0, 'inf', 8, 1.1, 0], [4, 'inf', 6, 1.3, 1]],
  [[0, 'inf', 8, 1, 0], [2, 'brdm', 4, 2.2, 1], [10, 'inf', 8, 0.9, 1]],
  [[0, 'bmp', 3, 3, 0], [0, 'inf', 10, 0.8, 1], [12, 'bmp', 3, 3, 1]],
  [[0, 'brdm', 6, 1.6, 0], [5, 'hind', 2, 4, 1], [8, 'inf', 12, 0.7, 0]],
  [[0, 'bmp', 4, 2.5, 1], [6, 't72', 3, 5, 0], [10, 'vdv', 6, 0, 0], [14, 'inf', 12, 0.6, 1]],
  [[0, 'inf', 16, 0.6, 0], [4, 'shilka', 2, 6, 1], [6, 't72', 4, 4.5, 1], [12, 'bmp', 4, 2, 0], [18, 'brdm', 6, 1.2, 0]],
  [[0, 'hind', 4, 3.5, 0], [3, 'bmp', 8, 2, 1], [8, 't72', 3, 4, 0], [14, 'vdv', 8, 0, 1], [16, 'inf', 14, 0.6, 0]],
  [[0, 'brdm', 10, 1, 1], [5, 't72', 6, 3.5, 0], [8, 'shilka', 2, 7, 0], [12, 'hind', 3, 3, 1], [20, 'bmp', 6, 2, 1]],
  [[0, 't80', 4, 4.5, 1], [4, 'hind', 6, 2.8, 0], [10, 'shilka', 2, 5, 0], [15, 'inf', 20, 0.5, 1], [18, 'vdv', 8, 0, 0], [20, 'bmp', 6, 1.8, 0]],
  [[0, 'inf', 20, 0.5, 0], [3, 't72', 8, 3, 1], [8, 'shilka', 3, 6, 0], [14, 't80', 4, 4, 0], [20, 'bmp', 6, 2, 1]],
  [[0, 'hind', 8, 2.2, 1], [4, 't80', 6, 3.5, 0], [10, 'bmp', 10, 1.6, 1], [12, 'vdv', 10, 0, 1], [24, 'brdm', 10, 0.8, 0]],
  [[0, 'inf', 16, 0.5, 1], [3, 'shilka', 2, 5, 0], [6, 't80', 4, 4, 1], [10, 'boss', 1, 1, 0], [12, 'hind', 4, 3, 1], [18, 't72', 6, 3, 0], [20, 'vdv', 8, 0, 0], [26, 'bmp', 6, 2, 1]],
];
const ABIL = {
  a10: { name: 'A-10 Thunderbolt II', key: '1', cd: 35, desc: 'GAU-8 gun run along the road, hitting every ground target on the strafe line. Flies in against the direction of enemy travel. Grounded at night and in fog, storms and blizzards.' },
  f111: { name: 'F-111 Air Strike', key: '2', cd: 55, desc: 'All-weather cluster-bomb strike on a circle. Ground only. Rain and storms scatter the bombs wider.' },
  para: { name: 'Paratroopers', key: '4', cd: 75, desc: 'A C-130 drops 82nd Airborne troopers onto the road. They block and fight like riflemen, fire LAWs at armour (once Stinger teams are on call, a reinforced platoon also jumps with a Stinger gunner for Hinds) and stay for the rest of the mission (up to two squads). If nothing is coming their way they call a UH-60 Black Hawk to fly them to the fight. Grounded in thunderstorms and blizzards.' },
  sat: { name: 'SR-71 Blackbird Pass', key: '5', cd: 70, instant: true, desc: 'An SR-71 from RAF Mildenhall crosses the sector at Mach 3 and 80,000 feet. Its radar picture reveals every enemy on the map, through fog of war and bad weather.' },
  therm: { name: 'Thermal Sights', key: '6', cd: 60, instant: true, desc: 'All positions switch to thermal imagers: 50% more vision, and weather no longer cuts tower range.' },
  apache: { name: 'AH-1F Cobra Team', key: '7', cd: 75, desc: 'Two attack helicopters hover where you click and hunt armour with TOW missiles and 20mm cannon. Shilka fire drives them off early. Grounded in storms and blizzards.' },
  chinook: { name: 'CH-47 Weapons Drop', key: '8', cd: 60, desc: 'Called in by your infantry under heavy pressure: drops heavy weapons and a jeep crew. Grounded in storms and blizzards.' },
  mines: { name: 'Minefield', key: '3', cd: 20, desc: 'Lays a heavy anti-tank mine on the road, powerful enough to cripple or destroy a tank. Only vehicles set it off, and it is only armed for 30 seconds. Level II lays two stronger mines; level III is a Green Light team with an atomic charge.' },
};

let WAVES = FULDA_WAVES;
const DIFF = { hpPerWave: .03, supply: 290, hpLevel: 1 };
// call-in upgrade levels (I–III)
const ABIL_LV = {
  a10: { cost: [220, 320], need: [null, 'arclight'], names: ['A-10 Thunderbolt II', 'A-10 Pair', 'B-52 Arc Light'],
    up: ['Flight of two: the lead strafes for 240 damage per target along a longer line, and the wingman fires 4 Maverick missiles at the most dangerous armour near the run', 'Replace with B-52 ARC LIGHT: three bombers carpet-bomb a long strip with 84 Mk 82 bombs. Danger close to friendly troops.'],
    descs: [null, 'Two A-10s. The lead flies the gun run, hitting every ground target on the strafe line. His wingman follows with four AGM-65 Maverick missiles and fires them at the most dangerous armour near the run (Shilkas and the heaviest tanks first); with no armour about, he strafes too. Grounded at night and in fog, storms and blizzards.', 'A cell of three B-52Gs at 30,000 feet walks 500lb bombs down a long strip along the road. All weather, but the bombs do not care whose troops are underneath.'],
    st: [{ dmg: 180, len: 300, n: 1, cd: 35 }, { dmg: 240, len: 360, n: 2, cd: 35, mav: true }, { arclight: true, planes: 3, bombs: 28, len: 560, w: 70, dmg: 120, cd: 90 }] },
  f111: { cost: [260, 450], need: ['stealth', 'nuke'], names: ['F-111 Air Strike', 'F-19 Ghostrider', 'B-1B Nuclear Strike'],
    up: ['Replace with the F-19 GHOSTRIDER: no aiming. A stealth jet finds the four most dangerous ground units anywhere on the map and puts a laser-guided bomb on each. Shilkas cannot protect them.', 'Replace with a B-1B carrying a B61 tactical nuclear weapon: destroys everything within a wide radius and wrecks positions too close to ground zero. One use per mission; each use costs 5 lives, counted as civilian casualties.'],
    descs: [null, 'The black jet nobody admits exists. It arrives without a sound, picks the four most dangerous ground units anywhere on the map (command tanks, heavy armour, Shilkas, whatever is closest to breaking through) and drops a 2,000lb guided bomb on each. No aiming needed. Shilka cover does not help them. Fog and storms spoil the laser.', 'A B-1B runs in low and fast and releases a parachute-retarded B61. Everything within the inner ring is destroyed, armour included, and the blast reaches well beyond. Your own positions near ground zero are lost. Release is authorised once per mission; each use costs 5 lives, for the civilians in the town below.'],
    st: [{ n: 14, dmg: 75, r: 85, cd: 55 }, { stealth: true, bombs: 4, r: 160, dmg: 900, cd: 65 }, { nuke: true, r: 190, r2: 300, cd: 240, once: true }] },
  mines: { cost: [140, 380], need: [null, 'sadm'], names: ['Minefield', 'Minefield', 'Green Light SADM'], up: ['Second mine: 2 heavy mines of 780 AT damage', 'GREEN LIGHT: a 10th Special Forces team jumps in, plants a W54 Special Atomic Demolition Munition on the road, waits in a hide until enough of the enemy are on it, then fires it. Slow recharge: 200s.'],
    descs: [null, null, 'A Green Light team from the 10th Special Forces Group at Bad Tölz jumps from an MC-130 Combat Talon, runs to the road and plants a W54 atomic demolition charge. The team waits in a hide until enough of the enemy are on top of it, fires it, then calls an MH-6 Little Bird of Task Force 160 for extraction. The W54 is far smaller than the B61, but it destroys everything near ground zero and leaves a huge crater across the road. The Talon cannot drop in thunderstorms and blizzards. It recharges slowly (200 seconds); each detonation costs 2 lives, counted as civilian casualties.'],
    st: [{ n: 1, dmg: 680, cd: 20 }, { n: 2, dmg: 780, cd: 20 }, { sadm: true, cd: 200, r: 95, r2: 165, n: 4, hp: 140 }] },
  para: { cost: [180, 320], need: [null, 'spectre'], names: ['Paratroopers', 'Paratroopers', 'AC-130 Spectre'],
    up: ['Reinforced platoon: 6 troopers, 110 HP, 3 LAWs each, and a Stinger gunner with 3 missiles once Stinger teams are on call', 'Replace with AC-130H SPECTRE: the gunship orbits a point for 20s, firing its 105mm howitzer, 40mm Bofors and 20mm Vulcans into the circle.'],
    descs: [null, null, 'An AC-130H gunship flies a left-hand orbit around the point you click and pours 105mm, 40mm and 20mm fire into everything inside the circle. Grounded in thunderstorms and blizzards.'],
    st: [{ n: 4, hp: 90, law: 2, life: 40, cd: 75 }, { n: 6, hp: 110, law: 3, life: 50, cd: 75 }, { spectre: true, dur: 20, r: 150, orbit: 230, cd: 90 }] },
};
ABIL_LV.sat = { cost: [150, 220], names: ['SR-71 Blackbird Pass', 'KH-11 + Photo Interpreters', 'KH-11 + Signals Intelligence'],
  up: ['Replace with a KH-11 SATELLITE and PHOTO INTERPRETERS: every enemy is labelled by type, the column on each road is counted, and their artillery is pinpointed for counter-battery fire', 'SIGNALS INTELLIGENCE: the next wave is predicted road by road, command tanks and Shilkas are flagged, and planned engineer routes are revealed before they open'],
  descs: [null, 'The satellite pass is read by photo interpreters: every enemy unit is labelled by type, the column on each road is counted, and Soviet artillery is pinpointed for your guns.', 'Photo interpreters plus intercepted radio traffic: everything at level II, the next wave predicted road by road, high-value targets flagged, and the routes their engineers plan to open shown in advance.'],
  st: [{ dur: 15, cd: 70 }, { dur: 18, cd: 70, labels: true }, { dur: 20, cd: 60, labels: true, sigint: true }] };
ABIL_LV.therm = { cost: [160, 240], names: ['Thermal Sights', 'Thermal Target Cueing', 'Thermal Hunter-Killer'],
  up: ['TARGET CUEING: dangerous units (tanks, Shilkas, Hinds, engineers, command vehicles) are boxed in red with their health shown, and your positions hit 10% harder', 'HUNTER-KILLER: anti-tank and artillery positions engage the most dangerous target in range first and hit 20% harder'],
  descs: [null, 'Thermals plus target cueing: the most dangerous enemy units glow red with their health shown, and your positions hit 10% harder while thermals are on.', 'Hunter-killer thermals: everything at level II, plus anti-tank and artillery positions engage the most dangerous target in range first and hit 20% harder.'],
  st: [{ dur: 25, cd: 60, dmg: 1 }, { dur: 30, cd: 60, dmg: 1.1, cue: true }, { dur: 35, cd: 60, dmg: 1.2, cue: true, hunt: true }] };
ABIL_LV.apache = { cost: [260, 380], up: ['Longer on station: 28s', 'Three-ship: a third Cobra joins, cooldown 65s'], st: [{ n: 2, dur: 20, cd: 75 }, { n: 2, dur: 28, cd: 75 }, { n: 3, dur: 28, cd: 65 }] };
ABIL_LV.chinook = { cost: [140, 220], up: ['Second Chinook on standby: cooldown 40s', 'Ammunition pallet: every drop also brings 60 supply'], st: [{ cd: 60, drop: 0 }, { cd: 40, drop: 0 }, { cd: 40, drop: 60 }] };
const abMax = id => ABIL_LV[id].st.length;
function abLv(id) { return (G && G.abilLv) ? G.abilLv[id] : 1; }
function abName(id) { const N = ABIL_LV[id].names; return N ? N[abLv(id) - 1] : ABIL[id].name; }
function abDesc(id) { const D = ABIL_LV[id].descs; return (D && D[abLv(id) - 1]) || ABIL[id].desc; }
function abil(id) { return ABIL_LV[id].st[((G && G.abilLv) ? G.abilLv[id] : 1) - 1]; }
