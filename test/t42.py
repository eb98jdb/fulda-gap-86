from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html'); await pg.wait_for_timeout(1000)
        async def press(i):   # a button by its name, wherever the screen has it today
            xy = await pg.evaluate("i=>__TD.ev(`(()=>{const h=UI.prev.find(q=>q.id==='${i}'); return h?[h.x+h.w/2,h.y+h.h/2]:null})()`)", i)
            if not xy: print('FAIL: no button', i); return
            await pg.mouse.click(*xy); await pg.wait_for_timeout(400)
        await press('deploy')
        await pg.screenshot(path='test/t_sel.png')
        await press('s_tut')
        await pg.screenshot(path='test/t_tut0.png')
        # the first lesson on the list, by mouse (07f_lessons.js): choose the site, build the trench, the battle runs on
        await press('les_t_trench'); await pg.wait_for_timeout(2500)
        lit = "()=>__TD.ev('LES.lit()')"; step = "()=>__TD.ev('[G.les.k, G.les.step]')"
        await press('les_next'); await pg.wait_for_timeout(1000)
        for i in range(2):
            a = await pg.evaluate(lit); await pg.mouse.click(a[0], a[1]); await pg.wait_for_timeout(1200); print('step', await pg.evaluate(step))
        built = await pg.evaluate("()=>__TD.ev('G.towers.length')"); print('step', await pg.evaluate(step), 'trenches', built, await pg.evaluate("()=>[BATTLE.playing, MUSIC.playing]"))
        if not built: print('FAIL: the first lesson did not build a trench')
        await pg.evaluate("()=>{for(let i=0;i<60*40;i++)__TD.update(1/60)}"); await pg.wait_for_timeout(400)
        await pg.screenshot(path='test/t_tut5.png')
        # thermal perf
        t = await pg.evaluate("()=>{const G=__TD.G; G.thermT=20; let t0=performance.now(); for(let i=0;i<40;i++) __TD.draw(); const a=(performance.now()-t0)/40; G.thermT=0; t0=performance.now(); for(let i=0;i<40;i++) __TD.draw(); return [a,(performance.now()-t0)/40]}")
        print('draw ms thermal/normal', t)
        await pg.evaluate("()=>{__TD.G.thermT=20}"); await pg.wait_for_timeout(300); await pg.screenshot(path='test/t_therm2.png'); await pg.evaluate("()=>{__TD.G.thermT=0}")
        # finish a mission, AAR
        await pg.evaluate("()=>__TD.ev(`loadLevel(0, 3); newGame(); SCREEN = 'play'; G.lives = 999;`)")
        await pg.evaluate("()=>{const G=__TD.G; for(let w=0;w<3;w++){ __TD.startWave(); for(let i=0;i<60*40;i++)__TD.update(1/60);} }"); await pg.wait_for_timeout(300)
        print('screen', await pg.evaluate("()=>__TD.screen"))
        await pg.mouse.click(806+62, 170); await pg.wait_for_timeout(300); await pg.screenshot(path='test/t_aar.png')
        print(errs[:5])
        await b.close()
asyncio.run(main())
