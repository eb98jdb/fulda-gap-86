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
        r = await pg.evaluate("""()=>{const T=__TD,G=T.G; G.supply=9999; G.hintQ=[]; const t=T.build(5,'trench'); T.upgrade(t); for(let i=0;i<5;i++)T.update(1/60);
           camCentre(t.rx,t.ry); return [t.clay.length, t.clay.map(c=>Math.round(c.x)+','+Math.round(c.y)).join(' '), t.rx-camX(), t.ry-camY()]}""")
        print(r); await pg.wait_for_timeout(100); await pg.screenshot(path='test/clay1.png')
        x,y=r[2],r[3]; Image.open('test/clay1.png').crop((int(x)-150,int(y)-100,int(x)+150,int(y)+100)).resize((900,600),Image.NEAREST).save('test/clay1z.png')
        r = await pg.evaluate("""()=>{const T=__TD,G=T.G; const t=G.towers[0]; const nr=nearestRoad(t.rx,t.ry); const P=PATHS[nr.path];
           for(let i=0;i<8;i++) spawnEnemy('inf', nr.path, Math.max(0,nr.s-260-i*6)); let fired=0;
           for(let i=0;i<60*12;i++){T.update(1/60); const f=t.clay.filter(c=>!c.armed).length; if(f>fired){fired=f; if(fired===1){window.__f=i;}} if(fired&&i===window.__f+2) break;}
           return [fired, G.kills, G.enemies.filter(e=>e.type==='inf').length]}""")
        print(r); await pg.wait_for_timeout(30); await pg.screenshot(path='test/clay2.png')
        Image.open('test/clay2.png').crop((int(x)-150,int(y)-100,int(x)+150,int(y)+100)).resize((900,600),Image.NEAREST).save('test/clay2z.png')
        print(errs)
        await b.close()
asyncio.run(main())
