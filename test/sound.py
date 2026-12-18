from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300])); pg.on('console', lambda m: m.type=='error' and errs.append('console: '+m.text[:200]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=1'); await pg.wait_for_timeout(1000)
        r = await pg.evaluate("""async ()=>{ window.requestAnimationFrame=()=>0; return __TD.ev(`(async()=>{ AU.init(); await AU.ctx.resume(); TTS.mode=2;
          loadLevel(22, 5); newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.lives=4; G.supply=99999; UNL=unlockedAt(LAST);
          SLOTS.slice(0,12).forEach((s,i)=>build(i,['trench','th','arty','aa','ce'][i%5])); startWave();
          ['t72','bmp','btr70','hind','hip','sa8','grad','t64'].forEach((t,i)=>spawnEnemy(t,i%PATHS.length,100+i*40));
          let maxA=0, t0=performance.now(), tick=0;
          for(let i=0;i<30*40;i++){ update(1/30); const a=performance.now(); AU.loopTick(1/30); tick+=performance.now()-a; if(i%30===0){ const e=G.enemies.find(e=>!e.air); if(e){ G.abil.a10=0; G.abil.f111=0; cast(i%60?'a10':'f111', e.x, e.y); G.abil.mines=0; cast('mines', e.x+40, e.y); } } maxA=Math.max(maxA, AU.active); if(i%10===0) draw(); }
          FX.explode(500,400,1.6,{kind:'mine'}); FX.explode(600,400,1.4,{metal:true}); FX.explode(700,400,1,{kind:'cluster'}); FX.explode(800,300,1,{air:true});
          for (const k of ['tow','law','hellfire','stinger','shturm','kobra','sam8','sam13','grad','rockets','aam',undefined]) AU.missile(600,k);
          AU.rifle(500,true); AU.rifle(500); AU.bushmaster(500); AU.upgrade(500); AU.sell(500); AU.bell(500); AU.siren(); AU.chirp(); AU.cricket(); AU.distantMG(); AU.heartbeat();
          RADIO.say('SABRE 3','Contact! Tanks on the road, we are taking fire!',{pri:2}); RADIO.say('cmd','All stations, hold your positions.'); for(let i=0;i<60;i++) RADIO.update(1/30);
          return 'maxActive '+maxA+' of '+AU.MAXV+', loopTick avg ms '+(tick/1200).toFixed(3)+', ctx '+AU.ctx.state+', loops '+Object.keys(AU.loops||{}).join(',')+', track gain '+AU.loops.track.g.gain.value.toFixed(3)+' rotS '+AU.loops.rotS.g.gain.value.toFixed(3);
        })()`) }""")
        print(r); print('ERRS', errs); await b.close()
asyncio.run(main())
