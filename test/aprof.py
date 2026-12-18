from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.add_init_script("""(()=>{const P=AudioContext.prototype; window.__N={}; for (const k of Object.getOwnPropertyNames(P)) if (k.startsWith('create')) { const f=P[k]; P[k]=function(...a){ __N[k]=(__N[k]||0)+1; return f.apply(this,a); }; } })()""")
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=12'); await pg.wait_for_timeout(1000)
        await pg.mouse.click(640,360); await pg.wait_for_timeout(300)
        await pg.evaluate("()=>__TD.ev(`G.hintQ=[]; G.lives=999; UNL=unlockedAt(14); G.supply=99999; SLOTS.forEach((s,i)=>build(i, ['th','arty','trench','aa'][i%4])); AU.init();`)")
        peaks=[]
        for w in range(6):
            await pg.evaluate("()=>__TD.ev(`if (waveReady()) startWave(); window.__N={}; AU.pk=0;`)")
            for k in range(20):
                await pg.wait_for_timeout(500)
                peaks.append(await pg.evaluate("()=>__TD.ev('AU.active')"))
            print(w, await pg.evaluate("()=>JSON.stringify(window.__N)"), 'active max', max(peaks[-20:]), 'enemies', await pg.evaluate("()=>__TD.ev('G.enemies.length')"))
        print(errs); await b.close()
asyncio.run(main())
