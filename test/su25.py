from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
from PIL import Image
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=7'); await pg.wait_for_timeout(1200)
        r = await pg.evaluate("""()=>{const T=__TD,G=T.G; G.supply=9999; G.hintQ=[]; FOW.on=false; const t=T.build(2,'th'); T.build(3,'trench'); T.startWave(); G.sairT=0.05; G.f15cd=999;
          for(let i=0;i<60*20;i++){T.update(1/60); const j=G.air.find(a=>a.k==='su25'); if(j && j.fired){ camCentre(j.x-80,j.y); for(let k=0;k<20;k++)T.update(1/60); return [j.k, G.towers.map(t=>t.supT>0).join(), j.x-camX(), j.y-camY()]; }} return ['none']}""")
        print(r); await pg.wait_for_timeout(30); await pg.screenshot(path='test/su25.png')
        print(errs)
        await b.close()
asyncio.run(main())
