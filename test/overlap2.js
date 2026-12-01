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
    for (const p of ps) for (const b of btns) if (b.cx + 26 > p.x0 && b.cx - 26 < p.x1 && b.cy + 46 > p.y0 && b.cy - 26 < p.y1) issues.push(`${label}: PANEL COVERS BUTTON ${b.id}`); }
  const G0 = __TD.G; G0.supply = 99999; G0.floaters = []; G0.cards = []; G0.radio = [];
  const ks = Object.keys(EDEF); for (let i = 0; i < ks.length; i += 4) frame('cards ' + ks.slice(i, i + 4).join(','), () => { G0.cards = ks.slice(i, i + 4).map(k => ({ type: k, t: 9 })); });
  G0.cards = [];
  for (const k of ks) { G0.enemies = []; const e = spawnEnemy(k, 0, 300); e.vis = true; camCentre(e.x, e.y); frame('enemy card ' + k, () => { G0.sel = { kind: 'enemy', ref: e }; }); }
  G0.sel = null; G0.enemies = [];
  for (const k of ks) if (SIGHT[k]) RADIO.say('scout', SIGHT[k]); for (let i = 0; i < 60 * 30; i++) RADIO.update(1 / 60); frame('radio sightings');
  PROGRESS.all = true; SCREEN = 'select'; frame('select');
  for (let li = 0; li < LEVELS.length; li++) { loadLevel(li, 4242); SCREEN = 'brief'; frame('brief ' + (li + 1)); }
  for (const li of [0, 9, 19, 20, 21, 22, 23, 24]) { loadLevel(li, 4242); newGame(); const g = __TD.G; g.lives = 17; g.stars = 2; for (const r of ['win', 'lose']) { SCREEN = r; frame(r + ' ' + (li + 1)); } }
  { loadLevel(21, 4242); newGame(); const g = __TD.G; g.lives = 9; g.stars = 1; g.kills = 0; g.killsBy = {}; for (const k of KILL_ORDER) { g.killsBy[k] = 3 + (k.length % 5); g.kills += g.killsBy[k]; }
    for (let i = 0; i < 6; i++) build(i, ['trench', 'th', 'arty', 'aa', 'ce', 'trench'][i]);
    SCREEN = 'win'; frame('win kills all types'); UI.aar = true; frame('win AAR'); UI.aar = false;
    try { makePaper('win'); frame('newspaper win'); makePaper('lose'); frame('newspaper lose'); } catch (e) { issues.push('paper error ' + e); } g.paper = null;
    SCREEN = 'report'; frame('campaign report'); UI.medals = true; frame('medal cabinet'); UI.medals = false; }
  SCREEN = 'title'; frame('title');
  window.T = T0; window.panel = P0;
  return [...new Set(issues)];
}