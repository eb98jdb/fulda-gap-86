// ---------------------------------------------------------------------------
// NIGHT, PERSISTENT ROSTER, ENDLESS MODE
// ---------------------------------------------------------------------------
WX.night = { name: 'Night', icon: 'night', dark: .1, night: 1, rain: 0, fog: 0, cloud: .3, storm: 0, range: .8, mud: 1, heli: 1, f111Scatter: 1.2, paraScatter: 1.6, stinger: 1, a10: false, para: true,
  met: 'Darkness falling over the valley. Hogs are day-only, they are grounded until first light.', eff: ['Tower range −20% unless thermals are on', 'Vision greatly reduced; flares and fires light the ground', 'A-10s GROUNDED', 'Paratroopers scatter 60% wider'] };
WXV.night = 0;
HINT_TXT.night = ['Night', 'At night your positions see and shoot less far. Mortar crews fire illumination flares over the enemy, and burning wrecks light the road. Thermal sights cut through the dark: save them for night waves.'];
// ------------------------------- night ---------------------------------------
function updNight(dt) {
  WXV.night = lerp(WXV.night, wx().night || 0, Math.min(1, dt * .35));
  G.flares = G.flares || [];
  const [fwx, fwy] = windXY(); for (const f of G.flares) { f.t += dt; f.z = Math.max(0, f.z - dt * 5); f.x += fwx * .4 * dt; f.y += fwy * .4 * dt; f.sw = Math.sin(f.t * 1.4) * 5; f.br = (f.t > 19 ? clamp((24 - f.t) / 5, 0, 1) : 1) * (.85 + .15 * Math.sin(f.t * 23) * Math.sin(f.t * 7)); if (Math.random() < dt * 10) FX.blob(f.x + f.sw, f.y, RAMP.smokeL, 1, 2, 2, { z: f.z + 4, vz: 3, a: .5 }); FX.light(f.x + f.sw, f.y, 190 * f.br, .12, 'warm', .5 * f.br, f.z); }
  G.flares = G.flares.filter(f => f.t < 24);
  if (Math.max(WXV.night, todGrade().dark) < .42 || !G.spawning && !G.enemies.length) return;
  G.flareT = (G.flareT ?? 3) - dt; if (G.flareT > 0 || G.flares.length >= 3) return;
  G.flareT = rand(7, 11);
  const tgt = firstOf(G.enemies.filter(e => e.alive && !e.air)); if (!tgt) return;
  const q = pathAt(tgt.P, Math.min(tgt.P.len, tgt.d + rand(40, 120)));
  G.flares.push({ x: q.x + rand(-30, 30), y: q.y + rand(-20, 20), z: 110, t: 0 }); AU.noiseHit({ x: q.x, f: 1800, dec: .1, gain: .25, rev: .4 });
  if (!G.flareSaid) { G.flareSaid = true; RADIO.say('MORTAR', 'Illumination, over the road. Lighting them up.', { pri: 0 }); }
}
function nightVision(mark) { for (const f of G.flares || []) mark(f.x, f.y, 170); for (const w of G.wrecks) if (w.t < 12) mark(w.x, w.y, 70); for (const t of TF.burning) mark(t.x, t.y, 60); }
let NIGHT_CV = null;
// ------------------------------- time of day ----------------------------------
// each mission runs through part of a day (start and end hour): dawn light, a hard noon, golden evenings, dusk
const LVLTOD = [[5.4, 9], [9, 13], [11, 15], [15.5, 19.6], [5.2, 9], [12, 16], [16, 20], [6, 10], [13, 17], [15, 19.5], [7.2, 11], [12, 15.5], [14.2, 17.6], [6.8, 10.5], [15, 18.8], [7, 11], [13, 16.5], [6.6, 10], [11, 15], [8, 12], [13, 16.5], [15, 19], [7, 10.5], [10, 14], [8.5, 12.5], [13, 16.5], [7.5, 11], [14.5, 18.4], [9, 13], [15.5, 19.4]];
function todHour() {
  if (!G) return 12; const r = ENDLESS ? [10, 14] : LVLTOD[LV] || [10, 14];
  const p = clamp((Math.max(0, G.wave - 1) + (G.wave ? Math.min(1, (G.waveClock || 0) / 55) : 0)) / Math.max(1, WAVES.length), 0, 1);
  return lerp(r[0], r[1], p);
}
// winter days are short: the light goes earlier
function todGrade() {
  const h = todHour(), w = WINTER ? 1 : 0, rise = 6.6 + w * .9, set = 18.2 - w * 1.6;
  let dark = 0, tint = null;
  if (h < rise) { const k = clamp((rise - h) / 1.6, 0, 1); dark = k * .5; tint = [lerp(255, 120, k), lerp(160, 120, k), lerp(120, 190, k), .13]; }
  else if (h < rise + 1.8) { const k = 1 - (h - rise) / 1.8; tint = [255, 190, 130, .1 * k]; }
  else if (h > set) { const k = clamp((h - set) / 1.8, 0, 1); dark = k * .55; tint = [lerp(255, 70, k), lerp(140, 90, k), lerp(80, 170, k), .14]; }
  else if (h > set - 2.2) { const k = 1 - (set - h) / 2.2; tint = [255, 170, 90, .11 * k]; }
  return { h, dark, tint };
}
function drawTOD(c, x, y, w, h) {
  if (!G || SCREEN === 'title' || G.thermT > 0) return;
  const g = todGrade(); if (!g.tint || g.tint[3] < .01) return;
  c.save(); if (QUAL.lv < 2) { c.globalCompositeOperation = 'soft-light'; c.fillStyle = `rgba(${g.tint[0] | 0},${g.tint[1] | 0},${g.tint[2] | 0},${Math.min(1, g.tint[3] * 3.2).toFixed(3)})`; c.fillRect(x, y, w, h); }
  c.globalCompositeOperation = 'source-over'; c.fillStyle = `rgba(${g.tint[0] | 0},${g.tint[1] | 0},${g.tint[2] | 0},${(g.tint[3] * .35).toFixed(3)})`; c.fillRect(x, y, w, h); c.restore();
}
let NIGHT2 = true;   /* richer night lighting (flag kept for before/after comparisons) */
function drawNight() {
  const n = Math.max(WXV.night, G && SCREEN !== 'title' ? todGrade().dark : 0); if (n < .02 || !G) return;
  const k = QUAL.lv >= 1 ? .5 : 1;   // the darkness is soft: half resolution is invisible and a quarter of the work
  if (!NIGHT_CV || NIGHT_CV.width !== LW * k) NIGHT_CV = mkCanvas(LW * k, LH * k);
  const c = NIGHT_CV.getContext('2d'), cx = camX(), cy = camY(), th = G.thermT > 0 || (typeof satFalseK === 'function' && satFalseK() > .5), LS = lightSpr(), few = QUAL.lv >= 1;
  c.setTransform(k, 0, 0, k, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, LW, LH);
  c.fillStyle = `rgba(4,8,20,${(n * (th ? .25 : .74)).toFixed(3)})`; c.fillRect(0, 0, LW, LH);
  c.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r, a) => { r *= ZOOM; const sx = (x - cx) * ZOOM, sy = (y - cy) * ZOOM; if (sx < -r || sy < -r || sx > LW + r || sy > LH + r) return; c.globalAlpha = a; c.drawImage(LS, sx - r, sy - r, r * 2, r * 2); };
  for (const f of G.flares || []) hole(f.x + (f.sw || 0), f.y - f.z * .3, 200 * (f.br ?? 1), .9 * (f.br ?? 1));
  if (typeof BLD !== 'undefined') BLD.nightHoles(hole);   /* lit windows (20 Dec) */
  // at reduced quality only the brightest lights are drawn: dozens of overlapping muzzle flashes look the same as a few
  const lam = L => clamp(L.a * (1 - L.t / L.life), 0, .9), capL = QUAL.lv >= 2 ? 16 : QUAL.lv >= 1 ? 28 : 1e9;
  const LL = capL < FX.L.length ? FX.L.filter(L => lam(L) >= .12).sort((p, q) => lam(q) * q.r - lam(p) * p.r).slice(0, capL) : FX.L;
  const N2 = NIGHT2 && !th, wf = w => w.t < 9 ? 1 : N2 ? clamp(1 - (w.t - 9) / 9, 0, 1) : w.t < 12 ? 1 : 0;   /* night: a burning wreck keeps lighting its patch for half a minute, fading */
  for (const L of LL) hole(L.x, L.y - (L.z || 0), Math.min(N2 ? 320 : 260, L.r * (N2 && L.kind === 'hot' ? 1.9 : 1.3)), N2 ? Math.min(.95, lam(L) * 1.25) : lam(L));
  for (const t of TF.burning) hole(t.x, t.y, N2 ? 95 : 70, N2 ? .8 : .7);
  const nukes = (G.nukes || []).map(n => { const S = n.s || 1, t = n.t / Math.sqrt(S); return { x: n.x, y: n.y, S, a: 1 - nkS(4, 13, t), z: 2 * S * nkRise(t) }; }).filter(q => q.a > .01);
  for (const q of nukes) { hole(q.x, q.y - q.z, 260 * q.S, q.a); hole(q.x, q.y - q.z * .4, 300 * q.S, .8 * q.a); }   /* a nuclear cloud lights itself and the country round it until its fire dies */
  for (const t of G.towers) hole(t.x, t.y, 34, .35);
  if (G.igb) for (const T of G.igb.towers) if (T.alive) { const a = Math.PI + Math.sin(G.t * .45 + T.lit) * .7; for (let j = 1; j <= 5; j++) hole(T.x + Math.cos(a) * 28 * j, T.y + Math.sin(a) * 17 * j, 10 + 7 * j, .3 + .08 * j); }   /* East German searchlights sweeping the strip */
  for (const w of G.wrecks) if (!(w.fall > 0)) { const f = wf(w); if (f > 0) hole(w.x, w.y, N2 ? 80 : 60, (N2 ? .65 : .5) * f); }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  if (k < 1) { ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(NIGHT_CV, 0, 0, LW, LH); ctx.restore(); } else ctx.drawImage(NIGHT_CV, 0, 0);
  // fires throw a warm orange pool, flares a cold white one, so the eye finds the fight in the dark
  if (!th && QUAL.lv < 3) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.imageSmoothingEnabled = true;
    const glow = (x, y, r, col, a) => { r *= ZOOM; const sx = (x - cx) * ZOOM, sy = (y - cy) * ZOOM; if (a < .01 || sx < -r || sy < -r || sx > LW + r || sy > LH + r) return; ctx.globalAlpha = Math.min(1, a * n); ctx.drawImage(lightSpr(col), sx - r, sy - r, r * 2, r * 2); };
    for (const w of G.wrecks) if (!(w.fall > 0)) { const f = wf(w); if (f > 0) glow(w.x, w.y, N2 ? 70 : 55, '255,120,40', (N2 ? .3 : .16) * f * (.8 + .2 * Math.sin(G.t * 13 + w.x) * Math.sin(G.t * 7.3 + w.y))); }
    for (const t of TF.burning) glow(t.x, t.y, N2 ? 85 : 60, '255,110,30', (N2 ? .26 : .14) * (.85 + .15 * Math.sin(G.t * 11 + t.x)));
    if (G.igb) for (const T of G.igb.towers) if (T.alive) { const a = Math.PI + Math.sin(G.t * .45 + T.lit) * .7; glow(T.x + Math.cos(a) * 140, T.y + Math.sin(a) * 85, 46, '230,240,255', .3); }
    for (const L of (few ? LL.slice(0, 16) : FX.L)) if (L.kind === 'warm') glow(L.x, L.y - (L.z || 0), Math.min(N2 ? 240 : 200, L.r * (N2 ? 1.2 : 1)), '255,150,60', clamp(L.a * (1 - L.t / L.life), 0, 1) * (N2 ? .36 : .22));
      else if (N2 && L.kind === 'hot') glow(L.x, L.y - (L.z || 0), Math.min(240, L.r * 1.6), '255,214,140', clamp(L.a * (1 - L.t / L.life), 0, 1) * .4);   /* gun flashes and blasts throw a brief yellow-white pool over the men and vehicles beside them */
    for (const q of nukes) glow(q.x, q.y - q.z * .5, 330 * q.S, '255,130,50', .3 * q.a);
    for (const f of G.flares || []) glow(f.x + (f.sw || 0), f.y - f.z * .3, 190, '230,235,255', .1 * (f.br ?? 1));
    // tracer glows in the dark: each live tracer is redrawn as a soft streak over the night
    ctx.lineCap = 'round'; for (const p of FX.P) if (p.k === 'ln') { const f = 1 - p.t / p.life; if (f <= 0) continue; const x0 = (p.x - cx) * ZOOM, y0 = (p.y - cy) * ZOOM, x1 = (p.x2 - cx) * ZOOM, y1 = (p.y2 - cy) * ZOOM;
      ctx.globalAlpha = Math.min(1, f * n * .55); ctx.strokeStyle = p.col; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
    ctx.restore();
  }
  // the flares themselves
  ctx.save();
  for (const f of G.flares || []) { const sw = f.sw || 0, sx = (f.x + sw - cx) * ZOOM, sy = (f.y - f.z * .3 - cy) * ZOOM, Z = Math.max(1, ZOOM * .7), px = sx - sw * ZOOM * .9, py = sy - 16 * Z;
    // the parachute above it, swinging, with its shroud lines
    ctx.strokeStyle = 'rgba(210,214,206,.75)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(px - 6 * Z, py + 2 * Z); ctx.moveTo(sx, sy); ctx.lineTo(px + 6 * Z, py + 2 * Z); ctx.moveTo(sx, sy); ctx.lineTo(px, py + 2 * Z); ctx.stroke();
    ctx.fillStyle = 'rgba(226,228,218,.9)'; ctx.beginPath(); ctx.ellipse(px, py + 1 * Z, 7 * Z, 3.2 * Z, -sw * .05, Math.PI, 0); ctx.fill(); ctx.fillStyle = 'rgba(160,164,150,.9)'; ctx.fillRect(px - 7 * Z, py + Z, 14 * Z, Math.max(1, Z * .6));
    ctx.fillStyle = '#fff6d0'; ctx.fillRect(Math.round(sx) - 2, Math.round(sy) - 2, 4, 4); ctx.fillStyle = 'rgba(255,240,200,.25)'; ctx.beginPath(); ctx.arc(sx, sy, 10, 0, TAU); ctx.fill(); }
  ctx.restore();
}
// --------------------------- persistent roster -------------------------------
const RANKS = [{ k: 0, name: 'Green', dmg: 1, rate: 1 }, { k: 25, name: 'Veteran', dmg: 1.05, rate: 1.07 }, { k: 75, name: 'Hardened', dmg: 1.1, rate: 1.14 }, { k: 160, name: 'Elite', dmg: 1.15, rate: 1.22 }];
PROGRESS.roster = PROGRESS.roster || {};
function rosterKey(t) { return t.type + (t.num || 1); }
function rosterOf(t) { const k = rosterKey(t); return PROGRESS.roster[k] || (PROGRESS.roster[k] = { kills: 0, cmdr: pick(NATO_NAMES), missions: 0 }); }
function totalKills(t) { return (rosterOf(t).kills || 0) + (t.kills || 0) - (t.rkSaved || 0); }
function rankOf(t) { const k = totalKills(t); let r = 0; RANKS.forEach((R, i) => { if (k >= R.k) r = i; }); return r; }
function vet(t) { return RANKS[t.rank || 0]; }
function rosterJoin(t) { if (G.endless === undefined) { } const R = rosterOf(t); t.cmdr = R.cmdr; if (t.type === 'rap') t.cmdr = RAP_DOCTOR; t.rank = rankOf(t); }
function rosterCheck(t) {
  const r = rankOf(t); if (r <= (t.rank || 0)) return;
  t.rank = r; floater(t.x, t.y - 44, 'PROMOTED: ' + RANKS[r].name.toUpperCase(), '#ffe08a', 2.2, 20); AU.coin(); if (t.type === 'dz') return;   // the kills are its specialists', so there is no gun crew to praise
  tsay(t, pick([`${towerCall(t)} is ${RANKS[r].name.toLowerCase()} now. ${plu(totalKills(t), 'kill')} and counting.`, `Crew is getting good at this. Rated ${RANKS[r].name.toLowerCase()}.`]), { gap: 0, pri: 1 });
}
function rosterSave() {
  for (const t of G.towers.concat(G.sold || [])) { const add = (t.kills || 0) - (t.rkSaved || 0); if (add <= 0) continue; const R = rosterOf(t); R.kills += add; R.missions++; t.rkSaved = t.kills; }
  saveProgress(PROGRESS);
}
function drawRank(c, t) {
  const r = t.rank || 0; if (!r) return;
  const x = Math.round(t.x / 2) - 16, y = Math.round(t.y / 2) + 10;
  if (c === HD.c) { drawRankFine(c, x, y, r); return; }
  for (let i = 0; i < r; i++) { c.fillStyle = '#14130e'; c.fillRect(x - 1, y - i * 3 - 1, 6, 3); c.fillStyle = r === 3 ? '#ffd84a' : '#e8e0c8'; c.fillRect(x, y - i * 3, 4, 1); }
}
function drawRoster(x, y) {
  const list = Object.entries(PROGRESS.roster).filter(([, R]) => R.kills > 0).sort((a, b) => b[1].kills - a[1].kills).slice(0, 12);
  const ph = 84 + Math.max(1, list.length) * 30; panel(x, y, 520, ph, .97);
  T('BLACKHORSE ROSTER', x + 16, y + 24, 24, '#ffd84a', 'left', FH, 1); T('Kills carry over between missions. Ranks: Veteran 25, Hardened 75, Elite 160.', x + 16, y + ph - 16, 16, '#8a8a74');
  if (!list.length) T('No combat record yet. Positions earn ranks from kills.', x + 16, y + 62, 19, '#a8a088');
  list.forEach(([k, R], i) => {
    const type = k.replace(/\d+$/, ''), num = k.match(/\d+$/)[0], name = `${CALLNAME[type]} ${num}`, ri = RANKS.reduce((a, Q, j) => R.kills >= Q.k ? j : a, 0), yy = y + 62 + i * 30;
    T(name, x + 16, yy, 20, '#f0e6c8', 'left', FH, 1); T(R.cmdr, x + 180, yy, 19, '#a8a088');
    T(RANKS[ri].name, x + 340, yy, 19, ri === 3 ? '#ffd84a' : ri ? '#e8e0c8' : '#8a8a74'); T(plu(R.kills, 'kill'), x + 504, yy, 19, '#e8e0c8', 'right');
  });
}
// ------------------------------- endless -------------------------------------
let ENDLESS = false;
function genEndless() {
  const np = PATHS.length, fix = W => W.map(w => w.map(g => [g[0], g[1], g[2], g[3], g[4] % np])); // Frankfurt's waves use a third road the Fulda map does not have
  const a = genWaves(9).slice(0, 8), b = fix(genWaves(14, unlockedAt(LAST)).slice(5)), out = a.concat(b);
  const tail = b.slice(-4);
  for (let k = 1; out.length < 120; k++) for (const w of tail) {
    const sc = 1 + k * .14;
    const nw = w.filter(g => g[1] !== 'boss' && g[1] !== 'bossCmd' && g[1] !== 'bossSpot').map(g => [g[0], g[1], Math.min(g[1] === 'inf' ? 34 : 18, Math.round(g[2] * sc)), g[3], g[4]]);
    if ((out.length + 1) % 10 === 0) nw.push([12, ['boss', 'bossSpot', 'bossCmd'][((out.length + 1) / 10) % 3], 1, 1, out.length % 2]);
    out.push(nw);
  }
  return out;
}
/* from wave 16 on each wave is tougher than the last by a growing amount, so a run ends (James, 30 Dec: an hour in, test players had
   20 lives and 70,000 supply). The first fifteen waves are as they always were, so older scores up to there still compare */
