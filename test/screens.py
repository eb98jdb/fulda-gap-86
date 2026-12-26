from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300])); pg.on('console', lambda m: m.type=='error' and errs.append('console: '+m.text[:200]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(1500)
        steps = [
          "AU.init(); SCREEN='title'; draw();",
          "titleInit('select'); for(let i=0;i<5;i++) draw();",
          "selectLevel(23); for(let i=0;i<5;i++) draw();",
          "newGame(); SCREEN='play'; G.hintQ=[]; for(let i=0;i<30*20;i++){ update(1/30); if(i%15===0) { draw(); AU.loopTick(.5); } }",
          "G.paused=true; draw(); G.paused=false;",
          "G.lives=3; for(let i=0;i<30*5;i++){ update(1/30); AU.loopTick(1/30); } draw();",
          "endGame('win'); draw(); G.paper && (G.paper.closed=true); UI.aar=true; draw(); UI.aar=false;",
          "statRecord && 0; SCREEN='report'; draw(); UI.medals=true; draw(); UI.medals=false;",
          "startFinale(); for(let i=0;i<300;i++){ FIN.t+=1/30; draw(); }",
          "startCredits(); for(let i=0;i<300;i++){ FIN.ct+=1/30; draw(); }",
          "for (const L of LESSONS) { LES.stage(L); for(let i=0;i<30*8;i++){ playSteps(1/30); if(i%30===0) draw(); } for (let s=0; G.les && !G.les.end; s++) { LES.next(); draw(); if (s > 20) throw new Error('lesson '+L.k+' never ends'); } draw(); } LES.open(); draw();",
          "startEndless(); SCREEN='play'; for(let i=0;i<30*20;i++){ update(1/30); if(i%30===0) draw(); }",
          "loadLevel(0); newGame(); SCREEN='play'; G.lives=0; for(let i=0;i<120;i++) update(1/30); draw();",
        ]
        for s in steps:
            try: await pg.evaluate("(s)=>{ window.requestAnimationFrame=()=>0; return __TD.ev(s) }", s)
            except Exception as e: errs.append('STEP '+s[:40]+': '+str(e)[:250])
        print('screen', await pg.evaluate("()=>__TD.screen")); print('ERRS', errs); await b.close()
asyncio.run(main())
