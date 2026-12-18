from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=10'); await pg.wait_for_timeout(1200)
        r = await pg.evaluate("""()=>{const T=__TD,G=T.G; G.supply=9999; G.hintQ=[]; FOW.on=false; const t=T.build(5,'trench'); const j=spawnJeep(t.x+20,t.y+20,320); T.startWave();
          const log=[]; for(let i=0;i<60*40;i++){T.update(1/60); if(i%300==0) log.push(Math.round(j.x)+','+Math.round(j.y)+' '+(j.task||'')+' hp'+Math.round(j.hp));} 
          const j2=G.jeeps[0]; camCentre(j2.x,j2.y); return [log, j.kills, j.alive]}""")
        for l in r[0]: print(l)
        print('kills', r[1], 'alive', r[2])
        await pg.wait_for_timeout(200); await pg.screenshot(path='test/jeepai.png')
        print(errs)
        await b.close()
asyncio.run(main())
