from fgpaths import ROOT, CHROME
import asyncio, sys
from playwright.async_api import async_playwright
LEVELS = [int(x) for x in (sys.argv[1] if len(sys.argv)>1 else '4,10,14,20,22,25').split(',')]
JS = r"""(li)=>{ window.requestAnimationFrame=()=>0; return __TD.ev(`(()=>{
  let seed = 1000 + ${li}; const R = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  loadLevel(${li} - 1, 77); newGame(); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true; G.lives = 999; G.supply = 6000; UNL = unlockedAt(LAST);
  const bad = new Set(), note = s => bad.add(s), fin = v => typeof v === 'number' && isFinite(v);
  const ABS = ['a10', 'f111', 'mines', 'para', 'sat', 'therm', 'apache', 'chinook'];
  let jeeps = 0, spin = 0;
  for (let step = 0; step < 30 * 240; step++) {
    if (step % 30 === 0) {
      const r = R();
      if (r < .25) { const i = Math.floor(R() * SLOTS.length); if (!G.towers.some(t => t.slot === i)) build(i, ['trench', 'th', 'arty', 'aa', 'ce', 'dz'][Math.floor(R() * 6)]); }
      else if (r < .45 && G.towers.length) { const t = G.towers[Math.floor(R() * G.towers.length)]; upgrade(t, R() < .5 ? 'A' : 'B'); }
      else if (r < .5 && G.towers.length > 4) sell(G.towers[Math.floor(R() * G.towers.length)]);
      else if (r < .58) { const id = ABS[Math.floor(R() * ABS.length)]; if (G.abilLv[id] < 3) upgradeAbil(id); }
      else { const id = ABS[Math.floor(R() * ABS.length)], e = G.enemies[Math.floor(R() * G.enemies.length)] || { x: R() * WW, y: R() * WH };
        if (id === 'chinook') { const t = G.towers[0]; if (t) { cast('chinook', t.x, t.y); const s = SLOTS.findIndex((s, i) => !G.towers.some(t => t.slot === i)); if (s >= 0) cast('chinook', SLOTS[s][0], SLOTS[s][1]); } }
        else if (id === 'apache') { const t = G.towers.find(t => t.type === 'trench'); if (t) cast('apache', t.x, t.y); }
        else cast(id, e.x + (R() - .5) * 80, e.y + (R() - .5) * 80); }
      if (!G.spawning && G.wave < WAVES.length && (G.countdown === null || G.countdown < 15)) startWave();
      if (G.jeeps.filter(j => j.alive).length < 2 && R() < .08) { const q = pathAt(PATHS[0], PATHS[0].len * R()); spawnJeep(q.x + 50, q.y + 50, 300); jeeps++; }
    }
    update(1 / 30); if (step % 90 === 0) draw();
    // invariants
    if (!fin(G.supply)) note('supply not a number');
    if (!fin(G.lives) || G.lives < 0) note('lives out of range');
    for (const k in G.abil) if (!fin(G.abil[k]) || G.abil[k] < 0) note('cooldown bad ' + k);
    for (const e of G.enemies) { if (!fin(e.x) || !fin(e.y)) note('enemy NaN ' + e.type); if (e.alive && (e.x < -400 || e.x > WW + 400 || e.y < -400 || e.y > WH + 400)) note('enemy far off map ' + e.type); if (!fin(e.hp)) note('enemy hp NaN ' + e.type); }
    for (const a of G.air) if (a.x !== undefined && !fin(a.x)) note('air NaN ' + a.k);
    for (const t of G.towers) { if (!fin(t.x) || !fin(t.y)) note('tower NaN'); }
    const slots = G.towers.filter(t => !t.lifted).map(t => t.slot); if (new Set(slots).size !== slots.length) note('two towers on one slot');
    for (const q of sqAll()) for (const so of q.soldiers) if (!fin(so.x) || !fin(so.y)) note('soldier NaN ' + q.type);
    for (const j of G.jeeps) if (j.alive) { if (!fin(j.x) || !fin(j.ang)) note('jeep NaN'); j._a = j._a || []; j._a.push([j.x, j.y]); if (j._a.length > 300) { const A = j._a, sx = Math.max(...A.map(p => p[0])) - Math.min(...A.map(p => p[0])), sy = Math.max(...A.map(p => p[1])) - Math.min(...A.map(p => p[1])); let path = 0; for (let i = 1; i < A.length; i++) path += Math.hypot(A[i][0] - A[i - 1][0], A[i][1] - A[i - 1][1]); if (path > 300 && sx < 60 && sy < 60) { spin++; note('spin: task ' + j.task + ' d ' + Math.round(dist(j.x, j.y, j.tx, j.ty)) + ' wp ' + (j.wp ? j.wp.length : '-') + ' road ' + Math.round(nearestRoad(j.x, j.y).d) + ' river ' + (RIVERP ? Math.round(riverD(j.x, j.y)) : '-') + ' blocked ' + blockedAt(j.x, j.y) + ' hp ' + Math.round(j.hp)); } j._a = []; } }
    if (G.enemies.length > 400) note('enemy count runaway');
    for (const j of G.jeeps) if (j.alive && j.bogT !== undefined && j.bogT < -1) note('bogged jeep never demolished');
    if (G.sf) { G.sf._t = (G.sf._t || 0) + 1 / 30; if (G.sf._t > 400) note('Green Light team stuck in phase ' + G.sf.ph); }
    if (G.sadmDev && G.sadmDev.mode !== 'wait') { G.sadmDev._t = (G.sadmDev._t || 0) + 1 / 30; if (G.sadmDev._t > 30) note('SADM stuck in ' + G.sadmDev.mode); }
    if (TIMERS.length > 400) note('timer runaway ' + TIMERS.length);
    if (step % 300 === 0) { const dz = G.towers.find(t => t.type === 'dz'); if (dz) recruitOp(dz, ['fo', 'fac', 'gb'][Math.floor(R() * 3)]); }
    for (const o of G.ops || []) { if (!fin(o.x) || !fin(o.y) || !fin(o.heat)) note('operator NaN ' + o.kind); for (const p of o.partisans) if (p.alive && (!fin(p.x) || !fin(p.y))) note('partisan NaN'); }
    if ((G.ops || []).length > 12) note('operator runaway');
    if (G.enemies.filter(e => e.hunter).length > 20) note('hunter runaway');
    for (const t of G.towers) { if (!fin(t.thp) || !fin(t.tmax)) note('tower condition NaN ' + t.type); else if (t.thp > t.tmax + 1 || t.thp <= 0) note('tower condition out of range ' + t.type + ' ' + t.thp + '/' + t.tmax); }
    if ((G.engs || []).length > 60) note('engineer runaway ' + G.engs.length);
    for (const en of G.engs || []) if (!fin(en.x) || !fin(en.y)) note('engineer NaN');
    if (G.tsar) { G.tsar._t = (G.tsar._t || 0) + 1 / 30; if (G.tsar._t > 20) note('tsar stuck'); }
    if (G.air.filter(a => a.k === 'tu95').length > 2) note('bear runaway');
    if (step % 450 === 0 && G.towers.length) { const t = G.towers[Math.floor(R() * G.towers.length)]; if (t.thp < t.tmax) sendEngineers(t); }
    if (G.air.length > 80) note('air runaway ' + G.air.length);
    if ((G.obst || []).length > 300) note('obstacle runaway');
    if (G.squads.length > 12) note('squad runaway ' + G.squads.length);
    for (const q of G.squads) for (const so of q.soldiers) if (so.alive && !(so.z > 0) && (so.x < -50 || so.x > WW + 50 || so.y < -50 || so.y > WH + 50)) note('soldier off map ' + (q.call || q.type) + ' at ' + Math.round(so.x) + ',' + Math.round(so.y) + ' z' + (so.z|0) + ' retire ' + !!q.retire + ' gone ' + !!q.gone + ' lift ' + !!q.lifting + ' board ' + !!so.board + ' landed ' + q.landed + ' WW ' + WW);
    for (const t of G.towers) if (t.soldiers) for (const so of t.soldiers) if (so.alive && !fin(so.hp)) note('soldier hp NaN');
    if (!fin(G.abil.mines)) note('mines cd NaN');
    if (G.proj.length > 3000) note('projectile runaway');
    if (FX.P && FX.P.length > 20000) note('particle runaway');
  }
  return 'M' + ${li} + ' wave ' + G.wave + '/' + WAVES.length + ' towers ' + G.towers.length + ' kills ' + G.kills + ' jeeps ' + jeeps + ' jeepSpins ' + spin + ' abilLv ' + JSON.stringify(G.abilLv) + ' | ' + ([...bad].join('; ') || 'invariants OK');
})()`) }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300] + ' ' + (e.stack or '')[:300])); pg.on('console', lambda m: m.type=='error' and errs.append('console: '+m.text[:200]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(1200)
        for li in LEVELS:
            try: print(await pg.evaluate(JS, li), flush=True)
            except Exception as e: print('M', li, 'EXCEPTION', str(e)[:600], flush=True)
        print('ERRS', errs[:6]); await b.close()
asyncio.run(main())
