"""Sniper edge cases (ChatGPT review FG-04; stability plan pass 3, 21 Dec): displaced twice in a row, the hide
collapsing right after a search, one man left (either one), no hide on the map, and a Soviet sniper whose target
is killed or carried off mid-aim. Nothing may stick, throw or fire at a target that is gone."""
from scenlib import run

COMMON = r"""
  const F = [];
  const keep = () => { G.spawnQ = []; };
  const team = () => { S.setup(13); G.wave = 2; let s = null; S.tick(60, () => { keep(); s = (G.snipers || [])[0]; return s && s.st === 'hide'; }); return s; };
  const nearRoad = s => { let b = null; PATHS.forEach((P, pi) => { for (let d = 0; d < P.len; d += 10) { const q = pathAt(P, d), dd = Math.hypot(q.x - s.hide.x, q.y - s.hide.y); if (dd < SNIP.range - 40 && !BLD.blocks(s.hide.x, s.hide.y, q.x, q.y) && (!b || dd > b.dd)) b = { pi, d, dd }; } }); return b; };
"""
SCEN = {
  'displaced twice in a row': "() => {" + COMMON + r"""
    const s = team(); if (!s) return ['no team']; const r = nearRoad(s); G.enemies = []; const e = spawnEnemy('bmp', r.pi, r.d); e.spd = e.cs = 0;
    const h0 = s.hide; s.heat = SNIP.heat + 1; S.tick(1 / 30); const h1 = s.hide; s.heat = SNIP.heat + 1; S.tick(1 / 30);
    if (s.st !== 'move') F.push('not moving after the second search');
    S.tick(40, () => { keep(); e.spd = e.cs = 0; return s.st === 'hide'; });
    if (s.st !== 'hide') F.push('never settled after two displacements (' + s.st + ')');
    if (s.hide === h0) F.push('ended back in the first blown hide'); return F; }""",
  'hide collapses straight after a search': "() => {" + COMMON + r"""
    S.setup(13); G.wave = 2; const b = BLD.list().find(x => x.st !== 'rubble'); if (!b) return ['no building'];
    const h0 = snipHide; snipHide = () => ({ x: b.x, y: b.y + b.D + 6, b }); let s = null;
    try { S.tick(60, () => { keep(); s = (G.snipers || [])[0]; return s && s.st === 'hide'; }); } finally { snipHide = h0; }
    if (!s || s.st !== 'hide') return ['team never reached the building hide'];
    s.heat = SNIP.heat + 1; G.enemies = [spawnEnemy('bmp', 0, 10)]; S.tick(1 / 30); b.st = 'rubble'; S.tick(1 / 30);
    S.tick(40, () => { keep(); return s.st === 'hide'; });
    if (!G.snipers.includes(s) && snipLive(s).length) F.push('team dropped while men alive');
    if (G.snipers.includes(s) && s.st !== 'hide') F.push('team never settled again (' + s.st + ')');
    if (G.snipers.includes(s) && s.hide.b === b) F.push('settled in the rubble'); return F; }""",
  'one man left: either one still shoots': "() => {" + COMMON + r"""
    for (const dead of ['spotter', 'shooter']) {
      const s = team(); if (!s) return ['no team']; const r = nearRoad(s); const m = s.men.find(x => dead === 'spotter' ? x.spotter : !x.spotter); m.alive = false;
      G.enemies = []; const e = spawnEnemy('inf', r.pi, r.d); e.spd = e.cs = 0; e.svd = false; s.cd = 0; s.heat = 0;
      S.tick(6, () => { keep(); e.spd = e.cs = 0; return !e.alive; });
      if (e.alive) F.push('with the ' + dead + ' dead the survivor never fired');
      if (dead === 'spotter' && Math.abs(s.cd - SNIP.rate) > .5 && s.cd > 0 && e.alive) F.push('wrong fire rate without a spotter'); }
    return F; }""",
  'no hide on the map: no team, no errors, a later retry': "() => {" + COMMON + r"""
    S.setup(13); G.wave = 2; const h0 = snipHide; let n = 0; snipHide = () => { n++; return null; };
    try { S.tick(45, keep); } finally { snipHide = h0; }
    if ((G.snipers || []).length || G.air.some(a => a.snip)) F.push('a team appeared with no hide');
    if (n < 2 || n > 4) F.push(n + ' searches in 45 s (expected one every 20 s)'); return F; }""",
  'Soviet sniper: target killed or carried off mid-aim': "() => {" + COMMON + r"""
    S.setup(13); GAR.reach = 0; /* a squad in the open: a garrisoned one is behind its house wall */ G.wave = 2; G.enemies = []; G.svdC = SNIP.svdEvery - 1; const sv = spawnEnemy('inf', 0, 20); if (!sv.svd) return ['no Soviet sniper made'];
    const t = build(S.slot(2), 'trench'); S.tick(1); const so = t.soldiers.find(o => o.alive); sv.x = so.x + 150; sv.y = so.y; sv.svdCd = 0;
    G.towers.forEach(tw => { if (tw !== t) tw.soldiers.forEach(o => { o.alive = false; o.deadT = 1e9; }); });
    for (let k = 0; k < 30 * 6 && !sv.svdSet; k++) { updSVD(sv, 1 / 30); TIMERS.length = 0; } if (!sv.svdSet) return ['sniper did not settle (' + svdTargets().length + ' targets)'];
    for (const o of t.soldiers) { o.alive = false; o.deadT = 1e9; } t.st = Object.assign({}, t.st, { respawn: 1e9 });
    const k0 = G.svdKills || 0, s0 = G.svdShots || 0;
    for (let k = 0; k < 30 * 12; k++) { updSVD(sv, 1 / 30); TIMERS.length = 0; }
    if ((G.svdShots || 0) > s0) F.push('fired at men already dead');
    if (sv.svdSet > 0) F.push('still settled 12 s after his targets were gone');
    sv.svdCd = 0; updSVD(sv, 1 / 30); if (sv.svdSet) F.push('settled again with no target in reach: ' + JSON.stringify(svdTargets().map(T => [T.k, Math.round(Math.hypot(T.u.x - sv.x, T.u.y - sv.y)), T.u.alive]))); return F; }""",
}
run('sniper_edges', SCEN)
