// ---------------------------------------------------------------------------
// GAME LOGIC
// ---------------------------------------------------------------------------
let G = null, SCREEN = 'title', UID = 1;
function newGame() {
  { const src = WAVES.src || WAVES; setSticks(src); WAVES = src.map(w => w.map(g => g.slice())); WAVES.src = src; }   /* a fresh copy each game: the adaptive commander edits waves as it goes */
  AU.scene = null;
  G = {
    lives: 20, supply: DIFF.supply, wave: 0, waveClock: 0, spawns: [], countdown: null, spawning: false,
    enemies: [], towers: [], proj: [], mines: [], wrecks: [], air: [], floaters: [], cards: [], seen: {},
    abil: { a10: 0, f111: 0, mines: 0, para: 0, sat: 0, therm: 0, apache: 0, chinook: 0 }, aim: null, rally: null, menu: null, speed: 1, paused: false,
    t: 0, shake: 0, banner: null, endT: null, distT: 4, kills: 0, waveLog: [],
    radio: [], radioNext: 0, squads: [], smokes: [], satT: 0, satScan: -1, thermT: 0, abilLv: { a10: 1, f111: 1, mines: 1, para: 1, sat: 1, therm: 1, apache: 1, chinook: 1 }, forecast: forecastFor(), wx: 'clear', lowWarned: false,
    level: LV, hintQ: [], hintSeen: {}, sel: null, chinSel: null, killsBy: {}, strikes: [], bonus: 0, bestStrike: 0,
  };
  try { if (window.speechSynthesis) speechSynthesis.cancel(); if (typeof VOX !== 'undefined') { VOX.stop(); VOX.forMission(LV); } } catch (e) { } // last mission's radio voice must not carry over
  FX.clear(); AMB.init(); CIV.reset(); BLD.reset(); TF.reset(); resetFlanks(); FOW.reset(); FOW.on = feat('fow'); TIMERS.length = 0; UID = 1;
  { const P = PATHS[0], q = pathAt(P, P.len * .5); camCentre(q.x, q.y); phoneZoom(); }   // a phone starts zoomed in a little (09f_phone.js)
  setupEngineers(); mtuPlan(); sartInit(); G.endless = ENDLESS; G.flares = []; G.jeeps = []; G.jeepSel = null; G.apReq = null; if (typeof UI !== 'undefined') { UI.aar = false; UI.armed = null; }
  SCREEN = 'play'; G.fromCode = !!(typeof UI !== 'undefined' && UI.fromCode);
  if (LV === 0 && !ENDLESS) opaInit();   // mission 1 is fought from OP Alpha
  igbInit();
  HINTS.missionStart();
}
const slotTower = i => G.towers.find(t => t.slot === i || t.reserved === i);
// bonus text that lands on top of other fresh text is merged ("+10" and "+5" become "+15") or stacked above it,
// so a multi-kill no longer prints three labels over each other
/* lives lost, in red under the counter at top left of the screen, wherever the map is scrolled or zoomed */
function livesFloater(n, life = 1.5) { floater(wX(70), wY(175), '-' + n, '#ff4a3a', life, 30); }
/* the boss bar goes to the next one still in the battle */
const nextBoss = () => G.enemies.find(e => e.alive && e.def.boss) || null;
function floater(x, y, text, col = '#ffd84a', life = 1.2, size = 22) {
  if (/^\+\d+$/.test(text)) { const m = G.floaters.find(f => f.sum && f.t < .6 && Math.abs(f.x - x) < 90 && Math.abs(f.y0 - y) < 60); if (m) { m.sum += +text.slice(1); m.text = '+' + m.sum; m.t = Math.min(m.t, .15); m.size = Math.min(30, Math.max(m.size, size) + 1); return; } }
  const near = G.floaters.filter(f => f.t < .45 && Math.abs(f.x - x) < 70 && Math.abs(f.y0 - y) < 34);
  const num = /^\+\d+$/.test(text), mate = num && near.find(f => /^\+\d+$/.test(f.text) && f.col === col);
  if (mate) { mate.text = '+' + (+mate.text.slice(1) + +text.slice(1)); mate.t = Math.min(mate.t, .1); mate.size = Math.max(mate.size, size); return; }
  const stackY = near.length ? Math.min(...near.map(f => f.y)) - (size * .85 + 4) : y;
  G.floaters.push({ x: near.length ? near[0].x : x, y: stackY, y0: y, text, col, t: 0, life, size, sum: /^\+\d+$/.test(text) ? +text.slice(1) : 0 });
}

// ------------------------------- TOWERS ------------------------------------
function towerCost(type, lv, br) { const D = TDEF[type]; if (lv <= 3) return D.cost[lv - 1]; return lv === 4 ? D.br[br].cost : D.br[br].cost5; }
function build(slotIdx, type) {
  if (slotTower(slotIdx) || slotHot(slotIdx) || SUP_TYPES.includes(type) && supFull(type)) return null;
  const cost = towerCost(type, 1); if (G.supply < cost) return null;
  G.supply -= cost; G.builtN = G.builtN || {}; G.builtN[type] = (G.builtN[type] || 0) + 1;
  const [x, y] = SLOTS[slotIdx], nr = nearestRoad(x, y);
  const t = { id: UID++, type, level: 1, branch: null, slot: slotIdx, x, y, spent: cost, cd: 0, cd2: 0, ang: Math.atan2(nr.y - y, nr.x - x), hullAng: Math.atan2(nr.y - y, nr.x - x), recoil: 0, supT: 0, soldiers: [], salvo: null, queue: [], radar: 0, built: 0 };
  t.rx = nr.x; t.ry = nr.y;
  G.callN = G.callN || {}; t.num = G.callN[type] = (G.callN[type] || 0) + 1;
  if (type === 'ce') HINTS.add('cesite', 6);
  refreshTower(t); t.unit = natoUnit(t); t.cmdr = pick(NATO_NAMES); t.kills = 0; rosterJoin(t); t.kills0 = t.kills || 0;
  G.towers.push(t); CHAT.build(t); G.mostPos = Math.max(G.mostPos || 0, G.towers.length);
  FX.puffDust(x, y + 6, 10, 1.6); AU.build(x); BLD.onBuild(t);
  if (type === 'dz') dzGift(t);
  return t;
}
function refreshTower(t) {
  t.st = towerStats(t.type, t.level, t.branch); syncTowerHp(t);
  if (t.type === 'trench') {
    const n = t.st.soldiers, ofs = n === 4 ? [[-11, -8], [11, -8], [-11, 8], [11, 8]] : [[-11, -7], [11, -7], [0, 9]];
    while (t.soldiers.filter(s => !s.temp).length < n) t.soldiers.push({ x: t.x, y: t.y, alive: true, hp: t.st.hp, max: t.st.hp, deadT: 0, target: null, cd: Math.random(), ang: 0, walk: 0, i: t.soldiers.length, tower: t });
    t.soldiers.filter(s => !s.temp).forEach((s, i) => { s.ox = ofs[i][0]; s.oy = ofs[i][1]; const m0 = s.max || t.st.hp; s.max = t.st.hp; if (s.alive) s.hp = Math.min(s.max, Math.max(1, s.hp + (s.max - m0))); });   /* an upgrade adds toughness, it does not heal the wounded (7 Dec) */
  }
}
function upgrade(t, branch) {
  if (!t || t.level >= 5 || isSup(t)) return false;
  if (UNL && t.level + 1 > UNL.maxLv) return false;
  if (t.level === 3 && UNL && !UNL.branches.has(t.type + branch)) return false;
  let br = t.branch;
  if (t.level === 3) { if (!TDEF[t.type].br[branch]) return false; br = branch; }
  const cost = towerCost(t.type, t.level + 1, br); if (G.supply < cost) return false;
  G.supply -= cost; t.spent += cost; t.level++; t.branch = br; refreshTower(t);
  FX.puffDust(t.x, t.y + 6, 8, 1.3); AU.upgrade(t.x); floater(t.x, t.y - (G.menu && G.menu.tower === t ? 118 : 34), towerName(t).toUpperCase(), '#e8e0c0', 1.4, 18);   // above the upgrade ring if it is still open
  if (t.level === 4) t.unit = natoUnit(t);
  if (t.level === 3 && UNL && UNL.maxLv >= 4) HINTS.add('maxLv4');
  if (t.level === 4) { const L = { trenchA: ['cmd', 'Dragon teams dug in. Tanks will not have it easy on that stretch.'], trenchB: ['cmd', 'Gun nest is up. Sixty in position, plenty of belts.'], artyA: ['arty', 'Eight-inch is laid and ready. Shot, over.'], artyB: ['arty', 'MLRS in position. Grid squares are about to have a very bad day.'], aaA: ['aa', 'Stinger section in position. Weapons free.'], aaB: ['aa', 'Gepard radar is up. Search, track, engage.'], thA: ['tank', 'Abrams platoon set, hull down. Gunner, sabot!'], thB: ['tank', 'Bradleys in position. Bushmasters loaded.'], trenchC: ['cmd', 'Milan team in position. We see them long before they see us.'], aaC: ['aa', 'Hawk battery is up. Three birds on the rail.'], thC: ['tank', 'Striker is tucked in behind cover, sight well forward.'], ceC: ['cmd', 'Giant Viper is hitched up and ready. One shot a wave, so be patient.'], artyC: ['arty', 'Lance is on the launcher. Give us something worth it.'] }[t.type + t.branch]; if (L) tsay(t, L[1], { gap: 0, pri: 1 }); }
  return true;
}
/* what selling returns: 60% of everything spent, less for damage, and the loss grows faster the worse the damage
   (James, 1 Dec): the value falls with the square of the damage, so a scratched position loses almost nothing,
   half-wrecked keeps three-quarters, and a near-wreck is worth very little. 0.6 x (1 - damage squared) */
function sellCond(t) { if (!t.tmax) return 1; const d = clamp(1 - t.thp / t.tmax, 0, 1); return 1 - d * d; }
function sellValue(t) { return Math.round((t.spent - (t.gift || 0)) * .6 * sellCond(t)); /* the man who came with a Drop Zone is not sold with it */ }
function sellLines(t, extra) { const c = sellCond(t), L = [`Returns ${sellValue(t)} supply`]; if (c < .995) L.push(`Damage: ${Math.round(t.thp)} / ${t.tmax} condition, refund ${Math.round(c * 100)}% of full value`); if (extra) L.push(extra); return L; }
// Why this position cannot be sold just now, or null (James, 28 Dec): it has called final protective fire on itself, a FROG or Scud is
// about to land on it, or it is where the Bear's bomb will fall. Under jets and artillery he wants it sold as usual
function sellLock(t) {
  if (t.doomed) return 'It has called final protective fire on itself';
  const f = (G.frogs || []).find(f => !f.hit && dist(f.x, f.y, t.x, t.y) <= f.K.r + 20); if (f) return `A ${f.K.name} missile is about to hit it`;
  const B = G.tsar || G.bearAim; if (B && dist(B.x, B.y, t.x, t.y) < BEAR.r1) return 'It is inside the circle the Bear\'s bomb will flatten';
  const M = (G.moskits || []).find(m => m.K && m.K.nuke); if (M && dist(M.tx, M.ty, t.x, t.y) < KH15.r1) return 'It is inside the circle the nuclear missile will flatten';
  return null;
}
const sellItem = (t, dy, extra) => { const why = sellLock(t), refund = sellValue(t);
  return why ? { dx: 0, dy, img: ICONS.sell, isc: 3, label: 'LOCKED', ok: false, max: true, grey: true, fn: () => { }, info: { title: 'Cannot sell now', sub: 'Under attack', lines: [why] }, id: 'sell' }
    : { dx: 0, dy, img: ICONS.sell, isc: 3, cost: refund, sell: true, ok: true, fn: () => sell(t), info: { title: 'Sell', sub: 'Refund 60% of everything spent, less for damage', lines: sellLines(t, extra) }, id: 'sell' }; };
function sell(t) {
  if (sellLock(t)) return false;
  const refund = sellValue(t); G.supply += refund; AU.sell(t.x);
  for (const s of t.soldiers) if (s.target && s.target.blocker === s) s.target.blocker = null;
  G.towers = G.towers.filter(x => x !== t); (G.sold || (G.sold = [])).push(t);
  FX.puffDust(t.x, t.y, 14, 1.8); AU.coin(); floater(t.x, t.y - 20, '+' + refund, '#ffd84a');
  G.menu = null; return true;
}
const canBlock = (e, t) => e.def.block === 'yes' || (e.def.block === 'at' && t.branch === 'A');
/* a Hind setting down its squad: low and hanging still over the road, so everything on the ground can shoot at it, not only air
   defence (James, 28 Dec). From the moment it is nearly down until it has climbed away again */
