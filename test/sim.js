(plan) => {
  const T = __TD; T.newGame(); const G = () => T.G;
  const log = []; let step = 0, ai = 0; const dt = 1 / 30;
  const PLAN = plan;
  let pi = 0;
  const twAt = i => G().towers.find(t => t.slot === i);
  function doAI() {
    // purchases in order
    while (pi < PLAN.length) {
      const [slot, type, br] = PLAN[pi];
      const t = twAt(slot);
      if (!t) { if (T.build(slot, type)) { pi++; continue; } break; }
      if (t.level >= 5) { pi++; continue; }
      const b = t.level === 3 ? br : t.branch;
      if (t.level === 3 && !br) { pi++; continue; } // stop at L3 for this entry
      if (T.upgrade(t, b)) { if ((t.level >= 3 && !br) || (br && t.level >= (PLAN[pi][3] || 4))) pi++; continue; }
      break;
    }
    const g = G(), en = g.enemies.filter(e => !e.air);
    if (g.abil.a10 <= 0) { const tg = en.filter(e => e.arm >= 2).sort((a, b) => b.d - a.d)[0]; if (tg && tg.d > 150) T.cast('a10', tg.x, tg.y); }
    if (g.abil.f111 <= 0 && en.length) { let best = null, bn = 0; for (const e of en) { const n = en.filter(o => Math.hypot(o.x - e.x, o.y - e.y) < 85).reduce((s, o) => s + o.arm + 1, 0); if (n > bn) { bn = n; best = e; } } if (best && bn >= 6) T.cast('f111', best.x, best.y); }
    if (g.abil.para <= 0 && en.filter(e => e.arm <= 2).length >= 4) T.cast('para', 910, 513);
    if (g.abil.mines <= 0 && g.mines.length < 6 && en.some(e => e.arm >= 1)) T.cast('mines', 910, 513);
  }
  let lastWave = 0, started = false;
  while (step < 30 * 60 * 25) {
    step++;
    if (step % 15 === 0) doAI();
    if (!started && step > 30 * 8) { T.startWave(); started = true; }
    T.update(dt);
    const g = G();
    if (g.wave !== lastWave) { if (lastWave) log.push({ wave: lastWave, wx: g.forecast[lastWave-1], lives: g.lives, br: (g.breaches||[]).filter(b=>b.endsWith('@'+lastWave)).join(','), supply: Math.floor(g.supply), towers: g.towers.map(t => t.type + t.level + (t.branch || '')).join(' ') }); lastWave = g.wave; }
    if (T.screen !== 'play') break;
  }
  const g = G();
  log.push({ wave: g.wave, lives: g.lives, supply: Math.floor(g.supply), end: T.screen, br: (g.breaches||[]).filter(b=>b.endsWith('@'+g.wave)).join(','), time: Math.round(g.t), kills: g.kills, bossLeft: g.bossLeft, towers: g.towers.map(t => t.slot + ':' + t.type + t.level + (t.branch || '')).join(' ') });
  return log;
}
