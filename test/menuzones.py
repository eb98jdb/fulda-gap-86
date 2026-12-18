from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width':1280,'height':720})
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(900)
        r = await pg.evaluate("""()=>{const G=__TD.G; G.supply=99999; const bad=[];
          const zones=[[0,628,470,720],[1048,586,1280,720],[0,0,480,104],[1080,0,1280,110]];
          for(let si=0;si<SLOTS.length;si++){ for(const kind of ['build','tower']){
            G.towers=[]; G.menu=null; let M;
            if(kind==='build'){ G.menu={kind:'build',slot:si}; } else { const t=build(si,'th'); upgrade(t);upgrade(t);upgrade(t,'A'); G.menu={kind:'tower',tower:t}; }
            for(const [cxw,cyw] of [[SLOTS[si][0],SLOTS[si][1]],[SLOTS[si][0]-500,SLOTS[si][1]-300],[SLOTS[si][0]+500,SLOTS[si][1]+300]]){
              camCentre(cxw,cyw); draw();
              for(const h of UI.prev.filter(h=>h.r===26 && !String(h.id).startsWith('wave'))){ // menu buttons
                const box=[h.cx-26,h.cy-26,h.cx+26,h.cy+46];
                for(const z of zones) if(box[0]<z[2]&&box[2]>z[0]&&box[1]<z[3]&&box[3]>z[1]) bad.push(kind+' slot'+si+' '+h.id+' @'+Math.round(h.cx)+','+Math.round(h.cy));
              }}}}
          return bad;}""")
        print(len(r), r[:10]); await b.close()
asyncio.run(main())