const setDown = e => e.type === 'hind' && !!e.drop && e.drop.t >= 0 && e.zt < 20;
const outOfReach = e => e.air && !setDown(e) || subDeep(e);   // up where only air defence can hit it
function inRange(x, y, r, f) { const o = []; for (const e of G.enemies) if (e.alive && e.vis !== false && (!f || f(e)) && dist(x, y, e.x, e.y) <= r + e.r * .5) o.push(e); return o; }
const rg = (t, r) => G.thermT > 0 ? r : r * cpWx(t, wxRangeMul(t.type, t.branch));
function firstOf(l) { let b = null, s = 1e9; for (const e of l) { const r = e.P.len - e.d; if (r < s) { s = r; b = e; } } return b; }
function armourOf(l) { let b = null, s = 1e9; for (const e of l) { const r = e.P.len - e.d - e.arm * 400; if (r < s) { s = r; b = e; } } return b; }
function muzzle(t, len) { const v = SPR.veh[vehKey(t)], ox = (v && (v.from ?? v.tox) || 0) * 2, hx = t.x + Math.cos(t.hullAng) * ox, hy = t.y - 4 + Math.sin(t.hullAng) * ox; const L = len ?? (v ? v.barrel : 12); return [hx + Math.cos(t.ang) * L, hy + Math.sin(t.ang) * L]; }
function vehKey(t) {
  if (isSup(t)) return SUP_VEH[t.type];
  if (t.type === 'ce') return t.branch === 'C' ? 'viper' : 'ace';
  if (t.type === 'arty') return t.branch === 'A' ? 'm110' : t.branch === 'B' ? 'mlrs' : t.branch === 'C' ? 'lance' : 'm109';
  if (t.type === 'aa') return t.branch === 'A' ? 'stinger' : t.branch === 'B' ? 'gepard' : t.branch === 'C' ? 'hawk' : 'm163';
  if (t.type === 'th') return t.branch === 'A' ? 'abrams' : t.branch === 'B' ? 'bradley' : t.branch === 'C' ? 'striker' : 'itv';
  return t.branch === 'B' ? 'm60' : t.branch === 'A' ? 'milan' : t.branch === 'C' ? 'milanDe' : null;
}
// off his road: Spetsnaz, men from a hovercraft walking up to a road, a Colt down in a field, a hovercraft itself
function offRoad(e) { if (e.free || e.join) return true; const q = pathAt(e.P, e.d); return dist(q.x, q.y, e.x, e.y) > 60; }
// where he will be in T seconds: along the road, or straight on at his present pace if he is off it (24 Dec: shells for a man in
// the fields used to go to the road he came from), and no further than the place he is walking to
function predict(e, T) {
  if (e.stopped || e.air) return [e.x, e.y];
  if (offRoad(e)) {
    const v = Math.hypot(e.vx || 0, e.vy || 0); if (v < 1) return [e.x, e.y];
    const L = e._goal ? Math.min(v * T, dist(e.x, e.y, e._goal[0], e._goal[1])) : v * T; return [e.x + e.vx / v * L, e.y + e.vy / v * L];
  }
  const p = pathAt(e.P, e.d + e.cs * T), ln = e.air ? e.lane : riverLane(p, e.lane); return [p.x + p.nx * ln, p.y + p.ny * ln];
}
function aimTurn(t, tx, ty, dt, rate = 6, tol = .25) { const want = Math.atan2(ty - (t.y - 4), tx - t.x); t.ang = turnTo(t.ang, want, rate * dt); return Math.abs(angDiff(t.ang, want)) < tol; }
function updTower(t, dt) {
  const n0 = G.proj.length; LASTBY = t;
  updTower2(t, dt);
  for (let i = n0; i < G.proj.length; i++) if (!G.proj[i].owner) G.proj[i].owner = t;
  LASTBY = null;
}
function updTower2(t, dt) {
  t.recoil = Math.max(0, t.recoil - dt * 5); t.built += dt; t.radar += dt * TAU;   /* the Gepard's search radar: once a second */
  const vr = RANKS[t.rank || 0].rate * supRate(t); t.cd -= dt * vr; t.cd2 -= dt * vr; const step = dt * vr;
  if (t.type === 'trench') { updTrench(t, dt); updClaymores(t, dt); }
  if (t.type === 'dz' || isSup(t)) { if (t.supT > 0) t.supT = Math.max(0, t.supT - dt); return; }
  if (t.type === 'ce') { if (t.supT > 0) t.supT = Math.max(0, t.supT - dt); else updEngineers(t, dt); return; } // suppression wears off for engineers too
  if (t.supT > 0) { t.supT -= dt; if (Math.random() < dt * 6) FX.blob(t.x + rand(-10, 10), t.y, RAMP.smoke, 2, 6, 1.6, { vz: 20, vx: 8, a: .8 }); return; }
  if (t.blindU > G.t) return;   // a laser in its sights (07zzj_xsov.js)
  const s = t.st;
  // queued launches (Stinger volley, MLRS ripple)
  if (t.queue.length) { for (const q of t.queue) q.d -= dt; while (t.queue.length && t.queue[0].d <= 0) t.queue.shift().fn(); }
  if ((s.lance || s.hawk || s.swing) && builtK(t) < 1) return;   /* still driving into position */
  if (s.lance) { updLance(t, dt, step); return; }   /* the heavy upgrades: 07zza_heavy.js */
  if (s.hawk) { updHawk(t, dt, step); return; }
  if (s.swing) { updStriker(t, dt, step); return; }
  if (t.type === 'arty') {
    if (s.mlrs) {
      if (t.salvo) {
        const sv = t.salvo; sv.t -= dt;
        if (sv.e && sv.e.alive) { const [px, py] = predict(sv.e, .9 + dist(t.x, t.y, sv.e.x, sv.e.y) / 550); sv.px = px; sv.py = py; [sv.ax, sv.ay] = mlrsAxis(sv.e, t); aimTurn(t, px, py, dt, 3); }
        while (sv.t <= 0 && sv.n > 0) {
          sv.t += s.interval; sv.n--;
          const i = sv.N - sv.n - 1; if (i === sv.n1 && sv.second) mlrsSplit(t, sv);   // Full Ripple: the rest of the salvo goes to the second target
          const P = MLRS.plans[sv.plan], [tx, ty] = i < sv.n1 ? mlrsPoint(sv, i, sv.n1) : mlrsPoint(sv, i - sv.n1, sv.N - sv.n1);   // the fire plan lays the rockets along the road (07zu_mlrs.js)
          const [mx, my] = muzzle(t, 8), T = .9 + dist(mx, my, tx, ty) / 550;
          G.proj.push({ k: 'rocket', x0: mx, y0: my, x1: tx, y1: ty, t: 0, T, H: 40 + dist(mx, my, tx, ty) * .18, dmg: s.dmg * P.mul, splash: P.splash, ty: P.ty, burst: P.burst, tt: 0, art: true, at: i < sv.n1 ? sv.e : null });
          FX.muzzle(mx, my, t.ang, 1.2); for (let i = 0; i < 4; i++) FX.blob(mx - Math.cos(t.ang) * 14, my - Math.sin(t.ang) * 14, RAMP.smokeL, 2, 7, rand(1.4, 2.4), { vx: rand(-20, 20) - Math.cos(t.ang) * 40, vy: rand(-20, 20) - Math.sin(t.ang) * 40, drag: 2, a: .7, layer: 0 });
          AU.rocket(t.x); t.recoil = .3;
        }
        if (sv.n <= 0) { t.salvo = null; t.cd = s.reload * Math.max(.25, sv.N / s.rockets); }   // reload per rocket fired, with a floor for laying the launcher again
        return;
      }
      if (t.cd > 0) return;
      const e = holdT(t, inRange(t.x, t.y, rg(t, s.range), e => !e.air)); if (!e) return;
      mlrsStart(t, e);   // how many rockets, and where (07zu_mlrs.js)
      return;
    }
    const e = holdT(t, inRange(t.x, t.y, rg(t, s.range), e => !e.air)); if (!e) return;
    const T0 = .8 + dist(t.x, t.y, e.x, e.y) / 500, [px, py] = predict(e, T0);
    const ok = aimTurn(t, px, py, dt, 2.5);
    if (t.cd > 0 || !ok) return;
    const [mx, my] = muzzle(t), d = dist(mx, my, px, py), T = .8 + d / 500;
    G.proj.push({ k: 'shell', x0: mx, y0: my, x1: px, y1: py, t: 0, T, H: 70 + d * .35, dmg: s.dmg, splash: s.splash, p: t.branch === 'A' ? 2.1 : 1 + t.level * .12, dpicm: s.dpicm, art: true, at: e });
    const bk = t.branch === 'A' ? 1.4 : 1;
    FX.muzzle(mx, my, t.ang, 3 * bk); FX.muzzle(mx + Math.cos(t.ang) * 8, my + Math.sin(t.ang) * 8, t.ang, 2 * bk, false);
    FX.light(mx, my, 160 * bk, .35, 'hot', 1); FX.light(mx, my, 220 * bk, .7, 'warm', .7);
    FX.add({ k: 'rg', x: mx, y: my, r0: 6, r1: 70 * bk, life: .35, col: '#e8dcb0', layer: 0, a: .8 });
    for (let i = 0; i < 14 * bk; i++) { const a = Math.random() * TAU, v = rand(60, 160) * bk; FX.blob(t.x + Math.cos(a) * 10, t.y + Math.sin(a) * 8, RAMP.dust, 2, rand(4, 8), rand(.8, 1.6), { vx: Math.cos(a) * v, vy: Math.sin(a) * v * .7, drag: 4, layer: 0, a: .8 }); }
    for (let i = 0; i < 6 * bk; i++) FX.blob(mx + Math.cos(t.ang) * rand(0, 20), my + Math.sin(t.ang) * rand(0, 20), RAMP.gun, 3, rand(6, 10) * bk, rand(1.6, 3), { vx: Math.cos(t.ang) * rand(20, 60) + rand(-15, 15), vy: Math.sin(t.ang) * rand(20, 60) + rand(-15, 15), vz: 10, drag: 1.5, a: .75, fadeIn: true });
    AU.howitzer(t.x, t.branch === 'A'); t.recoil = 1; t.cd = s.reload + carry(t.cd, step); G.shake = Math.min(14, G.shake + (t.branch === 'A' ? 5 : 3.2));
    return;
  }
  if (t.type === 'aa') {
    const aR = airReach(rg(t, s.range)), air = s.stinger ? stingAir(t, aR) : inRange(t.x, t.y, aR, e => e.air && airSeen(t, e, aR));   /* a Colt under the radar is only seen close in */
    if (s.stinger) {
      const e = holdT(t, air); if (!e) return; const ok = aimTurn(t, e.x, e.y - 30, dt, 8);
      if (t.cd > 0 || !ok) return; t.cd = s.reload * wx().stinger + carry(t.cd, step);
      for (let i = 0; i < s.volley; i++) t.queue.push({ d: i * .18, fn: () => { const tg = e.alive ? e : pickT(t, stingAir(t, airReach(rg(t, s.range)))); if (!tg) return; const [mx, my] = muzzle(t, 10); G.proj.push({ k: 'missile', x: mx + (i ? 8 : -8), y: my, ang: t.ang - .5 + i, spd: 160, acc: 900, max: 560, turn: 7, tg, dmg: s.dmg, type: 'GAU', life: 4, light: true }); FX.blob(mx, my, RAMP.smokeL, 2, 6, 1.2, { a: .8 }); AU.missile(t.x, 'stinger'); } });
      return;
    }
    /* aircraft first: an aircraft coming into range takes over from a ground target at once */
    const e = air.length ? holdT(t, air) : holdT(t, inRange(t.x, t.y, rg(t, s.range), e => !e.air));
    if (!e) return;
    /* aim where the target is drawn (its height included), turn at about 200 deg/s, fire only within about 6 deg */
    const ok = aimTurn(t, e.x, e.y - (e.air ? e.z : 0), dt, 3.5, .1);
    if (t.cd > 0 || !ok) return;
    t.cd = (s.gepard ? s.rate / 2 : s.rate) + carry(t.cd, step); t.recoil = .25;
    const ey = e.y - (e.air ? e.z : 0);
    if (s.gepard) {
      // left and right guns fire alternately: half the interval, half the damage per round
      t.gb = -(t.gb || 1); const sd = t.gb, [mx, my] = gunMuzzle(t, sd > 0 ? 0 : 1); FX.tracer(mx, my, e.x + rand(-5, 5), ey + rand(-5, 5), trN()); FX.muzzle(mx, my, t.ang, .7, false); FX.casing(t.x - Math.sin(t.ang) * sd * 5, t.y - 4 + Math.cos(t.ang) * sd * 5, t.ang);
      if (e.air) { for (const o of G.enemies) if (o.alive && o.air && dist(o.x, o.y, e.x, e.y) <= s.splash + o.r * .5) hurt(o, s.dmg * .5, 'AP', 'gun'); FX.explode(e.x + rand(-8, 8), e.y + rand(-8, 8), .25, { air: true, z: e.z, silent: true, noShake: true }); }
      else { hurt(e, s.dmg * .5, 'AP', 'gun'); FX.hit(e.x, e.y, e.arm, true); }
      AU.gunRun(t.id, t.x, 'gepard', { gain: .65, hold: .24 });
    } else {
      t.shotT = G.t; const [mx, my] = gunMuzzle(t, Math.floor(G.t * 45)); FX.tracer(mx, my, e.x + rand(-4, 4), ey + rand(-4, 4), trN()); FX.muzzle(mx, my, t.ang, .5, Math.random() < .3); if (Math.random() < .5) FX.casing(t.x, t.y - 4, t.ang);
      if (e.air) hurt(e, s.dmg, 'AP', 'gun'); else hurt(e, s.dmg * .5, 'SA', 'gun');
      if (Math.random() < .3) FX.hit(e.x, ey, e.arm, false);
      AU.buzzOn(t.id, t.x);
    }
    return;
  }
  if (t.type === 'th') {
    if (s.bradley) {
      const e = holdT(t, inRange(t.x, t.y, rg(t, s.range))); if (!e) return;
      const ey = e.y - (e.air ? e.z : 0), ok = aimTurn(t, e.x, ey, dt, 7, .14);
      if (t.cd <= 0 && ok) { t.cd = s.rate + carry(t.cd, step); t.recoil = .3; const [mx, my] = gunMuzzle(t); FX.tracer(mx, my, e.x + rand(-4, 4), ey + rand(-4, 4), trNB()); FX.muzzle(mx, my, t.ang, .8); FX.casing(t.x, t.y - 4, t.ang); hurt(e, s.dmg, 'AP', 'gun'); FX.hit(e.x, ey, e.arm || 1, false); AU.bushmaster(t.x); }
      if (s.tow && t.cd2 <= 0) { const g = pickT(t, inRange(t.x, t.y, rg(t, 200), x => !outOfReach(x)), { dmg: s.tow.dmg, type: 'AT', slow: true }); if (g) { t.cd2 = s.tow.reload + carry(t.cd2, step); fireTOW(t, g, s.tow.dmg); } }
      return;
    }
    const e = holdT(t, inRange(t.x, t.y, rg(t, s.range), e => !outOfReach(e))); if (!e) return;
    const ok = aimTurn(t, e.x, e.y - (e.air ? e.z : 0), dt, 4);
    if (t.cd > 0 || !ok) return; t.cd = s.reload + carry(t.cd, step);
    if (s.abrams) {
      const [mx, my] = muzzle(t); G.proj.push({ k: 'round', x: mx, y: my, tx: e.x, ty: e.y - (e.air ? e.z : 0), tg: e, spd: 1700, dmg: s.dmg });   /* aim point set now, in case the target dies before the round flies */
      FX.muzzle(mx, my, t.ang, 2.4); FX.puffDust(t.x, t.y, 6, 1.4); AU.tankgun(t.x); t.recoil = 1; G.shake = Math.min(10, G.shake + 1.2);
    } else fireTOW(t, e, s.dmg);
    return;
  }
  if (t.type === 'trench') {
    if (s.milan && t.cd <= 0) {
        const e = holdT(t, inRange(t.x, t.y, s.milan.night ? s.milan.range : rg(t, s.milan.range), e => !outOfReach(e)));
      if (e) { t.cd = s.milan.cd + carry(t.cd, step); t.mside = (t.mside || 0) ^ 1; const lx = t.x + (t.mside ? 12 : -12), ly = t.y - 8; t.ang = Math.atan2(e.y - ly, e.x - lx); G.proj.push({ k: 'missile', x: lx, y: ly, ox: lx, oy: ly, ang: t.ang, spd: 120, acc: 500, max: 330, turn: 5, tg: e, dmg: s.milan.dmg, type: 'AT', life: 4, wire: true }); FX.muzzle(lx, ly, t.ang, 1); FX.blob(lx - Math.cos(t.ang) * 6, ly - Math.sin(t.ang) * 6, RAMP.smokeL, 2, 6, 1.5, { a: .8 }); AU.missile(t.x, t.branch === 'C' ? 'milan' : 'dragon'); if (t.branch !== 'C') G.proj[G.proj.length - 1].pop = .16; }
    }
    if (s.m60) {
      const e = holdT(t, inRange(t.x, t.y, rg(t, s.m60.range), e => !outOfReach(e))); if (!e) return;
      const ey = e.y - (e.air ? e.z : 0), ok = aimTurn(t, e.x, ey, dt, 10);
      if (t.cd > 0 || !ok) return; t.cd = s.m60.rate + carry(t.cd, step);
      const [mx, my] = gunMuzzle(t); FX.tracer(mx, my, e.x + rand(-4, 4), ey + rand(-4, 4), Math.random() < .3 ? trNB() : trN()); FX.muzzle(mx, my, t.ang, .4, Math.random() < .2); FX.casing(t.x, t.y, t.ang);
      hurt(e, s.m60.dmg, 'SA', 'gun'); if (!e.air) { e.slowT = 1; e.slowF = Math.max(e.slowT > 0 ? e.slowF : 0, s.m60.slow); }
      if (Math.random() < .25) FX.hit(e.x, ey, e.arm, false); AU.mg(t.x);
    }
  }
}
function fireTOW(t, e, dmg) {
  const [mx, my] = muzzle(t, 10);
  G.proj.push({ k: 'missile', x: mx, y: my, ox: mx, oy: my, ang: t.ang, spd: 140, acc: 600, max: 360, turn: 5, tg: e, dmg, type: 'AT', life: 4, wire: true });
  FX.muzzle(mx, my, t.ang, 1.4); for (let i = 0; i < 4; i++) FX.blob(mx - Math.cos(t.ang) * 10, my - Math.sin(t.ang) * 10, RAMP.smokeL, 2, 6, rand(1, 2), { vx: rand(-25, 25), vy: rand(-25, 25), a: .8 });
  AU.missile(t.x, 'tow'); t.recoil = .6;
}
function updSquads(dt) {
  for (const q of G.squads) {
    for (const so of q.soldiers) if (so.z > 0) {
      so.z = Math.max(0, so.z - 34 * dt); const f = 1 - so.z / 120; so.sway += dt * 2.5;
      so.x = lerp(so.x, so.lx, Math.min(1, dt * 1.2)) + Math.sin(so.sway) * .3; so.y = lerp(so.y, so.ly, Math.min(1, dt * 1.2));
      if (so.z === 0) { FX.puffDust(so.x, so.y, 5, .8); if (!q.landed) RADIO.say('para', pick([`On the ground ${placeName(so.x, so.y)}. Moving to the road.`, `On the ground ${placeName(so.x, so.y)}. Forming up, LAWs ready.`])); q.landed = true; }
    }
    if (q.landed) { q.rx = clamp(q.rx, 40, WW - 40); q.ry = clamp(q.ry, 40, WH - 40); for (const so of q.soldiers) if (!(so.z > 0) && !so.board) { so.x = clamp(so.x, 12, WW - 12); so.y = clamp(so.y, 12, WH - 12); }
      const n0 = G.proj.length; LASTBY = q; updTrench(q, dt); LASTBY = null; for (let i = n0; i < G.proj.length; i++) G.proj[i].owner = q; updParaAggro(q, dt); }
    if (q.landed && q.retire && !q.gone) { q.gone = true; paraSay(q, q.call ? 'Crew is pulling back to the squadron. Good hunting.' : 'All American is pulling out. Good hunting, Blackhorse.', { key: 'para_out' }); for (const so of q.soldiers) { if (so.target && so.target.blocker === so) so.target.blocker = null; if (so.alive) FX.puffDust(so.x, so.y, 4, .6); } }
  }
  G.squads = G.squads.filter(q => !q.gone && (q.soldiers.length < (q.n || 4) || q.soldiers.some(s => s.alive || rapHeld(s))));
}
function updTrench(t, dt) {
  const s = t.st, bo = t.boost && t.boost.t > 0 ? t.boost.w : null, mega = bo === 'mega', rm = (bo === 'saw' || mega) ? .5 : 1, back = t.sRap ? SUP.rap.back : 1;   /* an aid post brings replacements up sooner */
  if (t.boost) { t.boost.t -= dt; if (t.boost.t <= 0) t.boost = null; }
  for (const so of t.soldiers) {
    if (so.away && !so.temp && s.respawn < 1e6 && (so.deadT -= dt * back) <= 0) { so.away = false; so.alive = true; so.hp = so.max; so.x = t.x; so.y = t.y; so.target = null; }   /* a trench's replacement comes up on time while the wounded man is away (24 Dec: Dustoff used to keep his place empty for 25 s instead of 10) */
    if (so.z > 0 || so.away) continue;
    if (so.board && so.alive) { const h = G.air.find(a => a.k === 'huey' && a.tgt === t && !a.evac); if (h) { const d = dist(so.x, so.y, h.hx, h.hy + 16), k = Math.min(1, 60 * dt / Math.max(d, 1)); so.x += (h.hx - so.x) * k; so.y += (h.hy + 16 - so.y) * k; so.ang = Math.atan2(h.hy - so.y, h.hx - so.x); so.walk += 60 * dt; continue; } so.board = false; }
    if ((bo === 'm203' || mega) && so.alive) { so.gl = (so.gl ?? rand(0, 1.5)) - dt; if (so.gl <= 0) { const g = firstOf(inRange(so.x, so.y, 160, e => !outOfReach(e))); if (g) { so.gl = rand(2.2, 2.8); const T = .45 + dist(so.x, so.y, g.x, g.y) / 400; G.proj.push({ k: 'shell', x0: so.x, y0: so.y, x1: g.x + rand(-8, 8), y1: g.y + rand(-8, 8), t: 0, T, H: 18, dmg: 28, splash: 30, p: .45 }); FX.muzzle(so.x, so.y, Math.atan2(g.y - so.y, g.x - so.x), .5, true); AU.m203(so.x); } } }
    if (so.law > 0 && so.alive && (so.lawCd = (so.lawCd || 0) - dt) <= 0) { const a = firstOf(inRange(so.x, so.y, 110, e => setDown(e) || (!e.air && e.arm >= 2))); if (a) { so.law--; so.lawCd = 2.5; so.ang = Math.atan2(a.y - so.y, a.x - so.x); G.proj.push({ k: 'missile', x: so.x, y: so.y, ang: so.ang, spd: 260, acc: 400, max: 420, turn: 3, tg: a, dmg: 160, type: 'AT', life: 2 }); FX.muzzle(so.x, so.y, so.ang, .9); FX.blob(so.x - Math.cos(so.ang) * 8, so.y - Math.sin(so.ang) * 8, RAMP.smokeL, 2, 5, 1, { a: .8 }); AU.missile(so.x, 'law'); } }
    if (so.organic && so.alive) { so.stCd -= dt; if (so.stinger > 0 && so.stCd <= 0) stingerFire(t, so); }   /* the stick's gunner fights as a rifleman and fires his Stinger only when a helicopter is in range (20 Dec: before, he stood idle with no Hinds about) */
    else if (so.stinger !== undefined && so.alive) { stingerSoldier(t, so, dt); continue; }
    if (!so.alive) { so.deadT -= dt * back; if (so.deadT <= 0) { so.alive = true; so.hp = so.max; so.x = t.x; so.y = t.y; so.target = null; } continue; }
    const gb = garIn(t); if (!gb) so.inB = false;   /* the squad's house, if it has one (20 Dec) */
    let tg = so.target;
    if (tg && (!tg.alive || dist(tg.x, tg.y, t.rx, t.ry) > s.leash + 25 || !canBlock(tg, t))) { if (tg.blocker === so) tg.blocker = null; so.target = tg = null; }
    if (!tg) {
      let best = null, bd = 1e9, best2 = null, bd2 = 1e9;
      for (const e of G.enemies) {
        if (!e.alive || e.air || !canBlock(e, t)) continue;
        const d = dist(e.x, e.y, t.rx, t.ry); if (d > s.leash) continue;
        if (!e.blocker) { if (d < bd && !(e.noBlockT > G.t)) { bd = d; best = e; } } else if (e.blocker.tower === t) { if (d < bd2) { bd2 = d; best2 = e; } }
      }
      tg = best || best2; if (tg) { so.target = tg; if (!tg.blocker) tg.blocker = so; }
    }
    let gx, gy;
    if (tg) { const side = tg.blocker === so ? 0 : (so.i % 2 ? 1 : -1), fa = tg.ang; gx = tg.x + Math.cos(fa) * (tg.r + 7) - Math.sin(fa) * side * (tg.r + 4); gy = tg.y + Math.sin(fa) * (tg.r + 7) + Math.cos(fa) * side * (tg.r + 4); }
    else if (gb) { [gx, gy] = garSpot(t, so); }
    else { gx = t.rx + so.ox; gy = t.ry + so.oy; }
    const d = dist(so.x, so.y, gx, gy); so.inB = !!gb && !tg && d < 6;
    if (d > 1.5 && !(so.dodgeT > 0)) { so._goal = [gx, gy]; const sp = 78 * dt, k = Math.min(1, sp / d); so.x += (gx - so.x) * k; so.y += (gy - so.y) * k; so.ang = Math.atan2(gy - so.y, gx - so.x); so.walk += sp; }
    so.cd -= dt * RANKS[t.rank || 0].rate * supRate(t);
    const engaged = tg && dist(so.x, so.y, tg.x, tg.y) <= tg.r + 14;
    if (engaged) {
      so.ang = Math.atan2(tg.y - so.y, tg.x - so.x);
      if (so.cd <= 0) { so.cd = s.rate * rm * rand(.9, 1.1); hurt(tg, s.dmg, 'SA', 'sol'); FX.tracer(so.x + Math.cos(so.ang) * 4, so.y + Math.sin(so.ang) * 4, tg.x + rand(-3, 3), tg.y + rand(-3, 3)); FX.muzzle(so.x + Math.cos(so.ang) * 5, so.y + Math.sin(so.ang) * 5, so.ang, .3, false); if (Math.random() < .3) FX.hit(tg.x, tg.y, tg.arm, false); AU.rifle(so.x); }
    } else if (so.cd <= 0) {
      const e = firstOf(inRange(so.x, so.y, s.shoot * (so.inB ? GAR.range : 1), e => !outOfReach(e)));
      if (e) { so.cd = s.rate * rm * rand(.9, 1.1); if (d < 3) so.ang = Math.atan2(e.y - so.y, e.x - so.x); hurt(e, s.dmg * (so.inB ? 1 : .7), 'SA', 'sol'); FX.tracer(so.x, so.y, e.x + rand(-4, 4), e.y - (e.air ? e.z : 0) + rand(-4, 4)); FX.muzzle(so.x + Math.cos(so.ang) * 5, so.y + Math.sin(so.ang) * 5, so.ang, .3, false); AU.rifle(so.x); }
    }
  }
}
// ZSU-23-4: four 23mm cannon that are as deadly to infantry in the open as to aircraft. Every second or so it
// sweeps the nearest soldiers within range with a burst; troops dug in at a trench take less, men in the open the full weight
const ZSU = { range: 190, every: 1.3, dmg: 34, splash: 18, spl: 20, dug: .45 };
/* where the exhaust comes out, as on the models: along the vehicle from its middle and across it, in half lengths. T-72 and T-55 on the left, BMP-2 on the right deck edge */
const EXHAUST = { all: [-1, 0], t72: [-.55, -.6], t55: [-.7, -.6], t55ad: [-.7, -.6], bmp: [-.1, .55] };
/* what a light vehicle is heard to fire: only the BMP-2 has an automatic cannon. The PT-76 and BMD-1 fire single shots of a small gun, machine gun between */
const LIGHT_GUN = { brdm: 'kpvt', btr70: 'kpvt', pt76: 'gun', bmd: 'gun', bmp: 'cannon' };
function lightGun(e) {
  const k = LIGHT_GUN[e.type]; if (k === 'cannon') return AU.autocannon(e.x); if (k === 'kpvt') return AU.gunBurst(e.x, 'kpvt', .3, { low: true, gap: .3, gain: .55 });
  if (k === 'gun' && !(G.t < (e.gunAt || 0))) { e.gunAt = G.t + 6.5; const o = AU._trim; AU._trim = (o || 1) * .55; try { AU.tankgun(e.x, e.y); } finally { AU._trim = o; } return; }
  AU.mg(e.x);
}
function shilkaBurst(e, tx, ty) {
  const L = e.r + 8; aimAt(e, tx, ty, 1.2, 1);   /* the callers fire only once the guns are on: no snapping */
  for (let i = 0; i < 4; i++) setTimeoutG(i * .06, () => { if (!e.alive) return; const [mx, my] = gunTip(e, i);
    FX.tracer(mx, my, tx + rand(-10, 10), ty + rand(-8, 8), i % 2 ? trS() : trSB()); FX.muzzle(mx, my, e.tang, .55, false); FX.puffDust(tx + rand(-9, 9), ty + rand(-7, 7), 1, .6); });
  AU.gunBurst(e.x, 'shilka', .42, { low: true, gain: .8 });
}
// everyone on foot is fair game for the Shilka's cannon: riflemen and squads (paratroopers, Marines, crews who
// have bailed out, the Green Light team), engineers out working, Special Forces and partisans once they have
// shown themselves, and the crew of the 155mm howitzer
function zsuTargets() {
  const T = friendlySoldiers().map(u => ({ k: 'sol', u, x: u.x, y: u.y }));
  for (const en of G.engs || []) if (en.alive && !en.gone) T.push({ k: 'eng', u: en, x: en.x, y: en.y });
  for (const o of G.ops || []) { if (!o.alive || opGone(o)) continue; if (opShown(o)) T.push({ k: 'op', u: o, o, x: o.x, y: o.y }); for (const p of o.partisans || []) if (p.alive && !p.hidden && opActive(p)) T.push({ k: 'op', u: p, o, x: p.x, y: p.y }); }
  if (G.lynxTeam && lynxOut(G.lynxTeam)) for (const m of lynxMen(G.lynxTeam)) if (!m.in) T.push({ k: 'lynx', u: m, x: m.x, y: m.y });
  if (G.how && G.how.st !== 'dead') T.push({ k: 'how', u: G.how, x: G.how.x, y: G.how.y });
  return T;
}
function zsuHit(v, k) {
  if (v.k === 'sol') { v.u.hp -= k * garCover(v.u); if (v.u.hp <= 0) killSoldier(v.u); }
  else if (v.k === 'eng') { const en = v.u; en.hp -= k; if (en.hp <= 0) { en.alive = false; en.gone = true; FX.puffDust(en.x, en.y, 4, .6); if (en.home) { en.home.engLost = (en.home.engLost || 0) + 1; en.home.engCd = Math.max(en.home.engCd || 0, 12); tsay(en.home, pick(['Engineer down! The Shilka got him in the open.', 'We lost a sapper out there!']), { k: 'engdn', gap: 12 }); } } }
  else if (v.k === 'op') opHit(v.u, v.o, k, 'shilka');
  else if (v.k === 'lynx') { v.u.hp -= k * .6; if (v.u.hp <= 0 && G.lynxTeam) milanDown(G.lynxTeam, v.u); }   // lying down behind the launcher
  else if (v.k === 'how') howBlast(v.x, v.y, 10, k * .5);   // the gun takes splinters, the crew dive for cover
}
function shilkaSweep(e, dt) {
  const b = e.blocker; if (b && b.alive && dist(b.x, b.y, e.x, e.y) <= e.r + 14) return;   // the blocked-fire code has the guns
  e.zsuT = (e.zsuT ?? rand(.3, 1.2)) - dt;
  const T = zsuTargets(); let best = null;
  if (e.zsuTg && G.t < e.zsuHold) best = T.find(v => v.u === e.zsuTg.u && dist(v.x, v.y, e.x, e.y) < ZSU.range) || null;   // keep a target about 2 s
  if (!best) { let bd = ZSU.range; for (const v of T) { const d = dist(v.x, v.y, e.x, e.y); if (d < bd) { bd = d; best = v; } } e.zsuTg = best; e.zsuHold = G.t + 2; }
  if (!best) { if (e.zsuT <= 0) e.zsuT = .4; return; }
  aimAt(e, best.x, best.y, .8, 1);
  if (e.zsuT > 0) return;
  if (!onAim(e, best.x, best.y, .15)) { e.zsuT = .08; return; }   // fire only once the guns are on
  e.zsuT = ZSU.every * rand(.85, 1.15); shilkaBurst(e, best.x, best.y);
  const dugIn = so => so.tower && G.towers.includes(so.tower) && !so.target;   // in the trench rather than out on the road
  for (const v of T) { const d = dist(v.x, v.y, best.x, best.y); if (d > ZSU.spl) continue; const k = (v === best ? ZSU.dmg : ZSU.splash) * (v.k === 'sol' && dugIn(v.u) ? ZSU.dug : 1); zsuHit(v, k); }
}
function killSoldier(so) {
  so.alive = false; so.deadT = so.temp ? 1e9 : so.tower.st.respawn; so.hp = 0; rapSave(so);
  const tg = so.target; so.target = null;
  if (tg && tg.blocker === so) { tg.blocker = so.tower.soldiers.find(o => o.alive && o.target === tg) || null; }
  FX.puffDust(so.x, so.y, 6, .8); CHAT.soldierDown(so.tower);
}

