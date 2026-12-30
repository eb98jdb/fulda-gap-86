// ---------------------------------------------------------------------------
// FIELD MANUAL HINTS
// ---------------------------------------------------------------------------
const HINT_TXT = {
  trench: ['Infantry Trench', 'Riflemen leave the trench to block the road. They stop infantry, scout cars and BMPs so your guns can work on them. Use the flag button to move their rally point.'],
  arty: ['Artillery Battery', 'Long-range shells that hit everything in a circle. Great against packed columns, but slow. Put it behind your trenches where the enemy bunches up.'],
  th: ['Tank-Hunter Post', 'TOW missiles that go for the most heavily armoured target. Your main answer to BMPs and, later, tanks.'],
  aa: ['Air Defence', 'The M163 Vulcan engages helicopters first. Hinds fly straight over trenches, so place it on their route.'],
  mines: ['Minefield (key 3)', 'Lay anti-tank mines on the road. Only vehicles set them off, and they stay armed for 30 seconds, so lay them just ahead of an armoured column.'],
  a10: ['A-10 gun run (key 1)', 'Click a road. The A-10 strafes along it against the flow of traffic, hitting every ground target on the line. Grounded at night and in fog, storms and blizzards.'],
  f111: ['F-111 strike (key 2)', 'Cluster bombs on a circle. It flies in any weather, but rain and storms scatter the bombs.'],
  sat: ['SR-71 Blackbird (key 5)', 'A Mach 3 reconnaissance pass reveals the whole map for a few seconds, through fog of war and bad weather. Upgrades to a KH-11 satellite.'],
  para: ['Paratroopers (key 4)', 'A C-130 drops 82nd Airborne troopers onto a road. They block like riflemen and carry LAW rockets for armour.'],
  therm: ['Thermal sights (key 6)', 'For a short time all positions see further, and weather stops cutting tower range.'],
  navy: ['Naval gunfire', 'A warship stands off the coast. A forward observer from the Special Forces Drop Zone calls her guns down on the thickest knot of enemy he can see.'],
  marines: ['US Marines', 'An amphibious group may turn up offshore: Harriers with cluster bombs, Super Stallions landing Marine squads, or a tank landing ship that puts Marine jeeps on the beach.'],
  iowa: ['USS Iowa', 'The battleship: full broadsides from nine sixteen-inch guns, each shell weighing as much as a small car. Your forward observer calls her in, three times before the Fleet needs her elsewhere.'],
  apache: ['Cobra support', 'Your infantry now call AH-1 Cobra gunships themselves when tanks reach them. There is nothing to press: the Cobras hover over the riflemen and kill armour with TOW missiles. Kill nearby Shilkas or the gunships will be driven off.'],
  chinook: ['Chinook heavy drop', 'A trench or paratrooper squad under heavy pressure calls the Chinook itself. It brings heavy weapons for the riflemen and a jeep whose crew drives to wherever they are needed most.'],
  abilUp: ['Call-in upgrades', 'The small + on a call-in button buys a better version. What improves depends on the call-in: more aircraft or mines, more firepower, better intelligence, or something new altogether.'],
  fow: ['Fog of war', 'You only see what your units can see. Towers cannot fire at enemies they cannot see, so artillery needs other positions to spot for it.'],
  huey: ['Helicopter support', 'Hueys now visit battered infantry. They bring weapons, carry the wounded out and return them healed (dustoff), or bring extra riflemen.'],
  smoke: ['Smoke dischargers', 'Level 4 and 5 vehicles can fire a smoke screen. It slows enemies, and tank guns, the command tank and anti-tank missiles cannot aim through it: pop smoke on a position under fire.'],   /* review I-01 */
  stingerCall: ['Stinger teams on call', 'Infantry who spot a Hind nearby call a Stinger team forward. The team fires two missiles and then returns to the rear. A reinforced paratrooper platoon also jumps with its own Stinger gunner.'],
  maxLv4: ['Specialisations', 'At level 3, each position can specialise into one of two branches, and later in the campaign a third, heavier one. The choice cannot be undone, so think about what you face.'],
  wave: ['Starting a wave', 'Click WAVE in the top right (or the red marker on the road) to send the next wave. Calling it early earns bonus supply.'],
  rain: ['Rain', 'Rain shortens tower range, scatters bombs and slows enemy vehicles in the mud.'],
  fog: ['Fog', 'Fog grounds the A-10 and cuts tower range by a fifth. Use the F-111, which bombs by radar.'],
  storm: ['Thunderstorm', 'Storms ground the A-10 and every helicopter. Lightning can set the woods on fire.'],
  snow: ['Snow', 'Snow and ice slow their vehicles and shorten your range a little.'],
  blizzard: ['Blizzard', 'Blizzards ground the A-10, the C-130 and all helicopters, and cut visibility badly. Lean on artillery and mines.'],
  divert: ['They switch roads', 'The Soviets watch where your firepower is. If one road is much better defended, later columns divert to a weaker one. Keep every road covered.'],
  flank: ['Armour off the road', 'Tracked vehicles can cut across the fields on the amber dashed routes, round a bend or over to another road, more often when you have stacked one road. Cover the routes with Tank-Hunters or artillery, not just the road.'],
  touch: ['On a touchscreen', 'Drag to move the map and pinch to zoom. Press and hold a unit to inspect it. Tap a build or upgrade button once to see its cost and range, and again to buy it. With a call-in selected, tap the map to place the strike, drag it to move it, then tap the marker again to call it in. An A-10 run follows the road by itself. Tap a call-in again to cancel it.'],
  pontoon: ['Pontoon bridge', 'Soviet sappers can bridge the river away from your defended crossings: a track to the bank, then pontoons across. Kill the sappers on the bank before they finish, or cover the new crossing.'],
  noAA: ['Hinds inbound', 'Hinds fly over trenches and ignore the road. Build Air Defence on their route.'],
  breach: ['Breakthrough', 'Each enemy that reaches the exit costs lives; tanks and the command tank cost more. Block the road with infantry close to the exit as a last line.'],
  vdvDrop: ['Paratroopers behind you', 'Air Defence can shoot paratroopers while they are under their canopies. On the ground they head for the exit, so keep a blocker near it.'],
  boss: ['Command tank', 'The command tank cannot be blocked and suppresses positions with its 125mm gun. Concentrate anti-tank fire and mines on it, and use smoke to make it miss.'],
};
// field manual reports can be switched off with H (remembered between sessions)
let HINTS_OFF = (() => { try { return localStorage.getItem('fuldagap86_hints') === 'off'; } catch (e) { return false; } })();
function toggleHints() { HINTS_OFF = !HINTS_OFF; if (!HINTS_OFF) READ.clear(); try { localStorage.setItem('fuldagap86_hints', HINTS_OFF ? 'off' : 'on'); } catch (e) { } if (G) floater(wX(LW / 2), wY(140), HINTS_OFF ? 'FIELD MANUAL REPORTS OFF  (H to turn back on)' : 'FIELD MANUAL REPORTS ON, FROM THE BEGINNING', '#90b8ff', 2.2, 22); AU.click(); }
/* on a touchscreen the cards say tap, and leave out the keys (James's iPad, 28 Dec) */
const touchWords = s => UI.touch ? s.replace(/ \((?:key \d|the \+ button)\)/g, m => /key/.test(m) ? '' : m).replace(/\bClick\b/g, 'Tap').replace(/\bclick\b/g, 'tap') : s;
/* the help cards he has read, in his save: each is shown until it has been read once, not once a battle (James, 30 Dec: 789 cards came up
   over thirty missions and 73 of them were new). NEW THREAT cards are in it as 'new:bmp'. Turning the field manual off and on starts it afresh. */
