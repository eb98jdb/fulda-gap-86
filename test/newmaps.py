from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=1'); await pg.wait_for_timeout(1000)
        for li in [19,20,21,22,23]:
            r = await pg.evaluate("""(li)=>{ window.requestAnimationFrame=()=>0; return __TD.ev(`loadLevel(${li}, 12345); newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; setZoom(zMin()); draw(); PATHS.length+' paths, exits '+exitPoints().map(e=>e.label).join('/')+', places '+PLACES.map(p=>p[0]).filter(s=>s.includes('bridge')).join('/')+', slots '+SLOTS.length`) }""", li)
            print(li+1, r); await pg.screenshot(path=f'test/m{li+1}.png')
        await pg.evaluate("()=>__TD.ev(`PROGRESS.all=true; SCREEN='select'; titleInit('select'); draw();`)"); await pg.screenshot(path='test/select25.png')
        print('ERRS', errs); await b.close()
asyncio.run(main())
