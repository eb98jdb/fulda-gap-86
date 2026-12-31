(args) => {
  const [li, seed, skill] = args; // skill: 1 = decent, 0.6 = sloppy
  let s = seed; Math.random = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const T = __TD; T.loadLevel(li); T.newGame(); const G = () => T.G; if (window.__LIVES) G().lives = window.__LIVES;
  const S = T.SLOTS, P = T.PATHS, U = T.UNL;
  const samples = []; for (const p of P) for (let d = 0; d < p.len; d += 20) samples.push(pathAt(p, d));
  const cov = S.map(sl => samples.filter(q => Math.hypot(q.x - sl[0], q.y - sl[1]) < 230).length);
  // spread positions so every road gets covered: interleave each road's best slots
  const per = P.map(p => { const sm = []; for (let d = 0; d < p.len; d += 20) sm.push(pathAt(p, d)); return S.map((sl, i) => [i, sm.filter(q => Math.hypot(q.x - sl[0], q.y - sl[1]) < 230).length + cov[i] * .15]).sort((a, b) => b[1] - a[1]).map(x => x[0]); });
  const order = []; for (let k = 0; order.length < S.length && k < S.length; k++) for (const L of per) { const i = L[k]; if (i !== undefined && !order.includes(i)) order.push(i); }
  const types = ['trench', 'th', 'arty', 'aa', 'ce', 'dz'].filter(t => U.towers.has(t));
  const plan = []; // build sequence
  const seq = ['trench', 'th', 'arty', 'trench', 'th', 'aa', 'arty', 'th', 'dz', 'th', 'ce', 'trench', 'aa', 'th', 'arty', 'ce', 'trench', 'th', 'aa', 'arty'];
  for (const t of seq) if (types.includes(t)) plan.push(t);
  /* controlled partisan trials (build 124): both arms build the DZ fourth; __GBEARLY sends only a Green Beret, as soon as it can, and replaces him; __NOGB sends nobody */
  const AB = window.__GBEARLY || window.__NOGB; if (AB) { const i = plan.indexOf('dz'); if (i > 3) { plan.splice(i, 1); plan.splice(3, 0, 'dz'); } }
  // specialisations alternate between A and B by build order, so both branches get exercised
  /* window.__HEAVY = 1 (soak4.py's JS argument): the heavy third choice (07zza_heavy.js) wherever the mission has it */
  const brFor = t => window.__HEAVY && U.branches.has(t.type + 'C') && (window.__HEAVY === 1 || window.__HEAVY === t.type) ? 'C' : (t.num || 1) % 2 ? 'A' : 'B';
  let bi = 0, oi = 0;
  const dt = 1 / 30; let step = 0, started = false;
  let lostSeen = 0;
  function ai() {
    const g = G();
    // a destroyed position gets rebuilt, like a player would
    if ((g.lostTowers || 0) > lostSeen) { for (let k = lostSeen; k < g.lostTowers; k++) plan.push(types.includes('th') ? 'th' : 'trench'); lostSeen = g.lostTowers; oi = 0; }
    /* window.__SUP = 'ammo,cp' : build these support units (07zze_support.js) once six positions stand, on the free site that helps most, saving up for them */
    const bestSite = k => S.map((sl, i) => [i, g.hot?.[i] || g.towers.some(t => t.slot === i) ? -1 : g.towers.filter(o => supHelps(k, o) && supInReach(k, sl[0], sl[1], o)).length + order.slice(oi, oi + 9).filter(j => j !== i && Math.hypot(S[j][0] - sl[0], S[j][1] - sl[1]) < 250).length * .7 - cov[i] * .001]).sort((a, b) => b[1] - a[1])[0][0];
    if (window.__SUP && g.towers.length >= 6 && g.wave >= 3) {
      const k = window.__SUP.split(',').find(k => U.towers.has(k) && !g.towers.some(t => t.type === k));
      if (k) { if (g.supply < TDEF[k].cost) return calls(g); if (T.build(bestSite(k), k)) (window.__supAt = window.__supAt || []).push(k + ':' + g.wave); }
    }
    /* window.__GIFT = '-' or 'ammo': at wave 6 every game is given 650 supply; the second kind must spend its price on that unit, the first spends it as it likes */
    if (window.__GIFT && g.wave >= 6 && !window.__gave) { window.__gave = 1; g.supply += 650; for (const k of window.__GIFT.split(',')) if (k !== '-') { g.supply = Math.max(g.supply, TDEF[k].cost); if (T.build(bestSite(k), k)) (window.__supAt = window.__supAt || []).push(k + ':' + g.wave); } }
    /* window.__DZMEN = 1: a Drop Zone that stands gets its men before anything else is bought. The usual bot only sends them from spare money, which it seldom has, so two in three of its Drop Zones never send anybody (29 Dec) */
    if (window.__DZMEN) for (const dz of g.towers.filter(t => t.type === 'dz')) for (const k of (feat('sas') && window.__SAS ? ['sas', 'fo', 'fac', 'gb'] : ['fo', 'fac', 'gb']).slice(0, dz.level)) { if ((g.ops || []).some(o => o.alive && o.home === dz && o.kind === k)) continue; try { if (!recruitOp(dz, k) && g.supply < 150) return calls(g); } catch (e) { } }
    // alternate: build next if we have fewer than 3 towers per 2 upgrades
    for (let k = 0; k < 4; k++) {
      const nUp = g.towers.reduce((a, t) => a + t.level - 1, 0);
      const wantBuild = bi < plan.length && (g.towers.length < 3 || nUp >= g.towers.length * 1.6 * skill || g.towers.length < 2 + g.wave * .5);
      if (wantBuild) { const type = plan[bi]; while (oi < order.length && (T.G.hot?.[order[oi]] || T.G.towers.some(t => t.slot === order[oi]))) oi++; if (oi >= order.length) { bi = plan.length; continue; } if (T.build(order[oi], type)) { bi++; oi++; continue; } break; }
      const cand = g.towers.filter(t => t.level < U.maxLv && !(t.type === 'dz' && t.level >= 3) && !(t.level === 3 && t.type !== 'dz' && !U.branches.has(t.type + brFor(t)))).sort((a, b) => window.__SPEC ? b.level - a.level : a.level - b.level)[0];   /* window.__SPEC = 1: finish one position before starting the next, so the specialisations really get played */
      if (!cand) { if (bi < plan.length) { const type = plan[bi]; while (oi < order.length && (T.G.hot?.[order[oi]] || T.G.towers.some(t => t.slot === order[oi]))) oi++; if (oi < order.length && T.build(order[oi], type)) { bi++; oi++; continue; } } break; }
      if (T.upgrade(cand, cand.level === 3 && cand.type !== 'dz' ? brFor(cand) : cand.branch)) continue; break;
    }
    // Special Forces: an observer first (he also calls the navy), then the air controller, then a Green Beret
    if (window.__GBEARLY) for (const dz of g.towers.filter(t => t.type === 'dz')) { if (g.supply >= 150 && !(g.ops || []).some(o => o.alive && o.home === dz && o.kind === 'gb')) try { recruitOp(dz, 'gb'); } catch (e) { } }
    if (!AB) for (const [di, dz] of g.towers.filter(t => t.type === 'dz').entries()) for (const k of (di % 2 && !window.__GBALL ? ['fo', 'fac', 'gb'] : ['gb', 'fo', 'fac']).concat(feat('sas') ? 'sas' : [])) {   /* build 123: every other DZ sends a Green Beret first, so partisans get played; window.__GBALL = true makes every DZ do it */ if (g.supply < 240 || g.towers.length < 7) break; try { if (!(g.ops || []).some(o => o.alive && o.home === dz && o.kind === k)) recruitOp(dz, k); } catch (e) { } }
    // call-in upgrades once the line is built: no nuclear release (F-111 level 3) and no SADM (mines level 3)
    if (g.wave >= 3 && g.towers.length >= 7) for (const id of ['a10', 'para', 'f111', 'mines', 'therm', 'sat']) { if (!U.abil.has(id)) continue; const L = g.abilLv[id], cap = id === 'f111' || id === 'mines' ? 2 : 3; if (L >= cap || L >= abMax(id)) continue; const c = ABIL_LV[id].cost[L - 1]; if (g.supply > c + 260) { try { upgradeAbil(id); } catch (e) { } } }
    calls(g);
  }
  function calls(g) {
    if (Math.random() > skill) return;
    const en = g.enemies.filter(e => !e.air && e.alive);
    const has = id => U.abil.has(id) && g.abil[id] <= 0;
    if (has('a10')) { const tg = en.filter(e => e.arm >= 2).sort((a, b) => b.d - a.d)[0]; if (tg) T.cast('a10', tg.x, tg.y); }
    if (has('apache')) { const tg = en.filter(e => e.arm >= 2).sort((a, b) => b.d - a.d)[0]; if (tg) { const q = pathAt(tg.P, Math.min(tg.P.len, tg.d + 120)); T.cast('apache', q.x + 60, q.y + 40); } }
    if (has('f111') && en.length) { let best = null, bn = 0; for (const e of en) { const n = en.filter(o => Math.hypot(o.x - e.x, o.y - e.y) < 85).reduce((a, o) => a + o.arm + 1, 0); if (n > bn) { bn = n; best = e; } } if (best && bn >= 6) T.cast('f111', best.x, best.y); }
    if (has('mines')) { const tg = en.filter(e => e.arm >= 1).sort((a, b) => b.d - a.d)[0]; if (tg) { const q = pathAt(tg.P, Math.min(tg.P.len - 10, tg.d + 70)); T.cast('mines', q.x, q.y); } }
    if (has('para') && en.length >= 6) { const tg = en.sort((a, b) => b.d - a.d)[0]; const q = pathAt(tg.P, Math.min(tg.P.len - 10, tg.d + 140)); T.cast('para', q.x, q.y); }
    if (has('therm') && en.length >= 8) T.cast('therm');
    if (has('sat') && en.length >= 8 && feat('fow')) T.cast('sat');
  }
  const log = []; let pgMax = 0;
  let lw = 0;
  while (step < 30 * 60 * 30) {
    step++;
    if (step % 15 === 0) ai();
    if (!started && step > 30 * 10) { T.startWave(); started = true; }
    if (started && G().countdown !== null && G().countdown < 22 - 8 * skill) T.startWave(); // impatient players call early
    T.update(dt);
    if (step % 30 === 0) for (const o of G().ops || []) if (o.kind === 'gb' && o.alive) pgMax = Math.max(pgMax, (o.partisans || []).filter(p => p.alive).length);
    if (G().wave !== lw) { lw = G().wave; log.push(G().lives); }
    if (T.screen !== 'play') break;
  }
  const g = G();
  return { gb: (g.opN || {}).gb || 0, pg: pgMax, pgk: (g.ops || []).filter(o => o.kind === 'gb').map(o => o.pg).join(','), li: li + 1, lost: g.lostTowers || 0, end: T.screen, wave: g.wave + '/' + T.WAVES.length, lives: g.lives, livesByWave: log.join(' '), sup: Math.floor(g.supply), towers: g.towers.map(t => t.type.slice(0, 2) + t.level + (t.branch || '')).join(' '), t: Math.round(g.t), br: Object.entries((g.breaches||[]).reduce((m,b)=>{const k=b.split('@')[0]; m[k]=(m[k]||0)+1; return m;},{})).map(x=>x.join(':')).join(' ') };
}
