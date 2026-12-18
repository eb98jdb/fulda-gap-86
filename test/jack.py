from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
from PIL import Image
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=10'); await pg.wait_for_timeout(1200)
        res=[]
        for k in range(1):
            r = await pg.evaluate("""(k)=>{const T=__TD; T.newGame(); const G=T.G; G.hintQ=[]; const q=pathAt(PATHS[0], 600); T.cast('mines', q.x, q.y); const e=spawnEnemy(k%2?'t80':'t72',0,480);
               for(let i=0;i<60*6;i++){T.update(1/60); const w=G.wrecks.find(w=>w.tur); if(w && w.tur.z>90){ camCentre(w.x,w.y); return [e.type, Math.round(w.tur.z), w.x+w.tur.ox-camX(), w.y+w.tur.oy-w.tur.z-camY()]; }} return [e.type, e.alive, false]}""", k)
            res.append(r)
        print(res); x,y=res[0][2],res[0][3]
        await pg.wait_for_timeout(40); await pg.screenshot(path='test/jack.png'); Image.open('test/jack.png').crop((int(x)-150,int(y)-100,int(x)+150,int(y)+200)).resize((600,600),Image.NEAREST).save('test/jackz.png')
        print(errs)
        await b.close()
asyncio.run(main())