const READ = {
  has(k) { return !!(PROGRESS.read && PROGRESS.read[k]); },
  add(k) { if (this.has(k) || !G || G.tut) return; (PROGRESS.read = PROGRESS.read || {})[k] = true; saveProgress(PROGRESS); },
  clear() { PROGRESS.read = {}; PROGRESS.unread = (PROGRESS.unread || 0) + 1; saveProgress(PROGRESS); },
};
const threatCard = (type, more = 0) => { if (!READ.has('new:' + type)) G.cards.push({ type, t: NOTE.hold + NOTE.fade + more }); };
const HINTS = {
  /* order: say it as headquarters does when the mission adds it (ORDER, 07zzi_orders.js) */
  add(key, delay = 0, order = false) {
    const O = order && ORDER[key]; if (!G || G.tut || !(O || HINT_TXT[key]) || (G.hintSeen && G.hintSeen[key]) || LES.covers(key) || !O && READ.has(key)) return;   /* a subject with a lesson coming (07f_lessons.js) is left to it */
    G.hintSeen = G.hintSeen || {}; G.hintSeen[key] = true;
    const [title, text] = (O ? O.slice(1) : typeof HINT_TXT[key] === 'function' ? HINT_TXT[key]() : HINT_TXT[key]).map(touchWords);   /* some notes are written for what you have on call */
    const q = { key: O ? null : key, title, text, from: O ? O[0] : null, t: -delay, life: hintLife(text), at: G.t || 0 };   // time to read it, then it clears itself like the radio
    const i = O ? -1 : G.hintQ.findIndex(h => h.from && !h.held); if (i < 0) G.hintQ.push(q); else G.hintQ.splice(i, 0, q);   /* something happening now goes in front of orders still waiting */
  },
  update(dt) {
    if (!G.hintQ) return;
    if (HINTS_OFF) { G.hintQ.length = 0; return; }
    // a hint is about something happening now: one left waiting more than 30 s behind others is stale, so drop it
    if (G.hintQ.length > 1) G.hintQ = [G.hintQ[0]].concat(G.hintQ.slice(1).filter(q => q.from || (G.t || 0) - q.at < 30));
    /* two cards about the moment, or one when an order has waited a minute, and the order has its turn (James, 30 Dec: the Lynx's waited six minutes) */
    { const f = G.hintQ[0], i = f && !f.from && !f.held ? G.hintQ.findIndex(q => q.from) : -1; if (i > 0 && (G.hintRun || 0) >= ((G.t || 0) - G.hintQ[i].at > 60 ? 1 : 2)) G.hintQ.unshift(G.hintQ.splice(i, 1)[0]); }
    const h = G.hintQ[0]; if (!h) return;
    if (G.hintQ.length > 2 && !h.from) h.life = Math.min(h.life, Math.max(h.t + NOTE.fade, NOTE.hold + NOTE.fade));   // backlog: minimum time each, and never longer than it had (it used to be put back every frame, so the card stayed up for good)
    if (h.t >= 0 && h.t < dt * 1.5 && !h.held) { const busy = G.cards.some(c => c.t > NOTE.fade) || G.radio.filter(m => m.t >= 0 && !m.closed && m.t < m.life).length >= 2; if (busy && (G.t || 0) - h.at < 20) { h.t = 0; return; } h.held = true; }   // the manual waits for a quieter moment
    if (UI.hover && (UI.hover.id === 'hint' || UI.hover.id === 'hintx')) h.t = Math.min(h.t, h.life - NOTE.fade); else h.t += dt; if (h.t > h.life) this.next();
  },
  /* the card in front is finished with, or closed: he has read it, and it does not come back in later missions */
  next() { const h = G.hintQ.shift(); if (!h) return; G.hintRun = h.from ? 0 : (G.hintRun || 0) + 1; if (h.key) READ.add(h.key); },
  /* the manual sits at the top of the right-hand column, above the NEW THREAT cards, in the same card style with its blue stripe (James, 3 Dec) */
  box() { const h = !HINTS_OFF && G && !G.les && G.hintQ && G.hintQ[0]; if (!h || h.t < 0 || !h.held) return null; const w = 330, x = LW - 12 - w, y = 118, lines = wrap(h.text, w - 32, 18), tl = wrap(h.title.toUpperCase(), w - 32, 20, FH) /* measured in the wide font it is drawn in, or a long title runs out of the box */; return { h, x, y, w, lines, tl, hh: 40 + tl.length * 22 + lines.length * 18 + 10 }; },
  rect() { const b = this.box(), K = PHONE.k; return b ? [COL.x - (COL.x - b.x) * K, b.y, COL.x - (COL.x - b.x - b.w) * K, b.y + b.hh * K] : null; },
  draw() { bigger(PHONE.k, COL.x, COL.y, () => this.draw0()); },
  draw0() {
    const b = this.box(); if (!b) return; const { h, x, y, w, lines, tl, hh } = b;
    const a = Math.min(1, h.t * 4, (h.life - h.t) / NOTE.fade); ctx.globalAlpha = clamp(a, 0, 1);
    panel(x, y, w, hh, .95); ctx.fillStyle = h.from ? '#c8881c' : '#3a6ab0'; ctx.fillRect(x + 2, y + 2, 4, hh - 4);
    { const s = h.from ? 'ORDERS: ' + h.from.toUpperCase() : 'FIELD MANUAL', n = h.from ? G.hintQ.filter(q => q.from).length - 1 : 0; T(s, x + 16, y + 16, 15, h.from ? '#f0b850' : '#90b8ff', 'left', FH, 1); if (n) T(`${n} MORE`, x + w - 30, y + 16, 13, '#d8b070', 'right'); else
      if (!UI.touch) T('H hides all', x + w - 30, y + 16, 13, '#8a8a74', 'right'); }
    { const cx = x + w - 13, cy = y + 15, hv = isHover('hintx'); ctx.strokeStyle = hv ? '#ffe08a' : 'rgba(200,200,170,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - 4, cy - 4); ctx.lineTo(cx + 4, cy + 4); ctx.moveTo(cx + 4, cy - 4); ctx.lineTo(cx - 4, cy + 4); ctx.stroke(); }
    tl.forEach((l, j) => T(l, x + 16, y + 38 + j * 22, 20, '#ffd84a', 'left', FH, 1));
    lines.forEach((l, j) => T(l, x + 16, y + 40 + tl.length * 22 + 4 + j * 18, 18, '#d8d0b8'));
    { const f = 1 - h.t / h.life; ctx.fillStyle = 'rgba(144,184,255,.5)'; ctx.fillRect(x + 6, y + hh - 4, Math.max(0, (w - 12) * f), 2); }   // time left before it clears
    ctx.globalAlpha = 1;
    hitR(x, y, w, hh, () => HINTS.next(), null, { id: 'hint' });
    hitR(x + w - 26, y + 3, 24, 24, () => HINTS.next(), null, { id: 'hintx' });
  },
  /* the next order that was held over from the start */
  waveStart() { const k = G.ordersDue && G.ordersDue.shift(); if (k) this.add(k, 4, true); },
  missionStart() {
    const u = UNLOCKS[LV] || {};
    if (LV === 0 && !G.tut) { this.add('opa', 1); this.add('wave', 2); }
    const all = ordersFor(LV); G.ordersDue = all.slice(2); for (const k of all.slice(0, 2)) this.add(k, 1, true);   /* two at the start, then one with each wave (James, 30 Dec: mission 8 had five at once) */
    for (const f of u.feat || []) if (NOT_ORDER.includes(f) && f !== 'ramx' && f !== 'blackjack') this.add(HINT_TXT[f + 'Intro'] ? f + 'Intro' : f, 1);   // a card written for the moment it happens has a second one that introduces it (24 Dec).  the stealth fighter's note waits until it has been seen (James, 23 Dec; updRamx)
  },
};
// ---------------------------------------------------------------------------
// UNIT IDENTITIES
// ---------------------------------------------------------------------------
// who the enemy is: each division with its own regiments (tk: tank, mr: motor rifle). Where no source gives the numbers there are none, and the card leaves the regiment out.
const SOV_DIV = {
  centre: { army: '8th Guards Army', div: [
    { n: '27th Guards Motor Rifle Division', mr: [68, 243, 244], tk: [28] }, { n: '39th Guards Motor Rifle Division', mr: [117, 120, 172], tk: [15] },
    { n: '57th Guards Motor Rifle Division', mr: [170, 174, 241] }, { n: '79th Guards Tank Division', tk: [17, 65, 211], mr: [66] }] },
  north: { army: 'Group of Soviet Forces in Germany', div: [   // 2nd Guards Tank Army and 3rd Shock Army
    { n: '16th Guards Tank Division' }, { n: '94th Guards Motor Rifle Division' }, { n: '10th Guards Tank Division' }, { n: '47th Guards Tank Division', mr: [245], tk: [197] }] },
  south: { army: '1st Guards Tank Army', div: [
    { n: '11th Guards Tank Division' }, { n: '20th Guards Motor Rifle Division', mr: [19, 20, 21], tk: [1] }] },
};
const T72_DIV = { n: '15th Guards Tank Division', tk: [29, 239, 244] };   // the T-72 divisions were in Czechoslovakia, not in East Germany
const sovArea = () => G && G.endless ? 'centre' : [15, 16, 22, 23].includes(LV) ? 'south' : [17, 18, 21, 24, 25, 26, 27, 28].includes(LV) ? 'north' : 'centre';
const SOV_NAMES = ['Sgt. Ivanov', 'Jr. Sgt. Petrov', 'Lt. Smirnov', 'Sgt. Kuznetsov', 'Sr. Sgt. Popov', 'Lt. Volkov', 'Sgt. Morozov', 'Jr. Lt. Lebedev', 'Sgt. Sokolov', 'Lt. Kozlov', 'Sgt. Novikov', 'Sr. Lt. Orlov'];
const NATO_NAMES = ['Sgt. Miller', 'SSG Johnson', 'Cpl. Ramirez', 'Sgt. Kowalski', 'SFC Washington', 'Cpl. O\'Brien', 'Sgt. Nguyen', 'SSG Thompson', 'Spc. Garcia', 'Sgt. Jackson', 'Cpl. Brooks', 'Spc. Russo', 'Pvt. Hughes', 'PFC Davis', 'Spc. Lee', 'PFC Martinez'];
const ord = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 >> 3 ^ 1) && n % 10] || 'th');
function sovUnit(type) {
  const area = SOV_DIV[sovArea()], D0 = pick(area.div), D = type === 't72' ? T72_DIV : D0, div = D.n, co = randi(1, 9), bn = randi(1, 3);   /* always four draws, whatever the type: the seed of a battle depends on it */
  const tanks = type === 't72' || type === 't80' || type === 't64' || type === 't55ad' || type === 'tos' || type === 'mtu' || (div.includes('Tank') && !['inf', 'btr70'].includes(type)), nums = tanks ? D.tk : D.mr, rg = pick(nums || [0]);
  if (type === 'hind') return { unit: `Separate Helicopter Regiment, ${area.army}${/Army/.test(area.army) ? ' aviation' : ''}`, cmd: pick(['Capt. ', 'Maj. ', 'Sr. Lt. ']) + pick(['Belov', 'Gromov', 'Zaitsev', 'Pavlov']), id: 'Bort ' + randi(10, 99) };
  if (type === 'hip') return { unit: `Separate Helicopter Regiment, ${area.army}${/Army/.test(area.army) ? ' aviation' : ''}`, cmd: pick(['Capt. ', 'Sr. Lt. ']) + pick(['Fedorov', 'Karpov', 'Ilyin', 'Sorokin']), id: 'Bort ' + randi(10, 99) };
  if (type === 'mi26') return { unit: 'Independent Transport Helicopter Squadron, Group of Soviet Forces in Germany', cmd: pick(['Maj. ', 'Capt. ']) + pick(['Volkov', 'Antonov', 'Klimov', 'Romanov']), id: 'Bort ' + randi(10, 99) + ' yellow' };
  if (type === 'v80') return { unit: 'State trials, Kamov design bureau, Lyubertsy', cmd: 'Test pilot, name unknown', id: 'Bort 010' };
  if (type === 'stilet' || type === 'tos') return { unit: `State trials detachment, attached to ${div}`, cmd: pick(SOV_NAMES), id: type === 'stilet' ? 'No markings' : 'Bort 0' + randi(1, 9) };
  if (type === 'osa') return { unit: '36th Missile Boat Brigade, Baltic Fleet, Baltiysk', cmd: pick(['Capt.-Lt. ', 'Senior Lt. ']) + pick(['Orlov', 'Belov', 'Kravchenko', 'Sorokin']), id: 'R-' + randi(20, 120) };
  if (type === 'whiskey') return { unit: '157th Submarine Brigade, Baltic Fleet, Paldiski', cmd: pick(['Capt. 3rd Rank ', 'Capt.-Lt. ']) + pick(['Gushchin', 'Lebedev', 'Morozov', 'Titov']), id: 'S-' + randi(180, 380) };
  if (type === 'juliett') return { unit: '16th Submarine Division, Baltic Fleet, Liepaja', cmd: pick(['Capt. 2nd Rank ', 'Capt. 3rd Rank ']) + pick(['Belov', 'Orlov', 'Sokolov', 'Gusev']), id: pick(['K-24', 'K-81', 'K-85']) };
  if (type === 'mtu') return { unit: `${rg ? `Engineer company, ${ord(rg)} Guards Tank Regiment, ` : 'Engineer battalion, '}${div}`, cmd: pick(SOV_NAMES), id: 'Bort ' + randi(700, 799) };
  if (type === 'lun') return { unit: 'Project 903, on trials with the Soviet Navy', cmd: 'Trials crew, names unknown', id: 'MD-160' };
  if (type === 't55ad') return { unit: '336th Guards Naval Infantry Brigade, Baltic Fleet', cmd: pick(SOV_NAMES), id: 'Bort ' + randi(100, 199) };
  if (type === 'spz') return { unit: `${ord(randi(1, 3))} Detachment, 3rd Guards Spetsnaz Brigade (GRU)`, cmd: pick(SOV_NAMES), id: 'Operator' };
  if (type === 'grad') return { unit: `Rocket Artillery Battalion, ${div}`, cmd: pick(SOV_NAMES), id: 'Bort ' + randi(500, 599) };
  if (type === 'sa8' || type === 'sa13') return { unit: `${type === 'sa8' ? 'SAM Regiment' : 'Air defence battery'}, ${div}`, cmd: pick(SOV_NAMES), id: 'Bort ' + randi(600, 699) };
  if (type === 'r145') return { unit: `Regimental command post, ${div}`, cmd: pick(['Lt. Col. ', 'Col. ']) + pick(['Yashin', 'Chernov', 'Bulgakov', 'Rogov']), id: 'Bort 0' + randi(10, 99) };
  if (type === 'vdv') return { unit: `${ord(co)} Company, Guards Airborne Regiment, VDV`, cmd: pick(SOV_NAMES), id: 'Paratrooper' };
  if (type === 'boss') return { unit: `Command group, ${div}`, cmd: pick(['Col. ', 'Maj. Gen. ']) + pick(['Rodin', 'Gorelov', 'Lebedinsky', 'Varlamov']), id: 'Bort 001' };
  const regt = rg ? `${ord(rg)} Guards ${tanks ? 'Tank' : 'Motor Rifle'} Regiment, ` : '';
  if (type === 't72') return { unit: `${regt}${div}, moved up from Czechoslovakia`, cmd: pick(SOV_NAMES), id: 'Bort ' + randi(100, 899) };
  if (type === 'shilka') return { unit: `Air defence battery, ${regt}${div}`, cmd: pick(SOV_NAMES), id: 'Bort ' + randi(300, 399) };
  return { unit: `${ord(co)} Company, ${ord(bn)} Battalion, ${regt}${div}`, cmd: pick(SOV_NAMES), id: type === 'inf' ? 'Rifleman' : type === 'eng' ? 'Sapper' : 'Bort ' + randi(100, 899) };
}
const TROOP = { 1: ['A', 'B', 'C', 'D'], 2: ['E', 'F', 'G', 'H'], 3: ['I', 'K', 'L', 'M'] };
function natoUnit(t) {
  const sq = 1 + ((t.num || 1) - 1) % 3, tr = TROOP[sq][((t.num || 1) - 1) % 3], acr = `${ord(sq)} Squadron, 11th ACR`;   // short form: the card subtitle has to fit on one line
  const k = t.type + (t.branch || ''); if (isSup(t)) return SUP_UNIT[t.type];
  return {
    trench: `${ord(randi(1, 3))} Platoon, Troop ${tr}, ${acr}`, trenchA: `Dragon team, Weapons Squad, ${ord(randi(1, 3))} Platoon, Troop ${tr}, ${acr}`, trenchB: `Weapons Platoon, Troop ${tr}, ${acr}`,
    dz: 'A-Team, 1st Battalion, 10th Special Forces Group',
    arty: `Howitzer Battery, ${acr}`, artyA: '8-inch battery, V Corps Artillery', artyB: 'MLRS battery, V Corps Artillery',
    aa: 'Air Defense Battery, 11th ACR', aaA: 'Stinger section, Air Defense Battery, 11th ACR', aaB: 'Gepard battery, 5th Panzer Division (Bundeswehr)',
    th: `Anti-armour section, Troop ${tr}, ${acr}`, thA: `Tank Company ${TROOP[sq][3]}, ${acr}`, thB: `Troop ${tr}, ${acr} (M3 Bradley)`,
    trenchC: 'Milan team, Panzergrenadiers, 5th Panzer Division (Bundeswehr)', aaC: 'HAWK battery, 32nd Army Air Defense Command', thC: 'Guided weapons troop, 16th/5th Lancers (British Army)', ceC: 'Royal Engineers, 1st (British) Corps', artyC: 'Lance battery, V Corps Artillery',
  }[k];
}
const GB_NAMES = ['Pte Hughes', 'Cpl Bell', 'L/Cpl Davies', 'Pte Walsh', 'Pte McKenzie', 'Pte Evans', 'Pte Doyle', 'L/Cpl Shaw', 'Pte Robson', 'Pte Clarke'];
const AIR_ID = {
  harrier: ['AV-8B Harrier II', 'VMA-231 "Ace of Spades", flying from USS Nassau'], ch53: ['CH-53E Super Stallion', 'HMH-464, carrying a Marine rifle squad'],
  ah64: ['AH-64A Apache', 'Brand-new attack helicopters, rushed over from Fort Hood'],
  tr1: ['TR-1A', '17th Reconnaissance Wing, RAF Alconbury'], e3: ['E-3A Sentry', 'NATO Airborne Early Warning Force, Geilenkirchen'], flareship: ['Flare ship', 'Dropping parachute flares'],
  sr71: ['SR-71A Blackbird', 'Detachment 4, 9th Strategic Reconnaissance Wing, RAF Mildenhall'],
  tu95: ['Tu-95V "Bear" (enemy)', 'Soviet Long Range Aviation, carrying an AN602 "Tsar Bomba"'],
  mh6: ['MH-6 Little Bird', '"NIGHT STALKER 2-1", 160th Aviation Group (Airborne)'],
  uh60: ['UH-60A Black Hawk', '"SUPER 6-1", 82nd Combat Aviation Battalion'],
  snipdrop: ['MH-6 Little Bird', '"NIGHT STALKER 2-4", putting a sniper team into a hide'],
  civevac: ['Civilian evacuation', 'Flying villagers out from behind a rifle position'],
  a10: ['A-10A Thunderbolt II', '81st Tactical Fighter Wing, RAF Bentwaters'], f111: ['F-111F Aardvark', '48th Tactical Fighter Wing, RAF Lakenheath'],
  c130: ['C-130E Hercules', '435th Tactical Airlift Wing, Rhein-Main Air Base'], huey: ['UH-1H Iroquois "Huey"', 'Air Cavalry Troop, 4th Squadron, 11th ACR'],
  dustoff: ['UH-1V "Dustoff"', '45th Medical Company (Air Ambulance)'], apache: ['AH-1F Cobra', 'Air Cavalry Troop, 11th Armored Cavalry Regiment'],
  chinook: ['CH-47C Chinook', 'Medium helicopter company, V Corps aviation'], f19: ['F-19 "Ghostrider"', 'Detachment, 4450th Tactical Group (officially, it does not exist)'], b52: ['B-52G Stratofortress', '42nd Bombardment Wing, Strategic Air Command'], b1: ['B-1B Lancer', '96th Bombardment Wing, Strategic Air Command'], ac130: ['AC-130H Spectre', '16th Special Operations Squadron, Hurlburt Field'], an12: ['An-12BK "Cub" (enemy)', 'Soviet Military Transport Aviation'],
};
// ---------------------------------------------------------------------------
// APACHE, CHINOOK, STINGER CALLS
// ---------------------------------------------------------------------------
/* fly a helicopter to a spot: full speed far off, slowing as it closes. Within 100 px it slides straight onto the
   spot while the nose comes round: steering by heading alone there could orbit the spot for good (a Cobra circled
   50 px out for 4+ minutes in the pass-3 combined test, 21 Dec). Returns the distance left. */
