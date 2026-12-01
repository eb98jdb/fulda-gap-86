import asyncio
from playwright.async_api import async_playwright
from PIL import Image
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.goto('file:///home/claude/fg/out/fulda-gap-86.html?level=12'); await pg.wait_for_timeout(1200)
        setup = """const T=__TD,G=T.G; G.supply=99999; G.hintQ=[]; FOW.on=false; for(let i=0;i<14;i++) spawnEnemy(i%3?'bmp':'t72', i%2, 350+i*25); for(let i=0;i<30;i++)T.update(1/60); const e=G.enemies[6];"""
        r = await pg.evaluate("()=>{"+setup+""" T.build(4,'th'); G.abilLv.f111=3; G.abilLv.para=3; G.abil.f111=0; const ok=T.cast('f111',e.x,e.y); camCentre(e.x,e.y);
           let i=0; for(;i<60*12;i++){T.update(1/60); if(G.proj.some(p=>p.src==='b52') && G.air.some(a=>a.k==='b52' && a.next>14)) break;} return [ok, G.kills, i]}""")
        print('arclight', r); await pg.wait_for_timeout(60); await pg.screenshot(path='test/s_arc.png')
        r = await pg.evaluate("()=>{const T=__TD,G=T.G; for(let i=0;i<60*6;i++)T.update(1/60); return [G.kills, G.bonus]}")
        print('arclight done', r)
        r = await pg.evaluate("()=>{"+setup+""" G.abilLv.f111=2; G.abil.f111=0; const k0=G.kills; const tg=f19Targets(e.x,e.y,abil('f111')).map(t=>t.type).join(); const ok=T.cast('f111',e.x,e.y); camCentre(e.x,e.y); let shot=false; for(let i=0;i<60*6;i++){T.update(1/60); if(!shot && G.proj.some(p=>p.k==='lgb'&&p.t>.9)){shot=true; break;}} return [ok, tg]}""")
        print('f19', r); await pg.wait_for_timeout(40); await pg.screenshot(path='test/s_f19.png')
        r = await pg.evaluate("()=>{const T=__TD,G=T.G; const k0=G.kills; for(let i=0;i<60*4;i++)T.update(1/60); return [G.kills-k0]}")
        print('f19 kills', r)
        r = await pg.evaluate("()=>{"+setup+""" G.abil.para=0; const ok=T.cast('para',e.x,e.y); camCentre(e.x,e.y); for(let i=0;i<60*9;i++)T.update(1/60); return [ok, G.air.filter(a=>a.k==='ac130').map(a=>a.st).join(), G.kills]}""")
        print('spectre', r); await pg.wait_for_timeout(60); await pg.screenshot(path='test/s_spec.png')
        await pg.mouse.move(50+1*76, 666); await pg.wait_for_timeout(200)
        await pg.evaluate("()=>{__TD.G.abilLv.f111=4}"); await pg.wait_for_timeout(200); await pg.screenshot(path='test/s_bar.png')
        r = await pg.evaluate("()=>{"+setup+""" G.abil.f111=0; G.abilLv.f111=4; const ok=T.cast('f111',e.x,e.y); camCentre(e.x,e.y); let k0=G.kills; for(let i=0;i<60*20;i++){T.update(1/60); if(G.flash>0 && G.flash<1.0) break;} return [ok, G.kills-k0, G.enemies.length, G.towers.length]}""")
        print('nuke', r); await pg.mouse.move(800,690); await pg.wait_for_timeout(30); await pg.screenshot(path='test/s_nuke1.png')
        await pg.evaluate("()=>{for(let i=0;i<60*3;i++)__TD.update(1/60)}"); await pg.wait_for_timeout(60); await pg.screenshot(path='test/s_nuke2.png')
        print(errs[:5])
        await b.close()
asyncio.run(main())
