import os as _os, sys as _sys; _sys.path.insert(0, _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), '..', '..', 'test'))   # for fgpaths
from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
O = '/tmp/rv/out/screenshots/'
BATTLE = """(()=>{ loadLevel(%d, 5); newGame(); SCREEN='play'; G.hintQ=[]; G.supply=4000; UNL=unlockedAt(%d);
  const types=['trench','arty','th','aa','ce','dz'].filter(t=>UNL.towers.has(t)); let i=0;
  SLOTS.forEach((s,k)=>{ if (k %% 2) return; const ty=types[i++ %% types.length]; const t=build(k, ty); if (t && Math.random()<.6) upgrade(t); });
  G.supply=600; startWave(); for (let n=0;n<%d;n++){ update(1/30); if (G.wave && !G.spawning && !G.enemies.length && G.wave<WAVES.length) startWave(); } draw(); return G.wave + '/' + WAVES.length + ' lives ' + G.lives; })()"""
SHOTS = [
  ('01_title', "AU.init && 0; SCREEN='title'; draw(); 1"),
  ('02_mission_select', "titleInit('select'); for(let i=0;i<5;i++) draw(); 1"),
  ('03_briefing_m12', "selectLevel(11); for(let i=0;i<5;i++) draw(); 1"),
  ('04_battle_m01', BATTLE % (0, 0, 30*35)),
  ('05_battle_m06_storm', BATTLE % (5, 5, 30*60) + "; G.wx='storm'; setWeather && setWeather('storm', true); for(let n=0;n<60;n++) update(1/30); draw(); 1"),
  ('06_battle_m12', BATTLE % (11, 11, 30*70)),
  ('07_tower_menu_m12', "const t=G.towers.find(t=>t.type==='arty')||G.towers[0]; G.menu={kind:'tower', tower:t}; draw(); 1"),
  ('08_battle_m20', BATTLE % (19, 19, 30*80)),
  ('09_battle_m29_night', BATTLE % (28, 28, 30*80)),
  ('10_pause_menu', "G.paused=true; draw(); 1"),
  ('11_mission_won_report', "G.paused=false; endGame('win'); for(let i=0;i<5;i++) draw(); 1"),
  ('12_after_action', "G.paper && (G.paper.closed=true); UI.aar=true; draw(); 1"),
  ('13_lesson', "UI.aar=false; LES.stage(LES.get('trench')); for(let i=0;i<30*2;i++){ playSteps(1/30); } draw(); 1"),
]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width': 1280, 'height': 720})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(1500)
        for name, js in SHOTS:
            try: r = await pg.evaluate("(s)=>__TD.ev(s)", js)
            except Exception as e: r = 'ERR ' + str(e)[:200]
            await pg.wait_for_timeout(250); await pg.screenshot(path=O + name + '.png'); print(name, r)
        print('ERRS', errs); await b.close()
asyncio.run(main())
