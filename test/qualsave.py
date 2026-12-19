"""Auto-quality across reloads: a device starts at the level it last settled on, except the lowest detail (3), which starts at 2 so one bad session never locks it at the bottom.
Also: the field manual has a pontoon-bridge card, and a second icon sentinel that keeps failing to read is logged and rebuilds instead of being ignored."""
from fgpaths import ROOT, CHROME
import asyncio, json
from playwright.async_api import async_playwright
URL = f'file://{ROOT}/out/fulda-gap-86.html?test'
async def start_level(b, saved):
    ctx = await b.new_context(viewport={'width': 1180, 'height': 820}); pg = await ctx.new_page()
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    if saved is not None: await ctx.add_init_script(f"try {{ localStorage.setItem('fuldagap86_q', '{saved}') }} catch (e) {{}}")
    await pg.goto(URL); await pg.wait_for_timeout(700)
    lv = await pg.evaluate("() => __TD.ev('QUAL.lv')"); return lv, errs, ctx, pg
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); R, errs = {}, []
        for saved in (None, 0, 1, 2, 3, 'junk'):
            lv, e, ctx, pg = await start_level(b, saved); R[str(saved)] = lv; errs += e
            if saved is None:
                R['pontoon'] = await pg.evaluate("() => __TD.ev(`!!(HINT_TXT.pontoon && /sapper/i.test(HINT_TXT.pontoon[1]) && /another road/.test(HINT_TXT.flank[1]))`)")
                warns = []; pg.on('console', lambda m: warns.append(m.text) if m.type == 'warning' else None)
                R['sentinel'] = json.loads(await pg.evaluate("""() => __TD.ev(`(()=>{ const G2=CANVAS_GUARD, why=[]; const rb=G2.rebuild; G2.rebuild=w=>why.push(w); G2.pending=null;
                  const real=ICONS.pause; ICONS.pause={ get width(){ throw new Error('lost') }, height:16 };
                  const once=()=>{ G2.t=0; G2.check(1); }; once(); const after1=why.length; once();
                  ICONS.pause=real; G2.rebuild=rb; return JSON.stringify({after1, after2: why.length, why, live: !!(G2.s && G2.probe)}); })()`)"""))
                await pg.wait_for_timeout(100); R['warned'] = any('icon sentinel' in w for w in warns)
            await ctx.close()
        print(R)
        ok = R['None'] == 0 and R['0'] == 0 and R['1'] == 1 and R['2'] == 2 and R['3'] == 2 and R['junk'] == 0 and R['pontoon'] and R['sentinel']['after1'] == 0 and R['sentinel']['why'] == ['icons unreadable'] and R['warned'] and not errs
        print('ERRS', errs); print('PASS' if ok else 'FAIL'); await b.close()
asyncio.run(main())