const ENDLESS_UP = 1.05, endlessUp = w => Math.pow(ENDLESS_UP, Math.max(0, w - 15));
function startEndless(seed) {   /* a seed when the run is started again: the same map, as RETRY keeps it in a mission */
  loadLevel(9, seed); ENDLESS = true; UNL = unlockedAt(LAST); WAVES = genEndless(); DIFF.hpPerWave = .045; DIFF.hpLevel = 1.25 * DIFFS[PROGRESS.diff || 'regular'].hp; /* its own strength: mission 10 went up on 29 Dec, and old scores must still compare */ DIFF.supply = Math.round(340 * DIFFS[PROGRESS.diff || 'regular'].supply / 5) * 5;
  newGame(); G.endless = true; HINTS.add('endless', 1);
}
function endlessScore() { return G.wave * 100 + G.kills * 5; }
function endlessRecord() {
  const s = { waves: Math.max(0, G.wave - (G.lives <= 0 ? 1 : 0)), kills: G.kills, score: endlessScore(), date: new Date().toISOString().slice(0, 10), diff: PROGRESS.diff || 'regular' };
  PROGRESS.endless = (PROGRESS.endless || []).concat([s]).sort((a, b) => b.score - a.score).slice(0, 5); saveProgress(PROGRESS);
  return PROGRESS.endless.indexOf(s);
}
HINT_TXT.endless = ['Endless defence', 'Hold the Fulda Gap for as long as you can. Everything is unlocked, the waves never stop, they get tougher after the fifteenth, and every tenth brings a command group. Your best runs go on the high-score table.'];
function drawEndlessScores(x, y) {
  const L = PROGRESS.endless || []; panel(x, y, 420, 64 + Math.max(1, L.length) * 28, .97);
  T('ENDLESS: BEST RUNS', x + 16, y + 24, 22, '#ffd84a', 'left', FH, 1);
  if (!L.length) T('No runs yet.', x + 16, y + 60, 19, '#a8a088');
  L.forEach((s, i) => { const yy = y + 60 + i * 28; T(`${i + 1}.  ${s.score}`, x + 16, yy, 20, '#f0e6c8'); T(`wave ${s.waves} · ${plu(s.kills, 'kill')} · ${DIFFS[s.diff] ? DIFFS[s.diff].name : ''}`, x + 140, yy, 18, '#a8a088'); T(s.date, x + 404, yy, 16, '#6a6a58', 'right'); });
}
