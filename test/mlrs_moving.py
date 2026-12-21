"""MLRS against moving targets (ChatGPT review FG-08; stability plan pass 3, 21 Dec): a moving mixed column, the
first target killed while a Full Ripple's second target lives, a Full Ripple with only one small target, and how
many rockets land with no enemy in reach. Every salvo must finish and reload; nothing may aim at NaN."""
from scenlib import run

COMMON = r"""
  const F = [];
  let best = null; const lv = 28;
  const mk = (lvl) => { S.setup(lv); G.enemies = []; G.spawnQ = []; best = null;
    SLOTS.forEach((s, i) => PATHS.forEach((p, pi) => { for (let d = 0; d < p.len; d += 10) { const q = pathAt(p, d), dd = Math.hypot(q.x - s[0], q.y - s[1]); if (dd > 120 && dd < 220 && (!best || d > best.d)) best = { i, pi, d, dd }; } }));
    const t = build(best.i, 'arty'); for (let L = 1; L < lvl; L++) upgrade(t, L === 3 ? 'B' : t.branch); return t; };
  let hits = 0, empty = 0; const i0 = mlrsImpact;
  mlrsImpact = function (p) { const near = G.enemies.some(e => e.alive && !e.air && Math.hypot(e.x - p.x, e.y - p.y) < (MLRS.plans[p.ty] || {}).splash || 40); near ? hits++ : empty++; if (!isFinite(p.x) || !isFinite(p.y)) F.push('rocket at NaN'); return i0.apply(this, arguments); };
  const done = () => { mlrsImpact = i0; };
"""
SCEN = {
  'moving mixed column: salvos finish, most rockets find something': "() => {" + COMMON + r"""
    try { const t = mk(4); const K = ['bmp', 'inf', 'inf', 't72', 'btr70', 'inf', 'bmp', 'inf'];
      K.forEach((k, i) => spawnEnemy(k, best.pi, Math.max(0, best.d - 260 - i * 18)));
      let salvos = 0, inS = false, stuckS = 0;
      S.tick(60, () => { G.spawnQ = []; if (t.salvo && !inS) salvos++; inS = !!t.salvo; stuckS = t.salvo ? stuckS + 1 / 30 : 0; if (stuckS > 12) F.push('salvo never finished'); return !G.enemies.some(e => e.alive) || stuckS > 12; });
      if (!salvos) F.push('no salvo at a moving column');
      if (hits + empty && empty / (hits + empty) > .5) F.push(empty + ' of ' + (hits + empty) + ' rockets landed with nothing in reach');
    } finally { done(); } return F; }""",
  'Full Ripple: first target dies, the second still gets its share': "() => {" + COMMON + r"""
    try { const t = mk(5); const a = spawnEnemy('t72', best.pi, Math.max(0, best.d - 40)), b = spawnEnemy('t72', best.pi, Math.max(0, best.d - 150));
      for (const e of [a, b]) { e.spd = e.cs = 0; e.max = e.hp = 300; }
      let sv = null; S.tick(10, () => { G.spawnQ = []; a.spd = a.cs = b.spd = b.cs = 0; if (t.salvo && !sv) { sv = t.salvo; hurt(a, a.hp + 1, 'AT'); } return sv && !t.salvo; });
      if (!sv) return ['no salvo'];
      if (t.salvo) F.push('salvo still running 10 s on');
      S.tick(3, () => { G.spawnQ = []; b.spd = b.cs = 0; });   /* the last rockets are still in the air */
      if (b.alive && b.hp >= 300) F.push('second target untouched after the first died (N ' + sv.N + ', n1 ' + sv.n1 + ', second ' + !!sv.second + ', b at ' + Math.round(Math.hypot(a.x - b.x, a.y - b.y)) + ')');
    } finally { done(); } return F; }""",
  'Full Ripple with one small target: a small salvo, a short reload, no phantom second target': "() => {" + COMMON + r"""
    try { const t = mk(5); const e = spawnEnemy('inf', best.pi, Math.max(0, best.d - 40)); e.spd = e.cs = 0; e.svd = false;
      let sv = null, cd = 0; S.tick(10, () => { G.spawnQ = []; e.spd = e.cs = 0; if (t.salvo && !sv) sv = t.salvo; if (sv && !t.salvo) { cd = t.cd; return true; } });
      if (!sv) return ['no salvo'];
      if (sv.N > 2) F.push(sv.N + ' rockets at one rifleman');
      if (sv.second) F.push('a second target with nothing else in range');
      if (!(cd < t.st.reload * .5)) F.push('reload ' + cd.toFixed(1) + ' s after ' + sv.N + ' rockets');
    } finally { done(); } return F; }""",
}
run('mlrs_moving', SCEN)