function approach(a, tx, ty, dt, max, base, k, turn) {
  const d = dist(a.x, a.y, tx, ty), sp = Math.min(max, base + d * k), want = Math.atan2(ty - a.y, tx - a.x);
  a.ang = turnTo(a.ang, want, turn * dt);
  if (d < 100) { const st = Math.min(d, sp * dt); a.x += Math.cos(want) * st; a.y += Math.sin(want) * st; }
  else { a.x += Math.cos(a.ang) * sp * dt; a.y += Math.sin(a.ang) * sp * dt; }
  return d;
}
/* how far the Cobra's missile and its cannon reach. The missile is the Lynx's, and reaches as far (James, 30 Dec: "are they using their full range?") */
const COBRA = { tow: 480, gun: 320 };
function updApache(a, dt) {
  a.rot += dt * 32; a.sway += dt; if (a.farp) return farpRun(a, dt); a.dur0 = a.dur0 || a.dur;
  if (a.st === 'in' || a.st === 'hover') heliLookout(a, dt, a.ah64 ? AH64.call : 'SNAKE 6', '#9ad0ff');   /* look for Shilkas and SAMs before settling (build 119) */
  if (a.st === 'in') { const R = heliRoute(a, a.hx, a.hy), d = approach(a, R[0], R[1], dt, 280, 50, 1.6, 2.6); if (d < 8 && !a.via) { a.st = 'hover'; } return true; }
  if (a.st === 'hover') {
    a.dur -= dt; a.x = a.hx + Math.sin(a.sway * 1.3) * 3; a.y = a.hy + Math.cos(a.sway) * 2;
    const tgtA = a.ah64 ? null : safeArmour(a, COBRA.tow), near = a.ah64 ? null : safeArmour(a, COBRA.gun) || firstOf(inRange(a.x, a.y, 240, e => !e.air)), tgt = tgtA || near;
    ah64Weapons(a, dt);
    if (tgt) a.ang = turnTo(a.ang, Math.atan2(tgt.y - a.y, tgt.x - a.x), 3 * dt);
    a.mcd -= dt; a.gcd -= dt;
    LASTBY = { strike: a };
    if (tgtA && a.mcd <= 0) { a.mcd = rand(1.8, 2.4); G.proj.push({ k: 'missile', x: a.x, y: a.y - 10, ang: a.ang + rand(-.2, .2), spd: 200, acc: 900, max: 520, turn: 6, tg: tgtA, dmg: 280, type: 'AT', life: 3, owner: { strike: a } }); FX.blob(a.x, a.y - 10, RAMP.smokeL, 2, 5, 1, { a: .8 }); AU.missile(a.x, 'hellfire'); }
    if (near && a.gcd <= 0) { a.gcd = .28 + carry(a.gcd, dt); const ex = near.x + rand(-6, 6), ey = near.y + rand(-6, 6); /* the 20 mm round shows no tracer: a muzzle flash at the nose and the strike at the target, no line */ { const [gx, gy] = airGun(a); FX.light(gx, gy, 22, .07, 'hot', .8); } hurt(near, 16, 'AP', 'gun'); FX.hit(ex, ey, near.arm || 1, false); AU.gunRun(a.id, a.x, 'm197', { low: true, hold: .34, gain: .8 }); }
    LASTBY = null;
    // Shilka fire drives them off
    const zsu = G.enemies.find(e => e.alive && e.type === 'shilka' && dist(e.x, e.y, a.x, a.y) < 200);
    if (zsu) { a.hp -= dt * .22 * (a.ah64 ? AH64.armour : 1); if (Math.random() < dt * 8) { zsu.gb = (zsu.gb || 0) + 1; const [zx, zy] = gunTip(zsu, zsu.gb); FX.tracer(zx, zy, a.x + rand(-10, 10), airDrawY(a) + rand(-8, 8), trS()); } if (Math.random() < dt * 3) FX.add({ k: 'b', x: a.x, y: a.y, z: 20, vx: rand(-40, 40), vy: rand(-40, 40), vz: -5, drag: 1, ramp: RAMP.spark, r0: 2, r1: 1, life: 1.2, trail: .05, trailRamp: RAMP.smokeL }); }
    if (a.ah64 && a.hf <= 0 && a.hyd <= 0 && a.dur > 4) a.dur = 4;   // out of missiles and rockets: a few more gun runs, then home
    if (a.dur <= 0 && farpTurn(a)) return true;   // down to the refuelling point, then back for more
    if (a.hp <= 0 || a.dur <= 0) { a.st = 'out'; if (a.i === 0) { if (a.ah64) RADIO.say(AH64.call, a.hp <= 0 ? 'Gunfighter taking ZSU hits, breaking off! Kill those Shilkas!' : `Gunfighter flight egressing, ${(a.kills || 0)} confirmed. Hope they let us keep these.`, { col: '#b8e0ff', pri: 1 }); else RADIO.say('SNAKE 6', a.hp <= 0 ? 'Taking heavy ZSU fire, breaking off! Kill those Shilkas!' : `Winchester. Snake flight egressing, ${(a.kills || 0)} confirmed.`, { col: '#9ad0ff', pri: 1 }); } }
    return true;
  }
  a.ang = turnTo(a.ang, awayAng(a), 2 * dt); a.x += Math.cos(a.ang) * 260 * dt; a.y += Math.sin(a.ang) * 260 * dt;
  return a.x > -120;
}
// infantry who see a Hind call a Stinger team forward
function updStingerCalls(dt) {
  if (!feat('stingerCall')) return;
  for (const t of G.towers.filter(t => t.type === 'trench' && !t.lifted).concat(G.squads.filter(q => q.landed && !q.gone))) {
    t.stCd = (t.stCd || 0) - dt; if (t.stCd > 0) continue;
    const h = G.enemies.find(e => e.alive && e.type === 'hind' && e.vis !== false && dist(e.x, e.y, t.rx, t.ry) < 230);
    if (!h) continue;
    t.stCd = 45;
    const who = t.type === 'para' ? 'para' : null, msg = pick([`Hind ${placeName(h.x, h.y)}! Requesting Stinger team!`, 'Rotary wing overhead! Get a Stinger up here!']);
    if (who) paraSay(t, msg, { pri: 1 }); else tsay(t, msg, { gap: 0, pri: 1 });
    setTimeoutG(3, () => {
      if (t.type !== 'para' && !G.towers.includes(t)) return;
      for (let i = 0; i < 2; i++) t.soldiers.push({ x: (t.x || t.rx) + rand(-10, 10), y: (t.y || t.ry) + rand(-8, 8), alive: true, hp: 80, max: 80, deadT: 0, target: null, cd: 1, ang: 0, walk: 0, i: t.soldiers.length, tower: t, temp: 30, ox: i ? 18 : -18, oy: 14, stinger: 2, stCd: .5, noBlock: true });
      RADIO.say('SKYGUARD', 'Stinger team moving up. Weapons free on the Hind.', { col: '#90d0ff', pri: 1 });
    });
  }
}
// ---------------------------------------------------------------------------
// UNIT INFO CARDS
// ---------------------------------------------------------------------------
const ENEMY_INFO = {
  inf: { title: 'Motor Rifleman', weap: 'AK-74 rifle, RPG-7', weak: 'Anything. Trenches pin them in place.' },
  svd: { title: 'Sniper', weap: 'SVD Dragunov rifle, very long range', weak: 'Your sniper team, artillery, anything that reaches him. Men in buildings take less from him.' },
  brdm: { title: 'BRDM-2 scout car', weap: '14.5mm KPVT machine gun', weak: 'Small arms at range, Vulcans, mines' },
  bmp: { title: 'BMP-2 infantry fighting vehicle', weap: '30mm 2A42 cannon, Konkurs ATGM', weak: 'TOW, Bradleys, MLRS. Carries 2 riflemen' },
  t72: { title: 'T-72A main battle tank', weap: '125mm 2A46 gun, 7.62mm coaxial', weak: 'TOW, Dragon, Abrams, mines, A-10, Cobra' },
  t80: { title: 'T-80B main battle tank', weap: '125mm gun, gas-turbine engine', weak: 'Massed anti-tank fire, Abrams, mines' },
  shilka: { title: 'ZSU-23-4 Shilka', weap: 'Four 23mm cannon with radar fire control', weak: 'Halves A-10 and F-111 damage nearby, drives off Cobras and sweeps infantry in the open with cannon fire. Dug-in troops take less. Kill it first.' },
  hind: { title: 'Mi-24V Hind', weap: '12.7mm Gatling, 57mm rockets, Shturm ATGM', weak: 'Vulcans, Stingers, Gepards, Bradleys' },
  vdv: { title: 'VDV paratrooper', weap: 'AKS-74, RPG-16', weak: 'Air Defence while descending; any blocker on the ground' },
  boss: { title: 'Guards command T-80', weap: '125mm gun (suppresses positions)', weak: 'Cannot be blocked. Abrams, mines, A-10, Cobras. Smoke makes it miss.' },
};
function enemyCard(e) {
  const I = ENEMY_INFO[e.svd ? 'svd' : e.type], D = e.def, st = [];
  if (e.para) st.push('Descending under canopy'); if (e.stopped) st.push('Pinned by blocker'); if (e.slowT > 0) st.push('Slowed'); if (e.aura && e.type !== 'shilka') st.push('Under Shilka cover');
  if (G.smokes.some(s => dist(s.x, s.y, e.x, e.y) < s.r)) st.push('In smoke');
  return { title: I.title, sub: e.unit.unit, lines: [`HP ${Math.ceil(Math.max(0, e.hp))} / ${e.max}  ·  armour ${ARM_NAMES[e.arm]}  ·  speed ${Math.round(e.cs)}`, `${e.unit.id}  ·  commander ${e.unit.cmd}`, `Weapons: ${I.weap}`, `Blockable: ${D.block === 'yes' ? 'yes' : D.block === 'at' ? 'only by Dragon teams' : 'no'}  ·  ${D.lives ? `breach costs ${plu(D.lives, 'life', 'lives')}` : 'never crosses your line'}`].concat(st.length ? ['Status: ' + st.join(', ')] : []), desc: 'Counter: ' + I.weak };
}
function squadCard(q) {
  const live = q.soldiers.filter(s => !s.away);
  const name = q.type === 'para' ? (q.call || 'ALL AMERICAN 2-6') : towerCall(q), unit = q.crew ? q.crew + ' (dismounted)' : q.type === 'para' ? 'Company C, 1st Battalion, 505th Parachute Infantry, 82nd Airborne Division' : (q.unit || natoUnit(q));
  const rows = live.map((s, i) => `${s.name || (s.name = pick(NATO_NAMES))}${s.organic ? ` (Stinger gunner, ${plu(s.stinger, 'missile')})` : s.temp ? (s.stinger !== undefined ? ' (Stinger team)' : s.gb ? ' (British Army)' : ' (reinforcement)') : ''}: ${s.alive ? Math.ceil(s.hp) + '/' + s.max + ' HP' : 'down, returns in ' + Math.max(0, Math.ceil(s.deadT)) + 's'}`);
  const away = q.soldiers.filter(s => s.away).length;
  return { title: name, sub: unit, lines: rows.concat(away ? [`${away} wounded away with Dustoff`] : []).concat(q.boost ? [`Resupplied: ${RESUP_W[q.boost.w][0]} (${Math.ceil(q.boost.t)}s)`] : []), desc: q.type === 'para' ? (q.quietT > 2 ? 'Nothing moving here. Calling a Black Hawk to move to the fight.' : 'Stays for the rest of the mission. If the fighting is elsewhere they call a UH-60 to move them.') : `Rifles ${q.st.dmg} dmg / ${q.st.rate}s  ·  ${plu(q.kills || 0, 'kill')}` };
}
function airCard(a) {
  const k = a.id || (a.k === 'huey' && a.med ? 'dustoff' : a.k), I = AIR_ID[k] || [a.k, ''];
  if (a.k === 'ramx') return { title: I[0], sub: I[1], lines: [a.st === 'out' ? 'Going home' : 'Hunting'], desc: 'Not on any radar. Nothing you have can lock on to it.' };
  if (a.k === 'tu160') return { title: I[0], sub: I[1], lines: ['Flying over', 'HP unknown'], desc: 'Too high and too fast for anything you have. It does not attack.' };
  if (a.k === 'tu22m') return { title: I[0], sub: I[1], lines: [a.down ? 'Shot down, crashing' : `HP ${Math.ceil(Math.max(0, a.hp))} / ${a.max}  ·  ${a.st === 'out' ? 'going home' : a.sea ? 'missile attack on a ship' : 'low-level bombing run'}`], desc: a.st === 'out' ? 'Its attack is over.' : 'Turns back when it has lost half its strength on the way in. Air Defence, HAWK and fighters can all do it.' };
  if (a.isPlane && a.k !== 'an12') return { title: I[0], sub: I[1], lines: [a.down ? 'Shot down, crashing' : `HP ${Math.ceil(Math.max(0, a.hp))} / ${a.max}  ·  ${a.k === 'su25' ? 'rocket and cannon attack run' : 'fast bombing run'} on ${a.tgt && G.towers.includes(a.tgt) ? towerCall(a.tgt) : 'your positions'}`], desc: 'Air Defence along its path will engage it, and your infantry will call F-15s.' };
  if (a.k === 'an12') return { title: 'An-12BK "Cub"', sub: 'Soviet Military Transport Aviation, carrying a VDV stick', lines: [a.down ? 'Shot down, crashing' : `HP ${Math.ceil(Math.max(0, a.hp))} / ${a.max}  ·  ${plu(a.n - a.dropped, 'paratrooper')} aboard`], desc: 'Air Defence positions it flies over will engage it. Shoot it down before the drop.' };
  const apDo = a.st === 'hover' ? `Hovering over ${a.q ? unitLabel(a.q) : 'the infantry'}, ${Math.max(0, Math.ceil(a.dur || 0))}s left on station` : a.st === 'in' ? 'Inbound to the infantry' : 'Heading home', nk = n => `${n || 0} kill${n === 1 ? '' : 's'}`;
  const doing = { harrier: a.st === 'deck' ? (a.sorties > 0 ? 'On deck, rearming' : 'On deck, out of Rockeyes') : a.st === 'lift' ? 'Lifting off vertically' : a.st === 'go' ? 'Attack run with Rockeye cluster bombs' : 'Returning to the ship', ch53: a.st === 'deck' ? 'On deck' : a.st === 'drop' ? 'Landing Marines' : a.st === 'back' || a.st === 'land' ? 'Returning to the ship' : 'Carrying Marines ashore', ah64: apDo, mh6: a.loaded ? `Extracting the Green Light team, ${a.loaded} aboard` : 'Flying in to extract the Green Light team', uh60: 'Air-mobile lift: moving a paratroop squad to the fight', a10: 'Gun run with the GAU-8 30mm cannon', f111: 'Low-level cluster-bomb attack', c130: 'Dropping paratroopers', huey: { resup: 'Ammunition and weapons resupply', ammo: 'Ammunition resupply', eng: 'Bringing in a repair team', troops: 'Bringing in a fire team' }[a.mission], dustoff: 'Casualty evacuation', apache: `Hovering in a battle position, ${Math.max(0, Math.ceil(a.dur || 0))}s left on station`, chinook: 'Sling-load lift of a position', f19: 'Stealth laser-guided bombing run', f15: `Hunting Hinds and enemy jets · ${plu(a.msl ?? 0, 'missile')} left · ${nk(a.kills)}`, b52: 'Arc Light carpet-bombing run from 30,000 feet', b1: 'Delivering a B61 tactical nuclear weapon', ac130: `Left-hand orbit, firing into the target circle${a.dur ? ` · ${Math.ceil(a.dur)}s left` : ''}`, an12: 'Paratroop drop behind our line',
    sr71: 'Photographing the whole sector at Mach 3', tr1: 'Mapping enemy vehicles by radar from 70,000 feet', e3: 'On station, watching for Soviet aircraft', flareship: 'Lighting up the battlefield', c141: 'Dropping paratroopers', snipdrop: 'Flying a sniper team to its hide', civevac: 'Flying villagers to safety' }[k];
  if (a.k === 'gazelle') return { title: I[0], sub: I[1], lines: [a.st === 'hover' ? (a.wire ? 'Popped up, guiding a HOT missile' : 'Hovering behind the trees') : a.st === 'in' ? 'Flying in low' : 'Heading home', `HOT ${a.hot} left · ${nk(a.kills)}`], desc: 'Works on its own. Shilkas and SAMs drive it away.' };
  if (a.k === 'lynx') return lynxCard(a);
  if (a.k === 'kiowa') return kiowaCard(a, I);
  if (a.k === 'cf18') return { title: I[0], sub: I[1], lines: [a.fired ? 'Off target, climbing away' : 'Rocket and gun pass on the column', nk(a.kills)], desc: 'Works on its own. SAMs with the column will engage it.' };
  return { title: I[0], sub: I[1], lines: (doing ? [doing] : []).concat(a.k === 'apache' ? [a.ah64 ? `Hellfire ${a.hf} · Hydra ${a.hyd} · 30mm · ${nk(a.kills)}` : `TOW AT 280 · 20mm cannon · ${nk(a.kills)}`] : doorArmed(a) ? [`M60 in each door · ${nk(a.kills)}`] : []), desc: a.k === 'an12' ? 'Out of reach for most of your guns. Shoot the paratroopers instead.' : '' };
}

