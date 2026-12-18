from fgpaths import ROOT, CHROME
import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:400])); pg.on('console', lambda m: m.type=='error' and errs.append('console: '+m.text[:200]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=13'); await pg.wait_for_timeout(1000)
        r = await pg.evaluate("""()=>{ window.requestAnimationFrame=()=>0; return __TD.ev(`G.hintQ=[]; HINTS_OFF=true; G.lives=99; G.supply=99999; UNL=unlockedAt(LAST);
          SLOTS.forEach((s,i)=>{ if(i<14) build(i,['trench','th','aa','arty'][i%4]); });
          const ts=['t64','pt76','grad','sa8','sa13','r145','hip','pt76','t64','hip']; ts.forEach((t,i)=>spawnEnemy(t, i%PATHS.length, 40+i*45));
          const log=[]; let shot=null;
          for(let i=0;i<30*70;i++){ update(1/30);
            if(i===30*8){ cast('a10', G.enemies[0].x, G.enemies[0].y); cast('f111', G.enemies[1].x, G.enemies[1].y); }
            if(i===30*20){ G.abil.apache=0; cast('apache', G.enemies[0]?G.enemies[0].x:600, G.enemies[0]?G.enemies[0].y:400); }
            if(i%(30*5)===0) log.push(Math.round(i/30)+'s '+G.enemies.map(e=>e.type+(e.hip?':'+e.hip.st:'')+(e.grad?':'+e.grad.st:'')+(e.free?':f'+e.free.done:'')+(e.sam?':'+e.sam.n:'')).join(',')+' sam='+G.proj.filter(p=>p.k==='sam').length+' grad='+G.proj.filter(p=>p.k==='grad').length);
          }
          log.push('swim='+!!G.swim+' kills='+JSON.stringify(G.killsBy)+' lives='+G.lives);
          log.join('|'); `) }""")
        print(r.replace('|','\n')); print('ERRS', errs); await b.close()
asyncio.run(main())
