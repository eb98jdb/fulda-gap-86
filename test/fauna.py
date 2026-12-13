from fgpaths import ROOT, CHROME
import asyncio, sys
from playwright.async_api import async_playwright
from PIL import Image
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=1'); await pg.wait_for_timeout(1200)
        for li in [1,4,5,7,11]:
            r = await pg.evaluate(f"""()=>{{__TD.loadLevel({li-1}); __TD.newGame(); const G=__TD.G; G.hintQ=[]; const c={{}}; for(const a of AMB.animals) c[a.kind]=(c[a.kind]||0)+1; for(const b of AMB.birds) c[b.kind]=(c[b.kind]||0)+1;
              const a=AMB.animals.find(a=>a.kind==='cow'||a.kind==='sheep')||AMB.animals[0]; if(a) camCentre(a.x,a.y); return [JSON.stringify(c), a&&[a.x-camX(),a.y-camY()]]}}""")
            print(li, r[0])
            await pg.wait_for_timeout(250)
            if r[1]:
                x,y=r[1]; await pg.screenshot(path=f'test/fa{li}.png'); Image.open(f'test/fa{li}.png').crop((int(x)-160,int(y)-100,int(x)+160,int(y)+100)).resize((960,600),Image.NEAREST).save(f'test/fa{li}z.png')
        # scare + kill test
        r = await pg.evaluate("""()=>{__TD.loadLevel(0); __TD.newGame(); const a=AMB.animals[0]; const n0=AMB.animals.filter(a=>a.alive).length; FX.explode(a.x+5,a.y,1.2); for(let i=0;i<60;i++) __TD.update(1/60);
           const fleeing=AMB.animals.filter(a=>a.st==='flee').length; camCentre(a.x,a.y); return [n0, AMB.animals.filter(a=>a.alive).length, fleeing, AMB.feathers.length]}""")
        print('scare', r)
        await pg.wait_for_timeout(200); await pg.screenshot(path='test/fa_scare.png')
        # tank run-over
        r = await pg.evaluate("""()=>{const G=__TD.G; const e=spawnEnemy('t72',0,300); const q=pathAt(e.P,330); AMB.add('cow',q.x+40,q.y); const c=AMB.animals[AMB.animals.length-1]; if(c){c.x=q.x;c.y=q.y;} for(let i=0;i<60*3;i++){ if(c&&c.alive&&c.st!=='flee'){} __TD.update(1/60);} return [c&&c.alive, c&&c.st]}""")
        print('runover', r, errs[:5])
        await b.close()
asyncio.run(main())