// ---------------------------------------------------------------------------
// AN-12 SHOOT-DOWNS: air defence engages transports that stray into range
// ---------------------------------------------------------------------------
function planeAA(a, dt) {
  if (a.x < -60 || a.x > WW + 60 || a.y < -60 || a.y > WH + 60) return;
  if (a.hp < a.max * .6 && Math.random() < dt * 30) FX.blob(a.x - a.ux * 20 + rand(-4, 4), a.y - a.uy * 20 + rand(-4, 4), a.hp < a.max * .3 ? RAMP.smoke : RAMP.smokeL, 2, rand(4, 7), rand(1.5, 2.5), { vx: -a.ux * 30, vy: -a.uy * 30, a: .8 });
  if (a.hp < a.max * .3 && Math.random() < dt * 20) FX.blob(a.x - a.ux * 16, a.y - a.uy * 16, RAMP.fire, 2, 1, .2);
  for (const t of G.towers) {
    if (t.lifted || t.st.hawk /* the HAWK looks after itself: updHawk */ || !(t.type === 'aa' || (t.type === 'th' && t.branch === 'B'))) continue;
    const R = airReach(rg(t, t.st.range)) + 20; if (dist(t.x, t.y, a.x, a.y) > R) continue;
    t.pcd = (t.pcd || 0) - dt * supRate(t); if (t.pcd > 0) continue;
    if (!a.engaged) { a.engaged = true; tsay(t, a.k === 'tu95' ? pick(['The Bear is in range! Everything we have, engage!', 'Big four-engine bomber overhead! Hosing it!']) : a.k === 'an12' ? pick(['Big transport overhead! Engaging!', 'Cub in range, weapons free!', 'Four-engine job, low and slow. Hosing it!']) : pick(['Jet in range, engaging!', 'Fast mover overhead, weapons free!']), { gap: 0, pri: 1 }); }
    LASTBY = t;
    if (t.st.stinger) {
      t.pcd = t.st.reload + carry(t.pcd, dt); const ang = Math.atan2(a.y - t.y, a.x - t.x);
      G.proj.push({ k: 'missile', x: t.x, y: t.y - 8, ang: ang - .5, spd: 120, acc: 900, max: 620, turn: 6, tg: a, dmg: t.st.dmg, type: 'AP', life: 3.5, light: true, owner: t });
      FX.blob(t.x, t.y - 8, RAMP.smokeL, 2, 6, 1.2, { a: .8 }); AU.missile(t.x, 'stinger');
    } else {
      t.pcd = (t.st.rate || .2) / (t.st.gepard ? 2 : 1) + carry(t.pcd, dt); if (t.st.gepard) t.gb = -(t.gb || 1); const [mx, my] = gunMuzzle(t, t.st.gepard ? (t.gb > 0 ? 0 : 1) : Math.floor(G.t * 45)); const ex = a.x + rand(-14, 14), ey = a.y + rand(-8, 8);
      t.ang = turnTo(t.ang, Math.atan2(a.y - t.y, a.x - t.x), 1);
      FX.tracer(mx, my, ex, ey, t.st.gepard ? trNB() : trN()); FX.muzzle(mx, my, t.ang, .5);
      if (Math.random() < .3) FX.add({ k: 'sp', x: ex, y: ey, vx: rand(-80, 80), vy: rand(-80, 80), vz: rand(20, 60), drag: 4, life: .15, ramp: RAMP.spark });
      hurtPlane(a, t.st.dmg * (t.st.gepard ? .65 : 1)); if (t.st.gepard) AU.gunRun(t.id, t.x, 'gepard', { gain: .65, hold: .24 }); else AU.buzzOn(t.id, t.x);
    }
    LASTBY = null; if (a.down) return;
  }
}
function hurtPlane(a, amt) {
  if (a.down || GHOST[a.k]) return;   // nothing hurts the stealth fighter (07zz_ramx.js) or the Blackjack (07zzp_backfire.js)
  if (a.k === 'tu22m' && LASTBY && LASTBY.strike && LASTBY.strike.k === 'f15') amt *= BACKFIRE.f15; if (a.k === 'tu95' && LASTBY && LASTBY.strike && LASTBY.strike.k === 'f15') amt *= BEAR.f15; // a few air-to-air missiles will not bring down a four-engine strategic bomber
  statDamage(LASTBY, a.k, Math.min(a.hp, amt)); a.hp -= amt; a.hitT = .06;
  if (a.hp > 0) return;
  planeBreakUp(a); pilotEject(a);
  const bty = a.k === 'an12' ? 60 : a.k === 'tu95' ? BEAR.bounty : SOVJET[a.k] ? SOVJET[a.k].bounty : 50; G.supply += bty; G.kills++; G.killsBy[a.k] = (G.killsBy[a.k] || 0) + 1;
  if (LASTBY) { const o = LASTBY.strike || LASTBY; o.kills = (o.kills || 0) + 1; const z = o.dz; if (z) { z.kills = (z.kills || 0) + 1; rosterCheck(z); } }
  sasDown(a);
  floater(a.x, a.y - 30, `+${bty}  ${PLANE_NAME[a.k].toUpperCase()} DOWN`, '#ffd84a', 2, 24);
  FX.explode(a.x, a.y, 1.2, { air: true, z: 0, metal: true, noCrater: true });
  if (a.k === 'tu95') return; // updBear makes the call
  if (a.k !== 'an12') { { const F = LASTBY && LASTBY.strike && LASTBY.strike.k === 'f15' ? LASTBY.strike : null, nm = (PLANE_NAME[a.k] || 'jet').split(' ').pop(); RADIO.say(F ? F.cs || 'EAGLE FLIGHT' : 'SKYGUARD', pick(F && F.spr === 'phantom' ? [`Splash one ${nm}! Good shooting.`, 'He is going in. Jolly good.', `${nm} down, burning in the trees.`] : [`Splash one ${nm}!`, 'Enemy jet going down in flames!', 'Got him! He is burning!']), { col: F ? F.ccol || '#9ad0ff' : '#90d0ff', pri: 2 }); } return; }
  if (a.stick) checkStick(a.stick); // the rest of the stick went down with the aircraft
  const left = a.n - a.dropped;
  RADIO.say('SKYGUARD', pick(['Splash one Cub! She is going down!', 'Transport is burning and losing height. Good kill!', 'Got the An-12! Scratch one stick of paratroopers.']) + (left > 0 ? ` ${left === 1 ? 'One paratrooper never made' : left + ' paratroopers never made'} it out.` : ''), { col: '#90d0ff', pri: 2 });
  HINTS.add('an12');
}
// how an aircraft comes apart when it is shot down (shared by enemy jets and, since 1 Dec, our E-3 Sentry)
function planeBreakUp(a) {
  a.down = true; a.alive = false; a.fall = 0; a.roll = 0;
  // four ways down:
  //  wing   one wing torn off: the wreck rolls and spins towards the missing side
  //  wings  both wings gone: the fuselage drops like a dart, plummeting almost straight in
  //  tail   tail shot away: the nose drops and it flips end over end
  //  tumble an uncontrolled tumble
  const art = SPR.art[a.spr] || SPR.art[a.k], U = airUp(a), Wo = art ? art.width - 2 * ((art.in || [0])[0]) : 0, W = wingCut(a.k, U, Wo), sg = () => Math.random() < .5 ? -1 : 1; let r = Math.random(); const O = (art && art.in || [0])[0];   // where the old sprite's left edge is in the picture
  a.pieces = []; a.dur = 2.2; a.pitch = 0; a.pitchV = 0;
  if (a.k === 'e3' && art && r < .28) {   /* the Sentry's own ending: the rotodome tears off its struts and tumbles away, and the airframe goes out of control */
    const Wd = art.width, c = Math.cos(a.ang), sn = Math.sin(a.ang), at = v => (v - Wo / 2) * U + Wd / 2, rc = { x0: at(17), x1: at(35), y0: -9 * U, y1: 9 * U }, cx = (at(26) - Wd / 2) * 2;
    a.mode = 'dome'; a.domeOff = true; a.spin = sg() * rand(.7, 1.1); a.rollV = sg() * rand(2, 3); a.dur = 3;
    a.pieces.push({ rc, x: a.x + c * cx, y: a.y + sn * cx, ang: a.ang, vx: c * a.spd * .2 - sn * 40 * sg(), vy: sn * a.spd * .2 + c * 40, spin: sg() * rand(6, 10), t: 0, root: [cx, 0] });
  } else if (a.k === 'e3') r = (r - .28) / .72;   /* the usual endings share the rest */
  if (a.mode === 'dome') { /* done above */ }
  else if (art && W && r < .62) {
    const Wd = art.width, Hd = art.height, c = Math.cos(a.ang), sn = Math.sin(a.ang);
    const piece = (rc, kick) => { const cx = ((rc.x0 + rc.x1) / 2 - Wd / 2) * 2, cy = ((rc.y0 + rc.y1) / 2) * 2; a.pieces.push({ rc, x: a.x + c * cx - sn * cy, y: a.y + sn * cx + c * cy, ang: a.ang, vx: c * a.spd * .5 + kick[0], vy: sn * a.spd * .5 + kick[1], spin: sg() * rand(5, 9), t: 0, root: [cx, cy] }); };
    const wingRc = s => ({ x0: W.x0 + O, x1: W.x1 + O, y0: s > 0 ? W.hw : -Hd / 2, y1: s > 0 ? Hd / 2 : -W.hw });
    if (r < .24) { const s = sg(); a.mode = 'wing'; a.side = s; a.spin = s * rand(1.4, 2); a.rollV = s * rand(4, 6); piece(wingRc(s), [-sn * s * 70, c * s * 70]); }
    else if (r < .42) { a.mode = 'wings'; a.dur = 1.5; a.spin = sg() * rand(.3, .6); a.rollV = sg() * rand(7, 10); for (const s of [-1, 1]) piece(wingRc(s), [-sn * s * 90, c * s * 90]); }
    else { a.mode = 'tail'; a.spin = sg() * rand(.5, 1); a.rollV = sg() * rand(1, 2); a.pitchV = rand(4, 6.5); const tx = W.tail || Math.round((Wo * (a.k === 'an12' ? .22 : .26) - Wo / 2) * U + Wo / 2);   // the Sentry's wings and tail break clear of its rotodome
      piece({ x0: 0, x1: tx + O, y0: -Hd / 2, y1: Hd / 2 }, [-c * a.spd * .45, -sn * a.spd * .45]); }
  } else { a.mode = 'tumble'; a.spin = sg() * rand(.8, 1.4); a.rollV = sg() * rand(2.5, 4); }
  a.wing = a.pieces[0];
}
/* the cuts were measured in pixels from the old sprite's left edge, on aircraft drawn smaller: about its middle, by as much as it has grown */
const wingCut = (k, U, w) => { const C = WINGCUT[k], at = v => (v - w / 2) * U + w / 2; return C && { x0: at(C.x0), x1: at(C.x1), hw: C.hw * U, tail: C.tail ? at(C.tail) : 0 }; };
const WINGCUT = { e3: { x0: 22, x1: 53, hw: 9, tail: 13 }, an12: { x0: 26, x1: 46, hw: 4 }, su25: { x0: 13, x1: 28, hw: 6 }, mig23: { x0: 10, x1: 29, hw: 4 }, su22: { x0: 10, x1: 30, hw: 4 } };
// a crashing aircraft (or a torn-off wing) hits whatever is under it: towers, our soldiers and theirs.
// w scales it: 1 a jet, 1.6 an An-12, 2.4 the Bear, ~.7 a helicopter, .35 a wing or tail section
function crashImpact(x, y, w = 1) {
  const r = 46 + 26 * w, prev = LASTBY; LASTBY = null;
  for (const t of G.towers.slice()) { const d = dist(t.x, t.y, x, y); if (d < r + 20) { damageTower(t, 80 * w * (1 - .5 * Math.min(1, d / (r + 20))), 'crash'); if (G.towers.includes(t) && w >= .6) tsay(t, pick(['That jet just came down on top of us!', 'Burning wreckage all over the position!', 'Aircraft crashed into the position! We have damage!']), { k: 'crash', gap: 6, pri: 2 }); } }
  hurtFriendly(x, y, r, 70 * w);
  for (const e of G.enemies) { if (!e.alive || e.air) continue; const d = dist(e.x, e.y, x, y); if (d < r + e.r * .5) hurt(e, 160 * w * (1 - .5 * Math.min(1, d / r)), 'HE', 'crash'); }
  LASTBY = prev;
}
function updPlaneCrash(a, dt) {   // a.lost: one of ours, steered clear of the positions by its pilot, so it hurts nobody
  a.fall += dt; a.spin *= 1 + dt * .5; a.ang += a.spin * dt; a.roll = (a.roll || 0) + (a.rollV || 0) * dt; if (a.rollV) a.rollV *= 1 + dt * .4; a.pitch = (a.pitch || 0) + (a.pitchV || 0) * dt;
  const sp = a.mode === 'wings' ? a.spd * Math.max(0, 1 - a.fall * 1.3) : a.mode === 'tail' ? a.spd * Math.max(.1, 1 - a.fall * .6) : a.spd * (1 - a.fall * .25);
  const c = Math.cos(a.ang), sn = Math.sin(a.ang);
  for (const P of a.pieces || []) {
    P.t += dt; P.x += P.vx * dt; P.y += P.vy * dt; P.vx *= 1 - dt * .9; P.vy *= 1 - dt * .9; P.ang += P.spin * dt;
    if (Math.random() < dt * 14) FX.blob(P.x, P.y, RAMP.smokeL, 1.5, rand(3, 5), rand(1, 1.6), { a: .6 });
    if (P.t > 1.9 && !P.done) { P.done = true; if (!a.lost) crashImpact(P.x, P.y, .35); FX.explode(P.x, P.y, .9, { metal: true }); FX.debris(P.x, P.y, 8, { pow: .9 }); FX.scorch(P.x, P.y, 12); }
    // fire streaming from where it tore away
    const fx = P.root[0] * (a.mode === 'tail' ? Math.cos(a.pitch) : 1), fl = P.root[1] * .5 * Math.cos(a.roll), rx = a.x + c * fx - sn * fl, ry = a.y + sn * fx + c * fl;
    if (Math.random() < dt * 45) FX.blob(rx + rand(-3, 3), ry + rand(-3, 3), RAMP.fire, rand(1.5, 3), 1, rand(.2, .35));
    if (Math.random() < dt * 30) FX.blob(rx, ry, RAMP.smoke, 2, rand(5, 8), rand(1.6, 2.6), { a: .8 });
  }
  a.x += Math.cos(a.ang) * sp * dt; a.y += Math.sin(a.ang) * sp * dt;
  if (Math.random() < dt * 40) FX.blob(a.x + rand(-6, 6), a.y + rand(-6, 6), RAMP.smoke, 2, rand(6, 10), rand(2, 3.5), { vx: rand(-10, 10), vy: rand(-10, 10), a: .85 });
  if (Math.random() < dt * 30) FX.blob(a.x + rand(-8, 8), a.y + rand(-5, 5), RAMP.fire, rand(1.5, 3), 1, rand(.2, .4));
  if (Math.random() < dt * 25) FX.light(a.x, a.y, 50, .1, 'warm', .7);
  if (a.fall < (a.dur || 2.2)) return true;
  if (!a.lost) crashImpact(a.x, a.y, a.k === 'tu95' ? 2.4 : a.k === 'tu22m' ? 2 : a.k === 'e3' ? 2 : a.k === 'an12' ? 1.6 : 1);
  FX.explode(a.x, a.y, 2.6, { metal: true }); FX.scorch(a.x, a.y, 30); FX.debris(a.x, a.y, 26, { pow: 1.6, burnP: .7 });
  setTimeoutG(.25, () => FX.explode(a.x + rand(-30, 30), a.y + rand(-20, 20), 1.6));
  TF.ignite(a.x, a.y, 1.6); G.shake = Math.min(24, G.shake + 16);
  G.wrecks.push({ x: a.x, y: a.y, ang: a.ang, set: planeRuin(a), t: 0, big: 2.2 });
  return false;
}
HINT_TXT.an12 = ['Transport shot down', 'Any paratroopers still aboard went down with it. An-12s fly straight to the drop zone, so air defence under that line can catch the next one too.'];
HINT_TXT.vdvDrop = ['Paratroopers behind you', 'Air Defence can shoot paratroopers under their canopies, and can bring down the An-12 itself if it flies over them. On the ground they head for the exit, so keep a blocker near it.'];

