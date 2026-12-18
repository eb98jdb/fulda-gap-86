from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
DZ = r"""()=>__TD.ev(`(()=>{
  loadLevel(12, 77); newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.lives=99; G.supply=99999; UNL=unlockedAt(LAST);
  const out = {}, log = []; const rs = RADIO.say.bind(RADIO); RADIO.say = (w,t,o) => { log.push(w+': '+t); return rs(w,t,o); };
  const free = () => SLOTS.findIndex((s,i)=>!slotTower(i));
  for (let i=0;i<4;i++) build(free(), ['th','trench','arty','aa'][i]);
  const dz = build(free(), 'dz'); out.dz = !!dz; out.dzName = towerName(dz); upgrade(dz); upgrade(dz); out.ops = dz.st.ops;
  G.menu = { kind: 'tower', tower: dz }; out.menu = menuItems().items.map(i=>i.id).join(',');
  out.r = ['fo','fac','gb'].map(k=>recruitOp(dz, k)).join(','); out.full = recruitOp(dz,'fo');
  const kills0 = {}; startWave();
  for (let i=0;i<30*150;i++) { update(1/30); if (!G.spawning && !G.enemies.length && G.wave < WAVES.length) startWave(); }
  out.alive = (G.ops||[]).map(o=>o.kind+':'+o.st+':'+o.partisans.filter(p=>p.alive).length).join(' ');
  out.partisanMines = (G.apm||[]).filter(f=>f.partisan).length;
  out.kills = JSON.stringify(G.killsW || {});
  out.fac = log.filter(l=>/^NAIL/.test(l)).slice(0,4); out.hunt = log.filter(l=>/Spetsnaz|hunt|Incoming|Displacing|onto me|Artillery on me/i.test(l)).slice(0,6);
  out.hunters = G.killsBy.spz || 0;
  RADIO.say = rs; return out; })()`)"""
FLIGHTS = r"""()=>__TD.ev(`(()=>{
  loadLevel(14, 77); newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.lives=99; G.supply=99999; FOW.on = true;
  const out = {}, log = []; const rs = RADIO.say.bind(RADIO); RADIO.say = (w,t,o) => { log.push(w+': '+t); return rs(w,t,o); };
  startWave(); for (let i=0;i<30*5;i++) update(1/30); for (let k=0;k<5;k++) spawnEnemy(k%2?'t72':'bmp', k%2, 200 + k*30); for (let i=0;i<30*3;i++) update(1/30);
  const veh = () => G.enemies.filter(e=>e.alive && !e.air && e.def.r > 6);
  out.vehVisBefore = veh().filter(e=>e.vis !== false).length + '/' + veh().length;
  G.tr1Cd = 0; for (let i=0;i<30*12;i++) update(1/30);
  out.vehVisTR1 = veh().filter(e=>e.vis !== false).length + '/' + veh().length; out.tr1 = G.air.some(a=>a.k==='tr1');
  G.e3Cd = 0; for (let i=0;i<30*2;i++) update(1/30); out.awacs = G.awacsT > 0;
  const n0 = G.air.filter(a=>a.enemy).length; launchSovJet('su25', G.towers[0] || {x: WW/2, y: WH/2}); out.jetImmediately = G.air.filter(a=>a.enemy).length > n0;
  for (let i=0;i<30*11;i++) update(1/30); out.jetAfter10s = G.air.some(a=>a.k==='su25');
  out.radio = log.filter(l=>/^(SNOOPY|MAGIC)/.test(l)).slice(0,5);
  RADIO.say = rs; return out; })()`)"""
NIGHT = r"""()=>__TD.ev(`(()=>{
  loadLevel(6, 77); newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.lives=99; G.supply=99999;
  const out = { night: isNightMission(), forecast: [...new Set(G.forecast)].join(','), hour: todHour().toFixed(1) };
  for (let i=0;i<6;i++) build(i, ['th','trench','arty','aa','th','trench'][i]);
  const log = []; const rs = RADIO.say.bind(RADIO); RADIO.say = (w,t,o) => { log.push(w+': '+t); return rs(w,t,o); };
  startWave(); let natoShip=0, sovShip=0, lit=0;
  for (let i=0;i<30*90;i++) { update(1/30); natoShip = Math.max(natoShip, G.air.filter(a=>a.k==='flareship'&&a.side==='nato').length); sovShip = Math.max(sovShip, G.air.filter(a=>a.k==='flareship'&&a.side==='sov').length); if (G.towers.some(towerLit)) lit++; if (!G.spawning && !G.enemies.length && G.wave < WAVES.length) startWave(); }
  Object.assign(out, { wx: G.wx, natoShip, sovShip, litFrames: lit, flares: G.flares.length, mul: FOW.mul(), radio: log.filter(l=>/flare|night|Moonshine/i.test(l)).slice(0,4) });
  RADIO.say = rs; return out; })()`)"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300]+' '+(e.stack or '')[:400]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(1000)
        for nm, js in [('DZ', DZ), ('FLIGHTS', FLIGHTS), ('NIGHT', NIGHT)]:
            r = await pg.evaluate(js); print('==', nm); [print(' ', k, v) for k, v in r.items()]
            await pg.evaluate("()=>__TD.ev('draw()')"); await pg.screenshot(path=f'/tmp/sp_{nm}.png')
        await pg.evaluate("""()=>__TD.ev(`loadLevel(12, 77); newGame(); SCREEN='play'; G.hintQ=[]; G.supply=99999; UNL=unlockedAt(LAST); const dz = build(3,'dz'); for (let i=0;i<30;i++) update(1/30); camCentre(dz.x, dz.y); G.menu = { kind: 'tower', tower: dz }; draw();`)"""); await pg.screenshot(path='/tmp/sp_menu.png')
        await pg.evaluate("""()=>__TD.ev(`G.menu = { kind: 'build', slot: SLOTS.findIndex((s,i)=>!slotTower(i)) }; camCentre(SLOTS[G.menu.slot][0], SLOTS[G.menu.slot][1]); draw();`)"""); await pg.screenshot(path='/tmp/sp_build.png')
        print('ERRS', errs[:5]); await b.close()
asyncio.run(main())