// ------------------------------- ENEMIES -----------------------------------
function spawnEnemy(type, path, d = 0, lane, P0) {
  if (!P0 && G.bsite && G.bsite.done && path === G.bsite.path && !EDEF[type].air && d < G.bsite.s1 && Math.random() < .55) path = G.bsite.idx;
  const def = EDEF[type], P = P0 || (!def.air && pickFlank(type, path, d)) || PATHS[path];
  const hpm = (def.boss ? 1 : 1 + DIFF.hpPerWave * Math.max(0, G.wave - 1)) * DIFF.hpLevel * (G.endless ? endlessUp(G.wave) : 1), hp = Math.round(def.hp * hpm);
  const e = { id: UID++, type, def, P, path, d, hp, max: hp, arm: def.arm, r: def.r, air: !!def.air, spd: def.spd, cs: def.spd, alive: true, blocker: null, stopped: false, slowT: 0, slowF: 0, aura: false, hitT: 0, fireT: rand(.3, 1), dustT: 0, bob: rand(0, TAU), z: def.air ? 34 : 0, sup: 4, ph: 0 };
  e.lane = lane ?? (def.air ? rand(-25, 25) : rand(-9, 9));
  const p = pathAt(P, d); e.x = p.x + p.nx * e.lane; e.y = p.y + p.ny * e.lane; e.ang = p.ang; e.tang = p.ang;
  e.unit = sovUnit(type); newUnitSpawn(e); mtuSpawn(e); mtuRoute(e); svdMaybe(e);   // one rifleman in nine is a sniper (07zw_snipers.js)
  if (type === 'hind' && LV >= 5 && Math.random() < .4) e.drop = { at: P.len * rand(.35, .65), n: randi(4, 6), k: 0, dt: 0, t: -1 };
  G.enemies.push(e);
  if (type === 'hind') { packJoin(e); if (e.pack) HINTS.add('hindPack'); }
  if (type === 'hind' && !G.towers.some(t => t.type === 'aa')) HINTS.add('noAA');
  if (type === 'boss') HINTS.add('boss');
  if (def.boss && type !== 'boss') { if (!G.boss) { G.boss = e; AU.sting('boss'); } bossIntro(e); }
  if (!G.seen[type]) { G.seen[type] = true; threatCard(type, 6); if (SIGHT[type]) RADIO.say('scout', type === 'pt76' && !RIVERP ? 'PT-76 light tanks.' : SIGHT[type]); }
  if (type === 'boss') { G.boss = e; AU.horn(); AU.sting('boss'); RADIO.say('scout', 'Big one! Command T-80, flags on the antennas. That is Guards division HQ. It is shelling our positions!', { col: '#ff8a6a' }); }
  return e;
}
function hurt(e, amt, type, src) {
  if (e.K) { if (Math.random() < (e.K.nuke ? e.K.hawk : P6.hawk)) e.dead = true; return; }   // a cruise missile (07zzm_subs.js)
  if (e.isPlane || e.k === 'an12') { hurtPlane(e, amt); return; }
  if (!e.alive || (subDeep(e) && src !== 'torp')) return;
  if (LASTBY) { e.by = LASTBY; if (LASTBY.type && LASTBY.engWave !== G.wave) CHAT.engage(LASTBY, e); }
  let m = ARMOUR[type][e.arm];
  if (G.thermT > 0 && LASTBY && LASTBY.type && LASTBY.type !== 'para') m *= abil('therm').dmg;
  if (LASTBY && LASTBY.rank) m *= RANKS[LASTBY.rank].dmg;
  if (LASTBY && LASTBY.sCp) m *= SUP.cp.dmg; if (LASTBY && LASTBY.type === 'arty' && supOn('ffr')) m *= SUP.ffr.dmg;   // the command post and the Firefinder (07zze_support.js)
  if (LASTBY && LASTBY.dzB) m *= DZ_SPOT.dmg;   // a Special Forces base nearby is feeding this position targets
  if (src === 'a10' && G.facOut && LASTBY && LASTBY.strike && !LASTBY.strike.fac) m *= 1.25;   // Nail is lasing for your own Hogs
  if ((src === 'a10' || src === 'f111') && e.aura) m *= .5;
  if (src === 'f104' && e.aura) m *= F104.aura;   // too fast for the Shilkas to spoil much
  if (e.rally) m *= e.rally === 2 ? .85 : .7;
  statDamage(e.by, e.type, Math.min(e.hp, amt * m)); e.hp -= amt * m; e.hitT = .06; e.lastDmg = amt * m;
  if (e.v80 && v80Engine(e)) return;
  if (e.hp <= 0) killEnemy(e);
}
function splash(x, y, r, amt, type, src) {
  if (G.igb) igbBlast(x, y, r, amt);
  for (const e of G.enemies) { if (!e.alive || outOfReach(e)) continue; const d = dist(x, y, e.x, e.y); if (d <= r + e.r * .5) hurt(e, amt * (1 - .5 * clamp(d / r, 0, 1)), type, src); }
}
const CHAT_COUNTS = e => e.type !== 'boss'; // CHAT.kill credits strike kills for everything but the boss
function killEnemy(e) {
  // a heavy mine under the hull detonates the ammunition: the turret always goes (jack-in-the-box)
  const mineJack = !!(e.by && e.by.mine && !e.by.noBonus && e.lastDmg >= e.max * .5);
  if (e.para && e.stick) { e.stick.air++; checkStick(e.stick); }
  e.alive = false; G.supply += e.def.bounty; G.kills++; G.killsBy[e.type] = (G.killsBy[e.type] || 0) + 1; statKill(e);
  { const b = e.by; if (b && !b.mine && !b.strike) { b.kills = (b.kills || 0) + 1; if (b.slot !== undefined && b.type !== 'para') rosterCheck(b); } if (b && b.strike && !CHAT_COUNTS(e)) b.strike.kills = (b.strike.kills || 0) + 1; { const z = dzOf(b); if (z) { z.kills = (z.kills || 0) + 1; rosterCheck(z); } } if (b) strikeKill(b.strike || b, e); if (b && b.strike && b.strike.ah64 && e.arm >= 3) ah64Cheer(b.strike); }
  if (e === G.boss) G.boss = nextBoss();
  if (e.type !== 'boss') CHAT.kill(e);
  floater(e.x, e.y - 14, '+' + e.def.bounty, '#ffd84a', 1, e.def.bounty >= 30 ? 26 : 20);
  if (e.blocker) e.blocker = null;
  const T = e.type;
  if (T === 'inf' || T === 'vdv' || T === 'eng' || T === 'spz') { FX.puffDust(e.x, e.y, 6, .9); return; }
  if (T === 'mi26') { haloDown(e); return; }
  if (T === 'lun') { lunDown(e); return; }
  if (e.sub) { subDown(e); return; }
  if (T === 'v80') RADIO.say('scout', XSOV.say.v80dead[0], { pri: 2 });
  if (T === 'stilet' && e.las.on > 0) RADIO.say('scout', XSOV.say.clear[0], { pri: 2, delay: 1 });
  if (T === 'hind' || T === 'hip' || T === 'v80') {
    FX.explode(e.x, e.y, 1.3, { air: true, z: e.z, metal: true });
    if (T === 'hip' && e.hip && (e.hip.st === 'path' || e.hip.st === 'fly')) RADIO.say('scout', 'Hip down with everyone aboard! That is one team that will not be landing.', { pri: 1 });
    G.wrecks.push({ x: e.x + rand(-10, 10), y: e.y + 14, ang: e.ang + rand(-1, 1), set: SPR[T].wreck, t: 0, fall: .6, z: e.z });
    return;
  }
  if (e.def.boss && T !== 'boss') { floater(e.x, e.y - 40, EDEF[T].name.toUpperCase() + ' DESTROYED', '#ff8a4a', 2.5, 26); RADIO.say('cmd', T === 'bossSpot' ? 'Spotter is dead! Their artillery is firing blind now.' : 'Command group destroyed! Their attack is losing its head.', { pri: 2 }); G.shake = 16; for (let i = 0; i < 4; i++) setTimeoutG(.15 + i * .2, () => FX.explode(e.x + rand(-24, 24), e.y + rand(-20, 20), rand(1, 1.6))); }
  if (T === 'r145') confuse(e);
  if (T === 'grad' && !e.empty) { RADIO.say('scout', 'Grad is cooking off! Rockets going everywhere!', { pri: 1 }); for (let i = 0; i < 8; i++) setTimeoutG(.2 + i * .15, () => { FX.explode(e.x + rand(-20, 20), e.y + rand(-16, 16), .6, { noCrater: true }); FX.add({ k: 'c', x: e.x, y: e.y, z: 6, vx: rand(-160, 160), vy: rand(-160, 160), vz: rand(60, 140), g: 200, life: .9, ramp: ['#fff0b0', '#ff9a30'], s: 1, trail: .02, trailRamp: RAMP.smokeL }); }); }
  if (T === 'tos' && !e.empty) tosCook(e); if (T === 'mtu') mtuDead(e);
  if (SAM_KINDS[T] && e.sam.n > 0) for (let i = 0; i < Math.min(3, e.sam.n); i++) setTimeoutG(.3 + i * .25, () => FX.add({ k: 'c', x: e.x, y: e.y, z: 6, vx: rand(-120, 120), vy: rand(-120, 120), vz: rand(120, 200), g: 160, life: 1.2, ramp: ['#ffffff', '#ffd080'], s: 1, trail: .02, trailRamp: RAMP.smokeW }));
  const p = T === 'boss' ? 3.2 : e.def.boss ? 2.4 : T === 't80' ? 1.7 : T === 't72' || T === 't64' ? 1.6 : T === 'pt76' ? 1.3 : T === 'btr70' ? 1.15 : T === 'grad' && !e.empty ? 1.5 : T === 'tos' ? e.empty ? 1.6 : 2.2 : T === 't55ad' ? 1.5 : T === 'mtu' ? 1.3 : T === 'shilka' ? 1.4 : T === 'bmp' ? 1.3 : 1;
  FX.explode(e.x, e.y, p, { metal: true });
  if (T === 'boss') { for (let i = 0; i < 6; i++) setTimeoutG(.15 + i * .22, () => FX.explode(e.x + rand(-30, 30), e.y + rand(-24, 24), rand(1.2, 2))); G.shake = 22; floater(e.x, e.y - 40, 'COMMAND TANK DESTROYED', '#ff8a4a', 2.5, 28); RADIO.say('cmd', 'Command tank is burning! Outstanding work, Blackhorse!'); }
  FX.scorch(e.x, e.y, e.r * .9);
  FX.debris(e.x, e.y, Math.round(8 + 6 * p), { pow: 1.1 + p * .15, burnP: .5 });
  FX.debris(e.x, e.y, Math.round(3 + 2 * p), { pow: .8, burnP: 0, cols: ['#1c1b18', '#2b2a24', '#3a382e'] }); // track links
  const S = T === 'mtu' ? enemySet(e) : SPR[T], toss = S.wreckTur && (mineJack || Math.random() < (T === 'boss' ? 1 : .55));
  G.wrecks.push({ x: e.x, y: e.y, ang: e.ang, set: S.wreck, tur: S.wreckTur ? { set: S.wreckTur, ang: e.tang + rand(-.6, .6), ox: toss ? 0 : rand(-4, 4), oy: toss ? 0 : rand(-4, 4), z: 0, vz: toss ? (mineJack ? rand(300, 380) : rand(170, 260)) : 0, vx: toss ? rand(-40, 40) : 0, vy: toss ? rand(-30, 30) : 0, spin: toss ? rand(-9, 9) * (mineJack ? 1.6 : 1) : 0 } : null, t: 0, big: p });
  if (toss && mineJack) { G.shake = Math.min(24, G.shake + 10); for (let i = 0; i < 10; i++) FX.blob(e.x + rand(-4, 4), e.y + rand(-4, 4), RAMP.fire, rand(2, 4), rand(5, 9), rand(.5, 1), { vz: rand(80, 160), a: 1 }); for (let i = 0; i < 6; i++) FX.blob(e.x, e.y, RAMP.smoke, 3, rand(10, 16), rand(3, 5), { vz: rand(40, 70), vx: rand(-10, 10), a: .9, fadeIn: true }); FX.light(e.x, e.y, 160, 1, 'hot', 1); setTimeoutG(.12, () => FX.explode(e.x, e.y, 1.2, { metal: true, noCrater: true })); AU.explosion(e.x, 2); RADIO.pick('sapper', ['Mine strike! The whole turret just went up like a jack-in-the-box!', 'Turret is in orbit! That mine cooked off their ammunition!', 'Boom! Jack-in-the-box! Turret landed in the next field!'], { key: 'mjack', gap: 12, pri: 1 }); }
  if (toss && !mineJack) RADIO.pick('scout', ['Catastrophic kill! Turret just went fifty feet in the air!', 'Jack-in-the-box! That T-72 popped its lid!', 'Ammo cook-off, turret is gone!'], { key: 'toss', gap: 25, pri: 0 });
  if (T === 'btr70' && !e.dismounted) for (let i = 0; i < 3; i++) spawnEnemy('inf', e.path, Math.max(0, e.d - 6 - i * 7), clamp(e.lane + (i - 1) * 6, -9, 9), e.P);
  if (T === 'bmp' && !e.dismounted) for (let i = 0; i < 2; i++) spawnEnemy('inf', e.path, Math.max(0, e.d - 6 - i * 8), clamp(e.lane + (i ? 6 : -6), -9, 9), e.P);
}
const TIMERS = [];
function setTimeoutG(t, fn) { TIMERS.push({ t, fn }); }
const canSmoke = t => feat('smoke') && t.type !== 'trench' && t.level >= 4 && !(t.type === 'aa' && t.branch !== 'B');
function smokeCovers(t) { return G.smokes.some(s => s.t < s.life - 1 && dist(s.x, s.y, t.x, t.y) < s.r + 60); }
function popSmoke(t, auto) {
  if (!canSmoke(t) || t.smokeCd > 0) return false;
  const nr = nearestRoad(t.x, t.y), cx = lerp(t.x, nr.x, .7), cy = lerp(t.y, nr.y, .7);
  t.smokeCd = 30; G.smokes.push({ x: cx, y: cy, r: 78, t: 0, life: 15, emit: 0 });
  for (let i = 0; i < 6; i++) { const a = Math.atan2(cy - t.y, cx - t.x) + (i - 2.5) * .28, d = dist(t.x, t.y, cx, cy) * rand(.8, 1.2); FX.add({ k: 'c', x: t.x, y: t.y - 6, z: 8, vx: Math.cos(a) * d * 1.4, vy: Math.sin(a) * d * 1.4, vz: 120, g: 330, life: .75, ramp: ['#d8d8d0', '#a8a8a0'], s: 1, trail: .03, trailRamp: RAMP.smokeW }); }
  for (let i = 0; i < 3; i++) setTimeoutG(i * .07, () => AU.noiseHit({ x: t.x, f: 900, q: 1, dec: .08, gain: .35, rev: .3 }));
  tsay(t, auto ? 'Main gun laid on us! Smoke, smoke, smoke!' : pick(['Popping smoke!', 'Smoke out, screening the road.']), { k: 'sm', gap: 0, pri: 1 });
  return true;
}
function updSmokes(dt) {
  for (const s of G.smokes) {
    s.t += dt; s.emit -= dt;
    if (s.t > .45 && s.t < s.life - 3 && s.emit <= 0) { s.emit = .07; const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * s.r * .85; FX.blob(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r * .8, RAMP.smokeW, rand(5, 8), rand(11, 16), rand(4, 6), { vx: rand(4, 10), vy: rand(-3, 3), vz: rand(1, 4), drag: .4, a: .85, fadeIn: true }); }
  }
  G.smokes = G.smokes.filter(s => s.t < s.life);
}
// ------------------- HELICOPTER SUPPORT: RESUPPLY, DUSTOFF, REINFORCEMENT -------------------
const RESUP_SAY = { m203: 'M203 grenades', saw: 'M249 SAWs', law: 'LAW rockets', mega: 'heavy weapons' };
const RESUP_W = { m203: ['M203 GRENADES', 'Every rifleman fires 40mm grenades at the road'], saw: ['M249 SAWs', 'Squad automatic weapons: rifle fire doubled'], law: ['LAW ROCKETS', 'Two extra LAWs per soldier for armour'] };
const unitName = t => t.type === 'para' ? (t.call || 'ALL AMERICAN 2-6') : towerCall(t);
// a para-type squad speaks as All American, or as its own callsign when it is a jeep crew on foot
function paraSay(q, text, o = {}) { if (q && q.doomed) return; if (q && q.call) RADIO.say(q.call, text, Object.assign({ col: q.callCol }, o)); else RADIO.say('para', text, o); }
function usay(t, text, o = {}) { if (t.type === 'para') paraSay(t, text, Object.assign({ pri: 1 }, o)); else tsay(t, text, Object.assign({ gap: 0, pri: 1 }, o)); }
function heloTargets() { return G.towers.filter(t => t.type === 'trench' && !t.lifted && t.reserved == null).concat(G.squads.filter(q => q.landed && !q.gone && q.soldiers.some(s => s.alive))); }
const casualties = t => t.soldiers.filter(so => !so.temp && !so.away && !rapHeld(so) && (!so.alive || so.hp < so.max * .6));
function updResupply(dt) {
  if (!G.wave || !feat('huey')) return;
  G.resupT = (G.resupT ?? 30) - dt;
  if (G.resupT > 0 || G.air.some(a => a.k === 'huey' && a.mission !== 'eng' && a.mission !== 'ammo' && !a.evac)) return; // an engineer flight does not hold up resupply and medevac
  const C = heloTargets(); if (!C.length || (!G.spawning && !G.enemies.length)) { G.resupT = 4; return; }
  if (!wx().para) { G.resupT = 10; RADIO.say('EAGLE 5', 'Helicopters are grounded in this storm. We will come when it clears.', { col: '#c8e090', key: 'hueygnd', gap: 40, pri: 0 }); return; }
  const need = q => q.soldiers.reduce((s, so) => s + (so.away ? 0 : so.alive ? 1 - so.hp / so.max : 1.3), 0);
  const tgt = C.sort((a, b) => need(b) - need(a))[0], cas = casualties(tgt).length;
  let mission;
  if (cas >= 2) mission = Math.random() < .7 ? 'dustoff' : pick(['resup', 'troops']);
  else if (cas === 1) mission = pick(['dustoff', 'resup', 'resup', 'troops']);
  else mission = Math.random() < .55 ? 'resup' : 'troops';
  G.resupT = rand(36, 52);
  launchHuey(tgt, mission);
}
function launchHuey(tgt, mission) {
  const eng = mission === 'eng', hx = eng ? clamp(tgt.x + 34, 40, WW - 40) : tgt.rx, hy = eng ? clamp(tgt.y + 22, 40, WH - 40) : tgt.ry - 10, sx = -80, sy = clamp(hy + rand(-160, 160), 40, WH - 40);
  const call = mission === 'dustoff' ? 'DUSTOFF 3' : 'EAGLE 5', col = mission === 'dustoff' ? '#ff9a8a' : '#c8e090';
  const gb = mission === 'troops' && Math.random() < .35;   // a British section, lent by 1st (BR) Corps on the northern flank
  if (gb) G.gbSeen = true;
  G.air.push({ k: 'huey', gb, med: mission === 'dustoff', mission, call, col, tgt, sx, sy, hx, hy, x: sx, y: sy, ang: Math.atan2(hy - sy, hx - sx), st: 'in', z: 40, hov: 0, w: pick(Object.keys(RESUP_W)), rot: 0, trip: 1, aboard: [] });
  const nm = unitName(tgt);
  RADIO.say(call, mission === 'dustoff' ? `Dustoff Three inbound for ${nm}'s wounded. Have them ready at the LZ.` : mission === 'troops' ? (gb ? `Eagle Five inbound to ${nm} with a section of British infantry from the Royal Anglians. Pop smoke.` : `Eagle Five inbound to ${nm} with a fire team. Pop smoke.`) : eng ? `Eagle Five inbound to ${nm} with an engineer team.` : `Eagle Five inbound to ${nm} with ammo and water.`, { col, pri: 1 });
}
function hueyArrive(a) {
  const t = a.tgt, ramp = a.med ? RAMP.smokeR : RAMP.green;
  for (let i = 0; i < 10; i++) FX.blob(a.hx + rand(-6, 6), a.hy + 18 + rand(-4, 4), ramp, 2, rand(5, 9), rand(2.5, 4), { vz: rand(8, 16), vx: rand(4, 12), drag: .5, a: .8, fadeIn: true, delay: i * .08 });
  if (a.trip === 1) usay(t, a.med ? 'Red smoke out, LZ is hot! Wounded are ready.' : 'Green smoke out!');
  // walking wounded head for the helicopter
  if (a.med && a.trip === 1) for (const so of casualties(t)) { if (riverBetween(so.x, so.y, a.hx, a.hy + 16)) continue; /* he does not wade a river to reach it (29 Dec) */ so.board = true; if (so.target && so.target.blocker === so) so.target.blocker = null; so.target = null; }
}
function hueyHover(a) {
  const t = a.tgt;
  if (!a.med && !G.towers.includes(t) && !G.squads.includes(t)) { RADIO.say(a.call, 'Nobody at the LZ. Lifting off.', { col: a.col, pri: 1 }); return; }   /* sold or destroyed while it was on its way */
  if (a.mission === 'eng') { if (G.towers.includes(t)) hueyEngineers(a); }
  else if (a.mission === 'resup') {
    for (const so of t.soldiers) if (a.w === 'law' && so.alive && !so.away) so.law = (so.law || 0) + 2;
    if (a.w !== 'law') t.boost = { w: a.w, t: 25 };
    for (const so of t.soldiers) if (so.alive && !so.away) so.hp = Math.min(so.max, so.hp + so.max * .25); // water and a breather
    crates(a); floater(a.hx, a.hy - 20, 'RESUPPLIED: ' + RESUP_W[a.w][0], '#a8e070', 2.2, 18);
    RADIO.say(a.call, pick([`I see green. Pallets out: ${RESUP_SAY[a.w]}, ammo and water.`, `Kicking out the load. You have ${RESUP_SAY[a.w]}. Good luck down there.`]), { col: a.col, pri: 1 });
    AU.coin();
  } else if (a.mission === 'troops') {
    const n = 2 + (Math.random() < .3 ? 1 : 0), hp = t.st.hp;
    for (let i = 0; i < n; i++) t.soldiers.push({ x: a.hx + rand(-10, 10), y: a.hy + 16 + rand(-4, 4), alive: true, hp, max: hp, deadT: 0, target: null, cd: Math.random(), ang: 0, walk: 0, i: t.soldiers.length, tower: t, temp: 45, ox: rand(-22, 22), oy: rand(-16, 16), law: 1, gb: a.gb, name: a.gb ? pick(GB_NAMES) : undefined });
    FX.puffDust(a.hx, a.hy + 16, 12, 1.2); floater(a.hx, a.hy - 20, a.gb ? `BRITISH SECTION +${n}` : `REINFORCEMENTS +${n}`, '#a8e070', 2.2, 18);
    if (a.gb) { RADIO.say(a.call, `${n} British riflemen on the ground with a LAW each. They are yours for the next while.`, { col: a.col, pri: 1 }); setTimeoutG(1.6, () => RADIO.say('ROYAL ANGLIANS', pick(['Right, lads, spread out. Afternoon, Yanks, where do you want us?', 'Section on the ground. Brew can wait, where are the Russians?', 'Corporal Bell and his lot reporting. Point us at something.']), { col: '#e0c890', pri: 1 })); usay(t, pick(['Brits are here! Find them a hole.', 'Got some Tommies with us. Welcome aboard.'])); }
    else { RADIO.say(a.call, `${n} riflemen on the ground with a LAW each. They are yours for the next while.`, { col: a.col, pri: 1 }); usay(t, pick(['Fresh legs! Welcome to the party.', 'Got the new guys, putting them on the line.'])); }
  } else if (a.trip === 1) {
    // dead are stretchered aboard, walking wounded who reached the LZ climb in
    for (const so of t.soldiers) if (!so.temp && !so.away && !rapHeld(so) && (!so.alive || so.board)) { if (so.alive && dist(so.x, so.y, a.hx, a.hy + 16) > 30) continue; so.away = true; so.board = false; if (so.alive) so.deadT = t.st.respawn; so.alive = false; a.aboard.push(so); }
    for (const so of t.soldiers) so.board = false;
    floater(a.hx, a.hy - 20, `DUSTOFF: ${a.aboard.length} WOUNDED ABOARD`, '#ff9a8a', 2.2, 18);
    RADIO.say(a.call, a.aboard.length ? `${a.aboard.length} aboard. Heading for the aid station, back in a few minutes.` : 'Nobody at the LZ? Lifting off.', { col: a.col, pri: 1 });
  } else {
    for (const so of a.aboard) { so.hp = so.max; if (so.alive && !so.away) continue;   /* his place was filled meanwhile: he takes over from the replacement where that man stands */ so.away = false; so.alive = true; so.x = a.hx + rand(-10, 10); so.y = a.hy + 16 + rand(-4, 4); so.target = null; so.deadT = 0; }
    FX.puffDust(a.hx, a.hy + 16, 12, 1.2); floater(a.hx, a.hy - 20, `${a.aboard.length} RETURNED, PATCHED UP`, '#a8e070', 2.2, 18);
    RADIO.say(a.call, pick(['Dustoff Three back with your boys. Stitched up and fighting fit.', 'Returning your wounded. The medics say they are good to go.']), { col: a.col, pri: 1 });
    usay(t, pick(['Good to have you back!', 'They are back on the line.']));
    a.aboard = [];
  }
}
function crates(a) { for (let i = 0; i < 2; i++) FX.add({ k: 'c', x: a.x + rand(-6, 6), y: a.y + 10, z: a.z, vx: rand(-20, 20), vy: rand(-10, 10), vz: -10, g: 300, life: 1.2, ramp: ['#59633b', '#434b2c'], s: 2 }); FX.puffDust(a.hx, a.hy + 16, 10, 1.2); }
function updHuey(a, dt) {
  a.rot += dt * 30;
  if (a.st === 'in') {
    const R = heliRoute(a, a.hx, a.hy), d = dist(a.x, a.y, a.hx, a.hy), sp = Math.min(260, 40 + Math.max(d, a.via ? 200 : 0) * 1.5);   /* round Shilka/SAM cover (build 119) */
    a.ang = turnTo(a.ang, Math.atan2(R[1] - a.y, R[0] - a.x), 2.5 * dt);
    a.x += Math.cos(a.ang) * sp * dt; a.y += Math.sin(a.ang) * sp * dt;
    if (d < 140 && !a.smoked) { a.smoked = true; hueyArrive(a); }
    if (d < 8) { a.st = 'hover'; a.hov = a.med && a.trip === 1 ? 3.2 : 2.4; a.del = false; }
  } else if (a.st === 'hover') {
    a.hov -= dt; a.z = Math.max(16, a.z - 20 * dt);
    if (Math.random() < dt * 22) { const r = rand(18, 34), an = rand(0, TAU); FX.blob(a.hx + Math.cos(an) * r, a.hy + 16 + Math.sin(an) * r * .7, RAMP.dust, 1, rand(3, 5), .7, { vx: Math.cos(an) * 60, vy: Math.sin(an) * 40, drag: 3, layer: 0, a: .6 }); }
    if (a.hov <= 1.1 && !a.del) { a.del = true; hueyHover(a); }
    if (a.hov <= 0) a.st = 'out';
  } else if (a.st === 'out') {
    a.z = Math.min(40, a.z + 20 * dt); a.ang = turnTo(a.ang, awayAng(a), 1.8 * dt);
    a.x += Math.cos(a.ang) * 240 * dt; a.y += Math.sin(a.ang) * 240 * dt;
    if (a.x < -120) {
      if (a.med && a.trip === 1 && a.aboard.length) { a.st = 'away'; a.away = 11; return true; }
      if (a.med && a.trip === 1) return false;
      return false;
    }
  } else if (a.st === 'away') {
    a.away -= dt;
    if (a.away <= 0) {
      const t = a.tgt, ok = t.type === 'para' ? (!t.gone && G.squads.includes(t)) : G.towers.includes(t);
      if (!ok) { // unit gone: hand them to the nearest trench instead, or they go home
        const alt = heloTargets()[0]; if (!alt) return false;
        for (const so of a.aboard) { const i = a.tgt.soldiers.indexOf(so); if (i >= 0) a.tgt.soldiers.splice(i, 1); so.tower = alt; so.away = true; so.alive = false; so.temp = 45; so.ox = rand(-20, 20); so.oy = rand(-14, 14); alt.soldiers.push(so); }
        a.tgt = alt; a.hx = alt.rx; a.hy = alt.ry - 10;
      }
      a.trip = 2; a.st = 'in'; a.exY = undefined; a.smoked = false; a.x = -80; a.y = clamp(a.hy + rand(-160, 160), 40, WH - 40); a.ang = Math.atan2(a.hy - a.y, a.hx - a.x);
      RADIO.say(a.call, 'Dustoff Three inbound with your patched-up troops.', { col: a.col, pri: 1 });
    }
  }
  return true;
}
// temporary reinforcements rotate out when their time is up
function updTempSoldiers(dt) {
  for (const t of G.towers.concat(G.squads)) {
    let left = false;
    for (const so of t.soldiers) if (so.temp) { so.temp -= dt; if (so.temp <= 0) { if (so.alive) FX.puffDust(so.x, so.y, 4, .6); if (so.target && so.target.blocker === so) so.target.blocker = null; so.gone = true; left = true; } }
    if (left) { t.soldiers = t.soldiers.filter(so => !so.gone); }
    t.soldiers = t.soldiers.filter(so => !(so.temp && !so.alive));
  }
}
function upgradeAbil(id) {
  const L = G.abilLv[id]; if (L >= abMax(id)) return false; const cost = ABIL_LV[id].cost[L - 1], need = ABIL_LV[id].need;
  if (need && need[L - 1] && !feat(need[L - 1])) { floater(wX(200), wY(600), 'Not yet authorised', '#ff6a4a', 1, 18); return false; }
  if (G.supply < cost) { floater(wX(200), wY(600), 'Not enough supply', '#ff6a4a', 1, 18); return false; }
  G.supply -= cost; G.abilLv[id]++; G.abil[id] = 0; AU.build(); AU.coin();
  const who = { a10: 'hog', f111: 'pig', mines: 'sapper', para: 'para', sat: 'KEYHOLE', therm: 'cmd', apache: 'SNAKE 6', chinook: 'HOOK 2' }[id];
  RADIO.say(who, { a10: ['Second Hog on the ramp. We fly as a pair now.', 'Strategic Air Command has given us an Arc Light cell. Three BUFFs on call.'], f111: ['We have been given access to a programme that does not exist. Ghost flight is yours.', 'Nuclear release approved. A B-1B with a B61 is on alert for you. Use it wisely.'], mines: ['More mines on the trucks.', 'A Green Light team is attached to us. They carry an atomic demolition charge.'], para: ['Reinforced platoon on standby, extra Dragons and LAWs.', 'Spectre gunship is in theatre and on call. Night or day.'], sat: ['Longer imaging windows approved.', 'You have priority tasking on the bird now.'], therm: ['Fresh batteries for every sight.', 'Gunners have been through the thermal range. Expect better shooting.'], apache: ['More time on station for Snake flight.', 'Third Cobra attached. We come as a three-ship.'], chinook: ['Second Hook on standby. Faster turnaround.', 'Hooks will bring a pallet of ammunition with every lift.'] }[id][G.abilLv[id] - 2], { pri: 1 });
  return true;
}
/* paratroopers still on their way: the mission is not won until they have jumped or their aircraft is down */
const dropComing = () => G.dropsDue > 0 || G.air.some(a => a.k === 'an12' && !a.down && a.dropped < a.n);
/* how many paratroopers an An-12 brings: 3 to 17, a different number every time, more as the campaign goes on and on harder settings (James, 24 Dec).
   k: how far the war has gone, 0 to 1. Set once for the battle, so the same mission code brings the same drops */
