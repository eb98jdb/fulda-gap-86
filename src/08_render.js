// ---------------------------------------------------------------------------
// WORLD RENDERING (into the 640×360 pixel buffer)
// ---------------------------------------------------------------------------
const cvs = document.getElementById('c'), ctx = cvs.getContext('2d');
let pbuf = mkCanvas(PW, PH), pc = pbuf.getContext('2d');
const VIEW = { s: 1, ox: 0, oy: 0, dpr: 1, w: 0, h: 0 };
const PALE_AIR = { mig25: 1, e3: 1, f15: 1, f14: 1, tu95: 1, an12: 1, phantom: 1, mig23: 1, cf18: 1 };
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  /* a pixel budget as well as a density cap (frame-rate review, 1 Dec): the art is drawn at half resolution and scaled up, so a
     4K or high-scaling screen gains nothing visible from a full-size canvas, but the graphics chip has to fill every pixel of it
     several times a frame. 30 fps on James's PC in Chrome was this kind of load */
  const budget = typeof QUAL !== 'undefined' ? QUAL.pxCap() : 3.7e6;
  const dpr = Math.max(.5, Math.min(window.devicePixelRatio || 1, typeof QUAL !== 'undefined' ? QUAL.dprCap() : 4, Math.sqrt(budget / Math.max(1, w * h))));
  cvs.width = Math.round(w * dpr); cvs.height = Math.round(h * dpr); cvs.style.width = w + 'px'; cvs.style.height = h + 'px';
  /* iPhone (20 Dec): the game sits inside the safe area, clear of the camera cutout and the home bar */
  const I = safeInsets(), aw = Math.max(200, w - I.l - I.r), ah = Math.max(150, h - I.t - I.b);
  let s = Math.min(aw / LW, ah / LH);
  // snap so each art pixel is a whole number of device pixels when that wastes little space
  const art = s * 2 * dpr, snapped = Math.floor(art);
  if (snapped >= 1 && snapped / art > .88) s = snapped / (2 * dpr);
  VIEW.s = s; VIEW.dpr = dpr; VIEW.w = w; VIEW.h = h;
  VIEW.ox = Math.round((I.l + (aw - LW * s) / 2) * dpr) / dpr; VIEW.oy = Math.round((I.t + (ah - LH * s) / 2) * dpr) / dpr;
}
const X = v => v / 2;
function drawVehicle(c, v, x, y, hullAng, turAng, ph = 0, recoil = 0, tph = 0) {
  const px = x / 2, py = y / 2;
  if (v.hull) drawRot(c, v.hull, px, py, hullAng, ph);
  if (v.tur) {
    const ox = (v.tox || 0), tx = px + Math.cos(hullAng) * ox - Math.cos(turAng) * recoil, ty = py + Math.sin(hullAng) * ox - Math.sin(turAng) * recoil;
    drawRotSh(c, v.tur, tx + 1, ty + 1, turAng, tph); // turret casts a shadow on its own hull deck, so it reads as a separate raised shape
    drawRot(c, v.tur, tx, ty, turAng, tph);
  }
}
// the designator: a thin beam from the jet to the target for the last stretch of each bomb's fall, with pulses
// running down it and a sparkle where it touches. Kept to single pixels so it reads as part of the pixel art.
function drawLaser(c, p) {
  const tg = p.tg; if (!tg || !tg.alive || p.t < 0) return;
  const left = p.T - p.t; if (left > 1.1) { if (Math.floor(G.t * 6 + p.T * 7) % 3 === 0) { c.fillStyle = 'rgba(255,60,40,.55)'; fleck(c, tg.x / 2, tg.y / 2 - 1, 1, 1); } return; }   // queued: a faint wink on the target
  const A = p.owner && p.owner.strike; let ax = A && A.x !== undefined ? A.x : p.lx, ay = A && A.y !== undefined ? A.y : p.ly;
  { const dd = Math.hypot(ax - tg.x, ay - tg.y); if (dd > 520) { ax = tg.x + (ax - tg.x) * 520 / dd; ay = tg.y + (ay - tg.y) * 520 / dd; } }   // the jet may be off the map by now: the beam comes in from its bearing
  const x0 = ax / 2, y0 = ay / 2 - 6, x1 = tg.x / 2, y1 = (tg.y - (tg.air ? tg.z : 0)) / 2, L = Math.hypot(x1 - x0, y1 - y0) || 1;
  const fade = clamp(left / .25, 0, 1) * clamp((1.1 - left) / .2, 0, 1), poor = p.miss;
  c.save(); c.globalAlpha = .22 * fade; pline(c, x0, y0, x1, y1, '#ff5a3a');   // the faint full beam
  c.globalAlpha = .9 * fade; c.fillStyle = '#ff6a4a';   // pulses running down it
  const ph = (G.t * 260) % 22;
  for (let d = ph; d < L; d += 22) for (let k = 0; k < 5; k++) { const f = (d + k) / L; if (f > 1) break; fleck(c, x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, 1, 1); }
  if (poor) { c.globalAlpha = .3 * fade; for (let k = 0; k < 6; k++) { const f = Math.random(), ox = rand(-3, 3), oy = rand(-2, 2); fleck(c, x0 + (x1 - x0) * f + ox, y0 + (y1 - y0) * f + oy, 1, 1); } }   // scattered by cloud
  // the sparkle on the target: a pulsing cross with a white heart
  const s = 1 + (Math.floor(G.t * 14) % 2), tx = Math.round(x1), ty = Math.round(y1);
  c.globalAlpha = fade; c.fillStyle = '#ff3a2a'; c.fillRect(tx - s - 1, ty, 2 * s + 3, 1); c.fillRect(tx, ty - s - 1, 1, 2 * s + 3);
  c.fillStyle = '#fff0e0'; c.fillRect(tx, ty, 1, 1);
  c.globalAlpha = .35 * fade; c.strokeStyle = '#ff5a3a'; c.lineWidth = 1; c.beginPath(); c.arc(tx + .5, ty + .5, 4 + (G.t * 8) % 3, 0, TAU); c.stroke();
  c.restore();
}
function drawVehicleSh(c, v, x, y, hullAng, turAng, ph = 0, off = 1.5) {
  const px = x / 2 + off, py = y / 2 + off;
  if (v.hull) drawRotSh(c, v.hull, px, py, hullAng, ph);
  if (v.tur) drawRotSh(c, v.tur, px + Math.cos(hullAng) * (v.tox || 0), py + Math.sin(hullAng) * (v.tox || 0), turAng);
}
function drawImgC(c, img, x, y) { c.drawImage(img, Math.round(x / 2 - img.width / 2), Math.round(y / 2 - img.height / 2)); }
function towerBase(t) {
  if (t.type === 'trench') return t.level <= 3 ? SPR.trench[t.level] : SPR.trench[t.branch];
  if (t.type === 'aa' && t.branch === 'A') return SPR.pit[t.level === 5 ? 1 : 0];
  return SPR.empl;
}
function drawTower(c, t) {
  if (t.lifted) return;
  if (t.type === 'dz') { drawDZ(c, t); return; }
  drawBase(c, t); const k = vehKey(t), V = SPR.veh, M = animUnit(t, t.x, t.y, V[k], 12), since = G.t - M.shot, up = builtK(t) >= .62, crewed = t.type !== 'trench' && k !== 'stinger'; if (t.built < BUILDUP + SETTLE) drawBuilders(c, t, crewed);
  if (t.type === 'trench') {
    if (up && t.branch === 'A') for (const sx of [-12, 12]) { drawRot(c, V.milan.tur, (t.x + sx) / 2, (t.y - 8) / 2, t.ang); if (since < 1.1 && (sx < 0) === (M.n % 2 === 1)) backblast(c, (t.x + sx) / 2 - Math.cos(t.ang) * 6, (t.y - 8) / 2 - Math.sin(t.ang) * 6, t.ang, since, 1); }
    if (up && t.branch === 'B') drawRot(c, V.m60.tur, t.x / 2, t.y / 2, t.ang);
  } else if (k === 'stinger') {
    if (up) for (const q of [-1, 1]) { drawRot(c, V.stinger.tur, (t.x + 7 * q) / 2, (t.y + 3 * q) / 2, t.ang); if (since < 1.1 && (q < 0) === (M.n % 2 === 1)) backblast(c, (t.x + 7 * q) / 2 - Math.cos(t.ang) * 4, (t.y + 3 * q) / 2 - Math.sin(t.ang) * 4, t.ang, since, .7); }
  } else {
    // crew working around the vehicle
    if (builtK(t) >= 1) drawCrew(c, t, k);
    const v = V[k], gun = k === 'm109' || k === 'm110' || k === 'abrams', [rx, ry] = hullRock(M, gun ? 1.7 : v.tur && v.tur.gun ? .4 : 0), back = rollIn(t), vx = t.x - Math.cos(t.hullAng) * back * 2, vy = t.y - 4 - Math.sin(t.hullAng) * back * 2, tf = v.tur && v.tur.tip ? tipFrame(v.tur, t, M, since < 2.5 || t.cd < 1.2 && G.enemies.length > 0) : gunFrame(v.tur, since, gun);
    if (since < 1.1 && (k === 'itv' || k === 'mlrs')) backblast(c, t.x / 2 - Math.cos(t.ang) * 9, t.y / 2 - 2 - Math.sin(t.ang) * 9, t.ang, since, k === 'mlrs' ? 1.5 : 1.1);
    if (back > 0) { for (let q = 0; q < 5; q++) { const f = (G.t * 1.7 + q / 5) % 1; animPuff(c, vx / 2 - Math.cos(t.hullAng) * (10 + f * 7) + (hash2(q, t.id, 2) - .5) * 9, vy / 2 - Math.sin(t.hullAng) * (10 + f * 7) + (hash2(q, t.id, 3) - .5) * 7, 1.5 + f * 2.5, (1 - f) * .5, '176,158,120'); } }
    if (builtK(t) > .3) { drawVehicleSh(c, v, vx, vy, t.hullAng, t.ang); drawVehicle(c, v, vx + rx * 2, vy + ry * 2, t.hullAng, t.ang, back > 0 ? Math.floor(back * 1.2) : 0, 0, tf); } if (back > 0) return;
    if (k === 'm163' && G.t - (t.shotT || -9) < .12) {   /* the six barrels spinning while it fires: a flicker along the cluster */
      const hx = t.x / 2 + Math.cos(t.hullAng) * (v.tox || 0), hy = (t.y - 4) / 2 + Math.sin(t.hullAng) * (v.tox || 0), ph = Math.floor(G.t * 45) % 3 - 1;
      for (const r of [4, 6]) { const px = hx + Math.cos(t.ang) * r - Math.sin(t.ang) * ph, py = hy + Math.sin(t.ang) * r + Math.cos(t.ang) * ph; c.fillStyle = '#c8c8bc'; c.fillRect(Math.round(px), Math.round(py), 1, 1); }
    }
    antenna(c, t.x / 2 - Math.cos(t.hullAng) * 7 + Math.sin(t.hullAng) * 3, (t.y - 4) / 2 - Math.sin(t.hullAng) * 7 - Math.cos(t.hullAng) * 3, t.hullAng, 7, t.id, false);
    if (k === 'gepard') { pline(c, t.x / 2 + 18, t.y / 2 + 8, t.x / 2 + 18, t.y / 2 + 1, '#2a2a24'); drawFlag(c, Math.round(t.x / 2) + 18, Math.round(t.y / 2) + 1, 'de', G.t + t.id); }
    if (k === 'gepard') { const hx = t.x / 2 + Math.cos(t.hullAng) * v.tox - Math.cos(t.ang) * GEPARD_AERIAL * VX_PPM, hy = (t.y - 4) / 2 + Math.sin(t.hullAng) * v.tox - Math.sin(t.ang) * GEPARD_AERIAL * VX_PPM; drawRotSh(c, SPR.gepRadar, hx + 1, hy + 1, t.radar); drawRot(c, SPR.gepRadar, hx, hy, t.radar); }   // the search aerial goes round and round
    if (k === 'm163') { const ox = t.x / 2 + Math.cos(t.ang + 2.2) * 4, oy = (t.y - 4) / 2 + Math.sin(t.ang + 2.2) * 4, a = t.radar * .8; pline(c, ox, oy, ox + Math.cos(a) * 2, oy + Math.sin(a) * 2, '#b0b4a8'); }
  }
  if (builtK(t) < 1) return;
  if (t.type === 'trench' && t.level >= 3) drawFlag(c, Math.round(t.x / 2) + 17, Math.round(t.y / 2) - 14, 'us', G.t + t.id);
  // level markers
  const by = Math.round(t.y / 2 + 14);
  if (t.level <= 3) { for (let i = 0; i < t.level; i++) c.drawImage(SPR.chev, Math.round(t.x / 2 - 3.5 - (t.level - 1) * 4 + i * 8), by); }
  else for (let i = 0; i < t.level - 3; i++) c.drawImage(SPR.star, Math.round(t.x / 2 - 2.5 - (t.level - 4) * 3.5 + i * 7), by - 1);
  drawRank(c, t);
  if (t.supT > 0 && Math.floor(G.t * 6) % 2 === 0) { if (c === HD.c) { alarmFine(c, t.x / 2, t.y / 2 - 13); return; } c.fillStyle = '#ff3a2a'; c.fillRect(Math.round(t.x / 2) - 1, Math.round(t.y / 2) - 20, 2, 5); c.fillRect(Math.round(t.x / 2) - 1, Math.round(t.y / 2) - 14, 2, 2); }
}
function hpBar(c, x, y, w, f) {
  if (c === HD.c) { hpBarFine(c, x, y, w, f); return; }
  x = Math.round(x - w / 2); y = Math.round(y);
  c.fillStyle = '#14130e'; c.fillRect(x - 1, y - 1, w + 2, 4);
  c.fillStyle = '#4a1a14'; c.fillRect(x, y, w, 2);
  c.fillStyle = f > .6 ? '#7ad04a' : f > .3 ? '#e8c040' : '#e8402a'; c.fillRect(x, y, Math.max(1, Math.round(w * f)), 2);
  c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(x, y, Math.max(1, Math.round(w * f)), 1);
}
/* the whole battlefield, onto pc: the full-size picture, or a close-up view of part of it (renderWorld in 08b_detail.js) */
function paintWorld() {
  const c = pc; c.imageSmoothingEnabled = false;
  if (FX.hasGround) c.drawImage(FX.decal, 0, 0); else { c.drawImage(TERRAIN.canvas, 0, 0); c.drawImage(FX.decal, 0, 0); }
  drawTreeWind(c);
  const t = G ? G.t : performance.now() / 1000;
  // water glints
  const W = TERRAIN.water; c.fillStyle = '#a8d0e0';
  for (let i = 0; i < W.length; i += 3) { const k = W[i], y = (k / PW) | 0, x = k % PW; if (Math.sin(y * .45 - t * 3.2 + hash2(x, 0, 1) * 6) > .94) { if (c === HD.c) c.fillRect(x, y + .25, 1, .5); else { c.fillRect(x, y, 1, 1); if ((i & 7) === 0) c.fillRect(x, y + 1, 1, 1); } } }
  if (!G) { wxDrawPixel(c); return; }
  // build slots
  SLOTS.forEach((s, i) => {
    if (slotTower(i)) return;
    drawImgC(c, SPR.slot, s[0], s[1]);
    const hot = (UI.hoverSlot === i && !G.aim && !G.rally) || (G.menu && G.menu.kind === 'build' && G.menu.slot === i);
    if (hot) { c.fillStyle = Math.floor(t * 4) % 2 ? '#f0d060' : '#c8a040'; for (let a = 0; a < TAU; a += TAU / 36) fleck(c, s[0] / 2 + Math.cos(a) * 16, s[1] / 2 + Math.sin(a) * 14, 1, 1); }
  });
  AMB.drawGround(c); CIV.draw(c);
  drawBridgeSite(c); drawClaymores(c);
  drawSea(c); drawNavy(c); drawObstacles(c); drawWireMines(c); drawCeWork(c); drawOpPosts(c); drawHowitzer(c); drawSADM(c); drawFrog(c); drawFPF(c);
  for (const m of G.mines) { c.globalAlpha = m.t > MINE_LIFE - 5 ? clamp((MINE_LIFE - m.t) / 5, 0, 1) : 1; c.drawImage(SPR.mine, Math.round(m.x / 2 - 3.5), Math.round(m.y / 2 - 3.5)); if (Math.floor(m.t * (m.t > MINE_LIFE - 5 ? 6 : 2)) % 2 === 0) { c.fillStyle = '#ff3a2a'; fleck(c, m.x / 2, m.y / 2 - 1, 1, 1); } c.globalAlpha = 1; }
  // wrecks
  animSee(); animGround(c);
  for (const w of G.wrecks) {
    c.globalAlpha = 1;
    if (w.fall > 0) { drawRotSh(c, w.set, w.x / 2 + 8, w.y / 2 + 10, w.ang); drawRot(c, w.set, w.x / 2, (w.y - w.z) / 2, w.ang + w.t * 6); }
    else { drawRot(c, w.set, w.x / 2, w.y / 2, w.ang); if (w.tur) { if (w.tur.z > 0) drawRotSh(c, w.tur.set, (w.x + w.tur.ox) / 2 + 2, (w.y + w.tur.oy) / 2 + 2, w.tur.ang); drawRot(c, w.tur.set, (w.x + w.tur.ox) / 2, (w.y + w.tur.oy - w.tur.z) / 2, w.tur.ang); } }
    drawWreckFire(c, w); c.globalAlpha = 1;
  }
  FX.draw(c, 0);
  // depth-sorted ground objects
  const SNOWLIT = MAP.theme === 'winter';
  const items = [];
  for (const j of G.jeeps || []) if (j.alive) items.push({ y: j.y, f: () => { drawRotSh(c, SPR.jeep.hull, j.x / 2 + 1, j.y / 2 + 1, j.ang); drawRot(c, SPR.jeep.hull, j.x / 2, j.y / 2, j.ang, Math.floor(j.walk / 4) % 2); if (j.gun !== undefined) pline(c, j.x / 2, j.y / 2 - 1, j.x / 2 + Math.cos(j.gun) * 4, j.y / 2 - 1 + Math.sin(j.gun) * 4, '#1a1a14'); if (j.hp < j.max) hpBar(c, j.x / 2, j.y / 2 - 8, 8, j.hp / j.max); } });
  CIV.items(items, c); BLD.items(items, c);   /* houses, the church and the windmill (20 Dec) */   /* refugees sort with the soldiers (build 120) */
  for (const tw of G.towers) { items.push({ y: tw.y, f: () => drawTower(c, tw) }); for (const so of tw.soldiers) if (so.alive && !so.away && !so.inB) items.push({ y: so.y, sol: so }); }   /* men inside their house are out of sight (James, 21 Dec) */
  for (const q of sqAll()) for (const so of q.soldiers) if (so.alive && so.z <= 0) items.push({ y: so.y, sol: so });
  for (const en of G.engs || []) items.push({ y: en.y, sol: en });
  opItems(items, c); pilotItems(items, c); sniperItems(items, c);
  if (G.opa) items.push({ y: G.opa.y, f: () => drawOpaTower(c) });
  if (G.igb) for (const T of G.igb.towers) items.push({ y: T.y, f: () => drawGuardTower(c, T) });
  if (G.igb) drawBreaches(c);
  for (const e of G.enemies) if (!e.air && e.vis !== false) items.push({ y: e.y, e });
  // shadows first
  for (const it of items) {
    if (it.e) { const S = it.e.empty ? SPR.gradE : SPR[it.e.type]; drawVehicleSh(c, S, it.e.x, it.e.y, it.e.ang, it.e.tang, it.e.ph, it.e.def.r <= 6 ? 1 : 1.5);
      if (SNOWLIT) drawVehicleSh(c, S, it.e.x, it.e.y, it.e.ang, it.e.tang, it.e.ph, it.e.def.r <= 6 ? .5 : .8); }   // on snow a second, tighter shadow gives every vehicle a dark edge to read against the white
    else if (it.sol) { const so = it.sol; drawManSh(c, so.gb ? SPR.solGB : SPR.sol, so, so.x, so.y, so.ang, { low: manLow(so), work: so.st === 'work' }); }
  }
  items.sort((a, b) => a.y - b.y);
  for (const it of items) {
    if (it.f) it.f();
    else if (it.sol) { const so = it.sol; drawMan(c, so.gb ? SPR.solGB : SPR.sol, so, so.x, so.y, so.ang, { low: manLow(so), work: so.st === 'work' }); }
    else { const e = it.e, S = e.empty ? SPR.gradE : SPR[e.type]; drawEnemy(c, e, S); drawEnemyExtra(c, e);
      if (e.def.r > 6) { const tx = e.x / 2 + Math.cos(e.ang) * (S.tox || 0), ty = e.y / 2 + Math.sin(e.ang) * (S.tox || 0); antenna(c, tx - Math.cos(e.tang) * 3 - Math.sin(e.tang) * 2, ty - Math.sin(e.tang) * 3 + Math.cos(e.tang) * 2, e.tang, e.type === 'boss' ? 10 : 6, e.id, !e.stopped); if (e.type === 'boss' || e.type === 't80') antenna(c, tx - Math.cos(e.tang) * 4 + Math.sin(e.tang) * 2, ty - Math.sin(e.tang) * 4 - Math.cos(e.tang) * 2, e.tang, e.type === 'boss' ? 12 : 5, e.id + 3, !e.stopped); } if (e.aura && e.type === 'shilka') { c.fillStyle = 'rgba(255,120,80,.5)'; const r = 95 / 2; for (let a = (t * .3) % (TAU / 40); a < TAU; a += TAU / 40) fleck(c, e.x / 2 + Math.cos(a) * r, e.y / 2 + Math.sin(a) * r * .9, 1, 1); } }
  }
  // projectiles
  for (const p of G.proj) {
    if (p.k === 'shell' || p.k === 'rocket' || p.k === 'bomb' || p.k === 'hrocket' || p.k === 'hydra' || p.k === 'sshell' || p.k === 'cbshell' || p.k === 'grad') {
      if (p.t < 0) continue; if (c === HD.c) { drawShotFine(c, p); continue; }
      c.fillStyle = 'rgba(0,0,0,.35)'; fleck(c, p.x / 2, p.y / 2, 2, 1);
      const sx = Math.round(p.x / 2), sy = Math.round((p.y - p.z) / 2);
      if (p.k === 'rocket' || p.k === 'hrocket' || p.k === 'hydra' || p.k === 'grad') { c.fillStyle = '#e8e0c8'; c.fillRect(sx, sy, 2, 1); c.fillStyle = '#ffd84a'; c.fillRect(sx - 1, sy, 1, 1); }
      else { c.fillStyle = p.k === 'bomb' ? '#4a4a3a' : '#2a2a22'; c.fillRect(sx, sy, 2, 2); c.fillStyle = '#8a8a70'; c.fillRect(sx, sy, 1, 1); }
    } else if (p.k === 'missile' || p.k === 'shturm' || p.k === 'sam') {
      if (p.wire) { c.globalAlpha = .35; pline(c, p.ox / 2, p.oy / 2, p.x / 2, p.y / 2, '#d0d0c0'); c.globalAlpha = 1; }
      if (c === HD.c) { drawMissileFine(c, p, Math.random() < .5); continue; }
      const sx = p.x / 2, sy = p.y / 2; c.fillStyle = '#e8e4d0'; fleck(c, sx, sy, 1, 1); fleck(c, sx - Math.cos(p.ang), sy - Math.sin(p.ang), 1, 1);
      c.fillStyle = Math.random() < .5 ? '#fff6c0' : '#ffaa30'; fleck(c, sx - Math.cos(p.ang) * 2, sy - Math.sin(p.ang) * 2, 1, 1);
    }
  }
  FX.draw(c, 1); drawBits(c);
  drawFelling(c);   /* a tree coming down is drawn above the ground and the vehicles (20 Dec) */
  FX.drawLights(c, WXV.dark); BLD.drawLights(c);   /* lit windows at night (20 Dec) */
  // helicopters
  for (const e of G.enemies) if (e.para && e.vis !== false) {
    const gx = e.x / 2, gy = e.y / 2, f = e.z / 110;
    c.fillStyle = `rgba(0,0,0,${(.35 - f * .2).toFixed(2)})`; fleck(c, gx + 4 * f - 2, gy + 6 * f, 5, 2);
    const px = gx, py = (e.y - e.z) / 2;
    if (e.type === 'bmd') { drawBMDChutes(c, e, px, py); continue; }
    c.drawImage(SPR.canopyS, Math.round(px - 7.5 + Math.sin(e.para.sway) * 1.5), Math.round(py - 15));
    drawRot(c, SPR.vdv.hull, px, py, Math.PI / 2); animChute(e, true);
  }
  for (const e of G.enemies) if (e.air && ROTOR_E[e.type] && e.vis !== false) { const f = clamp(e.z / 34, .15, 1); drawRotSh(c, SPR[e.type].hull, e.x / 2 + 10 * f, e.y / 2 + 14 * f, e.ang); }
  for (const e of G.enemies) if (e.air && ROTOR_E[e.type] && e.vis !== false) {
    const px = e.x / 2, py = (e.y - e.z) / 2, hip = e.type === 'hip', big = e.type === 'mi26'; drawRot(c, SPR[e.type].hull, px, py, e.ang, animBank(e, e.x, e.y, e.ang, SPR[e.type].hull));
    const ro = big ? 10 : hip ? 4 : 2, rx = px + Math.cos(e.ang) * ro, ry = py + Math.sin(e.ang) * ro, RR = big ? 36 : hip ? 17 : 15;
    c.fillStyle = 'rgba(30,30,24,.16)'; c.beginPath(); c.arc(rx, ry, RR, 0, TAU); c.fill();
    const ra = G.t * (big ? 14 : 28), nb = big ? 8 : 5;   // the Halo's eight blades turn slower
    for (let i = 0; i < nb; i++) { const a = ra + i * TAU / nb; pline(c, rx, ry, rx + Math.cos(a) * RR, ry + Math.sin(a) * RR, 'rgba(24,22,18,.85)'); }
    if (c === HD.c) rotorFine(c, rx, ry, RR, nb, ra, 'rgba(24,22,18,.3)', big ? 1.6 : 1); else { c.fillStyle = '#4a4a42'; fleck(c, rx - 1, ry - 1, 2, 2); }
  }
  // descending paratroopers
  for (const q of sqAll()) for (const so of q.soldiers) if (so.alive && so.z > 0) {
    const gx = so.x / 2, gy = so.y / 2, f = so.z / 120;
    c.fillStyle = `rgba(0,0,0,${(.35 - f * .2).toFixed(2)})`; fleck(c, gx + 4 * f - 2, gy + 6 * f, 5, 2);
    const px = gx, py = (so.y - so.z) / 2;
    c.drawImage(SPR.canopy, Math.round(px - 7.5 + Math.sin(so.sway) * 1.5), Math.round(py - 15));
    drawRot(c, SPR.sol, px, py, -Math.PI / 2); animChute(so, false);
  }
  // aircraft
  const acS = a => a.spr ? SPR[a.spr] : a.k === 'su22' ? SPR.su22 : a.k === 'a10' ? SPR.a10 : a.k === 'c130' ? SPR.c130 : a.k === 'an12' ? SPR.an12 : a.k === 'b52' ? SPR.b52 : a.k === 'f19' ? SPR.f19 : a.k === 'f15' ? SPR.f15 : a.k === 'su25' ? SPR.su25 : a.k === 'mig23' ? SPR.mig23 : a.k === 'b1' ? SPR.b1 : a.k === 'ac130' ? SPR.ac130 : SPR.f111;
  const HELI = { huey: 1, apache: 1, chinook: 1, uh60: 1, mh6: 1, harrier: 1, ch53: 1, gazelle: 1 }, heS = a => a.k === 'gazelle' ? SPR.gazelle : a.k === 'harrier' ? SPR.harrier : a.k === 'ch53' ? SPR.ch53 : a.k === 'mh6' ? (a.loaded ? SPR.mh6L : SPR.mh6) : a.k === 'uh60' ? SPR.uh60 : a.k === 'apache' ? (a.ah64 ? SPR.ah64 : SPR.apache) : a.k === 'chinook' ? SPR.chinook : a.med ? SPR.hueyMed : SPR.huey;
  const snowy = !!(MAP && MAP.theme === 'winter');
  drawAsat(c); drawSkyhook(c); drawPilotChutes(c); drawFoxbatMissiles(c); drawFlares(c); drawNapalm(c);   // the Fulton balloon, its line and a man on the end of it are up with the aircraft, above the trees
  for (const a of G.air) if (HELI[a.k]) { if (a.st === 'away') continue; drawRotSh(c, heS(a), a.x / 2 + a.z * .3, a.y / 2 + a.z * .45, a.ang); } else if (a.down && a.mode) drawDowned(c, a, true); else { drawRotSh(c, acS(a), a.x / 2 + 26, a.y / 2 + 34, a.ang); if (snowy) drawRotSh(c, acS(a), a.x / 2 + 26, a.y / 2 + 34, a.ang); }   // shadows fall harder on snow
  /* helicopters first, then fixed-wing over them (James, 20 Dec: planes fly above helicopters), the low An-2 with the planes */
  const airL = G.air.filter(a => HELI[a.k]).concat(G.air.filter(a => !HELI[a.k])); let an2 = false;
  for (const a of airL) {
    if (!an2 && !HELI[a.k]) { an2 = true; drawAn2Air(c); }
    if (HELI[a.k]) {
      if (a.st === 'away') continue;
      const hx = a.x / 2, hy = (a.y - a.z * .3) / 2;
      if (a.k === 'chinook' && (a.cargo === 'how' || a.cargo === 'ammo')) drawSlingLoad(c, a, hx, hy);
      else if (a.k === 'chinook' && a.cargo) {
        const cx = a.x / 2, cy = (a.y + 14) / 2;
        c.fillStyle = 'rgba(0,0,0,.22)'; fleck(c, cx + 8, cy + 14, 12, 6);
        drawRot(c, SPR.jeep.hull, cx + 6, cy + 2, a.ang);
        { c.fillStyle = '#2a2418'; fleck(c, cx - 6, cy - 4, 12, 9); c.fillStyle = '#6a5a36'; fleck(c, cx - 5, cy - 3, 10, 7); c.fillStyle = '#4a4026'; for (let i = -4; i < 5; i += 3) c.fillRect(Math.round(cx) + i, Math.round(cy) - 3, 1, 7); fleck(c, cx - 5, cy, 10, 1); }
        for (const sx of [-3, 3]) pline(c, hx, hy + 2, cx + sx, cy - 3, 'rgba(30,28,22,.9)');
      }
      drawRot(c, heS(a), hx, hy, a.ang, animBank(a, a.x, a.y, a.ang, heS(a)));
      const rotors = a.k === 'harrier' ? [] : a.k === 'gazelle' ? [[3, 11]] : a.k === 'ch53' ? [[3, 21]] : a.k === 'chinook' ? [[17, 19], [-17, 19]] : a.k === 'apache' ? (a.ah64 ? [[3, 17]] : [[3, 15]]) : a.k === 'uh60' ? [[4, 16]] : a.k === 'mh6' ? [[3, 9]] : [[3, 14]], blade = a.k === 'huey' ? 'rgba(24,22,18,.8)' : 'rgba(150,150,138,.6)';
      for (const [o, R] of rotors) { const rx = hx + Math.cos(a.ang) * o, ry = hy + Math.sin(a.ang) * o; c.fillStyle = 'rgba(30,30,24,.14)'; c.beginPath(); c.arc(rx, ry, R, 0, TAU); c.fill(); for (let i = 0, nb = a.k === 'ch53' ? 7 : a.k === 'gazelle' ? 3 : a.k === 'apache' && a.ah64 ? 4 : a.k === 'huey' || a.k === 'apache' ? 2 : a.k === 'uh60' ? 4 : a.k === 'mh6' ? 5 : 3; i < nb; i++) { const an = a.rot * (o < 0 ? -1 : 1) + i * TAU / nb; pline(c, rx - Math.cos(an) * R * (a.k === 'huey' ? 1 : 0), ry - Math.sin(an) * R * (a.k === 'huey' ? 1 : 0), rx + Math.cos(an) * R, ry + Math.sin(an) * R, blade); } if (c === HD.c) rotorFine(c, rx, ry, R, ROTOR_N[a.ah64 ? 'ah64' : a.k] || 3, a.rot * (o < 0 ? -1 : 1), a.k === 'huey' ? 'rgba(24,22,18,.28)' : 'rgba(150,150,138,.22)', .8); }
      continue;
    }
    if (a.down && a.mode) { drawDowned(c, a, false); continue; }
    // pale airframes (grey AWACS, F-15, Bear...) all but vanish over snow: give them a dark rim on winter maps
    if (snowy && PALE_AIR[a.k]) for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { drawRotSh(c, acS(a), a.x / 2 + ox, a.y / 2 + oy, a.ang); drawRotSh(c, acS(a), a.x / 2 + ox, a.y / 2 + oy, a.ang); }
    const set = acS(a); drawReheat(c, a, set, a.spr || a.k); drawRot(c, set, a.x / 2, a.y / 2, a.ang, animBank(a, a.x, a.y, a.ang, set));
    if (hasProps(a)) drawProps(c, a);
  }
  if (!an2) drawAn2Air(c);
  AMB.drawAir(c);
  drawNukes(c); drawTsar(c);
  for (const p of G.proj) if (p.k === 'nuke') { if (c === HD.c) { chuteBombFine(c, p.x / 2 + .5, (p.y - p.z) / 2); continue; } const x = Math.round(p.x / 2), y = Math.round((p.y - p.z) / 2); c.fillStyle = '#e8e4d8'; c.fillRect(x - 2, y - 5, 5, 2); c.fillStyle = '#c8281e'; c.fillRect(x, y - 5, 1, 2); pline(c, x - 2, y - 4, x, y, 'rgba(40,40,36,.8)'); pline(c, x + 2, y - 4, x, y, 'rgba(40,40,36,.8)'); c.fillStyle = '#4a4e44'; c.fillRect(x, y, 1, 2); }
  for (const p of G.proj) if (p.k === 'lgb') { if (c === HD.c) { shotFine(c, p.x / 2 + .5, (p.y - p.z) / 2 + 1, Math.PI / 2, 3.4, .75, SHOTC.bomb, 1.75); drawLaser(c, p); continue; } const x = Math.round(p.x / 2), y = Math.round((p.y - p.z) / 2); c.fillStyle = '#4a4e44'; c.fillRect(x, y, 1, 3); c.fillStyle = '#9aa090'; c.fillRect(x, y, 1, 1); drawLaser(c, p); }
  // Spectre's shells: 105mm rounds glow white-hot in flight, 40mm are small orange sparks
  for (const p of G.proj) if (p.k === 'bomb' && p.src === 'ac130') { if (c === HD.c) { glowPoint(c, p.x / 2 + .5, (p.y - (p.z || 0)) / 2 + .5, p.big ? 2.4 : 1.2, .9, p.big ? '255,240,190' : '255,176,64'); continue; } const x = Math.round(p.x / 2), y = Math.round((p.y - (p.z || 0)) / 2); if (p.big) { c.fillStyle = 'rgba(255,240,190,.45)'; c.fillRect(x - 1, y - 1, 3, 3); c.fillStyle = '#fffbe0'; c.fillRect(x, y, 1, 1); } else { c.fillStyle = '#ffb040'; c.fillRect(x, y, 1, 1); } }
  for (const p of G.proj) if (p.k === 'bomb' && (p.src === 'f111' || p.src === 'b52' || p.src === 'f104') && c !== HD.c) { c.fillStyle = '#3a3a2e'; fleck(c, p.x / 2, (p.y - p.z) / 2, 1, 2); }
  // health bars
  for (const e of G.enemies) if (e.hp < e.max && e.vis !== false) { const w = e.def.boss ? 0 : Math.max(8, Math.round(e.r * .9)); if (w) hpBar(c, e.x / 2, (e.y - (e.air ? e.z : 0)) / 2 - e.r / 2 - 6, w, e.hp / e.max); }
  for (const a of G.air) if ((a.k === 'an12' || a.k === 'tu95') && !a.down && a.hp < a.max) hpBar(c, a.x / 2, a.y / 2 - (a.k === 'tu95' ? 34 : 24), a.k === 'tu95' ? 34 : 24, a.hp / a.max);
  drawTowerDamage(c);
  for (const tw of G.towers.concat(G.squads)) for (const so of tw.soldiers) if (so.alive && so.hp < so.max && !(so.z > 0) && !so.inB) hpBar(c, so.x / 2, so.y / 2 - 7, 6, so.hp / so.max);
  const th = SCREEN === 'play' && G.thermT > 0 ? thermK() : 0;
  if (th < 1) { if (SCREEN !== 'title') FOW.draw(c); wxDrawPixel(c); }
  if (th > 0) thermalPass(c, th);
  else if (SCREEN === 'play') { const fk = satFalseK(); if (fk > 0) falseColourPass(c, fk); }
}
// ------------------------------ THERMAL VIEW --------------------------------
// White-hot imager: the scene is crushed to near-black greys and every heat
// source (engines, soldiers, gun barrels, fires, burning wrecks) glows white.
const THERM = { lut: null, heat: null, buf: null, gpu: false, lut32: null, noise: null };
function thermK() { const d = abil('therm').dur, on = d - G.thermT; return clamp(Math.min(on / .35, G.thermT / .6), 0, 1); }
function thermHeat(c, k) {
  // heat signatures, added before the tone map so they read as white-hot
  c.save(); c.globalCompositeOperation = 'lighter'; const kk = k;
  const fl = .85 + Math.sin(G.t * 9) * .08;
  for (const e of G.enemies) { if (!e.alive) continue; const y = e.y - (e.air ? e.z : 0); if (e.arm >= 1 || e.air) { const bx = e.x - Math.cos(e.ang) * e.r * .35, by = y - Math.sin(e.ang) * e.r * .35; heat(c, bx, by, e.r * .7 + 4, .95 * fl); heat(c, e.x, y, e.r * .6 + 3, .55); } else heat(c, e.x, y, 5, 1); }
  for (const t of G.towers) { if (t.lifted) continue; if (t.type !== 'trench') { heat(c, t.x - Math.cos(t.hullAng) * 8, t.y - 4 - Math.sin(t.hullAng) * 8, 12, .75); heat(c, t.x, t.y - 4, 10, .4 + t.recoil); } }
  for (const q of G.towers.concat(G.squads)) for (const so of q.soldiers) if (so.alive && !so.away && !so.inB) heat(c, so.x, so.y - (so.z || 0), 5, 1);
  for (const a of G.air) { if (a.x === undefined || a.st === 'away') continue; const heli = a.k === 'huey' || a.k === 'apache' || a.k === 'chinook'; heat(c, a.x, heli ? a.y - a.z * .3 : a.y, heli ? 10 : 14, .7); if (a.k === 'chinook' && a.t && a.st === 'carry') heat(c, a.t.x, a.t.y, 9, .5); }
  for (const w of G.wrecks) { const f = w.t < 9 ? 1 : clamp(1 - (w.t - 9) / 14, 0, 1); heat(c, w.x, w.y, 9 + 5 * (w.big || 1), f * .9); }
  for (const t of TF.burning) heat(c, t.x, t.y, t.r * .7 + 4, .9);
  for (const p of G.proj) if (p.k === 'missile' || p.k === 'rocket' || p.k === 'shturm' || p.k === 'sam' || p.k === 'grad' || ((p.k === 'hrocket' || p.k === 'hydra') && p.t >= 0)) heat(c, p.x, p.y - (p.z || 0), 3, 1);
  for (const m of G.mines) heat(c, m.x, m.y, 2, .25);
  for (const j of G.jeeps || []) if (j.alive) heat(c, j.x, j.y, 7, .8);
  for (const a of AMB.animals) heat(c, a.x, a.y - (a.z || 0), a.alive ? FAUNA[a.kind].len + 2 : 3, a.alive ? .7 : Math.max(0, .5 - a.deadT * .02));
  for (const b of AMB.birds) if (b.alive) heat(c, b.x, b.y - b.z, 2, .6);
  c.restore();
}
function thermInit() {
  const L = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const x = i / 255, cold = Math.pow(x, 2.2) * 70, hot = clamp((x - .62) / .38, 0, 1), v = cold + hot * hot * 200;
    L[i * 3] = clamp(v + hot * 24, 0, 255); L[i * 3 + 1] = clamp(v + hot * 18, 0, 255); L[i * 3 + 2] = clamp(v * .92, 0, 255);
  }
  THERM.lut = L;
  const S = 32, h = mkCanvas(S, S), x = h.getContext('2d'), g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, S, S); h.soft = true; THERM.heat = h;
}
// KH-11 at level 3: a false-colour thermal mosaic from the satellite's infrared channel. Cold ground goes deep blue,
// warm things climb through purple, red and orange to yellow, and the hottest engines and fires burn white.
function satFalseK() { if (G.satT <= 0 || G.thermT > 0) return 0; const S = abil('sat'); if (!S.sigint) return 0; const on = S.dur - G.satT; return clamp(Math.min(on / .6, G.satT / .8), 0, 1); }
function falseColourPass(c, k) {
  if (!THERM.lut) thermInit();
  if (!THERM.fc) {
    const S = 48, h = mkCanvas(S, S), x = h.getContext('2d'), g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    for (const [o, col] of [[0, 'rgba(255,255,255,1)'], [.12, 'rgba(255,250,170,1)'], [.28, 'rgba(255,190,40,.95)'], [.46, 'rgba(240,70,30,.85)'], [.66, 'rgba(170,30,150,.6)'], [.84, 'rgba(60,40,170,.3)'], [1, 'rgba(20,20,120,0)']]) g.addColorStop(o, col);
    x.fillStyle = g; x.fillRect(0, 0, S, S); h.soft = true; THERM.fc = h;
  }
  c.save(); c.globalAlpha = k;
  c.globalCompositeOperation = 'saturation'; c.fillStyle = '#808080'; c.fillRect(0, 0, PW, PH);
  c.globalCompositeOperation = 'multiply'; c.fillStyle = '#26326a'; c.fillRect(0, 0, PW, PH);
  c.globalCompositeOperation = 'multiply'; c.fillStyle = '#8a9cc4'; c.fillRect(0, 0, PW, PH);
  c.restore();
  const hs = THERM.heat; THERM.heat = THERM.fc; THERM.rs = 1.6; thermHeat(c, k); THERM.heat = hs; THERM.rs = 1;
  // the picture is built up line by line as the bird passes: a faint raster and a slow-moving bright scan band
  c.save(); c.globalAlpha = .1 * k; c.fillStyle = '#000'; for (let y = 0; y < PH; y += 3) c.fillRect(0, y, PW, 1);
  const by = ((G.t * 40) % (PH + 40)) - 20; c.globalCompositeOperation = 'lighter'; c.globalAlpha = .06 * k; c.fillStyle = '#6a8aff'; c.fillRect(0, by, PW, 6); c.restore();
}
function heat(c, x, y, r, a) { r *= THERM.rs || 1; c.globalAlpha = clamp(a, 0, 1); c.drawImage(THERM.heat, Math.round(x / 2 - r), Math.round(y / 2 - r), r * 2, r * 2); }
function thermalPass(c, k) {
  if (!THERM.lut) thermInit();
  if (THERM.mode === 'lut') return thermalLUT(c, k);
  // compositing only, no pixel readback: desaturate, crush, then add heat on top
  if (!THERM.nz) { THERM.nz = mkCanvas(PW, PH); const nx = THERM.nz.getContext('2d'), id = nx.createImageData(PW, PH); for (let i = 0; i < id.data.length; i += 4) { const v = 90 + Math.random() * 165; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = (Math.floor(i / 4 / PW) % 2) ? 0 : 14; } nx.putImageData(id, 0, 0); }
  c.save(); c.globalAlpha = k;
  c.globalCompositeOperation = 'saturation'; c.fillStyle = '#808080'; c.fillRect(0, 0, PW, PH);
  c.globalCompositeOperation = 'multiply'; c.fillStyle = '#3c3c3a'; c.fillRect(0, 0, PW, PH);
  c.restore();
  thermHeat(c, k);
  c.save(); c.globalAlpha = k; c.globalCompositeOperation = 'lighter'; c.drawImage(THERM.nz, (Math.random() * 40 | 0) - 20, (Math.random() * 2 | 0) * 2); c.restore();
}
function thermalLUT(c, k) {
  thermHeat(c, 1);
  // CPU path: one 32-bit LUT lookup per pixel, scanline noise from a precomputed table
  if (!THERM.lut32) {
    const L = THERM.lut, le = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1; THERM.lut32 = new Uint32Array(256);
    for (let i = 0; i < 256; i++) THERM.lut32[i] = le ? (255 << 24 | L[i * 3 + 2] << 16 | L[i * 3 + 1] << 8 | L[i * 3]) >>> 0 : (L[i * 3] << 24 | L[i * 3 + 1] << 16 | L[i * 3 + 2] << 8 | 255) >>> 0;
    THERM.noise = new Int8Array(8192); for (let i = 0; i < 8192; i++) THERM.noise[i] = (Math.random() * 10 - 5) | 0;
  }
  const W = c === HD.c ? HD.cur.w * HD.d : PW, H = c === HD.c ? HD.cur.h * HD.d : PH, img = c.getImageData(0, 0, W, H), d = img.data, u = new Uint32Array(d.buffer), L32 = THERM.lut32, N = THERM.noise, n = u.length;
  if (k >= 1) {
    for (let i = 0, o = 0; i < n; i++, o += 4) u[i] = L32[(d[o] * 77 + d[o + 1] * 150 + d[o + 2] * 29) >> 8];
    const off = (Math.random() * 8192) | 0;
    for (let y = 0; y < H; y += 2) { const r = y * W * 4; for (let x = 0; x < W; x++) { const o = r + x * 4, nz = N[(off + y * 7 + x) & 8191]; d[o] += nz; d[o + 1] += nz; d[o + 2] += nz; } }
  } else {
    const L = THERM.lut, ki = 1 - k;
    for (let o = 0; o < d.length; o += 4) { const l3 = ((d[o] * 77 + d[o + 1] * 150 + d[o + 2] * 29) >> 8) * 3; d[o] = d[o] * ki + L[l3] * k; d[o + 1] = d[o + 1] * ki + L[l3 + 1] * k; d[o + 2] = d[o + 2] * ki + L[l3 + 2] * k; }
  }
  c.putImageData(img, 0, 0);
}