HINT_TXT.multikill = ['Strike bonus', 'Killing three or more enemies with one strike (a salvo, a bomb run, a gun run or a minefield) pays bonus supply. The more you catch at once, the bigger the bonus, so hit them when they bunch up.'];

// ---------------------------------------------------------------------------
// HIND: Yak-B gun runs on infantry, S-5 rocket salvoes on positions,
// Shturm ATGMs at vehicles, and landing a squad of motor riflemen.
// ---------------------------------------------------------------------------
function friendlySoldiers() { const o = []; for (const q of G.towers.concat(sqAll())) { if (q.lifted) continue; for (const so of q.soldiers) if (so.alive && !so.away && !(so.z > 0)) o.push(so); } return o; }
function hurtFriendly(x, y, r, dmg) { opBlast(x, y, r, dmg); snipBlast(x, y, r, dmg); lynxBlast(x, y, r, dmg); howBlast(x, y, r, dmg); opaBlast(x, y, r, dmg); for (const so of friendlySoldiers()) { const d = dist(so.x, so.y, x, y); if (d < r) { so.hp -= dmg * (1 - .5 * d / r) * garCover(so); if (so.hp <= 0) killSoldier(so); } } for (const j of G.jeeps || []) if (j.alive && dist(j.x, j.y, x, y) < r + 6) { j.hp -= dmg * 1.5; if (j.hp <= 0) killJeep(j); }
  for (const en of G.engs || []) if (en.alive && !en.gone && dist(en.x, en.y, x, y) < r) zsuHit({ k: 'eng', u: en }, dmg * (1 - .5 * dist(en.x, en.y, x, y) / r)); }   // repair teams out on the road are caught by blasts too
