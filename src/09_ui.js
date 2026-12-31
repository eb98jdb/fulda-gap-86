// ---------------------------------------------------------------------------
// UI, INPUT, SCREENS, MAIN LOOP
// ---------------------------------------------------------------------------
const FH = "'Black Ops One', Impact, 'Arial Narrow', sans-serif";
const FU = "'VT323', 'Lucida Console', 'Courier New', monospace";
const UI = { mx: -1, my: -1, hits: [], prev: [], hover: null, hoverSlot: -1, btn: {}, icon: {}, vign: null };
/* tablets known from the start, not only after the first tap, so touch hints and the low-power frame rule apply at once (ChatGPT review, build 123) */
try { UI.touch = matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform)); } catch (e) { UI.touch = false; }

function buildUI() {
  const ring = (r, fill, rim, rim2) => { const S = r * 2 + 4, pm = new PM(S, S), c = S / 2; pm.ell(c, c, r + 1, r + 1, hexc('#0c0d08')); pm.ell(c, c, r, r, rim); pm.ell(c, c, r - 1, r - 1, rim2); pm.ell(c, c, r - 2, r - 2, fill); pm.ell(c - 1, c - 1, r - 4, r - 4, (x, y) => clight(fill, .06 + (hash2(x, y, 3) > .9 ? .05 : 0))); pm.ell(c, c, r - 2, r - 2, (x, y) => { const dx = x + .5 - c, dy = y + .5 - c; return Math.hypot(dx, dy) > r - 3 ? cdark(fill, .25) : null; }); return pm.canvas(); };
  const brass = hexc('#b89a50'), brassD = hexc('#6a5a2a'), steel = hexc('#8a8a7a'), steelD = hexc('#4a4a40');
  UI.btn.r13 = ring(13, hexc('#2a2e20'), brass, brassD); UI.btn.r13h = ring(13, hexc('#3e4430'), hexc('#f0d070'), brass); UI.btn.r13d = ring(13, hexc('#22221e'), steel, steelD);
  UI.btn.r15 = ring(15, hexc('#2a2e20'), brass, brassD); UI.btn.r15h = ring(15, hexc('#3e4430'), hexc('#f0d070'), brass); UI.btn.r15a = ring(15, hexc('#4a2a1a'), hexc('#ff7a4a'), hexc('#c04a2a'));
  UI.btn.r10 = ring(10, hexc('#3a1a12'), hexc('#e84a2a'), hexc('#8a2a1a')); UI.btn.r10h = ring(10, hexc('#5a2a1a'), hexc('#ffb04a'), hexc('#e84a2a'));
  // tower icons
  const vicon = (k, a = -.75) => { const v = SPR.veh[k], c = mkCanvas(34, 34), x = c.getContext('2d'); if (v.hull) drawRotSh(x, v.hull, 18, 18, a); if (v.hull) drawRot(x, v.hull, 17, 17, a); if (v.tur) drawRot(x, v.tur, 17 + Math.cos(a) * (v.tox || 0), 17 + Math.sin(a) * (v.tox || 0), a); return c; };
  const sandb = () => { const pm = new PM(26, 26); bagRow(pm, 2, 16, 7); bagRow(pm, 3, 18, 7); bagRow(pm, 2, 20, 7); finish(pm, .1, .2); return pm.canvas(); };
  const trenchIcon = (extra) => { const c = mkCanvas(26, 26), x = c.getContext('2d'); x.drawImage(sandb(), 0, 0); drawRot(x, SPR.sol, 8, 12, -1.2); drawRot(x, SPR.sol, 13, 10, -1.5); drawRot(x, SPR.sol, 18, 12, -1.9); if (extra) extra(x); return c; };
  UI.icon.trench = trenchIcon(); UI.icon.arty = vicon('m109'); UI.icon.aa = vicon('m163'); UI.icon.th = vicon('itv');
  UI.icon.trenchA = trenchIcon(x => { drawRot(x, SPR.veh.milan.tur, 13, 7, -1.2); }); UI.icon.trenchB = trenchIcon(x => { drawRot(x, SPR.veh.m60.tur, 13, 8, -1.4); });
  UI.icon.artyA = vicon('m110'); UI.icon.artyB = vicon('mlrs');
  UI.icon.aaA = (() => { const c = mkCanvas(26, 26), x = c.getContext('2d'); drawRot(x, SPR.veh.stinger.tur, 9, 14, -.9); drawRot(x, SPR.veh.stinger.tur, 16, 11, -.9); return c; })();
  { const cv = mkCanvas(26, 26), x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(ICONS.beret, 0, 6, 26, 14); UI.icon.dz = cv; }
  UI.icon.ce = vicon('ace'); UI.icon.ceA = vicon('ace', -.4); UI.icon.ceB = vicon('ace', -1.1);
  UI.icon.aaB = vicon('gepard'); UI.icon.thA = vicon('abrams'); UI.icon.thB = vicon('bradley');
  UI.icon.trenchC = trenchIcon(x => { drawRot(x, SPR.veh.milanDe.tur, 13, 7, -1.2); }); Object.assign(UI.icon, heavyIcons(), supIcons()); UI.icon.ceC = vicon('viper', -.4);
  const aicon = (set, a) => { const c = mkCanvas(set.S, set.S), x = c.getContext('2d'); drawRot(x, set, set.S / 2, set.S / 2, a); return c; };
  UI.icon.a10 = aicon(SPR.a10, -Math.PI / 2); UI.icon.f111 = aicon(SPR.f111, -Math.PI / 2); UI.icon.apache = aicon(SPR.apache, -Math.PI / 2); UI.icon.an12 = aicon(SPR.an12, Math.PI); UI.icon.tu95 = aicon(SPR.tu95, Math.PI); UI.icon.tu22m = aicon(SPR.tu22m, Math.PI); UI.icon.su25 = aicon(SPR.su25, Math.PI); UI.icon.mig23 = aicon(SPR.mig23, Math.PI); UI.icon.su22 = aicon(SPR.su22, Math.PI); UI.icon.mig25 = aicon(SPR.mig25, Math.PI);
  // strike-aircraft badges for the call-in buttons, drawn from the unrotated art, nose up
  const badge = (art, fit = 46) => { const c = mkCanvas(48, 48), x = c.getContext('2d'), k = fit / Math.max(art.width, art.height); x.imageSmoothingEnabled = false; x.translate(24, 24); x.rotate(-Math.PI / 2); x.drawImage(art, -art.width * k / 2, -art.height * k / 2, art.width * k, art.height * k); return c; };
  for (const k of ['f111', 'f19', 'b52', 'b1', 'ac130', 'a10', 'sr71']) UI.icon['badge_' + k] = badge(SPR.art[k], k === 'f111' ? 44 : 48); UI.icon.chinook = aicon(SPR.chinook, -Math.PI / 2);
  UI.icon.enemy = {};
  for (const k in EDEF) { const S = SPR[k], sz = k === 'boss' ? 48 : 36, c = mkCanvas(sz, sz), x = c.getContext('2d'); drawRotSh(x, S.hull, sz / 2 + 1, sz / 2 + 1, Math.PI); drawRot(x, S.hull, sz / 2, sz / 2, Math.PI); if (S.tur) drawRot(x, S.tur, sz / 2 - (S.tox || 0), sz / 2, Math.PI); UI.icon.enemy[k] = c; }
  // vignette
  const v = mkCanvas(LW, LH), vx = v.getContext('2d'), g = vx.createRadialGradient(LW / 2, LH / 2, LH * .35, LW / 2, LH / 2, LH * .95);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(8,6,2,.55)'); vx.fillStyle = g; vx.fillRect(0, 0, LW, LH);
  // faint scanline grain over the whole picture
  vx.fillStyle = 'rgba(0,0,0,.05)'; for (let y = 0; y < LH; y += 4) vx.fillRect(0, y, LW, 2);
  UI.vign = v;
}
// --------------------------- drawing helpers -------------------------------
function T(s, x, y, size, col = '#e8e0c8', align = 'left', font = FU, sh = 2) {
  ctx.font = `${size}px ${font}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (sh) { ctx.fillStyle = 'rgba(0,0,0,.85)'; ctx.fillText(s, x + sh, y + sh); }
  ctx.fillStyle = col; ctx.fillText(s, x, y);
}
function wrap(s, maxW, size, font = FU) { ctx.font = `${size}px ${font}`; const w = s.split(' '), L = []; let cur = ''; for (const x of w) { const t = cur ? cur + ' ' + x : x; if (ctx.measureText(t).width > maxW && cur) { L.push(cur); cur = x; } else cur = t; } if (cur) L.push(cur); return L; }
function panel(x, y, w, h, a = .9) {
  x = Math.round(x / 2) * 2; y = Math.round(y / 2) * 2; LAB.add(x - 2, y - 2, x + w + 2, y + h + 2);
  ctx.fillStyle = '#0a0b07'; ctx.fillRect(x - 2, y, w + 4, h); ctx.fillRect(x, y - 2, w, h + 4);
  ctx.fillStyle = `rgba(30,34,22,${a})`; ctx.fillRect(x, y, w, h);
  /* the faint scanlines: one patterned fill instead of a fillRect per line (frame-rate review, 1 Dec) */
  if (!panel.pat) { const t = mkCanvas(4, 4), tx = t.getContext('2d'); tx.fillStyle = 'rgba(255,255,255,.025)'; tx.fillRect(0, 0, 4, 2); panel.pat = ctx.createPattern(t, 'repeat'); }
  if (h > 4) { ctx.save(); ctx.translate(x, y); ctx.fillStyle = panel.pat; ctx.fillRect(0, 4, w, h - 4); ctx.restore(); }
  ctx.fillStyle = '#a08a48'; ctx.fillRect(x, y, w, 2); ctx.fillRect(x, y, 2, h);
  ctx.fillStyle = '#4a4024'; ctx.fillRect(x, y + h - 2, w, 2); ctx.fillRect(x + w - 2, y, 2, h);
  ctx.fillStyle = '#d8c080'; for (const [a1, b1] of [[4, 4], [w - 6, 4], [4, h - 6], [w - 6, h - 6]]) ctx.fillRect(x + a1, y + b1, 2, 2);
}
function icon(img, x, y, sc = 2) { ctx.drawImage(img, Math.round(x - img.width * sc / 2), Math.round(y - img.height * sc / 2), img.width * sc, img.height * sc); }
function hitR(x, y, w, h, fn, info, extra = {}) { UI.hits.push(Object.assign({ x, y, w, h, fn, info }, extra)); }
/* f() drawn k times as large round (ax, ay), with its buttons and the space it takes. On a phone the cards and messages are too small to read otherwise */
function bigger(k, ax, ay, f) {
  if (k === 1) return f(); const h0 = UI.hits.length, b0 = LAB.next.length, X = x => ax + (x - ax) * k, Y = y => ay + (y - ay) * k; ctx.save(); ctx.translate(ax, ay); ctx.scale(k, k); ctx.translate(-ax, -ay);
  try { f(); } finally { ctx.restore(); for (const h of UI.hits.slice(h0)) { h.x = X(h.x); h.y = Y(h.y); h.w *= k; h.h *= k; } LAB.next.slice(b0).forEach(q => { q[0] = X(q[0]); q[1] = Y(q[1]); q[2] = X(q[2]); q[3] = Y(q[3]); }); }
}
const cardW = () => 330 * PHONE.k, COL = { get x() { return LW - 12; }, y: 118 };   /* the right-hand column of cards hangs from its top right corner */
function hitC(cx, cy, r, fn, info, extra = {}) { UI.hits.push(Object.assign({ cx, cy, r, fn, info }, extra)); }
function inHit(h, x, y, p = UI.touch ? (PHONE.small ? PHONE.pad : 7) : 0) { return h.r ? dist(x, y, h.cx, h.cy) <= h.r + p : (x >= h.x - p && x <= h.x + h.w + p && y >= h.y - (h.padTop ?? p) && y <= h.y + h.h + p); }
function hitAt(x, y) {
  for (let i = UI.prev.length - 1; i >= 0; i--) if (inHit(UI.prev[i], x, y, 0)) return UI.prev[i];   // a control actually under the finger wins
  if (!UI.touch) return null;
  let best = null, bd = 1e9;   /* otherwise the nearest one in reach (a phone's reach is wider, 20 Dec) */
  for (let i = UI.prev.length - 1; i >= 0; i--) { const h = UI.prev[i]; if (!inHit(h, x, y)) continue; const d = h.r ? dist(x, y, h.cx, h.cy) - h.r : Math.hypot(Math.max(h.x - x, 0, x - h.x - h.w), Math.max(h.y - y, 0, y - h.y - h.h)); if (d < bd) { bd = d; best = h; } }
  return best;
}
function isHover(id) { return UI.hover && UI.hover.id === id; }
function button(x, y, w, h, label, fn, id, size = 28, col = '#f0e6c8') {
  const hv = isHover(id);
  panel(x, y, w, h, hv ? 1 : .92);
  if (hv) { ctx.fillStyle = 'rgba(240,200,90,.18)'; ctx.fillRect(x + 2, y + 2, w - 4, h - 4); }
  T(label, x + w / 2, y + h / 2 + 1, size, hv ? '#ffe9a0' : col, 'center', FH);
  hitR(x, y, w, h, fn, null, { id });
}
function rangeCircle(x, y, r, col = '255,226,150') {
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = `rgba(${col},.12)`; ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(10,10,6,.45)'; ctx.stroke();
  ctx.setLineDash([10, 6]); ctx.lineDashOffset = -performance.now() / 60; ctx.lineWidth = 2; ctx.strokeStyle = `rgba(${col},.95)`; ctx.stroke(); ctx.restore();
}
// ------------------------------ HUD ---------------------------------------
/* the status terminal, top left (James, 2 Dec): lives, supply, wave, weather, kills and every status line in one 1980s green-screen
   field terminal: olive-drab casing, phosphor-green text with a faint glow, scanlines, amber for warnings, red for alarms */
const CRT = { g: '#7dff9a', gd: '#3d9a56', gx: '#c8ffd4', amb: '#ffb84a', red: '#ff5a3a', bg: '#041209' };
function drawStatusCRT() {
  const W = wx(), nx = G.forecast[G.wave], blink = Math.floor(performance.now() / 300) % 2;
  const rows = [];
  const tlab = G.satT > 0 ? `${abLv('sat') === 1 ? 'SR-71' : 'KH-11'} PASS` : G.thermT > 0 ? 'THERMAL' : null;
  if (tlab) rows.push({ id: 'crtTimer', label: tlab, text: `${Math.ceil(G.satT > 0 ? G.satT : G.thermT)}s`, ok: true });
  rows.push({ id: 'wx', label: 'WEATHER', text: W.name.toUpperCase() + (nx && G.wave < WAVES.length && WX[nx].name !== W.name ? `  > ${WX[nx].name.toUpperCase()}` : ''), info: { title: 'Weather: ' + W.name, sub: nx && G.wave < WAVES.length ? 'Next wave: ' + WX[nx].name : 'Met forecast', lines: typeof wxEff === 'function' ? wxEff(G.wx) : W.eff } });
  rows.push({ id: 'kills', label: 'KILLS', text: String(G.kills), info: { title: `Confirmed kills: ${G.kills}`, sub: 'By enemy type', lines: (killLines().length ? killLines() : ['Nothing yet.']).concat(G.bonus ? [`Strike bonuses: +${G.bonus} supply  ·  best ${G.bestStrike} in one strike`] : []), desc: 'Three or more kills in one strike earn bonus supply.' } });
  for (const r of [crtRowSart(), crtRowSat(), crtRowOpa()]) if (r) rows.push(r);
  const x = 12, y = 12, w = 330, top = 64, rh = 23, h = top + rows.length * rh + 14, sx = x + 9, sy = y + 9, sw = w - 18, sh = h - 18;
  const breach = G.breachT > 0 && Math.floor(G.breachT * 8) % 2, big = [[`${G.lives}`, breach ? CRT.red : G.lives <= 5 ? CRT.amb : CRT.g], [`${Math.floor(G.supply)}`, CRT.g], [G.endless ? `${G.wave}/∞` : `${G.wave}/${WAVES.length}`, CRT.g]];
  /* the glowing text is slow to draw (every line is blurred), so the panel is painted on a canvas of its own, at the screen's exact
     pixels, and only when something on it changes (28 Dec; test/crtcache.py checks it looks the same) */
  const m = ctx.getTransform(), s = m.a, L = rows.map(r => { const hv = isHover(r.id), fl = r.flash && blink; return r.bar != null ? [r.label, hv, Math.round(r.bar * 12), fl ? CRT.amb : r.barWarn ? (r.bar > .5 ? CRT.red : CRT.amb) : r.bar > .5 ? CRT.g : r.bar > .25 ? CRT.amb : CRT.red] : [r.label, hv, r.text || '', fl ? CRT.amb : r.bad ? CRT.red : r.ok ? CRT.g : r.warn ? CRT.amb : CRT.gx]; });
  const light = G.breachT > 0 && blink ? '#ff3a2a' : '#3cdc5a', X = Math.floor(x * s + m.e), Y = Math.floor(y * s + m.f), cw = Math.ceil((x + w) * s + m.e) - X, ch = Math.ceil((y + h) * s + m.f) - Y;
  const P = CRT.pic || (CRT.pic = { cv: mkCanvas(1, 1), key: '' }), key = JSON.stringify([s, m.e, m.f, big, L, light, document.fonts ? document.fonts.status : 0]);
  if (P.key !== key) { P.key = key; if (P.cv.width !== cw || P.cv.height !== ch) { P.cv.width = cw; P.cv.height = ch; } const c = P.cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cw, ch); c.setTransform(s, 0, 0, s, m.e - X, m.f - Y); c.save(); crtPaint(c, { x, y, w, h, top, rh, sx, sy, sw, sh }, big, L, light); c.restore(); }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.drawImage(P.cv, X, Y); ctx.restore();
  ctx.fillStyle = `rgba(125,255,154,${.015 + .01 * Math.sin(performance.now() / 90)})`; ctx.fillRect(sx, sy, sw, sh);   // a faint flicker
  rows.forEach((r, i) => hitR(sx, sy + top - 3 + i * rh, sw, rh, r.fn || (() => { }), r.info || null, { id: r.id }));
  UI.crtR = [x, y, x + w, y + h]; LAB.add(...UI.crtR);
}
function crtPaint(c, { x, y, w, h, top, rh, sx, sy, sw, sh }, big, L, light) {
  const box = (col, ...r) => { c.fillStyle = col; c.fillRect(...r); }, txt = (t, x, y, size, col, al = 'left') => { c.font = `${size}px ${FU}`; c.textAlign = al; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(t, x, y); };
  // the casing: olive drab with a darker inset, four screws, a stencilled maker's plate and a power light
  box('#2c3322', x, y, w, h); box('#3a4330', x + 2, y + 2, w - 4, h - 4); box('#20261a', x + 6, y + 6, w - 12, h - 12);
  for (const [a, b] of [[x + 4, y + 4], [x + w - 7, y + 4], [x + 4, y + h - 7], [x + w - 7, y + h - 7]]) box('#5a6448', a, b, 3, 3);
  // the screen
  box(CRT.bg, sx, sy, sw, sh);
  const gl = c.createRadialGradient(sx + sw / 2, sy + sh / 2, 10, sx + sw / 2, sy + sh / 2, sw * .7); gl.addColorStop(0, 'rgba(40,120,60,.18)'); gl.addColorStop(1, 'rgba(0,0,0,0)'); box(gl, sx, sy, sw, sh);
  c.save(); c.beginPath(); c.rect(sx, sy, sw, sh); c.clip();
  c.shadowColor = 'rgba(100,255,140,.55)'; c.shadowBlur = 6;
  // the three big readouts
  big.forEach(([v, col], i) => { const cx = sx + 12 + i * 102; txt(['LIVES', 'SUPPLY', 'WAVE'][i], cx, sy + 11, 15, CRT.gd); txt(v, cx, sy + 36, 34, col); });
  c.shadowBlur = 0; for (let i = sx + 8; i < sx + sw - 8; i += 4) box(CRT.gd, i, sy + top - 12, 2, 1);   // a dashed rule
  L.forEach(([label, hv, v, col], i) => {
    const ry = sy + top - 2 + i * rh, vx = sx + sw - 10; if (hv) box('rgba(125,255,154,.12)', sx + 4, ry - 1, sw - 8, rh - 2);
    c.shadowBlur = 5; txt((hv ? '>' : ' ') + label, sx + 6, ry + 10, 19, hv ? CRT.gx : CRT.g);
    if (typeof v === 'number') { c.shadowBlur = 0; for (let b = 0; b < 12; b++) box(b < v ? col : 'rgba(61,154,86,.25)', vx - (12 - b) * 9, ry + 3, 7, 13); }   // a bar of block characters, like a text-mode gauge
    else if (v) txt(v, vx, ry + 10, 19, col, 'right');
  });
  c.shadowBlur = 0; for (let i = sy; i < sy + sh; i += 3) box('rgba(0,0,0,.28)', sx, i, sw, 1);   // scanlines
  c.restore();
  c.font = `10px ${FU}`; c.textAlign = 'right'; c.fillStyle = '#7a8264'; c.fillText('FIELD STATUS  TS-86', x + w - 12, y + h - 1.5);   // the stencilled plate
  box(light, x + 12, y + h - 5, 4, 3);   // power light
}
/* the red markers on the roads that send the next wave. Drawn before the controls, so where the view puts one under a control the
   control wins the tap: over the sound button in mission 21, pressing it sent the first wave (23 Dec) */
function drawWaveCalls() {
  if (waveReady()) {
    const paths = nextWavePaths(), pulse = 1 + Math.sin(performance.now() / 180) * .08;
    for (const pi of paths) {
      const q = pathAt(PATHS[pi], 150), x = sX(q.x), y = sY(q.y), hv = isHover('wave' + pi);
      if (x < -30 || x > LW + 30 || y < -30 || y > LH + 30) continue;
      ctx.save(); ctx.translate(x, y); ctx.scale(pulse, pulse); icon(hv ? UI.btn.r10h : UI.btn.r10, 0, 0, 2); icon(ICONS.wave, 0, 0, 2); ctx.restore();
      if (G.countdown !== null) { ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 26, -Math.PI / 2, -Math.PI / 2 + TAU * (G.countdown / 22)); ctx.stroke(); }
      const sum = waveSummary(G.wave);
      hitC(x, y, 26, () => startWave(), null, { id: 'wave' + pi, wave: { lines: sum, pi, x, y } });
    }
  }
}
function drawHUD() {
  drawWaveCalls();
  drawStatusCRT(); drawIgbHits();
  // top-right buttons
  const BW = 64, bx = LW - 12 - BW, items = [['sound', AU.on ? ICONS.snd : ICONS.mute, () => AU.setOn(!AU.on)], ['speed', ICONS.ff, () => G.speed = G.speed === 1 ? 2 : 1], ['pause', ICONS.pause, () => G.paused = !G.paused]];   /* restart lives in the pause menu (and R twice), not on the top bar */
  items.forEach(([id, ic, fn], i) => {
    const x = bx - i * (BW + 8), y = 12, hv = isHover(id), on = id === 'speed' && G.speed === 2;   /* 3 × 64 + 2 × 8 = 208, the minimap's width */
    panel(x, y, BW, 48, hv ? 1 : .9); if (on) { ctx.fillStyle = 'rgba(240,200,90,.25)'; ctx.fillRect(x + 2, y + 2, BW - 4, 44); }
    const armed = id === 'restart' && restartArmed(); if (armed) { ctx.fillStyle = 'rgba(220,60,30,.35)'; ctx.fillRect(x + 2, y + 2, BW - 4, 44); }
    icon(ic, x + BW / 2, y + 24, 3); if (id === 'speed') T(G.speed === 2 ? '×2' : '×1', x + BW - 13, y + 37, 14, '#ffd84a', 'center');   // clear of the button's border
    hitR(x, y, BW, 48, fn, id === 'restart' ? { title: restartArmed() ? 'Click again to restart' : 'Restart mission', sub: `${missionLabel()}  ·  hotkey R`, lines: [restartArmed() ? 'All progress in this attempt will be lost' : 'Click twice to start this mission again from wave 1'] } : null, { id });
  });
  // abilities
  const abList = ABIL_ORDER.filter(id => has('abil', id) && !ABIL[id].auto); UI.abR = abList.length ? 50 + (Math.min(3, abList.length) - 1) * 76 + 40 : 0;
  /* call-ins in two rows of three, 1-3 on top and 4-6 below (James, 2 Dec); with three or fewer they stay a single row. The radio
     messages sit higher when there are two rows (UI.hudLift) */
  const two = abList.length > 3; UI.hudLift = two ? 76 : 0; if (abList.length) LAB.add(12, two ? 556 : 632, UI.abR, LH);
  abList.forEach((id, i) => {
    const x = 50 + (i % 3) * 76, y = two && i < 3 ? 590 : 666, A = ABIL[id], AS = abil(id), lv = G.abilLv[id], cd = G.abil[id], hv = isHover('ab_' + id), act = G.aim === id;
    if (boxHit([x - 38, y - 34, x + 34, y + 40], UI.infoB)) return;   // the info panel is over this one: no half-covered button
    const grounded = (id === 'a10' && !AS.arclight && !wx().a10) || ((id === 'para' || id === 'apache' || id === 'chinook') && !wx().para) || (id === 'f111' && lv === 1 && false);
    icon(act ? UI.btn.r15a : hv ? UI.btn.r15h : UI.btn.r15, x, y, 2);
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, 25, 0, TAU); ctx.clip();
    if (id === 'mines') icon(AS.sadm ? SPR.sadmIcon : SPR.mineIcon, x, y + 1, 2); else if (id === 'para') { if (lv === 3) icon(UI.icon.badge_ac130, x, y, 1); else icon(ICONS.para, x, y, 4); } else if (id === 'f111') icon(UI.icon['badge_' + ['f111', 'f19', 'b1'][lv - 1]], x, y, 1); else if (id === 'a10') icon(UI.icon[lv === 3 ? 'badge_b52' : 'badge_a10'], x, y, 1); else if (id === 'sat' && lv === 1) icon(UI.icon.badge_sr71, x, y, 1); else if (id === 'sat' || id === 'therm') icon(ICONS[id], x, y, 4); else icon(UI.icon[id], x, y, 1);
    if (id === 'apache' && G.apReq && cd <= 0) { ctx.fillStyle = Math.floor(performance.now() / 250) % 2 ? 'rgba(255,60,30,.45)' : 'rgba(255,200,60,.25)'; ctx.fillRect(x - 30, y - 30, 60, 60); }
    if (id === 'f111' && AS.nuke && G.nukeUsed) { ctx.fillStyle = 'rgba(10,10,6,.78)'; ctx.fillRect(x - 30, y - 30, 60, 60); }
    const live = id === 'sat' ? G.satT : id === 'therm' ? G.thermT : 0; if (live > 0) { ctx.strokeStyle = '#90ffb0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 27, -Math.PI / 2, -Math.PI / 2 + TAU * live / abil(id).dur); ctx.stroke(); }
    if (grounded) { ctx.fillStyle = 'rgba(20,24,34,.7)'; ctx.fillRect(x - 30, y - 30, 60, 60); }
    if (cd > 0) { ctx.fillStyle = 'rgba(10,10,6,.72)'; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, 26, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(cd / AS.cd, 0, 1)); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    if (grounded) { icon(ICONS[wx().icon], x, y - 6, 2); T('GROUNDED', x, y + 16, fitFont('GROUNDED', 62, 15, FH, 10), '#9ab8d8', 'center', FH, 1); }
    else if (id === 'f111' && AS.nuke && G.nukeUsed) T('USED', x, y + 1, 18, '#a8a088', 'center', FH, 1);
    else if (id === 'apache' && G.apReq && cd <= 0) T('SEND', x, y + 18, 16, '#ffe08a', 'center', FH, 1);
    else if (cd > 0) T(String(Math.ceil(cd)), x, y + 1, 30, '#f0e6c8', 'center');
    else if (A.auto) { ctx.fillStyle = 'rgba(10,12,8,.55)'; ctx.fillRect(x - 22, y + 8, 44, 16); T('AUTO', x, y + 16, 15, '#a8e070', 'center', FH, 0); }
    else if (!A.auto && Math.floor(performance.now() / 500) % 2 && !act) { ctx.strokeStyle = 'rgba(255,220,120,.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 31, 0, TAU); ctx.stroke(); }
    if (newHere('ab_' + id)) newFlag(x, y - 33);
    if (!A.auto) { panel(x + 16, y - 32, 18, 18, 1); T(A.key, x + 25, y - 22, 20, '#ffd84a', 'center', FU, 0); }
    const mx = abMax(id), px0 = x - (mx * 10 - 2) / 2;
    if (feat('abilUp')) for (let k = 0; k < mx; k++) { ctx.fillStyle = '#0a0b07'; ctx.fillRect(px0 + k * 10, y + 32, 8, 6); ctx.fillStyle = k < lv ? '#ffd84a' : '#4a4630'; ctx.fillRect(px0 + 1 + k * 10, y + 33, 6, 4); }
    if (lv < mx && feat('abilUp')) {
      const uc = ABIL_LV[id].cost[lv - 1], nd = ABIL_LV[id].need && ABIL_LV[id].need[lv - 1], lockd = nd && !feat(nd), can = G.supply >= uc && !lockd, uh = isHover('up_' + id), nxt = ABIL_LV[id].names ? ABIL_LV[id].names[lv] : null;
      panel(x - 36, y - 32, 18, 18, 1); if (uh) { ctx.fillStyle = 'rgba(240,200,90,.35)'; ctx.fillRect(x - 36, y - 32, 18, 18); }
      if (lockd) icon(ICONS.lock, x - 27, y - 23, 1.4); else T('+', x - 27, y - 23, 22, can ? '#a8e070' : '#6a6a58', 'center', FH, 0);
      hitR(x - 38, y - 34, 22, 22, () => upgradeAbil(id), { title: nxt && nxt !== abName(id) ? `Upgrade to ${nxt}` : `Upgrade ${abName(id)} to level ${lv + 1}`, sub: `Call-in upgrade  ·  level ${lv} → ${lv + 1}` + (lockd ? '  ·  LOCKED' : ''), lines: ['WHAT CHANGES:'].concat(abilGains(id, lv)).concat([ABIL_LV[id].up[lv - 1]]).concat(lockd ? [`Unlocks in mission ${firstLevelWith('feat', nd) + 1}: ${LEVELS[firstLevelWith('feat', nd)].name}`] : []), desc: lv + 1 < mx ? 'More upgrades follow this one.' : 'Final upgrade.', cost: uc }, { id: 'up_' + id, abil: true });
    }
    hitC(x, y, 30, () => toggleAim(id), { title: abName(id) + (ABIL_LV[id].names ? '' : ' ' + ['I', 'II', 'III'][lv - 1]), sub: A.auto ? `Infantry call-in  ·  automatic  ·  cooldown ${AS.cd}s` : `Call-in  ·  hotkey ${A.key}  ·  cooldown ${AS.cd}s`, desc: abDesc(id), lines: [AS.sadm ? `W54 atomic demolition · kills everything within radius ${AS.r} · craters the road · fired when enough enemy are on it · costs 2 lives` : AS.stealth ? `${AS.bombs} × GBU-10 laser-guided bombs (${AS.dmg} AT) on the heaviest targets within radius ${AS.r} · ignores Shilka cover` : AS.arclight ? `3 B-52s · ${AS.planes * AS.bombs} × Mk 82 (${AS.dmg} HE) · ${AS.len}-long strip · hits friendlies too` : AS.nuke ? `Total destruction within radius ${AS.r} · heavy damage to radius ${AS.r2} · positions very close by are lost · once per mission · costs 5 lives` : AS.spectre ? `${AS.dur}s orbit · 105mm, 40mm and 20mm into a circle of radius ${AS.r}` : { a10: `${AS.dmg} damage per target · ${AS.len}-long strafe${AS.n > 1 ? ' · 2 aircraft' : ''}`, f111: `${AS.n} bomblets × ${AS.dmg} HE · radius ${AS.r}`, mines: `${plu(AS.n, 'mine')} × ${AS.dmg} AT`, sat: `Reveals the whole map for ${AS.dur}s`, therm: `${AS.dur}s · vision +50% · no weather range penalty${AS.dmg > 1 ? ' · +15% damage' : ''}`, para: `${AS.n} troopers · ${AS.hp} HP · ${plu(AS.law, 'LAW')} each · stay all mission`, apache: `${AS.n} Cobras · ${AS.dur}s on station · TOW 280 AT · 20mm cannon`, chinook: `Moves one position, upgrades and all${AS.drop ? ` · +${AS.drop} supply` : ''}` }[id], grounded ? `GROUNDED: ${wx().name}` : cd > 0 ? `Ready in ${Math.ceil(cd)}s` : A.auto ? 'Ready: your infantry will call it when they need it' : 'Ready — click, then aim on the map'] }, { id: 'ab_' + id, abil: true });
  });
  // next-wave button
  if (waveReady()) {
    const WB = MM.w, bx = LW - 12 - WB, by = 68, hv = isHover('waveBtn'), pulse = Math.floor(performance.now() / 400) % 2;
    panel(bx, by, WB, 40, hv ? 1 : .92); if (pulse || hv) { ctx.fillStyle = 'rgba(200,40,30,.25)'; ctx.fillRect(bx + 2, by + 2, WB - 4, 36); }
    icon(ICONS.wave, bx + 22, by + 20, 2); T(`WAVE ${G.wave + 1}`, bx + 42, by + 21, 20, '#ffd84a', 'left', FH, 1); if (G.wave === 0 && G.countdown === null) T('START', bx + WB - 10, by + 21, 16, '#e8e0c8', 'right');
    if (G.countdown !== null) T(Math.ceil(G.countdown) + 's', bx + WB - 10, by + 21, 18, '#e8e0c8', 'right');
    hitR(bx, by, WB, 40, () => startWave(), null, { id: 'waveBtn', padTop: 0, /* the speed button is just above: a tap that falls short of WAVE must not send the next wave */ wave: { lines: waveSummary(G.wave), x: bx, y: by + 20 } });
  }
}
/* every enemy that can be killed, in the order the reports list them. A Soviet sniper (svd) counts as a rifleman */
const KILL_ORDER = ['inf', 'vdv', 'spz', 'eng', 'brdm', 'btr70', 'bmp', 'bmd', 'pt76', 'at5', 'r145', 'grad', 'sa13', 'sa8', 'shilka', 'stilet', 'tos', 't55ad', 'mtu', 'lun', 'juliett', 'whiskey', 'osa', 't72', 't64', 't80', 'hind', 'v80', 'hip', 'an2', 'mi26', 'an12', 'tu95', 'tu22m', 'su25', 'su22', 'mig23', 'mig25', 'aist', 'bossSpot', 'bossCmd', 'boss'];
const killName = k => PLANE_NAME[k] || EDEF[k].name;
function killLines() { return KILL_ORDER.filter(k => G.killsBy[k]).map(k => `${G.killsBy[k]} × ${killName(k)}`); }
function drawKillRow(y) {
  const ks = KILL_ORDER.filter(k => G.killsBy[k]); if (!ks.length) return;
  // fits inside the 560px panel however many types were killed; hover (or tap) an icon for its name
  const sp = Math.min(60, 540 / Math.max(1, ks.length - 1)), f = Math.min(1, sp / 58), x0 = LW / 2 - (ks.length - 1) * sp / 2;
  ks.forEach((k, i) => {
    const x = x0 + i * sp, ic = PLANE_NAME[k] ? UI.icon[k] : UI.icon.enemy[k], sc = (PLANE_NAME[k] ? 46 / ic.width : k === 'boss' ? 1.3 : (k === 'inf' || k === 'vdv') ? 3 : Math.min(2, 54 / ic.width)) * f, hv = isHover('kr_' + k);
    if (hv) { ctx.fillStyle = 'rgba(255,224,138,.12)'; ctx.fillRect(x - sp / 2 + 2, y - 26, sp - 4, 70); }
    ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.drawImage(ic, -ic.width / 2, -ic.height / 2); ctx.restore(); T(String(G.killsBy[k]), x, y + 32, Math.round(20 * Math.max(.85, f)), hv ? '#ffe08a' : '#f0e6c8', 'center');
    const nm = SOVJET[k] ? SOVJET[k].name : k === 'an12' ? 'An-12BK "Cub" transport' : k === 'tu95' ? 'Tu-95V "Bear" bomber' : EDEF[k] ? EDEF[k].name : k;
    hitR(x - sp / 2 + 2, y - 26, sp - 4, 70, () => { }, { title: nm, sub: `${G.killsBy[k]} destroyed this mission`, lines: [] }, { id: 'kr_' + k });
  });
}
function drawWaveTip(h) {
  const W = h.wave, F = WX[G.forecast[G.wave]] || WX.clear, w = 340, inner = w - 28;
  const raw = W.lines.map(l => '· ' + l).concat(['Forecast: ' + F.name + (() => { const g = wxGrounded(G.forecast[G.wave] || 'clear', wxAir())[1]; return g.length ? ' · ' + andList(g) + ' grounded' : ''; })()]);
  const lines = raw.flatMap(l => wrap(l, inner, 20));
  const bonus = G.countdown !== null ? wrap(`Bonus +${Math.round(G.countdown * 2)} supply · ${Math.ceil(G.countdown)}s left`, inner, 20) : [];
  const head = G.wave === 0 ? 'WAVE 1 — CLICK TO START' : `WAVE ${G.wave + 1} — CALL EARLY`, hs = fitFont(head, inner, 22, FH);
  const hh = 40 + lines.length * 21 + (bonus.length ? 6 + bonus.length * 21 : 0) + 8;
  const right = rightCol() ? LW - 12 - cardW() - 10 : LW - 10;
  const x = clamp(Math.min(W.x - 34, right) - w, 10, LW - w - 10), hr = HINTS.rect();
  let y = clamp(W.y - hh / 2, 70, 620 - hh); if (hr && x < hr[2] && x + w > hr[0] && y < hr[3] + 8) y = Math.min(hr[3] + 10, Math.max(70, 620 - hh));
  panel(x, y, w, hh, 1);
  T(head, x + 14, y + 20, hs, '#ffd84a', 'left', FH, 1);
  let cy = y + 22;
  for (const l of lines) { cy += 21; T(l, x + 14, cy, 20, l.startsWith('Forecast') || l.startsWith('·') ? '#e8e0c8' : '#e8e0c8'); }
  if (bonus.length) cy += 6;
  for (const l of bonus) { cy += 21; T(l, x + 14, cy, 20, '#a8d070'); }
}
// ------------------------------ MENUS -------------------------------------
function menuItems() {
  const m = G.menu; if (!m) return null;
  const items = [];
  if (m.kind === 'build') {
    if (m.sup) return supItems(m); const [cx, cy] = SLOTS[m.slot], sup = supAny();
    // a full ring round the slot, cheapest at the top and clockwise by cost (BUILD_R is the ring radius)
    const TYPES = ['trench', 'arty', 'aa', 'th', 'ce', 'dz'], N = TYPES.length + (sup ? 1 : 0), SPOTS = Array.from({ length: N }, (_, i) => -90 + i * 360 / N).map(a => [Math.cos(a * Math.PI / 180) * BUILD_R / 46, Math.sin(a * Math.PI / 180) * BUILD_R / 46]);
    TYPES.sort((a, b) => towerCost(a, 1) - towerCost(b, 1)).map((type, i) => [type, ...SPOTS[i]]).forEach(([type, dx, dy]) => {
      const cost = towerCost(type, 1), D = TDEF[type];
      if (!has('towers', type)) { const n = firstLevelWith('towers', type); items.push(lockItem(dx * 46, dy * 46, 'b_' + type, D.names[0], D.name, n, D.desc)); return; }
      items.push({ dx: dx * 46, dy: dy * 46, img: UI.icon[type], cost, ok: G.supply >= cost, fn: () => { if (build(m.slot, type)) G.menu = null; }, info: { title: D.names[0], sub: D.name, lines: statLines(type, 1), desc: D.desc, cost, range: towerRange(type, 1), wxm: type === 'trench' ? 1 : wx().range }, id: 'b_' + type });
    });
    if (sup) items.push(supButton(m, SPOTS[N - 1][0] * 46, SPOTS[N - 1][1] * 46));
    return { cx, cy, items, build: true };
  }
  const t = m.tower, D = TDEF[t.type], cap = UNL ? UNL.maxLv : 5;
  if (isSup(t)) {   // nothing to upgrade and nothing to press: sell it, or have it mended
    items.push(sellItem(t, 76)); if (t.tmax && t.thp < t.tmax - .5) items.push({ dx: 58, dy: 54, img: ICONS.wrench, isc: 3, label: G.repPri === t ? 'COMING' : 'REPAIR', ok: G.repPri !== t, max: G.repPri === t, fn: () => sendEngineers(t), info: { title: 'Send engineers', sub: `Condition ${Math.ceil(t.thp)} / ${t.tmax}`, lines: ['More engineers on one position repair it faster'] }, id: 'repair' });
    return { cx: t.x, cy: t.y, items };
  }
  if (t.type === 'dz') {
    // recruits across the top in an arc; upgrade, sell and repair underneath
    const out = dzOps(t), full = out >= t.st.ops;
    for (const [k, dx, dy, ic] of feat('sas') ? [['fo', -84, -24, ICONS.binoc], ['gb', -33, -76, ICONS.beret], ['fac', 33, -76, ICONS.radio], ['sas', 84, -24, ICONS.dagger]] : [['fo', -62, -44, ICONS.binoc], ['gb', 0, -72, ICONS.beret], ['fac', 62, -44, ICONS.radio]]) {
      const O = OPS[k], has = (G.ops || []).some(o => o.alive && o.home === t && o.kind === k), grey = has || full;
      items.push(grey ? { dx, dy, img: ic, isc: 3, label: has ? 'OUT' : 'FULL', ok: false, max: true, grey: true, fn: () => { }, info: { title: O.name, sub: has ? 'Already deployed from this DZ' : `DZ full: ${out} of ${t.st.ops} out`, lines: [has ? 'One of each specialist per DZ at a time' : 'Upgrade the DZ to send out more'], desc: O.desc }, id: 'op_' + k }
        : { dx, dy, img: ic, isc: 3, cost: O.cost, ok: G.supply >= O.cost, fn: () => recruitOp(t, k), info: { title: O.name, sub: `${O.cost} supply  ·  ${out} of ${t.st.ops} out`, lines: ['Sends one man out from the DZ'], desc: O.desc }, id: 'op_' + k });
    }
    if (t.level < 3) { const nl = t.level + 1, cost = towerCost('dz', nl); if (nl > cap) items.push(lockItem(-58, 54, 'up', `Upgrade to level ${nl}`, towerName(t), lvlFor(nl), 'Higher upgrade levels unlock as the campaign goes on.')); else items.push({ dx: -58, dy: 54, img: ICONS.up, isc: 3, cost, ok: G.supply >= cost, fn: () => upgrade(t), info: { title: 'Upgrade: ' + D.names[nl - 1], sub: `Level ${t.level} → ${nl}`, lines: [`Operators in the field at once: ${t.st.ops} → ${towerStats('dz', nl).ops}`] }, id: 'up' }); }
    else items.push({ dx: -58, dy: 54, img: ICONS.star, isc: 3, label: 'MAX', ok: false, fn: () => { }, info: { title: towerName(t), sub: 'Fully upgraded', lines: statLines('dz', 3) }, id: 'max', max: true });
    items.push(sellItem(t, 76, 'Operators already out carry on alone'));
    if (t.tmax && t.thp < t.tmax - .5) items.push({ dx: 58, dy: 54, img: ICONS.wrench, isc: 3, label: G.repPri === t ? 'COMING' : 'REPAIR', ok: G.repPri !== t, max: G.repPri === t, fn: () => sendEngineers(t), info: { title: 'Send engineers', sub: `Condition ${Math.ceil(t.thp)} / ${t.tmax}`, lines: ['More engineers on one position repair it faster'] }, id: 'repair' });
    return { cx: t.x, cy: t.y, items };
  }
  if ((t.level < 3 || t.level === 4) && t.level + 1 > cap) { const nl = t.level + 1; items.push(lockItem(0, -64, 'up', `Upgrade to level ${nl}`, towerName(t), lvlFor(nl), nl === 4 ? 'Specialisations' : 'Higher upgrade levels unlock as the campaign goes on.')); }
  else if (t.level === 3 && cap < 4) items.push(lockItem(0, -64, 'up', 'Specialisation', towerName(t), lvlFor(4), 'At level 3 each position can specialise into one of two branches, and later a third.'));
  else if (t.level < 3 || t.level === 4) {
    const nl = t.level + 1, cost = towerCost(t.type, nl, t.branch);
    const nm = nl <= 3 ? D.names[nl - 1] : D.br[t.branch].name5;
    items.push({ dx: 0, dy: -64, img: ICONS.up, isc: 3, cost, ok: G.supply >= cost, fn: () => upgrade(t, t.branch), gain: headGain(t, nl, t.branch), info: { title: 'Upgrade: ' + nm, sub: `Level ${t.level} → ${nl}`, lines: towerGains(t.type, t.level, t.branch, nl, t.branch).concat(['WITH THIS UPGRADE:']).concat(statLines(t.type, nl, t.branch)), desc: nl === 5 ? D.br[t.branch].desc : D.desc, cost, range: towerRange(t.type, nl, t.branch), wxm: t.type === 'trench' ? 1 : wxRangeMul(t.type, t.branch) }, id: 'up' });
  } else if (t.level === 3) {
    for (const [b, dx, dy] of BR_AT) { const B = D.br[b], cost = B.cost; if (!has('branches', t.type + b)) { items.push(Object.assign(lockItem(dx, dy, 'br' + b, B.name, 'Specialisation  ·  Level 4', firstLevelWith('branches', t.type + b), B.desc), { label: LOCK_SHORT[t.type + b] || B.name })); continue; } items.push({ dx, dy, img: UI.icon[t.type + b], cost, ok: G.supply >= cost, fn: () => upgrade(t, b), gain: headGain(t, 4, b), info: { title: B.name, sub: 'Specialisation  ·  Level 3 → 4', lines: towerGains(t.type, 3, null, 4, b).concat(['WITH THIS UPGRADE:']).concat(statLines(t.type, 4, b)), desc: B.desc, cost, range: towerRange(t.type, 4, b), wxm: t.type === 'trench' ? 1 : wxRangeMul(t.type, b) }, id: 'br' + b }); }
  } else items.push({ dx: 0, dy: -64, img: ICONS.star, isc: 3, label: 'MAX', ok: false, fn: () => { }, info: { title: towerName(t), sub: 'Fully upgraded', lines: statLines(t.type, 5, t.branch), desc: D.br[t.branch].desc }, id: 'max', max: true });
  const sideY = t.level === 3 && cap >= 4 ? 14 : 0;   // the buttons either side move down to make room for the three specialisations
  if (canSmoke(t)) { const sc = t.smokeCd || 0; items.push({ dx: -64, dy: 0, img: ICONS.smoke, isc: 3, label: sc > 0 ? Math.ceil(sc) + 's' : 'SMOKE', ok: sc <= 0, max: sc > 0, fn: () => popSmoke(t), info: { title: 'Smoke dischargers', sub: 'Level 4+ vehicles', lines: ['Screens the road in front: enemies inside move 35% slower', 'The command tank\'s 125mm misses through smoke', 'Fires by itself if the command tank lays its gun on this tower', 'Recharges in 30s'] }, id: 'smoke' }); }
  items.push(sellItem(t, 74));
  if (t.tmax && t.thp < t.tmax - .5) { const n = (G.engs || []).length, sent = G.repPri === t; items.push({ dx: 72, dy: 78, img: ICONS.wrench, isc: 3, label: sent ? 'COMING' : 'REPAIR', ok: !sent, max: sent, fn: () => sendEngineers(t), info: { title: 'Send engineers', sub: `Condition ${Math.ceil(t.thp)} / ${t.tmax}`, lines: [n ? n === 1 ? 'Your engineer moves here until it is repaired' : `All ${n} engineers move here until it is repaired` : feat('huey') ? 'No engineers on the map: a Huey flies a team in' : 'No engineers available yet', 'More engineers on one position repair it faster'] }, id: 'repair' }); }
  if (t.type === 'ce') items.push({ dx: canSmoke(t) ? -72 : sideY ? -76 : -64, dy: canSmoke(t) ? 78 : sideY, /* the smoke button has the left-hand place from level 4: SITE sat on top of it (23 Dec) */ img: ICONS.flag, isc: 3, label: 'SITE', ok: true, fn: () => { G.ceSel = { t, k: 'teeth' }; G.menu = null; G.aim = null; G.rally = null; }, info: { title: 'Site obstacles', sub: 'Choose where the belt goes', lines: ['AP mines, wire and dragon\'s teeth, laid together', 'Click a road in reach; free, about 11 s to lay', 'At the limit, your oldest belt is moved'] }, id: 'cesite' });
  if (t.type === 'trench') items.push({ dx: sideY ? -76 : -64, dy: sideY, img: ICONS.rally, isc: 3, ok: true, fn: () => { G.rally = t; G.menu = null; }, info: { title: 'Set rally point', sub: 'Move the squad', lines: [`${UI.touch ? 'Tap' : 'Click'} a road point near the trench`] }, id: 'rally' });
  return { cx: t.x, cy: t.y, items };
}
function headGain(t, nl, nb) { const A = towerMetrics(t.type, t.level, t.branch), B = towerMetrics(t.type, nl, nb); const p = Math.round((B.dps / A.dps - 1) * 100); return p > 0 ? `+${p}%` : null; }
const ABL = { dmg: 'Damage', len: 'Strafe length', r: 'Radius', cd: 'Cooldown', dur: 'Duration', hp: 'Health', law: 'LAWs each', life: 'Time on the ground', bombs: 'Bombs', jeeps: 'Jeeps per drop', drop: 'Supply per lift', planes: 'Bombers' };
const ABN = { a10: 'A-10s', f111: 'Bomblets', mines: 'Mines', para: 'Troopers', apache: 'Cobras' };
const ABU = { cd: 's', dur: 's', life: 's', len: '', r: '' };
function abilPayload(id, S) {
  if (id === 'a10') return S.arclight ? S.planes * S.bombs * S.dmg : S.dmg * S.n; if (id === 'mines') return S.n * S.dmg;
  if (id === 'f111') return S.nuke ? null : S.arclight ? S.planes * S.bombs * S.dmg : S.stealth ? S.bombs * S.dmg : S.n * S.dmg;
  if (id === 'para') return S.spectre ? Math.round(S.dur * (230 / 2.4 + 55 / .45 + 9 / .07)) : S.n * S.hp;
  if (id === 'apache') return S.n * Math.round(S.dur / 2.1) * 280;
  return null;
}
function abilGains(id, lv) {
  const A = ABIL_LV[id].st[lv - 1], B = ABIL_LV[id].st[lv], N = ABIL_LV[id].names, out = [];
  if (!B) return out;
  if (N && N[lv] !== N[lv - 1]) out.push(`★ Replaces ${N[lv - 1]} with ${N[lv]}`);
  const pa = abilPayload(id, A), pb = abilPayload(id, B);
  if (B.nuke) out.push('▲ Payload: destroys everything in a wide radius (one use per mission)');
  else if (pa && pb && pa !== pb) out.push(`${pb > pa ? '▲' : '▼'} ${id === 'para' && !B.spectre ? 'Troops on the ground' : 'Total payload'}: ${fmtN(pa)} → ${fmtN(pb)}${id === 'para' && !B.spectre ? ' HP' : ' dmg'}${pctTxt(pa, pb)}`);
  if (!(N && N[lv] !== N[lv - 1])) for (const k of Object.keys(B)) {
    if (typeof B[k] !== 'number' || A[k] === undefined || A[k] === B[k]) continue;
    const lower = k === 'cd', label = k === 'n' ? (ABN[id] || 'Number') : k === 'dmg' && id === 'therm' ? 'Damage bonus' : ABL[k] || k, u = ABU[k] || '';
    const fa = k === 'dmg' && id === 'therm' ? `+${Math.round((A[k] - 1) * 100)}%` : fmtN(A[k]) + u, fb = k === 'dmg' && id === 'therm' ? `+${Math.round((B[k] - 1) * 100)}%` : fmtN(B[k]) + u;
    out.push(`${(lower ? B[k] < A[k] : B[k] > A[k]) ? '▲' : '▼'} ${label}: ${fa} → ${fb}${k === 'dmg' && id === 'therm' ? '' : pctTxt(A[k], B[k], lower)}`);
  } else if (A.cd !== B.cd) out.push(`${B.cd < A.cd ? '▲' : '▼'} Cooldown: ${A.cd}s → ${B.cd}s${pctTxt(A.cd, B.cd, true)}`);
  return out;
}
function lvlFor(nl) { for (let i = 0; i < UNLOCKS.length; i++) if ((UNLOCKS[i].maxLv || 0) >= nl) return i; return 99; }
const LOCK_SHORT = { dz: 'Drop Zone', trench: 'Trench', arty: 'M109', aa: 'Vulcan', ce: 'Engineers', th: 'ITV',
  /* the two branches sit side by side: their full names ran into each other */ trenchA: 'Dragon', trenchB: 'M60', artyA: 'M110', artyB: 'MLRS', aaA: 'Stinger', aaB: 'Gepard', thA: 'Abrams', thB: 'Bradley', ceA: 'Demo', ceB: 'GEMSS', trenchC: 'Milan', artyC: 'Lance', aaC: 'HAWK', thC: 'Striker', ceC: 'Viper' };
function lockLabel(id, title) { if (id.startsWith('b_')) return LOCK_SHORT[id.slice(2)] || title; if (id === 'up') { const m = /level (\d)/.exec(title); return m ? 'Level ' + m[1] : 'Branch'; } return title; }
function lockItem(dx, dy, id, title, sub, li, desc) { return { dx, dy, img: ICONS.lock, isc: 3, label: lockLabel(id, title), lmax: 84, ok: false, max: true, fn: () => { }, info: { title, sub: sub + '  ·  LOCKED', lines: [`Unlocks in mission ${li + 1}: ${LEVELS[li] ? LEVELS[li].name : ''}`], desc }, id }; }
const BR_AT = [['A', -76, -62], ['C', 0, -98], ['B', 76, -62]];   // the three specialisations round the top of the ring, the heavy one in the middle
const BUILD_R = 86;   // radius of the build ring
function menuPos(M) {
  if (M.build) { // the build ring surrounds the slot: buttons reach BUILD_R + 26 px each way, their cost labels ~22 px lower
    const RE = BUILD_R + 28, DN = BUILD_R + 50;
    let cx = clamp(sX(M.cx), RE + 4, LW - RE - 4), cy = clamp(sY(M.cy), RE + 100, LH - DN);
    if (cx - RE < 480) cy = Math.max(cy, Math.max(140, UI.crtR ? UI.crtR[3] + 6 : 0) + RE);       // lives/supply/weather panels, top-left
    if (cx + RE > 1080) cy = Math.max(cy, 134 + RE);      // top-right buttons and wave button
    { /* call-in buttons and radio tabs, bottom-left: one row or two (UI.hudLift), so measure the block rather than assume one row (iPad review, 19 Dec).
         Move the ring up or right, whichever moves it less, so it stays near its slot */
      const top = 606 - (UI.hudLift || 0), right = Math.max(UI.abR || 0, 170) + 8;
      if (cx - RE < right && cy + DN > top) { const up = cy + DN - top, across = right + RE - cx, upOk = top - DN >= RE + 100; if (upOk && up <= across) cy = top - DN; else cx = right + RE; }
    }
    if (cx + RE > 1048) cy = Math.min(cy, MM.y - 8 - DN); // minimap, bottom-right
    if (rightCol() && cx > 860) cx = Math.min(cx, LW - 12 - cardW() - RE - 4); // threat cards
    const hr = HINTS.rect && HINTS.rect(); if (hr && cx + RE > hr[0] && cx - RE < hr[2] && cy - RE < hr[3] + 6) cy = Math.max(cy, hr[3] + RE + 8); // field manual tip at the top
    return [cx, cy];
  }
  const U = M.items.some(i => i.id === 'brC') ? 34 : 0;   // three specialisations reach further up than one button does
  let cx = clamp(sX(M.cx), 100 + (U && 14), LW - 100 - (U && 14)), cy = clamp(sY(M.cy), 104 + U, LH - 122);
  if (cx < 300) cy = Math.max(cy, 296 + U);
  if (cx < 560) cy = Math.max(cy, 232 + U);
  // keep the radial menu (buttons + labels reach ~75px out) clear of the HUD zones
  if (cx < 520) cy = Math.min(cy, LH - 214);            // call-in buttons, bottom-left
  if (cx > 990) cy = Math.min(cy, MM.y - 126);          // minimap, bottom-right
  if (cx < 560) cy = Math.max(cy, 204 + U);                 // lives/supply/weather panels, top-left
  if (cx > 1000) cy = Math.max(cy, 208 + U);                // top-right buttons and wave button
  /* the status panel and the call-in buttons grow with the mission, so measure them (23 Dec) */
  if (cx < 446 && UI.crtR) cy = Math.max(cy, UI.crtR[3] + 120 + U);
  { const top = 606 - (UI.hudLift || 0), right = Math.max(UI.abR2 || UI.abR || 0, 170) + 8; if (cx - 100 < right && cy + 124 > top) { if (cy + 124 - top <= right + 100 - cx && top - 124 >= (UI.crtR ? UI.crtR[3] : 160) + 120) cy = top - 124; else cx = right + 100; } }
  if (rightCol() && cx > 846) cx = Math.min(cx, LW - 12 - cardW() - 104); // threat cards
  return [cx, cy];
}
function drawMenu() {
  const M = menuItems(); if (!M) return;
  const mx0 = sX(M.cx), my0 = sY(M.cy); const [cx, cy] = menuPos(M);
  UI.menuR = [1e9, 1e9, -1e9, -1e9]; for (const it of M.items) { const x = cx + it.dx, y = cy + it.dy, R = UI.menuR; UI.menuR = [Math.min(R[0], x - 46), Math.min(R[1], y - 42), Math.max(R[2], x + 46), Math.max(R[3], y + 46)]; LAB.add(x - 28, y - 42, x + 28, y + 46); }
  ctx.strokeStyle = 'rgba(240,210,120,.4)'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(mx0, my0, 40, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
  for (const it of M.items) {
    const x = cx + it.dx, y = cy + it.dy, hv = isHover(it.id);
    icon(!it.ok && !it.sell ? UI.btn.r13d : hv ? UI.btn.r13h : UI.btn.r13, x, y, 2);
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, 22, 0, TAU); ctx.clip(); if (!it.ok && (!it.max || it.grey)) ctx.globalAlpha = it.grey ? .3 : .45; icon(it.img, x, y, it.isc || 2); ctx.restore();
    if (it.cost !== undefined) { const s = String(it.cost); ctx.font = `20px ${FU}`; const w = Math.max(30, ctx.measureText(s).width + 14); panel(x - w / 2, y + 22, w, 20, 1); T(s, x, y + 32, 20, it.sell ? '#a8e070' : it.ok ? '#ffd84a' : '#ff5a3a', 'center', FU, 0); }
    const armed = UI.touch && UI.armed === it.id;
    if (it.gain) { ctx.font = `15px ${FH}`; const gw = ctx.measureText(it.gain).width + 10; ctx.fillStyle = 'rgba(10,14,6,.85)'; ctx.fillRect(x - gw / 2, y - 40, gw, 16); T(it.gain, x, y - 32, 15, '#a8e070', 'center', FH, 0); }
    if (it.label) { let fs = 18; ctx.font = `${fs}px ${FH}`; while (it.lmax && fs > 12 && ctx.measureText(it.label).width > it.lmax) { fs--; ctx.font = `${fs}px ${FH}`; } const lw = ctx.measureText(it.label).width + 14; panel(x - lw / 2, y + 22, lw, 22, 1); T(it.label, x, y + 33, fs, '#ffd84a', 'center', FH, 0); }
    if (newHere(it.id)) newFlag(x, y - (it.gain ? 47 : 33));
    if (armed) { ctx.fillStyle = 'rgba(10,12,8,.8)'; ctx.beginPath(); ctx.arc(x, y, 22, 0, TAU); ctx.fill(); ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 30 + Math.sin(performance.now() / 120) * 2, 0, TAU); ctx.stroke(); T('TAP', x, y - 7, 13, '#ffe08a', 'center', FH, 1); T('AGAIN', x, y + 7, 12, '#ffe08a', 'center', FH, 1); }   /* inside the button: above it, it ran into the gain and the label of the button over it */
    hitC(x, y, 26, () => { if (UI.touch && UI.armed !== it.id) { UI.armed = it.id; return; } UI.armed = null; if (it.ok) it.fn(); else if (!it.max) { floater(wX(x), wY(y) - 30, 'Not enough supply', '#ff6a4a', 1, 18); } }, it.info, { id: it.id });
  }
  // keep the menu itself "solid" so clicks between buttons don't close it
}
// text at one size, narrowed (not shrunk) when it is too long, down to 66% width, so a row of names keeps one height
function Tn(text, x, y, size, col, maxW, font = FH) {
  ctx.font = `${size}px ${font}`; const w = ctx.measureText(text).width; let s = size, sx = 1;
  if (w > maxW) { sx = Math.max(.66, maxW / w); if (w * sx > maxW) s = fitFont(text, maxW / sx, size, font); }
  ctx.save(); ctx.translate(x, y); ctx.scale(sx, 1); T(text, 0, 0, s, col, 'left', font, 1); ctx.restore();
}
function fitFont(text, maxW, size, font, min = 13) { ctx.font = `${size}px ${font}`; while (size > min && ctx.measureText(text).width > maxW) { size--; ctx.font = `${size}px ${font}`; } return size; }
function drawInfo(info, avoid) {
  const w = 500, top = false, pad = 14, inner = w - pad * 2, hasCost = info.cost !== undefined;
  const title = info.title.toUpperCase();
  ctx.font = `22px ${FU}`; const costW = hasCost ? ctx.measureText(String(info.cost)).width + 44 : 0;
  const ts = fitFont(title, inner - costW - 8, 22, FH);
  const sub = info.sub ? wrap(info.sub, inner, 18) : [];
  const lines = (info.lines || []).flatMap(l => wrap(l, inner, 20));
  const desc = info.desc ? wrap(info.desc, inner, 19) : [];
  const h = 34 + sub.length * 18 + (lines.length ? 6 + lines.length * 21 : 0) + (desc.length ? 6 + desc.length * 19 : 0) + 8;
  /* build 124 (James): the info panel always sits along the bottom of the screen, between the call-in bar and the minimap,
     sliding left or right to keep clear of the open menu; it never jumps into the middle of the map */
  const hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
  const L0 = Math.max(476, (UI.abR2 || UI.abR || 0) + 12), R0 = Math.max(L0 + w, Math.min(LW - 8, MM.x - 12)), yy = info.above ? info.above - h : LH - 8 - h;
  /* keep clear of the menu's actual buttons and labels, not its whole bounding area, so it only slides when it would really cover one */
  if (avoid && G.menu) { const M = menuItems(); if (M && M.items.length) { const [mx, my] = menuPos(M); avoid = [1e9, 1e9, -1e9, -1e9]; for (const it of M.items) { const bx = mx + it.dx, by = my + it.dy; avoid = [Math.min(avoid[0], bx - 60), Math.min(avoid[1], by - 44), Math.max(avoid[2], bx + 60), Math.max(avoid[3], by + 48)]; } } }
  const fit = x0 => clamp(x0, L0, R0 - w), cands = [fit((L0 + R0) / 2 - w / 2)];
  if (avoid) cands.push(fit(avoid[2] + 16), fit(avoid[0] - 16 - w), clamp(avoid[2] + 16, 8, LW - 8 - w), clamp(avoid[0] - 16 - w, 8, LW - 8 - w));
  const ovr = (r, q) => Math.max(0, Math.min(r[2], q[2]) - Math.max(r[0], q[0])) * Math.max(0, Math.min(r[3], q[3]) - Math.max(r[1], q[1]));
  let x = cands[0], best = 1e12;
  for (const cx0 of cands) { const r = [cx0, yy, cx0 + w, yy + h], o = (avoid ? ovr(r, avoid) * 40 : 0) + ovr(r, [0, LH - 92, L0 - 12, LH]) + ovr(r, [MM.x - 4, MM.y - 4, LW, LH]); if (o < best - .5) { best = o; x = cx0; } }
  panel(x, yy, w, h, 1); if (!info.above) UI.infoR = [x, yy, x + w, yy + h];
  let cy = yy + 19;
  T(title, x + pad, cy, ts, '#ffd84a', 'left', FH, 1);
  if (hasCost) { icon(ICONS.crate, x + w - 24, cy, 2); T(String(info.cost), x + w - 38, cy, 22, G.supply >= info.cost ? '#ffd84a' : '#ff5a3a', 'right'); }
  cy += 6;
  for (const l of sub) { cy += 18; T(l, x + pad, cy, 18, '#a8a088'); }
  if (lines.length) cy += 6;
  for (const l of lines) { cy += 21; const c0 = l[0]; if (G && G.les && LES.frozen() && / armour /.test(l)) { ctx.fillStyle = 'rgba(255,216,74,.24)'; ctx.fillRect(x + 6, cy - 11, w - 12, 22); }   /* the line the armour lesson is about */
    T(l, x + pad, cy, l === 'WITH THIS UPGRADE:' || l === 'WHAT CHANGES:' ? 15 : 20, c0 === '▲' ? '#a8e070' : c0 === '▼' ? '#ffb070' : c0 === '★' ? '#ffd84a' : l === 'WITH THIS UPGRADE:' || l === 'WHAT CHANGES:' ? '#8a8a74' : '#e8e0c8', 'left', l === 'WITH THIS UPGRADE:' || l === 'WHAT CHANGES:' ? FH : FU); }
  if (desc.length) cy += 6;
  for (const l of desc) { cy += 19; T(l, x + pad, cy, 19, '#a8b090'); }
}
function towerInfo(t) { if (isSup(t)) return supInfo(t); const I = towerInfo0(t); I.lines.push(...supGiven(t)); if (t.branch === 'C' && t.type === 'th') { I.lines = I.lines.filter(l => !l.startsWith('Carries ')); I.lines.splice(2, 0, swLine(t)); } if (t.type === 'ce') I.lines.splice(2, 0, `Obstacles: ${(G.obst || []).filter(o => o.t === t && !o.crater).length} teeth  ·  ${(G.wire || []).filter(o => o.t === t).length} wire  ·  ${(G.apm || []).filter(o => o.t === t).length} AP minefields (${plu((G.apm || []).filter(o => o.t === t).reduce((a, f) => a + f.n, 0), 'mine')})`); return I; }
function towerInfo0(t) { const sol = t.type === 'trench' ? t.soldiers.filter(s => !s.away) : []; return { title: towerName(t), sub: `Level ${t.level}  ·  ${t.unit || TDEF[t.type].name}`, lines: [`${towerCall(t)}  ·  ${t.cmdr || ''}  ·  ${plu(t.kills || 0, 'kill')}`, `Condition ${Math.ceil(t.thp ?? 0)} / ${t.tmax || 0}` + (t.type === 'ce' ? `  ·  ${plu((G.engs || []).filter(en => en.home === t).length, 'engineer')} on repair duty` : (G.engs || []).some(en => en.tgt === t && en.st === 'work') ? `  ·  ${plu((G.engs || []).filter(en => en.tgt === t && en.st === 'work').length, 'engineer')} repairing` : ''), `Rank: ${RANKS[t.rank || 0].name} (${totalKills(t)} career kills)` + ((t.rank || 0) && t.type !== 'dz' ? `  ·  +${Math.round((RANKS[t.rank].dmg - 1) * 100)}% damage, ${Math.round((RANKS[t.rank].rate - 1) * 100)}% faster` : (t.rank || 0) < 3 ? `  ·  next rank at ${RANKS[(t.rank || 0) + 1].k}` : '')].concat(t.clay && t.clay.length ? [`Claymores: ${t.clay.filter(c => c.armed).length} of ${t.clay.length} armed`] : []).concat(sol.length ? [`Riflemen: ${sol.map(s => s.alive ? Math.ceil(s.hp) : 'down').join(' / ')} HP`] : []).concat(statLines(t.type, t.level, t.branch)).concat(t.type !== 'trench' && wxRangeMul(t.type, t.branch) < 1 ? [`${wx().name}: range ×${wxRangeMul(t.type, t.branch).toFixed(2)}`] : []).concat(t.supT > 0 ? ['SUPPRESSED by 125mm fire'] : []).concat(t.boost ? [`Resupplied: ${RESUP_W[t.boost.w][0]} (${Math.ceil(t.boost.t)}s)`] : []), desc: t.level >= 4 ? TDEF[t.type].br[t.branch].desc : TDEF[t.type].desc }; }
/* the right-hand column: field manual on top, NEW THREAT cards under it */
const rightCol = () => (!G.les && G.cards.length > 0) || !!HINTS.box();
function drawCards() { bigger(PHONE.k, COL.x, COL.y, drawCards0); }
function drawCards0() {
  const K = PHONE.k, X = x => COL.x + (x - COL.x) * K, Y = y => COL.y + (y - COL.y) * K;
  const hb = HINTS.box(); let y = hb ? hb.y + hb.hh + 8 : 118;
  G.cards.forEach((c, i) => {
    c.hov = isHover('card' + i) || isHover('cardx' + i); if (c.hov) c.t = Math.max(c.t, NOTE.fade);
    const fold = !c.hov && (c.age || 0) > 4.5, w = 330, x = LW - 12 - w, txt = wrap(THREAT[c.type], w - 104, 18), h = fold ? 34 : 52 + Math.max(2, txt.length) * 18, a = Math.min(1, c.t / NOTE.fade);   // after the first read it folds to a title bar; hover opens it
    if (Y(y + h) > MM.y - 14) return; // no room above the minimap: shows once earlier cards clear
    { const R = [X(x), Y(y), X(x + w), Y(y + h)]; if (boxHit(R, UI.infoB) || boxHit(R, UI.menuB)) { y += h + 8; return; } }   // an open menu or info panel is over it: wait
    c.shown = true; ctx.globalAlpha = a; panel(x, y, w, h, .95);
    ctx.fillStyle = '#c8281e'; ctx.fillRect(x + 2, y + 2, 4, h - 4);
    T('NEW THREAT', x + 16, y + 16, 15, '#ff7a5a', 'left', FH, 1);
    // the same two buttons as a radio message: view (crosshair, when one is on the map) and close (X)
    const tgt = G.enemies.find(e => e.alive && e.type === c.type && e.vis !== false);
    { const cx = x + w - 13, cy = y + 15, hv = isHover('cardx' + i); ctx.strokeStyle = hv ? '#ffe08a' : 'rgba(200,200,170,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - 4, cy - 4); ctx.lineTo(cx + 4, cy + 4); ctx.moveTo(cx + 4, cy - 4); ctx.lineTo(cx - 4, cy + 4); ctx.stroke(); }
    if (tgt) { const cx = x + w - 36, cy = y + 15, hv = c.hov; ctx.strokeStyle = hv ? '#ffe08a' : 'rgba(200,200,170,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, TAU); ctx.moveTo(cx - 9, cy); ctx.lineTo(cx - 3, cy); ctx.moveTo(cx + 3, cy); ctx.lineTo(cx + 9, cy); ctx.stroke(); }
    if (fold) T(EDEF[c.type].name.toUpperCase(), x + 128, y + 17, fitFont(EDEF[c.type].name.toUpperCase(), w - 180, 18, FU), '#f0e6c8', 'left', FU, 1);
    else { T(EDEF[c.type].name.toUpperCase(), x + 92, y + 36, 21, '#f0e6c8', 'left', FU, 1);
    const ic = UI.icon.enemy[c.type]; icon(ic, x + 50, y + h / 2 + 8, c.type === 'boss' ? 1.5 : EDEF[c.type].r <= 6 ? 3 : 2);
    txt.forEach((l, j) => T(l, x + 92, y + 56 + j * 18, 18, '#d8d0b8')); }
    ctx.globalAlpha = 1;
    hitR(x, y, w, h, () => { const e = G.enemies.find(e => e.alive && e.type === c.type && e.vis !== false); if (e) camCentre(e.x, e.y - (e.air ? e.z || 0 : 0)); }, null, { id: 'card' + i });
    hitR(x + w - 26, y + 3, 24, 24, () => { c.t = 0; }, null, { id: 'cardx' + i });
    y += h + 8;
  });
}
function drawBanner() {
  /* a compact strip at the top centre, so the battlefield stays visible while the wave rolls in (was a full-width band across the middle) */
  const b = G.banner; if (!b) return; const t = b.t, a = t < .25 ? t / .25 : t > 2.4 ? 1 - (t - 2.4) / .6 : 1, drop = t < .25 ? (1 - t / .25) * 24 : 0;
  const sub = b.sub.toUpperCase(), w = Math.max(300, Math.min(520, 60 + sub.length * 11)), h = 58, x = Math.round(LW / 2 - w / 2), y = (G.boss && G.boss.alive ? 64 : 12) - drop;
  ctx.globalAlpha = clamp(a, 0, 1) * .94;
  panel(x, y, w, h, .95); ctx.fillStyle = '#a02818'; ctx.fillRect(x + 2, y + 2, w - 4, 2); ctx.fillRect(x + 2, y + h - 4, w - 4, 2);
  T(b.text, LW / 2, y + 21, 28, '#f0e6c8', 'center', FH, 2); T(sub, LW / 2, y + 43, 15, '#ffb070', 'center');
  ctx.globalAlpha = 1;
}
function drawBoss() {
  const e = G.boss; if (!e || !e.alive) return;
  const x = 440, y = 16, w = 400; panel(x, y, w, 40, .95);
  T(EDEF[e.type].name.toUpperCase(), x + 12, y + 13, 18, '#ff8a6a', 'left', FH, 1);
  ctx.fillStyle = '#2a0c08'; ctx.fillRect(x + 10, y + 24, w - 20, 10);
  ctx.fillStyle = '#d8301e'; ctx.fillRect(x + 10, y + 24, (w - 20) * clamp(e.hp / e.max, 0, 1), 10);
  ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(x + 10, y + 24, (w - 20) * clamp(e.hp / e.max, 0, 1), 2);
  T(Math.ceil(Math.max(0, e.hp)) + ' / ' + e.max, x + w - 12, y + 13, 18, '#e8e0c8', 'right');
  hitR(x, y, w, 40, () => camCentre(e.x, e.y), { title: EDEF[e.type].name, sub: 'Click to view', lines: [`Last seen ${placeName(e.x, e.y)}`] }, { id: 'bossbar' });
}
/* touch aiming (James, 20 Dec): on a touch screen a tap places the strike instead of firing it; the preview stays
   there to be dragged, and a second tap on the marker fires it (James, 21 Dec:
   no separate CALL IN button). A tap elsewhere moves the marker. A mouse still clicks to fire.
   Runs follow the road by themselves: the turn handle and the Q / E keys went on 23 Dec (James) */
const AIM_TAP = 34;   // logical pixels round the placed marker that count as tapping it again
function aimPoint() { return UI.touch && G.aimAt ? G.aimAt : UI.mx < 0 ? null : { x: wX(UI.mx), y: wY(UI.my) }; }
function aimFire() { const id = G.aim, a = G.aimAt; if (!id || !a) return; if (cast(id, a.x, a.y)) { G.aim = null; aimClear(); } else if (G.abil[id] > 0) { G.aim = null; aimClear(); } }
function aimClear() { if (G) { G.aimAt = null; } }
function drawAim() {
  const ap = aimPoint(); if (!ap) return; const x = ap.x, y = ap.y;
  if (CIV.near(x, y, 80)) { const p = .5 + .5 * Math.sin(performance.now() / 140); ctx.strokeStyle = `rgba(255,176,64,${.6 + p * .4})`; ctx.lineWidth = 3; ctx.setLineDash([8, 5]); ctx.beginPath(); ctx.arc(x, y, 80, 0, TAU); ctx.stroke(); ctx.setLineDash([]); LAB.aim('CIVILIANS', x, y - 92, 15, '#ffb040', FH); }   /* refugees in the strike area (build 120) */
  if (G.aim === 'a10' && !abil('a10').arclight) {
    const hl = abil('a10').len / 2, { cx, cy, ux, uy } = strikeLine(x, y, 45);
    const nx = -uy, ny = ux, x0 = cx - ux * hl, y0 = cy - uy * hl, x1 = cx + ux * hl, y1 = cy + uy * hl;
    ctx.fillStyle = 'rgba(255,90,40,.18)'; ctx.beginPath(); ctx.moveTo(x0 + nx * 22, y0 + ny * 22); ctx.lineTo(x1 + nx * 22, y1 + ny * 22); ctx.lineTo(x1 - nx * 22, y1 - ny * 22); ctx.lineTo(x0 - nx * 22, y0 - ny * 22); ctx.fill();
    ctx.strokeStyle = 'rgba(255,140,80,.85)'; ctx.lineWidth = 2; ctx.setLineDash([10, 6]); ctx.stroke(); ctx.setLineDash([]);
    for (let k = 0; k < 3; k++) { const px = cx + ux * (-60 + k * 60), py = cy + uy * (-60 + k * 60); ctx.beginPath(); ctx.moveTo(px + ux * 14, py + uy * 14); ctx.lineTo(px - ux * 4 + nx * 10, py - uy * 4 + ny * 10); ctx.moveTo(px + ux * 14, py + uy * 14); ctx.lineTo(px - ux * 4 - nx * 10, py - uy * 4 - ny * 10); ctx.stroke(); }
  } else if (G.aim === 'f111' && !abil('f111').stealth && !abil('f111').nuke) {
    rangeCircle(x, y, abil('f111').r * wx().f111Scatter, '255,110,70'); ctx.strokeStyle = 'rgba(255,140,90,.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 14, y); ctx.lineTo(x + 14, y); ctx.moveTo(x, y - 14); ctx.lineTo(x, y + 14); ctx.stroke();
  } else if (G.aim === 'f111' && abil('f111').stealth) {
    const A = abil('f111'), tg = f19Targets(A.bombs);
    rangeCircle(x, y, A.r, '200,60,60');
    for (const e of tg) { const ex = e.x, ey = e.y - (e.air ? e.z : 0); ctx.strokeStyle = 'rgba(255,60,40,.95)'; ctx.lineWidth = 2; ctx.strokeRect(ex - 12, ey - 12, 24, 24); ctx.beginPath(); ctx.moveTo(ex - 18, ey); ctx.lineTo(ex - 8, ey); ctx.moveTo(ex + 8, ey); ctx.lineTo(ex + 18, ey); ctx.moveTo(ex, ey - 18); ctx.lineTo(ex, ey - 8); ctx.moveTo(ex, ey + 8); ctx.lineTo(ex, ey + 18); ctx.stroke(); }
    LAB.aim(tg.length ? `${tg.length} target${tg.length > 1 ? 's' : ''} designated` : 'No targets in the circle', x, y - A.r - 14, 18, '#ff8a6a');
  } else if (G.aim === 'a10' && abil('a10').arclight) {
    const A = abil('a10'), S = stripAt(x, y, A.len), hl = S.len / 2, hw = A.w / 2 + 22, bad = friendliesInStrip(S, A.w).length;
    ctx.fillStyle = bad ? 'rgba(255,60,40,.22)' : 'rgba(255,150,60,.16)'; ctx.beginPath(); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) ctx.lineTo(S.cx + S.ux * hl * a + S.nx * hw * b, S.cy + S.uy * hl * a + S.ny * hw * b); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = bad ? 'rgba(255,90,60,.95)' : 'rgba(255,170,90,.9)'; ctx.lineWidth = 2; ctx.setLineDash([12, 6]); ctx.stroke(); ctx.setLineDash([]);
    if (bad) LAB.aim(`DANGER CLOSE: ${bad} position${bad > 1 ? 's' : ''} in the box`, x, y - 60, 20, '#ff7a5a');
  } else if (G.aim === 'f111' && abil('f111').nuke) {
    const A = abil('f111'), lost = G.towers.filter(t => dist(t.x, t.y, x, y) < 120).length, sup = G.towers.filter(t => { const d = dist(t.x, t.y, x, y); return d >= 120 && d < A.r2; }).length;
    rangeCircle(x, y, A.r2, '255,200,80'); rangeCircle(x, y, A.r, '255,70,40'); rangeCircle(x, y, 120, '255,255,255');
    LAB.map('B61', x, y, 22, '#ffe0a0', FH, 2, 0);
    LAB.aim([G.lives <= 5 ? 'COSTS 5 LIVES: THIS LOSES THE MISSION' : 'costs 5 lives', lost ? plu(lost, 'position') + ' LOST' : '', sup ? sup + ' knocked out for 18s' : ''].filter(Boolean).join('  ·  '), x, y - A.r2 - 14, 20, '#ff7a5a');
  } else if (G.aim === 'para' && abLv('para') === 3) {
    const A = abil('para'); rangeCircle(x, y, A.r, '255,150,60'); ctx.strokeStyle = 'rgba(200,210,220,.6)'; ctx.setLineDash([6, 8]); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y, A.orbit, A.orbit * .8, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    LAB.aim('SPECTRE ORBIT', x, y - A.r - 12, 18, '#d0d8e0');
  } else if (G.aim === 'para') {
    const nr = nearestRoad(x, y), ok = nr.d <= 70, col = ok ? '220,160,255' : '255,80,60';
    rangeCircle(ok ? nr.x : x, ok ? nr.y : y, 24 * wx().paraScatter + 14, col);
    if (ok) { rangeCircle(nr.x, nr.y, 95, '220,160,255'); icon(ICONS.para, nr.x, nr.y - 6, 3); } else LAB.aim('Drop zone must be near a road', x, y - 42, 20, '#ff7a5a');
  } else if (G.aim === 'apache') {
    const q = infantryAt(x, y); for (const t of G.towers) if (t.type === 'trench') rangeCircle(t.x, t.y, 30, t === q ? '150,200,255' : '200,230,140'); for (const s of G.squads) if (s.landed && !s.gone) rangeCircle(s.rx, s.ry, 30, '220,160,255');
    if (q) { rangeCircle(q.rx, q.ry, 320, '150,200,255'); icon(UI.icon.apache, q.rx, q.ry - 30, 1); }
    if (!G.towers.some(t => t.type === 'trench') && !G.squads.length) LAB.aim('Build a trench first: only infantry can call the Cobras', x, y - 40, 20, '#ff7a5a');
  } else if (G.aim === 'chinook') {
    const q = infantryAt(x, y); for (const t of G.towers) if (t.type === 'trench') rangeCircle(t.x, t.y, 30, t === q ? '255,220,120' : '200,230,140'); for (const s of G.squads) if (s.landed && !s.gone) rangeCircle(s.rx, s.ry, 30, s === q ? '255,220,120' : '220,160,255');
    if (!G.towers.some(t => t.type === 'trench') && !G.squads.length) LAB.aim('Build a trench first: only infantry can call the Chinook', x, y - 40, 20, '#ff7a5a');
  } else if (G.aim === 'mines' && abil('mines').sadm) {
    // one atomic demolition: a little mushroom cloud on the road, with its kill zone and blast ring
    const nr = nearestRoad(x, y), ok = nr.d <= 90, A = abil('mines'), px = ok ? nr.x : x, py = ok ? nr.y : y, col = ok ? '255,200,70' : '255,80,60';
    rangeCircle(px, py, A.r, col); if (ok) { ctx.save(); ctx.globalAlpha = .45; rangeCircle(px, py, A.r2, '255,140,60'); ctx.restore(); }
    // the device marker: a little pixel-art mushroom, in the same chunky style as the rest of the map
    ctx.save(); if (!ok) ctx.globalAlpha = .5; icon(ICONS.mushroom, px, py - 20, 3); ctx.restore();
    if (!ok) LAB.aim('The device goes on a road', x, y - 50, 20, '#ff7a5a'); else { LAB.aim('SADM', px, py + 26, 16, '#ffd84a', FH); LAB.aim(G.lives <= 2 ? 'COSTS 2 LIVES: THIS LOSES THE MISSION' : 'costs 2 lives', px, py + 48, 16, '#ff7a5a'); }
  } else if (G.aim === 'mines') {
    const nr = nearestRoad(x, y), ok = nr.d <= 30, col = ok ? '120,230,110' : '255,80,60';
    rangeCircle(x, y, 30, col);
    if (ok) { const P = PATHS[nr.path], n = abil('mines').n; for (let k = 0; k < n; k++) { const q = pathAt(P, nr.s + (k - (n - 1) / 2) * 28); ctx.fillStyle = `rgba(${col},.9)`; ctx.beginPath(); ctx.arc(q.x, q.y, 6, 0, TAU); ctx.fill(); } }
    else LAB.aim('Must be on a road', x, y - 42, 20, '#ff7a5a');
  }
}
function drawRally() {
  const t = G.rally; rangeCircle(t.x, t.y, 170, '140,200,255');
  /* a lifted finger points at nothing: show where the squad's flag is now, not a verdict on the last tap */
  if (UI.touch && (!DRAG.down || DRAG.moved)) { icon(ICONS.rally, t.rx + 6, t.ry - 14, 2); return; }
  const nr = nearestRoad(wX(UI.mx), wY(UI.my)), ok = dist(nr.x, nr.y, t.x, t.y) <= 170 && nr.d < 60;
  if (UI.mx >= 0) { icon(ICONS.rally, nr.x + 6, nr.y - 14, 2); if (!ok) LAB.aim('Out of range', nr.x, nr.y + 20, 20, '#ff7a5a'); }
}
// ------------------------------ SCREENS -----------------------------------
const MENU_SCR = sc => sc === 'title' || sc === 'select' || sc === 'brief' || sc === 'finale' || sc === 'credits' || sc === 'report' || sc === 'about' || sc === 'training';
function dim() { if (XMAS.scr(SCREEN)) XMAS.scene(); ctx.fillStyle = 'rgba(6,8,4,.5)'; ctx.fillRect(0, 0, LW, LH); const g = ctx.createLinearGradient(0, 0, 0, LH); g.addColorStop(0, 'rgba(0,0,0,.6)'); g.addColorStop(.5, 'rgba(0,0,0,.1)'); g.addColorStop(1, 'rgba(0,0,0,.7)'); ctx.fillStyle = g; ctx.fillRect(0, 0, LW, LH); }
// Semver: v1.0.0 = first production release. BUILD = published iteration count (29 to date); bump on every publish.
const GAME_VERSION = 'v1.7.0', GAME_BUILD = 219;
function drawTitle() {
  if (XMAS.on) { XMAS.title(); titleMenu(566); return; }   // Christmas (08b_xmas.js)
  dim();
  T("FULDA GAP '86", LW / 2, 118, 104, '#e8dcb0', 'center', FH, 6);
  ctx.fillStyle = '#a02818'; ctx.fillRect(LW / 2 - 300, 176, 600, 4);
  T('HOLD THE LINE', LW / 2, 206, 40, '#e8402a', 'center', FH, 3);
  T(`${GAME_VERSION}  ·  build ${GAME_BUILD}`, LW - 16, 22, 16, '#6a6a58', 'right', FU, 0);
  panel(250, 244, 780, 246, .92);
  T('AUTUMN 1986 — WEST GERMANY', 274, 270, 26, '#ffd84a', 'left', FH, 1);
  const br = 'The 8th Guards Army has crossed the Inner German Border. Thirty missions take the 11th Armored Cavalry from the wire at Point Alpha to the gates of Frankfurt, north to the Baltic coast and back to the Rhine. New weapons, call-ins and enemy units join as the war goes on.';
  wrap(br, 730, 25).forEach((l, i) => T(l, 274, 304 + i * 25, 25, '#e8e0c8'));
  const ctl = ['Click a slot to build  ·  click a position to upgrade it  ·  click any unit to identify it', 'Keys 1–8 call-ins  ·  WASD or drag to pan  ·  wheel, pinch or +/− to zoom', 'Space pause  ·  F fast  ·  H field manual'];
  ctl.forEach((l, i) => T(l, 274, 410 + i * 23, fitFont(l, 730, i ? 20 : 21, FU), i ? "#98a084" : "#a8b090"));
  titleMenu(504);
}
// FINALE and CREDITS on the title wait until every mission has been won; UNLOCK ALL does not count (James, 23 Dec)
const finaleOpen = () => PROGRESS.stars.every(s => s > 0);
// the title's buttons and the lines under them, with the CAMPAIGN button at height y
function titleMenu(y) {
  button(520, y, 240, 64, 'CAMPAIGN', () => { AU.init(); SCREEN = 'select'; }, 'deploy', 36, '#ffe9a0');
  const tot = PROGRESS.stars.reduce((a, b) => a + b, 0); T(`${tot} / ${LEVELS.length * 3}`, LW / 2 + 14, y + (XMAS.on ? 82 : 102), 24, XMAS.on ? '#c8d4e8' : '#a8a088', 'left'); icon(ICONS.star, LW / 2 - 14, y + (XMAS.on ? 82 : 102), 3);
  if (XMAS.on) { const l = `${UI.touch ? 'Tap' : 'Click'} a slot to build  ·  keys 1–8 call-ins  ·  Space pause  ·  H field manual`; T(l, LW / 2, 700, fitFont(l, 640, 19, FU), '#8c9cba', 'center'); }
  else T('US V Corps · 11th Armored Cavalry Regiment "Blackhorse"', LW / 2, 690, 20, '#7a7a64', 'center');
  { const tw = UI.touch ? 'tap' : 'click'; if (!AU.ctx) T(`♪  ${tw} anywhere for ${XMAS.on ? 'the carol' : 'sound'}`, LW / 2, XMAS.on ? 676 : 660, 20, XMAS.on ? '#ffe2a0' : '#a8a088', 'center'); else if (AU.ctx.state !== 'running') T(`♪  sound is ${AU.ctx.state}: ${tw} to restart it`, LW / 2, XMAS.on ? 676 : 660, 20, '#ff9a6a', 'center'); else if (XMAS.on) T('"Earth stood hard as iron, water like a stone"', LW / 2, 676, 20, '#c8d4e8', 'center'); }
  button(LW - 152, LH - 64, 136, 48, UI.volOpen ? 'CLOSE' : 'OPTIONS', () => { UI.volOpen = !UI.volOpen; }, 't_vol', 22);
  button(LW - 296, LH - 64, 136, 48, 'ABOUT', () => startAbout(), 't_about', 22);   /* credits and licences (20 Dec) */
  if (finaleOpen()) { button(16, LH - 64, 136, 48, 'FINALE', () => startFinale(), 't_fin', 22); button(160, LH - 64, 136, 48, 'CREDITS', () => startCredits(), 't_cred', 22); }
  if (PROGRESS.cs && PROGRESS.cs.played) button(16, finaleOpen() ? LH - 120 : LH - 64, 136, 48, 'REPORT', () => { FIN.fromFinale = false; SCREEN = 'report'; }, 't_rep', 22);
  if (UI.volOpen) { drawVolume(LW - 316, LH - 298); drawVersions(LW - 316, LH - 304); }   /* 09h_options.js */
  drawInstButton();   // iPhone: how to play full screen (09f_phone.js)
}
const THEME_COL = { summer: ['#5a7a34', 'Summer'], heath: ['#7a5a6a', 'Heathland'], autumn: ['#b0702a', 'Autumn'], winter: ['#dfe6ee', 'Winter'], thaw: ['#8a9a78', 'January thaw'] };
function missionLabel() { return `Mission ${LV + 1}: ${LEVELS[LV].name}`; }
function selectLevel(i) { loadLevel(i); titleInit('brief'); }
const _newGameFromCode = () => { if (UI.fromCode && G) G.fromCode = true; };
function goSelect() { if (ENDLESS) loadLevel(LV); titleInit('select'); }
function drawSelect() {
  dim(); panel(110, 26, 1060, 680, .95);
  T('CAMPAIGN', 140, 60, 40, '#ffd84a', 'left', FH, 3); T('11th ACR  ·  1986', 380, 62, 20, '#a8a088', 'left');
  button(540, 38, 138, 44, 'ENTER CODE', () => enterCode(), 's_code', 17);
  if (UI.codeMsg && !UI.sp && performance.now() - UI.codeMsg.t < 4000) T(UI.codeMsg.txt, 640, 622, 18, '#ff8a6a', 'center');
  { const tot = PROGRESS.stars.reduce((a, b) => a + b, 0), s = `${tot} / ${LEVELS.length * 3}`; ctx.font = `22px ${FU}`; const tw = ctx.measureText(s).width; T(s, 1152, 60, 22, '#e8e0c8', 'right'); icon(ICONS.star, 1152 - tw - 16, 60, 3); }
  { const fresh = !PROGRESS.stars.some(s => s > 0), pulse = fresh && Math.floor(performance.now() / 500) % 2; button(686, 38, 124, 44, 'TRAINING', () => { AU.init(); LES.open(); }, 's_tut', 18, pulse ? '#ffd84a' : '#f0e6c8'); }
  button(818, 38, 108, 44, 'ROSTER', () => { UI.sp = UI.sp === 'roster' ? null : 'roster'; }, 's_roster', 18, UI.sp === 'roster' ? '#ffd84a' : '#f0e6c8');
  button(934, 38, 116, 44, 'ENDLESS', () => { UI.sp = UI.sp === 'endless' ? null : 'endless'; }, 's_endless', 18, UI.sp === 'endless' ? '#ffd84a' : '#f0e6c8');
  for (let i = 0; i < LEVELS.length; i++) {
    const rows = Math.ceil(LEVELS.length / 5), RH = Math.min(132, Math.floor(516 / rows)), L = LEVELS[i], c = i % 5, r = Math.floor(i / 5), x = 126 + c * 208, y = 88 + r * RH, w = 196, h = RH - 6, k = h / 124, open = levelOpen(i), id = 'lv' + i, hv = isHover(id) && open;
    panel(x, y, w, h, hv ? 1 : .9); if (hv) { ctx.fillStyle = 'rgba(240,200,90,.16)'; ctx.fillRect(x + 2, y + 2, w - 4, h - 4); }
    const th = THEME_COL[L.theme]; ctx.fillStyle = th[0]; ctx.fillRect(x + 2, y + 2, w - 4, 5);
    ctx.globalAlpha = open ? 1 : .45;
    T(String(i + 1), x + 12, y + 28 * k, 34 * Math.max(.8, k), i === 9 || i === LAST ? '#ff9a6a' : '#ffd84a', 'left', FH, 2);
    // compact cards once the grid needs six rows: stars beside the number, short dates, theme and BOSS on the info line
    const cm = h < 100, Y = cm ? [19, 0, 48, 70] : [17, 34, 53, 71];
    const MON = { JANUARY: 'JAN', FEBRUARY: 'FEB', SEPTEMBER: 'SEP', OCTOBER: 'OCT', NOVEMBER: 'NOV', DECEMBER: 'DEC' }, dt = cm ? L.date.replace(' 1986', '').replace(' 1987', " '87").replace(/[A-Z]{4,}/, m => MON[m] || m) : L.date.replace(' 1986', '');
    T(dt, x + w - 10, y + Y[0], cm ? 15 : 16, '#a8a088', 'right');
    if (!cm) T(th[1] + (L.boss ? '  ·  BOSS' : ''), x + w - 10, y + Y[1], 15, L.boss ? '#ff8a6a' : '#8a8a74', 'right');
    Tn(L.name.toUpperCase(), x + 12, y + Y[2], cm ? 18 : 19, '#f0e6c8', w - 24);
    const nEx = L.X ? new Set(L.X).size : 1, nRd = L.R ? L.R.length : L.D ? 3 : L.B || L.fulda ? 2 : 1;
    { const sep = nEx > 1 ? ' · ' : '  ·  ', st = `${LVLWAVES[i]} waves${sep}${nRd} road${nRd > 1 ? 's' : ''}${nEx > 1 ? `${sep}${nEx} exits` : ''}`; if (cm && L.boss) T('BOSS', x + w - 10, y + Y[3], 14, '#ff8a6a', 'right'); T(st, x + 12, y + Y[3], fitFont(st, w - 24 - (cm && L.boss ? 44 : 0), nEx > 1 ? (cm ? 14 : 15) : (cm ? 15 : 17), FU), nEx > 1 ? '#e0c070' : '#a8b090'); }
    ctx.font = `${34 * Math.max(.8, k)}px ${FH}`; const num2 = ctx.measureText('30').width;   // every card's stars start where a two-digit number ends
    for (let q = 0; q < 3; q++) icon(q < PROGRESS.stars[i] ? ICONS.star : ICONS.starO, cm ? x + 12 + num2 + 16 + q * 17 : x + 22 + q * 26, cm ? y + 15 : y + h - 14, cm ? 1.4 : 2);
    ctx.globalAlpha = 1;
    if (!open) { ctx.font = `${cm ? 15 : 16}px ${FU}`; const dw = ctx.measureText(dt).width; icon(ICONS.lock, x + w - 10 - dw - 16, y + Y[0] - 1, cm ? 1.5 : 2); }   // beside the date, clear of BOSS and the info line
    hitR(x, y, w, h, () => { if (open) selectLevel(i); }, null, { id });
  }
  button(126, 640, 200, 52, 'BACK', () => { SCREEN = 'title'; }, 's_back', 26);
  button(900, 640, 254, 52, PROGRESS.all ? 'LOCK MISSIONS' : 'UNLOCK ALL', () => { PROGRESS.all = !PROGRESS.all; saveProgress(PROGRESS); }, 's_all', 24);
  if (UI.sp === 'roster') { ctx.fillStyle = 'rgba(8,10,6,.88)'; ctx.fillRect(110, 90, 1060, 530); drawRoster(380, 110); hitR(110, 90, 1060, 530, () => { UI.sp = null; }, null, { id: 'sp_close' }); }
  if (UI.sp === 'endless') { ctx.fillStyle = 'rgba(8,10,6,.88)'; ctx.fillRect(110, 90, 1060, 530); drawEndlessScores(430, 120); panel(300, 408, 680, 128, .96); T('Fulda Gap map · everything unlocked · waves never stop · boss every 10th wave', LW / 2, 430, 20, '#e8e0c8', 'center'); hitR(110, 90, 1060, 530, () => { UI.sp = null; }, null, { id: 'sp_close' }); button(540, 460, 200, 60, 'DEPLOY', () => { UI.sp = null; AU.init(); startEndless(); }, 'sp_go', 30, '#ffe9a0'); }
  T(SAVE_BAD ? 'This browser is not saving your progress.' : PROGRESS.all ? 'All missions open. Unlocks still follow each mission.' : 'Win a mission to open the next.', 1154, 622, 18, SAVE_BAD ? '#ff8a6a' : '#8a8a74', 'right');
  T('DIFFICULTY', 346, 622, 16, '#a8a088', 'left', FH, 1);
  Object.entries(DIFFS).forEach(([k, D], i) => { const on = (PROGRESS.diff || 'regular') === k, x = 346 + i * 180, id = 'df_' + k; button(x, 640, 170, 52, D.name.toUpperCase(), () => { PROGRESS.diff = k; saveProgress(PROGRESS); }   /* no map made here: picking a mission makes it, at this difficulty */, id, 22, on ? '#ffd84a' : '#8a8a74'); if (on) { ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 2; ctx.strokeRect(x + 3, 643, 164, 46); } UI.hits[UI.hits.length - 1].info = { title: D.name, sub: 'Difficulty', lines: [D.desc, `Enemy strength ×${D.hp} · supply ×${D.supply}`] }; });
}
const FEAT_NAME = { kiowa: 'Kiowa scout: comes with the Apaches and guides their missiles from much further away', backfire: 'Tu-22M Backfire: a fast Soviet bomber that fires missiles at ships, or bombs your best positions', blackjack: 'Something nobody has seen before', u206: 'German Type 206 submarine: hunts Soviet submarines and missile boats off the coast', la: 'Los Angeles-class submarine: fires Tomahawk cruise missiles at the thickest column', sas: 'SAS trooper: a fourth specialist for the Drop Zone, who shoots down helicopters and paratroop transports with a Stinger from far forward', ramx: 'Unidentified Soviet stealth fighter: rarely seen, never on radar, and nothing can stop it', f104: 'West German F-104 Starfighters: your Forward Air Controller may call one or two in on infantry and light vehicles, one very fast bombing pass along the road', sniper: 'US sniper team: a Little Bird drops a marksman and spotter into a hide over the road; they shoot snipers, sappers and infantry, then move when found', fpf: 'Final protective fire: an infantry position about to be overrun may call every gun in reach down on itself', hornet: 'Canadian CF-18 Hornets: when an armoured column bunches up, a pair makes a rocket and gun pass on it', gazelle: 'French Gazelles: when tanks reach your line, two helicopters fire wire-guided HOT missiles from behind the trees', lynx: 'British Lynx: when tanks are on the road, it lands a two-man Milan team ahead of them, covers them with TOW missiles and picks them up again', asat: 'Space war: a Soviet satellite guides their missiles and guns, and now and then an F-15 fires an ASAT missile to knock it out', frog: 'Soviet tactical missiles: FROG-7 strikes on your positions, with a ten-second warning', hover: 'Soviet naval infantry: Aist hovercraft may land troops and tanks on the coast', navy: 'Naval gunfire: a destroyer offshore fires for your forward observer', marines: 'US Marines: an amphibious group may turn up offshore', iowa: 'The battleship Iowa: sixteen-inch naval gunfire for your forward observer', flank: 'Soviet armour may leave the roads and cut across country (amber arrows)', divert: 'Soviet columns switch to whichever road you hold weakest', f15: 'Infantry call fighters against Hinds and enemy jets: F-15s, Navy Tomcats or RAF Phantoms', sovAir: 'Soviet air strikes on your positions: Su-25s, Su-17s and MiG-27s', sovArty: 'Soviet artillery barrages; your artillery fires counter-battery', engineers: 'Soviet engineers lift mines and bridge rivers', stealth: 'F-111 call-in can be upgraded to the F-19 Ghostrider stealth jet', arclight: 'A-10 call-in can be upgraded to a B-52 Arc Light strike', spectre: 'Paratrooper call-in can be upgraded to an AC-130 Spectre gunship', nuke: 'Nuclear release: F-19 call-in can be upgraded to a B-1B nuclear strike', sadm: 'Green Light: the Minefield call-in can be upgraded to a Special Forces atomic demolition team', claymore: 'Riflemen lay Claymore mines in front of their position', abilUp: 'Call-in upgrades (the + on each call-in)', fow: 'Fog of war: you only see what your units see', huey: 'Huey flights: resupply, dustoff and reinforcements', smoke: 'Smoke dischargers on level 4+ vehicles', stingerCall: 'Infantry call Stinger teams against Hinds' };
function newItems(li) {
  const u = UNLOCKS[li] || {}, out = [];
  for (const t of u.towers || []) out.push(['Position', TDEF[t].names[0] === TDEF[t].name ? TDEF[t].name + (SUP_TYPES.includes(t) ? ': a support unit' : '') : `${TDEF[t].names[0]} (${TDEF[t].name})`]);
  if (u.maxLv && li > 0) out.push(['Upgrades', u.maxLv === 4 ? 'Level 4 specialisations' : `Positions to level ${u.maxLv}`]);
  { const by = {}; for (const b of u.branches || []) (by[b.slice(0, -1)] = by[b.slice(0, -1)] || []).push(TDEF[b.slice(0, -1)].br[b.slice(-1)].name); for (const t in by) out.push(['Branch', `${by[t].join(' or ')} (${TDEF[t].name})`]); }
  for (const a of u.abil || []) out.push(['Call-in', `${ABIL[a].name} (${ABIL[a].auto ? 'called by your infantry' : 'key ' + ABIL[a].key})`]);
  for (const f of u.feat || []) if (FEAT_NAME[f]) out.push([f === 'fow' ? 'Battlefield' : NOT_ORDER.includes(f) ? 'Enemy' : 'Support', FEAT_NAME[f]]);
  if (LEVELS[li].coast && !LEVELS.slice(0, li).some(L => L.coast)) out.push(['Battlefield', 'The coast: the sea along the north edge. Nothing on land can cross it']);
  if (BIGMAP(li) && !BIGMAP(li - 1)) out.push(['Battlefield', 'A quarter bigger from here on: zoom out to see it all']);
  if (LEVELS[li].D && !(li > 0 && LEVELS[li - 1].D)) out.push(['Battlefield', 'A third road: they come on three axes']);
  if (LEVELS[li].X && new Set(LEVELS[li].X).size > 1 && !(li > 0 && LEVELS[li - 1].X)) out.push(['Battlefield', 'Several exits: each road leaves by its own exit, and a breach on any of them costs you']);
  /* one line for all of them, not one each: the briefing's text can then be bigger (29 Dec) */
  if ((u.enemies || []).length) out.push(['Enemy', u.enemies.map(e => EDEF[e].name).join(', ')]);
  if ((u.wx || []).length) out.push(['Weather', u.wx.map(w => WX[w].name).join(', ')]);
  return out;
}
function exitList(L) { const nm = t => t.replace(/^TO /, '').toLowerCase().replace(/(^|[ -])./g, c => c.toUpperCase()); const xs = [...new Set(L.X || [L.exit])]; return (xs.length > 1 ? 'exits: ' : 'exit: ') + xs.map(nm).join(', '); }
function drawBrief() {
  dim(); const L = LEVELS[LV]; panel(40, 50, 1200, 620, .95);
  ctx.fillStyle = THEME_COL[L.theme][0]; ctx.fillRect(42, 52, 1196, 6);
  T(`MISSION ${LV + 1} OF ${LEVELS.length}`, 70, 88, 22, '#a8a088', 'left', FH, 1); T(L.date, 1210, 88, 22, '#ffd84a', 'right', FH, 1); T(`MISSION CODE  ${missionCode()}`, 1210, 112, 17, '#a8a088', 'right', FH, 1);
  T(L.name.toUpperCase(), 70, 136, fitFont(L.name.toUpperCase(), 600, 52, FH), '#f0e6c8', 'left', FH, 3);
  const bs = PHONE.small ? 28 : 24; let y = 174; wrap(L.brief, 840, bs).forEach(l => { T(l, 70, y, bs, '#e8e0c8'); y += bs + 1; });
  y += 6; { const st = `${WAVES.length} waves  ·  ${PATHS.length} ${PATHS.length > 1 ? 'roads' : 'road'}  ·  ${THEME_COL[L.theme][1]}  ·  ${DIFF.supply} starting supply  ·  ${DIFFS[PROGRESS.diff || 'regular'].name}  ·  ${exitList(L)}`; T(st, 70, y, fitFont(st, 840, 21, FU), '#a8b090'); } y += 36;
  let lean = false;   /* a long briefing leaves out the list of branches: the menus show them */
  const body = (y0, fs, draw) => { const ks = PHONE.small ? Math.max(16, fs - 5) : 16; let y = y0; const lh = fs + 2, Tq = draw ? T : () => {};
    /* what headquarters has released to you, then what to expect (James, 29 Dec) */
    const all = newItems(LV), foe = ([k]) => ['Enemy', 'Weather', 'Battlefield'].includes(k), parts = [['AUTHORISED BY HEADQUARTERS', '#f0b850', all.filter(q => !foe(q))], ['EXPECT', '#ff8a6a', all.filter(foe)]];
    if (!all.length) { Tq('NEW IN THIS MISSION', 70, y, 22, '#90b8ff', 'left', FH, 1); y += 30; Tq('Nothing new. Everything is unlocked: use all of it.', 70, y, fs + 2, '#e8e0c8'); y += lh + 4; }
    const Y0 = y, one = parts.some(p => !p[2].length); let Y1 = y;   /* side by side: one list each */
    parts.filter(p => p[2].length).forEach(([head, col, ni], c) => { const cx = 70 + c * 430; y = Y0; Tq(head, cx, y, 22, col, 'left', FH, 1); y += 28;
      ctx.font = `${ks}px ${FH}`; const lw = Math.max(0, ...ni.map(([k]) => ctx.measureText(k.toUpperCase()).width)) + 16, vw = (one ? 850 : 420) - lw - 16;   // a lone list gets the full width
      for (const [k, v] of ni) { const ls = wrap(v, vw, fs); Tq(k.toUpperCase(), cx, y, ks, k === 'Enemy' ? '#ff8a6a' : '#ffd84a', 'left', FH, 1); ls.forEach((l, i) => Tq(l, cx + lw, y + i * lh, fs, '#e8e0c8')); y += ls.length * lh + Math.round(fs / 4); }
      Y1 = Math.max(Y1, y); }); y = Y1;
    y += 8;
    const tw = ['trench', 'arty', 'th', 'aa', 'ce', 'dz', ...SUP_TYPES].filter(t => has('towers', t)).map(t => TDEF[t].name), br = [...UNL.branches].map(b => TDEF[b.slice(0, -1)].br[b.slice(-1)].name), ab = ABIL_ORDER.filter(a => has('abil', a)).map(a => ABIL[a].name.replace(/ (Team|Lift|Pass)$/, ''));
    if (big && fs > 18) return y; y += 6; Tq('YOUR FORCES', 70, y, 22, '#a8d070', 'left', FH, 1); y += 28;
    for (const [k, v] of [['Positions', tw.join(', ') + `  ·  up\u00a0to\u00a0level\u00a0${UNL.maxLv}`]   /* kept together when the line wraps */, ...(lean ? [] : [['Branches', br.length ? br.join(', ') : 'none yet']]), ['Call-ins', ab.length ? ab.join(', ') : 'none yet']].concat(LV === 0 ? [['Support', 'OP Alpha: its battery, a forward observer and an air controller calling A-10 strikes']] : [])) { const ls = wrap(v, 700, fs); Tq(k.toUpperCase(), 70, y, 16, '#a8d070', 'left', FH, 1); ls.forEach((l, i) => Tq(l, 190, y + i * lh, fs, '#d8d0b8')); y += ls.length * lh + 4; }
    return y; };
  const big = PHONE.small; if (big) lean = true;   /* a phone: what is new in larger letters, and the menus show the rest */
  let fs = big ? 27 : 20; while (fs > 18 && body(y, fs, false) > 572) fs--;   /* no smaller than this with the list of branches in */
  if (body(y, fs, false) > 572) { lean = true; fs = 20; while (fs > 14 && body(y, fs, false) > 572) fs--; }
  y = body(y, fs, true); UI.briefEnd = y; UI.briefFs = fs;
  const skip = 'You skipped ahead: everything from earlier missions is also available. Hover any button for details.';
  if (!PROGRESS.stars[LV] && LV > 0 && !PROGRESS.stars[LV - 1] && y + 4 <= 580) T(skip, 70, y + 4, fitFont(skip, 840, 19, FU), '#a8a088');
  drawBriefMap(940, 140, 270);
  for (let k = 0; k < 3; k++) icon(k < PROGRESS.stars[LV] ? ICONS.star : ICONS.starO, 86 + k * 34, 624, 2.5);
  button(710, 596, 200, 56, 'BACK', () => { SCREEN = 'select'; }, 'b_back', 26);
  button(950, 596, 260, 56, 'DEPLOY', () => { AU.init(); newGame(); }, 'b_go', 34, '#ffe9a0');
}
// the briefing's map: the terrain with where the enemy comes in and where they are trying to get out
function drawBriefMap(x, y, w) {
  if (typeof TERRAIN === 'undefined' || !TERRAIN.canvas) return;
  const h = Math.round(w * WH / WW), k = w / WW;
  if (!UI.briefMap || UI.briefMap.of !== TERRAIN.canvas || UI.briefMap.sd !== MAPSEED || UI.briefMap.lv !== LV || UI.briefMap.w !== w) { const cv = mkCanvas(w, h), c = cv.getContext('2d'); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(TERRAIN.canvas, 0, 0, w, h); UI.briefMap = { lv: LV, sd: MAPSEED, of: TERRAIN.canvas, w, cv };   /* the same mission picked again is a new map */ }
  panel(x - 6, y - 6, w + 12, h + 12, 1); ctx.drawImage(UI.briefMap.cv, x, y); ctx.fillStyle = 'rgba(10,12,8,.18)'; ctx.fillRect(x, y, w, h);
  for (const [sx, sy] of SLOTS) { const px = Math.round(x + sx * k), py = Math.round(y + sy * k); ctx.fillStyle = '#0a0b07'; ctx.fillRect(px - 2, py - 2, 5, 5); ctx.fillStyle = '#e8d8a0'; ctx.fillRect(px - 1, py - 1, 3, 3); }   // your positions
  const seen = new Set();
  PATHS.forEach(P => {
    const a = pathAt(P, 0), b = pathAt(P, P.len), a2 = pathAt(P, 40);
    // enemy entry: a red arrowhead pointing along the road
    const ang = Math.atan2(a2.y - a.y, a2.x - a.x), ax = clamp(x + a.x * k, x + 6, x + w - 6), ay = clamp(y + a.y * k, y + 6, y + h - 6);
    ctx.fillStyle = '#ff4a3a'; ctx.beginPath(); ctx.moveTo(ax + Math.cos(ang) * 8, ay + Math.sin(ang) * 8); ctx.lineTo(ax + Math.cos(ang + 2.5) * 6, ay + Math.sin(ang + 2.5) * 6); ctx.lineTo(ax + Math.cos(ang - 2.5) * 6, ay + Math.sin(ang - 2.5) * 6); ctx.closePath(); ctx.fill();
    // the exit they are driving for: a cream square, once per exit
    const key = Math.round(b.x / 40) + ',' + Math.round(b.y / 40); if (seen.has(key)) return; seen.add(key);
    const bx = clamp(x + b.x * k, x + 5, x + w - 5), by = clamp(y + b.y * k, y + 5, y + h - 5); ctx.fillStyle = '#0a0b07'; ctx.fillRect(Math.round(bx) - 5, Math.round(by) - 5, 10, 10); ctx.fillStyle = '#f0e6c8'; ctx.fillRect(Math.round(bx) - 3, Math.round(by) - 3, 6, 6);
  });
  const ly = y + h + 24;
  ctx.fillStyle = '#ff4a3a'; ctx.beginPath(); ctx.moveTo(x + 12, ly); ctx.lineTo(x + 4, ly - 5); ctx.lineTo(x + 4, ly + 5); ctx.closePath(); ctx.fill(); T('Enemy comes in', x + 20, ly, 17, '#e8e0c8');
  ctx.fillStyle = '#0a0b07'; ctx.fillRect(x + 3, ly + 17, 10, 10); ctx.fillStyle = '#f0e6c8'; ctx.fillRect(x + 5, ly + 19, 6, 6); T('Exit to hold', x + 20, ly + 22, 17, '#e8e0c8');
  ctx.fillStyle = '#0a0b07'; ctx.fillRect(x + 5, ly + 42, 5, 5); ctx.fillStyle = '#e8d8a0'; ctx.fillRect(x + 6, ly + 43, 3, 3); T('Your positions', x + 20, ly + 44, 17, '#e8e0c8');
}
const VOLS = [['music', 'Music'], ['fx', 'Effects'], ['radio', 'Radio voices'], ['animal', 'Animals']];
function drawVolume(x, y) {
  panel(x, y, 300, 228, .96); T('AUDIO', x + 16, y + 22, 24, '#ffd84a', 'left', FH, 1);
  VOLS.forEach(([k, name], i) => {
    const yy = y + 54 + i * 31, sx = x + 132, sw = 148, v = AU.vol[k], hv = isHover('vol_' + k);
    T(name, x + 16, yy, 20, '#e8e0c8');
    ctx.fillStyle = '#0a0b07'; ctx.fillRect(sx - 2, yy - 6, sw + 4, 12); ctx.fillStyle = '#3a3a2a'; ctx.fillRect(sx, yy - 4, sw, 8);
    ctx.fillStyle = hv ? '#ffe08a' : '#c8a850'; ctx.fillRect(sx, yy - 4, Math.round(sw * v), 8);
    ctx.fillStyle = '#f0e6c8'; ctx.fillRect(Math.round(sx + sw * v) - 3, yy - 9, 6, 18); ctx.fillStyle = '#0a0b07'; ctx.fillRect(Math.round(sx + sw * v) - 1, yy - 6, 2, 12);
    hitR(sx - 8, yy - 14, sw + 16, 28, () => AU.setVol(k, (UI.mx - sx) / sw), null, { id: 'vol_' + k, slider: { k, sx, sw } });
  });
  { const yy = y + 174, md = TTS.mode, hv = isHover('vol_tts'), lab = TTS.NAMES[md].toUpperCase(); T('Spoken radio', x + 16, yy, 20, '#e8e0c8'); ctx.fillStyle = hv ? '#3a3a2a' : '#22231a'; ctx.fillRect(x + 160, yy - 13, 122, 26); T(lab, x + 221, yy, fitFont(lab, 114, 18, FH), md ? '#a8e070' : '#8a8a74', 'center', FH, 1);
    hitR(x + 154, yy - 16, 134, 32, () => TTS.cycle(), { title: 'Spoken radio', sub: 'Click to cycle: Off · Key calls · All radio', lines: [typeof VOX_PACKS !== 'undefined' ? 'Recorded radio voices, a different one per callsign; lines without a recording stay as text' : 'Uses your device\'s built-in voices, a different one per callsign where available', 'Key calls: short warnings for launches, incoming fire and breaches', 'All radio: reads out most radio traffic in place of the murmur'] }, { id: 'vol_tts' }); }
  { const yy = y + 206, hv = isHover('vol_spk'), sm = AU.smallSpk(), lab = AU.spk === 'auto' ? (sm ? 'AUTO · TABLET' : 'AUTO · FULL') : AU.spk === 'small' ? 'TABLET / LAPTOP' : 'HEADPHONES';
    T('Speakers', x + 16, yy, 20, '#e8e0c8'); ctx.fillStyle = hv ? '#3a3a2a' : '#22231a'; ctx.fillRect(x + 130, yy - 13, 152, 26); T(lab, x + 206, yy, fitFont(lab, 144, 18, FH), sm ? '#a8e070' : '#c8c0a8', 'center', FH, 1);
    hitR(x + 124, yy - 16, 164, 32, () => AU.cycleSpeakers(), { title: 'Speakers', sub: 'Click to cycle: Auto · Tablet / laptop · Headphones', lines: ['Tablet / laptop: trims the deep bass small speakers cannot play and turns it into harmonics you can hear', 'Headphones: the full-range mix', 'Auto: tablet mix on a touch screen, full range elsewhere'] }, { id: 'vol_spk' }); }
}
function drawPause() {
  ctx.fillStyle = 'rgba(6,8,4,.6)'; ctx.fillRect(0, 0, LW, LH);
  panel(460, 196, 360, 402, .96); T('PAUSED', LW / 2, 236, 44, '#ffd84a', 'center', FH, 3);
  T(missionLabel(), LW / 2, 272, fitFont(missionLabel(), 320, 21, FU), '#a8a088', 'center');
  button(520, 296, 240, 54, 'RESUME', () => { G.paused = false; UI.gfxOpen = false; }, 'p_res', 28);
  button(520, 362, 240, 54, 'RESTART', () => restartMission(), 'p_rst', 28);
  button(520, 428, 240, 54, 'MISSIONS', () => goSelect(), 'p_quit', 28);
  button(520, 494, 240, 40, HINTS_OFF ? 'FIELD MANUAL: OFF' : 'FIELD MANUAL: ON', () => toggleHints(), 'p_hint', 20);
  button(520, 542, 240, 40, UI.gfxOpen ? 'GRAPHICS  ◂' : 'GRAPHICS  ▸', () => { UI.gfxOpen = !UI.gfxOpen; }, 'p_gfx', 20, UI.gfxOpen ? '#ffd84a' : '#f0e6c8');
  drawVolume(840, 196);
  if (UI.gfxOpen) drawGraphics(140, 196);
}
/* the graphics options in one place (James, 18 Dec: "move the graphics options when paused into a single submenu"),
   opened from GRAPHICS on the pause menu and laid out like the AUDIO panel beside it */
function drawGraphics(x, y) {
  const rows = [
    ['Flashes', CALM ? 'REDUCED' : 'FULL', !CALM, () => { CALM = !CALM; try { localStorage.setItem('fuldagap86_calm', CALM ? '1' : '0'); } catch (e) { } },
      { title: 'Flashes', sub: 'Click to switch: Full · Reduced', lines: ['Reduced tones down muzzle flashes, explosions and lightning for anyone sensitive to flashing light'] }, 'g_calm'],
    ['Frame meter', PERF.on ? 'ON' : 'OFF', PERF.on, () => { PERF.on = !PERF.on; },
      { title: 'Frame meter', sub: 'Click to switch: On · Off', lines: ['Shows frames per second and where the time goes (also the ` or F2 key)'] }, 'g_perf'],
  ];
  panel(x, y, 300, 72 + rows.length * 34 + 74, .96); T('GRAPHICS', x + 16, y + 22, 24, '#ffd84a', 'left', FH, 1);
  rows.forEach(([name, lab, on, fn, tip, id], i) => {
    const yy = y + 58 + i * 34, hv = isHover(id);
    T(name, x + 16, yy, 20, '#e8e0c8'); ctx.fillStyle = hv ? '#3a3a2a' : '#22231a'; ctx.fillRect(x + 160, yy - 13, 122, 26);
    T(lab, x + 221, yy, fitFont(lab, 114, 18, FH), on ? '#a8e070' : '#c8c0a8', 'center', FH, 1);
    hitR(x + 154, yy - 16, 134, 32, fn, tip, { id });
  });
  const yd = y + 58 + rows.length * 34, q = ['FULL', 'HIGH', 'MEDIUM', 'LOW'][QUAL.lv] || 'FULL';
  T('Detail', x + 16, yd, 20, '#e8e0c8'); T(`AUTO · ${q}`, x + 221, yd, fitFont(`AUTO · ${q}`, 114, 18, FH), '#c8c0a8', 'center', FH, 1);
  /* the frame rate during play, just before you paused (QUAL keeps a smoothed frame time; it is not updated while paused) */
  const fps = Math.round(1000 / Math.max(1, QUAL.iv)), yf = yd + 34;
  T('Frame rate', x + 16, yf, 20, '#e8e0c8'); T(`${fps} FPS`, x + 221, yf, 18, fps >= 57 ? '#a8e070' : fps >= 45 ? '#ffd84a' : '#ff6a4a', 'center', FH, 1);
  T('Detail steps down by itself if frames drop', x + 16, yf + 28, 15, '#8a8a74');
}
function drawEnd(win) {
  ctx.fillStyle = win ? 'rgba(6,10,4,.55)' : 'rgba(20,4,2,.6)'; ctx.fillRect(0, 0, LW, LH);
  panel(340, 140, 600, 440, .96);
  T(win ? 'VICTORY' : 'DEFEAT', LW / 2, UI.aar ? 168 : 188, UI.aar ? 34 : 64, win ? '#ffd84a' : '#ff5a3a', 'center', FH, UI.aar ? 2 : 4);   /* above the report when it is open, not behind it */
  const sub = win ? (G.endless ? 'Every wave they had. The Fulda Gap holds.' : LV === LAST ? 'The Federal Republic holds. Campaign complete.' : `${LEVELS[LV].name} ${nameIs(LEVELS[LV].name) === 'are' ? 'hold' : 'holds'}.`) : G.nukeDeath ? "It's been a miserable freakin' war. Delta Six out." : 'The line is broken.';
  T(sub, LW / 2, 238, fitFont(sub, 540, 32, FU), '#e8e0c8', 'center');
  if (win && !G.endless) { for (let i = 0; i < 3; i++) icon(i < G.stars ? ICONS.star : ICONS.starO, LW / 2 - 70 + i * 70, 296, 6); T(`${G.lives} of 20 lives remaining  ·  ${plu(G.kills, 'kill')}`, LW / 2, 350, 24, '#a8b090', 'center'); }
  else if (G.endless) { T(`Held for ${plu(Math.max(0, G.wave - (win ? 0 : 1)), 'wave')}  ·  ${plu(G.kills, 'kill')}  ·  score ${endlessScore()}`, LW / 2, 300, 26, '#ffd84a', 'center'); T(G.endRank >= 0 && G.endRank < 5 ? `New high score: #${G.endRank + 1} on the table` : 'Not on the high-score table this time', LW / 2, 336, 20, '#a8b090', 'center'); }
  else T(`Reached wave ${G.wave} of ${WAVES.length}  ·  ${plu(G.kills, 'kill')}`, LW / 2, 320, 26, '#a8b090', 'center');
  T('KILLS BY TYPE', LW / 2, 384, 16, '#7a8a70', 'center', FH, 1); drawKillRow(420);
  if (G.bonus) T(`Strike bonuses +${G.bonus} supply  ·  best strike ${plu(G.bestStrike, 'kill')}`, LW / 2, 480, 19, '#ffd84a', 'center');
  if (win && LV < LAST && !G.endless) button(400, 504, 230, 60, 'NEXT MISSION', () => selectLevel(LV + 1), 'e_retry', 26);
  else if (win && LV === LAST && !G.endless) button(400, 504, 230, 60, 'FINALE', () => startFinale(), 'e_retry', 30);
  else button(400, 504, 230, 60, win ? 'PLAY AGAIN' : 'RETRY', () => restartMission(), 'e_retry', 30);
  button(650, 504, 230, 60, 'MISSIONS', () => goSelect(), 'e_title', 30);
  button(806, 150, 124, 40, UI.aar ? 'CLOSE' : 'REPORT', () => { UI.aar = !UI.aar; }, 'e_aar', 20);
  if (G.paper) button(352, 150, 124, 40, 'PAPER', () => { G.paper.closed = false; G.paper.t = 0; }, 'e_paper', 20);
  if (UI.aar) drawAAR();
}
function drawAAR() {
  const x = 150, w = 980, D = REP.dmg, E = G.over || { t: G.t, towers: G.towers, sold: G.sold || [], lost: G.lostPos || [] }; let y = 190, h = 518; panel(x, y, w, h, .98);
  T('AFTER-ACTION REPORT', x + 20, y + 26, 26, '#ffd84a', 'left', FH, 1); T(`${G.endless ? 'Endless' : missionLabel()}  ·  ${D ? fmtDmg(G.dmgAll || 0) + ' damage' : plu(G.kills, 'kill')}  ·  ${Math.round(E.t / 60)} min${G.civDead ? `  ·  ${G.civDead} civilian${G.civDead > 1 ? 's' : ''} killed` : ''}`, x + 20, y + 54, 18, '#a8a088');
  repToggle(x + w - 264, y + 10, 244, 40); y += 28; h -= 28;   /* the heading takes two lines, with the switch beside it */
  // positions
  const val = t => (D ? t.dealt : t.kills) || 0, pos = E.towers.concat(E.sold, E.lost).filter((t, i, a) => a.indexOf(t) === i).sort((a, b) => val(b) - val(a)).slice(0, 11);
  T('POSITION', x + 20, y + 62, 15, '#8a8a74', 'left', FH, 1); T(D ? 'DAMAGE' : 'KILLS', x + 386, y + 62, 15, '#8a8a74', 'right', FH, 1); T('RANK', x + 400, y + 62, 15, '#8a8a74', 'left', FH, 1);
  const mx = Math.max(1, ...pos.map(val));
  pos.forEach((t, i) => { const yy = y + 88 + i * 28; const gone = E.towers.includes(t) ? '' : E.lost.includes(t) ? 'lost' : 'sold', nw = gone ? 112 : 150; T(towerCall(t), x + 20, yy, fitFont(towerCall(t), 134, 18, FH), '#f0e6c8', 'left', FH, 1); T(towerName(t), x + 160, yy, fitFont(towerName(t), nw, 17, FU, 11), '#a8a088'); if (gone) T(gone, x + 312, yy, 15, gone === 'lost' ? '#ff7a5a' : '#c8a850', 'right'); ctx.fillStyle = '#4a4024'; ctx.fillRect(x + 318, yy - 5, 24, 10); ctx.fillStyle = '#c8a850'; ctx.fillRect(x + 318, yy - 5, 24 * val(t) / mx, 10); T(D ? fmtDmg(val(t)) : String(val(t)), x + 386, yy, 18, '#e8e0c8', 'right'); T(RANKS[t.rank || 0].name, x + 400, yy, 17, (t.rank || 0) ? '#ffd84a' : '#8a8a74'); });
  if (!pos.length) T('No positions built.', x + 20, y + 90, 18, '#a8a088');
  // waves
  const cx = x + 500, cw = w - 520, cy = y + 80, ch = 196, L = G.waveLog, n = L.length;
  T('WAVE BY WAVE', cx, y + 62, 15, '#8a8a74', 'left', FH, 1);
  const rows = L.map((r, i) => { const nx = L[i + 1]; return { k: (nx ? nx.killsStart : G.kills) - (r.killsStart || 0), d: (nx ? nx.dmgStart || 0 : G.dmgAll || 0) - (r.dmgStart || 0), l: r.livesStart - (nx ? nx.livesStart : G.lives) }; });
  const rv = r => D ? r.d : r.k, km = Math.max(5, ...rows.map(rv)), bw = Math.min(30, cw / Math.max(1, n) - 4);
  ctx.fillStyle = 'rgba(255,255,255,.06)'; for (let g = 0; g <= 4; g++) ctx.fillRect(cx, cy + ch - g * ch / 4, cw, 1);
  rows.forEach((r, i) => {
    const bx = cx + i * (cw / Math.max(1, n)) + 2, bh = ch * rv(r) / km;
    ctx.fillStyle = '#7a9a4a'; ctx.fillRect(bx, cy + ch - bh, bw, bh); ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fillRect(bx, cy + ch - bh, bw, 2);
    if (r.l > 0) { ctx.fillStyle = '#d8301e'; ctx.fillRect(bx, cy + ch + 4, bw, Math.min(30, r.l * 4)); T('-' + r.l, bx + bw / 2, cy + ch + 44, 15, '#ff7a5a', 'center'); }
    if (n <= 16 || i % 2 === 0) T(String(i + 1), bx + bw / 2, cy + ch + 14, 14, '#a8a088', 'center');
  });
  T(D ? fmtDmg(km) : String(km), cx - 6, cy, 14, '#6a6a58', 'right'); T('0', cx - 6, cy + ch, 14, '#6a6a58', 'right');
  aarTimeline(rows, cx, cw, cy, ch, n, bw);
  /* the turning point, across the bottom of the report */
  const tp = aarTurn(); ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fillRect(x + 20, y + 414, w - 40, 1);
  T('TURNING POINT', x + 20, y + 436, 15, tp ? '#ffb050' : '#8a8a74', 'left', FH, 1);
  T(tp ? tp.text : 'No single wave cost more than two lives.', x + 160, y + 436, fitFont(tp ? tp.text : '', w - 190, 19, FU), tp ? '#f0e6c8' : '#a8a088');
  T((D ? 'green: damage done' : 'green: kills') + '  ·  red: lives lost  ·  ✕ positions destroyed  ·  ● call-ins  ·  ↻ enemy re-tasked the wave  ·  hover a wave for its story', x + 20, y + h - 22, 15, '#8a8a74');
}
/* the per-wave markers and hover cards on the report's chart (battle log, 20 Dec) */
function aarTimeline(rows, cx, cw, cy, ch, n, bw) {
  const tp = aarTurn(), E = G.ev || []; let hov = -1;
  rows.forEach((r, i) => {
    const w = i + 1, bx = cx + i * (cw / Math.max(1, n)) + 2, col = cw / Math.max(1, n);
    if (tp && tp.w === w) { ctx.fillStyle = 'rgba(255,170,60,.13)'; ctx.fillRect(bx - 2, cy - 4, col, ch + 112); }
    const lost = E.filter(e => e.w === w && e.k === 'lost').length, calls = E.filter(e => e.w === w && e.k === 'call').length, ad = E.some(e => e.w === w && e.k === 'adapt'), mx = bx + bw / 2, ry = cy + ch + 64;
    /* three rows under the wave numbers: positions destroyed, call-ins, waves the enemy re-tasked */
    if (lost) T(lost > 1 ? '✕' + lost : '✕', mx, ry, 15, '#ff5a3a', 'center', FH, 1);
    if (calls) T(calls > 1 ? '●' + calls : '●', mx, ry + 20, 14, '#ffd84a', 'center', FH, 1);
    if (ad) T('↻', mx, ry + 40, 15, '#90d0ff', 'center', FH, 1);
    hitR(bx - 2, cy - 4, col, ch + 112, null, null, { id: 'aarw' + w }); if (isHover('aarw' + w)) hov = i;
  });
  if (hov < 0) return;
  /* the hover card: what happened in that wave, in plain lines */
  const w = hov + 1, L = evWave(w), r = rows[hov], head = `WAVE ${w}  ·  ${plu(r.k, 'kill')}${REP.dmg ? '  ·  ' + fmtDmg(r.d) + ' damage' : ''}${r.l > 0 ? '  ·  -' + plu(r.l, 'life', 'lives') : ''}`;
  const cwid = 470, LL = L.flatMap(s => wrap(s, cwid - 28, 17).map(l => [l, s])), hh = 44 + LL.length * 22, px = clamp(cx + hov * (cw / Math.max(1, n)) - cwid / 2, 648, 1120 - cwid)   /* over the chart, clear of the list of positions */, py = cy + 30;
  panel(px, py, cwid, hh, .98); T(head, px + 14, py + 22, 17, '#ffd84a', 'left', FH, 1);
  LL.forEach(([l, s], k) => T(l, px + 14, py + 46 + k * 22, 17, s.startsWith('Re-tasked') ? '#90d0ff' : /broke through/.test(s) ? '#ff9a7a' : '#e8e0c8'));
}
// ------------------------------ UNIT SELECTION ----------------------------
function pickEntity(x, y) {
  let best = null, bd = 1e9; const tryP = (px, py, r, o) => { const d = dist(x, y, px, py); if (d < r && d < bd) { bd = d; best = o; } };
  for (const e of G.enemies) if (e.alive && e.vis !== false) tryP(e.x, e.y - (e.air ? e.z : 0), Math.max(14, e.r * .7 + 6), { kind: 'enemy', ref: e });
  for (const q of G.squads) for (const so of q.soldiers) if (so.alive && !so.away) tryP(so.x, so.y - (so.z || 0), 11, { kind: 'squad', ref: q });
  for (const t of G.towers) if (t.type === 'trench') for (const so of t.soldiers) if (so.alive && !so.away && dist(so.x, so.y, t.x, t.y) > 24) tryP(so.x, so.y, 11, { kind: 'squad', ref: t });
  for (const j of G.jeeps || []) if (j.alive) tryP(j.x, j.y, 16, { kind: 'jeep', ref: j });
  if (G.how && G.how.st !== 'dead') tryP(G.how.x, G.how.y, 24, { kind: 'how', ref: G.how });
  for (const S of G.ships || []) tryP(S.x, S.y, NAVY[S.k].len * .42, { kind: 'ship', ref: S });
  for (const a of G.air) { if (a.x === undefined || a.st === 'away') continue; tryP(a.x, a.y - airLift(a), AIR_HELI[a.k] ? 24 : 30, { kind: 'air', ref: a }); }
  return best;
}
function selPos(S) { const r = S.ref; if (S.kind === 'ship') return G.ships && G.ships.includes(r) ? [r.x, r.y, NAVY[r.k].len / 2] : null; if (S.kind === 'how') return r.st !== 'dead' ? [r.x, r.y, 22] : null; if (S.kind === 'jeep') return r.alive ? [r.x, r.y, 14] : null; if (S.kind === 'enemy') return r.alive ? [r.x, r.y - (r.air ? r.z : 0), Math.max(12, r.r * .7)] : null; if (S.kind === 'air') { if (!G.air.includes(r)) return null; return [r.x, r.y - airLift(r), 24]; }
  const live = r.soldiers.filter(s => s.alive && !s.away); if (!live.length || (r.type === 'para' ? !G.squads.includes(r) : !G.towers.includes(r))) return null; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const s of live) { x0 = Math.min(x0, s.x); y0 = Math.min(y0, s.y); x1 = Math.max(x1, s.x); y1 = Math.max(y1, s.y); } return [(x0 + x1) / 2, (y0 + y1) / 2, Math.max(14, (x1 - x0) / 2 + 8, (y1 - y0) / 2 + 8)]; }
