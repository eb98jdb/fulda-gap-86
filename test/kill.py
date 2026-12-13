from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
from PIL import Image
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width':1280,'height':720}); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(600)
        await pg.evaluate("""()=>{const T=__TD; Math.random=(r=>()=>r())(Math.random); const e=spawnEnemy('t72',0,700); for(let i=0;i<5;i++)T.update(1/60); killEnemy(e); }""")
        ims=[]
        for i,st in enumerate([8,20,45,140]):
            await pg.evaluate(f"()=>{{for(let i=0;i<{st};i++)__TD.update(1/60); __TD.draw();}}")
            await pg.screenshot(path=f'test/k{i}.png')
        ex = await pg.evaluate("()=>{const w=G.wrecks[0];return [w.x,w.y,!!(w.tur&&w.tur.vz)]}")
        x,y=int(ex[0]),int(ex[1])
        for i in range(4): ims.append(Image.open(f'test/k{i}.png').crop((x-120,y-110,x+120,y+90)).resize((480,400),Image.NEAREST))
        W=Image.new('RGB',(960,800)); [W.paste(im,((i%2)*480,(i//2)*400)) for i,im in enumerate(ims)]; W.save('test/killgrid.png')
        print(ex, errs)
        await b.close()
asyncio.run(main())