function stickSize(k, r) { k = clamp(k * ({ recruit: .7, veteran: 1.25 }[PROGRESS.diff] || 1), 0, 1); const lo = 3 + Math.floor(4 * k), hi = 5 + Math.round(12 * k); return lo + Math.floor(r * (hi - lo + 1)); }
function setSticks(W) { const rng = mulberry(777 + LV * 131 + MAPSEED); W.forEach((w, i) => { for (const g of w) if (g[1] === 'vdv') g[2] = stickSize(ENDLESS ? (i + 6) / LAST : LV / LAST, rng()); }); }
/* the stick is centred on the drop zone: the first man goes early enough for the last to get out */
const JUMP_GAP = { vdv: .1, bmd: .55 }, jumpHalf = a => Math.max(90, (a.n - 1) * JUMP_GAP[a.kind] * a.spd / 2 + 20);
function sovietDrop(n, path, warned, kind = 'vdv') {
  if (!warned) { const q0 = pathAt(PATHS[path], PATHS[path].len * .55); if (awacsWarn('an12', q0.x, q0.y, () => { G.dropsDue--; sovietDrop(n, path, true, kind); })) { G.dropsDue = (G.dropsDue || 0) + 1; return; } }
  const P = PATHS[path], d = P.len * rand(.45, .68), q = pathAt(P, d), y0 = rand(70, WH - 70);
  const ang = Math.atan2(q.y - y0, q.x - (WW + 250));
  const hp = Math.round(320 * DIFF.hpLevel);
  G.air.push({ k: 'an12', x: WW + 250, y: y0, sx: WW + 250, sy: y0, tx: q.x, ty: q.y, ux: Math.cos(ang), uy: Math.sin(ang), p: 0, spd: 300, n, dropped: 0, dropT: 0, path, d, hp, max: hp, alive: true, air: true, r: 30, z: 0, arm: 1, ang, isPlane: true, kind });
  AU.prop(WW, q.x, 5);
  RADIO.say('scout', kind === 'bmd' ? 'An-12s inbound low, and they look heavy! Pallets in the doors!' : 'Transport aircraft! An-12s coming in low over the border!', { col: '#ff8a6a', pri: 2 });
  HINTS.add('vdvDrop', 2);
  if (!G.seen.vdv) { G.seen.vdv = true; threatCard('vdv'); }
}
function updEnemy(e, dt) {
  if (e.para) {
    const pa = e.para; e.z = Math.max(0, e.z - 30 * dt); pa.sway += dt * 2.4;
    const q = pathAt(e.P, e.d), lx = q.x + q.nx * e.lane, ly = q.y + q.ny * e.lane;
    e.x = lerp(e.x, lx, Math.min(1, dt * .9)) + Math.sin(pa.sway) * .4; e.y = lerp(e.y, ly, Math.min(1, dt * .9)); e.ang = q.ang; e.tang = q.ang;
    if (e.z <= 0) { if (e.stick) e.stick.landed++; e.para = null; e.air = false; e.x = lx; e.y = ly; FX.puffDust(e.x, e.y, e.type === 'bmd' ? 12 : 5, e.type === 'bmd' ? 1.4 : .8); if (e.type === 'bmd') AU.thud(e.x, .8); }
    return;
  }
  if (e.aist) { updAist(e, dt); return; }
  if (e.join && updJoin(e, dt)) return;
  if (e.lun) { updLun(e, dt); return; }
  if (e.sub) { updSub(e, dt); return; }
  if (e.v80) { const W = wx(); e.hitT -= dt; e.cs = e.spd * W.heli; updV80(e, dt); e.stopped = false; return; }
  if (e.halo) { e.hitT -= dt; updHalo(e, dt); e.stopped = false; return; }
  if (e.slowT > 0) { e.slowT -= dt; if (e.slowT <= 0) e.slowF = 0; }
  e.hitT -= dt;
  const W = wx(), wm = e.air ? W.heli : e.def.r <= 6 ? 1 - (1 - W.mud) * .4 : W.mud;
  let sp = e.spd * wm * (e.slowT > 0 ? 1 - e.slowF : 1);
  if (!e.air) for (const s of G.smokes) if (s.t > .5 && s.t < s.life - 1 && dist(s.x, s.y, e.x, e.y) < s.r) { sp *= .65; break; }
  if (e.rally) sp *= e.rally === 2 ? 1.15 : 1.3;
  sp *= obstSlow(e);
  if (e.swimW) sp *= 1 - .5 * e.swimW; // PT-76 crawls through the water at a third of its road speed
  e.cs = sp;
  let stopped = false;
  const b = e.blocker;
  if (b) {
    if (!b.alive || b.target !== e) e.blocker = null;
    else if (dist(b.x, b.y, e.x, e.y) <= e.r + 14) {
      if (!e.stopped) CHAT.blocking(b.tower, e);
      e.blockT = (e.blockT || 0) + dt;
      if (e.def.r > 6 && e.blockT > 25) { e.blockT = 0; e.noBlockT = G.t + 10; e.blocker = null; b.target = null; }   // a vehicle held up for long by a stream of riflemen shoulders its way past
      stopped = true; b.hp -= e.def.dps * dt;
      e.fireT -= dt; aimAt(e, b.x, b.y, .6, 3);
      if (e.fireT <= 0) {
        if (e.def.r <= 6) { e.fireT = rand(.6, 1); /* rifle ammunition was mostly ball: one shot in three shows a tracer, counted rather than rolled so the random numbers (and the replays) stay as they were */ const tx = b.x + rand(-3, 3), ty = b.y + rand(-3, 3); if ((e.trc = (e.trc || 0) + 1) % 3 === 1) FX.tracer(e.x, e.y, tx, ty, trS()); AU.rifle(e.x, true); }
        else if (e.type === 'shilka') { if (onAim(e, b.x, b.y, .25)) { e.fireT = rand(.5, .8); shilkaBurst(e, b.x, b.y); } else e.fireT = .1; }
        else if (!onAim(e, b.x, b.y, .3)) e.fireT = .1;   /* wait for the gun to come round (review, 7 Dec) */
        else if (e.arm >= 3) { e.fireT = rand(1.8, 2.6); const [mx, my] = gunTip(e); FX.muzzle(mx, my, e.tang, 1.6); FX.explode(b.x + rand(-6, 6), b.y + rand(-6, 6), .45, { silent: true, noShake: true }); AU.tankgun(e.x, e.y); }
        else { e.fireT = rand(.25, .4); const [mx, my] = gunTip(e); FX.tracer(mx, my, b.x + rand(-4, 4), b.y + rand(-4, 4), trS()); FX.muzzle(mx, my, e.tang, .5, false); FX.puffDust(b.x, b.y, 1, .5); lightGun(e); }
      }
      if (b.hp <= 0) killSoldier(b);
    }
  }
  if (e.type === 'shilka' && !e.empty) shilkaSweep(e, dt);
  if (e.type === 'hind' && !e.para && updHind(e, dt)) stopped = true;
  if (e.pack && !stopped && updPackHind(e, dt)) { e.stopped = false; return; }
  if (e.sapper && !stopped && updSapper(e, dt)) stopped = true;
  if (e.mtu && !stopped && updMtu(e, dt)) stopped = true;   // the bridging tank at its river (07zzl_mtu.js)
  if (e.type === 'eng' && !stopped && updEngineer(e, dt)) stopped = true;
  if (e.svd && !stopped && updSVD(e, dt)) stopped = true;   // a Soviet sniper settles to shoot (07zw_snipers.js)
  if (e.free) { e.stopped = stopped; updSpetsnaz(e, dt, stopped); return; }
  if (e.hip && updHip(e, dt)) { e.stopped = false; return; }
  if (e.an2 && updAn2(e, dt)) { e.stopped = false; return; }
  if (updNewUnit(e, dt, stopped)) stopped = true;
  e.stopped = stopped;
  if (!stopped) {
    sp = spaceLimit(e, sp, dt); e.cs = sp;   /* keep distance from the unit ahead (07zn_spacing.js) */
    e.d += sp * dt;
    if (e.d >= e.P.len) { breach(e); return; }
  }
  spaceLane(e, dt);
  const p = pathAt(e.P, e.d);
  if (e.air && !e.pack && AIRAVOID[e.type]) airAvoid(e, dt);   /* Hinds and Hips steer away from air defence ahead (build 119) */
  { const ln = e.air || riverSwims(e) ? e.lane : mtuLane(e, p, riverLane(p, e.lane)); e.x = p.x + p.nx * ln; e.y = p.y + p.ny * ln; }   /* on a bridge the lane narrows onto the deck (07zx_rivers.js) */
  e.ang = turnTo(e.ang, p.ang, (e.air ? 1.5 : 2.6) * dt);
  if (!e.air) turretStep(e, dt, stopped); else if (!stopped) e.tang = turnTo(e.tang, e.ang, 1.5 * dt);   /* one aim per turret (build 118) */
  if (e.air) { e.bob += dt * 2; e.z = (e.zt ?? 34) + Math.sin(e.bob) * (e.zt < 20 ? 1 : 3); }
  else if (e.def.r > 6 && !stopped) {
    e.trk = (e.trk || 0) + sp * dt; if (e.trk > 3.5) { e.trk = 0; FX.tracks(e.x - Math.cos(e.ang) * e.r * .6, e.y - Math.sin(e.ang) * e.r * .6, e.ang, e.r * .55, !!WHEELED[e.type] || e.type === 'at5'); }
    e.exT = (e.exT || rand(0, .3)) - dt; if (e.exT <= 0) { e.exT = e.type === 't80' || e.type === 'boss' ? .45 : .28; const xh = EXHAUST[e.type] || EXHAUST.all, xf = xh[0] * (e.r + 2), xs = xh[1] * e.r, bx = e.x + Math.cos(e.ang) * xf - Math.sin(e.ang) * xs, by = e.y + Math.sin(e.ang) * xf + Math.cos(e.ang) * xs; FX.blob(bx, by, TURBINE_E[e.type] ? RAMP.smokeL : RAMP.smoke, 1, rand(2, 4), rand(.8, 1.4), { vx: -Math.cos(e.ang) * 14 + 6, vy: -Math.sin(e.ang) * 14, vz: 10, a: TURBINE_E[e.type] ? .22 : .6 }); }
    e.dustT -= dt; if (e.dustT <= 0) { e.dustT = WHEELED[e.type] ? .08 : .12; const bx = e.x - Math.cos(e.ang) * e.r, by = e.y - Math.sin(e.ang) * e.r; FX.blob(bx + rand(-3, 3), by + rand(-3, 3), RAMP.dust, 1, rand(3, 6), rand(.6, 1.1), { vx: -Math.cos(e.ang) * 10 + rand(-6, 6), vy: -Math.sin(e.ang) * 10, vz: 6, layer: 0, a: .5 }); if (e.arm >= 2 && Math.random() < .25) FX.blob(bx, by, RAMP.smoke, 1, 3, .8, { vz: 14, a: .5 }); } }
  if (e.type === 'boss') {
    e.sup -= dt;
    const near = G.towers.filter(t => dist(t.x, t.y, e.x, e.y) <= 240 && !BLD.blocks(e.x, e.y, t.x, t.y) && !heavyHidden(t, e.x, e.y));
    if (near.length && !(e.supT && near.includes(e.supT))) e.supT = sovPick(near, { cls: 'armour', x: e.x, y: e.y, r: 240, dmg: 26 });
    if (e.supT && near.includes(e.supT)) aimAt(e, e.supT.x, e.supT.y, .5, 2);
    if (e.sup <= 0) {
      e.sup = 6;
      if (near.length && e.supT && near.includes(e.supT) && !onAim(e, e.supT.x, e.supT.y, .14)) e.sup = .15;   // wait for the gun to come round
      else if (near.length && e.supT && near.includes(e.supT)) {
        const t = e.supT; e.supT = null;
        if (canSmoke(t) && t.smokeCd <= 0 && !smokeCovers(t)) popSmoke(t, true);
        const [mx, my] = gunTip(e);
        FX.muzzle(mx, my, e.tang, 3); AU.tankgun(e.x, e.y);
        if (smokeCovers(t)) { const mxx = t.x + rand(-70, 70), myy = t.y + rand(-60, 60); FX.tracer(mx, my, mxx, myy, trSB()); FX.explode(mxx, myy, .8); floater(t.x, t.y - 30, 'MISSED, SMOKE', '#d8e0e8', 1.4, 18); tsay(t, pick(['Round went wide, they cannot see us in the smoke!', 'Missed us! Smoke is working!']), { k: 'sm2', gap: 10, pri: 1 }); }
        else { t.supT = 3.5; damageTower(t, 26 * BLD.coverK(t)); FX.tracer(mx, my, t.x, t.y, trSB()); FX.explode(t.x + rand(-8, 8), t.y + rand(-6, 6), .9, { silent: true }); AU.explosion(t.x, 1); floater(t.x, t.y - 30, 'SUPPRESSED', '#ff6a4a', 1.6, 18); CHAT.suppressed(t); }
      }
    }
  }
}
function breach(e) {
  e.alive = false; if (e.blocker) e.blocker = null;
  (G.breaches || (G.breaches = [])).push(e.type + '@' + G.wave); if (G.breaches.length > 60) G.breaches.splice(0, 20);   // a short recent log only: endless runs leak a lot
  { const lv = G.lives; G.lives = Math.max(0, G.lives - e.def.lives); evLog({ k: 'leak', type: e.type, lives: lv - G.lives, road: e.path || 0 }); } AU.alarm(); HINTS.add('breach');
  RADIO.pick('cmd', [`${cap(NAME1[e.type] || EDEF[e.type].name)} broke through! Plug that gap!`, `We have a breach on ${exitName({ exit: (LEVELS[LV].X && LEVELS[LV].X[e.path]) || LEVELS[LV].exit })}!`, 'They are getting past us, tighten it up!', 'Leakers heading west! Stop them!'], { key: 'breach', gap: 9 });
  if (!G.lowWarned && G.lives <= 6 && G.lives > 0) { G.lowWarned = true; RADIO.say('cmd', 'We are about to lose the line. Everything you have, now!', { col: '#ff6a4a' }); }
  livesFloater(e.def.lives); G.breachT = 1.2;
  if (e === G.boss) { G.boss = nextBoss(); G.bossLeft = Math.round(e.hp); }
}

