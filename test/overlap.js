() => {
  const rec = []; const T0 = window.T; const P0 = window.panel;
  window.T = function (s, x, y, size, col, align = 'left', font = FU, sh) {
    const m = ctx.getTransform(); if (Math.abs(m.b) > 1e-6 || Math.abs(m.c) > 1e-6 || Math.abs(m.a - 1) > 1e-3 || Math.abs(m.e) > .5 || Math.abs(m.f) > .5) return T0.apply(this, arguments);
    ctx.font = `${size}px ${font}`; const w = ctx.measureText(String(s)).width;
    const X = x + m.e, Y = y + m.f, x0 = align === 'center' ? X - w / 2 : align === 'right' ? X - w : X;
    rec.push({ k: 't', s: String(s), x0, x1: x0 + w, y0: Y - size * .42, y1: Y + size * .42, a: ctx.globalAlpha });
    return T0.apply(this, arguments);
  };
  window.panel = function (x, y, w, h) { const m = ctx.getTransform(); if (Math.abs(m.a - 1) < 1e-3 && Math.abs(m.e) < .5 && Math.abs(m.f) < .5) rec.push({ k: 'p', x0: x + m.e, y0: y + m.f, x1: x + w + m.e, y1: y + h + m.f }); return P0.apply(this, arguments); };
  const issues = [];

  function spacing(label, ts, ps, rec, loc) {
    const L = t => loc && t.lx0 !== undefined ? [t.lx0, t.lx1, t.ly0, t.ly1] : [t.x0, t.x1, t.y0, t.y1];
    const panelOf = t => { const ti = rec.indexOf(t), [a, b, c, d] = L(t), cx = (a + b) / 2, cy = (c + d) / 2; return ps.filter(p => rec.indexOf(p) < ti && cx >= p.x0 && cx <= p.x1 && cy >= p.y0 && cy <= p.y1).pop(); };
    for (const t of ts) { const p = panelOf(t); if (!p || (p.x1 - p.x0) < 40) continue; const [a, b, c, d] = L(t);
      if (a - p.x0 < 4 || p.x1 - b < 4) issues.push(`${label}: SPACING EDGE-X "${t.s.slice(0, 40)}" (${Math.round(a - p.x0)}/${Math.round(p.x1 - b)} px)`);
      if (c - p.y0 < 2 || p.y1 - d < 2) issues.push(`${label}: SPACING EDGE-Y "${t.s.slice(0, 40)}" (${Math.round(c - p.y0)}/${Math.round(p.y1 - d)} px)`); }
    for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) {
      const A = ts[i], B = ts[j]; if (A.s === B.s) continue; if (A.mk !== undefined && A.mk !== B.mk) continue;
      if (panelOf(A) !== panelOf(B)) continue;
      const [a0, a1, a2, a3] = L(A), [b0, b1, b2, b3] = L(B), ox = Math.min(a1, b1) - Math.max(a0, b0), gapY = Math.max(a2, b2) - Math.min(a3, b3), oy = -gapY, hmin = Math.min(a3 - a2, b3 - b2);
      if (ox > 4 && gapY > -2.5 && gapY < 1) issues.push(`${label}: SPACING LINES "${A.s.slice(0, 30)}" / "${B.s.slice(0, 30)}" (gap ${gapY.toFixed(1)})`);
      const gapX = Math.max(a0, b0) - Math.min(a1, b1);
      if (oy > hmin * .6 && gapX > -2 && gapX < 3) issues.push(`${label}: SPACING WORDS "${A.s.slice(0, 30)}" | "${B.s.slice(0, 30)}" (gap ${gapX.toFixed(1)})`);
    }
  }
  function check(label) {
    // text later covered by an opaque panel drawn on top (an overlay such as the AAR or the medal cabinet) is hidden, not overlapping
    const hidden = new Set(); rec.forEach((r, i) => { if (r.k !== 't') return; const cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2; for (let j = i + 1; j < rec.length; j++) { const p = rec[j]; if (p.k === 'p' && (p.x1 - p.x0) * (p.y1 - p.y0) > 40000 && cx >= p.x0 && cx <= p.x1 && cy >= p.y0 && cy <= p.y1) { hidden.add(r); break; } } });
    const ts = rec.filter(r => r.k === 't' && r.a > .3 && r.s.trim() && !hidden.has(r)), ps = rec.filter(r => r.k === 'p');
    for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) {
      const A = ts[i], B = ts[j], ox = Math.min(A.x1, B.x1) - Math.max(A.x0, B.x0), oy = Math.min(A.y1, B.y1) - Math.max(A.y0, B.y0);
      if (ox > 2 && oy > 2) issues.push(`${label}: OVERLAP "${A.s}" <> "${B.s}"`);
    }
    for (const t of ts) {
      const cx = (t.x0 + t.x1) / 2, cy = (t.y0 + t.y1) / 2;
      const ti = rec.indexOf(t), inP = ps.filter(p => rec.indexOf(p) < ti && cx >= p.x0 && cx <= p.x1 && cy >= p.y0 && cy <= p.y1).pop(); // the panel this text was drawn on (the topmost one under it)
      if (inP && (t.x0 < inP.x0 + 1 || t.x1 > inP.x1 - 1)) issues.push(`${label}: SPILLS "${t.s}" (${Math.round(t.x0)}-${Math.round(t.x1)} vs panel ${Math.round(inP.x0)}-${Math.round(inP.x1)})`);
      if (t.x0 < 0 || t.x1 > LW) issues.push(`${label}: OFFSCREEN "${t.s}"`);
    }
    spacing(label, ts, ps, rec, false);
  }
  function frame(label, setup) { rec.length = 0; G0.floaters = []; setup && setup(); draw(); check(label);
    const btns = UI.prev.filter(h => h.r === 26 && !String(h.id).startsWith('wave')), ps = rec.filter(r => r.k === 'p' && (r.x1 - r.x0) >= 330 && (r.y1 - r.y0) > 60);
    for (const p of ps) for (const b of btns) if (b.cx + 26 > p.x0 && b.cx - 26 < p.x1 && b.cy + 46 > p.y0 && b.cy - 26 < p.y1) issues.push(`${label}: PANEL COVERS BUTTON ${b.id} [p ${Math.round(p.x0)},${Math.round(p.y0)},${Math.round(p.x1)},${Math.round(p.y1)} b ${Math.round(b.cx)},${Math.round(b.cy)}]`); }
  const G0 = __TD.G; G0.supply = 99999; G0.floaters = []; G0.radioNext = 0; FX.P.length = 0; G0.cards = []; G0.radio = []; G0.floaters = [];
  // 1. call-ins at each level: main button + upgrade
  for (const lv of [1, 2, 3]) {
    for (const id of ['a10', 'f111', 'mines', 'para', 'sat', 'therm']) G0.abilLv[id] = lv;
    draw(); const hits = UI.prev.filter(h => h.id && (h.id.startsWith('ab_') || h.id.startsWith('up_')));
    for (const h of hits) frame(`ability L${lv} ${h.id}`, () => { UI.hover = h; });
    for (const id of ['a10', 'f111']) { G0.abil[id] = 33; }
    for (const h of hits.filter(h => h.id.startsWith('ab_'))) frame(`ability L${lv} cooldown ${h.id}`, () => { UI.hover = h; });
    G0.abil.a10 = 0; G0.abil.f111 = 0;
  }
  for (const w of Object.keys(WX)) { G0.wx = w; draw(); const h = UI.prev.find(h => h.id === 'ab_a10'); frame(`ability a10 in ${w}`, () => { UI.hover = h; }); const hw = UI.prev.find(h => h.id === 'wx'); frame(`weather tip ${w}`, () => { UI.hover = hw; }); }
  G0.wx = 'clear';
  // 2. towers: every type, level, branch; every menu item hovered + plain info
  const slotsToTry = [7, 16, 15, 18, 14];
  for (const type of ['trench', 'arty', 'aa', 'th']) for (const br of ['A', 'B']) for (const lv of [1, 2, 3, 4, 5]) {
    G0.towers = []; G0.menu = null;
    for (const si of slotsToTry) {
      const t = build(si, type); if (!t) continue; for (let k = 1; k < lv; k++) upgrade(t, k === 3 ? br : t.branch);
      if (lv >= 4) t.smokeCd = 12; G0.floaters = []; G0.radio = [{ from: 'SABRE 3', text: 'Contact! North road: 8 dismounts, 4 BRDM scout cars. South road: 6 dismounts.', col: '#a8e070', t: 9, life: 99, started: true }, { from: 'BLACKHORSE 6', text: 'All stations, Blackhorse Six. This is it. Nothing gets through to Frankfurt.', col: '#ffd84a', t: 9, life: 99, started: true }];
      camCentre(t.x, t.y); G0.menu = { kind: 'tower', tower: t }; UI.hover = null;
      frame(`tower ${type} L${lv}${lv >= 4 ? br : ''} slot${si} plain`);
      for (const h of UI.prev.filter(h => h.info || h.wave)) frame(`tower ${type} L${lv}${lv >= 4 ? br : ''} slot${si} hover ${h.id}`, () => { UI.hover = h; });
      if (lv < 4 || si !== 7) break;
    }
  }
  G0.towers = [];
  // 3. build menu near edges
  for (const si of [7, 16, 18, 15, 14, 1]) { G0.menu = { kind: 'build', slot: si }; camCentre(SLOTS[si][0], SLOTS[si][1]); draw(); for (const h of UI.prev.filter(h => h.info)) frame(`build slot${si} ${h.id}`, () => { UI.hover = h; }); }
  G0.menu = null; camCentre(1000, 560);
  // 4. wave tips for every wave and weather
  for (let wi = 0; wi < 12; wi++) for (const w of ['clear', 'storm', 'fog']) { G0.wave = wi; G0.spawning = false; G0.countdown = wi ? 12 : null; G0.forecast[wi] = w; draw(); for (const h of UI.prev.filter(h => h.wave)) frame(`wave tip ${wi + 1} ${w} ${h.id}`, () => { UI.hover = h; }); }
  // 5. threat cards stacked
  G0.cards = Object.keys(EDEF).slice(0, 4).map(k => ({ type: k, t: 9 })); frame('cards A');
  G0.cards = Object.keys(EDEF).slice(4).map(k => ({ type: k, t: 9 })); frame('cards B'); G0.cards = [];
  // 6. radio stack with long messages + boss bar + minimap + thermal badge
  RADIO.say('ALL AMERICAN 2-6', 'Reinforced platoon on standby, extra Dragons and LAWs. We are good to go whenever you need us, Blackhorse.');
  RADIO.say('KEYHOLE', 'I count 44 enemy units in the gap, 12 of them tanks.'); for (let i = 0; i < 60 * 8; i++) RADIO.update(1 / 60);
  G0.thermT = 20; G0.satT = 0; const bo = spawnEnemy('boss', 0, 200); frame('radio + boss + thermal');
  draw(); for (const id of ['bossbar', 'mm', 'waveBtn']) { const h = UI.prev.find(h => h.id === id); if (h) frame('hover ' + id, () => { UI.hover = h; }); }
  // 7. paused / end screens
  G0.paused = true; frame('pause'); G0.paused = false;
  G0.lives = 17; G0.stars = 2; SCREEN = 'win'; frame('win'); SCREEN = 'lose'; frame('lose'); SCREEN = 'title'; frame('title'); SCREEN = 'play';
  window.T = T0; window.panel = P0;
  return [...new Set(issues)];
}
