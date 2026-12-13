# soak: the bot plays every mission; after each, scan the state for NaNs, stuck enemies and runaway arrays
from fgpaths import ROOT, CHROME
import asyncio, sys, json
from playwright.async_api import async_playwright
JS = open(f'{ROOT}/test/auto.js').read()
SCAN = r"""()=>__TD.ev(`(()=>{ const bad=[]; const chk=(n,o)=>{ for (const k of ['x','y','hp','z','ang']) if (o && typeof o[k]==='number' && !isFinite(o[k])) bad.push(n+'.'+k); };
 for (const e of G.enemies) chk('enemy:'+e.type, e); for (const t of G.towers) chk('tower:'+t.type, t); for (const a of G.air) chk('air:'+(a.k||a.id), a);
 for (const q of G.squads) for (const s of q.soldiers) chk('sold', s); for (const o of G.ops||[]) chk('op', o); for (const p of G.proj) chk('proj:'+p.k, p);
 for (const t of G.towers) for (const s of t.soldiers||[]) chk('tsold:'+t.type, s);
 return JSON.stringify({ bad: [...new Set(bad)].slice(0,8), en: G.enemies.length, proj: G.proj.length, fx: FX.P.length, L: FX.L.length, air: G.air.length, radio: G.radio.length, wrecks: G.wrecks.length, wave: G.wave, nw: WAVES.length }); })()`)"""
async def main():
    levels = [int(x) for x in sys.argv[1].split(',')] if len(sys.argv) > 1 else list(range(1, 26)); seeds = [int(x) for x in sys.argv[2].split(',')] if len(sys.argv) > 2 else [3, 11]
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); errs = []
        for li in levels:
            for sd in seeds:
                # a fresh browser profile per game, no frame loop before the bot (13 Dec): games no longer leak into each other
                c = await b.new_context(viewport={'width': 1280, 'height': 720}); await c.add_init_script('window.requestAnimationFrame = () => 0;'); pg = await c.new_page()
                pg.on('pageerror', lambda e: errs.append(str(e)[:200])); pg.on('console', lambda m: errs.append('console: ' + m.text[:200]) if m.type == 'error' else None)
                await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=1'); await pg.wait_for_timeout(600)
                n0 = len(errs)
                try: r = await pg.evaluate(JS, [li - 1, sd, 1]); res = f"{'W' if r['end'] == 'win' else 'L'}{r['lives']:>3}"
                except Exception as ex: res = 'EXC ' + str(ex)[:160]
                s = json.loads(await pg.evaluate(SCAN))
                print(li, sd, res, s, ('NEW ERRS ' + str(errs[n0:n0+3])) if len(errs) > n0 else '', flush=True)
                await c.close()
        print('TOTAL ERRS', len(errs))
asyncio.run(main())
