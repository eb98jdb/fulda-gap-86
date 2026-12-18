from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=10'); await pg.wait_for_timeout(1000)
        r = await pg.evaluate("""()=>__TD.ev(`G.hintQ=[]; G.lives=999; UNL=unlockedAt(14); G.abilLv.f111=2; G.wave=5; startWave(); for(let i=0;i<900;i++) update(1/30);
          const before=G.enemies.length; const top=f19Targets(4).map(e=>e.type+':'+e.id); G.abil.f111=0; toggleAim('f111'); const aim=G.aim, cd=G.abil.f111;
          for(let i=0;i<240;i++) update(1/30); const dead=top.filter(t=>!G.enemies.some(e=>(e.type+':'+e.id)===t)).length;
          [top.join(), aim, cd, dead, G.radio.filter(m=>m.from==='GHOST 1').map(m=>m.text).join(' | ')]`)""")
        print(r, errs); await b.close()
asyncio.run(main())