// ------------------------------ PROJECTILES --------------------------------
function updProj(dt) {
  const keep = [];
  for (const p of G.proj) {
    if (Number.isNaN(p.x) || Number.isNaN(p.y)) continue;   // a round that lost its aim point is dropped, never left hanging
    if (p.k === 'hrocket') { if (updHRocket(p, dt)) keep.push(p); continue; }
    if (p.k === 'hydra') { if (updHydra(p, dt)) keep.push(p); continue; }
    if (p.k === 'grad') { if (updGradRocket(p, dt)) keep.push(p); continue; }
    if (p.k === 'sam') { if (updSamMissile(p, dt)) keep.push(p); continue; }
    if (p.k === 'shturm') { if (updShturm(p, dt)) keep.push(p); continue; }
    if (p.k === 'nuke') { if (updNukeProj(p, dt)) keep.push(p); continue; }
    if (p.k === 'lgb') { if (updLGB(p, dt)) keep.push(p); continue; }
    if (p.k === 'sshell') { if (updSShell(p, dt)) keep.push(p); continue; }
    if (p.k === 'lance' || p.k === 'viper') { LASTBY = p.owner || null; if (heavyProj(p, dt)) keep.push(p); LASTBY = null; continue; }
    if (p.k === 'cbshell') { if (updCBShell(p, dt)) keep.push(p); continue; }
    LASTBY = p.owner || null;
    if (p.k === 'shell' || p.k === 'rocket' || p.k === 'bomb') {
      p.t += dt; if (p.at && p.art && supOn('ffr')) ffrSteer(p, dt); const f = Math.min(1, p.t / p.T);
      p.x = lerp(p.x0, p.x1, f); p.y = lerp(p.y0, p.y1, f); p.z = p.k === 'bomb' ? p.z0 * (1 - f * f) : 4 * p.H * f * (1 - f);
      if (p.k === 'rocket') { p.tt -= dt; if (p.tt <= 0) { p.tt = .02; FX.blob(p.x, p.y, RAMP.smokeL, 1, rand(3, 5), rand(.9, 1.6), { z: p.z, vx: rand(-6, 6) + 6, vy: rand(-4, 4), a: .75 }); if (Math.random() < .5) FX.blob(p.x, p.y, RAMP.fire, 1, 1, .08, { z: p.z }); } }
      if (p.k === 'shell' && !p.wh && p.T - p.t < .9) { p.wh = true; AU.whistle(p.x1, .85); }
      if (f >= 1) {
        if (p.k === 'shell') {
          if (p.navy !== 'bb' && !p.dpicm && airburstWanted(p.x, p.y, p.splash)) airburst(p.x, p.y, p.splash, p.dmg, Math.min(1.6, p.p || 1));
          else { FX.explode(p.x, p.y, p.p); splash(p.x, p.y, p.splash, p.dmg, p.art ? 'ARTY' : 'HE', 'arty'); } if (p.navy === 'bb') AU.impact16(p.x, p.y);
          if (p.dpicm) for (let i = 0; i < 6; i++) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 60; G.proj.push({ k: 'bomb', x0: p.x, y0: p.y, x1: p.x + Math.cos(a) * r, y1: p.y + Math.sin(a) * r, t: 0, T: rand(.3, .55), z0: 30, dmg: 30, splash: 28, src: 'arty', p: .45, owner: p.owner }); }
        } else if (p.k === 'rocket') { if (p.ty) mlrsImpact(p); else { FX.explode(p.x, p.y, 1.05); splash(p.x, p.y, p.splash, p.dmg, p.art ? 'ARTY' : 'HE', 'arty'); } }
        else { FX.explode(p.x, p.y, p.p, { noShake: Math.random() < .5, kind: p.src === 'f111' ? 'cluster' : undefined }); splash(p.x, p.y, p.splash, p.dmg, 'HE', p.src); if (p.ff) friendlyFire(p.x, p.y, p.splash, p.dmg); }
        continue;
      }
      keep.push(p); continue;
    }
    if (p.k === 'missile') {
      p.life -= dt; p.spd = Math.min(p.max, p.spd + p.acc * dt);
      if (p.pop !== undefined && (p.pop -= dt) <= 0) { p.pops = (p.pops || 0) + 1; p.pop = .07 + hash2(p.pops, Math.round(p.oy), 5) * .13; AU.dragonPop(p.x, p.pops); }   /* the Dragon is kept up and steered by small rockets in its sides, fired a pair at a time */
      let tg = p.tg && p.tg.alive ? p.tg : null; if (!tg && p.steer) tg = heavySteer(p);
      if (tg && cmCheckOurMissile(p, tg)) tg = null;   /* flares or chaff may pull it off */ if (tg && tg.drozd && drozdStops(p, tg)) continue;
      if (tg) { const ty = tg.y - (tg.air ? tg.z : 0); p.tx = tg.x; p.ty = ty; p.ang = turnTo(p.ang, Math.atan2(ty - p.y, tg.x - p.x), p.turn * dt); }
      p.x += Math.cos(p.ang) * p.spd * dt; p.y += Math.sin(p.ang) * p.spd * dt;
      p.tt = (p.tt || 0) - dt; if (p.tt <= 0) { p.tt = .016; FX.blob(p.x - Math.cos(p.ang) * 3, p.y - Math.sin(p.ang) * 3, p.light ? RAMP.smokeL : RAMP.gun, 1, rand(2, 4), rand(.6, 1.1), { vx: rand(-5, 5), vy: rand(-5, 5), a: .7 }); FX.blob(p.x - Math.cos(p.ang) * 2, p.y - Math.sin(p.ang) * 2, RAMP.fire, 1, 1, .05); FX.light(p.x, p.y, 26, .05, 'hot', .7); }
      if (tg && dist(p.x, p.y, p.tx, p.ty) < tg.r * .6 + 5) {
        hurt(tg, p.dmg, p.type, 'msl'); FX.explode(p.x, p.y, tg.air ? .8 : .7, { air: tg.air, z: 0, noCrater: true, metal: true }); FX.hit(p.x, p.y, 3, true); continue;
      }
      if (p.life <= 0 || (!tg && p.tx !== undefined && dist(p.x, p.y, p.tx, p.ty) < 8)) { FX.explode(p.x, p.y, .4, { noShake: true }); continue; }
      keep.push(p); continue;
    }
    if (p.k === 'round') {
      const tg = p.tg; if (tg.alive) { p.tx = tg.x; p.ty = tg.y - (tg.air ? tg.z : 0); }
      const d = dist(p.x, p.y, p.tx, p.ty), st = p.spd * dt;
      if (!isFinite(d)) continue;
      const ox = p.x, oy = p.y;
      if (d <= st) { if (tg.alive) hurt(tg, p.dmg, 'AT', 'gun'); FX.explode(p.tx, p.ty, .7, { metal: true, noCrater: !tg.alive ? false : true }); FX.hit(p.tx, p.ty, 3, true); continue; }
      p.x += (p.tx - p.x) / d * st; p.y += (p.ty - p.y) / d * st; FX.tracer(ox, oy, p.x, p.y, trNB());
      keep.push(p); continue;
    }
  }
  G.proj = keep; LASTBY = null;
}

