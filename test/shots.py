import asyncio
from playwright.async_api import async_playwright
SETUP = "G.hintQ=[]; G.lives=20; UNL=unlockedAt(14); G.supply=99999; FOW.on=false; SLOTS.forEach((s,i)=>{ const t=['th','arty','trench','aa'][i%4]; build(i,t); }); G.towers.forEach(t=>{ for(let k=0;k<2;k++) try{ upgrade(t); }catch(e){} }); G.supply=640;"
async def scene(pg, name, lv, pre, waves, secs, post, zoom=1, center=None):
    await pg.goto(f'file:///home/claude/fg/out/fulda-gap-86.html?level={lv}'); await pg.wait_for_timeout(1000)
    await pg.evaluate("()=>__TD.ev(`"+SETUP+pre+"`)")
    for w in range(waves):
        await pg.evaluate("()=>__TD.ev(`if (waveReady()) startWave(); for(let i=0;i<300;i++) update(1/30);`)")
    await pg.evaluate(f"()=>__TD.ev(`for(let i=0;i<{secs*30};i++) update(1/30); {post}; G.hintQ=[]; G.hint=null; G.radio=[]; G.cards=[]; G.banner=null; UI.radioMin=false; setZoom({zoom}); {center or ''}`)")
    await pg.wait_for_timeout(700)
    await pg.screenshot(path=f'shots/{name}.png')
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        # title
        await pg.goto('file:///home/claude/fg/out/fulda-gap-86.html?level=10'); await pg.wait_for_timeout(1000)
        await pg.evaluate("()=>__TD.ev(`SCREEN='title'; for(let i=0;i<200;i++) update(1/30);`)"); await pg.wait_for_timeout(2500)
        await pg.screenshot(path='shots/01_title.png')
        await scene(pg,'02_battle_autumn',9,"",5,6,"",1.25,"const e=G.enemies.filter(e=>!e.air)[3]||G.enemies[0]; if(e) camCentre(e.x,e.y);")
        await scene(pg,'03_winter_big_map',12,"",6,8,"",0)
        await scene(pg,'04_arc_light',8,"",4,3,"G.abilLv.a10=3; const e=G.enemies.filter(e=>!e.air)[2]; if(e) castArcLight(e.x,e.y); for(let i=0;i<80;i++) update(1/30);",1,"const s=G.air[0]; if(s) camCentre(s.x,s.y+80);")
        await scene(pg,'05_dusk_battle',7,"",8,5,"",1.1,"const e=G.enemies.filter(e=>!e.air)[2]||G.enemies[0]; if(e) camCentre(e.x,e.y);")
        await scene(pg,'06_thermal',11,"",5,4,"G.thermT=20; for(let i=0;i<40;i++) update(1/30);",1,"const e=G.enemies[2]; if(e) camCentre(e.x,e.y);")
        await scene(pg,'07_spectre',6,"",5,3,"G.abilLv.para=3; const e=G.enemies.filter(e=>!e.air)[1]; if(e) castSpectre(e.x,e.y); for(let i=0;i<150;i++) update(1/30);",1.3,"const s=G.air.find(a=>a.k==='ac130'); if(s) camCentre(s.cx??s.x, s.cy??s.y);")
        print(errs); await b.close()
asyncio.run(main())