function selCard(S) { return S.kind === 'ship' ? shipCard(S.ref) : S.kind === 'how' ? howCard(S.ref) : S.kind === 'jeep' ? jeepCard(S.ref) : S.kind === 'enemy' ? enemyCard(S.ref) : S.kind === 'air' ? airCard(S.ref) : squadCard(S.ref); }
// zoomed in past 1.2x, the visible part of the pixel buffer is run through an EPX (Scale2x) pixel-art upscaler
// and then filtered, so edges come out smooth and rounded rather than as big blocky squares
const UPS = { cv: null, cx: null, img: null, w: 0, h: 0 };
// the same 2x pixel smoother (EPX) as a WebGL2 shader: the world buffer goes up as a texture, the doubled picture comes back as a canvas
function upsGL(x0, y0, w, h) {
  try {
    let G2 = UPS.gl;
    if (!G2) {
      const cv = mkCanvas(2, 2), gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, premultipliedAlpha: false, preserveDrawingBuffer: false });
      if (!gl) { UPS.noGL = true; return false; }
      const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
      const pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, `#version 300 es
        in vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`));
      gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `#version 300 es
        precision highp float; uniform sampler2D T; uniform ivec2 O; uniform ivec2 R; out vec4 o;
        vec4 at(ivec2 q) { return texelFetch(T, O + clamp(q, ivec2(0), R - 1), 0); }
        bool eq(vec4 a, vec4 b) { return all(equal(a, b)); }
        void main() {
          ivec2 f = ivec2(gl_FragCoord.xy); f.y = R.y * 2 - 1 - f.y;          // canvas rows run downwards
          ivec2 s = f / 2, k = f - s * 2;
          vec4 P = at(s), A = at(s + ivec2(0, -1)), C = at(s + ivec2(-1, 0)), B = at(s + ivec2(1, 0)), D = at(s + ivec2(0, 1)), r = P;
          if (k.x == 0 && k.y == 0) { if (eq(C, A) && !eq(C, D) && !eq(A, B)) r = A; }
          else if (k.x == 1 && k.y == 0) { if (eq(A, B) && !eq(A, C) && !eq(B, D)) r = B; }
          else if (k.x == 0) { if (eq(D, C) && !eq(D, B) && !eq(C, A)) r = C; }
          else { if (eq(B, D) && !eq(B, A) && !eq(D, C)) r = D; }
          o = r; }`));
      gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
      gl.useProgram(pr);
      const bf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      cv.addEventListener('webglcontextlost', e => { e.preventDefault(); UPS.gl = null; });
      G2 = UPS.gl = { gl, cv, canvas: cv, uO: gl.getUniformLocation(pr, 'O'), uR: gl.getUniformLocation(pr, 'R') };
    }
    const gl = G2.gl;
    if (gl.isContextLost()) { UPS.gl = null; return false; }
    if (G2.cv.width !== w * 2 || G2.cv.height !== h * 2) { G2.cv.width = w * 2; G2.cv.height = h * 2; }
    gl.viewport(0, 0, w * 2, h * 2);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pbuf);
    gl.uniform2i(G2.uO, x0, y0); gl.uniform2i(G2.uR, w, h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return true;
  } catch (e) { console.warn('GPU smoother unavailable, using the CPU one', e); UPS.noGL = true; UPS.gl = null; return false; }
}
function drawWorldBuf(VX, VY, sx, sy) {
  if (HD.cur) { hdBlit(VX, VY, sx, sy); return; }
  const srcX = (VX - sx) / 2, srcY = (VY - sy) / 2, sw = vw() / 2, sh = vh() / 2;
  if (ZOOM < 1.2 || UPS.off || QUAL.lv >= 1 || HD.on) {   /* with the closer levels on, this picture is only seen up to 1.25 or for a moment while one is made ready: starting the smoother for that cost a 100 ms frame in the middle of the first pinch */
    ctx.drawImage(pbuf, srcX, srcY, sw, sh, 0, 0, LW, LH); return; }
  const x0 = clamp(Math.floor(srcX) - 1, 0, PW - 2), y0 = clamp(Math.floor(srcY) - 1, 0, PH - 2), w = Math.min(PW - x0, Math.ceil(sw) + 3), h = Math.min(PH - y0, Math.ceil(sh) + 3);
  /* frame-rate review (1 Dec): the smoother runs on the graphics card when it can. The old way read the whole picture
     back from the card every frame (getImageData), which stalls Chrome's GPU pipeline and can pull it under 60 fps */
  /* which is quicker depends on the machine (a real graphics card favours the shader; software rendering favours the CPU), so the
     first 24 zoomed frames try each way 12 times and the quicker one is kept */
  const t0 = performance.now(), U = UPS.pick || (UPS.pick = { n: 0, g: [], c: [], use: null });
  const useGL = !UPS.noGL && (U.use ? U.use === 'gl' : U.n % 2 === 0);
  if (useGL && upsGL(x0, y0, w, h)) {
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(UPS.gl.canvas, (srcX - x0) * 2, (srcY - y0) * 2, sw * 2, sh * 2, 0, 0, LW, LH); ctx.restore();
    if (!U.use) { U.g.push(performance.now() - t0); if (++U.n >= 24) upsChoose(U); }
    return;
  }
  let src; try { src = pc.getImageData(x0, y0, w, h); } catch (e) { UPS.off = true; ctx.drawImage(pbuf, srcX, srcY, sw, sh, 0, 0, LW, LH); return; }
  if (UPS.w !== w * 2 || UPS.h !== h * 2) { UPS.cv = mkCanvas(w * 2, h * 2); UPS.cx = UPS.cv.getContext('2d'); UPS.img = UPS.cx.createImageData(w * 2, h * 2); UPS.w = w * 2; UPS.h = h * 2; }
  const S = new Uint32Array(src.data.buffer), D = new Uint32Array(UPS.img.data.buffer), W2 = w * 2;
  for (let y = 0; y < h; y++) {
    const r = y * w, ru = (y > 0 ? y - 1 : y) * w, rd = (y < h - 1 ? y + 1 : y) * w, o = y * 2 * W2;
    for (let x = 0; x < w; x++) {
      const P = S[r + x], A = S[ru + x], C = S[r + (x > 0 ? x - 1 : x)], B = S[r + (x < w - 1 ? x + 1 : x)], Dn = S[rd + x], i = o + x * 2;
      D[i] = (C === A && C !== Dn && A !== B) ? A : P;
      D[i + 1] = (A === B && A !== C && B !== Dn) ? B : P;
      D[i + W2] = (Dn === C && Dn !== B && C !== A) ? C : P;
      D[i + W2 + 1] = (B === Dn && B !== A && Dn !== C) ? Dn : P;
    }
  }
  UPS.cx.putImageData(UPS.img, 0, 0);
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(UPS.cv, (srcX - x0) * 2, (srcY - y0) * 2, sw * 2, sh * 2, 0, 0, LW, LH); ctx.restore();
  if (!U.use && !UPS.noGL) { U.c.push(performance.now() - t0); if (++U.n >= 24) upsChoose(U); }
}
function upsChoose(U) { const med = a => a.length ? a.slice().sort((x, y) => x - y)[a.length >> 1] : 1e9; U.use = med(U.g) <= med(U.c) ? 'gl' : 'cpu'; console.info(`[smoother] ${U.use} (gpu ${med(U.g).toFixed(1)} ms, cpu ${med(U.c).toFixed(1)} ms)`); }
function drawSelBrackets() {
  const S = G.sel; if (!S) return; const p = selPos(S); if (!p) { G.sel = null; return; }
  const [x, y, r] = p, k = Math.round(r + 6), L = 8, col = S.kind === 'enemy' ? '#ff6a4a' : '#8ad0ff';
  ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 4;
  for (const pass of [0, 1]) { if (pass) { ctx.strokeStyle = col; ctx.lineWidth = 2; } ctx.beginPath(); for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.moveTo(x + sx * k, y + sy * (k - L)); ctx.lineTo(x + sx * k, y + sy * k); ctx.lineTo(x + sx * (k - L), y + sy * k); } ctx.stroke(); }
}
// ------------------------------ DRAW --------------------------------------
function draw() {
  UI.hits = []; UI.infoB = UI.infoR; UI.infoR = null; UI.menuB = UI.menuR; UI.menuR = null;   /* where the info panel and the open menu were last frame */
  if (FAULTS.dirty) { FAULTS.dirty = false; try { if (ctx.reset) ctx.reset(); } catch (e) { } }   // a part that failed last frame may have left a clip or transform behind
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#080906'; ctx.fillRect(0, 0, cvs.width, cvs.height);
  const xm = XMAS.scr(SCREEN); const wxOn = !xm && !(SCREEN === 'play' && G && G.thermT > 0 && thermK() >= 1); WXV.pre = false; if (!xm) { renderWorld(true); if (wxOn) wxPre(); else (HD.cur || pbuf).washed = false; }   // the Christmas scene covers the map
  const s = VIEW.s * VIEW.dpr; ctx.setTransform(s, 0, 0, s, VIEW.ox * VIEW.dpr, VIEW.oy * VIEW.dpr);
  ctx.imageSmoothingEnabled = false;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, LW, LH); ctx.clip();
  const sk = G && !(SCREEN === 'play' && G.paused) ? (CALM ? Math.min(G.shake, 3) : G.shake) : 0, sx = Math.round(rand(-sk, sk) / 2) * 2, sy = Math.round(rand(-sk, sk) / 2) * 2;
  const VX = camX(), VY = camY();
  if (!xm) drawWorldBuf(VX, VY, sx, sy);
  const late = !xm && HD.old && HD.old.washed;   /* the fading picture has its washes already: it goes on after the new one gets them, and before the night */
  if (!xm && !late) hdFade(VX, VY, sx, sy);
  if (wxOn) safeDraw('weather', () => wxDrawMain(late && (() => hdFade(VX, VY, sx, sy)))); else if (late) hdFade(VX, VY, sx, sy);
  ctx.drawImage(UI.vign, 0, 0);
  ctx.save(); ctx.scale(ZOOM, ZOOM); ctx.translate(-VX, -VY);
  // world text labels: the floating messages take their places first, then the rest fit round them and the panels (08g_labels.js)
  LAB.start(); if (G && (SCREEN === 'play' || SCREEN === 'win' || SCREEN === 'lose')) LAB.floats();
  if (MAP.border) { ctx.font = `18px ${FU}`; const bl = ctx.measureText('INNER GERMAN BORDER').width / 2 + 4, bb = k => [sX(WW - 24), sY(WH * k - bl), sX(WW - 4), sY(WH * k + bl)], bk = [.6, .45, .3, .75, .15].find(k => !LAB.hit(LAB.box, bb(k)) && !LAB.hit(LAB.put, bb(k)));   /* it slides along the border to a stretch with no panel over it */
    if (bk) { LAB.put.push(bb(bk)); ctx.save(); ctx.translate(WW - 14, WH * bk); ctx.rotate(-Math.PI / 2); T('INNER GERMAN BORDER', 0, 0, 18, 'rgba(60,40,20,.85)', 'center', FU, 0); ctx.restore(); } }
  { ctx.font = `15px ${FU}`; const wref = ctx.measureText('TO FRANKFURT').width; const MM0 = G && G.menu && SCREEN === 'play' ? menuItems() : null, mc = MM0 ? menuPos(MM0) : null; for (const sg of TERRAIN.signs || [{ text: TERRAIN.signText || 'TO FRANKFURT', x: TERRAIN.sign[0], y: TERRAIN.sign[1] }]) if (!mc || Math.hypot(sX(sg.x) - mc[0], sY(sg.y) - mc[1]) > 160) LAB.map(sg.text, sg.x, sg.y - 2, fitFont(sg.text, wref, 15, FU, 9), '#f0f0e8', FU, 0, 0); }
  if (SCREEN === 'play' || SCREEN === 'win' || SCREEN === 'lose') {
    // range circle
    const hv = UI.hover && UI.hover.info && UI.hover.info.range;
    if (G.menu && SCREEN === 'play') { const c = G.menu.kind === 'build' ? SLOTS[G.menu.slot] : [G.menu.tower.x, G.menu.tower.y]; if (hv) rangeCircle(c[0], c[1], UI.hover.info.range * (UI.hover.info.wxm ?? 1)); else if (G.menu.kind === 'tower' && !isSup(G.menu.tower)) { const t = G.menu.tower; rangeCircle(t.x, t.y, towerRange(t.type, t.level, t.branch) * (t.type === 'trench' ? 1 : cpWx(t, wxRangeMul(t.type, t.branch))) * (t.type === 'aa' ? airReach(1) : 1)); if (t.type === 'trench') { icon(ICONS.rally, t.rx + 6, t.ry - 14, 2); } } }
    if (G.aim) { drawAim(); if (UI.touch && G.aimAt) { const a = G.aimAt; ctx.strokeStyle = 'rgba(255,240,200,.95)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(a.x, a.y, 10, 0, TAU); ctx.moveTo(a.x - 18, a.y); ctx.lineTo(a.x - 6, a.y); ctx.moveTo(a.x + 6, a.y); ctx.lineTo(a.x + 18, a.y); ctx.moveTo(a.x, a.y - 18); ctx.lineTo(a.x, a.y - 6); ctx.moveTo(a.x, a.y + 6); ctx.lineTo(a.x, a.y + 18); ctx.stroke(); } } else if (G.aimAt) aimClear();
    if (SCREEN === 'play') supOverlay();
    if (G.sel && SCREEN === 'play') drawSelBrackets();
    safeDraw('rings', () => { drawCmdRings(); drawSamRings(); drawXsov(); drawLunAim(); drawBombers(); drawSonar(); drawSadmRing(); drawTsarRing(); drawJeepOverlay(); });
    if (G.rally) drawRally();
    if (G.ceSel && SCREEN === 'play') drawCeSel();
    drawOpaOverlay();
    safeDraw('overlays', () => { drawFlankRoutes(); drawSpectreOverlay(); drawIntel(); if (SCREEN === 'play') drawOpActivity(); });
  }
  ctx.restore();
  safeDraw('floaters', () => { if (G && (SCREEN === 'play' || SCREEN === 'win' || SCREEN === 'lose')) for (const f of G.floaters) { if (!f.at) continue; const a = f.t > f.life * .6 ? 1 - (f.t - f.life * .6) / (f.life * .4) : 1; ctx.globalAlpha = clamp(a, 0, 1); T(f.text, f.at[0], f.at[1], f.size, f.col, 'center', FU, 2); ctx.globalAlpha = 1; } });
  LAB.hud = true;
  if (G && G.flash > 0 && !(SCREEN === 'play' && G.paused)) {   /* paused: a shake or a white flash would last as long as the pause */
    ctx.fillStyle = `rgba(255,250,235,${clamp(CALM ? Math.min(G.flash, .18) : G.flash, 0, 1).toFixed(3)})`; ctx.fillRect(0, 0, LW, LH); }
  if (SCREEN === 'play' && G.thermT > 0) { const k = thermK(); ctx.globalAlpha = k; ctx.strokeStyle = 'rgba(230,230,210,.55)'; ctx.lineWidth = 2; const cx = LW / 2, cy = LH / 2; ctx.beginPath(); ctx.moveTo(cx - 60, cy); ctx.lineTo(cx - 18, cy); ctx.moveTo(cx + 18, cy); ctx.lineTo(cx + 60, cy); ctx.moveTo(cx, cy - 60); ctx.lineTo(cx, cy - 18); ctx.moveTo(cx, cy + 18); ctx.lineTo(cx, cy + 60); ctx.stroke(); for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x0 = cx + sx * 420, y0 = cy + sy * 230; ctx.beginPath(); ctx.moveTo(x0, y0 - sy * 30); ctx.lineTo(x0, y0); ctx.lineTo(x0 - sx * 30, y0); ctx.stroke(); } const tb = [cx - 100, cy + 248, cx + 100, cy + 276]; if (!LAB.hit(LAB.box, tb) && !LAB.hit(LAB.put, tb)) T('WHT HOT  ·  TIS  ·  ' + Math.ceil(G.thermT) + 's', cx, cy + 262, 20, 'rgba(230,230,210,.8)', 'center', FU, 0); ctx.globalAlpha = 1; }
  if (SCREEN === 'play' && G.satT > 0 && abLv('sat') > 1) { const p = (G.satT * 40) % (LW + 60) - 30; ctx.save(); ctx.translate(LW - p, 112); icon(ICONS.sat, 0, 0, 3); ctx.restore(); }
  /* what to do next while aiming, setting a rally point or siting obstacles, with its CANCEL button. One line, on a plate, narrow enough to
     clear the specialists' lights, and above the info panel when that is open (23 Dec: on a touch screen two lines were printed over each other) */
  if (SCREEN === 'play' && (G.aim || G.rally || G.ceSel) && !G.paused) {
    const up = UI.infoB && UI.infoB[0] < 964 && UI.infoB[2] > 316 ? Math.min(0, UI.infoB[1] - 652) : 0, maxW = 2 * Math.min(LW / 2 - Math.max(UI.abR2 || UI.abR || 0, 14 + cardW()) - 14, MM.x - 24 - LW / 2);   /* 344: the right edge of the radio messages */
    if (G.ceSel) drawCeBar(up);
    else {
      const inf = G.aim === 'chinook' || G.aim === 'apache', nm = G.aim === 'chinook' ? 'CHINOOK WEAPONS DROP' : G.aim === 'apache' ? 'COBRA SUPPORT' : G.aim ? abName(G.aim).toUpperCase() : 'SET RALLY POINT';
      const how = G.rally ? (UI.touch ? 'tap a road point in the circle' : 'click a road point · right-click to cancel') : !UI.touch ? (inf ? 'click an infantry position' : 'click to strike') + ' · right-click to cancel'
        : G.aimAt ? 'drag to move' + ', tap the marker to call it in' : inf ? 'tap an infantry position' : 'tap the map to place it';
      const msg = `${nm} — ${how}`; tagT(msg, LW / 2, 590 + up, fitFont(msg, maxW, 22, FU), G.rally ? '#b0d8ff' : '#ffd0a0');
    }
    button(LW / 2 - 64, 608 + up, 128, 34, G.ceSel ? 'DONE' : 'CANCEL', () => { G.aim = null; G.rally = null; G.ceSel = null; aimClear(); }, 'aim_cancel', 18);
  }
  ctx.restore();
  if (SCREEN === 'title') drawTitle(); else if (SCREEN === 'select') drawSelect(); else if (SCREEN === 'brief') drawBrief(); else if (SCREEN === 'finale') drawFinale(); else if (SCREEN === 'credits') drawCredits(); else if (SCREEN === 'about') drawAbout(); else if (SCREEN === 'training') drawTraining(); else if (SCREEN === 'report') drawCampaignReport();
  else {
    const mi0 = SCREEN === 'play' && G.menu && menuItems(), mp0 = mi0 && menuPos(mi0);
    UI.radioHidden = !!(mp0 && mp0[0] - 110 < 370 && mp0[1] + 122 > 300) || boxHit(UI.infoB, [12, 330, 14 + cardW(), 632 - (UI.hudLift || 0)]) || !!(G.paused && UI.gfxOpen);
    const full = SCREEN !== 'play' && (UI.aar || (G.paper && !G.paper.closed));   /* the newspaper and the report take the whole screen: nothing half hidden behind them */
    if (!full) { safeDraw('underfire', drawUnderFire); if (!G.les) safeDraw('boss', drawBoss); if (!UI.radioHidden) safeDraw('radio', () => RADIO.draw()); safeDraw('hud', drawHUD); safeDraw('ops', drawOpStrip); safeDraw('minimap', drawMinimap); if (!G.paused && !G.les) safeDraw('cards', drawCards); safeDraw('intel', drawIntelPanel); }
    if (SCREEN === 'play' && G.paused) { UI.late = null; drawPause(); }   /* the pause menu lies over the cards, the open menu and the messages: they come back with the battle */
    else if (SCREEN === 'play') {
      safeDraw('hints', () => HINTS.draw()); safeDraw('lesson', drawLesson); safeDraw('menu', drawMenu); if (!G.les) safeDraw('banner', drawBanner);
      { const h = UI.hover; if (!G.les && !UI.radioLog && !G.aim && !G.rally && !G.ceSel && !(h && h.wave) && !boxHit(UI.menuR, [340, 106, 940, 226])) drawMedalPop(); }   /* a decoration waits while something is open where it goes */
      const h = UI.still ? null : UI.hover;
      const mi = G.menu && menuItems(), mp = mi && menuPos(mi), mbox = mp && (mi.build ? [mp[0] - BUILD_R - 30, mp[1] - BUILD_R - 30, mp[0] + BUILD_R + 30, mp[1] + BUILD_R + 52] : [mp[0] - 110, mp[1] - 100, mp[0] + 110, mp[1] + 122]);
      if (LES.frozen() && !G.les.L.steps[G.les.step].info) { /* one thing at a time: only the lesson's own card */ }
      else if (h && h.wave) drawWaveTip(h);
      else if (h && h.info) drawInfo(h.info, mbox);
      else if (G.menu && G.menu.kind === 'tower') drawInfo(towerInfo(G.menu.tower), mbox);
      else if (G.sel && selPos(G.sel)) drawInfo(selCard(G.sel), null);
      safeDraw('opmsgs', drawOpMsgs); safeDraw('callnote', drawCallNote); safeDraw('aimtext', () => LAB.drawAim());
      if (UI.late) { for (const f of UI.late) f(); UI.late = null; }   /* labels that must sit above menus and panels (build 122) */
      if (G.speed === 2) tagT('FAST FORWARD ×2', 984, 36, 18, '#ffd84a');   /* left of the top buttons: it used to run into the WAVE button */
    } else if (G.paper && !G.paper.closed) { drawNewspaper(); } else { drawEnd(SCREEN === 'win'); drawMedalPop(); const h = UI.hover; if (!UI.aar && h && h.info && h.id && String(h.id).startsWith('kr_')) drawInfo(h.info); }
  }
  /* DEPLOY is where the overview map comes up: its card opened over every battle's first seconds, until the pointer next moved (29 Dec) */
  if (SCREEN !== UI.scr0) { UI.scr0 = SCREEN; UI.stillAt = [UI.mx, UI.my]; } UI.still = !!UI.stillAt && UI.stillAt[0] === UI.mx && UI.stillAt[1] === UI.my; if (!UI.still) UI.stillAt = null;
  UI.prev = UI.hits;
  if (UI.mx >= 0 && !DRAG.down) UI.hover = hitAt(UI.mx, UI.my); // keep tooltips live
  // pointer cursor
  const want = (G && G.aim) || (G && G.rally) || (G && G.ceSel) ? 'crosshair' : (UI.hover || UI.hoverSlot >= 0) ? 'pointer' : 'default';
  if (cvs.style.cursor !== want) cvs.style.cursor = want;
}
// ------------------------------ INPUT -------------------------------------
function toL(e) { const r = cvs.getBoundingClientRect(); return { x: (e.clientX - r.left - VIEW.ox) / VIEW.s, y: (e.clientY - r.top - VIEW.oy) / VIEW.s }; }
function refreshHover() {
  UI.hover = hitAt(UI.mx, UI.my);
  UI.hoverSlot = -1;
  if (!UI.hover && G && SCREEN === 'play') UI.hoverSlot = SLOTS.findIndex(s => dist(s[0], s[1], wX(UI.mx), wY(UI.my)) < 32);
}
/* why a call-in did not go: on a plate beside the buttons, clear of the radio messages above them. As a floating message it was drawn on the map, behind them (James, 23 Dec) */
function callNote(text, col) { G.callNote = { text, col, t0: performance.now() }; }
function drawCallNote() {
  const N = G.callNote; if (!N) return; if (performance.now() - N.t0 > 2600) { G.callNote = null; return; }
  /* the button's own card opens to the right of the buttons when a mouse is on them: in the gap before it, on two lines if need be */
  const x0 = (UI.abR || 0) + 8, I = UI.infoB, x1 = I && I[0] > x0 + 120 && I[3] > 630 ? I[0] - 8 : LW, L = wrap(N.text, Math.min(420, x1 - x0 - 16), 18);
  L.forEach((l, i) => { ctx.font = `18px ${FU}`; LAB.aim(l, wX(x0 + 8 + ctx.measureText(l).width / 2), wY(666 + i * 25), 18, N.col); });
}
function toggleAim(id) {
  if (!G || SCREEN !== 'play' || G.paused) return;
  if (!has('abil', id)) return;
  G.chinSel = null;
  if (ABIL[id].auto) { callNote('Your infantry call this in themselves', '#cfe0f0'); return; }
  if (ABIL[id].instant && G.abil[id] <= 0) { cast(id); AU.click(); return; }
  if (G.abil[id] > 0) { callNote(`${abName(id)}: ${Math.ceil(G.abil[id])}s`, '#ffb070'); return; }
  if (id === 'f111' && abil('f111').nuke && G.nukeUsed) { callNote('Nuclear release already used this mission', '#ff8a6a'); return; }
  if (id === 'mines' && abil('mines').sadm && (G.sf || G.sadmDev)) { callNote('Green Light team is already in the field', '#ffb070'); return; }
  if (id === 'f111' && abil('f111').stealth) { if (cast('f111', 0, 0)) AU.click(); else callNote('F-19 Ghostrider: no ground targets in sight', '#ffb070'); return; }
  if (id === 'a10' && !abil('a10').arclight && !wx().a10) { cast('a10', 0, 0); return; }
  if ((id === 'para' || id === 'apache' || id === 'chinook') && !wx().para) { if (id === 'para' && abLv('para') === 3) castSpectre(0, 0); else cast(id, 0, 0); return; }
  G.aim = G.aim === id ? null : id; G.menu = null; G.rally = null; G.ceSel = null; aimClear(); AU.click();
}
let RST = 0;
const restartArmed = () => performance.now() - RST < 3000;
function askRestart() { if (restartArmed()) { RST = 0; restartMission(); AU.click(); return; } RST = performance.now(); AU.click(); if (!isHover('restart')) floater(wX(LW / 2), wY(200), 'PRESS R AGAIN TO RESTART', '#ff8a6a', 2.6, 24); }
let CHEAT = '';
function idkfa() {
  for (const k in G.abil) G.abil[k] = 0;
  G.f15cd = 0; G.nukeUsed = false; G.atomUsed = false; G.sairT = Math.max(G.sairT || 0, 20);
  UNL = unlockedAt(LAST); FOW.on = feat('fow');
  G.supply += 10000; AU.coin(); setTimeoutG(.15, () => AU.coin());
  floater(wX(LW / 2), wY(220), '+10,000 SUPPLY  ·  EVERYTHING UNLOCKED', '#ffd84a', 3, 26);
  RADIO.say('cmd', 'Ah, you know the old school ways', { pri: 2, col: '#ffd84a' });
}
function cancel() { if (!G) return; if (G.aim || G.rally || G.ceSel || G.menu || G.sel || G.jeepSel) { G.aim = null; G.rally = null; G.ceSel = null; G.menu = null; G.sel = null; G.chinSel = null; G.jeepSel = null; return true; } return false; }
function onClick(x, y) {
  if (LES.tap(x, y)) return;   /* a lesson card is up (07f_lessons.js) */
  /* a hit with no fn is a hover-only zone (the after-action wave columns): it shows a card but is not a button */
  if (SCREEN !== 'play' || G.paused) { const h = hitAt(x, y); if (h && h.fn) { AU.click(); h.fn(); } return; }
  const wx = wX(x), wy = wY(y);
  if (false && G.jeepSel && !G.aim && !G.rally) { const h = hitAt(x, y); if (h) { AU.click(); h.fn(); return; } const pj = pickEntity(wx, wy); if (pj && pj.kind === 'jeep') { G.jeepSel = pj.ref; G.sel = pj; AU.click(); return; } G.jeepSel.tx = clamp(wx, 20, WW - 20); G.jeepSel.ty = clamp(wy, 20, WH - 20); FX.puffDust(wx, wy, 2, .4); AU.click(); if (Math.random() < .4) RADIO.say(CALLNAME.jeep + ' ' + G.jeepSel.num, pick(['Moving.', 'On our way.', 'Roger, relocating.']), { col: CALLCOL.jeep, key: 'jmove', gap: 8, pri: 0 }); return; }
  if (G.aim) {
    const h = hitAt(x, y); if (h && (h.abil || h.id === 'hint' || h.id === 'aim_cancel' || h.id === 'aim_fire')) { h.fn(); return; } if (h && h.mm) return;
    /* PAUSE, SPEED, WAVE and the rest are buttons, not a target on the map under them. The markers where a wave comes in are on the map, so they can be hit */
    if (h && h.fn && !/^wave\d/.test(h.id) && inHit(h, x, y, 0)) { AU.click(); h.fn(); return; }
    // clicking one of your positions (or an empty slot) while aiming means you changed your mind: drop the aim and select it
    const onSlot = SLOTS.findIndex(s => dist(s[0], s[1], wx, wy) < 32) >= 0, posAbil = G.aim === 'apache' || G.aim === 'chinook';
    if (onSlot && !posAbil && !LES.frozen()) { G.aim = null; }   /* in a lesson the lit road is the target, even beside a site */
    else if (UI.touch) { const a = G.aimAt; if (a && Math.hypot(sX(a.x) - x, sY(a.y) - y) < AIM_TAP) { aimFire(); return; } G.aimAt = { x: wx, y: wy }; AU.click(); return; }   // second tap on the marker calls it in
    else { const id = G.aim; if (cast(id, wx, wy)) G.aim = null; else if (G.abil[id] > 0 || (id === 'f111' && abil('f111').nuke && G.nukeUsed)) G.aim = null; return; }
  }
  if (G.ceSel) {
    const h = hitAt(x, y); if (h && (String(h.id || '').startsWith('ce_') || h.id === 'aim_cancel' || h.id === 'hint' || h.mm)) { h.fn(); return; }
    if (h && h.fn && inHit(h, x, y, 0)) { AU.click(); h.fn(); return; } if (y > 600 || (h && h.abil)) return;
    cePlaceBelt(G.ceSel.t, wx, wy); return;
  }
  if (G.rally) {
    /* a button under the finger is a button, not the road behind it: CANCEL used to move the squad (23 Dec) */
    const h = hitAt(x, y); if (h && h.fn) { AU.click(); h.fn(); return; }
    const t = G.rally, nr = nearestRoad(wx, wy);
    if (dist(nr.x, nr.y, t.x, t.y) <= 170 && nr.d < 60) { t.rx = nr.x; t.ry = nr.y; for (const so of t.soldiers) { if (so.target && so.target.blocker === so) so.target.blocker = null; so.target = null; } AU.click(); FX.puffDust(nr.x, nr.y, 3, .5); G.rally = null; }
    else floater(wx, wy - 10, 'Out of range', '#ff6a4a', 1, 20);   /* still setting it: try again, or CANCEL */
    return;
  }
  /* a radio message lies over the map: a building site under it can still be picked (24 Dec: in missions 11 and 21 the last
     sites before the exit could not be opened while anyone was talking). Its close and locator buttons still win */
  let h = hitAt(x, y); if (h && /^rad\d/.test(h.id || '') && h.w > 40 && SLOTS.some(s => dist(s[0], s[1], wx, wy) < 24)) h = null;
  if (h && h.fn) { AU.click(); h.fn(); return; }
  const idx = SLOTS.findIndex(s => dist(s[0], s[1], wx, wy) < 32);
  { const pj = pickEntity(wx, wy); if (pj && pj.kind === 'jeep') { G.sel = pj; G.menu = null; AU.click(); return; } }
  if (idx >= 0) { G.sel = null; const t = slotTower(idx); if (!t && slotHot(idx)) { hotTap(idx); return; } const same = G.menu && ((G.menu.kind === 'build' && G.menu.slot === idx) || (G.menu.kind === 'tower' && G.menu.tower === t)); G.menu = same ? null : t ? { kind: 'tower', tower: t } : { kind: 'build', slot: idx }; UI.armed = null; AU.click(); return; }
  if (G.menu) { const M = menuItems(); if (M && dist(x, y, ...menuPos(M)) < (M.build ? BUILD_R + 28 : 100)) return; }
  G.menu = null;
  const pe = pickEntity(wx, wy); G.sel = pe; if (pe) AU.click(); if (pe && pe.kind === 'jeep') HINTS.add('jeep');
}
const DRAG = { down: false };
const MM = { x: LW - 12 - 208, y: LH - 12 - 117, w: 208, h: 117, img: null };
MM.hidden = (() => { try { return localStorage.getItem('fuldagap86_mm') === '1'; } catch (e) { return false; } })();
// the hide button sits inside the map's top-right corner; when hidden a small MAP tab takes its place
const mmBtn = () => MM.hidden ? [LW - 12 - 64, LH - 12 - 26, 64, 26] : [MM.x + MM.w - 22, MM.y + 2, 20, 18];
function toggleMM() { MM.hidden = !MM.hidden; AU.click(); try { localStorage.setItem('fuldagap86_mm', MM.hidden ? '1' : '0'); } catch (e) { } }
const inR = (p, r) => p.x >= r[0] && p.x <= r[0] + r[2] && p.y >= r[1] && p.y <= r[1] + r[3];
const inMM = p => !MM.hidden && !LES.frozen() && !inR(p, mmBtn()) && p.x >= MM.x && p.x <= MM.x + MM.w && p.y >= MM.y && p.y <= MM.y + MM.h;
function mmMove(p) { camCentre((p.x - MM.x) / MM.w * WW, (p.y - MM.y) / MM.h * WH); }
const TOUCH = { pts: new Map(), hold: null, held: false, two: null };
cvs.addEventListener('pointermove', e => {
  const p = toL(e); UI.touch = e.pointerType === 'touch';
  if (UI.touch) {
    TOUCH.pts.set(e.pointerId, p);
    if (TOUCH.pts.size >= 2) { const [a, b] = [...TOUCH.pts.values()], cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2, d = Math.max(20, dist(a.x, a.y, b.x, b.y)); if (TOUCH.two && !MENU_SCR(SCREEN)) { CAM.x -= (cx - TOUCH.two.x) / ZOOM; CAM.y -= (cy - TOUCH.two.y) / ZOOM; camClamp(); setZoom(ZOOM * d / TOUCH.two.d, cx, cy); } TOUCH.two = { x: cx, y: cy, d }; DRAG.moved = true; return; }
    if (TOUCH.hold && dist(p.x, p.y, TOUCH.hold.x, TOUCH.hold.y) > 10) { clearTimeout(TOUCH.hold.id); TOUCH.hold = null; }
  }
  if (DRAG.slider && DRAG.down) { AU.setVol(DRAG.slider.k, (p.x - DRAG.slider.sx) / DRAG.slider.sw); }
  UI.mx = p.x; UI.my = p.y;
  if (DRAG.down) {
    if (DRAG.mm) mmMove(p);
    else if (DRAG.aim && G && G.aimAt) { DRAG.moved = true; const wx = wX(p.x), wy = wY(p.y); G.aimAt.x = clamp(wx + DRAG.ox, 10, WW - 10); G.aimAt.y = clamp(wy + DRAG.oy, 10, WH - 10); }
    else if (DRAG.pan) { if (!DRAG.moved && dist(p.x, p.y, DRAG.sx, DRAG.sy) > 7) DRAG.moved = true; if (DRAG.moved) { CAM.x = DRAG.cx - (p.x - DRAG.sx) / ZOOM; CAM.y = DRAG.cy - (p.y - DRAG.sy) / ZOOM; camClamp(); } }
  }
  refreshHover();
});
cvs.addEventListener('pointercancel', e => { TOUCH.pts.delete(e.pointerId); TOUCH.two = null; if (TOUCH.hold) { clearTimeout(TOUCH.hold.id); TOUCH.hold = null; } DRAG.down = false; DRAG.slider = null; });
cvs.addEventListener('pointerleave', () => { if (UI.touch) return; UI.mx = -1; UI.my = -1; UI.hover = null; UI.hoverSlot = -1; });
for (const ev of ['touchend', 'click', 'keyup']) window.addEventListener(ev, () => AU.tap(), { passive: true, capture: true });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { // background tab: pause, and stop engines, music and spoken radio droning on
    if (G && SCREEN === 'play') G.paused = true;
    if (AU.ctx && AU.ctx.state === 'running') { try { const p = AU.ctx.suspend(); if (p && p.catch) p.catch(() => { }); } catch (e) { } }
    try { if (window.speechSynthesis) speechSynthesis.cancel(); if (typeof VOX !== 'undefined') VOX.stop(); } catch (e) { }
    AU.away();
  } else AU.back();
});
/* the touch controls card: once per device, at the first touch in a mission, not in a practice lesson (iPad review, 19 Dec) */
function touchTips() {
  if (SCREEN !== 'play' || !G || G.tut || !HINTS.add) return;
  try { if (localStorage.getItem('fuldagap86_touchtips')) return; localStorage.setItem('fuldagap86_touchtips', '1'); } catch (e) { if (G.touchTips) return; G.touchTips = true; }
  HINTS.add('touch', .5);
}
cvs.addEventListener('pointerdown', e => {
  AU.init(); const p = toL(e); UI.touch = e.pointerType === 'touch'; UI.mx = p.x; UI.my = p.y; refreshHover();
  if (UI.touch) touchTips();
  if (UI.touch) { TOUCH.pts.set(e.pointerId, p); TOUCH.held = false; TOUCH.two = null; if (TOUCH.hold) clearTimeout(TOUCH.hold.id); TOUCH.hold = { x: p.x, y: p.y, id: setTimeout(() => { TOUCH.held = true; TOUCH.hold = null; UI.mx = p.x; UI.my = p.y; refreshHover(); if (!UI.hover && G && SCREEN === 'play') { const pe = pickEntity(wX(p.x), wY(p.y)); if (pe) G.sel = pe; } }, 450) }; }
  { const h = hitAt(p.x, p.y); DRAG.slider = h && h.slider ? h.slider : null; }
  try { cvs.setPointerCapture(e.pointerId); } catch (er) { }
  const playing = SCREEN === 'play' && G && !G.paused;
  if (playing && inMM(p)) { Object.assign(DRAG, { down: true, mm: true, pan: false, moved: true }); mmMove(p); return; }
  Object.assign(DRAG, { down: true, mm: false, btn: e.button, sx: p.x, sy: p.y, cx: CAM.x, cy: CAM.y, moved: false, pan: !MENU_SCR(SCREEN) && !hitAt(p.x, p.y), aim: null, hit: hitAt(p.x, p.y) });
  if (playing && UI.touch && G.aim && G.aimAt && !hitAt(p.x, p.y)) {   /* touch aiming: grab the marker */
    const wx = wX(p.x), wy = wY(p.y);
    if (dist(wx, wy, G.aimAt.x, G.aimAt.y) < 56 / Math.min(1, ZOOM)) Object.assign(DRAG, { pan: false, aim: 'move', ox: G.aimAt.x - wx, oy: G.aimAt.y - wy });
  }
});
cvs.addEventListener('pointerup', e => {
  const p = toL(e); UI.mx = p.x; UI.my = p.y;
  if (e.pointerType === 'touch') { TOUCH.pts.delete(e.pointerId); if (TOUCH.hold) { clearTimeout(TOUCH.hold.id); TOUCH.hold = null; } if (TOUCH.pts.size) { TOUCH.two = null; /* a finger is still down after a pinch: carry on panning from where it is now, not from where the first finger touched, or the map jumps (iPad review, 19 Dec) */ const q = [...TOUCH.pts.values()][0]; Object.assign(DRAG, { down: true, mm: false, pan: true, moved: true, btn: 0, sx: q.x, sy: q.y, cx: CAM.x, cy: CAM.y }); return; } if (TOUCH.two) { TOUCH.two = null; DRAG.down = false; return; } if (TOUCH.held) { TOUCH.held = false; DRAG.down = false; DRAG.slider = null; return; } }
  const was = Object.assign({}, DRAG); DRAG.down = false; DRAG.mm = false; DRAG.slider = null;
  if (!was.down || was.mm || was.moved) { refreshHover(); return; }
  /* a button is pressed only if the press and the release are both on it: letting go of a volume slider over MISSIONS used to quit the battle */
  { const h = hitAt(p.x, p.y), a = was.hit; if ((h && h.fn && !inHit(h, was.sx, was.sy)) || (a && a.fn && !inHit(a, p.x, p.y))) { refreshHover(); return; } }
  if (was.btn === 2) cancel(); else if (was.btn === 0) onClick(p.x, p.y);
  refreshHover();
});
const KEYS = {};
/* + and = are one key, and so are - and _: letting go of Shift first sent the other name, and the zoom ran on for ever */
const KEY_TWIN = { '+': '=', '=': '+', '-': '_', '_': '-' };
window.addEventListener('keyup', e => { const k = e.key.toLowerCase(); KEYS[k] = false; if (KEY_TWIN[k]) KEYS[KEY_TWIN[k]] = false; });
function camUpdate(dt) {
  if (MENU_SCR(SCREEN)) return;
  let vx = 0, vy = 0;
  if (KEYS.a || KEYS.arrowleft) vx--; if (KEYS.d || KEYS.arrowright) vx++; if (KEYS.w || KEYS.arrowup) vy--; if (KEYS.s || KEYS.arrowdown) vy++;
  if (UI.mx >= 0 && !DRAG.down && !UI.touch && !(G && G.paused)) { if (UI.mx < 8) vx--; if (UI.mx > LW - 8) vx++; if (UI.my < 8) vy--; if (UI.my > LH - 8) vy++; }
  if (vx || vy) { CAM.x += vx * 760 * dt / ZOOM; CAM.y += vy * 760 * dt / ZOOM; camClamp(); }
  if (KEYS['='] || KEYS['+']) setZoom(ZOOM * (1 + 1.4 * dt)); if (KEYS['-'] || KEYS['_']) setZoom(ZOOM / (1 + 1.4 * dt));
}
function drawMinimap() {
  if (LES.overMap()) return;
  if (MM.hidden) { const [bx, by, bw, bh] = mmBtn(), hv = isHover('mmshow'); panel(bx, by, bw, bh, 1); if (hv) { ctx.fillStyle = 'rgba(255,216,74,.12)'; ctx.fillRect(bx, by, bw, bh); } T('MAP', bx + bw / 2 - 6, by + bh / 2 + 1, 16, hv ? '#ffe08a' : '#ffd84a', 'center', FH, 0); T('\u25B4', bx + bw - 13, by + bh / 2 + 1, 14, hv ? '#ffe08a' : '#ffd84a', 'center', FH, 0);
    hitR(bx, by, bw, bh, toggleMM, { title: 'Show map', sub: 'Brings back the overview map', lines: ['Key: N'] }, { id: 'mmshow' }); return; }
  if (!MM.img) { MM.img = mkCanvas(MM.w, MM.h); const c = MM.img.getContext('2d'); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(TERRAIN.canvas, 0, 0, MM.w, MM.h); }
  const { x, y, w, h } = MM, k = w / WW, k0 = k;
  panel(x - 4, y - 4, w + 8, h + 8, 1); ctx.drawImage(MM.img, x, y);
  ctx.fillStyle = 'rgba(10,12,8,.25)'; ctx.fillRect(x, y, w, h);
  drawNavyMinimap(x, y, k);
  for (const t of G.towers) { ctx.fillStyle = t.supT > 0 ? '#ff8a6a' : '#8ac8ff'; ctx.fillRect(Math.round(x + t.x * k) - 2, Math.round(y + t.y * k) - 2, 4, 4); }
  // specialists stay off the map until they give themselves away: shooting, or calling in guns or aircraft
  for (const o of G.ops || []) {
    if (!o.alive) continue; const col = (OPS[o.kind] && OPS[o.kind].col) || '#c0e080', blinkO = Math.floor(performance.now() / 300) % 2;
    for (const p of o.partisans || []) if (p.alive && !p.hidden && opActive(p)) { ctx.fillStyle = '#10140c'; ctx.fillRect(Math.round(x + p.x * k) - 2, Math.round(y + p.y * k) - 2, 4, 4); ctx.fillStyle = blinkO ? '#d8d090' : PGROUP[p.pg || 'wolv'].col;   /* each partisan group's own colour (build 121) */ ctx.fillRect(Math.round(x + p.x * k) - 1, Math.round(y + p.y * k) - 1, 2, 2); }
    if (opGone(o) || !opActive(o)) continue;
    const ox = Math.round(x + o.x * k), oy = Math.round(y + o.y * k);
    { const pr = ((performance.now() / 600) % 1); ctx.save(); ctx.strokeStyle = col; ctx.globalAlpha = 1 - pr; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(Math.round(x + o.x * k) + .5, Math.round(y + o.y * k) + .5, 3 + pr * 6, 0, TAU); ctx.stroke(); ctx.restore(); }
    if (o.actAt && o.actK !== 'fire' && G.t - o.actT < 6) { ctx.save(); ctx.strokeStyle = col; ctx.globalAlpha = .8; ctx.lineWidth = 1; ctx.setLineDash([2, 2]); ctx.beginPath(); ctx.moveTo(ox + .5, oy + .5); ctx.lineTo(Math.round(x + o.actAt[0] * k) + .5, Math.round(y + o.actAt[1] * k) + .5); ctx.stroke(); ctx.setLineDash([]); ctx.strokeRect(Math.round(x + o.actAt[0] * k) - 2.5, Math.round(y + o.actAt[1] * k) - 2.5, 6, 6); ctx.restore(); }
    ctx.fillStyle = '#10140c'; ctx.fillRect(ox - 2, oy - 2, 5, 5); ctx.fillStyle = blinkO ? col : '#ffffff'; ctx.fillRect(ox - 1, oy - 1, 3, 3);
  }
  for (const q of G.squads) for (const so of q.soldiers) if (so.alive) { ctx.fillStyle = '#e0a0ff'; ctx.fillRect(Math.round(x + so.x * k) - 1, Math.round(y + so.y * k) - 1, 2, 2); }
  if (feat('flank')) { ctx.fillStyle = 'rgba(255,176,64,.75)'; for (const f of FLANKS) if (!f.locked || f.cutting) for (let q = 0; q <= 10; q += 2) { const [fx, fy] = qb(f.a, f.b, f.c, q / 10); ctx.fillRect(Math.round(x + fx * k0) - 1, Math.round(y + fy * k0) - 1, 2, 2); } }
  const blink = Math.floor(performance.now() / 250) % 2;
  for (const e of G.enemies) { if (e.vis === false) continue; const s = e.def.boss ? 6 : e.arm >= 2 ? 3 : 2; ctx.fillStyle = e.def.boss ? (blink ? '#ffffff' : '#ff2a1a') : e.air ? '#ffb040' : '#ff4a3a'; ctx.fillRect(Math.round(x + e.x * k - s / 2), Math.round(y + e.y * k - s / 2), s, s); }
  if (waveReady() && blink) for (const pi of nextWavePaths()) { const q = pathAt(PATHS[pi], 150); ctx.strokeStyle = '#ff3a2a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + q.x * k, y + q.y * k, 5, 0, TAU); ctx.stroke(); }
  ctx.strokeStyle = '#f0e6c8'; ctx.lineWidth = 2; ctx.strokeRect(Math.round(x + camX() * k) + .5, Math.round(y + camY() * k) + .5, Math.round(vw() * k), Math.round(vh() * k));
  hitR(x, y, w, h, () => { }, { title: 'Map', sub: `${UI.touch ? 'Tap' : 'Click'} or drag to move the view`, lines: UI.touch ? ['Move: drag the battlefield with one finger', 'Zoom: pinch with two'] : ['Pan: WASD / arrow keys, drag the map, or push the mouse to the screen edge', 'Zoom: mouse wheel or + / − keys'] }, { id: 'mm', mm: true });
  { const [bx, by, bw, bh] = mmBtn(), hv = isHover('mmhide'); ctx.fillStyle = hv ? 'rgba(40,36,20,.95)' : 'rgba(10,12,8,.75)'; ctx.fillRect(bx, by, bw, bh); ctx.strokeStyle = hv ? '#ffe08a' : 'rgba(240,230,200,.6)'; ctx.lineWidth = 1; ctx.strokeRect(bx + .5, by + .5, bw - 1, bh - 1); ctx.fillStyle = hv ? '#ffe08a' : '#f0e6c8'; ctx.fillRect(bx + 5, by + bh / 2 - 1, bw - 10, 2);
    hitR(bx, by, bw, bh, toggleMM, { title: 'Hide map', sub: 'Frees up the corner of the screen', lines: ['Key: N'] }, { id: 'mmhide' }); }
}
cvs.addEventListener('contextmenu', e => e.preventDefault());
cvs.addEventListener('wheel', e => { if (MENU_SCR(SCREEN) || !G) return; e.preventDefault(); const p = toL(e); if (UI.radioLog && UI.logR && p.x < UI.logR[2] && p.y > UI.logR[1] && p.y < UI.logR[3]) { const n = (G.radioLog || []).length; UI.logOff = clamp((UI.logOff || 0) + (e.deltaY < 0 ? 1 : -1), 0, Math.max(0, n - 4)); return; } setZoom(ZOOM * Math.exp(-clamp(e.deltaY, -120, 120) * .0016), p.x, p.y); }, { passive: false });
window.addEventListener('keydown', e => {
  if (!G) return; const k = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey || e.altKey) return;   /* the browser's own shortcuts (Ctrl+S, Ctrl+F, Alt+D) are not orders */
  if (e.repeat) { if (k === ' ') e.preventDefault(); return; }   /* a key held down is one press: holding R restarted the mission, F and Space flickered. Moving the map reads KEYS, not repeats */
  if (k === '`' || k === 'f2') { PERF.on = !PERF.on; e.preventDefault(); return; }   // frame-rate meter (frame-rate review, 1 Dec)
  if (SCREEN === 'finale' && (k === 'enter' || k === ' ' || k === 'escape')) { if (FIN.t > 2) { FIN.fromFinale = true; SCREEN = 'report'; } return; }
  if (SCREEN === 'report' && (k === 'enter' || k === ' ' || k === 'escape')) { if (FIN.fromFinale) startCredits(); else titleInit('title'); return; }
  if (SCREEN === 'about' && (k === 'arrowright' || k === 'arrowleft')) { aboutTurn(k === 'arrowright' ? 1 : -1); e.preventDefault(); return; }
  if ((SCREEN === 'credits' || SCREEN === 'about') && (k === 'enter' || k === ' ' || k === 'escape')) { titleInit('title'); return; }
  if (SCREEN === 'title' && (k === 'enter' || k === ' ')) { AU.init(); SCREEN = 'select'; e.preventDefault(); return; }
  if (SCREEN === 'brief' && k === 'enter') { AU.init(); newGame(); e.preventDefault(); return; }
  if (SCREEN === 'brief' && k === 'escape') { SCREEN = 'select'; return; }
  if (SCREEN === 'training' && k === 'escape') { if (LES.load === null) goSelect(); return; }
  if (SCREEN === 'select' && k === 'escape') { SCREEN = 'title'; return; }
  if (SCREEN !== 'play') return;
  KEYS[k] = true;
  if (k.length === 1) { CHEAT = (CHEAT + k).slice(-5); if (CHEAT === 'idkfa') { CHEAT = ''; idkfa(); return; } if (k === 'f' && CHEAT.endsWith('idkf')) return; }
  const abk = Object.keys(ABIL).find(a => ABIL[a].key === k);
  if (abk) toggleAim(abk);
  else if (k === ' ') { G.paused = !G.paused; e.preventDefault(); }
  else if (k === 'f') G.speed = G.speed === 1 ? 2 : 1;
  else if (k === 'r') askRestart();
  else if (k === 'm') { UI.radioMin = !UI.radioMin; }
  else if (k === 'l' && SCREEN === 'play') { UI.radioLog = !UI.radioLog; }
  else if (k === 'n') toggleMM();
  else if (k === 'h') { toggleHints(); }
  else if (k === 'escape') { if (!cancel()) G.paused = !G.paused; }
});
window.addEventListener('resize', resize);
window.addEventListener('blur', () => { for (const k in KEYS) KEYS[k] = false; /* the key-up goes to the other window: without this the map kept scrolling */ if (G && SCREEN === 'play') G.paused = true; });

