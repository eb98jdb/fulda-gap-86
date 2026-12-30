// ---------------------------------------------------------------------------
// INTELLIGENCE: what the upgraded KH-11 pass and thermal sights add on top of
// simply seeing the enemy. Satellite = knowing what is coming; thermals = knowing
// what to kill first.
// ---------------------------------------------------------------------------
function dangerous(e) { return !!(e.def.boss || e.arm >= 3 || e.type === 'shilka' || e.type === 'hind' || e.type === 'eng' || e.type === 'hip' || e.type === 'mi26' || e.type === 'spz' || e.type === 'r145' || e.type === 'stilet' || e.type === 'mtu' || e.type === 'v80' || SAM_KINDS[e.type] || (e.type === 'grad' && !e.empty)); }
const INTEL_SHORT = { inf: 'RIFLES', vdv: 'VDV', eng: 'ENGINEERS', brdm: 'BRDM', bmp: 'BMP', t72: 'T-72', t80: 'T-80', shilka: 'SHILKA', hind: 'HIND', boss: 'COMMAND T-80', bossSpot: 'ARTY SPOTTER', bossCmd: 'COMMAND GROUP', t64: 'T-64', pt76: 'PT-76', grad: 'GRAD', sa8: 'SA-8', sa13: 'SA-13', r145: 'COMMAND POST', btr70: 'BTR-70', hip: 'HIP', spz: 'SPETSNAZ' };
const ROADN0 = ['North road', 'South road', 'Third road'];
// on multi-exit maps a road is named after where it leads (Kassel road), unless two roads share an exit
const ROADN = new Proxy([], { get(_, k) { if (typeof k !== 'string' || isNaN(+k)) return ROADN0[k]; const p = +k, L = LEVELS[LV], X = !ENDLESS && L && L.X; if (X && X[p] && X.indexOf(X[p]) === p && X.lastIndexOf(X[p]) === p) return X[p].replace(/^TO /, '').toLowerCase().replace(/(^|[ -])./g, c => c.toUpperCase()) + ' road'; return ROADN0[p]; } });
// signals intelligence: intercepted traffic gives the make-up of the next wave, road by road
function sigintForecast() {
  const w = WAVES[G.wave]; if (!w) { RADIO.say('KEYHOLE', 'Signals traffic is quiet. That was their last push in this sector.', { col: '#90ffb0', pri: 2 }); return; }
  const by = {}; for (const g of w) { if (g[1] === 'vdv') { (by[g[4]] = by[g[4]] || {}).vdv = (by[g[4]].vdv || 0) + g[2]; continue; } const r = by[g[4]] = by[g[4]] || {}; r[g[1]] = (r[g[1]] || 0) + g[2]; }
  const parts = Object.entries(by).map(([p, o]) => `${BASE_PATHS > 1 ? ROADN[p] || 'Road ' + p : 'The road'}: ${Object.entries(o).sort((a, b) => (EDEF[b[0]]?.hp || 0) * b[1] - (EDEF[a[0]]?.hp || 0) * a[1]).map(([k, n]) => nOf(k, n)).join(', ')}`);
  G.sigint = { wave: G.wave + 1, lines: parts, t: 30 };
  RADIO.say('KEYHOLE', `Intercepts on wave ${G.wave + 1}. ${parts.join('. ')}.`, { col: '#90ffb0', pri: 2 });
}
// drawn in world space, over the map
function drawIntel() {
  if (SCREEN !== 'play' || !G) return;
  // TR-1 radar picture: every vehicle it has found, boxed with corner brackets and named
  if (G.tr1T > 0) {
    const fade = Math.min(1, G.tr1T / 2, (26 - G.tr1T) / .6), now = performance.now() / 1000;
    ctx.save(); ctx.globalAlpha = clamp(fade, 0, 1); ctx.strokeStyle = '#9ad0ff'; ctx.lineWidth = 2;
    for (const e of G.enemies.filter(e => e.alive && !e.air && e.def.r > 6).sort((a, b) => b.y - a.y)) {
      const h = e.r + 5 + Math.sin(now * 4 + e.id) * 1, x0 = e.x - h, y0 = e.y - h, s = h * 2, k = Math.max(4, h * .5);
      ctx.beginPath();
      for (const [cx, cy, dx, dy] of [[x0, y0, 1, 1], [x0 + s, y0, -1, 1], [x0, y0 + s, 1, -1], [x0 + s, y0 + s, -1, -1]]) { ctx.moveTo(cx + dx * k, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * k); }
      ctx.stroke();
      const lab = INTEL_SHORT[e.type] || (NAME1[e.type] || e.type).toUpperCase(); ctx.font = `13px ${FH}`; const ly = LAB.spot(e.x, y0 - 8, ctx.measureText(lab).width, 13, 6); if (ly === null) continue; // a label that would land on another moves up clear of it
      if (ly < y0 - 10) { ctx.beginPath(); ctx.moveTo(e.x, y0 - 2); ctx.lineTo(e.x, ly + 4); ctx.stroke(); } // a leader line to a label that had to move
      T(lab, e.x, ly, 13, EDEF[e.type].boss ? '#ff8a6a' : '#b8dcff', 'center', FH, 2);
    }
    ctx.restore();
  }
  const S = G.satT > 0 ? abil('sat') : null, Th = G.thermT > 0 ? abil('therm') : null, t = performance.now() / 1000;
  if (S && S.labels) for (const e of G.enemies) {
    if (!e.alive || (G.tr1T > 0 && !e.air && e.def.r > 6)) continue; /* the TR-1 has named it already */ const y = e.y - (e.air ? e.z : 0) - e.r - 10, d = dangerous(e);
    LAB.map(INTEL_SHORT[e.type] || e.type.toUpperCase(), e.x, y, 13, d ? '#ff8a6a' : '#b8f0c0', FH, 2);
  }
  if (S && S.sigint) {
    for (const e of G.enemies) if (e.alive && (e.def.boss || e.type === 'shilka')) { const y = e.y - (e.air ? e.z : 0), k = 10 + Math.sin(t * 6) * 2; ctx.save(); ctx.strokeStyle = '#ff3a2a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(e.x, y - e.r - k - 16); ctx.lineTo(e.x + 6, y - e.r - k - 10); ctx.lineTo(e.x, y - e.r - k - 4); ctx.lineTo(e.x - 6, y - e.r - k - 10); ctx.closePath(); ctx.stroke(); ctx.restore(); }
    for (const f of FLANKS) if (f.locked && !f.cutting) { const [mx, my] = qb(f.a, f.b, f.c, .5); ctx.save(); ctx.globalAlpha = .7; ctx.strokeStyle = '#90ffb0'; ctx.setLineDash([4, 8]); ctx.lineWidth = 2; ctx.beginPath(); for (let k = 0; k <= 20; k++) { const [x, y] = qb(f.a, f.b, f.c, k / 20); if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke(); ctx.restore(); LAB.map(`ENGINEER ROUTE · WAVE ${f.openWave}`, mx, my - 14, 13, '#90ffb0', FH, 2); }
  }
  if (Th && Th.cue) for (const e of G.enemies) {
    if (!e.alive || !dangerous(e) || e.vis === false) continue;
    const y = e.y - (e.air ? e.z : 0), k = e.r + 8 + Math.sin(t * 8) * 1.5, L = 7;
    ctx.save(); ctx.strokeStyle = 'rgba(255,60,40,.9)'; ctx.lineWidth = 2;
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.beginPath(); ctx.moveTo(e.x + sx * k, y + sy * (k - L)); ctx.lineTo(e.x + sx * k, y + sy * k); ctx.lineTo(e.x + sx * (k - L), y + sy * k); ctx.stroke(); }
    const w = Math.max(16, e.r * 1.6), f = clamp(e.hp / e.max, 0, 1); ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(e.x - w / 2 - 1, y + k + 3, w + 2, 4); ctx.fillStyle = f > .5 ? '#ffd84a' : '#ff5a3a'; ctx.fillRect(e.x - w / 2, y + k + 4, w * f, 2);
    ctx.restore();
  }
}
// screen-space panel: counts on each road (photo interpreters) and the intercepted forecast (sigint)
function drawIntelPanel() {
  UI.intelB = 0; if (SCREEN !== 'play' || !G || G.paused || UI.radioLog) return;   /* the open radio log takes the whole left side */
  const S = G.satT > 0 ? abil('sat') : null; let lines = [];
  if (S && S.labels) {
    const by = {}; for (const e of G.enemies) if (e.alive) { const p = e.path ?? 0, o = by[p] = by[p] || {}; o[e.type] = (o[e.type] || 0) + 1; }
    lines = Object.entries(by).map(([p, o]) => `${BASE_PATHS > 1 ? (ROADN[p] || 'Pontoon') : 'Road'}: ` + Object.entries(o).sort((a, b) => (EDEF[b[0]]?.hp || 0) * b[1] - (EDEF[a[0]]?.hp || 0) * a[1]).slice(0, 4).map(([k, n]) => `${n} ${INTEL_SHORT[k] || k}`).join(' · '));
    if (!lines.length) lines = ['No enemy on the map'];
  }
  if (G.sigint && G.sigint.wave === G.wave + 1 && !G.spawning) lines = lines.concat([`NEXT: WAVE ${G.sigint.wave}`], G.sigint.lines);
  if (!lines.length) return;
  const x = 12, y = (UI.crtR ? UI.crtR[3] : 178) + 8 /* under the status panel, however tall it is */, w = 300, wr = lines.flatMap(l => wrap(l, w - 20, 16)), h = 28 + wr.length * 17;
  UI.intelB = y + h; panel(x, y, w, h, .9); ctx.fillStyle = '#3aa060'; ctx.fillRect(x + 2, y + 2, 3, h - 4);
  T('KH-11 INTELLIGENCE', x + 12, y + 14, 14, '#90ffb0', 'left', FH, 1);
  wr.forEach((l, i) => T(l, x + 12, y + 32 + i * 17, 16, l.startsWith('NEXT') ? '#ffd84a' : '#d8f0d8'));
}
