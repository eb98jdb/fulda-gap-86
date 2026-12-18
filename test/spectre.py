from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=6'); await pg.wait_for_timeout(1000)
        await pg.evaluate("""()=>__TD.ev(`G.hintQ=[]; HINTS_OFF=true; G.lives=99; G.forecast=G.forecast.map(()=>'clear'); UNL=unlockedAt(14); G.supply=9999; SLOTS.slice(0,10).forEach((s,i)=>build(i,'trench')); G.wave=4; startWave(); for(let i=0;i<600;i++) update(1/30);
          G.abilLv.para=3; const e=G.enemies.filter(e=>!e.air)[2]; castSpectre(e.x,e.y); while(!G.air.some(a=>a.k==='ac130'&&a.st==='orbit')) update(1/30); for(let i=0;i<120;i++) update(1/30); const s=G.air.find(a=>a.k==='ac130'); camCentre(s.cx,s.cy);`)""")
        print(await pg.evaluate("()=>__TD.ev('JSON.stringify(G.air.filter(a=>a.k===\"ac130\").map(a=>[a.st,Math.round(a.cx),Math.round(a.cy),a.r,a.dur]))')")); print(await pg.evaluate("()=>__TD.ev('window.__c=0; const o=drawSpectreOverlay; drawSpectreOverlay=function(){ window.__c++; return o(); }; draw(); [window.__c, SCREEN, typeof drawFlankRoutes]')")); await pg.wait_for_timeout(1500); await pg.screenshot(path='test/spec.png')
        print(errs); await b.close()
asyncio.run(main())