// ------------------------------ ABILITIES ----------------------------------
/* the log keeps the name of what really came: the upgrades fly other aircraft, and some F-111 calls are flown by RAF Tornados (James, 23 Dec) */
function cast(id, x, y) {
  const nm = callName(id), full = abName(id), n0 = G.air.length, ok = cast0(id, x, y); if (!ok) return ok;
  const raf = G.air.slice(n0).some(a => a.k === 'f111' && a.spr === 'tornado'), f = raf ? STRIKE_N.tornado : full; G.abilN = G.abilN || {}; G.abilN[id] = (G.abilN[id] || 0) + 1; G.callN = G.callN || {}; G.callN[f] = (G.callN[f] || 0) + 1;
  evLog({ k: 'call', id, nm: raf ? 'RAF Tornado' : nm }); return ok;
}
function cast0(id, x, y) {
  if (G.abil[id] > 0) return false;
  if (id === 'apache') return castApache(x, y);
  if (id === 'f111' && abil('f111').stealth) return castF19(x, y);
  if (id === 'a10' && abil('a10').arclight) return castArcLight(x, y);
  if (id === 'f111' && abil('f111').nuke) return castNuke(x, y);
  if (id === 'para' && abLv('para') === 3) return castSpectre(x, y);
  if (id === 'chinook') return castChinook(x, y);
  if (id === 'mines' && abil('mines').sadm) return castSADM(x, y);
  if (id === 'mines') {
    const nr = nearestRoad(x, y);
    if (nr.d > 30) { floater(x, y - 10, 'Must be on a road', '#ff6a4a', 1.2, 20); return false; }
    const P = PATHS[nr.path];
    const M = abil('mines');
    for (let i = 0; i < M.n; i++) { const q = pathAt(P, nr.s + (i - (M.n - 1) / 2) * 28); G.mines.push({ x: q.x, y: q.y, t: 0, dmg: M.dmg }); FX.puffDust(q.x, q.y, 3, .6); }
    G.abil.mines = M.cd; AU.build(x); RADIO.pick('sapper', ['Mines in. That stretch of road is live.', 'Anti-tank mines laid. Keep friendlies clear.'], { key: 'mines' }); return true;
  }
  if (id === 'a10') {
    if (!wx().a10) { if (wx().night) { callNote('No A-10s at night', '#ffb070'); RADIO.say('hog', 'Negative, Blackhorse. Hogs are grounded.', { key: 'gnd_a10', gap: 6 }); return false; } RADIO.say('hog', 'Negative, Blackhorse. Ceiling is on the deck, we cannot see your targets. Hogs are grounded.', { key: 'gnd_a10', gap: 6 }); return false; }
    const { cx, cy, ux, uy } = strikeLine(x, y, 45);
    const A = abil('a10');
    for (let i = 0; i < A.n; i++) G.air.push({ k: 'a10', cx, cy, ux, uy, p: -130 - 750 - i * 520, spd: 400, hit: new Set(), fired: false, ip0: 0, len: A.len, dmg: A.dmg, wing: i, mav: !!A.mav && i === 1 });   // level 2: the wingman carries Mavericks (07zv_maverick.js)
    G.abil.a10 = A.cd; AU.jet(cx - ux * 600, cx + ux * 600, 3.2);
    if (A.mav) RADIO.pick('hog', MAV.say.cast, { key: 'a10' }); else RADIO.pick('hog', ['Hog One-One, rolling in hot. Keep your heads down.', 'Tally the column. In hot from the west, guns.', (A.n > 1 ? 'Hogs in.' : 'Hog in.') + ' Thirty mike-mike coming your way.'], { key: 'a10' }); return true;
  }
  if (id === 'sat') {
    const S = abil('sat'); G.satT = S.dur; G.satScan = 0; G.abil.sat = S.cd; AU.radio(30, 5);
    const sr = abLv('sat') === 1;
    if (sr) { // the SR-71 crosses the sector as the radar picture sweeps across the map
      const y = rand(.3, .7) * WH; G.air.push({ k: 'sr71', spr: 'sr71', x: -60, y, ang: 0, spd: (WW + 60) / 1.6, p: 0 });
      setTimeoutG(.5, () => { if (AU.ctx) { AU.noiseHit({ x: WW / 2, y, buf: AU.brown, type: 'lowpass', f: 260, dec: .5, gain: .7, pri: true }); AU.noiseHit({ x: WW / 2, y, buf: AU.brown, type: 'lowpass', f: 240, dec: .6, gain: .6, pri: true, delay: .14 }); } });
      RADIO.say('HABU 21', pick(['Blackbird out of Mildenhall, Mach three at eighty thousand. Radar is mapping your sector now.', 'Habu Two-One crossing your sector, cameras and ASARS running. You get the picture in seconds.']), { col: '#b8c0d0', pri: 2 });
    } else RADIO.say('KEYHOLE', pick(['KH-11 is overhead. Imagery coming through now.', 'Satellite pass starting. You will have the whole valley for a few seconds.']), { col: '#90ffb0', pri: 2 });
    if (S.labels && G.sart && !G.sart.dead) { G.sart.located = Math.max(G.sart.located, 12); setTimeoutG(2.6, () => RADIO.say('KEYHOLE', 'Photo interpreters have their artillery. Grid passed to Redleg for counter-battery.', { col: '#90ffb0', pri: 2 })); }
    if (S.sigint) setTimeoutG(3.4, () => sigintForecast());
    setTimeoutG(1.8, () => { const n = G.enemies.length, tanks = G.enemies.filter(e => e.arm >= 3).length; RADIO.say(sr ? 'HABU 21' : 'KEYHOLE', n ? `${sr ? 'Radar picture is down the datalink.' : 'Imagery in.'} I count ${plu(n, 'enemy unit')} in the gap${tanks ? n === 1 ? ', a tank' : `, ${tanks} of them ${tanks === 1 ? 'a tank' : 'tanks'}` : ''}.` : 'Imagery shows the roads empty. For now.', { col: sr ? '#b8c0d0' : '#90ffb0', pri: 1 }); });
    return true;
  }
  if (id === 'therm') {
    const S = abil('therm'); G.thermT = S.dur; G.abil.therm = S.cd;
    RADIO.say('cmd', pick(['All stations, switch to thermals. Weapons free.', 'Thermal sights on. Nothing hides from us now.']), { pri: 2 });
    return true;
  }
  if (id === 'para') {
    const W = wx();
    if (!W.para) { RADIO.say('para', 'Negative, the C-130s cannot fly through this storm. We are grounded.', { key: 'gnd_para', gap: 6 }); return false; }
    const nr = nearestRoad(x, y);
    if (nr.d > 70) { floater(x, y - 10, 'Drop zone must be near a road', '#ff6a4a', 1.2, 20); return false; }
    nr.x = clamp(nr.x, 70, WW - 70); nr.y = clamp(nr.y, 70, WH - 70); // roads run off the map edge: keep the drop zone inside the sector
    const PA = abil('para'), ofs = [[-11, -8], [11, -8], [-11, 8], [11, 8], [0, -16], [0, 16], [-20, 0], [20, 0]];
    const sq = { type: 'para', x: nr.x, y: nr.y, rx: nr.x, ry: nr.y, branch: null, soldiers: [], st: { soldiers: PA.n, hp: PA.hp, dmg: 10, rate: .9, respawn: 1e9, leash: 95, shoot: 100 }, life: PA.life, landed: false, n: PA.n, law: PA.law, stingers: feat('stingerCall') && G.abilLv.para >= 2 ? PARA_STINGERS : 0 };   /* only the reinforced platoon jumps with a Stinger gunner (James, 20 Dec) */
    { const P = G.squads.filter(q => q.type === 'para' && !q.crew && !q.c141 && !q.gone && !q.retire), aloft = G.air.filter(a => a.k === 'uh60' && a.cargo && !a.cargo.crew && !G.squads.includes(a.cargo)).length; if (P.length + aloft >= 2 && P.length) { P[0].retire = true; RADIO.say('para', 'Another stick inbound. Our first platoon is being pulled back to the brigade reserve.', { key: 'para_rot', pri: 1 }); } }
    G.squads.push(sq);
    const a = Math.random() < .5 ? rand(-.4, .4) : Math.PI + rand(-.4, .4), ux = Math.cos(a), uy = Math.sin(a);
    G.air.push({ k: 'c130', tx: nr.x, ty: nr.y, ux, uy, p: -1100, spd: 330, dropped: 0, dropT: 0, sq, ofs });
    G.abil.para = PA.cd; AU.prop(nr.x - ux * 900, nr.x + ux * 900, 4.2);
    /* the first drop with a Stinger, once per campaign (James, 20 Dec): the 505th tell you they have them */
    if (sq.stingers && !PROGRESS.paraSt && !G.tut) { PROGRESS.paraSt = true; saveProgress(PROGRESS); RADIO.say('para', 'Blackhorse, All American Two-Six. Division has issued the 505th Stingers. Every reinforced platoon now jumps with its own gunner. Point us at the Hinds.', { pri: 2 }); } else
    RADIO.pick('para', [`Stick of ${PA.n === 6 ? 'six' : 'four'} inbound. Green light in thirty seconds.`, 'All American Two-Six, on approach. Troopers are standing in the door.'], { key: 'para' });
    return true;
  }
  if (id === 'f111') {
    const a = (Math.random() < .5 ? 0 : Math.PI) + rand(-.35, .35), ux = Math.cos(a), uy = Math.sin(a);
    const F = abil('f111');
    const raf = Math.random() < .3;   // RAF Germany Tornados share the interdiction work
    G.air.push({ k: 'f111', spr: raf ? 'tornado' : undefined, id: raf ? 'tornado' : undefined, tx: x, ty: y, ux, uy, p: -1000, spd: raf ? 760 : 720, dropped: 0, dropT: 0, n: F.n, dmg: F.dmg, r: F.r });
    G.abil.f111 = F.cd; if (raf && AU.tornado) AU.tornado(x - ux * 800, x + ux * 800, 2.6); else AU.jet(x - ux * 800, x + ux * 800, 2.6);
    if (raf) RADIO.pick('BLACKBIRD 2', ['Tornado pair from Brüggen, running in at two hundred feet. Bombs on your mark.', 'RAF Tornado inbound, wings back, ten seconds to release.', 'Blackbird Two, low level, stand by for the bang.'], { key: 'f111', col: '#c8d8ff' });
    else RADIO.pick('pig', ['Aardvark inbound, terrain following. Cluster on the way.', 'Pig Two-One, ten seconds. Pickle, pickle.', 'Coming in low over the ridge. Bombs on your mark.'], { key: 'f111' }); return true;
  }
  return false;
}
function a10Line(a) { return { x0: a.cx - a.ux * a.len / 2, y0: a.cy - a.uy * a.len / 2 }; }
function updAir(dt) {
  const keep = [];
  for (const a of G.air) {
    if (pilotLoss(a)) { if (updPlaneCrash(a, dt)) keep.push(a); continue; }   // a NATO jet brought down by a SAM (07zz_eject.js)
    if (a.csar) { if (updJolly(a, dt)) keep.push(a); continue; }
    hueyGuns(a, dt);
    if (a.howLift) { if (updHowLift(a, dt)) keep.push(a); continue; }
    if (a.k === 'sh2') { if (updSH2(a, dt)) keep.push(a); continue; }   // the destroyer's own (07zzm_subs.js)
    if (a.k === 'puma') { if (updPuma(a, dt)) keep.push(a); continue; }
    if (a.evac) { if (updEvacHeli(a, dt)) keep.push(a); continue; }
    if (a.snip) { if (updSnipDrop(a, dt)) keep.push(a); continue; }   // sniper team insertion (07zw_snipers.js)   // civilian evacuation (07zv_civevac.js)
    if (a.skyhook) { if (updSkyhookPlane(a, dt)) keep.push(a); continue; }
    if (a.k === 'apache') { if (updApache(a, dt)) keep.push(a); continue; }
    if (a.k === 'harrier') { if (updHarrier(a, dt)) keep.push(a); continue; }
    if (a.k === 'ch53') { if (updCH53(a, dt)) keep.push(a); continue; }
    if (a.k === 'uh60') { if (updUH60(a, dt)) keep.push(a); continue; }
    if (a.k === 'mh6') { if (updMH6(a, dt)) keep.push(a); continue; }
    if (a.k === 'gazelle') { if (updGazelle(a, dt)) keep.push(a); continue; }
    if (a.k === 'kiowa') { if (updKiowa(a, dt)) keep.push(a); continue; }   // 07zzq_kiowa.js
    if (a.k === 'lynx') { if (updLynx(a, dt)) keep.push(a); continue; }   // 07zzc_lynx.js
    if (a.k === 'cf18') { if (updHornet(a, dt)) keep.push(a); continue; }
    if (a.k === 'chinook') { if (updChinook(a, dt)) keep.push(a); continue; }
    if (a.k === 'b52') { if (updB52(a, dt)) keep.push(a); continue; }
    if (a.k === 'f19') { if (updF19(a, dt)) keep.push(a); continue; }
    if (a.k === 'f104') { if (updF104(a, dt)) keep.push(a); continue; }
    if (a.k === 'f4') { if (updF4(a, dt)) keep.push(a); continue; }
    if (SOVJET[a.k]) { if (updSovJet(a, dt)) keep.push(a); continue; }
    if (a.k === 'f15') { if (updF15(a, dt)) keep.push(a); continue; }
    if (a.k === 'b1') { if (updB1(a, dt)) keep.push(a); continue; }
    if (a.k === 'ac130') { if (updSpectre(a, dt)) keep.push(a); continue; }
    a.p += a.spd * dt;
    if (a.k === 'huey') { if (updHuey(a, dt)) keep.push(a); continue; }
    if (a.k === 'tr1' || a.k === 'e3') { if (updReconPlane(a, dt)) keep.push(a); continue; }
    if (a.k === 'flareship') { if (updFlareShip(a, dt)) keep.push(a); continue; }
    if (a.k === 'sr71') { a.x += a.spd * dt; if (a.x < WW + 400) keep.push(a); continue; }
    if (a.k === 'tu95') { if (updBear(a, dt)) keep.push(a); continue; }
    if (a.k === 'an12') {
      if (a.down) { if (updPlaneCrash(a, dt)) keep.push(a); continue; }
      a.x = a.sx + a.ux * a.p; a.y = a.sy + a.uy * a.p; a.ang = Math.atan2(a.uy, a.ux);
      planeAA(a, dt); if (a.down) { keep.push(a); continue; }
      if (dist(a.x, a.y, a.tx, a.ty) < jumpHalf(a) && a.dropped < a.n) {
        a.dropT -= dt;
        while (a.dropT <= 0 && a.dropped < a.n) {
          const bmd = a.kind === 'bmd'; a.dropT += JUMP_GAP[a.kind]; const i = a.dropped++;
          const e = spawnEnemy(bmd ? 'bmd' : 'vdv', a.path, Math.max(0, a.d - i * (bmd ? 26 : 9) + rand(-6, 6)));
          a.stick = a.stick || { a, n: 0, air: 0, landed: 0 }; a.stick.n++; e.stick = a.stick;
          e.para = { sway: rand(0, TAU) }; e.air = true; e.z = 110; e.x = a.x + rand(-6, 6); e.y = a.y + rand(-6, 6);
          if (i === 0 && bmd) { RADIO.say('scout', `Vehicles under parachutes ${placeName(a.tx, a.ty)}! They are dropping BMDs!`, { col: '#ff8a6a', pri: 2 }); HINTS.add('bmd', 2); if (!G.seen.bmd) { G.seen.bmd = true; threatCard('bmd'); } }
          else if (i === 0) { RADIO.say('scout', `Paratroopers! They are dropping ${placeName(a.tx, a.ty)}!`, { col: '#ff8a6a', pri: 2 }); RADIO.say('cmd', `VDV behind our line ${placeName(a.tx, a.ty)}. Air defence, engage the canopies!`, { pri: 1 }); }
        }
      }
      // past the drop zone: whoever was going to jump has jumped, so the stick can be judged
      if (!a.pastDZ && a.dropped > 0 && dist(a.x, a.y, a.tx, a.ty) >= jumpHalf(a)) { a.pastDZ = true; if (a.stick) checkStick(a.stick); }
      if (a.p > dist(a.sx, a.sy, a.tx, a.ty) + 1200) continue;
      keep.push(a); continue;
    }
    if (a.k === 'a10') {
      const L = a10Line(a); a.x = L.x0 + a.ux * a.p; a.y = L.y0 + a.uy * a.p; a.ang = Math.atan2(a.uy, a.ux);
      const ip = a.p + 130;
      if (a.mav && mavStep(a, L, ip, dt)) { /* Hog One-Two on a Maverick run: no gun */ }
      else if (ip >= 0 && ip <= a.len) {
        if (!a.fired) { a.fired = true; AU.brrrt(a.cx); }
        if (G.enemies.some(e => e.alive && e.type === 'shilka') && Math.random() < dt * 14) { for (const sd of [-1, 1]) { const fx = a.x - a.ux * 20, fy = a.y - a.uy * 20; FX.add({ k: 'b', x: fx, y: fy, z: 40, vx: -a.uy * sd * rand(40, 80) - a.ux * 40, vy: a.ux * sd * rand(40, 80) - a.uy * 40, vz: -6, drag: 1, ramp: RAMP.spark, r0: 2, r1: 1, life: 1.4, trail: .05, trailRamp: RAMP.smokeL }); FX.light(fx, fy, 60, .4, 'hot', .9, 40); } }
        const ix = L.x0 + a.ux * ip, iy = L.y0 + a.uy * ip, nx = -a.uy, ny = a.ux;
        for (let i = 0; i < 3; i++) { const o = rand(-22, 22), hx = ix + nx * o + rand(-6, 6), hy = iy + ny * o; FX.blob(hx, hy, RAMP.dust, 1, rand(3, 6), rand(.5, 1), { vz: rand(40, 120), g: 140, layer: 1, a: .9 }); if (Math.random() < .5) FX.add({ k: 'sp', x: hx, y: hy, vx: rand(-150, 150), vy: rand(-150, 150), vz: rand(50, 150), drag: 6, life: .15, ramp: RAMP.spark }); if (Math.random() < .25) FX.blob(hx, hy, RAMP.fire, 2, 1, .1); FX.holes(hx, hy); }
        // gun smoke from the nose
        FX.blob(a.x + a.ux * 36, a.y + a.uy * 36, RAMP.gun, 2, 6, rand(.8, 1.4), { vx: rand(-10, 10), vy: rand(-10, 10), a: .55, z: 40 });
        LASTBY = { strike: a };
        for (const e of G.enemies) {
          if (!e.alive || e.air || a.hit.has(e)) continue;
          const dx = e.x - L.x0, dy = e.y - L.y0, along = dx * a.ux + dy * a.uy, perp = Math.abs(dx * nx + dy * ny);
          if (perp <= 22 + e.r * .4 && along >= -e.r && along <= ip + e.r) { a.hit.add(e); hurt(e, a.dmg, 'GAU', 'a10'); FX.hit(e.x, e.y, e.arm || 1, true); if (e.arm && Math.random() < .6) FX.explode(e.x + rand(-4, 4), e.y + rand(-4, 4), .4, { silent: true, noShake: true, noCrater: true }); }
        }
        G.shake = Math.min(6, G.shake + dt * 30); LASTBY = null;
      }
      if (ip > a.len && !a.bda && a.wing === 0) { a.bda = true; setTimeoutG(1.2, () => CHAT.strikeDone(a)); }
      if (a.p > a.len + 1100) continue;
    } else if (a.k === 'c130') {
      a.x = a.tx + a.ux * a.p; a.y = a.ty + a.uy * a.p; a.ang = Math.atan2(a.uy, a.ux);
      if (a.p >= -60 && a.dropped < a.sq.n) {
        a.dropT -= dt;
        if (a.dropT <= 0) {
          a.dropT = a.gap || .28; const i = a.dropped++, sc = 24 * wx().paraScatter, ang = Math.random() * TAU, r = Math.sqrt(Math.random()) * sc;
          const so = { x: a.x, y: a.y, lx: a.tx + a.ofs[i][0] + Math.cos(ang) * r, ly: a.ty + a.ofs[i][1] + Math.sin(ang) * r, z: 120, alive: true, hp: a.sq.st.hp, max: a.sq.st.hp, deadT: 0, target: null, cd: Math.random(), ang: 0, walk: 0, i, tower: a.sq, law: a.sq.law, ox: a.ofs[i][0], oy: a.ofs[i][1], sway: rand(0, TAU) };
          if (a.sq.type === 'para' && a.sq.stingers && i === a.sq.n - 1) { so.stinger = a.sq.stingers; so.stCd = .5; so.organic = true; so.law = Math.min(so.law, 1); }   /* he carries the launcher and one LAW; the rest keep theirs */   /* the stick's own Stinger gunner (James, 20 Dec): the Hinds were behind most collapses */
          a.sq.soldiers.push(so);
          if (i === 0 && !a.sq.c141) { if (a.sq.type === 'sf') RADIO.say('GREEN LIGHT', 'Team is out. Four canopies, one package.', { col: '#c8e0a0', pri: 1 }); else RADIO.say('para', 'Green light, green light! Troopers out the door!', { key: 'para_drop' }); }
        }
      }
      if (a.p > 1300) continue;
    } else {
      a.x = a.tx + a.ux * a.p; a.y = a.ty + a.uy * a.p; a.ang = Math.atan2(a.uy, a.ux);
      const rel = -a.spd * .175;
      if (a.p >= rel && a.dropped < a.n) {
        a.dropT -= dt;
        while (a.dropT <= 0 && a.dropped < a.n) { a.dropT += .35 / a.n; a.dropped++; const ang = Math.random() * TAU, r = Math.sqrt(Math.random()) * a.r * wx().f111Scatter; G.proj.push({ k: 'bomb', x0: a.x, y0: a.y, x1: a.tx + Math.cos(ang) * r, y1: a.ty + Math.sin(ang) * r, t: 0, T: .7, z0: 60, dmg: a.dmg, splash: 32, src: 'f111', p: .75, owner: { strike: a } }); }
      }
      if (a.p > 1100) { CHAT.strikeDone(a); continue; }
    }
    keep.push(a);
  }
  G.air = keep;
}
const MINE_LIFE = 30;
function updMines(dt) {
  const keep = [];
  for (const m of G.mines) {
    m.t += dt; if (m.t > MINE_LIFE) continue; let boom = null;
    for (const e of G.enemies) if (e.alive && !e.air && e.arm >= 1 && dist(e.x, e.y, m.x, m.y) <= e.r * .6 + 6) { boom = e; break; }
    if (boom) {
      FX.explode(m.x, m.y, 1.6, { metal: true, kind: 'mine' }); G.shake = Math.min(14, G.shake + 5); LASTBY = { mine: true, dz: m.dz };
      hurt(boom, m.dmg || 680, 'AT', 'mine'); // the full charge goes into the vehicle that set it off
      for (const e of G.enemies) if (e !== boom && e.alive && !e.air && dist(e.x, e.y, m.x, m.y) <= 34 + e.r * .5) hurt(e, (m.dmg || 680) * .3, 'AT', 'mine');
      LASTBY = null; continue;
    }
    keep.push(m);
  }
  G.mines = keep;
}

