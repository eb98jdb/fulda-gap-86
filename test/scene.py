import asyncio
from playwright.async_api import async_playwright
from PIL import Image
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg = await b.new_page(viewport={'width':1280,'height':720}); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/fg/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(700)
        await pg.evaluate("""()=>{const T=__TD;T.G.supply=6000; for(const [s,ty,br] of [[7,'trench','A'],[5,'th','A'],[11,'arty','B'],[8,'aa','B'],[6,'th','B'],[17,'trench'],[3,'aa']]){const t=T.build(s,ty);T.upgrade(t);T.upgrade(t);if(br)T.upgrade(t,br);}
          AMB.train={x:300,v:60}; T.G.wave=4; T.startWave(); for(let i=0;i<60*16;i++)T.update(1/60); camCentre(820,560); T.draw();}""")
        await pg.screenshot(path='test/scene1.png')
        await pg.evaluate("()=>{const T=__TD; for(let i=0;i<60*3;i++)T.update(1/60); camCentre(560,800); T.draw();}")
        await pg.screenshot(path='test/scene2.png')
        Image.open('test/scene1.png').crop((300,180,780,540)).resize((960,720),Image.NEAREST).save('test/scene1z.png')
        print(errs); await b.close()
asyncio.run(main())
