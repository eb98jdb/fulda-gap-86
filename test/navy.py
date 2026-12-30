"""Navy: destroyer and Iowa fire only for a forward observer; Harriers sortie; Super Stallions land Marine squads; the LST beaches and puts 3 Marine jeeps ashore."""
from fgpaths import ROOT, CHROME
import asyncio, json
from playwright.async_api import async_playwright
def setup(li, amphib, fo=True):
    return r"""()=>__TD.ev(`(()=>{ loadLevel(%d, 5); newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.lives=999; G.supply=1e5; UNL=unlockedAt(LAST); G.wx='clear';
  for (let i=0;i<8;i++){ const t=build(i, ['trench','th','arty','aa','trench','th','trench','aa'][i]); if(t) upgrade(t); }
  %s
  G.ships=[]; G.navyPlan={ gun: MAP.navy ? { k: MAP.navy, wave: 0 } : null, amphib: %s };
  const LOG=[]; const s0=RADIO.say.bind(RADIO); RADIO.say=(f,t,o)=>{ LOG.push(f+': '+t); return s0(f,t,o); }; window.__LOG=LOG; return 1; })()`)""" % (li, "const ds=[]; for (let i=8;i<10;i++){ const d=build(i,'dz'); if(d){ upgrade(d); upgrade(d); ds.push(d);} } recruitOp(ds[0],'fo');" if fo else "", "{ kind: '%s', wave: 1 }" % amphib if amphib else 'null')
RUN = r"""(secs)=>__TD.ev(`(()=>{ let mq=0; for (let i=0;i<30*${secs};i++){ G.wx='clear'; G.lives=999; for (const o of G.ops||[]) if (o.kind==='fo') o.hp=o.max;   /* the ships are tested here, not his luck */ if (!G.spawning && !G.enemies.some(e=>e.alive) && G.wave < WAVES.length) startWave(); update(1/30); mq=Math.max(mq, G.squads.filter(q=>q.marines).length); }
  const S=G.ships||[]; return JSON.stringify({ ships: S.map(s=>s.k+':'+s.st+':'+(s.fired||0)), marineSquads: mq, marineJeeps: (G.jeeps||[]).filter(j=>j.marine).length,
    harrierSorties: G.air.filter(a=>a.k==='harrier').map(a=>a.sorties), harrierKills: G.air.filter(a=>a.k==='harrier').reduce((s,a)=>s+(a.kills||0),0), ch53: G.air.filter(a=>a.k==='ch53').map(a=>a.st),
    navyKills: G.enemies.length, radio: window.__LOG.filter(t=>/CARON|IOWA|NASSAU|BARNSTABLE|SPADES|SWIFT|BULLDOG|Marines|Volkswagen|THAT/.test(t)).slice(0,5) }); })()`)"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(900)
        R = {}
        for name, li, amph, fo in [('dd', 24, None, True), ('ddNoFO', 24, None, False), ('bb', 28, None, True), ('harrier', 26, 'harrier', True), ('stallion', 26, 'stallion', True), ('lst', 26, 'lst', True)]:
            await pg.evaluate(setup(li, amph, fo)); R[name] = json.loads(await pg.evaluate(RUN, 150)); print(name, json.dumps(R[name]))
        fired = lambda r, k: sum(int(s.split(':')[2]) for s in r['ships'] if s.startswith(k))
        ok = (fired(R['dd'], 'dd') >= 8 and fired(R['ddNoFO'], 'dd') == 0 and fired(R['bb'], 'bb') >= 9 and sum(3 - s for s in R['harrier']['harrierSorties']) >= 2
              and R['stallion']['marineSquads'] >= 1 and R['lst']['marineJeeps'] == 3 and not errs)
        print('ERRS', errs); print('PASS' if ok else 'FAIL'); await b.close()
if __name__ == '__main__': asyncio.run(main())
