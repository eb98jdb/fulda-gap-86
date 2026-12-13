from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=9'); await pg.wait_for_timeout(1000)
        r = await pg.evaluate("""()=>__TD.ev(`G.hintQ=[]; G.lives=999; UNL=unlockedAt(14); G.supply=999; SLOTS.slice(0,6).forEach((s,i)=>build(i,'trench'));
          const log=[]; const say=RADIO.say.bind(RADIO); RADIO.say=(f,t,o)=>{ if(/FLIGHT/.test(f)) log.push(f+': '+t); return say(f,t,o); };
          G.wave=6; startWave(); for(let k=0;k<60;k++){ G.sairT=0; for(let i=0;i<60;i++) update(1/30); if (G.f15cd>0 && k%8===0) G.f15cd=0; }
          log.join(' || ')`)""")
        print(r[:1500], errs); await b.close()
asyncio.run(main())
