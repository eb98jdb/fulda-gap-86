from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
JS = r"""()=>__TD.ev(`(()=>{
  loadLevel(11, 77); newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.lives=99; G.supply=99999; UNL=unlockedAt(LAST); G.wave=1;
  const P = PATHS[0]; let best=-1, bd=1e9; SLOTS.forEach((s,i)=>{ const d = nearestOnPath(P, s[0], s[1]).d; if (d < bd && d > 50) { bd = d; best = i; } });
  const t = build(best, 'ce'); upgrade(t); upgrade(t); // level III: 3 teeth, 2 wire, 2 AP fields
  for (let i=0;i<30*60;i++) update(1/30);
  const out = { teeth: G.obst.filter(o=>o.t===t).length, wire: (G.wire||[]).length, apm: (G.apm||[]).length, mines: (G.apm||[]).reduce((a,f)=>a+f.n,0) };
  out.card = towerInfo(t).lines[2];
  // infantry through wire: speed inside vs outside
  const w = G.wire[0]; const inf = { def: { r: 6 }, x: w.x, y: w.y, type: 'inf', air: false };
  out.slowInf = obstSlow(inf).toFixed(2); out.slowTank = obstSlow({ def: { r: 13 }, x: w.x, y: w.y, type: 't72', air: false }).toFixed(2);
  // walk a squad through a minefield
  const f = G.apm[0], n0 = f.n; const sq = []; for (let k=0;k<4;k++){ const e = spawnEnemy('inf', f.t ? nearestRoad(f.x,f.y).path : 0, 0); e.x = f.x + k*2; e.y = f.y; sq.push(e); }
  const pin = () => sq.forEach((e,k)=>{ if (e.alive) { e.x = f.x + k*2; e.y = f.y; } });
  for (let i=0;i<30*3;i++){ pin(); updWireMines(1/30); }
  out.infKilled = sq.filter(e=>!e.alive).length + '/4'; out.minesUsed = n0 - f.n;
  // a tank through the other field
  const g = G.apm[1] || G.apm[0]; const tk = spawnEnemy('t72', 0, 0); const hp0 = tk.hp; for (let i=0;i<30*2;i++){ tk.x = g.x; tk.y = g.y; updWireMines(1/30); }
  out.tankDmg = Math.round(hp0 - tk.hp) + ' of ' + Math.round(hp0);
  // crush the wire
  const w2 = G.wire[0], h0 = w2.hp; const tk2 = spawnEnemy('t72', 0, 0); for (let i=0;i<30*6;i++){ tk2.x = w2.x; tk2.y = w2.y; updWireMines(1/30); }
  out.wireAfterTank = G.wire.includes(w2) ? Math.round(w2.hp) : 'crushed';
  G.enemies.forEach(e=>e.alive=false);
  // re-laying
  for (let i=0;i<30*40;i++) update(1/30);
  out.relaid = { wire: G.wire.length, apm: G.apm.length };
  camCentre(t.x, t.y); setZoom(2); draw();
  return out;
})()`)"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300]+' '+(e.stack or '')[:300]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(1000)
        for k, v in (await pg.evaluate(JS)).items(): print(k, v)
        await pg.screenshot(path='/tmp/wire.png'); print('ERRS', errs); await b.close()
asyncio.run(main())
