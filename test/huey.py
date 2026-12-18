from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width':1280,'height':720}); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(700)
        r = await pg.evaluate("""()=>{const T=__TD;T.G.supply=3000;T.G.forecast[0]='clear';T.G.forecast[1]='clear'; const tr=T.build(7,'trench');T.upgrade(tr);T.upgrade(tr);
          T.startWave(); tr.soldiers[0].hp=10; tr.soldiers[1].alive=false; tr.soldiers[1].deadT=50; T.G.resupT=0.5;
          let shot=null; for(let i=0;i<60*14;i++){T.update(1/60); const h=T.G.air.find(a=>a.k==='huey'); if(h&&h.st==='hover'&&!shot){shot=1; camCentre(h.x,h.y); T.draw(); window.__shot=true; break;}}
          return [JSON.stringify(T.G.air.map(a=>[a.k,a.st])), tr.soldiers.map(s=>[s.alive, Math.round(s.hp)])];}""")
        print(r)
        await pg.screenshot(path='test/huey1.png')
        r2 = await pg.evaluate("()=>{const T=__TD; for(let i=0;i<60*3;i++)T.update(1/60); T.draw(); const tr=T.G.towers[0]; return [tr.boost, tr.soldiers.map(s=>[s.alive, Math.round(s.hp), s.law||0])]}")
        print(r2)
        await pg.screenshot(path='test/huey2.png')
        print(errs); await b.close()
asyncio.run(main())
