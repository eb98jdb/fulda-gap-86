from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=1'); await pg.wait_for_timeout(1000)
        await pg.evaluate("()=>__TD.ev(`startEndless(); SCREEN='play'; G.hintQ=[]; G.lives=999; G.supply=9999; SLOTS.forEach((s,i)=>build(i,['th','arty','trench','aa'][i%4])); for(let w=0;w<6;w++){ if (waveReady()) startWave(); for(let i=0;i<600;i++) update(1/30); }`)")
        await pg.wait_for_timeout(500)
        res = await pg.evaluate("""()=>__TD.ev(`const out=[]; for (const t of G.towers) { const x=sX(t.x), y=sY(t.y); if (x<40||x>1240||y<40||y>680) continue; G.menu=null; G.sel=null; const h=hitAt(x,y); onClick(x,y); out.push((G.menu?'M':'-') + (h ? '['+(h.id||'?')+']' : '')); } [out.join(' '), G.aim, G.cards.length, G.paused, SCREEN]`)""")
        print(res, errs); await b.close()
asyncio.run(main())
