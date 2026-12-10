import asyncio, sys, json
from playwright.async_api import async_playwright
JS = open('/home/claude/fg/test/auto.js').read()
HOOK = r"""()=>__TD.ev(`(()=>{ window.__K={}; if (!window.__k0) window.__k0=killEnemy; killEnemy=function(e){ const b=e.by; const s=b&&b.strike?b.strike.k:(b?(b.type||'unit'):'none'); __K[s]=(__K[s]||0)+1; return __k0(e); }; return 1; })()`)"""
async def main():
    levels = [int(x) for x in sys.argv[1].split(',')]; skills = [float(x) for x in sys.argv[2].split(',')]; seeds = [int(x) for x in sys.argv[3].split(',')] if len(sys.argv) > 3 else [3]
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg = await b.new_page(viewport={'width': 1280, 'height': 720})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await pg.goto('file:///home/claude/fg/out/fulda-gap-86.html?level=1'); await pg.wait_for_timeout(1000)
        for li in levels:
            for sk in skills:
                for sd in seeds:
                    await pg.evaluate(HOOK)
                    if len(sys.argv) > 4: await pg.evaluate("(s)=>__TD.ev(s)", sys.argv[4])
                    try: r = await pg.evaluate(JS, [li - 1, sd, sk])
                    except Exception as ex: print(li, sk, 'EXC', str(ex)[:150], flush=True); continue
                    K = json.loads(await pg.evaluate("()=>JSON.stringify(window.__K)")); K["_stall"] = await pg.evaluate("()=>__TD.ev(`window.__STALL ? JSON.stringify(window.__STALL) : null`)"); await pg.evaluate("()=>__TD.ev(`window.__STALL=null`)"); K["_op"] = await pg.evaluate("()=>__TD.ev(`G.opa ? Math.round(G.opa.hp)+'/'+G.opa.max+(G.opa.dead?' DEAD':'')+' repl '+JSON.stringify(G.opa.used) : null`)")
                    print(json.dumps({'li': li, 'sk': sk, 'end': r['end'], 'lives': r['lives'], 'lbw': r['livesByWave'], 'sup': r['sup'], 'lost': r['lost'], 'gb': r.get('gb'), 'pg': r.get('pg'), 'pgk': r.get('pgk'), 'K': K}), flush=True)
        print('ERRS', len(errs), errs[:3]); await b.close()
asyncio.run(main())
