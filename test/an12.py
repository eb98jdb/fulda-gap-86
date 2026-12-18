from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=10'); await pg.wait_for_timeout(1200)
        r = await pg.evaluate("""()=>{const T=__TD,G=T.G; G.supply=99999; G.hintQ=[]; G.wave=5;
          const t=T.build(5,'aa'); T.upgrade(t); T.upgrade(t); T.upgrade(t,'A'); const t2=T.build(3,'aa'); T.upgrade(t2); T.upgrade(t2);
          sovietDrop(8,0); const a=G.air[G.air.length-1]; const ang=Math.atan2(a.ty-t.y, a.tx-(WW+250)); a.sy=t.y+((WW+250)-t.x)*Math.tan(-ang)*0; 
          // aim straight over the stinger position
          const ang2=Math.atan2(t.y-a.sy, t.x-a.sx); a.ux=Math.cos(ang2); a.uy=Math.sin(ang2); a.tx=t.x-300*a.ux; a.ty=t.y-300*a.uy;
          let log=[]; for(let i=0;i<60*12;i++){T.update(1/60); if(i===60*4.5){camCentre(a.x,a.y);} if(a.down&&!log.length) log.push('down@'+i);} 
          return [log, a.hp, a.dropped, JSON.stringify(G.killsBy), t.kills, t2.kills]}""")
        print(r)
        # crash screenshot
        r = await pg.evaluate("""()=>{const T=__TD,G=T.G; sovietDrop(8,1); const a=G.air[G.air.length-1]; const t=G.towers[0]; const ang2=Math.atan2(t.y-a.sy, t.x-a.sx); a.ux=Math.cos(ang2); a.uy=Math.sin(ang2); a.tx=t.x-300*a.ux; a.ty=t.y-300*a.uy;
          for(let i=0;i<60*20;i++){T.update(1/60); if(a.down && a.fall>1.0) break;} camCentre(a.x,a.y); return [a.down, a.fall]}""")
        print(r); await pg.wait_for_timeout(80); await pg.screenshot(path='test/an_crash.png')
        await pg.evaluate("()=>{const G=__TD.G; Object.assign(G.killsBy,{inf:34,brdm:6,bmp:9,t72:5,hind:3,vdv:8,shilka:2}); G.kills=70; G.stars=2; endGame('win')}")
        await pg.wait_for_timeout(300); await pg.screenshot(path='test/an_end.png')
        await pg.evaluate("()=>{__TD.screen='play'; __TD.G.endT=null; __TD.G.paused=false}")
        await pg.mouse.move(80,123); await pg.wait_for_timeout(300); await pg.screenshot(path='test/an_kills.png')
        print(errs[:5])
        await b.close()
asyncio.run(main())
