"""Felled-tree obstacles (ChatGPT review FG-09; stability plan pass 3, 21 Dec): a felled tree clears after its
lifetime with no combat engineers and at the same pace with two; two partisan groups felling at once do not stack
two trees on one stretch of road; a column on the obstacle keeps moving and speeds up when it clears."""
from scenlib import run

COMMON = r"""
  const F = [];
  const quiet = () => { G.spawnQ = []; };
  const fellNear = (x, y) => { const p = { x, y }; return pgFellTree(null, p, { call: 'TEST' }); };
  const down = () => (G.obst || []).filter(o => o.tree);
  const firstTree = () => { for (const P of PATHS) for (let d = 100; d < P.len - 100; d += 30) { const q = pathAt(P, d), f = fellTarget(q.x, q.y); if (f) return { q, f }; } return null; };
"""
SCEN = {
  'a felled tree clears after its lifetime, engineers or not': "() => {" + COMMON + r"""
    for (const ce of [0, 1, 2]) {
      S.setup(11); G.enemies = []; for (let i = 0; i < ce; i++) build(S.slot(0), 'ce');
      const w = firstTree(); if (!w) return ['no tree to fell']; if (!fellNear(w.f.t.x, w.f.t.y)) return ['tree would not fall'];
      let tDown = null, tGone = null; S.tick(FELL.life + 20, (s) => { quiet(); G.enemies = []; if (!tDown && down().length) tDown = s; if (tDown && !tGone && !down().length) { tGone = s; return true; } });
      if (!tDown) { F.push(ce + ' engineers: the tree never came down'); continue; }
      if (!tGone) F.push(ce + ' engineers: the tree was still across the road ' + Math.round(FELL.life + 20 - tDown) + ' s later');
      else if (Math.abs(tGone - tDown - FELL.life) > 3) F.push(ce + ' engineers: cleared after ' + Math.round(tGone - tDown) + ' s, not ' + FELL.life); }
    return F; }""",
  'two groups felling at once do not stack trees': "() => {" + COMMON + r"""
    S.setup(11); G.enemies = []; const w = firstTree(); if (!w) return ['no tree'];
    const a = fellNear(w.f.t.x, w.f.t.y), b = fellNear(w.f.t.x + 6, w.f.t.y + 6);
    S.tick(8, () => { quiet(); G.enemies = []; });
    const D = down(); for (let i = 0; i < D.length; i++) for (let j = i + 1; j < D.length; j++) if (Math.hypot(D[i].x - D[j].x, D[i].y - D[j].y) < 90) F.push('two felled trees ' + Math.round(Math.hypot(D[i].x - D[j].x, D[i].y - D[j].y)) + ' px apart');
    if (!D.length) F.push('no tree came down'); return F; }""",
  'a column on the obstacle keeps moving, then speeds up': "() => {" + COMMON + r"""
    S.setup(11); G.enemies = []; const w = firstTree(); if (!w) return ['no tree']; fellNear(w.f.t.x, w.f.t.y);
    S.tick(8, () => { quiet(); G.enemies = []; }); const o = down()[0]; if (!o) return ['no tree came down'];
    let best = null; PATHS.forEach((P, pi) => { for (let d = 0; d < P.len; d += 6) { const q = pathAt(P, d), dd = Math.hypot(q.x - o.x, q.y - o.y); if (!best || dd < best.dd) best = { pi, d, dd }; } });
    const e = spawnEnemy('bmp', best.pi, Math.max(0, best.d - 10)); const d0 = e.d;
    S.tick(6, quiet); const slowGo = e.d - d0; if (!(slowGo > 5)) F.push('stuck on the obstacle (' + slowGo.toFixed(1) + ' px in 6 s)');
    o.life = .05; S.tick(.2, quiet); const d1 = e.d; S.tick(3, quiet); const fast = (e.d - d1) / 3, slow = slowGo / 6;
    if (down().length) F.push('obstacle did not clear');
    if (!(fast > slow * 1.2)) F.push('no faster once clear (' + slow.toFixed(1) + ' then ' + fast.toFixed(1) + ' px/s)'); return F; }""",
}
run('tree_obstacles', SCEN)
