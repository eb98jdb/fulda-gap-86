from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=10'); await pg.wait_for_timeout(1200)
        r = await pg.evaluate("""()=>{const T=__TD,G=T.G; G.hintQ=[]; FOW.on=false; G.f15cd=999; const q=pathAt(PATHS[0],700); const j=spawnJeep(q.x+q.nx*120,q.y+q.ny*120,320); j.think=999; j.tx=j.x; j.ty=j.y;
          for(let k=0;k<3;k++) spawnEnemy('t72',0,560+k*25); spawnEnemy('bmp',0,520); for(let k=0;k<5;k++) spawnEnemy('inf',0,500+k*6); spawnEnemy('hind',0,450);
          const hp=[]; for(let i=0;i<60*12;i++){T.update(1/60); if(i%60==0) hp.push(Math.round(j.hp)); if(!j.alive) break;} camCentre(j.x,j.y); return [hp.join(' '), j.alive, G.radio.map(m=>m.text).slice(-3).join(' | ')]}""")
        print(r); await pg.wait_for_timeout(60); await pg.screenshot(path='test/jfire.png')
        r = await pg.evaluate("""()=>{const T=__TD,G=T.G; T.newGame(); const q=pathAt(PATHS[0],700); const j=spawnJeep(q.x+q.nx*120,q.y+q.ny*120,320); for(let k=0;k<3;k++) spawnEnemy('t72',0,500+k*25);
          for(let i=0;i<60*15;i++){T.update(1/60); if(!j.alive) break;} return [j.alive, Math.round(j.hp), j.task, j.kills]}""")
        print('with AI', r, errs[:5])
        await b.close()
asyncio.run(main())
