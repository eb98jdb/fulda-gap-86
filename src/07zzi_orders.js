// ---------------------------------------------------------------------------
// ORDERS (James, 29 Dec: the tutorial "should be being phrased as hq / the brass have authorised deployment of extra
// units / upgrades"). What each mission adds arrives as an order: who authorised it, what it does, how to use it and what
// it cannot do. Shown as an amber card in the field manual's place at the start of the mission (HINTS.missionStart).
//   ORDER[key] = [who, title, text]     key: as in UNLOCKS (03b_levels.js), 'maxLv3' for a level, 'specArty' for a pair of branches
// Waiting orders are never dropped or cut short; something happening now goes in front of them. Cards about the enemy,
// and about something as it happens, stay in HINT_TXT. Keep a text under 46 words: that is ten seconds' reading.
// Everything of yours in UNLOCKS needs an entry here: test/orders.py checks it. In a button's menu it wears a NEW flag (newHere).
// ---------------------------------------------------------------------------
const ORDER = {
  ce: ['Regiment', 'Combat engineers', 'Regiment has released engineers to you. Build them beside a road: their wire stops men on foot, their dragon\'s teeth slow vehicles, and their repair teams mend damaged positions. They do not shoot.'],
  trench: ['Regiment', 'Infantry Trench', 'You are authorised to dig in. Riflemen leave the trench and block the road, and your guns work on whatever they stop. Use the flag button to move the place where they stand.'],
  maxLv2: ['Regiment', 'Level 2', 'You are authorised to strengthen your positions. Click one, then the arrow. It costs supply, and the position hits harder and lasts longer.'],
  arty: ['V Corps', 'Artillery Battery', 'Corps has released M109 batteries to you. A shell hits everyone in its circle, so a crowd is the best target. Build them behind a trench, where the enemy bunches up. They are slow and cannot hit helicopters.'],
  claymore: ['Regiment', 'Claymore mines', 'Claymore mines have been issued to your riflemen. They lay them at the roadside where they stand and fire them when men on foot walk into the fan. There is nothing for you to press.'],
  maxLv3: ['Regiment', 'Level 3', 'Regiment has approved level 3 for every position. Click a position, then the arrow.'],
  th: ['V Corps', 'Tank-Hunter Post', 'Corps has released TOW missile carriers to you. Rifles do little to armour; these go for the thickest armour in range. Build them where they reach a long stretch of road.'],
  mines: ['V Corps', 'Minefield (key 3)', 'You are cleared to call for anti-tank mines. Click the button, then the road just ahead of a column. Only vehicles set them off, and they last 30 seconds.'],
  aa: ['V Corps', 'Air Defence', 'Hinds are across the border, so Corps has released Vulcans to you. Hinds fly straight over trenches. Build air defence on their route before they come, not after.'],
  a10: ['US Air Force', 'A-10 gun run (key 1)', 'The Air Force has put A-10s on call for you. Click the button, then a road: the jet strafes along it and hits everything on the ground in line. Night, fog, storms and blizzards ground it.'],
  f15: ['US Air Force', 'Fighters on call', 'Fighters will now answer your infantry. When Hinds or Soviet jets come, your men call them in themselves: F-15s, sometimes Navy Tomcats or RAF Phantoms. There is nothing for you to press.'],
  maxLv4: ['V Corps', 'Specialisations', 'Corps has approved specialist weapons. From level 3, trenches and engineers can each go one of two ways, and other positions follow in the next missions. There is no changing it later, so choose for what is coming.'],
  specTrench: ['V Corps', 'Trenches: Dragon or M60', 'Dragon teams are the only infantry who can stop a tank. The M60 nest slows every man it hits. Click a level 3 trench to choose.'],
  specCe: ['V Corps', 'Engineers: charges or mines', 'A level 3 engineer company can bury charges that blow up the road when a column bunches on an obstacle, or sow anti-tank mines round its obstacles every few seconds.'],
  abilUp: ['V Corps', 'Better call-ins', 'You may now spend supply on better call-ins. Click the small + on a call-in button. Depending on which it is, you get more aircraft, more mines, more firepower or a better aircraft.'],
  specArty: ['V Corps', 'Artillery: 8-inch or MLRS', 'Corps has released its heavy guns. A level 3 battery can become the M110, whose huge single shells suit bunched tanks, or the MLRS, whose rockets cover a wide area of infantry and BMPs.'],
  f111: ['US Air Force', 'F-111 strike (key 2)', 'F-111s flying from England are on call for you. Click the button, then the target: cluster bombs cover the circle. They fly in any weather, but rain and storms scatter the bombs.'],
  sat: ['US Air Force', 'SR-71 Blackbird (key 5)', 'The Blackbird will now fly for you. One pass at Mach 3 shows the whole map for a few seconds, through fog of war and bad weather. Send it when your guns cannot see.'],
  specTh: ['Regiment', 'Tank-hunters: Abrams or Bradley', 'Regiment has released its armour to you. Level 3 tank-hunters can become M1 Abrams, your best killer of single tanks, or M3 Bradleys, whose cannon shreds light armour and can also hit helicopters.'],
  para: ['V Corps', 'Paratroopers (key 4)', 'The 82nd Airborne will now jump for you. Click the button, then a road. They block like riflemen, carry LAW rockets for armour, and stay for the whole mission.'],
  maxLv5: ['V Corps', 'Level 5', 'Corps has approved level 5. Any position that has specialised can take one more upgrade.'],
  specAa: ['V Corps', 'Air defence: Stinger or Gepard', 'Level 3 air defence can become a Stinger section, which reaches far but only fires at aircraft, or a West German Gepard, which hits ground targets too and keeps its range in bad weather.'],
  therm: ['V Corps', 'Thermal sights (key 6)', 'Thermal sights have been issued to all positions. Click the button at night or in bad weather: for a short time every position sees further, and weather stops cutting its range.'],
  apache: ['Regiment', 'Cobra support', 'Regiment\'s Cobras now answer your riflemen directly. When tanks reach a trench, its men call the gunships themselves. Kill any Shilkas nearby, or the Cobras will be driven off.'],
  stingerCall: ['V Corps', 'Stinger teams on call', 'Stinger teams now answer your infantry. Men who see a Hind nearby call a team forward. It fires two missiles and goes back to the rear. There is nothing for you to press.'],
  dz: ['V Corps', 'Drop Zone', 'Special Forces are at your disposal. Build a Drop Zone and one specialist lands with it, free: the luck of the draw. Click it to pay for others. A new base keeps one man out at a time; upgrades allow more.'],
  chinook: ['V Corps', 'Chinook heavy drop', 'Chinooks will now fly for your infantry. A squad under heavy pressure calls one itself. It brings heavy weapons for the riflemen, and a jeep whose crew drives to wherever it is needed most.'],
  huey: ['V Corps', 'Helicopter support', 'Hueys have been assigned to your infantry. By themselves they bring weapons to battered squads, fly the wounded out and return them healed, or bring extra riflemen.'],
  hornet: ['NATO Command', 'Canadian Hornets', 'Canadian CF-18s have been assigned to your sector. When an armoured column bunches up, a pair makes a rocket and gun pass on it. You do not call them: keep the column on the road where they can find it.'],
  stealth: ['US Air Force', 'F-19 Ghostrider', 'The F-19 has been cleared to fly for you. Buy it with the + on the F-111 button. It needs no aiming: it finds the four most dangerous ground units on the map and puts a laser-guided bomb on each.'],
  sniper: ['V Corps', 'Sniper team', 'Corps has assigned you a sniper team. A Little Bird puts it into a hide over the road. It shoots enemy snipers and sappers first, then infantry and tank commanders. Too many shots give it away, and it moves.'],
  nuke: ['NATO Command', 'Nuclear release', 'Release authority for one tactical nuclear weapon has come down to you. Buy it with the + on the F-19 button. It destroys everything inside the inner ring, your own positions too.'],
  sadmIntro: ['NATO Command', 'Atomic demolition', 'You are authorised to use an atomic charge. The mines call-in can be upgraded to a Green Light team, who set it on a road and get clear. It craters the road. Each one costs 2 lives, counted as civilian casualties.'],
  smoke: ['Regiment', 'Smoke dischargers', 'Smoke dischargers have been fitted to your level 4 and 5 vehicles. Click one under fire, then SMOKE. The screen slows the enemy, and tank guns and anti-tank missiles cannot aim through it.'],
  gazelle: ['NATO Command', 'French Gazelles', 'French Gazelles have been assigned to your sector. When tanks reach your line, two of them fire HOT missiles from behind the trees, four each. You do not call them. Shilkas and SAMs drive them away.'],
  arclight: ['US Air Force', 'B-52 Arc Light', 'B-52s have been cleared to bomb for you. Buy Arc Light with the + on the A-10 button, at level 3: three bombers carpet a long strip of road. Keep your own positions out of the box.'],
  fpf: ['V Corps', 'Final protective fire', 'Your infantry may now call final protective fire. A position about to be overrun brings every gun in reach down on itself. It is lost with everyone in it, and usually so is the attack. A large red ring shows it.'],
  sas: ['NATO Command', 'SAS trooper', 'The British have lent you a man of 22 SAS. Send him from a Drop Zone. He hides far forward and fires Stingers at helicopters and paratroop transports before they reach you. He carries four, then waits for more.'],
  trenchC: ['NATO Command', 'Milan team', 'Milan missiles have been released to you: a third choice for a level 3 trench. They reach far down the road, at night and in fog, but reload slowly and do not block tanks. Keep a rifle trench in front.'],
  aaC: ['NATO Command', 'HAWK battery', 'HAWK missiles have been released to you: a third choice for level 3 air defence. They reach Hinds and transports far off, but cannot fire at anything close. Keep a Vulcan beside them.'],
  thC: ['NATO Command', 'Striker with Swingfire', 'The British Army has sent you Strikers: a third choice for level 3 tank-hunters. They fire from behind cover. Each carries ten missiles, and a Puma flies in more when they run low.'],
  ceC: ['NATO Command', 'Giant Viper', 'The Royal Engineers have sent you Giant Viper: a third choice for level 3 engineers. Once a wave a rocket drags a hose of explosive along the road, and the whole length goes up.'],
  ammo: ['Headquarters', 'Ammunition Point', 'Support units have been released to you. Click a building site, then SUPPORT. They never fire. An Ammunition Point makes positions in reach reload 20% faster, so put it among your guns. You can have two support units, of different kinds.'],
  artyC: ['Headquarters', 'Lance missile', 'Lance missiles have been released to you: a third choice for level 3 artillery. One huge missile every half minute, anywhere on the map, at the thickest group your side can see.'],
  asat: ['Space Command', 'Anti-satellite strike', 'A Soviet satellite is photographing your positions for their gunners. Space Command will now and then send an F-15 to shoot it down. If it hits, their missiles and artillery are less accurate for the rest of the mission.'],
  kiowa: ['US Army', 'Kiowa scout', 'A Kiowa scout now comes with any flight of Apaches. It has no weapons. It hides forward behind trees and holds a laser on a tank, so the Apaches can hit it from half as far again. Shilkas and SAMs drive it away.'],
  lynx: ['NATO Command', 'British Lynx', 'A British Lynx has been assigned to you. When tanks are on the road it lands two men with a Milan launcher ahead of them, covers them with TOW missiles, then picks them up. You do not call it.'],
  rap: ['Headquarters', 'Regimental Aid Post', 'The British have lent you an aid post, the RAP. Build it from SUPPORT, close behind your trenches. Men in reach heal as they fight, replacements come three times as fast, and most paratroopers who fall there return. It does nothing for guns or vehicles.'],
  ffr: ['Headquarters', 'Firefinder Radar', 'Headquarters has released a new support unit: Firefinder. It works across the whole map, so put it on a quiet site. Artillery positions do a quarter more damage, and Soviet barrages do half as much to your positions.'],
  spectre: ['US Air Force', 'AC-130 Spectre', 'The AC-130 gunship has been cleared to fly for you. Buy it with the + on the paratrooper button. It circles a point for 20 seconds, firing 105mm, 40mm and 20mm into the ring.'],
  f104Intro: ['NATO Command', 'F-104 Starfighter', 'The Luftwaffe has offered its last Starfighters. Your Forward Air Controller, from the Drop Zone, calls them himself: one very fast pass drops a line of bombs on infantry and light vehicles, with little to fear from Shilkas.'],
  awr: ['Headquarters', 'Air-Warning Radar', 'Headquarters has released a new support unit: the Air-Warning Radar. It works across the whole map. Air defence reaches further, and jets and helicopters do a third less damage to your positions.'],
  navy: ['The Navy', 'Naval gunfire', 'A warship has been ordered to support you. A forward observer from your Drop Zone calls her guns down on the thickest group of enemy he can see. Without an observer she stays silent.'],
  cp: ['Headquarters', 'Regimental Command Post', 'The Colonel is moving up: a new support unit. Positions in reach hit 15% harder, and weather costs them half as much range. Guard it: if it is destroyed they are all pinned for a few seconds.'],
  marines: ['The Navy', 'US Marines', 'The Marines are on their way to you. A group may turn up offshore with Harriers, helicopters landing rifle squads, or a landing ship that puts jeeps on the beach. They come by themselves.'],
  farp: ['Headquarters', 'Helicopter Refuelling Point', 'Headquarters has released the last support unit. Cobras, Apaches and Gazelles land here to rearm and attack a second time, and your call-ins are ready sooner. Guard it with air defence.'],
  iowa: ['The Navy', 'USS Iowa', 'The battleship Iowa has been released to support you, three times. Your forward observer calls her in from the Drop Zone: full broadsides from nine sixteen-inch guns.'],
};
/* a pair of branches that arrive in the same mission is one order */
const ORDER_PAIR = { trench: 'specTrench', ce: 'specCe', arty: 'specArty', th: 'specTh', aa: 'specAa' };
/* what this mission adds that is about the enemy or the war, and is no order */
const NOT_ORDER = ['flank', 'fow', 'engineers', 'sovArty', 'divert', 'sovAir', 'frog', 'ramx', 'hover', 'backfire', 'blackjack'];
/* the orders for mission li, in the order they are given */
function ordersFor(li) {
  const u = UNLOCKS[li] || {}, out = [];
  if (u.maxLv) out.push('maxLv' + u.maxLv);
  for (const t of u.towers || []) out.push(t);
  for (const b of u.branches || []) { const t = b.slice(0, -1), k = b.endsWith('C') ? b : ORDER_PAIR[t]; if (!out.includes(k)) out.push(k); }
  for (const a of u.abil || []) out.push(a);
  for (const f of u.feat || []) if (!NOT_ORDER.includes(f)) out.push(ORDER[f] ? f : f + 'Intro');
  return out;
}
/* does this button offer something the mission has just added, and he has not used yet? It wears a NEW flag until he does */
function newHere(id) {
  const u = LV > 0 && G && !G.tut && !G.endless && !(PROGRESS.stars[LV] > 0) && UNLOCKS[LV]; if (!u) return false; const [, kind, key] = /^(b_|br|ab_|op_)(.*)$/.exec(id) || [], T = u.towers || [];
  if (kind === 'b_') return key === 'support' ? SUP_TYPES.some(k => T.includes(k) && !G.towers.some(t => t.type === k)) : T.includes(key) && !G.towers.some(t => t.type === key);
  if (kind === 'br') { const t = G.menu && G.menu.tower; return !!t && (u.branches || []).includes(t.type + key) && !G.towers.some(o => o.type === t.type && o.branch === key); }
  if (kind === 'ab_') return (u.abil || []).includes(key) && !(G.abilN && G.abilN[key]);
  if (kind === 'op_') return (u.feat || []).includes(key) && !(G.ops || []).some(o => o.kind === key);
  return false;
}
function newFlag(x, y) { ctx.font = `13px ${FH}`; const w = ctx.measureText('NEW').width + 10; ctx.fillStyle = '#c8881c'; ctx.fillRect(x - w / 2, y - 7, w, 14); T('NEW', x, y, 13, '#fff4d0', 'center', FH, 0); }
