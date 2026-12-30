// ---------------------------------------------------------------------------
// RADIO CHATTER: callsign traffic with typewriter text and garbled audio
// ---------------------------------------------------------------------------
const CALL = {
  cmd: ['BLACKHORSE 6', '#ffd84a'], scout: ['SABRE 3', '#a8e070'], arty: ['REDLEG 2', '#ffb070'],
  hog: ['HOG 1-1', '#9ad0ff'], pig: ['PIG 2-1', '#9ad0ff'], para: ['ALL AMERICAN 2-6', '#e0a0ff'], sapper: ['SAPPER 4', '#d8c890'],
  tank: ['THUNDER 6', '#a8e070'], aa: ['SKYGUARD 1', '#a8e070'],
};
const RADIO = {
  say(from, text, o = {}) {
    if (!G || G.tut) return;
    G.radioLast = G.radioLast || {};
    // keep the net live: in a heavy fight the queue must never fall far behind the battle, or the radio goes
    // silent while it works through a backlog. Routine chatter is dropped first, then ordinary traffic;
    // priority calls clear out whatever is still waiting.
    const pri = o.pri ?? 1;
    if ((G.radioNext || 0) < G.t) G.radioNext = G.t;
    const backlog = G.radioNext - G.t;
    if (pri === 0 && backlog > 2.5) return;
    if (pri === 1 && backlog > 5) return;
    const key = o.key || text;
    if (pri < 3 && G.radioLast['#' + text] !== undefined && G.t - G.radioLast['#' + text] < 10) return;   // several stations reporting the same thing: one is enough
    G.radioLast['#' + text] = G.t;
    if ((G.radioLastN = (G.radioLastN || 0) + 1) > 300) { G.radioLastN = 0; for (const k in G.radioLast) if (G.t - G.radioLast[k] > 90) delete G.radioLast[k]; }   // long games: forget old keys
    if (o.gap && G.radioLast[key] !== undefined && G.t - G.radioLast[key] < o.gap) return;
    G.radioLast[key] = G.t;
    if (pri >= 2 && backlog > 4) {
      G.radio = G.radio.filter(m => m.t >= 0 || m.pri >= 2);
      G.radioNext = G.t; for (const m of G.radio) if (m.t < 0) G.radioNext = Math.max(G.radioNext, G.t - m.t + m.slot);
      if (G.radioNext - G.t > 7 && pri < 3) return;
    }
    let name = from, col = o.col || '#a8e070';
    if (CALL[from]) { name = CALL[from][0]; col = o.col || CALL[from][1]; }
    const start = Math.max(G.t + (o.delay || 0), G.radioNext), slot = Math.min(3.2, .9 + text.length / 55);
    G.radioNext = start + slot;
    const at = o.at || (PLACE_LAST && text.includes(PLACE_LAST.s) ? [PLACE_LAST.x, PLACE_LAST.y] : null);
    G.radio.push({ from: name, src: from, text, col, t: G.t - start, life: (text.length / 48 + NOTE.hold) * (pri === 0 ? .8 : 1) + (pri >= 3 ? 3 : 0) + NOTE.fade, started: false, at, pri, slot, must: o.must });
    // trim: retire messages already shown before anything still waiting its turn
    while (G.radio.length > 8) { const i = G.radio.findIndex(m => m.t >= 0); G.radio.splice(i >= 0 ? i : 0, 1); }
  },
  pick(from, lines, o) { this.say(from, pick(lines), o); },
  // the radio log: newest at the bottom, scroll with the wheel, click a line with a place to look there
  drawLog() {
    const L = G.radioLog || [], x = 12, w = 470, y0 = Math.max(150, UI.crtR ? UI.crtR[3] + 8 : 0), y1 = 604 - (UI.hudLift || 0) /* between the status terminal and the call-in buttons, however tall they are */, tch = !!UI.touch, head = tch ? 48 : 34; UI.logR = [x, y0, x + w, y1]; panel(x, y0, w, y1 - y0, .96);
    /* the panel's own catch-all goes first: the last control added wins a tap, and this one used to cover the close and scroll buttons (James, 23 Dec) */
    hitR(x, y0, w, y1 - y0, () => { }, null, { id: 'logpanel' });
    T('RADIO LOG', x + 14, y0 + head / 2 - 1, 17, '#ffd84a', 'left', FH, 1); T(tch ? 'tap a line to look' : 'click a line to look · wheel to scroll · L', x + w - (tch ? 216 : 38), y0 + head / 2 - 1, 13, '#8a8a74', 'right');
    if (tch) {   // no wheel, L or Esc on a touch screen: finger-sized buttons
      for (const [lab, d, bx] of [['▲', 1, x + w - 208], ['▼', -1, x + w - 152]]) button(bx, y0 + 4, 52, 40, lab, () => { UI.logOff = clamp((UI.logOff || 0) + d * 3, 0, Math.max(0, L.length - 4)); }, 'logs' + d, 20);
      button(x + w - 96, y0 + 4, 92, 40, 'CLOSE', () => { UI.radioLog = false; }, 'logx', 18);
    } else { const cx = x + w - 16, cy = y0 + 15, hv = isHover('logx'); ctx.strokeStyle = hv ? '#ffe08a' : 'rgba(200,200,170,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - 4, cy - 4); ctx.lineTo(cx + 4, cy + 4); ctx.moveTo(cx + 4, cy - 4); ctx.lineTo(cx - 4, cy + 4); ctx.stroke(); hitR(cx - 12, cy - 12, 24, 24, () => { UI.radioLog = false; }, null, { id: 'logx' }); }
    let y = y1 - 10; const off = clamp(UI.logOff || 0, 0, Math.max(0, L.length - 1));
    for (let i = L.length - 1 - off; i >= 0 && y > y0 + head + 6; i--) {
      const m = L[i], lines = wrap(m.text, w - 92, 16), h = 18 + lines.length * 17; y -= h;
      if (y < y0 + head) break;
      const mm = Math.floor(m.t / 60), ss = Math.floor(m.t % 60), hv = m.at && isHover('log' + i);
      if (hv) { ctx.fillStyle = 'rgba(240,200,90,.12)'; ctx.fillRect(x + 4, y - 2, w - 8, h); }
      T(`${mm}:${String(ss).padStart(2, '0')}`, x + 14, y + 8, 13, '#8a8a74', 'left');
      T(m.from, x + 62, y + 8, 14, m.col, 'left', FH, 0); if ((m.pri ?? 1) >= 3) T('!', x + 56, y + 8, 14, '#ff5a3a', 'left', FH, 0);
      lines.forEach((l, j) => T(l, x + 62, y + 25 + j * 17, 16, '#e0dccc', 'left'));
      if (m.at) hitR(x + 4, y - 2, w - 8, h, () => camCentre(m.at[0], m.at[1]), null, { id: 'log' + i });
    }
  },
  update(dt) {
    for (const m of G.radio) { m.t += dt; if (!m.started && m.t >= 0) { m.started = true; (G.radioLog = G.radioLog || []).push({ t: G.t, from: m.from, col: m.col, text: m.text, at: m.at, pri: m.pri }); if (G.radioLog.length > 60) G.radioLog.shift(); let h = 0; for (const ch of m.from) h = (h * 31 + ch.charCodeAt(0)) | 0; const md = radioMood(m); if (TTS.show(m, md) || (typeof VOX_PACKS !== 'undefined' && TTS.mode === 2)) AU.radio(8, Math.abs(h), Object.assign({ clickOnly: true }, md)); else AU.radio(m.text.length, Math.abs(h), md); } }
    G.radio = G.radio.filter(m => m.t < m.life);
  },
  draw() {
    const vis = G.radio.filter(m => m.t >= 0 && !m.closed).slice(-2); // only the two newest messages on screen
    // collapse tab
    if (SCREEN === 'play' && (vis.length || UI.radioMin)) { const tx = 12, ty = 610 - (UI.hudLift || 0), tw = UI.radioMin ? 150 : 112, hv = isHover('radtab'); panel(tx, ty, tw, 20, hv ? 1 : .85); const fresh = UI.radioMin && vis.some(m => m.t < 4); T(UI.radioMin ? `RADIO (${vis.length}) ▴ SHOW` : 'RADIO ▾ HIDE', tx + 8, ty + 10, 14, fresh && Math.floor(performance.now() / 300) % 2 ? '#ffe08a' : '#c8c0a8', 'left', FH, 0); hitR(tx, ty, tw, 20, () => { UI.radioMin = !UI.radioMin; }, { title: UI.radioMin ? 'Show radio messages' : 'Hide radio messages', sub: 'Hotkey M', lines: ['Messages keep arriving while hidden', 'Click × on a message to dismiss it'] }, { id: 'radtab' }); }
    if (SCREEN === 'play' && (G.radioLog || []).length) { const lx = 12 + (UI.radioMin ? 150 : 112) + 6, hv = isHover('radlog'), ly = 610 - (UI.hudLift || 0); panel(lx, ly, 52, 20, hv || UI.radioLog ? 1 : .85); T('LOG', lx + 26, ly + 10, 14, UI.radioLog ? '#ffe08a' : '#c8c0a8', 'center', FH, 0); hitR(lx, ly, 52, 20, () => { UI.radioLog = !UI.radioLog; }, { title: 'Radio log', sub: 'Hotkey L', lines: ['The last 60 messages, newest at the bottom', 'Click one with a place in it to look there'] }, { id: 'radlog' }); }
    if (UI.radioLog && SCREEN === 'play') { this.drawLog(); return; }
    /* the messages turn see-through while any of our positions or the enemy are underneath them, and come back when the
       pointer goes over them (James, 1 Dec: radio messages were hiding units in the bottom left). Worked out against
       where the messages were last frame */
    const R0 = UI.radioRect; let under = false;
    if (R0 && SCREEN === 'play' && G) {
      const VX = camX(), VY = camY(), Z = ZOOM, inR = (wx, wy, r) => { const sx = (wx - VX) * Z, sy = (wy - VY) * Z, m = (r || 8) * Z; return sx > R0[0] - m && sx < R0[2] + m && sy > R0[1] - m && sy < R0[3] + m; };
      under = G.enemies.some(e => e.alive && inR(e.x, e.y - (e.air ? (e.z || 0) : 0), e.r)) || G.towers.some(t => inR(t.x, t.y, 18)) || (G.jeeps || []).some(j => j.alive && inR(j.x, j.y, 8));
    }
    let hov = R0 && UI.mx >= R0[0] && UI.mx <= R0[2] && UI.my >= R0[1] && UI.my <= R0[3];
    /* pointing at a unit through the messages is targeting it, not reading: they stay faded and the click goes through */
    if (hov && G) { const px = camX() + UI.mx / ZOOM, py = camY() + UI.my / ZOOM; if (G.enemies.some(e => e.alive && dist(e.x, e.y - (e.air ? (e.z || 0) : 0), px, py) < (e.r || 8) + 10) || G.towers.some(t => dist(t.x, t.y, px, py) < 24)) hov = false;
      if (hov && SLOTS.some(s => dist(s[0], s[1], px, py) < 24)) { hov = false; under = true; } }   // pointing at an empty building site: fade, so it shows
    /* while aiming a strike, setting a rally point or with a build menu open, the pointer over the messages means a target
       underneath, so they stay faded (and fade further) instead of coming back */
    const aiming = G && (G.aim || G.rally || G.ceSel || G.menu);
    UI.radioFade = lerp(UI.radioFade ?? 1, aiming && (under || hov) ? .12 : under && !hov ? .22 : 1, .12);
    UI.radioRect = null; if (!vis.length || UI.radioMin) return;
    bigger(PHONE.k, 12, 608 - (UI.hudLift || 0), () => this.msgs(vis, aiming));
    { const k = PHONE.k, q = UI.radioRect, ay = 608 - (UI.hudLift || 0); if (q && k > 1) UI.radioRect = [12, ay + (q[1] - ay) * k, 12 + (q[2] - 12) * k, q[3]]; }
  },
  msgs(vis, aiming) {
    const lift = UI.hudLift || 0, ay = 608 - lift, top = ay - (ay - 330) / PHONE.k, intel = UI.intelB && ay - (ay - UI.intelB) / PHONE.k; let y = 606 - lift; const x = 12, w = 330;   /* same width as the status terminal above it */
    for (let i = vis.length - 1; i >= 0 && y > top; i--) {
      const m = vis[i], shown = Math.floor(m.t * 48), txt = m.text.slice(0, shown), lines = wrap(m.text, w - 24, 19), h = 30 + lines.length * 18; if (i < vis.length - 1 && intel && y - h - 4 < intel + 6) break;   // no room under the satellite panel: the newest message only
      y -= h + 4;
      const a = m.t > m.life - NOTE.fade ? clamp((m.life - m.t) / NOTE.fade, 0, 1) : Math.min(1, m.t * 6);
      const F = Math.max(UI.radioFade, (m.pri ?? 1) >= 3 ? .5 : 0);   // urgent calls never fade below half
      ctx.globalAlpha = a * .92 * F; panel(x, y, w, h, .82); ctx.globalAlpha = a * F;
      ctx.fillStyle = m.col; ctx.fillRect(x + 2, y + 2, 3, h - 4);
      if ((m.pri ?? 1) >= 3) { ctx.strokeStyle = Math.floor(m.t * 3) % 2 ? '#ff5a3a' : '#c8281e'; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, w - 2, h - 2); }
      // radio icon blinking while "talking"
      if (shown < m.text.length && Math.floor(m.t * 8) % 2) { ctx.fillStyle = '#e8402a'; ctx.fillRect(x + w - 56, y + 9, 6, 6); }
      T(m.from, x + 12, y + 13, 18, m.col, 'left', FH, 1);
      if (SCREEN === 'play') { const cx = x + w - 13, cy = y + 13, hv = isHover('radx' + i); ctx.strokeStyle = hv ? '#ffe08a' : 'rgba(200,200,170,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - 4, cy - 4); ctx.lineTo(cx + 4, cy + 4); ctx.moveTo(cx + 4, cy - 4); ctx.lineTo(cx - 4, cy + 4); ctx.stroke(); }
      if (m.at && SCREEN === 'play') { const hv = isHover('rad' + i); ctx.strokeStyle = hv ? '#ffe08a' : 'rgba(200,200,170,.7)'; ctx.lineWidth = 2; const cx = x + w - 36, cy = y + 13; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, TAU); ctx.moveTo(cx - 9, cy); ctx.lineTo(cx - 3, cy); ctx.moveTo(cx + 3, cy); ctx.lineTo(cx + 9, cy); ctx.stroke(); const at = m.at; /* the whole message is a click-to-look button only while it is solid: faded over units, or while aiming, just the locator
         icon is, so clicks on the panel reach the enemy underneath */
        if (UI.radioFade > .6 && !aiming) hitR(x, y, w, h, () => camCentre(at[0], at[1]), null, { id: 'rad' + i }); else hitR(x + w - 46, y + 3, 20, 20, () => camCentre(at[0], at[1]), null, { id: 'rad' + i }); }
      if (SCREEN === 'play') hitR(x + w - 26, y + 2, 24, 22, () => { m.closed = true; }, null, { id: 'radx' + i });
      let left = txt; lines.forEach((l, j) => { const part = left.slice(0, l.length); left = left.slice(l.length + 1); if (part) T(part, x + 12, y + 32 + j * 18, 19, '#e8e4d4', 'left', FU, 1); });
      ctx.globalAlpha = 1;
    }
    UI.radioRect = [x, y, x + w, 632 - lift];   // where the messages actually are, so an info panel can keep off them
  },
};
const PLURAL = { inf: 'dismounts', brdm: 'BRDM scout cars', bmp: 'BMPs', t72: 'T-72s', t80: 'T-80s', shilka: 'Shilkas', hind: 'Hinds', vdv: 'VDV paratroopers', boss: 'a command T-80' };
// '5 BMPs' but '1 BMP'
const nOf = (k, n) => n === 1 || EDEF[k].boss ? '1 ' + ({ boss: 'command T-80', bossSpot: 'artillery spotter', bossCmd: 'regimental command group', inf: 'rifleman', eng: 'sapper', vdv: 'paratrooper', brdm: 'BRDM scout car', grad: 'Grad launcher', sa8: 'SA-8 Gecko', sa13: 'SA-13 Gopher', an2: 'An-2 Colt' }[k] || (NAME1[k] || EDEF[k].name).replace(/^an? /, '')) : `${n} ${PLURAL[k] || EDEF[k].name + 's'}`;
function waveRadio(idx, groups) {
  const w = groups || WAVES[idx]; if (!w) return;
  const by = [{}, {}, {}]; for (const g of w) if (g[1] !== 'vdv' && by[g[4]]) by[g[4]][g[1]] = (by[g[4]][g[1]] || 0) + g[2];
  const desc = o => Object.entries(o).sort((a, b) => EDEF[b[0]].hp * b[1] - EDEF[a[0]].hp * a[1]).slice(0, 3).map(([k, n]) => nOf(k, n)).join(', ');
  const R = [ROADN[0], ROADN[1], ROADN[2]], parts = by.map((o, i) => [R[i], desc(o)]).filter(p => p[1]);
  const n = idx + 1, L = LEVELS[LV], open = pick(['Contact!', 'Contact, contact!', 'Eyes on!'].concat(!ENDLESS && L && L.border ? ['Movement at the border!'] : []));
  if (parts.length === 1 && BASE_PATHS === 1) parts[0][0] = 'On the road';   /* a map with one road has no north and south */
  if (parts.length) RADIO.say('scout', `${open} ${parts.map(p => `${p[0]}: ${p[1]}.`).join(' ')}`);
  const flav = waveWord(n, w); if (!flav) return;
  /* waves 1, 5, 7, 9 and 12 have always drawn one random number here: keep drawing it, so the same seed still plays the same battle */
  RADIO.say('cmd', [1, 5, 7, 9, 12].includes(n) ? pick([flav]) : flav);
}
// what Six says as a wave comes on. Each line is true of the battle it is said in: where we are in the campaign and what is in the
// wave, not only its number (writing review, 23 Dec: "their last push" with four waves to go, "Frankfurt" at Kiel)
function waveWord(n, w) {
  const has = (...k) => w.some(g => k.includes(g[1])), early = ENDLESS || LV <= 14;
  if (!ENDLESS && n === WAVES.length) return `This is their last push. ${has('boss') ? 'Guards command tank in the column. ' : ''}Hold this line and it is over.`;
  return {
    1: early ? 'All stations, Blackhorse Six. This is it. Nothing gets through to Frankfurt.' : 'All stations, Blackhorse Six. This is it.',
    5: has('t72', 't64', 't80', 'boss') ? 'Heavy armour now. Get your TOWs ready and do not waste the mines.' : 'Hold what you have. Get ammunition forward.',
    7: !ENDLESS && LV >= 7 && LV <= 9 ? 'REFORGER lead elements are landing at Rhein-Main. Keep holding.' : 'Keep holding.',
    9: !ENDLESS && LV >= 7 && LV <= 11 ? 'Second echelon is committed. Whatever you have left, use it.' : 'Whatever you have left, use it.',
    12: 'Hold what you have. Get ammunition forward.',
  }[n];
}
const SIGHT = {
  brdm: 'BRDMs on the road, they are trying to slip through.',
  bmp: 'BMPs! Watch for dismounts when they brew up.',
  t72: 'Tanks! T-72s! Get the TOWs on them.',
  t80: 'T-80s! Gas turbines, I can hear them from here. They are fast.',
  shilka: 'Shilkas with the column. Hogs, be advised, ZSU-23-4s in the convoy.',
  hind: 'Rotary wing! Hinds low over the treeline. Get the Vulcans up!',
};