function suppressTower(t, s, why, dmg = s * 10.5) {
  damageTower(t, dmg); if (!G.towers.includes(t)) return;
  const was = t.supT > 0; t.supT = Math.max(t.supT || 0, s);
  if (!was) { floater(t.x, t.y - 30, 'SUPPRESSED', '#ff6a4a', 1.6, 18); if (why) tsay(t, why, { k: 'hsup', gap: 8, pri: 1 }); else CHAT.suppressed(t); }
}
const SHTURM_R = 330;   /* the Hind's missile: 5 km, longer than the TOW's 3.75 (30 Dec; it was 280) */
function updHind(e, dt) {
  const hy = e.y - e.z;
  e.gunCd = (e.gunCd ?? rand(1.5, 2.5)) - dt; e.rkCd = (e.rkCd ?? rand(3, 6)) - dt; e.atCd = (e.atCd ?? rand(4, 8)) - dt;
  // nose gun on troops in the open
  if (e.gunCd <= 0) {
    let tg = null, bd = 160; for (const so of friendlySoldiers()) { const d = dist(so.x, so.y, e.x, e.y); if (d < bd) { bd = d; tg = so; } }
    for (const j of G.jeeps || []) if (j.alive) { const d = dist(j.x, j.y, e.x, e.y) * .8; if (d < bd) { bd = d; tg = j; } } // a jeep in the open is a juicy target
    if (tg) {
      e.gunCd = rand(2.4, 3.2); e.tang = Math.atan2(tg.y - hy, tg.x - e.x);
      for (let k = 0; k < 6; k++) setTimeoutG(k * .07, () => { if (!e.alive) return; const [mx, my] = heliGun(e), ex = tg.x + rand(-8, 8), ey = tg.y + rand(-6, 6); FX.tracer(mx, my, ex, ey, trS()); FX.puffDust(ex, ey, 1, .5); if (k % 2) FX.muzzle(mx, my, Math.atan2(ey - my, ex - mx), .5, false); });
      if (tg.type === 'jeep') { tg.hp -= 45; tg.underFire = G.t; if (tg.hp <= 0 && tg.alive) killJeep(tg); else RADIO.say(CALLNAME.jeep + ' ' + tg.num, 'Hind is strafing us! Floor it!', { col: CALLCOL.jeep, key: 'jhind' + tg.id, gap: 15, pri: 1 }); } else hurtFriendly(tg.x, tg.y, 16, 26); AU.gunBurst(e.x, 'yakb', .45, { gain: .9 });
      if (Math.random() < .3) RADIO.pick('cmd', [`Hind strafing our infantry ${placeName(tg.x, tg.y)}!`, 'Taking fire from the Hind! Get your heads down!'], { key: 'hindgun', gap: 25, pri: 0 });
    } else e.gunCd = .5;
  }
  // rocket salvo on the nearest position
  if (e.rkCd <= 0 && LV < 4) e.rkCd = 99;
  if (e.atCd <= 0 && LV < 5) e.atCd = 99;
  if (e.rkCd <= 0) {
    const pt = e.pack && e.pack.P.tg, t = (pt && dist(pt.x, pt.y, e.x, e.y) < 220 && (pt.o !== G.opa || !G.opa.dead)) ? { x: pt.x, y: pt.y, o: pt.o } : sovPick(G.towers.filter(t => !t.lifted && dist(t.x, t.y, e.x, e.y) < 220), { cls: 'air', x: e.x, y: e.y, r: 220, dmg: 30 });
    if (t) { e.rkCd = rand(7, 10); if (G.towers.includes(t)) sovMark(t, 30, 2); const salvo = { hit: false, t }; for (let i = 0; i < 6; i++) G.proj.push({ k: 'hrocket', x0: e.x + rand(-6, 6), y0: e.y, z0: e.z, x1: t.x + rand(-34, 34), y1: t.y + rand(-26, 26), t: -i * .09, T: .55, x: e.x, y: e.y, z: e.z, tt: 0, salvo }); AU.missile(e.x); AU.missile(e.x); }
    else e.rkCd = 1;
  }
  // Shturm ATGM at a vehicle position
  if (e.atCd <= 0) {
    const jt = (G.jeeps || []).find(j => j.alive && dist(j.x, j.y, e.x, e.y) < SHTURM_R - 20 && Math.random() < .5);
    const t = jt || sovPick(G.towers.filter(t => !t.lifted && t.type !== 'trench' && !(t.type === 'aa' && t.branch === 'A') && dist(t.x, t.y, e.x, e.y) < SHTURM_R), { cls: 'atgm', x: e.x, y: e.y, r: SHTURM_R, dmg: 24 });
    if (t) {
      e.atCd = rand(10, 14); const ang = Math.atan2(t.y - hy, t.x - e.x);
      G.proj.push({ k: 'shturm', x: e.x, y: hy, ang, spd: 90, acc: 260, max: 300, turn: 2.5, tw: t, life: 5, air: true }); if (t.type !== 'jeep') sovMark(t, 24, 4);
      FX.blob(e.x, hy, RAMP.smokeL, 2, 6, 1.2, { a: .8 }); AU.missile(e.x, 'shturm');
      if (t.type === 'jeep') RADIO.say(CALLNAME.jeep + ' ' + t.num, 'Missile launch on us! Jink, jink!', { col: CALLCOL.jeep, key: 'jatgm' + t.id, gap: 10, pri: 1 });
      else if (canSmoke(t) && (t.smokeCd || 0) <= 0 && !smokeCovers(t)) popSmoke(t, true);
      else tsay(t, pick(['Missile launch from the Hind! Incoming!', 'ATGM inbound, brace!']), { k: 'atgm', gap: 10, pri: 1 });
    } else e.atCd = 1;
  }
  // air assault: hover low, put a squad on the road, lift off again
  const D = e.drop;
  if (D && D.t >= -.5 && D.k >= D.n && D.t > 1.6 + D.n * .22) { e.zt = Math.min(34, (e.zt ?? 34) + dt * 18); return false; }
  if (D && D.t < 0) safeDrop(e, dt);   /* not under air defence, if there is another stretch (24 Dec) */
  if (D && e.d >= D.at) {
    if (D.t < 0) { D.t = 0; RADIO.say('scout', `Hind is landing troops ${placeName(e.x, e.y)}!`, { col: '#ff8a6a', pri: 1, key: 'hinddrop', gap: 8 }); HINTS.add('hindDrop'); }
    D.t += dt; e.zt = Math.max(9, 34 - D.t * 22);
    if (Math.random() < dt * 25) FX.puffDust(e.x + rand(-26, 26), e.y + rand(-18, 18), 1, 1.2);
    if (D.t > 1.4 && D.k < D.n && (D.dt -= dt) <= 0) {
      D.dt = .22; D.k++;
      const s = spawnEnemy('inf', e.path, Math.max(0, e.d - 4 - D.k * 3), clamp(rand(-8, 8), -9, 9)); s.x = e.x + rand(-6, 6); s.y = e.y + rand(-4, 4); FX.puffDust(s.x, s.y, 2, .6);
    }
    if (D.k >= D.n && D.t > 1.6 + D.n * .22) { D.t = 99; }
    return true;
  }
  return false;
}
function updHRocket(p, dt) {
  p.t += dt; if (p.t < 0) return true;
  const f = Math.min(1, p.t / p.T); p.x = lerp(p.x0, p.x1, f); p.y = lerp(p.y0, p.y1, f); p.z = p.z0 * (1 - f);
  p.tt -= dt; if (p.tt <= 0) { p.tt = .02; FX.blob(p.x, p.y, RAMP.smokeL, 1, rand(2, 4), rand(.7, 1.2), { z: p.z, a: .7 }); }
  if (f < 1) return true;
  FX.explode(p.x, p.y, p.bomb ? 1.05 : .65); hurtFriendly(p.x, p.y, p.bomb ? 34 : 26, p.bomb ? 34 : 22);
  if (p.heavyBomb) { bfBombHit(p); return false; }
  const t = p.salvo.t && p.salvo.t.o && G.towers.includes(p.salvo.t.o) ? p.salvo.t.o : p.salvo.t; if (p.salvo.t && p.salvo.t.o && p.salvo.t.o.type === 'jeep' && dist(p.x, p.y, t.x, t.y) < 30 && t.alive) { t.hp -= 30; t.underFire = G.t; if (t.hp <= 0) killJeep(t); }
  if (!p.salvo.hit && G.towers.includes(t) && dist(p.x, p.y, t.x, t.y) < 44) { p.salvo.hit = true; suppressTower(t, 2.4 * warnAir(), pick(['Rockets! We are pinned down!', 'Rockets on our position, crews are under cover!'])); }
  return false;
}
function updShturm(p, dt) {
  const t = p.tw; p.life -= dt; p.spd = Math.min(p.max, p.spd + p.acc * dt);
  if (t.type === 'jeep') { if (!t.alive) { p.tw = { x: t.x, y: t.y, type: 'gone' }; } else { p.ang = turnTo(p.ang, Math.atan2(t.y - p.y, t.x - p.x), p.turn * dt); p.x += Math.cos(p.ang) * p.spd * dt; p.y += Math.sin(p.ang) * p.spd * dt; p.tt = (p.tt || 0) - dt; if (p.tt <= 0) { p.tt = .02; FX.blob(p.x, p.y, RAMP.smokeL, 1, rand(2, 4), rand(.8, 1.3), { a: .7 }); } if (dist(p.x, p.y, t.x, t.y) < 8 || p.life <= 0) { FX.explode(p.x, p.y, .9, { metal: true }); if (p.life > 0 && Math.random() < (dist(t.x, t.y, t.tx, t.ty) > 8 ? .55 : .9)) { t.hp -= 240; if (t.hp <= 0) killJeep(t); } return false; } return true; } }
  const blind = G.towers.includes(t) && smokeCovers(t);
  const tx = blind ? (p.mx ?? (p.mx = t.x + rand(-60, 60))) : t.x, ty = blind ? (p.my ?? (p.my = t.y + rand(-50, 50))) : t.y - 4;
  p.ang = turnTo(p.ang, Math.atan2(ty - p.y, tx - p.x), p.turn * dt);
  p.x += Math.cos(p.ang) * p.spd * dt; p.y += Math.sin(p.ang) * p.spd * dt;
  p.tt = (p.tt || 0) - dt; if (p.tt <= 0) { p.tt = .02; FX.blob(p.x, p.y, RAMP.smokeL, 1, rand(2, 4), rand(.8, 1.3), { a: .7 }); FX.light(p.x, p.y, 22, .05, 'hot', .6); }
  if (dist(p.x, p.y, tx, ty) < 8 || p.life <= 0) {
    FX.explode(p.x, p.y, 1, { metal: !blind });
    if (!blind && G.towers.includes(t) && dist(p.x, p.y, t.x, t.y) < 20) { suppressTower(t, 4.5 * (p.air ? warnAir() : 1), pick(['ATGM hit! We are hit, crew is shaken!', 'Missile hit the vehicle, we are out of action for a moment!']), 24 * (p.air ? warnAir() : 1)); G.shake = Math.min(14, G.shake + 5); }
    else if (blind) tsay(t, pick(['Missile went wide in the smoke!', 'Their ATGM lost us in the smoke!']), { k: 'sm3', gap: 10, pri: 1 });
    return false;
  }
  return true;
}
HINT_TXT.hindDrop = ['Air assault', 'This Hind is landing riflemen on the road, past your forward positions. While it hovers low to let them out, everything on the ground can shoot it, not only air defence. Keep a trench near the exit to stop the men.'];
HINT_TXT.noAA = ['Hinds inbound', 'Hinds fly over trenches, strafe your infantry, rocket your positions and fire missiles at your vehicles. Build Air Defence on their route; smoke spoils their missiles.'];
ENEMY_INFO.hind.weak = 'Vulcans, Stingers, Gepards, Bradleys. Smoke spoils its missiles. Some carry 4–6 riflemen to land behind your line: while it sets them down, everything on the ground can hit it.';