// ------------------------------- WAVES -------------------------------------
function startWave() {
  if (!G || G.wave >= WAVES.length || G.spawning) return false;
  if (G.countdown !== null && G.countdown > 0) G.early = (G.early || 0) + 1;
  if (G.countdown !== null && G.countdown > 0) { const b = Math.round(G.countdown * 2); if (b > 0) { G.supply += b; floater(wX(LW - 120), wY(130), '+' + b + ' EARLY', '#ffd84a', 1.6, 22); AU.coin(); } }
  const w = WAVES[G.wave]; G.wave++; G.waveClock = 0; G.countdown = null; G.spawning = true;
  G.spawns = [];
  const wg = divertWave(w);
  for (const [st, type, n, iv, path] of wg) { if (type === 'vdv' || type === 'bmd') { G.spawns.push({ t: st, type: 'drop', n, path, kind: type }); continue; } /* VDV and BMDs only ever arrive by An-12 */ for (let i = 0; i < n; i++) G.spawns.push({ t: st + i * iv, type, path }); }
  G.spawns.sort((a, b) => a.t - b.t);
  G.banner = { t: 0, text: 'WAVE ' + G.wave, sub: waveSub(G.wave) };
  G.waveLog.push({ wave: G.wave, livesStart: G.lives, killsStart: G.kills, dmgStart: G.dmgAll || 0 });
  setWeather(G.forecast[G.wave - 1]); (G.wxSeen = G.wxSeen || []).push(G.forecast[G.wave - 1]); waveRadio(G.wave - 1, wg);
  AU.horn(); if (G.wave === 1 && MAP.town && !G.tut) AU.siren(); HINTS.waveStart();
  return true;
}
/* the wave title describes what is really in that wave, not a fixed list by wave number (James, 3 Dec: "Hinds overhead" came up on waves with no Hinds) */
/* an air raid is announced while you still have time to build for it (build 123, ChatGPT review): three or more Hinds next wave */
const HIND_WARN = ['Intelligence reports a Hind squadron forming up for the next push. Get air defence on the line.', 'Heavy helicopter traffic behind their lines. Expect Hinds next wave. Check your air defence.'];
function hindWarn(w) {
  const n = (w || []).reduce((a, g) => a + (g[1] === 'hind' ? g[2] : 0), 0); if (n < 3) return;
  RADIO.say('cmd', pick(HIND_WARN), { col: '#ffd060', pri: 2 }); HINTS.add('hindWarn', 1);
}
const WAVE_NEW = { brdm: 'Scout cars probing the gap', bmp: 'BMPs moving up', btr70: 'BTRs moving up', hind: 'Hinds overhead', t72: 'Tanks moving up', shilka: 'Shilkas cover the armour', vdv: 'Paratroopers in the air', bmd: 'Airborne armour dropping in', t80: 'T-80s identified', eng: 'Combat engineers up front', t64: 'T-64s in the column', pt76: 'Amphibious tanks', grad: 'Rocket launchers moving up', sa13: 'SAMs moving with the column', sa8: 'SAMs moving with the column', r145: 'A command post moving up', hip: 'Air assault', at5: 'Missile carriers in the column' };
function waveSub(n) {
  const w = WAVES[n - 1]; if (!w) return '';
  const cnt = {}; for (const g of w) cnt[g[1]] = (cnt[g[1]] || 0) + g[2];
  const has = k => !!cnt[k], tanks = ['t72', 't80', 't64', 'pt76'].reduce((a, k) => a + (cnt[k] || 0), 0), all = Object.values(cnt).reduce((a, b) => a + b, 0);
  if (has('boss')) return 'GUARDS COMMAND TANK SIGHTED';
  if (has('bossCmd')) return 'COMMAND GROUP SIGHTED';
  if (has('bossSpot')) return 'ARTILLERY SPOTTER SIGHTED';
  if (n === 1) return LEVELS[LV] && LEVELS[LV].border ? 'Recon elements crossing the border' : 'Recon elements on the move';
  const seen = new Set(); for (let i = 0; i < n - 1; i++) for (const g of WAVES[i] || []) seen.add(g[1]);
  const fresh = Object.keys(WAVE_NEW).filter(k => has(k) && !seen.has(k)).sort((a, b) => (THREAT_PTS[b] || 5) - (THREAT_PTS[a] || 5))[0];
  if (fresh) return WAVE_NEW[fresh];   // something they have not sent before in this mission
  if (n === WAVES.length) return 'Everything they have';
  if (has('vdv') || has('bmd')) return 'Paratroopers in the air';
  if (has('hind') && cnt.hind >= 3) return 'Hinds overhead';
  if (has('shilka') && tanks) return 'Shilkas cover the armour';
  if (tanks >= 8) return 'The main thrust';
  if (tanks) return n % 2 ? 'Armour on the road' : 'Tanks moving up';
  if ((cnt.inf || 0) >= all * .6) return 'Motor rifles on foot';
  if (has('bmp') || has('btr70')) return 'BMPs moving up';
  return 'Second echelon';
}
function nextWavePaths() { const w = WAVES[G.wave]; if (!w) return []; return [...new Set(w.map(g => g[4]))]; }
function waveSummary(idx) { const w = WAVES[idx]; if (!w) return []; const m = {}; for (const g of w) m[g[1]] = (m[g[1]] || 0) + g[2]; return Object.entries(m).map(([k, v]) => `${v} × ${EDEF[k].name}`); }
function waveReady() { return !G.spawning && G.wave < WAVES.length && (G.wave === 0 || G.countdown !== null); }

