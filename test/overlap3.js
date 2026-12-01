() => {
  // Catches every fillText (not just T), so the newspaper, finale and credits are audited too.
  const rec = []; const C = CanvasRenderingContext2D.prototype, F0 = C.fillText, P0 = window.panel;
  C.fillText = function (s, x, y, mw) {
    if (this === ctx) {
      const str = String(s), sz = +((this.font.match(/(\d+(?:\.\d+)?)px/) || [0, 12])[1]), w = this.measureText(str).width, al = this.textAlign, bl = this.textBaseline;
      const lx0 = al === 'center' ? x - w / 2 : al === 'right' || al === 'end' ? x - w : x;
      const ly0 = bl === 'middle' ? y - sz * .42 : bl === 'top' ? y : y - sz * .72, ly1 = bl === 'middle' ? y + sz * .42 : bl === 'top' ? y + sz * .9 : y + sz * .2;
      const m = this.getTransform(), pt = (px, py) => [m.a * px + m.c * py + m.e, m.b * px + m.d * py + m.f];
      const cs = [pt(lx0, ly0), pt(lx0 + w, ly0), pt(lx0, ly1), pt(lx0 + w, ly1)];
      const shadow = /rgba\(0, ?0, ?0|^#000000$/.test(String(this.fillStyle)) || String(this.fillStyle) === '#1a0a24';
      rec.push({ k: 't', s: str, lx0, lx1: lx0 + w, ly0, ly1, x0: Math.min(...cs.map(c => c[0])), x1: Math.max(...cs.map(c => c[0])), y0: Math.min(...cs.map(c => c[1])), y1: Math.max(...cs.map(c => c[1])), a: this.globalAlpha, sh: shadow, mk: [m.a, m.b, m.c, m.d, m.e, m.f].map(v => v.toFixed(2)).join(','), sz });
    }
    return F0.apply(this, arguments);
  };
  window.panel = function (x, y, w, h) { const m = ctx.getTransform(); if (Math.abs(m.a - 1) < 1e-3 && Math.abs(m.e) < .5 && Math.abs(m.f) < .5) rec.push({ k: 'p', x0: x, y0: y, x1: x + w, y1: y + h }); return P0.apply(this, arguments); };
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
  function check(label, o = {}) {
    let ts = rec.filter(r => r.k === 't' && !r.sh && r.a > .3 && r.s.trim() && (!o.world || r.sz >= 9));
    const pi = ts.findIndex(r => r.s === 'THE EUROPEAN SENTINEL'); if (pi >= 0) ts = ts.filter(r => r.mk === ts[pi].mk || rec.indexOf(r) > rec.indexOf(ts[pi]));   // the paper covers the screen behind it
    const ps = rec.filter(r => r.k === 'p');
    for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) {
      const A = ts[i], B = ts[j]; if (A.s === B.s && Math.abs(A.x0 - B.x0) < 8 && Math.abs(A.y0 - B.y0) < 8) continue;   // glow and shadow passes
      // later opaque panels hide earlier text: skip pairs separated by a big panel covering both
      const ia = rec.indexOf(A), ib = rec.indexOf(B), cover = ps.some(p => { const ip = rec.indexOf(p); return ip > ia && ip < ib && (p.x1 - p.x0) * (p.y1 - p.y0) > 5000 && (A.x0 + A.x1) / 2 >= p.x0 && (A.x0 + A.x1) / 2 <= p.x1 && (A.y0 + A.y1) / 2 >= p.y0 && (A.y0 + A.y1) / 2 <= p.y1; });
      if (cover) continue;
      const loc = A.mk === B.mk, ox = loc ? Math.min(A.lx1, B.lx1) - Math.max(A.lx0, B.lx0) : Math.min(A.x1, B.x1) - Math.max(A.x0, B.x0), oy = loc ? Math.min(A.ly1, B.ly1) - Math.max(A.ly0, B.ly0) : Math.min(A.y1, B.y1) - Math.max(A.y0, B.y0);
      if (ox > 2 && oy > 2.5) issues.push(`${label}: OVERLAP "${A.s.slice(0, 50)}" <> "${B.s.slice(0, 50)}"`);
    }
    for (const t of ts) {
      if (!/^credits/.test(label) && !/^TO |BORDER$/.test(t.s) && (t.x0 < -1 || t.x1 > LW + 1 || t.y0 < -1 || t.y1 > LH + 1)) issues.push(`${label}: OFFSCREEN "${t.s.slice(0, 50)}" x ${Math.round(t.x0)}-${Math.round(t.x1)} y ${Math.round(t.y0)}`);
      if (o.box && t.mk === o.mk) { const [bx0, by0, bx1, by1] = o.box; if (t.lx0 < bx0 || t.lx1 > bx1 || t.ly0 < by0 || t.ly1 > by1) issues.push(`${label}: OUTSIDE PAPER "${t.s.slice(0, 50)}" ${Math.round(t.lx0)}-${Math.round(t.lx1)}`); }
      const ti = rec.indexOf(t), cx = (t.x0 + t.x1) / 2, cy = (t.y0 + t.y1) / 2, inP = ps.filter(p => rec.indexOf(p) < ti && cx >= p.x0 && cx <= p.x1 && cy >= p.y0 && cy <= p.y1).pop();
      if (inP && (t.x0 < inP.x0 + 1 || t.x1 > inP.x1 - 1)) issues.push(`${label}: SPILLS "${t.s.slice(0, 50)}" (${Math.round(t.x0)}-${Math.round(t.x1)} vs panel ${Math.round(inP.x0)}-${Math.round(inP.x1)})`);
    }
    spacing(label, ts, ps, rec, true);
  }
  function frame(label, setup, o) { rec.length = 0; const g = __TD.G; if (g) g.floaters = []; setup && setup(); draw(); check(label, o);
    const rr = !UI.radioHidden && UI.radioRect; if (rr && SCREEN === 'play') for (const p of rec.filter(r => r.k === 'p' && r.x1 - r.x0 >= 480)) { const ox = Math.min(p.x1, rr[2]) - Math.max(p.x0, rr[0]), oy = Math.min(p.y1, rr[3]) - Math.max(p.y0, rr[1]); if (ox > 4 && oy > 4) issues.push(`${label}: INFO PANEL COVERS RADIO`); } }
  const heavy = g => { g.tsarRes = { lost: 3, hit: 5 }; g.killsBy = Object.assign(g.killsBy || {}, { tu95: 1 }); g.sadmDone = true; g.sadmAt = 'near Hünfeld'; g.sfOut = true; g.nukeUsed = true; g.sticksWiped = 2; g.lostTowers = 6; g.boggedN = 1; g.gbSeen = true; g.wxSeen = ['night', 'blizzard']; g.bestStrike = 11; };
  // 1. every mission's newspaper, win and loss, quiet and eventful
  for (let li = 0; li < LEVELS.length; li++) for (const r of ['win', 'lose']) for (const ev of [false, true]) {
    loadLevel(li, 4242); newGame(); const g = __TD.G; g.lives = r === 'win' ? 14 : 0; g.stars = 2; g.kills = 230; if (ev) heavy(g);
    SCREEN = r; try { makePaper(r); } catch (e) { issues.push(`paper ${li + 1} ${r}: ERROR ${e}`); continue; }
    g.paper.t = 9; let mk = null;
    frame(`paper M${li + 1} ${r}${ev ? ' events' : ''}`, () => { }, {});
    const pt = rec.filter(t => t.k === 't' && t.s === 'THE EUROPEAN SENTINEL')[0]; mk = pt && pt.mk;
    rec.length = 0; draw(); check(`paper M${li + 1} ${r}${ev ? ' events' : ''} bounds`, { box: [190 + 14, 30 + 8, 1090 - 14, 690 - 4], mk });
    // caption must clear the decorations box, body must stay above the strip
    const P = g.paper, cap = rec.filter(t => t.k === 't' && t.mk === mk && t.sz === 13 && /italic/.test('') === false);
    const deco = rec.find(t => t.s === 'DECORATIONS'); if (deco) for (const t of rec.filter(t => t.k === 't' && t.mk === mk && P.caption && P.caption.includes(t.s.split(' ')[0]) && t.sz === 13)) if (t.ly1 > deco.ly0 - 14 && t.lx0 < 560 && Math.abs(t.ly0 - deco.ly0) < 40) issues.push(`paper M${li + 1} ${r}: CAPTION INTO DECORATIONS "${t.s.slice(0, 40)}"`);
    g.paper = null;
  }
  // 2. the two newest towers: every level, healthy and damaged, plus the drop zone with operators out
  loadLevel(21, 4242); newGame(); let g = __TD.G; g.supply = 99999; UNL = unlockedAt(LAST); g.radio = [];
  const slots = [7, 16, 18, 15, 14, 1, 3];
  for (const type of ['ce', 'dz']) for (const si of slots) {
    g.towers = []; g.menu = null; const t = build(si, type); if (!t) continue;
    for (let lv = 1; lv <= TDEF[type].maxLv; lv++) {
      if (lv > 1) upgrade(t, t.branch || 'A');
      camCentre(t.x, t.y); g.menu = { kind: 'tower', tower: t };
      frame(`${type} L${lv} slot${si}`); for (const h of UI.prev.filter(h => h.info)) frame(`${type} L${lv} slot${si} hover ${h.id}`, () => { UI.hover = h; }); UI.hover = null;
      if (typeof damageTower === 'function') { t.thp = Math.max(1, (t.tmax || 300) * .3); frame(`${type} L${lv} slot${si} damaged`); t.thp = t.tmax; }
    }
    if (type === 'dz' && typeof recruitOp === 'function') { for (const k of ['fo', 'gb', 'fac']) recruitOp(t, k); for (let i = 0; i < 90; i++) update(1 / 30); camCentre(t.x, t.y); g.menu = { kind: 'tower', tower: t }; frame(`dz slot${si} all out`); for (const h of UI.prev.filter(h => h.info)) frame(`dz slot${si} out hover ${h.id}`, () => { UI.hover = h; }); UI.hover = null; }
  }
  g.menu = null; g.towers = [];
  // 3. a night mission HUD, the SR-71/KH-11 label and ability tips
  for (const li of [5, 11, 18]) { loadLevel(li, 4242); newGame(); g = __TD.G; UNL = unlockedAt(li); SCREEN = 'play'; frame(`night HUD M${li + 1}`); for (const h of UI.prev.filter(h => String(h.id).startsWith('ab_'))) frame(`night M${li + 1} hover ${h.id}`, () => { UI.hover = h; }); UI.hover = null; }
  // 4. a TR-1 pass over a bunched column: in-world labels must not pile up
  loadLevel(13, 4242); newGame(); g = __TD.G; SCREEN = 'play'; g.lives = 99;
  const ks = ['t72', 't80', 'bmp', 'btr70', 'brdm', 'shilka', 'sa13', 'grad', 't64', 'pt76'].filter(k => EDEF[k]);
  g.enemies = []; for (let i = 0; i < 14; i++) { const e = spawnEnemy(ks[i % ks.length], 0, 300 + i * 16); e.vis = true; }
  for (let i = 0; i < 30; i++) update(1 / 30); g.tr1T = 12; const e0 = g.enemies.find(e => e.alive); if (e0) camCentre(e0.x, e0.y);
  frame('TR-1 labels', null, { world: true });
  // 5. finale and credits at several moments
  for (const t of [1, 3, 5, 8, 12, 20]) { SCREEN = 'finale'; FIN.t = t; FIN.lt = performance.now(); frame(`finale t${t}`); }
  for (const t of [2, 10, 25, 45, 70, 100]) { SCREEN = 'credits'; FIN.ct = t; FIN.lt = performance.now(); frame(`credits t${t}`); }
  SCREEN = 'title';
  C.fillText = F0; window.panel = P0;
  return [...new Set(issues)];
}