// ------------------------------ TITLE AMBIENCE ------------------------------
function titleInit(scr = 'title') {
  newGame(); SCREEN = scr; G.hintQ = []; G.titleT = 0; G.wx = WINTER || XMAS.on ? 'snow' : 'rain'; camCentre(WW * .62, WH / 2);
  for (const [pi, d, ty] of [[0, 380, 't72'], [1, 300, 'bmp'], [0, 900, 'brdm'], [1, 1250, 't72']]) { const P = PATHS[pi % PATHS.length], p = pathAt(P, Math.min(d, P.len - 200)); G.wrecks.push({ x: p.x, y: p.y, ang: p.ang + .4, set: SPR[ty].wreck, t: 1, big: 1.2, loop: true }); }
}
function titleUpdate(dt) {
  if (XMAS.scr(SCREEN)) { G.t += dt; G.shake = 0; return; }   // no shells and no jets tonight
  G.t += dt; G.titleT -= dt;
  if (G.titleT <= 0) { G.titleT = rand(1.2, 3); const x = rand(700, 1200) * MS, y = rand(60, 660) * MS; FX.explode(x, y, rand(.6, 1.4), { silent: true, noShake: true }); }
  for (const ch of TERRAIN.chimneys) if (Math.random() < dt * 1.6) FX.blob(ch[0], ch[1], RAMP.smokeL, 1, rand(3, 5), rand(3, 5), { vz: rand(6, 10), vx: rand(5, 10), drag: .2, a: .4 });
  for (const w of G.wrecks) { w.t += dt; if (w.t > 10) w.t = 1; if (Math.random() < dt * 25) FX.light(w.x, w.y, rand(30, 44), .12, 'warm', rand(.4, .6)); if (Math.random() < dt * 14) FX.blob(w.x + rand(-5, 5), w.y + rand(-4, 4), RAMP.fire, rand(1, 2.5), 1, rand(.3, .6), { vz: rand(15, 30), ri: randi(0, 2), vx: 4 }); if (Math.random() < dt * 10) FX.blob(w.x + rand(-4, 4), w.y + rand(-3, 3), RAMP.smoke, 2, rand(5, 9), rand(2.5, 4.5), { vz: rand(16, 30), vx: rand(8, 16), drag: .3, a: .85, fadeIn: true }); }
  // a slow drift across the map, and now and then jets going over low
  G.titleP = (G.titleP || 0) + dt; camCentre(WW * .62 + Math.sin(G.titleP * .045) * WW * .1, WH / 2 + Math.sin(G.titleP * .031) * WH * .06);
  G.titleJ = (G.titleJ ?? rand(4, 8)) - dt;
  if (G.titleJ <= 0) {
    G.titleJ = rand(14, 26); const l2r = Math.random() < .5, k = Math.random() < .65 ? 'f15' : 'a10', y0 = camY() + rand(.2, .8) * vh(), x0 = l2r ? camX() - 160 : camX() + vw() + 160, sp = k === 'a10' ? 190 : 330;
    for (let i = 0; i < (k === 'f15' ? 2 : 1); i++) G.air.push({ k, title: true, x: x0 - (l2r ? 1 : -1) * i * 70, y: y0 + i * 46, ang: l2r ? 0 : Math.PI, vx: (l2r ? 1 : -1) * sp });
    AU.jet && AU.jet(x0, l2r ? x0 + vw() + 320 : x0 - vw() - 320, k === 'a10' ? 3.6 : 2.6);
  }
  for (const a of G.air) if (a.title) a.x += a.vx * dt;
  G.air = G.air.filter(a => !a.title || (a.x > camX() - 400 && a.x < camX() + vw() + 400));
  FX.update(dt); wxUpdate(dt); AMB.update(dt); G.shake = 0;
}
// ------------------------------ MAIN --------------------------------------
let lastT = performance.now(), booted = false;
/* each part of the interface is drawn on its own: if one part fails, the rest still appear and the failure is reported
   (James, 1 Dec: on build 97 the whole interface vanished on mission 16 while the map carried on) */
