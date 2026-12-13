from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720}); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(700)
        await pg.evaluate("""()=>{const T=__TD;T.G.supply=3000;for(const [s,ty] of [[7,'trench'],[5,'th'],[11,'arty'],[8,'aa'],[6,'th']]){const t=T.build(s,ty);T.upgrade(t);T.upgrade(t);}
          T.G.forecast[0]='clear'; T.startWave(); for(let i=0;i<60*14;i++)T.update(1/60);
          T.cast('para',640,430); for(let i=0;i<60*4.6;i++)T.update(1/60); T.draw();}""")
        await pg.screenshot(path='test/wx_para.png')
        for w in ['fog','rain','storm']:
            await pg.evaluate(f"()=>{{const T=__TD; setWeather('{w}'); for(let i=0;i<60*12;i++)T.update(1/60); T.G.menu={{kind:'tower',tower:T.G.towers[1]}}; T.draw();}}")
            await pg.mouse.move(640+64, 300) ; await pg.wait_for_timeout(100)
            await pg.screenshot(path=f'test/wx_{w}.png')
        print(errs[:10])
        await b.close()
asyncio.run(main())
