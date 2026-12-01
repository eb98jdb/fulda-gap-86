"""Bot play-throughs with the game rules in test/invariants.js checked every few frames. usage: invsoak.py 1,2,3 [seeds] [page]"""
import asyncio, sys, json
from playwright.async_api import async_playwright
JS = open('/home/claude/fg/test/auto.js').read(); INV = open('/home/claude/fg/test/invariants.js').read()
STALL = """()=>__TD.ev(`JSON.stringify({ wave:G.wave, W:WAVES.length, spawning:G.spawning, spawns:(G.spawns||[]).length, n:G.enemies.length, t:Math.round(G.t), en:G.enemies.slice(0,12).map(e=>({t:e.type,alive:e.alive,x:Math.round(e.x),y:Math.round(e.y),d:Math.round(e.d||0),len:e.P?Math.round(e.P.len):null,air:!!e.air,st:e.st,stopped:e.stopped,hp:Math.round(e.hp),sap:!!e.sapper,vis:e.vis,pack:e.pack?1:0,dead:e.dead,ks:Object.keys(e).filter(k=>/st|mode|hold|wait|land|dz|tgt/i.test(k)).map(k=>k+':'+JSON.stringify(e[k]).slice(0,40))})) })`)"""
async def main():
    levels = [int(x) for x in sys.argv[1].split(',')]; seeds = [int(s) for s in (sys.argv[2] if len(sys.argv) > 2 else '3,11').split(',')]
    page = sys.argv[3] if len(sys.argv) > 3 else 'out/fulda-gap-86.html'
    allv = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg = await b.new_page(viewport={'width': 1280, 'height': 720}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await pg.goto(f'file:///home/claude/fg/{page}?level=1'); await pg.wait_for_timeout(800)
        await pg.evaluate("(s)=>__TD.ev(s)", INV)
        for lv in levels:
            for sd in seeds:
                await pg.evaluate("(s)=>__TD.ev(s)", INV)   # reset the record
                try: r = await pg.evaluate(JS, [lv - 1, sd, 1]); res = r['end']
                except Exception as ex: res = 'EXC ' + str(ex)[:120]
                v = json.loads(await pg.evaluate("()=>JSON.stringify(window.__INV)"))
                for k, r2 in v.items():
                    a = allv.setdefault(k, {'n': 0, 'runs': [], 'first': r2['first']}); a['n'] += r2['n']; a['runs'].append(f'{lv}/{sd}')
                print(lv, sd, res, len(v), 'rules broken', flush=True)
                if res == 'play': print('STALL', await pg.evaluate(STALL), flush=True)   # the 30-minute cap ran out: show what the game is waiting for
        print('ERRS', errs[:5]); await b.close()
    print('\nBROKEN RULES')
    for k, a in sorted(allv.items(), key=lambda kv: -len(kv[1]['runs'])): print(f"{len(a['runs']):3} runs {a['n']:6}x  {k}  e.g. {json.dumps(a['first'])}  in {' '.join(a['runs'][:6])}")
asyncio.run(main())
