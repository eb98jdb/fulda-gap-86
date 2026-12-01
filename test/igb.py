"""Point Alpha border: sappers blow the fence before wave 1 comes through, guard towers machine-gun our troops, artillery brings them down."""
import asyncio, json
from playwright.async_api import async_playwright
JS = r"""async (shots)=>{ loadLevel(0, 3); newGame(); G.hintQ=[]; HINTS_OFF=true; G.supply=1e4;
  const B=G.igb, info={ towers: B.towers.length, cross: B.cross.map(c=>[Math.round(c.x),Math.round(c.y)]), towerXY: B.towers.map(t=>[t.x|0,t.y|0]) };
  for (let s=0;s<SLOTS.length;s++) build(s, s%2?'ce':'trench');
  for (let i=0;i<60;i++) update(1/30);
  startWave(); const log=[]; let firstEnemyThrough=null, breachT=null, mgShots=0, ft=0;
  for (let i=0;i<30*120;i++){ update(1/30);
    if (B.towers.some(t=>t.alive && G.t-t.fireT<1/30)) mgShots++;
    if (breachT===null && B.cross.every(c=>c.breached)) breachT=B.t;
    if (firstEnemyThrough===null && G.enemies.some(e=>e.alive && !e.sapper && e.type!=='eng' && e.x < B.cross[0].x - 10)) firstEnemyThrough=B.t;
    if (shots && i===30*3) { const c=B.cross[0]; ZOOM=1.6; camCentre(c.x-60, c.y); await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))); window.__shot1=1; await new Promise(r=>setTimeout(r,300)); }
  }
  return { ...info, breachT: breachT && +breachT.toFixed(1), firstThrough: firstEnemyThrough && +firstEnemyThrough.toFixed(1), hold: B.hold, mgBursts: mgShots, towersLeft: B.towers.filter(t=>t.alive).length, towerHp: B.towers.map(t=>Math.round(t.hp)), radio: (G.radioLog||[]).filter(m=>/Ivan|fence|tower|Sappers|watchtower|wire/i.test(m.text)).map(m=>m.from+': '+m.text).slice(0,8) };
}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg=await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await pg.goto('file:///home/claude/fg/out/fulda-gap-86.html'); await pg.wait_for_timeout(800)
        await pg.add_script_tag(content=open('/home/claude/fg/test/invariants.js').read())
        r=await pg.evaluate(JS, False); print(json.dumps(r, indent=0))
        print('INV', await pg.evaluate("()=>JSON.stringify(window.__INV && {fails:__INV.fails, log:(__INV.log||[]).slice(0,3)})"))
        print('ERRS', errs[:3]); await b.close()
asyncio.run(main())
