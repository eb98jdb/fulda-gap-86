(args) => {
  /* A test player that plays like a person (James, 29 Dec: job 1 of the big plan). Same call and same answer as auto.js, so
     test/soak4.py runs either: FG_PLAYER=person. The third argument is who is playing:
       0         nobody: buys nothing and calls nothing, to show what a mission does by itself
       under .5  a beginner: spends as he earns on whatever looks nice, sites it badly, seldom thinks of his call-ins
       under .9  a steady player: buys what the last wave showed he lacks, reacts in a couple of seconds, saves for nothing
       from .9   an expert: reads the next wave, saves for the thing worth having, uses everything the mission gives him
     All three choose with the same yardstick, what a purchase adds to the damage he can do on each road to each kind of enemy
     against what is coming; they differ in what they know, how sure their hand is and whether they can wait. window.__W
     overrides the expert's weights: test/person_tune.py searches for better ones and prints the set to put in W below. */
  const [li, seed, who] = args; let s = seed; Math.random = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  let q = seed * 7919 + 13; const rnd = () => { q = (q * 48271) % 2147483647; return q / 2147483647; };   // his own dice: the battle's stay the battle's
  const T = __TD; T.loadLevel(li); T.newGame(); const G = () => T.G, U = T.UNL, S = T.SLOTS, P = T.PATHS;
  for (const k of String(window.__BAN || '').split(',')) for (const c of ['towers', 'branches', 'abil', 'feat']) U[c].delete(k);   // window.__BAN = 'thC,ammo,dz': plays without these, to learn what they are worth
  const W = Object.assign({ air: 1.3, heavy: 1.1, block: .5, ce: .5, dz: 1, call: 1, sup: 1, up: 1, wait: .7, grow: 1.15, early: 1 }, who >= .9 ? window.__W : {});
  const K = who < .5 ? { noise: 1.6, think: 4, wait: 0, call: .25, aim: 45, know: 0, fix: .3 } : who < .9 ? { noise: .5, think: 2, wait: 0, call: .6, aim: 25, know: 0, fix: .7 } : { noise: .05, think: 1, wait: W.wait, call: 1, aim: 8, know: 1, fix: 1 };
  const cls = e => e.air ? 3 : e.arm >= 3 ? 2 : e.arm >= 2 ? 1 : 0, WT = 40;   // soft, medium, heavy, air; seconds a position fires in a wave
  let pts, memo; const learn = () => { memo = {}; pts = P.map(p => { const o = []; for (let d = 0; d < p.len; d += 20) { const k = pathAt(p, d); o.push([k.x, k.y]); } return o; }); }; learn();   // again when the sappers open a new road
  const cover = (x, y, r) => { const k = x + ',' + y + ',' + r; return memo[k] || (memo[k] = pts.map(L => { let n = 0; for (const [a, b] of L) if (a > 20 && a < WW - 20 && Math.hypot(a - x, b - y) < r) n++; return n * 20 / (n * 20 + 160); })); };
  /* damage a wave to each kind of enemy where every shot has a target */
  const power = {}, pw = (ty, lv, br) => { const k = ty + lv + (br || ''); if (power[k]) return power[k]; const M = towerMetrics(ty, lv, br), st = towerStats(ty, lv, br); let v = [0, 0, 0, 0]; const add = (row, d, m = [1, 1, 1]) => { for (let i = 0; i < 3; i++) v[i] += (i ? ARMOUR[row][i + 1] : (ARMOUR[row][0] + ARMOUR[row][1]) / 2) * d * m[i]; };
    if (ty === 'trench') { const at = st.milan ? st.milan.dmg / st.milan.cd : 0; add('SA', M.dps - at); add('AT', at); } else if (ty === 'arty') { if (st.lance) add('ARTY', M.dps, [6, 4, 3]); else add('ARTY', M.dps, [3, 1.7, 1.3]); }
    else if (ty === 'th') { add(st.bradley ? 'AP' : 'AT', M.dps); if (st.bradley) v[3] = M.dps * .6; } else if (ty === 'aa') { v[3] = M.dps; if (!st.stinger && !st.hawk) add('SA', M.dps * .5); }
    else if (ty === 'ce') { if (st.crater) add('HE', st.crater.dmg / st.crater.cd, [3, 1.5, 1]); if (st.mines) add('AT', st.mines.dmg / st.mines.cd, [.2, 1, 1]); if (st.viper) add('HE', st.viper.dmg / 60, [4, 2, 1.5]); }
    return power[k] = v.map(x => x * WT); };
  const rng = (ty, lv, br) => ty === 'trench' ? (towerStats(ty, lv, br).milan || towerStats(ty, lv, br).m60 || { range: 130 }).range : ty === 'ce' ? towerStats(ty, lv, br).range : towerRange(ty, lv, br);
  const can = (L) => { const C = P.map(() => [0, 0, 0, 0]); for (const t of L) if (!isSup(t) && t.type !== 'dz') { const v = pw(t.type, t.level, t.branch), c = cover(t.x, t.y, rng(t.type, t.level, t.branch)); for (let p = 0; p < P.length; p++) for (let i = 0; i < 4; i++) C[p][i] += v[i] * c[p]; } return C; };
  /* what is coming: the next wave if he reads it, otherwise the last one he saw, a little bigger */
  const need = g => { const D = P.map(() => [0, 0, 0, 0]), w = g.wave + (K.know ? 0 : -1), hp = (LVLHP[li] || 1); let any = 0;
    for (const [j, f] of K.know ? [[w, 1], [w + 1, .5]] : [[w, 1]]) for (const x of T.WAVES[clamp(j, 0, T.WAVES.length - 1)] || []) { const E = EDEF[x[1]]; if (!E) continue; any = 1; D[(x[4] || 0) % P.length][cls(E)] += E.hp * x[2] * hp * f; }
    for (const r of D) { for (let i = 0; i < 4; i++) r[i] = r[i] * W.grow + 150 * hp * (i === 3 ? (U.enemies.has('hind') ? 1 : 0) : i === 2 ? (U.enemies.has('t72') ? 1 : 0) : 1); } return D; };
  const pri = [1, 1, W.heavy, W.air], worth = (C, D) => { let u = 0; for (let p = 0; p < P.length; p++) for (let i = 0; i < 4; i++) u += pri[i] * D[p][i] * C[p][i] / (C[p][i] + D[p][i] + 1); return u; };
  const nearRoad = S.map(q => Math.min(...P.map(p => nearestOnPath(p, q[0], q[1]).d)));
  const near = (g, x, y, r) => g.towers.filter(t => dist(t.x, t.y, x, y) < r);
  let late = 0;   // seconds without a purchase
  function options(g) {
    if (pts.length !== P.length) learn();
    const C = can(g.towers), D = need(g), u0 = worth(C, D), out = [], gain = (dC) => worth(C.map((r, p) => r.map((v, i) => v + dC[p][i])), D) - u0;
    const vec = (ty, lv, br, x, y, k = 1) => { const v = pw(ty, lv, br), c = cover(x, y, rng(ty, lv, br)); return P.map((_, p) => v.map(a => a * c[p] * k)); }, all = v => P.map(() => v), put = (v, cost, fn, name) => { if (v > 0 && cost) out.push({ r: v / cost * Math.max(.05, 1 + (rnd() * 2 - 1) * K.noise), cost, fn, name }); };
    /* helping others: a share of what the positions in reach can do */
    const helped = (x, y, r, k, f = () => true) => { const N = can(near(g, x, y, r).filter(f)); return N.map(R => R.map(v => v * k)); };
    const free = S.map((_, i) => i).filter(i => !slotTower(i) && !(g.hot && g.hot[i])); const n = ty => g.towers.filter(t => t.type === ty).length;
    for (const ty of ['trench', 'arty', 'th', 'aa', 'ce']) { if (!U.towers.has(ty)) continue; let b = null, bv = 0;
      for (const i of free) { if (ty === 'trench' && nearRoad[i] > 100) continue; const [x, y] = S[i]; let v = gain(vec(ty, 1, null, x, y)); if (ty === 'trench') v += gain(helped(x, y, 230, .3 * W.block / (1 + near(g, x, y, 200).filter(t => t.type === 'trench').length))) + u0 * .0; if (ty === 'ce') v += gain(helped(x, y, 230, .3 * W.ce / (1 + 2 * near(g, x, y, 260).filter(t => t.type === 'ce').length), t => t.type !== 'ce'));
        v *= 1 + (rnd() - .5) * K.noise; if (v > bv) { bv = v; b = i; } }
      if (b !== null) put(bv, towerCost(ty, 1), () => T.build(b, ty), 'build ' + ty); }
    if (U.towers.has('dz') && free.length && n('dz') < 2) { const v = gain(all([420, 260, 170, 0].map(a => a * W.dz / P.length))) / (1 + n('dz') * 1.5); put(v, towerCost('dz', 1), () => T.build(free.slice().sort((a, b) => nearRoad[b] - nearRoad[a])[0], 'dz'), 'build dz'); }
    for (const k of SUP_TYPES) { if (!U.towers.has(k) || supFull(k) || !free.length) continue; let b = null, bv = 0; const share = { ammo: .2, rap: .2, ffr: .25, awr: .15, cp: .15, farp: 0 }[k];
      for (const i of free) { const [x, y] = S[i], L = g.towers.filter(o => supHelps(k, o) && supInReach(k, x, y, o)), N = can(L).map(R => R.map(v => v * share)); let v = gain(N) + (k === 'farp' ? gain(all([200, 300, 500, 0].map(a => a / P.length))) : 0); if (v > bv) { bv = v; b = i; } }
      if (b !== null) put(bv * W.sup, TDEF[k].cost[0], () => T.build(b, k), 'build ' + k); }
    /* window.__WIDE = 1: no upgrades while a site is free. window.__TALL = 1: no new site while something can be upgraded and eight stand */
    if (window.__TALL && g.towers.length >= 8) out.length = 0;
    if (!(window.__WIDE && free.length)) for (const t of g.towers) { if (isSup(t) || t.level >= U.maxLv && t.type !== 'dz' || t.level >= 5 || t.type === 'dz' && t.level >= 3) continue; if (t.type === 'dz') { if (t.level + 1 <= U.maxLv) put(gain(all([420, 260, 170, 0].map(a => a * W.dz * .8 / P.length))), towerCost('dz', t.level + 1), () => T.upgrade(t), 'up dz'); continue; }
      const brs = t.level === 3 ? ['A', 'B', 'C'].filter(b => U.branches.has(t.type + b)) : [t.branch];
      for (const b of brs) { const now = vec(t.type, t.level, t.branch, t.x, t.y), nx = vec(t.type, t.level + 1, b, t.x, t.y), dv = nx.map((r, p) => r.map((v, i) => v - now[p][i])); let v = gain(dv); if (t.type === 'trench') v += gain(helped(t.x, t.y, 230, .1 * W.block, o => o !== t)); if (t.type === 'ce') v += gain(helped(t.x, t.y, 230, .1 * W.ce, o => o.type !== 'ce'));
        put(v * W.up, towerCost(t.type, t.level + 1, b), () => T.upgrade(t, b), 'up ' + t.type + (b || '')); if (out.length) out[out.length - 1].lv = t.level; } }
    for (const dz of g.towers.filter(t => t.type === 'dz')) { if (dzOps(dz) >= dz.st.ops) continue; for (const k in OPS) { if (k === 'sas' && !feat('sas') || (g.ops || []).some(o => o.alive && o.home === dz && o.kind === k)) continue; const v = { fo: [500, 250, 120, 0], fac: [150, 250, 300, 0], gb: [400, 150, 60, 0], sas: [0, 0, 0, 500] }[k]; put(gain(all(v.map(a => a * W.dz / P.length))), OPS[k].cost, () => recruitOp(dz, k), 'send ' + k); } }
    if (feat('abilUp') && g.wave >= 2) for (const [id, v] of Object.entries({ a10: [[350, 350, 420, 0], [900, 600, 500, 0]], f111: [[200, 500, 900, 0]], mines: [[0, 150, 200, 0]], para: [[250, 150, 60, 80], [700, 500, 300, 0]], therm: [[120, 120, 120, 40], [120, 120, 120, 40]], sat: [[60, 40, 40, 0], [60, 40, 40, 0]] })) { const L = g.abilLv[id], A = ABIL_LV[id]; if (!U.abil.has(id) || !v[L - 1] || L >= abMax(id) || A.need && A.need[L - 1] && !feat(A.need[L - 1])) continue; put(gain(all(v[L - 1].map(a => a * W.call / P.length))), A.cost[L - 1], () => upgradeAbil(id), 'call ' + id); }
    /* window.__MUST = 'dz,arty,thC': gets these first (two of a position, one of a specialisation, a Drop Zone with its men), to try what he seldom buys himself */
    if (window.__MUST && g.wave >= 2) for (const k of window.__MUST.split(',')) { const ty = k.replace(/[ABC]$/, ''), B = k.slice(ty.length), L = g.towers.filter(t => t.type === ty); if (B ? L.some(t => t.branch === B) || !U.branches.has(k) : !U.towers.has(ty) || L.length >= (ty === 'arty' || ty === 'ce' ? 2 : 1) && ty !== 'dz') continue;
      for (const o of out) if (o.name === 'up ' + k && B) o.r *= 90; else if (B && L.length && o.name === 'up ' + ty) o.r *= o.lv === Math.max(0, ...L.filter(t => t.level < 3).map(t => t.level)) && !L.some(t => t.level === 3) ? 60 : 1; else if (o.name === 'build ' + ty && L.length < (B ? 1 : 2) && !(ty === 'dz' && L.length)) o.r *= 60; else if (ty === 'dz' && o.name.startsWith('send')) o.r *= 60; }
    return out.sort((a, b) => b.r - a.r);
  }
  const buys = {}, no = {};   // no: refused just now (a full Drop Zone, no room), so think of something else for ten seconds
  function spend(g) {
    for (let k = 0; k < 4; k++) { const O = options(g); if (!O.length) return; const a = O.filter(o => o.cost <= g.supply && !(no[o.name] > g.t))[0]; if (!a) return;
      const pressed = g.towers.length < 4 || g.lives < 8 || late > 45; if (!pressed && a.r < O[0].r * K.wait) return;   // worth waiting for the better thing
      if (!a.fn()) { no[a.name] = g.t + 10; continue; } buys[a.name] = (buys[a.name] || 0) + 1; late = 0; }
  }
  const civs = (x, y, r) => typeof CIV !== 'undefined' && (CIV.L || []).some(c => !c.dead && !c.gone && dist(c.x, c.y, x, y) < r), jit = () => (rnd() * 2 - 1) * K.aim;
  function calls(g) {
    if (rnd() > K.call) return; const en = g.enemies.filter(e => e.alive && !e.air && e.vis !== false && e.x > 30 && e.x < WW - 30), ready = id => U.abil.has(id) && g.abil[id] <= 0 && !ABIL[id].auto;
    const val = e => (e.hp || 0) * (e.arm >= 3 ? 1.2 : 1), knot = (r, f) => { let b = null, bv = 0; for (const e of en) { if (f && !f(e)) continue; const v = en.filter(o => dist(o.x, o.y, e.x, e.y) < r).reduce((a, o) => a + val(o), 0) * (1 + e.d / e.P.len); if (v > bv) { bv = v; b = e; } } return [b, bv]; }, hp = LVLHP[li] || 1;
    if (ready('a10') && wx().a10) { const [e, v] = knot(130); if (e && v > 420 * hp && !civs(e.x, e.y, 90)) T.cast('a10', e.x + jit(), e.y + jit()); }
    if (ready('f111')) { const [e, v] = knot(85); if (e && v > 600 * hp && !civs(e.x, e.y, 110) && !(abil('f111').nuke)) { const l = pathAt(e.P, Math.min(e.P.len, e.d + (e.blocker ? 0 : e.spd ? e.spd * 2 : 60))); T.cast('f111', l.x + jit(), l.y + jit()); } }
    if (ready('mines') && !abil('mines').sadm) { const [e] = knot(90, e => e.arm >= 1); if (e) { const l = pathAt(e.P, Math.min(e.P.len - 10, e.d + 70)); if (!civs(l.x, l.y, 60)) T.cast('mines', l.x, l.y); } }
    if (ready('para') && wx().para) { const e = en.slice().sort((a, b) => b.d / b.P.len - a.d / a.P.len)[0]; if (e && (e.d > e.P.len * .55 || en.length >= 8)) { const l = pathAt(e.P, Math.min(e.P.len - 10, e.d + 140)); T.cast('para', l.x, l.y); } }
    if (ready('therm') && en.length >= 8) T.cast('therm'); if (ready('sat') && feat('fow') && g.enemies.filter(e => e.alive && e.vis === false).length >= 5) T.cast('sat');
  }
  function care(g) { if (rnd() > K.fix) return; const w = g.towers.filter(t => t.tmax && t.thp < t.tmax * .5).sort((a, b) => a.thp / a.tmax - b.thp / b.tmax)[0]; if (w && g.repPri !== w && (g.engs || []).length) sendEngineers(w); for (const t of g.towers) if (canSmoke(t) && !(t.smokeCd > 0) && t.hitT !== undefined && g.t - t.hitT < 3 && t.thp < t.tmax * .7) popSmoke(t); }
  const log = []; let lw = 0, step = 0, started = false;
  while (step < 30 * 60 * 30) { step++; const g = G();
    if (who > 0 && step % (30 * K.think) === 0) { late += K.think; spend(g); calls(g); care(g); }
    if (!started && step > 30 * 10) { T.startWave(); started = true; }
    if (started && g.countdown !== null && who >= .9 && W.early > 0 && g.lives > 10 && !g.enemies.some(e => e.alive) && g.countdown > 3 && !g.spawning) { const C = can(g.towers), D = need(g); if (worth(C, D) > .62 / W.early * D.flat().reduce((a, b) => a + b, 0)) T.startWave(); }
    T.update(1 / 30); if (G().wave !== lw) { lw = G().wave; log.push(G().lives); } if (T.screen !== 'play') break; }
  const g = G(); return { li: li + 1, lost: g.lostTowers || 0, end: T.screen, wave: g.wave + '/' + T.WAVES.length, lives: g.lives, livesByWave: log.join(' '), sup: Math.floor(g.supply), towers: g.towers.map(t => t.type.slice(0, 3) + t.level + (t.branch || '')).join(' '), t: Math.round(g.t), buys };
}
