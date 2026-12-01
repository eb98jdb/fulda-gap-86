import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.goto('file:///home/claude/fg/out/fulda-gap-86.html?level=12'); await pg.wait_for_timeout(1200)
        r = await pg.evaluate("""()=>{const T=__TD,G=T.G; for(let i=0;i<10;i++) spawnEnemy('t72',0,350+i*25); for(let i=0;i<30;i++)T.update(1/60); const e=G.enemies[4];
          G.abilLv.f111=4; G.abil.f111=0; const ok=T.cast('f111',e.x,e.y); const log=[]; for(let i=0;i<60*8;i++){T.update(1/60); if(i%60==0) log.push(G.air.map(a=>a.k+':'+Math.round(a.p||0)).join('|')+' proj:'+G.proj.filter(p=>p.k==='nuke').length+' fl:'+(G.flash||0).toFixed(2));} return [ok, abil('f111'), G.kills, log]}""")
        print(r, errs)
        await b.close()
asyncio.run(main())