// ---------------------------------------------------------------------------
// CLAYMORES: M18A1 directional mines laid beside the road at the rally point,
// facing the enemy's approach. Command-detonated when infantry walks into the
// kill zone; the squad re-lays them after a while.
// ---------------------------------------------------------------------------
const clayCount = t => !feat('claymore') || G.tut ? 0 : t.branch === 'B' ? 3 : t.level >= 2 ? 2 : 1;
function layClaymores(t) {
  const n = clayCount(t), nr = nearestRoad(t.rx, t.ry), P = PATHS[nr.path], out = [];
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? 1 : -1, back = 10 + Math.floor(i / 2) * 18, q = pathAt(P, Math.max(0, nr.s - back));
    const x = q.x + q.nx * side * 17, y = q.y + q.ny * side * 17, face = q.ang + Math.PI - side * .35;
    out.push({ x, y, face, armed: true, cd: 0 });
  }
  t.clay = out; t.clayKey = `${Math.round(t.rx)},${Math.round(t.ry)},${n}`;
}
function updClaymores(t, dt) {
  const n = clayCount(t); if (!n) return;
  if (!t.clay || t.clayKey !== `${Math.round(t.rx)},${Math.round(t.ry)},${n}`) layClaymores(t);
  const crew = t.soldiers.some(s => s.alive && !s.away);
  for (const c of t.clay) {
    if (!c.armed) { c.cd -= dt; if (c.cd <= 0 && crew) { c.armed = true; FX.puffDust(c.x, c.y, 2, .4); if (Math.random() < .3) tsay(t, pick(['Claymore re-set. Front toward enemy.', 'New Claymore is in, clacker is live.']), { k: 'clay', gap: 30 }); } continue; }
    // fire when two or more soft targets (or one close) are in the fan
    let n0 = 0, close = false;
    for (const e of G.enemies) { if (!e.alive || e.air || e.arm > 1) continue; const d = dist(c.x, c.y, e.x, e.y); if (d > 64) continue; if (Math.abs(angDiff(c.face, Math.atan2(e.y - c.y, e.x - c.x))) > .62) continue; n0++; if (d < 34) close = true; }
    if (n0 >= 2 || close) fireClaymore(t, c);
  }
}
function fireClaymore(t, c) {
  c.armed = false; c.cd = 18;
  for (const e of G.enemies) {
    if (!e.alive || e.air) continue; const d = dist(c.x, c.y, e.x, e.y); if (d > 84) continue;
    if (Math.abs(angDiff(c.face, Math.atan2(e.y - c.y, e.x - c.x))) > .7) continue;
    const f = 1 - .4 * d / 84; hurt(e, (e.arm === 0 ? 120 : e.arm === 1 ? 45 : 10) * f, 'HE', 'clay');
  }
  // 700 steel balls in a 60-degree fan
  FX.explode(c.x, c.y, .45, { noCrater: true, noShake: true });
  for (let i = 0; i < 26; i++) { const a = c.face + rand(-.55, .55), v = rand(260, 420); FX.add({ k: 'sp', x: c.x, y: c.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(5, 40), drag: 5, life: rand(.12, .22), ramp: RAMP.spark }); }
  for (let i = 0; i < 8; i++) { const a = c.face + rand(-.5, .5), r = rand(10, 60); FX.blob(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, RAMP.dust, 1, rand(4, 7), rand(.6, 1.2), { vz: rand(10, 30), a: .7 }); FX.holes(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r); }
  AU.explosion(c.x, .7); G.shake = Math.min(10, G.shake + 2);
  tsay(t, pick(['Claymore! Front toward enemy!', 'Blowing the Claymore!', 'Clacker, clacker, clacker!']), { k: 'clayf', gap: 8, pri: 1 });
  HINTS.add('claymore');
}
function drawClaymores(c) {
  for (const t of G.towers) {
    if (!t.clay || t.lifted) continue;
    for (const m of t.clay) {
      if (!m.armed) continue; const x = Math.round(m.x / 2), y = Math.round(m.y / 2);
      c.globalAlpha = .5; pline(c, x, y, t.x / 2, t.y / 2, '#1e1c16'); c.globalAlpha = 1; // firing wire back to the trench
      if (claymoreFine(c, x + 1, y + .5)) continue;
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x - 1, y + 2, 5, 1);
      c.fillStyle = '#16150f'; c.fillRect(x - 2, y - 2, 6, 4); c.fillStyle = '#5e6838'; c.fillRect(x - 1, y - 1, 4, 2); c.fillStyle = '#9aa060'; c.fillRect(x - 1, y - 1, 4, 1);
      c.fillStyle = '#16150f'; c.fillRect(x - 1, y + 2, 1, 1); c.fillRect(x + 2, y + 2, 1, 1); // scissor legs
    }
  }
}
HINT_TXT.claymore = ['Claymore mines', 'Riflemen lay M18 Claymores beside the road at their rally point, facing the enemy. When enemy infantry walk into the fan, the riflemen fire it with the clacker, then re-lay it about 18 seconds later. Upgraded trenches lay more.'];

