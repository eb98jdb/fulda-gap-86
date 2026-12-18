from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=10'); await pg.wait_for_timeout(1200)
        r = await pg.evaluate("""()=>{const T=__TD,G=T.G; G.supply=9999; G.hintQ=[]; FOW.on=false; const t=T.build(5,'trench'); T.startWave(); const nr=nearestRoad(t.rx,t.ry);
          for(let k=0;k<3;k++){const e=spawnEnemy('t72',nr.path,Math.max(0,nr.s-80-k*20));} for(let k=0;k<8;k++) spawnEnemy('inf',nr.path,Math.max(0,nr.s-60-k*8));
          const log=[]; for(let i=0;i<60*8;i++){T.update(1/60); for(const a of G.air) if((a.k==='apache'||a.k==='chinook') && !log.includes(a.k)) log.push(a.k);} return [log.join(), G.radio.map(m=>m.text).slice(-4).join(' | ')]}""")
        print(r)
        await pg.keyboard.press('7'); await pg.wait_for_timeout(100)
        await pg.mouse.move(50+6*76, 666); await pg.wait_for_timeout(200); await pg.screenshot(path='test/auto2.png')
        print(errs)
        await b.close()
asyncio.run(main())