// ------------------------------- UPDATE ------------------------------------
function update(dt) {
  if (!G) return;
  G.t += dt;
  for (let i = TIMERS.length - 1; i >= 0; i--) { TIMERS[i].t -= dt; if (TIMERS[i].t <= 0) { const f = TIMERS[i].fn; TIMERS.splice(i, 1); f(); } }
  // waves
  if (G.spawning) {
    if (!(G.igb && G.igb.hold)) G.waveClock += dt;   // at Point Alpha nothing comes through until the wire is blown
    while (G.spawns.length && G.spawns[0].t <= G.waveClock && !(G.igb && G.igb.hold)) { const s = G.spawns.shift(); if (s.type === 'drop') sovietDrop(s.n, s.path, false, s.kind); else spawnEnemy(s.type, s.path); }
    if (!G.spawns.length) { G.spawning = false; if (G.wave < WAVES.length) { G.countdown = 22; adaptWave(G.wave); hindWarn(WAVES[G.wave]); } }
  } else if (G.countdown !== null && !G.over) { G.countdown -= dt; if (G.countdown <= 0) { G.countdown = 0; startWave(); } }
  // shilka aura
  const sh = G.enemies.filter(e => e.alive && e.type === 'shilka');
  for (const e of G.enemies) e.aura = !e.air && sh.some(s => dist(s.x, s.y, e.x, e.y) <= 95);
  for (const e of G.enemies) if (e.alive) { const x = e.x, y = e.y; updEnemy(e, dt); e.vx = (e.x - x) / dt; e.vy = (e.y - y) / dt; }   /* his real pace, for predict */
  for (const t of G.towers) if (!t.lifted) updTower(t, dt);
  updStingerCalls(dt); updSwingfire(dt); updCutLanes(dt); HINTS.update(dt); updStrikes(); updNukes(dt); updSovArty(dt); updFoxbatCalls(dt); updRamxCalls(dt); updBombers(dt); updBossExtras(dt); updNight(dt); if (G.tut) LES.keep(); updJeeps(dt); updApacheRequests(dt); updSovAir(dt); updJeepSpotting(dt); updF15Calls(dt);
  CHAT.update();
  if (G.countdown !== null && !G.spawning && !G.enemies.length && G.clearedWave !== G.wave && G.wave > 0) { G.clearedWave = G.wave; CHAT.waveClear(); if (G.wave < WAVES.length) AU.sting('clear'); }
  updProj(dt); updMines(dt); updFelling(dt); updObstLife(dt); updEvac(dt); updSnipers(dt); updAir(dt); updNapalm(dt); samSmoke(dt); updSADM(dt); updTsar(dt); updSquads(dt); spaceShove(dt); updSmokes(dt); updResupply(dt); updTempSoldiers(dt); updRepairs(dt); updHowitzer(dt); updC141(dt); updCrush(dt); updNavy(dt); updMedalsLive(dt); updSov2(dt); updWireMines(dt); updOps(dt); updPilots(dt); updReconFlights(dt); updHaloSchedule(dt); updFlareShips(dt); AMB.update(dt); CIV.update(dt); BLD.update(dt); TF.update(dt); FOW.update(dt);
  G.satT = Math.max(0, G.satT - dt); G.thermT = Math.max(0, G.thermT - dt); if (G.satScan >= 0) { G.satScan += dt / 1.6; if (G.satScan > 1) G.satScan = -1; }
  for (const t of G.towers) t.smokeCd = Math.max(0, (t.smokeCd || 0) - dt);
  RADIO.update(dt); wxUpdate(dt);
  riverGuard();   /* nobody on the ground steps into a river except over a bridge or pontoon (07zx_rivers.js) */
  G.enemies = G.enemies.filter(e => e.alive);
  updSupport(dt); updRap(dt); { const q = dt * (supOn('farp') ? SUP.farp.charge : 1); for (const k in G.abil) G.abil[k] = Math.max(0, G.abil[k] - q); }
  // chimney smoke from the villages
  for (const ch of TERRAIN.chimneys) if (Math.random() < dt * 1.6) { const [wx, wy] = windXY(); FX.blob(ch[0], ch[1], RAMP.smokeL, 1, rand(3, 5), rand(3, 5), { vz: rand(6, 10), vx: wx * rand(.5, 1), vy: wy * rand(.5, 1), drag: .2, a: .4, layer: 1 }); }
  // wrecks burn
  const [WX, WY] = windXY();
  for (const w of G.wrecks) {
    w.t += dt;
    if (w.fall > 0) { w.fall -= dt; w.z = Math.max(0, w.z - 60 * dt); if (w.fall <= 0) { FX.explode(w.x, w.y, 1.2, { metal: true }); FX.scorch(w.x, w.y, 10); crashImpact(w.x, w.y, (w.big || 1) >= 2 ? 1.3 : .7); } continue; }
    const big = w.big || 1;
    const tu = w.tur; if (tu && (tu.vz || tu.z > 0)) { tu.vz -= 420 * dt; tu.z += tu.vz * dt; tu.ox += tu.vx * dt; tu.oy += tu.vy * dt; tu.ang += tu.spin * dt; if (Math.random() < dt * 30) FX.blob(w.x + tu.ox, w.y + tu.oy, RAMP.smoke, 1, 4, 1.2, { z: tu.z, a: .8 }); if (tu.z <= 0) { tu.z = 0; tu.vz = 0; tu.spin = 0; FX.puffDust(w.x + tu.ox, w.y + tu.oy, 8, 1.2); FX.debris(w.x + tu.ox, w.y + tu.oy, 3, { pow: .5, burnP: 0 }); AU.thud(w.x, .9); G.shake = Math.min(12, G.shake + 3); } }
    if ((w.t < 9 || (NIGHT2 && WXV.night > .3 && w.t < 16 && Math.random() < 1 - (w.t - 9) / 7)) && Math.random() < dt * 25) FX.light(w.x, w.y, rand(28, 44) * Math.min(1.6, big), .12, 'warm', rand(.35, .6));
    if (w.t < 9 && Math.random() < dt * 14 * big) FX.blob(w.x + rand(-5, 5) * big, w.y + rand(-4, 4) * big, RAMP.fire, rand(1, 2.5), 1, rand(.3, .6), { vz: rand(15, 30), ri: randi(0, 2), vx: 4 });
    if (w.t < 12 && Math.random() < dt * 9 * Math.min(1.6, big)) FX.blob(w.x + rand(-4, 4), w.y + rand(-3, 3), RAMP.smoke, 2, rand(5, 9) * Math.min(1.4, big), rand(2.5, 4.5), { vz: rand(16, 30), vx: WX * rand(.9, 1.6), vy: WY * rand(.9, 1.6), drag: .3, a: .85, fadeIn: true });
    if (w.t < 6 && Math.random() < dt * 1.2) { FX.add({ k: 'c', x: w.x, y: w.y, z: 4, vx: rand(-60, 60), vy: rand(-60, 60), vz: rand(60, 140), g: 380, life: rand(.6, 1), ramp: RAMP.ember }); if (Math.random() < .4) AU.thud(w.x, .3); }
  }
  // burnt-out hulks stay on the battlefield: once the fire is out they are baked into the ground and smoulder on
  const H = G.hulks || (G.hulks = []);
  for (const w of G.wrecks) if (w.t >= 18 && !(w.fall > 0) && !w.baked) {
    w.baked = true; if (!FX.dctx) continue; const T = w.tur && !(w.tur.z > 0) ? w.tur : null;
    HD.mark(w.x / 2, w.y / 2, w.set.S / 2 + (T ? T.set.S / 2 + Math.hypot(T.ox, T.oy) / 2 : 0), c => { c.globalAlpha = .92;
      drawRot(c, w.set, w.x / 2, w.y / 2, w.ang, wreckLook(w)); if (T) drawRot(c, T.set, (w.x + T.ox) / 2, (w.y + T.oy) / 2, T.ang, wreckLook(w));
      c.globalAlpha = 1; });
    if (H.length < 60) H.push({ x: w.x, y: w.y, t: 0, big: w.big || 1 });
  }
  G.wrecks = G.wrecks.filter(w => !w.baked);
  // hulks smoulder for minutes, the smoke leaning with the wind; now and then a round inside cooks off
  for (const h of H) { h.t += dt;
    if (h.t < 240 && Math.random() < dt * (h.t < 30 ? .9 : h.t < 120 ? .4 : .18)) FX.blob(h.x + rand(-3, 3), h.y + rand(-2, 2), RAMP.smokeL, 1.5, rand(4, 7) * (h.t < 60 ? 1 : .75), rand(2.5, 4.5), { vz: rand(12, 20), vx: WX * rand(.8, 1.4), vy: WY * rand(.8, 1.4), drag: .3, a: h.t < 120 ? .4 : .28, fadeIn: true });
    if (h.t < 90 && Math.random() < dt * .045 * h.big) { FX.light(h.x, h.y, rand(26, 40), .12, 'hot', .8); for (let i = 0; i < 5; i++) FX.add({ k: 'sp', x: h.x, y: h.y, z: 3, vx: rand(-90, 90), vy: rand(-90, 90), vz: rand(60, 160), drag: 3, life: rand(.2, .45), ramp: RAMP.spark }); FX.blob(h.x, h.y, RAMP.fire, 1.5, 1, .3, { vz: 30 }); AU.thud && AU.thud(h.x, .25); if (AU.cookoff) AU.cookoff(h.x); }
    if (h.t < 150 && Math.random() < dt * 2) FX.light(h.x, h.y, rand(10, 16), .2, 'warm', rand(.15, .3)); }
  if (H.length && H[0].t > 100) G.hulks = H.filter(h => h.t <= 100);
  FX.update(dt);
  G.shake = Math.max(0, G.shake - dt * 20); G.breachT = Math.max(0, (G.breachT || 0) - dt);
  for (const f of G.floaters) { f.t += dt; f.y -= 22 * dt; } G.floaters = G.floaters.filter(f => f.t < f.life);
  for (const c of G.cards) { c.age = (c.age || 0) + dt; if (!c.hov) c.t -= dt; } G.cards = G.cards.filter(c => c.t > 0 || (c.shown && READ.add('new:' + c.type), false));
  if (G.banner) { G.banner.t += dt; if (G.banner.t > 3) G.banner = null; }
  if (G.over) holdScore();
  // end conditions
  if (G.endT === null) {
    if (G.lives <= 0) { G.endT = 1.8; G.result = 'lose'; }
    else if (G.wave === WAVES.length && !G.spawning && G.enemies.length === 0 && !dropComing()) { G.endT = 2.2; G.result = 'win'; }
    else if (G.wave === WAVES.length && !G.spawning) stragglers(dt);
  } else if (G.endT > -1e8) { if (G.result === 'win' && G.lives <= 0) G.result = 'lose';   /* a warhead already falling can take the last lives after the last enemy dies */ G.endT -= dt; if (G.endT <= 0) { G.endT = -1e9; endGame(G.result); } }
}
// The last wave is all on the map and nothing has died or got through for two minutes: whatever is left
// (a few stragglers circling or wedged somewhere) pulls back and the mission is won. A rare overnight soak run
// sat for twenty minutes at the end of mission 20 with lives in hand; this guarantees the mission can end.
function stragglers(dt) {
  const n = G.enemies.length, S = G.strag || (G.strag = { n, t: 0, lv: G.lives });
  if (n !== S.n || G.lives !== S.lv) { S.n = n; S.lv = G.lives; S.t = 0; return; }
  const ds = G.enemies.reduce((a, e) => a + (e.aist || e.sub ? 0 : e.d || 0), 0); if (S.dm === undefined || ds > S.dm + 40) { S.dm = Math.max(S.dm ?? 0, ds); S.t = 0; return; }   /* still advancing: let it come (a hovercraft's d only turns its propellers) */
  S.t += dt; if (S.t < 120 || n > 4) return;
  if (G.enemies.some(e => e.def && e.def.boss)) { S.t = 60; return; }   /* never sweep a boss away: he has to be beaten (review C-10, 7 Dec) */
  window.__STALL = G.enemies.map(e => ({ t: e.type, x: Math.round(e.x), y: Math.round(e.y), d: Math.round(e.d || 0), air: !!e.air, st: e.st, pack: e.pack ? e.pack.st : null, alive: e.alive }));
  console.warn('stragglers withdrew', JSON.stringify(window.__STALL));
  const pay = G.enemies.reduce((a, e) => a + ((e.def && e.def.bounty) || 0), 0); G.supply += pay;   /* they are as good as beaten: pay for them */
  for (const e of G.enemies) e.alive = false; G.enemies = [];
  RADIO.say('scout', 'The last of them are pulling back east. The line holds.', { col: '#a8e070', pri: 2 });
}
function starsFor(l) { return l >= 18 ? 3 : l >= 10 ? 2 : 1; }
// The battle goes on behind the end screen as a moving picture, but nothing in it counts any more: the numbers on the screen, in the
// report and in the newspaper stay as they were when the mission ended (24 Dec: they used to go on climbing, 18 kills to 29 in half a minute)
const SCORE = ['kills', 'lives', 'supply', 'dmgAll', 'wave', 'civDead', 'lostTowers', 'breaches', 'nukeDeath'], TALLY = ['killsBy', 'killsW', 'dmgBy', 'dmgW'];
function closeScore() {
  const O = { v: {}, m: {}, t: G.t, towers: G.towers.slice(), sold: (G.sold || []).slice(), lost: (G.lostPos || []).slice(), own: [] };
  for (const k of SCORE) O.v[k] = Array.isArray(G[k]) ? G[k].slice() : G[k];
  for (const k of TALLY) O.m[k] = Object.assign({}, G[k]);
  for (const t of new Set(O.towers.concat(O.sold, O.lost, G.squads))) O.own.push([t, t.kills, t.dealt, t.rank]);
  G.over = O;
}
function holdScore() {
  const O = G.over; for (const k of SCORE) G[k] = O.v[k];
  for (const k of TALLY) G[k] = Object.assign({}, O.m[k]);
  for (const [t, k, d, r] of O.own) { t.kills = k; t.dealt = d; t.rank = r; }
}
/* Weser Bridges are holding, Fulda Gap is */
const nameIs = n => /s$/.test(n) ? 'are' : 'is';
function endGame(r) {
  SCREEN = r; G.menu = null; G.aim = null; G.rally = null;
  updStrikes(true);   /* a strike that ends the battle is paid and counted before the medals and records are */
  statRecord(r); G.newMedals = awardMedals(r); if (!G.tut) try { makePaper(r); } catch (e) { G.paper = null; } rosterSave(); if (G.endless) G.endRank = endlessRecord();
  closeScore();
  RADIO.say('cmd', r === 'win' ? (LV === LAST && !G.endless ? 'REFORGER armour is crossing the Rhine. The Federal Republic holds. Outstanding, Blackhorse.' : `${LEVELS[LV].name} ${nameIs(LEVELS[LV].name)} holding. Good work, Blackhorse. Stand by for new orders.`) : `All stations, fall back along ${exitName(LEVELS[LV])}. The line is broken.`);
  if (r === 'win') { const s = G.opa ? opaStars(starsFor(G.lives)) : starsFor(G.lives); G.stars = s; if (!G.tut && !G.endless && s > (PROGRESS.stars[LV] || 0)) { PROGRESS.stars[LV] = s; saveProgress(PROGRESS); } AU.horn(); }
}

function stingerFire(t, so) {
  const h = firstOf(inRange(so.x, so.y, 300, e => e.air && !e.para)); if (!h) return false;
  so.stinger--; so.stCd = 2.6; so.ang = Math.atan2(h.y - h.z - so.y, h.x - so.x);
  G.proj.push({ k: 'missile', x: so.x, y: so.y, ang: so.ang - .6, spd: 120, acc: 900, max: 600, turn: 7, tg: h, dmg: 300, type: 'AP', life: 3.2, light: true, owner: t });
  FX.muzzle(so.x, so.y, so.ang, .8); FX.blob(so.x - Math.cos(so.ang) * 8, so.y - Math.sin(so.ang) * 8, RAMP.smokeL, 2, 6, 1.2, { a: .8 }); AU.missile(so.x, 'stinger');
  if (so.organic && !so.saidSt) { so.saidSt = true; paraSay(t, pick(['Stinger away! Rotary wing on the road!', 'Hind in range. Stinger out!']), { key: 'para_st', gap: 20 }); }
  if (so.stinger === 0) { if (so.organic) { delete so.stinger; so.organic = false; } else so.temp = Math.min(so.temp, 4); }   /* the stick's own gunner fights on as a rifleman once his missiles are gone */
  return true;
}
const PARA_STINGERS = 3;   /* missiles carried by the reinforced platoon's Stinger gunner (the four-man stick has none: James, 20 Dec) */
function stingerSoldier(t, so, dt) {
  so.stCd -= dt; const gx = t.rx + so.ox, gy = t.ry + so.oy, d = dist(so.x, so.y, gx, gy);
  if (d > 1.5 && !(so.dodgeT > 0)) { so._goal = [gx, gy]; const k = Math.min(1, 90 * dt / d); so.x += (gx - so.x) * k; so.y += (gy - so.y) * k; so.ang = Math.atan2(gy - so.y, gx - so.x); so.walk += 90 * dt; return; }
  if (so.stinger > 0 && so.stCd <= 0) stingerFire(t, so);
}

// ------------------------- MULTI-KILL STRIKE BONUS -------------------------
// Kills by the same gun, salvo or aircraft within ~2s count as one strike.
const STRIKE_WIN = 2.2;
function strikeKill(src, e) {
  if (src.noBonus) return;
  let k = G.strikes.find(s => s.src === src && G.t - s.t0 <= STRIKE_WIN);
  if (!k) { k = { src, t0: G.t, n: 0, bounty: 0, x: 0, y: 0 }; G.strikes.push(k); }
  k.n++; k.bounty += e.def.boss ? 0 : e.def.bounty; k.x += e.x; k.y += e.y;
}
function strikeBonus(n, bounty) { return n < 3 ? 0 : Math.min(300, Math.round(3 * (n - 2) * (n + 1) / 2 + bounty * .1 * (n - 2))); }
function strikeCall(src) {
  if (src.type && src.type !== 'para') return ['t', src];
  if (src.type === 'para') return ['para'];
  if (src.mine) return ['sapper'];
  return [src.ah64 ? AH64.call : { a10: 'hog', f111: 'pig', apache: 'SNAKE 6', f104: F104.call }[src.k] || 'cmd'];
}
function updStrikes(flush) {
  const keep = [];
  for (const k of G.strikes) {
    if (!flush && G.t - k.t0 <= STRIKE_WIN + .2) { keep.push(k); continue; }
    const b = strikeBonus(k.n, k.bounty); if (!b) continue;
    G.supply += b; G.bonus += b; G.bestStrike = Math.max(G.bestStrike, k.n); statCombo(k);
    const x = k.x / k.n, y = k.y / k.n, lab = k.n >= 8 ? 'DEVASTATING STRIKE' : k.n >= 5 ? 'GOOD EFFECT ON TARGET' : 'MULTI-KILL';
    floater(x, y - 34, `${lab} ×${k.n}  +${b}`, k.n >= 8 ? '#ff9a4a' : '#ffe08a', 2.2, k.n >= 5 ? 26 : 22);   // one line: what happened and what it paid
    AU.coin(); if (k.n >= 5) setTimeoutG(.12, () => AU.coin());
    if (k.n >= 5) {
      const [who, t] = strikeCall(k.src), line = pick([`Good effect on target! ${k.n} enemy destroyed in one strike.`, `That is ${k.n} confirmed in one go. They are bunched up, keep it coming!`, `Splash ${k.n}! Whole section gone.`]);
      if (who === 't') tsay(t, line, { gap: 0, pri: 1 }); else RADIO.say(who, line, { pri: 1 });
      if (!G.hintSeen.multikill) HINTS.add('multikill');
    }
  }
  G.strikes = keep;
}