// a whole VDV stick killed under the canopy: every man who jumped died before he touched the ground
function checkStick(S) {
  if (S.done || S.landed || S.n < 3 || S.air < S.n) return;
  if (!(S.a.down || S.a.dropped >= S.a.n || S.a.pastDZ)) return; // more still to jump
  S.done = true; G.sticksWiped = (G.sticksWiped || 0) + 1;
  const x = S.a.tx, y = S.a.ty;
  floater(x, y - 40, `STICK DESTROYED: ${S.n} PARATROOPERS, NONE LANDED`, '#ffd84a', 2.8, 22);
  RADIO.say('SKYGUARD', pick([`Not one of them reached the ground! The whole stick of ${S.n} is down.`, `Scratch one stick! ${S.n} canopies, ${S.n} kills, nobody landed.`, `That is the whole stick, all ${S.n} of them, dead in the harness. Outstanding.`]), { col: '#90d0ff', pri: 3 });
  // the decoration, awarded on the spot rather than at the end of the mission
  if (!G.tut) { PROGRESS.medals = PROGRESS.medals || {}; if (!PROGRESS.medals.canopy) { PROGRESS.medals.canopy = { m: G.endless ? 'E' : LV + 1 }; saveProgress(PROGRESS); (G.liveMedals = G.liveMedals || []).push(MEDALS.find(M => M.id === 'canopy'));   /* so the front page and the end of the mission show it too */ G.banner = { t: 0, text: 'DECORATION', sub: 'NOT ONE LANDED' }; setTimeoutG(2.2, () => RADIO.say('cmd', 'Air defence, that is a decoration for every man on those guns. Not One Landed.', { pri: 2 })); } }
}
