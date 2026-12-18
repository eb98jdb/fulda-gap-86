from fgpaths import ROOT, CHROME
import asyncio, subprocess, time
from playwright.async_api import async_playwright
async def main():
    srv = subprocess.Popen(['python3', '-m', 'http.server', '8786', '--bind', '127.0.0.1', '--directory', f'{ROOT}/out/ipad'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(executable_path=CHROME); ctx = await b.new_context(viewport={'width': 1280, 'height': 720}); pg = await ctx.new_page()
            errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
            await pg.goto('http://localhost:8786/'); await pg.wait_for_timeout(2500)
            r = await pg.evaluate("""async()=>{ const reg = await navigator.serviceWorker.ready; const keys = await caches.keys(); const c = keys.length ? await caches.open(keys[0]) : null; const ents = c ? (await c.keys()).map(r=>r.url.split('/').pop()||'/') : [];
              return { sw: !!reg.active, manifest: !!document.querySelector('link[rel=manifest]'), cache: keys, files: ents }; }""")
            print('online', r)
            m = await (await pg.request.get('http://localhost:8786/manifest.webmanifest')).json(); print('manifest', m['short_name'], m['display'], m['orientation'], [i['sizes'] for i in m['icons']])
            await ctx.set_offline(True); srv.terminate(); time.sleep(.5)
            await pg.reload(); await pg.wait_for_timeout(2500)
            print('offline boot:', await pg.evaluate("()=>typeof __TD"), await pg.evaluate("()=>__TD.screen"), await pg.evaluate("()=>__TD.ev('GAME_VERSION+\" build \"+GAME_BUILD')"))
            print('ERRS', errs); await b.close()
    finally:
        srv.terminate()
asyncio.run(main())
