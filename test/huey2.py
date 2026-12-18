from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width':1280,'height':720}); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(700)
        r = await pg.evaluate("""()=>{const T=__TD;T.G.supply=3000;T.G.forecast=T.G.forecast.map(()=> 'clear'); const tr=T.build(7,'trench');T.upgrade(tr);T.upgrade(tr);
          T.startWave(); T.G.resupT=999; for(let i=0;i<60*3;i++)T.update(1/60);
          const st=()=>tr.soldiers.map(s=>(s.temp?'T':'')+(s.away?'A':'')+(s.alive?'+':'x')+Math.round(s.hp)).join(' ');
          const log=[];
          tr.soldiers[0].hp=20; tr.soldiers[1].alive=false; tr.soldiers[1].deadT=50;
          launchHuey(tr,'dustoff'); let shot=false;
          for(let i=0;i<60*40;i++){T.update(1/60); const h=T.G.air.find(a=>a.k==='huey'); if(i%120==0) log.push((h?h.st+h.trip:'none')+' | '+st()); if(h&&h.st==='hover'&&h.trip===1&&!shot&&h.hov<2){shot=true; camCentre(h.x,h.y); T.draw(); window.__s=1;} if(!h&&i>300)break;}
          log.push('after dustoff | '+st());
          launchHuey(tr,'troops'); for(let i=0;i<60*12;i++)T.update(1/60); log.push('troops | '+st());
          for(let i=0;i<60*46;i++)T.update(1/60); log.push('temps expired | '+st());
          return log;}""")
        print('\n'.join(r)); print(errs); await b.close()
asyncio.run(main())
