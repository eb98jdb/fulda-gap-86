import asyncio
from playwright.async_api import async_playwright
from PIL import Image
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/fg/out/fulda-gap-86.html?level=9'); await pg.wait_for_timeout(1500)
        pos = await pg.evaluate("""()=>{const T=__TD,G=T.G; G.supply=99999; G.hintQ=[]; for(let i=0;i<6;i++) T.build(i,['th','arty','aa','trench'][i%4]);
           const t=G.towers[1]; const free=T.SLOTS.findIndex((s,i)=>!G.towers.some(t=>t.slot===i)); T.cast('chinook',t.x,t.y); T.cast('chinook',T.SLOTS[free][0],T.SLOTS[free][1]);
           for(let i=0;i<60*30;i++){T.update(1/60); const c=G.air.find(a=>a.k==='chinook'); if(c&&c.st==='carry'){for(let j=0;j<40;j++)T.update(1/60); break;}}
           const c=G.air.find(a=>a.k==='chinook'); camCentre(c.x,c.y);
           for(let k=0;k<3;k++) spawnEnemy('t72',0,600+k*40); for(let i=0;i<30;i++)T.update(1/60); const e=G.enemies[0]; G.abil.apache=0; T.cast('apache', c.x+150, c.y+40);
           for(let i=0;i<60*4;i++)T.update(1/60);
           return [c.x-camX(), c.y-camY()]}""")
        await pg.wait_for_timeout(50)
        await pg.screenshot(path='test/h1.png')
        x,y=pos; im=Image.open('test/h1.png'); im.crop((int(x)-200,int(y)-150,int(x)+300,int(y)+150)).resize((1000,600),Image.NEAREST).save('test/h1z.png')
        print(pos, errs)
        await b.close()
asyncio.run(main())
