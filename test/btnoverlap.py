from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width':1280,'height':720})
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(900)
        r = await pg.evaluate("""()=>{const G=__TD.G; G.supply=99999; const bad=new Set();
          // every menu item: button disc (r26) + label box below (y+22..y+44, ~110 wide max) must not hit another item's disc or label
          for(const type of ['trench','arty','aa','th']) for(const br of ['A','B']) for(const lv of [1,2,3,4,5]){
            G.towers=[]; const t=build(7,type); for(let k=1;k<lv;k++) upgrade(t, k===3?br:t.branch); t.smokeCd=12; G.menu={kind:'tower',tower:t}; camCentre(t.x,t.y); G.floaters=[]; draw();
            const M=menuItems(), [mx,my]=menuPos(M);
            const boxes=M.items.map(it=>{ const x=mx+it.dx, y=my+it.dy; let lw=0; if(it.cost!==undefined){ctx.font=`20px ${FU}`; lw=Math.max(30,ctx.measureText(String(it.cost)).width+14);} if(it.label){ctx.font=`18px ${FH}`; lw=Math.max(lw,ctx.measureText(it.label).width+14);} return {id:it.id, d:[x-24,y-24,x+24,y+24], l: lw?[x-lw/2,y+22,x+lw/2,y+44]:[0,0,0,0]}; });
            const hit=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
            for(const A of boxes) for(const B of boxes) if(A!==B){ if(hit(A.l,B.d)) bad.add(`${type} L${lv}${lv>3?br:''}: label of ${A.id} hits button ${B.id}`); if(hit(A.l,B.l)&&A.id<B.id) bad.add(`${type} L${lv}${lv>3?br:''}: labels ${A.id}/${B.id}`); }
          }
          G.towers=[]; G.menu={kind:'build',slot:7}; draw(); return [...bad];}""")
        print(len(r)); [print(' ',x) for x in r]; await b.close()
asyncio.run(main())
