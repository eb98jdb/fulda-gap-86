from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=3'); await pg.wait_for_timeout(1200)
        await pg.evaluate("()=>__TD.ev(`G.hintQ=[]; UNL=unlockedAt(14); G.abilLv.a10=3; G.abilLv.para=3; castArcLight(900,350); castSpectre(500,300); UI.radioMin=true;`)")
        for t in range(3):
            await pg.wait_for_timeout(1300)
            await pg.screenshot(path=f'test/bomb{t}.png')
        print(await pg.evaluate("()=>__TD.ev(`JSON.stringify(FX.P.filter(p=>p.ramp===RAMP.smokeL).slice(-3).map(p=>[p.x|0,p.y|0,p.z|0,p.layer,p.a,p.t.toFixed(2),p.delay]))+' '+FX.P.length+'/'+FX.MAX+' '+G.air.map(a=>a.k+':'+Math.round(a.x)+','+Math.round(a.y)).join(' ')+' cam '+camX()+','+camY()`)"), errs)
        await b.close()
asyncio.run(main())
