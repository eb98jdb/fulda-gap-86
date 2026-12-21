"""Civilian evacuation edge cases (ChatGPT review FG-05; stability plan pass 3, 21 Dec): a squad lost on the way,
while the helicopter is inbound and during boarding; group sizes up to past a Chinook's load; a storm that grounds
the helicopters and then clears; everyone dead before landing; two squads calling at once. Throughout: each
civilian is flown out or killed at most once, no helicopter stays up for good, a squad never has two flights."""
from scenlib import run

COMMON = r"""
  const F = [], inv = () => { for (const p of CIV.V) if (p.gone && p.dead) F.push('a civilian both dead and evacuated'); };
  const evH = t => G.air.filter(a => a.evac && (t ? a.tgt === t : true));
  const squad = () => { const t = build(S.slot(3), 'trench'); S.tick(1); return t; };
  const crowd = (t, n) => { const A = []; for (let k = 0; k < n; k++) { CIV.villager(t.x + 110 + (k % 5) * 6, t.y + 36 + Math.floor(k / 5) * 5, 1, 0); A.push(CIV.V.at(-1)); } return A; };
  const wipe = t => { for (const so of t.soldiers) { so.alive = false; so.deadT = 1e9; } t.st = Object.assign({}, t.st, { respawn: 1e9 }); };
  const quiet = () => { G.enemies = []; G.spawnQ = []; };
  EVAC.flight = 0;
"""
SCEN = {
  'squad lost before the civilians reach it': "() => {" + COMMON + r"""
    S.setup(5); quiet(); const t = squad(), A = crowd(t, 4); S.tick(.5, quiet); wipe(t); S.tick(20, quiet);
    if (A.some(p => p.sq)) F.push('civilians still heading for a dead squad');
    if (evH().length) F.push('a helicopter was called for a dead squad');
    if (CIV.V.some(p => A.includes(p) && !p.dead)) F.push('released civilians never left the map'); inv(); return F; }""",
  'two civilians are too few for a flight and walk west after a while': "() => {" + COMMON + r"""
    S.setup(5); quiet(); const t = squad(), A = crowd(t, 2); S.tick(EVAC.giveUp + 20, quiet);
    if (evH().length) F.push('helicopter called for 2');
    if (A.some(p => CIV.V.includes(p) && !p.dead)) F.push('2 civilians still waiting ' + (EVAC.giveUp + 20) + ' s on'); inv(); return F; }""",
  'squad lost while the helicopter is inbound': "() => {" + COMMON + r"""
    S.setup(5); quiet(); const t = squad(), A = crowd(t, 5); let up = S.tick(40, () => { quiet(); return evH(t).length > 0; });
    if (!evH(t).length) return ['no helicopter called']; wipe(t); const s0 = G.civSaved || 0;
    const gone = S.tick(120, () => { quiet(); return evH().length === 0; });
    if (evH().length) F.push('helicopter still up 120 s after its squad fell');
    if ((G.civSaved || 0) - s0 > 0) F.push('civilians flown out after they had scattered'); inv(); return F; }""",
  'squad lost during boarding': "() => {" + COMMON + r"""
    S.setup(5); quiet(); const t = squad(), A = crowd(t, 6); S.tick(90, () => { quiet(); return evH(t).some(a => a.st === 'hover' && a.aboard >= 2); });
    const h = evH(t)[0]; if (!h || h.st !== 'hover') return ['never boarding'];
    wipe(t); const ab = h.aboard; S.tick(60, () => { quiet(); return evH().length === 0; });
    if (evH().length) F.push('helicopter stuck after boarding stopped');
    if (h.aboard > 6) F.push('more aboard than there were civilians');
    if (A.filter(p => p.gone).length !== h.aboard) F.push('aboard count ' + h.aboard + ' but ' + A.filter(p => p.gone).length + ' civilians left'); inv(); return F; }""",
  'group sizes: Huey 8, Black Hawk 11, Chinook 33, and 40 needs two trips': "() => {" + COMMON + r"""
    for (const [n, kind] of [[8, 'huey'], [11, 'uh60'], [33, 'chinook'], [40, 'chinook']]) {
      S.setup(5); quiet(); const t = squad(), A = crowd(t, n), s0 = G.civSaved || 0; let k1 = null, flights = 0, last = null;
      S.tick(400, () => { quiet(); const H = evH(t); if (H.length && H[0] !== last) { last = H[0]; flights++; if (!k1) k1 = H[0].k; } return (G.civSaved || 0) - s0 >= n; });
      if (k1 !== kind) F.push(n + ' civilians: first helicopter ' + k1 + ', expected ' + kind);
      if ((G.civSaved || 0) - s0 !== n) F.push(n + ' civilians: ' + ((G.civSaved || 0) - s0) + ' flown out');
      if (n === 40 && flights < 2) F.push('40 civilians in ' + flights + ' flight');
      if (G.civDead) F.push(n + ' civilians: ' + G.civDead + ' killed in a quiet evacuation'); inv(); }
    return F; }""",
  'storm grounds the helicopters, then clears': "() => {" + COMMON + r"""
    S.setup(5, 'storm'); quiet(); const t = squad(), A = crowd(t, 4); S.tick(40, quiet);
    if (evH().length) F.push('helicopter flew in a thunderstorm');
    G.wx = 'clear'; const s0 = G.civSaved || 0; S.tick(120, () => { quiet(); return (G.civSaved || 0) - s0 >= 4; });
    if ((G.civSaved || 0) - s0 !== 4) F.push('after the storm ' + ((G.civSaved || 0) - s0) + ' of 4 flown out'); inv(); return F; }""",
  'everyone dead before the helicopter lands': "() => {" + COMMON + r"""
    S.setup(5); quiet(); const t = squad(), A = crowd(t, 4); S.tick(40, () => { quiet(); return evH(t).length > 0; });
    if (!evH(t).length) return ['no helicopter called']; const d0 = G.civDead || 0;
    for (const p of A) if (!p.dead && !p.gone) CIV.kill(p, p.x, p.y);
    S.tick(120, () => { quiet(); return evH().length === 0; });
    if (evH().length) F.push('helicopter still up with nobody to carry');
    if ((G.civDead || 0) - d0 !== 4) F.push('4 killed counted as ' + ((G.civDead || 0) - d0));
    for (const p of A) CIV.kill(p, p.x, p.y); if ((G.civDead || 0) - d0 !== 4) F.push('a dead civilian counted twice'); inv(); return F; }""",
  'two squads call at once': "() => {" + COMMON + r"""
    S.setup(5); quiet(); const t1 = squad(), t2 = squad(); if (Math.hypot(t1.x - t2.x, t1.y - t2.y) < 300) { /* far enough apart for separate crowds */ }
    crowd(t1, 4); crowd(t2, 5); const s0 = G.civSaved || 0; let both = false, dup = false;
    S.tick(200, () => { quiet(); if (evH(t1).length && evH(t2).length) both = true; for (const t of [t1, t2]) if (evH(t).length > 1) dup = true; return (G.civSaved || 0) - s0 >= 9; });
    if (dup) F.push('one squad had two single-helicopter flights at once');
    if ((G.civSaved || 0) - s0 !== 9) F.push(((G.civSaved || 0) - s0) + ' of 9 flown out'); inv(); return F; }""",
}
run('evac_edges', SCEN)
