from fgpaths import ROOT, CHROME
import asyncio, sys, json
from playwright.async_api import async_playwright
JS = open(f'{ROOT}/test/auto.js').read()
HOOK = r"""()=>__TD.ev(`(()=>{ window.__K={}; if (!window.__k0) window.__k0=killEnemy; killEnemy=function(e){ const b=e.by; const s=b&&b.strike?b.strike.k:(b?(b.type||'unit'):'none'); __K[s]=(__K[s]||0)+1; return __k0(e); }; return 1; })()`)"""
# Every game gets a fresh browser profile and no frame loop before the bot starts (13 Dec). Before, all games
# shared one page: saved progress and the title screen's frames carried into the next game, so the same mission,
# skill and seed gave different results and the noise mixed into every balance table.
QUIET = 'window.requestAnimationFrame = () => 0;'


async def game(b, li, sk, sd, extra):
    c = await b.new_context(viewport={'width': 1280, 'height': 720}); await c.add_init_script(QUIET)
    pg = await c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    try:
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=1'); await pg.wait_for_timeout(600)
        await pg.evaluate(HOOK)
        if extra: await pg.evaluate("(s)=>__TD.ev(s)", extra)
        try: r = await pg.evaluate(JS, [li - 1, sd, sk])
        except Exception as ex: return {'li': li, 'sk': sk, 'sd': sd, 'end': 'EXC', 'err': str(ex)[:150]}, errs
        K = json.loads(await pg.evaluate("()=>JSON.stringify(window.__K)")); K["_stall"] = await pg.evaluate("()=>__TD.ev(`window.__STALL ? JSON.stringify(window.__STALL) : null`)"); await pg.evaluate("()=>__TD.ev(`window.__STALL=null`)"); K["_op"] = await pg.evaluate("()=>__TD.ev(`G.opa ? Math.round(G.opa.hp)+'/'+G.opa.max+(G.opa.dead?' DEAD':'')+' repl '+JSON.stringify(G.opa.used) : null`)"); K["_turn"] = await pg.evaluate("()=>__TD.ev(`typeof aarTurn === 'function' ? JSON.stringify(aarTurn()) : null`)"); K["_adapt"] = await pg.evaluate("()=>__TD.ev(`(G.ev||[]).filter(e=>e.k==='adapt').length`)")
        # pass 2 (21 Dec): the defence the commander read before each wave (anti-armour, anti-soft, air, threat points it
        # moved), and every breakthrough as wave:type:lives, so a soak shows what the commander did and what got through
        K["_prof"] = json.loads(await pg.evaluate("()=>__TD.ev(`JSON.stringify((G.adProf||[]).map(p=>[p.w,p.at,p.soft,p.air,p.pts]))`)"))
        K["_leak"] = json.loads(await pg.evaluate("()=>__TD.ev(`JSON.stringify((G.ev||[]).filter(e=>e.k==='leak').map(e=>e.w+':'+e.type+':'+e.lives))`)"))
        return {'li': li, 'sk': sk, 'sd': sd, 'end': r['end'], 'lives': r['lives'], 'lbw': r['livesByWave'], 'sup': r['sup'], 'lost': r['lost'], 'gb': r.get('gb'), 'pg': r.get('pg'), 'pgk': r.get('pgk'), 'K': K}, errs
    finally:
        await c.close()


async def main():
    """soak4.py MISSIONS SKILLS [SEEDS] [JS] [-j N]: e.g. 20,29 0.6,0.8 1,2,3,4. Missions also as a range, 1-30.
    One JSON line per game (li, sk, sd, end, lives, ...), in the order they finish; -j runs N games at once."""
    a = sys.argv[1:]; jobs = 1
    if '-j' in a: i = a.index('-j'); jobs = int(a[i + 1]); del a[i:i + 2]
    rng = lambda t: list(range(int(t.split('-')[0]), int(t.split('-')[1]) + 1)) if '-' in t else [int(t)]
    levels = [n for x in a[0].split(',') for n in rng(x)]; skills = [float(x) for x in a[1].split(',')]
    seeds = [int(x) for x in a[2].split(',')] if len(a) > 2 else [3]; extra = a[3] if len(a) > 3 else None
    allerrs = []; sem = asyncio.Semaphore(jobs)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        async def one(li, sk, sd):
            async with sem:
                res, errs = await game(b, li, sk, sd, extra); allerrs.extend(errs); print(json.dumps(res), flush=True)
        await asyncio.gather(*(one(li, sk, sd) for li in levels for sk in skills for sd in seeds))
        print('ERRS', len(allerrs), allerrs[:3]); await b.close()
asyncio.run(main())
