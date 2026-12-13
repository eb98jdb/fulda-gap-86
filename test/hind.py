from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
from PIL import Image
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=10'); await pg.wait_for_timeout(1200)
        r = await pg.evaluate("""()=>{const T=__TD,G=T.G; G.supply=99999; G.hintQ=[]; for(let i=0;i<8;i++){const t=T.build(i,['th','arty'][i%2]); T.upgrade(t);T.upgrade(t);}
          const hs=[]; for(let i=0;i<4;i++){const e=spawnEnemy('hind',i%2,i*60); e.hp=e.max=99999; hs.push(e);} hs[0].drop={at:hs[0].P.len*.4,n:5,k:0,dt:0,t:-1};
          let sup=0, inf0=0, shot=false, xy=null; for(let i=0;i<60*40;i++){T.update(1/60); sup=Math.max(sup,G.towers.filter(t=>t.supT>0).length);
            if(hs[0].drop.t>1.8 && hs[0].drop.t<3 && !shot){shot=true; camCentre(hs[0].x,hs[0].y); xy=[hs[0].x-camX(), hs[0].y-camY()]; break;}}
          return [sup, G.enemies.filter(e=>e.type==='inf').length, hs.map(h=>h.alive), xy, friendlySoldiers().length]}""")
        print(r)
        await pg.wait_for_timeout(60); await pg.screenshot(path='test/hind.png')
        if r[3]:
            x,y=r[3]; Image.open('test/hind.png').crop((int(x)-200,int(y)-130,int(x)+200,int(y)+130)).resize((800,520),Image.NEAREST).save('test/hindz.png')
        r = await pg.evaluate("""()=>{const T=__TD,G=T.G; for(let i=0;i<60*30;i++)T.update(1/60); return [G.lives, G.enemies.length, friendlySoldiers().length]}""")
        print(r, errs[:5])
        await b.close()
asyncio.run(main())
