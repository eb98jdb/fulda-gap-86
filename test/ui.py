from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
URL=f'file://{ROOT}/out/fulda-gap-86.html'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        pg.on('pageerror', lambda e: errs.append('PAGEERROR: '+str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(1500)
        await pg.screenshot(path='test/title.png')
        await pg.mouse.click(640,536); await pg.wait_for_timeout(500)
        await pg.mouse.move(1196,132); await pg.wait_for_timeout(200)
        await pg.screenshot(path='test/ui_wave.png')
        await pg.mouse.click(620,350); await pg.wait_for_timeout(200)
        await pg.mouse.move(620-46,350-46); await pg.wait_for_timeout(200)
        await pg.screenshot(path='test/ui_build.png')
        await pg.mouse.click(620-46,350-46); await pg.wait_for_timeout(300)
        await pg.mouse.click(620,350); await pg.wait_for_timeout(200)
        await pg.mouse.move(620,350-64); await pg.wait_for_timeout(200)
        await pg.screenshot(path='test/ui_tower.png')
        await pg.mouse.click(1196,132); await pg.wait_for_timeout(4000)
        await pg.keyboard.press('1'); await pg.mouse.move(700,400); await pg.wait_for_timeout(200)
        await pg.screenshot(path='test/ui_aim.png')
        await pg.mouse.click(700,400); await pg.wait_for_timeout(1700)
        await pg.screenshot(path='test/ui_a10.png')
        # measure frame time during heavy action
        t = await pg.evaluate("""()=>{const T=__TD;T.G.supply=9999;for(let i=0;i<16;i++){T.build(i,['th','arty','aa','trench'][i%4]);}
          T.G.spawning=false;T.G.spawns=[];T.G.wave=11; T.startWave(); for(let i=0;i<60*25;i++)T.update(1/60);
          const n=__TD.G.enemies.length; let t0=performance.now(); for(let i=0;i<60;i++){T.update(1/60);T.draw();} return [(performance.now()-t0)/60, n];}""")
        print('ms/frame update+draw, enemies:', t)
        await pg.screenshot(path='test/ui_heavy.png')
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(200)
        await pg.screenshot(path='test/ui_pause.png')
        print('ERRS', errs[:10])
        await b.close()
asyncio.run(main())