function safeDraw(name, fn) {
  ctx.save();
  try { fn(); } catch (err) {
    FAULTS.dirty = true; FAULTS.d = (FAULTS.d || 0) + 1; FAULTS.part = name;
    FAULTS.last = name + ': ' + String((err && err.stack) || err).split('\n').slice(0, 2).join(' ').slice(0, 150);
    if (FAULTS.d <= 5) console.error('draw ' + name, err);
  }
  ctx.restore();
}
function faultNote() {
  if (!FAULTS.last || PERF.on || SCREEN !== 'play') return;
  ctx.save(); ctx.setTransform(VIEW.dpr, 0, 0, VIEW.dpr, 0, 0); const x = Math.round(cvs.width / VIEW.dpr / 2);
  ctx.font = '13px monospace'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(x - 210, 4, 420, 20);
  ctx.fillStyle = '#ff8a6a'; ctx.fillText(`Display fault in "${FAULTS.part || 'draw'}": press \` for details`, x, 18); ctx.restore();
}
/* frame-rate meter: press ` (the key left of 1) or F2. Shows frames per second, the slowest frames, and where the time goes */
const PERF = { on: false, iv: [], up: [], dr: [], show: null, t: 0,
  tick(iv, up, dr) {
    if (!this.on) return; this.iv.push(iv); this.up.push(up); this.dr.push(dr); this.t += iv;
    if (this.t < 500) return;
    const n = this.iv.length, avg = a => a.reduce((x, y) => x + y, 0) / a.length, srt = this.iv.slice().sort((a, b) => b - a);
    this.show = { fps: 1000 / avg(this.iv), low: 1000 / srt[Math.max(0, Math.floor(n * .05))], up: avg(this.up), dr: avg(this.dr), worst: srt[0] };
    this.iv.length = this.up.length = this.dr.length = 0; this.t = 0;
  },
  draw() {
    if (!this.on || !this.show) return; const S = this.show;
    ctx.save(); ctx.setTransform(VIEW.dpr, 0, 0, VIEW.dpr, 0, 0);
    const X0 = Math.round(cvs.width / VIEW.dpr / 2 - 118); ctx.translate(X0, 0); ctx.fillStyle = 'rgba(0,0,0,.72)'; ctx.fillRect(8, 8, 236, 112);   // top centre, clear of the HUD
    ctx.font = '15px monospace'; ctx.textAlign = 'left'; ctx.fillStyle = S.fps >= 57 ? '#8ae070' : S.fps >= 45 ? '#ffd84a' : '#ff6a4a';
    ctx.fillText(`${S.fps.toFixed(0)} fps  (slowest 5%: ${S.low.toFixed(0)})`, 16, 28);
    ctx.fillStyle = '#e8e0c8'; ctx.fillText(`logic ${S.up.toFixed(1)} ms  draw (CPU) ${S.dr.toFixed(1)} ms`, 16, 48);
    ctx.fillText(`worst ${S.worst.toFixed(0)} ms  q${QUAL.lv}  ${cvs.width}x${cvs.height}`, 16, 68);
    ctx.fillText(`puffs ${FX.P.length}  units ${G && G.enemies ? G.enemies.length : 0}  build ${GAME_BUILD}${CANVAS_GUARD.n ? `  gfx resets ${CANVAS_GUARD.n}` : ""}`, 16, 88);
    ctx.fillText(`sounds ${AU.parts}  lost ${AU.lost} ms${AU.strain ? `  held back ${AU.strain}` : ''}`, 16, 108);
    if (FAULTS.last) { ctx.fillStyle = 'rgba(0,0,0,.72)'; ctx.fillRect(8, 120, 236, 52); ctx.fillStyle = '#ff8a6a'; ctx.font = '11px monospace'; const m = `${FAULTS.d || 0}x ${FAULTS.last}`; for (let i = 0; i < 3; i++) ctx.fillText(m.slice(i * 36, i * 36 + 36), 14, 116 + i * 13); }
    ctx.restore();
  } };
