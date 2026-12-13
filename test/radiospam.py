from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=9'); await pg.wait_for_timeout(1000)
        r = await pg.evaluate("""()=>__TD.ev(`G.hintQ=[]; G.lives=999; UNL=unlockedAt(14); G.supply=99999; SLOTS.forEach((s,i)=>build(i,['th','arty','trench','aa'][i%4]));
          const out=[]; G.wave=7; for (let w=0; w<3; w++) { startWave(); for(let s=0;s<60;s++){ for(let i=0;i<30;i++) update(1/30); const vis=G.radio.filter(m=>m.t>=0).length; out.push(vis + '/' + G.radio.length + '/' + Math.round((G.radioNext||0)-G.t)); } }
          out.join(' ')`)""")
        print(r, errs); await b.close()
asyncio.run(main())
