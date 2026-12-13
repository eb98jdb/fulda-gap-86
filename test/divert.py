from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=8'); await pg.wait_for_timeout(1000)
        print(await pg.evaluate("""()=>__TD.ev(`G.hintQ=[]; UNL=unlockedAt(14); G.supply=9999; const P=PATHS[0], Q=PATHS[1];
          SLOTS.forEach((s,i)=>{ if (nearestOnPath(P,s[0],s[1]).d < nearestOnPath(Q,s[0],s[1]).d - 60) build(i,'th'); });
          G.wave=3; const g=[[0,'t72',4,2,0],[0,'bmp',4,2,0],[0,'inf',4,2,1]]; let tot=0; for(let k=0;k<20;k++) tot+=divertWave(g).filter(x=>x[4]===1).length;
          [G.towers.length, pathStrength(0).toFixed(1), pathStrength(1).toFixed(1), tot/20, G.radio.slice(-1).map(m=>m.text).join()]`)"""))
        print(errs); await b.close()
asyncio.run(main())
