// ---------------------------------------------------------------------------
// SOVIET SUPPORT ARMS: combat engineers (mine clearing, pontoon bridging),
// divisional artillery with counter-battery fire, and two new command bosses.
// ---------------------------------------------------------------------------
Object.assign(EDEF, {
  eng: { name: 'Combat Engineer', hp: 70, spd: 32, arm: 0, bounty: 8, lives: 1, block: 'yes', dps: 5, r: 6 },
  bossSpot: { name: 'PRP-3 Artillery Spotter', hp: 2600, spd: 24, arm: 2, bounty: 300, lives: 6, block: 'no', dps: 0, r: 14, boss: true },
  bossCmd: { name: 'BMP Command Group', hp: 3400, spd: 22, arm: 2, bounty: 350, lives: 8, block: 'no', dps: 0, r: 15, boss: true },
});
Object.assign(THREAT, {
  eng: 'Sappers. They stop to lift your mines and Claymores, and on river maps they build a pontoon bridge to open a shortcut. Kill them on the bank.',
  bossSpot: 'Artillery observation vehicle. While it lives, Soviet guns fire far more often and harder. Kill it fast.',
  bossCmd: 'Regimental command post. Units near it move faster and shrug off damage. Cannot be blocked.',
});
Object.assign(NAME1, { eng: 'sappers', bossSpot: 'the artillery spotter', bossCmd: 'the command group' });
Object.assign(SHORT, { eng: 'Sapper', bossSpot: 'spotter', bossCmd: 'command BMP' });
Object.assign(PLURAL, { eng: 'sappers', bossSpot: 'an artillery spotter', bossCmd: 'a regimental command group' });
Object.assign(ENEMY_INFO, {
  eng: { title: 'Combat engineer', weap: 'AKS-74, mine detector, demolition charges', weak: 'Any infantry fire. Kill them before they clear your mines or finish a bridge.' },
  bossSpot: { title: 'PRP-3 "Val" artillery spotter', weap: 'Small Fred radar, laser rangefinder, 7.62mm MG', weak: 'Cannot be blocked. Kill it and the barrages slacken.' },
  bossCmd: { title: 'BMP-1KSh command vehicle', weap: 'Radio masts, 7.62mm MG, escorts', weak: 'Cannot be blocked. Units inside its ring move 30% faster and take 30% less damage.' },
});
Object.assign(SIGHT, {
  eng: 'Sappers with mine detectors! They are going to lift our mines.',
  bossSpot: 'Command vehicle with a radar mast, that is an artillery spotter! It is calling fire on us!',
  bossCmd: 'Command BMP with a forest of antennas. That is regimental HQ, and everything around it is moving faster!',
});
HINT_TXT.eng = ['Combat engineers', 'Sappers stop to lift your minefields and Claymores. On river maps they head for the bank and build a pontoon bridge, opening a shortcut for everything behind them. Kill them while they work.'];
HINT_TXT.bridge = ['Pontoon bridge', 'The engineers have bridged the river. Some enemies will now take the shortcut, so cover the new crossing.'];
HINT_TXT.sovArty = ['Soviet artillery', 'Soviet guns off the map shell your positions. Each barrage gives away the battery: your artillery fires back automatically. Enough counter-battery fire silences it for a while. MLRS and the 8-inch are best at it.'];
HINT_TXT.bossSpot = ['Artillery spotter', 'The PRP-3 directs Soviet artillery. While it is alive, barrages come three times as often. Kill it first.'];
HINT_TXT.bossCmd = ['Command group', 'The BMP command post rallies everything within its red ring: 30% faster and 30% tougher. Strike the command vehicle, not the escorts.'];

