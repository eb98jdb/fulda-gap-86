from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=3'); await pg.wait_for_timeout(1200)
        await pg.evaluate("()=>__TD.ev(`G.hintQ=[]; G.sairT=999; ['su25','mig23','su22','su22'].forEach((k,i)=>G.air.push({ k, enemy: true, isPlane: true, x: 640+i*170, y: 330, sx: 640+i*170, sy: 330, ux:-1, uy:0, ang:Math.PI, p: 0, spd: 120, tgt: {x:0,y:0}, fired: true, hp: 100, max: 100, alive: true, air: true, r: 22, z: 0, arm: 1 }));`)")
        for v in [0.1, 0.3, 0.5, 0.8]:
            await pg.evaluate(f"()=>__TD.ev(`(()=>{{const a=G.air.filter(a=>a.enemy&&!a.down)[0]; const r=Math.random; Math.random=()=>{v}; hurtPlane(a,1e6); Math.random=r;}})()`)")
        print(await pg.evaluate("()=>__TD.ev(`camX()+','+camY()+' '+G.air.filter(a=>a.enemy).map(a=>a.k+':'+a.mode+':'+Math.round(a.x)+','+Math.round(a.y)).join()`)"))
        for t in range(4):
            await pg.evaluate('()=>{for(let i=0;i<10;i++)__TD.update(1/60*1.5); __TD.draw();}')
            await pg.screenshot(path=f'test/cr{t}.png')
        print(errs); await b.close()
asyncio.run(main())
