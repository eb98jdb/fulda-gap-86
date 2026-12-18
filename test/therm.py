from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html'); await pg.wait_for_timeout(1000)
        await pg.mouse.click(100,100); await pg.wait_for_timeout(3000)
        print(await pg.evaluate("()=>[AU.ctx&&AU.ctx.state, MUSIC.playing, MUSIC.step]"))
        await pg.screenshot(path='test/t_title.png')
        await pg.evaluate("()=>{__TD.selectLevel(9); __TD.newGame()}"); await pg.wait_for_timeout(500)
        print(await pg.evaluate("()=>[MUSIC.playing]"))
        await pg.evaluate("""()=>{const T=__TD,G=T.G; G.supply=99999; G.hintQ=[]; for(let i=0;i<10;i++) T.build(i,['th','arty','aa','trench'][i%4]); T.startWave(); for(let i=0;i<60*40;i++)T.update(1/60); for(let i=0;i<60*6;i++)T.update(1/60); const e=G.enemies.find(e=>!e.air); if(e) camCentre(e.x,e.y); G.abil.therm=0; T.cast('therm');}""")
        await pg.wait_for_timeout(1200); await pg.screenshot(path='test/t_therm.png')
        t = await pg.evaluate("()=>{let t0=performance.now(); for(let i=0;i<30;i++) __TD.draw(); return (performance.now()-t0)/30}")
        print('draw ms', t, errs[:5])
        await b.close()
asyncio.run(main())
