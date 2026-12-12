"""Fulton skyhook: a wounded specialist calls for pickup, is snatched by the Talon, flown out and parachuted back to his DZ. In a blizzard (no Talon) a Black Hawk comes instead (build 124)."""
import asyncio
from playwright.async_api import async_playwright
RUN = r"""(wxk)=>__TD.ev(`(()=>{ loadLevel(12, 5); newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.lives=99; G.supply=1e5; UNL=unlockedAt(LAST); G.wx='${wxk}';
  const dz = build(4, 'dz'); upgrade(dz); recruitOp(dz, 'fo'); startWave(); const o = G.ops[0];
  for (let i=0;i<30*40 && o.st==='out';i++) update(1/30);
  const est = o.st; o.hp = o.max * .4; const ev=[]; let last=o.st, snatchD=null, hpLand=null; const log=[]; const rs=RADIO.say.bind(RADIO); RADIO.say=(w,t,op)=>{ if(/TALON|Fulton|skyhook|balloon|DZ|patched|fly in this|helicopter|Black Hawk/i.test(w+t)) log.push(w+': '+t); return rs(w,t,op); };
  for (let i=0;i<30*160;i++){ G.wx='${wxk}'; if (!G.spawning && !G.enemies.some(e=>e.alive) && G.wave<WAVES.length) startWave(); update(1/30); if (o.st!==last){ if (last==='xpara' && o.st==='out') hpLand=Math.round(o.hp); ev.push([Math.round(i/30), o.st]); last=o.st; } }
  RADIO.say=rs; return { est, ev, alive: o.alive, hp: hpLand, max: o.max, xtN: o.xtN||0, atHome: Math.round(dist(o.x,o.y,dz.x,dz.y)), log: log.slice(0,8) }; })()`)"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300]+' '+(e.stack or '')[:300]))
        await pg.goto('file:///home/claude/fulda-gap-86/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(900)
        r = await pg.evaluate(RUN, 'clear'); print(r)
        g = await pg.evaluate(RUN, 'blizzard'); print({k: g[k] for k in ('ev','xtN','log')})
        seq = [e[1] for e in r['ev']]
        ok = r['hp'] is not None and seq[:4] == ['xwait','xlift','xaway','xpara'] and 'out' in seq and r['hp'] == r['max'] and 'Talon cannot fly' in g['log'][0] and [e[1] for e in g['ev']][:2] == ['xwait','xaway'] and not errs   # build 124: a Black Hawk comes when the Talon can't fly
        if not ok: print('WHY', {'alive': r['alive'], 'seq': seq, 'hp': r['hp'], 'max': r['max'], 'blizz0': g['log'][:1]})
        print('ERRS', errs); print('PASS' if ok else 'FAIL'); await b.close()
asyncio.run(main())