// -------------------------------- engineers ---------------------------------
function rawPath(pts) { const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1])); return { pts, cum, len: cum[cum.length - 1] }; }
let BASE_PATHS = 0;
function findBridgeSite() {
  if (!RIVERP) return null; let best = null;
  PATHS.forEach((P, pi) => {
    const N = P.pts.length;
    for (let i = 0; i < N; i += 6) for (let j = i + 12; j < N; j += 6) {
      const a = P.pts[i], b = P.pts[j], dp = P.cum[j] - P.cum[i], e = dist(a[0], a[1], b[0], b[1]);
      if (P.cum[i] < 200 || P.len - P.cum[j] < 220 || dp < 240 || e < 90 || e > 440 || e > dp * .88 || dp - e < 45) continue;
      if (riverD(a[0], a[1]) < 40 || riverD(b[0], b[1]) < 40) continue;
      let wet = false, clash = false;
      for (let k = 1; k < 12; k++) { const x = lerp(a[0], b[0], k / 12), y = lerp(a[1], b[1], k / 12); if (riverD(x, y) < 10) wet = true; if (k > 2 && k < 10 && nearestRoad(x, y).d < 32) clash = true; if (k > 1 && k < 11 && (blockedAt(x, y, 4, true) || inPosition(x, y, 12))) clash = true; }
      if (!wet || clash) continue;
      const gain = dp - e; if (!best || gain > best.gain) best = { path: pi, i, j, s1: P.cum[i], gain, a, b };
    }
  });
  return best;
}
function setupEngineers() {
  PATHS.length = BASE_PATHS || PATHS.length; BASE_PATHS = PATHS.length;
  G.bsite = feat('engineers') ? findBridgeSite() : null;
  if (G.bsite) Object.assign(G.bsite, { prog: 0, done: false, idx: -1 });
}
function openBridge() {
  const S = G.bsite, P = PATHS[S.path], pts = P.pts.slice(0, S.i + 1), n = Math.ceil(dist(S.a[0], S.a[1], S.b[0], S.b[1]) / 8);
  for (let k = 1; k < n; k++) pts.push([lerp(S.a[0], S.b[0], k / n), lerp(S.a[1], S.b[1], k / n)]);
  for (const p of P.pts.slice(S.j)) pts.push(p);
  S.done = true; S.idx = PATHS.length; PATHS.push(rawPath(pts));
  RADIO.say('scout', `They have a pontoon bridge across the river ${placeName(S.a[0], S.a[1])}! Traffic is using the shortcut!`, { col: '#ff8a6a', pri: 2 });
  HINTS.add('bridge'); AU.build(S.a[0]);
}
function updEngineer(e, dt) {
  const T = e.task;
  if (T) {
    T.t -= dt; e.tang = Math.atan2(T.y - e.y, T.x - e.x);
    if (Math.random() < dt * 4) FX.puffDust(T.x + rand(-4, 4), T.y + rand(-3, 3), 1, .4);
    if (T.t > 0) return true;
    if (T.kind === 'mine') { G.mines = G.mines.filter(m => m !== T.m); FX.puffDust(T.x, T.y, 4, .7); }
    else if (T.kind === 'clay' && T.c.armed) { T.c.armed = false; T.c.cd = 25; FX.puffDust(T.x, T.y, 3, .6); if (G.towers.includes(T.t2)) tsay(T.t2, 'Sappers cut our Claymore wire!', { k: 'clcut', gap: 20, pri: 1 }); }
    e.task = null; return false;
  }
  // lift mines and Claymores close to the road ahead
  e.scan = (e.scan || 0) - dt;
  if (e.scan <= 0) {
    e.scan = .3; const fx = Math.cos(e.ang), fy = Math.sin(e.ang), ahead = (x, y) => (x - e.x) * fx + (y - e.y) * fy > -6 && dist(x, y, e.x, e.y) < 48;
    const m = G.mines.find(m => ahead(m.x, m.y) && !G.enemies.some(o => o !== e && o.task && o.task.m === m));
    if (m) { e.task = { kind: 'mine', m, x: m.x, y: m.y, t: 1.8 }; if (!G.sapSaid) { G.sapSaid = true; RADIO.say('sapper', `Enemy sappers are lifting our mines ${placeName(m.x, m.y)}!`, { pri: 1 }); } return true; }
    for (const t of G.towers) if (t.clay) for (const c of t.clay) if (c.armed && ahead(c.x, c.y)) { e.task = { kind: 'clay', c, t2: t, x: c.x, y: c.y, t: 1.4 }; return true; }
  }
  // build the pontoon bridge
  const S = G.bsite;
  if (S && !S.done && e.path === S.path && e.d >= S.s1 - 6) {
    if (!S.started) { S.started = true; RADIO.say('scout', `Engineers on the riverbank ${placeName(S.a[0], S.a[1])}. They are bringing up bridging pontoons!`, { col: '#ff8a6a', pri: 2 }); }
    S.prog += dt / 20; e.tang = Math.atan2(S.b[1] - e.y, S.b[0] - e.x);
    if (Math.random() < dt * 3) FX.puffDust(lerp(S.a[0], S.b[0], S.prog * .5) + rand(-6, 6), lerp(S.a[1], S.b[1], S.prog * .5), 1, .5);
    if (S.prog >= 1) { openBridge(); e.P = PATHS[S.idx]; e.path = S.idx; return false; }
    return true;
  }
  return false;
}
function drawBridgeSite(c) {
  const S = G && G.bsite; if (!S || (!S.started && !S.done)) return;
  const f = S.done ? 1 : clamp(S.prog, 0, 1), ax = S.a[0] / 2, ay = S.a[1] / 2, bx = S.b[0] / 2, by = S.b[1] / 2;
  const ex = lerp(ax, bx, f), ey = lerp(ay, by, f), len = Math.hypot(ex - ax, ey - ay), ux = (bx - ax) / Math.hypot(bx - ax, by - ay), uy = (by - ay) / Math.hypot(bx - ax, by - ay);
  for (let k = 0; k < len; k++) {
    const x = ax + ux * k, y = ay + uy * k, wet = RIVERP && riverD(x * 2, y * 2) < 14;
    c.fillStyle = wet ? (k % 4 < 3 ? '#4a5030' : '#2a2e1c') : '#7a6a48'; c.fillRect(Math.round(x - uy * 2), Math.round(y + ux * 2) - 1, 1, 1);
    c.fillStyle = wet ? '#5a6038' : '#8a7a56'; c.fillRect(Math.round(x), Math.round(y), 2, 2);
    c.fillStyle = wet ? '#2a2e1c' : '#6a5a3e'; c.fillRect(Math.round(x + uy * 2), Math.round(y - ux * 2), 1, 1);
  }
}
// ---------------------------- Soviet artillery ------------------------------
function sartInit() { G.sart = feat('sovArty') ? { str: 100, cd: rand(30, 45), located: 0, dead: false, respawn: 0, n: 0 } : null; }
function spotterAlive() { return G.enemies.some(e => e.alive && e.type === 'bossSpot'); }
function updSovArty(dt) {
  const A = G.sart; if (!A || !G.wave || !G.towers.length) return;
  const spot = spotterAlive();
  if (A.dead) { A.respawn -= dt; if (A.respawn <= 0 && !spot) { A.dead = false; A.str = 100; A.cd = rand(20, 30); RADIO.say('scout', 'New muzzle flashes east of the border. They have moved another battery up.', { pri: 1 }); } }
  A.located = Math.max(0, A.located - dt);
  if (A.located > 0) counterBattery(A);
  if (A.dead && !spot) return;
  A.cd -= dt * (spot ? 3 : 1); if (A.cd > 0) return;
  A.cd = rand(30, 42);
  const blind = typeof sovBlind === 'function' && sovBlind() && !spot, cand = G.towers.filter(t => !t.lifted);
  const T = blind ? pick(cand) : cand.sort((a, b) => (b.level + (b.type === 'arty' ? 2 : 0) + Math.random() * 2) - (a.level + (a.type === 'arty' ? 2 : 0) + Math.random() * 2))[0]; if (!T) return;
  const n = spot ? 10 : 4 + Math.round(A.str / 20), barrage = { t: T, hit: false };
  RADIO.say('cmd', pick([`Incoming! Artillery ${placeName(T.x, T.y)}!`, 'Shell warning! Get down!', `Rounds inbound on ${towerCall(T)}!`]), { col: '#ff8a6a', pri: 2, key: 'sart', gap: 6 });
  const sp = (blind ? 1.9 : 1) * sovAimMul(); for (let i = 0; i < n; i++) { const x1 = T.x + rand(-55, 55) * sp, y1 = T.y + rand(-45, 45) * sp; G.proj.push({ k: 'sshell', x0: WW + 60, y0: clamp(y1 + rand(-160, 160), 0, WH), x1, y1, t: -i * .28 - .8, T: 1.9, H: 120, x: WW + 60, y: y1, z: 0, barrage }); }
  A.located = 14; A.n++; for (const t of G.towers) t.cbDone = false;
  if (typeof foSpotBattery === 'function') foSpotBattery(A);   // a forward observer out on the ground plots the guns too
  HINTS.add('sovArty', 2);
}
function updSShell(p, dt) {
  p.t += dt; if (p.t < 0) return true;
  if (!p.wh && p.T - p.t < .9) { p.wh = true; AU.whistle(p.x1, .8); }
  const f = Math.min(1, p.t / p.T); p.x = lerp(p.x0, p.x1, f); p.y = lerp(p.y0, p.y1, f); p.z = 4 * p.H * f * (1 - f);
  if (f < 1) return true;
  const open = G.squads.some(q => !q.gone && q.soldiers.some(s => s.alive && !s.away && !(s.z > 0) && dist(s.x, s.y, p.x1, p.y1) < 52));
  if (open) { FX.explode(p.x1, p.y1, .6, { air: true, z: 20, noCrater: true, noShake: true }); for (let i = 0; i < 12; i++) { const a = rand(0, TAU), d = Math.sqrt(Math.random()) * 46; FX.puffDust(p.x1 + Math.cos(a) * d, p.y1 + Math.sin(a) * d * .8, 1, .35); } AU.explosion(p.x1, .7, p.y1, 'air');
    for (const q of G.squads) for (const s of q.soldiers) if (s.alive && !s.away && !(s.z > 0)) { const d = dist(s.x, s.y, p.x1, p.y1); if (d < 46) { s.hp -= 40 * (1 - .3 * d / 46); if (s.hp <= 0) killSoldier(s); } } }
  else { FX.explode(p.x1, p.y1, .95); hurtFriendly(p.x1, p.y1, 32, 32); }
  const t = p.barrage.t; if (!p.barrage.hit && G.towers.includes(t) && dist(p.x1, p.y1, t.x, t.y) < 40) { p.barrage.hit = true; suppressTower(t, 3, pick(['We are under artillery fire! Crews in the holes!', 'Shells landing right on us!'])); }
  return false;
}
const CB_DMG = t => t.branch === 'A' ? (t.level >= 5 ? 40 : 30) : t.branch === 'B' ? (t.level >= 5 ? 45 : 35) : 6 + t.level * 4;
function counterBattery(A) {
  for (const t of G.towers) {
    if (t.type !== 'arty' || t.cbDone || t.lifted || t.supT > 0) continue;
    t.cbDone = true; t.ang = 0; t.recoil = .6;
    const [mx, my] = muzzle(t, 14); FX.muzzle(mx, my, 0, 1.6); AU.artyFire ? AU.artyFire(t.x) : AU.tankgun(t.x);
    for (let k = 0; k < (t.branch === 'B' ? 4 : 1); k++) G.proj.push({ k: 'cbshell', x0: mx, y0: my, x1: WW + 80, y1: my + rand(-60, 60), t: -k * .15, T: 1.4, H: 140, x: mx, y: my, z: 0, dmg: CB_DMG(t) * (typeof foOut === 'function' && foOut() ? 1.4 : 1) / (t.branch === 'B' ? 4 : 1), t0: t, rocket: t.branch === 'B' });
    if (!A.cbSaid) { A.cbSaid = true; tsay(t, 'Counter-battery mission! Enemy guns located, firing for effect.', { gap: 0, pri: 1 }); }
  }
}
function updCBShell(p, dt) {
  p.t += dt; if (p.t < 0) return true;
  const f = Math.min(1, p.t / p.T); p.x = lerp(p.x0, p.x1, f); p.y = lerp(p.y0, p.y1, f); p.z = 4 * p.H * f * (1 - f);
  if (p.rocket && Math.random() < .6) FX.blob(p.x, p.y, RAMP.smokeL, 1, rand(2, 4), rand(.8, 1.4), { z: p.z, a: .7 });
  if (f < 1) return true;
  const A = G.sart; if (!A || A.dead) return false;
  A.str -= p.dmg; AU.distant && Math.random() < .5 && AU.distant();
  if (A.str <= 0) { A.dead = true; A.respawn = 110 * (typeof foOut === 'function' && foOut() ? 1.6 : 1); A.located = 0; A.cbSaid = false; G.supply += 40; floater(wX(LW - 180), wY(160), '+40 BATTERY SILENCED', '#ffd84a', 2.2, 22); RADIO.say('arty', 'Counter-battery: good effect on target. Enemy battery is silenced!', { pri: 2 }); }
  return false;
}
function drawSovArtyHUD() {
  const A = G.sart; if (!A) return;
  const x = 12, y = 146, hv = isHover('sart'); panel(x, y, 200, 30, hv ? 1 : .88);
  T('ENEMY ARTY', x + 10, y + 15, 16, '#a8a088', 'left', FH, 1);
  if (A.dead && !spotterAlive()) T('SILENCED', x + 190, y + 16, 18, '#a8e070', 'right');
  else { ctx.fillStyle = '#2a0c08'; ctx.fillRect(x + 128, y + 10, 60, 10); ctx.fillStyle = A.located > 0 ? (Math.floor(performance.now() / 200) % 2 ? '#ffd84a' : '#d8301e') : '#d8301e'; ctx.fillRect(x + 128, y + 10, 60 * clamp(A.str / 100, 0, 1), 10); }
  hitR(x, y, 200, 30, () => { }, { title: 'Soviet divisional artillery', sub: A.dead ? 'Silenced, a new battery will move up' : `Strength ${Math.max(0, Math.round(A.str))}%` + (A.located > 0 ? '  ·  LOCATED' : ''), lines: ['Barrages shell your positions every 30–40s', 'Each barrage gives the battery away: your artillery fires back for 14s', 'Counter-battery: M109 6–18, 8-inch 30–40, MLRS 35–45 per mission', spotterAlive() ? 'A PRP-3 spotter is directing fire: barrages come three times as often!' : ''].filter(Boolean) }, { id: 'sart' });
}
// ------------------------------- new bosses ---------------------------------
function updBossExtras(dt) {
  const cmds = G.enemies.filter(e => e.alive && e.type === 'bossCmd');
  const cps = G.enemies.filter(e => e.alive && e.type === 'r145');
  for (const e of G.enemies) e.rally = e.air || e.type === 'bossCmd' ? false : cmds.some(c => dist(c.x, c.y, e.x, e.y) < 130) ? 1 : e.type !== 'r145' && cps.some(c => dist(c.x, c.y, e.x, e.y) < 100) ? 2 : false;
}
function bossIntro(e) {
  if (e.type === 'bossSpot') { RADIO.say('scout', SIGHT.bossSpot, { col: '#ff8a6a', pri: 2 }); HINTS.add('bossSpot'); AU.horn(); }
  if (e.type === 'bossCmd') { RADIO.say('scout', SIGHT.bossCmd, { col: '#ff8a6a', pri: 2 }); HINTS.add('bossCmd'); AU.horn(); for (let i = 0; i < 4; i++) spawnEnemy(i < 2 ? 'bmp' : 't80', e.path, Math.max(0, e.d - 30 - i * 26), undefined, e.P); }
}
function drawEnemyExtra(c, e) {
  const x = e.x / 2, y = e.y / 2; drawNewUnitExtra(c, e, x, y);
  if (e.type === 'bossCmd') { for (const [ox, oy, h] of [[-4, -2, 11], [-1, 3, 9], [3, -3, 13]]) { pline(c, x + ox, y + oy, x + ox + 1, y + oy - h, 'rgba(20,20,16,.9)'); c.fillStyle = '#c8281e'; c.fillRect(Math.round(x + ox + 1), Math.round(y + oy - h), 3, 2); } }
  if (e.type === 'bossSpot') { const a = G.t * 3, tx = x + Math.cos(e.ang) * 1, ty = y + Math.sin(e.ang) * 1 - 2; pline(c, tx - Math.cos(a) * 5, ty - Math.sin(a) * 2, tx + Math.cos(a) * 5, ty + Math.sin(a) * 2, '#c8ccc0'); pline(c, tx, ty, tx, ty - 5, 'rgba(20,20,16,.9)'); }
  if (e.type === 'eng') { const a = e.ang; pline(c, x + Math.cos(a) * 2, y + Math.sin(a) * 2, x + Math.cos(a) * 6, y + Math.sin(a) * 6, 'rgba(30,30,24,.9)'); c.fillStyle = '#8a8a70'; c.fillRect(Math.round(x + Math.cos(a) * 6), Math.round(y + Math.sin(a) * 6), 1, 1); }
  if (e.rally && Math.floor(G.t * 3 + e.id) % 3 === 0) { c.fillStyle = '#ff5a3a'; c.fillRect(Math.round(x) - 1, Math.round(y - e.r / 2 - 6), 3, 1); c.fillRect(Math.round(x), Math.round(y - e.r / 2 - 7), 1, 1); }
}
function drawCmdRings() {
  for (const e of G.enemies) if (e.alive && e.type === 'bossCmd' && e.vis !== false) { ctx.save(); ctx.strokeStyle = 'rgba(255,70,40,.55)'; ctx.lineWidth = 2; ctx.setLineDash([8, 8]); ctx.lineDashOffset = -performance.now() / 50; ctx.beginPath(); ctx.arc(e.x, e.y, 130, 0, TAU); ctx.stroke(); ctx.restore(); }
}
