from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width':1280,'height':720}); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(700)
        r = await pg.evaluate("""()=>{const T=__TD;T.G.supply=6000; T.G.forecast[0]='clear'; for(const [s,ty,br] of [[7,'trench','A'],[5,'th','A'],[11,'arty','A'],[8,'aa','B'],[6,'th','B']]){const t=T.build(s,ty);T.upgrade(t);T.upgrade(t);if(br)T.upgrade(t,br);}
          T.G.wave=9; T.startWave(); for(let i=0;i<60*14;i++)T.update(1/60);
          // burn some trees with a strike near woods
          const tr=TERRAIN.trees.filter(t=>dist(t.x,t.y,900,560)<350); for(let i=0;i<4;i++){const t=tr[i*5]; if(t) TF.start(t);}
          popSmoke(T.G.towers[1]); for(let i=0;i<60*4;i++)T.update(1/60);
          camCentre(900,560); T.draw();
          return [T.G.enemies.length, T.G.enemies.filter(e=>e.vis).length, TF.burning.length, T.G.smokes.length];}""")
        print(r)
        await pg.screenshot(path='test/fow1.png')
        await pg.evaluate("()=>{__TD.cast('sat'); for(let i=0;i<60*.9;i++)__TD.update(1/60); __TD.draw();}")
        await pg.screenshot(path='test/fow2.png')
        await pg.evaluate("()=>{__TD.cast('therm'); for(let i=0;i<60*2;i++)__TD.update(1/60); camCentre(1200,400); __TD.draw();}")
        await pg.screenshot(path='test/fow3.png')
        print(errs); await b.close()
asyncio.run(main())
