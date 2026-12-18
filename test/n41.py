from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=10'); await pg.wait_for_timeout(1200)
        r = await pg.evaluate("""()=>{const T=__TD,G=T.G; G.supply=9999; G.hintQ=[]; for(let i=0;i<8;i++){const t=T.build(i,['th','arty','aa','trench'][i%4]); T.upgrade(t);} T.startWave(); setWeather('night'); G.forecast=G.forecast.map(()=> 'night');
           for(let i=0;i<60*25;i++)T.update(1/60); const e=G.enemies.find(e=>!e.air); if(e) camCentre(e.x,e.y); return [G.flares.length, WXV.night.toFixed(2), G.towers.map(t=>t.kills+':'+(t.rank||0)).join(' ')]}""")
        print('night', r); await pg.wait_for_timeout(200); await pg.screenshot(path='test/night.png')
        r = await pg.evaluate("""()=>{const T=__TD,G=T.G; G.towers[0].kills=30; rosterCheck(G.towers[0]); endGame('lose'); return [JSON.stringify(PROGRESS.roster).slice(0,200)]}""")
        print('roster', r)
        await pg.evaluate("()=>{titleInit('select'); UI.sp='roster'}"); await pg.wait_for_timeout(300); await pg.screenshot(path='test/roster.png')
        r = await pg.evaluate("""()=>{startEndless(); const T=__TD,G=T.G; G.supply=9999; for(let i=0;i<10;i++){const t=T.build(i,['th','arty','aa','trench'][i%4]);} T.startWave(); for(let i=0;i<60*120;i++){T.update(1/60); if(G.countdown!==null && G.countdown<20) T.startWave(); if(T.screen!=='play')break;} return [G.endless, G.wave, WAVES.length, T.screen, G.lives]}""")
        print('endless', r)
        await pg.evaluate("()=>{const G=__TD.G; G.lives=0; for(let i=0;i<200;i++)__TD.update(1/60)}"); await pg.wait_for_timeout(300); await pg.screenshot(path='test/endless_end.png')
        print(await pg.evaluate("()=>JSON.stringify(PROGRESS.endless)"), errs[:5])
        await b.close()
asyncio.run(main())
