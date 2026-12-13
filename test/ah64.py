"""AH-64A Apache: sometimes answers the infantry's gunship call; fires Hellfires, Hydras and the 30 mm; troops react; never twice running."""
from fgpaths import ROOT, CHROME
import asyncio, json
from playwright.async_api import async_playwright
RUN = r"""()=>__TD.ev(`(()=>{ loadLevel(14, 5); newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.lives=99; G.supply=1e5; UNL=unlockedAt(LAST); G.wx='clear';
  for (let i=0;i<6;i++){ const t=build(i,'trench'); if(t) upgrade(t); }
  const q=G.towers[0]; AH64.chance=1; G.abil.apache=0;
  const TY=['t72','t72','bmp','inf','inf','inf','brdm','t80','inf','inf']; for (let k=0;k<26;k++){ const e=spawnEnemy(TY[k%TY.length], 0, 40+k*14); if(e){ e.spd*=.05; } }
  const LOG=[]; const say0=RADIO.say.bind(RADIO); RADIO.say=(f,t,o)=>{ LOG.push(f+': '+t); return say0(f,t,o); }; update(1/30); const ok=castApache(undefined, undefined, q); const E=G.enemies.filter(e=>e.alive); const cx=E.reduce((s,e)=>s+e.x,0)/E.length, cy=E.reduce((s,e)=>s+e.y,0)/E.length; G.air.filter(a=>a.ah64).forEach((a,i)=>{ a.hx=cx+(i-.5)*60; a.hy=cy-140; }); const fl=G.air.filter(a=>a.ah64); const r={ cast: ok, n: fl.length, hf0: fl.reduce((s,a)=>s+a.hf,0), hy0: fl.reduce((s,a)=>s+a.hyd,0) };
  let hyd=0, gunfire=0; const t0=G.t;
  for (let i=0;i<30*45;i++){ G.wx='clear'; update(1/30); hyd=Math.max(hyd, G.proj.filter(p=>p.k==='hydra').length); }
  r.hf1 = fl.reduce((s,a)=>s+a.hf,0); r.hy1 = fl.reduce((s,a)=>s+a.hyd,0); r.kills = fl.reduce((s,a)=>s+(a.kills||0),0); r.hydraMaxInFlight=hyd;
  r.radio = LOG.filter(t=>/GUNFIGHTER|Apache|AH-64|Hellfire/i.test(t)).slice(0,6);
  r.allOut = fl.every(a=>a.st==='out' || !G.air.includes(a));
  G.abil.apache=0; castApache(undefined, undefined, q); r.secondIsCobra = !G.air.slice(-2).some(a=>a.ah64);
  r.card = airCard(fl[0]).title + ' | ' + airCard(fl[0]).lines.join(' / ');
  return JSON.stringify(r); })()`)"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(900)
        r = json.loads(await pg.evaluate(RUN)); print(json.dumps(r, indent=1))
        ok = r['cast'] and r['n'] >= 2 and r['hf1'] < r['hf0'] and r['hy1'] < r['hy0'] and r['kills'] >= 3 and r['secondIsCobra'] and any('GUNFIGHTER' in t for t in r['radio']) and any(('Apache' in t or 'AH-64' in t) for t in r['radio']) and not errs
        print('ERRS', errs); print('PASS' if ok else 'FAIL'); await b.close()
asyncio.run(main())
