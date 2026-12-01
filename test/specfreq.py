"""How often special units and air threats actually appear: the bot plays missions with counters on every launch."""
import asyncio, sys, json
from playwright.async_api import async_playwright
JS = open('/home/claude/fg/test/auto.js').read()
HOOK = r"""()=>__TD.ev(`(()=>{ window.__cnt={}; const W=window; const wrap=(n,k)=>{ const f=W[n]; if(typeof f!=='function'||f.__w) return; const g=function(...a){ __cnt[k]=(__cnt[k]||0)+1; (__cnt[k+'_t']=__cnt[k+'_t']||[]).push(Math.round(G.t)); return f.apply(this,a); }; g.__w=1; W[n]=g; };
  wrap('launchTR1','tr1'); wrap('launchE3','e3'); wrap('launchHalo','halo'); wrap('sovietDrop','an12'); wrap('launchSovJet','sovjet'); wrap('cast','callin');
  if (!W.launchBear.__w) { const lb=W.launchBear; W.launchBear=function(w){ if(w) { __cnt.bear=(__cnt.bear||0)+1; } else { __cnt.bearTry=(__cnt.bearTry||0)+1; } return lb.apply(this, arguments); }; W.launchBear.__w=1; }
  if (!W.spawnEnemy.__w) { const se=W.spawnEnemy; W.spawnEnemy=function(t,...a){ const e=se.call(this,t,...a); if(t==='hind'||t==='hip'||t==='mi26') __cnt[t]=(__cnt[t]||0)+1; return e; }; W.spawnEnemy.__w=1; }
  return 1; })()`)"""
async def main():
    levels = [int(x) for x in sys.argv[1].split(',')]; seeds = [int(x) for x in (sys.argv[2] if len(sys.argv) > 2 else '3,7').split(',')]
    force_halo = len(sys.argv) > 3 and sys.argv[3] == 'halo'
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg = await b.new_page(viewport={'width': 1280, 'height': 720})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await pg.goto('file:///home/claude/fg/out/fulda-gap-86.html?level=1'); await pg.wait_for_timeout(1000)
        for li in levels:
            for sd in seeds:
                await pg.evaluate(HOOK)
                if force_halo: await pg.evaluate("()=>__TD.ev('HALO.chance = 1')")
                else: await pg.evaluate("()=>__TD.ev('HALO.chance = .45')")
                await pg.evaluate("()=>__TD.ev(`window.__cnt={}`)")
                r = await pg.evaluate(JS, [li - 1, sd, 1])
                c = await pg.evaluate("()=>__TD.ev(`JSON.stringify(window.__cnt)`)")
                c = json.loads(c); tl = {k: v for k, v in c.items() if k.endswith('_t')}; c = {k: v for k, v in c.items() if not k.endswith('_t')}
                print(json.dumps({'m': li, 'seed': sd, 'end': r['end'], 'lives': r['lives'], 'mins': round(r['t'] / 60, 1), 'sup': r['sup'], 'lost': r['lost'], **c, 'times': {k[:-2]: v for k, v in tl.items() if k[:-2] in ('tr1','e3','halo','bear','an12')}}), flush=True)
        print('ERRS', errs[:3])
asyncio.run(main())