const ROTOR_N = { ch53: 7, gazelle: 3, ah64: 4, huey: 2, apache: 2, uh60: 4, mh6: 5, chinook: 3 };
/* close up, over the plain blades: the blur each leaves behind it, yellow tips, steel root cuffs and the hub */
function rotorFine(c, x, y, R, n, ang, blur, hub) {
  for (let i = 0; i < n; i++) {
    const a = ang + i * TAU / n, ca = Math.cos(a), sa = Math.sin(a); for (const b of [.09, .18]) pline(c, x + Math.cos(a - b) * R * .35, y + Math.sin(a - b) * R * .35, x + Math.cos(a - b) * R, y + Math.sin(a - b) * R, blur);
    pline(c, x + ca * R * .94, y + sa * R * .94, x + ca * R, y + sa * R, 'rgba(214,176,60,.8)'); pline(c, x, y, x + ca * (hub * 2), y + sa * (hub * 2), 'rgba(96,98,92,.95)');
  }
  c.fillStyle = '#2c2d29'; hdDot(c, x - hub + .5, y - hub + .5, hub * 2); c.fillStyle = '#7c7e74'; hdDot(c, x - hub * .5 + .25, y - hub * .5 + .25, hub);
}
// ------------------------- TURBOPROPS AND SHOOT-DOWNS -------------------------
// four-bladed props on the Hercules / Spectre / Cub, seen edge-on from above
function drawProps(c, a) {
  const X = a.x / 2, Y = a.y / 2, ca = Math.cos(a.ang), sa = Math.sin(a.ang), ph = G.t * 31 + (a.p || 0) * .01;
  for (const [i, lat] of [[0, -20], [1, -10], [2, 9], [3, 19]]) {
    const px = X + ca * 11.5 - sa * lat, py = Y + sa * 11.5 + ca * lat;
    pline(c, px + sa * 4, py - ca * 4, px - sa * 4, py + ca * 4, 'rgba(190,190,178,.22)');
    for (let k = 0; k < 2; k++) { const L = 4.5 * Math.cos(ph + i * .9 + k * Math.PI / 2); pline(c, px, py, px - sa * L, py + ca * L, 'rgba(24,24,20,.85)'); pline(c, px, py, px + sa * L, py - ca * L, 'rgba(24,24,20,.85)'); }
    if (c === HD.c) { for (const q of [-1, 1]) pline(c, px + sa * 4.2 * q, py - ca * 4.2 * q, px + sa * 4.6 * q, py - ca * 4.6 * q, 'rgba(214,176,60,.55)'); c.fillStyle = '#6c6e66'; hdDot(c, px, py, 1); } else { c.fillStyle = '#1e1e1a'; c.fillRect(Math.round(px), Math.round(py), 1, 1); }
  }
}
/* the propellers belong to the picture, not to the job: a C-141 jet does a C-130's drop, and a Hercules or an An-12 also drops flares and picks men up */
const PROPS4 = { c130: 1, ac130: 1, mc130: 1, an12: 1 }, hasProps = a => !!PROPS4[a.spr || a.k];
/* the level picture an aircraft falls in. The visiting fighters have none of their own among the badges: theirs is made when one is first shot down */
function fallArt(a) {
  const own = SPR.art[a.spr]; if (own) return own; const S = SPR[a.spr] || SPR[a.k];
  if (S && S.vox && (a.spr || !SPR.art[a.k])) return SPR.art[a.spr || a.k] = airArt(S, S.S, S.S);
  return SPR.art[a.k];
}
const SILH = {};
function silhouette(art) { const k = art; if (SILH[k.width + 'x' + k.height + (art.__id || (art.__id = Math.random()))]) return SILH[k.width + 'x' + k.height + art.__id]; const cv = mkCanvas(art.width, art.height), x = cv.getContext('2d'); x.drawImage(art, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = 'rgba(8,10,6,.38)'; x.fillRect(0, 0, art.width, art.height); if (art.hd) cv.hd = () => { const p = art.hd(), k = rgba(8, 10, 6, 97); for (let i = 0; i < p.d.length; i++) if (p.d[i]) p.d[i] = k; return p; }; return SILH[k.width + 'x' + k.height + art.__id] = cv; }
// a crashing plane: rolls (squashed across its span) and spins, its shadow closing in as it loses height
function drawDowned(c, a, shadow) {
  const art = fallArt(a); if (!art) return; const img = shadow ? silhouette(art) : art, W = art.width, H = art.height;
  const D = a.dur || 2.2, h = Math.max(0, 1 - a.fall / D), ox = shadow ? 26 * h : 0, oy = shadow ? 34 * h : 0, roll = Math.cos(a.roll || 0), rs = Math.sign(roll) * Math.max(.12, Math.abs(roll));
  // plummeting straight in: it drops away from the camera and shrinks; otherwise it swells a little as it comes down
  const sc = a.mode === 'wings' ? 1 - (1 - h) * .3 : 1 + (1 - h) * .12, pc = a.mode === 'tail' ? Math.cos(a.pitch || 0) : 1, ps = Math.sign(pc) * Math.max(.15, Math.abs(pc));
  const P = a.pieces || [];
  c.save(); c.translate(Math.round(a.x / 2 + ox), Math.round(a.y / 2 + oy)); c.rotate(a.ang); c.scale(sc * ps, sc * rs);
  if (P.length) { c.beginPath(); c.rect(-W / 2, -H / 2, W, H); for (const p of P) c.rect(p.rc.x0 - W / 2, p.rc.y0, p.rc.x1 - p.rc.x0, p.rc.y1 - p.rc.y0); c.clip('evenodd'); }
  c.drawImage(img, -W / 2, -H / 2);
  c.restore();
  if (a.domeOff) {   /* the fuselage where the rotodome stood: bare struts on a grey back */
    c.save(); c.translate(Math.round(a.x / 2 + ox), Math.round(a.y / 2 + oy)); c.rotate(a.ang); c.scale(sc * ps, sc * rs);
    c.fillStyle = shadow ? 'rgba(0,0,0,.35)' : '#b0b4b8'; c.fillRect(13 - W / 2, -3, 18, 6); if (!shadow) { c.fillStyle = '#3a3c40'; c.fillRect(19 - W / 2, -1, 1, 2); c.fillRect(25 - W / 2, -1, 1, 2); }
    c.restore();
  }
  for (const p of P) { // the torn-off pieces, fluttering down on their own
    if (p.done) continue; const rc = p.rc, wh = Math.max(0, 1 - p.t / 1.9), wx = p.x / 2 + (shadow ? 26 * wh : 0), wy = p.y / 2 + (shadow ? 34 * wh : 0), cx = (rc.x0 + rc.x1) / 2 - W / 2, cy = (rc.y0 + rc.y1) / 2;
    c.save(); c.translate(Math.round(wx), Math.round(wy)); c.rotate(p.ang); c.scale(1, Math.cos(p.t * 9) || .1);
    c.beginPath(); c.rect(rc.x0 - W / 2 - cx, rc.y0 - cy, rc.x1 - rc.x0, rc.y1 - rc.y0); c.clip(); c.drawImage(img, -W / 2 - cx, -H / 2 - cy); c.restore();
  }
}
