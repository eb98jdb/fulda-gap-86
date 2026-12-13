from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
JS = r"""(li)=>__TD.ev(`(()=>{
  loadLevel(${li}-1, 77); newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.lives=99; G.supply=99999; UNL = unlockedAt(LAST);
  const out = {};
  const free = () => SLOTS.findIndex((s,i)=>!slotTower(i));
  const a = build(free(),'th'), ce1 = build(free(),'ce');
  for (let i=0;i<30;i++) update(1/30);
  out.engs = G.engs.length; out.maxA = a.tmax;
  // one team
  a.thp = a.tmax*.3; a.hitT = G.t; const h0 = a.thp; let t1 = 0;
  for (let i=0;i<30*30 && a.thp < a.tmax - .5;i++){ update(1/30); t1 += 1/30; }
  out.oneTeamSecs = t1.toFixed(1); out.full = Math.round(a.thp)+'/'+a.tmax;
  // two teams
  const ce2 = build(free(),'ce'); for (let i=0;i<30;i++) update(1/30);
  a.thp = a.tmax*.3; a.hitT = G.t; let t2 = 0;
  for (let i=0;i<30*30 && a.thp < a.tmax - .5;i++){ update(1/30); t2 += 1/30; }
  out.twoTeamSecs = t2.toFixed(1);
  // directed: a farther position, send everyone
  const b = build(free(),'trench'); b.thp = b.tmax*.6; b.hitT = G.t; a.thp = a.tmax*.5; a.hitT = G.t;
  sendEngineers(b); for (let i=0;i<30*4;i++) update(1/30);
  out.directed = G.engs.filter(e=>e.tgt===b).length + '/' + G.engs.length;
  // destroyed
  const c = build(free(),'aa'); damageTower(c, 99999); out.destroyed = !G.towers.includes(c);
  out.menuRepair = (()=>{ b.thp = b.tmax*.5; G.menu={kind:'tower',tower:b}; const M=menuItems(); return M.items.some(i=>i.id==='repair'); })();
  out.card = towerInfo(b).lines[1];
  return out;
})()`)"""
JS2 = r"""(li)=>__TD.ev(`(()=>{
  loadLevel(${li}-1, 77); newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.lives=99; G.supply=99999; G.wx='clear';
  const t = build(2,'trench'); G.wave = 1; t.thp = t.tmax*.3; t.hitT = G.t - 1;
  const log=[]; const rs=RADIO.say.bind(RADIO); RADIO.say=(w,x,o)=>{ log.push(w+': '+x); return rs(w,x,o); };
  let landed = 0, hp0 = t.thp;
  for (let i=0;i<30*40;i++){ update(1/30); if (G.engs.length) landed = Math.max(landed, G.engs.length); }
  return { feat: feat('huey'), huey: landed, hpGain: Math.round(t.thp - hp0), log: log.filter(l=>/engineer|Engineer|sapper/.test(l)).slice(0,4) };
})()`)"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300]+' '+(e.stack or '')[:300]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(1000)
        print(await pg.evaluate(JS, 12))
        print(await pg.evaluate(JS2, 7))
        await pg.evaluate("()=>__TD.ev(`loadLevel(11,77); newGame(); SCREEN='play'; G.hintQ=[]; G.supply=99999; UNL=unlockedAt(LAST); const a=build(3,'th'), c=build(4,'ce'); for(let i=0;i<60;i++) update(1/30); a.thp=a.tmax*.35; a.hitT=G.t; for(let i=0;i<30*4;i++) update(1/30); camCentre(a.x,a.y); G.menu={kind:'tower',tower:a}; draw();`)")
        await pg.screenshot(path='/tmp/repair.png')
        print('ERRS', errs); await b.close()
asyncio.run(main())
