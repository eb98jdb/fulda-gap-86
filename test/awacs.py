from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300]+' '+(e.stack or '')[:300]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(900)
        # does the E-3 always fly nose-first? compare its heading with its actual direction of travel, orbit and exit
        print('heading', await pg.evaluate("""()=>__TD.ev(`(()=>{ loadLevel(8,77); newGame(); SCREEN='play'; G.hintQ=[]; G.wave=1; launchE3(); const a = G.air.find(a=>a.k==='e3'); let worst = 0, n = 0, px = a.x, py = a.y, gone = false, exitAng = [];
          for (let i=0;i<30*100;i++){ update(1/30); if (!G.air.includes(a)) { gone = true; break; } const dx = a.x - px, dy = a.y - py; if (Math.hypot(dx,dy) > .5) { let d = Math.abs(angDiff(a.ang, Math.atan2(dy, dx))); worst = Math.max(worst, d); n++; } px = a.x; py = a.y; }
          return { worstDeg: Math.round(worst * 180 / Math.PI), samples: n, leftMap: gone, t: Math.round(G.t) }; })()`)"""))
        # Bear heads-up a wave ahead when an E-3 is up
        print('bear', await pg.evaluate("""()=>__TD.ev(`(()=>{ loadLevel(20,77); newGame(); SCREEN='play'; G.hintQ=[]; G.lives=99; G.supply=99999; for (let i=0;i<6;i++) build(i, ['th','aa','trench','arty','aa','th'][i]);
          const at = Math.max(2, Math.ceil(WAVES.length * .55)); const log=[]; const rs=RADIO.say.bind(RADIO); RADIO.say=(w,t,o)=>{ log.push(G.wave+'|'+w+': '+t); return rs(w,t,o); };
          let warnWave = null, bearWave = null;
          for (let w=0; w<at+1; w++) { startWave(); if (w === at - 2) { G.e3Cd = 0; } for (let i=0;i<30*12;i++){ update(1/30); if (warnWave===null && G.bearWarned) warnWave = G.wave; if (bearWave===null && G.air.some(a=>a.k==='tu95')) bearWave = G.wave; } G.enemies.forEach(e=>e.alive=false); G.spawns=[]; G.spawning=false; G.countdown = 1; for (let i=0;i<30*3;i++) update(1/30); }
          RADIO.say=rs; return { bearAt: at, warnWave, bearWave, early: !!(G.bearAim && G.bearAim.early) || warnWave !== null, log: log.filter(l=>/Bear|heavy|Tu-95/.test(l)).slice(0,4) }; })()`)"""))
        # DZ menu: one of each, greyed when out or full
        print('dz', await pg.evaluate("""()=>__TD.ev(`(()=>{ loadLevel(12,77); newGame(); SCREEN='play'; G.hintQ=[]; G.supply=99999; UNL=unlockedAt(LAST); const dz = build(4,'dz'); upgrade(dz); for (let i=0;i<30;i++) update(1/30);
          const st = () => { G.menu={kind:'tower',tower:dz}; return menuItems().items.filter(i=>i.id.startsWith('op_')).map(i=>i.id.slice(3)+':'+(i.grey ? i.label : 'buy')).join(' '); };
          const a = st(); recruitOp(dz,'fo'); const b = st(); const again = recruitOp(dz,'fo'); recruitOp(dz,'gb'); const c = st();
          camCentre(dz.x, dz.y); G.menu={kind:'tower',tower:dz}; draw(); return { before: a, afterFO: b, secondFO: again, afterGB_full: c }; })()`)"""))
        await pg.screenshot(path='/tmp/dzmenu.png', clip={'x':440,'y':200,'width':400,'height':330})
        print('ERRS', errs[:3]); await b.close()
asyncio.run(main())