const FAULTS = {};
/* The battle keeps to the clock however slow the frames are (James, 23 Dec: "sometimes speeds up midway"). Each frame used to
   count for at most 50 ms, so under 20 fps the battle ran in slow motion, then jumped back to full speed when the frame rate
   recovered. A late frame is now played as several short steps, up to a quarter of a second; a longer freeze is not caught up. */
const STEP = { max: .05, catchUp: .25 };
function playSteps(real) {
  const t = clamp(real, 0, STEP.catchUp), n = Math.max(1, Math.ceil(t / STEP.max - 1e-6)), dt = t / n;
  LES.frame(t); for (let i = 0; i < n * G.speed && SCREEN === 'play' && !G.paused && !LES.frozen(); i++) update(dt);
}
function frame(now) {
  const iv = now - lastT, w0 = performance.now(); let dt = (now - lastT) / 1000; lastT = now; dt = Math.min(Math.max(dt, 0), 0.05);
  try {
    const fin = SCREEN === 'finale' || SCREEN === 'credits'; if (SCREEN === 'title' && XMAS.check()) titleInit();   // midnight, or a game left open since yesterday
    MUSIC.update(MENU_SCR(SCREEN) && !fin && !XMAS.on && !document.hidden); MIDWINTER.update(MENU_SCR(SCREEN) && !fin && XMAS.on && !document.hidden); if (XMAS.on && !document.hidden) XMAS.radio(dt); SYNTHW.update(fin && !document.hidden); BATTLE.update(SCREEN === 'play' && !document.hidden);
    camUpdate(dt); AU.buzzTick(SCREEN === 'play' && G && G.paused ? 1 : dt); AU.loopTick(dt);
    // update and draw are guarded separately: a fault in the simulation must not also stop the screen redrawing
    if (SCREEN === 'brief') PICS.ready(LV, 8);   // while he reads
    const u0 = performance.now();
    try { if (MENU_SCR(SCREEN)) titleUpdate(dt); else if (SCREEN === 'play') playSteps(iv / 1000); else update(dt); }
    catch (err) { if ((FAULTS.n = (FAULTS.n || 0) + 1) <= 5) console.error('update', err); FAULTS.last = 'update: ' + String((err && err.stack) || err).split('\n').slice(0, 2).join(' ').slice(0, 150); }
    const d0 = performance.now();
    try { draw(); } catch (err) {
      if ((FAULTS.d = (FAULTS.d || 0) + 1) <= 5) console.error('draw', err); FAULTS.part = 'screen'; FAULTS.last = String((err && err.stack) || err).split('\n').slice(0, 2).join(' ').slice(0, 160);
      /* a fault part-way through drawing can leave a clip or transform behind, and every later frame then draws the HUD off
         screen or clipped away (the interface vanishing, James, 1 Dec): put the canvas state back to clean */
      try { if (ctx.reset) ctx.reset(); else { const w0 = cvs.width; cvs.width = 0; cvs.width = w0; } } catch (e) { }
    }
    PERF.tick(iv, d0 - u0, performance.now() - d0);
    try { PERF.draw(); faultNote(); } catch (e) { }   // drawn after everything else, so it shows even when part of the screen has failed
    QUAL.tick(iv, performance.now() - w0 - (SCREEN === 'play' ? HD.spare || 0 : 0), SCREEN === 'play' && G && !G.paused); CANVAS_GUARD.check(iv / 1000);
  } catch (err) { console.error(err); }
  requestAnimationFrame(frame);
}
function boot() {
  resize(); buildBlobs(); buildLights(); buildSprites();
  const qm = location.search.match(/[?&]level=(\d+)/); loadLevel(qm ? clamp(+qm[1] - 1, 0, LAST) : 9);
  buildWeatherTex(); buildUI(); FX.init(); CANVAS_GUARD.init();
  if (/[?&](test|level=)/.test(location.search)) newGame(); else titleInit();
  booted = true;
  requestAnimationFrame(frame);
  if (document.fonts && document.fonts.load) { document.fonts.load(`20px 'VT323'`).catch(() => { }); document.fonts.load(`20px 'Black Ops One'`).catch(() => { }); }
}
window.__TD = { get SPR() { return SPR; }, ev: s => eval(s),
  newGame: () => newGame(), update: dt => update(dt), build: (i, t) => build(i, t), upgrade: (t, b) => upgrade(t, b), sell: t => sell(t),
  cast: (id, x, y) => cast(id, x, y), startWave: () => startWave(), get G() { return G; }, get screen() { return SCREEN; }, set screen(v) { SCREEN = v; }, draw: () => draw(), get SLOTS() { return SLOTS; }, get WAVES() { return WAVES; }, get PATHS() { return PATHS; }, get LV() { return LV; }, get UNL() { return UNL; }, loadLevel: i => loadLevel(i), selectLevel: i => selectLevel(i), EDEF, TDEF, LEVELS, PROGRESS, pickEntity: (x, y) => pickEntity(x, y), selCard: S => selCard(S), towerInfo: t => towerInfo(t), HINTS, abil: id => abil(id),
};
boot();
// installable offline app: only when served from a web server that has the PWA files beside the game
// (the out/pwa folder). Opened as a plain file, or from a host without them, this does nothing.
if (/^https?:$/.test(location.protocol) && 'serviceWorker' in navigator && (location.protocol === 'https:' || /^(localhost|127\.)/.test(location.hostname))) {
  fetch('manifest.webmanifest', { method: 'HEAD', cache: 'no-store' }).then(r => {
    if (!r.ok) return;
    const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.webmanifest'; document.head.appendChild(l);
    navigator.serviceWorker.register('sw.js').catch(() => { });
  }).catch(() => { });
}
