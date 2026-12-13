from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
from PIL import Image
URL=f'file://{ROOT}/out/fulda-gap-86.html?test'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        await pg.goto(URL); await pg.wait_for_timeout(800)
        await pg.evaluate("()=>{const T=__TD;FX.explode(900,300,1.7,{metal:true}); T.G.wrecks.push({x:900,y:300,ang:2.6,set:SPR.t72.wreck,tur:{set:SPR.t72.wreckTur,ang:1,ox:3,oy:-2},t:0,big:1.7});}")
        ims=[]
        for i,steps in enumerate([4,10,30,90]):
            await pg.evaluate(f"()=>{{for(let i=0;i<{steps};i++)__TD.update(1/60); __TD.draw();}}")
            await pg.screenshot(path=f'test/fx{i}.png'); ims.append(Image.open(f'test/fx{i}.png').crop((780,180,1020,380)).resize((480,400),Image.NEAREST))
        W=Image.new('RGB',(960,800)); [W.paste(im,((i%2)*480,(i//2)*400)) for i,im in enumerate(ims)]; W.save('test/fxgrid.png')
        await pg.evaluate("()=>{__TD.G.lives=17; __TD.G.wave=12; endGame('win'); __TD.draw();}")
        await pg.screenshot(path='test/win.png')
        await b.close()
asyncio.run(main())
