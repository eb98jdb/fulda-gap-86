from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html'); await pg.wait_for_timeout(1000)
        await pg.mouse.click(640,536); await pg.wait_for_timeout(300)
        await pg.screenshot(path='test/t_sel.png')
        await pg.mouse.click(694+59, 60); await pg.wait_for_timeout(500)
        await pg.screenshot(path='test/t_tut0.png')
        # step 0: click slot
        xy = await pg.evaluate("()=>{const s=SLOTS[__TD.G.tut.slot]; return [s[0]-camX(), s[1]-camY()]}")
        await pg.mouse.click(*xy); await pg.wait_for_timeout(300); await pg.screenshot(path='test/t_tut1.png')
        await pg.mouse.click(xy[0]-46, xy[1]-46); await pg.wait_for_timeout(300)
        print('step', await pg.evaluate("()=>__TD.G.tut.step"))
        await pg.evaluate("()=>{const G=__TD.G; G.tut.rallied=true; __TD.build(G.tut.slot===0?1:0,'arty'); __TD.startWave()}"); await pg.wait_for_timeout(500)
        print('step', await pg.evaluate("()=>__TD.G.tut.step"), await pg.evaluate("()=>[BATTLE.playing, MUSIC.playing]"))
        await pg.evaluate("()=>{for(let i=0;i<60*40;i++)__TD.update(1/60)}"); await pg.wait_for_timeout(200)
        print('step', await pg.evaluate("()=>__TD.G.tut.step"))
        await pg.screenshot(path='test/t_tut5.png')
        # thermal perf
        t = await pg.evaluate("()=>{const G=__TD.G; G.thermT=20; let t0=performance.now(); for(let i=0;i<40;i++) __TD.draw(); const a=(performance.now()-t0)/40; G.thermT=0; t0=performance.now(); for(let i=0;i<40;i++) __TD.draw(); return [a,(performance.now()-t0)/40]}")
        print('draw ms thermal/normal', t)
        await pg.evaluate("()=>{__TD.G.thermT=20}"); await pg.wait_for_timeout(300); await pg.screenshot(path='test/t_therm2.png'); await pg.evaluate("()=>{__TD.G.thermT=0}")
        # finish, AAR
        await pg.evaluate("()=>{const G=__TD.G; for(let w=0;w<3;w++){ __TD.startWave(); for(let i=0;i<60*40;i++)__TD.update(1/60);} }"); await pg.wait_for_timeout(300)
        print('screen', await pg.evaluate("()=>__TD.screen"))
        await pg.mouse.click(806+62, 170); await pg.wait_for_timeout(300); await pg.screenshot(path='test/t_aar.png')
        print(errs[:5])
        await b.close()
asyncio.run(main())
