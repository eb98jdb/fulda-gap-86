from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=1'); await pg.wait_for_timeout(1000)
        for l in range(15):
            r = await pg.evaluate(f"()=>__TD.ev('let c=0,b=0; for(let k=0;k<4;k++){{ loadLevel({l}); c+=FLANKS.filter(f=>f.locked).length; newGame(); b+= G.bsite?1:0; }} c+\" cuts, \"+b+\" bridges /4\"')")
            print(l+1, r)
        # run mission 7 waves to see cutting happen
        await pg.evaluate("()=>__TD.ev(`loadLevel(6); while(!FLANKS.some(f=>f.locked)) loadLevel(6); newGame(); SCREEN='play'; G.hintQ=[]; G.lives=999; UNL=unlockedAt(14);`)")
        r = await pg.evaluate("()=>__TD.ev(`const f=FLANKS.find(f=>f.locked); const ow=f?f.openWave:-1; for(let w=0;w<7;w++){ if (waveReady()) startWave(); for(let i=0;i<900;i++) update(1/30); } [ow, f?f.locked:null, f?(f.felled||0)+'/'+(f.trees||[]).length:'', f?f.used:'', G.radio.map(m=>m.text).filter(t=>/lane|engineers|Chainsaws/.test(t)).join(' | ')]`)")
        print(r, errs); await b.close()
asyncio.run(main())
